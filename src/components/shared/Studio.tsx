import React, {useEffect, useId, useLayoutEffect, useRef, useState} from 'react';
import {GestureReader, initialReading, type Command, type Phase} from '../../lib/gestures';
import type {PoseKeypoint} from '../../types/motionplay';
import './studio.css';

const scenes = {
  catch:['#abff48','#194127'], dodge:['#55baff','#102f64'], reach:['#c494ff','#392457'],
  flow:['#65f3df','#10414b'], sunrise:['#ffd297','#604037'], strength:['#ff965d','#472522'],
  mobility:['#aaf6cc','#204641'],
};
export type Scene = keyof typeof scenes;

export const Studio = React.memo(function Studio({scene,lit=true,pulse=0}:{scene:Scene;lit?:boolean;pulse?:number}) {
  const id=useId().replace(/:/g,'');
  const [accent,wall]=scenes[scene];
  const calm=['sunrise','flow','mobility'].includes(scene);
  return <div aria-hidden="true" className={'mp-room '+(lit?'lit':'')} style={{'--lamp':accent,'--wall':wall} as React.CSSProperties}>
    <svg key={scene} viewBox="0 0 1200 760" preserveAspectRatio="none">
      <defs>
        <linearGradient id={id+'floor'} x2="0" y2="1">
          <stop stopColor={wall}/><stop offset="1" stopColor="#070b10"/>
        </linearGradient>
        <radialGradient id={id+'halo'}>
          <stop stopColor={accent} stopOpacity=".32"/><stop offset="1" stopColor={accent} stopOpacity="0"/>
        </radialGradient>
      </defs>
      <path d="M0 0L225 115H975L1200 0V760H0Z" fill="#060913" opacity=".33"/>
      <rect x="225" y="115" width="750" height="389" rx="9" fill={wall} opacity=".4"/>
      <ellipse cx="600" cy="413" rx="545" ry="330" fill={'url(#'+id+'halo)'}/>
      <g stroke={accent} fill="none">
        {calm ? <>
          <circle cx="600" cy="401" r={scene==='sunrise'?155:115} fill={accent} opacity=".12"/>
          {[0,1,2,3].map(i=><path key={i} d={`M0 ${390+i*27} Q240 ${280+i*40} 540 422 T1200 ${345+i*35}`} opacity=".18" strokeWidth="2"/>)}
        </> : scene==='reach' ? [100,180,265,367].map(r=><circle key={r} cx="600" cy="323" r={r} opacity=".14" strokeWidth="3"/>)
        : Array.from({length:11},(_,i)=><path key={i} d={`M${250+i*70} 122v378`} opacity=".085" strokeWidth="3"/>)}
        {[0,1].map(i=><g key={i} transform={i?'translate(1200 0) scale(-1 1)':''}>
          <path d="M0 0L225 115V504L0 645" opacity=".32" strokeWidth="2"/>
          {[30,108,169,211].map(x=><path key={x} d={`M${x} ${x*.48+32} L${x} ${600-x*.57}`} strokeWidth="5" opacity=".2"/>)}
          <path d="M25 38L219 134H448" strokeWidth="5" opacity=".48"/>
          {scene==='dodge' && [0,80,160].map(n=><path key={n} d={`M${240+n} 200l65 105 -65 105`} strokeWidth="14" opacity=".23"/>)}
          {scene==='catch' && [70,120,170].map(r=><circle key={r} cx="240" cy="410" r={r} opacity=".17" strokeWidth="4"/>)}
          {scene==='strength' && <path d="M255 480L400 150M315 480L460 150" strokeWidth="28" opacity=".2"/>}
        </g>)}
      </g>
      <path d="M0 645L225 504H975L1200 645V760H0Z" fill={'url(#'+id+'floor)'} stroke={accent} strokeOpacity=".36"/>
      <g stroke={accent} opacity=".13" fill="none">
        {Array.from({length:17},(_,i)=><path key={i} d={`M${600+(i-8)*46} 505L${600+(i-8)*150} 760`}/>)}
        {[521,548,590,653,745].map(y=><path key={y} d={`M${Math.max(0,225-(y-504)*1.55)} ${y}H${Math.min(1200,975+(y-504)*1.55)}`}/>)}
      </g>
      <ellipse cx="600" cy="596" rx="430" ry="112" fill={'url(#'+id+'halo)'}/>
      <ellipse cx="600" cy="597" rx="275" ry="48" fill="#020509" opacity=".28" stroke={accent} strokeWidth="3"/>
      <image href="/assets/aistudio/motionplay-mark_e403c236.png" x="570" y="132" width="60" height="60" opacity=".26"/>
    </svg>
    <div className="mp-air"/>
    {pulse>0 && <div key={pulse} className="mp-glow"/>}
  </div>;
});

const lessons = [
  ['next','Raise your right hand above your shoulder. Keep your left hand down.'],
  ['previous','Now raise your left hand and keep your right hand down.'],
  ['select','Raise both hands above your shoulders to confirm.'],
] as const;

export function useHands(phase:Phase,onCommand:(c:Command)=>void, speak?:(text:string)=>void) {
  const [reader]=useState(()=>new GestureReader());
  const [reading,setReading]=useState(initialReading);
  const [step,setStep]=useState(0);
  const [retry,setRetry]=useState(false);
  const current=useRef({phase,onCommand,step});
  useLayoutEffect(()=>{
    current.current={phase,onCommand,step};
  });
  useLayoutEffect(()=>{
    reader.reset();
    setReading(initialReading);
    setStep(0);
    setRetry(false);
  },[phase]);
  function feed(points:PoseKeypoint[]) {
    const {phase,onCommand,step}=current.current;
    if(phase!=='lesson' && phase!=='menu') return;
    const next=reader.read(points,performance.now(),phase);
    setReading(old=>old.cue===next.cue && old.progress===next.progress?old:next);
    if (!next.command) return;
    if (phase==='lesson') {
      const correct=lessons[step]?.[0]===next.command;
      setRetry(!correct);
      if(correct) setStep(n=>Math.min(n+1,lessons.length));
    }
    else onCommand(next.command);
  }
  const lesson=phase==='lesson';
  const done=lesson && step===lessons.length;
  const instruction = done ? 'You’ve mastered all three gestures.' : lessons[step]?.[1];
  useEffect(()=>{
    if(lesson && instruction) speak?.(done ? instruction : 'Lower both hands. '+instruction+' Hold for one second.');
  },[lesson,instruction,speak,done]);
  const hints=<div className="mp-hands">
    <strong aria-live="polite">{lesson ? done ? 'You’ve mastered all three gestures.' : `Practice ${step+1}/3 · ${lessons[step][1]}`
      : 'Left hand · Previous　 Right hand · Next　 Both · Confirm'}</strong>
    {!done && retry && <p>Try again. Follow the hand cue above.</p>}
    {!done && <><p>Hold for one second. Lower both hands between actions.</p>
      <div className="mp-meter" role="status">
        <span aria-hidden="true" style={{background:`conic-gradient(#8ef012 ${reading.progress*360}deg,#ffffff30 0)`}}/>
        {reading.cue}
      </div></>}
  </div>;
  return {feed,hints,done};
}
