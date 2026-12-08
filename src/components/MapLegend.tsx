import { ChevronDown } from 'lucide-react';
import { getColorScale, SOCLE_QUANTILES_ENABLED, type AtlasColorMode, type AtlasColorScale } from '../colors';
import { BINARY_VIEW_COLORS } from '../utils/mapViews.mjs';
import { buildLegendIntervals } from '../utils/analysis.mjs';
import type { AtlasMapLegendContext, AtlasScale } from '../config/modes';
import { DistributionChart, type DistributionData } from './DistributionChart';

export const SUPPORT_LABELS: Record<AtlasScale, string> = {
  segment: 'Tronçons de rue', carreau200: 'Mailles de 200 m', zoneTrafic: 'Secteurs'
};
const bound = (value: number) => value.toLocaleString('fr-CH', { maximumFractionDigits: 3 });

interface MapLegendProps {
  label: string;
  field: string;
  binary: boolean;
  requestedScale: AtlasScale;
  context: AtlasMapLegendContext | null;
  colorMode: AtlasColorMode;
  colorScale: AtlasColorScale;
  socleQuantilesAvailable: boolean;
  expanded: boolean;
  detailsId: string;
  onToggle: () => void;
  onColorModeChange?: (mode: AtlasColorMode) => void;
}

export function MapLegend({ label, field, binary, requestedScale, context, colorMode, colorScale,
  socleQuantilesAvailable, expanded, detailsId, onToggle, onColorModeChange }: MapLegendProps) {
  const palette = getColorScale(colorScale).palette;
  const current = context?.field === field ? context : null;
  const intervals = current ? buildLegendIntervals(current.thresholds, palette) : [];
  const displayScale = current?.scale;
  const ticks = intervals.length ? [0, 3, 6, 9, intervals.length].map((index) => ({
    position: index / intervals.length * 100,
    value: index === 0 ? 0 : index === intervals.length ? 1 : intervals[index].min
  })) : [];
  return (
    <section className="analysis-map-legend" aria-label="Légende cartographique">
      <h2 className="analysis-map-caption" data-map-field={field} data-threshold-field={current?.thresholdField}>Carte : {label}</h2>
      <p className="analysis-support" aria-live="polite">
        {displayScale ? SUPPORT_LABELS[displayScale] : 'Chargement du support…'}
        {requestedScale === 'segment' && displayScale === 'carreau200' &&
          <span title="Zoomez pour afficher les tronçons de rue"> · au dézoom</span>}
      </p>
      {binary ? (
        <>
          <div className="analysis-legend-categories">
            <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.met }} />Socle atteint</span>
            <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.unmet }} />Socle non atteint</span>
            <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.noData }} />Sans donnée</span>
          </div>
          <p className="analysis-legend-note">Socle infrastructurel et sécuritaire du modèle, sans garantie de sécurité réelle.</p>
        </>
      ) : (
        <>
          <div className="analysis-scale-labels"><span>Défavorable</span><span>Favorable</span></div>
          <div className="analysis-color-ramp" role="img" aria-label={`Couleurs de ${label}, du défavorable au favorable`}>
            {palette.map((color, index) => <span key={index} style={{ backgroundColor: color }} />)}
          </div>
          <div className="analysis-legend-ticks" aria-label="Repères des classes de couleur">
            {ticks.length ? ticks.map((tick, index) => (
              <span key={index} title={String(tick.value)} style={{ left: `${tick.position}%` }}>{bound(tick.value)}</span>
            )) : <span>Bornes en cours de chargement…</span>}
          </div>
          <div className="analysis-legend-actions">
            <div className="analysis-color-modes" role="group" aria-label="Classement des couleurs">
              <button type="button" aria-pressed={colorMode === 'linear'} onClick={() => onColorModeChange?.('linear')}>Linéaire</button>
              <button type="button" aria-pressed={colorMode === 'quantile'} onClick={() => onColorModeChange?.('quantile')}>Quantile</button>
              {socleQuantilesAvailable && <button type="button" aria-pressed={colorMode === 'quantile-socle'}
                disabled={!SOCLE_QUANTILES_ENABLED}
                title={SOCLE_QUANTILES_ENABLED
                  ? 'Conserver les scores équilibrés et utiliser les mêmes seuils de couleur que la Méthode Socle, pour ce territoire et cette échelle.'
                  : 'Quantile socle temporairement indisponible.'}
                onClick={() => onColorModeChange?.('quantile-socle')}>Quantile socle</button>}
            </div>
            <button type="button" className="analysis-legend-details-toggle" onClick={onToggle}
              aria-expanded={expanded} aria-controls={detailsId} aria-label="Bornes des couleurs et distribution">
              Détails <ChevronDown size={13} className={expanded ? 'is-open' : ''} aria-hidden="true" />
            </button>
          </div>
          {colorMode === 'quantile-socle' && <p className="analysis-legend-note">Scores équilibrés, seuils de couleur de la Méthode Socle.</p>}
        </>
      )}
    </section>
  );
}

interface LegendDetailsProps {
  id: string;
  context: AtlasMapLegendContext | null;
  field: string;
  colorMode: AtlasColorMode;
  colorScale: AtlasColorScale;
  data: DistributionData | null;
}

export function LegendDetails({ id, context, field, colorMode, colorScale, data }: LegendDetailsProps) {
  const palette = getColorScale(colorScale);
  const current = context?.field === field ? context : null;
  const intervals = current ? buildLegendIntervals(current.thresholds, palette.palette) : [];
  return (
    <section id={id} className="analysis-legend-details" aria-label="Bornes des couleurs et distribution">
      <h2 className="analysis-section-title">Bornes des couleurs</h2>
      <p className="analysis-legend-note">{palette.label} · {colorMode === 'quantile-socle' ? 'Quantile socle' : colorMode === 'quantile' ? 'Quantiles' : 'Linéaire'}<br />
        {current?.thresholdSource === 'territory' ? colorMode === 'quantile-socle'
          ? 'Seuils de la Méthode Socle sur le même territoire et la même échelle ; scores de la méthode équilibrée.'
          : 'Seuils calculés sur le jeu territorial de cette échelle.'
          : current?.thresholdSource === 'viewport' ? 'Seuils calculés sur les objets chargés ; ils peuvent varier avec le cadrage.'
          : current ? 'Seuils fixes de 0 à 1.' : 'Chargement des bornes…'}
      </p>
      <ul className="analysis-intervals">
        {intervals.map((interval, index) => (
          <li key={index} title={`${interval.min} ≤ score ${interval.upperInclusive ? '≤' : '<'} ${interval.max}`}>
            <i style={{ backgroundColor: interval.color }} />
            <span>{interval.empty ? `Classe vide à ${bound(interval.min)}`
              : interval.min === interval.max ? `Score = ${bound(interval.min)}`
              : `${bound(interval.min)} ≤ score ${interval.upperInclusive ? '≤' : '<'} ${bound(interval.max)}`}</span>
          </li>
        ))}
      </ul>
      <p className="analysis-legend-note">Bornes arrondies à 3 décimales. Les couleurs utilisent les valeurs complètes.</p>
      <h2 className="analysis-section-title">Distribution des objets chargés</h2>
      <div className="analysis-distribution"><DistributionChart data={data} /></div>
    </section>
  );
}
