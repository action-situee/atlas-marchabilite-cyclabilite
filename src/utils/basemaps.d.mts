export const OPENFREEMAP_BRIGHT_STYLE: string;
export const OPENFREEMAP_ATTRIBUTION: string;
export function isOpenFreeMap(basemap: string): boolean;
export function basemapExportCredits(basemap: string, fallbackLabel: string): string[];
export interface BasemapLayer { id: string; type: string; 'source-layer'?: string; layout?: Record<string, unknown>; }
export function basemapTransportLayers<T extends BasemapLayer>(layers: T[]): T[];
export function basemapRoadLayers<T extends BasemapLayer>(layers: T[]): T[];
export function basemapRoadReferenceLayers<T extends BasemapLayer>(layers: T[]): T[];
export function atlasLayerOrder(layers: BasemapLayer[], mode: string, buildingLayerId: string): string[];
