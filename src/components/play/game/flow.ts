import type { GameTools } from './state';
import { gameGreen } from './drawing';
import { clampTarget } from '../../../lib/geometry';
import { flowAward, playStore } from '../../../lib/playProgress';
interface FlowPose {
  name: string;
  desc: string;
  targets: (m: { x: number; y: number; w: number }) => {
    L: { x: number; y: number };
    R: { x: number; y: number };
  };
}

// Screen-mirrored targets: L sits on screen-left (m.x - ...), R sits on screen-right (m.x + ...)
const FLOW_POSES: FlowPose[] = [
  {
    name: 'Reach up',
    desc: 'Both hands high above your head',
    targets: (m) => ({
      L: { x: m.x - m.w * 0.4, y: m.y - m.w * 1.3 },
      R: { x: m.x + m.w * 0.4, y: m.y - m.w * 1.3 },
    }),
  },
  {
    name: 'Open wide',
    desc: 'Arms stretched out to each side',
    targets: (m) => ({
      L: { x: m.x - m.w * 1.5, y: m.y },
      R: { x: m.x + m.w * 1.5, y: m.y },
    }),
  },
  {
    name: 'Heart centre',
    desc: 'Palms together at your chest',
    targets: (m) => ({
      L: { x: m.x, y: m.y + m.w * 0.5 },
      R: { x: m.x, y: m.y + m.w * 0.5 },
    }),
  },
  {
    name: 'Side stretch left',
    desc: 'Left hand up and over, right hand low',
    targets: (m) => ({
      L: { x: m.x - m.w * 0.5, y: m.y - m.w * 1.2 },
      R: { x: m.x + m.w * 0.7, y: m.y + m.w * 1.1 },
    }),
  },
  {
    name: 'Side stretch right',
    desc: 'Right hand up and over, left hand low',
    targets: (m) => ({
      L: { x: m.x - m.w * 0.7, y: m.y + m.w * 1.1 },
      R: { x: m.x + m.w * 0.5, y: m.y - m.w * 1.2 },
    }),
  },
];

export function createFlow({ ctx, sim, mobile, addPoints, burst }: GameTools) {
  const flowNext = () => {
    sim.flow.i = (sim.flow.i + 1) % Math.min(FLOW_POSES.length, 3 + Math.floor(sim.moves / 3));
    sim.flow.h = 0;
    sim.flow.t = 0;
  };

  const flowTick = (dt: number) => {
    if (sim.mode !== 'flow' || sim.hold) return;
    const s = sim.SM;
    ctx.save();
    ctx.textAlign = 'center';
    ctx.fillStyle = !sim.streamOn && sim.theme === 'light' ? '#202520' : '#fff';
    ctx.font = '400 17px Sora,sans-serif';

    if (!s.length) {
      if (mobile) {
        ctx.restore();
        return;
      }
      ctx.fillText(
        sim.streamOn
          ? 'Loading body tracking. Step back so your upper body is in view.'
          : 'Turn on your camera to play Flow.',
        sim.W / 2,
        sim.H * 0.45,
      );
      ctx.restore();
      return;
    }

    const ok = (i: number) => Boolean(s[i] && s[i].s > 0.3);
    if (!(ok(5) && ok(6))) {
      ctx.fillText('Step back so your shoulders are in view.', sim.W / 2, sim.H * 0.45);
      ctx.restore();
      return;
    }

    const sw = Math.max(70, Math.hypot(s[5].x - s[6].x, s[5].y - s[6].y));
    const m = { x: (s[5].x + s[6].x) / 2, y: (s[5].y + s[6].y) / 2, w: sw };
    const pose = FLOW_POSES[sim.flow.i];
    const rawTg = pose.targets(m);
    const r = Math.min(sw * 0.5, sim.W * 0.18, sim.H * 0.18);
    const tg = {
      L: clampTarget(rawTg.L, sim.W, sim.H, r),
      R: clampTarget(rawTg.R, sim.W, sim.H, r),
    };

    // Fixed Flow mirroring: mirrored screen-left wrist s[9] matches tg.L; screen-right s[10] matches tg.R
    const okL = ok(9) && Math.hypot(s[9].x - tg.L.x, s[9].y - tg.L.y) < r;
    const okR = ok(10) && Math.hypot(s[10].x - tg.R.x, s[10].y - tg.R.y) < r;

    sim.flow.t += dt;
    sim.flow.h =
      okL && okR
        ? Math.min(1, sim.flow.h + dt / (playStore.get().gentle ? 1.15 : 1.5))
        : Math.max(0, sim.flow.h - dt);

    ctx.strokeStyle = 'rgba(255,255,255,0.12)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(m.x, m.y - sw * 0.2, sw * 2.2 + Math.sin(performance.now() / 1900) * sw * 0.2, 0, 6.283);
    ctx.stroke();

    ctx.lineWidth = 4;
    ctx.setLineDash([6, 8]);
    (
      [
        [tg.L, okL],
        [tg.R, okR],
      ] as const
    ).forEach(([targetPt, matched]) => {
      ctx.strokeStyle = matched ? gameGreen(sim) : !sim.streamOn && sim.theme === 'light' ? '#202520' : '#fff';
      ctx.fillStyle = matched ? gameGreen(sim) + '40' : 'rgba(255,255,255,0.06)';
      ctx.beginPath();
      ctx.arc(targetPt.x, targetPt.y, r * 0.7, 0, 6.283);
      ctx.fill();
      ctx.stroke();
    });
    ctx.setLineDash([]);

    ctx.fillStyle = !sim.streamOn && sim.theme === 'light' ? '#202520' : '#fff';
    ctx.font = '400 44px Anton,sans-serif';
    if (mobile) ctx.font = '400 26px Anton,sans-serif';
    const ty = sim.H - (mobile ? 60 : sim.W < 600 ? 280 : 200);
    ctx.fillText(pose.name.toUpperCase(), sim.W / 2, ty);
    ctx.fillStyle = !sim.streamOn && sim.theme === 'light' ? '#526052' : '#cfcfcf';
    ctx.font = '400 15px Sora,sans-serif';
    ctx.fillText(sim.flow.h > 0 ? 'Hold it steady. Breathe.' : pose.desc, sim.W / 2, ty + 26, sim.W - 20);

    ctx.fillStyle = !sim.streamOn && sim.theme === 'light' ? '#d6dfd3' : '#222';
    ctx.fillRect(sim.W / 2 - 110, ty + 40, 220, 5);
    ctx.fillStyle = gameGreen(sim);
    ctx.fillRect(sim.W / 2 - 110, ty + 40, 220 * sim.flow.h, 5);
    ctx.restore();

    if (sim.flow.h >= 1) {
      sim.chain++;
      const award = flowAward(sim.chain);
      addPoints(award);
      burst(sim.W / 2, sim.H * 0.58, gameGreen(sim), award);
      flowNext();
    } else if (sim.flow.t > (playStore.get().gentle ? 20 : 14)) {
      sim.chain = 0;
      sim.music?.miss();
      flowNext();
    }
  };

  return flowTick;
}
