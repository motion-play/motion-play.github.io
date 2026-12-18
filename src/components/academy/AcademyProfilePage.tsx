import React, { useEffect, useState } from 'react';
import {
  PROFILE_DURATIONS,
  PROFILE_GOALS,
  PROFILE_LEVELS,
} from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';

export const AcademyProfilePage: React.FC = () => {
  const { settings, updateSettings, profile, saveProfile, setAcademyPage } = useMotionPlay();

  const [name, setName] = useState(settings.name || '');
  const [goal, setGoal] = useState(profile?.goal || PROFILE_GOALS[0]);
  const [level, setLevel] = useState(profile?.level || PROFILE_LEVELS[0]);
  const [duration, setDuration] = useState(profile?.duration || PROFILE_DURATIONS[0]);
  const [status, setStatus] = useState('');

  useEffect(() => {
    setName(settings.name || '');
    setGoal(profile?.goal || PROFILE_GOALS[0]);
    setLevel(profile?.level || PROFILE_LEVELS[0]);
    setDuration(profile?.duration || PROFILE_DURATIONS[0]);
  }, [settings.name, profile]);

  const initials = (settings.name || 'Motion Play')
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => word[0].toUpperCase())
    .join('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim().slice(0, 40);
    const okSettings = updateSettings({ name: trimmed });
    const okProfile = saveProfile({ goal, level, duration });
    setStatus(
      okSettings && okProfile
        ? 'Profile saved on this device.'
        : 'Profile updated for this visit only.',
    );
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Your space / 01
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Make it yours.
        </h2>
      </div>

      <div className="grid grid-cols-1 overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] lg:grid-cols-2">
        <article className="mp-hatch flex min-h-[300px] flex-col items-center justify-center bg-[var(--mp-sage)]/75 p-8 text-center">
          <div className="mb-5 flex h-24 w-24 -rotate-6 items-center justify-center rounded-3xl bg-[#8ef012] font-display text-4xl text-[#141914] shadow-md">
            {initials || 'MP'}
          </div>
          <h3 className="text-2xl font-semibold">
            {settings.name || 'Your movement journey'}
          </h3>
          <p className="mt-1.5 text-xs text-[var(--mp-muted)]">
            Personal profile · {goal} · {duration}
          </p>
          <button
            type="button"
            onClick={() => setAcademyPage('progress')}
            className="mt-6 min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-2.5 text-xs font-semibold hover:bg-[#8ef012] hover:text-[#141914] hover:border-transparent"
          >
            View my progress →
          </button>
        </article>

        <form
          onSubmit={handleSubmit}
          className="border-t border-[var(--mp-line)] p-6 sm:p-9 space-y-4 lg:border-l lg:border-t-0"
        >
          <h3 className="text-lg font-semibold">Personal details</h3>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Display name
            <input
              type="text"
              maxLength={40}
              autoComplete="nickname"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Your name"
              className="min-h-[44px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-sm text-[var(--mp-ink)]"
            />
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Primary goal
            <select
              value={goal}
              onChange={(e) => setGoal(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-sm text-[var(--mp-ink)]"
            >
              {PROFILE_GOALS.map((g) => (
                <option key={g} value={g}>
                  {g}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Experience
            <select
              value={level}
              onChange={(e) => setLevel(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-sm text-[var(--mp-ink)]"
            >
              {PROFILE_LEVELS.map((l) => (
                <option key={l} value={l}>
                  {l}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Available practice time
            <select
              value={duration}
              onChange={(e) => setDuration(e.target.value)}
              className="min-h-[44px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-sm text-[var(--mp-ink)]"
            >
              {PROFILE_DURATIONS.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>
          </label>

          <button
            type="submit"
            className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914]"
          >
            Save profile
          </button>

          {status && (
            <p role="status" className="text-xs font-medium text-[var(--mp-muted)]">
              {status}
            </p>
          )}
        </form>
      </div>
    </div>
  );
};
