import { Studio, useHands } from '../shared/Studio';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, Camera, CameraOff, Sparkles, Volume2 } from 'lucide-react';
import {
  ACADEMIES,
  computeRewardCounts,
  EXERCISES,
  getNewlyUnlockedWardrobeItems,
  getScaledTarget,
} from '../../data/motionplayData';
import { useMotionPlay } from '../../context/MotionPlayContext';
import { studioAudio } from '../../lib/audioCues';
import { CircleTracker, SquatTracker } from '../../lib/geometry';
import { MotionEngine } from '../../lib/motionEngine';
import type { AvatarWardrobeItem, PoseKeypoint } from '../../types/motionplay';
import { ExerciseIllustration } from '../shared/ExerciseIllustration';

const STUDIO_BONES: [number, number][] = [
  [5, 6],
  [5, 7],
  [7, 9],
  [6, 8],
  [8, 10],
  [5, 11],
  [6, 12],
  [11, 12],
  [11, 13],
  [13, 15],
  [12, 14],
  [14, 16],
];

const REFLECTION_FEELINGS = [
  'Comfortable',
  'Just right',
  'Challenging',
  'Prefer easier',
] as const;

export const MotionStudioView: React.FC = () => {
  const {
    selectedExerciseIndex,
    setSelectedExerciseIndex,
    selectedPathwayIndex,
    profile,
    history,
    learned,
    settings,
    updateSettings,
    recordPractice,
    updateLastPracticeReflection,
    speakCue,
    setAcademyPage,
    setSection,
  } = useMotionPlay();

  const exercise = EXERCISES[selectedExerciseIndex] ?? EXERCISES[0];
  const effectiveTarget = useMemo(
    () => getScaledTarget(exercise, profile),
    [exercise, profile],
  );
  const isScaledTarget = effectiveTarget !== exercise.target;

  const activePathway = useMemo(
    () =>
      ACADEMIES[selectedPathwayIndex]?.ids.includes(exercise.id)
        ? ACADEMIES[selectedPathwayIndex]
        : ACADEMIES.find((a) => a.ids.includes(exercise.id)) ?? ACADEMIES[0],
    [selectedPathwayIndex, exercise.id],
  );
  const pathwayStepIdx = Math.max(0, activePathway.ids.indexOf(exercise.id));
  const prevExerciseId =
    activePathway.ids[(pathwayStepIdx - 1 + activePathway.ids.length) % activePathway.ids.length];
  const nextExerciseId = activePathway.ids[(pathwayStepIdx + 1) % activePathway.ids.length];

  const [elapsed, setElapsed] = useState(0);
  const [reps, setReps] = useState(0);
  const [running, setRunning] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [soundCues, setSoundCues] = useState(true);
  const [feedback, setFeedback] = useState('Ready when you are.');
  const [completionExerciseName, setCompletionExerciseName] = useState<string | null>(null);
  const [savedToStorage, setSavedToStorage] = useState(true);
  const [selectedFeeling, setSelectedFeeling] = useState<string>('');
  const [unlockedRewards, setUnlockedRewards] = useState<AvatarWardrobeItem[]>([]);
  const [cameraStatus, setCameraStatus] = useState('Guide mode · camera off');
  const [cameraOn, setCameraOn] = useState(false);
  const [cameraStarting, setCameraStarting] = useState(false);

  const distanceRef = useRef<HTMLDialogElement>(null);
  const largeCanvas = useRef<HTMLCanvasElement>(null);
  const [distance, setDistance] = useState(false);
  const [big, setBig] = useState(false);
  const [mirror, setMirror] = useState(false);
  const display = useRef({big, mirror});
  display.current = {big,mirror};
  const [handsOn, setHandsOn] = useState(false);
  const [lesson, setLesson] = useState(false);
  const idle = !running && countdown === null;

  React.useLayoutEffect(() => {
    const dialog = distanceRef.current;
    if (distance && dialog && !dialog.open) dialog.showModal();
    if (!distance) {
      dialog?.close();
      setLesson(false);
    }
  }, [distance]);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const overlayRef = useRef<HTMLCanvasElement | null>(null);
  const engineRef = useRef<MotionEngine | null>(null);
  const [circles] = useState(() => new CircleTracker());
  const [squats] = useState(() => new SquatTracker());
  const [trackingReady, setTrackingReady] = useState(false);
  const trackingPaused = cameraStarting || (cameraOn && !trackingReady);
  const fraction = useRef(0);
  const runningRef = useRef(false);
  const exerciseIdRef = useRef(exercise.id);
  const soundCuesRef = useRef(soundCues);
  const halfwayFiredRef = useRef(false);
  const completedThisRunRef = useRef(false);
  const lastCameraStatusRef = useRef('Guide mode · camera off');

  runningRef.current = running;
  exerciseIdRef.current = exercise.id;
  soundCuesRef.current = soundCues;

  const updateCameraStatus = useCallback((msg: string) => {
    if (lastCameraStatusRef.current !== msg) {
      lastCameraStatusRef.current = msg;
      setCameraStatus(msg);
    }
  }, []);

  const stopCamera = useCallback(() => {
    engineRef.current?.stop();
    setTrackingReady(false);
    setCameraOn(false);
    setLesson(false);
    setHandsOn(false);
    setDistance(false);
    setCameraStarting(false);
    updateCameraStatus('Guide mode · camera off');
    squats.reset();
    circles.reset();
  }, [updateCameraStatus, circles, squats]);

  useEffect(() => {
    circles.reset();
    squats.reset();
  }, [running, selectedExerciseIndex, circles, squats]);

  const resetPracticeState = useCallback(() => {
    setCountdown(null);
    setRunning(false);
    fraction.current = 0;
    setElapsed(0);
    setReps(0);
    squats.reset();
    halfwayFiredRef.current = false;
    completedThisRunRef.current = false;
    setCompletionExerciseName(null);
    setSelectedFeeling('');
    setUnlockedRewards([]);
    setFeedback('Ready when you are.');
  }, []);

  // Reset timers when exercise changes
  useEffect(() => {
    resetPracticeState();
  }, [selectedExerciseIndex, resetPracticeState]);

  // Stop camera & audio context on unmount or visibility/pagehide
  useEffect(() => {
    const onHide = () => {
      if (document.hidden) {
        setRunning(false);
        setCountdown(null);
        stopCamera();
      }
    };
    const onPageHide = () => {
      setRunning(false);
      setCountdown(null);
      stopCamera();
    };

    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onPageHide);
      engineRef.current?.stop();
    };
  }, [stopCamera]);

  // Countdown tick
  useEffect(() => {
    if (countdown === null || trackingPaused) return;
    if (countdown <= 0) {
      setCountdown(null);
      setRunning(true);
      if (soundCuesRef.current) studioAudio.play('start');
      setFeedback('Move slowly and breathe naturally.');
      speakCue('Begin your practice. Move comfortably.');
      return;
    }
    if (soundCuesRef.current) studioAudio.play('countdown');
    const timer = window.setTimeout(() => {
      setCountdown((prev) => (prev !== null ? prev - 1 : null));
    }, 1000);
    return () => window.clearTimeout(timer);
  }, [countdown, speakCue, trackingPaused]);

  // Retain fractional seconds through pauses; never credit long timer stalls.
  useEffect(() => {
    if (!running || trackingPaused) return;
    let previous = performance.now();
    const id = window.setInterval(() => {
      const now = performance.now();
      fraction.current += Math.min(200, now-previous);
      previous = now;
      if (fraction.current >= 1000) {
        fraction.current -= 1000;
        setElapsed(prev => prev + 1);
      }
    }, 100);
    return () => window.clearInterval(id);
  }, [running, trackingPaused]);

  const progressValue = exercise.mode === 'hold' ? elapsed : reps;
  const targetReached = progressValue >= effectiveTarget;
  const halfwayThreshold = Math.floor(effectiveTarget / 2);

  // Halfway side-switch cue for bilateral movements
  useEffect(() => {
    if (
      running &&
      exercise.bilateral &&
      halfwayThreshold >= 3 &&
      progressValue >= halfwayThreshold &&
      progressValue < effectiveTarget &&
      !halfwayFiredRef.current
    ) {
      halfwayFiredRef.current = true;
      if (soundCuesRef.current) studioAudio.play('halfway');
      setFeedback('Halfway — switch sides or direction when ready.');
      speakCue('Halfway there. Switch sides when ready.');
    }
  }, [running, exercise.bilateral, halfwayThreshold, progressValue, effectiveTarget, speakCue]);

  // Smooth 1-step auto-recording when target is reached
  useEffect(() => {
    if (!running || !targetReached || completedThisRunRef.current) return;
    completedThisRunRef.current = true;
    setRunning(false);

    if (soundCuesRef.current) studioAudio.play('complete');
    speakCue('Practice complete. Well done.');

    const prevCounts = computeRewardCounts(history, learned);
    const recordedSeconds = exercise.mode === 'hold' ? Math.max(elapsed, effectiveTarget) : elapsed;
    const saved = recordPractice(exercise.id, recordedSeconds);
    const nextCounts = computeRewardCounts(
      [...history, { i: exercise.id, seconds: recordedSeconds, date: new Date().toISOString() }],
      learned,
    );
    const newlyUnlocked = getNewlyUnlockedWardrobeItems(prevCounts, nextCounts);

    setSavedToStorage(saved);
    setCompletionExerciseName(exercise.name);
    setSelectedFeeling('');
    setUnlockedRewards(newlyUnlocked);
    setFeedback(
      saved
        ? 'Target reached and practice recorded.'
        : 'Target reached (browser storage unavailable; saved for this visit).',
    );
  }, [
    running,
    targetReached,
    speakCue,
    history,
    learned,
    exercise.id,
    exercise.mode,
    exercise.name,
    elapsed,
    effectiveTarget,
    recordPractice,
  ]);

  const handleToggleStart = () => {
    if (countdown !== null) {
      setCountdown(null);
      setFeedback('Ready when you are.');
      return;
    }
    if (running) {
      setRunning(false);
      setFeedback('Paused. Resume whenever you are ready.');
      return;
    }
    if (targetReached) {
      resetPracticeState();
      setCountdown(3);
      return;
    }
    setCountdown(3);
  };

  const handleSelectFeeling = (feeling: string) => {
    if (!completionExerciseName) return;
    setSelectedFeeling(feeling);
    const saved = updateLastPracticeReflection(feeling);
    setFeedback(
      saved
        ? `Reflection saved: ${feeling}.`
        : `Reflection noted (${feeling}) for this visit.`,
    );
  };

  const handleManualRep = () => {
    if (!running || targetReached || trackingPaused) return;
    if (soundCuesRef.current) studioAudio.play('rep');
    setReps((r) => r + 1);
  };

  const hands = useHands(!distance || !cameraOn ? 'off' : running ? 'exercise' :
    countdown !== null ? 'countdown' : lesson ? 'lesson' : handsOn ? 'menu' : 'off',
    command => {
      if (!idle || !distanceRef.current?.open || !cameraOn || lesson) return;
      if (command === 'select') handleToggleStart();
      else setSelectedExerciseIndex(command === 'previous' ? prevExerciseId : nextExerciseId);
    },speakCue);

  useEffect(()=>{
    if (distance && handsOn && !lesson && idle && !targetReached) speakCue(exercise.name);
  },[exercise.name,distance,handsOn,lesson,idle,targetReached,speakCue]);

  const handleEnableCamera = async () => {
    const video = videoRef.current;
    if (!video || cameraOn || cameraStarting) return;
    if (!engineRef.current) {
      engineRef.current = new MotionEngine(video);
    }
    setCameraStarting(true);

    await engineRef.current.start({
      state: (msg) => updateCameraStatus(msg),
      ready: () => {
        setCameraStarting(false);
        setCameraOn(true);
        setDistance(true);
      },
      profile: () => exerciseIdRef.current,
      frame: (points: PoseKeypoint[], tracking) => {
        hands.feed(points);
        setTrackingReady(tracking.ready);
        const id = exerciseIdRef.current;
        updateCameraStatus(!tracking.ready ? 'Paused · ' + tracking.message :
          id === 5 || id === 7 ? 'Pose visible · auto rep counting active' : 'Pose visible · visual mirror active');
        if (!tracking.ready) {
          squats.reset();
          circles.reset();
        } else if (runningRef.current) {
          const now = performance.now();
          if ((id === 5 && squats.update(points, now)) || (id === 7 && circles.update(points, now))) {
            if (soundCuesRef.current) studioAudio.play('rep');
            setReps(r => r + 1);
          }
        }
        const large = distanceRef.current?.open;
        const overlay = large ? largeCanvas.current : overlayRef.current;
        if (!overlay) return;
        const vw = video.videoWidth || 640;
        const vh = video.videoHeight || 480;
        if (overlay.width !== vw || overlay.height !== vh) {
          overlay.width = vw;
          overlay.height = vh;
        }
        const ctx = overlay.getContext('2d');
        if (!ctx) return;
        ctx.clearRect(0, 0, overlay.width, overlay.height);
        if (large && display.current.mirror && video.readyState >= 2)
          ctx.drawImage(video,0,0,vw,vh);
        const scale = Math.min(vw,vh)/480;
        ctx.lineCap = 'round';
        ctx.lineJoin = 'round';
        ctx.strokeStyle = large ? '#acff55' : '#8ef012';
        ctx.fillStyle = '#8ef012';
        ctx.lineWidth = large ? (display.current.big ? 13 : 8)*scale : 4;
        ctx.beginPath();
        for (const [a, b] of STUDIO_BONES) {
          if ((points[a]?.score ?? 0) > 0.45 && (points[b]?.score ?? 0) > 0.45) {
            ctx.moveTo(points[a].x, points[a].y);
            ctx.lineTo(points[b].x, points[b].y);
          }
        }
        if (large && display.current.mirror) {
          ctx.save();
          ctx.strokeStyle = '#071309';
          ctx.lineWidth += 4*scale;
          ctx.stroke();
          ctx.restore();
        }
        ctx.stroke();
        if (large) ctx.fillStyle = '#fff';
        if (large && (points[0]?.score??0)>.45 && (points[5]?.score??0)>.45 && (points[6]?.score??0)>.45) {
          const head=points[0];
          const left=points[5],right=points[6];
          const radius=Math.max(9*scale,Math.min(36*scale,Math.hypot(left.x-right.x,left.y-right.y)*.23));
          ctx.beginPath();
          ctx.moveTo((left.x+right.x)/2,(left.y+right.y)/2);
          ctx.lineTo(head.x,head.y);
          ctx.stroke();
          ctx.beginPath();
          ctx.arc(head.x,head.y,radius,0,Math.PI*2);
          ctx.fillStyle='#102014';
          ctx.fill();
          ctx.stroke();
          ctx.fillStyle='#fff';
        }
        ctx.beginPath();
        for (let i=large?5:0; i<points.length; i++) {
          const pt=points[i];
          if ((pt.score ?? 0) > 0.45) {
            const r=large ? ctx.lineWidth*.78 : 4;
            ctx.moveTo(pt.x+r,pt.y);
            ctx.arc(pt.x, pt.y,r,0,Math.PI*2);
          }
        }
        ctx.fill();
      },
      error: (msg) => {
        setRunning(false);
        setCountdown(null);
        stopCamera();
        updateCameraStatus(`${msg} Use guide mode.`);
      },
    });
  };

  const formattedClock = `${String(Math.floor(elapsed / 60)).padStart(2, '0')}:${String(
    elapsed % 60,
  ).padStart(2, '0')}`;

  return (
    <div className="space-y-6">
      <dialog ref={distanceRef} aria-label="Distance practice studio"
        onCancel={e=>{e.preventDefault();setDistance(false);}}
        className={'mp-distance'+(big?' big':'')}>
        {distance && <>
          <Studio scene={exercise.category==='Fitness'?'strength':exercise.category==='Mobility'?'mobility':'sunrise'}
            pulse={exercise.mode==='rep'?reps:targetReached?1:0}/>
          <div className="mp-stage">
            <header className="mp-row">
              <strong>MotionPlay · {exercise.category}</strong>
              <div className="mp-row">
                <button onClick={()=>setBig(!big)} aria-pressed={big}>Large text</button>
                <button onClick={()=>updateSettings({voice:!settings.voice})} aria-pressed={settings.voice}>Voice cues</button>
                {cameraOn && <button onClick={()=>setMirror(!mirror)} aria-pressed={mirror}>Video mirror</button>}
                <button onClick={()=>setDistance(false)}>Exit large view</button>
                {cameraOn && <button onClick={stopCamera}>Camera off</button>}
              </div>
            </header>
            <main>
              <div className="mp-mirror">
                {!idle && <span className="mp-mobile-count" aria-hidden="true">{trackingPaused?'Paused':countdown??(exercise.mode==='hold'?Math.max(0,effectiveTarget-elapsed)+'s':reps+' / '+effectiveTarget)}</span>}
                {cameraOn && !lesson && !targetReached && <div className="mp-guide">
                  <ExerciseIllustration poseArt={exercise.poseArt} tone="dark"/>
                  <span>Guide</span>
                </div>}
                {cameraOn ? <canvas ref={largeCanvas} aria-label="Mirrored live pose"/> :
                  <ExerciseIllustration poseArt={exercise.poseArt} tone="dark"/>}
              </div>
              <div className="mp-readout">
                {lesson ? <>
                  <h2 className="font-display">Gesture practice</h2>
                  <p>Face the camera. Practise here without changing your exercise.</p>
                  <p>Left and right browse this pathway. Both hands start, resume or repeat. Use Pause to bring the menu back.</p>
                  {hands.hints}
                  <button className="primary" onClick={()=>{setLesson(false);setHandsOn(true);}}>Use gestures</button>
                  <button onClick={()=>{setLesson(false);setHandsOn(false);}}>Buttons only</button>
                </> : <>
                  <h2 className="font-display">{exercise.name}</h2>
                  <div className="mp-number font-display" aria-live={countdown!==null?'polite':'off'}>
                    {countdown!==null ? countdown : exercise.mode==='hold'?Math.max(0,effectiveTarget-elapsed)+'s':reps+' / '+effectiveTarget}
                  </div>
                  <progress value={progressValue} max={effectiveTarget} aria-label="Exercise progress"/>
                  <p role="status" className="mp-note">{targetReached?feedback:
                    idle && cameraOn && handsOn ? 'Both hands start or resume' :
                    trackingPaused?cameraStatus:countdown!==null?'Get ready':running?feedback:
                    cameraStatus}</p>
                  {idle && !targetReached && <p>{exercise.instructions}</p>}
                  {idle && !targetReached && settings.voice && <button onClick={()=>speakCue(exercise.instructions)}>Read instructions</button>}
                  {running && exercise.cameraCapability!=='auto-rep' && <p>{exercise.mode==='hold'?'Timed practice · Follow the pose instructions.':'Count each completed repetition with +1 rep.'}</p>}
                  {idle && cameraOn && handsOn && <>
                    <p>{activePathway.name} · Step {pathwayStepIdx+1} of {activePathway.ids.length}</p>
                    {hands.hints}
                  </>}
                  {targetReached && <p>{unlockedRewards.length ? 'New avatar item unlocked. ' : ''}Exit large view to record how it felt.</p>}
                  <div className="mp-row">
                    {idle && <button onClick={()=>setSelectedExerciseIndex(prevExerciseId)}>Previous</button>}
                    <button className="primary" onClick={handleToggleStart}>{countdown!==null?'Cancel':running?'Pause':targetReached?'Repeat':progressValue?'Resume':'Start'}</button>
                    {idle && <button onClick={()=>setSelectedExerciseIndex(nextExerciseId)}>Next</button>}
                    {running && exercise.mode==='rep' && <button disabled={trackingPaused || targetReached} onClick={handleManualRep}>+1 rep</button>}
                  </div>
                </>}
              </div>
            </main>
            <footer className="mp-row">
              {!cameraOn && <button disabled={cameraStarting} onClick={handleEnableCamera}>{cameraStarting?'Starting…':'Enable camera'}</button>}
              {cameraOn && idle && !lesson && <>
                <button aria-pressed={handsOn} onClick={()=>setHandsOn(!handsOn)}>Gestures {handsOn?'on':'off'}</button>
                <button onClick={()=>setLesson(true)}>Learn gestures</button>
              </>}
              {!idle && cameraOn && <span>Gestures locked during practice</span>}
            </footer>
          </div>
        </>}
      </dialog>
      {/* Pathway Breadcrumb & Quick Stepping Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-3">
        <div className="flex flex-wrap items-center gap-2.5 text-xs">
          <button
            type="button"
            onClick={() => setAcademyPage('programmes')}
            className="font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012] hover:underline"
          >
            {activePathway.name}
          </button>
          <span className="text-[var(--mp-muted)]">·</span>
          <span className="font-semibold text-[var(--mp-muted)] tabular-nums">
            Step {pathwayStepIdx + 1} of {activePathway.ids.length}
          </span>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedExerciseIndex(prevExerciseId)}
            aria-label={`Previous in pathway: ${EXERCISES[prevExerciseId]?.name}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-xs font-semibold hover:bg-[var(--mp-sage)]"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span>Prev</span>
          </button>
          <button
            type="button"
            onClick={() => setSelectedExerciseIndex(nextExerciseId)}
            aria-label={`Next in pathway: ${EXERCISES[nextExerciseId]?.name}`}
            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-xs font-semibold hover:bg-[var(--mp-sage)]"
          >
            <span>Next</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
            Your practice space · {exercise.category}
          </p>
          <h2 className="mt-1 font-display text-4xl sm:text-6xl font-normal">
            {exercise.name}
          </h2>
        </div>
        <span className="inline-flex items-center gap-1.5 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-3.5 py-1.5 text-xs font-semibold text-[var(--mp-muted)]">
          <Camera className="h-3.5 w-3.5 text-[#4d8f08] dark:text-[#8ef012]" aria-hidden="true" />
          <span>
            {exercise.cameraCapability === 'auto-rep'
              ? 'Camera: Auto rep counting'
              : 'Camera: Live pose mirror'}
          </span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-7 lg:grid-cols-[1.55fr_1fr]">
        {/* Stage */}
        <div>
          <div className="mp-kinetic-grid relative flex aspect-[4/3] items-center justify-center overflow-hidden rounded-3xl border border-[var(--mp-line)] bg-[#0c100c] text-white">
            <video
              ref={videoRef}
              autoPlay
              muted
              playsInline
              className={`absolute inset-0 h-full w-full object-contain -scale-x-100 ${
                cameraOn ? 'block' : 'hidden'
              }`}
            />
            <canvas
              ref={overlayRef}
              className={`pointer-events-none absolute inset-0 h-full w-full object-contain -scale-x-100 ${
                cameraOn ? 'block' : 'hidden'
              }`}
            />

            {!cameraOn && (
              <div className="flex h-full w-full items-center justify-center p-8">
                <ExerciseIllustration poseArt={exercise.poseArt} tone="dark" />
              </div>
            )}

            {countdown !== null && (
              <div
                aria-live="polite"
                className="absolute inset-0 z-20 flex items-center justify-center bg-[#0c100c]/85 font-display text-8xl text-[#8ef012]"
              >
                {countdown}
              </div>
            )}

            <span
              role="status"
              className="absolute bottom-3.5 left-4 z-10 rounded-full bg-black/75 backdrop-blur-sm px-3.5 py-1.5 text-xs font-medium text-white"
            >
              {cameraStatus}
            </span>
          </div>

          <div className="mt-4 flex flex-wrap gap-2.5">
            <button className="min-h-[44px] rounded-full bg-[#8ef012] text-black font-bold px-5" onClick={()=>setDistance(true)}>Large view</button>
            <button
              type="button"
              disabled={cameraOn || cameraStarting}
              onClick={handleEnableCamera}
              className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mp-sage)] disabled:opacity-50"
            >
              <Camera className="h-4 w-4" aria-hidden="true" />
              <span>{cameraStarting ? 'Starting camera…' : 'Enable camera'}</span>
            </button>
            <button
              type="button"
              disabled={!cameraOn && !cameraStarting}
              onClick={stopCamera}
              className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-5 py-2 text-xs font-semibold transition-colors hover:bg-[var(--mp-sage)] disabled:opacity-45"
            >
              <CameraOff className="h-4 w-4" aria-hidden="true" />
              <span>Turn camera off</span>
            </button>
          </div>
          <p className="mt-3 text-base leading-relaxed text-[var(--mp-muted)]">
            Enable the camera to open the large studio. Choose Learn gestures before starting, or use the buttons throughout.
          </p>
          <p className="mt-3 text-sm leading-relaxed text-[var(--mp-muted)]">
            Camera tracking is optional and runs locally in your browser. Keep your whole body visible. Stop if you feel pain, dizziness or discomfort.
          </p>
        </div>

        {/* Practice Controls Panel */}
        <div className="self-start rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] p-6 sm:p-7 space-y-5">
          <label className="grid gap-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
            Current exercise
            <select
              value={exercise.id}
              onChange={(e) => setSelectedExerciseIndex(Number(e.target.value))}
              className="min-h-[44px] rounded-xl border border-[var(--mp-line)] bg-[var(--mp-bg)] px-3.5 text-sm font-medium normal-case tracking-normal text-[var(--mp-ink)]"
            >
              {EXERCISES.map((ex) => (
                <option key={ex.id} value={ex.id}>
                  {ex.name}
                </option>
              ))}
            </select>
          </label>

          <div className="border-t border-[var(--mp-line)] pt-4 space-y-2">
            <strong className="block text-[11px] font-bold uppercase tracking-[0.14em] text-[#4d8f08] dark:text-[#8ef012]">
              Prepare
            </strong>
            <p className="text-sm leading-relaxed text-[var(--mp-ink)]">{exercise.instructions}</p>
            {exercise.bilateral && (
              <p className="text-xs font-medium text-[#4d8f08] dark:text-[#8ef012]">
                Includes a halfway reminder to switch sides or direction.
              </p>
            )}
          </div>

          <div className="space-y-2 border-t border-[var(--mp-line)] pt-4">
            <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer">
              <span className="inline-flex items-center gap-2">
                <Volume2 className="h-3.5 w-3.5 text-[var(--mp-muted)]" aria-hidden="true" />
                <span>Audio chimes (countdown, halfway &amp; finish)</span>
              </span>
              <input
                type="checkbox"
                checked={soundCues}
                onChange={(e) => setSoundCues(e.target.checked)}
                className="h-4 w-4 accent-[#75bf22]"
              />
            </label>
            <label className="flex items-center justify-between gap-2 text-xs font-semibold cursor-pointer">
              <span>Spoken voice cues</span>
              <input
                type="checkbox"
                checked={settings.voice}
                onChange={(e) => updateSettings({ voice: e.target.checked })}
                className="h-4 w-4 accent-[#75bf22]"
              />
            </label>
          </div>

          <div className="border-t border-[var(--mp-line)] pt-5 space-y-4">
            <div className="flex items-center justify-between text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
              <span>Practise</span>
              <span className="tabular-nums">
                Target: {effectiveTarget} {exercise.mode === 'hold' ? 'sec' : 'reps'}
                {isScaledTarget && profile?.level ? ` · ${profile.level}` : ''}
              </span>
            </div>

            <div className="font-display text-6xl font-normal leading-none tabular-nums text-[var(--mp-ink)]">
              {exercise.mode === 'hold' ? formattedClock : `${reps} / ${effectiveTarget}`}
            </div>

            <div className="relative h-2.5 w-full overflow-hidden rounded-full bg-[var(--mp-bg)]">
              <div
                className="h-full rounded-full bg-[#5fae0c] dark:bg-[#8ef012] transition-all duration-200"
                style={{ width: `${Math.min(100, (progressValue / effectiveTarget) * 100)}%` }}
              />
              {exercise.bilateral && (
                <span
                  aria-hidden="true"
                  title="Halfway switch cue"
                  className="absolute top-0 bottom-0 left-1/2 w-[2px] -translate-x-1/2 bg-[var(--mp-ink)]/35"
                />
              )}
            </div>

            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={handleToggleStart}
                className="min-h-[44px] whitespace-nowrap flex-1 rounded-full bg-[#8ef012] px-5 py-2 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.01]"
              >
                {countdown !== null
                  ? 'Cancel countdown'
                  : running
                  ? 'Pause'
                  : targetReached
                  ? 'Practise again'
                  : elapsed > 0 || reps > 0
                  ? 'Resume'
                  : 'Start practice'}
              </button>
              <button
                type="button"
                onClick={resetPracticeState}
                className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)]"
              >
                Reset
              </button>
              {exercise.mode === 'rep' && (
                <button
                  type="button"
                  disabled={!running || targetReached || trackingPaused}
                  onClick={handleManualRep}
                  className="min-h-[44px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-bg)] px-4 py-2 text-xs font-semibold hover:bg-[var(--mp-sage)] disabled:opacity-45"
                >
                  +1 rep
                </button>
              )}
            </div>

            <p role="status" className="text-xs font-medium text-[var(--mp-muted)]">
              {trackingPaused && (running || countdown !== null) ? cameraStatus : feedback}
            </p>
          </div>

          {completionExerciseName && (
            <div className="rounded-2xl border border-[#8ef012]/45 bg-[var(--mp-sage)] p-5 space-y-4">
              <div>
                <strong className="block text-sm font-bold">
                  {completionExerciseName} recorded.
                </strong>
                <p className="mt-1 text-xs text-[var(--mp-muted)]">
                  {savedToStorage
                    ? 'Saved to your progress log. How did it feel?'
                    : 'Saved for this visit only. How did it feel?'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2" role="group" aria-label="How did the practice feel?">
                {REFLECTION_FEELINGS.map((feeling) => {
                  const active = selectedFeeling === feeling;
                  return (
                    <button
                      key={feeling}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleSelectFeeling(feeling)}
                      className={`min-h-[38px] rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                        active
                          ? 'border-[#141914] bg-[#8ef012] text-[#141914]'
                          : 'border-[var(--mp-line)] bg-[var(--mp-surface)] text-[var(--mp-ink)] hover:bg-[var(--mp-bg)]'
                      }`}
                    >
                      {feeling}
                    </button>
                  );
                })}
              </div>

              {unlockedRewards.length > 0 && (
                <div className="rounded-xl border border-[#8ef012]/50 bg-[var(--mp-surface)] p-3.5 space-y-2.5">
                  <div className="flex items-center gap-2 text-xs font-bold text-[#4d8f08] dark:text-[#8ef012]">
                    <Sparkles className="h-4 w-4" aria-hidden="true" />
                    <span>New 3D Avatar Lab unlock!</span>
                  </div>
                  <div className="flex flex-wrap gap-2">
                    {unlockedRewards.map((item) => (
                      <span
                        key={`${item.category}-${item.id}`}
                        className="inline-flex items-center gap-1.5 rounded-lg border border-[var(--mp-line)] bg-[var(--mp-bg)] px-2.5 py-1 text-xs font-semibold"
                      >
                        <span
                          className="h-3 w-3 rounded-full border border-black/20"
                          style={{ backgroundColor: item.color ?? 'transparent' }}
                        />
                        <span>{item.label}</span>
                      </span>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => setSection('avatar')}
                    className="inline-flex min-h-[38px] items-center rounded-full bg-[#111511] px-4 text-xs font-semibold text-white transition-colors hover:bg-[#8ef012] hover:text-[#141914] dark:bg-[var(--mp-sage)] dark:text-[var(--mp-ink)]"
                  >
                    Try on in 3D Avatar Lab →
                  </button>
                </div>
              )}

              <div className="flex flex-wrap gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setSelectedExerciseIndex(nextExerciseId)}
                  className="min-h-[42px] whitespace-nowrap rounded-full bg-[#8ef012] px-4 py-2 text-xs font-bold text-[#141914]"
                >
                  Next: {EXERCISES[nextExerciseId]?.name} →
                </button>
                <button
                  type="button"
                  onClick={() => setAcademyPage('progress')}
                  className="min-h-[42px] whitespace-nowrap rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 py-2 text-xs font-semibold hover:bg-[var(--mp-bg)]"
                >
                  View progress
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
