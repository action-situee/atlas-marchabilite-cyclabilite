import type { AtlasMapView } from '../config/modes';

interface IndexViewToggleProps {
  views: AtlasMapView[];
  selectedId: string;
  onChange: (view: AtlasMapView) => void;
}

export function IndexViewToggle({ views, selectedId, onChange }: IndexViewToggleProps) {
  return (
    <div className="atlas-index-views" role="group" aria-label="Lecture de la cyclabilité">
      {views.map((view) => (
        <button
          key={view.id}
          type="button"
          aria-pressed={view.id === selectedId}
          title={view.description}
          onClick={() => onChange(view)}
        >
          {view.label}
        </button>
      ))}
    </div>
  );
}
