import type { GameMode, ResolvedTheme } from '../../../types/motionplay';
import type { GameMusic, Tune } from '../../../lib/gameMusic';

export function createSimulation(
  initialMode: GameMode,
  best: number,
  holdIntro: boolean,
  melody: Tune,
  resolvedTheme: ResolvedTheme,
  reduce: boolean,
) {
  return {
    W: 1200,
    H: 760,
    mode: initialMode,
    score: 0,
    best: best,
    items: [] as {
      rhythm?: { note: number; due: number; travel: number; missed: boolean };
      gold: boolean;
      k: number;
      vr: number;
      x: number;
      y: number;
      s: number;
      v: number;
      a?: number;
    }[],
    trail: [] as { x: number; y: number }[],
    fx: [] as {
      x: number;
      y: number;
      l: number;
      vx: number;
      vy: number;
      c: string;
      t?: string;
      rg?: number;
    }[],
    targetRing: null as { duration: number; x: number; y: number; l: number } | null,
    P: { x: 800, y: 300, tx: 800, ty: 300 },
    manual: false,
    idle: 9,
    hold: holdIntro,
    paused: false,
    shk: 0,
    flash: 0,
    spawn: 0,
    combo: 0,
    lastCatchTime: -9999,
    announcedNewBest: false,
    lines: Array.from({ length: 18 }, () => ({
      x: Math.random() * 2000,
      y: Math.random() * 900,
      h: 40 + Math.random() * 120,
      v: 120 + Math.random() * 260,
    })),
    SK: [] as { x: number; y: number; s: number }[],
    SM: [] as { x: number; y: number; s: number; v: number }[],
    HP: [] as { x: number; y: number; s: number; v: number }[],
    poseAt: 0,
    lastLive: 0,
    playMs: 0,
    skipElapsed: false,
    panelOpen: false,
    spawned: 0,
    beatIndex: 0,
    beatGentle: false,
    chain: 0,
    moves: 0,
    xp: 0,
    peak: 0,
    timeLeft: 0,
    readySince: 0,
    streamOn: false,
    pending: false,
    detOn: false,
    flow: { i: 0, h: 0, t: 0 },
    vis: true,
    soundOn: false,
    ac: null as AudioContext | null,
    music: null as GameMusic | null,
    melody: melody,
    theme: resolvedTheme,
    reduce,
    handLogo: null as HTMLImageElement | null,
  };
}
export type Simulation = ReturnType<typeof createSimulation>;

export interface GameTools {
  ctx: CanvasRenderingContext2D;
  sim: Simulation;
  mobile: boolean;
  near(x: number, y: number, radius: number): boolean;
  addPoints(delta: number, gold?: boolean): void;
  burst(x: number, y: number, colour: string, points?: number): void;
}
