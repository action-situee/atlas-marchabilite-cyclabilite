import { lazy, Suspense, useEffect, useRef, useState, type CSSProperties } from 'react';
import { Map } from './components/Map';
import { AttributePanel } from './components/AttributePanel';
const InfoDialog = lazy(() => import('./components/InfoDialog').then((module) => ({ default: module.InfoDialog })));
import { AppHeader } from './components/AppHeader';
import type { DistributionData } from './components/DistributionChart';
import { applySeoForMode } from './seo';
import type { AtlasColorMode, AtlasColorScale } from './colors';
import { SOCLE_QUANTILES_ENABLED } from './colors';
import { formatAtlasScore } from './utils/scores.mjs';
import { resolveGlobalScoreView } from './utils/mapViews.mjs';
import {
  buildEmptyScores,
  isAtlasAttributeAvailable,
  getModeConfig,
  type AnalysisTerritory,
  type AtlasFeatureIdentity,
  type AtlasMapLegendContext,
  type AtlasMapReading,
  type AtlasMode,
  type AtlasMapView,
  type AtlasScale,
  type AtlasScoreValue,
  type AtlasScores
} from './config/modes';

const MODE_HASHES: Record<AtlasMode, string> = {
  walkability: '#marchabilite',
  bikeability: '#cyclabilite'
};
const MODE_PATHS: Record<AtlasMode, string> = {
  walkability: '/marchabilite',
  bikeability: '/cyclabilite'
};
const DEFAULT_SCALE: AtlasScale = 'segment';
const DEFAULT_MODE: AtlasMode = 'bikeability';
const DEFAULT_TERRITORY_BY_MODE: Record<AtlasMode, AnalysisTerritory> = {
  walkability: 'grandGeneve',
  bikeability: 'grandGeneve'
};
const DEFAULT_COLOR_SCALE_BY_MODE: Record<AtlasMode, AtlasColorScale> = {
  walkability: 'redGreen',
  bikeability: 'redGreen'
};

const getModeFromHash = (hash: string): AtlasMode | null => {
  const normalizedHash = hash.toLowerCase();
  if (normalizedHash === MODE_HASHES.bikeability) return 'bikeability';
  if (normalizedHash === MODE_HASHES.walkability) return 'walkability';
  return null;
};

const getModeFromPathname = (pathname: string): AtlasMode => {
  const normalizedPath = pathname.toLowerCase();
  if (normalizedPath === MODE_PATHS.bikeability || normalizedPath.startsWith(`${MODE_PATHS.bikeability}/`)) {
    return 'bikeability';
  }
  if (normalizedPath === MODE_PATHS.walkability || normalizedPath.startsWith(`${MODE_PATHS.walkability}/`)) {
    return 'walkability';
  }
  return DEFAULT_MODE;
};

const getModeFromLocation = (location: Location): AtlasMode => {
  const hashMode = getModeFromHash(location.hash);
  if (hashMode) return hashMode;
  return getModeFromPathname(location.pathname);
};

const buildModeUrl = (mode: AtlasMode, search = window.location.search) => `${MODE_PATHS[mode]}${search}`;

const calculateGlobalScore = (data: AtlasScores) => {
  const classes = Object.values(data);
  if (classes.length === 0) return 0;

  const total = classes.reduce((sum, classInfo) => sum + (classInfo.average ?? 0), 0);
  return total / classes.length;
};

export default function App() {
  const [selectedAttribute, setSelectedAttribute] = useState<string | null>(null);
  const [selectedClass, setSelectedClass] = useState<string | null>(null);
  const [infoOpen, setInfoOpen] = useState(false);
  const [infoRequested, setInfoRequested] = useState(false);
  const [headerHeight, setHeaderHeight] = useState(76);
  const [isFeaturePinned, setIsFeaturePinned] = useState(false);
  const [clearPinnedToken, setClearPinnedToken] = useState(0);
  const [mapControlsSpace, setMapControlsSpace] = useState(200);
  const [mode, setMode] = useState<AtlasMode>(() => getModeFromLocation(window.location));
  const [territory, setTerritory] = useState<AnalysisTerritory>(() => DEFAULT_TERRITORY_BY_MODE[getModeFromLocation(window.location)]);
  const [scale, setScale] = useState<AtlasScale>(DEFAULT_SCALE);
  const [attributeData, setAttributeData] = useState<AtlasScores>(() => buildEmptyScores(getModeFromLocation(window.location), DEFAULT_TERRITORY_BY_MODE[getModeFromLocation(window.location)]));
  const [expandedClasses, setExpandedClasses] = useState<Set<string>>(new Set());
  const [showDistribution, setShowDistribution] = useState(false);
  const [distributionData, setDistributionData] = useState<DistributionData | null>(null);
  const [requestedColorMode, setColorMode] = useState<AtlasColorMode>('quantile');
  const [colorScale, setColorScale] = useState<AtlasColorScale>(() => DEFAULT_COLOR_SCALE_BY_MODE[getModeFromLocation(window.location)]);
  const [hasHoveredFeature, setHasHoveredFeature] = useState(false);
  const [hoveredIndexScore, setHoveredIndexScore] = useState<AtlasScoreValue>(null);
  const [hoveredFeatureNote, setHoveredFeatureNote] = useState<string | null>(null);
  const [featureIdentity, setFeatureIdentity] = useState<AtlasFeatureIdentity | null>(null);
  const [featureReadings, setFeatureReadings] = useState<AtlasMapReading[]>([]);
  const [legendContext, setLegendContext] = useState<AtlasMapLegendContext | null>(null);
  const [mapViewId, setMapViewId] = useState<string | null>(null);
  const previousScoreView = useRef('hierarchised');
  const scaleBeforeBinaryView = useRef<AtlasScale>(DEFAULT_SCALE);
  const modeConfig = getModeConfig(mode, territory);
  const mapView = modeConfig.mapViews.find((view) => view.id === mapViewId)
    || modeConfig.mapViews.find((view) => view.field === modeConfig.indexField)
    || modeConfig.mapViews[0]
    || null;
  const isBinaryView = mapView?.kind === 'binary';
  const socleQuantilesAvailable = mode === 'bikeability' && territory === 'grandGeneve'
    && mapView?.field === 'bike_index' && !selectedClass && !selectedAttribute;
  const colorMode = requestedColorMode === 'quantile-socle' && (!SOCLE_QUANTILES_ENABLED || !socleQuantilesAvailable)
    ? 'quantile' : requestedColorMode;
  const theme = modeConfig.theme;
  const env = import.meta.env as Record<string, string | undefined>;
  const hasSource = ({
    pmtilesEnvKeys,
    tilejsonEnvKeys,
    territoryPmtilesEnvKeys,
    territoryTilejsonEnvKeys,
    defaultPmtiles,
    defaultTilejson,
    defaultPmtilesByTerritory,
    defaultTilejsonByTerritory
  }: (typeof modeConfig.sources)[AtlasScale]) => {
    if (territoryPmtilesEnvKeys?.[territory]?.some((key) => Boolean(env[key]))) return true;
    if (territoryTilejsonEnvKeys?.[territory]?.some((key) => Boolean(env[key]))) return true;
    if (defaultPmtilesByTerritory?.[territory] || defaultTilejsonByTerritory?.[territory]) return true;
    if (pmtilesEnvKeys.some((key) => Boolean(env[key]))) return true;
    if (tilejsonEnvKeys.some((key) => Boolean(env[key]))) return true;
    return Boolean(defaultPmtiles || defaultTilejson);
  };
  const hasCarreau200 = hasSource(modeConfig.sources.carreau200);
  const hasZoneTrafic = hasSource(modeConfig.sources.zoneTrafic);

  const globalScoreView = resolveGlobalScoreView(modeConfig.mapViews, mapView);
  const globalScore = modeConfig.scorePolicy === 'as_delivered'
    ? mapView ? featureReadings.find((reading) => reading.id === globalScoreView?.id)?.value ?? null : hoveredIndexScore
    : calculateGlobalScore(attributeData);
  const globalScoreLabel = formatAtlasScore(globalScore, hasHoveredFeature);

  const clearHover = () => {
    setFeatureIdentity(null);
    setFeatureReadings([]);
    setHoveredIndexScore(null);
    setHasHoveredFeature(false);
    setHoveredFeatureNote(null);
    setAttributeData(buildEmptyScores(mode, territory));
  };

  const handleMapViewChange = (view: AtlasMapView) => {
    if (view.id === mapView?.id && !selectedClass && !selectedAttribute) return;
    if (view.kind === 'binary') {
      scaleBeforeBinaryView.current = scale;
      previousScoreView.current = mapView?.id || 'hierarchised';
      setScale('segment');
    } else if (isBinaryView) {
      setScale(scaleBeforeBinaryView.current);
    }
    const retainPinnedFeature = isFeaturePinned && view.id === mapView?.id;
    setMapViewId(view.id);
    setSelectedAttribute(null);
    setSelectedClass(null);
    setShowDistribution(false);
    setDistributionData(null);
    if (!retainPinnedFeature) clearHover();
  };

  const leaveBinaryViewForDetail = () => {
    if (isBinaryView) {
      setMapViewId(previousScoreView.current);
      clearHover();
    }
  };

  const toggleClass = (className: string) => {
    const newExpanded = new Set(expandedClasses);
    if (newExpanded.has(className)) {
      newExpanded.delete(className);
    } else {
      newExpanded.add(className);
    }
    setExpandedClasses(newExpanded);
  };

  const handleSelectClass = (className: string) => {
    leaveBinaryViewForDetail();
    if (selectedClass === className) {
      setSelectedClass(null);
      setColorMode('quantile');
    } else {
      setSelectedClass(className);
      setSelectedAttribute(null); // Désélectionner l'attribut si une classe est sélectionnée
      setColorMode('quantile');
    }
  };

  const handleSelectAttribute = (className: string, attrName: string) => {
    const classDef = modeConfig.classes.find((candidate) => candidate.displayName === className);
    const attributeDef = classDef?.attributes.find((attribute) => attribute.technicalName === attrName);
    if (!attributeDef || !isAtlasAttributeAvailable(attributeDef)) return;

    leaveBinaryViewForDetail();
    const key = `${className}.${attrName}`;
    if (selectedAttribute === key) {
      setSelectedAttribute(null);
    } else {
      setSelectedAttribute(key);
      setSelectedClass(null); // Désélectionner la classe si un attribut est sélectionné
    }
  };

  const handleReset = () => {
    setSelectedAttribute(null);
    setSelectedClass(null);
    setColorMode('quantile');
  };

  const syncModeUrl = (nextMode: AtlasMode, replace = false) => {
    const nextUrl = buildModeUrl(nextMode);
    const currentUrl = `${window.location.pathname}${window.location.search}${window.location.hash}`;
    if (currentUrl === nextUrl) return;

    if (replace) {
      window.history.replaceState({}, '', nextUrl);
    } else {
      window.history.pushState({}, '', nextUrl);
    }
  };

  const handleModeChange = (nextMode: AtlasMode) => {
    if (nextMode === mode) return;
    setMode(nextMode);
    setTerritory(DEFAULT_TERRITORY_BY_MODE[nextMode]);
    setScale(DEFAULT_SCALE);
    syncModeUrl(nextMode);
  };

  useEffect(() => {
    const syncModeFromUrl = () => {
      const nextMode = getModeFromLocation(window.location);
      setMode(nextMode);
      setTerritory(DEFAULT_TERRITORY_BY_MODE[nextMode]);
      setScale(DEFAULT_SCALE);
    };

    window.addEventListener('popstate', syncModeFromUrl);
    window.addEventListener('hashchange', syncModeFromUrl);
    return () => {
      window.removeEventListener('popstate', syncModeFromUrl);
      window.removeEventListener('hashchange', syncModeFromUrl);
    };
  }, []);

  useEffect(() => {
    syncModeUrl(mode, true);
    applySeoForMode(mode);
  }, [mode]);

  useEffect(() => {
    setSelectedAttribute(null);
    setSelectedClass(null);
    setExpandedClasses(new Set());
    setDistributionData(null);
    setAttributeData(buildEmptyScores(mode, territory));
    setHasHoveredFeature(false);
    setHoveredFeatureNote(null);
    setColorMode('quantile');
    setColorScale(DEFAULT_COLOR_SCALE_BY_MODE[mode]);
  }, [mode]);

  useEffect(() => {
    setAttributeData(buildEmptyScores(mode, territory));
    setFeatureIdentity(null);
    setFeatureReadings([]);
    setHoveredIndexScore(null);
    setHasHoveredFeature(false);
    setHoveredFeatureNote(null);
  }, [mode, territory, scale]);

  useEffect(() => {
    setMapViewId(null);
    previousScoreView.current = 'hierarchised';
    scaleBeforeBinaryView.current = DEFAULT_SCALE;
  }, [mode, territory]);

  useEffect(() => {
    if (!selectedAttribute) return;

    const [className, attrName] = selectedAttribute.split('.');
    const classDef = modeConfig.classes.find((candidate) => candidate.displayName === className);
    const attributeDef = classDef?.attributes.find((attribute) => attribute.technicalName === attrName);

    if (!attributeDef || !isAtlasAttributeAvailable(attributeDef)) {
      setSelectedAttribute(null);
    }
  }, [mode, modeConfig.classes, selectedAttribute, territory]);

  useEffect(() => {
    const classNames = new Set(modeConfig.classOrder);
    if (selectedClass && !classNames.has(selectedClass)) setSelectedClass(null);
    setExpandedClasses((previous) => {
      const retained = [...previous].filter((name) => classNames.has(name));
      return retained.length === previous.size ? previous : new Set(retained);
    });
  }, [modeConfig, selectedClass]);

  useEffect(() => {
    if (scale === DEFAULT_SCALE && !hasCarreau200) {
      setScale('segment');
    } else if (scale === 'zoneTrafic' && !hasZoneTrafic) {
      setScale('segment');
    }
  }, [scale, hasCarreau200, hasZoneTrafic]);

  return (
    <div className="app-shell relative w-screen h-screen overflow-hidden" style={{ backgroundColor: theme.pageBackground, '--app-header-height': `${headerHeight}px`, '--map-controls-space': `${mapControlsSpace}px` } as CSSProperties}>
      <AppHeader
        mode={mode}
        territory={territory}
        scale={scale}
        views={modeConfig.mapViews}
        mapView={mapView}
        onModeChange={handleModeChange}
        onTerritoryChange={setTerritory}
        onScaleChange={setScale}
        onViewChange={handleMapViewChange}
        availableCarreau200={hasCarreau200}
        availableZoneTrafic={hasZoneTrafic}
        scoreLabel={globalScoreLabel}
        scoreTitle={isBinaryView ? globalScoreView?.shortLabel || 'Indice global' : modeConfig.scorePolicy === 'as_delivered' ? 'Indice global' : 'Moy. classes'}
        scoreDescription={isBinaryView ? `Indice « ${globalScoreView?.label || 'indisponible'} » de l’objet ; la carte affiche le socle minimal atteint ou non atteint.` : modeConfig.scorePolicy === 'as_delivered'
          ? `Indice global de l’objet (${globalScoreView?.label.toLowerCase() || 'cyclabilité'}), indépendamment de la classe ou de l’attribut cartographié.`
          : 'Moyenne simple des classes du profil. Cette valeur peut différer de l’indice cartographié.'}
        scoreField={globalScoreView?.field || modeConfig.indexField}
        hasActiveFeature={hasHoveredFeature}
        onInfo={() => { setInfoRequested(true); setInfoOpen(true); }}
        onHeightChange={setHeaderHeight}
      />

      {/* Map */}
      <Map
        onControlsSpaceChange={setMapControlsSpace}
        onFeaturePinnedChange={setIsFeaturePinned}
        clearPinnedToken={clearPinnedToken}
        mapView={mapView}
        selectedAttribute={selectedAttribute}
        selectedClass={selectedClass}
        mode={mode}
        territory={territory}
        scale={scale}
        colorMode={colorMode}
        colorScale={colorScale}
        onColorScaleChange={setColorScale}
        showDistribution={showDistribution && !isBinaryView}
        onHoverSegment={(segment) => {
          setFeatureIdentity(segment?.identity ?? null);
          setFeatureReadings(segment?.readings ?? []);
          if (segment && segment.scores) {
            setAttributeData(segment.scores);
            setHoveredIndexScore(segment.indexScore);
            setHasHoveredFeature(true);
            setHoveredFeatureNote(segment.hoverNote ?? null);
          } else {
            setAttributeData(buildEmptyScores(mode, territory));
            setHoveredIndexScore(null);
            setHasHoveredFeature(false);
            setHoveredFeatureNote(segment?.hoverNote ?? null);
          }
        }}
        onDistributionRequest={setDistributionData}
        onLegendContextChange={(context) => setLegendContext((previous) =>
          JSON.stringify(previous) === JSON.stringify(context) ? previous : context
        )}
      />

      {/* Attribute Panel */}
      <AttributePanel
        featureIdentity={featureIdentity}
        featureReadings={featureReadings}
        legendContext={legendContext?.mode === mode && legendContext.territory === territory ? legendContext : null}
        isFeaturePinned={isFeaturePinned}
        onUnpinFeature={() => setClearPinnedToken((token) => token + 1)}
        mapView={mapView}
        attributeData={attributeData}
        selectedAttribute={selectedAttribute}
        selectedClass={selectedClass}
        onSelectClass={handleSelectClass}
        onSelectAttribute={handleSelectAttribute}
        expandedClasses={expandedClasses}
        onToggleClass={toggleClass}
        onReset={handleReset}
        showDistribution={showDistribution}
        onToggleDistribution={() => setShowDistribution(!showDistribution)}
        scale={scale}
        mode={mode}
        territory={territory}
        hasActiveFeature={hasHoveredFeature}
        hoverNote={hoveredFeatureNote}
        distributionData={distributionData}
        colorMode={colorMode}
        colorScale={colorScale}
        onColorModeChange={setColorMode}
      />

      {/* Info Dialog */}
      {infoRequested && <Suspense fallback={null}><InfoDialog open={infoOpen} onOpenChange={setInfoOpen} mode={mode} territory={territory} /></Suspense>}
    </div>
  );
}
