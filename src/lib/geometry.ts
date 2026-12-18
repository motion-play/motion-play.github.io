import type { PoseKeypoint } from '../types/motionplay';

export interface Point2D {
  x: number;
  y: number;
}

export function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}

export function handRadius(shoulderWidth: number): number {
  return clamp(shoulderWidth * 0.19, 24, 46);
}

export function segmentDistance(px: number, py: number, a: Point2D, b: Point2D): number {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const t = clamp(((px - a.x) * dx + (py - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1);
  return Math.hypot(px - a.x - t * dx, py - a.y - t * dy);
}

export function clampTarget(point: Point2D, width: number, height: number, radius: number): Point2D {
  return {
    x: clamp(point.x, Math.min(radius, width / 2), Math.max(width - radius, width / 2)),
    y: clamp(point.y, Math.min(radius, height / 2), Math.max(height - radius, height / 2)),
  };
}

/**
 * Computes knee flexion angle (degrees) from whichever leg (left [11,13,15]
 * or right [12,14,16]) has clearer joint confidence above threshold.
 */
export function computeBilateralSquatAngle(keypoints: PoseKeypoint[], minConfidence = 0.55): number | null {
  const sides: [number, number, number][] = [
    [11, 13, 15],
    [12, 14, 16],
  ];

  let bestScore = -1;
  let bestTriple: [PoseKeypoint, PoseKeypoint, PoseKeypoint] | null = null;

  for (const [hipIdx, kneeIdx, ankleIdx] of sides) {
    const hip = keypoints[hipIdx];
    const knee = keypoints[kneeIdx];
    const ankle = keypoints[ankleIdx];
    if (!hip || !knee || !ankle) continue;
    const minScore = Math.min(hip.score ?? 0, knee.score ?? 0, ankle.score ?? 0);
    if (minScore >= minConfidence && minScore > bestScore) {
      bestScore = minScore;
      bestTriple = [hip, knee, ankle];
    }
  }

  if (!bestTriple) return null;
  const [hip, knee, ankle] = bestTriple;
  const ux = hip.x - knee.x;
  const uy = hip.y - knee.y;
  const vx = ankle.x - knee.x;
  const vy = ankle.y - knee.y;
  const denom = Math.hypot(ux, uy) * Math.hypot(vx, vy) || 1;
  const cosAngle = clamp((ux * vx + uy * vy) / denom, -1, 1);
  return (Math.acos(cosAngle) * 180) / Math.PI;
}

// Measure loops in shoulder-width units, relative to each shoulder.
// Using both path length and area rejects straight lifts and backtracking.
type Pair = [Point2D, Point2D];
const distance = (a: Point2D, b: Point2D) => Math.hypot(a.x - b.x, a.y - b.y);

function closedLoop(path: Pair[], side: 0 | 1): boolean {
  const start = path[0][side];
  const gap = distance(start, path[path.length - 1][side]);
  let twiceArea = 0;
  let perimeter = gap;
  for (let i = 1; i < path.length; i++) {
    const a = path[i - 1][side], b = path[i][side];
    twiceArea += (a.x - start.x) * (b.y - start.y) - (a.y - start.y) * (b.x - start.x);
    perimeter += distance(a, b);
  }
  return Math.abs(twiceArea) >= 0.12 && gap <= Math.min(0.22, perimeter * 0.06)
    && 2 * Math.PI * Math.abs(twiceArea) >= 0.48 * perimeter ** 2;
}

export class CircleTracker {
  private samples: { hands: Pair; time: number }[] = [];

  reset() {
    this.samples = [];
  }

  update(points: PoseKeypoint[], now: number): boolean {
    const [left, right, lw, rw] = [5, 6, 9, 10].map(i => points[i]);
    if (![left, right, lw, rw].every(p => p && (p.score ?? 0) >= 0.45 &&
        Number.isFinite(p.x) && Number.isFinite(p.y)) || distance(left, right) < 20) {
      this.reset();
      return false;
    }
    const width = distance(left, right);
    const hands = [lw, rw].map((p, i) => ({
      x: (p.x - points[i + 5].x) / width,
      y: (p.y - points[i + 5].y) / width,
    })) as Pair;
    const last = this.samples[this.samples.length - 1];
    if (last && (now - last.time > 500 || now <= last.time)) this.reset();
    else if (last && now - last.time < 40) return false;
    this.samples.push({ hands, time: now });
    while (now - this.samples[0].time > 8000) this.samples.shift();
    // Search backwards so a lead-in movement doesn't invalidate the first loop.
    for (let i = this.samples.length - 9; i >= 0; i--) {
      const start = this.samples[i];
      if (now - start.time < 650 || distance(start.hands[0], hands[0]) > 0.22 ||
          distance(start.hands[1], hands[1]) > 0.22) continue;
      const path = this.samples.slice(i).map(s => s.hands);
      if (closedLoop(path, 0) && closedLoop(path, 1)) {
        this.samples = [{ hands, time: now }];
        return true;
      }
    }
    return false;
  }
}

// Require a stable standing baseline, sustained bend and return on the same leg.
export class SquatTracker {
  private side = 0;
  private standing = 0;
  private start = -1;
  private depth = -1;
  private bent = false;
  private returned = -1;
  private last = -1;

  reset() {
    this.side = this.standing = 0;
    this.last = this.start = this.depth = this.returned = -1;
    this.bent = false;
  }

  update(points: PoseKeypoint[], now: number) {
    if (now - this.last > 500 || now <= this.last) this.reset();
    this.last = now;
    const quality = (i:number) => Math.min(...[i,i+2,i+4].map(j=>points[j]?.score ?? 0));
    const side = this.side || (quality(11)>=quality(12) ? 11 : 12);
    const leg = points.map((p,i)=>i%2===side%2 ? p : {...p,score:0});
    const angle = computeBilateralSquatAngle(leg);
    if (angle === null || [side,side+2].some(i =>
      Math.hypot(points[i].x-points[i+2].x,points[i].y-points[i+2].y)<12)) {
      this.reset();
      return false;
    }
    if (!this.standing) {
      if (angle < 155) { this.reset(); return false; }
      this.side = side;
      if (this.start < 0) this.start = now;
      if (now-this.start >= 150) this.standing = angle;
      return false;
    }
    if (angle <= Math.min(118,this.standing-45)) {
      if (this.depth < 0) this.depth = now;
      if (now-this.depth >= 120) this.bent = true;
    } else if (!this.bent) this.depth = -1;

    if (!this.bent || angle < Math.max(150,this.standing-15)) {
      this.returned = -1;
      return false;
    }
    if (this.returned < 0) this.returned = now;
    if (now-this.returned < 120 || now-this.depth < 450) return false;
    this.reset();
    this.side = side;
    this.standing = angle;
    this.last = now;
    return true;
  }
}
