import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {progress,earn,level,playStore,catchAward,flowAward,reachPoints,pace,dodgeLane,remainingTime} from '../src/lib/playProgress.ts';
import {clearAllMotionPlayStorage} from '../src/lib/storage.ts';

test('older saved preferences keep XP, badges and gentle pace when migrated',()=>{
  const p=progress({world:'forest',xp:151,mask:15,hits:3,gold:1,gentle:true});
  assert.equal(p.xp,151);assert.equal(p.hits,3);assert.equal(p.mask,15);assert.equal(p.gold,1);assert.ok(p.gentle);
  assert.ok(!('world' in p));
  assert.equal(progress({xp:-1}).xp,0);
});
test('daily and Monday weekly bonuses pay once, then roll over independently',()=>{
  const sat=new Date(2026,11,19,12);
  let p=progress({},sat);
  for(let i=0;i<76;i++)p=earn(p,'reach',false,sat);
  assert.equal(p.xp,76*5+20+75);
  assert.equal(level(p.xp),5);
  p=earn(p,'flow',false,new Date(2026,11,20,12));
  assert.equal(p.today,1);assert.equal(p.weekly,77);
  p=earn(p,'catch',true,new Date(2026,11,21,0));
  assert.equal(p.weekly,1);assert.equal(p.gold,1);
  assert.equal(earn(p,'dodge',false,new Date(2026,11,21,0)).mask,15);
});
test('optional challenge consumes active seconds only',()=>{
  assert.equal(remainingTime(60,2,true),58);
  assert.equal(remainingTime(58,300,false),58);
  assert.equal(remainingTime(.1,.15,true),0);
});
test('game-specific rewards and progression stay bounded',()=>{
  assert.equal(catchAward(5,true),10);assert.equal(catchAward(3,false),3);
  assert.equal(flowAward(3),15);assert.equal(flowAward(4),10);
  assert.equal(reachPoints(.3,3,50),3);assert.equal(reachPoints(1,40,50),1);
  assert.equal(dodgeLane(0,2,.45),.45);
  assert.ok(dodgeLane(4,10,0)>dodgeLane(0,10,0));
  assert.ok(dodgeLane(12,10,0)<dodgeLane(8,10,0));
  assert.equal(pace(60,false),pace(9000,false));assert.ok(pace(15,true)<pace(15,false));
});
test('local reset clears rewards and temporary preview, not unrelated keys',()=>{
  const store=new Map([['other','keep']]);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    setItem:(k,v)=>store.set(k,v),removeItem:k=>store.delete(k),getItem:k=>store.get(k)}});
  playStore.save(earn(progress({}),'flow'));playStore.setPreview(true);
  assert.equal(store.size,2);
  clearAllMotionPlayStorage();
  assert.equal(playStore.preview(),false);
  assert.equal(playStore.get().xp,0);
  assert.deepEqual([...store.keys()],['other']);
});
test('My Progress is free and Avatar Lab is part of Academy',async()=>{
  const result=await build({stdin:{contents:"export * from './src/components/play/MyProgress';",resolveDir:process.cwd()},
    write:false,bundle:true,format:'cjs',platform:'node',external:['react','react-dom','lucide-react'],loader:{'.css':'empty'}});
  const mod={exports:{}};
  new Function('module','require',result.outputFiles[0].text)(mod,createRequire(import.meta.url));
  const trigger=renderToStaticMarkup(createElement(mod.exports.MyProgress));
  assert.match(trigger,/My Progress/);
  const view=renderToStaticMarkup(createElement(mod.exports.Membership,{avatar:true,back:()=>{}}));
  assert.match(view,/Paid membership.*3D Avatar Lab/);
  assert.match(view,/Preview Avatar Lab/);
});

test('opening progress reads newer scores without rewriting another tab’s data',()=>{
  let writes=0;
  const incoming=JSON.stringify(progress({xp:320,hits:60}));
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>incoming,setItem:()=>{writes++;}
  }});
  playStore.refresh();
  assert.equal(playStore.get().xp,320);
  assert.equal(writes,0);
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>incoming,setItem:()=>{throw Error('quota');}
  }});
  playStore.save(earn(playStore.get(),'catch'));
  playStore.refresh();
  assert.equal(playStore.saved(),false);
  assert.equal(playStore.get().xp,325);
  playStore.reset();
});
