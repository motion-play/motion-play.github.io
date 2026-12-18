import { christmasSelected, drawChristmas } from './christmas';
import type { Simulation } from './state';
import type { GameMode } from '../../../types/motionplay';
import { canvasScale } from '../../../lib/mobile';
import { writeBestScore } from '../../../lib/storage';
import { playContinuity } from '../../../lib/tracking';
import { createDrawing, gameGreen } from './drawing';
import { createTrackingInput } from './trackingInput';
import { createFlow } from './flow';
import { updateReach } from './reach';
import { syncDodgePace, updateFallingItems } from './fallingItems';
import { earn, level, playStore, remainingTime } from '../../../lib/playProgress';

interface GameEvents {
  setPaused(value: boolean): void;
  setSummary(value: boolean): void;
  setCopyHidden(value: boolean): void;
  setSeconds(value: number | null): void;
  setScore(value: number): void;
  setBest(value: number): void;
  recordGameScore(mode: GameMode, score: number): void;
}
export function startLoop(
  canvas: HTMLCanvasElement,
  sim: Simulation,
  mobile: boolean,
  { setPaused, setSummary, setCopyHidden, setSeconds, setScore, setBest, recordGameScore }: GameEvents,
) {
  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  let renderingCamera = false;
  const resize = () => {
    const oldW = sim.W;
    const oldH = sim.H;
    renderingCamera = sim.streamOn;
    const nextW = canvas.clientWidth;
    const nextH = canvas.clientHeight;
    if (!nextW || !nextH) return;

    const dpr = canvasScale(nextW, nextH, window.devicePixelRatio, mobile, renderingCamera);
    canvas.width = nextW * dpr;
    canvas.height = nextH * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

    if (oldW && oldH) {
      const sx = nextW / oldW;
      const sy = nextH / oldH;
      [sim.P, ...sim.items, ...sim.trail, ...sim.fx, ...sim.SM, ...sim.SK].forEach((o) => {
        o.x *= sx;
        o.y *= sy;
      });
      sim.P.tx *= sx;
      sim.P.ty *= sy;
      if (sim.targetRing) {
        sim.targetRing.x *= sx;
        sim.targetRing.y *= sy;
      }
      // Keep readySince, SK, HP, and flow.h intact on resize!
    } else {
      sim.P.x = sim.P.tx = nextW * 0.7;
      sim.P.y = sim.P.ty = nextH * 0.4;
    }

    sim.W = nextW;
    sim.H = nextH;
  };

  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const burst = (px: number, py: number, col: string, n?: number) => {
    sim.fx.push({ x: px, y: py, l: 0.5, rg: 1, vx: 0, vy: 0, c: col });
    if (col === gameGreen(sim)) {
      sim.fx.push({ x: px, y: py - 10, l: 1, t: `+${n || 1}`, vx: 0, vy: -70, c: gameGreen(sim) });
    }
    const count = sim.reduce ? 0 : mobile ? 3 : 10;
    for (let i = 0; i < count; i++) {
      const a = Math.random() * 6.283;
      const speed = 80 + Math.random() * 160;
      sim.fx.push({ x: px, y: py, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, l: 1, c: col });
    }
  };

  const addPoints = (delta: number, gold = false) => {
    const was = sim.best;
    let celebrate = false;
    sim.score = Math.max(0, sim.score + delta);
    if (delta < 0) sim.announcedNewBest = false;
    if (sim.score > sim.best) {
      sim.best = writeBestScore(sim.mode, sim.score);
      setBest(sim.best);
      if (sim.score === sim.best && was > 2 && !sim.announcedNewBest) {
        celebrate = true;
        sim.announcedNewBest = true;
        sim.fx.push({
          x: sim.P.x,
          y: sim.P.y - 44,
          l: 1.4,
          t: 'NEW BEST',
          vx: 0,
          vy: -50,
          c: gameGreen(sim),
        });
      }
    }
    setScore(sim.score);
    if (delta > 0) {
      sim.moves++;
      sim.peak = Math.max(sim.peak, sim.score);
      const old = playStore.get();
      const next = earn(old, sim.mode, gold);
      sim.xp += next.xp - old.xp;
      playStore.save(next);
      if (level(next.xp) > level(old.xp)) {
        const label = 'Level ' + level(next.xp);
        sim.fx.push({ x: sim.W / 2, y: sim.H * 0.38, l: 2.8, t: label, vx: 0, vy: -12, c: gameGreen(sim) });
      }
      recordGameScore(sim.mode, sim.score);
      if (sim.soundOn && (sim.mode !== 'dodge' || sim.melody === 'basic')) sim.music?.hit(sim.mode, sim.melody, celebrate);
    } else {
      sim.music?.miss();
    }
  };

  const { handR, near, trackingReady, smoothStep } = createTrackingInput(sim);
  const { para, drawSprite, drawItemIcon } = createDrawing(ctx, sim, handR);
  const tools = { ctx, sim, mobile, near, addPoints, burst };
  const flowTick = createFlow(tools);

  let lastFrameTime = performance.now();
  let rafId = 0;
  let lastHiddenCopy = false;

  const loop = (t: number) => {
    if (!sim.vis || document.hidden) {
      lastFrameTime = t;
      rafId = requestAnimationFrame(loop);
      return;
    }

    if (mobile && t - lastFrameTime < (sim.paused || (!sim.manual && !sim.streamOn) ? 49 : 15.5)) {
      rafId = requestAnimationFrame(loop);
      return;
    }
    const elapsedSeconds = sim.skipElapsed ? 0 : Math.max(0, (t - lastFrameTime) / 1000);
    sim.skipElapsed = false;
    const rhythm = sim.mode === 'dodge' && sim.melody !== 'basic';
    const dt = Math.min(elapsedSeconds, 0.05);
    // Sustain musical tempo down to 10 fps without fast-forwarding after a stall.
    const playStep = rhythm ? Math.min(elapsedSeconds, 0.1) : dt;
    lastFrameTime = t;
    if (renderingCamera !== sim.streamOn) resize();
    if (!sim.paused && !sim.panelOpen) sim.idle += dt;
    if (!sim.paused && !sim.panelOpen) smoothStep(dt);

    const enabled = !sim.panelOpen && !sim.paused && !sim.hold && !sim.pending;
    const continuity = playContinuity(performance.now(), sim.lastLive, trackingReady());
    const playable =
      enabled && (sim.mode !== 'flow' || sim.streamOn) && (sim.streamOn ? continuity.scoring : sim.manual);
    const glide = enabled && sim.streamOn && continuity.glide;

    const shouldHideCopy = sim.idle < 0.4 || sim.hold || sim.mode === 'flow';
    if (sim.idle < 0.4) {
      if (!lastHiddenCopy) {
        lastHiddenCopy = true;
        setCopyHidden(true);
      }
    } else if (sim.idle > 6 || sim.hold || sim.mode === 'flow') {
      const nextHidden = (mobile && sim.manual) || sim.hold || sim.mode === 'flow';
      if (lastHiddenCopy !== nextHidden) {
        lastHiddenCopy = nextHidden;
        setCopyHidden(nextHidden);
      }
    } else if (shouldHideCopy && !lastHiddenCopy) {
      lastHiddenCopy = true;
      setCopyHidden(true);
    }

    if (!sim.reduce && sim.idle > 3 && !sim.streamOn && !sim.manual) {
      sim.P.tx = sim.W * (0.5 + 0.3 * Math.sin(t / 900));
      sim.P.ty = sim.H * (0.45 + 0.25 * Math.sin(t / 650 + 1));
    }

    if (!sim.paused && !sim.panelOpen) {
      sim.P.x += (sim.P.tx - sim.P.x) * Math.min(1, dt * 12);
      sim.P.y += (sim.P.ty - sim.P.y) * Math.min(1, dt * 12);
    }

    ctx.clearRect(0, 0, sim.W, sim.H);

    // The studio already supplies its own perspective grid.
    if (!sim.streamOn) {
      ctx.save();
      ctx.strokeStyle = sim.theme === 'light' ? 'rgba(23, 28, 23, 0.045)' : 'rgba(142, 240, 18, 0.05)';
      ctx.lineWidth = 1;
      const step = 64;
      ctx.beginPath();
      for (let gx = (sim.W % step) * 0.5; gx < sim.W; gx += step) {
        ctx.moveTo(gx, 0);
        ctx.lineTo(gx, sim.H);
      }
      for (let gy = (sim.H % step) * 0.5; gy < sim.H; gy += step) {
        ctx.moveTo(0, gy);
        ctx.lineTo(sim.W, gy);
      }
      ctx.stroke();
      ctx.restore();
    }
    if (sim.reduce) sim.flash = sim.shk = 0;
    if (sim.flash > 0) {
      sim.flash = Math.max(0, sim.flash - dt);
      ctx.fillStyle = `rgba(255,255,255,${sim.flash * 0.12})`;
      ctx.fillRect(0, 0, sim.W, sim.H);
    }

    ctx.save();
    if (sim.shk > 0) {
      sim.shk -= dt;
      if (!sim.reduce) {
        ctx.translate((Math.random() - 0.5) * sim.shk * 30, (Math.random() - 0.5) * sim.shk * 30);
      }
    }

    if (christmasSelected(sim.melody)) drawChristmas(ctx, sim, mobile);
    else if (!sim.reduce && !mobile) {
      for (let q = 0; q < sim.lines.length; q++) {
        const ln = sim.lines[q];
        ln.y += ln.v * dt * (1 + sim.score * 0.03);
        if (ln.y > sim.H + ln.h) ln.y = -ln.h;
        ctx.fillStyle = gameGreen(sim) + '0f';
        ctx.fillRect(ln.x % sim.W, ln.y, 2, ln.h);
      }
    }

    if (sim.timeLeft > 0) {
      const previous = Math.ceil(sim.timeLeft);
      sim.timeLeft = remainingTime(sim.timeLeft, elapsedSeconds, playable);
      if (Math.ceil(sim.timeLeft) !== previous) setSeconds(Math.ceil(sim.timeLeft) || null);
      if (!sim.timeLeft) {
        sim.paused = true;

        sim.music?.silence();
        setSummary(true);
        setPaused(true);
        ctx.restore();
        rafId = requestAnimationFrame(loop);
        return;
      }
    }
    if (playable) {
      if (rhythm) syncDodgePace(sim);
      sim.playMs += playStep * 1000;
      sim.spawn -= playStep;
    }
    if (sim.mode === 'catch' || sim.mode === 'dodge')
      updateFallingItems(tools, drawItemIcon, playStep, playable, glide, continuity.speed);
    if (sim.mode === 'reach') updateReach(tools, dt, playable);
    if (playable || glide || (sim.mode === 'flow' && (!sim.streamOn || sim.paused))) {
      flowTick(playable ? dt : 0);
    }

    for (let j = sim.fx.length - 1; j >= 0; j--) {
      const f = sim.fx[j];
      f.l -= dt * 2;
      if (f.l <= 0) {
        sim.fx.splice(j, 1);
        continue;
      }
      f.x += f.vx * dt;
      f.y += f.vy * dt;
      ctx.globalAlpha = Math.min(1, f.l);
      if (f.t) {
        ctx.fillStyle = f.c;
        ctx.font = `400 ${f.t.length > 3 ? 30 : 24}px Anton,sans-serif`;
        ctx.textAlign = 'center';
        ctx.fillText(f.t, f.x, f.y);
      } else if (f.rg) {
        ctx.strokeStyle = f.c;
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(f.x, f.y, (0.5 - f.l) * 120, 0, 6.283);
        ctx.stroke();
      } else {
        para(f.x, f.y, 6, 12, 5, f.c);
      }
      ctx.globalAlpha = 1;
    }

    if (sim.SK.length || sim.reduce) sim.trail.length = 0;
    else {
      const point = sim.trail.length >= 22 ? sim.trail.shift()! : { x: 0, y: 0 };
      point.x = sim.P.x;
      point.y = sim.P.y;
      sim.trail.push(point);
    }

    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    for (let k = 1; k < sim.trail.length; k++) {
      ctx.strokeStyle = gameGreen(sim);
      ctx.globalAlpha = (k / sim.trail.length) * 0.8;
      ctx.lineWidth = 1.5 + k * 0.25;
      ctx.beginPath();
      ctx.moveTo(sim.trail[k - 1].x, sim.trail[k - 1].y);
      ctx.lineTo(sim.trail[k].x, sim.trail[k].y);
      ctx.stroke();
    }

    if (sim.SK.length) drawSprite();

    ctx.globalAlpha = sim.SK.length ? 0 : 1;
    ctx.strokeStyle = '#A855F7';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.arc(
      sim.P.x,
      sim.P.y,
      22 + Math.min(6, Math.hypot(sim.P.tx - sim.P.x, sim.P.ty - sim.P.y) * 0.04),
      0,
      6.283,
    );
    ctx.stroke();

    ctx.fillStyle = gameGreen(sim);
    ctx.beginPath();
    ctx.arc(sim.P.x, sim.P.y, 6, 0, 6.283);
    ctx.fill();
    ctx.restore();

    rafId = requestAnimationFrame(loop);
  };

  rafId = requestAnimationFrame(loop);
  return () => {
    cancelAnimationFrame(rafId);
    ro.disconnect();
  };
}
