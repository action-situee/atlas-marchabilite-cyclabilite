import assert from 'node:assert/strict';
import test from 'node:test';
import { readFileSync } from 'node:fs';
import { loadCatalogs } from './load-catalogs.mjs';
import { getCatalogAttributeKeys, parseCsv, readCatalog } from './read-catalog.mjs';

const fixture = [
  'index_field,class_id,class_label,class_field,class_description,class_favorable,class_color,class_order,attribute_field,attribute_label,attribute_favorable,available,attribute_order,source',
  'score,comfort,Confort,comfort_score,"Une description, précise",true,#123456,1,shade,Ombre,true,true,2,',
  'score,comfort,Confort,comfort_score,"Une description, précise",true,#123456,1,heat,Chaleur,false,false,1,"Source ""A"""'
].join('\r\n');

test('CSV handles BOM, quoted commas, escaped quotes, multiline values and empty trailing cells', () => {
  assert.deepEqual(parseCsv('\uFEFFa,b,c\r\n"x,y","deux\nlignes",""\r\n'), [
    ['a', 'b', 'c'], ['x,y', 'deux\nlignes', '']
  ]);
  const catalog = readCatalog(fixture);
  assert.equal(catalog.classes[0].description, 'Une description, précise');
  assert.equal(catalog.classes[0].attributes[0].metadata.source, 'Source "A"');
  assert.equal(catalog.classes[0].attributes[1].metadata.source, '');
});

test('sorts attributes and preserves false availability independently of field selection', () => {
  const catalog = readCatalog(fixture);
  assert.deepEqual(catalog.classes[0].attributes.map((attribute) => attribute.technicalName), ['heat', 'shade']);
  assert.equal(catalog.classes[0].attributes[0].available, false);
  assert.deepEqual([...getCatalogAttributeKeys(catalog)], ['score', 'comfort_score', 'heat', 'shade']);
});

test('rejects malformed quoting, missing columns and inconsistent row widths', () => {
  assert.throws(() => parseCsv('a\n"unfinished'), /Unclosed/);
  assert.throws(() => parseCsv('a\n"closed"x'), /quoting/);
  assert.throws(() => readCatalog('attribute_field\nheat'), /missing column/);
  assert.throws(() => readCatalog(fixture + '\nshort,row'), /column count/);
});

test('rejects ambiguous booleans, duplicate fields, conflicting classes and duplicate order', () => {
  assert.throws(() => readCatalog(fixture.replace('false,false,1', 'false,False,1')), /true or false/);
  assert.throws(() => readCatalog(fixture.replace(',shade,', ',heat,')), /duplicate field/);
  assert.throws(() => readCatalog(fixture.replace(',heat,Chaleur', ',heat.extra,Chaleur')), /reserved/);
  assert.throws(() => readCatalog(fixture.replace('Chaleur,false,false,1', 'Chaleur,false,false,2')), /duplicate attribute order/);
  assert.throws(() => readCatalog(fixture.replace('true,#123456,1,heat', 'true,#654321,1,heat')), /inconsistent class/);
});

test('catalogs resolve mode/territory availability without sharing mutable definitions', () => {
  const catalogs = loadCatalogs();
  const find = (territory, field) => catalogs.walkability[territory].classes.flatMap((group) => group.attributes).find((attribute) => attribute.technicalName === field);
  assert.equal(find('grandGeneve', 'bruit').available, false);
  assert.equal(find('cantonGeneve', 'bruit').available, true);
  assert.notEqual(catalogs.bikeability.grandGeneve, catalogs.bikeability.cantonGeneve);
  const bike = catalogs.bikeability.grandGeneve;
  assert.equal(bike.indexField, 'bike_index_hierarchised');
  assert.equal(bike.scorePolicy, 'as_delivered');
  const attributes = bike.classes.flatMap((group) => group.attributes);
  assert.equal(attributes.filter((attribute) => attribute.available).length, 22);
  assert.equal(attributes.find((attribute) => attribute.technicalName === 'interaction_tram').available, true);
  assert.equal(attributes.find((attribute) => attribute.technicalName === 'conflit_md').available, true);
  assert.equal(attributes.find((attribute) => attribute.technicalName === 'conflit_md').metadata.initial_weight, '0');
});

test('a catalog edit affects only the selected table and supports an attribute rename', () => {
  const csv = readFileSync(new URL('cyclability/AggloGG/attributes.csv', import.meta.url), 'utf8');
  const updated = readCatalog(csv.replace(',amenite,', ',amenite_v2,'));
  assert.ok(getCatalogAttributeKeys(updated).has('amenite_v2'));
  assert.ok(!getCatalogAttributeKeys(updated).has('amenite'));
  assert.ok(getCatalogAttributeKeys(loadCatalogs().bikeability.cantonGeneve).has('amenite'));
});


test('score policy defaults to the existing behavior and validates explicit delivery policies', () => {
  assert.equal(readCatalog(fixture).scorePolicy, 'legacy_minmax');
  const rows = parseCsv(fixture);
  const serialize = (value) => '"' + value.replaceAll('"', '""') + '"';
  const withPolicies = (policies) => rows.map((row, index) =>
    [...row, index === 0 ? 'score_policy' : policies[index - 1]].map(serialize).join(',')
  ).join('\n');
  assert.equal(readCatalog(withPolicies(['as_delivered', 'as_delivered'])).scorePolicy, 'as_delivered');
  assert.throws(() => readCatalog(withPolicies(['as_delivered', 'legacy_minmax'])), /inconsistent score_policy/);
  assert.throws(() => readCatalog(withPolicies(['invert', 'invert'])), /invalid score_policy/);
});
