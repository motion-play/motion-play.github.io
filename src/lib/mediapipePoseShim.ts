// Browser shim for unused @mediapipe/pose dependency imported by @tensorflow-models/pose-detection.
// MotionPlay exclusively uses MoveNet with the TensorFlow.js runtime.
export class Pose {
  setOptions(): void {}
  onResults(): void {}
  async initialize(): Promise<void> {}
  async send(): Promise<void> {}
  close(): void {}
  reset(): void {}
}
