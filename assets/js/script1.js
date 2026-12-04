
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

gsap.registerPlugin(ScrollTrigger);

// -------------------------------------
// THREE.JS SCENE
// -------------------------------------

const canvas = document.querySelector("#model-canvas");

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    35,
    window.innerWidth / window.innerHeight,
    0.1,
    100
);

camera.position.set(0, 0, 7);

const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.outputColorSpace = THREE.SRGBColorSpace;

// -------------------------------------
// LIGHTING
// -------------------------------------

scene.add(new THREE.AmbientLight(0xffffff, 2));

const keyLight = new THREE.DirectionalLight(0xffffff, 3);
keyLight.position.set(3, 5, 5);
scene.add(keyLight);

const fillLight = new THREE.PointLight(0x8b5cf6, 20);
fillLight.position.set(-3, 1, 3);
scene.add(fillLight);

// -------------------------------------
// MODEL CONTAINER
// -------------------------------------

// The wrapper is what GSAP will animate.
// The GLB remains inside it.

const wrapper = new THREE.Group();
scene.add(wrapper);

let mixer = null;
let modelLoaded = false;

// -------------------------------------
// LOAD GLB
// -------------------------------------

const loader = new GLTFLoader();

loader.load(
    "./Robot.glb",

    (gltf) => {

        const model = gltf.scene;

        wrapper.add(model);

        // Centre the model
        const box = new THREE.Box3().setFromObject(model);
        const centre = box.getCenter(new THREE.Vector3());
        const size = box.getSize(new THREE.Vector3());

        model.position.sub(centre);

        // Normalise model dimensions
        const maxDimension = Math.max(size.x, size.y, size.z);

        if (maxDimension > 0) {
            model.scale.setScalar(2.5 / maxDimension);
        }

        // Initial position
        wrapper.position.set(1.2, 0, 0);

        // Initial scale
        wrapper.scale.setScalar(0);

        // Blender animations, if present
        if (gltf.animations.length > 0) {
            mixer = new THREE.AnimationMixer(model);

            gltf.animations.forEach((clip) => {
                mixer.clipAction(clip).play();
            });
        }

        modelLoaded = true;

        // Start GSAP animations
        createScrollAnimations();

    },

    undefined,

    (error) => {
        console.error("GLB loading error:", error);
    }
);


// =====================================
// GSAP SCROLL ANIMATIONS
// =====================================

function createScrollAnimations() {

    const tl = gsap.timeline({

        scrollTrigger: {
            trigger: ".story",
            start: "top top",
            end: "bottom bottom",
            scrub: 1
        }

    });

    // 01 - INTRO
    // Character appears on the right

    tl.to(wrapper.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 1
    }, 0);

    tl.to(wrapper.position, {
        x: 1.2,
        y: 0,
        duration: 1
    }, 0);


    // 02 - MOVE TO LEFT

    tl.to(wrapper.position, {
        x: -1.2,
        y: 0.2,
        duration: 1
    }, 1);

    tl.to(wrapper.rotation, {
        y: Math.PI * 0.5,
        duration: 1
    }, 1);


    // 03 - MOVE BACK TO RIGHT

    tl.to(wrapper.position, {
        x: 1.2,
        y: -0.2,
        duration: 1
    }, 2);

    tl.to(wrapper.rotation, {
        y: Math.PI,
        duration: 1
    }, 2);


    // 04 - ZOOM IN

    tl.to(wrapper.position, {
        x: -0.8,
        y: 0,
        duration: 1
    }, 3);

    tl.to(wrapper.scale, {
        x: 1.5,
        y: 1.5,
        z: 1.5,
        duration: 1
    }, 3);

    tl.to(camera.position, {
        z: 5.5,
        duration: 1
    }, 3);


    // 05 - FINAL SECTION

    tl.to(wrapper.position, {
        x: 1.2,
        y: 0,
        duration: 1
    }, 4);

    tl.to(wrapper.scale, {
        x: 1,
        y: 1,
        z: 1,
        duration: 1
    }, 4);

    tl.to(camera.position, {
        z: 7,
        duration: 1
    }, 4);

    tl.to(wrapper.rotation, {
        y: Math.PI * 2,
        duration: 1
    }, 4);

}


// =====================================
// TEXT ANIMATIONS
// =====================================

document.querySelectorAll(".panel").forEach((panel, index) => {

    const content = panel.querySelector(".content");

    gsap.from(content, {

        y: 80,
        opacity: 0,
        duration: 1,
        ease: "power3.out",

        scrollTrigger: {
            trigger: panel,
            start: "top 70%",
            toggleActions: "play none none reverse"
        }

    });

});


// =====================================
// BUTTON ANIMATION
// =====================================

const explore = document.querySelector(".explore");

explore.addEventListener("mouseenter", () => {

    gsap.to(explore, {
        scale: 1.1,
        duration: 0.3,
        ease: "power2.out"
    });

});

explore.addEventListener("mouseleave", () => {

    gsap.to(explore, {
        scale: 1,
        duration: 0.3
    });

});

explore.addEventListener("click", () => {

    document.querySelector(".section-two").scrollIntoView({
        behavior: "smooth"
    });

});


// =====================================
// FLOATING ANIMATION
// =====================================

// A subtle floating animation independent
// of the scroll-controlled position.

const floatMotion = gsap.to(wrapper.position, {
    y: "+=0.12",
    duration: 2,
    repeat: -1,
    yoyo: true,
    ease: "sine.inOut",
    paused: true
});

// Start floating once the model loads
const startFloating = () => floatMotion.play();


// =====================================
// RESPONSIVE
// =====================================

window.addEventListener("resize", () => {

    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();

    renderer.setSize(window.innerWidth, window.innerHeight);

    renderer.setPixelRatio(
        Math.min(window.devicePixelRatio, 2)
    );

});


// =====================================
// RENDER LOOP
// =====================================

const clock = new THREE.Clock();

function animate() {

    requestAnimationFrame(animate);

    const delta = clock.getDelta();

    if (mixer) {
        mixer.update(delta);
    }

    renderer.render(scene, camera);

}

animate();

// Start floating after loading
const checkModel = setInterval(() => {
    if (modelLoaded) {
        startFloating();
        clearInterval(checkModel);
    }
}, 100);
