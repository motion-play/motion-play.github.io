import React, { useRef } from 'react';
import { ACADEMIES, EXERCISES, getScaledTarget } from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { studioAudio } from '../../lib/audioCues';
import { ExerciseIllustration } from '../shared/ExerciseIllustration';

export const AcademyPathwaysPage: React.FC = () => {
  const {
    history,
    selectedPathwayIndex,
    setSelectedPathwayIndex,
    openExerciseInStudio,
    settings,
    profile,
  } = useMotionPlay();

  const detailRef = useRef<HTMLDivElement | null>(null);
  const practicedSet = new Set(history.map((h) => h.i));
  const activePathway = ACADEMIES[selectedPathwayIndex] ?? ACADEMIES[0];

  const handleSelectPathway = (idx: number) => {
    studioAudio.play('snap');
    setSelectedPathwayIndex(idx);
    detailRef.current?.scrollIntoView({
      block: 'start',
      behavior: settings.reduce ? 'auto' : 'smooth',
    });
  };

  return (
    <div className="space-y-10">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Structured learning
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Build your foundations.
        </h2>
        <p className="mt-2 max-w-2xl text-sm text-[var(--mp-muted)]">
          Work through each pathway in order, repeating sessions as needed. Progress is based on completed practice, not a clinical assessment.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {ACADEMIES.map((pathway) => {
          const doneCount = pathway.ids.filter((id) => practicedSet.has(id)).length;
          const firstEx = EXERCISES[pathway.ids[0]];
          const isSelected = pathway.id === selectedPathwayIndex;

          return (
            <article
              key={pathway.id}
              className={`mp-tactile group flex flex-col overflow-hidden rounded-3xl border ${
                isSelected
                  ? 'mp-slot-snap border-[#8ef012] bg-[var(--mp-surface)] shadow-sm'
                  : 'border-[var(--mp-line)] bg-[var(--mp-surface)]'
              }`}
            >
              <div
                className="mp-hatch flex h-40 items-center justify-center p-4"
                style={{ backgroundColor: firstEx.accentBg }}
              >
                <div className="h-full w-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                  <ExerciseIllustration poseArt={firstEx.poseArt} />
                </div>
              </div>
              <div className="flex flex-1 flex-col p-5">
                <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mp-muted)]">
                  Foundation · {pathway.cat}
                </p>
                <h3 className="mt-1.5 text-lg font-semibold">{pathway.name}</h3>
                <p className="mt-1.5 text-sm text-[var(--mp-muted)]">{pathway.desc}</p>

                <div className="my-4 h-1.5 w-full overflow-hidden rounded-full bg-[var(--mp-bg)]">
                  <div
                    className="h-full rounded-full bg-[#5fae0c] dark:bg-[#8ef012]"
                    style={{ width: `${(100 * doneCount) / pathway.ids.length}%` }}
                  />
                </div>
                <p className="mb-5 text-xs font-medium text-[var(--mp-muted)] tabular-nums">
                  {doneCount} / {pathway.ids.length} practised
                </p>

                <button
                  type="button"
                  onClick={() => handleSelectPathway(pathway.id)}
                  className="mt-auto self-start min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mp-sage)]"
                >
                  View pathway →
                </button>
              </div>
            </article>
          );
        })}
      </div>

      <div ref={detailRef} aria-live="polite" className="pt-4 border-t border-[var(--mp-line)]">
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Selected sequence
        </p>
        <h2 className="mt-1 font-display text-3xl sm:text-5xl font-normal">
          {activePathway.name}
        </h2>
        <p className="mt-1 text-sm text-[var(--mp-muted)]">
          Practise in sequence or revisit any movement. Completion records practice, not mastery.
        </p>

        <div className="mt-6 max-w-3xl divide-y divide-[var(--mp-line)] overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)]">
          {activePathway.ids.map((exId, stepIdx) => {
            const ex = EXERCISES[exId];
            const isDone = practicedSet.has(exId);
            const scaledTarget = getScaledTarget(ex, profile);
            return (
              <div
                key={ex.id}
                className="flex flex-wrap items-center gap-4 p-5 transition-colors hover:bg-[var(--mp-surface-alt)]/50"
              >
                <span
                  className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-full text-xs font-bold tabular-nums ${
                    isDone
                      ? 'bg-[#8ef012] text-[#141914]'
                      : 'bg-[var(--mp-sage)] text-[var(--mp-ink)]'
                  }`}
                >
                  {isDone ? '✓' : String(stepIdx + 1).padStart(2, '0')}
                </span>
                <div className="min-w-0 flex-1">
                  <strong className="block text-base">{ex.name}</strong>
                  <p className="text-xs text-[var(--mp-muted)]">
                    {isDone
                      ? `Practised · ${scaledTarget} ${ex.mode === 'hold' ? 'seconds' : 'reps'} · revisit anytime`
                      : `Foundation · ${scaledTarget} ${ex.mode === 'hold' ? 'seconds' : 'repetitions'} · ${
                          ex.cameraCapability === 'auto-rep' ? 'Auto rep counter' : 'Pose mirror'
                        }`}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => openExerciseInStudio(ex.id)}
                  className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914]"
                >
                  {isDone ? 'Revisit' : 'Practise'} →
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
