import { cp, mkdir } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
await mkdir(path.join(root, 'build'), { recursive: true });
// Data archives belong on R2. Never include local tile artifacts in Pages.
await cp(path.join(root, 'public'), path.join(root, 'build'), {
  recursive: true,
  filter: (source) => {
    const relative = path.relative(path.join(root, 'public'), source);
    return !relative.split(path.sep).includes('tiles')
      && !/\.(?:pmtiles|mbtiles|parquet|pbf|map)$/i.test(source)
      && !path.basename(source).startsWith('.');
  }
});
