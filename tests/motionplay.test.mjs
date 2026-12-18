import test from 'node:test';
import assert from 'node:assert/strict';
import { CircleTracker } from '../src/lib/geometry.ts';
import * as storage from '../src/lib/storage.ts';

test('reset clears all game scores, settings and intro while keeping unrelated data', () => {
  const mock = () => {
    const map = new Map();
    return { getItem: k => map.get(k) ?? null, setItem: (k,v) => map.set(k,v), removeItem: k => map.delete(k) };
  };
  for (const name of ['localStorage', 'sessionStorage'])
    Object.defineProperty(globalThis,name,{value:mock(),configurable:true});
  const keys = storage.STORAGE_KEYS;
  localStorage.setItem('unrelated','keep');
  localStorage.setItem(keys.settings,'{"theme":"light"}');
  sessionStorage.setItem(keys.introSession,'1');
  const modes = ['catch','dodge','reach','flow'];
  for (const mode of modes) {
    storage.writeBestScore(mode,42);
    assert.equal(storage.readBestScore(mode),42);
  }
  storage.clearAllMotionPlayStorage();
  for (const mode of modes) assert.equal(storage.readBestScore(mode),0);
  assert.equal(storage.readPlatformSettings().theme,'dark');
  assert.equal(sessionStorage.getItem(keys.introSession),null);
  assert.equal(localStorage.getItem('unrelated'),'keep');
});

function simulate(n, motion) {
  const tracker = new CircleTracker();
  let reps = 0;
  for (let i=0;i<=n*32;i++) {
    const t=i*Math.PI/16;
    const [x,y,score=1,still=false]=motion(t,i);
    const point=(x,y,score=1)=>({x:x+i,y,score});
    const pose=[];
    pose[5]=point(200,200);
    pose[6]=point(300,200);
    pose[9]=point(120+x,200+y,score);
    pose[10]=still?point(380,200):point(380-x,200+y);
    if(tracker.update(pose,i*60)) reps++;
  }
  return reps;
}
const loop=t=>[30*Math.cos(t),30*Math.sin(t)];
test('eight circles with a change of direction',()=>assert.equal(simulate(8,(t,i)=>loop(i<=128?t:-t)),8));
test('straight arm raises',()=>assert.equal(simulate(3,t=>[0,60*Math.sin(t)]),0));
test('one wrist stationary',()=>assert.equal(simulate(2,t=>[...loop(t),1,true]),0));
test('lost tracking breaks a loop',()=>assert.equal(simulate(1,(t,i)=>[...loop(t),i===16?0:1]),0));
test('small jitter',()=>assert.equal(simulate(2,t=>[3*Math.cos(t),3*Math.sin(t)]),0));
test('half circle and return',()=>assert.equal(simulate(2,t=>loop(Math.acos(Math.cos(t)))),0));
test('CPU backend runs the crop operation used by MoveNet',async()=>{
  const tf=await import('@tensorflow/tfjs-core');
  await import('@tensorflow/tfjs-backend-cpu');
  await tf.setBackend('cpu');
  tf.tidy(()=>{
    const crop=tf.image.cropAndResize(tf.ones([1,8,8,3]),tf.tensor2d([[0,0,1,1]]),tf.tensor1d([0],'int32'),[192,192]);
    assert.deepEqual(crop.shape,[1,192,192,3]);
    assert.equal(crop.dataSync()[0],1);
  });
});

test('a stale session cannot lower a personal best or save an unsafe score', () => {
  const values=new Map();
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:k=>values.get(k)??null, setItem:(k,v)=>values.set(k,v), removeItem:k=>values.delete(k)
  }});
  storage.writeBestScore('catch',167);
  storage.writeBestScore('catch',42);
  assert.equal(storage.readBestScore('catch'),167);
  storage.writeBestScore('catch',1e100);
  assert.equal(storage.readBestScore('catch'),167);
  localStorage.setItem(storage.STORAGE_KEYS.bestPrefix+'catch','1e100');
  assert.equal(storage.readBestScore('catch'),0);
  storage.clearAllMotionPlayStorage();
});

test('malformed preference strings do not turn voice or motion settings on',()=>{
  const settings=storage.sanitizePlatformSettings({voice:'false',reduce:'false'});
  assert.equal(settings.voice,false);
  assert.equal(settings.reduce,false);
});
test('best scores survive mode changes with blocked storage, then reset',t=>{
  const previous=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  Object.defineProperty(globalThis,'localStorage',{configurable:true,get(){throw Error('blocked')}});
  t.after(()=>{if(previous)Object.defineProperty(globalThis,'localStorage',previous);else delete globalThis.localStorage});
  storage.writeBestScore('dodge',12);
  assert.equal(storage.writeBestScore('dodge',4),12);
  assert.equal(storage.readBestScore('dodge'),12);
  assert.equal(storage.readBestScore('catch'),0);
  storage.clearAllMotionPlayStorage();
  assert.equal(storage.readBestScore('dodge'),0);
});

test('malformed local progress cannot create rewards or crash Academy',t=>{
  const old=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const bad={toString:0};
  const k=storage.STORAGE_KEYS;
  const values={
    [k.studio]:[{i:null,date:'2026-01-01'},{i:1,date:'invalid'},{i:bad},{i:'2',seconds:bad,date:'2026-01-02'}],
    [k.routine]:{days:[null,bad,'2'],focus:bad},
    [k.lab]:[false,null,[],bad,'3']
  };
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{getItem:key=>JSON.stringify(values[key])}});
  t.after(()=>old?Object.defineProperty(globalThis,'localStorage',old):delete globalThis.localStorage);
  assert.deepEqual(storage.readLabCompleted(),[3]);
  assert.deepEqual(storage.readWeeklyRoutine().days,[2]);
  assert.deepEqual(storage.readStudioHistory(),[{i:2,seconds:0,date:'2026-01-02'}]);
});
