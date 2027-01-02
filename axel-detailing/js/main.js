import { CarDetailingScene, TREATMENTS } from "./car3d.js";

const cfg = window.__SITE_3D__ || {};
const canvas = document.getElementById("car-canvas");
const carScene = new CarDetailingScene(canvas, cfg);
window.__carScene = carScene;

const prefersReduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(pointer: coarse)").matches;
const isMobile = () => window.innerWidth < 860;

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

let lenis = null;
if (!prefersReduced && !isTouch && typeof window.Lenis === "function") {
  lenis = new window.Lenis({
    duration: 1.1,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", () => ScrollTrigger.update());
  gsap.ticker.add((time) => lenis.raf(time * 1000));
  gsap.ticker.lagSmoothing(0);
}

// Hero entrance choreography
gsap.from(".hero-line", {
  y: 36,
  opacity: 0,
  duration: 0.5,
  stagger: 0.05,
  ease: "power3.out",
  clearProps: "transform",
});

// Scroll-driven 3D story chapters
const chapters = [
  {
    el: "#inicio",
    state: () => ({
      camYaw: -0.62,
      camPitch: 0.24,
      camDist: isMobile() ? 6.8 : 5.5,
      carX: isMobile() ? 0 : 0.95,
      carY: 0.0,
      roughness: 0.32,
      clearcoat: 0.6,
      foam: 0.0,
      beads: 0.0,
      sweep: 0.0,
      cabinGlow: 0.0,
    }),
  },
  {
    el: "#paso-lavado",
    state: () => ({
      camYaw: -1.15,
      camPitch: 0.22,
      camDist: isMobile() ? 6.5 : 5.1,
      carX: isMobile() ? 0 : 1.05,
      carY: 0.0,
      roughness: 0.26,
      clearcoat: 0.65,
      foam: 1.0,
      beads: 0.1,
      sweep: 0.0,
      cabinGlow: 0.0,
    }),
  },
  {
    el: "#paso-pulido",
    state: () => ({
      camYaw: 0.55,
      camPitch: 0.32,
      camDist: isMobile() ? 6.1 : 4.7,
      carX: isMobile() ? 0 : -1.05,
      carY: 0.0,
      roughness: 0.05,
      clearcoat: 1.0,
      foam: 0.0,
      beads: 0.0,
      sweep: 1.0,
      cabinGlow: 0.0,
    }),
  },
  {
    el: "#paso-ceramico",
    state: () => ({
      camYaw: -2.42,
      camPitch: 0.28,
      camDist: isMobile() ? 6.3 : 4.9,
      carX: isMobile() ? 0 : 1.05,
      carY: 0.0,
      roughness: 0.04,
      clearcoat: 1.0,
      foam: 0.0,
      beads: 1.0,
      sweep: 0.25,
      cabinGlow: 0.0,
    }),
  },
];

chapters.forEach((ch) => {
  ScrollTrigger.create({
    trigger: ch.el,
    start: "top 60%",
    end: "bottom 40%",
    onEnter: () => {
      carScene.interactive = false;
      canvas.classList.remove("is-interactive");
      carScene.setTarget(ch.state());
    },
    onEnterBack: () => {
      carScene.interactive = false;
      canvas.classList.remove("is-interactive");
      carScene.setTarget(ch.state());
    },
  });
});

// Interactive 3D configurator section
const interactiveSection = document.querySelector("#tratamientos-3d");
if (interactiveSection) {
  ScrollTrigger.create({
    trigger: interactiveSection,
    start: "top 58%",
    end: "bottom 42%",
    onEnter: () => {
      carScene.interactive = true;
      canvas.classList.add("is-interactive");
      carScene.applyTreatment(carScene.activeTreatment);
    },
    onEnterBack: () => {
      carScene.interactive = true;
      canvas.classList.add("is-interactive");
      carScene.applyTreatment(carScene.activeTreatment);
    },
    onLeave: () => {
      carScene.interactive = false;
      canvas.classList.remove("is-interactive");
    },
  });
}

// Fade canvas softly behind solid content sections (gallery, reviews, contact)
const solidStart = document.querySelector("#galeria");
if (solidStart) {
  ScrollTrigger.create({
    trigger: solidStart,
    start: "top 75%",
    onEnter: () => document.body.classList.add("canvas-dim"),
    onLeaveBack: () => document.body.classList.remove("canvas-dim"),
  });
}

// Treatment selector buttons
const buttons = [...document.querySelectorAll("[data-treatment]")];
const readoutTag = document.getElementById("t3d-tag");
const readoutTitle = document.getElementById("t3d-title");
const readoutDesc = document.getElementById("t3d-desc");

function selectTreatment(id) {
  const t = TREATMENTS[id];
  if (!t) return;
  buttons.forEach((b) => {
    const active = b.dataset.treatment === id;
    if (active) b.classList.add("is-active"); else b.classList.remove("is-active");
    b.setAttribute("aria-pressed", String(active));
  });
  if (readoutTag) readoutTag.textContent = t.tag;
  if (readoutTitle) readoutTitle.textContent = t.title;
  if (readoutDesc) readoutDesc.textContent = t.desc;
  carScene.applyTreatment(id);
}

buttons.forEach((btn) => {
  btn.addEventListener("click", () => selectTreatment(btn.dataset.treatment));
});

// Reveal cards & animated counters
document.querySelectorAll(".reveal-up").forEach((el) => {
  gsap.from(el, {
    y: 28,
    opacity: 0,
    duration: 0.72,
    ease: "power2.out",
    scrollTrigger: { trigger: el, start: "top 84%", once: true },
  });
});

document.querySelectorAll("[data-count]").forEach((el) => {
  const raw = el.dataset.count;
  const decimals = raw.includes(".") ? raw.split(".")[1].length : 0;
  const endVal = parseFloat(raw);
  const suffix = el.dataset.suffix || "";
  const obj = { val: 0 };
  ScrollTrigger.create({
    trigger: el,
    start: "top 86%",
    once: true,
    onEnter: () => {
      gsap.to(obj, {
        val: endVal,
        duration: 1.35,
        ease: "power2.out",
        onUpdate: () => {
          el.textContent = obj.val.toFixed(decimals).replace(".", ",") + suffix;
        },
      });
    },
  });
});

// Sticky header state
const header = document.getElementById("site-header");
window.addEventListener(
  "scroll",
  () => {
    header?.classList.toggle("scrolled", window.scrollY > 40);
  },
  { passive: true }
);
