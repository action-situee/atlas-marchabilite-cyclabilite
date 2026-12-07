import test from 'node:test';
import assert from 'node:assert/strict';
import { createExpression } from '@maplibre/maplibre-gl-style-spec';
import { BINARY_VIEW_COLORS, binaryColorExpression, readBinaryValue, readMapViewValue, resolveGlobalScoreView } from './mapViews.mjs';

test('threshold view accepts only booleans and numeric zero/one; fractions are not silently classified', () => {
  for (const value of [true, 1]) assert.equal(readBinaryValue(value), 1);
  for (const value of [false, 0]) assert.equal(readBinaryValue(value), 0);
  for (const value of [null, undefined, '', '0', '1', 0.25, 0.75, -1, 2, NaN]) {
    assert.equal(readBinaryValue(value), null);
  }
});

test('two supplied score views retain their numeric values and never apply threshold logic', () => {
  const source = { bike_index: 0.42, bike_index_hierarchised: 0.73, seuil_atteint: true };
  assert.equal(readMapViewValue(source.bike_index, { kind: 'score' }), 0.42);
  assert.equal(readMapViewValue(source.bike_index_hierarchised, { kind: 'score' }), 0.73);
  assert.equal(readMapViewValue(source.seuil_atteint, { kind: 'binary' }), 1);
  assert.equal(readMapViewValue(true, { kind: 'score' }), null);
});

test('MapLibre threshold expression uses two fixed colors and a separate no-data color', () => {
  const compiled = createExpression(binaryColorExpression('seuil_atteint', 'masked'));
  assert.equal(compiled.result, 'success');
  const evaluate = (properties) => compiled.value.evaluate({ zoom: 11 }, { properties });
  for (const value of [0, false]) assert.equal(evaluate({ seuil_atteint: value }), BINARY_VIEW_COLORS.unmet);
  for (const value of [1, true]) assert.equal(evaluate({ seuil_atteint: value }), BINARY_VIEW_COLORS.met);
  for (const value of [undefined, null, '0', 0.5, -1, 2]) {
    assert.equal(evaluate(value === undefined ? {} : { seuil_atteint: value }), BINARY_VIEW_COLORS.noData);
  }
  assert.equal(evaluate({ seuil_atteint: true, masked: true }), BINARY_VIEW_COLORS.noData);
  assert.equal(evaluate({ seuil_atteint: 1, masked: 1 }), BINARY_VIEW_COLORS.noData);
});


test('the hover score follows score views but uses the priority score for the binary map', () => {
  const views = [
    { id: 'classic', kind: 'score', field: 'bike_index' },
    { id: 'hierarchised', kind: 'score', field: 'bike_index_hierarchised' },
    { id: 'threshold', kind: 'binary', field: 'seuil_atteint' }
  ];
  const properties = { bike_index: 0.42, bike_index_hierarchised: 0.73, seuil_atteint: false };
  for (const [index, expected] of [[0, 0.42], [1, 0.73], [2, 0.73]]) {
    const view = resolveGlobalScoreView(views, views[index]);
    assert.equal(readMapViewValue(properties[view.field], view), expected);
  }
  assert.equal(readMapViewValue(properties.seuil_atteint, views[2]), 0);
  assert.equal(resolveGlobalScoreView([views[0], views[2]], views[2]), null);
  assert.equal(resolveGlobalScoreView([], null), null);
});
