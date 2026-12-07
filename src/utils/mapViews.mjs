import { readPanelScore } from './scores.mjs';

export const BINARY_VIEW_COLORS = Object.freeze({
  met: '#087F4E',
  unmet: '#D43D35',
  noData: '#75808A'
});

export function readBinaryValue(value) {
  if (value === true || value === 1) return 1;
  if (value === false || value === 0) return 0;
  return null;
}

export function readMapViewValue(value, view) {
  return view?.kind === 'binary'
    ? readBinaryValue(value)
    : readPanelScore(value, undefined, 'as_delivered');
}

export function binaryColorExpression(field, maskField) {
  const value = ['get', field];
  return [
    'case',
    ...(maskField ? [
      ['any', ['==', ['get', maskField], true], ['==', ['get', maskField], 1]],
      BINARY_VIEW_COLORS.noData
    ] : []),
    ['any', ['==', value, true], ['==', value, 1]], BINARY_VIEW_COLORS.met,
    ['any', ['==', value, false], ['==', value, 0]], BINARY_VIEW_COLORS.unmet,
    BINARY_VIEW_COLORS.noData
  ];
}

// A boolean map is a diagnostic view. Its companion numeric score remains
// the delivered infrastructure/security-priority index, never the boolean.
export function resolveGlobalScoreView(views, selectedView) {
  if (!selectedView) return null;
  if (selectedView.kind === 'score') return selectedView;
  return views.find((view) => view.id === 'hierarchised' && view.kind === 'score') || null;
}
