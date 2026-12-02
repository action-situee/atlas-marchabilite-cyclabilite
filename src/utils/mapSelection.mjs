// Vector-tile features do not always expose an id. Keep an explicit geometry
// fallback rather than treating two missing ids as the same selected object.
export function featureSelectionKey(feature, support) {
  const source = feature.source ?? feature.layer?.source ?? '';
  const sourceLayer = feature.sourceLayer ?? feature.layer?.['source-layer'] ?? '';
  const identity = feature.id !== undefined && feature.id !== null
    ? ['id', feature.id]
    : ['rendered-feature', feature.properties ?? {}, feature.geometry ?? null];
  return JSON.stringify([support, source, sourceLayer, identity]);
}
