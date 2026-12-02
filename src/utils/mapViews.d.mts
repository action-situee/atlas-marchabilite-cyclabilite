export const BINARY_VIEW_COLORS: Readonly<{ met: string; unmet: string; noData: string }>;
export function readBinaryValue(value: unknown): 0 | 1 | null;
export function readMapViewValue(value: unknown, view?: { kind: 'score' | 'binary' } | null): number | null;
export function binaryColorExpression(field: string, maskField?: string): unknown[];
