// Scores are already computed upstream. Only the legacy display policy rescales them.
function toNumeric(value) {
  if (typeof value === 'number' && Number.isFinite(value)) return value;
  if (typeof value === 'string' && value.trim() !== '') {
    const parsed = Number(value);
    if (Number.isFinite(parsed)) return parsed;
  }
  return null;
}

export function readPanelScore(rawValue, stats, scorePolicy) {
  if (scorePolicy === 'as_delivered') {
    return typeof rawValue === 'number' && Number.isFinite(rawValue) && rawValue >= 0 && rawValue <= 1
      ? rawValue
      : null;
  }
  const value = toNumeric(rawValue);
  if (value === null) return 0;
  if (!stats || stats.max <= stats.min) return Math.max(0, Math.min(1, value));
  return Math.max(0, Math.min(1, (value - stats.min) / (stats.max - stats.min)));
}

// A numeric type assertion avoids MapLibre's to-number(null) === 0 coercion.
export function deliveredColorInput(attribute) {
  return ['number', ['get', attribute], -1];
}

export function formatAtlasScore(value, hasActiveFeature = true) {
  return hasActiveFeature && typeof value === 'number' && Number.isFinite(value)
    ? value.toFixed(2)
    : '—';
}
