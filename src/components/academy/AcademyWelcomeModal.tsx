import React, { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { useMotionPlay } from '../../context/MotionPlayContext';
import {
  EXERCISES,
  PROFILE_DURATIONS,
  PROFILE_GOALS,
  PROFILE_LEVELS,
} from '../../data/motionplayData';
import { useModalFocusTrap } from '../../lib/focusTrap';
import { STORAGE_KEYS } from '../../lib/storage';

const GOAL_RECOMMENDATION: Record<string, number> = {
  Yoga: 0,
  Stretching: 3,
  Mobility: 4,
  Balance: 2,
  Fitness: 5,
};

const TITLES = [
  'Master your movement.',
  'What brings you here?',
  'Where are you starting?',
  'How much time do you have?',
  'Your first step.',
] as const;

const DESCRIPTIONS = [
  'A little guidance. A little practice. Real movement skills, at your pace.',
  'Choose the skill you would like to explore first.',
  'We start with foundations at every level. Your choice helps frame your practice.',
  'Choose a time budget for your practice, including rest and repeats.',
  'Start with a foundational movement. Read the guide, then practise at your own pace.',
] as const;

export const AcademyWelcomeModal: React.FC = () => {
  const {
    showAcademyWelcome,
    setShowAcademyWelcome,
    profile,
    saveProfile,
    setAcademyPage,
  } = useMotionPlay();

  const [step, setStep] = useState(0);
  const [goal, setGoal] = useState<string>(profile?.goal || 'Yoga');
  const [level, setLevel] = useState<string>(profile?.level || 'New to this');
  const [duration, setDuration] = useState<string>(profile?.duration || '5 minutes');
  const dialogRef = useRef<HTMLDivElement | null>(null);

  const handleClose = useCallback(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.welcomeSeen, '1');
    } catch {
      // Ignore
    }
    setShowAcademyWelcome(false);
  }, [setShowAcademyWelcome]);

  useEffect(() => {
    if (showAcademyWelcome) {
      setStep(0);
      setGoal(profile?.goal || 'Yoga');
      setLevel(profile?.level || 'New to this');
      setDuration(profile?.duration || '5 minutes');
    }
  }, [showAcademyWelcome, profile]);

  useModalFocusTrap(showAcademyWelcome, dialogRef, handleClose);

  if (!showAcademyWelcome) return null;

  const handleFinish = () => {
    saveProfile({ goal, level, duration });
    handleClose();
    setAcademyPage('discover');
  };

  const options =
    step === 1
      ? PROFILE_GOALS
      : step === 2
      ? PROFILE_LEVELS
      : step === 3
      ? PROFILE_DURATIONS
      : null;

  const selectedValue = step === 1 ? goal : step === 2 ? level : step === 3 ? duration : '';
  const recommendedExercise = EXERCISES[GOAL_RECOMMENDATION[goal] ?? 0];

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="academy-welcome-title"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div
        ref={dialogRef}
        tabIndex={-1}
        className="relative w-full max-w-3xl max-h-[90dvh] overflow-y-auto rounded-3xl bg-[#141714] p-6 sm:p-12 text-white shadow-2xl border border-white/10 outline-none"
      >
        <button
          type="button"
          onClick={handleClose}
          aria-label="Skip welcome"
          className="absolute right-5 top-5 inline-flex h-10 w-10 items-center justify-center rounded-full border border-white/15 text-white/75 hover:text-white"
        >
          <X className="h-4 w-4" />
        </button>

        {/* Step progress bars */}
        <div className="mb-8 flex max-w-xs gap-1.5" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((i) => (
            <span
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors ${
                i <= step ? 'bg-[#8ef012]' : 'bg-white/20'
              }`}
            />
          ))}
        </div>

        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#8ef012]">
          Step {step + 1} of 5
        </p>
        <h2
          id="academy-welcome-title"
          className="mt-3 font-display text-4xl sm:text-6xl font-normal uppercase leading-[1.08] tracking-[0.015em]"
        >
          {TITLES[step]}
        </h2>
        <p className="mt-4 max-w-xl text-sm sm:text-base leading-relaxed text-white/75">
          {DESCRIPTIONS[step]}
        </p>

        {options && (
          <div className="mt-6 flex flex-wrap gap-2.5">
            {options.map((choice) => {
              const pressed = choice === selectedValue;
              return (
                <button
                  key={choice}
                  type="button"
                  aria-pressed={pressed}
                  onClick={() => {
                    if (step === 1) setGoal(choice);
                    if (step === 2) setLevel(choice);
                    if (step === 3) setDuration(choice);
                  }}
                  className={`min-h-[44px] rounded-xl border px-4 py-2.5 text-sm font-semibold transition-colors ${
                    pressed
                      ? 'border-[#8ef012] bg-[#8ef012] text-[#172017]'
                      : 'border-white/25 bg-white/10 text-white hover:bg-white/20'
                  }`}
                >
                  {choice}
                </button>
              );
            })}
          </div>
        )}

        {step === 4 && (
          <div className="mt-6 rounded-2xl bg-[#dcebd9] p-5 text-[#202520]">
            <p className="text-base font-bold">{recommendedExercise.name}</p>
            <p className="mt-1 text-sm">
              {goal} · {level} · {duration} available
            </p>
            <p className="mt-1 text-xs opacity-80">
              One foundational practice, with time to rest or repeat.
            </p>
          </div>
        )}

        <div className="mt-8 flex flex-wrap items-center gap-3">
          {step > 0 && (
            <button
              type="button"
              onClick={() => setStep((s) => Math.max(0, s - 1))}
              className="min-h-[44px] rounded-xl border border-white/25 px-5 py-2.5 text-sm font-semibold text-white hover:bg-white/10"
            >
              Back
            </button>
          )}
          <button
            type="button"
            onClick={() => (step < 4 ? setStep((s) => s + 1) : handleFinish())}
            className="min-h-[44px] rounded-xl bg-[#8ef012] px-6 py-2.5 text-sm font-bold text-[#172017]"
          >
            {step === 4
              ? 'Start my practice →'
              : step === 0
              ? 'Find my starting point →'
              : 'Continue →'}
          </button>
          <button
            type="button"
            onClick={handleClose}
            className="ml-auto min-h-[44px] px-3 py-2 text-xs font-semibold text-white/70 hover:text-white"
          >
            Skip for now
          </button>
        </div>
      </div>
    </div>
  );
};
