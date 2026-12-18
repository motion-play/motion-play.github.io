import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, LayoutGrid, SlidersHorizontal, Sparkles } from 'lucide-react';
import {
  ACADEMIES,
  AVATAR_WARDROBE,
  computeRewardCounts,
  EXERCISES,
  getBudgetMovementCount,
  getScaledTarget,
  getTodayPlannerIndex,
  isWardrobeItemAvailable,
  LAB_LESSONS,
  PLANNER_DAYS,
  PROFILE_DURATIONS,
} from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { studioAudio } from '../../lib/audioCues';
import type {
  AcademyHomeLayout,
  HomeWidgetConfig,
  HomeWidgetId,
  HomeWidgetSpan,
} from '../../types/motionplay';
import { ChallengeStrip } from '../shared/ChallengeStrip';
import { ExerciseIllustration } from '../shared/ExerciseIllustration';
import { AvatarShowcaseWidget, LabSpotlightWidget } from './home/HomeExtraWidgets';
import { HomeLayoutDesigner } from './home/HomeLayoutDesigner';
import { HomeWidgetFrame } from './home/HomeWidgetFrame';

export const AcademyDiscoverPage: React.FC = () => {
  const {
    profile,
    settings,
    history,
    learned,
    routine,
    updateRoutine,
    openExerciseInStudio,
    openAcademyView,
    setShowAcademyWelcome,
    setSection,
    homeLayout,
    updateHomeLayout,
    resetHomeLayout,
  } = useMotionPlay();

  const [planStatus, setPlanStatus] = useState<string>('');
  const [isCustomizing, setIsCustomizing] = useState<boolean>(false);
  const [draggedId, setDraggedId] = useState<HomeWidgetId | null>(null);
  const [dragOverId, setDragOverId] = useState<HomeWidgetId | null>(null);
  const [lastSnappedId, setLastSnappedId] = useState<HomeWidgetId | null>(null);
  const snapTimerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (snapTimerRef.current !== null) {
        window.clearTimeout(snapTimerRef.current);
      }
    };
  }, []);

  const triggerSnap = (id?: HomeWidgetId) => {
    if (!id) return;
    if (snapTimerRef.current !== null) {
      window.clearTimeout(snapTimerRef.current);
    }
    setLastSnappedId(id);
    snapTimerRef.current = window.setTimeout(() => {
      setLastSnappedId(null);
      snapTimerRef.current = null;
    }, 520);
  };

  const handleLayoutChange = (next: AcademyHomeLayout, snappedId?: HomeWidgetId) => {
    updateHomeLayout(next);
    triggerSnap(snappedId);
  };

  const selectedFocusOption =
    ACADEMIES.find((a) => String(a.id) === routine.focus) ?? ACADEMIES[0];
  const pathway = academiesMatch(profile?.goal) || selectedFocusOption || ACADEMIES[2];
  const practicedIds = new Set(history.map((h) => h.i));
  const nextExId = pathway.ids.find((id) => !practicedIds.has(id)) ?? pathway.ids[0];
  const nextExercise = EXERCISES[nextExId] ?? EXERCISES[0];
  const nextScaledTarget = getScaledTarget(nextExercise, profile);
  const pathwayDoneCount = pathway.ids.filter((id) => practicedIds.has(id)).length;

  const todayIdx = getTodayPlannerIndex();
  const todayLabel = PLANNER_DAYS[todayIdx];
  const isScheduledToday = routine.days.includes(todayIdx);
  const activeTimeBudget = profile?.duration || routine.time;
  const suggestedCount = getBudgetMovementCount(activeTimeBudget);

  const totalMinutes = Math.round(
    history.reduce((sum, item) => sum + (Number(item.seconds) || 0), 0) / 60,
  );
  const uniqueMovements = new Set(history.map((h) => h.i)).size;

  const rewardCounts = useMemo(
    () => computeRewardCounts(history, learned),
    [history, learned],
  );
  const unlockedGearCount = AVATAR_WARDROBE.filter(
    (item) => item.id !== 'none' && isWardrobeItemAvailable(item, rewardCounts),
  ).length;
  const totalGearCount = AVATAR_WARDROBE.filter((item) => item.id !== 'none').length;

  const routineSummaryText = routine.days.length
    ? `${[...routine.days]
        .sort((a, b) => a - b)
        .map((dayIdx) => PLANNER_DAYS[dayIdx])
        .filter(Boolean)
        .join(', ')} · ${selectedFocusOption.name} · ${routine.time}.`
    : 'Pick days that fit your week.';

  const toggleDay = (dayIdx: number) => {
    studioAudio.play('snap');
    const exists = routine.days.includes(dayIdx);
    const nextDays = exists
      ? routine.days.filter((d) => d !== dayIdx)
      : [...routine.days, dayIdx];
    updateRoutine({ ...routine, days: nextDays }, false);
    setPlanStatus('');
  };

  const handleSaveRoutine = () => {
    studioAudio.play('snap');
    const ok = updateRoutine(routine, true);
    setPlanStatus(ok ? `Saved · ${routineSummaryText}` : 'Unable to save in this browser.');
  };

  const visibleWidgets = useMemo(
    () => homeLayout.widgets.filter((w) => w.visible),
    [homeLayout.widgets],
  );

  // Drag & Drop handlers (supports reordering visible cards OR dragging hidden blocks straight from the dock!)
  const handleDropOnTarget = (targetId: HomeWidgetId) => {
    if (!draggedId || draggedId === targetId) {
      setDraggedId(null);
      setDragOverId(null);
      return;
    }
    const items = homeLayout.widgets.map((w) =>
      w.id === draggedId ? { ...w, visible: true } : { ...w },
    );
    const fromIdx = items.findIndex((w) => w.id === draggedId);
    const toIdx = items.findIndex((w) => w.id === targetId);
    if (fromIdx === -1 || toIdx === -1) return;
    const [moved] = items.splice(fromIdx, 1);
    items.splice(toIdx, 0, moved);
    handleLayoutChange({ ...homeLayout, widgets: items }, draggedId);
    setDraggedId(null);
    setDragOverId(null);
  };

  // Move visibly earlier / later among currently visible blocks
  const handleMoveVisible = (id: HomeWidgetId, direction: -1 | 1) => {
    const visIdx = visibleWidgets.findIndex((w) => w.id === id);
    const neighbor = visibleWidgets[visIdx + direction];
    if (!neighbor) return;

    const items = [...homeLayout.widgets];
    const fromIdx = items.findIndex((w) => w.id === id);
    const toIdx = items.findIndex((w) => w.id === neighbor.id);
    if (fromIdx === -1 || toIdx === -1) return;

    const [moved] = items.splice(fromIdx, 1);
    items.splice(toIdx, 0, moved);
    handleLayoutChange({ ...homeLayout, widgets: items }, id);
  };

  const handleToggleSpan = (id: HomeWidgetId) => {
    handleLayoutChange(
      {
        ...homeLayout,
        widgets: homeLayout.widgets.map((w) =>
          w.id === id ? { ...w, span: w.span === 'half' ? 'full' : 'half' } : w,
        ),
      },
      id,
    );
  };

  const handleHideWidget = (id: HomeWidgetId) => {
    updateHomeLayout({
      ...homeLayout,
      widgets: homeLayout.widgets.map((w) => (w.id === id ? { ...w, visible: false } : w)),
    });
  };

  const handleTogglePinnedExercise = (exId: number) => {
    const current = homeLayout.pinnedExercises;
    const exists = current.includes(exId);
    if (exists && current.length <= 1) return;
    studioAudio.play(exists ? 'pop' : 'snap');
    const next = exists
      ? current.filter((id) => id !== exId)
      : [...current, exId].slice(-6);
    handleLayoutChange({ ...homeLayout, pinnedExercises: next }, 'featured');
  };

  const handlePinGoalMatches = () => {
    studioAudio.play('snap');
    const goalMatches = EXERCISES.filter(
      (ex) => ex.category === profile?.goal || pathway.ids.includes(ex.id),
    ).map((ex) => ex.id);
    const padded = Array.from(new Set([...goalMatches, 0, 3, 4, 5])).slice(0, 4);
    handleLayoutChange({ ...homeLayout, pinnedExercises: padded }, 'featured');
  };

  const renderHeroWidget = (span: HomeWidgetSpan) => {
    const style = homeLayout.heroStyle;
    const isMidnight = style === 'midnight';
    const isSage = style === 'sage';
    const isMinimal = style === 'minimal';

    const containerTone = isMidnight
      ? 'bg-[#111511] text-white'
      : isSage
      ? 'border border-[var(--mp-line)] bg-[var(--mp-sage)] text-[var(--mp-ink)]'
      : 'border border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)]';

    const kickerTone = isMidnight ? 'text-[#8ef012]' : 'text-[#4d8f08] dark:text-[#8ef012]';
    const bodyTone = isMidnight ? 'text-white/75' : 'text-[var(--mp-muted)]';
    const secondaryBtnTone = isMidnight
      ? 'border-white/25 bg-white/10 text-white hover:bg-white/20'
      : 'border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-ink)] hover:bg-[var(--mp-surface-alt)]';

    const showIllustration = span === 'full' && !isMinimal;

    return (
      <section
        aria-label="Welcome banner"
        className={`grid h-full grid-cols-1 overflow-hidden rounded-3xl ${containerTone} ${
          showIllustration ? 'md:grid-cols-[1.25fr_1fr]' : ''
        }`}
      >
        <div
          className={`flex flex-col justify-center ${
            span === 'half' ? 'p-6 sm:p-8' : 'p-7 sm:p-11'
          }`}
        >
          <p className={`text-[11px] font-bold uppercase tracking-[0.16em] ${kickerTone}`}>
            Movement academy
          </p>
          <h1
            className={`mt-2.5 font-display font-normal leading-[1.08] tracking-[0.015em] ${
              span === 'half' ? 'text-4xl sm:text-5xl' : 'text-5xl sm:text-7xl'
            }`}
          >
            Master your
            <br />
            <span className={kickerTone}>movement.</span>
          </h1>
          <p className={`mt-3.5 max-w-md text-sm leading-relaxed ${bodyTone}`}>
            Guided movement, visual cues, and pace adapted to you.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                openExerciseInStudio(nextExId);
              }}
              className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.03]"
            >
              {isScheduledToday ? `Start today’s practice →` : `Begin ${nextExercise.name} →`}
            </button>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('pop');
                setShowAcademyWelcome(true);
              }}
              className={`min-h-[44px] whitespace-nowrap rounded-full border px-6 py-2.5 text-xs font-semibold transition-colors ${secondaryBtnTone}`}
            >
              Tailor my path
            </button>
          </div>
        </div>

        {showIllustration && (
          <div
            className={`mp-diagonal-cut flex min-h-[250px] items-center justify-center p-6 sm:p-10 ${
              isMidnight ? 'bg-[#8ef012]' : 'bg-[#8ef012]/85'
            }`}
          >
            <div className="mp-float-gentle h-full w-full flex items-center justify-center">
              <ExerciseIllustration poseArt="warrior" tone="hero" />
            </div>
          </div>
        )}
      </section>
    );
  };

  const renderOverviewWidget = (span: HomeWidgetSpan) => {
    const isHalf = span === 'half';
    return (
      <section
        aria-label="Personal training overview"
        className={`grid h-full grid-cols-1 overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] ${
          isHalf ? '' : 'lg:grid-cols-[1.45fr_1fr]'
        }`}
      >
        <article className="flex flex-col justify-between bg-[var(--mp-sage)]/70 p-6 sm:p-8 text-[var(--mp-ink)]">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012]">
              {isScheduledToday
                ? `${todayLabel} · Planned · ${pathway.name}`
                : `${todayLabel} · Rest day · ${pathway.name}`}
            </p>
            <h2 className="mt-2 font-display text-3xl sm:text-5xl font-normal">
              {settings.name
                ? isScheduledToday
                  ? `Ready to move, ${settings.name}?`
                  : `Take it steady, ${settings.name}.`
                : isScheduledToday
                ? 'Today’s movement is queued.'
                : 'Rest days count too.'}
            </h2>
            <p className="mt-2 max-w-xl text-sm leading-relaxed text-[var(--mp-muted)]">
              {isScheduledToday
                ? `${activeTimeBudget} · ${suggestedCount} movement${
                    suggestedCount > 1 ? 's' : ''
                  } · ${nextExercise.name} (${nextScaledTarget} ${
                    nextExercise.mode === 'hold' ? 'sec' : 'reps'
                  })`
                : `Optional session · ${nextExercise.name} (${nextScaledTarget} ${
                    nextExercise.mode === 'hold' ? 'sec' : 'reps'
                  })`}
            </p>

            <div className="my-5 h-2 w-full overflow-hidden rounded-full bg-[var(--mp-bg)]/70">
              <div
                className="h-full rounded-full bg-[#5fae0c] dark:bg-[#8ef012] transition-all duration-300"
                style={{ width: `${(100 * pathwayDoneCount) / pathway.ids.length}%` }}
              />
            </div>
            <p className="mb-5 text-xs font-semibold text-[var(--mp-muted)] tabular-nums">
              {pathwayDoneCount} / {pathway.ids.length} pathway practised
            </p>
          </div>

          <div className="flex flex-wrap gap-3">
            <button
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                openExerciseInStudio(nextExId);
              }}
              className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-6 py-2.5 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.02]"
            >
              {practicedIds.has(nextExId) ? 'Revisit' : 'Begin'} {nextExercise.name} →
            </button>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('pop');
                openAcademyView('programmes', pathway.id);
              }}
              className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-2.5 text-xs font-semibold text-[var(--mp-ink)] hover:bg-[var(--mp-bg)]"
            >
              Pathways
            </button>
          </div>
        </article>

        {/* Hairline 2x2 Metric Grid */}
        <div
          className={`grid grid-cols-2 divide-x divide-y divide-[var(--mp-line)] border-t border-[var(--mp-line)] ${
            isHalf ? '' : 'lg:border-l lg:border-t-0'
          }`}
        >
          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
              Practices
            </p>
            <div className="mt-2.5 font-display text-4xl sm:text-5xl font-normal tabular-nums">
              {history.length}
            </div>
            <p className="mt-1 text-xs text-[var(--mp-muted)] tabular-nums">
              {totalMinutes} min · {uniqueMovements} skills
            </p>
          </div>
          <div className="p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
              Knowledge
            </p>
            <div className="mt-2.5 font-display text-4xl sm:text-5xl font-normal tabular-nums">
              {learned.length}/{LAB_LESSONS.length}
            </div>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('pop');
                openAcademyView('lab');
              }}
              className="mt-1 text-xs font-semibold text-[#4d8f08] dark:text-[#8ef012] hover:underline"
            >
              Open Lab →
            </button>
          </div>
          <div className="flex flex-col p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
              Avatar gear
            </p>
            <div className="mt-2.5 font-display text-4xl sm:text-5xl font-normal tabular-nums">
              {unlockedGearCount}/{totalGearCount}
            </div>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                setSection('avatar');
              }}
              className="mt-auto self-start pt-2 text-xs font-semibold text-[#4d8f08] dark:text-[#8ef012] hover:underline"
            >
              3D Avatar Lab →
            </button>
          </div>
          <div className="flex flex-col p-5 sm:p-6">
            <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
              Timeline
            </p>
            <div className="mt-2.5 font-display text-3xl font-normal">
              {history.length > 0 ? 'Active' : 'Start'}
            </div>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('pop');
                openAcademyView('progress');
              }}
              className="mt-auto self-start pt-2 text-xs font-semibold text-[#4d8f08] dark:text-[#8ef012] hover:underline"
            >
              Progress →
            </button>
          </div>
        </div>
      </section>
    );
  };

  const renderPlannerWidget = () => (
    <section
      id="planner"
      aria-label="Weekly routine planner"
      className="flex h-full flex-col justify-between rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7"
    >
      <div>
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--mp-line)] pb-5">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Schedule
            </p>
            <h3 className="mt-1 font-display text-3xl sm:text-4xl font-normal">
              Weekly rhythm
            </h3>
          </div>
          <span className="text-xs font-semibold text-[#4d8f08] dark:text-[#8ef012] tabular-nums">
            {routine.days.length}d / wk
          </span>
        </div>

        <div className="mt-5 grid grid-cols-1 gap-3.5 sm:grid-cols-2">
          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Focus
            <select
              value={routine.focus}
              onChange={(e) => {
                studioAudio.play('pop');
                updateRoutine({ ...routine, focus: e.target.value }, false);
                setPlanStatus('');
              }}
              className="min-h-[42px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3 text-sm font-medium text-[var(--mp-ink)]"
            >
              {ACADEMIES.map((a) => (
                <option key={a.id} value={String(a.id)}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>

          <label className="grid gap-1.5 text-xs font-semibold text-[var(--mp-muted)]">
            Budget
            <select
              value={routine.time}
              onChange={(e) => {
                studioAudio.play('pop');
                updateRoutine({ ...routine, time: e.target.value }, false);
                setPlanStatus('');
              }}
              className="min-h-[42px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3 text-sm font-medium text-[var(--mp-ink)]"
            >
              {PROFILE_DURATIONS.map((dur) => (
                <option key={dur} value={dur}>
                  {dur}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5" aria-label="Practice days">
          {PLANNER_DAYS.map((dayLabel, idx) => {
            const active = routine.days.includes(idx);
            const isToday = idx === todayIdx;
            return (
              <button
                key={dayLabel}
                type="button"
                aria-pressed={active}
                onClick={() => toggleDay(idx)}
                className={`min-h-[42px] min-w-[50px] rounded-full border px-3 py-1.5 text-xs font-semibold ${
                  active
                    ? 'border-[#8ef012] bg-[#8ef012] text-[#141914]'
                    : 'border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-muted)] hover:text-[var(--mp-ink)]'
                } ${isToday ? 'ring-2 ring-[var(--mp-ink)]/25' : ''}`}
              >
                {dayLabel}
              </button>
            );
          })}
        </div>

        {planStatus && (
          <p role="status" className="mt-3 text-xs font-medium text-[#4d8f08] dark:text-[#8ef012]">
            {planStatus}
          </p>
        )}
      </div>

      <div className="mt-5 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={handleSaveRoutine}
          className="min-h-[42px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
        >
          Save
        </button>
        <button
          type="button"
          onClick={() => {
            studioAudio.play('snap');
            const idx = Number(routine.focus);
            openAcademyView('programmes', Number.isInteger(idx) ? idx : 0);
          }}
          className="min-h-[42px] whitespace-nowrap rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914]"
        >
          Open pathway →
        </button>
      </div>
    </section>
  );

  const renderFeaturedWidget = (span: HomeWidgetSpan) => {
    const pinnedItems = homeLayout.pinnedExercises
      .map((idx) => EXERCISES[idx])
      .filter(Boolean);

    return (
      <section aria-label="Pinned movements" className="flex h-full flex-col">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Movement shelf
            </p>
            <h2 className="mt-1 font-display text-3xl sm:text-4xl font-normal">
              Pick your moves.
            </h2>
          </div>
          <button
            type="button"
            onClick={() => {
              studioAudio.play('pop');
              openAcademyView('library');
            }}
            className="min-h-[44px] whitespace-nowrap text-xs font-semibold text-[var(--mp-ink)] hover:underline"
          >
            All movements →
          </button>
        </div>

        {/* Visual Pose Thumbnail Pin-Board when customizing */}
        {isCustomizing && (
          <div className="mt-4 rounded-2xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 pb-2.5">
              <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)] tabular-nums">
                Tap figures to pin ({homeLayout.pinnedExercises.length}/6)
              </span>
              <button
                type="button"
                onClick={handlePinGoalMatches}
                className="inline-flex min-h-[34px] whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3 py-1 text-[11px] font-semibold text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]"
              >
                <Sparkles className="h-3 w-3" aria-hidden="true" />
                <span>Match goal</span>
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:grid-cols-4 lg:grid-cols-8">
              {EXERCISES.map((ex) => {
                const pinned = homeLayout.pinnedExercises.includes(ex.id);
                return (
                  <button
                    key={ex.id}
                    type="button"
                    aria-pressed={pinned}
                    onClick={() => handleTogglePinnedExercise(ex.id)}
                    className={`mp-tactile relative flex flex-col items-center gap-1 rounded-2xl border p-2 text-center ${
                      pinned
                        ? 'border-[#8ef012] bg-[var(--mp-sage)]/80 text-[var(--mp-ink)] shadow-xs'
                        : 'border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-muted)] opacity-75 hover:opacity-100'
                    }`}
                  >
                    {pinned && (
                      <span className="absolute right-1.5 top-1.5 flex h-4 w-4 items-center justify-center rounded-full bg-[#8ef012] text-[#141914]">
                        <Check className="h-2.5 w-2.5" aria-hidden="true" />
                      </span>
                    )}
                    <div
                      className="flex h-12 w-full items-center justify-center rounded-xl p-1"
                      style={{ backgroundColor: ex.accentBg }}
                    >
                      <ExerciseIllustration poseArt={ex.poseArt} />
                    </div>
                    <span className="w-full truncate text-[11px] font-semibold">
                      {ex.name}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        )}

        <div
          className={`mt-5 grid grid-cols-1 gap-5 ${
            span === 'half' ? 'sm:grid-cols-2' : 'sm:grid-cols-2 lg:grid-cols-4'
          }`}
        >
          {pinnedItems.map((ex) => {
            const target = getScaledTarget(ex, profile);
            return (
              <article
                key={ex.id}
                className="mp-tactile group flex flex-col overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] hover:border-[var(--mp-ink)]/30"
              >
                <div
                  className="mp-hatch flex h-40 items-center justify-center p-4"
                  style={{ backgroundColor: ex.accentBg }}
                >
                  <div className="h-full w-full flex items-center justify-center transition-transform duration-300 group-hover:scale-105">
                    <ExerciseIllustration poseArt={ex.poseArt} />
                  </div>
                </div>
                <div className="flex flex-1 flex-col p-5">
                  <p className="text-[11px] font-bold uppercase tracking-wider text-[var(--mp-muted)] tabular-nums">
                    {ex.category} · {target} {ex.mode === 'hold' ? 'sec' : 'reps'}
                  </p>
                  <h3 className="mt-1.5 text-lg font-semibold text-[var(--mp-ink)]">{ex.name}</h3>
                  <button
                    type="button"
                    onClick={() => {
                      studioAudio.play('snap');
                      openExerciseInStudio(ex.id);
                    }}
                    className="mt-auto pt-4 self-start min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold transition-colors hover:border-transparent hover:bg-[#8ef012] hover:text-[#141914]"
                  >
                    Practise ↗
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </section>
    );
  };

  const renderWidget = (widget: HomeWidgetConfig) => {
    switch (widget.id) {
      case 'hero':
        return renderHeroWidget(widget.span);
      case 'overview':
        return renderOverviewWidget(widget.span);
      case 'checklist':
        return <ChallengeStrip variant="academy" compact />;
      case 'planner':
        return renderPlannerWidget();
      case 'featured':
        return renderFeaturedWidget(widget.span);
      case 'avatar':
        return <AvatarShowcaseWidget span={widget.span} />;
      case 'lab':
        return <LabSpotlightWidget span={widget.span} />;
    }
  };

  const gridGapClass = homeLayout.density === 'compact' ? 'gap-4' : 'gap-7';

  return (
    <div className={homeLayout.density === 'compact' ? 'space-y-4' : 'space-y-6'}>
      {/* Subtle Studio Layout Trigger Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2 text-xs text-[var(--mp-muted)] tabular-nums">
          <span className="font-semibold text-[var(--mp-ink)]">Home</span>
          <span aria-hidden="true">·</span>
          <span>{visibleWidgets.length} blocks</span>
        </div>
        <button
          type="button"
          aria-expanded={isCustomizing}
          onClick={() => {
            studioAudio.play('snap');
            setIsCustomizing((open) => !open);
          }}
          className={`mp-tactile inline-flex min-h-[42px] whitespace-nowrap items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold ${
            isCustomizing
              ? 'border-[#8ef012] bg-[#8ef012] text-[#141914]'
              : 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]'
          }`}
        >
          <SlidersHorizontal className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{isCustomizing ? 'Done' : 'Customize'}</span>
        </button>
      </div>

      {isCustomizing && (
        <HomeLayoutDesigner
          layout={homeLayout}
          onUpdateLayout={handleLayoutChange}
          onResetLayout={() => {
            resetHomeLayout();
            triggerSnap(homeLayout.widgets[0]?.id);
          }}
          onClose={() => setIsCustomizing(false)}
          onDockDragStart={(id) => {
            setDraggedId(id);
            setDragOverId(null);
          }}
          onDockDragEnd={() => {
            setDraggedId(null);
            setDragOverId(null);
          }}
        />
      )}

      {/* Customizable 12-Column Grid */}
      {visibleWidgets.length === 0 ? (
        <div className="mp-slot-snap rounded-3xl border border-dashed border-[var(--mp-line)] bg-[var(--mp-surface)] p-10 text-center">
          <LayoutGrid className="mx-auto h-7 w-7 text-[var(--mp-muted)]" aria-hidden="true" />
          <h2 className="mt-3 font-display text-3xl font-normal">Empty canvas</h2>
          <div className="mt-5 flex flex-wrap justify-center gap-3">
            <button
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                setIsCustomizing(true);
              }}
              className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-5 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
            >
              Add blocks
            </button>
            <button
              type="button"
              onClick={() => {
                studioAudio.play('snap');
                resetHomeLayout();
              }}
              className="min-h-[44px] whitespace-nowrap rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914]"
            >
              Restore default
            </button>
          </div>
        </div>
      ) : (
        <div className={`grid grid-cols-1 lg:grid-cols-12 ${gridGapClass}`}>
          {visibleWidgets.map((widget, idx) => (
            <HomeWidgetFrame
              key={widget.id}
              id={widget.id}
              span={widget.span}
              index={idx}
              visibleCount={visibleWidgets.length}
              isCustomizing={isCustomizing}
              isDragging={draggedId === widget.id}
              isDragTarget={dragOverId === widget.id && draggedId !== widget.id}
              justSnapped={lastSnappedId === widget.id}
              onDragStart={(id) => {
                setDraggedId(id);
                setDragOverId(id);
              }}
              onDragOver={(_e, id) => {
                if (dragOverId !== id) setDragOverId(id);
              }}
              onDrop={handleDropOnTarget}
              onDragEnd={() => {
                setDraggedId(null);
                setDragOverId(null);
              }}
              onMove={handleMoveVisible}
              onToggleSpan={handleToggleSpan}
              onHide={handleHideWidget}
            >
              {renderWidget(widget)}
            </HomeWidgetFrame>
          ))}
        </div>
      )}
    </div>
  );
};

function academiesMatch(goal?: string) {
  if (!goal) return undefined;
  return ACADEMIES.find((a) => a.cat === goal);
}
