export type ScorePolicy = 'as_delivered' | 'legacy_minmax';
export function readPanelScore(
  rawValue: unknown,
  stats: { min: number; max: number } | undefined,
  scorePolicy: ScorePolicy
): number | null;
export function formatAtlasScore(value: number | null, hasActiveFeature?: boolean): string;
export function deliveredColorInput(attribute: string): unknown[];
