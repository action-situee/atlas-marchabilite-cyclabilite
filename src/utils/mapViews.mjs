import { readPanelScore } from './scores.mjs';

export const BINARY_VIEW_COLORS = Object.freeze({
  met: '#2E6A4A',
  unmet: '#B66A35',
  noData: '#B8B8B8'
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
