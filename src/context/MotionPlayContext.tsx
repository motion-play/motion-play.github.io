import React, { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import {
  clearAllMotionPlayStorage,
  DEFAULT_AVATAR_PREFS,
  DEFAULT_HOME_LAYOUT,
  DEFAULT_ROUTINE,
  DEFAULT_SETTINGS,
  getChallengeDayKey,
  readAcademyHomeLayout,
  readAcademyProfile,
  readAvatarPrefs,
  readDailyChallenges,
  readLabCompleted,
  readPlatformSettings,
  readStudioHistory,
  readWeeklyRoutine,
  safeWriteJSON,
  sanitizeAcademyHomeLayout,
  sanitizeAcademyProfile,
  sanitizeAvatarPrefs,
  sanitizePlatformSettings,
  STORAGE_KEYS,
} from '../lib/storage';
import { studioAudio } from '../lib/audioCues';
import type {
  AcademyHomeLayout,
  AcademyPageId,
  AcademyProfile,
  AppSection,
  AvatarPrefs,
  DailyChallengeKey,
  DailyChallengesState,
  GameMode,
  PlatformSettings,
  ResolvedTheme,
  StudioPracticeEntry,
  ThemePreference,
  WeeklyRoutine,
} from '../types/motionplay';

interface MotionPlayContextValue {
  section: AppSection;
  setSection: (section: AppSection) => void;
  academyPage: AcademyPageId;
  setAcademyPage: (page: AcademyPageId) => void;
  selectedExerciseIndex: number;
  setSelectedExerciseIndex: (idx: number) => void;
  selectedPathwayIndex: number;
  setSelectedPathwayIndex: (idx: number) => void;
  openExerciseInStudio: (idx: number) => void;
  openAcademyView: (page: AcademyPageId, pathwayIdx?: number) => void;
  settings: PlatformSettings;
  resolvedTheme: ResolvedTheme;
  updateSettings: (patch: Partial<PlatformSettings>) => boolean;
  cycleTheme: () => void;
  toggleUiSounds: () => void;
  profile: AcademyProfile | null;
  saveProfile: (next: AcademyProfile) => boolean;
  history: StudioPracticeEntry[];
  recordPractice: (exerciseIndex: number, seconds: number) => boolean;
  updateLastPracticeReflection: (reflection: string) => boolean;
  clearPracticeHistory: () => void;
  learned: number[];
  completeLabLesson: (lessonIdx: number) => void;
  routine: WeeklyRoutine;
  updateRoutine: (next: WeeklyRoutine, persist?: boolean) => boolean;
  dailyChallenges: DailyChallengesState;
  completeChallenge: (key: DailyChallengeKey) => void;
  recordGameScore: (mode: GameMode, score: number) => void;
  avatarPrefs: AvatarPrefs;
  updateAvatarPrefs: (next: AvatarPrefs) => boolean;
  homeLayout: AcademyHomeLayout;
  updateHomeLayout: (next: AcademyHomeLayout) => boolean;
  resetHomeLayout: () => void;
  resetAllData: () => void;
  showAcademyWelcome: boolean;
  setShowAcademyWelcome: (open: boolean) => void;
  speakCue: (text: string) => void;
}

const MotionPlayContext = createContext<MotionPlayContextValue | null>(null);

function resolveTheme(pref: ThemePreference, systemDark: boolean): ResolvedTheme {
  if (pref === 'dynamic') return systemDark ? 'dark' : 'light';
  return pref === 'light' ? 'light' : 'dark';
}

export const MotionPlayProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [section, setSectionState] = useState<AppSection>('play');
  const [academyPage, setAcademyPageState] = useState<AcademyPageId>('discover');
  const [selectedExerciseIndex, setSelectedExerciseIndex] = useState<number>(0);
  const [selectedPathwayIndex, setSelectedPathwayIndex] = useState<number>(0);

  const [settings, setSettings] = useState<PlatformSettings>(() => readPlatformSettings());
  const [systemDark, setSystemDark] = useState<boolean>(() =>
    typeof window !== 'undefined'
      ? window.matchMedia('(prefers-color-scheme: dark)').matches
      : true,
  );
  const [profile, setProfile] = useState<AcademyProfile | null>(() => readAcademyProfile());
  const [history, setHistory] = useState<StudioPracticeEntry[]>(() => readStudioHistory());
  const [learned, setLearned] = useState<number[]>(() => readLabCompleted());
  const [routine, setRoutine] = useState<WeeklyRoutine>(() => readWeeklyRoutine());
  const [dailyChallenges, setDailyChallenges] = useState<DailyChallengesState>(() =>
    readDailyChallenges(),
  );
  const [avatarPrefs, setAvatarPrefs] = useState<AvatarPrefs>(() => readAvatarPrefs());
  const [homeLayout, setHomeLayout] = useState<AcademyHomeLayout>(() => readAcademyHomeLayout());
  const [showAcademyWelcome, setShowAcademyWelcome] = useState<boolean>(false);

  const settingsRef = useRef(settings);
  settingsRef.current = settings;
  const historyRef = useRef(history);
  historyRef.current = history;
  const learnedRef = useRef(learned);
  learnedRef.current = learned;
  const dailyChallengesRef = useRef(dailyChallenges);
  dailyChallengesRef.current = dailyChallenges;

  // Sync deep link query params on first mount (?section=academy|avatar, ?view=<page>, ?path=<n>)
  useEffect(() => {
    try {
      const params = new URLSearchParams(window.location.search);
      const sec = params.get('section');
      const view = params.get('view') as AcademyPageId | null;
      const path = params.get('path');

      if (sec === 'avatar') {
        setSectionState('avatar');
      } else if (sec === 'academy' || view || path !== null) {
        setSectionState('academy');
        if (path !== null && /^\d+$/.test(path)) {
          const idx = Number(path);
          if (idx >= 0 && idx < 4) {
            setSelectedPathwayIndex(idx);
            setAcademyPageState('programmes');
          }
        } else if (
          view &&
          ['discover', 'library', 'programmes', 'lab', 'studio', 'progress', 'profile', 'settings'].includes(
            view,
          )
        ) {
          setAcademyPageState(view);
        }
      }
    } catch {
      // Ignore malformed URLs
    }
  }, []);

  // Track system color scheme
  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const onChange = (e: MediaQueryListEvent) => setSystemDark(e.matches);
    mq.addEventListener?.('change', onChange);
    return () => mq.removeEventListener?.('change', onChange);
  }, []);

  const resolvedTheme = resolveTheme(settings.theme, systemDark);

  // Apply theme & reduce-motion attributes to <html>
  useEffect(() => {
    document.documentElement.dataset.theme = resolvedTheme;
    document.documentElement.dataset.reduce = String(Boolean(settings.reduce));
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) {
      meta.setAttribute('content', resolvedTheme === 'light' ? '#f8faf7' : '#000000');
    }
  }, [resolvedTheme, settings.reduce]);

  // Sync UI sound toggle & attach subtle interactive audio across the app
  useEffect(() => {
    studioAudio.setUiSoundsEnabled(settings.uiSounds);
  }, [settings.uiSounds]);

  useEffect(() => {
    const onDocumentClick = (e: MouseEvent) => {
      if (!settingsRef.current.uiSounds) return;
      const target = e.target;
      if (!(target instanceof Element)) return;
      const interactive = target.closest(
        'button, a[href], summary, [role="button"], input[type="checkbox"], input[type="radio"]',
      ) as HTMLElement | null;
      if (!interactive) return;
      if (
        (interactive as HTMLButtonElement | HTMLInputElement).disabled ||
        interactive.getAttribute('aria-disabled') === 'true'
      ) {
        return;
      }
      studioAudio.playGlobalInteraction(interactive);
    };

    const onDocumentChange = (e: Event) => {
      if (!settingsRef.current.uiSounds) return;
      const target = e.target;
      if (target instanceof HTMLSelectElement && !target.disabled) {
        studioAudio.playGlobalInteraction(target);
      }
    };

    document.addEventListener('click', onDocumentClick);
    document.addEventListener('change', onDocumentChange);
    return () => {
      document.removeEventListener('click', onDocumentClick);
      document.removeEventListener('change', onDocumentChange);
    };
  }, []);

  // Cross-tab & page focus synchronization
  useEffect(() => {
    const refreshFromStorage = () => {
      const nextSettings = readPlatformSettings();
      const nextHistory = readStudioHistory();
      const nextLearned = readLabCompleted();
      const nextChallenges = readDailyChallenges();

      settingsRef.current = nextSettings;
      historyRef.current = nextHistory;
      learnedRef.current = nextLearned;
      dailyChallengesRef.current = nextChallenges;

      setSettings(nextSettings);
      setProfile(readAcademyProfile());
      setHistory(nextHistory);
      setLearned(nextLearned);
      setRoutine(readWeeklyRoutine());
      setDailyChallenges(nextChallenges);
      setAvatarPrefs(readAvatarPrefs());
      setHomeLayout(readAcademyHomeLayout());
    };

    const onStorage = (e: StorageEvent) => {
      if (
        e.key === null ||
        Object.values(STORAGE_KEYS).includes(e.key as (typeof STORAGE_KEYS)[keyof typeof STORAGE_KEYS])
      ) {
        refreshFromStorage();
      }
    };

    const syncDayRollover = () => {
      if (getChallengeDayKey() !== dailyChallengesRef.current.day) {
        const nextChallenges = readDailyChallenges();
        dailyChallengesRef.current = nextChallenges;
        setDailyChallenges(nextChallenges);
      }
    };

    const onVisibility = () => {
      if (!document.hidden) {
        syncDayRollover();
      }
    };

    const interval = window.setInterval(syncDayRollover, 60000);

    window.addEventListener('storage', onStorage);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('storage', onStorage);
      document.removeEventListener('visibilitychange', onVisibility);
      window.clearInterval(interval);
    };
  }, []);

  const setSection = useCallback((next: AppSection) => {
    setSectionState(next);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const setAcademyPage = useCallback((page: AcademyPageId) => {
    setAcademyPageState(page);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openExerciseInStudio = useCallback((idx: number) => {
    setSelectedExerciseIndex(idx);
    setSectionState('academy');
    setAcademyPageState('studio');
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const openAcademyView = useCallback((page: AcademyPageId, pathwayIdx?: number) => {
    if (typeof pathwayIdx === 'number' && pathwayIdx >= 0 && pathwayIdx < 4) {
      setSelectedPathwayIndex(pathwayIdx);
    }
    setSectionState('academy');
    setAcademyPageState(page);
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  const updateSettings = useCallback((patch: Partial<PlatformSettings>): boolean => {
    const next = sanitizePlatformSettings({ ...settingsRef.current, ...patch });
    settingsRef.current = next;
    setSettings(next);
    return safeWriteJSON(STORAGE_KEYS.settings, next);
  }, []);

  const cycleTheme = useCallback(() => {
    const order: ThemePreference[] = ['light', 'dark', 'dynamic'];
    const current = settingsRef.current;
    const nextTheme = order[(order.indexOf(current.theme) + 1) % order.length];
    const next = { ...current, theme: nextTheme };
    settingsRef.current = next;
    setSettings(next);
    safeWriteJSON(STORAGE_KEYS.settings, next);
  }, []);

  const toggleUiSounds = useCallback(() => {
    const current = settingsRef.current;
    const nextEnabled = !current.uiSounds;
    const next = { ...current, uiSounds: nextEnabled };
    settingsRef.current = next;
    setSettings(next);
    studioAudio.setUiSoundsEnabled(nextEnabled);
    safeWriteJSON(STORAGE_KEYS.settings, next);
    if (nextEnabled) {
      studioAudio.play('snap');
    }
  }, []);

  const saveProfile = useCallback((next: AcademyProfile): boolean => {
    const clean = sanitizeAcademyProfile(next);
    if (!clean) return false;
    setProfile(clean);
    return safeWriteJSON(STORAGE_KEYS.profile, clean);
  }, []);

  const completeChallenge = useCallback((key: DailyChallengeKey) => {
    const today = getChallengeDayKey();
    const current = dailyChallengesRef.current;
    const base: DailyChallengesState =
      current.day === today ? current : { day: today, play: false, practice: false, learn: false };
    if (base[key]) return;
    const next = { ...base, [key]: true };
    dailyChallengesRef.current = next;
    setDailyChallenges(next);
    safeWriteJSON(STORAGE_KEYS.challenges, next);
  }, []);

  const recordGameScore = useCallback(
    (mode: GameMode, score: number) => {
      if (['catch', 'dodge', 'reach', 'flow'].includes(mode) && Number.isFinite(score) && score >= 3) {
        completeChallenge('play');
      }
    },
    [completeChallenge],
  );

  const recordPractice = useCallback(
    (exerciseIndex: number, seconds: number): boolean => {
      const safeIndex = Number.isInteger(exerciseIndex) && exerciseIndex >= 0 && exerciseIndex < 8 ? exerciseIndex : 0;
      const safeSeconds = Number.isFinite(seconds) ? Math.min(86400, Math.max(0, Math.floor(seconds))) : 0;
      const entry: StudioPracticeEntry = {
        i: safeIndex,
        seconds: safeSeconds,
        date: new Date().toISOString(),
      };
      const next = [...historyRef.current, entry].slice(-500);
      historyRef.current = next;
      setHistory(next);
      const saved = safeWriteJSON(STORAGE_KEYS.studio, next);
      completeChallenge('practice');
      return saved;
    },
    [completeChallenge],
  );

  const updateLastPracticeReflection = useCallback((reflection: string): boolean => {
    const current = historyRef.current;
    if (!current.length) return false;
    const cleanReflection = reflection.trim().slice(0, 80);
    const next = [...current];
    next[next.length - 1] = {
      ...next[next.length - 1],
      ...(cleanReflection ? { reflection: cleanReflection } : {}),
    };
    if (!cleanReflection) {
      delete next[next.length - 1].reflection;
    }
    historyRef.current = next;
    setHistory(next);
    return safeWriteJSON(STORAGE_KEYS.studio, next);
  }, []);

  const clearPracticeHistory = useCallback(() => {
    historyRef.current = [];
    setHistory([]);
    try {
      localStorage.removeItem(STORAGE_KEYS.studio);
    } catch {
      // Ignore
    }
  }, []);

  const completeLabLesson = useCallback(
    (lessonIdx: number) => {
      completeChallenge('learn');
      if (!Number.isInteger(lessonIdx) || lessonIdx < 0 || lessonIdx >= 4) return;
      const current = learnedRef.current;
      if (current.includes(lessonIdx)) return;
      const next = [...current, lessonIdx];
      learnedRef.current = next;
      setLearned(next);
      safeWriteJSON(STORAGE_KEYS.lab, next);
    },
    [completeChallenge],
  );

  const updateRoutine = useCallback((next: WeeklyRoutine, persist = false): boolean => {
    const cleanFocus = ['0', '1', '2', '3'].includes(next.focus) ? next.focus : DEFAULT_ROUTINE.focus;
    const cleanDays = Array.from(
      new Set(next.days.filter((d) => Number.isInteger(d) && d >= 0 && d <= 6)),
    ).sort((a, b) => a - b);
    const clean: WeeklyRoutine = {
      focus: cleanFocus,
      time: next.time,
      days: cleanDays,
    };
    setRoutine(clean);
    if (persist) {
      return safeWriteJSON(STORAGE_KEYS.routine, clean);
    }
    return true;
  }, []);

  const updateAvatarPrefs = useCallback((next: AvatarPrefs): boolean => {
    const clean = sanitizeAvatarPrefs(next);
    setAvatarPrefs(clean);
    return safeWriteJSON(STORAGE_KEYS.avatar, clean);
  }, []);

  const updateHomeLayout = useCallback((next: AcademyHomeLayout): boolean => {
    const clean = sanitizeAcademyHomeLayout(next);
    setHomeLayout(clean);
    return safeWriteJSON(STORAGE_KEYS.homeLayout, clean);
  }, []);

  const resetHomeLayout = useCallback(() => {
    const fresh = sanitizeAcademyHomeLayout(DEFAULT_HOME_LAYOUT);
    setHomeLayout(fresh);
    try {
      localStorage.removeItem(STORAGE_KEYS.homeLayout);
    } catch {
      // Ignore
    }
  }, []);

  const resetAllData = useCallback(() => {
    clearAllMotionPlayStorage();
    const nextSettings = { ...DEFAULT_SETTINGS };
    const nextChallenges = { day: getChallengeDayKey(), play: false, practice: false, learn: false };
    settingsRef.current = nextSettings;
    historyRef.current = [];
    learnedRef.current = [];
    dailyChallengesRef.current = nextChallenges;

    setSettings(nextSettings);
    setProfile(null);
    setHistory([]);
    setLearned([]);
    setRoutine({ ...DEFAULT_ROUTINE });
    setDailyChallenges(nextChallenges);
    setAvatarPrefs({ ...DEFAULT_AVATAR_PREFS });
    setHomeLayout(sanitizeAcademyHomeLayout(DEFAULT_HOME_LAYOUT));
  }, []);

  const speakCue = useCallback(
    (text: string) => {
      if (!settings.voice) return;
      try {
        if ('speechSynthesis' in window) {
          window.speechSynthesis.cancel();
          window.speechSynthesis.speak(new SpeechSynthesisUtterance(text));
        }
      } catch {
        // Ignore restricted speech synthesis
      }
    },
    [settings.voice],
  );

  const value = useMemo<MotionPlayContextValue>(
    () => ({
      section,
      setSection,
      academyPage,
      setAcademyPage,
      selectedExerciseIndex,
      setSelectedExerciseIndex,
      selectedPathwayIndex,
      setSelectedPathwayIndex,
      openExerciseInStudio,
      openAcademyView,
      settings,
      resolvedTheme,
      updateSettings,
      cycleTheme,
      toggleUiSounds,
      profile,
      saveProfile,
      history,
      recordPractice,
      updateLastPracticeReflection,
      clearPracticeHistory,
      learned,
      completeLabLesson,
      routine,
      updateRoutine,
      dailyChallenges,
      completeChallenge,
      recordGameScore,
      avatarPrefs,
      updateAvatarPrefs,
      homeLayout,
      updateHomeLayout,
      resetHomeLayout,
      resetAllData,
      showAcademyWelcome,
      setShowAcademyWelcome,
      speakCue,
    }),
    [
      section,
      setSection,
      academyPage,
      setAcademyPage,
      selectedExerciseIndex,
      selectedPathwayIndex,
      openExerciseInStudio,
      openAcademyView,
      settings,
      resolvedTheme,
      updateSettings,
      cycleTheme,
      toggleUiSounds,
      profile,
      saveProfile,
      history,
      recordPractice,
      updateLastPracticeReflection,
      clearPracticeHistory,
      learned,
      completeLabLesson,
      routine,
      updateRoutine,
      dailyChallenges,
      completeChallenge,
      recordGameScore,
      avatarPrefs,
      updateAvatarPrefs,
      homeLayout,
      updateHomeLayout,
      resetHomeLayout,
      resetAllData,
      showAcademyWelcome,
      speakCue,
    ],
  );

  return <MotionPlayContext.Provider value={value}>{children}</MotionPlayContext.Provider>;
};

export function useMotionPlay(): MotionPlayContextValue {
  const ctx = useContext(MotionPlayContext);
  if (!ctx) throw new Error('useMotionPlay must be used inside MotionPlayProvider');
  return ctx;
}
