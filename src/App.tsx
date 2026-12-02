import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { Map } from './components/Map';
import { AttributePanel } from './components/AttributePanel';
import { InfoDialog } from './components/InfoDialog';
import { AppHeader } from './components/AppHeader';
import type { DistributionData } from './components/DistributionChart';
import { applySeoForMode } from './seo';
import type { AtlasColorScale } from './colors';
import { formatAtlasScore } from './utils/scores.mjs';
import {
  buildEmptyScores,
  isAtlasAttributeAvailable,
  getModeConfig,
  type AnalysisTerritory,
  type AtlasDebugParams,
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
const DEFAULT_TERRITORY_BY_MODE: Record<AtlasMode, AnalysisTerritory> = {
  walkability: 'grandGeneve',
  bikeability: 'grandGeneve'
};
const DEFAULT_COLOR_SCALE_BY_MODE: Record<AtlasMode, AtlasColorScale> = {
  walkability: 'redGreen',
  bikeability: 'blueGold'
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
  return 'walkability';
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
  const [colorMode, setColorMode] = useState<'linear' | 'quantile'>('quantile');
  const [colorScale, setColorScale] = useState<AtlasColorScale>(() => DEFAULT_COLOR_SCALE_BY_MODE[getModeFromLocation(window.location)]);
  const [debugParams, setDebugParams] = useState<AtlasDebugParams | null>(null);
  const [hasHoveredFeature, setHasHoveredFeature] = useState(false);
  const [hoveredIndexScore, setHoveredIndexScore] = useState<AtlasScoreValue>(null);
  const [hoveredFeatureNote, setHoveredFeatureNote] = useState<string | null>(null);
  const [mapViewId, setMapViewId] = useState<string | null>(null);
  const previousScoreView = useRef('hierarchised');
  const scaleBeforeBinaryView = useRef<AtlasScale>(DEFAULT_SCALE);
  const modeConfig = getModeConfig(mode, territory);
  const mapView = modeConfig.mapViews.find((view) => view.id === mapViewId)
    || modeConfig.mapViews.find((view) => view.field === modeConfig.indexField)
    || modeConfig.mapViews[0]
    || null;
  const isBinaryView = mapView?.kind === 'binary';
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

  const globalScore = modeConfig.scorePolicy === 'as_delivered'
    ? hoveredIndexScore
    : calculateGlobalScore(attributeData);
  const globalScoreLabel = isBinaryView
    ? hasHoveredFeature && globalScore === 1 ? 'Atteint' : hasHoveredFeature && globalScore === 0 ? 'Non atteint' : '—'
    : formatAtlasScore(globalScore, hasHoveredFeature);

  const clearHover = () => {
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

  const resetScaleToDefault = () => {
    setScale(DEFAULT_SCALE);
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
    setDebugParams(null);
    setAttributeData(buildEmptyScores(mode, territory));
    setHasHoveredFeature(false);
    setHoveredFeatureNote(null);
    setColorMode('quantile');
    setColorScale(DEFAULT_COLOR_SCALE_BY_MODE[mode]);
  }, [mode]);

  useEffect(() => {
    setAttributeData(buildEmptyScores(mode, territory));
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
        scoreField={mapView?.field || modeConfig.indexField}
        hasActiveFeature={hasHoveredFeature}
        onInfo={() => setInfoOpen(true)}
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
        onResetScaleToDefault={resetScaleToDefault}
        onDistributionRequest={setDistributionData}
        onDebugParamsChange={setDebugParams}
      />

      {/* Attribute Panel */}
      <AttributePanel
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
        debugParams={debugParams || undefined}
      />

      {/* Info Dialog */}
      <InfoDialog open={infoOpen} onOpenChange={setInfoOpen} mode={mode} territory={territory} />
    </div>
  );
}
