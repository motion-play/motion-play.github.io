
import * as THREE from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";

gsap.registerPlugin(ScrollTrigger);


// --------------------------------
// HERO ANIMATION
// --------------------------------

const timeline = gsap.timeline();

timeline.from(".title", {
    y: 100,
    opacity: 0,
    duration: 1,
    ease: "power4.out"
});

timeline.from(".subtitle", {
    y: 40,
    opacity: 0,
    duration: 0.8
}, "-=0.5");

timeline.from(".button", {
    scale: 0,
    opacity: 0,
    duration: 0.6,
    ease: "back.out(1.7)"
}, "-=0.3");


// --------------------------------
// CARD ANIMATION
// --------------------------------

gsap.from(".card", {
    scrollTrigger: {
        trigger: ".cards",
        start: "top 70%"
    },
    y: 100,
    opacity: 0,
    duration: 1,
    stagger: 0.3
});


// --------------------------------
// SCROLL TITLE
// --------------------------------

gsap.from(".scroll-title", {
    scrollTrigger: {
        trigger: ".scroll-section",
        start: "top 70%",
        end: "top 20%",
        scrub: true
    },
    x: -200,
    opacity: 0,
    scale: 0.5
});


// --------------------------------
// BUTTON HOVER
// --------------------------------

const button = document.querySelector(".button");

button.addEventListener("mouseenter", () => {
    gsap.to(button, {
        scale: 1.1,
        duration: 0.3
    });
});

button.addEventListener("mouseleave", () => {
    gsap.to(button, {
        scale: 1,
        duration: 0.3
    });
});


// =================================
// THREE.JS GLB SECTION
// =================================

const canvas = document.querySelector("#model-canvas");

const scene = new THREE.Scene();

const camera = new THREE.PerspectiveCamera(
    35,
    canvas.clientWidth / canvas.clientHeight,
    0.1,
    100
);

camera.position.set(0, 0, 6);


// RENDERER

const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true
});

renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(canvas.clientWidth, canvas.clientHeight);

renderer.outputColorSpace = THREE.SRGBColorSpace;


// LIGHTING

const ambientLight = new THREE.AmbientLight(0xffffff, 2);
scene.add(ambientLight);

const directionalLight = new THREE.DirectionalLight(0xffffff, 3);
directionalLight.position.set(3, 5, 5);
scene.add(directionalLight);


// LOAD GLB

let model;

const loader = new GLTFLoader();

loader.load(
    "./Robot.glb",

    (gltf) => {

        model = gltf.scene;

        scene.add(model);

        // Centre the model
        const box = new THREE.Box3().setFromObject(model);
        const centre = box.getCenter(new THREE.Vector3());

        model.position.sub(centre);

        // Normalise model size
        const size = box.getSize(new THREE.Vector3());
        const maxDimension = Math.max(size.x, size.y, size.z);

        if (maxDimension > 0) {
            model.scale.setScalar(2.5 / maxDimension);
        }

        // Initial state
        gsap.set(model.scale, {
            x: 0,
            y: 0,
            z: 0
        });

        // Reveal model
        gsap.to(model.scale, {
            x: 1,
            y: 1,
            z: 1,
            duration: 2,
            ease: "elastic.out(1, 0.6)"
        });

        // Continuous rotation
        gsap.to(model.rotation, {
            y: Math.PI * 2,
            duration: 10,
            repeat: -1,
            ease: "none"
        });

        // Scroll-controlled movement
        gsap.to(model.rotation, {
            x: 0.4,
            scrollTrigger: {
                trigger: ".model-section",
                start: "top top",
                end: "bottom top",
                scrub: 1
            }
        });

        gsap.to(model.position, {
            y: 1,
            scrollTrigger: {
                trigger: ".model-section",
                start: "top top",
                end: "bottom top",
                scrub: 1
            }
        });

        document.querySelector(".model-loading").style.display = "none";

    },

    undefined,

    (error) => {
        console.error("GLB loading error:", error);
        document.querySelector(".model-loading").textContent =
            "Unable to load 3D model.";
    }
);


// RESPONSIVE RESIZE

function resizeViewer() {

    const width = canvas.clientWidth;
    const height = canvas.clientHeight;

    camera.aspect = width / height;
    camera.updateProjectionMatrix();

    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));

}

window.addEventListener("resize", resizeViewer);


// RENDER LOOP

function animate() {

    requestAnimationFrame(animate);

    renderer.render(scene, camera);

}

animate();
