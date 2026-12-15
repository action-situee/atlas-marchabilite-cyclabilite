import { readMapViewValue } from './mapViews.mjs';

function suppliedText(value) {
  return typeof value === 'string' && value.trim() !== '' ? value.trim() : null;
}

function suppliedIdentifier(value) {
  return typeof value === 'number' && Number.isFinite(value) ? String(value) : suppliedText(value);
}

// Only use fields observed in the delivered atlas datasets. No reverse geocoding
// or inference of street/commune names from coordinates or neighbouring objects.
export function describeAtlasFeature(properties, support, featureId) {
  const title = support === 'zoneTrafic'
    ? suppliedText(properties.unit_name) || suppliedText(properties.NOM) || 'Secteur'
    : support === 'carreau200' ? 'Maille de 200 m' : 'Tronçon de rue';
  const locality = suppliedText(properties.commune_name);
  const sourceIdentifier = support === 'zoneTrafic'
    ? properties.unit_id ?? properties.NUMERO ?? properties.OBJECTID
    : support === 'carreau200' ? properties.GRID_ID ?? properties.OBJECTID : properties.segment_id;
  return {
    title,
    locality: locality && locality !== title ? locality : null,
    identifier: suppliedIdentifier(sourceIdentifier) ?? suppliedIdentifier(featureId),
    support
  };
}

export function readFeatureComparisons(properties, views, support, masked = false) {
  return views.map((view) => {
    // Aggregated fractions cannot be interpreted as a segment's boolean gate.
    const applicable = view.kind !== 'binary' || support === 'segment';
    return {
      id: view.id, label: view.label, kind: view.kind, applicable,
      value: masked || !applicable ? null : readMapViewValue(properties[view.field], view)
    };
  });
}

// Intervals reproduce MapLibre's step expression: inclusive lower bound and
// exclusive upper bound. Repeated boundaries are retained as empty intervals.
export function buildLegendIntervals(thresholds, palette) {
  if (thresholds.length !== palette.length - 1 || thresholds.some((v, i) =>
    !Number.isFinite(v) || v < 0 || v > 1 || (i > 0 && v < thresholds[i - 1])
  )) return [];
  return palette.map((color, index) => {
    const min = index === 0 ? 0 : thresholds[index - 1];
    const max = index === thresholds.length ? 1 : thresholds[index];
    const upperInclusive = index === thresholds.length;
    return { color, min, max, upperInclusive, empty: min === max && !upperInclusive };
  });
}

// Share colour boundaries without changing the field whose scores are mapped.
export function quantileReferenceField(field, colorMode) {
  return colorMode === 'quantile-socle' && field === 'bike_index'
    ? 'bike_index_hierarchised' : field;
}

// MapLibre requires strictly ascending stops. For repeated quantiles, retain
// the final colour at that exact boundary, matching the interval legend.
export function buildColorStops(thresholds, palette) {
  const stops = [];
  thresholds.forEach((threshold, index) => {
    const color = palette[index + 1] || palette[palette.length - 1];
    if (stops.length && stops[stops.length - 2] === threshold) stops[stops.length - 1] = color;
    else stops.push(threshold, color);
  });
  return stops;
}
