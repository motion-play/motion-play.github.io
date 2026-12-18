import type { PoseKeypoint } from '../../../types/motionplay';
import type { Simulation } from './state';
import { handRadius, segmentDistance } from '../../../lib/geometry.ts';
export function createTrackingInput(sim: Simulation) {
  const handR = () => {
    const s = sim.SM;
    const sw = s[5]?.s > 0.45 && s[6]?.s > 0.45 ? Math.hypot(s[5].x - s[6].x, s[5].y - s[6].y) : 150;
    return handRadius(sw);
  };

  const trackingReady = () => {
    if (!sim.detOn || performance.now() - sim.poseAt > 500 || !sim.readySince) {
      return false;
    }
    const ok = (i: number) => (sim.SK[i]?.s ?? 0) > 0.45 && (sim.SM[i]?.s ?? 0) > 0.45;
    if (sim.mode === 'dodge') return ok(5) && ok(6);
    if (sim.mode === 'flow') return ok(5) && ok(6) && ok(9) && ok(10);
    return ok(9) || ok(10);
  };

  const near = (ax: number, by: number, r: number) => {
    if (sim.streamOn && sim.mode === 'dodge') {
      const l = sim.SM[5];
      const q = sim.SM[6];
      if (!l || !q || !((sim.SK[5]?.s ?? 0) > 0.45 && (sim.SK[6]?.s ?? 0) > 0.45)) return false;
      return (
        segmentDistance(ax, by, l, q) < r + Math.min(24, Math.hypot(l.x - q.x, l.y - q.y) * 0.12) ||
        ((sim.SK[0]?.s ?? 0) > 0.45 &&
          Boolean(sim.SM[0]) &&
          Math.hypot(sim.SM[0].x - ax, sim.SM[0].y - by) < r)
      );
    }
    if (sim.streamOn) {
      return sim.HP.some((h) => Math.hypot(h.x - ax, h.y - by) < r + handR());
    }
    return Math.hypot(sim.P.x - ax, sim.P.y - by) < r + 22;
  };

  const smoothStep = (dt: number) => {
    if (!sim.SK.length || performance.now() - sim.poseAt > 500) {
      sim.readySince = 0;
      sim.SK.length = 0;
      if (sim.SM.length) {
        sim.SM.length = 0;
        sim.HP.length = 0;
      }
      return;
    }

    for (let i = 0; i < sim.SK.length; i++) {
      const target = sim.SK[i];
      let smooth = sim.SM[i];
      if (!smooth) {
        smooth = sim.SM[i] = { x: target.x, y: target.y, s: 0, v: 0 };
      }
      if (target.s > 0.45) {
        // Coordinates are already filtered once per camera sample.
        smooth.x = target.x;
        smooth.y = target.y;
        smooth.v = Math.min(1, Math.max(0.55, smooth.v + dt * 8));
      } else {
        smooth.v = Math.max(0, smooth.v - dt * 3);
      }
      smooth.s = smooth.v;
    }

    const L = sim.SM[9];
    const R = sim.SM[10];
    const hands = sim.HP;
    hands.length = 0;
    if (L && L.s > 0.3 && (sim.SK[9]?.s ?? 0) > 0.45) hands.push(L);
    if (R && R.s > 0.3 && (sim.SK[10]?.s ?? 0) > 0.45) hands.push(R);

    if (hands.length) {
      const primary = hands.length > 1 && (sim.SK[10]?.s ?? 0) > (sim.SK[9]?.s ?? 0) ? R : hands[0];
      sim.P.tx = primary.x;
      sim.P.ty = primary.y;
      sim.idle = 0;
    }

    if (sim.streamOn && sim.mode === 'dodge' && (sim.SM[5]?.s ?? 0) > 0.45 && (sim.SM[6]?.s ?? 0) > 0.45) {
      sim.idle = 0;
    }
  };

  return { handR, near, trackingReady, smoothStep };
}

// Reuse projected points. Never change the detector's own sample.
export function projectPose(
  sim: Simulation,
  points: PoseKeypoint[],
  vw: number,
  vh: number,
  centerX: number,
  centerY: number,
  gain: number,
) {
  sim.SK.length = points.length;
  for (let i = 0; i < points.length; i++) {
    const p = points[i];
    const out = (sim.SK[i] ??= { x: 0, y: 0, s: 0 });
    out.x = Math.max(0, Math.min(1, 0.5 + (centerX - p.x / vw) * gain)) * sim.W;
    out.y = Math.max(0, Math.min(1, 0.42 + (p.y / vh - centerY) * gain)) * sim.H;
    out.s = p.score || 0;
  }
}
