import test from 'node:test';
import assert from 'node:assert/strict';
import { featureSelectionKey } from './mapSelection.mjs';

test('an explicit id including zero stays stable across tile geometry changes', () => {
  const feature = { id: 0, source: 'segments', sourceLayer: 'network' };
  assert.equal(featureSelectionKey({ ...feature, geometry: { coordinates: [1] } }, 'segment'),
    featureSelectionKey({ ...feature, geometry: { coordinates: [2] } }, 'segment'));
});

test('a missing id never merges different rendered features', () => {
  const feature = { source: 'segments', properties: { score: 0.5 } };
  assert.notEqual(featureSelectionKey({ ...feature, geometry: { coordinates: [1] } }, 'segment'),
    featureSelectionKey({ ...feature, geometry: { coordinates: [2] } }, 'segment'));
  assert.notEqual(featureSelectionKey({ ...feature, geometry: { coordinates: [1] } }, 'segment'),
    featureSelectionKey({ ...feature, properties: { score: 0.7 }, geometry: { coordinates: [1] } }, 'segment'));
});

test('source, source layer and spatial support keep identities distinct', () => {
  const feature = { id: 1, source: 'atlas', sourceLayer: 'network' };
  const key = featureSelectionKey(feature, 'segment');
  assert.notEqual(key, featureSelectionKey({ ...feature, source: 'other' }, 'segment'));
  assert.notEqual(key, featureSelectionKey({ ...feature, sourceLayer: 'other' }, 'segment'));
  assert.notEqual(key, featureSelectionKey(feature, 'carreau200'));
});
