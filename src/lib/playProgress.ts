import type { GameMode } from '../types/motionplay';

export const modes: GameMode[] = ['catch', 'dodge', 'reach', 'flow'];
export const progressKey = 'mp-play-progress-v1';
function dayKey(date: Date) {
  return [date.getFullYear(), date.getMonth() + 1, date.getDate()].join('-');
}
export function progress(raw: unknown, date = new Date()) {
  const d = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const num = (n: unknown) => (typeof n === 'number' && Number.isSafeInteger(n) && n > 0 ? n : 0);
  const monday = new Date(date);
  monday.setDate(date.getDate() - ((date.getDay() + 6) % 7));
  const day = dayKey(date),
    week = dayKey(monday);
  return {
    xp: num(d.xp),
    hits: num(d.hits),
    gold: num(d.gold),
    mask: num(d.mask) & 15,
    day,
    week,
    today: d.day === day ? num(d.today) : 0,
    weekly: d.week === week ? num(d.weekly) : 0,
    gentle: d.gentle === true,
  };
}
export type Progress = ReturnType<typeof progress>;
export function earn(raw: Progress, mode: GameMode, gold = false, date = new Date()) {
  const p = progress(raw, date);
  p.hits++;
  p.today++;
  p.weekly++;
  p.mask |= 1 << modes.indexOf(mode);
  if (gold) p.gold++;
  p.xp +=
    (mode === 'flow' ? 10 : 5) + (gold ? 5 : 0) + (p.today === 10 ? 20 : 0) + (p.weekly === 75 ? 75 : 0);
  return p;
}
export function level(xp: number) {
  return Math.floor(xp / 100) + 1;
}
export function pace(score: number, gentle: boolean) {
  return (gentle ? 0.74 : 1) * (1 + Math.min(1, score / 60) * 0.42);
}
export function reachPoints(seconds: number, distance: number, radius: number) {
  return 1 + Number(seconds <= 0.85) + Number(distance <= Math.max(15, radius * 0.42));
}
export function dodgeLane(index: number, score: number, random: number) {
  if (score < 5 || index % 8 >= 5) return random;
  const step = index % 8;
  return 0.1 + 0.2 * (Math.floor(index / 8) % 2 ? 4 - step : step);
}

const listeners = new Set<() => void>();
let preview = false;
let saved = true;
function load(fallback?: Progress) {
  try {
    return progress(JSON.parse(localStorage.getItem(progressKey) ?? '{}'));
  } catch {
    return progress(fallback);
  }
}
let state = load();
export const playStore = {
  get: () => state,
  refresh() {
    // Never replace unsaved changes when the browser blocks storage.
    state = saved ? load(state) : progress(state);
    listeners.forEach((fn) => fn());
  },
  preview: () => preview,
  saved: () => saved,
  listen(fn: () => void) {
    listeners.add(fn);
    return () => {
      listeners.delete(fn);
    };
  },
  setPreview(value: boolean) {
    preview = value;
    listeners.forEach((fn) => fn());
  },
  save(next: Progress) {
    state = next;
    try {
      localStorage.setItem(progressKey, JSON.stringify(next));
      saved = true;
    } catch {
      saved = false;
    }
    listeners.forEach((fn) => fn());
  },
  reset() {
    state = progress(null);
    preview = false;
    saved = true;
    listeners.forEach((fn) => fn());
  },
};

if (typeof window !== 'undefined' && window.addEventListener) {
  window.addEventListener('storage', (event) => {
    if (event.key === progressKey || event.key === null) playStore.refresh();
  });
}

export function remainingTime(seconds: number, elapsed: number, playing: boolean) {
  return playing ? Math.max(0, seconds - Math.max(0, elapsed)) : seconds;
}
export function catchAward(combo: number, gold: boolean) {
  return combo + (gold ? 5 : 0);
}
export function flowAward(chain: number) {
  return chain % 3 === 0 ? 15 : 10;
}
