import { getModeTheme, type AtlasMode, type AtlasScale } from '../config/modes';
import { Route, LayoutGrid, Map } from 'lucide-react';

interface ScaleToggleProps {
  mode: AtlasMode;
  scale: AtlasScale;
  onScaleChange: (scale: AtlasScale) => void;
  availableCarreau200?: boolean;
  availableZoneTrafic?: boolean;
  networkOnly?: boolean;
}

export function ScaleToggle({
  mode,
  scale,
  onScaleChange,
  availableCarreau200 = true,
  availableZoneTrafic = true,
  networkOnly = false
}: ScaleToggleProps) {
  const theme = getModeTheme(mode);
  const zoneLabel = 'Secteur';
  const zoneTitle = mode === 'bikeability'
    ? 'Secteur - Grand Genève'
    : 'Secteur - données GIREC';

  return (
    <div className="atlas-segmented atlas-scale-toggle bg-white rounded-full flex overflow-hidden" style={{ border: `1px solid ${theme.accentBorder}` }}>
      <button
        aria-pressed={scale === 'segment'}
        onClick={() => onScaleChange('segment')}
        className={`atlas-segment-button px-3 py-2 flex items-center gap-2 transition-all text-xs ${
          scale === 'segment'
            ? 'text-white'
            : 'text-[#5A5A5A] hover:text-[#1A1A1A]'
        }`}
        style={scale === 'segment' ? { backgroundColor: theme.accent, color: theme.accentContrast, fontFamily: 'Arial, sans-serif' } : { fontFamily: 'Arial, sans-serif' }}
        title="Rue - Tronçon de rue"
        aria-label="Rue - Tronçon de rue"
      >
        <Route className="w-3.5 h-3.5" />
        <span className="atlas-toggle-label">Rue</span>
      </button>
      <div className="w-px" style={{ backgroundColor: theme.accentBorder }} />
      <button
        aria-pressed={scale === 'carreau200'}
        onClick={() => onScaleChange('carreau200')}
        disabled={networkOnly || !availableCarreau200}
        className={`atlas-segment-button px-3 py-2 flex items-center gap-2 transition-all text-xs ${
          scale === 'carreau200'
            ? 'text-white'
            : availableCarreau200
              ? 'text-[#5A5A5A] hover:text-[#1A1A1A]'
              : 'text-[#A0A0A0] cursor-not-allowed'
        }`}
        style={scale === 'carreau200' ? { backgroundColor: theme.accent, color: theme.accentContrast, fontFamily: 'Arial, sans-serif' } : { fontFamily: 'Arial, sans-serif' }}
        title={networkOnly ? 'Seuil binaire : lecture sur les tronçons uniquement' : availableCarreau200 ? 'Quartier - Grille statistique 200 m' : 'Quartier - données indisponibles'}
        aria-label={networkOnly ? 'Quartier - seuil binaire disponible sur les tronçons uniquement' : availableCarreau200 ? 'Quartier - Grille statistique 200 m' : 'Quartier - données indisponibles'}
      >
        <LayoutGrid className="w-3.5 h-3.5" />
        <span className="atlas-toggle-label">Quartier</span>
        {!availableCarreau200 && (
          <span
            className="atlas-missing-badge ml-1 rounded-full px-1.5 py-0.5 text-[8px] uppercase tracking-wide"
            style={{ backgroundColor: theme.accentLight, color: theme.accentDark }}
          >
            Données manquantes
          </span>
        )}
      </button>
      <div className="w-px" style={{ backgroundColor: theme.accentBorder }} />
      <button
        aria-pressed={scale === 'zoneTrafic'}
        onClick={() => onScaleChange('zoneTrafic')}
        disabled={networkOnly || !availableZoneTrafic}
        className={`atlas-segment-button px-3 py-2 flex items-center gap-2 transition-all text-xs ${
          scale === 'zoneTrafic'
            ? 'text-white'
            : availableZoneTrafic
              ? 'text-[#5A5A5A] hover:text-[#1A1A1A]'
              : 'text-[#A0A0A0] cursor-not-allowed'
        }`}
        style={scale === 'zoneTrafic' ? { backgroundColor: theme.accent, color: theme.accentContrast, fontFamily: 'Arial, sans-serif' } : { fontFamily: 'Arial, sans-serif' }}
        title={networkOnly ? 'Seuil binaire : lecture sur les tronçons uniquement' : availableZoneTrafic ? zoneTitle : `${zoneLabel} - données indisponibles`}
        aria-label={networkOnly ? 'Secteur - seuil binaire disponible sur les tronçons uniquement' : availableZoneTrafic ? zoneTitle : `${zoneLabel} - données indisponibles`}
      >
        <Map className="w-3.5 h-3.5" />
        <span className="atlas-toggle-label">{zoneLabel}</span>
        {!availableZoneTrafic && (
          <span
            className="atlas-missing-badge ml-1 rounded-full px-1.5 py-0.5 text-[8px] uppercase tracking-wide"
            style={{ backgroundColor: theme.accentLight, color: theme.accentDark }}
          >
            Données manquantes
          </span>
        )}
      </button>
    </div>
  );
}
