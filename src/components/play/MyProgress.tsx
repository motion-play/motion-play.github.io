import { createPortal } from 'react-dom';
import { useEffect, useRef, useState, useSyncExternalStore } from 'react';
import { ChartNoAxesColumn, X } from 'lucide-react';
import { level, playStore, modes } from '../../lib/playProgress';
import { readBestScore } from '../../lib/storage';
import './progress.css';

export function usePass() {
  return useSyncExternalStore(playStore.listen, playStore.preview, playStore.preview);
}
export function useProgress() {
  return useSyncExternalStore(playStore.listen, playStore.get, playStore.get);
}
export function Membership({ back, avatar = false }: { back: () => void; avatar?: boolean }) {
  return (
    <main className="mp-pass">
      <div>
        <img src="/assets/aistudio/motionplay-mark_e403c236.png" width="60" alt="MotionPlay" />
        <h1>{avatar ? 'Avatar Lab is part of Academy' : 'Choose how you play'}</h1>
        <p>Your free games and earned rewards stay yours on this device.</p>
        <div className="mp-plans">
          <section>
            <small>Free</small>
            <h2>Play</h2>
            <ul>
              <li>Catch, Dodge, Reach and Flow</li>
              <li>Camera play, touch controls and all melodies</li>
              <li>XP, levels, badges and challenges</li>
            </ul>
            <button onClick={back}>Back to free play</button>
          </section>
          <section>
            <small>Paid membership · Coming soon</small>
            <h2>Academy</h2>
            <ul>
              <li>Everything in Play</li>
              <li>Exercise studio and guided programmes</li>
              <li>Learning Lab and training history</li>
              <li>3D Avatar Lab and wardrobe rewards</li>
            </ul>
            <button className="accent" onClick={() => playStore.setPreview(true)}>
              Preview {avatar ? 'Avatar Lab' : 'Academy'}
            </button>
          </section>
        </div>
        <p>Preview access lasts until you end it or reload. No payment or subscription is taken.</p>
      </div>
    </main>
  );
}

export function MyProgress({ onOpen, onClose }: { onOpen?: () => void; onClose?: () => void }) {
  const p = useProgress();
  const ref = useRef<HTMLDialogElement>(null);
  const [open, setOpen] = useState(false);
  const badges = [
    ['First move', p.hits >= 1],
    ['Golden touch', p.gold >= 1],
    ['All four games', p.mask === 15],
    ['100 successes', p.hits >= 100],
  ] as const;
  useEffect(() => {
    if (open) ref.current?.showModal();
  }, [open]);
  return (
    <>
      <button
        className="mp-progress-button"
        aria-haspopup="dialog"
        onClick={() => {
          playStore.refresh();
          setOpen(true);
          onOpen?.();
        }}
      >
        <ChartNoAxesColumn size={18} /> My Progress <b>Lv {level(p.xp)}</b>
      </button>
      {open &&
        createPortal(
          <dialog
            className="mp-progress-panel"
            ref={ref}
            onClose={() => {
              setOpen(false);
              onClose?.();
            }}
            aria-label="My Progress"
          >
            <header>
              <h2>My Progress</h2>
              <button aria-label="Close progress" onClick={() => ref.current?.close()}>
                <X />
              </button>
            </header>
            <div className="mp-tour">
              <strong>
                Level {level(p.xp)} · {p.xp} XP · {100 - (p.xp % 100)} to next level
              </strong>
              <progress value={p.xp % 100} max="100" aria-label="Level progress" />
              <p>Earn 5 XP per success or 10 per Flow pose. Golden catches add 5 XP.</p>
              <div className="mp-goals">
                <span>
                  Today · +20 XP<b>{Math.min(p.today, 10)} / 10 moves</b>
                </span>
                <span>
                  This week · +75 XP<b>{Math.min(p.weekly, 75)} / 75 moves</b>
                </span>
              </div>
              <h3>Personal bests</h3>
              <div className="mp-goals">
                {modes.map((mode) => (
                  <span key={mode} className="capitalize">
                    {mode}
                    <b>{readBestScore(mode)}</b>
                  </span>
                ))}
              </div>
              <h3>Badges · {badges.filter(([, earned]) => earned).length} / 4</h3>
              <div className="mp-badges">
                {badges.map(([label, earned]) => (
                  <span key={label} data-earned={earned}>
                    {earned ? '✓ ' : '○ '}
                    {label}
                  </span>
                ))}
              </div>
              <button
                className="mp-pace"
                aria-pressed={p.gentle}
                onClick={() => playStore.save({ ...p, gentle: !p.gentle })}
              >
                Gentle pace · {p.gentle ? 'On' : 'Off'}
              </button>
              <p>Gentle pace slows new falling objects and gives you longer to reach and hold targets.</p>
              {!playStore.saved() && <p role="status">Storage unavailable. Progress lasts for this visit.</p>}
            </div>
          </dialog>,
          document.body,
        )}
    </>
  );
}
