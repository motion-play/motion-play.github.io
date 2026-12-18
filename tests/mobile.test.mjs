import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {renderToStaticMarkup} from 'react-dom/server';
import {createElement} from 'react';
import {canvasScale, cameraBudget,useLiteLayout} from '../src/lib/mobile.ts';
import {sanitizePlatformSettings} from '../src/lib/storage.ts';

test('automatic, lite and full layouts honour saved preference',()=>{
  assert.ok(useLiteLayout('auto',true));
  assert.ok(!useLiteLayout('auto',false));
  assert.ok(useLiteLayout('lite',false));
  assert.ok(!useLiteLayout('full',true));
  assert.equal(sanitizePlatformSettings({experience:'invalid'}).experience,'auto');
  assert.equal(sanitizePlatformSettings({experience:'lite'}).experience,'lite');
});
test('Lite camera target reduces pixels per second without changing desktop',()=>{
  const l=cameraBudget(true),f=cameraBudget(false);
  assert.deepEqual(f,{width:640,height:480,fps:30});
  assert.equal(l.width*l.height*l.fps/(f.width*f.height*f.fps),.45);
});
test('mobile canvas pixel budget holds through rotation and high pixel densities',()=>{
  for(const [w,h] of [[320,568],[390,844],[430,932],[768,1024],[1080,1920]]){
    for(const density of [1,2,3]){
      const ratio=canvasScale(w,h,density,true,true);
      assert.equal(ratio,canvasScale(h,w,density,true,true));
      assert.ok(ratio>0 && ratio<=1.35 && w*h*ratio**2<=850001);
    }
  }
  assert.equal(canvasScale(1080,720,2,false,false),2);
});

test('mobile launcher renders four games, accessible install and navigation without a game canvas',async()=>{
  const out=await build({entryPoints:['src/components/play/MobilePlay.tsx'],write:false,format:'cjs',
    platform:'node',bundle:true,external:['react','react-dom','lucide-react'],loader:{'.css':'empty'},
    plugins:[{name:'test-shell',setup(b){
      b.onResolve({filter:/MotionPlayContext$/},()=>({path:'context',namespace:'mock'}));
      b.onLoad({filter:/.*/,namespace:'mock'},()=>({contents:`
        export const useMotionPlay=()=>({settings:{theme:'dark',melody:'auto',uiSounds:true},
          resolvedTheme:'dark',dailyChallenges:{play:false},avatarPrefs:{top:'base'}});`}));
    }}]});
  const mod={exports:{}}, events={};
  const window={matchMedia:()=>({matches:false}),addEventListener:(key,listener)=>{events[key]=listener}};
  new Function('module','require','window','navigator',out.outputFiles[0].text)(mod,createRequire(import.meta.url),window,{userAgent:'iPhone'});
  const render=()=>renderToStaticMarkup(createElement(mod.exports.MobilePlay));
  const html=render();
  for(const word of ['catch','dodge','reach','flow','Add to Home Screen','Safari','Mobile navigation','Profile','Academy','Melody'])assert.ok(html.includes(word),word);
  assert.doesNotMatch(html,/<canvas|<video/);
  assert.equal(typeof events.beforeinstallprompt,'function');
  events.appinstalled();
  assert.doesNotMatch(render(),/Add to Home Screen/);
});
