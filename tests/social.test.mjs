import test from 'node:test';
import assert from 'node:assert/strict';
import {build} from 'esbuild';
import {createRequire} from 'node:module';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('social logos link to the official MotionPlay accounts with accessible names',async()=>{
  const bundle=await build({entryPoints:['src/components/shared/SocialLinks.tsx'],bundle:true,write:false,
    format:'cjs',platform:'node',external:['react']});
  const mod={exports:{}};
  new Function('module','require',bundle.outputFiles[0].text)(mod,createRequire(import.meta.url));
  const html=renderToStaticMarkup(createElement(mod.exports.SocialLinks));
  const links=html.match(/<a .*?<\/a>/g);
  assert.equal(links.length,3);
  assert.ok(links.some(l=>l.includes('mailto:motionplaygame@gmail.com')));
  for(const [name,url] of [['LinkedIn','https://www.linkedin.com/company/motion-play-game'],['X','https://x.com/MotionPlayGame']]){
    const link=links.find(l=>l.includes('href="'+url+'"'));
    assert.ok(link?.includes('aria-label="MotionPlay on '+name+' (opens in a new tab)"'));
    assert.match(link,/<svg .*?<path/);
    assert.match(link,/target="_blank" rel="noopener noreferrer"/);
  }
});
