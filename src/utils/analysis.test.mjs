import test from 'node:test';
import assert from 'node:assert/strict';
import { describeAtlasFeature, readFeatureComparisons, buildLegendIntervals } from './analysis.mjs';

test('feature identity uses supplied names and ids, preserving zero and leading zeros without inventing a locality', () => {
  assert.deepEqual(describeAtlasFeature({ segment_id: '000000' }, 'segment', 9), {
    title: 'Tronçon de rue', locality: null, identifier: '000000', support: 'segment'
  });
  assert.equal(describeAtlasFeature({ GRID_ID: 'GK-217' }, 'carreau200', 9).identifier, 'GK-217');
  assert.equal(describeAtlasFeature({}, 'segment', 0).identifier, '0');
  assert.deepEqual(describeAtlasFeature({ unit_name: 'Centre', commune_name: 'Genève', unit_id: 0 }, 'zoneTrafic'), {
    title: 'Centre', locality: 'Genève', identifier: '0', support: 'zoneTrafic'
  });
  assert.equal(describeAtlasFeature({ NOM: 'Roulave' }, 'zoneTrafic').title, 'Roulave');
  assert.equal(describeAtlasFeature({}, 'segment').locality, null);
});

test('comparison reads independent delivered columns and never turns aggregate fractions into a boolean', () => {
  const views = [{ id: 'a', label: 'Classique', field: 'a', kind: 'score' }, { id: 'b', label: 'Hiérarchisé', field: 'b', kind: 'score' }, { id: 'gate', label: 'Seuil atteint', field: 'gate', kind: 'binary' }];
  const props = { a: 0, b: 0.86, gate: 1 };
  assert.deepEqual(readFeatureComparisons(props, views, 'segment').map(r => r.value), [0, 0.86, 1]);
  for (const gate of [0, 1, 0.6]) {
    const reading = readFeatureComparisons({ ...props, gate }, views, 'zoneTrafic')[2];
    assert.equal(reading.applicable, false);
    assert.equal(reading.value, null);
  }
  assert.equal(readFeatureComparisons({ gate: 'true' }, views, 'segment')[2].value, null);
  assert.ok(readFeatureComparisons(props, views, 'segment', true).every(r => r.value === null));
});

test('legend keeps exact class boundaries including repeated thresholds and the score 1 endpoint', () => {
  assert.deepEqual(buildLegendIntervals([0, 0.5, 0.5, 1], ['a','b','c','d','e']), [
    {color:'a', min:0, max:0, upperInclusive:false, empty:true},
    {color:'b', min:0, max:0.5, upperInclusive:false, empty:false},
    {color:'c', min:0.5, max:0.5, upperInclusive:false, empty:true},
    {color:'d', min:0.5, max:1, upperInclusive:false, empty:false},
    {color:'e', min:1, max:1, upperInclusive:true, empty:false}
  ]);
  for (const thresholds of [[0.9,0.2], [NaN,1], [-0.1,1], [0.2,1.1], [0.2]]) {
    assert.deepEqual(buildLegendIntervals(thresholds, ['a','b','c']), []);
  }
});
