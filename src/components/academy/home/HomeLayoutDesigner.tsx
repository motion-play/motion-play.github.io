import React from 'react';
import { Check, GripVertical, Plus, RotateCcw, Sparkles } from 'lucide-react';
import type {
  AcademyHomeLayout,
  HomeDensity,
  HomeHeroStyle,
  HomeWidgetId,
} from '../../../types/motionplay';
import { studioAudio } from '../../../lib/audioCues';
import { DEFAULT_HOME_LAYOUT, VALID_HOME_WIDGETS } from '../../../lib/storage';

export interface HomeWidgetMeta {
  id: HomeWidgetId;
  title: string;
}

export const HOME_WIDGET_META: Record<HomeWidgetId, HomeWidgetMeta> = {
  hero: { id: 'hero', title: 'Spotlight' },
  overview: { id: 'overview', title: 'Today' },
  checklist: { id: 'checklist', title: 'Checklist' },
  planner: { id: 'planner', title: 'Week' },
  featured: { id: 'featured', title: 'Movements' },
  avatar: { id: 'avatar', title: '3D Avatar' },
  lab: { id: 'lab', title: 'Lab' },
};

const WidgetMiniWireframe: React.FC<{ id: HomeWidgetId; active: boolean }> = ({ id, active }) => {
  const accent = active ? '#8ef012' : 'currentColor';
  switch (id) {
    case 'hero':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="60" height="30" rx="6" fill="currentColor" opacity="0.14" />
          <path d="M40 3 H56 A6 6 0 0 1 62 9 V27 A6 6 0 0 1 56 33 H34 Z" fill={accent} opacity="0.9" />
          <rect x="8" y="10" width="22" height="5" rx="2" fill="currentColor" opacity="0.7" />
          <rect x="8" y="18" width="15" height="3" rx="1.5" fill="currentColor" opacity="0.4" />
          <rect x="8" y="24" width="12" height="5" rx="2.5" fill={accent} />
        </svg>
      );
    case 'overview':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="35" height="30" rx="5" fill={accent} opacity="0.22" />
          <rect x="7" y="10" width="22" height="4" rx="2" fill="currentColor" opacity="0.75" />
          <rect x="7" y="22" width="25" height="3" rx="1.5" fill={accent} />
          <rect x="40" y="3" width="10" height="14" rx="3" fill="currentColor" opacity="0.14" />
          <rect x="52" y="3" width="10" height="14" rx="3" fill="currentColor" opacity="0.14" />
          <rect x="40" y="19" width="10" height="14" rx="3" fill="currentColor" opacity="0.14" />
          <rect x="52" y="19" width="10" height="14" rx="3" fill="currentColor" opacity="0.14" />
        </svg>
      );
    case 'checklist':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="60" height="30" rx="5" fill="currentColor" opacity="0.08" />
          <circle cx="11" cy="11" r="3" fill={accent} />
          <rect x="18" y="9" width="32" height="3.5" rx="1.5" fill="currentColor" opacity="0.6" />
          <circle cx="11" cy="19" r="3" fill="#1677ff" />
          <rect x="18" y="17" width="26" height="3.5" rx="1.5" fill="currentColor" opacity="0.5" />
          <circle cx="11" cy="27" r="3" fill="#a855f7" />
          <rect x="18" y="25" width="30" height="3.5" rx="1.5" fill="currentColor" opacity="0.4" />
        </svg>
      );
    case 'planner':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="60" height="30" rx="5" fill="currentColor" opacity="0.08" />
          <rect x="8" y="8" width="20" height="4" rx="2" fill="currentColor" opacity="0.7" />
          {[0, 1, 2, 3, 4, 5, 6].map((d) => (
            <circle
              key={d}
              cx={10 + d * 7.2}
              cy="22"
              r="2.8"
              fill={d % 2 === 0 ? accent : 'currentColor'}
              opacity={d % 2 === 0 ? 1 : 0.25}
            />
          ))}
        </svg>
      );
    case 'featured':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          {[0, 1, 2, 3].map((c) => (
            <g key={c} transform={`translate(${3 + c * 15}, 5)`}>
              <rect x="0" y="0" width="13" height="26" rx="3" fill="currentColor" opacity="0.12" />
              <rect x="0" y="0" width="13" height="14" rx="3" fill={accent} opacity={0.28 + c * 0.14} />
              <circle cx="6.5" cy="7" r="3" fill="currentColor" opacity="0.65" />
              <rect x="2" y="18" width="9" height="2.5" rx="1" fill="currentColor" opacity="0.55" />
            </g>
          ))}
        </svg>
      );
    case 'avatar':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="60" height="30" rx="5" fill="currentColor" opacity="0.08" />
          <circle cx="20" cy="11" r="4" fill={accent} />
          <path d="M20 15 V24 M13 18 H27 M20 24 L15 30 M20 24 L25 30" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" opacity="0.75" />
          <rect x="34" y="10" width="20" height="4" rx="2" fill="currentColor" opacity="0.6" />
          <circle cx="37" cy="21" r="3" fill="#1677ff" />
          <circle cx="45" cy="21" r="3" fill="#a855f7" />
          <circle cx="53" cy="21" r="3" fill={accent} />
        </svg>
      );
    case 'lab':
      return (
        <svg viewBox="0 0 64 36" className="h-9 w-16 shrink-0" aria-hidden="true">
          <rect x="2" y="3" width="60" height="30" rx="5" fill="currentColor" opacity="0.08" />
          <path d="M10 24 Q20 10 30 20 T52 12" fill="none" stroke={accent} strokeWidth="2.5" strokeLinecap="round" />
          <circle cx="52" cy="12" r="3" fill={accent} />
          <rect x="10" y="26" width="26" height="3" rx="1.5" fill="currentColor" opacity="0.45" />
        </svg>
      );
  }
};

export interface HomeLayoutPreset {
  id: string;
  label: string;
  apply: (currentPinned: number[]) => AcademyHomeLayout;
}

export const HOME_LAYOUT_PRESETS: HomeLayoutPreset[] = [
  {
    id: 'balanced',
    label: 'Balanced',
    apply: (pinned) => ({
      widgets: DEFAULT_HOME_LAYOUT.widgets.map((w) => ({ ...w })),
      density: 'airy',
      heroStyle: 'midnight',
      pinnedExercises: pinned.length ? [...pinned] : [...DEFAULT_HOME_LAYOUT.pinnedExercises],
    }),
  },
  {
    id: 'focus',
    label: 'Focus',
    apply: (pinned) => ({
      widgets: [
        { id: 'overview', visible: true, span: 'half' },
        { id: 'checklist', visible: true, span: 'half' },
        { id: 'featured', visible: true, span: 'full' },
        { id: 'hero', visible: false, span: 'full' },
        { id: 'planner', visible: false, span: 'half' },
        { id: 'avatar', visible: false, span: 'half' },
        { id: 'lab', visible: false, span: 'half' },
      ],
      density: 'compact',
      heroStyle: 'minimal',
      pinnedExercises: pinned.length ? [...pinned] : [...DEFAULT_HOME_LAYOUT.pinnedExercises],
    }),
  },
  {
    id: 'planner',
    label: 'Studio Mix',
    apply: (pinned) => ({
      widgets: [
        { id: 'hero', visible: true, span: 'full' },
        { id: 'planner', visible: true, span: 'half' },
        { id: 'avatar', visible: true, span: 'half' },
        { id: 'overview', visible: true, span: 'half' },
        { id: 'lab', visible: true, span: 'half' },
        { id: 'checklist', visible: true, span: 'full' },
        { id: 'featured', visible: false, span: 'full' },
      ],
      density: 'airy',
      heroStyle: 'sage',
      pinnedExercises: pinned.length ? [...pinned] : [...DEFAULT_HOME_LAYOUT.pinnedExercises],
    }),
  },
  {
    id: 'full',
    label: 'Everything',
    apply: (pinned) => ({
      widgets: [
        { id: 'hero', visible: true, span: 'full' },
        { id: 'overview', visible: true, span: 'full' },
        { id: 'checklist', visible: true, span: 'half' },
        { id: 'planner', visible: true, span: 'half' },
        { id: 'avatar', visible: true, span: 'half' },
        { id: 'lab', visible: true, span: 'half' },
        { id: 'featured', visible: true, span: 'full' },
      ],
      density: 'airy',
      heroStyle: 'midnight',
      pinnedExercises: pinned.length ? [...pinned] : [...DEFAULT_HOME_LAYOUT.pinnedExercises],
    }),
  },
];

const PresetGlyph: React.FC<{ id: string }> = ({ id }) => {
  if (id === 'focus') {
    return (
      <svg viewBox="0 0 32 22" className="h-5 w-8 shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="14" height="9" rx="2" fill="currentColor" opacity="0.65" />
        <rect x="17" y="1" width="14" height="9" rx="2" fill="currentColor" opacity="0.45" />
        <rect x="1" y="12" width="30" height="9" rx="2" fill="#8ef012" />
      </svg>
    );
  }
  if (id === 'planner') {
    return (
      <svg viewBox="0 0 32 22" className="h-5 w-8 shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="30" height="6" rx="2" fill="#8ef012" />
        <rect x="1" y="9" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.55" />
        <rect x="17" y="9" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.55" />
        <rect x="1" y="16" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.35" />
        <rect x="17" y="16" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }
  if (id === 'full') {
    return (
      <svg viewBox="0 0 32 22" className="h-5 w-8 shrink-0" aria-hidden="true">
        <rect x="1" y="1" width="30" height="5" rx="1.5" fill="#8ef012" />
        <rect x="1" y="8" width="14" height="6" rx="1.5" fill="currentColor" opacity="0.55" />
        <rect x="17" y="8" width="14" height="6" rx="1.5" fill="currentColor" opacity="0.55" />
        <rect x="1" y="16" width="30" height="5" rx="1.5" fill="currentColor" opacity="0.35" />
      </svg>
    );
  }
  return (
    <svg viewBox="0 0 32 22" className="h-5 w-8 shrink-0" aria-hidden="true">
      <rect x="1" y="1" width="30" height="7" rx="2" fill="#8ef012" />
      <rect x="1" y="10" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.55" />
      <rect x="17" y="10" width="14" height="5" rx="1.5" fill="currentColor" opacity="0.55" />
      <rect x="1" y="17" width="30" height="4" rx="1.5" fill="currentColor" opacity="0.35" />
    </svg>
  );
};

interface HomeLayoutDesignerProps {
  layout: AcademyHomeLayout;
  onUpdateLayout: (next: AcademyHomeLayout, snappedId?: HomeWidgetId) => void;
  onResetLayout: () => void;
  onClose: () => void;
  onDockDragStart: (id: HomeWidgetId) => void;
  onDockDragEnd: () => void;
}

export const HomeLayoutDesigner: React.FC<HomeLayoutDesignerProps> = ({
  layout,
  onUpdateLayout,
  onResetLayout,
  onClose,
  onDockDragStart,
  onDockDragEnd,
}) => {
  const toggleWidget = (id: HomeWidgetId) => {
    const target = layout.widgets.find((w) => w.id === id);
    const nextVisible = !target?.visible;
    studioAudio.play(nextVisible ? 'snap' : 'pop');
    onUpdateLayout(
      {
        ...layout,
        widgets: layout.widgets.map((w) => (w.id === id ? { ...w, visible: nextVisible } : w)),
      },
      nextVisible ? id : undefined,
    );
  };

  const setDensity = (density: HomeDensity) => {
    studioAudio.play('snap');
    onUpdateLayout({ ...layout, density });
  };

  const setHeroStyle = (heroStyle: HomeHeroStyle) => {
    studioAudio.play('snap');
    onUpdateLayout({ ...layout, heroStyle }, 'hero');
  };

  return (
    <section
      aria-label="Visual Academy Home Designer"
      className="mp-slot-snap rounded-3xl border border-[#8ef012] bg-[var(--mp-surface)] p-4 sm:p-5 shadow-lg"
    >
      {/* Top Visual Bar: Presets + Color Swatches + Spacing + Done */}
      <div className="flex flex-wrap items-center justify-between gap-3 pb-4 border-b border-[var(--mp-line)]">
        {/* Visual Layout Presets */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Layout presets">
          {HOME_LAYOUT_PRESETS.map((preset) => (
            <button
              key={preset.id}
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                onUpdateLayout(preset.apply(layout.pinnedExercises));
              }}
              className="mp-tactile inline-flex min-h-[42px] whitespace-nowrap items-center gap-2 rounded-2xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3 py-1.5 text-xs font-semibold text-[var(--mp-ink)] hover:border-[#8ef012] hover:bg-[var(--mp-sage)]/60"
            >
              <PresetGlyph id={preset.id} />
              <span>{preset.label}</span>
            </button>
          ))}
        </div>

        {/* Visual Theme Swatches + Spacing Icons + Actions */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Banner Visual Look Swatches */}
          <div
            className="inline-flex items-center gap-1 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] p-1"
            role="group"
            aria-label="Spotlight visual style"
          >
            {(
              [
                { id: 'midnight', label: 'Lime', bg: '#111511', dot: '#8ef012' },
                { id: 'sage', label: 'Sage', bg: '#dcebd9', dot: '#4d8f08' },
                { id: 'minimal', label: 'Clean', bg: '#ffffff', dot: '#171c17' },
              ] as const
            ).map((swatch) => {
              const active = layout.heroStyle === swatch.id;
              return (
                <button
                  key={swatch.id}
                  type="button"
                  title={swatch.label}
                  aria-label={`${swatch.label} theme`}
                  aria-pressed={active}
                  onClick={() => setHeroStyle(swatch.id)}
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full border transition-transform ${
                    active ? 'ring-2 ring-[#8ef012] scale-105' : 'border-[var(--mp-line)] opacity-75 hover:opacity-100'
                  }`}
                  style={{ backgroundColor: swatch.bg }}
                >
                  <span
                    className="h-2.5 w-2.5 rounded-full"
                    style={{ backgroundColor: swatch.dot }}
                  />
                </button>
              );
            })}
          </div>

          {/* Visual Spacing Toggle */}
          <div
            className="inline-flex items-center gap-1 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] p-1"
            role="group"
            aria-label="Grid spacing"
          >
            <button
              type="button"
              title="Airy spacing"
              aria-label="Airy spacing"
              aria-pressed={layout.density === 'airy'}
              onClick={() => setDensity('airy')}
              className={`inline-flex h-8 w-9 items-center justify-center rounded-full ${
                layout.density === 'airy'
                  ? 'bg-[var(--mp-surface)] text-[var(--mp-ink)] shadow-sm'
                  : 'text-[var(--mp-muted)]'
              }`}
            >
              <svg viewBox="0 0 18 14" className="h-3.5 w-4" aria-hidden="true">
                <rect x="1" y="1" width="7" height="12" rx="1.5" fill="currentColor" />
                <rect x="10" y="1" width="7" height="12" rx="1.5" fill="currentColor" />
              </svg>
            </button>
            <button
              type="button"
              title="Compact spacing"
              aria-label="Compact spacing"
              aria-pressed={layout.density === 'compact'}
              onClick={() => setDensity('compact')}
              className={`inline-flex h-8 w-9 items-center justify-center rounded-full ${
                layout.density === 'compact'
                  ? 'bg-[var(--mp-surface)] text-[var(--mp-ink)] shadow-sm'
                  : 'text-[var(--mp-muted)]'
              }`}
            >
              <svg viewBox="0 0 18 14" className="h-3.5 w-4" aria-hidden="true">
                <rect x="2" y="2" width="6.5" height="10" rx="1.2" fill="currentColor" />
                <rect x="9.5" y="2" width="6.5" height="10" rx="1.2" fill="currentColor" />
              </svg>
            </button>
          </div>

          <button
            type="button"
            title="Reset layout"
            aria-label="Reset layout"
            onClick={() => {
              studioAudio.play('snap');
              onResetLayout();
            }}
            className="inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]"
          >
            <RotateCcw className="h-4 w-4" aria-hidden="true" />
          </button>

          <button
            type="button"
            onClick={() => {
              studioAudio.play('snap');
              onClose();
            }}
            className="inline-flex min-h-[40px] whitespace-nowrap items-center gap-1.5 rounded-full bg-[#8ef012] px-4 py-1.5 text-xs font-bold text-[#141914]"
          >
            <Check className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Done</span>
          </button>
        </div>
      </div>

      {/* Visual Drag-or-Tap Block Dock */}
      <div className="pt-3.5">
        <div className="mb-2.5 flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
          <span className="inline-flex items-center gap-1.5">
            <Sparkles className="h-3.5 w-3.5 text-[#4d8f08] dark:text-[#8ef012]" aria-hidden="true" />
            <span>Drag onto grid or tap to toggle</span>
          </span>
        </div>

        <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
          {VALID_HOME_WIDGETS.map((id) => {
            const widget = layout.widgets.find((w) => w.id === id);
            const active = Boolean(widget?.visible);
            const meta = HOME_WIDGET_META[id];
            return (
              <button
                key={id}
                type="button"
                draggable
                aria-pressed={active}
                onDragStart={(e) => {
                  studioAudio.play('grab');
                  e.dataTransfer.effectAllowed = 'move';
                  e.dataTransfer.setData('text/plain', id);
                  onDockDragStart(id);
                }}
                onDragEnd={onDockDragEnd}
                onClick={() => toggleWidget(id)}
                className={`mp-tactile group relative flex flex-col items-center gap-1.5 rounded-2xl border p-2.5 text-center cursor-grab active:cursor-grabbing ${
                  active
                    ? 'border-[#8ef012] bg-[var(--mp-sage)]/70 text-[var(--mp-ink)]'
                    : 'border-dashed border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-muted)] opacity-80 hover:opacity-100 hover:border-[var(--mp-ink)]/40'
                }`}
              >
                <span className="absolute right-1.5 top-1.5 inline-flex h-4 w-4 items-center justify-center rounded-full text-[10px]">
                  {active ? (
                    <Check className="h-3 w-3 text-[#4d8f08] dark:text-[#8ef012]" aria-hidden="true" />
                  ) : (
                    <Plus className="h-3 w-3" aria-hidden="true" />
                  )}
                </span>
                <span className="absolute left-1.5 top-1.5 opacity-35 group-hover:opacity-80">
                  <GripVertical className="h-3 w-3" aria-hidden="true" />
                </span>
                <WidgetMiniWireframe id={id} active={active} />
                <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                  {meta.title}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
};
