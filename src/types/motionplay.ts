export type AppSection = 'play' | 'academy' | 'avatar';

export type AcademyPageId =
  | 'discover'
  | 'library'
  | 'programmes'
  | 'lab'
  | 'studio'
  | 'progress'
  | 'profile'
  | 'settings';

export type GameMode = 'catch' | 'dodge' | 'reach' | 'flow';

export type ThemePreference = 'light' | 'dark' | 'dynamic';
export type ResolvedTheme = 'light' | 'dark';

export interface PlatformSettings {
  experience: import('../lib/mobile').Experience;
  melody: import('../lib/gameMusic').Tune;
  theme: ThemePreference;
  voice: boolean;
  reduce: boolean;
  uiSounds: boolean;
  name: string;
}

export interface AcademyProfile {
  goal: string;
  level: string;
  duration: string;
}

export interface StudioPracticeEntry {
  i: number;
  seconds: number;
  date: string;
  reflection?: string;
}

export interface WeeklyRoutine {
  focus: string;
  time: string;
  days: number[];
}

export type DailyChallengeKey = 'play' | 'practice' | 'learn';

export interface DailyChallengesState {
  day: string;
  play: boolean;
  practice: boolean;
  learn: boolean;
}

export interface AvatarPrefs {
  top: string;
  bottom: string;
  shoes: string;
  band: string;
  skin: string;
  hair: string;
}

export interface PoseKeypoint {
  x: number;
  y: number;
  score?: number;
  name?: string;
}

export interface ExerciseItem {
  id: number;
  name: string;
  category: 'Yoga' | 'Balance' | 'Stretching' | 'Mobility' | 'Fitness';
  mode: 'hold' | 'rep';
  target: number;
  instructions: string;
  poseArt: 'stand' | 'warrior' | 'tree' | 'sit' | 'reach' | 'squat';
  accentBg: string;
  bilateral?: boolean;
  cameraCapability: 'auto-rep' | 'pose-mirror';
}

export interface AcademyPathway {
  id: number;
  name: string;
  cat: string;
  desc: string;
  ids: number[];
}

export interface LabLesson {
  id: number;
  title: string;
  body: string;
  question: string;
  choices: string[];
  correctIndex: number;
  exerciseIndex: number;
}

export type AvatarWardrobeCategory = 'top' | 'bottom' | 'shoes' | 'band';

export interface AvatarWardrobeItem {
  id: string;
  label: string;
  category: AvatarWardrobeCategory;
  color: string | null;
  requiredCount: number;
  requirementType: 'practice' | 'lab';
}

export type HomeWidgetId =
  | 'hero'
  | 'overview'
  | 'checklist'
  | 'planner'
  | 'featured'
  | 'avatar'
  | 'lab';

export type HomeWidgetSpan = 'full' | 'half';
export type HomeDensity = 'airy' | 'compact';
export type HomeHeroStyle = 'midnight' | 'sage' | 'minimal';

export interface HomeWidgetConfig {
  id: HomeWidgetId;
  visible: boolean;
  span: HomeWidgetSpan;
}

export interface AcademyHomeLayout {
  widgets: HomeWidgetConfig[];
  density: HomeDensity;
  heroStyle: HomeHeroStyle;
  pinnedExercises: number[];
}
