import React from 'react';
import { ArrowRight, CheckCircle2 } from 'lucide-react';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { studioAudio } from '../../lib/audioCues';

interface ChallengeStripProps {
  variant: 'home' | 'academy';
  compact?: boolean;
  onFocusPlayDemo?: () => void;
}

export const ChallengeStrip: React.FC<ChallengeStripProps> = ({
  variant,
  compact = false,
  onFocusPlayDemo,
}) => {
  const { dailyChallenges, openAcademyView, setSection } = useMotionPlay();
  const completedCount = [
    dailyChallenges.play,
    dailyChallenges.practice,
    dailyChallenges.learn,
  ].filter(Boolean).length;

  const goals = [
    {
      key: 'play' as const,
      index: '01',
      title: 'Play a little',
      description: 'Reach 3 points in any demo game.',
      cta: 'Play',
      done: dailyChallenges.play,
      accentDot: 'bg-[#8ef012]',
      action: () => {
        if (variant === 'academy') {
          setSection('play');
        } else {
          onFocusPlayDemo?.();
        }
      },
    },
    {
      key: 'practice' as const,
      index: '02',
      title: 'Make time to move',
      description: 'Complete one guided practice at your own pace.',
      cta: 'Practise',
      done: dailyChallenges.practice,
      accentDot: 'bg-[#1677ff]',
      action: () => openAcademyView('library'),
    },
    {
      key: 'learn' as const,
      index: '03',
      title: 'Learn something new',
      description: 'Answer one Movement Lab question correctly.',
      cta: 'Learn',
      done: dailyChallenges.learn,
      accentDot: 'bg-[#a855f7]',
      action: () => openAcademyView('lab'),
    },
  ];

  if (compact) {
    return (
      <section
        aria-label="Daily movement goals"
        className="flex h-full flex-col rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] overflow-hidden"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-3 border-b border-[var(--mp-line)] p-6 sm:p-7">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Daily goals
            </p>
            <h3 className="mt-1 font-display text-3xl sm:text-4xl font-normal">
              Today’s checklist
            </h3>
          </div>
          <div
            role="status"
            className="font-display text-3xl font-normal tabular-nums text-[var(--mp-ink)]"
          >
            {completedCount}
            <span className="text-[var(--mp-muted)]"> / 3</span>
          </div>
        </div>

        <div className="flex-1 divide-y divide-[var(--mp-line)]">
          {goals.map((goal) => (
            <div
              key={goal.key}
              className="flex items-center justify-between gap-4 p-5 sm:px-7 transition-colors hover:bg-[var(--mp-surface-alt)]/60"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)]">
                  {goal.done ? (
                    <CheckCircle2
                      className="mp-slot-snap h-3.5 w-3.5 shrink-0 text-[#4d8f08] dark:text-[#8ef012]"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className={`inline-block h-2 w-2 shrink-0 rounded-full ${goal.accentDot}`} aria-hidden="true" />
                  )}
                  <span>{goal.done ? 'Completed' : goal.title}</span>
                </div>
                <p className="mt-1 text-xs sm:text-sm text-[var(--mp-muted)]">{goal.description}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  studioAudio.play('pop');
                  goal.action();
                }}
                className="mp-tactile inline-flex min-h-[40px] shrink-0 whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-1.5 text-xs font-semibold text-[var(--mp-ink)] hover:border-transparent hover:bg-[#8ef012] hover:text-[#141914]"
              >
                <span>{goal.cta}</span>
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section
      aria-label="Daily movement goals"
      className="mx-auto w-full max-w-[1320px] text-[var(--mp-ink)]"
    >
      <div className="flex flex-wrap items-end justify-between gap-4 pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
            Your movement journey
          </p>
          <h2 className="mt-1.5 font-display text-3xl sm:text-5xl font-normal tracking-tight">
            Little challenges. Real progress.
          </h2>
          <p className="mt-1.5 text-sm text-[var(--mp-muted)]">
            Choose what feels right today. Rest is welcome, too.
          </p>
        </div>
        <div
          role="status"
          className="font-display text-3xl sm:text-4xl font-normal tabular-nums text-[var(--mp-ink)]"
        >
          {completedCount}
          <span className="text-[var(--mp-muted)]"> / 3</span>
        </div>
      </div>

      {/* Hairline-divided studio goal row (replaces boxed cards-inside-cards) */}
      <div className="grid grid-cols-1 divide-y md:divide-y-0 md:divide-x divide-[var(--mp-line)] overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] md:grid-cols-3">
        {goals.map((goal) => (
          <article
            key={goal.key}
            className="flex flex-col items-start justify-between p-6 sm:p-7 transition-colors hover:bg-[var(--mp-surface-alt)]/70"
          >
            <div className="w-full">
              <div className="flex items-center justify-between gap-2 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
                <span className="inline-flex items-center gap-2">
                  {goal.done ? (
                    <CheckCircle2
                      className="mp-slot-snap h-3.5 w-3.5 text-[#4d8f08] dark:text-[#8ef012]"
                      aria-hidden="true"
                    />
                  ) : (
                    <span className={`inline-block h-2 w-2 rounded-full ${goal.accentDot}`} aria-hidden="true" />
                  )}
                  <span>{goal.done ? 'Completed' : goal.key==='play'?'Free play':'Academy · Paid'}</span>
                </span>
              </div>
              <h3 className="mt-4 text-xl font-semibold text-[var(--mp-ink)]">{goal.title}</h3>
              <p className="mt-2 mb-6 text-sm leading-relaxed text-[var(--mp-muted)]">
                {goal.description}
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('pop');
                goal.action();
              }}
              className="mp-tactile mt-auto inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold text-[var(--mp-ink)] hover:border-transparent hover:bg-[#8ef012] hover:text-[#141914]"
            >
              <span>{goal.cta}</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </article>
        ))}
      </div>
    </section>
  );
};
