import React, { useMemo, useState } from 'react';
import { Sparkles } from 'lucide-react';
import {
  AVATAR_WARDROBE,
  computeRewardCounts,
  EXERCISES,
  getTodayPlannerIndex,
  isWardrobeItemAvailable,
} from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { ConfirmDialog } from '../shared/ConfirmDialog';

function formatGroupDayLabel(dateIso: string): string {
  const date = new Date(dateIso);
  const now = new Date();
  const yesterday = new Date();
  yesterday.setDate(now.getDate() - 1);

  if (date.toDateString() === now.toDateString()) return 'Today';
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday';
  return date.toLocaleDateString('en-GB', { weekday: 'short', day: 'numeric', month: 'short' });
}

export const AcademyProgressPage: React.FC = () => {
  const {
    history,
    dailyChallenges,
    learned,
    routine,
    clearPracticeHistory,
    openExerciseInStudio,
    setSection,
  } = useMotionPlay();
  const [confirmOpen, setConfirmOpen] = useState(false);

  const totalMinutes = (
    history.reduce((sum, item) => sum + (Number(item.seconds) || 0), 0) / 60
  ).toFixed(1);
  const uniqueSkills = new Set(history.map((h) => h.i)).size;

  const rewardCounts = useMemo(
    () => computeRewardCounts(history, learned),
    [history, learned],
  );
  const unlockedGear = AVATAR_WARDROBE.filter(
    (item) => item.id !== 'none' && isWardrobeItemAvailable(item, rewardCounts),
  );
  const totalGearCount = AVATAR_WARDROBE.filter((item) => item.id !== 'none').length;
  const nextLockedReward = AVATAR_WARDROBE.find(
    (item) => item.id !== 'none' && !isWardrobeItemAvailable(item, rewardCounts),
  );

  // Rebuild relative day labels at local midnight, even with unchanged history.
  const byDay = useMemo(() => {
    const groups = new Map<string, { key: string; label: string; entries: typeof history }>();
    for (let i = history.length - 1; i >= 0; i--) {
      const entry = history[i];
      const key = new Date(entry.date).toDateString();
      const group = groups.get(key);
      if (group) group.entries.push(entry);
      else groups.set(key, { key, label: formatGroupDayLabel(entry.date), entries: [entry] });
    }
    return groups;
  }, [history, dailyChallenges.day]);
  const groupedHistory = Array.from(byDay.values());

  const days = Array.from({ length: 7 }, (_, i) => {
    const d = new Date();
    d.setDate(d.getDate() - 6 + i);
    const key = d.toDateString();
    const count = byDay.get(key)?.entries.length ?? 0;
    const plannerIdx = getTodayPlannerIndex(d);
    const planned = routine.days.includes(plannerIdx);
    return {
      label: d.toLocaleDateString('en-GB', { weekday: 'short' }),
      count,
      planned,
    };
  });
  const maxDayCount = Math.max(1, ...days.map((d) => d.count));

  return (
    <div className="space-y-9">
      <div>
        <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
          Your journey
        </p>
        <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
          Every practice counts.
        </h2>
      </div>

      {/* Unified hairline KPI strip */}
      <div className="grid grid-cols-1 divide-y sm:divide-y-0 sm:divide-x divide-[var(--mp-line)] overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] sm:grid-cols-3">
        <div className="p-6 sm:p-7">
          <div className="font-display text-5xl sm:text-6xl font-normal tabular-nums">{history.length}</div>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--mp-muted)]">
            Completed sessions
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <div className="font-display text-5xl sm:text-6xl font-normal tabular-nums">{totalMinutes}</div>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--mp-muted)]">
            Practice minutes
          </p>
        </div>
        <div className="p-6 sm:p-7">
          <div className="font-display text-5xl sm:text-6xl font-normal tabular-nums">{uniqueSkills}</div>
          <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-[var(--mp-muted)]">
            Movements practised
          </p>
        </div>
      </div>

      {/* 3D Avatar Lab Reward Loop Strip */}
      <div className="flex flex-wrap items-center justify-between gap-4 rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-sage)]/55 p-6 sm:p-7">
        <div className="space-y-1">
          <p className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012]">
            <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Avatar Lab rewards · {unlockedGear.length}/{totalGearCount} unlocked</span>
          </p>
          <p className="text-sm text-[var(--mp-ink)]">
            {nextLockedReward
              ? `Next unlock: ${nextLockedReward.label} (${Math.max(
                  0,
                  nextLockedReward.requiredCount - rewardCounts[nextLockedReward.requirementType],
                )} more ${
                  nextLockedReward.requirementType === 'practice' ? 'unique movement' : 'Movement Lab check'
                }${
                  nextLockedReward.requiredCount - rewardCounts[nextLockedReward.requirementType] === 1 ? '' : 's'
                })`
              : 'All Studio Wardrobe rewards unlocked.'}
          </p>
        </div>
        <button
          type="button"
          onClick={() => setSection('avatar')}
          className="min-h-[44px] whitespace-nowrap rounded-full bg-[#111511] px-5 py-2 text-xs font-semibold text-white transition-colors hover:bg-[#8ef012] hover:text-[#141914] dark:bg-[var(--mp-surface)] dark:text-[var(--mp-ink)]"
        >
          Open 3D Avatar Lab →
        </button>
      </div>

      {/* Last 7 Days Chart with Scheduled Routine Markers */}
      <div className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-8">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3 className="text-lg font-semibold">Last seven days</h3>
          <span className="text-xs text-[var(--mp-muted)]">
            <span className="inline-block h-2 w-2 rounded-full bg-[#8ef012] mr-1.5" aria-hidden="true" />
            Dots mark planned weekly rhythm days
          </span>
        </div>
        <div className="mt-5 grid grid-cols-7 gap-2.5 items-end">
          {days.map((day, idx) => (
            <div key={`${day.label}-${idx}`} className="text-center text-xs">
              <p className="mb-1.5 font-semibold tabular-nums">{day.count}</p>
              <div className="flex h-28 items-end overflow-hidden rounded-xl bg-[var(--mp-bg)]">
                <span
                  className="block w-full rounded-xl bg-[#8ef012]"
                  style={{ height: `${(100 * day.count) / maxDayCount}%` }}
                />
              </div>
              <p className="mt-2 inline-flex items-center justify-center gap-1 text-[var(--mp-muted)]">
                <span>{day.label}</span>
                {day.planned && (
                  <span
                    title="Scheduled practice day"
                    className="inline-block h-1.5 w-1.5 rounded-full bg-[#5fae0c] dark:bg-[#8ef012]"
                  />
                )}
              </p>
            </div>
          ))}
        </div>
        <p className="mt-4 text-xs text-[var(--mp-muted)]">
          Completed practices per day. Rest days count as part of a sustainable routine.
        </p>
      </div>

      {/* Day-Grouped Training Timeline */}
      <div className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-8 space-y-5">
        <h3 className="text-lg font-semibold">Training timeline</h3>
        {groupedHistory.length === 0 ? (
          <p className="text-sm text-[var(--mp-muted)]">
            Your completed practices will appear here grouped by day.
          </p>
        ) : (
          <div className="space-y-6">
            {groupedHistory.map((group) => (
              <div key={group.key} className="space-y-2.5">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
                  {group.label} · {group.entries.length} session{group.entries.length > 1 ? 's' : ''}
                </p>
                <div className="divide-y divide-[var(--mp-line)] overflow-hidden rounded-2xl border border-[var(--mp-line)] bg-[var(--mp-bg)]">
                  {group.entries.map((entry, idx) => {
                    const ex = EXERCISES[entry.i];
                    return (
                      <div
                        key={`${entry.date}-${idx}`}
                        className="flex flex-wrap items-center justify-between gap-3 px-4 py-3.5"
                      >
                        <div className="min-w-0">
                          <strong className="text-sm font-semibold text-[var(--mp-ink)]">
                            {ex?.name || 'Practice'}
                          </strong>
                          <div className="mt-0.5 flex flex-wrap items-center gap-2 text-xs text-[var(--mp-muted)]">
                            <span className="tabular-nums">{entry.seconds} sec</span>
                            {entry.reflection && (
                              <>
                                <span>·</span>
                                <span className="rounded-md border border-[var(--mp-line)] bg-[var(--mp-surface)] px-2 py-0.5 text-[11px] font-semibold text-[var(--mp-ink)]">
                                  {entry.reflection}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={() => openExerciseInStudio(entry.i)}
                          className="min-h-[36px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-3.5 text-xs font-semibold hover:bg-[#8ef012] hover:text-[#141914] hover:border-transparent"
                        >
                          Practise again →
                        </button>
                      </div>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        )}

        <div className="pt-2 flex flex-wrap items-center justify-between gap-4 border-t border-[var(--mp-line)]">
          <button
            type="button"
            disabled={history.length === 0}
            onClick={() => setConfirmOpen(true)}
            className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-red-500/10 disabled:opacity-45"
          >
            Clear local history
          </button>
          <p className="text-xs text-[var(--mp-muted)]">
            Progress is stored on this browser only.
          </p>
        </div>
      </div>

      <ConfirmDialog
        open={confirmOpen}
        title="Clear local practice history?"
        description="This removes your recorded Academy sessions from this browser and resets practice-based Avatar Lab unlocks."
        confirmLabel="Clear history"
        destructive
        onCancel={() => setConfirmOpen(false)}
        onConfirm={() => {
          clearPracticeHistory();
          setConfirmOpen(false);
        }}
      />
    </div>
  );
};
