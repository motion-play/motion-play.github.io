import { readBestScore } from '../../lib/storage';
import {playStore, modes} from '../../lib/playProgress';
import React, { useState } from 'react';
import { useMotionPlay } from '../../context/MotionPlayContext';
import type { ThemePreference } from '../../types/motionplay';
import { ConfirmDialog } from '../shared/ConfirmDialog';
import { PWAInstallButton } from '../shared/PwaControls';

export const AcademySettingsPage: React.FC = () => {
  const {
    settings,
    updateSettings,
    profile,
    history,
    learned,
    setShowAcademyWelcome,
    routine, dailyChallenges, avatarPrefs, homeLayout,
    resetAllData,
  } = useMotionPlay();

  const [status, setStatus] = useState('');
  const [privacyStatus, setPrivacyStatus] = useState('');
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);

  const handleThemeSelect = (theme: ThemePreference) => {
    const saved = updateSettings({ theme });
    setStatus(saved ? 'Preferences saved on this device.' : 'Preferences apply for this visit only.');
  };

  const handleExport = () => {
    const payload = {
      version: 1,
      profile: {
        name: settings.name,
        goal: profile?.goal ?? 'Yoga',
        level: profile?.level ?? 'New to this',
        duration: profile?.duration ?? '5 minutes',
      },
      preferences: settings,
      playProgress: playStore.get(),
      personalBests: Object.fromEntries(modes.map(mode => [mode, readBestScore(mode)])),
      routine, dailyChallenges, avatarPrefs, homeLayout,
      history,
      learned,
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'motionplay-data.json';
    document.body.appendChild(link);
    try {
      link.click();
    } finally {
      link.remove();
      window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    }
  };

  return (
    <div className="space-y-8">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Your space / 02
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Make yourself comfortable.
        </h2>
      </div>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <article className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7 space-y-4">
          <h3 className="text-lg font-semibold">Appearance</h3>
          <p className="text-sm text-[var(--mp-muted)]">
            Choose the atmosphere for your practice.
          </p>
          <div className="grid grid-cols-3 gap-2.5">
            {(
              [
                ['light', 'Light', 'bg-[#f8faf7]'],
                ['dark', 'Dark', 'bg-[#111511]'],
                ['dynamic', 'Dynamic', 'bg-gradient-to-br from-[#f8faf7] from-50% to-[#111511] to-50%'],
              ] as const
            ).map(([mode, label, previewCls]) => {
              const active = settings.theme === mode;
              return (
                <button
                  key={mode}
                  type="button"
                  aria-pressed={active}
                  onClick={() => handleThemeSelect(mode)}
                  className={`rounded-2xl border p-2.5 text-xs font-semibold transition-all ${
                    active
                      ? 'border-[#8ef012] ring-2 ring-[#8ef012]'
                      : 'border-[var(--mp-line)] bg-[var(--mp-bg)]'
                  }`}
                >
                  <span
                    className={`relative mb-2 block h-14 overflow-hidden rounded-xl border border-[var(--mp-line)] ${previewCls}`}
                  >
                    <span className="absolute bottom-2.5 right-2.5 top-2.5 left-1/3 rounded bg-[#8ef012]" />
                  </span>
                  {label}
                </button>
              );
            })}
          </div>
          <p className="text-xs text-[var(--mp-muted)]">
            Dynamic follows your device appearance automatically.
          </p>
        </article>

        <article className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7 space-y-4">
          <h3 className="text-lg font-semibold">Training &amp; accessibility</h3>
          <label className="flex items-center justify-between border-b border-[var(--mp-line)] py-3 text-sm font-medium cursor-pointer">
            <span>Button &amp; interface sound effects</span>
            <input
              type="checkbox"
              checked={settings.uiSounds}
              onChange={(e) => {
                const ok = updateSettings({ uiSounds: e.target.checked });
                setStatus(ok ? 'Preferences saved on this device.' : 'Preferences apply for this visit only.');
              }}
              className="h-5 w-5 accent-[#75bf22]"
            />
          </label>

          <label className="flex items-center justify-between border-b border-[var(--mp-line)] py-3 text-sm font-medium cursor-pointer">
            <span>Spoken guidance</span>
            <input
              type="checkbox"
              checked={settings.voice}
              onChange={(e) => {
                const ok = updateSettings({ voice: e.target.checked });
                setStatus(ok ? 'Preferences saved on this device.' : 'Preferences apply for this visit only.');
              }}
              className="h-5 w-5 accent-[#75bf22]"
            />
          </label>

          <label className="flex items-center justify-between border-b border-[var(--mp-line)] py-3 text-sm font-medium cursor-pointer">
            <span>Reduce animations</span>
            <input
              type="checkbox"
              checked={settings.reduce}
              onChange={(e) => {
                const ok = updateSettings({ reduce: e.target.checked });
                setStatus(ok ? 'Preferences saved on this device.' : 'Preferences apply for this visit only.');
              }}
              className="h-5 w-5 accent-[#75bf22]"
            />
          </label>

          <p className="text-xs text-[var(--mp-muted)]">
            System reduced-motion preferences are always respected.
          </p>
          <button
            type="button"
            onClick={() => setShowAcademyWelcome(true)}
            className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
          >
            Replay welcome experience
          </button>
        </article>

        <article className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7 space-y-4">
          <h3 className="text-lg font-semibold">Camera &amp; privacy</h3>
          <p className="text-sm leading-relaxed text-[var(--mp-muted)]">
            Camera access is optional and must be enabled in the studio. Pose processing is performed locally in your browser; this application does not upload camera frames.
          </p>
          <button
            type="button"
            onClick={() => setPrivacyStatus('No active camera stream.')}
            className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
          >
            Confirm camera off
          </button>
          {privacyStatus && (
            <p role="status" className="text-xs font-medium text-[var(--mp-muted)]">
              {privacyStatus}
            </p>
          )}
        </article>

        <article className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7 space-y-4">
          <h3 className="text-lg font-semibold">Your data</h3>
          <p className="text-sm leading-relaxed text-[var(--mp-muted)]">
            Your profile, preferences and progress are stored locally on this browser, not in an online account.
          </p>
          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={handleExport}
              className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
            >
              Export my data
            </button>
            <button
              type="button"
              onClick={() => setConfirmResetOpen(true)}
              className="min-h-[44px] whitespace-nowrap rounded-full border border-red-500/30 bg-red-500/10 px-5 py-2 text-xs font-semibold text-red-600 dark:text-red-400 hover:bg-red-500/20"
            >
              Reset all local data
            </button>
          </div>
        </article>
      </div>

      <article className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7">
        <div>
          <h3 className="text-lg font-semibold">Install MotionPlay</h3>
          <p className="mt-1 text-sm text-[var(--mp-muted)]">
            Use the same platform in its own app window, even offline.
          </p>
        </div>
        <PWAInstallButton label="Install MotionPlay" />
      </article>

      {status && (
        <p role="status" className="text-xs font-medium text-[var(--mp-muted)]">
          {status}
        </p>
      )}

      <ConfirmDialog
        open={confirmResetOpen}
        title="Reset all local data?"
        description="Clear all MotionPlay data in this browser, including your profile, settings, high scores, XP, badges, challenges, training history, learning progress, avatar unlocks and saved demo email?"
        confirmLabel="Reset all data"
        destructive
        onCancel={() => setConfirmResetOpen(false)}
        onConfirm={() => {
          resetAllData();
          setConfirmResetOpen(false);
          setStatus('All local data cleared.');
        }}
      />
    </div>
  );
};
