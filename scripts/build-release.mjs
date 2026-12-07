import { readFile } from 'node:fs/promises';
import { readReleaseEnvironment } from './release-config.mjs';
import { build } from 'vite';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const toml = await readFile(new URL('../wrangler.toml', import.meta.url), 'utf8');
const values = readReleaseEnvironment(toml, process.env);
Object.assign(process.env, values);
// Ignore .env.local entirely: a release must never silently use local tiles.
await build({ root, envDir: false });
for (const script of ['prepare-public.mjs', 'generate-seo.mjs', 'check-build.mjs']) {
  const result = spawnSync(process.execPath, [fileURLToPath(new URL(script, import.meta.url))], { cwd: root, env: process.env, stdio: 'inherit' });
  if (result.status !== 0) process.exit(result.status || 1);
}
