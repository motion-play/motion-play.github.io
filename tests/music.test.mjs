import test from 'node:test';
import assert from 'node:assert/strict';
import { Melody, GameMusic, instrument, songs, songFor, ratio } from '../src/lib/gameMusic.ts';
import {sanitizePlatformSettings} from '../src/lib/storage.ts';

test('Christmas rotation uses local month and respects explicit choices',()=>{
  const december=new Date(2026,11,1), jan=new Date(2027,0,1);
  for(const mode of ['catch','dodge','reach','flow']){
    assert.ok(['bells','halls','wish'].includes(songFor(mode,'auto',december)));
    assert.ok(['star','joy','elise','danube'].includes(songFor(mode,'auto',jan)));
    assert.equal(songFor(mode,'star',december),'star');
  }
  assert.equal(sanitizePlatformSettings({theme:'dark'}).melody,'basic');
  assert.equal(sanitizePlatformSettings({melody:'constructor'}).melody,'basic');
  assert.equal(sanitizePlatformSettings({melody:'wish'}).melody,'wish');
});
test('every melody loops; a miss preserves the next lead note',()=>{
  for(const [song,notes] of Object.entries(songs)){
    const m=new Melody();
    for(let i=0;i<=notes.length;i++){
      if(i===4)m.miss();
      const lead=m.hit(song,i*.4)[0];
      assert.equal(lead.pitch,Math.abs(notes[i%notes.length]));
      assert.equal(lead.delay,0);
    }
  }
});
test('chords, best flourish and bounded scheduling under a burst',()=>{
  const m=new Melody();
  for(const n of [1,1,2,2,3,5]){
    const v=m.hit('bells',0,n===5);
    assert.equal(v.length,n);assert.ok(v[0].delay<=.14);
  }
  assert.equal(m.hit('bells',6).length,1);
});
test('four distinct instruments have finite samples and headroom',()=>{
  const peaks=new Set();
  for(const mode of ['catch','dodge','reach','flow']){
    const data=instrument(mode);
    const peak=data.reduce((p,v)=>Math.max(p,Math.abs(v)),0);
    assert.ok(peak>.08 && peak<.5);
    peaks.add(peak);
  }
  assert.equal(peaks.size,4);
  assert.equal(ratio(81),2);
});
test('audio sources stay bounded and are stopped on mute',()=>{
  const active=new Set();
  const ac={state:'running',currentTime:0,
    createDynamicsCompressor:()=>({connect(){},threshold:{},knee:{},ratio:{},attack:{},release:{}}),
    createBuffer:(_,size)=>({getChannelData:()=>new Float32Array(size)}),
    createGain:()=>({connect(){},disconnect(){},gain:{setValueAtTime(){},setTargetAtTime(){}}}),
    createBufferSource:()=>({playbackRate:{},connect(){},disconnect(){},
      start(){active.add(this)},stop(time){if(time===undefined)active.delete(this)}})};
  const player=new GameMusic(ac);
  for(let i=0;i<30;i++)player.hit('catch','bells',true);
  assert.equal(active.size,20);
  player.silence();assert.equal(active.size,0);
});

test('changing the game tune preserves other preferences and starts the new tune on its first note',()=>{
  const settings=sanitizePlatformSettings({theme:'light',voice:true,uiSounds:false,melody:'bells'});
  const next=sanitizePlatformSettings({...settings,melody:'elise'});
  assert.deepEqual(next,{...settings,melody:'elise'});
  const m=new Melody();
  m.hit('bells',0);
  assert.equal(m.hit(next.melody,1)[0].pitch,76);
});

test('Basic gives a single consistent short hit without playing a phrase',()=>{
  const melody=new Melody();
  assert.equal(sanitizePlatformSettings({melody:'auto'}).melody,'auto');
  assert.equal(sanitizePlatformSettings({melody:'basic'}).melody,'basic');
  const first=melody.hit('basic',0);
  assert.equal(first.length,1);
  assert.ok(first[0].length<.2);
  for(let i=1;i<25;i++){
    assert.deepEqual(melody.hit('basic',i*.05,true),first);
    assert.equal(melody.index,0);
  }
});

import { dodgeBeat } from '../src/lib/gameMusic.ts';
test('Dodge follows each tune, holds phrase endings and loops in gentle mode too',()=>{
  assert.equal(dodgeBeat('basic',0,false),null);
  for(const [song,notes] of Object.entries(songs)){
    for(const gentle of [true,false]){
      notes.forEach((note,i)=>{
        const beat=dodgeBeat(song,i+notes.length,gentle);
        assert.equal(beat.note,note);
        assert.equal(beat.interval,beat.travel/(note<0?2:4));
      });
    }
    assert.ok(dodgeBeat(song,0,true).travel>dodgeBeat(song,0,false).travel);
  }
});

import { instrumentFor } from '../src/lib/gameMusic.ts';
test('arrangements follow game, song and local season',()=>{
  for(const mode of ['catch','dodge','reach','flow']){
    const choices=new Set(Object.keys(songs).map(song=>instrumentFor(mode,song)));
    assert.ok(choices.size>1);
    for(const date of [new Date(2026,11,2),new Date(2027,0,2)]){
      assert.equal(instrumentFor(mode,'auto',date),instrumentFor(mode,songFor(mode,'auto',date)));
    }
  }
  assert.equal(instrumentFor('catch','star'),'Music box');
  assert.equal(instrumentFor('dodge','star'),'Marimba');
  assert.equal(instrumentFor('dodge','elise'),'Soft piano');
});

test('Dodge plays every tune at its original tempo with Gentle off',()=>{
  for(const [song,bpm] of Object.entries({bells:136,halls:132,wish:126,joy:120,star:108,elise:148,danube:138})){
    assert.equal(dodgeBeat(song,0,false).interval,60/bpm);
  }
});
