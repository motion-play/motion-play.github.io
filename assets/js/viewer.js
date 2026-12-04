
import * as THREE from 'https://cdn.jsdelivr.net/npm/three@0.170.0/build/three.module.js';

import { OrbitControls } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/controls/OrbitControls.js';

import { GLTFLoader } from 'https://cdn.jsdelivr.net/npm/three@0.170.0/examples/jsm/loaders/GLTFLoader.js';

// =====================================
// ELEMENTS
// =====================================

const container = document.getElementById('viewer');
const loading = document.getElementById('loading');

const fileInput = document.getElementById('fileInput');
const playButton = document.getElementById('playButton');
const resetButton = document.getElementById('resetButton');
const fullscreenButton = document.getElementById('fullscreenButton');

// =====================================
// SCENE
// =====================================

const scene = new THREE.Scene();

scene.background = new THREE.Color(0x111827);

// =====================================
// CAMERA
// =====================================

const camera = new THREE.PerspectiveCamera(
    45,
    container.clientWidth / container.clientHeight,
    0.01,
    10000
);

camera.position.set(3, 2, 5);

// =====================================
// RENDERER
// =====================================

const renderer = new THREE.WebGLRenderer({
    antialias: true,
    alpha: false
});

renderer.setSize(
    container.clientWidth,
    container.clientHeight
);

renderer.setPixelRatio(
    Math.min(window.devicePixelRatio, 2)
);

renderer.outputColorSpace = THREE.SRGBColorSpace;

renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1;

renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;

container.appendChild(renderer.domElement);

// =====================================
// ORBIT CONTROLS
// =====================================

const controls = new OrbitControls(
    camera,
    renderer.domElement
);

controls.enableDamping = true;
controls.dampingFactor = 0.05;

controls.enableZoom = true;
controls.enablePan = true;
controls.enableRotate = true;

// =====================================
// LIGHTING
// =====================================

const hemisphereLight = new THREE.HemisphereLight(
    0xffffff,
    0x444444,
    2
);

scene.add(hemisphereLight);

const mainLight = new THREE.DirectionalLight(
    0xffffff,
    3
);

mainLight.position.set(5, 10, 7);
mainLight.castShadow = true;

scene.add(mainLight);

// Additional fill light
const fillLight = new THREE.DirectionalLight(
    0xffffff,
    1
);

fillLight.position.set(-5, 3, -5);

scene.add(fillLight);

// =====================================
// GRID
// =====================================

const grid = new THREE.GridHelper(
    10,
    20,
    0x555555,
    0x333333
);

scene.add(grid);

// =====================================
// GLB LOADER
// =====================================

const loader = new GLTFLoader();

let currentModel = null;
let mixer = null;
let animationAction = null;
let animationClips = [];

let currentObjectURL = null;

// =====================================
// CAMERA POSITIONING
// =====================================

function positionCamera(model) {

    const box = new THREE.Box3().setFromObject(model);

    const centre = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    const maxDimension = Math.max(
        size.x,
        size.y,
        size.z
    );

    const safeSize = maxDimension || 1;

    controls.target.copy(centre);

    camera.position.set(
        centre.x + safeSize * 1.5,
        centre.y + safeSize,
        centre.z + safeSize * 1.5
    );

    camera.near = Math.max(safeSize / 1000, 0.001);
    camera.far = Math.max(safeSize * 100, 100);

    camera.updateProjectionMatrix();

    controls.minDistance = safeSize * 0.1;
    controls.maxDistance = safeSize * 10;

    controls.update();

}

// =====================================
// LOAD MODEL
// =====================================

function loadModel(url) {

    loading.style.display = 'block';
    loading.textContent = 'Loading model...';

    loader.load(

        url,

        (gltf) => {

            // Remove old model
            if (currentModel) {

                scene.remove(currentModel);

                currentModel.traverse((child) => {

                    if (child.isMesh) {

                        child.geometry.dispose();

                        if (Array.isArray(child.material)) {
                            child.material.forEach(material => material.dispose());
                        } else if (child.material) {
                            child.material.dispose();
                        }

                    }

                });

            }

            // Stop old animation
            if (mixer) {
                mixer.stopAllAction();
                mixer.uncacheRoot(currentModel);
                mixer = null;
            }

            // Load new model
            currentModel = gltf.scene;

            scene.add(currentModel);

            // Shadows
            currentModel.traverse((child) => {

                if (child.isMesh) {

                    child.castShadow = true;
                    child.receiveShadow = true;

                }

            });

            // Position camera
            positionCamera(currentModel);

            // Animation setup
            animationClips = gltf.animations;

            animationAction = null;

            if (animationClips.length > 0) {

                mixer = new THREE.AnimationMixer(currentModel);

                animationAction = mixer.clipAction(animationClips[0]);

                animationAction.play();

                playButton.textContent = 'Pause';

                console.log('Animations found:');

                animationClips.forEach((clip, index) => {

                    console.log(index, clip.name, clip.duration);

                });

            } else {

                playButton.textContent = 'No Animation';

            }

            loading.style.display = 'none';

            console.log('GLB successfully loaded:', gltf);

        },

        (progress) => {

            if (progress.total > 0) {

                const percent = Math.round(
                    (progress.loaded / progress.total) * 100
                );

                loading.textContent = `Loading ${percent}%`;

            }

        },

        (error) => {

            console.error('GLB loading failed:', error);

            loading.textContent = 'Failed to load GLB model.';

        }

    );

}

// =====================================
// AUTOMATIC MODEL LOAD
// =====================================

// Place your model here:
// models/character.glb

loadModel('./demo2.glb');

// =====================================
// UPLOAD LOCAL GLB
// =====================================

fileInput.addEventListener('change', (event) => {

    const file = event.target.files[0];

    if (!file) return;

    // Release previous uploaded file URL
    if (currentObjectURL) {
        URL.revokeObjectURL(currentObjectURL);
    }

    currentObjectURL = URL.createObjectURL(file);

    loadModel(currentObjectURL);

    // Allow selecting the same file again
    fileInput.value = '';

});

// =====================================
// PLAY / PAUSE
// =====================================

playButton.addEventListener('click', () => {

    if (!animationAction) return;

    animationAction.paused = !animationAction.paused;

    playButton.textContent = animationAction.paused
        ? 'Play'
        : 'Pause';

});

// =====================================
// RESET CAMERA
// =====================================

resetButton.addEventListener('click', () => {

    if (!currentModel) return;

    positionCamera(currentModel);

});

// =====================================
// FULLSCREEN
// =====================================

fullscreenButton.addEventListener('click', async () => {

    try {

        if (!document.fullscreenElement) {

            await container.requestFullscreen();

        } else {

            await document.exitFullscreen();

        }

    } catch (error) {

        console.error('Fullscreen error:', error);

    }

});

// =====================================
// RESIZE
// =====================================

window.addEventListener('resize', () => {

    camera.aspect =
        container.clientWidth / container.clientHeight;

    camera.updateProjectionMatrix();

    renderer.setSize(
        container.clientWidth,
        container.clientHeight
    );

});

// =====================================
// ANIMATION LOOP
// =====================================

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    if (mixer) {
        mixer.update(delta);
    }

    controls.update();

    renderer.render(scene, camera);

}

animate();
