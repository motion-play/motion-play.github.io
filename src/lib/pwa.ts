import { useCallback, useEffect, useState } from 'react';

interface BeforeInstallPromptEvent extends Event {
  prompt: () => Promise<void>;
  userChoice: Promise<{ outcome: 'accepted' | 'dismissed' }>;
}

// Capture the one-use browser event even before a lazy page mounts.
let installEvent: BeforeInstallPromptEvent | null = null;
let installed = window.matchMedia('(display-mode: standalone)').matches ||
  (navigator as Navigator & {standalone?: boolean}).standalone === true;
const listeners=new Set<()=>void>();
const publish=()=>listeners.forEach(fn=>fn());
window.addEventListener('beforeinstallprompt',event=>{
  event.preventDefault();
  installEvent=event as BeforeInstallPromptEvent;
  publish();
});
window.addEventListener('appinstalled',()=>{
  installed=true;
  installEvent=null;
  publish();
});

export function usePWAInstall(){
  const [,refresh]=useState(0);
  useEffect(()=>{
    const notify=()=>refresh(n=>n+1);
    listeners.add(notify);
    notify();
    return ()=>{listeners.delete(notify);};
  },[]);
  const promptInstall=useCallback(async():Promise<'accepted'|'dismissed'|'unavailable'>=>{
    const event=installEvent;
    if(!event)return 'unavailable';
    installEvent=null;
    publish();
    try{
      await event.prompt();
      return (await event.userChoice).outcome;
    }catch{return 'unavailable';}
  },[]);
  return {canInstall:Boolean(installEvent)&&!installed,isInstalled:installed,promptInstall};
}

export function useOnlineStatus(): boolean {
  const [isOnline, setIsOnline] = useState<boolean>(
    typeof navigator !== 'undefined' ? navigator.onLine : true,
  );

  useEffect(() => {
    const goOnline = () => setIsOnline(true);
    const goOffline = () => setIsOnline(false);

    window.addEventListener('online', goOnline);
    window.addEventListener('offline', goOffline);
    return () => {
      window.removeEventListener('online', goOnline);
      window.removeEventListener('offline', goOffline);
    };
  }, []);

  return isOnline;
}
