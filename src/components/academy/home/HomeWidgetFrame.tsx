import React from 'react';
import { ChevronLeft, ChevronRight, Columns2, EyeOff, GripVertical, Maximize2 } from 'lucide-react';
import type { HomeWidgetId, HomeWidgetSpan } from '../../../types/motionplay';
import { studioAudio } from '../../../lib/audioCues';
import { HOME_WIDGET_META } from './HomeLayoutDesigner';

interface HomeWidgetFrameProps {
  id: HomeWidgetId;
  span: HomeWidgetSpan;
  index: number;
  visibleCount: number;
  isCustomizing: boolean;
  isDragging: boolean;
  isDragTarget: boolean;
  justSnapped: boolean;
  onDragStart: (id: HomeWidgetId) => void;
  onDragOver: (e: React.DragEvent, id: HomeWidgetId) => void;
  onDrop: (id: HomeWidgetId) => void;
  onDragEnd: () => void;
  onMove: (id: HomeWidgetId, direction: -1 | 1) => void;
  onToggleSpan: (id: HomeWidgetId) => void;
  onHide: (id: HomeWidgetId) => void;
  children: React.ReactNode;
}

export const HomeWidgetFrame: React.FC<HomeWidgetFrameProps> = ({
  id,
  span,
  index,
  visibleCount,
  isCustomizing,
  isDragging,
  isDragTarget,
  justSnapped,
  onDragStart,
  onDragOver,
  onDrop,
  onDragEnd,
  onMove,
  onToggleSpan,
  onHide,
  children,
}) => {
  const spanClass = span === 'half' ? 'lg:col-span-6' : 'lg:col-span-12';
  const meta = HOME_WIDGET_META[id];

  if (!isCustomizing) {
    return (
      <div className={`${spanClass} min-w-0 ${justSnapped ? 'mp-slot-snap rounded-3xl' : ''}`}>
        {children}
      </div>
    );
  }

  return (
    <div
      draggable
      onDragStart={(e) => {
        studioAudio.play('grab');
        e.dataTransfer.effectAllowed = 'move';
        e.dataTransfer.setData('text/plain', id);
        onDragStart(id);
      }}
      onDragOver={(e) => {
        e.preventDefault();
        e.dataTransfer.dropEffect = 'move';
        onDragOver(e, id);
      }}
      onDrop={(e) => {
        e.preventDefault();
        studioAudio.play('snap');
        onDrop(id);
      }}
      onDragEnd={onDragEnd}
      className={`${spanClass} relative min-w-0 flex flex-col rounded-3xl border p-2 transition-all duration-200 cursor-grab active:cursor-grabbing ${
        isDragTarget
          ? 'border-[#8ef012] bg-[var(--mp-sage)]/45 ring-2 ring-[#8ef012] scale-[0.985]'
          : 'border-dashed border-[var(--mp-line)] bg-[var(--mp-surface-alt)]/35 hover:border-[#8ef012]/60'
      } ${isDragging ? 'opacity-45 scale-[0.97]' : ''} ${
        justSnapped ? 'mp-slot-snap' : ''
      }`}
    >
      {/* Drop Target Magnetic Overlay Pill */}
      {isDragTarget && (
        <div className="pointer-events-none absolute inset-0 z-20 flex items-center justify-center rounded-3xl bg-[#8ef012]/10 backdrop-blur-[1px]">
          <span className="rounded-full bg-[#8ef012] px-4 py-1.5 text-xs font-bold text-[#141914] shadow-md">
            Drop to slot here
          </span>
        </div>
      )}

      {/* Minimal Iconic Visual HUD */}
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2 px-1.5 pt-0.5">
        <div className="flex items-center gap-2 min-w-0">
          <span
            className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-[var(--mp-surface)] border border-[var(--mp-line)] text-[var(--mp-ink)]"
            aria-hidden="true"
          >
            <GripVertical className="h-4 w-4" />
          </span>
          <strong className="truncate text-xs font-bold text-[var(--mp-ink)]">
            {meta.title}
          </strong>
        </div>

        <div className="flex items-center gap-1">
          <button
            type="button"
            title={span === 'half' ? 'Expand to full row' : 'Split to 1/2 width'}
            aria-label={span === 'half' ? `Expand ${meta.title}` : `Split ${meta.title}`}
            onClick={() => {
              studioAudio.play('snap');
              onToggleSpan(id);
            }}
            className="inline-flex h-8 whitespace-nowrap items-center gap-1 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-2.5 text-[11px] font-semibold text-[var(--mp-ink)] hover:border-[#8ef012] hover:bg-[var(--mp-sage)]"
          >
            {span === 'half' ? (
              <>
                <Maximize2 className="h-3 w-3" aria-hidden="true" />
                <span>Full</span>
              </>
            ) : (
              <>
                <Columns2 className="h-3 w-3" aria-hidden="true" />
                <span>1/2</span>
              </>
            )}
          </button>

          <button
            type="button"
            disabled={index === 0}
            onClick={() => {
              studioAudio.play('snap');
              onMove(id, -1);
            }}
            aria-label={`Move ${meta.title} earlier`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)] disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            disabled={index === visibleCount - 1}
            onClick={() => {
              studioAudio.play('snap');
              onMove(id, 1);
            }}
            aria-label={`Move ${meta.title} later`}
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)] disabled:opacity-30 disabled:pointer-events-none"
          >
            <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              studioAudio.play('pop');
              onHide(id);
            }}
            aria-label={`Hide ${meta.title}`}
            title="Hide block"
            className="inline-flex h-8 w-8 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-muted)] hover:border-red-500/40 hover:text-red-500"
          >
            <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="min-w-0 flex-1">{children}</div>
    </div>
  );
};
