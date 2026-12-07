import { useId, type ReactNode } from 'react';
import { ChevronDown } from 'lucide-react';

interface MapControlGroupProps {
  label: string;
  compact: boolean;
  expanded: boolean;
  onToggle: () => void;
  children: ReactNode;
}

export function MapControlGroup({ label, compact, expanded, onToggle, children }: MapControlGroupProps) {
  const contentId = useId();
  return (
    <div className={`atlas-map-control-group${compact && expanded ? ' is-expanded' : ''}`} role="group" aria-label={label}>
      {compact ? (
        <button type="button" className="atlas-map-control-toggle" aria-expanded={expanded}
          aria-controls={contentId} onClick={onToggle}>
          <span>{label}</span>
          <ChevronDown size={14} className={expanded ? 'is-open' : ''} aria-hidden="true" />
        </button>
      ) : <span className="atlas-map-control-label">{label}</span>}
      <div id={contentId} className="atlas-map-control-buttons" hidden={compact && !expanded}>
        {children}
      </div>
    </div>
  );
}
