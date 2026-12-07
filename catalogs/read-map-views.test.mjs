import assert from 'node:assert/strict';
import test from 'node:test';
import { readMapViews } from './read-map-views.mjs';
import { loadCatalogs } from './load-catalogs.mjs';
import { getCatalogAttributeKeys, readCatalog } from './read-catalog.mjs';

const fixture = { id: 'classic', label: 'Classique', field: 'bike_index', kind: 'score', description: 'Attributs pondérés, puis moyenne des classes.' };

test('map views retain their order and validate score and binary definitions', () => {
  const binary = { id: 'threshold', label: 'Seuil atteint', field: 'seuil_atteint', kind: 'binary', description: 'Conditions minimales du modèle.' };
  assert.deepEqual(readMapViews('\uFEFF' + JSON.stringify([fixture, binary])), [fixture, binary]);
  assert.deepEqual(readMapViews('[]'), []);
});

test('map views reject invalid JSON, non-arrays and incomplete definitions with a source reference', () => {
  assert.throws(() => readMapViews('{bad', 'test.json'), /test.json: invalid JSON/);
  for (const value of [null, {}, 'not-an-array']) assert.throws(() => readMapViews(JSON.stringify(value)), /expected an array/);
  for (const value of [null, [], {}, { ...fixture, label: '' }, { ...fixture, field: 2 }, { ...fixture, description: ' ' }]) {
    assert.throws(() => readMapViews(JSON.stringify([value])));
  }
});

test('map views reject unsupported kinds, ambiguous identifiers and duplicate fields', () => {
  assert.throws(() => readMapViews(JSON.stringify([{ ...fixture, kind: 'category' }])), /invalid map view kind/);
  assert.throws(() => readMapViews(JSON.stringify([{ ...fixture, id: 'Invalid id' }])), /invalid map view id/);
  assert.throws(() => readMapViews(JSON.stringify([{ ...fixture, field: 'class.score' }])), /cannot contain a dot/);
  assert.throws(() => readMapViews(JSON.stringify([fixture, { ...fixture, field: 'other' }])), /duplicate map view id/);
  assert.throws(() => readMapViews(JSON.stringify([fixture, { ...fixture, id: 'other' }])), /duplicate map view field/);
});

test('plain attribute catalogs default to no map views and keep their existing field selection', () => {
  const csv = [
    'index_field,class_id,class_label,class_field,class_description,class_favorable,class_color,class_order,attribute_field,attribute_label,attribute_favorable,available,attribute_order',
    'score,comfort,Confort,comfort_score,Description,true,#123456,1,shade,Ombre,true,true,1'
  ].join('\n');
  const catalog = readCatalog(csv);
  assert.deepEqual(catalog.mapViews, []);
  assert.deepEqual([...getCatalogAttributeKeys(catalog)], ['score', 'comfort_score', 'shade']);
});

test('only bikeability Grand Genève exposes all three map views and their threshold fields', () => {
  const catalogs = loadCatalogs();
  const gg = catalogs.bikeability.grandGeneve;
  assert.deepEqual(gg.mapViews.map(({ id, label, field, kind }) => ({ id, label, field, kind })), [
    { id: 'classic', label: 'Méthode équilibrée', field: 'bike_index', kind: 'score' },
    { id: 'hierarchised', label: 'Méthode "Socle"', field: 'bike_index_hierarchised', kind: 'score' },
    { id: 'threshold', label: 'Socle infra', field: 'seuil_atteint', kind: 'binary' }
  ]);
  const fields = getCatalogAttributeKeys(gg);
  for (const field of ['bike_index', 'bike_index_hierarchised', 'seuil_atteint']) assert.ok(fields.has(field));
  assert.equal([...fields].filter((field) => field === 'bike_index_hierarchised').length, 1);
  assert.match(gg.mapViews.find((view) => view.kind === 'binary').description, /Ne constitue pas une garantie de sécurité/);
  for (const catalog of [catalogs.bikeability.cantonGeneve, catalogs.walkability.grandGeneve, catalogs.walkability.cantonGeneve]) {
    assert.deepEqual(catalog.mapViews, []);
    const otherFields = getCatalogAttributeKeys(catalog);
    assert.ok(!otherFields.has('bike_index_hierarchised'));
    assert.ok(!otherFields.has('seuil_atteint'));
  }
  // CantonGE already uses bike_index as its index; it must remain in its keys.
  assert.ok(getCatalogAttributeKeys(catalogs.bikeability.cantonGeneve).has('bike_index'));
});


test('optional compact labels are trimmed and validated without changing the delivered fields', () => {
  const view = readMapViews(JSON.stringify([{ ...fixture, shortLabel: ' Équilibré ' }]))[0];
  assert.equal(view.shortLabel, 'Équilibré');
  assert.equal(view.field, 'bike_index');
  for (const value of ['', ' ', null, 12]) assert.throws(() => readMapViews(JSON.stringify([{ ...fixture, shortLabel: value }])));
});


test('preview titles can be explicit without changing button labels or delivered fields', () => {
  const view = readMapViews(JSON.stringify([{ ...fixture, previewTitle: ' Titre détaillé ' }]))[0];
  assert.equal(view.previewTitle, 'Titre détaillé');
  assert.equal(view.label, fixture.label);
  assert.equal(view.field, fixture.field);
  for (const value of ['', ' ', null, 12]) assert.throws(() => readMapViews(JSON.stringify([{ ...fixture, previewTitle: value }])));
});
