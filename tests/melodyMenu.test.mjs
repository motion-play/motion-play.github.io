import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

const bundle=await build({entryPoints:['src/components/play/MelodyMenu.tsx'],bundle:true,write:false,
  format:'cjs',platform:'node',external:['react','react-dom','lucide-react'],loader:{'.css':'empty'}});
const mod={exports:{}};
new Function('module','require',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url));
const {melodyPosition,MelodyMenu}=mod.exports;

test('melody panel fits phone, landscape, tablet and desktop viewport bounds',()=>{
  for(const [width,height] of [[320,568],[390,844],[844,390],[768,1024],[1280,720],[1440,900]]){
    const panel=Math.min(width-24,390);
    for(const top of [0,Math.floor(height/2),height-44]){
      for(const left of [0,width/2,width-120]){
        const pos=melodyPosition(width,height,{left,width:120,top,bottom:top+44},panel);
        const x=parseFloat(pos.left),h=parseFloat(pos.maxHeight);
        const y=pos.top==='auto'?height-parseFloat(pos.bottom)-h:parseFloat(pos.top);
        assert.ok(x>=12 && x+panel<=width-12 && y>=10 && y+h<=height-10);
      }
    }
  }
});
test('melody trigger identifies saved selection even when muted',()=>{
  const html=renderToStaticMarkup(createElement(MelodyMenu,{mode:'catch',value:'bells',soundOn:false,choose:()=>true}));
  assert.match(html,/Melody, Jingle Bells/);
  assert.match(html,/aria-expanded="false"/);
});
