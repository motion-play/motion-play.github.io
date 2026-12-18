import { Membership, usePass } from './components/play/MyProgress';
/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Component, lazy, Suspense, useSyncExternalStore, useLayoutEffect, type ReactNode } from 'react';
import { MotionPlayProvider, useMotionPlay } from './context/MotionPlayContext';
import { phoneQuery, useLiteLayout } from './lib/mobile';
const phone=window.matchMedia(phoneQuery);
function subscribe(fn:()=>void){
  phone.addEventListener('change',fn);
  return ()=>phone.removeEventListener('change',fn);
}
const PlayView=lazy(()=>import('./components/play/PlayView').then(m=>({default:m.PlayView})));
const MobilePlay=lazy(()=>import('./components/play/MobilePlay').then(m=>({default:m.MobilePlay})));
import { OfflineNoticeBanner } from './components/shared/PwaControls';

const AcademyShell = lazy(() =>
  import('./components/academy/AcademyShell').then((m) => ({ default: m.AcademyShell })),
);
const AvatarLabView = lazy(() =>
  import('./components/avatar/AvatarLabView').then((m) => ({ default: m.AvatarLabView })),
);

class OptionalView extends Component<{children:ReactNode;back:()=>void}> {
  state={failed:false};
  static getDerivedStateFromError(){return {failed:true};}
  render(){
    if(!this.state.failed)return this.props.children;
    return <main className="mx-auto max-w-lg p-8">
      <h1 className="text-4xl">Avatar Lab couldn’t load</h1>
      <p className="my-4">Check your connection, then reload to try again.</p>
      <button className="rounded-full bg-[#8ef012] text-black px-6 py-3" onClick={this.props.back}>Back to Play</button>
    </main>;
  }
}

function SectionFallback() {
  return (
    <div
      role="status"
      aria-live="polite"
      className="flex min-h-screen items-center justify-center bg-[var(--mp-bg)] text-sm font-medium text-[var(--mp-muted)]"
    >
      Loading studio…
    </div>
  );
}

function MotionPlayRouter() {
  const { section,settings,setSection } = useMotionPlay();
  const member=usePass();
  const small=useSyncExternalStore(subscribe,()=>phone.matches);
  const lite=useLiteLayout(settings.experience,small);
  useLayoutEffect(()=>{document.documentElement.dataset.lite=String(lite);},[lite]);

  if(section!=='play' && !member)return <Membership avatar={section==='avatar'} back={()=>setSection('play')}/>;
  return (
    <>
      <OfflineNoticeBanner />
      {section === 'play' && <Suspense fallback={<SectionFallback/>}>{lite?<MobilePlay/>:<PlayView/>}</Suspense>}
      {section !== 'play' && (
        <Suspense fallback={<SectionFallback />}>
          {section === 'academy' && <AcademyShell />}
          {section === 'avatar' && <OptionalView back={()=>setSection('play')}><AvatarLabView /></OptionalView>}
        </Suspense>
      )}
    </>
  );
}

export default function App() {
  return (
    <MotionPlayProvider>
      <MotionPlayRouter />
    </MotionPlayProvider>
  );
}
