import {playStore, progressKey} from './playProgress.ts';
import { parseTune } from './gameMusic.ts';
import type {
  AcademyHomeLayout,
  AcademyProfile,
  AvatarPrefs,
  DailyChallengesState,
  GameMode,
  HomeDensity,
  HomeHeroStyle,
  HomeWidgetConfig,
  HomeWidgetId,
  PlatformSettings,
  StudioPracticeEntry,
  WeeklyRoutine,
} from '../types/motionplay';

export const STORAGE_KEYS = {
  settings: 'mp-platform-settings',
  studio: 'mp-studio',
  profile: 'mp-academy-profile',
  lab: 'mp-academy-lab',
  routine: 'mp-glass-routine',
  challenges: 'mp-daily-challenges',
  avatar: 'mp-avatar',
  homeLayout: 'mp-academy-home-layout',
  welcomeSeen: 'mp-welcome-seen',
  introSession: 'mpwl',
  bestPrefix: 'mpbest-',
  waitlistDemo: 'mp-early-access-demo',
} as const;

export const VALID_GOALS = ['Yoga', 'Stretching', 'Mobility', 'Balance', 'Fitness'] as const;
export const VALID_LEVELS = ['New to this', 'Some experience', 'Regular practice'] as const;
export const VALID_DURATIONS = ['5 minutes', '10 minutes', '15 minutes'] as const;
export const VALID_THEMES = ['light', 'dark', 'dynamic'] as const;
export const VALID_SKIN_TONES = ['#d9a47f', '#f0c9a8', '#a66e4d', '#684333'] as const;
export const VALID_HAIR_COLORS = ['#30251f', '#8c5635', '#d2ad69', '#22242c'] as const;
export const VALID_AVATAR_TOPS = ['base', 'blue', 'violet'] as const;
export const VALID_AVATAR_BOTTOMS = ['black', 'sage', 'cream'] as const;
export const VALID_AVATAR_SHOES = ['white', 'gold', 'mint'] as const;
export const VALID_AVATAR_BANDS = ['none', 'band'] as const;

const MAX_STUDIO_HISTORY_ENTRIES = 500;
const MAX_PRACTICE_SECONDS = 86400;

export const DEFAULT_SETTINGS: PlatformSettings = {
  theme: 'dark',
  melody: 'basic',
  experience: 'auto',
  voice: false,
  reduce: false,
  uiSounds: true,
  name: '',
};

export const DEFAULT_ROUTINE: WeeklyRoutine = {
  focus: '0',
  time: '10 minutes',
  days: [0, 2, 4],
};

export const DEFAULT_AVATAR_PREFS: AvatarPrefs = {
  top: 'base',
  bottom: 'black',
  shoes: 'white',
  band: 'none',
  skin: '#d9a47f',
  hair: '#30251f',
};

export const VALID_HOME_WIDGETS: readonly HomeWidgetId[] = [
  'hero',
  'overview',
  'checklist',
  'planner',
  'featured',
  'avatar',
  'lab',
] as const;

export const DEFAULT_HOME_LAYOUT: AcademyHomeLayout = {
  widgets: [
    { id: 'hero', visible: true, span: 'full' },
    { id: 'overview', visible: true, span: 'full' },
    { id: 'checklist', visible: true, span: 'half' },
    { id: 'planner', visible: true, span: 'half' },
    { id: 'featured', visible: true, span: 'full' },
    { id: 'avatar', visible: false, span: 'half' },
    { id: 'lab', visible: false, span: 'half' },
  ],
  density: 'airy',
  heroStyle: 'midnight',
  pinnedExercises: [0, 3, 4, 5],
};

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function safeReadJSON(key: string): unknown {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return null;
    return JSON.parse(raw);
  } catch {
    return null;
  }
}

export function safeWriteJSON(key: string, value: unknown): boolean {
  try {
    localStorage.setItem(key, JSON.stringify(value));
    return true;
  } catch {
    return false;
  }
}

export function sanitizePlatformSettings(raw: unknown): PlatformSettings {
  if (!isPlainObject(raw)) return { ...DEFAULT_SETTINGS };
  const theme = VALID_THEMES.includes(raw.theme as (typeof VALID_THEMES)[number])
    ? (raw.theme as PlatformSettings['theme'])
    : DEFAULT_SETTINGS.theme;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : '';
  return {
    theme,
    melody: parseTune(raw.melody),
    experience: raw.experience==='full'||raw.experience==='lite'?raw.experience:'auto',
    voice: raw.voice === true,
    reduce: raw.reduce === true,
    uiSounds: raw.uiSounds !== false,
    name,
  };
}

export function readPlatformSettings(): PlatformSettings {
  return sanitizePlatformSettings(safeReadJSON(STORAGE_KEYS.settings));
}

export function sanitizeAcademyProfile(raw: unknown): AcademyProfile | null {
  if (!isPlainObject(raw)) return null;
  if (!VALID_GOALS.includes(raw.goal as (typeof VALID_GOALS)[number])) return null;
  return {
    goal: raw.goal as string,
    level: VALID_LEVELS.includes(raw.level as (typeof VALID_LEVELS)[number])
      ? (raw.level as string)
      : VALID_LEVELS[0],
    duration: VALID_DURATIONS.includes(raw.duration as (typeof VALID_DURATIONS)[number])
      ? (raw.duration as string)
      : VALID_DURATIONS[0],
  };
}

export function readAcademyProfile(): AcademyProfile | null {
  return sanitizeAcademyProfile(safeReadJSON(STORAGE_KEYS.profile));
}

// Accept numeric legacy strings, but never coerce null, arrays or objects into IDs.
function storedNumber(value: unknown) {
  if (typeof value === 'number') return value;
  return typeof value === 'string' && value.trim() ? Number(value) : NaN;
}

export function readStudioHistory(): StudioPracticeEntry[] {
  const parsed = safeReadJSON(STORAGE_KEYS.studio);
  if (!Array.isArray(parsed)) return [];
  const clean = parsed
    .filter((entry): entry is Record<string, unknown> => isPlainObject(entry))
    .filter(entry => typeof entry.date === 'string' && Number.isFinite(Date.parse(entry.date)))
    .map((entry) => {
      const i = storedNumber(entry.i);
      const rawSeconds = storedNumber(entry.seconds);
      const seconds = Number.isFinite(rawSeconds)
        ? Math.min(MAX_PRACTICE_SECONDS, Math.max(0, Math.floor(rawSeconds)))
        : 0;
      const date = entry.date as string;
      const reflection =
        typeof entry.reflection === 'string' ? entry.reflection.trim().slice(0, 80) : undefined;
      return { i, seconds, date, ...(reflection ? { reflection } : {}) };
    })
    .filter((entry) => Number.isInteger(entry.i) && entry.i >= 0 && entry.i < 8);
  return clean.slice(-MAX_STUDIO_HISTORY_ENTRIES);
}

export function readLabCompleted(): number[] {
  const parsed = safeReadJSON(STORAGE_KEYS.lab);
  if (!Array.isArray(parsed)) return [];
  return Array.from(
    new Set(
      parsed
        .map((val) => storedNumber(val))
        .filter((val) => Number.isInteger(val) && val >= 0 && val < 4),
    ),
  );
}

export function readWeeklyRoutine(): WeeklyRoutine {
  const parsed = safeReadJSON(STORAGE_KEYS.routine);
  if (!isPlainObject(parsed)) return { ...DEFAULT_ROUTINE };
  const focusStr = typeof parsed.focus === 'string' ? parsed.focus : String(storedNumber(parsed.focus));
  const focus = ['0', '1', '2', '3'].includes(focusStr) ? focusStr : DEFAULT_ROUTINE.focus;
  const time = VALID_DURATIONS.includes(parsed.time as (typeof VALID_DURATIONS)[number])
    ? (parsed.time as string)
    : DEFAULT_ROUTINE.time;
  const days = Array.isArray(parsed.days)
    ? Array.from(
        new Set(
          parsed.days
            .map((d) => storedNumber(d))
            .filter((d) => Number.isInteger(d) && d >= 0 && d <= 6),
        ),
      ).sort((a, b) => a - b)
    : [...DEFAULT_ROUTINE.days];
  return { focus, time, days };
}

export function getChallengeDayKey(date = new Date()): string {
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function readDailyChallenges(): DailyChallengesState {
  const today = getChallengeDayKey();
  const parsed = safeReadJSON(STORAGE_KEYS.challenges);
  if (isPlainObject(parsed) && parsed.day === today) {
    return {
      day: today,
      play: parsed.play === true,
      practice: parsed.practice === true,
      learn: parsed.learn === true,
    };
  }
  return { day: today, play: false, practice: false, learn: false };
}

export function sanitizeAvatarPrefs(raw: unknown): AvatarPrefs {
  if (!isPlainObject(raw)) return { ...DEFAULT_AVATAR_PREFS };
  return {
    top: VALID_AVATAR_TOPS.includes(raw.top as (typeof VALID_AVATAR_TOPS)[number])
      ? (raw.top as string)
      : DEFAULT_AVATAR_PREFS.top,
    bottom: VALID_AVATAR_BOTTOMS.includes(raw.bottom as (typeof VALID_AVATAR_BOTTOMS)[number])
      ? (raw.bottom as string)
      : DEFAULT_AVATAR_PREFS.bottom,
    shoes: VALID_AVATAR_SHOES.includes(raw.shoes as (typeof VALID_AVATAR_SHOES)[number])
      ? (raw.shoes as string)
      : DEFAULT_AVATAR_PREFS.shoes,
    band: VALID_AVATAR_BANDS.includes(raw.band as (typeof VALID_AVATAR_BANDS)[number])
      ? (raw.band as string)
      : DEFAULT_AVATAR_PREFS.band,
    skin: VALID_SKIN_TONES.includes(raw.skin as (typeof VALID_SKIN_TONES)[number])
      ? (raw.skin as string)
      : DEFAULT_AVATAR_PREFS.skin,
    hair: VALID_HAIR_COLORS.includes(raw.hair as (typeof VALID_HAIR_COLORS)[number])
      ? (raw.hair as string)
      : DEFAULT_AVATAR_PREFS.hair,
  };
}

export function readAvatarPrefs(): AvatarPrefs {
  return sanitizeAvatarPrefs(safeReadJSON(STORAGE_KEYS.avatar));
}

export function sanitizeWaitlistEmail(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const trimmed = raw.trim();
  if (!trimmed || trimmed.length > 254) return '';
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(trimmed) ? trimmed : '';
}

// Retain only failed writes. Persisted records still follow other tabs.
const unsavedBests = new Map<GameMode, number>();
export function readBestScore(mode: GameMode): number {
  const pending = unsavedBests.get(mode) ?? 0;
  try {
    const raw = localStorage.getItem(`${STORAGE_KEYS.bestPrefix}${mode}`);
    const parsed = Number(raw);
    return Number.isSafeInteger(parsed) ? Math.max(pending, parsed) : pending;
  } catch {
    return pending;
  }
}

export function writeBestScore(mode: GameMode, score: number): number {
  const previous = readBestScore(mode);
  if (!Number.isSafeInteger(score) || score <= previous) return previous;
  try {
    localStorage.setItem(STORAGE_KEYS.bestPrefix + mode, String(score));
    unsavedBests.delete(mode);
  } catch {
    unsavedBests.set(mode, score);
  }
  return score;
}

export function sanitizeAcademyHomeLayout(raw: unknown): AcademyHomeLayout {
  if (!isPlainObject(raw)) {
    return {
      ...DEFAULT_HOME_LAYOUT,
      widgets: DEFAULT_HOME_LAYOUT.widgets.map((w) => ({ ...w })),
      pinnedExercises: [...DEFAULT_HOME_LAYOUT.pinnedExercises],
    };
  }

  const seen = new Set<HomeWidgetId>();
  const cleanWidgets: HomeWidgetConfig[] = [];

  if (Array.isArray(raw.widgets)) {
    for (const item of raw.widgets) {
      if (!isPlainObject(item)) continue;
      const id = item.id as HomeWidgetId;
      if (!VALID_HOME_WIDGETS.includes(id) || seen.has(id)) continue;
      seen.add(id);
      cleanWidgets.push({
        id,
        visible: item.visible === true,
        span: item.span === 'half' ? 'half' : 'full',
      });
    }
  }

  for (const fallback of DEFAULT_HOME_LAYOUT.widgets) {
    if (!seen.has(fallback.id)) {
      cleanWidgets.push({ ...fallback });
    }
  }

  const density: HomeDensity = raw.density === 'compact' ? 'compact' : 'airy';
  const heroStyle: HomeHeroStyle =
    raw.heroStyle === 'sage' || raw.heroStyle === 'minimal' ? raw.heroStyle : 'midnight';

  const pinnedRaw = Array.isArray(raw.pinnedExercises)
    ? Array.from(
        new Set(
          raw.pinnedExercises
            .map((val) => storedNumber(val))
            .filter((val) => Number.isInteger(val) && val >= 0 && val < 8),
        ),
      ).slice(0, 6)
    : [];

  return {
    widgets: cleanWidgets,
    density,
    heroStyle,
    pinnedExercises: pinnedRaw.length > 0 ? pinnedRaw : [...DEFAULT_HOME_LAYOUT.pinnedExercises],
  };
}

export function readAcademyHomeLayout(): AcademyHomeLayout {
  return sanitizeAcademyHomeLayout(safeReadJSON(STORAGE_KEYS.homeLayout));
}

export function clearAllMotionPlayStorage(): void {
  unsavedBests.clear();
  playStore.reset();
  const keys = [
    STORAGE_KEYS.avatar,
    STORAGE_KEYS.settings,
    STORAGE_KEYS.profile,
    STORAGE_KEYS.lab,
    STORAGE_KEYS.studio,
    STORAGE_KEYS.welcomeSeen,
    STORAGE_KEYS.routine,
    STORAGE_KEYS.challenges,
    STORAGE_KEYS.homeLayout,
    STORAGE_KEYS.waitlistDemo,
    progressKey,
    ...(['catch', 'dodge', 'reach', 'flow'] satisfies GameMode[]).map(
      mode => STORAGE_KEYS.bestPrefix + mode,
    ),
  ];
  try {
    sessionStorage.removeItem(STORAGE_KEYS.introSession);
  } catch {
    // Local storage may still be available.
  }
  for (const key of keys) {
    try {
      localStorage.removeItem(key);
    } catch {
      // Ignore
    }
  }
}
