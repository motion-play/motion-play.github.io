import { useEffect, useId, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AudioLines,
  BellRing,
  Check,
  ChevronDown,
  Music2,
  Piano,
  Play,
  Snowflake,
  Sparkles,
  Square,
  Star,
  TreePine,
  Waves,
  X,
} from 'lucide-react';
import { playStore } from '../../lib/playProgress';
import { dodgeBeat, instrumentFor, GameMusic, songFor, songs, titles, type Tune } from '../../lib/gameMusic';
import type { GameMode } from '../../types/motionplay';
import './melody.css';

const groups = [
  { name: 'Classics', tracks: ['joy', 'star', 'elise', 'danube'] },
  { name: 'Festive', tracks: ['bells', 'halls', 'wish'] },
] as const;
const icons = {
  basic: AudioLines,
  joy: Music2,
  star: Star,
  elise: Piano,
  danube: Waves,
  bells: BellRing,
  halls: TreePine,
  wish: Snowflake,
  auto: Sparkles,
};
const colours = {
  basic: '#a7eddc',
  joy: '#b9d7ff',
  star: '#ffe383',
  elise: '#dfcaff',
  danube: '#98e6e0',
  bells: '#ffbb95',
  halls: '#aff1be',
  wish: '#c0eaff',
  auto: '#8ef012',
};
export function melodyPosition(
  width: number,
  height: number,
  rect: Pick<DOMRect, 'left' | 'width' | 'top' | 'bottom'>,
  panelWidth: number,
) {
  const above = rect.top - 12,
    below = height - rect.bottom - 12;
  const floating = width >= 600 && Math.max(above, below) >= 345 && rect.bottom > 0 && rect.top < height;
  const under = floating && below > above;
  return {
    left: Math.max(12, Math.min(width - panelWidth - 12, rect.left + rect.width / 2 - panelWidth / 2)) + 'px',
    maxHeight: Math.max(100, (floating ? Math.max(above, below) : height) - 24) + 'px',
    top: under ? rect.bottom + 10 + 'px' : 'auto',
    bottom: under ? 'auto' : (floating ? height - rect.top + 10 : 12) + 'px',
  };
}

export function MelodyMenu({
  mode,
  value,
  choose,
  soundOn,
  onVisibility,
}: {
  mode: GameMode;
  value: Tune;
  choose: (id: Tune) => boolean;
  soundOn: boolean;
  onVisibility?: (open: boolean) => void;
}) {
  const id = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const panel = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [playing, setPlaying] = useState<Tune | null>(null);
  const [notice, setNotice] = useState('');
  const audio = useRef<{ context: AudioContext; music: GameMusic; timer: number } | null>(null);
  const active = songFor(mode, value);
  function stop() {
    const player = audio.current;
    if (!player) return;
    window.clearTimeout(player.timer);
    player.music.silence();
    void player.context.close().catch(() => {});
    audio.current = null;
  }
  function close(restore = true) {
    stop();
    setPlaying(null);
    setOpen(false);
    if (restore) trigger.current?.focus({ preventScroll: true });
  }
  useEffect(() => () => stop(), []);
  useEffect(() => {
    stop();
    setPlaying(null);
  }, [mode]);
  useLayoutEffect(() => {
    const box = panel.current,
      button = trigger.current;
    if (!open || !box || !button) return;
    onVisibility?.(true);
    function position() {
      if (!box || !button) return;
      const rect = button.getBoundingClientRect();
      Object.assign(box.style, melodyPosition(innerWidth, innerHeight, rect, box.offsetWidth));
    }
    position();
    const selected = box.querySelector<HTMLButtonElement>('[aria-pressed="true"]');
    selected?.focus({ preventScroll: true });
    if (selected) {
      const list = box.querySelector<HTMLElement>('.mp-tunes');
      if (list && selected.getBoundingClientRect().bottom > list.getBoundingClientRect().bottom)
        list.scrollTop = selected.getBoundingClientRect().bottom - list.getBoundingClientRect().bottom + 10;
    }
    function outside(e: Event) {
      const node = e.target as Node;
      if (!box?.contains(node) && !button?.contains(node)) close(false);
    }
    function keys(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.preventDefault();
        close();
      }
      if (e.key === 'p' || e.key === 'P' || /^[1-4]$/.test(e.key)) e.stopPropagation();
    }
    window.addEventListener('resize', position);
    window.addEventListener('scroll', position);
    document.addEventListener('pointerdown', outside, true);
    document.addEventListener('focusin', outside);
    document.addEventListener('keydown', keys, true);
    document.addEventListener('visibilitychange', outside);
    return () => {
      onVisibility?.(false);
      window.removeEventListener('resize', position);
      window.removeEventListener('scroll', position);
      document.removeEventListener('pointerdown', outside, true);
      document.removeEventListener('focusin', outside);
      document.removeEventListener('keydown', keys, true);
      document.removeEventListener('visibilitychange', outside);
    };
  }, [open, onVisibility]);

  async function preview(tune: Tune) {
    stop();
    setPlaying(null);
    setNotice('');
    if (playing === tune) return;
    let context: AudioContext | undefined;
    try {
      context = new AudioContext();
      const player = { context, music: new GameMusic(context), timer: 0 };
      audio.current = player;
      setPlaying(tune);
      if (context.state === 'suspended') await context.resume();
      const track = songFor(mode, tune);
      if (track === 'basic') {
        if (audio.current !== player) return;
        player.music.hit(mode, tune, false);
        player.timer = window.setTimeout(() => {
          if (audio.current === player) {
            stop();
            setPlaying(null);
          }
        }, 400);
        return;
      }
      const notes = songs[track];
      let n = 0;
      const next = () => {
        if (audio.current !== player) return;
        if (n === 8) {
          stop();
          setPlaying(null);
          return;
        }
        const beat = mode === 'dodge' ? dodgeBeat(track, n, playStore.get().gentle) : null;
        if (beat) player.music.dodgeNote(track, beat.note, false);
        else player.music.hit(mode, track, false);
        const long = notes[n++] < 0;
        const gap = beat ? beat.interval * 1000 : long ? 510 : 260;
        player.timer = window.setTimeout(next, n === 8 ? (long ? 1200 : 800) : gap);
      };
      next();
    } catch {
      if (context && audio.current && audio.current.context !== context) return;
      if (context && !audio.current) void context.close().catch(() => {});
      stop();
      setPlaying(null);
      setNotice('Preview unavailable on this device.');
    }
  }

  function row(tune: Tune) {
    const Icon = icons[tune],
      selected = value === tune,
      listening = playing === tune;
    const title = tune === 'auto' ? 'Automatic' : titles[tune];
    return (
      <div key={tune} className={'mp-track' + (selected ? ' chosen' : '')}>
        <button
          type="button"
          className="mp-pick"
          aria-pressed={selected}
          onClick={() => {
            const saved = choose(tune);
            setNotice(saved ? '' : 'Melody applies for this visit only.');
            close();
          }}
        >
          <span className="mp-cover" style={{ background: colours[tune] }}>
            <Icon size={19} />
          </span>
          <span>
            {title}
            {tune !== 'auto' && tune !== 'basic' && <small>{instrumentFor(mode, tune)}</small>}
            {tune === 'basic' && <small>Single sound · No melody</small>}
            {tune === 'auto' && <small>Seasonal · {titles[songFor(mode, 'auto')]}</small>}
          </span>
          {selected && <Check className="mp-picked" size={19} strokeWidth={3} />}
        </button>
        <button
          type="button"
          className="mp-listen"
          title={listening ? 'Stop preview' : 'Preview'}
          aria-label={(listening ? 'Stop preview of ' : 'Preview ') + title}
          onClick={() => preview(tune)}
        >
          {listening ? <Square size={14} fill="currentColor" /> : <Play size={16} fill="currentColor" />}
        </button>
      </div>
    );
  }

  return (
    <>
      <button
        ref={trigger}
        type="button"
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={'Melody, ' + titles[active]}
        title={titles[active]}
        onClick={() => (open ? close() : setOpen(true))}
        className="mp-melody-trigger"
      >
        <AudioLines size={17} /> <span>Melody</span> <ChevronDown size={15} />
      </button>
      {!open && notice && <span role="status">{notice}</span>}
      {open &&
        createPortal(
          <div className="mp-melodies" ref={panel} id={id} role="dialog" aria-labelledby={id + '-title'}>
            <header>
              <div>
                <h2 id={id + '-title'}>Game melody</h2>
                <p>
                  {instrumentFor(mode, playing ?? value)} · {soundOn ? 'Sound on' : 'Game muted'}
                </p>
              </div>
              <button type="button" aria-label="Close melody menu" onClick={() => close()}>
                <X size={20} />
              </button>
            </header>
            <div className="mp-tunes">
              {row('basic')}
              {row('auto')}
              {groups.map((group) => (
                <section key={group.name}>
                  <h3>{group.name}</h3>
                  {group.tracks.map(row)}
                </section>
              ))}
            </div>
            <footer role="status">{notice || 'Tap ▶ to preview. Select a title to use it.'}</footer>
          </div>,
          document.body,
        )}
    </>
  );
}
