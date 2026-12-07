export const OPENFREEMAP_BRIGHT_STYLE = 'https://tiles.openfreemap.org/styles/bright';
// Same credits as the public OpenFreeMap TileJSON, also supplied before it loads.
export const OPENFREEMAP_ATTRIBUTION = '<a href="https://openfreemap.org" target="_blank">OpenFreeMap</a> <a href="https://www.openmaptiles.org/" target="_blank">&copy; OpenMapTiles</a> Data from <a href="https://www.openstreetmap.org/copyright" target="_blank">OpenStreetMap</a>';

export function isOpenFreeMap(basemap) {
  return basemap === 'openFreeMapBright' || basemap === 'openFreeMap3d';
}

export function basemapExportCredits(basemap, fallbackLabel) {
  return isOpenFreeMap(basemap) ? [
    'OpenFreeMap · © OpenMapTiles · © contributeurs OpenStreetMap',
    'openstreetmap.org/copyright'
  ] : [`Attribution fond : ${basemap === 'none' ? 'aucun fond de carte' : fallbackLabel}`];
}

const isAtlasLayer = (layer) => /^(segments|carreau200|zones-|corridor|provelo|perimeter|atlas-pinned)/.test(layer.id);
const isTransport = (layer) => layer.type === 'line' && !isAtlasLayer(layer) && (
  /transportation|transport|road|street|highway/.test(layer['source-layer'] || '') ||
  /road|street|highway|motorway|trunk|primary|secondary|tertiary|rail|ferry|cablecar/.test(layer.id)
);
export const basemapTransportLayers = (layers) => layers.filter(isTransport);
export const basemapRoadLayers = (layers) => basemapTransportLayers(layers).filter((layer) =>
  !/rail|ferry|aerialway|cablecar|runway|aeroway/.test(layer.id)
);

// Route-number shields are separate from street names in Bright/OpenMapTiles.
// Also recognize ref expressions when a style uses different layer IDs.
export const basemapRoadReferenceLayers = (layers) => layers.filter((layer) => {
  if (layer.type !== 'symbol' || isAtlasLayer(layer)) return false;
  if (/(?:highway|road|motorway)[_-](?:shield|ref)(?:[-_]|$)/i.test(layer.id)) return true;
  if (layer['source-layer'] !== 'transportation_name') return false;
  const text = JSON.stringify(layer.layout?.['text-field'] ?? '');
  return /\{ref\}|\["get","ref"\]/.test(text);
});

// Explicit draw order shared by the interactive map and PNG renderer. Water
// covers aggregated cells, roads cover water, and the scored network plus
// transit/POI overlays remain legible above them. Preserve each group's order.
export function atlasLayerOrder(layers, mode, buildingLayerId) {
  const ids = new Set(layers.map((layer) => layer.id));
  const water = layers.filter((layer) => !isAtlasLayer(layer) && ['fill', 'line'].includes(layer.type) &&
    /water|lake|ocean|river|canal|stream|reservoir/.test(`${layer.id} ${layer['source-layer'] || ''}`));
  const transport = basemapTransportLayers(layers);
  const rail = transport.filter((layer) => /rail|ferry|cablecar/.test(layer.id));
  const symbols = layers.filter((layer) => !isAtlasLayer(layer) && layer.type === 'symbol');
  return [
    'zones-fill', 'zones-outline', 'carreau200-fill', 'carreau200-outline',
    ...water.map((layer) => layer.id),
    ...transport.map((layer) => layer.id),
    'segments-layer', 'segments-hit-area',
    ...rail.map((layer) => layer.id),
    buildingLayerId,
    ...symbols.map((layer) => layer.id),
    ...(mode === 'bikeability' ? [
      'corridor-mask-overview-fill', 'corridors-overview-hit-area', 'corridors-overview-halo', 'corridors-overview-outline',
      'provelo-mask-overview-fill', 'provelo-overview-hit-area', 'provelo-overview-halo', 'provelo-overview-outline'
    ] : []),
    'perimeter-casing', 'perimeter-outline', 'atlas-pinned-halo', 'atlas-pinned-outline'
  ].filter((id) => ids.has(id));
}
