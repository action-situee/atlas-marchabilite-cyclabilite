import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { readReleaseEnvironment } from './release-config.mjs';
const source = await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
const manifest = JSON.parse(await readFile(new URL('../config/tile-release.json', import.meta.url), 'utf8'));
test('release resolves all twelve sources and its explicit tile cache version from the tracked configuration', () => {
  const env = readReleaseEnvironment(source);
  assert.equal(Object.keys(env).filter((key) => /^VITE_PM_TILES_(WALK|BIKE)_/.test(key)).length, 12);
  assert.equal(env.VITE_TILES_VERSION, manifest.tilesVersion);
  for (const dataset of manifest.datasets) {
    assert.ok(new URL(env[dataset.envKey]).pathname.endsWith(`/releases/${manifest.tilesVersion}/${dataset.filename}`));
  }
});
test('release rejects local URLs, credentials and missing sources before building', () => {
  for (const value of ['/tiles/local.pmtiles', 'http://localhost:5174/local.pmtiles', 'https://user:password@example.org/tiles']) {
    assert.throws(() => readReleaseEnvironment(source, { VITE_PM_TILES_BIKE_SEGMENT: value }));
  }
  assert.throws(() => readReleaseEnvironment(source, { VITE_PM_TILES_BIKE_SEGMENT: '' }));
});
test('only explicit VITE overrides are accepted and local cache versions fail closed', () => {
  const env = readReleaseEnvironment(source, { VITE_PM_TILES_BIKE_SEGMENT: 'https://example.org/v2.pmtiles', PRIVATE_TOKEN: 'private' });
  assert.equal(env.VITE_PM_TILES_BIKE_SEGMENT, 'https://example.org/v2.pmtiles');
  assert.equal(env.PRIVATE_TOKEN, undefined);
  assert.throws(() => readReleaseEnvironment(source, { VITE_TILES_VERSION: 'local-dev' }));
});
test('unsupported TOML and absent configuration cannot silently produce a release', () => {
  assert.throws(() => readReleaseEnvironment(''));
  assert.throws(() => readReleaseEnvironment(source.replace('"https://active.situee.ch"', '["https://active.situee.ch"]')));
});
