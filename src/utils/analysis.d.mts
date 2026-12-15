import type { AtlasFeatureIdentity, AtlasMapReading, AtlasMapView, AtlasScale } from '../config/modes';
export function describeAtlasFeature(properties: Record<string, unknown>, support: AtlasScale, featureId?: unknown): AtlasFeatureIdentity;
export function readFeatureComparisons(properties: Record<string, unknown>, views: AtlasMapView[], support: AtlasScale, masked?: boolean): AtlasMapReading[];
export interface LegendInterval { color: string; min: number; max: number; upperInclusive: boolean; empty: boolean; }
export function buildLegendIntervals(thresholds: number[], palette: string[]): LegendInterval[];

export function quantileReferenceField(field: string, colorMode: import('../colors').AtlasColorMode): string;

export function buildColorStops(thresholds: number[], palette: string[]): Array<number | string>;
