import type { GameMode, PoseKeypoint as Point } from '../types/motionplay';

export type Profile = GameMode | 'avatar' | number;
export const staleMs = 500;
const clamp = (x: number, lo: number, hi: number) => Math.min(hi, Math.max(lo, x));
const dist = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);
const valid = (p?: Point) => (p?.score ?? 0) > 0.45;

export class FramePacer {
  private cost = 20;
  // Inference already runs serially. Allow a small rendering margin only
  // when the detector consistently takes longer than a camera frame.
  get interval() {
    return clamp(this.cost + Math.min(5, this.cost * 0.05), 32, 165);
  }
  record(ms: number) {
    this.cost += 0.2 * (clamp(ms, 1, 250) - this.cost);
  }
}

export interface Tracking {
  ready: boolean;
  message: string;
  points: Point[];
  gain: number;
  centerX: number;
  centerY: number;
}

export class PoseTracker {
  private prev: Point[] = [];
  private last = -Infinity;
  private strongAt: number[] = [];
  private lastValidFrame = -Infinity;
  private profile?: Profile;
  private dimensions = '';
  private since = -1;
  private count = 0;
  private centerX = 0.5;
  private centerY = 0.42;
  private reach = 0.28;
  private calibrated = false;
  private closeSince = -1;
  private lastGood = -Infinity;

  update(raw: Point[], w: number, h: number, now: number, profile: Profile): Tracking {
    const game = typeof profile === 'string' && profile !== 'avatar';
    const dt = now - this.last;
    const dimensions = w + 'x' + h;
    if (profile !== this.profile || dimensions !== this.dimensions || dt > staleMs || dt <= 0) {
      this.prev = [];
      this.strongAt = [];
      this.lastValidFrame = -Infinity;
      this.since = -1;
      if (!game || profile !== this.profile || dimensions !== this.dimensions || dt <= 0)
        this.calibrated = false;
      this.closeSince = -1;
      this.profile = profile;
      this.dimensions = dimensions;
    }
    this.last = now;
    const points = raw.map((p, i) => {
      if (!(p.x >= 0 && p.y >= 0 && p.x <= w && p.y <= h && Number.isFinite(p.score))) {
        return { x: 0, y: 0, score: 0 };
      }
      const old = this.prev[i];
      // A borderline sample can continue a recently confident, nearby joint.
      // Never carry over missing joints, large jumps or a gesture-level score.
      const threshold = profile === 5 && i >= 11 ? 0.55 : 0.45;
      const score = p.score ?? 0;
      if (score > threshold) this.strongAt[i] = now;
      else if (
        score >= threshold - 0.1 &&
        valid(old) &&
        now - (this.strongAt[i] ?? -Infinity) <= 105 &&
        dist(old, p) < Math.min(w, h) * 0.065
      ) {
        p = { ...p, score: threshold + 0.001 };
      }
      if (!valid(old) || !valid(p)) return p;
      // Smooth small fluctuations. A fast reach passes through almost unchanged.
      const speed = dist(old, p) / ((Math.min(w, h) * Math.max(dt, 1)) / 1000);
      const alpha = 1 - Math.exp((-dt / 1000) * (11 + Math.min(125, speed * 105)));
      return { ...p, x: old.x + alpha * (p.x - old.x), y: old.y + alpha * (p.y - old.y) };
    });
    this.prev = points;
    const ok = (i: number) => valid(points[i]);
    const all = (...ids: number[]) => ids.every(ok);
    const body = all(5, 6);
    const sw = body ? dist(points[5], points[6]) : 0;
    const x = body ? (points[5].x + points[6].x) / (2 * w) : 0.5;
    const y = body ? (points[5].y + points[6].y) / (2 * h) : 0.42;
    const leg = (i: number) => [i, i + 2, i + 4].every((j) => (points[j]?.score ?? 0) >= 0.55);
    const result = (ready: boolean, message: string): Tracking => ({
      points,
      ready,
      message,
      centerX: this.centerX,
      centerY: this.centerY,
      gain: clamp(0.31 / this.reach, 0.85, 1.8),
    });
    const pause = (message: string) => {
      this.closeSince = -1;
      // Pause immediately, but keep calibration samples across a brief gap.
      if (now - this.lastValidFrame > 115 || !points.some(valid)) this.since = -1;
      if (!game && now - this.lastGood > 1500) this.calibrated = false;
      return result(false, message);
    };
    if (!points.some(valid)) return pause('Step into the camera view');
    if (profile === 5) {
      if (!leg(11) && !leg(12)) return pause('Show hip, knee and ankle on one side');
    } else {
      const handGame = profile === 'catch' || profile === 'reach';
      if (!body && !(handGame && this.calibrated)) return pause('Bring both shoulders into view');
      // Distance constrains initial calibration only. During play the player
      // can lean or turn without losing control while key joints remain visible.
      if (game && !this.calibrated && sw / w > 0.48) return pause('Step back a little');
      if (game && !this.calibrated && sw / w < 0.075) return pause('Move closer or face the camera');
      if (game && !this.calibrated && Math.abs(x - 0.5) > 0.2) return pause('Centre yourself in the preview');
      if (game && !this.calibrated && (y < 0.14 || y > 0.72))
        return pause('Tilt the camera to centre your upper body');
      if ((profile === 'flow' || profile === 7) && !all(9, 10)) return pause('Bring both hands into view');
      if ((profile === 'catch' || profile === 'reach') && !ok(9) && !ok(10))
        return pause('Show at least one hand');
      if (profile === 'avatar') {
        // After setup, keep visible limbs live if one extremity drops out.
        const missing = [0, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16].filter((i) => !ok(i));
        if (!all(11, 12) || missing.length > (this.calibrated ? 1 : 0))
          return pause('Step back until your whole body is visible');
      }
      if (typeof profile === 'number' && profile !== 7 && !all(11, 12))
        return pause('Bring your hips into view');
      if (profile === 6 && !all(15, 16)) return pause('Step back until both ankles are visible');
    }
    if (
      game &&
      !this.calibrated &&
      this.since >= 0 &&
      Math.hypot(x - this.centerX, y - this.centerY) > 0.06
    ) {
      this.since = -1;
      return pause('Hold your shoulders steady for a moment');
    }
    if (now - this.lastValidFrame > Math.max(230, dt + 1)) this.since = -1;
    this.lastValidFrame = now;
    this.lastGood = now;
    if (this.since < 0) {
      this.since = now;
      this.count = 0;
    }
    this.count++;
    if (game && !this.calibrated) {
      // Estimate projected reach from upper-body proportions in the video.
      const lengths = [5, 6]
        .filter((i) => all(i + 2, i + 4))
        .map((i) => dist(points[i], points[i + 2]) + dist(points[i + 2], points[i + 4]));
      const arm = lengths.length ? Math.max(...lengths) : 1.6 * sw;
      const torso = all(11, 12) ? Math.abs((points[11].y + points[12].y) / 2 - y * h) : 1.35 * sw;
      const extent = (0.45 * sw + 0.4 * clamp(arm, sw, 2.3 * sw) + 0.2 * clamp(torso, sw, 2 * sw)) / w;
      this.reach += (extent - this.reach) / this.count;
      this.centerX += (x - this.centerX) / this.count;
      this.centerY += (y - this.centerY) / this.count;
    }
    if (!(game && this.calibrated) && (this.count < 4 || now - this.since < (this.calibrated ? 100 : 350))) {
      return result(false, this.calibrated ? 'Reacquiring movement…' : 'Hold steady to calibrate…');
    }
    this.calibrated = true;
    if (game) {
      // Ignore quick reaches. Show one short tip per sustained close approach.
      if (sw / w > 0.48 && this.closeSince < 0) this.closeSince = now;
      if (sw / w < 0.43) this.closeSince = -1;
      const duration = now - this.closeSince;
      if (this.closeSince >= 0 && duration >= 800 && duration < 3300)
        return result(true, 'Tip · Step back a little for more room');
    }
    return result(true, 'Tracking ready');
  }
}

// Bridge brief camera gaps visually. Only live samples may affect the score.
export function playContinuity(now: number, lastLive: number, live: boolean) {
  const age = now - lastLive;
  const scoring = live && age >= 0 && age <= staleMs;
  const glide = !scoring && lastLive > 0 && age >= 0 && age < 300;
  return { scoring, glide, speed: scoring ? 1 : glide ? (1 - age / 300) ** 2 : 0 };
}

// A moving media clock alone cannot prove a new camera frame arrived.
export function freshFrame(presented: number, sampled: number, time: number, lastTime: number) {
  return presented >= 0 ? presented !== sampled : time !== lastTime;
}
