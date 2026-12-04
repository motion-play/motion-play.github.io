
gsap.registerPlugin(ScrollTrigger);

// INTRO ANIMATION
const intro = gsap.timeline({
  defaults: {
    ease: "power4.out"
  }
});

intro
  .from(".site-header", {
    y: -40,
    opacity: 0,
    duration: 1
  })
  .from(".eyebrow", {
    y: 30,
    opacity: 0,
    duration: 0.8
  }, "-=0.5")
  .from(".hero-title", {
    y: 100,
    opacity: 0,
    duration: 1.2
  }, "-=0.5")
  .from(".hero-item", {
    y: 30,
    opacity: 0,
    stagger: 0.2,
    duration: 0.8
  }, "-=0.6")
  .from(".hero-side-text, .hero-bottom", {
    opacity: 0,
    duration: 1
  }, "-=0.5");

// FLOATING CIRCLE
gsap.to(".hero-bg-circle", {
  y: -35,
  rotation: 15,
  duration: 5,
  repeat: -1,
  yoyo: true,
  ease: "sine.inOut"
});

// HERO PARALLAX
gsap.to(".hero-content", {
  y: -100,
  opacity: 0.2,
  scrollTrigger: {
    trigger: ".hero",
    start: "top top",
    end: "bottom top",
    scrub: true
  }
});

// SCROLL REVEALS
gsap.utils.toArray(".reveal").forEach((element) => {

  gsap.from(element, {
    y: 70,
    opacity: 0,
    duration: 1,
    ease: "power3.out",

    scrollTrigger: {
      trigger: element,
      start: "top 85%",
      toggleActions: "play none none reverse"
    }
  });

});

// WORK CARDS
gsap.from(".work-card", {
  y: 100,
  opacity: 0,
  stagger: 0.2,
  duration: 1,
  ease: "power3.out",

  scrollTrigger: {
    trigger: ".work-grid",
    start: "top 80%"
  }
});

// CONTACT ANIMATION
gsap.from(".contact-title", {
  scale: 0.8,
  opacity: 0,
  duration: 1.2,
  ease: "power3.out",

  scrollTrigger: {
    trigger: ".contact",
    start: "top 75%"
  }
});

// SMOOTH ANCHOR SCROLLING
document.querySelectorAll('a[href^="#"]').forEach(link => {

  link.addEventListener("click", event => {

    const target = document.querySelector(
      link.getAttribute("href")
    );

    if (!target) return;

    event.preventDefault();

    target.scrollIntoView({
      behavior: "smooth"
    });

  });

});
