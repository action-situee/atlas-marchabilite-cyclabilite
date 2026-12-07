import { readFile } from 'node:fs/promises';
import { readReleaseEnvironment } from './release-config.mjs';
const values = readReleaseEnvironment(await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8'), process.env);
const manifest = JSON.parse(await readFile(new URL('../config/tile-release.json', import.meta.url), 'utf8'));
if (values.VITE_TILES_VERSION !== manifest.tilesVersion) throw new Error('Version de cache différente du manifeste de livraison.');
let failed = false;
for (const dataset of manifest.datasets) {
  try {
    const url = new URL(values[dataset.envKey]);
    url.searchParams.set('atlas_tiles_version', values.VITE_TILES_VERSION);
    const response = await fetch(url, { headers: { Range: 'bytes=0-126' }, signal: AbortSignal.timeout(15000) });
    const range = response.headers.get('content-range');
    // Cancel the body even if a misconfigured host ignores Range.
    await response.body?.cancel();
    const size = Number(/^bytes 0-126\/(\d+)$/.exec(range || '')?.[1]);
    if (response.status !== 206 || size !== dataset.bytes) throw new Error(`HTTP ${response.status}, taille ${size || 'inconnue'}, attendue ${dataset.bytes}`);
    console.log(`${dataset.filename} : requêtes partielles et taille conformes.`);
  } catch (error) {
    failed = true;
    console.error(`${dataset.filename} : ${error.message}`);
  }
}
if (failed) process.exitCode = 1;
else console.log('Précontrôle R2 réussi. Comparer aussi les SHA-256 du manifeste lors du téléversement ; ce contrôle partiel ne lit pas le contenu intégral.');
