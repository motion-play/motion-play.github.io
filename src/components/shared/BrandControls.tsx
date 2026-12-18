import React from 'react';
import { Monitor, Moon, Sun, Volume2, VolumeX } from 'lucide-react';
import { useMotionPlay } from '../../context/MotionPlayContext';

export const BrandLogo: React.FC<{ compact?: boolean }> = ({ compact = false }) => {
  const { resolvedTheme } = useMotionPlay();
  const markSrc =
    resolvedTheme === 'dark'
      ? '/assets/aistudio/logo-dark_922be5ac.png'
      : '/assets/aistudio/logo-light-2_9adca3d2.png';

  return (
    <span className="inline-flex items-center gap-2 select-none">
      <img
        src={markSrc}
        alt=""
        className="h-6 w-auto object-contain"
      />
      {!compact && (
        <span className="text-[20px] font-medium tracking-[-0.05em] text-[var(--mp-ink)]">
          MotionPlay
        </span>
      )}
    </span>
  );
};

export const ThemeCycleButton: React.FC<{ className?: string }> = ({ className = '' }) => {
  const { settings, cycleTheme } = useMotionPlay();

  const label =
    settings.theme === 'dark' ? 'Dark' : settings.theme === 'dynamic' ? 'System' : 'Light';

  const Icon =
    settings.theme === 'dark' ? Moon : settings.theme === 'dynamic' ? Monitor : Sun;

  return (
    <button
      type="button"
      onClick={cycleTheme}
      aria-label={`Appearance: ${settings.theme}. Activate to change theme`}
      className={`inline-flex min-h-[44px] items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-3.5 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)] ${className}`}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
};

export const SoundToggleButton: React.FC<{ compact?: boolean; className?: string }> = ({
  compact = false,
  className = '',
}) => {
  const { settings, toggleUiSounds } = useMotionPlay();
  const enabled = settings.uiSounds;
  const Icon = enabled ? Volume2 : VolumeX;

  return (
    <button
      type="button"
      data-sound-toggle="true"
      aria-pressed={enabled}
      onClick={toggleUiSounds}
      title={enabled ? 'Sound effects: On' : 'Sound effects: Off'}
      aria-label={enabled ? 'Turn sound effects off' : 'Turn sound effects on'}
      className={`inline-flex min-h-[44px] ${
        compact ? 'min-w-[44px] justify-center px-2.5' : 'px-3.5'
      } whitespace-nowrap items-center gap-2 rounded-full border py-2 text-xs font-semibold transition-colors ${
        enabled
          ? 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]'
          : 'border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-muted)] hover:text-[var(--mp-ink)]'
      } ${className}`}
    >
      <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      {!compact && <span>{enabled ? 'Sound on' : 'Sound off'}</span>}
    </button>
  );
};
