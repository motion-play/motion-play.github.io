import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {createRequire} from 'node:module';
import {existsSync} from 'node:fs';

test('all studio scenes render unique SVG with resolved lighting and brand assets',async()=>{
  const result=await build({entryPoints:['src/components/shared/Studio.tsx'],write:false,
    bundle:true,format:'cjs',platform:'node',external:['react'],loader:{'.css':'empty'}});
  const mod={exports:{}};
  const require=createRequire(import.meta.url);
  const load=new Function('module','require',result.outputFiles[0].text);
  load(mod,require);
  const scenes=new Set();
  for(const scene of ['catch','reach','dodge','flow','strength','sunrise','mobility']){
    const html=renderToStaticMarkup(createElement(mod.exports.Studio,{scene,pulse:1}));
    assert.match(html,/mp-room lit/);
    assert.match(html,/mp-glow/);
    assert.doesNotMatch(html,/NaN|undefined/);
    for(const [,id] of html.matchAll(/url\(#([^)]+)\)/g)) assert.ok(html.includes('id="'+id+'"'));
    assert.ok(existsSync('public'+html.match(/href="([^"]+\.png)"/)[1]));
    scenes.add(html);
  }
  assert.equal(scenes.size,7);
});
