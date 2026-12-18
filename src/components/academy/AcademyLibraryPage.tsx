import React, { useMemo, useRef, useState } from 'react';
import { Camera, Search, X } from 'lucide-react';
import { EXERCISES, getScaledTarget } from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { useModalFocusTrap } from '../../lib/focusTrap';
import { studioAudio } from '../../lib/audioCues';
import type { ExerciseItem } from '../../types/motionplay';
import { ExerciseIllustration } from '../shared/ExerciseIllustration';

const CATEGORIES = ['All', 'Yoga', 'Balance', 'Stretching', 'Mobility', 'Fitness'] as const;

export const AcademyLibraryPage: React.FC = () => {
  const { openExerciseInStudio, profile } = useMotionPlay();
  const [filter, setFilter] = useState<string>('All');
  const [query, setQuery] = useState<string>('');
  const [previewItem, setPreviewItem] = useState<ExerciseItem | null>(null);
  const previewDialogRef = useRef<HTMLDivElement | null>(null);

  useModalFocusTrap(Boolean(previewItem), previewDialogRef, () => setPreviewItem(null));

  const visibleExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return EXERCISES.filter((ex) => {
      if (filter !== 'All' && ex.category !== filter) return false;
      if (!q) return true;
      return (
        ex.name.toLowerCase().includes(q) ||
        ex.category.toLowerCase().includes(q) ||
        ex.instructions.toLowerCase().includes(q)
      );
    });
  }, [filter, query]);

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Training library
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Find your next movement.
        </h2>
      </div>

      <div className="flex flex-col gap-4 border-y border-[var(--mp-line)] py-4 md:flex-row md:items-center md:justify-between">
        <div className="relative w-full max-w-sm">
          <Search
            className="pointer-events-none absolute left-4 top-1/2 h-4 w-4 -translate-y-1/2 text-[var(--mp-muted)]"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search movements…"
            aria-label="Search movements"
            className="min-h-[44px] w-full rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] pl-11 pr-4 text-sm text-[var(--mp-ink)]"
          />
        </div>

        <div className="flex flex-wrap gap-2" role="group" aria-label="Filter by category">
          {CATEGORIES.map((cat) => {
            const active = filter === cat;
            return (
              <button
                key={cat}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  studioAudio.play('pop');
                  setFilter(cat);
                }}
                className={`mp-tactile min-h-[44px] whitespace-nowrap rounded-full border px-4 py-2 text-xs font-semibold ${
                  active
                    ? 'border-[#8ef012] bg-[#8ef012] text-[#141914]'
                    : 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>
      </div>

      {visibleExercises.length === 0 ? (
        <p role="status" className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-8 text-sm text-[var(--mp-muted)]">
          No movements match your search.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {visibleExercises.map((ex) => {
            const scaledTarget = getScaledTarget(ex, profile);
            return (
              <article
                key={ex.id}
                className="mp-tactile group flex flex-col overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] hover:border-[var(--mp-ink)]/30"
              >
                <button
                  type="button"
                  onClick={() => {
                    studioAudio.play('snap');
                    setPreviewItem(ex);
                  }}
                  aria-label={`Preview ${ex.name}`}
                  className="mp-hatch flex h-44 w-full items-center justify-center p-4 text-left"
                  style={{ backgroundColor: ex.accentBg }}
                >
                  <div className="h-full w-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    <ExerciseIllustration poseArt={ex.poseArt} />
                  </div>
                </button>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mp-muted)] tabular-nums">
                    {ex.category} · {scaledTarget} {ex.mode === 'hold' ? 'sec' : 'reps'}
                  </p>
                  <h3 className="mt-1.5 text-lg font-semibold text-[var(--mp-ink)]">{ex.name}</h3>
                  <p className="mt-1 text-xs text-[var(--mp-muted)]">
                    {ex.cameraCapability === 'auto-rep'
                      ? 'Camera: Auto rep counting'
                      : 'Camera: Live pose mirror'}
                  </p>
                  <div className="mt-5 flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => openExerciseInStudio(ex.id)}
                      className="min-h-[42px] whitespace-nowrap rounded-full bg-[#8ef012] px-4 py-2 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.02]"
                    >
                      Practise ↗
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewItem(ex)}
                      className="min-h-[42px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
                    >
                      Details
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {previewItem && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="library-preview-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4 backdrop-blur-xs"
        >
          <div
            ref={previewDialogRef}
            tabIndex={-1}
            className="mp-slot-snap relative w-full max-w-2xl overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] shadow-2xl outline-none"
          >
            <button
              type="button"
              onClick={() => setPreviewItem(null)}
              aria-label="Close movement preview"
              className="absolute right-4 top-4 z-10 inline-flex h-10 w-10 items-center justify-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)]/90 text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]"
            >
              <X className="h-4 w-4" />
            </button>

            <div className="grid grid-cols-1 md:grid-cols-[0.9fr_1.1fr]">
              <div
                className="mp-hatch flex min-h-[220px] items-center justify-center p-6"
                style={{ backgroundColor: previewItem.accentBg }}
              >
                <ExerciseIllustration poseArt={previewItem.poseArt} />
              </div>

              <div className="p-6 sm:p-8 flex flex-col justify-between space-y-4">
                <div>
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012]">
                    {previewItem.category} · {getScaledTarget(previewItem, profile)}{' '}
                    {previewItem.mode === 'hold' ? 'sec hold' : 'reps'}
                    {profile?.level ? ` · ${profile.level}` : ''}
                  </p>
                  <h3 id="library-preview-title" className="mt-2 font-display text-3xl sm:text-4xl font-normal">
                    {previewItem.name}
                  </h3>
                  <p className="mt-3 text-sm leading-relaxed text-[var(--mp-ink)]">
                    {previewItem.instructions}
                  </p>

                  <div className="mt-4 space-y-1.5 border-t border-[var(--mp-line)] pt-3 text-xs text-[var(--mp-muted)]">
                    <p className="flex items-center gap-1.5 font-medium text-[var(--mp-ink)]">
                      <Camera className="h-3.5 w-3.5 text-[#4d8f08] dark:text-[#8ef012]" aria-hidden="true" />
                      <span>
                        {previewItem.cameraCapability === 'auto-rep'
                          ? 'Optional camera counts reps automatically.'
                          : 'Optional camera shows a live visual pose mirror.'}
                      </span>
                    </p>
                    {previewItem.bilateral && (
                      <p>Studio includes a halfway chime so you know when to switch sides.</p>
                    )}
                    <p>Move within a comfortable range and use a wall or chair for support if helpful.</p>
                  </div>
                </div>

                <div className="flex flex-wrap gap-2.5 pt-2">
                  <button
                    type="button"
                    onClick={() => {
                      const id = previewItem.id;
                      setPreviewItem(null);
                      openExerciseInStudio(id);
                    }}
                    className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2 text-xs font-bold text-[#141914]"
                  >
                    Start in Motion Studio →
                  </button>
                  <button
                    type="button"
                    onClick={() => setPreviewItem(null)}
                    className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
                  >
                    Close
                  </button>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
