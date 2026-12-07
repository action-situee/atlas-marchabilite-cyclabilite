import { parseEnv } from 'node:util';

export function readReleaseEnvironment(toml, overrides = {}) {
  const block = toml.split(/^\[vars\]\s*$/m)[1]?.split(/^\[/m)[0];
  if (!block) throw new Error('Section [vars] absente de wrangler.toml.');
  // This section intentionally contains only simple quoted VITE_* strings.
  for (const line of block.split('\n').map((line) => line.trim()).filter((line) => line && !line.startsWith('#'))) {
    if (!/^VITE_[A-Z0-9_]+\s*=\s*"[^"\\]*"\s*$/.test(line)) {
      throw new Error('La section [vars] doit contenir des chaînes VITE_* simples.');
    }
  }
  const values = { ...parseEnv(block), ...Object.fromEntries(Object.entries(overrides).filter(([key]) => key.startsWith('VITE_'))) };
  const required = [
    'VITE_SITE_URL', 'VITE_MAP_STYLE_OPENFREEMAP_BRIGHT', 'VITE_PM_TILES_PERIMETER',
    ...['WALK_SEGMENT', 'WALK_CARREAU200', 'WALK_ZONETRAFIC', 'BIKE_SEGMENT', 'BIKE_CARREAU200', 'BIKE_INFRACOMMUNAL']
      .flatMap((key) => [`VITE_PM_TILES_${key}`, `VITE_PM_TILES_${key}_CANTONGE`])
  ];
  for (const key of required) {
    if (!values[key]) throw new Error(`Variable de production manquante : ${key}`);
  }
  for (const [key, value] of Object.entries(values)) {
    if (!value || !/(?:PM_TILES|TILEJSON|MAP_STYLE|GEOJSON_URL|THRESHOLDS_URL|SITE_URL)/.test(key) || /VERSION/.test(key)) continue;
    let url;
    try { url = new URL(value); } catch { throw new Error(`URL de production absolue requise : ${key}`); }
    if (url.protocol !== 'https:' || /^(?:localhost|127\.|0\.0\.0\.0|\[::1\])/.test(url.hostname)) {
      throw new Error(`URL HTTPS publique requise : ${key}`);
    }
    if (url.username || url.password) throw new Error(`Identifiants interdits dans une URL publique : ${key}`);
  }
  if (!values.VITE_TILES_VERSION || /local|dev/i.test(values.VITE_TILES_VERSION)) throw new Error('VITE_TILES_VERSION de production requise.');
  return values;
}
