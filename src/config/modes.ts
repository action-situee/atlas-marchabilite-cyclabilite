import { ATTRIBUTE_CATALOGS } from './catalogs';

export type AtlasMode = 'walkability' | 'bikeability';
export type AtlasScale = 'segment' | 'carreau200' | 'zoneTrafic';
export type AnalysisTerritory = 'grandGeneve' | 'cantonGeneve';
export type AtlasScorePolicy = 'as_delivered' | 'legacy_minmax';
export type AtlasScoreValue = number | null;

export interface AtlasFeatureIdentity {
  title: string;
  locality: string | null;
  identifier: string | null;
  support: AtlasScale;
}

export interface AtlasMapReading {
  id: string;
  label: string;
  kind: 'score' | 'binary';
  value: AtlasScoreValue;
  applicable: boolean;
}

export interface AtlasMapLegendContext {
  mode: AtlasMode;
  territory: AnalysisTerritory;
  scale: AtlasScale;
  field: string;
  thresholds: number[];
  thresholdField: string;
  thresholdSource: 'territory' | 'viewport' | 'fixed';
}

export interface AtlasAttributeDefinition {
  name: string;
  technicalName: string;
  favorable?: boolean;
  available: boolean;
  metadata?: Record<string, string>;
}

export interface AtlasAttributeScore extends AtlasAttributeDefinition {
  value: AtlasScoreValue;
}

export interface AtlasClassDefinition {
  displayName: string;
  color: string;
  description: string;
  favorable: boolean;
  field: string;
  attributes: AtlasAttributeDefinition[];
}

export interface AtlasClassScore {
  color: string;
  favorable: boolean;
  description: string;
  average: AtlasScoreValue;
  attributes: AtlasAttributeScore[];
}

export type AtlasScores = Record<string, AtlasClassScore>;

export interface AtlasDebugParams {
  attr: string;
  layerId: string;
  thresholds: number[];
}

export interface AtlasModeTheme {
  pageBackground: string;
  panelBackground: string;
  panelMutedBackground: string;
  accent: string;
  accentDark: string;
  accentLight: string;
  accentBorder: string;
  accentContrast: string;
  radarGrid: string;
}

interface AtlasSourceDefinition {
  pmtilesEnvKeys: string[];
  tilejsonEnvKeys: string[];
  sourceLayerEnvKeys: string[];
  territoryPmtilesEnvKeys?: Partial<Record<AnalysisTerritory, string[]>>;
  territoryTilejsonEnvKeys?: Partial<Record<AnalysisTerritory, string[]>>;
  defaultPmtiles?: string;
  defaultTilejson?: string;
  defaultPmtilesByTerritory?: Partial<Record<AnalysisTerritory, string>>;
  defaultTilejsonByTerritory?: Partial<Record<AnalysisTerritory, string>>;
  defaultSourceLayer: string;
}

export interface AtlasModeConfig {
  id: AtlasMode;
  title: string;
  indexField: string;
  scorePolicy: AtlasScorePolicy;
  mapViews: AtlasMapView[];
  theme: AtlasModeTheme;
  classOrder: string[];
  classes: AtlasClassDefinition[];
  sources: Record<AtlasScale, AtlasSourceDefinition>;
}

export interface AtlasMapView {
  id: string;
  label: string;
  shortLabel?: string;
  previewTitle?: string;
  field: string;
  kind: 'score' | 'binary';
  description: string;
}

const WALKABILITY_THEME: AtlasModeTheme = {
  pageBackground: '#F7F0CC',
  panelBackground: '#FFFFFF',
  panelMutedBackground: '#F6F4EF',
  accent: '#D7A31B',
  accentDark: '#7A5A00',
  accentLight: '#F6E6A4',
  accentBorder: '#E6C65F',
  accentContrast: '#2C2410',
  radarGrid: '#E9D58D'
};

const BIKEABILITY_THEME: AtlasModeTheme = {
  pageBackground: '#E5EEE6',
  panelBackground: '#FFFFFF',
  panelMutedBackground: '#F3F4F6',
  accent: '#2E6A4A',
  accentDark: '#173828',
  accentLight: '#D3E4D7',
  accentBorder: '#8AA894',
  accentContrast: '#FFFFFF',
  radarGrid: '#A8C2AF'
};

export const MODE_CONFIGS: Record<AtlasMode, Omit<AtlasModeConfig, 'classes' | 'classOrder' | 'indexField' | 'scorePolicy' | 'mapViews'>> = {
  walkability: {
    id: 'walkability',
    title: 'Marchabilité',
    theme: WALKABILITY_THEME,
    sources: {
      segment: {
        pmtilesEnvKeys: ['VITE_PM_TILES_WALK_SEGMENT', 'VITE_PM_TILES_SEGMENT', 'VITE_PM_TILES_URL'],
        tilejsonEnvKeys: ['VITE_TILEJSON_WALK_SEGMENT', 'VITE_TILEJSON_WALKNET'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_WALK_SEGMENT_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_WALK_SEGMENT_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_SEG_SOURCE_LAYER', 'VITE_WALK_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/walk_agglo_segment.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/walk_canton_segment.pmtiles'
        },
        defaultSourceLayer: 'walknet'
      },
      carreau200: {
        pmtilesEnvKeys: ['VITE_PM_TILES_WALK_CARREAU200', 'VITE_PM_TILES_CARREAU200'],
        tilejsonEnvKeys: ['VITE_TILEJSON_WALK_CARREAU200', 'VITE_TILEJSON_CARREAU200'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_WALK_CARREAU200_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_WALK_CARREAU200_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_WALK_CAR_SOURCE_LAYER', 'VITE_CAR_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/walk_agglo_carreau200.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/walk_canton_carreau200.pmtiles'
        },
        defaultSourceLayer: 'carreau200'
      },
      zoneTrafic: {
        pmtilesEnvKeys: ['VITE_PM_TILES_WALK_ZONETRAFIC', 'VITE_PM_TILES_ZONETRAFIC'],
        tilejsonEnvKeys: ['VITE_TILEJSON_WALK_ZONETRAFIC', 'VITE_TILEJSON_ZONETRAFIC'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_WALK_ZONETRAFIC_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_WALK_ZONETRAFIC_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_WALK_ZT_SOURCE_LAYER', 'VITE_ZT_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/walk_agglo_infracommunal.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/walk_canton_infracommunal.pmtiles'
        },
        defaultSourceLayer: 'zone_trafic'
      }
    }
  },
  bikeability: {
    id: 'bikeability',
    title: 'Cyclabilité',
    theme: BIKEABILITY_THEME,
    sources: {
      segment: {
        pmtilesEnvKeys: ['VITE_PM_TILES_BIKE_SEGMENT', 'VITE_PM_TILES_BIKE_URL'],
        tilejsonEnvKeys: ['VITE_TILEJSON_BIKE_SEGMENT', 'VITE_TILEJSON_BIKE_URL'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_BIKE_SEGMENT_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_BIKE_SEGMENT_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_BIKE_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/bike_agglo_segment.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/bike_canton_segment.pmtiles'
        },
        defaultSourceLayer: 'bikenet'
      },
      carreau200: {
        pmtilesEnvKeys: ['VITE_PM_TILES_BIKE_CARREAU200'],
        tilejsonEnvKeys: ['VITE_TILEJSON_BIKE_CARREAU200'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_BIKE_CARREAU200_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_BIKE_CARREAU200_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_BIKE_CAR_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/bike_agglo_carreau200.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/bike_canton_carreau200.pmtiles'
        },
        defaultSourceLayer: 'carreau200'
      },
      zoneTrafic: {
        pmtilesEnvKeys: ['VITE_PM_TILES_BIKE_INFRACOMMUNAL', 'VITE_PM_TILES_BIKE_ZONETRAFIC'],
        tilejsonEnvKeys: ['VITE_TILEJSON_BIKE_INFRACOMMUNAL', 'VITE_TILEJSON_BIKE_ZONETRAFIC'],
        territoryPmtilesEnvKeys: {
          cantonGeneve: ['VITE_PM_TILES_BIKE_INFRACOMMUNAL_CANTONGE', 'VITE_PM_TILES_BIKE_ZONETRAFIC_CANTONGE']
        },
        territoryTilejsonEnvKeys: {
          cantonGeneve: ['VITE_TILEJSON_BIKE_INFRACOMMUNAL_CANTONGE', 'VITE_TILEJSON_BIKE_ZONETRAFIC_CANTONGE']
        },
        sourceLayerEnvKeys: ['VITE_BIKE_INFRA_SOURCE_LAYER', 'VITE_BIKE_ZT_SOURCE_LAYER'],
        defaultPmtiles: '/tiles/bike_agglo_infracommunal.pmtiles',
        defaultPmtilesByTerritory: {
          cantonGeneve: '/tiles/bike_canton_infracommunal.pmtiles'
        },
        defaultSourceLayer: 'infra_communal'
      }
    }
  }
};

export function getModeConfig(mode: AtlasMode, territory: AnalysisTerritory): AtlasModeConfig {
  return RESOLVED_CONFIGS[mode][territory];
}

// Stable objects keep React effects from restarting on every hover/render.
const RESOLVED_CONFIGS = Object.fromEntries(
  Object.entries(MODE_CONFIGS).map(([mode, config]) => [mode, Object.fromEntries(
    Object.entries(ATTRIBUTE_CATALOGS[mode as AtlasMode]).map(([territory, catalog]) => [territory, {
      ...config, ...catalog
    }])
  )])
) as Record<AtlasMode, Record<AnalysisTerritory, AtlasModeConfig>>;

export function buildEmptyScores(mode: AtlasMode, territory: AnalysisTerritory): AtlasScores {
  const config = getModeConfig(mode, territory);
  return Object.fromEntries(
    config.classes.map((classDef) => [
      classDef.displayName,
      {
        color: classDef.color,
        favorable: classDef.favorable,
        description: classDef.description,
        average: config.scorePolicy === 'as_delivered' ? null : 0,
        attributes: classDef.attributes.map((attribute) => ({
          ...attribute,
          value: config.scorePolicy === 'as_delivered' ? null : 0
        }))
      }
    ])
  );
}

export function getAttributeKeys(mode: AtlasMode, territory: AnalysisTerritory): Set<string> {
  const config = getModeConfig(mode, territory);
  return new Set([
    config.indexField,
    ...config.mapViews.map((view) => view.field),
    ...config.classes.flatMap((classDef) => [classDef.field, ...classDef.attributes.map((attribute) => attribute.technicalName)])
  ]);
}

export function isAtlasAttributeAvailable(
  attribute: AtlasAttributeDefinition
): boolean {
  return attribute.available;
}

export function getClassFieldMap(mode: AtlasMode, territory: AnalysisTerritory): Record<string, string> {
  const config = getModeConfig(mode, territory);
  return Object.fromEntries(config.classes.map((classDef) => [classDef.displayName, classDef.field]));
}

export function getModeTheme(mode: AtlasMode): AtlasModeTheme {
  return MODE_CONFIGS[mode].theme;
}
