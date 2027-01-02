import { createStudioScene } from './scene.js';

const params = new URLSearchParams(window.location.search);
const forceIntro = params.get('intro') === '1';
const forceNoWebGL = params.get('fallback') === '1';

if (forceNoWebGL) {
  HTMLCanvasElement.prototype.getContext = () => null;
}

const canvas = document.getElementById('webglCanvas');
const stageBg = document.getElementById('stageBg');
const introSkipBtn = document.getElementById('introSkipBtn');
const polishLabel = document.getElementById('polishLabel');
const polishPct = document.getElementById('polishPct');
const polishFill = document.getElementById('polishFill');

const prefersReduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
let lenis = null;
if (!prefersReduced && window.Lenis) {
  lenis = new window.Lenis({
    duration: 1.0,
    smoothWheel: true,
    wheelMultiplier: 0.95,
  });
  function raf(time) {
    lenis.raf(time);
    requestAnimationFrame(raf);
  }
  requestAnimationFrame(raf);
  if (window.ScrollTrigger) {
    lenis.on('scroll', window.ScrollTrigger.update);
  }
}

let studio = null;

function handleSkipIntent() {
  if (studio && studio.isIntroRunning && studio.isIntroRunning()) {
    studio.skipIntro();
  }
}

if (introSkipBtn) {
  introSkipBtn.addEventListener('click', handleSkipIntent);
}
window.addEventListener('pointerdown', handleSkipIntent, { passive: true });
window.addEventListener('wheel', handleSkipIntent, { passive: true });
window.addEventListener('touchstart', handleSkipIntent, { passive: true });
window.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' || e.key === ' ' || e.key === 'Enter' || e.key === 'ArrowDown') {
    handleSkipIntent();
  }
});

async function init() {
  studio = await createStudioScene({
    canvas,
    forceIntro,
    onReady(info) {
      window.__DCH_READY = true;
      window.__DCH_FALLBACK = !!info.fallback;
    },
    onIntroComplete() {
      window.__DCH_INTRO_DONE = true;
    },
  });

  window.__DCH_DEBUG = {
    setIntroTime: (t) => studio.setIntroTime(t),
    skipIntro: () => studio.skipIntro(),
    isIntroRunning: () => studio.isIntroRunning ? studio.isIntroRunning() : false,
    setScrollProgress: (p) => studio.setScrollProgress(p),
  };

  if (window.gsap && window.ScrollTrigger) {
    window.gsap.registerPlugin(window.ScrollTrigger);

    window.ScrollTrigger.create({
      trigger: '#stage3d',
      start: 'top top',
      end: 'bottom top',
      scrub: true,
      onUpdate(self) {
        studio.setScrollProgress(self.progress);
        const fade = self.progress > 0.84 ? Math.max(0, 1 - (self.progress - 0.84) / 0.14) : 1;
        stageBg.style.opacity = fade.toFixed(3);

        const pol = Math.min(Math.max((self.progress - 0.36) / 0.44, 0), 1);
        const pct = Math.round(pol * 100);
        if (polishPct) polishPct.textContent = `${pct}%`;
        if (polishFill) polishFill.style.width = `${pct}%`;
        if (polishLabel) {
          if (pct < 25) polishLabel.textContent = 'Laca con microarañazos';
          else if (pct < 80) polishLabel.textContent = 'Pulido por fases en curso';
          else polishLabel.textContent = 'Reflejo espejo corregido';
        }
      },
    });

    // Crisp editorial reveals that NEVER leave text dim or unreadable
    if (!prefersReduced) {
      window.gsap.utils.toArray('.reveal-media').forEach((el) => {
        const img = el.querySelector('img');
        window.gsap.fromTo(
          el,
          { y: 20, opacity: 0.9 },
          {
            y: 0,
            opacity: 1,
            duration: 0.55,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 95%', once: true },
          }
        );
        if (img) {
          window.gsap.fromTo(
            img,
            { scale: 1.06 },
            {
              scale: 1.0,
              ease: 'none',
              scrollTrigger: { trigger: el, start: 'top bottom', end: 'bottom top', scrub: true },
            }
          );
        }
      });

      window.gsap.utils.toArray('.reveal-text').forEach((el) => {
        window.gsap.fromTo(
          el,
          { y: 16, opacity: 0.88 },
          {
            y: 0,
            opacity: 1,
            duration: 0.45,
            ease: 'power2.out',
            scrollTrigger: { trigger: el, start: 'top 96%', once: true },
          }
        );
      });
    }
  }
}

init();
