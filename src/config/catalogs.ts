import walkGG from '../../catalogs/walkability/AggloGG/attributes.csv?raw';
import walkGE from '../../catalogs/walkability/CantonGE/attributes.csv?raw';
import bikeGG from '../../catalogs/cyclability/AggloGG/attributes.csv?raw';
import bikeGE from '../../catalogs/cyclability/CantonGE/attributes.csv?raw';
import bikeGGViews from '../../catalogs/cyclability/AggloGG/map_views.json?raw';
import { readCatalog } from '../../catalogs/read-catalog.mjs';
import { readMapViews } from '../../catalogs/read-map-views.mjs';
import type { AnalysisTerritory, AtlasClassDefinition, AtlasMode, AtlasScorePolicy, AtlasMapView } from './modes';

interface AttributeCatalog {
  indexField: string;
  scorePolicy: AtlasScorePolicy;
  classes: AtlasClassDefinition[];
  classOrder: string[];
  mapViews: AtlasMapView[];
}

export const ATTRIBUTE_CATALOGS: Record<AtlasMode, Record<AnalysisTerritory, AttributeCatalog>> = {
  walkability: {
    grandGeneve: readCatalog(walkGG, 'walkability/AggloGG'),
    cantonGeneve: readCatalog(walkGE, 'walkability/CantonGE')
  },
  bikeability: {
    grandGeneve: {
      ...readCatalog(bikeGG, 'cyclability/AggloGG'),
      mapViews: readMapViews(bikeGGViews, 'cyclability/AggloGG/map_views.json')
    },
    cantonGeneve: readCatalog(bikeGE, 'cyclability/CantonGE')
  }
};
