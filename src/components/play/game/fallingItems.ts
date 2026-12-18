import { christmasSelected, drawOrnament } from './christmas';
import type { GameTools } from './state';
import { gameGreen } from './drawing';
import type { createDrawing } from './drawing';
import { pace, playStore, dodgeLane, catchAward } from '../../../lib/playProgress';
import { dodgeBeat } from '../../../lib/gameMusic';
// Rescale the whole queue at the same play-clock instant. Changing only
// new arrivals can send a faster note past the preceding slower one.
export function syncDodgePace(sim: GameTools['sim']) {
  const gentle = playStore.get().gentle;
  if (gentle === sim.beatGentle) return;
  if (sim.beatIndex > 0) {
    const scale = gentle ? 1 / 0.74 : 0.74;
    const now = sim.playMs / 1000;
    sim.spawn *= scale;
    for (const item of sim.items) {
      if (!item.rhythm) continue;
      item.rhythm.due = now + (item.rhythm.due - now) * scale;
      item.rhythm.travel *= scale;
    }
  }
  sim.beatGentle = gentle;
}

// Catch and Dodge share the same spawn and collision pass.
export function updateFallingItems(
  { ctx, sim, mobile, near, addPoints, burst }: GameTools,
  drawItemIcon: ReturnType<typeof createDrawing>['drawItemIcon'],
  dt: number,
  playable: boolean,
  glide: boolean,
  glideSpeed: number,
) {
  if (sim.spawn <= 0 && sim.mode !== 'reach' && sim.mode !== 'flow' && playable) {
    const speed = pace(sim.score, playStore.get().gentle);
    const rhythm = sim.mode === 'dodge' ? dodgeBeat(sim.melody, sim.beatIndex, playStore.get().gentle) : null;
    const onset = sim.playMs / 1000 + sim.spawn;
    if (rhythm) {
      // Retain fractional frame time so the tempo doesn't drift.
      sim.spawn += rhythm.interval;
      sim.beatIndex++;
    } else sim.spawn = (sim.mode === 'dodge' ? 0.51 : 0.62) / speed;
    const index = sim.spawned++;
    const golden = sim.mode === 'catch' && index % 10 === 6;
    const s = mobile ? 20 + Math.random() * 19 : 26 + Math.random() * 34;
    sim.items.push({
      rhythm: rhythm ? {
        note: rhythm.note, due: onset + rhythm.travel, travel: rhythm.travel, missed: false,
      } : undefined,
      gold: golden,
      k: (Math.random() * 6) | 0,
      vr: (Math.random() - 0.5) * 1,
      x:
        (sim.mode === 'dodge' ? dodgeLane(index, sim.score, Math.random()) : Math.random()) *
        Math.max(1, sim.W - 1.5 * s),
      y: rhythm ? -0.9 * s : -70,
      s,
      v: rhythm ? sim.H / rhythm.travel :
        ((sim.mode === 'dodge' ? 220 : 160) + Math.random() * 100) *
        speed *
        (mobile ? Math.min(1, sim.H / 600) : 1),
    });
  }

  const drawGear: typeof drawItemIcon = christmasSelected(sim.melody)
    ? (kind, x, y, r, colour, angle) => drawOrnament(ctx, kind, x, y, r, colour, angle)
    : drawItemIcon;
  for (let i = sim.items.length - 1; i >= 0; i--) {
    const item = sim.items[i];
    const beat = item.rhythm;
    const remaining = beat ? beat.due - sim.playMs / 1000 : 0;
    const due = beat && playable && remaining <= 1e-7;
    if (beat) {
      // Check the last stretch of the fall before awarding a successful dodge.
      if (beat.missed && !due) continue;
      item.y = sim.H * (1 - Math.max(0, remaining) / beat.travel) - item.s * 0.9;
    } else if (playable) item.y += item.v * dt;
    else if (glide && item.y < sim.H - item.s * 2) {
      item.y = Math.min(sim.H - item.s * 2, item.y + item.v * dt * glideSpeed);
    }
    const cx = item.x + item.s * 0.75;
    const cy = item.y + item.s * 0.9;
    const radius = item.s * (sim.mode === 'dodge' ? 0.68 : 0.8);
    let hit = playable && !beat?.missed && near(cx, cy, radius);
    // Sample the travelled path on slow frames so small gear cannot skip a hand.
    if (beat && playable && !beat.missed && !hit) {
      const distance = Math.min(cy, sim.H * Math.max(0, dt + Math.min(0, remaining)) / beat.travel);
      for (let offset = radius; offset < distance && !hit; offset += radius)
        hit = near(cx, cy - offset, radius);
    }

    if (sim.mode === 'catch' && hit) {
      sim.combo = sim.playMs - sim.lastCatchTime < 1300 ? Math.min(sim.combo + 1, 5) : 1;
      sim.lastCatchTime = sim.playMs;
      const award = catchAward(sim.combo, item.gold);
      addPoints(award, item.gold);
      burst(cx, cy, gameGreen(sim), award);
      sim.items.splice(i, 1);
      continue;
    }

    if (sim.mode === 'dodge' && hit) {
      addPoints(-1);
      if (!sim.reduce) {
        sim.flash = 1;
        sim.shk = 0.2;
      }
      burst(cx, cy, '#1677FF');
      if (!beat) {
        if (sim.soundOn) sim.music?.dodgeNote('basic', 72, true);
        sim.items.splice(i, 1);
        continue;
      }
      beat.missed = true;
      if (!due) continue;
    }

    if (beat && due) {
      if (!beat.missed) addPoints(1);
      if (sim.soundOn) sim.music?.dodgeNote(sim.melody, beat.note, beat.missed);
      sim.items.splice(i, 1);
      continue;
    }

    if (playable && item.y > sim.H + 80) {
      if (sim.mode === 'dodge') addPoints(1);
      else sim.music?.miss();
      sim.items.splice(i, 1);
      continue;
    }

    const k = Math.min(1, (item.a = (item.a || 0) + dt) * 6);
    if (item.gold) {
      ctx.strokeStyle = '#ffcc33';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, item.s, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#ffcc33';
      ctx.textAlign = 'center';
      ctx.font = 'bold 17px Sora,sans-serif';
      ctx.fillText('+5', cx, cy - item.s - 6);
    }
    drawGear(
      item.k,
      sim.reduce ? cx : cx + Math.sin(item.a * 3 + item.s) * 4,
      cy,
      item.s * 0.85 * k,
      item.gold ? '#ffcb32' : sim.mode === 'catch' ? gameGreen(sim) : '#1677FF',
      sim.reduce ? 0 : item.a * item.vr,
    );
  }
}
