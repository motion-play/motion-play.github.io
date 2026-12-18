import { Studio } from '../shared/Studio';
import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { Camera, Eye, EyeOff, RotateCw, Sparkles, Square } from 'lucide-react';
import { useMotionPlay } from '../../context/MotionPlayContext';
import {
  AVATAR_WARDROBE,
  computeRewardCounts,
  HAIR_COLORS,
  isWardrobeItemAvailable,
  SKIN_TONES,
} from '../../data/motionplayData';
import { MotionEngine } from '../../lib/motionEngine';
import { studioAudio } from '../../lib/audioCues';
import { DEFAULT_AVATAR_PREFS } from '../../lib/storage';
import type { AvatarWardrobeCategory, PoseKeypoint } from '../../types/motionplay';
import { BrandLogo, SoundToggleButton, ThemeCycleButton } from '../shared/BrandControls';

type RestJointId = 0 | 5 | 6 | 7 | 8 | 9 | 10 | 11 | 12 | 13 | 14 | 15 | 16;

const REST_JOINTS: Record<RestJointId, [number, number, number]> = {
  0: [0, 2.43, 0],
  5: [-0.31, 2.03, 0],
  6: [0.31, 2.03, 0],
  7: [-0.43, 1.65, 0],
  8: [0.43, 1.65, 0],
  9: [-0.46, 1.28, 0],
  10: [0.46, 1.28, 0],
  11: [-0.19, 1.24, 0],
  12: [0.19, 1.24, 0],
  13: [-0.2, 0.67, 0],
  14: [0.2, 0.67, 0],
  15: [-0.21, 0.13, 0],
  16: [0.21, 0.13, 0],
};

const JOINT_IDS = Object.keys(REST_JOINTS).map(Number) as RestJointId[];

function isSoftwareRenderer(gl: WebGLRenderingContext | WebGL2RenderingContext): boolean {
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /SwiftShader|llvmpipe|Software/i.test(renderer);
  } catch {
    return false;
  }
}

export const AvatarLabView: React.FC = () => {
  const {
    setSection,
    openAcademyView,
    history,
    learned,
    avatarPrefs,
    updateAvatarPrefs,
    settings,
    resolvedTheme,
  } = useMotionPlay();

  const stageRef = useRef<HTMLDivElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const engineRef = useRef<MotionEngine | null>(null);

  const [category, setCategory] = useState<'all' | AvatarWardrobeCategory>('all');
  const [status, setStatus] = useState<string>('Ready · preview your character or start your camera.');
  const lastStatusRef = useRef<string>('Ready · preview your character or start your camera.');
  const updateStatus = useCallback((msg: string) => {
    if (lastStatusRef.current !== msg) {
      lastStatusRef.current = msg;
      setStatus(msg);
    }
  }, []);
  const [saveNote, setSaveNote] = useState<string>('');
  const [webglError, setWebglError] = useState<string>('');
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraBusy, setCameraBusy] = useState<boolean>(false);
  const [showWebcam, setShowWebcam] = useState<boolean>(false);
  const [previewPose, setPreviewPose] = useState<boolean>(false);
  const [turnedView, setTurnedView] = useState<boolean>(false);

  const counts = useMemo(() => computeRewardCounts(history, learned), [history, learned]);

  // Normalize equipped prefs if unlocks changed (e.g., reset data in another tab)
  const effectivePrefs = useMemo(() => {
    const next = { ...avatarPrefs };
    (['top', 'bottom', 'shoes', 'band'] as const).forEach((cat) => {
      const valid = AVATAR_WARDROBE.some(
        (item) =>
          item.category === cat &&
          item.id === next[cat] &&
          isWardrobeItemAvailable(item, counts),
      );
      if (!valid) {
        (next[cat] as string) = DEFAULT_AVATAR_PREFS[cat];
      }
    });
    if (!SKIN_TONES.some((s) => s.value === next.skin)) {
      next.skin = DEFAULT_AVATAR_PREFS.skin;
    }
    if (!HAIR_COLORS.some((h) => h.value === next.hair)) {
      next.hair = DEFAULT_AVATAR_PREFS.hair;
    }
    return next;
  }, [avatarPrefs, counts]);

  const unlockedCount = useMemo(
    () =>
      AVATAR_WARDROBE.filter(
        (item) => item.id !== 'none' && isWardrobeItemAvailable(item, counts),
      ).length,
    [counts],
  );
  const totalRewardCount = useMemo(
    () => AVATAR_WARDROBE.filter((item) => item.id !== 'none').length,
    [],
  );

  // Refs for Three.js live state synchronization without re-creating the WebGL context
  const rigRef = useRef<{
    applyAppearance: () => void;
    applyTheme: (isDark: boolean) => void;
    setPreview: (on: boolean) => void;
    setTurned: (on: boolean) => void;
    setTargetFromPose: (kp: PoseKeypoint[]) => void;
    resetPose: () => void;
    setReduceMotion: (reduce: boolean) => void;
  } | null>(null);

  const lastPoseTimeRef = useRef<number>(0);
  const activeModeRef = useRef<boolean>(false);
  const effectivePrefsRef = useRef(effectivePrefs);
  effectivePrefsRef.current = effectivePrefs;

  const persistAppearance = useCallback(
    (patch: Partial<typeof effectivePrefs>) => {
      studioAudio.play('snap');
      const next = { ...effectivePrefs, ...patch };
      const ok = updateAvatarPrefs(next);
      setSaveNote(ok ? 'Appearance saved.' : 'Appearance saved for this visit only.');
    },
    [effectivePrefs, updateAvatarPrefs],
  );

  // Sync appearance & theme into Three.js scene
  useEffect(() => {
    effectivePrefsRef.current = effectivePrefs;
    rigRef.current?.applyAppearance();
  }, [effectivePrefs]);

  useEffect(() => {
    rigRef.current?.applyTheme(resolvedTheme === 'dark');
  }, [resolvedTheme]);

  useEffect(() => {
    rigRef.current?.setReduceMotion(
      Boolean(settings.reduce) ||
        window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    );
  }, [settings.reduce]);

  const stopCamera = useCallback(() => {
    engineRef.current?.stop();
    activeModeRef.current = false;
    lastPoseTimeRef.current = 0;
    setCameraActive(false);
    setCameraBusy(false);
    setShowWebcam(false);
    setPreviewPose(false);
    rigRef.current?.resetPose();
    updateStatus('Camera off · preview your character.');
  }, [updateStatus]);

  // Build & manage Three.js 3D Avatar stage
  useEffect(() => {
    const stage = stageRef.current;
    if (!stage) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: 'high-performance' });
    } catch {
      setWebglError('3D rendering is not supported on this device. You can still manage your wardrobe.');
      return;
    }

    const gl = renderer.getContext();
    const softwareGl = isSoftwareRenderer(gl);

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, softwareGl ? 1 : 1.75));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = !softwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.className = 'relative z-[1] block h-full w-full';
    stage.prepend(renderer.domElement);

    const scene = new THREE.Scene();
    const pmrem = new THREE.PMREMGenerator(renderer);
    const room = new RoomEnvironment();
    const envTex = pmrem.fromScene(room, 0.04);
    // Only the baked texture is needed while the avatar is on screen.
    room.dispose();
    pmrem.dispose();
    scene.environment = envTex.texture;

    const camera = new THREE.PerspectiveCamera(33, 1, 0.1, 50);
    camera.position.set(0, 1.65, 6.6);
    camera.lookAt(0, 1.35, 0);

    const hemi = new THREE.HemisphereLight(0xffffff, 0x718078, 1.8);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff3df, 2.4);
    keyLight.position.set(-3, 5, 4);
    keyLight.castShadow = !softwareGl;
    if (!softwareGl) {
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const root = new THREE.Group();
    scene.add(root);

    const makeMat = (color: string | number, roughness = 0.72) =>
      new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.05 });

    const skinMat = makeMat(effectivePrefs.skin, 0.72);
    const hairMat = makeMat(effectivePrefs.hair, 0.78);
    const topMat = makeMat(0x8ef012, 0.72);
    const bottomMat = makeMat(0x24283b, 0.78);
    const shoesMat = makeMat(0xf5f5f5, 0.65);
    const bandMat = makeMat(0x1677ff, 0.68);
    const darkMat = makeMat(0x292626, 0.7);
    const soleMat = makeMat(0xf5f5f5, 0.65);
    const markMat = makeMat(0xffffff, 0.4);
    const floorMat = makeMat(resolvedTheme === 'dark' ? 0x1e281b : 0xc5d8c3, 0.92);

    const makeMesh = (geom: THREE.BufferGeometry, mat: THREE.Material, parent: THREE.Object3D = root) => {
      const mesh = new THREE.Mesh(geom, mat);
      mesh.castShadow = !softwareGl;
      mesh.receiveShadow = !softwareGl;
      parent.add(mesh);
      return mesh;
    };

    const ell = (
      mat: THREE.Material,
      sx: number,
      sy: number,
      sz: number,
      parent: THREE.Object3D = root,
    ) => {
      const mesh = makeMesh(new THREE.SphereGeometry(1, 28, 22), mat, parent);
      mesh.scale.set(sx, sy, sz);
      return mesh;
    };

    const torso = ell(topMat, 0.34, 0.43, 0.19);
    const hips = ell(bottomMat, 0.27, 0.2, 0.17);

    const head = new THREE.Group();
    root.add(head);
    ell(skinMat, 0.235, 0.29, 0.22, head);
    const hairCap = ell(hairMat, 0.243, 0.17, 0.225, head);
    hairCap.position.y = 0.16;

    for (const x of [-0.08, 0.08]) {
      const eye = ell(darkMat, 0.022, 0.031, 0.012, head);
      eye.position.set(x, 0.015, 0.209);
      const ear = ell(skinMat, 0.045, 0.075, 0.05, head);
      ear.position.set(x < 0 ? -0.23 : 0.23, 0, 0);
    }

    const nose = ell(skinMat, 0.035, 0.045, 0.045, head);
    nose.position.set(0, -0.045, 0.21);
    const mouth = ell(darkMat, 0.05, 0.009, 0.008, head);
    mouth.position.set(0, -0.12, 0.198);

    const headband = makeMesh(new THREE.TorusGeometry(0.226, 0.025, 12, 48), bandMat, head);
    headband.rotation.x = Math.PI / 2;
    headband.position.y = 0.1;

    const neck = ell(skinMat, 0.1, 0.13, 0.1);
    const collar = makeMesh(new THREE.TorusGeometry(0.112, 0.018, 12, 40), topMat);
    collar.rotation.x = Math.PI / 2;
    const chestMark = makeMesh(new THREE.BoxGeometry(0.075, 0.032, 0.012), markMat);

    const limbs: Array<{ a: RestJointId; b: RestJointId; r: number; mesh: THREE.Mesh }> = [];
    const addSegment = (a: RestJointId, b: RestJointId, r: number, mat: THREE.Material) => {
      const mesh = makeMesh(new THREE.CapsuleGeometry(r, 1, 8, 20), mat);
      limbs.push({ a, b, r, mesh });
    };

    for (const [a, b, c] of [
      [5, 7, 9],
      [6, 8, 10],
    ] as const) {
      addSegment(a, b, 0.095, topMat);
      addSegment(b, c, 0.075, skinMat);
    }

    for (const [a, b, c] of [
      [11, 13, 15],
      [12, 14, 16],
    ] as const) {
      addSegment(a, b, 0.13, bottomMat);
      addSegment(b, c, 0.1, bottomMat);
    }

    const hands = [ell(skinMat, 0.08, 0.115, 0.065), ell(skinMat, 0.08, 0.115, 0.065)];
    const feet = [ell(shoesMat, 0.12, 0.085, 0.21), ell(shoesMat, 0.12, 0.085, 0.21)];
    const soles = [ell(soleMat, 0.125, 0.035, 0.215), ell(soleMat, 0.125, 0.035, 0.215)];

    const floor = makeMesh(new THREE.CircleGeometry(1.65, 72), floorMat, scene);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.03;
    floor.castShadow = false;

    const restVectors = Object.fromEntries(
      JOINT_IDS.map((id) => {
        const [x, y, z] = REST_JOINTS[id];
        return [id, new THREE.Vector3(x, y, z)];
      }),
    ) as Record<RestJointId, THREE.Vector3>;

    const joints = Object.fromEntries(
      JOINT_IDS.map((id) => [id, restVectors[id].clone()]),
    ) as Record<RestJointId, THREE.Vector3>;

    const targetVectors = Object.fromEntries(
      JOINT_IDS.map((id) => [id, restVectors[id].clone()]),
    ) as Record<RestJointId, THREE.Vector3>;

    const setTargetsToRest = () => {
      for (const id of JOINT_IDS) {
        targetVectors[id].copy(restVectors[id]);
      }
    };

    // Pre-allocated scratch vectors — zero per-frame allocations inside animation loop
    const up = new THREE.Vector3(0, 1, 0);
    const vDiff = new THREE.Vector3();
    const vSh = new THREE.Vector3();
    const vHip = new THREE.Vector3();
    const vDir = new THREE.Vector3();
    const vMarkOffset = new THREE.Vector3(0.12, 0.14, 0.185);

    let viewAngle = 0;
    let targetAngle = 0;
    let reduceMotion =
      Boolean(settings.reduce) ||
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    let lastDraw = 0;
    let contextLost = false;
    let rafId = 0;

    const applyLatestAppearance = (prefs: typeof effectivePrefs) => {
      skinMat.color.set(prefs.skin);
      hairMat.color.set(prefs.hair);
      const lookup = (cat: 'top' | 'bottom' | 'shoes' | 'band', mat: THREE.MeshStandardMaterial) => {
        const found = AVATAR_WARDROBE.find((w) => w.id === prefs[cat] && w.category === cat);
        if (found?.color) mat.color.set(found.color);
      };
      lookup('top', topMat);
      lookup('bottom', bottomMat);
      lookup('shoes', shoesMat);
      lookup('band', bandMat);
      headband.visible = prefs.band !== 'none';
    };

    rigRef.current = {
      applyAppearance: () => applyLatestAppearance(effectivePrefsRef.current),
      applyTheme: (isDark: boolean) => {
        floorMat.color.setHex(isDark ? 0x1e281b : 0xc5d8c3);
        hemi.intensity = isDark ? 1.55 : 1.9;
      },
      setPreview: (on: boolean) => {
        setTargetsToRest();
        if (on) {
          targetVectors[7].set(-0.68, 2.03, 0);
          targetVectors[8].set(0.68, 2.03, 0);
          targetVectors[9].set(-1.02, 2.03, 0);
          targetVectors[10].set(1.02, 2.03, 0);
        }
      },
      setTurned: (on: boolean) => {
        targetAngle = on ? 0.55 : 0;
      },
      resetPose: () => {
        setTargetsToRest();
      },
      setReduceMotion: (val: boolean) => {
        reduceMotion = val;
      },
      setTargetFromPose: (p: PoseKeypoint[]) => {
        const allValid = [5,6,11,12].every(
          (i) =>
            p[i] &&
            (p[i].score ?? 0) >= 0.45 &&
            Number.isFinite(p[i].x) &&
            Number.isFinite(p[i].y),
        );
        if (!allValid) {
          updateStatus('Step back until your full body is visible.');
          return;
        }
        const shX = (p[5].x + p[6].x) / 2;
        const hipY = (p[11].y + p[12].y) / 2;
        const shY = (p[5].y + p[6].y) / 2;
        const scale = 0.79 / Math.max(30, Math.abs(hipY - shY));

        for (const i of JOINT_IDS) {
          const kp = p[i];
          if (!kp || (kp.score??0)<=.45) continue;
          const nx = Math.max(-1.5, Math.min(1.5, (shX - kp.x) * scale));
          const ny = Math.max(0.08, Math.min(3.15, 1.24 + (hipY - kp.y) * scale));
          targetVectors[i].set(nx, ny, 0);
        }
        lastPoseTimeRef.current = performance.now();
        updateStatus('Live · approximate front-facing movement');
      },
    };

    applyLatestAppearance(effectivePrefsRef.current);

    const handleResize = () => {
      const w = stage.clientWidth;
      const h = stage.clientHeight;
      if (w <= 0 || h <= 0) return;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.position.z = 6.6 * Math.max(1, 0.8 / camera.aspect);
      camera.updateProjectionMatrix();
    };

    const ro = new ResizeObserver(handleResize);
    ro.observe(stage);
    handleResize();

    const onContextLost = (e: Event) => {
      e.preventDefault();
      contextLost = true;
      updateStatus('3D display paused — recovering graphics context.');
    };
    const onContextRestored = () => {
      contextLost = false;
      updateStatus('Ready · 3D display restored.');
    };
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const draw = (now: number) => {
      const dt = Math.min(100, Math.max(0, now - (lastDraw || now)));
      lastDraw = now;
      const blend = reduceMotion ? 1 : 1 - Math.exp(-dt / (activeModeRef.current ? 24 : 75));

      for (const id of JOINT_IDS) {
        joints[id].lerp(targetVectors[id], blend);
      }

      for (const limb of limbs) {
        const a = joints[limb.a];
        const b = joints[limb.b];
        vDiff.subVectors(b, a);
        const len = vDiff.length();
        limb.mesh.position.addVectors(a, b).multiplyScalar(0.5);
        if (len > 0.0001) {
          vDir.copy(vDiff).divideScalar(len);
          limb.mesh.quaternion.setFromUnitVectors(up, vDir);
        }
        limb.mesh.scale.y = Math.max(0.08, len) / (1 + 2 * limb.r);
      }

      vSh.addVectors(joints[5], joints[6]).multiplyScalar(0.5);
      vHip.addVectors(joints[11], joints[12]).multiplyScalar(0.5);

      torso.position.copy(vSh).lerp(vHip, 0.43);
      vDir.subVectors(vSh, vHip);
      if (vDir.lengthSq() > 0.00001) {
        vDir.normalize();
        torso.quaternion.setFromUnitVectors(up, vDir);
      }

      hips.position.copy(vHip);
      hips.quaternion.copy(torso.quaternion);

      head.position.copy(joints[0]);
      neck.position.copy(vSh).lerp(head.position, 0.28);
      collar.position.copy(vSh).lerp(head.position, 0.08);
      chestMark.position.copy(torso.position).add(vMarkOffset);
      chestMark.quaternion.copy(torso.quaternion);

      hands[0].position.copy(joints[9]);
      hands[1].position.copy(joints[10]);

      for (let i = 0; i < 2; i++) {
        const ankle = joints[(15 + i) as RestJointId];
        feet[i].position.copy(ankle);
        feet[i].position.z += 0.07;
        soles[i].position.copy(feet[i].position);
        soles[i].position.y -= 0.065;
      }

      viewAngle += (targetAngle - viewAngle) * blend;
      root.rotation.y = viewAngle;

      renderer.render(scene, camera);
    };

    let liveQuality = false;
    const tick = (now: number) => {
      if (liveQuality !== activeModeRef.current) {
        liveQuality = activeModeRef.current;
        renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, softwareGl ? 1 : liveQuality ? 1.15 : 1.75));
        renderer.shadowMap.enabled = !softwareGl && !liveQuality;
      }
      if (activeModeRef.current && now - lastPoseTimeRef.current > 650) {
        setTargetsToRest();
        // The tracker provides joint-specific guidance.
      }
      // Keep live tracking responsive, cap wardrobe rendering on high-refresh displays.
      if (!document.hidden && !contextLost && (liveQuality || now - lastDraw >= 32)) {
        draw(now);
      }
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      ro.disconnect();
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);

      // Several limbs share the same materials and geometries.
      const resources = new Set<THREE.BufferGeometry | THREE.Material>();
      scene.traverse((obj) => {
        if (!(obj instanceof THREE.Mesh)) return;
        resources.add(obj.geometry);
        if (Array.isArray(obj.material)) {
          obj.material.forEach((material) => resources.add(material));
        } else {
          resources.add(obj.material);
        }
      });
      for (const resource of resources) resource.dispose();

      envTex.dispose();
      renderer.dispose();
      renderer.domElement.remove();
      rigRef.current = null;
    };
    // We intentionally create the WebGL scene once per mount and sync prefs/theme via rigRef
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Keep latest effectivePrefs accessible to rigRef
  useEffect(() => {
    if (!rigRef.current) return;
    // Trigger update via wrapper
    const apply = rigRef.current.applyAppearance;
    apply();
  }, [effectivePrefs]);

  // Visibility & pagehide camera stop
  useEffect(() => {
    const onVisibility = () => {
      if (document.hidden) stopCamera();
    };
    const onPageHide = () => stopCamera();

    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    return () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      stopCamera();
    };
  }, [stopCamera]);

  const handleStartCamera = async () => {
    if (!videoRef.current) return;
    if (!engineRef.current) {
      engineRef.current = new MotionEngine(videoRef.current);
    }
    setPreviewPose(false);
    setCameraBusy(true);
    setCameraActive(false);
    rigRef.current?.resetPose();

    await engineRef.current.start({
      state: (msg) => updateStatus(msg),
      ready: () => {
        activeModeRef.current = true;
        lastPoseTimeRef.current = performance.now();
        setCameraBusy(false);
        setCameraActive(true);
        updateStatus('Stand in view…');
      },
      profile: () => 'avatar',
      frame: (kp, tracking) => {
        if (tracking.ready) rigRef.current?.setTargetFromPose(kp);
        else updateStatus(tracking.message);
      },
      error: (msg) => {
        stopCamera();
        updateStatus(msg);
      },
    });
  };

  const handleTogglePreview = () => {
    studioAudio.play('snap');
    const next = !previewPose;
    setPreviewPose(next);
    rigRef.current?.setPreview(next);
    updateStatus(next ? 'Demonstration · arms extended' : 'Camera off · preview your character.');
  };

  const handleToggleView = () => {
    studioAudio.play('pop');
    const next = !turnedView;
    setTurnedView(next);
    rigRef.current?.setTurned(next);
  };

  const filteredItems = useMemo(
    () =>
      AVATAR_WARDROBE.filter((item) => category === 'all' || item.category === category),
    [category],
  );

  return (
    <div className="min-h-screen bg-[var(--mp-bg)] text-[var(--mp-ink)]">
      {/* Studio Top Navigation */}
      <header className="sticky top-0 z-30 border-b border-[var(--mp-line)] bg-[var(--mp-bg)]/95 backdrop-blur-xl">
        <div className="mx-auto flex max-w-[1320px] items-center justify-between gap-3 px-5 py-3 sm:px-8">
          <div className="flex flex-wrap items-center gap-3">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setSection('play');
              }}
              className="rounded-lg py-1 pr-2 text-left"
            >
              <BrandLogo />
            </button>
            <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#4d8f08] dark:text-[#8ef012]">
              3D Avatar Lab
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => {
                stopCamera();
                openAcademyView('discover');
              }}
              className="inline-flex min-h-[44px] whitespace-nowrap items-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
            >
              ← Academy
            </button>
            <button
              type="button"
              onClick={() => {
                stopCamera();
                setSection('play');
              }}
              className="inline-flex min-h-[44px] whitespace-nowrap items-center rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 text-xs font-semibold text-[var(--mp-ink)] transition-colors hover:bg-[var(--mp-sage)]"
            >
              ← Play Arena
            </button>
            <SoundToggleButton />
            <ThemeCycleButton />
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-[1320px] px-5 py-8 sm:px-8">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4 border-b border-[var(--mp-line)] pb-6">
          <div>
            <p className="text-[11px] font-bold uppercase tracking-[0.16em] text-[var(--mp-muted)]">
              Live Browser Pose Mirror · Zero Uploads
            </p>
            <h1 className="mt-1.5 font-display text-4xl sm:text-6xl font-normal tracking-tight">
              Your 3D Motion Avatar
            </h1>
          </div>
          <p className="max-w-md text-sm text-[var(--mp-muted)]">
            Customise your character with rewards earned in the Academy, or mirror your real movement inside the browser.
          </p>
        </div>

        <div className="grid gap-7 lg:grid-cols-[1.15fr_0.85fr]">
          {/* Left: Atmospheric 3D Stage & Controls */}
          <section className="flex flex-col">
            <div
              ref={stageRef}
              className={`mp-kinetic-grid relative aspect-[4/3] w-full overflow-hidden rounded-3xl border border-[var(--mp-line)] ${
                resolvedTheme === 'dark'
                  ? 'bg-[radial-gradient(ellipse_at_50%_42%,rgba(142,240,18,0.12),transparent_62%),linear-gradient(180deg,#080b08_0%,#121811_100%)]'
                  : 'bg-[radial-gradient(ellipse_at_50%_40%,rgba(255,255,255,0.9),transparent_64%),linear-gradient(180deg,#edf3ea_0%,#d4e3cf_100%)]'
              }`}
            >
              <Studio scene="mobility" lit={cameraActive}/>
              {/* Floating stage HUD */}
              <div className="pointer-events-none absolute inset-x-4 top-4 z-10 flex items-center justify-between gap-2 text-[11px] font-semibold">
                <span
                  role="status"
                  className="rounded-full bg-[var(--mp-surface)]/85 backdrop-blur-md border border-[var(--mp-line)] px-3.5 py-1.5 text-[var(--mp-ink)]"
                >
                  {status}
                </span>
                <span className="rounded-full bg-[var(--mp-surface)]/85 backdrop-blur-md border border-[var(--mp-line)] px-3.5 py-1.5 tabular-nums text-[var(--mp-muted)]">
                  Unlocked <strong className="text-[var(--mp-ink)]">{unlockedCount}/{totalRewardCount}</strong>
                </span>
              </div>

              {webglError && (
                <div className="absolute inset-0 flex items-center justify-center p-6 text-center">
                  <p className="max-w-sm text-sm font-medium text-[var(--mp-muted)]">
                    {webglError}
                  </p>
                </div>
              )}

              {/* Optional local webcam preview inset */}
              <video
                ref={videoRef}
                playsInline
                muted
                hidden={!showWebcam}
                className="absolute bottom-3.5 right-3.5 z-10 h-28 w-36 -scale-x-100 rounded-2xl border border-white/60 bg-black object-cover shadow-xl"
              />
            </div>

            <div className="mt-4 flex flex-wrap gap-2">
              <button
                type="button"
                disabled={cameraBusy || cameraActive}
                onClick={handleStartCamera}
                className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full bg-[#8ef012] px-5 text-xs font-bold text-[#141914] transition-transform hover:scale-[1.02] disabled:opacity-45"
              >
                <Camera className="h-4 w-4" aria-hidden="true" />
                <span>Start camera</span>
              </button>
              <button
                type="button"
                disabled={!cameraBusy && !cameraActive}
                onClick={stopCamera}
                className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 text-xs font-semibold hover:bg-[var(--mp-sage)] disabled:opacity-40"
              >
                <Square className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Stop</span>
              </button>
              <button
                type="button"
                disabled={cameraBusy || cameraActive}
                onClick={handleTogglePreview}
                aria-pressed={previewPose}
                className={`inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors disabled:opacity-40 ${
                  previewPose
                    ? 'border-[var(--mp-ink)] bg-[var(--mp-sage)]'
                    : 'border-[var(--mp-line)] bg-[var(--mp-surface)] hover:bg-[var(--mp-sage)]'
                }`}
              >
                <Sparkles className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{previewPose ? 'Rest pose' : 'Preview pose'}</span>
              </button>
              <button
                type="button"
                onClick={handleToggleView}
                aria-pressed={turnedView}
                className={`inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border px-4 text-xs font-semibold transition-colors ${
                  turnedView
                    ? 'border-[var(--mp-ink)] bg-[var(--mp-sage)]'
                    : 'border-[var(--mp-line)] bg-[var(--mp-surface)] hover:bg-[var(--mp-sage)]'
                }`}
              >
                <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Rotate view</span>
              </button>
              <button
                type="button"
                disabled={!cameraActive}
                onClick={() => setShowWebcam((v) => !v)}
                className="inline-flex min-h-[44px] whitespace-nowrap items-center gap-2 rounded-full border border-[var(--mp-line)] bg-[var(--mp-surface)] px-4 text-xs font-semibold hover:bg-[var(--mp-sage)] disabled:opacity-40"
              >
                {showWebcam ? (
                  <EyeOff className="h-3.5 w-3.5" aria-hidden="true" />
                ) : (
                  <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{showWebcam ? 'Hide camera' : 'Show camera'}</span>
              </button>
            </div>
          </section>

          {/* Right: Hairline-Unified Studio Wardrobe & Swatch Controls */}
          <aside className="rounded-3xl border border-[var(--mp-line)] bg-[var(--mp-surface)] overflow-hidden flex flex-col">
            <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[var(--mp-line)] px-6 py-5">
              <div>
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[var(--mp-muted)]">
                  Studio Wardrobe
                </p>
                <h2 className="mt-1 font-display text-3xl font-normal">Customise &amp; Unlock</h2>
              </div>
              {saveNote && (
                <span className="text-xs font-medium text-[#4d8f08] dark:text-[#8ef012]" role="status">
                  {saveNote}
                </span>
              )}
            </div>

            {/* Unified hairline unlock counters */}
            <div className="grid grid-cols-2 divide-x divide-[var(--mp-line)] border-b border-[var(--mp-line)] bg-[var(--mp-surface-alt)]/50">
              <div className="px-6 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)]">
                  Unique practices
                </div>
                <div className="mt-1 font-display text-3xl font-normal tabular-nums">
                  {counts.practice} <span className="text-[var(--mp-muted)]">/ 8</span>
                </div>
              </div>
              <div className="px-6 py-4">
                <div className="text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)]">
                  Knowledge checks
                </div>
                <div className="mt-1 font-display text-3xl font-normal tabular-nums">
                  {counts.lab} <span className="text-[var(--mp-muted)]">/ 4</span>
                </div>
              </div>
            </div>

            <div className="p-6 space-y-6 flex-1">
              {/* Tactile Skin & Hair Swatches */}
              <div className="grid gap-5 sm:grid-cols-2">
                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)]">
                    Skin tone
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Skin tone">
                    {SKIN_TONES.map((t) => {
                      const active = effectivePrefs.skin === t.value;
                      return (
                        <button
                          key={t.value}
                          type="button"
                          title={t.label}
                          aria-label={t.label}
                          aria-pressed={active}
                          onClick={() => persistAppearance({ skin: t.value })}
                          className={`h-9 w-9 rounded-full border-2 transition-transform ${
                            active
                              ? 'scale-110 border-[#8ef012] ring-2 ring-[var(--mp-ink)]/20'
                              : 'border-[var(--mp-line)] hover:scale-105'
                          }`}
                          style={{ backgroundColor: t.value }}
                        />
                      );
                    })}
                  </div>
                </div>

                <div>
                  <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-[var(--mp-muted)]">
                    Hair colour
                  </span>
                  <div className="mt-2.5 flex flex-wrap gap-2" role="group" aria-label="Hair colour">
                    {HAIR_COLORS.map((h) => {
                      const active = effectivePrefs.hair === h.value;
                      return (
                        <button
                          key={h.value}
                          type="button"
                          title={h.label}
                          aria-label={h.label}
                          aria-pressed={active}
                          onClick={() => persistAppearance({ hair: h.value })}
                          className={`h-9 w-9 rounded-full border-2 transition-transform ${
                            active
                              ? 'scale-110 border-[#8ef012] ring-2 ring-[var(--mp-ink)]/20'
                              : 'border-[var(--mp-line)] hover:scale-105'
                          }`}
                          style={{ backgroundColor: h.value }}
                        />
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Segmented Category Filter Tabs */}
              <div>
                <div className="flex flex-wrap gap-1.5" role="group" aria-label="Filter wardrobe category">
                  {(
                    [
                      ['all', 'All'],
                      ['top', 'Tops'],
                      ['bottom', 'Bottoms'],
                      ['shoes', 'Trainers'],
                      ['band', 'Headbands'],
                    ] as const
                  ).map(([val, label]) => {
                    const active = category === val;
                    return (
                      <button
                        key={val}
                        type="button"
                        aria-pressed={active}
                        onClick={() => setCategory(val)}
                        className={`min-h-[38px] whitespace-nowrap rounded-full border px-3.5 text-xs font-semibold transition-colors ${
                          active
                            ? 'border-[#8ef012] bg-[#8ef012] text-[#141914]'
                            : 'border-[var(--mp-line)] bg-[var(--mp-bg)] text-[var(--mp-muted)] hover:text-[var(--mp-ink)]'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>

                {/* Clean 2-col Wardrobe Grid */}
                <div className="mt-4 grid gap-2.5 sm:grid-cols-2">
                  {filteredItems.map((item) => {
                    const available = isWardrobeItemAvailable(item, counts);
                    const equipped = effectivePrefs[item.category] === item.id;
                    return (
                      <button
                        key={`${item.category}-${item.id}`}
                        type="button"
                        disabled={!available}
                        aria-pressed={equipped}
                        onClick={() => persistAppearance({ [item.category]: item.id })}
                        className={`mp-tactile flex min-h-[60px] flex-col items-start justify-between rounded-2xl border p-3.5 text-left ${
                          equipped
                            ? 'mp-slot-snap border-[#8ef012] bg-[var(--mp-sage)]'
                            : available
                            ? 'border-[var(--mp-line)] bg-[var(--mp-bg)] hover:bg-[var(--mp-sage)]/50'
                            : 'border-[var(--mp-line)] bg-[var(--mp-bg)] opacity-50'
                        }`}
                      >
                        <div className="flex items-center gap-2 text-xs font-bold">
                          <span
                            className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border border-black/20"
                            style={{ background: item.color ?? 'transparent' }}
                          />
                          <span>{item.label}</span>
                        </div>
                        <span className="mt-1.5 text-[11px] text-[var(--mp-muted)]">
                          {!available
                            ? `Locked · ${item.requiredCount} ${
                                item.requirementType === 'practice'
                                  ? 'practices'
                                  : 'checks'
                              }`
                            : equipped
                            ? 'Equipped'
                            : 'Unlocked · equip'}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Navigation links to unlock more items */}
              <div className="flex flex-wrap gap-2.5 border-t border-[var(--mp-line)] pt-5">
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    openAcademyView('studio');
                  }}
                  className="inline-flex min-h-[44px] whitespace-nowrap items-center rounded-full bg-[#8ef012] px-5 text-xs font-bold text-[#141914]"
                >
                  Practise a movement →
                </button>
                <button
                  type="button"
                  onClick={() => {
                    stopCamera();
                    openAcademyView('lab');
                  }}
                  className="inline-flex min-h-[44px] whitespace-nowrap items-center rounded-full border border-[var(--mp-line)] px-5 text-xs font-semibold hover:bg-[var(--mp-sage)]"
                >
                  Explore Movement Lab →
                </button>
              </div>
            </div>
          </aside>
        </div>
      </main>
    </div>
  );
};
