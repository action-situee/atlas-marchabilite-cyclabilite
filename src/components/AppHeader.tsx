import { useLayoutEffect, useRef, useState } from 'react';
import { Info } from 'lucide-react';
import { ModeToggle } from './ModeToggle';
import { ScaleToggle } from './ScaleToggle';
import { TerritoryToggle } from './TerritoryToggle';
import { IndexViewToggle } from './IndexViewToggle';
import { BINARY_VIEW_COLORS } from '../utils/mapViews.mjs';
import { getModeTheme, type AnalysisTerritory, type AtlasMapView, type AtlasMode, type AtlasScale } from '../config/modes';
import './AppHeader.css';

interface AppHeaderProps {
  mode: AtlasMode;
  territory: AnalysisTerritory;
  scale: AtlasScale;
  views: AtlasMapView[];
  mapView: AtlasMapView | null;
  onModeChange: (mode: AtlasMode) => void;
  onTerritoryChange: (territory: AnalysisTerritory) => void;
  onScaleChange: (scale: AtlasScale) => void;
  onViewChange: (view: AtlasMapView) => void;
  availableCarreau200: boolean;
  availableZoneTrafic: boolean;
  scoreLabel: string;
  scoreTitle: string;
  scoreDescription: string;
  scoreField: string;
  hasActiveFeature: boolean;
  onInfo: () => void;
  onHeightChange: (height: number) => void;
}

export function AppHeader({
  mode, territory, scale, views, mapView, onModeChange, onTerritoryChange,
  onScaleChange, onViewChange, availableCarreau200, availableZoneTrafic,
  scoreLabel, scoreTitle, scoreDescription, scoreField, hasActiveFeature, onInfo, onHeightChange
}: AppHeaderProps) {
  const headerRef = useRef<HTMLElement>(null);
  const [useLocalLogo, setUseLocalLogo] = useState(false);
  const theme = getModeTheme(mode);
  const binary = mapView?.kind === 'binary';

  useLayoutEffect(() => {
    const header = headerRef.current;
    if (!header) return;
    const measure = () => onHeightChange(Math.ceil(header.getBoundingClientRect().height));
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(header);
    return () => observer.disconnect();
  }, [onHeightChange]);

  return (
    <header
      ref={headerRef}
      className={`app-header atlas-app-header${views.length ? ' has-map-views' : ''}${binary ? ' is-threshold-view' : ''}`}
      style={{ borderColor: theme.accentBorder }}
    >
      <div className="atlas-header-grid">
        <div className="atlas-header-identity-row">
          <div className="atlas-header-brand">
            <a href="https://situee.ch" target="_blank" rel="noreferrer" aria-label="Située">
              <img
                src={useLocalLogo ? '/images/action-situee.png' : 'https://github.com/action-situee/assets/blob/main/images/Fichier%2037@3x.png?raw=true'}
                onError={() => setUseLocalLogo(true)}
                alt="Située"
                width="537"
                height="610"
              />
            </a>
            <div className="atlas-header-brand-text">
              <h1>Mobilité Active</h1>
              <p title="Outil développé sur fonds propres pour accélérer la transition">Outil développé sur fonds propres pour accélérer la transition</p>
            </div>
          </div>
          <div className="app-score-pill atlas-header-score" data-map-field={scoreField}
            aria-label={scoreLabel === '—' ? `${scoreTitle} non disponible` : `${scoreTitle} ${scoreLabel}`}
            title={`${scoreDescription}${hasActiveFeature ? '' : ' Disponible au survol de la carte.'}`}
            style={{ backgroundColor: theme.accentLight, color: theme.accentDark }}>
            <span className="atlas-header-score-label">{scoreTitle}</span>
            <span className="atlas-header-score-value">{scoreLabel}</span>
          </div>
        </div>

        <div className="atlas-header-settings-row" role="group" aria-label="Indice, territoire et échelle">
          <div className="atlas-header-field atlas-header-index">
            <span className="atlas-header-label">Indice</span>
            <ModeToggle mode={mode} onModeChange={onModeChange} />
          </div>
          <div className="atlas-header-field atlas-header-territory">
            <span className="atlas-header-label">Territoire</span>
            <TerritoryToggle mode={mode} territory={territory} onTerritoryChange={onTerritoryChange} />
          </div>
          <div className="atlas-header-field atlas-header-scale">
            <span className="atlas-header-label">Échelle</span>
            <ScaleToggle mode={mode} scale={scale} onScaleChange={onScaleChange}
              availableCarreau200={availableCarreau200} availableZoneTrafic={availableZoneTrafic}
              networkOnly={binary} />
          </div>
        </div>

        {mapView && (
          <div className="atlas-header-field atlas-header-view">
            <div className="atlas-header-label">
              <span>Lecture</span>
              {binary && (
                <span className="atlas-header-threshold-key" aria-label="Légende du seuil sur les tronçons">
                  <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.met }} />Atteint</span>
                  <span><i style={{ backgroundColor: BINARY_VIEW_COLORS.unmet }} />Non atteint</span>
                </span>
              )}
            </div>
            <IndexViewToggle views={views} selectedId={mapView.id} onChange={onViewChange} />
          </div>
        )}

        <button className="app-info-button atlas-header-info" onClick={onInfo} title="Informations" aria-label="Informations"
          style={{ color: theme.accentDark, borderColor: theme.accentBorder }}>
          <Info size={16} />
        </button>
      </div>
    </header>
  );
}
