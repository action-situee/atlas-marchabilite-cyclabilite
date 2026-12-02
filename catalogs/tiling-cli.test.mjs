import assert from 'node:assert/strict';
import test from 'node:test';
import { mkdtemp, mkdir, readFile, writeFile, chmod, copyFile, rm, access } from 'node:fs/promises';
import { join } from 'node:path';
import { tmpdir } from 'node:os';
import { spawnSync } from 'node:child_process';

// Execute copied scripts in an isolated miniature repository. All geographic
// inputs and tools are synthetic; no project datasets or real tiling tools run.
async function fixture(run) {
  const root = await mkdtemp(join(tmpdir(), 'atlas-tiling-cli-'));
  try {
    const scripts = join(root, 'tiling'), bin = join(root, 'bin');
    await mkdir(scripts);
    await mkdir(bin);
    for (const name of ['make_tiles.sh', 'make_carreau200_strict.sh']) {
      await copyFile(new URL(`../tiling/${name}`, import.meta.url), join(scripts, name));
    }
    const tracePath = join(root, 'calls.jsonl');
    const mock = `#!${process.execPath}
const fs = require('node:fs'), path = require('node:path'), cp = require('node:child_process');
const tool = path.basename(process.argv[1]), args = process.argv.slice(2);
fs.appendFileSync(process.env.ATLAS_TEST_TRACE, JSON.stringify({ tool, args }) + '\\n');
let output;
if (tool === 'ogr2ogr') output = args[2];
if (tool === 'tippecanoe') output = args[args.indexOf('-o') + 1];
if (tool === 'pmtiles') output = args[2];
if (output) { fs.mkdirSync(path.dirname(output), { recursive: true }); fs.writeFileSync(output, 'synthetic-output'); }
if (tool === 'mkdir') cp.execFileSync('/bin/mkdir', args);
`;
    for (const name of ['ogr2ogr', 'tippecanoe', 'pmtiles', 'node', 'mkdir']) {
      const tool = join(bin, name);
      await writeFile(tool, mock);
      await chmod(tool, 0o755);
    }
    const raw = join(root, 'synthetic-inputs'), out = join(root, 'staging'), tiles = join(root, 'staged-tiles');
    const env = {
      ...process.env, PATH: `${bin}:/usr/bin:/bin`, ATLAS_TEST_TRACE: tracePath,
      ATLAS_TILING_RAW_DIR: raw, ATLAS_TILING_OUT_DIR: out,
      ATLAS_TILING_PUBLIC_TILES_DIR: tiles, ATLAS_THRESHOLD_OUTPUT: join(root, 'synthetic-thresholds.json')
    };
    const execute = (args) => spawnSync('/bin/bash', [join(scripts, 'make_tiles.sh'), ...args], { cwd: root, env, encoding: 'utf8' });
    const calls = async () => {
      try { return (await readFile(tracePath, 'utf8')).trim().split('\n').filter(Boolean).map((line) => JSON.parse(line)); }
      catch (error) { if (error.code === 'ENOENT') return []; throw error; }
    };
    await run({ root, raw, out, tiles, execute, calls });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

test('invalid targeting is rejected before mkdir or tool execution', async (t) => {
  const cases = [
    { args: ['--mode', ''], message: /Missing value for --mode/ },
    { args: ['--territory', ''], message: /Missing value for --territory/ },
    { args: ['--mode'], message: /Missing value for --mode/ },
    { args: ['--territory'], message: /Missing value for --territory/ },
    { args: ['--mode', '--territory', 'grandGeneve'], message: /Missing value for --mode/ },
    { args: ['--territory', '--mode', 'bikeability'], message: /Missing value for --territory/ },
    { args: ['--mode', 'bikeability', '--mode', 'walkability'], message: /Duplicate option: --mode/ },
    { args: ['--territory', 'grandGeneve', '--territory', 'cantonGeneve'], message: /Duplicate option: --territory/ },
    { args: ['--mode', 'cyclability'], message: /Invalid mode/ },
    { args: ['--territory', 'AggloGG'], message: /Invalid territory/ },
    { args: ['--unknown', 'value'], message: /Unknown argument/ }
  ];
  for (const item of cases) await t.test(JSON.stringify(item.args), () => fixture(async ({ root, out, tiles, execute, calls }) => {
    const result = execute(item.args);
    assert.equal(result.status, 2, result.stderr);
    assert.match(result.stderr, item.message);
    assert.deepEqual(await calls(), []);
    for (const directory of [out, tiles, join(root, 'public')]) await assert.rejects(access(directory), { code: 'ENOENT' });
  }));
});

async function populateInputs(raw) {
  for (const index of ['walkability', 'cyclability']) {
    for (const territory of ['AggloGG', 'CantonGE']) {
      const directory = join(raw, index, territory);
      await mkdir(directory, { recursive: true });
      for (const name of ['step3_index.parquet', 'step3_aggregated_index_carreau200.parquet', 'step3_aggregated_index_gg_infra_communal.parquet', 'step3_aggregated_index_girec.parquet']) {
        await writeFile(join(directory, name), 'synthetic-input');
      }
    }
  }
  await mkdir(join(raw, 'perimeter'));
  await writeFile(join(raw, 'perimeter', 'CAD_LIMITE_CANTON_SANS_LAC.parquet'), 'synthetic-perimeter-input');
  await writeFile(join(raw, 'perimeter', 'points_noirs_provelo.geojson'), 'synthetic-provelo-input');
}

test('filtered commands preserve all unselected files and do not process PROVELO or perimeter', async (t) => {
  for (const { args, prefixes } of [
    { args: ['--mode', 'bikeability', '--territory', 'grandGeneve'], prefixes: ['bike_agglo'] },
    { args: ['--mode', 'bikeability'], prefixes: ['bike_agglo', 'bike_canton'] },
    { args: ['--territory', 'grandGeneve'], prefixes: ['walk_agglo', 'bike_agglo'] }
  ]) await t.test(args.join(' '), () => fixture(async ({ root, raw, out, tiles, execute, calls }) => {
    await populateInputs(raw);
    await mkdir(out);
    await mkdir(tiles);
    const perimeterDirectory = join(root, 'public', 'data', 'perimeter');
    await mkdir(perimeterDirectory, { recursive: true });
    const sentinel = join(perimeterDirectory, 'points_noirs_provelo.geojson');
    await writeFile(sentinel, 'preserve-provelo');
    await writeFile(join(tiles, 'canton_perimeter.pmtiles'), 'preserve-perimeter');
    const allPrefixes = ['walk_agglo', 'walk_canton', 'bike_agglo', 'bike_canton'];
    for (const prefix of allPrefixes) for (const scale of ['segment', 'carreau200', 'infracommunal']) {
      await writeFile(join(tiles, `${prefix}_${scale}.pmtiles`), `preserve-${prefix}`);
    }
    const result = execute(args);
    assert.equal(result.status, 0, result.stderr);
    const trace = await calls();
    const thresholdCalls = trace.filter((entry) => entry.tool === 'node');
    assert.equal(thresholdCalls.length, 1);
    assert.deepEqual(thresholdCalls[0].args.slice(1), args);
    for (const call of trace) {
      assert.ok(!call.args.some((arg) => arg.includes('provelo') || arg.includes('canton_perimeter') || arg === perimeterDirectory), JSON.stringify(call));
    }
    assert.equal(await readFile(sentinel, 'utf8'), 'preserve-provelo');
    assert.equal(await readFile(join(tiles, 'canton_perimeter.pmtiles'), 'utf8'), 'preserve-perimeter');
    for (const prefix of allPrefixes) for (const scale of ['segment', 'carreau200', 'infracommunal']) {
      assert.equal(await readFile(join(tiles, `${prefix}_${scale}.pmtiles`), 'utf8'), prefixes.includes(prefix) ? 'synthetic-output' : `preserve-${prefix}`);
    }
  }));
});

test('a selected dataset missing a support fails before changing any tile', () => fixture(async ({ raw, tiles, execute, calls }) => {
  await populateInputs(raw);
  await rm(join(raw, 'cyclability', 'AggloGG', 'step3_aggregated_index_carreau200.parquet'));
  await mkdir(tiles);
  await writeFile(join(tiles, 'bike_agglo_segment.pmtiles'), 'preserve');
  const result = execute(['--mode', 'bikeability', '--territory', 'grandGeneve']);
  assert.equal(result.status, 1);
  assert.match(result.stderr, /Missing targeted input/);
  assert.ok(!(await calls()).some((call) => ['ogr2ogr', 'tippecanoe', 'pmtiles', 'node'].includes(call.tool)));
  assert.equal(await readFile(join(tiles, 'bike_agglo_segment.pmtiles'), 'utf8'), 'preserve');
}));
