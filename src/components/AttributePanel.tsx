import { lazy, Suspense, useEffect, useId, useRef, useState, type CSSProperties } from 'react';
import { BarChart3, Check, ChevronDown, ChevronRight, Info, Pin, PinOff, X } from 'lucide-react';
import type { AtlasColorMode, AtlasColorScale } from '../colors';
const SpiderChart = lazy(() => import('./SpiderChart').then((module) => ({ default: module.SpiderChart })));
import { formatAtlasScore } from '../utils/scores.mjs';
import { resolveGlobalScoreView } from '../utils/mapViews.mjs';
import { MapLegend, LegendDetails } from './MapLegend';
import type { DistributionData } from './DistributionChart';
import {
  getModeConfig,
  isAtlasAttributeAvailable,
  type AnalysisTerritory,
  type AtlasClassScore,
  type AtlasFeatureIdentity,
  type AtlasMapReading,
  type AtlasMapLegendContext,
  type AtlasMode,
  type AtlasMapView,
  type AtlasScale,
  type AtlasScoreValue,
  type AtlasScores
} from '../config/modes';
import './AttributePanel.css';

const MOBILE_PANEL_QUERY = '(max-width: 760px)';

interface AttributePanelProps {
  featureIdentity?: AtlasFeatureIdentity | null;
  featureReadings?: AtlasMapReading[];
  legendContext?: AtlasMapLegendContext | null;
  mapView?: AtlasMapView | null;
  attributeData: AtlasScores;
  selectedAttribute: string | null;
  selectedClass: string | null;
  onSelectClass: (className: string) => void;
  onSelectAttribute: (className: string, attrName: string) => void;
  expandedClasses: Set<string>;
  onToggleClass: (className: string) => void;
  onReset: () => void;
  showDistribution: boolean;
  onToggleDistribution: () => void;
  scale: AtlasScale;
  distributionData: DistributionData | null;
  colorMode: AtlasColorMode;
  colorScale: AtlasColorScale;
  mode: AtlasMode;
  territory: AnalysisTerritory;
  hasActiveFeature?: boolean;
  isFeaturePinned?: boolean;
  onUnpinFeature?: () => void;
  hoverNote?: string | null;
  onColorModeChange?: (mode: AtlasColorMode) => void;
}

export function AttributePanel({
  featureIdentity = null,
  featureReadings = [],
  legendContext = null,
  mapView,
  attributeData,
  selectedAttribute,
  selectedClass,
  onSelectClass,
  onSelectAttribute,
  expandedClasses,
  onToggleClass,
  onReset,
  showDistribution,
  onToggleDistribution,
  scale,
  distributionData,
  colorMode,
  colorScale,
  mode,
  territory,
  hasActiveFeature = true,
  isFeaturePinned = false,
  onUnpinFeature,
  hoverNote,
  onColorModeChange
}: AttributePanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [desktopCollapsed, setDesktopCollapsed] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_PANEL_QUERY).matches
      : false
  );
  const panelExpanded = isMobile ? mobileExpanded : !desktopCollapsed;
  const chartsVisible = panelExpanded;
  const panelId = useId();
  const contentRef = useRef<HTMLDivElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const panelToggleRef = useRef<HTMLButtonElement>(null);
  const panelCloseRef = useRef<HTMLButtonElement>(null);
  const contentId = `${panelId}-content`;
  const distributionId = `${panelId}-distribution`;
  const hasSelection = Boolean(selectedAttribute || selectedClass);
  const modeConfig = getModeConfig(mode, territory);
  const theme = modeConfig.theme;
  const isBinaryView = mapView?.kind === 'binary';
  const globalScoreView = resolveGlobalScoreView(modeConfig.mapViews, mapView);
  const globalScore = featureReadings.find((reading) => reading.id === globalScoreView?.id)?.value ?? null;
  const selectedField = selectedAttribute?.split('.')[1];
  const selectedDefinition = modeConfig.classes.flatMap((group) => group.attributes)
    .find((attribute) => attribute.technicalName === selectedField);
  const legendField = selectedField
    || modeConfig.classes.find((group) => group.displayName === selectedClass)?.field
    || mapView?.field
    || modeConfig.indexField;
  const mapLegendLabel = selectedDefinition?.name || selectedClass || mapView?.label || modeConfig.title;
  const formatPanelValue = (value: AtlasScoreValue) => formatAtlasScore(value, hasActiveFeature);
  const statusLabel = isFeaturePinned ? 'Objet épinglé' : hasActiveFeature ? 'Survol' : 'Cliquer un objet pour le fixer';
  const orderedClasses = modeConfig.classOrder
    .map((className) => {
      const classInfo = attributeData[className];
      return classInfo ? ([className, classInfo] as const) : null;
    })
    .filter((entry): entry is readonly [string, AtlasClassScore] => entry !== null);
  const panelStyle = {
    '--analysis-accent': theme.accent,
    '--analysis-accent-dark': theme.accentDark,
    '--analysis-accent-contrast': theme.accentContrast,
    '--analysis-accent-light': theme.accentLight,
    '--analysis-border': theme.accentBorder,
    '--analysis-background': theme.panelBackground
  } as CSSProperties;

  useEffect(() => {
    if (isFeaturePinned) {
      setMobileExpanded(true);
      setDesktopCollapsed(false);
    }
  }, [isFeaturePinned, featureIdentity?.identifier, featureIdentity?.support]);

  const togglePanel = () => {
    if (isMobile) setMobileExpanded((previous) => !previous);
    else setDesktopCollapsed((previous) => !previous);
    // Keep keyboard focus on a visible control after the desktop toggle changes.
    requestAnimationFrame(() => {
      (isMobile || panelExpanded ? panelToggleRef : panelCloseRef).current?.focus();
    });
  };

  useEffect(() => {
    if (isFeaturePinned) {
      (isMobile ? contentRef : scrollRef).current?.scrollTo({ top: 0 });
    }
  }, [isFeaturePinned, featureIdentity?.identifier, featureIdentity?.support, featureIdentity?.title, isMobile]);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const query = window.matchMedia(MOBILE_PANEL_QUERY);
    const updateViewport = () => setIsMobile(query.matches);
    updateViewport();
    query.addEventListener('change', updateViewport);
    return () => query.removeEventListener('change', updateViewport);
  }, []);

  const overview = (
    <section className="analysis-overview" aria-label="Vue d’ensemble">
      <h2 className="analysis-section-title">{featureIdentity?.title || "Vue d'ensemble"}</h2>
      {globalScoreView && <p className="analysis-global-score" data-score-field={globalScoreView.field}>
        <span>{globalScoreView.label}</span>
        <span>{formatAtlasScore(globalScore, hasActiveFeature)}</span>
      </p>}
      {chartsVisible && <div className="analysis-radar">
        <Suspense fallback={<div style={{ height: 190 }} aria-label="Chargement du profil" />}><SpiderChart
          attributeData={attributeData}
          mode={mode}
          classOrder={modeConfig.classOrder}
          hasActiveFeature={hasActiveFeature}
        /></Suspense>
      </div>}
      {hoverNote && <p className="analysis-hover-note">{hoverNote}</p>}
    </section>
  );

  return (
    <aside
      className={`attribute-panel-shell analysis-panel${mobileExpanded ? ' is-mobile-open' : ''}${!panelExpanded ? ' is-collapsed' : ''}`}
      style={panelStyle}
      aria-label="Légende et profil de l’objet"
    >
      <div className="analysis-panel-frame">
        <button
          ref={panelToggleRef}
          type="button"
          className="analysis-panel-toggle"
          aria-expanded={panelExpanded}
          aria-label={`${panelExpanded ? 'Replier' : 'Ouvrir'} le panneau de légende`}
          aria-controls={contentId}
          onClick={togglePanel}
        >
          <BarChart3 size={17} aria-hidden="true" />
          <span>Légende</span>
          {isFeaturePinned && isMobile && <span className="analysis-mobile-pin"><Pin size={13} aria-hidden="true" /> Objet épinglé</span>}
          <ChevronDown className={panelExpanded ? 'is-open' : ''} size={15} aria-hidden="true" />
        </button>

        <div ref={contentRef} id={contentId} className="analysis-panel-content" hidden={!panelExpanded}>
          <div className={`analysis-feature-status${isFeaturePinned ? ' is-pinned' : ''}`}>
            <div className="analysis-feature-state" role="status" aria-live="polite">
              {isFeaturePinned && <Pin size={14} aria-hidden="true" />}
              <span>{statusLabel}</span>
            </div>
            <div className="analysis-panel-actions">
            {isFeaturePinned && (
              <button
                type="button"
                className="analysis-unpin"
                onClick={onUnpinFeature}
                disabled={!onUnpinFeature}
                aria-label="Libérer l’objet épinglé"
              >
                <PinOff size={14} aria-hidden="true" />
                Libérer
              </button>
            )}
            {!isMobile && <button ref={panelCloseRef} type="button" className="analysis-panel-close"
              aria-label="Replier le panneau de légende" aria-expanded={panelExpanded} aria-controls={contentId}
              title="Replier le panneau de légende" onClick={togglePanel}>
              <X size={14} aria-hidden="true" />
            </button>}
            </div>
          </div>

          {!isMobile && overview}

          <div ref={scrollRef} className="analysis-panel-scroll">
            {isMobile && overview}

            <section className="analysis-classes" aria-label="Classes et attributs">
              <div className="analysis-section-heading">
                <h2 className="analysis-section-title">Classes et attributs</h2>
                {hasSelection && <button type="button" className="analysis-reset" onClick={onReset}>Réinitialiser</button>}
              </div>

              {orderedClasses.map(([className, classInfo], classIndex) => {
                const isClassSelected = selectedClass === className;
                const expanded = expandedClasses.has(className);
                const classContentId = `${panelId}-class-${classIndex}`;
                const visibleAttributes = mode === 'bikeability' && territory === 'grandGeneve'
                  ? classInfo.attributes.filter((attribute) => attribute.metadata?.include_in_index !== 'false')
                  : classInfo.attributes;
                return (
                  <div key={className} className={`analysis-class${isClassSelected ? ' is-selected' : hasSelection ? ' is-unselected' : ''}${expanded ? ' is-expanded' : ''}`}>
                    <div className="analysis-class-row">
                      <button
                        type="button"
                        className="analysis-class-map"
                        onClick={() => onSelectClass(className)}
                        aria-label={`Cartographier la classe ${className}`}
                        aria-pressed={isClassSelected}
                        title={isClassSelected ? 'Revenir à l’indice global' : `Cartographier la classe ${className}`}
                      >
                        {isClassSelected ? <Check size={15} strokeWidth={2.5} aria-hidden="true" />
                          : <span className="analysis-class-dot" style={{ '--class-color': classInfo.color } as CSSProperties} />}
                      </button>
                      <button
                        type="button"
                        className="analysis-class-expand"
                        onClick={() => onToggleClass(className)}
                        aria-label={`${expanded ? 'Replier' : 'Déplier'} les attributs de ${className}`}
                        aria-expanded={expanded}
                        aria-controls={classContentId}
                      >
                        <span className="analysis-class-label">
                          <span className="analysis-class-name">{className}</span>
                        </span>
                        <span aria-hidden="true" />
                        <span className="analysis-score">{formatPanelValue(classInfo.average)}</span>
                        <ChevronRight className={expanded ? 'is-open' : ''} size={14} aria-hidden="true" />
                      </button>
                      <details
                        className="analysis-class-help"
                        onMouseEnter={(event) => { event.currentTarget.open = true; }}
                        onMouseLeave={(event) => { event.currentTarget.open = false; }}
                        onBlur={(event) => {
                          if (!event.currentTarget.contains(event.relatedTarget)) event.currentTarget.open = false;
                        }}
                        onKeyDown={(event) => {
                          if (event.key === 'Escape') {
                            event.stopPropagation();
                            event.currentTarget.open = false;
                          }
                        }}
                      >
                        <summary aria-label={`À propos de ${className}`}>
                          <Info size={13} aria-hidden="true" />
                        </summary>
                        <p>{classInfo.description.replace(/ \?/g, '\u00a0?')}</p>
                      </details>
                    </div>

                    {expanded && (
                      <div id={classContentId} className="analysis-class-content">
                        {visibleAttributes.map((attr) => {
                          const attrKey = `${className}.${attr.technicalName}`;
                          const available = isAtlasAttributeAvailable(attr);
                          const selected = selectedAttribute === attrKey;
                          const rawWeight = attr.metadata?.weight?.trim();
                          const weight = rawWeight && Number.isFinite(Number(rawWeight)) ? Number(rawWeight) : null;
                          const unavailableTitle = attr.metadata?.include_in_index === 'false'
                            ? 'Attribut non retenu dans cet indice'
                            : 'Attribut non disponible dans les données actuelles';
                          const favorable = attr.favorable ?? classInfo.favorable;
                          const polarityColor = favorable ? '#248346' : '#b83e3e';
                          const value = hasActiveFeature && available ? attr.value ?? 0 : 0;
                          return (
                            <div
                              key={attr.technicalName}
                              className={`analysis-attribute${selected ? ' is-selected' : ''}${!available ? ' is-unavailable' : ''}`}
                            >
                              <button
                                type="button"
                                className="analysis-attribute-map"
                                onClick={() => onSelectAttribute(className, attr.technicalName)}
                                disabled={!available}
                                aria-label={available ? `Cartographier ${attr.name}` : `${attr.name} : ${unavailableTitle.toLowerCase()}`}
                                aria-pressed={selected}
                                title={available ? `Cartographier ${attr.name}` : unavailableTitle}
                              >
                                <span
                                  className="analysis-attribute-dot"
                                  style={{ backgroundColor: available ? polarityColor : '#9ca39f' }}
                                />
                              </button>
                              <div className="analysis-attribute-detail">
                                <span className="analysis-attribute-label">{attr.name}</span>
                                {weight !== null && <span className="analysis-attribute-weight"
                                  title="Poids de l’attribut renseigné dans le catalogue. Les scores sont calculés en amont.">
                                  Poids : {weight.toLocaleString('fr-CH')}
                                </span>}
                                <div className="analysis-attribute-bar" aria-hidden="true">
                                  <span style={{ width: `${value * 100}%` }} />
                                </div>
                              </div>
                              <span className="analysis-score">{available ? formatPanelValue(attr.value) : '—'}</span>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })}
            </section>

            <MapLegend label={mapLegendLabel} field={legendField} binary={isBinaryView}
              requestedScale={scale} context={legendContext} colorMode={colorMode} colorScale={colorScale}
              socleQuantilesAvailable={mode === 'bikeability' && territory === 'grandGeneve' && legendField === 'bike_index'}
              expanded={showDistribution} detailsId={distributionId} onToggle={onToggleDistribution}
              onColorModeChange={onColorModeChange} />

            {showDistribution && !isBinaryView && <LegendDetails id={distributionId}
              context={legendContext} field={legendField} colorMode={colorMode} colorScale={colorScale}
              data={distributionData} />}
          </div>
        </div>
      </div>
    </aside>
  );
}
