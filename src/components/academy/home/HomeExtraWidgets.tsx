import React, { useMemo } from 'react';
import { ArrowRight, BookOpen, Sparkles } from 'lucide-react';
import {
  AVATAR_WARDROBE,
  computeRewardCounts,
  EXERCISES,
  isWardrobeItemAvailable,
  LAB_LESSONS,
} from '../../../data/motionplayData';
import { useMotionPlay } from '../../../context/MotionPlayContext';
import type { HomeWidgetSpan } from '../../../types/motionplay';

export const AvatarShowcaseWidget: React.FC<{ span: HomeWidgetSpan }> = ({ span }) => {
  const { history, learned, avatarPrefs, setSection } = useMotionPlay();

  const stats = useMemo(() => {
    const counts = computeRewardCounts(history, learned);
    const unlockables = AVATAR_WARDROBE.filter((item) => item.id !== 'none');
    const unlocked = unlockables.filter((item) => isWardrobeItemAvailable(item, counts));
    const nextLocked = unlockables.find((item) => !isWardrobeItemAvailable(item, counts)) ?? null;
    const currentTop = AVATAR_WARDROBE.find((w) => w.category === 'top' && w.id === avatarPrefs.top);
    const currentShoes = AVATAR_WARDROBE.find(
      (w) => w.category === 'shoes' && w.id === avatarPrefs.shoes,
    );
    return { counts, unlocked, total: unlockables.length, nextLocked, currentTop, currentShoes };
  }, [history, learned, avatarPrefs.top, avatarPrefs.shoes]);

  return (
    <section
      aria-label="3D Avatar showcase"
      className="flex h-full flex-col justify-between rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--mp-line)] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              3D Avatar Lab
            </p>
            <h3 className="mt-1 font-display text-3xl font-normal">Your studio companion</h3>
          </div>
          <span className="font-display text-3xl font-normal tabular-nums text-[#4d8f08] dark:text-[#8ef012]">
            {stats.unlocked.length}/{stats.total}
          </span>
        </div>

        <div
          className={`mt-4 grid gap-4 ${
            span === 'full' ? 'sm:grid-cols-2 sm:items-center' : 'grid-cols-1'
          }`}
        >
          <div className="space-y-2 text-xs sm:text-sm text-[var(--mp-muted)]">
            <p className="flex items-center gap-2 text-[var(--mp-ink)] font-semibold">
              {stats.currentTop?.color && (
                <span
                  className="inline-block h-3 w-3 shrink-0 rounded-full border border-black/15"
                  style={{ backgroundColor: stats.currentTop.color }}
                  aria-hidden="true"
                />
              )}
              <span>
                Equipped: {stats.currentTop?.label ?? 'Studio tee'} ·{' '}
                {stats.currentShoes?.label ?? 'Cloud trainers'}
              </span>
            </p>
            <p>
              {stats.nextLocked
                ? `Next unlock: ${stats.nextLocked.label} — complete ${Math.max(
                    0,
                    stats.nextLocked.requiredCount - stats.counts[stats.nextLocked.requirementType],
                  )} more ${
                    stats.nextLocked.requirementType === 'practice'
                      ? 'unique movement'
                      : 'Movement Lab lesson'
                  }.`
                : 'Every wardrobe item is unlocked. Mix colors and test animations in 3D.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {stats.unlocked.slice(0, 6).map((item) => (
              <span
                key={item.id}
                title={item.label}
                className="inline-flex items-center gap-1.5 text-[11px] font-medium text-[var(--mp-muted)]"
              >
                {item.color && (
                  <span
                    className="inline-block h-2.5 w-2.5 rounded-full border border-black/15"
                    style={{ backgroundColor: item.color }}
                    aria-hidden="true"
                  />
                )}
                <span>{item.label}</span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={() => setSection('avatar')}
          className="inline-flex min-h-[42px] whitespace-nowrap items-center gap-2 rounded-full bg-[#111511] px-5 py-2 text-xs font-bold text-white transition-colors hover:bg-[#8ef012] hover:text-[#141914] dark:bg-[#8ef012] dark:text-[#141914]"
        >
          <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Open 3D Avatar Lab</span>
        </button>
      </div>
    </section>
  );
};

export const LabSpotlightWidget: React.FC<{ span: HomeWidgetSpan }> = ({ span }) => {
  const { learned, openAcademyView, openExerciseInStudio } = useMotionPlay();

  const nextLesson = LAB_LESSONS.find((lesson) => !learned.includes(lesson.id)) ?? LAB_LESSONS[0];
  const allComplete = learned.length >= LAB_LESSONS.length;
  const linkedExercise = EXERCISES[nextLesson.exerciseIndex] ?? EXERCISES[0];

  return (
    <section
      aria-label="Movement Lab spotlight"
      className="flex h-full flex-col justify-between rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--mp-line)] pb-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Movement Lab
            </p>
            <h3 className="mt-1 font-display text-3xl font-normal">
              {allComplete ? 'All principles complete' : nextLesson.title}
            </h3>
          </div>
          <span className="font-display text-3xl font-normal tabular-nums text-[var(--mp-ink)]">
            {learned.length}/{LAB_LESSONS.length}
          </span>
        </div>

        <div className={`mt-4 ${span === 'full' ? 'max-w-3xl' : ''}`}>
          <p className="text-xs sm:text-sm leading-relaxed text-[var(--mp-muted)]">
            {allComplete
              ? 'You have completed every principle check in the Movement Lab. Revisit any topic anytime or try a linked movement in Motion Studio.'
              : nextLesson.body}
          </p>
          <p className="mt-2.5 text-xs font-medium text-[var(--mp-ink)]">
            Linked practice · {linkedExercise.name}
          </p>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap gap-2.5">
        <button
          type="button"
          onClick={() => openAcademyView('lab')}
          className="inline-flex min-h-[42px] whitespace-nowrap items-center gap-2 rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.02]"
        >
          <BookOpen className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{allComplete ? 'Review Movement Lab' : 'Take knowledge check'}</span>
        </button>
        <button
          type="button"
          onClick={() => openExerciseInStudio(linkedExercise.id)}
          className="inline-flex min-h-[42px] whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
        >
          <span>Practise {linkedExercise.name}</span>
          <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    </section>
  );
};
