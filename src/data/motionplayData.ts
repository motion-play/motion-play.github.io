import type {
  AcademyPathway,
  AcademyProfile,
  AvatarWardrobeItem,
  ExerciseItem,
  LabLesson,
  StudioPracticeEntry,
} from '../types/motionplay';

export const EXERCISES: ExerciseItem[] = [
  {
    id: 0,
    name: 'Mountain pose',
    category: 'Yoga',
    mode: 'hold',
    target: 30,
    instructions:
      'Stand comfortably with feet grounded, knees soft and shoulders relaxed. Breathe naturally.',
    poseArt: 'stand',
    accentBg: 'var(--mp-sage)',
    cameraCapability: 'pose-mirror',
  },
  {
    id: 1,
    name: 'Warrior II',
    category: 'Yoga',
    mode: 'hold',
    target: 20,
    instructions:
      'Take a comfortable wide stance. Turn one foot outward, bend that knee gently and extend arms. Repeat on the other side.',
    poseArt: 'warrior',
    accentBg: 'var(--mp-sage)',
    bilateral: true,
    cameraCapability: 'pose-mirror',
  },
  {
    id: 2,
    name: 'Tree pose',
    category: 'Balance',
    mode: 'hold',
    target: 15,
    instructions:
      'Use a wall for support if needed. Place one foot against the opposite ankle or calf, not the knee. Switch sides.',
    poseArt: 'tree',
    accentBg: 'var(--mp-lavender)',
    bilateral: true,
    cameraCapability: 'pose-mirror',
  },
  {
    id: 3,
    name: 'Seated hamstring stretch',
    category: 'Stretching',
    mode: 'hold',
    target: 25,
    instructions:
      'Sit with one leg extended and the other comfortably bent. Hinge gently from the hips without forcing the stretch. Switch sides.',
    poseArt: 'sit',
    accentBg: 'var(--mp-peach)',
    bilateral: true,
    cameraCapability: 'pose-mirror',
  },
  {
    id: 4,
    name: 'Standing side reach',
    category: 'Mobility',
    mode: 'hold',
    target: 20,
    instructions:
      'Stand tall, reach one arm overhead and gently lean sideways. Keep breathing. Repeat on the other side.',
    poseArt: 'reach',
    accentBg: 'var(--mp-blue)',
    bilateral: true,
    cameraCapability: 'pose-mirror',
  },
  {
    id: 5,
    name: 'Bodyweight squat',
    category: 'Fitness',
    mode: 'rep',
    target: 8,
    instructions:
      'For camera counting, stand side-on with one full leg visible. Start upright with feet comfortably apart. Bend hips and knees within a comfortable range, then stand tall. Use a chair for support if needed.',
    poseArt: 'squat',
    accentBg: 'var(--mp-sage)',
    cameraCapability: 'auto-rep',
  },
  {
    id: 6,
    name: 'Calf raises',
    category: 'Fitness',
    mode: 'rep',
    target: 10,
    instructions:
      'Hold a stable support if needed. Slowly lift your heels and lower them with control.',
    poseArt: 'stand',
    accentBg: 'var(--mp-sage)',
    cameraCapability: 'pose-mirror',
  },
  {
    id: 7,
    name: 'Shoulder circles',
    category: 'Mobility',
    mode: 'rep',
    target: 8,
    instructions:
      'Circle both arms slowly, reversing halfway. For camera counting, face the camera and trace visible circles with both hands. For small shoulder rolls, use +1 rep.',
    poseArt: 'stand',
    accentBg: 'var(--mp-blue)',
    bilateral: true,
    cameraCapability: 'auto-rep',
  },
];

export const ACADEMIES: AcademyPathway[] = [
  {
    id: 0,
    name: 'Yoga foundations',
    cat: 'Yoga',
    desc: 'Build awareness, stance and balance.',
    ids: [0, 1, 2],
  },
  {
    id: 1,
    name: 'Flexibility foundations',
    cat: 'Stretching',
    desc: 'Explore comfortable range without forcing it.',
    ids: [3, 4],
  },
  {
    id: 2,
    name: 'Mobility & balance',
    cat: 'Mobility',
    desc: 'Practise controlled movement and stability.',
    ids: [7, 4, 2],
  },
  {
    id: 3,
    name: 'Strength foundations',
    cat: 'Fitness',
    desc: 'Learn controlled lower-body movement.',
    ids: [5, 6],
  },
];

export const LAB_LESSONS: LabLesson[] = [
  {
    id: 0,
    title: 'Range of motion',
    body: 'Flexibility is the available range of movement. Mobility also involves control through that range. Work within a comfortable range; more is not always better.',
    question: 'What should guide your range?',
    choices: ['Comfort and control', 'Maximum depth at any cost', 'Speed'],
    correctIndex: 0,
    exerciseIndex: 3,
  },
  {
    id: 1,
    title: 'Balance and support',
    body: 'Balance involves coordinating sensory information and muscular control. A stable support can help you practise without needing to remove it prematurely.',
    question: 'Which is a useful modification?',
    choices: ['Close your eyes immediately', 'Use a stable support', 'Hold your breath'],
    correctIndex: 1,
    exerciseIndex: 2,
  },
  {
    id: 2,
    title: 'Strength and progression',
    body: 'Strength practice benefits from gradually increasing challenge as your ability and recovery allow. Start with manageable repetitions and controlled movement.',
    question: 'When should you increase challenge?',
    choices: [
      'Every session regardless of fatigue',
      'Only when movement is painful',
      'When current practice is manageable',
    ],
    correctIndex: 2,
    exerciseIndex: 5,
  },
  {
    id: 3,
    title: 'Breathing and recovery',
    body: 'Breathe naturally during foundational practice. Rest when needed and allow recovery between demanding sessions. Stop if you feel dizzy or experience pain.',
    question: 'What should you do if dizzy?',
    choices: ['Stop and rest safely', 'Continue faster', 'Hold your breath'],
    correctIndex: 0,
    exerciseIndex: 0,
  },
];

export const AVATAR_WARDROBE: AvatarWardrobeItem[] = [
  { id: 'base', label: 'Studio tee', category: 'top', color: '#8ef012', requiredCount: 0, requirementType: 'practice' },
  { id: 'blue', label: 'Pacific tee', category: 'top', color: '#1677ff', requiredCount: 1, requirementType: 'practice' },
  { id: 'violet', label: 'Focus tee', category: 'top', color: '#a855f7', requiredCount: 3, requirementType: 'practice' },
  { id: 'black', label: 'Midnight joggers', category: 'bottom', color: '#24283b', requiredCount: 0, requirementType: 'practice' },
  { id: 'sage', label: 'Sage joggers', category: 'bottom', color: '#719b85', requiredCount: 2, requirementType: 'practice' },
  { id: 'cream', label: 'Cloud joggers', category: 'bottom', color: '#e8dfcc', requiredCount: 4, requirementType: 'practice' },
  { id: 'white', label: 'Cloud trainers', category: 'shoes', color: '#f5f5f5', requiredCount: 0, requirementType: 'lab' },
  { id: 'gold', label: 'Sunrise trainers', category: 'shoes', color: '#f5bb45', requiredCount: 1, requirementType: 'lab' },
  { id: 'mint', label: 'Mint trainers', category: 'shoes', color: '#43d9ae', requiredCount: 3, requirementType: 'lab' },
  { id: 'none', label: 'No headband', category: 'band', color: null, requiredCount: 0, requirementType: 'lab' },
  { id: 'band', label: 'Focus headband', category: 'band', color: '#1677ff', requiredCount: 2, requirementType: 'lab' },
];

export const SKIN_TONES = [
  { value: '#d9a47f', label: 'Warm' },
  { value: '#f0c9a8', label: 'Light' },
  { value: '#a66e4d', label: 'Deep warm' },
  { value: '#684333', label: 'Deep' },
] as const;

export const HAIR_COLORS = [
  { value: '#30251f', label: 'Espresso' },
  { value: '#8c5635', label: 'Chestnut' },
  { value: '#d2ad69', label: 'Golden' },
  { value: '#22242c', label: 'Black' },
] as const;

export const PLANNER_DAYS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const;

export const PROFILE_GOALS = ['Yoga', 'Stretching', 'Mobility', 'Balance', 'Fitness'] as const;
export const PROFILE_LEVELS = ['New to this', 'Some experience', 'Regular practice'] as const;
export const PROFILE_DURATIONS = ['5 minutes', '10 minutes', '15 minutes'] as const;

export const COMING_SOON_GAMES = [
  {
    id: 'slice-storm',
    title: 'Slice Storm',
    description: 'Swipe your arms. Slice everything that flies.',
    tags: ['Arms', 'Reflexes'],
    accent: '#8ef012',
  },
  {
    id: 'hoop-hero',
    title: 'Hoop Hero',
    description: 'Jump. Shoot. Score. Beat your own best.',
    tags: ['Full body', 'Cardio'],
    accent: '#1677ff',
  },
  {
    id: 'beat-strike',
    title: 'Beat Strike',
    description: 'Punch to the rhythm and chase the perfect combo.',
    tags: ['Arms', 'Rhythm'],
    accent: '#a855f7',
  },
  {
    id: 'goal-guard',
    title: 'Goal Guard',
    description: 'Dive. Block. Save. Keep the clean sheet.',
    tags: ['Full body', 'Reaction'],
    accent: '#8ef012',
  },
  {
    id: 'summit-rush',
    title: 'Summit Rush',
    description: 'Reach higher every round and climb to the top.',
    tags: ['Arms', 'Endurance'],
    accent: '#1677ff',
  },
  {
    id: 'zen-flow',
    title: 'Zen Flow',
    description: 'Match each pose, hold it steady and breathe. Yoga and stretching, guided by your camera.',
    tags: ['Full body', 'Mindful'],
    accent: '#a855f7',
  },
] as const;

export function computeRewardCounts(
  history: StudioPracticeEntry[],
  learned: number[],
): { practice: number; lab: number } {
  const uniquePractices = new Set(
    history
      .filter((h) => Number.isInteger(h.i) && h.i >= 0 && h.i < EXERCISES.length)
      .map((h) => h.i),
  ).size;
  const uniqueLessons = new Set(
    learned.filter((idx) => Number.isInteger(idx) && idx >= 0 && idx < LAB_LESSONS.length),
  ).size;
  return { practice: uniquePractices, lab: uniqueLessons };
}

export function isWardrobeItemAvailable(
  item: AvatarWardrobeItem,
  counts: { practice: number; lab: number },
): boolean {
  return counts[item.requirementType] >= item.requiredCount;
}

export function getScaledTarget(exercise: ExerciseItem, profile: AcademyProfile | null): number {
  const level = profile?.level;
  if (level === 'New to this') {
    const scaled = Math.round(exercise.target * 0.8);
    return exercise.mode === 'hold' ? Math.max(12, Math.round(scaled / 2) * 2) : Math.max(5, scaled);
  }
  if (level === 'Regular practice') {
    const scaled = Math.round(exercise.target * 1.25);
    return exercise.mode === 'hold' ? Math.round(scaled / 2) * 2 : scaled;
  }
  return exercise.target;
}

export function getTodayPlannerIndex(date = new Date()): number {
  // Convert JS getDay() (0=Sun..6=Sat) into PLANNER_DAYS index (0=Mon..6=Sun)
  return (date.getDay() + 6) % 7;
}

export function getBudgetMovementCount(duration?: string): number {
  if (duration === '15 minutes') return 3;
  if (duration === '10 minutes') return 2;
  return 1;
}

export function getNewlyUnlockedWardrobeItems(
  prevCounts: { practice: number; lab: number },
  nextCounts: { practice: number; lab: number },
): AvatarWardrobeItem[] {
  return AVATAR_WARDROBE.filter(
    (item) =>
      item.id !== 'none' &&
      !isWardrobeItemAvailable(item, prevCounts) &&
      isWardrobeItemAvailable(item, nextCounts),
  );
}
