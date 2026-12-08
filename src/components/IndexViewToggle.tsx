import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { X } from 'lucide-react';
import type { AtlasMapView } from '../config/modes';
import './IndexViewToggle.css';

interface IndexViewToggleProps {
  views: AtlasMapView[];
  selectedId: string;
  onChange: (view: AtlasMapView) => void;
}

export function IndexViewToggle({ views, selectedId, onChange }: IndexViewToggleProps) {
  const [previewId, setPreviewId] = useState<string | null>(null);
  const [position, setPosition] = useState<{ left: number; top: number } | null>(null);
  const tooltipId = useId();
  const buttons = useRef(new Map<string, HTMLButtonElement>());
  const previewRef = useRef<HTMLDivElement>(null);
  const restoringFocus = useRef(false);
  const closeTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const preview = views.find((view) => view.id === previewId);
  const cancelClose = () => {
    if (closeTimer.current !== null) clearTimeout(closeTimer.current);
    closeTimer.current = null;
  };
  const showPreview = (id: string) => {
    cancelClose();
    if (id !== previewId) setPosition(null);
    setPreviewId(id);
  };
  const dismissPreview = (restoreFocus = false) => {
    cancelClose();
    const trigger = previewId ? buttons.current.get(previewId) : null;
    const focusInside = previewRef.current?.contains(document.activeElement);
    setPreviewId(null);
    if (restoreFocus && focusInside && trigger) {
      // Returning keyboard focus must not immediately reopen the explanation.
      restoringFocus.current = true;
      trigger.focus({ preventScroll: true });
      restoringFocus.current = false;
    }
  };
  const scheduleClose = () => {
    cancelClose();
    closeTimer.current = setTimeout(() => {
      if (!previewRef.current?.contains(document.activeElement)
        && ![...buttons.current.values()].some((button) => button === document.activeElement)) setPreviewId(null);
    }, 120);
  };

  useLayoutEffect(() => {
    const button = previewId ? buttons.current.get(previewId) : null;
    const tooltip = previewRef.current;
    if (!button || !tooltip) return;
    const anchor = button.getBoundingClientRect();
    const box = tooltip.getBoundingClientRect();
    const left = Math.max(12, Math.min(anchor.left + (anchor.width - box.width) / 2, window.innerWidth - box.width - 12));
    const top = Math.max(12, Math.min(anchor.bottom + 8, window.innerHeight - box.height - 12));
    setPosition({ left, top });
  }, [previewId, preview?.description]);

  useEffect(() => {
    if (!previewId) return;
    const dismiss = () => dismissPreview();
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.stopPropagation();
      dismissPreview(true);
    };
    const onPointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (previewRef.current?.contains(target)) return;
      if ([...buttons.current.values()].some((button) => button.contains(target))) return;
      dismiss();
    };
    window.addEventListener('keydown', onKeyDown, true);
    window.addEventListener('pointerdown', onPointerDown, true);
    window.addEventListener('resize', dismiss);
    return () => {
      window.removeEventListener('keydown', onKeyDown, true);
      window.removeEventListener('pointerdown', onPointerDown, true);
      window.removeEventListener('resize', dismiss);
    };
  }, [previewId]);

  useEffect(() => () => cancelClose(), []);

  return (
    <div className="atlas-index-views" role="group" aria-label="Lecture de la cyclabilité">
      {views.map((view) => (
        <button
          key={view.id}
          ref={(element) => { if (element) buttons.current.set(view.id, element); else buttons.current.delete(view.id); }}
          type="button"
          aria-label={view.shortLabel && view.shortLabel !== view.label ? `${view.label} (${view.shortLabel})` : view.label}
          aria-pressed={view.id === selectedId}
          aria-haspopup="dialog"
          aria-expanded={view.id === previewId}
          aria-controls={view.id === previewId ? tooltipId : undefined}
          onPointerEnter={(event) => { if (event.pointerType !== 'touch') showPreview(view.id); }}
          onPointerLeave={scheduleClose}
          onFocus={() => { if (!restoringFocus.current) showPreview(view.id); }}
          onBlur={scheduleClose}
          onClick={() => { onChange(view); showPreview(view.id); }}
        >
          <span className="atlas-method-label-full">{view.label}</span>
          <span className="atlas-method-label-short" aria-hidden="true">{view.shortLabel || view.label}</span>
        </button>
      ))}
      {preview && createPortal(
        <div id={tooltipId} ref={previewRef} className="atlas-method-preview" role="dialog" aria-modal="false"
          aria-labelledby={`${tooltipId}-title`} aria-describedby={`${tooltipId}-description`}
          style={{ left: position?.left ?? 0, top: position?.top ?? 0, visibility: position ? 'visible' : 'hidden' }}
          onPointerEnter={cancelClose} onPointerLeave={scheduleClose} onFocus={cancelClose} onBlur={scheduleClose}>
          <div className="atlas-method-preview-heading">
            <p id={`${tooltipId}-title`} className="atlas-method-preview-title">{preview.previewTitle || preview.label}</p>
            <button type="button" className="atlas-method-preview-close" aria-label="Fermer l’explication"
              onClick={() => dismissPreview(true)}><X size={14} aria-hidden="true" /></button>
          </div>
          <p id={`${tooltipId}-description`}>{preview.description}</p>
        </div>, document.body
      )}
    </div>
  );
}
