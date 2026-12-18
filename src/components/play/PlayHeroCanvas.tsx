import { ChristmasGreeting } from '../shared/ChristmasGreeting';
import { projectPose } from './game/trackingInput';
import './gameDock.css';
import { MyProgress } from './MyProgress';
import { createSimulation } from './game/state';
import { startLoop } from './game/loop';
import { MelodyMenu } from './MelodyMenu';
import { GameMusic, titles, songFor } from '../../lib/gameMusic';
import { playContinuity } from '../../lib/tracking';
import { Studio, useHands } from '../shared/Studio';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  Maximize,
  Minimize,
  Pause,
  Play,
  CircleHelp,
  Timer,
  Camera,
  CameraOff,
  Share2,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { MotionEngine } from '../../lib/motionEngine';
import { readBestScore } from '../../lib/storage';
import type { GameMode, PoseKeypoint } from '../../types/motionplay';

const gameChoices: GameMode[] = ['catch', 'dodge', 'reach', 'flow'];

const MODE_HINTS: Record<GameMode, string> = {
  catch: 'Catch green gear. Gold gives 5 extra points.',
  dodge: 'Avoid blue gear. Choose a melody to drop gear on the beat.',
  reach: 'Hit the centre quickly for up to 3 points.',
  flow: 'Match the rings. Complete three poses in a row for a bonus.',
};

const MODE_READY_PROMPTS: Record<GameMode, string> = {
  catch: 'Collect the green gear. Keep your streak going for bonus points.',
  dodge: 'Dodge blue gear for +1. A hit costs one point and plays a wrong note.',
  reach: 'Hit the centre quickly for up to 3 points.',
  flow: 'Match each pose with your hands and hold it steady. Breathe.',
};

interface PlayHeroCanvasProps {
  mobile?: boolean;
  initialMode?: GameMode;
  onExit?: () => void;
  full?: boolean;
  holdIntro: boolean;
  onScrollToStory: () => void;
  readyPromptMode: GameMode | null;
  countdownValue: string | null;
}

export const PlayHeroCanvas: React.FC<PlayHeroCanvasProps> = ({
  mobile = false,
  initialMode = 'catch',
  onExit,
  full,
  holdIntro,
  onScrollToStory,
  readyPromptMode,
  countdownValue,
}) => {
  const { resolvedTheme, settings, updateSettings, recordGameScore, speakCue } = useMotionPlay();

  const [seconds, setSeconds] = useState<number | null>(null);
  const [summary, setSummary] = useState(false);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<MotionEngine | null>(null);

  const [mode, setModeState] = useState<GameMode>(initialMode);
  const helpRef = useRef<HTMLDialogElement>(null);
  const [paused, setPaused] = useState(false);
  const [lesson, setLesson] = useState(false);
  const [choice, setChoice] = useState<GameMode>(initialMode);
  const [handsOn, setHandsOn] = useState(false);
  const [score, setScore] = useState(0);
  const [best, setBest] = useState(() => readBestScore(initialMode));
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraPending, setCameraPending] = useState(false);
  const [soundOn, setSoundOn] = useState(false);
  const [trackingStatus, setTrackingStatus] = useState('Pointer mode · focus game for arrow keys');
  const [shareLabel, setShareLabel] = useState('Share score');
  const [copyHidden, setCopyHidden] = useState(false);

  const shareTimerRef = useRef<number | null>(null);
  const lastStatusRef = useRef<string>('Pointer mode · focus game for arrow keys');

  const updateTrackingStatus = useCallback((msg: string) => {
    if (lastStatusRef.current !== msg) {
      lastStatusRef.current = msg;
      setTrackingStatus(msg);
    }
  }, []);

  // Keep one mutable simulation for this mounted screen, outside React's frame updates.
  const [simRef] = useState(() => ({
    current: createSimulation(initialMode, best, holdIntro, settings.melody, resolvedTheme, settings.reduce),
  }));

  useEffect(() => {
    simRef.current.hold = holdIntro;
  }, [holdIntro]);

  useEffect(() => {
    simRef.current.theme = resolvedTheme;
  }, [resolvedTheme]);

  useEffect(() => {
    const preference = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => { simRef.current.reduce = settings.reduce || preference.matches; };
    sync();
    preference.addEventListener?.('change', sync);
    return () => preference.removeEventListener?.('change', sync);
  }, [settings.reduce]);

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/aistudio/motionplay-mark_e403c236.png';
    simRef.current.handLogo = img;
  }, []);

  useEffect(() => {
    const sim = simRef.current;
    if (sim.melody !== settings.melody) {
      sim.music?.reset();
      sim.beatIndex = 0;
      if (sim.mode === 'dodge') {
        sim.items = [];
        sim.spawn = 0;
      }
    }
    sim.melody = settings.melody;
  }, [settings.melody]);

  const stopCamera = useCallback(
    (message?: string) => {
      const sim = simRef.current;
      sim.readySince = 0;
      engineRef.current?.stop();
      setHandsOn(false);
      sim.manual = false;
      sim.streamOn = false;
      sim.detOn = false;
      sim.pending = false;
      sim.SK = [];
      sim.SM = [];
      sim.HP = [];
      sim.poseAt = 0;
      sim.lastLive = 0;
      setCameraActive(false);
      setCameraPending(false);
      updateTrackingStatus(message || 'Pointer / keyboard mode. Flow requires a camera.');
    },
    [updateTrackingStatus],
  );

  const selectMode = useCallback((nextMode: GameMode) => {
    const sim = simRef.current;
    sim.readySince = 0;
    sim.poseAt = 0;
    sim.lastLive = 0;
    sim.music?.reset();
    if (sim.soundOn) sim.music?.prepare(nextMode, sim.melody);
    sim.spawned = sim.chain = sim.moves = sim.xp = sim.peak = sim.playMs = sim.timeLeft = 0;

    setSeconds(null);
    setSummary(false);
    sim.mode = nextMode;
    sim.paused = false;
    setPaused(false);
    sim.skipElapsed = true;
    sim.items = [];
    sim.fx.length = sim.trail.length = 0;
    sim.flash = sim.shk = 0;
    sim.targetRing = null;
    sim.announcedNewBest = false;
    sim.score = 0;
    sim.flow.i = 0;
    sim.flow.h = 0;
    sim.flow.t = 0;
    sim.best = readBestScore(nextMode);
    sim.combo = 0;
    sim.lastCatchTime = -9999;
    sim.spawn = 0;
    sim.beatIndex = 0;
    setModeState(nextMode);
    setScore(0);
    setBest(sim.best);
  }, []);

  const togglePause = useCallback(() => {
    const sim = simRef.current;
    if (sim.hold || sim.panelOpen) return;
    sim.paused = !sim.paused;
    sim.skipElapsed = true;
    sim.readySince = sim.lastLive = 0;
    if (sim.paused) sim.music?.silence();
    setPaused(sim.paused);
    setSummary(false);
  }, []);
  const hands = useHands(
    !cameraActive ? 'off' : !lesson ? 'game' : handsOn ? 'menu' : 'lesson',
    (command) => {
      if (!helpRef.current?.open || !simRef.current.panelOpen) return;
      if (command === 'select') {
        if (choice !== simRef.current.mode) selectMode(choice);
        helpRef.current.close();
      } else
        setChoice(
          (current) => gameChoices[(gameChoices.indexOf(current) + (command === 'next' ? 1 : 3)) % 4],
        );
    },
    speakCue,
  );
  const setPanelOpen = useCallback((open: boolean) => {
    const sim = simRef.current;
    sim.panelOpen = open;
    sim.skipElapsed = true;
    if (open) sim.music?.silence();
    if (!open && sim.streamOn) {
      sim.readySince = 0;
      sim.lastLive = 0;
    }
  }, []);
  const startRound = () => {
    selectMode(mode);
    const sim = simRef.current;
    sim.timeLeft = 60;
    setSeconds(60);
  };

  // Keyboard shortcuts 1-4 for modes & lifecycle cleanup
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const sim = simRef.current;
      if (!sim.vis || sim.hold || sim.panelOpen || document.querySelector('dialog[open]')) return;
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || e.isComposing || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.isContentEditable || (target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(target.tagName))) return;
      if (e.key.toLowerCase() === 'p') {
        togglePause();
        return;
      }
      const modeMap: Record<string, GameMode> = {
        '1': 'catch',
        '2': 'dodge',
        '3': 'reach',
        '4': 'flow',
      };
      if (modeMap[e.key] && modeMap[e.key] !== simRef.current.mode) {
        selectMode(modeMap[e.key]);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [selectMode, togglePause]);

  // Stop camera on page hide or tab switch
  useEffect(() => {
    const onPageHide = () => stopCamera();
    const onVisibility = () => {
      if (document.hidden) {
        simRef.current.music?.silence();
        simRef.current.skipElapsed = true;
      }
      if (document.hidden && (simRef.current.streamOn || simRef.current.pending)) {
        stopCamera('Camera stopped while page was hidden.');
      }
    };
    window.addEventListener('pagehide', onPageHide);
    document.addEventListener('visibilitychange', onVisibility);
    return () => {
      window.removeEventListener('pagehide', onPageHide);
      document.removeEventListener('visibilitychange', onVisibility);
      engineRef.current?.stop();
      if (shareTimerRef.current !== null) {
        window.clearTimeout(shareTimerRef.current);
      }
      simRef.current.music?.silence();
      simRef.current.music = null;
      if (simRef.current.ac && simRef.current.ac.state !== 'closed') {
        simRef.current.ac.close().catch(() => {});
        simRef.current.ac = null;
      }
    };
  }, [stopCamera]);

  // Observe canvas visibility to stop camera if scrolled out of viewport
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const io = new IntersectionObserver((entries) => {
      const visible = entries[0]?.isIntersecting ?? true;
      if (visible !== simRef.current.vis) simRef.current.skipElapsed = true;
      simRef.current.vis = visible;
      if (!visible && (simRef.current.streamOn || simRef.current.pending)) {
        stopCamera('Camera stopped when game left view. Enable it to resume.');
      }
    });
    io.observe(canvas);
    return () => io.disconnect();
  }, [stopCamera]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (canvas)
      return startLoop(canvas, simRef.current, mobile, {
        setPaused,
        setSummary,
        setCopyHidden,
        setSeconds,
        setScore,
        setBest,
        recordGameScore,
      });
  }, [mobile, recordGameScore, simRef]);

  const handlePointer = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (sim.streamOn || sim.paused || sim.panelOpen) return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (mobile && e.pointerType === 'touch') {
      if (!e.isPrimary || sim.mode === 'flow') return;
      if (e.type === 'pointerdown') e.currentTarget.setPointerCapture?.(e.pointerId);
    }
    if (!sim.manual && mobile) updateTrackingStatus('Touch controls');
    sim.manual = true;
    sim.P.tx = Math.max(0, Math.min(rect.width, e.clientX - rect.left));
    sim.P.ty = Math.max(0, Math.min(rect.height, e.clientY - rect.top));
    if (mobile && e.type === 'pointerdown') {
      sim.P.x = sim.P.tx;
      sim.P.y = sim.P.ty;
    }
    sim.idle = 0;
  };

  const handleCanvasKeyDown = (e: React.KeyboardEvent<HTMLCanvasElement>) => {
    const sim = simRef.current;
    if (
      sim.streamOn ||
      sim.paused ||
      sim.panelOpen ||
      !['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown'].includes(e.key)
    ) {
      return;
    }
    e.preventDefault();
    sim.manual = true;
    sim.idle = 0;
    const dx = e.key === 'ArrowLeft' ? -30 : e.key === 'ArrowRight' ? 30 : 0;
    const dy = e.key === 'ArrowUp' ? -30 : e.key === 'ArrowDown' ? 30 : 0;
    sim.P.tx = Math.max(0, Math.min(sim.W, sim.P.tx + dx));
    sim.P.ty = Math.max(0, Math.min(sim.H, sim.P.ty + dy));
  };

  const handleToggleCamera = async () => {
    const sim = simRef.current;
    const video = videoRef.current;
    if (!video) return;

    if (sim.streamOn || sim.pending) {
      stopCamera();
      return;
    }

    if (!engineRef.current) {
      engineRef.current = new MotionEngine(video);
    }

    sim.pending = true;
    setCameraPending(true);

    await engineRef.current.start({
      state: (msg) => updateTrackingStatus(msg),
      ready: () => {
        sim.streamOn = true;
        sim.detOn = true;
        sim.pending = false;
        setCameraPending(false);
        setCameraActive(true);
      },
      profile: () => sim.mode,
      frame: (keypoints: PoseKeypoint[], tracking) => {
        if (sim.paused || sim.panelOpen) {
          if (helpRef.current?.open) hands.feed(keypoints);
          sim.readySince = 0;
          return;
        }
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;
        const { centerX, centerY, gain, ready, message } = tracking;
        const now = performance.now();
        if (!ready) {
          sim.readySince = 0;
          // No synthetic hits or penalties from a retained visual pose.
          if (playContinuity(now, sim.lastLive, false).glide) return;
          updateTrackingStatus('Paused · ' + message);
        }
        projectPose(sim, keypoints, vw, vh, centerX, centerY, gain);
        sim.poseAt = now;
        if (ready) {
          sim.lastLive = now;
          sim.readySince = now;
          updateTrackingStatus(message);
        }
      },
      error: (msg) => {
        stopCamera(`${msg} Pointer controls available.`);
      },
    });
  };

  const handleToggleSound = () => {
    const sim = simRef.current;
    const next = !sim.soundOn;
    if (next && !sim.music) {
      try {
        const AC =
          window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
        sim.ac ??= new AC();
        sim.music = new GameMusic(sim.ac);
      } catch {
        sim.soundOn = false;
        setSoundOn(false);
        return;
      }
    }
    if (next && sim.ac && sim.ac.state === 'suspended') {
      sim.ac.resume().catch(() => {});
    }
    if (next) sim.music?.prepare(sim.mode, sim.melody);
    else sim.music?.silence();
    sim.soundOn = next;
    setSoundOn(next);
  };

  const handleShareScore = async () => {
    const text = best
      ? `I scored ${best} on MotionPlay, a game you play with your body. Move. Play. Challenge.`
      : 'MotionPlay: a game you play with your body. Move. Play. Challenge.';
    if (navigator.share) {
      try {
        await navigator.share({ title: 'MotionPlay', text, url: window.location.href });
        return;
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        // Fall through to clipboard for non-cancel share failures
      }
    }
    if (navigator.clipboard) {
      try {
        await navigator.clipboard.writeText(`${text} ${window.location.href}`);
        setShareLabel('Copied');
        if (shareTimerRef.current !== null) {
          window.clearTimeout(shareTimerRef.current);
        }
        shareTimerRef.current = window.setTimeout(() => setShareLabel('Share score'), 1800);
      } catch {
        // Ignore restricted clipboard
      }
    }
  };

  const pauseButton = (
    <button
      type="button"
      className="mp-action"
      aria-keyshortcuts="p"
      aria-label={paused ? 'Resume game' : 'Pause game'}
      title={paused ? 'Resume (P)' : 'Pause (P)'}
      onClick={togglePause}
    >
      {paused ? <Play /> : <Pause />}
    </button>
  );
  const modeTitle = mode.charAt(0).toUpperCase() + mode.slice(1);
  const modeAccentText =
    mode === 'dodge'
      ? 'text-[#1677ff]'
      : mode === 'reach'
        ? 'text-[#a855f7]'
        : mode === 'flow'
          ? 'text-[var(--mp-ink)]'
          : 'text-[#4d8f08] dark:text-[#8ef012]';

  return (
    <header
      id="top"
      className={`${mobile ? 'mp-pocket' : ''} mp-hero-gradient relative flex min-h-[100dvh] w-full flex-col justify-end overflow-hidden ${cameraActive ? 'mp-live' : ''}`}
    >
      {mobile && (
        <div className="mp-pocket-head">
          <button onClick={onExit} aria-label="Back to games">
            <ArrowLeft />
          </button>
          <strong>{modeTitle}</strong>
          <span aria-label="Score">{score}</span>
          <small>Best {best}</small>
          {document.fullscreenEnabled && (
            <button
              aria-label={full ? 'Exit fullscreen' : 'Fullscreen'}
              onClick={() => {
                const action = document.fullscreenElement
                  ? document.exitFullscreen()
                  : document.documentElement.requestFullscreen();
                void action.catch(() => {});
              }}
            >
              {full ? <Minimize /> : <Maximize />}
            </button>
          )}
          {pauseButton}
        </div>
      )}
      <Studio scene={mode} lit={cameraActive} pulse={cameraActive ? score : 0} />
      {(seconds !== null || summary) && (
        <div className="mp-round-time" role="timer">
          {summary ? `Time’s up · ${simRef.current.peak} best · +${simRef.current.xp} XP` : seconds + 's'}
        </div>
      )}
      <dialog
        ref={helpRef}
        className="mp-menu"
        aria-label="How to play"
        onClose={() => {
          setLesson(false);
          setHandsOn(false);
          setPanelOpen(false);
        }}
      >
        <h2 className="font-display">How to play</h2>
        <p>
          <strong className="capitalize">{handsOn ? choice : mode}</strong> ·{' '}
          {MODE_HINTS[handsOn ? choice : mode]}
        </p>
        <p>
          Press P or tap pause to stop and resume. The 60s button starts a new challenge and resets the round
          score.
        </p>
        {cameraActive ? (
          <>
            <p>
              Gestures work only here. Raise your left hand for the previous game, right for the next, or both
              to confirm.
            </p>
            {hands.hints}
            {handsOn && choice !== mode && <p>Confirming a new game resets your round.</p>}
          </>
        ) : (
          <p>
            Turn on the camera before opening this guide to practise hand gestures. They never change games
            during play.
          </p>
        )}
        <div className="mp-row">
          {cameraActive && (
            <button
              onClick={() => {
                setChoice(mode);
                setHandsOn(!handsOn);
              }}
            >
              {handsOn ? 'Practise gestures' : 'Choose game by gesture'}
            </button>
          )}
          <button className="primary" onClick={() => helpRef.current?.close()}>
            Done
          </button>
        </div>
      </dialog>
      <canvas
        ref={canvasRef}
        id="stage"
        tabIndex={0}
        onPointerMove={handlePointer}
        onPointerDown={handlePointer}
        onKeyDown={handleCanvasKeyDown}
        aria-label="Interactive demo: move your cursor, finger or body to play"
        className="absolute inset-0 h-full w-full cursor-crosshair touch-none outline-none"
      />

      <video
        ref={videoRef}
        playsInline
        muted
        className={`pointer-events-none absolute right-5 top-24 z-10 w-36 rounded-2xl border border-[var(--mp-line)] object-cover -scale-x-100 shadow-xl transition-opacity ${
          cameraActive ? 'opacity-100' : 'hidden opacity-0'
        }`}
      />

      {countdownValue && (
        <div
          aria-live="assertive"
          className="pointer-events-none absolute inset-0 z-30 flex items-center justify-center bg-black/60 backdrop-blur-[2px]"
        >
          <span className="font-display text-8xl sm:text-9xl text-[#8ef012] drop-shadow-[0_12px_32px_rgba(142,240,18,0.35)]">
            {countdownValue}
          </span>
        </div>
      )}

      {readyPromptMode && (
        <div className="pointer-events-none absolute inset-x-4 top-1/2 z-30 mx-auto max-w-md -translate-y-1/2 rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)]/95 p-8 text-center shadow-2xl backdrop-blur-md">
          <h3 className="font-display text-4xl font-normal tracking-tight text-[var(--mp-ink)]">
            Get <span className="text-[#4d8f08] dark:text-[#8ef012]">ready</span>
          </h3>
          <p className="mt-2.5 text-sm leading-relaxed text-[var(--mp-muted)]">
            {MODE_READY_PROMPTS[readyPromptMode]}
          </p>
        </div>
      )}

      {mobile && !cameraActive && (
        <div
          role="status"
          className="mp-pocket-hint"
          hidden={
            copyHidden && !cameraPending && mode !== 'flow' && !trackingStatus.includes('Pointer controls')
          }
        >
          {cameraPending || trackingStatus.includes('Pointer controls')
            ? trackingStatus.replace(
                'Pointer controls available.',
                mode === 'flow' ? 'Try another game.' : 'Use touch to play.',
              )
            : mode === 'flow'
              ? 'Tap Camera to match the hand targets.'
              : 'Drag to move · ' + MODE_HINTS[mode]}
        </div>
      )}
      {!mobile && !copyHidden && !cameraActive && !cameraPending && !paused ? (
        <div className="pointer-events-none absolute inset-x-5 top-20 z-10 flex justify-center">
          <ChristmasGreeting />
        </div>
      ) : (
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute left-5 sm:left-8 top-24 z-10 text-xs font-semibold uppercase tracking-[0.16em] ${cameraActive ? 'text-white' : 'text-[var(--mp-muted)]'}`}
      >
        Live demo · <span>{modeTitle}</span>
      </div>

      )}
      {/* Hero display copy */}
      <div
        className={`mp-copy pointer-events-none relative z-10 mx-auto w-full max-w-[1320px] px-5 sm:px-8 pb-8 transition-opacity duration-300 ${
          copyHidden ? 'opacity-0' : 'opacity-100'
        }`}
      >
        <h1 className="font-display text-[clamp(3.4rem,8.4vw,7rem)] font-normal leading-[1.08] tracking-[0.015em] text-[var(--mp-ink)]">
          Move.
          <br />
          Play.
          <br />
          <span className="text-[#4d8f08] dark:text-[#8ef012]">Challenge.</span>
        </h1>
        <div className="mt-6 max-w-lg space-y-2 text-sm sm:text-base text-[var(--mp-muted)]">
          <p>Your body is the controller.</p>
          <p aria-hidden={cameraActive} role="status" className="text-xs font-semibold text-[var(--mp-ink)]">
            {cameraActive && (trackingStatus.startsWith('Paused') || trackingStatus.startsWith('Tip'))
              ? ''
              : trackingStatus}
          </p>
          <p className="text-xs text-[var(--mp-muted)]">{MODE_HINTS[mode]}</p>
        </div>
      </div>

      {/* Elevated glass bottom command dock */}
      <div className="mp-dock relative z-20 w-full border-t border-[var(--mp-line)]/80 bg-[var(--mp-surface)]/80 backdrop-blur-xl px-5 sm:px-8 py-3.5">
        {((cameraActive && (trackingStatus.startsWith('Paused') || trackingStatus.startsWith('Tip'))) ||
          (!mobile && copyHidden && (cameraPending || trackingStatus.includes('Pointer controls')))) && (
          <div
            role="status"
            className="pointer-events-none absolute inset-x-3 bottom-full mb-3 z-20 mx-auto w-fit max-w-[90%] rounded-full bg-black/80 px-4 py-2 text-center text-xs font-semibold text-white"
          >
            {mode === 'flow'
              ? trackingStatus.replace(
                  'Pointer controls available.',
                  'Flow needs a camera. Try another game.',
                )
              : trackingStatus}
          </div>
        )}

        <div className="mp-game-row mx-auto flex max-w-[1450px] items-center justify-between gap-3">
          <div
            className="mp-game-actions flex flex-wrap items-center gap-2.5"
            role="group"
            aria-label="Choose a game"
          >
            <span className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)] mr-1">
              Mode
            </span>

            <div className="inline-flex flex-wrap gap-1 rounded-2xl border border-[var(--mp-line)] bg-[var(--mp-bg)]/80 p-1">
              {(['catch', 'dodge', 'reach', 'flow'] as GameMode[]).map((m) => {
                const active = mode === m;
                const activeStyles =
                  m === 'dodge'
                    ? 'bg-[#1677ff] text-white shadow-sm'
                    : m === 'reach'
                      ? 'bg-[#a855f7] text-white shadow-sm'
                      : m === 'flow'
                        ? 'bg-[var(--mp-ink)] text-[var(--mp-bg)] shadow-sm'
                        : 'bg-[#8ef012] text-[#141914] shadow-sm';
                return (
                  <button
                    key={m}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      if (!active) selectMode(m);
                    }}
                    className={`min-h-[44px] whitespace-nowrap rounded-xl px-4 py-2 text-xs font-semibold capitalize transition-all ${
                      active
                        ? activeStyles
                        : 'bg-transparent text-[var(--mp-muted)] hover:text-[var(--mp-ink)]'
                    }`}
                  >
                    {m}
                  </button>
                );
              })}
            </div>

            <button
              type="button"
              aria-label={cameraPending ? 'Cancel camera' : cameraActive ? 'Stop camera' : 'Enable camera'}
              aria-pressed={cameraActive}
              onClick={handleToggleCamera}
              className={`inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border px-4 py-2 text-xs font-semibold transition-all ${
                cameraActive || cameraPending
                  ? 'border-[#8ef012] bg-[#8ef012] text-[#141914]'
                  : 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]'
              }`}
            >
              {cameraActive ? (
                <CameraOff className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <Camera className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>
                {mobile
                  ? cameraPending
                    ? 'Cancel'
                    : cameraActive
                      ? 'Stop'
                      : 'Camera'
                  : cameraPending
                    ? 'Cancel camera'
                    : cameraActive
                      ? 'Stop camera'
                      : 'Use my webcam'}
              </span>
            </button>

            {!mobile && <MyProgress onOpen={() => setPanelOpen(true)} onClose={() => setPanelOpen(false)} />}
            {!mobile && pauseButton}
            <button
              type="button"
              className="mp-action"
              title="Start a new 60-second round"
              aria-label="Start a new 60-second round"
              onClick={startRound}
            >
              <Timer />
              60s
            </button>
            <button
              type="button"
              className="mp-action"
              title="How to play"
              aria-label="How to play"
              aria-haspopup="dialog"
              onClick={() => {
                setChoice(mode);
                setLesson(true);
                setPanelOpen(true);
                helpRef.current?.showModal();
              }}
            >
              <CircleHelp />
            </button>
            <button
              type="button"
              title={titles[songFor(mode, settings.melody)] + ' · Choose a tune under Melody'}
              aria-label={soundOn ? 'Mute game' : 'Enable game sound'}
              aria-pressed={soundOn}
              onClick={handleToggleSound}
              className={`inline-flex min-h-[44px] whitespace-nowrap items-center gap-1.5 rounded-full border px-4 py-2 text-xs font-semibold transition-colors ${
                soundOn
                  ? 'border-[var(--mp-ink)] bg-[var(--mp-sage)] text-[var(--mp-ink)]'
                  : 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-sage)]'
              }`}
            >
              {soundOn ? (
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <VolumeX className="h-3.5 w-3.5" aria-hidden="true" />
              )}
              <span>{soundOn ? 'Sound on' : 'Sound off'}</span>
            </button>

            <MelodyMenu
              onVisibility={setPanelOpen}
              mode={mode}
              value={settings.melody}
              soundOn={soundOn}
              choose={(melody) => updateSettings({ melody })}
            />

            <button
              type="button"
              aria-label="Share score"
              onClick={handleShareScore}
              className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-2 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
            >
              <Share2 className="h-3.5 w-3.5" aria-hidden="true" />
              <span>{shareLabel}</span>
            </button>

            <button
              type="button"
              onClick={onScrollToStory}
              className="hidden sm:inline-flex min-h-[44px] whitespace-nowrap items-center px-3 py-2 text-xs font-semibold text-[var(--mp-muted)] hover:text-[var(--mp-ink)]"
            >
              Scroll ↓
            </button>
          </div>

          <div className="mp-game-score flex items-baseline gap-4 tabular-nums">
            <span className={`font-display text-4xl sm:text-5xl font-normal leading-none ${modeAccentText}`}>
              {score}
            </span>
            <span className="text-xs font-semibold uppercase tracking-wider text-[var(--mp-muted)]">
              best <strong className="text-[var(--mp-ink)]">{best}</strong>
            </span>
          </div>
        </div>
      </div>
    </header>
  );
};
