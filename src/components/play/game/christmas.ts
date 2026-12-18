import type { Tune } from '../../../lib/gameMusic';
import type { Simulation } from './state';

export function christmasSelected(tune: Tune) {
  return tune === 'bells' || tune === 'halls' || tune === 'wish';
}

type Pen = CanvasRenderingContext2D;
const circle = Math.PI * 2;
const lights = ['#ff6868', '#ffda80', '#5cc999', '#90c9ff'];

function dot(ctx: Pen, x: number, y: number, radius: number) {
  ctx.beginPath();
  ctx.arc(x, y, radius, 0, circle);
  ctx.fill();
}

// Confine decoration to the edges, behind every target and camera marker.
export function drawChristmas(ctx: Pen, sim: Simulation, mobile: boolean) {
  const time = sim.reduce ? 0 : sim.playMs / 1000;
  const light = sim.theme === 'light' && !sim.streamOn;
  const width = Math.min(156, sim.W * .29);
  const count = mobile ? 4 : 6;
  ctx.save();
  ctx.fillStyle = light ? '#517e87' : '#ffffff';
  ctx.globalAlpha = light ? .34 : .54;
  for (let i = 0; i < (mobile ? 14 : 30); i++) {
    const inset = 7 + (i * 37 % 97) * Math.min(.85, sim.W / 850) + 5 * Math.sin(time + i);
    const y = (sim.H * ((i * 43 % 101) / 101) + time * (11 + i % 9)) % sim.H;
    dot(ctx, i % 2 ? inset : sim.W - inset, y, 1 + i % 3 * .5);
  }
  for (const side of [0, 1]) {
    ctx.save();
    if (side) {
      ctx.translate(sim.W, 0);
      ctx.scale(-1, 1);
    }
    ctx.globalAlpha = .85;
    ctx.strokeStyle = light ? '#305940' : '#669c7d';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(0, 8);
    ctx.quadraticCurveTo(width / 2, 40, width, -3);
    ctx.stroke();
    for (let i = 0; i < count; i++) {
      const u = (i + .5) / count;
      const x = width * u, y = 8 + 64 * u - 75 * u * u;
      ctx.fillStyle = ctx.strokeStyle;
      ctx.fillRect(x - 1.5, y, 3, 5);
      ctx.fillStyle = lights[(i + side) % lights.length];
      ctx.globalAlpha = .15;
      dot(ctx, x, y + 8, 8);
      ctx.globalAlpha = .92;
      dot(ctx, x, y + 8, 3.8);
      ctx.fillStyle = '#fff';
      dot(ctx, x - 1, y + 7, 1);
    }
    ctx.restore();
  }
  ctx.restore();
}

export function drawOrnament(ctx: Pen, kind: number, x: number, y: number,
  radius: number, colour: string, angle: number) {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(Math.sin(angle) * .24);
  ctx.scale(radius, radius);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = ctx.fillStyle = colour;
  ctx.lineWidth = .14;
  switch (kind % 3) {
    case 0: // Cut crystal snowflake
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        ctx.moveTo(0, 0);
        ctx.lineTo(0, -.97);
        ctx.moveTo(-.21, -.51);
        ctx.lineTo(0, -.72);
        ctx.lineTo(.21, -.51);
        ctx.rotate(circle / 6);
      }
      ctx.stroke();
      break;
    case 1: // Ribbon and bow
      ctx.beginPath();
      ctx.rect(-.74, -.39, 1.48, 1.14);
      ctx.rect(-.85, -.39, 1.7, .33);
      ctx.moveTo(0, -.39);
      ctx.bezierCurveTo(-1.18, -.48, -.39, -1.45, 0, -.39);
      ctx.bezierCurveTo(1.18, -.48, .39, -1.45, 0, -.39);
      ctx.lineTo(0, .75);
      ctx.stroke();
      break;
    default: // Striped bauble
      ctx.beginPath();
      ctx.arc(0, .15, .73, 0, circle);
      ctx.stroke();
      ctx.fillRect(-.21, -.81, .42, .22);
      ctx.beginPath();
      ctx.moveTo(-.68, -.08);
      ctx.lineTo(-.34, .18);
      ctx.lineTo(0, -.08);
      ctx.lineTo(.34, .18);
      ctx.lineTo(.68, -.08);
      ctx.stroke();
      dot(ctx, 0, .46, .09);
  }
  ctx.restore();
}
