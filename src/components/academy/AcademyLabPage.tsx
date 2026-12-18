import React, { useEffect, useRef, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  computeRewardCounts,
  getNewlyUnlockedWardrobeItems,
  LAB_LESSONS,
} from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { studioAudio } from '../../lib/audioCues';
import type { AvatarWardrobeItem } from '../../types/motionplay';

export const AcademyLabPage: React.FC = () => {
  const {
    history,
    learned,
    completeLabLesson,
    openExerciseInStudio,
    settings,
    setSection,
  } = useMotionPlay();
  const [selectedLessonIdx, setSelectedLessonIdx] = useState<number | null>(null);
  const [selectedChoice, setSelectedChoice] = useState<number | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [unlockedRewards, setUnlockedRewards] = useState<AvatarWardrobeItem[]>([]);
  const detailRef = useRef<HTMLDivElement | null>(null);
  const scrollTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current !== null) {
        window.clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const openLesson = (idx: number) => {
    studioAudio.play('pop');
    setSelectedLessonIdx(idx);
    setSelectedChoice(null);
    setFeedback('');
    setUnlockedRewards([]);
    if (scrollTimerRef.current !== null) {
      window.clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = window.setTimeout(() => {
      detailRef.current?.scrollIntoView({
        block: 'start',
        behavior: settings.reduce ? 'auto' : 'smooth',
      });
    }, 30);
  };

  const handleAnswer = (lessonIdx: number, choiceIdx: number) => {
    setSelectedChoice(choiceIdx);
    const lesson = LAB_LESSONS[lessonIdx];
    const correct = choiceIdx === lesson.correctIndex;
    if (correct) {
      studioAudio.play('snap');
      const prevCounts = computeRewardCounts(history, learned);
      const nextLearned = learned.includes(lessonIdx) ? learned : [...learned, lessonIdx];
      const nextCounts = computeRewardCounts(history, nextLearned);
      const newlyUnlocked = getNewlyUnlockedWardrobeItems(prevCounts, nextCounts);
      completeLabLesson(lessonIdx);
      setUnlockedRewards(newlyUnlocked);
      setFeedback('Correct. You can now put this concept into practice.');
    } else {
      studioAudio.play('pop');
      setUnlockedRewards([]);
      setFeedback('Not quite. Review the explanation and try again.');
    }
  };

  const activeLesson =
    selectedLessonIdx !== null ? LAB_LESSONS[selectedLessonIdx] ?? null : null;

  return (
    <div className="space-y-9">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Movement Lab / Learn the why
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Knowledge in motion.
        </h2>
        <p className="mt-2 text-sm text-[var(--mp-muted)]">
          Explore short lessons before putting them into practice. Completing checks unlocks trainers and gear in 3D Avatar Lab.
        </p>
      </div>

      <div className="grid grid-cols-1 divide-y sm:divide-y-0 sm:divide-x divide-[var(--mp-line)] overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] sm:grid-cols-2 lg:grid-cols-4">
        {LAB_LESSONS.map((lesson) => {
          const isCompleted = learned.includes(lesson.id);
          const isActive = selectedLessonIdx === lesson.id;
          return (
            <article
              key={lesson.id}
              className={`flex flex-col p-6 transition-colors ${
                isActive ? 'bg-[var(--mp-sage)]/55' : 'hover:bg-[var(--mp-surface-alt)]/50'
              }`}
            >
              <p className="text-[11px] font-bold uppercase tracking-wider text-[#4d8f08] dark:text-[#8ef012]">
                {isCompleted ? '✓ Completed' : `Lesson ${String(lesson.id + 1).padStart(2, '0')}`}
              </p>
              <h3 className="mt-2 text-lg font-semibold">{lesson.title}</h3>
              <p className="mt-2 mb-6 text-sm leading-relaxed text-[var(--mp-muted)]">
                {lesson.body.split('. ')[0]}.
              </p>
              <button
                type="button"
                onClick={() => openLesson(lesson.id)}
                className="mt-auto self-start min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold transition-colors hover:bg-[#8ef012] hover:text-[#141914] hover:border-transparent"
              >
                Explore lesson →
              </button>
            </article>
          );
        })}
      </div>

      <div ref={detailRef}>
        {activeLesson && (
          <article key={activeLesson.id} className="mp-slot-snap max-w-3xl rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-9">
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#4d8f08] dark:text-[#8ef012]">
              Movement Lab · Lesson {String(activeLesson.id + 1).padStart(2, '0')}
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-normal">
              {activeLesson.title}
            </h2>
            <p className="mt-3 text-sm sm:text-base leading-relaxed text-[var(--mp-muted)]">
              {activeLesson.body}
            </p>

            <h3 className="mt-7 text-lg font-semibold">{activeLesson.question}</h3>
            <div className="mt-3 grid gap-2.5">
              {activeLesson.choices.map((choice, idx) => {
                const pressed = selectedChoice === idx;
                return (
                  <button
                    key={choice}
                    type="button"
                    aria-pressed={pressed}
                    onClick={() => handleAnswer(activeLesson.id, idx)}
                    className={`mp-tactile min-h-[44px] rounded-2xl border px-4 py-3 text-left text-sm font-medium ${
                      pressed
                        ? 'mp-slot-snap border-[#8ef012] bg-[var(--mp-sage)] font-semibold'
                        : 'border-[var(--mp-line)] bg-[var(--mp-bg)] hover:bg-[var(--mp-sage)]/50'
                    }`}
                  >
                    {choice}
                  </button>
                );
              })}
            </div>

            {feedback && (
              <p role="status" className="mt-4 text-sm font-semibold text-[var(--mp-ink)]">
                {feedback}
              </p>
            )}

            {unlockedRewards.length > 0 && (
              <div className="mt-4 rounded-2xl border border-[#8ef012]/45 bg-[var(--mp-sage)] p-4 flex flex-wrap items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                  <Sparkles className="h-4 w-4 text-[#4d8f08] dark:text-[#8ef012]" aria-hidden="true" />
                  <span>Unlocked in 3D Avatar Lab:</span>
                  {unlockedRewards.map((item) => (
                    <span
                      key={`${item.category}-${item.id}`}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mp-line)] bg-[var(--mp-surface)] px-2.5 py-1"
                    >
                      <span
                        className="h-3 w-3 rounded-full border border-black/20"
                        style={{ backgroundColor: item.color ?? 'transparent' }}
                      />
                      <span>{item.label}</span>
                    </span>
                  ))}
                </div>
                <button
                  type="button"
                  onClick={() => setSection('avatar')}
                  className="min-h-[38px] whitespace-nowrap rounded-full bg-[#111511] px-4 text-xs font-semibold text-white hover:bg-[#8ef012] hover:text-[#141914] dark:bg-[var(--mp-surface)] dark:text-[var(--mp-ink)]"
                >
                  Try it on →
                </button>
              </div>
            )}

            <button
              type="button"
              onClick={() => openExerciseInStudio(activeLesson.exerciseIndex)}
              className="mt-6 min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914]"
            >
              Put it into practice →
            </button>
          </article>
        )}
      </div>
    </div>
  );
};
