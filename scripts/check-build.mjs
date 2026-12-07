import { readdir, readFile, stat } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../build/', import.meta.url));
async function walk(dir) {
  for (const entry of await readdir(dir, { withFileTypes: true })) {
    const file = path.join(dir, entry.name);
    if (entry.name.startsWith('.') || /\.(?:pmtiles|mbtiles|parquet|pbf|map)$/i.test(entry.name)) throw new Error(`Artefact privé ou volumineux dans le build : ${file}`);
    if (entry.isDirectory()) await walk(file);
    else if ((await stat(file)).size >= 25 * 1024 * 1024) throw new Error(`Fichier trop volumineux pour Pages : ${file}`);
  }
}
await walk(root);
for (const route of ['index.html', 'cyclabilite/index.html', 'marchabilite/index.html', '_headers', 'data/attribute_thresholds.json']) await readFile(path.join(root, route));
console.log('Build contrôlé : routes et fichiers statiques présents ; aucun fichier de tuiles ou source map.');
