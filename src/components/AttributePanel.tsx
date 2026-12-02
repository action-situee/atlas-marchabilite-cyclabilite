import { motion, useReducedMotion } from 'motion/react';
import { useEffect, useId, useState, type CSSProperties } from 'react';
import { BarChart3, ChevronDown, ChevronRight, Pin, PinOff } from 'lucide-react';
import { getColorScale, type AtlasColorScale } from '../colors';
import { SpiderChart } from './SpiderChart';
import { formatAtlasScore } from '../utils/scores.mjs';
import { BINARY_VIEW_COLORS } from '../utils/mapViews.mjs';
import { DistributionChart, type DistributionData } from './DistributionChart';
import {
  getModeConfig,
  isAtlasAttributeAvailable,
  type AnalysisTerritory,
  type AtlasClassScore,
  type AtlasDebugParams,
  type AtlasMode,
  type AtlasMapView,
  type AtlasScale,
  type AtlasScoreValue,
  type AtlasScores
} from '../config/modes';
import './AttributePanel.css';

const MOBILE_PANEL_QUERY = '(max-width: 760px)';

interface AttributePanelProps {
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
  colorMode: 'linear' | 'quantile';
  colorScale: AtlasColorScale;
  mode: AtlasMode;
  territory: AnalysisTerritory;
  hasActiveFeature?: boolean;
  isFeaturePinned?: boolean;
  onUnpinFeature?: () => void;
  hoverNote?: string | null;
  debugParams?: AtlasDebugParams;
  onColorModeChange?: (mode: 'linear' | 'quantile') => void;
}

export function AttributePanel({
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
  debugParams,
  onColorModeChange
}: AttributePanelProps) {
  const [mobileExpanded, setMobileExpanded] = useState(false);
  const [isMobile, setIsMobile] = useState(() =>
    typeof window !== 'undefined' && typeof window.matchMedia === 'function'
      ? window.matchMedia(MOBILE_PANEL_QUERY).matches
      : false
  );
  const chartsVisible = mobileExpanded || !isMobile;
  const reduceMotion = useReducedMotion();
  const panelId = useId();
  const contentId = `${panelId}-content`;
  const distributionId = `${panelId}-distribution`;
  const hasSelection = Boolean(selectedAttribute || selectedClass);
  const modeConfig = getModeConfig(mode, territory);
  const theme = modeConfig.theme;
  const isBinaryView = mapView?.kind === 'binary';
  const selectedField = selectedAttribute?.split('.')[1];
  const selectedDefinition = modeConfig.classes.flatMap((group) => group.attributes)
    .find((attribute) => attribute.technicalName === selectedField);
  const legendField = selectedField
    || modeConfig.classes.find((group) => group.displayName === selectedClass)?.field
    || mapView?.field
    || modeConfig.indexField;
  const mapLegendLabel = selectedDefinition?.name || selectedClass || mapView?.label || modeConfig.title;
  const activeColorScale = getColorScale(colorScale);
  const formatPanelValue = (value: AtlasScoreValue) => formatAtlasScore(value, hasActiveFeature);
  const showDebugParams = Boolean(debugParams) && import.meta.env.DEV;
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
    '--analysis-accent-light': theme.accentLight,
    '--analysis-border': theme.accentBorder,
    '--analysis-background': theme.panelBackground
  } as CSSProperties;

  useEffect(() => {
    if (isFeaturePinned) setMobileExpanded(true);
  }, [isFeaturePinned]);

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
      <h2 className="analysis-section-title">Vue d'ensemble</h2>
      {chartsVisible && <div className="analysis-radar">
        <SpiderChart
          attributeData={attributeData}
          mode={mode}
          classOrder={modeConfig.classOrder}
          hasActiveFeature={hasActiveFeature}
        />
      </div>}
      {hoverNote && <p className="analysis-hover-note">{hoverNote}</p>}
    </section>
  );

  return (
    <aside
      className={`attribute-panel-shell analysis-panel${mobileExpanded ? ' is-mobile-open' : ''}`}
      style={panelStyle}
      aria-label="Analyse de la carte"
    >
      <div className="analysis-panel-frame">
        <button
          type="button"
          className="analysis-mobile-toggle"
          aria-expanded={mobileExpanded}
          aria-controls={contentId}
          onClick={() => setMobileExpanded((previous) => !previous)}
        >
          <BarChart3 size={17} aria-hidden="true" />
          <span>Analyse</span>
          {isFeaturePinned && <span className="analysis-mobile-pin"><Pin size={13} aria-hidden="true" /> Objet épinglé</span>}
          <ChevronDown className={mobileExpanded ? 'is-open' : ''} size={17} aria-hidden="true" />
        </button>

        <div id={contentId} className="analysis-panel-content">
          <div className={`analysis-feature-status${isFeaturePinned ? ' is-pinned' : ''}`}>
            <div className="analysis-feature-state" role="status" aria-live="polite">
              {isFeaturePinned && <Pin size={14} aria-hidden="true" />}
              <span>{statusLabel}</span>
            </div>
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
          </div>

          {!isMobile && overview}

          <div className="analysis-panel-scroll">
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
                return (
                  <div key={className} className={`analysis-class${isClassSelected ? ' is-selected' : ''}${expanded ? ' is-expanded' : ''}`}>
                    <div className="analysis-class-row">
                      <button
                        type="button"
                        className="analysis-class-map"
                        onClick={() => onSelectClass(className)}
                        aria-label={`Cartographier la classe ${className}`}
                        aria-pressed={isClassSelected}
                        title={`Cartographier la classe ${className}`}
                      >
                        <span className="analysis-class-dot" style={{ backgroundColor: classInfo.color }} />
                      </button>
                      <button
                        type="button"
                        className="analysis-class-expand"
                        onClick={() => onToggleClass(className)}
                        aria-label={`${expanded ? 'Replier' : 'Déplier'} les attributs de ${className}`}
                        aria-expanded={expanded}
                        aria-controls={classContentId}
                        title={classInfo.description}
                      >
                        <span className="analysis-class-label">
                          <span className="analysis-class-name">{className}</span>
                          {expanded && <span className="analysis-class-description">{classInfo.description.replace(/ \?/g, '\u00a0?')}</span>}
                        </span>
                        <span className="analysis-score">{formatPanelValue(classInfo.average)}</span>
                        <ChevronRight className={expanded ? 'is-open' : ''} size={14} aria-hidden="true" />
                      </button>
                    </div>

                    {expanded && (
                      <div id={classContentId} className="analysis-class-content">
                        {classInfo.attributes.map((attr) => {
                          const attrKey = `${className}.${attr.technicalName}`;
                          const available = isAtlasAttributeAvailable(attr);
                          const selected = selectedAttribute === attrKey;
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
                                <div className="analysis-attribute-bar" aria-hidden="true">
                                  <motion.span
                                    initial={false}
                                    animate={{ width: `${value * 100}%` }}
                                    transition={{ duration: reduceMotion ? 0 : 0.15 }}
                                  />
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

            {isBinaryView ? (
              <section className="analysis-legend atlas-binary-legend" aria-label="Légende du seuil atteint">
                <h2 className="analysis-map-caption">Seuil atteint</h2>
                <p className="analysis-legend-note">Conditions minimales de sécurité et d'infrastructure selon le modèle.</p>
                <div className="analysis-legend-categories">
                  <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.met }} />Atteint</span>
                  <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.unmet }} />Non atteint</span>
                  <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.noData }} />Sans donnée</span>
                </div>
                <p className="analysis-legend-note">Lecture des tronçons. Ce seuil ne garantit pas à lui seul la sécurité réelle d'un trajet.</p>
              </section>
            ) : (
              <section className="analysis-legend" aria-label="Légende cartographique">
                <h2 className="analysis-map-caption" data-map-field={legendField}>{mapLegendLabel}</h2>
                <button
                  type="button"
                  className="analysis-distribution-toggle"
                  onClick={onToggleDistribution}
                  aria-expanded={showDistribution}
                  aria-controls={distributionId}
                >
                  <span>Légende <small>({colorMode === 'quantile' ? 'quantiles' : 'linéaire'} · {activeColorScale.label})</small></span>
                  <ChevronRight className={showDistribution ? 'is-open' : ''} size={14} aria-hidden="true" />
                </button>

                {onColorModeChange && (
                  <div className="analysis-color-modes" role="group" aria-label="Classement des couleurs">
                    <button type="button" aria-pressed={colorMode === 'linear'} onClick={() => onColorModeChange('linear')}>Linéaire</button>
                    <button type="button" aria-pressed={colorMode === 'quantile'} onClick={() => onColorModeChange('quantile')}>Quantile</button>
                  </div>
                )}
                <div className="analysis-scale-labels"><span>Défavorable</span><span>Favorable</span></div>
                <button
                  type="button"
                  className="analysis-color-ramp"
                  aria-label={`${showDistribution ? 'Masquer' : 'Afficher'} la distribution de ${mapLegendLabel}`}
                  onClick={onToggleDistribution}
                >
                  {activeColorScale.palette.map((color, index) => <span key={index} style={{ backgroundColor: color }} />)}
                </button>
                <div className="analysis-scale-labels"><span>0.0</span><span>1.0</span></div>

                {showDistribution && chartsVisible && (
                  <div id={distributionId} className="analysis-distribution">
                    {showDebugParams && debugParams && (
                      <div className="analysis-debug">
                        <div>scale={scale} | mode={mode} | color={colorMode} | palette={activeColorScale.id}</div>
                        <div>attr={debugParams.attr} | layer={debugParams.layerId}</div>
                        <div>th=[{debugParams.thresholds.map((threshold) => threshold.toFixed(2)).join(', ')}]</div>
                      </div>
                    )}
                    <DistributionChart data={distributionData} />
                  </div>
                )}
              </section>
            )}
          </div>
        </div>
      </div>
    </aside>
  );
}
