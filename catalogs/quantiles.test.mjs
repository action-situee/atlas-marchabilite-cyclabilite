import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import quantiles from '../tiling/compute_quantiles.js';
import { loadCatalogs } from './load-catalogs.mjs';
import { getCatalogAttributeKeys } from './read-catalog.mjs';

test('threshold calculation reads catalog fields from synthetic data without reading project datasets', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'atlas-catalog-test-'));
  try {
    const file = join(directory, 'synthetic.ndjson');
    const records = Array.from({ length: 11 }, (_, i) => ({ properties: {
      bike_index_hierarchised: i / 10, bike_index: 0.9, Classe_confort: 0.5, temperature: i / 10,
      ignored_field: 0.5, amenite: i === 0 ? null : 2
    } }));
    await writeFile(file, records.map((row) => JSON.stringify(row)).join('\n'));
    const keys = getCatalogAttributeKeys(loadCatalogs().bikeability.grandGeneve);
    const result = await quantiles.readDataset(file, keys);
    assert.deepEqual(result.thresholds.temperature, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    assert.deepEqual(result.stats.bike_index_hierarchised, { count: 11, min: 0, max: 1, mean: 0.5 });
    assert.equal(result.stats.ignored_field, undefined);
    assert.deepEqual(result.stats.bike_index, { count: 11, min: 0.9, max: 0.9, mean: 0.9 });
    assert.equal(result.stats.amenite, undefined);
    const renamedKeys = new Set(['ignored_field']);
    const updated = await quantiles.readDataset(file, renamedKeys);
    assert.deepEqual(Object.keys(updated.stats), ['ignored_field']);
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
});


test('constant and repeated scores preserve exact quantiles within the delivered 0 to 1 range', async () => {
  const directory = await mkdtemp(join(tmpdir(), 'atlas-tied-quantiles-'));
  try {
    const file = join(directory, 'synthetic.ndjson');
    const records = Array.from({ length: 100 }, (_, i) => ({ properties: { constant: 1, binary: i < 50 ? 0 : 1 } }));
    await writeFile(file, records.map(JSON.stringify).join('\n'));
    const result = await quantiles.readDataset(file, new Set(['constant', 'binary']));
    assert.deepEqual(result.thresholds.constant, Array(10).fill(1));
    assert.deepEqual(result.thresholds.binary, [0,0,0,0,0.5,1,1,1,1,1]);
  } finally { await rm(directory, { recursive: true, force: true }); }
});
