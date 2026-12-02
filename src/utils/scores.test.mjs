import test from 'node:test';
import assert from 'node:assert/strict';
import { createExpression } from '@maplibre/maplibre-gl-style-spec';
import { deliveredColorInput, formatAtlasScore, readPanelScore } from './scores.mjs';

test('delivered scores are independent of min/max statistics and keep both endpoints', () => {
  for (const value of [0, 0.2, 0.75, 1]) {
    assert.equal(readPanelScore(value, { min: 0.2, max: 0.8 }, 'as_delivered'), value);
    assert.equal(readPanelScore(value, { min: 0.5, max: 0.5 }, 'as_delivered'), value);
  }
});

test('missing, invalid and out-of-range delivered values stay unknown rather than becoming zero', () => {
  for (const value of [undefined, null, '', '  ', '0.62', 'inconnu', NaN, Infinity, false, -0.1, 1.1]) {
    assert.equal(readPanelScore(value, undefined, 'as_delivered'), null);
  }
  assert.equal(formatAtlasScore(0), '0.00');
  assert.equal(formatAtlasScore(null), '—');
  assert.equal(formatAtlasScore(0.75, false), '—');
});

test('the legacy policy retains min/max rescaling, clipping and missing-to-zero behavior', () => {
  assert.equal(readPanelScore(0.5, { min: 0.25, max: 0.75 }, 'legacy_minmax'), 0.5);
  assert.equal(readPanelScore(-1, undefined, 'legacy_minmax'), 0);
  assert.equal(readPanelScore(2, undefined, 'legacy_minmax'), 1);
  assert.equal(readPanelScore(undefined, { min: 0.2, max: 0.8 }, 'legacy_minmax'), 0);
  assert.equal(readPanelScore(0.6, { min: 0.5, max: 0.5 }, 'legacy_minmax'), 0.6);
  assert.equal(readPanelScore('0.6', undefined, 'legacy_minmax'), 0.6);
});

test('MapLibre receives a no-data sentinel for absent/null scores and preserves a valid zero', () => {
  const compiled = createExpression(deliveredColorInput('score'));
  assert.equal(compiled.result, 'success');
  const evaluate = (properties) => compiled.value.evaluate({ zoom: 11 }, { properties });
  assert.equal(evaluate({}), -1);
  assert.equal(evaluate({ score: null }), -1);
  assert.equal(evaluate({ score: false }), -1);
  assert.equal(evaluate({ score: '' }), -1);
  assert.equal(evaluate({ score: 0 }), 0);
  assert.equal(evaluate({ score: 0.75 }), 0.75);
  assert.equal(evaluate({ score: 1 }), 1);
});
