import { ChristmasGreeting } from '../shared/ChristmasGreeting';
import { Waitlist } from '../shared/Waitlist';
import { SocialLinks } from '../shared/SocialLinks';
import { MyProgress,usePass } from './MyProgress';
import {lazy,Suspense,useState,useEffect} from 'react';
import {ArrowUpRight,BookOpen,Check,Gamepad2,Home,UserRound,ChevronRight} from 'lucide-react';
import {useMotionPlay} from '../../context/MotionPlayContext';
import {BrandLogo,ThemeCycleButton,SoundToggleButton} from '../shared/BrandControls';
import {PWAInstallButton} from '../shared/PwaControls';
import {readBestScore} from '../../lib/storage';
import {AVATAR_WARDROBE} from '../../data/motionplayData';
import type {GameMode} from '../../types/motionplay';
import {MelodyMenu} from './MelodyMenu';
import './phone.css';

const Arena=lazy(()=>import('./PlayHeroCanvas').then(m=>({default:m.PlayHeroCanvas})));
const games=[
  ['catch','Gold gives +5','#a2f638'],
  ['dodge','Dodge the waves','#86bbff'],
  ['reach','Aim for the centre','#c5a1ff'],
  ['flow','Match the poses','#77e6cf'],
] as const;

function Art({mode}:{mode:GameMode}){
  return <svg viewBox="0 0 160 92" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="6" strokeLinecap="round">
    {mode==='catch'?<g transform="rotate(-22 80 45)">
      <path d="M19 35h27M6 49h43M31 63h15"/>
      <circle cx="95" cy="46" r="34" fill="currentColor"/>
      <path d="M62 45q34 23 65 1M92 13q-21 32 4 66M72 23q33 5 46 41" stroke="#a2f638" strokeWidth="4"/>
    </g>:mode==='dodge'?<g transform="skewX(-20)" fill="currentColor" stroke="none">
      <rect x="40" y="8" width="27" height="49" rx="9"/>
      <circle cx="94" cy="41" r="16"/>
      <rect x="121" y="34" width="27" height="49" rx="9"/>
      <path d="M94 67v14" stroke="currentColor"/>
    </g>:mode==='reach'?<g>
      {[11,25,39].map(r=><circle key={r} cx="84" cy="46" r={r} strokeWidth={r===11?12:4}/>)}
      <path d="M23 76L84 46" strokeWidth="9"/>
    </g>:<g>{[0,15,30].map(y=><path key={y} transform={'translate(0 '+y+')'} d="M10 40Q38 0 79 30T150 15"/>)}</g>}
  </svg>
}

export function MobilePlay(){
  const {settings,updateSettings,dailyChallenges,setSection,avatarPrefs}=useMotionPlay();
  const member=usePass();
  const [page,setPage]=useState<'home'|'games'|'profile'>('home');
  const [game,setGame]=useState<GameMode|null>(null);
  const [full,setFull]=useState(false);
  const [last,setLast]=useState<GameMode>('catch');
  useEffect(()=>{
    const change=()=>setFull(Boolean(document.fullscreenElement));
    document.addEventListener('fullscreenchange',change);
    return ()=>document.removeEventListener('fullscreenchange',change);
  },[]);
  useEffect(()=>{
    const back=()=>{
      setGame(history.state?.motionPlayGame??null);
      if(document.fullscreenElement)void document.exitFullscreen().catch(()=>{});
    };
    window.addEventListener('popstate',back);
    return ()=>window.removeEventListener('popstate',back);
  },[]);
  const start=(m:GameMode)=>{
    try{ history.pushState({motionPlayGame:m},''); }catch{ /* Embedded preview without history access. */ }
    setLast(m);setGame(m);window.scrollTo(0,0);
  };
  const exit=()=>{
    if(history.state?.motionPlayGame)history.back();
    else setGame(null);
  };
  if(game)return <Suspense fallback={<div className="mp-phone">Opening {game}…</div>}>
    <Arena mobile initialMode={game} onExit={exit} full={full} holdIntro={false}
      countdownValue={null} readyPromptMode={null} onScrollToStory={exit}/>
  </Suspense>;
  const next=(p:typeof page)=>{setPage(p);window.scrollTo(0,0);};
  const shirt=AVATAR_WARDROBE.find(i=>i.id===avatarPrefs.top)?.color??'#8ef012';
  return <div className="mp-phone">
    <header><BrandLogo/><div><SoundToggleButton compact/><ThemeCycleButton/></div></header>
    <main>
      {page==='home' && <div className="mt-4 flex justify-center"><ChristmasGreeting /></div>}
      {page==='profile'?<>
        <h1>{settings.name || 'Your profile'}</h1>
        <section className="mp-phone-profile">
          {member && <svg width="88" height="88" viewBox="0 0 100 100" role="img" aria-label="Avatar preview">
            <circle cx="50" cy="50" r="50" fill="var(--mp-sage)"/>
            <path d="M14 83 Q50 32 86 83 Q50 115 14 83" fill={shirt}/>
            <circle cx="50" cy="43" r="25" fill={avatarPrefs.skin}/>
            <path d="M24 42 Q20 8 53 13 Q79 13 76 42 L63 31 Q42 41 24 42" fill={avatarPrefs.hair}/>
            {avatarPrefs.band==='band'&&<path d="M24 35H76" stroke="#1677ff" strokeWidth="7"/>}
            <path d="M41 45v3m18-3v3m-14 7q5 5 10 0" stroke="#191919" fill="none" strokeWidth="3" strokeLinecap="round"/>
          </svg>}
          <button onClick={()=>setSection('avatar')}>{member?'Open 3D Avatar Lab':'Avatar Lab · Academy membership'} <ArrowUpRight/></button>
        </section>
        <MyProgress/>
        <h2>Personal bests</h2>
        {games.map(([m])=><button className="mp-phone-link" key={m} onClick={()=>start(m)}><span>{m}</span><b>{readBestScore(m)}</b><ChevronRight/></button>)}
        <h2>Experience</h2>
        <div className="mp-experience">{(['auto','lite','full'] as const).map(experience=>
          <button key={experience} aria-pressed={settings.experience===experience} onClick={()=>updateSettings({experience})}>{experience}</button>)}</div>
        <p>Auto adapts to your screen. Lite reduces effects and camera workload. Full opens the complete website.</p>
        <PWAInstallButton label="Add to Home Screen"/>
      </>:<>
        <div className="mp-phone-heading"><h1>{page==='home'?'Let’s play.':'Games'}</h1>
          <MelodyMenu mode={last} value={settings.melody} soundOn={false} choose={melody=>updateSettings({melody})}/></div>
        <p>Play by touch or prop up your phone for camera play.</p>
        <MyProgress/>
        <div className="mp-phone-cards">
          {games.map(([mode,hint,colour])=><button key={mode} style={{background:colour}} onClick={()=>start(mode)}>
            <span>{mode}<ArrowUpRight/></span><Art mode={mode}/>
            <small>{mode==='flow'?'Camera required':hint}</small>
          </button>)}
        </div>
        {page==='home'?<>
          <button className="mp-phone-link" onClick={()=>start(last)}>
            {dailyChallenges.play?<Check/>:<Gamepad2/>}
            <span>{dailyChallenges.play?'Daily challenge complete':'Daily challenge'}<small>{dailyChallenges.play?'Play another round':'Score 3 points in any game'}</small></span><ChevronRight/>
          </button>
          <PWAInstallButton label="Add to Home Screen"/>
        </>:<>
          <h2>How to play</h2>
          <p>Drag your finger to move. For hands-free play, choose Camera and stand where your shoulders and hands are visible. In Flow, hold both hands inside the rings.</p>
          <p>Tap the speaker to play one note for every success. Choose Melody to change the tune.</p>
        </>}
      </>}
      {page==='home' && <section className="mt-8 text-center">
        <h2>Get early access</h2>
        <Waitlist />
      </section>}
      <footer className="mt-6 flex justify-center border-t border-[var(--mp-line)] pt-4"><SocialLinks /></footer>
    </main>
    <nav aria-label="Mobile navigation">
      <button aria-current={page==='home'?'page':undefined} onClick={()=>next('home')}><Home/>Home</button>
      <button aria-current={page==='games'?'page':undefined} onClick={()=>next('games')}><Gamepad2/>Play</button>
      <button onClick={()=>setSection('academy')}><BookOpen/>Academy</button>
      <button aria-current={page==='profile'?'page':undefined} onClick={()=>next('profile')}><UserRound/>Profile</button>
    </nav>
  </div>
}
