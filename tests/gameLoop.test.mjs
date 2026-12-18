import { projectPose } from '../src/components/play/game/trackingInput.ts';
import test from 'node:test';
import assert from 'node:assert/strict';
import { build } from 'esbuild';
import { createRequire } from 'node:module';
const result = await build({
  stdin: {
    contents:
      "export {playStore} from './src/lib/playProgress'; export * from './src/components/play/game/loop'; export * from './src/components/play/game/state';",
    resolveDir: process.cwd(),
  },
  write: false,
  bundle: true,
  platform: 'node',
  format: 'cjs',
});
const mod = { exports: {} };
new Function('module', 'require', result.outputFiles[0].text)(mod, createRequire(import.meta.url));
const { startLoop, createSimulation } = mod.exports;

function arena(t, mode) {
  const noop = () => {};
  let next,
    disconnected = false;
  const ctx = new Proxy(
    {
      createRadialGradient: () => ({ addColorStop: noop }),
      createLinearGradient: () => ({ addColorStop: noop }),
    },
    { get: (o, k) => o[k] ?? noop },
  );
  const canvas = { clientWidth: 900, clientHeight: 600, getContext: () => ctx };
  const globals = {
    window: { devicePixelRatio: 1, matchMedia: () => ({ matches: false }) },
    document: { hidden: false },
    requestAnimationFrame: (fn) => {
      next = fn;
      return 1;
    },
    cancelAnimationFrame: () => {
      next = null;
    },
    ResizeObserver: class {
      observe() {}
      disconnect() {
        disconnected = true;
      }
    },
  };
  for (const [key, value] of Object.entries(globals))
    Object.defineProperty(globalThis, key, { value, configurable: true });
  t.after(() => {
    for (const k of Object.keys(globals)) delete globalThis[k];
  });
  const sim = createSimulation(mode, 0, false, 'basic', 'dark', false);
  const stop = startLoop(canvas, sim, false, {
    setPaused: noop,
    setSummary: noop,
    setBest: noop,
    setScore: noop,
    setSeconds: noop,
    setCopyHidden: noop,
    recordGameScore: noop,
  });
  let time = performance.now();
  sim.manual = true;
  sim.spawn = 99;
  return {
    sim,
    ctx,
    tick: (ms=25) => next((time += ms)),
    stop: () => {
      stop();
      assert.equal(next, null);
      assert.ok(disconnected);
    },
  };
}
test('Catch keeps a golden hit across pause and scores it only once', (t) => {
  const { sim, tick, stop } = arena(t, 'catch');
  sim.items.push({ x: sim.P.x - 30, y: sim.P.y - 36, v: 0, k: 0, vr: 0, s: 40, gold: true });
  sim.paused = true;
  sim.timeLeft = 60;
  tick();
  assert.equal(sim.score, 0);
  assert.equal(sim.timeLeft, 60);
  sim.paused = false;
  tick();
  tick();
  assert.equal(sim.score, 6);
  assert.equal(sim.items.length, 0);
  stop();
});
test('Dodge awards a pass and deducts just one point on contact', (t) => {
  const { sim, tick, stop } = arena(t, 'dodge');
  const item = { x: sim.P.x - 30, y: 700, v: 0, k: 0, vr: 0, s: 40, gold: false };
  sim.items.push(item);
  tick();
  assert.equal(sim.score, 1);
  sim.score = 8;
  sim.items.push({ ...item, y: sim.P.y - 36 });
  tick();
  assert.equal(sim.score, 7);
  stop();
});
test('Reach protects the countdown in a panel and awards a fast centre hit', (t) => {
  const { sim, tick, stop } = arena(t, 'reach');
  sim.targetRing = { x: sim.P.x, y: sim.P.y, l: 2, duration: 2 };
  sim.panelOpen = true;
  tick();
  assert.equal(sim.targetRing.l, 2);
  sim.panelOpen = false;
  tick();
  assert.equal(sim.score, 3);
  stop();
});
test('Flow needs live tracking and freezes a timed round without it', (t) => {
  const { sim, tick, stop } = arena(t, 'flow');
  sim.timeLeft = 15;
  tick();
  assert.equal(sim.timeLeft, 15);
  assert.equal(sim.flow.h, 0);
  stop();
});
test('round expiry stops scoring until resumed and cancels scheduled work on exit', (t) => {
  const { sim, tick, stop } = arena(t, 'catch');
  sim.timeLeft = 0.001;
  sim.items.push({ x: sim.P.x - 30, y: sim.P.y - 36, v: 0, k: 0, vr: 0, s: 40, gold: false });
  tick();
  tick();
  assert.equal(sim.paused, true);
  assert.equal(sim.score, 0);
  sim.paused = false;
  tick();
  assert.equal(sim.score, 1);
  stop();
});
test('manual play keeps a bounded trail and reuses its points', (t) => {
  const { sim, tick, stop } = arena(t, 'reach');
  for (let i = 0; i < 22; i++) tick();
  const first = sim.trail[0];
  tick();
  assert.equal(sim.trail.length, 22);
  assert.equal(sim.trail.at(-1), first);
  stop();
});

test('projection mirrors coordinates, reuses points and clears missing samples', () => {
  const sim = createSimulation('catch', 0, false, 'basic', 'dark', false);
  const sample = Object.freeze({ x: 160, y: 240, score: 0.95 });
  const frame = (points) => projectPose(sim, points, 640, 480, 0.5, 0.5, 1);
  frame([sample]);
  const point = sim.SK[0];
  assert.equal(point.x, 0.75 * sim.W);
  assert.equal(point.y, 0.42 * sim.H);
  frame([{ x: 800, y: -800 }]);
  assert.equal(sim.SK[0], point);
  assert.deepEqual(point, { x: 0, y: 0, s: 0 });
  frame([]);
  assert.equal(sim.SK.length, 0);
});

import { songs } from '../src/lib/gameMusic.ts';
for (const song of Object.keys(songs)) {
  test('Dodge keeps the beat through a collision and pause in ' + song, (t) => {
    const {sim,tick,stop}=arena(t,'dodge');
    sim.melody=song;
    sim.spawn=0;
    sim.soundOn=true;
    const heard=[];
    sim.music={miss(){},dodgeNote:(_,note,miss)=>heard.push([note,miss,sim.playMs])};
    tick();
    const first=sim.items[0];
    first.x=sim.P.x-first.s*.75;
    const due=first.rhythm.due;
    for(let i=0;i<180 && !heard.length;i++){
      for(const item of sim.items) item.x=item===first ? sim.P.x-item.s*.75 : -150;
      if(i===20){
        sim.paused=true;
        for(let j=0;j<20;j++) tick();
        sim.paused=false;
      }
      tick();
    }
    assert.equal(heard.length,1);
    assert.deepEqual(heard[0].slice(0,2),[songs[song][0],true]);
    assert.ok(Math.abs(heard[0][2]-due*1000)<26);
    assert.equal(sim.score,0);
    for(let i=0;i<70 && heard.length<2;i++){
      for(const item of sim.items) item.x=-150;
      tick();
    }
    assert.deepEqual(heard[1].slice(0,2),[songs[song][1],false]);
    assert.equal(sim.score,1);
    stop();
  });
}

test('pause and open menus freeze pointer movement and the game clock',t=>{
  const {sim,tick,stop}=arena(t,'catch');
  sim.P.tx=0;
  const x=sim.P.x;
  sim.paused=true;
  tick();
  sim.paused=false;
  sim.panelOpen=true;
  tick();
  assert.equal(sim.P.x,x);
  assert.equal(sim.playMs,0);
  sim.panelOpen=false;
  tick();
  assert.ok(sim.P.x<x);
  stop();
});
test('reduced motion discards pending collision effects and trails',t=>{
  const {sim,tick,stop}=arena(t,'dodge');
  sim.reduce=true;
  sim.flash=sim.shk=1;
  sim.trail.push({x:1,y:1});
  tick();
  assert.equal(sim.flash,0);
  assert.equal(sim.shk,0);
  assert.equal(sim.trail.length,0);
  stop();
});

test('Catch gear and rewards follow live theme changes', t => {
  const {sim,ctx,tick,stop}=arena(t,'catch');
  const strokes=[];
  ctx.stroke=()=>strokes.push(ctx.strokeStyle);
  const item={x:50,y:100,v:0,k:0,vr:0,s:40,gold:false};
  sim.items.push(item);
  for(const [theme,colour] of [['light','#4d8f08'],['dark','#8EF012']]){
    sim.theme=theme;
    strokes.length=0;
    tick();
    assert.ok(strokes.includes(colour));
  }
  sim.theme='light';
  item.x=sim.P.x-30;
  item.y=sim.P.y-36;
  tick();
  assert.ok(sim.fx.some(f=>f.t==='+1' && f.c==='#4d8f08'));
  stop();
});

test('only explicit festive choices light the edges in every game',t=>{
  for(const mode of ['catch','dodge','reach','flow']){
    const {sim,ctx,tick,stop}=arena(t,mode);
    const fills=[];
    ctx.fill=()=>fills.push(ctx.fillStyle);
    for(const tune of ['bells','basic','wish','auto','halls','joy','elise','star','danube']){
      sim.melody=tune;
      fills.length=0;
      tick();
      assert.equal(fills.includes('#ff6868'),['bells','wish','halls'].includes(tune));
    }
    stop();
  }
});

test('festive gifts replace existing gear without changing its colour or scoring',t=>{
  for(const mode of ['catch','dodge']){
    const {sim,ctx,tick,stop}=arena(t,mode);
    const colours=[];
    ctx.rect=()=>colours.push(ctx.strokeStyle);
    sim.items.push({x:40,y:60,k:1,s:30,v:0,vr:0,gold:false});
    sim.melody='bells';
    sim.reduce=true;
    tick();
    assert.deepEqual(colours,Array(2).fill(mode==='catch'?'#8EF012':'#1677FF'));
    sim.melody='basic';
    tick();
    assert.equal(colours.length,2);
    assert.equal(sim.score,0);
    stop();
  }
});

test('Reach cannot award a hit after the target deadline',t=>{
  const {sim,tick,stop}=arena(t,'reach');
  sim.targetRing={x:sim.P.x,y:sim.P.y,l:.001,duration:2};
  tick();
  assert.equal(sim.moves,0);
  stop();
});

test('Gentle to normal keeps in-flight notes ordered and preserves missed notes',t=>{
  const {sim,tick,stop}=arena(t,'dodge');
  const {playStore}=mod.exports;
  t.after(()=>playStore.reset());
  playStore.save({...playStore.get(),gentle:true});
  sim.melody='bells';
  sim.spawn=0;
  tick();
  sim.items[0].rhythm.missed=true;
  const before=sim.items[0].rhythm;
  const left=before.due-sim.playMs/1000;
  playStore.save({...playStore.get(),gentle:false});
  tick();
  assert.ok(Math.abs(before.due-(sim.playMs-25)/1000-left*.74)<.0001);
  for(let i=0;i<24;i++) tick();
  assert.ok(sim.items[0].rhythm.missed);
  assert.ok(sim.items[0].rhythm.due<sim.items[1].rhythm.due);
  stop();
});

test('musical Dodge keeps time at 12.5 fps and pauses without advancing',t=>{
  const {sim,tick,stop}=arena(t,'dodge');
  sim.melody='wish';
  sim.timeLeft=30;
  tick();
  const start=sim.playMs;
  for(let i=0;i<25;i++) tick(80);
  assert.ok(Math.abs(sim.playMs-start-2000)<.01);
  sim.paused=true;
  tick(80);
  assert.ok(Math.abs(sim.playMs-start-2000)<.01);
  stop();
});

test('a last-frame Dodge collision costs one point and plays one wrong note',t=>{
  const {sim,tick,stop}=arena(t,'dodge');
  sim.melody='bells';
  sim.score=3;
  sim.soundOn=true;
  const sounds=[];
  sim.music={miss(){},dodgeNote:(_,note,miss)=>sounds.push([note,miss])};
  sim.P.ty=sim.P.y=sim.H-5;
  sim.items.push({x:sim.P.x-30,y:sim.H-40,k:1,s:40,v:0,vr:0,gold:false,
    rhythm:{note:64,due:.001,travel:2,missed:false}});
  tick();
  tick();
  assert.equal(sim.score,2);
  assert.deepEqual(sounds,[[64,true]]);
  stop();
});
