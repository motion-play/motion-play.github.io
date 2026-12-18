import type { GameTools } from './state';
import { gameGreen } from './drawing';
import { pace, playStore, reachPoints } from '../../../lib/playProgress';
export function updateReach({ ctx, sim, near, addPoints, burst }: GameTools, dt: number, playable: boolean) {
  if (sim.mode === 'reach' && (playable || sim.targetRing)) {
    if (!sim.targetRing || (playable && sim.targetRing.l <= 0)) {
      if (sim.targetRing) addPoints(-sim.score);
      const duration = 2.4 / pace(sim.score, playStore.get().gentle);
      sim.targetRing = {
        x: sim.W * (0.15 + Math.random() * 0.7),
        y: sim.H * (0.2 + Math.random() * 0.6),
        l: duration,
        duration,
      };
    }
    if (playable) sim.targetRing.l -= dt;
    const rr = 14 + Math.max(0, sim.targetRing.l / sim.targetRing.duration) * 72;
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.arc(sim.targetRing.x, sim.targetRing.y, rr, 0, 6.283);
    ctx.stroke();
    ctx.fillStyle = gameGreen(sim);
    ctx.beginPath();
    ctx.arc(sim.targetRing.x, sim.targetRing.y, 10, 0, 6.283);
    ctx.fill();
    if (playable && sim.targetRing.l > 0 && near(sim.targetRing.x, sim.targetRing.y, rr + 10)) {
      const ring = sim.targetRing;
      const dist = Math.min(
        ...(sim.streamOn ? sim.HP : [sim.P]).map((h) => Math.hypot(h.x - ring.x, h.y - ring.y)),
      );
      const award = reachPoints(ring.duration - ring.l, dist, rr);
      addPoints(award);
      burst(ring.x, ring.y, gameGreen(sim), award);
      sim.targetRing = null;
    }
  }
}
