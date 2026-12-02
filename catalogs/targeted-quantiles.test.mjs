import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, writeFile, readFile, rm, mkdir, readdir } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import quantiles from '../tiling/compute_quantiles.js';

const selection = { mode: 'bikeability', territory: 'grandGeneve' };
const names = ['bike_agglo_segment', 'bike_agglo_carreau200', 'bike_agglo_infracommunal'];
const oldEntry = { thresholds: { obsolete_field: [0.2, 0.4] }, stats: {}, source: 'previous.ndjson' };
const baseline = {
  schemaVersion: 1, valueSpace: 'color', generatedAt: 'previous-date', source: 'previous-source',
  provenance: { delivery: 'preserve-this-root-metadata' },
  modes: {
    walkability: { grandGeneve: { segment: { note: 'untouched-walk-GG' } }, cantonGeneve: { segment: { note: 'untouched-walk-GE' } } },
    bikeability: {
      grandGeneve: { segment: oldEntry, carreau200: oldEntry, zoneTrafic: oldEntry, customScale: { note: 'untouched-extension' } },
      cantonGeneve: { segment: { note: 'untouched-bike-GE' } }
    }
  }
};

async function fixture(run) {
  const directory = await mkdtemp(join(tmpdir(), 'atlas-targeted-thresholds-'));
  try {
    const tmpDir = join(directory, 'intermediate', 'tmp');
    const outputPath = join(directory, 'output', 'thresholds.json');
    await mkdir(tmpDir, { recursive: true });
    await mkdir(join(directory, 'output'));
    await writeFile(outputPath, JSON.stringify(baseline));
    const data = Array.from({ length: 11 }, (_, i) => JSON.stringify({ properties: { score: i / 10 } })).join('\n');
    for (const name of names) await writeFile(join(tmpDir, `${name}.ndjson`), data);
    const options = {
      selection, tmpDir, outputPath, rootDir: directory,
      catalogs: { bikeability: { grandGeneve: {} } },
      getAttributeKeys: () => new Set(['score']),
      now: () => 'new-date', log: () => {}, warn: () => {}
    };
    await run({ directory, tmpDir, outputPath, data, options });
  } finally {
    await rm(directory, { recursive: true, force: true });
  }
}

test('CLI selects exactly the three scales and rejects invalid, missing, duplicate and unknown options', () => {
  assert.deepEqual(quantiles.parseArgs(['--mode', 'bikeability', '--territory', 'grandGeneve']), selection);
  assert.deepEqual(quantiles.selectDatasets(selection).map((row) => row[3]), names);
  assert.equal(quantiles.selectDatasets({}).length, 12);
  for (const args of [
    ['--mode', 'cyclability'], ['--territory', 'AggloGG'], ['--mode'],
    ['--mode', '--territory', 'grandGeneve'], ['--mode', 'bikeability', '--mode', 'walkability'], ['--unknown', 'value']
  ]) assert.throws(() => quantiles.parseArgs(args));
});

test('targeted update replaces only the three selected entries and preserves all other data exactly', async () => fixture(async ({ outputPath, options }) => {
  const updated = await quantiles.updateManifest(options);
  assert.deepEqual(updated.modes.walkability, baseline.modes.walkability);
  assert.deepEqual(updated.modes.bikeability.cantonGeneve, baseline.modes.bikeability.cantonGeneve);
  assert.deepEqual(updated.modes.bikeability.grandGeneve.customScale, baseline.modes.bikeability.grandGeneve.customScale);
  assert.deepEqual(updated.provenance, baseline.provenance);
  assert.equal(updated.generatedAt, 'new-date');
  for (const scale of ['segment', 'carreau200', 'zoneTrafic']) {
    const entry = updated.modes.bikeability.grandGeneve[scale];
    assert.deepEqual(entry.thresholds.score, [0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1]);
    assert.equal(entry.thresholds.obsolete_field, undefined);
    assert.equal(entry.stats.score.count, 11);
  }
  assert.deepEqual(JSON.parse(await readFile(outputPath, 'utf8')), updated);
}));

test('missing selected NDJSON rejects the update without changing any bytes of the output', async () => fixture(async ({ tmpDir, outputPath, options }) => {
  const before = await readFile(outputPath);
  await rm(join(tmpDir, 'bike_agglo_infracommunal.ndjson'));
  await assert.rejects(quantiles.updateManifest(options), /Missing NDJSON.*zoneTrafic/);
  assert.deepEqual(await readFile(outputPath), before);
}));

test('a malformed later NDJSON cannot leave a partially updated output or a temporary file', async () => fixture(async ({ directory, tmpDir, outputPath, options }) => {
  const before = await readFile(outputPath);
  await writeFile(join(tmpDir, 'bike_agglo_infracommunal.ndjson'), '{invalid');
  await assert.rejects(quantiles.updateManifest(options));
  assert.deepEqual(await readFile(outputPath), before);
  assert.deepEqual(await readdir(join(directory, 'output')), ['thresholds.json']);
}));

test('targeted updates require a valid existing manifest and never replace an unsupported manifest', async () => fixture(async ({ outputPath, options }) => {
  await rm(outputPath);
  await assert.rejects(quantiles.updateManifest(options), /requires an existing/);
  for (const value of [{}, { ...baseline, schemaVersion: 999 }, { ...baseline, modes: { bikeability: [] } }]) {
    const original = JSON.stringify(value);
    await writeFile(outputPath, original);
    await assert.rejects(quantiles.updateManifest(options), /manifest|Manifest/);
    assert.equal(await readFile(outputPath, 'utf8'), original);
  }
}));

test('unfiltered updates refuse to remove an existing entry whose NDJSON is missing', async () => fixture(async ({ outputPath, options }) => {
  const before = await readFile(outputPath);
  await assert.rejects(quantiles.updateManifest({ ...options, selection: {} }), /Missing NDJSON.*walkability/);
  assert.deepEqual(await readFile(outputPath), before);
}));

test('unfiltered updates still calculate all twelve datasets when they are available', async () => fixture(async ({ tmpDir, data, options }) => {
  const catalogs = {};
  for (const [mode, territory, , basename] of quantiles.selectDatasets()) {
    catalogs[mode] ||= {};
    catalogs[mode][territory] = {};
    await writeFile(join(tmpDir, `${basename}.ndjson`), data);
  }
  const updated = await quantiles.updateManifest({ ...options, selection: {}, catalogs });
  for (const mode of ['walkability', 'bikeability']) {
    for (const territory of ['grandGeneve', 'cantonGeneve']) {
      assert.deepEqual(Object.keys(updated.modes[mode][territory]), ['segment', 'carreau200', 'zoneTrafic']);
      assert.equal(updated.modes[mode][territory].segment.stats.score.count, 11);
    }
  }
}));

test('CLI uses isolated environment output/input locations and fails safely for an invalid selection', async () => fixture(async ({ directory, outputPath }) => {
  const before = await readFile(outputPath);
  const result = spawnSync(process.execPath, ['tiling/compute_quantiles.js', '--mode', 'invalid'], {
    cwd: new URL('..', import.meta.url), encoding: 'utf8',
    env: { ...process.env, ATLAS_TILING_OUT_DIR: join(directory, 'intermediate'), ATLAS_THRESHOLD_OUTPUT: outputPath }
  });
  assert.notEqual(result.status, 0);
  assert.match(result.stderr, /Invalid mode/);
  assert.deepEqual(await readFile(outputPath), before);
}));

test('valid CLI updates only the isolated output from the isolated staging NDJSON directory', async () => fixture(async ({ directory, tmpDir, outputPath }) => {
  const data = Array.from({ length: 11 }, (_, i) => JSON.stringify({ properties: {
    bike_index: i / 10, bike_index_hierarchised: i / 10, bike_index_unweighted: i / 10
  } })).join('\n');
  for (const name of names) await writeFile(join(tmpDir, `${name}.ndjson`), data);
  const result = spawnSync(process.execPath, ['tiling/compute_quantiles.js', '--mode', 'bikeability', '--territory', 'grandGeneve'], {
    cwd: new URL('..', import.meta.url), encoding: 'utf8',
    env: { ...process.env, ATLAS_TILING_OUT_DIR: join(directory, 'intermediate'), ATLAS_THRESHOLD_OUTPUT: outputPath }
  });
  assert.equal(result.status, 0, result.stderr);
  const updated = JSON.parse(await readFile(outputPath, 'utf8'));
  assert.deepEqual(updated.modes.walkability, baseline.modes.walkability);
  assert.deepEqual(updated.modes.bikeability.cantonGeneve, baseline.modes.bikeability.cantonGeneve);
  assert.ok(updated.modes.bikeability.grandGeneve.segment.source.endsWith('bike_agglo_segment.ndjson'));
  assert.ok(Object.values(updated.modes.bikeability.grandGeneve.segment.stats).some((stats) => stats.count === 11));
}));
