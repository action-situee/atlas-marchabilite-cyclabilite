import type { AtlasClassDefinition, AtlasMapView, AtlasScorePolicy } from '../src/config/modes';
export interface ParsedCatalog {
  indexField: string;
  scorePolicy: AtlasScorePolicy;
  classes: AtlasClassDefinition[];
  classOrder: string[];
  mapViews: AtlasMapView[];
}
export function parseCsv(text: string): string[][];
export function readCatalog(text: string, sourceName?: string): ParsedCatalog;
export function getCatalogAttributeKeys(catalog: ParsedCatalog): Set<string>;
