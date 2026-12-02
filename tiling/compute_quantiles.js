#!/usr/bin/env node

const fs = require('fs');
const path = require('path');
const readline = require('readline');
const { pathToFileURL } = require('url');

const ROOT_DIR = path.resolve(__dirname, '..');
const TMP_DIR = path.join(process.env.ATLAS_TILING_OUT_DIR || path.join(ROOT_DIR, 'data_tiles'), 'tmp');
const OUTPUT_PATH = process.env.ATLAS_THRESHOLD_OUTPUT || path.join(ROOT_DIR, 'public', 'data', 'attribute_thresholds.json');
const PALETTE_STEPS = 10;

const DATASETS = [
  ['walkability', 'grandGeneve', 'segment', 'walk_agglo_segment'],
  ['walkability', 'grandGeneve', 'carreau200', 'walk_agglo_carreau200'],
  ['walkability', 'grandGeneve', 'zoneTrafic', 'walk_agglo_infracommunal'],
  ['walkability', 'cantonGeneve', 'segment', 'walk_canton_segment'],
  ['walkability', 'cantonGeneve', 'carreau200', 'walk_canton_carreau200'],
  ['walkability', 'cantonGeneve', 'zoneTrafic', 'walk_canton_infracommunal'],
  ['bikeability', 'grandGeneve', 'segment', 'bike_agglo_segment'],
  ['bikeability', 'grandGeneve', 'carreau200', 'bike_agglo_carreau200'],
  ['bikeability', 'grandGeneve', 'zoneTrafic', 'bike_agglo_infracommunal'],
  ['bikeability', 'cantonGeneve', 'segment', 'bike_canton_segment'],
  ['bikeability', 'cantonGeneve', 'carreau200', 'bike_canton_carreau200'],
  ['bikeability', 'cantonGeneve', 'zoneTrafic', 'bike_canton_infracommunal']
];

function toNumeric(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : null;
  }
  return null;
}

function quantileThresholds(values) {
  if (values.length < 10) return null;

  const sorted = [...values].sort((a, b) => a - b);
  const thresholds = [];

  for (let i = 1; i <= PALETTE_STEPS; i += 1) {
    const p = i / PALETTE_STEPS;
    const pos = (sorted.length - 1) * p;
    const lower = Math.floor(pos);
    const upper = Math.ceil(pos);
    const weight = pos - lower;
    const value = sorted[lower] * (1 - weight) + sorted[upper] * weight;
    thresholds.push(Number(value.toFixed(6)));
  }

  for (let i = 1; i < thresholds.length; i += 1) {
    if (thresholds[i] <= thresholds[i - 1]) {
      thresholds[i] = Number((thresholds[i - 1] + 1e-6).toFixed(6));
    }
  }

  return thresholds;
}

function stats(values) {
  if (values.length === 0) return { count: 0, min: 0, max: 1, mean: 0.5 };
  let min = Infinity;
  let max = -Infinity;
  let sum = 0;

  for (const value of values) {
    if (value < min) min = value;
    if (value > max) max = value;
    sum += value;
  }

  return {
    count: values.length,
    min: Number(min.toFixed(6)),
    max: Number(max.toFixed(6)),
    mean: Number((sum / values.length).toFixed(6))
  };
}

async function readDataset(filePath, keys) {
  const rawValues = {};
  const colorValues = {};
  const stream = fs.createReadStream(filePath, { encoding: 'utf8' });
  const lines = readline.createInterface({
    input: stream,
    crlfDelay: Infinity
  });

  for await (const line of lines) {
    if (!line.trim()) continue;

    const feature = JSON.parse(line);
    const props = feature.properties || {};

    for (const key of keys) {
      const rawValue = toNumeric(props[key]);
      if (rawValue === null || rawValue < 0 || rawValue > 1) continue;

      if (!rawValues[key]) rawValues[key] = [];
      if (!colorValues[key]) colorValues[key] = [];

      rawValues[key].push(rawValue);
      colorValues[key].push(rawValue);
    }
  }

  const thresholds = {};
  const rawStats = {};

  for (const [key, values] of Object.entries(rawValues)) {
    rawStats[key] = stats(values);
  }

  for (const [key, values] of Object.entries(colorValues)) {
    const fieldThresholds = quantileThresholds(values);
    if (fieldThresholds) thresholds[key] = fieldThresholds;
  }

  return { thresholds, stats: rawStats };
}

function parseArgs(args) {
  const selection = {};
  for (let i = 0; i < args.length; i += 1) {
    const option = args[i];
    const key = { '--mode': 'mode', '--territory': 'territory' }[option];
    if (!key) throw new Error(`Unknown option: ${option}`);
    if (selection[key] !== undefined) throw new Error(`Duplicate option: ${option}`);
    const value = args[++i];
    if (!value || value.startsWith('--')) throw new Error(`Missing value for ${option}`);
    selection[key] = value;
  }
  selectDatasets(selection);
  return selection;
}

function selectDatasets(selection = {}) {
  for (const [key, index] of [['mode', 0], ['territory', 1]]) {
    if (selection[key] !== undefined && !DATASETS.some((dataset) => dataset[index] === selection[key])) {
      throw new Error(`Invalid ${key}: ${selection[key]}`);
    }
  }
  return DATASETS.filter(([mode, territory]) =>
    (selection.mode === undefined || selection.mode === mode) &&
    (selection.territory === undefined || selection.territory === territory)
  );
}

function validateManifest(manifest) {
  const isRecord = (value) => value && typeof value === 'object' && !Array.isArray(value);
  if (!isRecord(manifest) || manifest.schemaVersion !== 1 || manifest.valueSpace !== 'color' || !isRecord(manifest.modes)) {
    throw new Error('Existing threshold manifest has an unsupported structure');
  }
  for (const territories of Object.values(manifest.modes)) {
    if (!isRecord(territories)) throw new Error('Invalid manifest mode');
    for (const scales of Object.values(territories)) {
      if (!isRecord(scales)) throw new Error('Invalid manifest territory');
    }
  }
}

async function updateManifest({
  selection = {}, catalogs, getAttributeKeys,
  tmpDir = TMP_DIR, outputPath = OUTPUT_PATH, rootDir = ROOT_DIR,
  now = () => new Date().toISOString(), log = console.log, warn = console.warn
}) {
  const datasets = selectDatasets(selection);
  const targeted = selection.mode !== undefined || selection.territory !== undefined;
  const existing = fs.existsSync(outputPath) ? JSON.parse(fs.readFileSync(outputPath, 'utf8')) : null;
  if (targeted && !existing) throw new Error('A targeted update requires an existing threshold manifest');
  if (existing) validateManifest(existing);

  // Preflight every selected input before calculating or writing anything.
  const inputs = [];
  for (const dataset of datasets) {
    const [mode, territory, scale, basename] = dataset;
    const filePath = path.join(tmpDir, `${basename}.ndjson`);
    if (!fs.existsSync(filePath)) {
      if (targeted || existing?.modes?.[mode]?.[territory]?.[scale]) {
        throw new Error(`Missing NDJSON for ${mode}/${territory}/${scale}: ${filePath}`);
      }
      warn(`[compute_quantiles] Skip ${mode}/${territory}/${scale}: ${path.relative(rootDir, filePath)} not found`);
      continue;
    }
    inputs.push({ dataset, filePath });
  }
  if (inputs.length === 0) throw new Error('No NDJSON datasets found; manifest was not changed');

  const manifest = targeted ? structuredClone(existing) : {
    schemaVersion: 1, valueSpace: 'color', modes: {}
  };
  manifest.generatedAt = now();
  manifest.source = 'tiling/compute_quantiles.js';
  for (const { dataset: [mode, territory, scale], filePath } of inputs) {
    const result = await readDataset(filePath, getAttributeKeys(catalogs[mode][territory]));
    manifest.modes[mode] ||= {};
    manifest.modes[mode][territory] ||= {};
    manifest.modes[mode][territory][scale] = { ...result, source: path.relative(rootDir, filePath) };
    log(`[compute_quantiles] ${mode}/${territory}/${scale}: ${Object.keys(result.thresholds).length} threshold fields`);
  }

  // Rename only after every dataset is successfully read and calculated.
  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  const temporaryDirectory = fs.mkdtempSync(path.join(path.dirname(outputPath), '.thresholds-'));
  try {
    const temporaryPath = path.join(temporaryDirectory, 'manifest.json');
    fs.writeFileSync(temporaryPath, `${JSON.stringify(manifest, null, 2)}\n`);
    fs.renameSync(temporaryPath, outputPath);
  } finally {
    fs.rmSync(temporaryDirectory, { recursive: true, force: true });
  }
  log(`[compute_quantiles] Wrote ${path.relative(rootDir, outputPath)}`);
  return manifest;
}

async function main() {
  // Reject invalid arguments before opening catalogs or datasets.
  const selection = parseArgs(process.argv.slice(2));
  const { loadCatalogs } = await import(pathToFileURL(path.join(ROOT_DIR, 'catalogs', 'load-catalogs.mjs')).href);
  const { getCatalogAttributeKeys } = await import(pathToFileURL(path.join(ROOT_DIR, 'catalogs', 'read-catalog.mjs')).href);
  await updateManifest({ selection, catalogs: loadCatalogs(), getAttributeKeys: getCatalogAttributeKeys });
}

module.exports = { readDataset, parseArgs, selectDatasets, updateManifest };

if (require.main === module) {
  main().catch((error) => {
    console.error(error);
    process.exit(1);
  });
}
