import test from 'node:test';
import assert from 'node:assert/strict';
import { freshFrame, PoseTracker, FramePacer, playContinuity } from '../src/lib/tracking.ts';
import { SquatTracker, CircleTracker } from '../src/lib/geometry.ts';

function pose(scale=1,offset=0) {
  return Array.from({length:17},(_,i)=>({
    x:320+offset+(i%2?1:-1)*scale*(i===9||i===10?145:65),
    y:190+scale*([ -90,-90,-90,-90,-90,0,0,80,80,140,140,140,140,200,200,260,260 ][i]),
    score:0.95
  }));
}
function warm(mode='catch',points=pose()) {
  const tracker=new PoseTracker();
  let state;
  for(let i=0;i<=5;i++) state=tracker.update(points,640,480,i*100,mode);
  return {tracker,state};
}
test('view scale and vertical centre follow projected body size and position',()=>{
  const near=warm('reach',pose(1.25)).state;
  const far=warm('reach',pose(0.7).map(p=>({...p,y:p.y+50}))).state;
  assert.ok(near.ready && far.ready && far.gain>near.gain && far.centerY>near.centerY);
});
test('initial framing and moving calibration give guidance',()=>{
  assert.match(warm('dodge',pose(1,150)).state.message,/Centre/);
  assert.match(warm('flow',pose(.3)).state.message,/closer/);
  assert.match(warm('catch',pose(2.5)).state.message,/back/);
  const t=new PoseTracker();
  t.update(pose(),640,480,0,'catch');
  assert.match(t.update(pose(1,80),640,480,100,'catch').message,/steady/);
});
test('leaning during dodge does not move the calibration anchor',()=>{
  const {tracker,state}=warm('dodge');
  const lean=tracker.update(pose(1,170),640,480,600,'dodge');
  assert.ok(lean.ready);
  assert.equal(lean.centerX,state.centerX);
});
test('missing joints pause only relevant modes',()=>{
  const p=pose(); p[9].score=.1;
  for(const mode of ['flow',7,'avatar']) assert.equal(warm(mode,p).state.ready,false);
  for(const mode of ['reach','catch','dodge',5]) assert.equal(warm(mode,p).state.ready,true);
  p[10].x=NaN;
  assert.equal(warm('catch',p).state.ready,false);
});
test('games recover on the first usable frame, while mode changes still recalibrate',()=>{
  for(const mode of ['catch','flow','reach','dodge']){
    const {tracker:t,state}=warm(mode);
    assert.equal(t.update([],640,480,600,mode).ready,false);
    assert.equal(t.update(pose(),640,480,700,mode).ready,true);
    assert.equal(t.update([],640,480,3200,mode).ready,false);
    const recovered=t.update(pose(1,150),640,480,3300,mode);
    assert.equal(recovered.ready,true);
    assert.equal(recovered.centerX,state.centerX);
  }
  assert.equal(warm().tracker.update(pose(),640,480,600,'reach').ready,false);
  assert.equal(warm(7).tracker.update(pose(),640,480,1600,7).ready,false);
});
test('one wrist controls Catch and Reach even when shoulders leave view',()=>{
  const p=pose();
  for (const i of [5,6,9])p[i].score=0;
  for(const mode of ['catch','reach','dodge','flow']){
    assert.equal(warm(mode).tracker.update(p,640,480,533,mode).ready,['catch','reach'].includes(mode));
  }
});
test('a lost sample can glide briefly but never score',()=>{
  assert.deepEqual(playContinuity(1100,1000,true),{scoring:true,glide:false,speed:1});
  assert.deepEqual(playContinuity(1150,1000,false),{scoring:false,glide:true,speed:.25});
  assert.equal(playContinuity(1300,1000,false).speed,0);
  assert.equal(playContinuity(1600,1000,true).scoring,false);
  assert.equal(playContinuity(50,0,false).glide,false);
});
test('damp small jitter and follow a sudden reach',()=>{
  const {tracker:t}=warm();
  const p=pose(),x=p[9].x;
  p[9].x+=1;
  assert.ok(t.update(p,640,480,533,'catch').points[9].x-x<.7);
  p[9].x=x+100;
  assert.ok(t.update(p,640,480,566,'catch').points[9].x-x>95);
});
test('pacing backs off and recovers',()=>{
  const p=new FramePacer();
  for(let i=0;i<25;i++)p.record(100);
  assert.ok(p.interval>=100 && p.interval<=106);
  for(let i=0;i<25;i++)p.record(10);
  assert.equal(p.interval,32);
});
function squats(angles) {
  const t=new SquatTracker();
  return angles.filter((a,i)=>{
    const p=pose();
    p[12].score=0;
    p[11]={x:385+70*Math.sin(a*Math.PI/180),y:390+70*Math.cos(a*Math.PI/180),score:a?1:0};
    return t.update(p,i*100);
  }).length;
}
const up=[175,173,171,170], low=[110,105,100,111];
test('complete squat cycles count once each',()=>assert.equal(squats([...up,...low,...up,...low,...up]),2));
test('partial, interrupted and noisy squats earn no reps',()=>{
  for (const seq of [low,[...up,100],[...up,135,137,134],[...up,...low,0]]) assert.equal(squats([...seq,...up]),0);
});
test('camera filter and circle counter work together',()=>{
  const t=new PoseTracker(), c=new CircleTracker();
  let n=0;
  for(let i=-10;i<=64;i++) {
    const p=pose(), a=Math.max(0,i)*Math.PI/16;
    for(const j of [9,10]) {
      p[j].x+=40*Math.cos(a)*(j===9?1:-1);
      p[j].y+=40*Math.sin(a);
    }
    const state=t.update(p,640,480,i*60+600,7);
    if(state.ready && c.update(state.points,i*60+600)) n++;
  }
  assert.equal(n,2);
});

test('periodic borderline wrist readings do not trap the user in calibration',()=>{
  for(const mode of ['flow','avatar',7]){
    const t=new PoseTracker();
    let ready=0;
    for(let i=0;i<300;i++){
      const p=pose();
      if(i%8===7)p[9].score=.4;
      const r=t.update(p,640,480,i*1000/30,mode);
      if(r.ready)ready++;
      if(i%8===7)assert.ok(r.points[9].score<.6);
    }
    assert.ok(ready>=285);
  }
});
test('confidence tolerance expires and never substitutes a missing or jumping hand',()=>{
  const p=pose();
  p[9].score=.4;
  const t=warm('flow').tracker;
  assert.ok(t.update(p,640,480,533,'flow').ready);
  assert.ok(!t.update(p,640,480,610,'flow').ready);
  p[9].x+=80;
  assert.ok(!warm('flow').tracker.update(p,640,480,533,'flow').ready);
  p[9].score=.01;
  assert.ok(!warm('flow').tracker.update(p,640,480,533,'flow').ready);
});
test('slow but consistent cameras can still calibrate',()=>{
  const t=new PoseTracker();
  for(let i=0;i<6;i++)t.update(pose(),640,480,i*270,'catch');
  assert.ok(t.update(pose(),640,480,1620,'catch').ready);
});
test('avatar follows visible joints when one wrist disappears but stops for torso loss',()=>{
  const {tracker}=warm('avatar');
  const p=pose();p[9].score=0;
  assert.ok(tracker.update(p,640,480,533,'avatar').ready);
  p[11].score=0;
  assert.ok(!tracker.update(p,640,480,566,'avatar').ready);
});
test('25ms inference fits a 30fps camera budget',()=>{
  const f=new FramePacer();
  for(let i=0;i<100;i++)f.record(25);
  assert.ok(f.interval<1000/30);
});

test('close approaches are advisory during every game and never stop the round',()=>{
  for (const mode of ['catch','reach','flow','dodge']) {
    const {tracker,state}=warm(mode);
    const close=pose();
    close[5].x=495; close[6].x=145;
    for(let i=0;i<45;i++){
      const frame=tracker.update(close,640,480,600+i*100,mode);
      assert.ok(frame.ready,mode+' '+frame.message);
      assert.equal(frame.gain,state.gain);
      assert.equal(frame.centerX,state.centerX);
      assert.equal(frame.message.startsWith('Tip'),i>=8 && i<33);
    }
    const turn=pose(.3);
    assert.ok(tracker.update(turn,640,480,5100,mode).ready);
  }
});
test('close-up guidance never overrides a real tracking loss',()=>{
  const {tracker}=warm('flow');
  const close=pose();
  close[5].x=495; close[6].x=145;
  for(let i=0;i<12;i++)tracker.update(close,640,480,600+i*100,'flow');
  close[9].score=0;
  const lost=tracker.update(close,640,480,1800,'flow');
  assert.equal(lost.ready,false);
  assert.match(lost.message,/hands/);
  assert.equal(warm('catch',close).state.ready,false);
});

test('stalled camera ignores advancing clock and recovers with the next presented frame',()=>{
  assert.equal(freshFrame(23,23,25,10),false);
  assert.equal(freshFrame(24,23,25,25),true);
  assert.equal(freshFrame(-1,-1,10,10),false);
  assert.equal(freshFrame(-1,-1,11,10),true);
});
