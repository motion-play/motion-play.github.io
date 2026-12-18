import { cameraBudget } from './mobile';
import { freshFrame, FramePacer, PoseTracker, staleMs, type Profile, type Tracking } from './tracking';
import type * as PoseDetectionNS from '@tensorflow-models/pose-detection';
import type { PoseKeypoint } from '../types/motionplay';

type PoseDetector = PoseDetectionNS.PoseDetector;

export interface MotionEngineHandlers {
  state: (message: string) => void;
  ready: () => void;
  profile: () => Profile;
  frame: (keypoints: PoseKeypoint[], tracking: Tracking) => void;
  error: (message: string) => void;
}

let modelDepsPromise: Promise<typeof PoseDetectionNS> | null = null;

async function loadBundledMoveNet(): Promise<typeof PoseDetectionNS> {
  if (!modelDepsPromise) {
    modelDepsPromise = (async () => {
      const [tf, poseDetection] = await Promise.all([
        import('@tensorflow/tfjs-core'),
        import('@tensorflow-models/pose-detection'),
        import('@tensorflow/tfjs-backend-cpu'),
        import('@tensorflow/tfjs-backend-webgl'),
      ]);
      await tf.ready();
      return poseDetection;
    })().catch((err) => {
      modelDepsPromise = null;
      throw err;
    });
  }
  return modelDepsPromise;
}

function withDeadline<T>(
  promise: Promise<T>,
  ms: number,
  timeoutMessage: string,
  onLateResolve?: (val: T) => void,
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    let expired = false;
    const timer = window.setTimeout(() => {
      expired = true;
      reject(new Error(timeoutMessage));
    }, ms);

    Promise.resolve(promise).then(
      (value) => {
        window.clearTimeout(timer);
        if (expired) {
          onLateResolve?.(value);
        } else {
          resolve(value);
        }
      },
      (err) => {
        window.clearTimeout(timer);
        if (!expired) {
          reject(err);
        }
      },
    );
  });
}

/**
 * Shared MoveNet camera lifecycle running completely inside the browser using
 * bundled TensorFlow.js + MoveNet packages (no external CDN scripts).
 */
export class MotionEngine {
  private video: HTMLVideoElement;
  private generation = 0;
  public stream: MediaStream | null = null;
  public model: PoseDetector | null = null;
  private videoCallback: number | null = null;
  private watchdog = 0;
  private rafId = 0;
  private inflight: Promise<PoseDetectionNS.Pose[]> | null = null;
  public state: 'off' | 'requesting' | 'loading' | 'active' = 'off';

  constructor(video: HTMLVideoElement) {
    this.video = video;
  }

  public stop(): void {
    this.generation += 1;
    window.clearInterval(this.watchdog);
    if (this.videoCallback !== null) {
      this.video.cancelVideoFrameCallback?.(this.videoCallback);
      this.videoCallback = null;
    }
    if (this.rafId) {
      cancelAnimationFrame(this.rafId);
      this.rafId = 0;
    }
    this.state = 'off';

    const model = this.model;
    const flight = this.inflight;
    this.model = null;
    this.inflight = null;

    if (this.stream) {
      this.stream.getTracks().forEach((track) => track.stop());
      this.stream = null;
    }

    this.video.srcObject = null;

    if (model) {
      const dispose = () => {
        try {
          model.dispose();
        } catch {
          // Ignore disposal errors on teardown
        }
      };
      if (flight) {
        flight.then(dispose, dispose);
      } else {
        dispose();
      }
    }
  }

  public async start(handlers: MotionEngineHandlers): Promise<void> {
    this.stop();
    const runId = this.generation;
    const isValid = () => runId === this.generation;
    const fail = (message: string) => {
      if (isValid()) {
        this.stop();
        handlers.error(message);
      }
    };

    try {
      this.state = 'requesting';
      handlers.state('Requesting camera…');

      if (!navigator.mediaDevices?.getUserMedia) {
        throw new Error('Camera requires HTTPS or localhost.');
      }

      const budget = cameraBudget(document.documentElement.dataset.lite === 'true');
      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: 'user' },
          frameRate: { ideal: budget.fps, max: 30 },
          width: { ideal: budget.width },
          height: { ideal: budget.height },
        },
        audio: false,
      });

      if (!isValid()) {
        stream.getTracks().forEach((track) => track.stop());
        return;
      }

      this.stream = stream;
      stream.getVideoTracks().forEach((track) => {
        track.addEventListener('ended', () => fail('Camera disconnected.'), { once: true });
      });

      this.video.srcObject = stream;
      await withDeadline(this.video.play(), 10000, 'Camera preview timed out.');
      if (!isValid()) return;

      this.state = 'loading';
      handlers.state('Loading MoveNet…');

      const poseDetection = await withDeadline(loadBundledMoveNet(), 35000, 'MoveNet loading timed out.');
      if (!isValid()) return;

      const model = await withDeadline(
        poseDetection.createDetector(poseDetection.SupportedModels.MoveNet, {
          modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
          enableSmoothing: false,
        }),
        25000,
        'MoveNet initialisation timed out.',
        (lateModel) => {
          try {
            lateModel.dispose();
          } catch {
            // Ignore
          }
        },
      );

      if (!isValid()) {
        try {
          model.dispose();
        } catch {
          // Ignore
        }
        return;
      }

      this.model = model;
      this.state = 'active';
      handlers.ready();

      // Optional local timing summary. Never log images, poses or device names.
      const diagnostics = new URLSearchParams(window.location.search).get('trackingStats') === '1';
      const backend = diagnostics ? (await import('@tensorflow/tfjs-core')).getBackend() : '';
      if (!isValid()) return;
      let sampleStart = performance.now();
      let frames = 0,
        readyFrames = 0,
        inferenceMs = 0,
        detectorCalls = 0,
        peakMs = 0;
      const tracker = new PoseTracker();
      const pacer = new FramePacer();
      let lastVideoTime = -1;
      let lastResult = performance.now();
      let stalled = false;
      const deliver = (points: PoseKeypoint[], now: number) => {
        const tracking = tracker.update(
          points,
          this.video.videoWidth || 640,
          this.video.videoHeight || 480,
          now,
          handlers.profile(),
        );
        handlers.frame(tracking.points, tracking);
        if (diagnostics) {
          frames++;
          if (tracking.ready) readyFrames++;
          const span = now - sampleStart;
          if (span >= 3000) {
            console.info('[MotionPlay] Camera timing', {
              backend,
              profile: handlers.profile(),
              estimatesPerSecond: +((detectorCalls * 1000) / span).toFixed(1),
              averageInferenceMs: Math.round(inferenceMs / Math.max(1, detectorCalls)),
              longestInferenceMs: Math.round(peakMs),
              readyPercent: Math.round((100 * readyFrames) / frames),
              status: tracking.message,
            });
            sampleStart = now;
            frames = readyFrames = inferenceMs = detectorCalls = peakMs = 0;
          }
        }
      };
      // Independent of inference so a frozen video cannot advance a practice timer.
      this.watchdog = window.setInterval(() => {
        const now = performance.now();
        if (isValid() && !stalled && now - lastResult > staleMs) {
          stalled = true;
          deliver([], now);
        }
      }, 100);
      let nextSample = 0;
      let lastTick = -Infinity;
      // currentTime can advance even when the camera hasn't delivered a new image.
      // Use presented-frame metadata when available, with a fallback for hidden video.
      let presented = -1;
      let sampled = -1;
      const onVideoFrame: VideoFrameRequestCallback = (_now, metadata) => {
        if (!isValid()) return;
        presented = metadata.presentedFrames;
        this.videoCallback = this.video.requestVideoFrameCallback(onVideoFrame);
      };
      if (typeof this.video.requestVideoFrameCallback === 'function') {
        this.videoCallback = this.video.requestVideoFrameCallback(onVideoFrame);
      }
      const tick = async (now: number) => {
        if (!isValid()) return;
        // Avatar Lab can hide its preview while tracking continues. Some browsers
        // suspend presentation callbacks for hidden elements.
        const frame = this.video.hidden ? -1 : presented;
        const duplicate = !freshFrame(frame, sampled, this.video.currentTime, lastVideoTime);
        if (
          now + 1 < nextSample ||
          now - lastTick < pacer.interval ||
          this.video.readyState < 2 ||
          duplicate
        ) {
          this.rafId = requestAnimationFrame(tick);
          return;
        }
        lastTick = now;
        nextSample = Math.max(now - 8, nextSample) + 1000 / budget.fps;
        sampled = frame;
        lastVideoTime = this.video.currentTime;
        const started = performance.now();
        const profile = handlers.profile();

        try {
          const flight = model.estimatePoses(this.video);
          this.inflight = flight;
          const poses = await flight;
          if (!isValid()) return;
          this.inflight = null;
          lastResult = performance.now();
          stalled = false;
          const cost = lastResult - started;
          if (diagnostics) {
            detectorCalls++;
            inferenceMs += cost;
            peakMs = Math.max(peakMs, cost);
          }
          pacer.record(cost);
          deliver(
            cost > staleMs || handlers.profile() !== profile ? [] : (poses[0]?.keypoints ?? []),
            lastResult,
          );
          if (isValid()) {
            this.rafId = requestAnimationFrame(tick);
          }
        } catch {
          fail('Tracking interrupted.');
        }
      };

      this.rafId = requestAnimationFrame(tick);
    } catch (err) {
      const errorObj = err as { name?: string; message?: string } | null;
      const message =
        errorObj?.name === 'NotAllowedError'
          ? 'Camera permission denied.'
          : errorObj?.message || 'Camera unavailable.';
      fail(message);
    }
  }
}
