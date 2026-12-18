import React from 'react';
import { Download, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../lib/pwa';

export const OfflineNoticeBanner: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div
      role="status"
      className="mp-offline fixed bottom-4 left-4 z-40 flex items-center gap-2 rounded-xl border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-2.5 text-xs font-semibold text-[var(--mp-ink)] shadow-lg"
    >
      <WifiOff className="h-4 w-4 text-amber-500" aria-hidden="true" />
      <span>Offline · Camera tracking may need a connection</span>
    </div>
  );
};

export const PWAInstallButton: React.FC<{ className?: string; label?: string }> = ({
  className = '',
  label = 'Install app',
}) => {
  const { isInstalled, promptInstall } = usePWAInstall();
  const [status, setStatus] = React.useState('');

  const help=React.useRef<HTMLDialogElement>(null);
  const apple=/iPad|iPhone|iPod/.test(navigator.userAgent) || (navigator.platform==='MacIntel' && navigator.maxTouchPoints>1);
  const handleClick = async () => {
    const outcome = await promptInstall();
    if (outcome === 'accepted') {
      setStatus('Installation requested.');
    } else if (outcome === 'unavailable') {
      help.current?.showModal();
    }
  };

  if (isInstalled) {
    return (
      <span className="text-xs font-semibold text-[var(--mp-muted)]">
        Installed as app
      </span>
    );
  }

  return (
    <div className="inline-flex flex-col items-start gap-1.5">
      <button
        type="button"
        onClick={handleClick}
        className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)] ${className}`}
      >
        <Download className="h-3.5 w-3.5" aria-hidden="true" />
        <span>{label}</span>
      </button>
      <dialog ref={help} className="mp-install" aria-label="Add MotionPlay to your home screen">
        <img src="/apple-touch-icon.png" alt="" width="68" height="68"/>
        <h2>Add MotionPlay</h2>
        {apple ? <ol>
          <li>Open this page in Safari.</li>
          <li>Tap Share, then Add to Home Screen.</li>
          <li>Turn on Open as Web App if shown, then tap Add.</li>
        </ol> : <ol>
          <li>Open MotionPlay in Chrome.</li>
          <li>Open the browser menu (⋮) and choose Add to Home screen or Install MotionPlay.</li>
          <li>Choose Install app or Create shortcut, then confirm.</li>
        </ol>}
        <p>Open the icon to jump into your games. Camera play may need an internet connection.</p>
        <button type="button" onClick={()=>help.current?.close()}>Got it</button>
      </dialog>
      {status && (
        <p role="status" className="text-xs text-[var(--mp-muted)]">
          {status}
        </p>
      )}
    </div>
  );
};
