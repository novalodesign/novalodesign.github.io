import { BurgerScene, BURGER_RECIPES } from "./burger3d.js";

const canvas = document.getElementById("burger-canvas");
const burgerScene = new BurgerScene(canvas);
window.__burgerScene = burgerScene;

const prefersReducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const isTouch = window.matchMedia("(pointer: coarse)").matches;
let lenis = null;
let capturing = false;

const gsap = window.gsap;
const ScrollTrigger = window.ScrollTrigger;
gsap.registerPlugin(ScrollTrigger);

if (!prefersReducedMotion && !isTouch && typeof window.Lenis === "function") {
  lenis = new window.Lenis({
    duration: 1.15,
    easing: (t) => Math.min(1, 1.001 - Math.pow(2, -10 * t)),
    smoothWheel: true,
  });
  lenis.on("scroll", () => ScrollTrigger.update());
  window.gsap.ticker.add((time) => {
    if (!capturing) lenis.raf(time * 1000);
  });
  window.gsap.ticker.lagSmoothing(0);
}
window.__lenis = lenis;

gsap.from(".word-line", {
  y: 28,
  opacity: 0,
  duration: 0.85,
  stagger: 0.1,
  ease: "power3.out",
  clearProps: "transform",
});

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

let frames = [];
const storyCards = [...document.querySelectorAll(".story-step")];
const keys = Object.keys(burgerScene.state);

function bounds(selector) {
  const el = typeof selector === "string" ? document.querySelector(selector) : selector;
  const r = el.getBoundingClientRect();
  return { top: r.top + window.scrollY, height: r.height };
}
function centerScroll(selector) {
  const b = bounds(selector);
  return Math.max(0, b.top + b.height * 0.5 - window.innerHeight * 0.5);
}



function buildPath() {
  const mob = window.innerWidth <= 900;
  const h = window.innerHeight;
  const base = {
    screenX: mob ? 0.5 : 0.745,
    screenY: mob ? 0.43 : 0.52,
    groupScale: mob ? 0.82 : 1.04,
    rotX: 0.2,
    rotY: -0.22,
    explode: 0,
    planchaOpacity: 0,
    emberIntensity: 0.28,
    open: 0,
    bottle: 0,
    flow: 0,
    cutoff: 0,
    spread: 0,
    cheeseMix: 0,
    orbit: 0,
  };
  const list = [];
  let prev = { ...base };
  const add = (at, values = {}) => {
    prev = { ...prev, ...values };
    list.push({ at, values: { ...prev } });
  };

  const pan = centerScroll("#step-pan");
  const plancha = centerScroll("#step-plancha");
  const cb = bounds("#step-cheddar");
  const cs = Math.max(0, cb.top);
  const ce = cb.top + cb.height - h;
  const cd = ce - cs;
  const montaje = centerScroll("#step-montaje");
  const builder = centerScroll("#carta-3d");
  const menu = bounds("#carta-completa");

  add(0);
  add(h * 0.12);
  add(pan, {
    screenX: mob ? 0.5 : 0.30,
    screenY: mob ? 0.34 : 0.51,
    groupScale: mob ? 0.68 : 0.82,
    rotX: 0.28,
    rotY: -0.08,
    explode: 0.85,
    emberIntensity: 0.25,
  });
  add(pan + h * 0.12);
  add(plancha, {
    screenX: mob ? 0.5 : 0.70,
    screenY: mob ? 0.33 : 0.49,
    groupScale: mob ? 0.74 : 0.90,
    rotX: 0.30,
    rotY: -0.18,
    explode: 0,
    planchaOpacity: 1,
    emberIntensity: 0.48,
  });
  add(plancha + h * 0.08);

  // Bring the bottle over the closed burger before the cheddar text settles.
  add(cs, {
    screenX: mob ? 0.5 : 0.66,
    screenY: mob ? 0.43 : 0.65,
    groupScale: mob ? 0.66 : 0.82,
    rotX: 0.04,
    rotY: -0.10,
    planchaOpacity: 0.25,
    emberIntensity: 0.22,
    open: 0,
    bottle: 1,
    orbit: -0.22,
  });
  add(cs + cd * 0.13, {
    flow: 1,
    spread: 0.08,
    cheeseMix: 1,
    planchaOpacity: 0,
    orbit: -0.16,
  });
  add(cs + cd * 0.48, {
    spread: 0.70,
    groupScale: mob ? 0.68 : 0.85,
    orbit: -0.02,
  });
  add(cs + cd * 0.73, {
    spread: 0.94,
    orbit: 0.09,
  });
  add(cs + cd * 0.87, {
    flow: 1,
    cutoff: 1,
    spread: 1,
    orbit: 0.14,
  });
  add(ce, {
    bottle: 0,
    spread: 1,
    orbit: 0.17,
  });

  add(montaje, {
    screenX: mob ? 0.5 : 0.30,
    screenY: mob ? 0.34 : 0.51,
    groupScale: mob ? 0.76 : 0.91,
    rotX: 0.22,
    rotY: -0.12,
    explode: 0,
    planchaOpacity: 0,
    emberIntensity: 0.28,
    open: 0,
    bottle: 0,
    flow: 0,
    cutoff: 1,
    spread: 1,
    cheeseMix: 0,
    orbit: 0,
  });
  add(montaje + h * 0.08);

  add(builder, {
    screenX: mob ? 0.5 : 0.70,
    screenY: mob ? 0.275 : 0.51,
    groupScale: mob ? 0.69 : 0.98,
    rotX: 0.26,
    rotY: -0.20,
    explode: 0,
    flow: 0,
    cutoff: 0,
    spread: 0,
    cheeseMix: 0,
    orbit: 0,
  });
  add(Math.max(builder + 1, menu.top + h), {});

  // Keep the path strictly ordered on short or unusual viewports.
  for (let i = 1; i < list.length; i++) {
    if (list[i].at <= list[i - 1].at) list[i].at = list[i - 1].at + 1;
  }

  // Monotone cubic interpolation: continuous velocity, no overshoot between poses.
  for (const key of keys) {
    const n = list.length;
    const delta = [];
    for (let i = 0; i < n - 1; i++) {
      delta.push((list[i + 1].values[key] - list[i].values[key]) / (list[i + 1].at - list[i].at));
    }
    for (let i = 0; i < n; i++) {
      if (!list[i].tangent) list[i].tangent = {};
      let tangent = 0;
      if (i > 0 && i < n - 1 && delta[i - 1] * delta[i] > 0) {
        const h0 = list[i].at - list[i - 1].at;
        const h1 = list[i + 1].at - list[i].at;
        const w1 = 2 * h1 + h0;
        const w2 = h1 + 2 * h0;
        tangent = (w1 + w2) / (w1 / delta[i - 1] + w2 / delta[i]);
      }
      list[i].tangent[key] = tangent;
    }
  }
  frames = list;
}

function updatePath(y = window.scrollY) {
  if (!frames.length) return;
  const s = burgerScene.state;
  if (y <= frames[0].at) {
    Object.assign(s, frames[0].values);
  } else if (y >= frames[frames.length - 1].at) {
    Object.assign(s, frames[frames.length - 1].values);
  } else {
    let i = 0;
    while (i < frames.length - 2 && y > frames[i + 1].at) i++;
    const a = frames[i];
    const b = frames[i + 1];
    const d = b.at - a.at;
    const t = clamp((y - a.at) / d);
    const t2 = t * t;
    const t3 = t2 * t;
    const h00 = 2 * t3 - 3 * t2 + 1;
    const h10 = t3 - 2 * t2 + t;
    const h01 = -2 * t3 + 3 * t2;
    const h11 = t3 - t2;
    for (const key of keys) {
      s[key] = h00 * a.values[key] + h10 * d * a.tangent[key] +
        h01 * b.values[key] + h11 * d * b.tangent[key];
    }
  }

  const h = window.innerHeight;
  // Clear the opening headline before it reaches the navigation.
  const heroVisibility = 1 - smooth(0.02 * h, 0.24 * h, y);
  for (const el of document.querySelectorAll(".hero-wordmark-wrap, .hero-footer")) {
    el.style.opacity = heroVisibility.toFixed(3);
  }
  // Fade neighbouring captions out during transitions so they never cover the food.
  for (const section of storyCards) {
    const r = section.getBoundingClientRect();
    const card = section.querySelector(".story-card");
    let visibility;
    if (section.id === "step-cheddar") {
      const enter = 1 - smooth(0.22 * h, 0.60 * h, r.top);
      const leave = smooth(0.50 * h, 0.96 * h, r.bottom);
      visibility = Math.min(enter, leave);
    } else {
      const distance = Math.abs(r.top + r.height * 0.5 - h * 0.5) / h;
      visibility = 1 - smooth(0.28, 0.62, distance);
    }
    card.style.opacity = visibility.toFixed(3);
    card.style.transform = "translate3d(0," + ((1 - visibility) * 16).toFixed(2) + "px,0)";
  }

  const builder = document.querySelector("#carta-3d");
  const br = builder.getBoundingClientRect();
  const bv = smooth(-0.05, 0.30, (br.top + br.height) / h);
  const bEnter = 1 - smooth(0.35 * h, 0.78 * h, br.top);
  const bContent = builder.querySelector(".builder-info");
  bContent.style.opacity = Math.min(bv, bEnter).toFixed(3);

  const menuTop = document.querySelector("#carta-completa").getBoundingClientRect().top;
  canvas.style.opacity = String(clamp((menuTop / h - 0.05) / 0.85));
}

function setupScrollChoreography() {
  ScrollTrigger.getAll().forEach((st) => st.kill());
  buildPath();

  ScrollTrigger.create({
    start: 0,
    end: () => ScrollTrigger.maxScroll(window),
    onUpdate: (self) => updatePath(self.scroll()),
    onRefresh: () => {
      buildPath();
      updatePath();
    },
  });

  ScrollTrigger.create({
    trigger: "#step-plancha",
    start: "top 72%",
    once: true,
    onEnter: () => startCounters(),
  });
  updatePath();
}

let countersStarted = false;
function startCounters() {
  if (countersStarted) return;
  countersStarted = true;
  for (const id of ["counter-temp", "counter-sec", "counter-beef"]) {
    const el = document.getElementById(id);
    const target = Number(el.dataset.target || 0);
    const obj = { val: 0 };
    counterAnimations.push({ el, target, obj, elapsed: 0 });
  }
}
const counterAnimations = [];

function updateCounters(dt) {
  for (const c of counterAnimations) {
    if (c.elapsed >= 1.35) continue;
    c.elapsed = Math.min(1.35, c.elapsed + dt);
    const p = c.elapsed / 1.35;
    c.el.textContent = String(Math.round(c.target * (1 - Math.pow(1 - p, 3))));
  }
}
gsap.ticker.add((time, delta) => {
  if (!capturing) {
    updateCounters(Math.min(delta / 1000, 0.1));
    updatePath();
  }
});

setupScrollChoreography();
burgerScene.renderState = { ...burgerScene.state };

let resizeTimer;
let lastWidth = window.innerWidth;
let lastHeight = window.innerHeight;
window.addEventListener("resize", () => {
  clearTimeout(resizeTimer);
  resizeTimer = setTimeout(() => {
    const width = window.innerWidth;
    const height = window.innerHeight;
    // Ignore small mobile address-bar changes that would otherwise rebuild the scene framing.
    if (width === lastWidth && Math.abs(height - lastHeight) < 2) return;
    const mobileChanged = (lastWidth <= 900) !== (width <= 900);
    lastWidth = width;
    lastHeight = height;
    burgerScene.resize();
    buildPath();
    ScrollTrigger.refresh();
    updatePath();
    if (mobileChanged) burgerScene.renderState = { ...burgerScene.state };
  }, 150);
});

document.fonts?.ready.then(() => {
  buildPath();
  ScrollTrigger.refresh();
  updatePath();
});

// Used only by the local frame-by-frame recorder to keep every animation on one clock.
window.__capture = {
  start() {
    capturing = true;
    burgerScene.beginCapture();
    if (lenis) {
      lenis.destroy();
      lenis = null;
    }
    gsap.ticker.sleep();
    document.querySelectorAll(".word-line").forEach((el) => {
      gsap.killTweensOf(el);
      gsap.set(el, { clearProps: "all" });
    });
  },
  frame(y, dt = 1 / 30) {
    window.scrollTo(0, y);
    ScrollTrigger.update();
    updatePath(y);
    updateCounters(dt);
    flushPendingText(dt);
    burgerScene.advance(dt);
    return {
      scroll: window.scrollY,
      state: { ...burgerScene.renderState },
      recipe: burgerScene.currentRecipeId,
    };
  },
  centerScroll,
  bounds,
};

let pendingText = null;
function flushPendingText(dt) {
  if (pendingText) {
    pendingText.remaining -= dt;
    if (pendingText.remaining <= 0) {
      const fn = pendingText.fn;
      pendingText = null;
      fn();
    }
  }
}

// --- Interactive 3D Burger Selector ---
const recipeKeys = Object.keys(BURGER_RECIPES);
let activeIdx = 0;

const titleEl = document.getElementById("burger-title");
const descEl = document.getElementById("burger-desc");
const priceEl = document.getElementById("burger-price");
const contentEl = document.getElementById("builder-content");
const tabEls = Array.from(document.querySelectorAll(".burger-tab"));

let textTimer = null;
function selectBurger(index) {
  activeIdx = (index + recipeKeys.length) % recipeKeys.length;
  const key = recipeKeys[activeIdx];
  const recipe = BURGER_RECIPES[key];

  const showText = () => {
    titleEl.textContent = recipe.title;
    descEl.textContent = recipe.desc;
    priceEl.textContent = recipe.price;
    contentEl.classList.remove("is-switching");
  };
  if (key === burgerScene.currentRecipeId) {
    clearTimeout(textTimer);
    pendingText = null;
    showText();
    return;
  }

  contentEl.classList.add("is-switching");
  clearTimeout(textTimer);
  pendingText = null;
  if (capturing) {
    pendingText = { remaining: 0.14, fn: showText };
  } else {
    textTimer = setTimeout(showText, 140);
  }

  tabEls.forEach((btn) => {
    const active = btn.dataset.burger === key;
    btn.classList.toggle("is-active", active);
    btn.setAttribute("aria-selected", String(active));
  });

  burgerScene.buildBurger(key, true);
}

document.getElementById("prev-burger").addEventListener("click", () => selectBurger(activeIdx - 1));
document.getElementById("next-burger").addEventListener("click", () => selectBurger(activeIdx + 1));
tabEls.forEach((btn, idx) => {
  btn.addEventListener("click", () => selectBurger(idx));
});

// Interactive 3D Drag Zone
const dragZone = document.getElementById("burger-drag-zone");
dragZone.addEventListener("pointerdown", (e) => {
  dragZone.setPointerCapture(e.pointerId);
  burgerScene.onPointerDown(e.clientX, e.clientY);
});
dragZone.addEventListener("pointermove", (e) => {
  burgerScene.onPointerMove(e.clientX, e.clientY);
});
const endDrag = () => burgerScene.onPointerUp();
dragZone.addEventListener("pointerup", endDrag);
dragZone.addEventListener("pointercancel", endDrag);

// Smooth anchor links
document.querySelectorAll('a[href^="#"]').forEach((link) => {
  link.addEventListener("click", (e) => {
    const href = link.getAttribute("href");
    if (!href || href === "#") return;
    const target = document.querySelector(href);
    if (!target) return;
    e.preventDefault();
    if (lenis) {
      lenis.scrollTo(target, { offset: 0 });
    } else {
      target.scrollIntoView({ behavior: "smooth" });
    }
  });
});

// Booking form validation & confirmation
const form = document.getElementById("booking-form");
const errorEl = document.getElementById("form-error");
const confirmEl = document.getElementById("form-confirmation");

form.addEventListener("submit", (e) => {
  e.preventDefault();
  const data = new FormData(form);
  const nombre = String(data.get("nombre") || "").trim();
  const tipo = String(data.get("tipo") || "Mesa en local");
  const personas = String(data.get("personas") || "2");
  const hora = String(data.get("hora") || "21:00");
  const burger = String(data.get("burger") || "Decido allí");

  if (nombre.length < 2) {
    errorEl.textContent = "Escribe tu nombre para guardar la reserva.";
    errorEl.hidden = false;
    confirmEl.hidden = true;
    document.getElementById("f-nombre").focus();
    return;
  }

  errorEl.hidden = true;
  confirmEl.innerHTML = `<strong>Reserva anotada para ${nombre.replace(/[<>&]/g, "")}.</strong><br />${tipo} · ${personas} personas · ${hora} h · Burger: ${burger}. Te esperamos en Calle del Fuego, 14.`;
  confirmEl.hidden = false;
  form.reset();
});
