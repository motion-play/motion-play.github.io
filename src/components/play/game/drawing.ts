import type { Simulation } from './state';
// Canvas colours mirror --mp-green-text. Resolve on draw so theme switches apply mid-round.
export function gameGreen(sim: Simulation) {
  return sim.theme === 'light' ? '#4d8f08' : '#8EF012';
}
export function createDrawing(ctx: CanvasRenderingContext2D, sim: Simulation, handR: () => number) {
  const para = (px: number, py: number, w: number, h: number, k: number, col: string) => {
    ctx.beginPath();
    ctx.moveTo(px, py + h);
    ctx.lineTo(px + k, py);
    ctx.lineTo(px + k + w, py);
    ctx.lineTo(px + w, py + h);
    ctx.closePath();
    ctx.fillStyle = col;
    ctx.fill();
  };

  const drawItemIcon = (kind: number, cx: number, cy: number, r: number, col: string, rot: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(rot);
    ctx.scale(r, r);
    ctx.lineWidth = 0.17;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.strokeStyle = col;
    ctx.fillStyle = col;
    ctx.beginPath();
    if (kind === 0) {
      ctx.arc(0, 0, 0.95, 0, 6.283);
      ctx.moveTo(-0.95, 0);
      ctx.lineTo(0.95, 0);
      ctx.moveTo(0, -0.95);
      ctx.lineTo(0, 0.95);
      ctx.moveTo(-0.67, -0.67);
      ctx.quadraticCurveTo(-0.2, 0, -0.67, 0.67);
      ctx.moveTo(0.67, -0.67);
      ctx.quadraticCurveTo(0.2, 0, 0.67, 0.67);
      ctx.stroke();
    } else if (kind === 1) {
      ctx.moveTo(-0.65, 0);
      ctx.lineTo(0.65, 0);
      ctx.stroke();
      ctx.fillRect(-1, -0.6, 0.3, 1.2);
      ctx.fillRect(0.7, -0.6, 0.3, 1.2);
      ctx.fillRect(-0.7, -0.4, 0.2, 0.8);
      ctx.fillRect(0.5, -0.4, 0.2, 0.8);
    } else if (kind === 2) {
      ctx.moveTo(-0.6, -0.55);
      ctx.lineTo(0.6, -0.55);
      ctx.quadraticCurveTo(1.2, -0.55, 1.1, 0.1);
      ctx.lineTo(0.9, 0.6);
      ctx.quadraticCurveTo(0.8, 0.8, 0.55, 0.5);
      ctx.lineTo(0.4, 0.3);
      ctx.lineTo(-0.4, 0.3);
      ctx.lineTo(-0.55, 0.5);
      ctx.quadraticCurveTo(-0.8, 0.8, -0.9, 0.6);
      ctx.lineTo(-1.1, 0.1);
      ctx.quadraticCurveTo(-1.2, -0.55, -0.6, -0.55);
      ctx.closePath();
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-0.7, -0.05);
      ctx.lineTo(-0.3, -0.05);
      ctx.moveTo(-0.5, -0.25);
      ctx.lineTo(-0.5, 0.15);
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0.3, -0.1, 0.11, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0.62, 0.1, 0.11, 0, 6.283);
      ctx.fill();
    } else if (kind === 3) {
      ctx.moveTo(0.25, -1);
      ctx.lineTo(-0.6, 0.1);
      ctx.lineTo(-0.05, 0.1);
      ctx.lineTo(-0.25, 1);
      ctx.lineTo(0.6, -0.2);
      ctx.lineTo(0.05, -0.2);
      ctx.closePath();
      ctx.fill();
    } else if (kind === 4) {
      ctx.moveTo(-0.6, -0.8);
      ctx.lineTo(0.6, -0.8);
      ctx.lineTo(0.5, 0);
      ctx.quadraticCurveTo(0, 0.6, -0.5, 0);
      ctx.closePath();
      ctx.moveTo(-0.6, -0.6);
      ctx.quadraticCurveTo(-1, -0.6, -0.75, -0.2);
      ctx.moveTo(0.6, -0.6);
      ctx.quadraticCurveTo(1, -0.6, 0.75, -0.2);
      ctx.moveTo(0, 0.3);
      ctx.lineTo(0, 0.7);
      ctx.moveTo(-0.4, 0.85);
      ctx.lineTo(0.4, 0.85);
      ctx.stroke();
    } else {
      ctx.arc(0, 0.3, 0.68, 0, 6.283);
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, -0.1, 0.5, 3.3, 6.12);
      ctx.stroke();
    }
    ctx.restore();
  };

  const drawBone = (
    a: { x: number; y: number },
    b: { x: number; y: number },
    r1: number,
    r2: number,
    col: string,
  ) => {
    const dx = b.x - a.x;
    const dy = b.y - a.y;
    const len = Math.hypot(dx, dy) || 1;
    const nx = -dy / len;
    const ny = dx / len;
    ctx.fillStyle = col;
    ctx.beginPath();
    ctx.moveTo(a.x + nx * r1, a.y + ny * r1);
    ctx.lineTo(b.x + nx * r2, b.y + ny * r2);
    ctx.lineTo(b.x - nx * r2, b.y - ny * r2);
    ctx.lineTo(a.x - nx * r1, a.y - ny * r1);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.arc(a.x, a.y, r1, 0, 6.283);
    ctx.fill();
    ctx.beginPath();
    ctx.arc(b.x, b.y, r2, 0, 6.283);
    ctx.fill();
  };

  const drawSprite = () => {
    const s = sim.SM;
    const ok = (i: number) => s[i] && s[i].s > 0.3;
    const sw = ok(5) && ok(6) ? Math.hypot(s[5].x - s[6].x, s[5].y - s[6].y) : 140;
    const w = Math.max(9, Math.min(30, sw * 0.2));
    const D = '#5fae0c';
    const limb = (a: number, b: number, r1: number, r2: number, col: string) => {
      if (ok(a) && ok(b)) {
        ctx.globalAlpha = Math.min(s[a].s, s[b].s);
        drawBone(s[a], s[b], r1, r2, col);
      }
    };

    ctx.save();
    ctx.lineJoin = 'round';
    limb(12, 14, w * 0.9, w * 0.7, D);
    limb(14, 16, w * 0.7, w * 0.5, D);
    limb(6, 8, w * 0.7, w * 0.55, D);
    limb(8, 10, w * 0.55, w * 0.45, D);
    limb(11, 13, w * 0.9, w * 0.7, gameGreen(sim));
    limb(13, 15, w * 0.7, w * 0.5, gameGreen(sim));

    if (ok(5) && ok(6) && ok(11) && ok(12)) {
      ctx.globalAlpha = 1;
      const grad = ctx.createLinearGradient(0, s[5].y, 0, s[11].y);
      grad.addColorStop(0, gameGreen(sim));
      grad.addColorStop(1, D);
      ctx.fillStyle = grad;
      ctx.strokeStyle = grad;
      ctx.lineWidth = w * 0.6;
      ctx.beginPath();
      ctx.moveTo(s[5].x, s[5].y);
      ctx.lineTo(s[6].x, s[6].y);
      ctx.lineTo(s[12].x, s[12].y);
      ctx.lineTo(s[11].x, s[11].y);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      const cx = (s[5].x + s[6].x + s[11].x + s[12].x) / 4;
      const cy = (s[5].y + s[6].y + s[11].y + s[12].y) / 4;
      para(cx - w * 0.45, cy - w * 0.5, w * 0.7, w, w * 0.5, '#fff');
    } else if (ok(5) && ok(6)) {
      ctx.globalAlpha = Math.min(s[5].s, s[6].s);
      drawBone(s[5], s[6], w * 0.9, w * 0.9, gameGreen(sim));
    }

    limb(5, 7, w * 0.7, w * 0.55, gameGreen(sim));
    limb(7, 9, w * 0.55, w * 0.45, gameGreen(sim));

    if (ok(0) && ok(5) && ok(6)) {
      ctx.globalAlpha = s[0].s;
      drawBone(
        { x: (s[5].x + s[6].x) / 2, y: (s[5].y + s[6].y) / 2 },
        { x: s[0].x, y: s[0].y + w * 0.6 },
        w * 0.45,
        w * 0.45,
        D,
      );
    }

    if (ok(0)) {
      ctx.globalAlpha = s[0].s;
      ctx.fillStyle = !sim.streamOn && sim.theme === 'light' ? '#202520' : '#fff';
      ctx.beginPath();
      ctx.arc(s[0].x, s[0].y - w * 0.15, w * 1.1, 0, 6.283);
      ctx.fill();
      para(s[0].x - w * 0.7, s[0].y - w * 0.45, w * 1.25, w * 0.38, w * 0.3, gameGreen(sim));
    }

    [9, 10].forEach((idx) => {
      if (ok(idx) && (sim.SK[idx]?.s ?? 0) > 0.45) {
        const h = s[idx];
        const r = handR();
        ctx.globalAlpha = 1;
        ctx.fillStyle = '#202520';
        ctx.strokeStyle = gameGreen(sim);
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(h.x, h.y, r, 0, 6.283);
        ctx.fill();
        ctx.stroke();
        if (sim.handLogo && sim.handLogo.complete && sim.handLogo.naturalWidth) {
          const lw = r * 1.55;
          const lh = (lw * sim.handLogo.naturalHeight) / sim.handLogo.naturalWidth;
          ctx.drawImage(sim.handLogo, h.x - lw / 2, h.y - lh / 2, lw, lh);
        }
      }
    });

    ctx.restore();
  };

  return { para, drawSprite, drawItemIcon };
}
