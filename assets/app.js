/**
 * Motion Playground – live MoveNet demo
 * Pure vanilla JS + TensorFlow.js
 */

(function () {
  // ---------- DOM ----------
  const video = document.getElementById('webcam');
  const canvas = document.getElementById('output');
  const ctx = canvas.getContext('2d');
  const statusEl = document.getElementById('status');
  const startBtn = document.getElementById('startBtn');
  const stopBtn = document.getElementById('stopBtn');
  const fpsEl = document.getElementById('fps');
  const modelStatusEl = document.getElementById('modelStatus');

  // ---------- State ----------
  let detector = null;
  let stream = null;
  let animId = null;
  let lastFrameTime = 0;
  let frameCount = 0;
  let fps = 0;

  // Skeleton connections (MoveNet 17 keypoints)
  const CONNECTIONS = [
    [0, 1], [0, 2], [1, 3], [2, 4],           // head
    [5, 6], [5, 7], [7, 9], [6, 8], [8, 10], // arms
    [5, 11], [6, 12], [11, 12],               // torso
    [11, 13], [13, 15], [12, 14], [14, 16]    // legs
  ];

  // ---------- Init detector ----------
  async function loadModel() {
    modelStatusEl.textContent = 'Model: loading…';
    try {
      await tf.setBackend('webgl');
      await tf.ready();

      detector = await poseDetection.createDetector(
        poseDetection.SupportedModels.MoveNet,
        {
          modelType: poseDetection.movenet.modelType.SINGLEPOSE_LIGHTNING,
          enableSmoothing: true
        }
      );
      modelStatusEl.textContent = 'Model: ready (Lightning)';
      return true;
    } catch (err) {
      console.error(err);
      modelStatusEl.textContent = 'Model: failed to load';
      statusEl.textContent = 'Could not load MoveNet. Check console.';
      return false;
    }
  }

  // ---------- Camera ----------
  async function startCamera() {
    statusEl.textContent = 'Requesting camera…';
    statusEl.classList.remove('hidden');

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: 'user',
          width: { ideal: 640 },
          height: { ideal: 480 }
        },
        audio: false
      });

      video.srcObject = stream;
      await video.play();

      // Match canvas size to video
      canvas.width = video.videoWidth;
      canvas.height = video.videoHeight;

      statusEl.classList.add('hidden');
      startBtn.disabled = true;
      stopBtn.disabled = false;

      // Load model if needed, then start loop
      if (!detector) {
        const ok = await loadModel();
        if (!ok) return;
      }

      lastFrameTime = performance.now();
      frameCount = 0;
      detectLoop();
    } catch (err) {
      console.error(err);
      statusEl.textContent = 'Camera permission denied or unavailable.';
      statusEl.classList.remove('hidden');
    }
  }

  function stopCamera() {
    if (animId) {
      cancelAnimationFrame(animId);
      animId = null;
    }
    if (stream) {
      stream.getTracks().forEach(t => t.stop());
      stream = null;
    }
    video.srcObject = null;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    statusEl.textContent = 'Camera stopped. Click Start to try again.';
    statusEl.classList.remove('hidden');
    startBtn.disabled = false;
    stopBtn.disabled = true;
    fpsEl.textContent = '— FPS';
  }

  // ---------- Detection loop ----------
  async function detectLoop() {
    if (!detector || !stream) return;

    const poses = await detector.estimatePoses(video, {
      maxPoses: 1,
      flipHorizontal: false
    });

    // Draw
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    // Mirror the video for a natural selfie view
    ctx.save();
    ctx.scale(-1, 1);
    ctx.translate(-canvas.width, 0);
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
    ctx.restore();

    if (poses.length > 0) {
      drawSkeleton(poses[0], true); // true = mirrored
    }

    // FPS counter
    frameCount++;
    const now = performance.now();
    if (now - lastFrameTime >= 1000) {
      fps = frameCount;
      frameCount = 0;
      lastFrameTime = now;
      fpsEl.textContent = `${fps} FPS`;
    }

    animId = requestAnimationFrame(detectLoop);
  }

  // ---------- Drawing ----------
  function drawSkeleton(pose, mirrored = false) {
    const keypoints = pose.keypoints;
    const minScore = 0.3;

    // Helper to flip X when mirrored
    const x = (kp) => mirrored ? canvas.width - kp.x : kp.x;
    const y = (kp) => kp.y;

    // Lines
    ctx.strokeStyle = '#00e5a8';
    ctx.lineWidth = 3;
    ctx.lineCap = 'round';

    CONNECTIONS.forEach(([i, j]) => {
      const a = keypoints[i];
      const b = keypoints[j];
      if (a.score > minScore && b.score > minScore) {
        ctx.beginPath();
        ctx.moveTo(x(a), y(a));
        ctx.lineTo(x(b), y(b));
        ctx.stroke();
      }
    });

    // Joints
    keypoints.forEach((kp) => {
      if (kp.score > minScore) {
        ctx.beginPath();
        ctx.arc(x(kp), y(kp), 6, 0, Math.PI * 2);
        ctx.fillStyle = '#ffe566';
        ctx.fill();
        ctx.strokeStyle = '#0b0d12';
        ctx.lineWidth = 2;
        ctx.stroke();
      }
    });
  }

  // ---------- Events ----------
  startBtn.addEventListener('click', startCamera);
  stopBtn.addEventListener('click', stopCamera);

  // Mobile menu (simple)
  const menuToggle = document.querySelector('.menu-toggle');
  const navLinks = document.querySelector('.nav-links');
  if (menuToggle) {
    menuToggle.addEventListener('click', () => {
      navLinks.style.display = navLinks.style.display === 'flex' ? 'none' : 'flex';
      navLinks.style.flexDirection = 'column';
      navLinks.style.position = 'absolute';
      navLinks.style.top = '68px';
      navLinks.style.right = '4%';
      navLinks.style.background = 'var(--surface)';
      navLinks.style.padding = '20px';
      navLinks.style.borderRadius = '16px';
      navLinks.style.gap = '16px';
      navLinks.style.border = '1px solid rgba(255,255,255,0.1)';
    });
  }

  // Preload model in background (optional nice-to-have)
  // loadModel();
})();
