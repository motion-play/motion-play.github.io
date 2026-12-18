import test from 'node:test';
import assert from 'node:assert/strict';
import { GestureReader } from '../src/lib/gestures.ts';

function pose(left=false,right=false) {
  const p=[];
  p[5]={x:380,y:180,score:.96};
  p[6]={x:260,y:180,score:.96};
  p[9]={x:410,y:left?90:305,score:.96};
  p[10]={x:230,y:right?90:305,score:.96};
  return p;
}
const low=pose(),both=pose(true,true),left=pose(true),right=pose(false,true);
function session(){
  const reader=new GestureReader();
  let time=0;
  const commands=[];
  function feed(p,n,mode='menu',delta=100) {
    let result;
    for(let i=0;i<n;i++){
      time+=delta;
      result=reader.read(p,time,mode);
      if(result.command)commands.push(result.command);
    }
    return result;
  }
  return {feed,commands};
}
test('neutral, stable hold, release and repeat for each command',()=>{
  const {feed,commands}=session();
  for(const p of [left,right,both]) {
    feed(low,6);
    const r=feed(p,8);
    assert.ok(r.progress>0 && r.progress<1);
    feed(p,60);
  }
  assert.deepEqual(commands,['previous','next','select']);
});
test('no commands during countdown, exercises, games or disabled state',()=>{
  for(const phase of ['game','exercise','countdown','off']){
    const {feed,commands}=session();
    feed(low,8);feed(both,10);
    for(const p of [left,right,both]){feed(low,7,phase);feed(p,30,phase);}
    feed(both,30);
    assert.deepEqual(commands,[]);
  }
});
test('raised hands on menu entry must first return to neutral',()=>{
  const {feed,commands}=session();
  feed(both,50);feed(low,2);feed(both,30);
  assert.deepEqual(commands,[]);
});
test('confidence loss, invalid coordinates and missing frames cancel a hold',()=>{
  const weak=pose(true,true);weak[10].score=.51;
  const bad=pose(true,true);bad[9].y=NaN;
  for(const p of [weak,bad,[]]){
    const {feed,commands}=session();
    feed(low,6);feed(both,10);feed(p,1);feed(both,16);
    assert.deepEqual(commands,[]);
  }
});
test('a stalled camera cannot confirm',()=>{
  const {feed,commands}=session();
  feed(low,6);feed(both,10);feed(both,1,'menu',800);feed(both,18);
  assert.deepEqual(commands,[]);
});
test('tutorial holds never carry over to a real menu',()=>{
  const {feed,commands}=session();
  feed(low,6,'lesson');feed(right,10,'lesson');feed(right,15);
  assert.deepEqual(commands,[]);
});
test('rapid arm changes and brief raises are ignored',()=>{
  const {feed,commands}=session();
  feed(low,8);feed(right,9);feed(left,9);feed(both,10);feed(low,10);
  assert.deepEqual(commands,[]);
});
