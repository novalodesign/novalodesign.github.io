/* ============================================================================
   TU HOSTAL — Hero 3D Portada + Interactive 360° 3D Room + Page UX
   - Opens on the 3D ochre façade (zero autoplay into photos)
   - Clicking "Entrar" opens the glass doors, walks in through a warm veil,
     and launches the full-screen interactive 360° 3D room (lazy-loaded)
   - "Ver el baño" glides smoothly to the frosted-glass bathroom entrance
   - "Salir" returns cleanly to the 3D façade
   - Manual swipeable real-photo interior tour below (zero autoplay)
   ============================================================================ */
(function () {
  "use strict";

  const reduceMotion = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const isTouchOrMobile = () => (window.matchMedia && window.matchMedia("(max-width: 820px), (hover: none)").matches);

  const stage = document.getElementById("walkthrough-stage") || document.querySelector(".walkthrough-stage");
  const wrap = document.getElementById("recorrido");
  const doorCanvas = document.getElementById("door-canvas");
  const doorLayer = document.getElementById("door-canvas-layer");
  const heroOverlay = document.getElementById("hero-intro-overlay");
  const enterBtn = document.getElementById("hero-enter-btn");
  const warmVeil = document.getElementById("tour-warm");
  const live = document.getElementById("tour-live");

  const roomLayer = document.getElementById("room-layer");
  const roomCanvas = document.getElementById("room-canvas");
  const roomHotspotsEl = document.getElementById("room-hotspots");
  const exitBtn = document.getElementById("room-exit-btn");
  const bathBtn = document.getElementById("room-bath-btn");
  const bathLabel = document.getElementById("room-bath-label");
  const roomHint = document.getElementById("room-hint");
  const roomLoading = document.getElementById("room-loading");
  const infoCard = document.getElementById("room-info-card");
  const infoTitle = document.getElementById("room-info-title");
  const infoDesc = document.getElementById("room-info-desc");
  const infoClose = document.getElementById("room-info-close");

  // Lock stage height ONCE on load so iOS Safari toolbar collapse never jitters the hero
  let lockedW = 0;
  function lockStageHeight() {
    if (!stage || !wrap) return;
    const w = window.innerWidth;
    if (lockedW > 0 && Math.abs(w - lockedW) < 2 && isTouchOrMobile()) return;
    lockedW = w;
    const h = window.innerHeight;
    stage.style.height = h + "px";
    wrap.style.height = h + "px";
  }
  lockStageHeight();

  // Initialize 3D Façade (resting at progress = 0, no autoplay)
  const doorScene = window.initHostalDoorScene ? window.initHostalDoorScene(doorCanvas) : null;
  if (doorScene) doorScene.renderAt(0, true);

  let resizeTimer = 0;
  window.addEventListener("resize", () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => {
      const prevW = lockedW;
      lockStageHeight();
      if (lockedW !== prevW || !isTouchOrMobile()) {
        if (doorScene) {
          doorScene.resize();
          if (heroMode === "facade") doorScene.renderAt(0, true);
        }
        if (roomScene) roomScene.resize();
      }
    }, 180);
  });

  // =========================================================================
  // LAZY-LOAD 3D ROOM SCRIPT (Preload in idle, or immediately on "Entrar")
  // =========================================================================
  let roomScriptPromise = null;
  let roomScene = null;
  const pinMap = new Map();

  function ensureRoomScript() {
    if (window.initHostalRoomScene) return Promise.resolve();
    if (roomScriptPromise) return roomScriptPromise;
    roomScriptPromise = new Promise((resolve, reject) => {
      const s = document.createElement("script");
      s.src = "./assets/js/room-scene.js?v=20270102anon";
      s.async = true;
      s.onload = () => resolve();
      s.onerror = (e) => reject(e);
      document.body.appendChild(s);
    });
    return roomScriptPromise;
  }

  function showInfoCard(title, desc) {
    if (!infoCard) return;
    if (infoTitle) infoTitle.textContent = title;
    if (infoDesc) infoDesc.textContent = desc;
    infoCard.classList.add("is-open");
    infoCard.setAttribute("aria-hidden", "false");
  }
  function hideInfoCard() {
    if (!infoCard) return;
    infoCard.classList.remove("is-open");
    infoCard.setAttribute("aria-hidden", "true");
    pinMap.forEach((btn) => btn.classList.remove("is-active"));
  }
  if (infoClose) infoClose.addEventListener("click", hideInfoCard);

  function updateHotspotsDOM(list) {
    if (!roomHotspotsEl) return;
    for (let i = 0; i < list.length; i++) {
      const h = list[i];
      let btn = pinMap.get(h.id);
      if (!btn) {
        btn = document.createElement("button");
        btn.type = "button";
        btn.className = "room-pin";
        btn.dataset.hotspot = h.id;
        btn.innerHTML = '<span class="room-pin__dot"></span><span>' + h.label + '</span>';
        btn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (!roomScene) return;
          pinMap.forEach((b) => b.classList.remove("is-active"));
          btn.classList.add("is-active");
          const hs = roomScene.lookAtHotspot(h.id);
          if (hs) showInfoCard(hs.label, hs.desc);
          if (roomHint) roomHint.classList.add("is-hidden");
        });
        roomHotspotsEl.appendChild(btn);
        pinMap.set(h.id, btn);
      }
      if (h.visible) {
        btn.style.visibility = "visible";
        btn.style.opacity = "1";
        btn.style.pointerEvents = "auto";
        let pinX = h.x - 16;
        if (h.overview) {
          if (!btn._labelWidth) btn._labelWidth = btn.offsetWidth;
          const lw = btn._labelWidth || 100;
          pinX = Math.max(6, Math.min(h.width - lw - 6, h.x - lw / 2));
        }
        btn.style.transform = "translate3d(" + pinX.toFixed(1) + "px," + (h.y - 16).toFixed(1) + "px,0)";
      } else {
        btn.style.opacity = "0";
        btn.style.visibility = "hidden";
        btn.style.pointerEvents = "none";
      }
    }
  }

  function ensureRoomScene() {
    return ensureRoomScript().then(() => {
      if (roomScene) return roomScene;
      if (!window.initHostalRoomScene || !roomCanvas) return null;
      roomScene = window.initHostalRoomScene(roomCanvas, {
        onHotspots: updateHotspotsDOM,
        onFirstDrag: () => {
          if (roomHint) roomHint.classList.add("is-hidden");
          hideInfoCard();
        },
        onViewChange: (view) => {
          const isBath = view === "bathroom";
          const isMaqueta = view === "maqueta";
          roomLayer.classList.toggle("is-maqueta", isMaqueta);
          const mb = document.getElementById("room-maqueta-btn");
          const ml = document.getElementById("room-maqueta-label");
          if (mb) mb.setAttribute("aria-pressed", isMaqueta ? "true" : "false");
          if (ml) ml.textContent = isMaqueta ? "Volver dentro" : "Vista maqueta";
          if (roomHint) roomHint.innerHTML = isMaqueta
            ? '<span>' + (isTouchOrMobile() ? 'Arrastra para girar · pellizca para ampliar' : 'Arrastra para girar · usa la rueda para ampliar') + '</span>'
            : '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M17 12H7m0 0 4-4m-4 4 4 4m10-4-4-4m4 4-4 4" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"/></svg>Desliza para mirar alrededor';
          if (isMaqueta && roomHint) roomHint.classList.remove("is-hidden");
          if (bathBtn) bathBtn.setAttribute("aria-pressed", isBath ? "true" : "false");
          if (bathLabel) bathLabel.textContent = isBath ? "Habitación" : "Ver el baño";
        },
        onReady: () => {
          if (roomLoading) roomLoading.classList.remove("is-visible");
        }
      });
      return roomScene;
    });
  }

  // Preload room script & textures quietly during idle time
  if (typeof requestIdleCallback === "function") {
    requestIdleCallback(() => { ensureRoomScene().catch(() => {}); }, { timeout: 2200 });
  } else {
    setTimeout(() => { ensureRoomScene().catch(() => {}); }, 1600);
  }

  // =========================================================================
  // HERO STATE MACHINE: facade <-> entering <-> room <-> exiting
  // =========================================================================
  // Lock the document while inside the room, especially on iOS Safari.
  let roomScrollLock = null;
  function lockRoomScroll() {
    if (roomScrollLock) return;
    const body = document.body;
    roomScrollLock = {
      x: window.scrollX || 0,
      y: window.scrollY || window.pageYOffset || 0,
      top: body.style.top,
      left: body.style.left,
      position: body.style.position,
      width: body.style.width
    };
    body.style.position = "fixed";
    body.style.top = -roomScrollLock.y + "px";
    body.style.left = -roomScrollLock.x + "px";
    body.style.width = "100%";
    document.documentElement.classList.add("room-scroll-locked");
    body.classList.add("room-scroll-locked");
  }
  function unlockRoomScroll() {
    if (!roomScrollLock) return;
    const saved = roomScrollLock;
    roomScrollLock = null;
    const body = document.body;
    document.documentElement.classList.remove("room-scroll-locked");
    body.classList.remove("room-scroll-locked");
    body.style.position = saved.position;
    body.style.top = saved.top;
    body.style.left = saved.left;
    body.style.width = saved.width;
    window.scrollTo({ left: saved.x, top: saved.y, behavior: "instant" });
  }

  function preventRoomScroll(e) {
    if (roomScrollLock && e.cancelable) e.preventDefault();
  }
  if (roomCanvas) roomCanvas.addEventListener("touchmove", preventRoomScroll, { passive: false });
  if (stage) stage.addEventListener("touchmove", preventRoomScroll, { passive: false });
  document.addEventListener("touchmove", preventRoomScroll, { passive: false });
  document.addEventListener("touchstart", (e) => {
    if (roomScrollLock && e.touches.length > 1 && e.cancelable) e.preventDefault();
  }, { passive: false });

  let heroMode = "facade";
  let transRaf = 0;

  function smooth(t) {
    t = Math.max(0, Math.min(1, t));
    return t * t * (3 - 2 * t);
  }

  function enterRoom(instant) {
    if (heroMode === "entering" || heroMode === "room") return;
    heroMode = "entering";
    lockRoomScroll();
    setDoorEnterVisible(false);
    if (live) live.textContent = "Entrando en la habitación en 3D";

    const prep = ensureRoomScene();
    if (!roomScene && roomLoading) roomLoading.classList.add("is-visible");

    prep.then((rs) => {
      if (roomLoading) roomLoading.classList.remove("is-visible");
      if (!rs) { heroMode = "facade"; unlockRoomScroll(); setDoorEnterVisible(true); return; }

      if (instant || reduceMotion) {
        if (doorScene) doorScene.renderAt(1, true);
        if (doorLayer) { doorLayer.style.opacity = "0"; doorLayer.style.visibility = "hidden"; }
        if (heroOverlay) { heroOverlay.style.opacity = "0"; heroOverlay.style.pointerEvents = "none"; }
        if (warmVeil) warmVeil.style.opacity = "0";
        if (roomLayer) { roomLayer.classList.add("is-visible"); roomLayer.setAttribute("aria-hidden", "false"); }
        rs.setView("center", true);
        rs.setActive(true);
        heroMode = "room";
        return;
      }

      const dur = 1550;
      const t0 = performance.now();
      let roomActivated = false;

      function step(now) {
        const u = Math.min(1, (now - t0) / dur);

        // Hero headline fades swiftly in the first 28%
        const hOp = 1 - smooth(u / 0.28);
        if (heroOverlay) {
          heroOverlay.style.opacity = hOp.toFixed(4);
          heroOverlay.style.transform = "translate3d(0," + (-(1 - hOp) * 20).toFixed(1) + "px,0)";
          heroOverlay.style.pointerEvents = hOp > 0.15 ? "auto" : "none";
        }

        // 3D glass doors open and camera walks through doorway (0 .. 0.78)
        const doorP = smooth(Math.min(1, u / 0.78));
        if (doorScene && u < 0.85) doorScene.renderAt(doorP, false);

        // Warm golden veil peaks smoothly as camera crosses threshold (0.58 .. 0.98)
        const veilIn = smooth((u - 0.50) / 0.24);
        const veilOut = 1 - smooth((u - 0.76) / 0.24);
        const veilOp = Math.min(veilIn, veilOut) * 0.92;
        if (warmVeil) warmVeil.style.opacity = veilOp.toFixed(4);

        // Crossfade from 3D façade to 3D room behind the warm veil
        if (u >= 0.68 && !roomActivated) {
          roomActivated = true;
          rs.setView("center", true);
          rs.setActive(true);
          if (roomLayer) { roomLayer.classList.add("is-visible"); roomLayer.setAttribute("aria-hidden", "false"); }
        }
        const doorFade = 1 - smooth((u - 0.68) / 0.16);
        if (doorLayer) {
          doorLayer.style.opacity = doorFade.toFixed(4);
          doorLayer.style.visibility = doorFade > 0.005 ? "visible" : "hidden";
        }

        if (u < 1) {
          transRaf = requestAnimationFrame(step);
        } else {
          if (warmVeil) warmVeil.style.opacity = "0";
          if (doorLayer) { doorLayer.style.opacity = "0"; doorLayer.style.visibility = "hidden"; }
          heroMode = "room";
          if (live) live.textContent = "Dentro de la habitación en 3D. Desliza para mirar alrededor.";
        }
      }
      transRaf = requestAnimationFrame(step);
    });
  }

  function exitRoom(instant) {
    if (heroMode === "exiting" || heroMode === "facade") return;
    if (transRaf) { cancelAnimationFrame(transRaf); transRaf = 0; }
    heroMode = "exiting";
    hideInfoCard();
    unlockRoomScroll();

    if (instant || reduceMotion) {
      if (roomScene) roomScene.setActive(false);
      if (roomLayer) { roomLayer.classList.remove("is-visible"); roomLayer.setAttribute("aria-hidden", "true"); }
      if (doorLayer) { doorLayer.style.opacity = "1"; doorLayer.style.visibility = "visible"; }
      if (doorScene) doorScene.renderAt(0, true);
      if (heroOverlay) { heroOverlay.style.opacity = "1"; heroOverlay.style.transform = "translate3d(0,0,0)"; heroOverlay.style.pointerEvents = "auto"; }
      if (warmVeil) warmVeil.style.opacity = "0";
      heroMode = "facade";
      setDoorEnterVisible(true);
      return;
    }

    const dur = 900;
    const t0 = performance.now();
    if (doorLayer) { doorLayer.style.visibility = "visible"; doorLayer.style.opacity = "0"; }

    function step(now) {
      const u = Math.min(1, (now - t0) / dur);
      const veilIn = smooth(u / 0.35);
      const veilOut = 1 - smooth((u - 0.55) / 0.45);
      if (warmVeil) warmVeil.style.opacity = (Math.min(veilIn, veilOut) * 0.88).toFixed(4);

      if (u >= 0.32 && roomLayer && roomLayer.classList.contains("is-visible")) {
        if (roomScene) roomScene.setActive(false);
        roomLayer.classList.remove("is-visible");
        roomLayer.setAttribute("aria-hidden", "true");
      }

      const dOp = smooth((u - 0.25) / 0.35);
      if (doorLayer) doorLayer.style.opacity = dOp.toFixed(4);
      if (doorScene) doorScene.renderAt(1 - smooth((u - 0.25) / 0.75), false);

      const hOp = smooth((u - 0.55) / 0.45);
      if (heroOverlay) {
        heroOverlay.style.opacity = hOp.toFixed(4);
        heroOverlay.style.transform = "translate3d(0," + (-(1 - hOp) * 16).toFixed(1) + "px,0)";
        heroOverlay.style.pointerEvents = hOp > 0.2 ? "auto" : "none";
      }

      if (u < 1) {
        transRaf = requestAnimationFrame(step);
      } else {
        if (warmVeil) warmVeil.style.opacity = "0";
        if (doorScene) doorScene.renderAt(0, true);
        heroMode = "facade";
        setDoorEnterVisible(true);
        if (live) live.textContent = "De vuelta a la fachada de Tu Hostal.";
      }
    }
    transRaf = requestAnimationFrame(step);
  }

  const maquetaBtn = document.getElementById("room-maqueta-btn");
  if (maquetaBtn) maquetaBtn.addEventListener("click", () => {
    if (!roomScene || (heroMode !== "room" && heroMode !== "entering")) return;
    const st = roomScene.getState();
    if (st.transitioning) return;
    hideInfoCard();
    pinMap.forEach((b) => b.classList.remove("is-active"));
    roomScene.setMaqueta(st.view !== "maqueta", reduceMotion);
  });
  if (exitBtn) exitBtn.addEventListener("click", () => exitRoom(false));
  if (bathBtn) {
    bathBtn.addEventListener("click", () => {
      if (!roomScene) return;
      hideInfoCard();
      const st = roomScene.getState();
      roomScene.setView(st.view === "bathroom" ? "center" : "bathroom", false);
      if (roomHint) roomHint.classList.add("is-hidden");
    });
  }
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && heroMode === "room") exitRoom(false);
  });

  // =========================================================================
  // DOOR-ANCHORED ENTER BUTTON — positions only when the resting façade renders
  // (load, resize, fonts, return to façade). No idle animation-frame callbacks.
  // =========================================================================
  let lastDoorTransform = "";
  function setDoorEnterVisible(visible) {
    if (!stage) return;
    stage.classList.toggle("door-enter-unavailable", !visible);
    if (enterBtn) {
      enterBtn.hidden = !visible;
      enterBtn.setAttribute("aria-hidden", visible ? "false" : "true");
    }
    if (visible && doorScene && doorScene.getDoorAnchor) placeDoorEnter(doorScene.getDoorAnchor());
    if (visible && enterBtn && document.activeElement === document.body && keyboardEntry) {
      enterBtn.focus({ preventScroll: true });
    }
    if (!visible) stage.style.cursor = "";
  }
  let keyboardEntry = false;

  function placeDoorEnter(a) {
    if (!enterBtn || !a || enterBtn.hidden) return;
    const bw = enterBtn.offsetWidth;
    const bh = enterBtn.offsetHeight;
    if (!bw || !bh) return;
    const frame = a.frame || a.door;
    const origin = stage.getBoundingClientRect();
    let margin = 8;
    let gap = 14; // includes the small notch pointing toward the door

    function screenRect(el) {
      if (!el) return null;
      const r = el.getBoundingClientRect();
      const cs = getComputedStyle(el);
      if (!r.width || !r.height || cs.display === "none" || cs.visibility === "hidden") return null;
      return { left: r.left - origin.left, right: r.right - origin.left,
               top: r.top - origin.top, bottom: r.bottom - origin.top };
    }
    function overlaps(r, o, pad) {
      return !!o && r.right + pad > o.left && r.left - pad < o.right &&
             r.bottom + pad > o.top && r.top - pad < o.bottom;
    }

    const facade = a.signs.concat([a.plaque, a.window, a.number, frame]);
    const editorialRects = [];
    const editorial = document.querySelector(".hero-intro-content");
    if (editorial) {
      if (window.matchMedia("(min-width: 900px) and (min-aspect-ratio: 4/5)").matches) {
        editorialRects.push(screenRect(editorial));
      } else {
        Array.from(editorial.children).forEach((el) => editorialRects.push(screenRect(el)));
      }
    }
    const controls = [
      screenRect(document.getElementById("site-header")),
      screenRect(document.querySelector(".mobile-sticky-bar")),
      screenRect(document.querySelector(".stage-top-badge"))
    ];

    // Prefer the clear left-hand wall on desktop and the right-hand side on portrait screens.
    const sides = a.width / a.height < 0.8 ? ["right", "left"] : ["left", "right"];
    let best = null;
    // On short or narrow screens, use tighter spacing before considering the editorial text.
    const passes = [
      { margin: 8, gap: 14, pad: 4, editorial: true },
      { margin: 8, gap: 10, pad: 2, editorial: true },
      { margin: 8, gap: 10, pad: 1, editorial: false }
    ];
    passes.forEach((pass) => {
      if (best) return;
      margin = pass.margin;
      gap = pass.gap;
      const pad = pass.pad;
      const obstacles = facade.concat(controls, pass.editorial ? editorialRects : []);
      sides.forEach((side, sideIndex) => {
        const left = side === "left" ? frame.left - gap - bw : frame.right + gap;
        if (left < margin || left + bw > a.width - margin) return;
        const preferred = a.y;
        const minCy = Math.max(margin + bh / 2, frame.top + bh / 2);
        const maxCy = Math.min(a.height - margin - bh / 2, frame.bottom + bh / 4);
        if (maxCy < minCy) return;
        const candidates = [preferred, minCy, maxCy];
        obstacles.forEach((o) => {
          if (!o) return;
          candidates.push(o.bottom + pad + 0.6 + bh / 2, o.top - pad - 0.6 - bh / 2);
        });
        (a.minor || []).forEach((o) => {
          candidates.push(o.bottom + 4 + bh / 2, o.top - 4 - bh / 2);
        });
        for (let cy = minCy; cy <= maxCy; cy += 4) candidates.push(cy);
        candidates.forEach((cy) => {
          if (cy < minCy || cy > maxCy) return;
          const top = Math.round(cy - bh / 2);
          const r = { left: left, right: left + bw, top: top, bottom: top + bh };
          const withNotch = { left: r.left - (side === "right" ? 7 : 0),
                              right: r.right + (side === "left" ? 7 : 0),
                              top: r.top, bottom: r.bottom };
          if (obstacles.some((o) => overlaps(withNotch, o, pad))) return;
          let score = Math.abs(cy - preferred) + sideIndex * a.height;
          // The small utility hatch and bollard are secondary: keep beside the doorway first.
          (a.minor || []).forEach((o) => {
            if (overlaps(withNotch, o, 3)) score += 12;
          });
          if (!pass.editorial) {
            editorialRects.forEach((o) => {
              if (!o) return;
              const w = Math.max(0, Math.min(r.right, o.right) - Math.max(r.left, o.left));
              const h = Math.max(0, Math.min(r.bottom, o.bottom) - Math.max(r.top, o.top));
              score += w * h / Math.max(1, bw) * 4;
            });
          }
          if (!best || score < best.score) best = { left: left, top: r.top, side: side, score: score };
        });
      });
    });

    if (!best) {
      // Extremely narrow screens: use the side with more room, still outside the doorway.
      const rightSpace = a.width - frame.right;
      const side = rightSpace >= frame.left ? "right" : "left";
      const left = side === "right" ? frame.right + gap : frame.left - gap - bw;
      best = {
        left: Math.max(margin, Math.min(a.width - bw - margin, left)),
        top: Math.max(margin, Math.min(a.height - bh - margin, frame.bottom + 8)),
        side: side
      };
      enterBtn.dataset.placement = "fallback";
    } else {
      if (enterBtn.dataset.placement !== "beside") enterBtn.dataset.placement = "beside";
    }
    if (enterBtn.dataset.side !== best.side) enterBtn.dataset.side = best.side;
    const x = best.side === "left" ? Math.floor(best.left) : Math.ceil(best.left);
    const y = Math.round(best.top);
    const tr = "translate3d(" + x + "px," + y + "px,0)";
    if (tr !== lastDoorTransform) {
      enterBtn.style.transform = tr;
      lastDoorTransform = tr;
    }
    if (!enterBtn.classList.contains("is-placed")) enterBtn.classList.add("is-placed");
  }

  if (enterBtn) enterBtn.addEventListener("click", (e) => {
    e.stopPropagation();
    keyboardEntry = e.detail === 0;
    enterRoom(false);
  });

  if (enterBtn && doorScene && doorScene.onDoorAnchor) {
    doorScene.onDoorAnchor(placeDoorEnter);
    const refreshDoorEnter = () => {
      if (heroMode === "facade") placeDoorEnter(doorScene.getDoorAnchor());
    };
    window.addEventListener("load", refreshDoorEnter, { once: true });
    window.addEventListener("pageshow", refreshDoorEnter);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(refreshDoorEnter);
    if (window.ResizeObserver && stage) {
      let previousSize = "";
      const observer = new ResizeObserver(() => {
        const size = stage.offsetWidth + "x" + stage.offsetHeight;
        if (size === previousSize) return;
        const first = previousSize === "";
        previousSize = size;
        if (first || heroMode !== "facade") return;
        doorScene.resize();
        doorScene.renderAt(0, true);
      });
      observer.observe(stage);
    }

    let down = null;
    stage.addEventListener("pointerdown", (e) => {
      down = { x: e.clientX, y: e.clientY };
    }, { passive: true });
    stage.addEventListener("pointercancel", () => { down = null; }, { passive: true });

    const isControl = (target) => target instanceof Element &&
      !!target.closest("a, button, input, select, textarea, .room-layer, .room-hud-top");

    stage.addEventListener("click", (e) => {
      if (heroMode !== "facade" || e.defaultPrevented || isControl(e.target)) return;
      const moved = down && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 10;
      down = null;
      keyboardEntry = false;
      if (!moved && doorScene.hitTestDoor(e.clientX, e.clientY)) enterRoom(false);
    });

    if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
      stage.addEventListener("pointermove", (e) => {
        if (heroMode !== "facade") return;
        const hit = !isControl(e.target) && doorScene.hitTestDoor(e.clientX, e.clientY);
        const cursor = hit ? "pointer" : "";
        if (stage.style.cursor !== cursor) stage.style.cursor = cursor;
      }, { passive: true });
      stage.addEventListener("pointerleave", () => { stage.style.cursor = ""; });
    }
  } else if (enterBtn) {
    enterBtn.classList.add("door-enter--fallback");
  }

  // =========================================================================
  // MANUAL SWIPEABLE REAL-PHOTO TOUR (#recorrido-fotos, Zero Autoplay)
  // =========================================================================
  const ptSlides = Array.from(document.querySelectorAll("[data-pt-slide]"));
  const ptDots = Array.from(document.querySelectorAll("[data-pt-go]"));
  const ptPrev = document.getElementById("pt-prev");
  const ptNext = document.getElementById("pt-next");
  const ptCounter = document.getElementById("pt-counter");
  const ptViewport = document.getElementById("pt-viewport");
  let ptIndex = 0;

  function showPt(idx) {
    if (!ptSlides.length) return;
    ptIndex = (idx + ptSlides.length) % ptSlides.length;
    ptSlides.forEach((s, i) => s.classList.toggle("is-active", i === ptIndex));
    ptDots.forEach((d, i) => {
      const act = i === ptIndex;
      d.classList.toggle("is-active", act);
      d.setAttribute("aria-selected", act ? "true" : "false");
    });
    if (ptCounter) ptCounter.textContent = "0" + (ptIndex + 1) + " / 0" + ptSlides.length;
  }
  if (ptPrev) ptPrev.addEventListener("click", () => showPt(ptIndex - 1));
  if (ptNext) ptNext.addEventListener("click", () => showPt(ptIndex + 1));
  ptDots.forEach((d, i) => d.addEventListener("click", () => showPt(i)));

  if (ptViewport) {
    let psx = 0, psy = 0, pTrack = false;
    ptViewport.addEventListener("pointerdown", (e) => {
      pTrack = true; psx = e.clientX; psy = e.clientY;
    }, { passive: true });
    ptViewport.addEventListener("pointerup", (e) => {
      if (!pTrack) return;
      pTrack = false;
      const dx = e.clientX - psx, dy = e.clientY - psy;
      if (Math.abs(dx) > 42 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        showPt(dx < 0 ? ptIndex + 1 : ptIndex - 1);
      }
    }, { passive: true });
  }

  // Deterministic QA & Video Recording API
  window.__hostal3d = {
    enter: enterRoom,
    exit: exitRoom,
    ensureRoom: ensureRoomScene,
    doorAnchor: () => doorScene && doorScene.getDoorAnchor ? doorScene.getDoorAnchor() : null,
    setMaqueta: (on, immediate) => { if (roomScene) roomScene.setMaqueta(on, immediate); },
    setDoorProgress: (p) => { if (doorScene) doorScene.renderAt(p, true); },
    setView: (mode, imm) => { if (roomScene) roomScene.setView(mode, imm); },
    setOrientation: (yaw, pitch, fov, viewMode) => { if (roomScene) roomScene.setOrientation(yaw, pitch, fov, viewMode); },
    lookAtHotspot: (id) => {
      if (!roomScene) return;
      const hs = roomScene.lookAtHotspot(id);
      if (hs) showInfoCard(hs.label, hs.desc);
    },
    hideInfo: hideInfoCard,
    state: () => ({
      mode: heroMode,
      room: roomScene ? roomScene.getState() : null
    })
  };

  // Editorial section reveals:
  // - On mobile/touch: pure IntersectionObserver + CSS class (ZERO ScrollTrigger on mobile!)
  // - On desktop: GSAP ScrollTrigger (never pinned)
  const revealEls = Array.from(document.querySelectorAll("[data-reveal]"));
  if (isTouchOrMobile() || typeof gsap === "undefined" || typeof ScrollTrigger === "undefined") {
    if (!reduceMotion && typeof IntersectionObserver !== "undefined") {
      revealEls.forEach((el) => el.classList.add("reveal-mobile-init"));
      const revIO = new IntersectionObserver((entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add("is-revealed");
            revIO.unobserve(entry.target);
          }
        });
      }, { rootMargin: "0px 0px -6% 0px", threshold: 0.01 });
      revealEls.forEach((el) => revIO.observe(el));
    }
  } else {
    gsap.registerPlugin(ScrollTrigger);
    ScrollTrigger.config({ ignoreMobileResize: true });
    revealEls.forEach((el) => {
      gsap.fromTo(el, { y: 26, opacity: 0 }, {
        y: 0, opacity: 1, duration: 0.52, ease: "power3.out",
        scrollTrigger: { trigger: el, start: "top 92%", once: true }
      });
    });
  }

  // 4. Magnetic Buttons (desktop pointer only)
  if (window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll("[data-magnetic]").forEach((btn) => {
      btn.addEventListener("mousemove", (e) => {
        const r = btn.getBoundingClientRect();
        const x = (e.clientX - r.left - r.width / 2) * 0.18;
        const y = (e.clientY - r.top - r.height / 2) * 0.18;
        btn.style.transform = "translate3d(" + x.toFixed(1) + "px," + y.toFixed(1) + "px,0)";
      });
      btn.addEventListener("mouseleave", () => {
        btn.style.transform = "translate3d(0,0,0)";
      });
    });
  }

  // 5. Gallery Lightbox
  const lightbox = document.getElementById("lightbox");
  const lbImg = document.getElementById("lightbox-img");
  const lbCap = document.getElementById("lightbox-caption");
  const lbTriggers = Array.from(document.querySelectorAll("[data-lightbox-src]"));
  let lbIndex = 0;

  function openLightbox(idx) {
    if (!lightbox || !lbTriggers[idx]) return;
    lbIndex = idx;
    const el = lbTriggers[idx];
    lbImg.src = el.getAttribute("data-lightbox-src");
    lbImg.alt = el.getAttribute("data-lightbox-caption") || "";
    lbCap.textContent = el.getAttribute("data-lightbox-caption") || "";
    lightbox.classList.add("is-open");
    lightbox.setAttribute("aria-hidden", "false");
    document.body.style.overflow = "hidden";
  }
  function closeLightbox() {
    if (!lightbox) return;
    lightbox.classList.remove("is-open");
    lightbox.setAttribute("aria-hidden", "true");
    document.body.style.overflow = "";
  }
  function stepLightbox(delta) {
    openLightbox((lbIndex + delta + lbTriggers.length) % lbTriggers.length);
  }

  lbTriggers.forEach((el, idx) => {
    el.addEventListener("click", () => openLightbox(idx));
  });
  const lbClose = document.getElementById("lightbox-close");
  const lbPrev = document.getElementById("lightbox-prev");
  const lbNext = document.getElementById("lightbox-next");
  if (lbClose) lbClose.addEventListener("click", closeLightbox);
  if (lbPrev) lbPrev.addEventListener("click", () => stepLightbox(-1));
  if (lbNext) lbNext.addEventListener("click", () => stepLightbox(1));
  if (lightbox) {
    lightbox.addEventListener("click", (e) => {
      if (e.target === lightbox) closeLightbox();
    });
  }
  window.addEventListener("keydown", (e) => {
    if (!lightbox || !lightbox.classList.contains("is-open")) return;
    if (e.key === "Escape") closeLightbox();
    if (e.key === "ArrowLeft") stepLightbox(-1);
    if (e.key === "ArrowRight") stepLightbox(1);
  });


  // Lightbox swipe on touch screens
  if (lightbox) {
    let sx = 0, sy = 0, tracking = false;
    lightbox.addEventListener("touchstart", (e) => {
      if (!e.touches || e.touches.length !== 1) return;
      sx = e.touches[0].clientX;
      sy = e.touches[0].clientY;
      tracking = true;
    }, { passive: true });
    lightbox.addEventListener("touchend", (e) => {
      if (!tracking) return;
      tracking = false;
      const t = e.changedTouches && e.changedTouches[0];
      if (!t) return;
      const dx = t.clientX - sx;
      const dy = t.clientY - sy;
      if (Math.abs(dx) > 46 && Math.abs(dx) > Math.abs(dy) * 1.2) {
        stepLightbox(dx < 0 ? 1 : -1);
      } else if (dy > 80 && Math.abs(dy) > Math.abs(dx) * 1.2) {
        closeLightbox();
      }
    }, { passive: true });
  }

  // 6. Interactive 3-Step Booking Request Card -> WhatsApp
  const state = {
    step: 1,
    room: "Habitación Doble (cama de matrimonio)",
    checkin: "",
    checkout: "",
    guests: "2 personas",
    name: "",
    notes: ""
  };

  const panes = Array.from(document.querySelectorAll(".booking-step-pane"));
  const progBars = Array.from(document.querySelectorAll(".booking-progress__bar"));
  const choiceCards = Array.from(document.querySelectorAll(".choice-card"));
  const summaryBox = document.getElementById("booking-summary");
  const waSendBtn = document.getElementById("booking-wa-submit");

  function renderBookingStep() {
    panes.forEach((p, i) => p.classList.toggle("is-active", i + 1 === state.step));
    progBars.forEach((b, i) => {
      b.classList.toggle("is-done", i + 1 < state.step);
      b.classList.toggle("is-active", i + 1 === state.step);
    });
    if (state.step === 3 && summaryBox) {
      const fIn = state.checkin || "Por concretar";
      const fOut = state.checkout || "Por concretar";
      summaryBox.innerHTML =
        "<strong>Resumen de tu consulta:</strong><br>" +
        "Estancia: " + state.room + "<br>" +
        "Fechas: " + fIn + " → " + fOut + " · " + state.guests;
    }
  }

  choiceCards.forEach((card) => {
    card.addEventListener("click", () => {
      choiceCards.forEach((c) => c.classList.remove("is-selected"));
      card.classList.add("is-selected");
      state.room = card.getAttribute("data-room") || state.room;
    });
  });

  // Room card "Consultar esta estancia" shortcuts jump to booking & preselect room
  document.querySelectorAll("[data-select-room]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const val = btn.getAttribute("data-select-room");
      state.room = val;
      choiceCards.forEach((c) => c.classList.toggle("is-selected", c.getAttribute("data-room") === val));
      state.step = 2;
      renderBookingStep();
    });
  });

  document.querySelectorAll("[data-booking-next]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.step === 2) {
        state.checkin = (document.getElementById("bk-checkin") || {}).value || "";
        state.checkout = (document.getElementById("bk-checkout") || {}).value || "";
        state.guests = (document.getElementById("bk-guests") || {}).value || "2 personas";
      }
      if (state.step < 3) {
        state.step += 1;
        renderBookingStep();
      }
    });
  });

  document.querySelectorAll("[data-booking-prev]").forEach((btn) => {
    btn.addEventListener("click", () => {
      if (state.step > 1) {
        state.step -= 1;
        renderBookingStep();
      }
    });
  });

  if (waSendBtn) {
    waSendBtn.addEventListener("click", () => {
      state.name = ((document.getElementById("bk-name") || {}).value || "").trim();
      state.notes = ((document.getElementById("bk-notes") || {}).value || "").trim();
      const lines = [
        "Hola, escribo para consultar disponibilidad en Tu Hostal.",
        "• Tipo de estancia: " + state.room,
        "• Huéspedes: " + state.guests
      ];
      if (state.checkin || state.checkout) {
        lines.push("• Fechas: " + (state.checkin || "sin concretar") + " a " + (state.checkout || "sin concretar"));
      }
      if (state.name) lines.push("• Nombre: " + state.name);
      if (state.notes) lines.push("• Comentario: " + state.notes);

      const url = "https://wa.me/34644629853" + "?text=" + encodeURIComponent(lines.join("\n"));
      window.open(url, "_blank", "noopener,noreferrer");
    });
  }

  // 7. FAQ Accordion
  document.querySelectorAll(".faq-trigger").forEach((btn) => {
    btn.addEventListener("click", () => {
      const item = btn.closest(".faq-item");
      const panel = item.querySelector(".faq-panel");
      const isOpen = item.classList.contains("is-open");
      document.querySelectorAll(".faq-item").forEach((other) => {
        other.classList.remove("is-open");
        other.querySelector(".faq-panel").style.maxHeight = null;
        other.querySelector(".faq-trigger").setAttribute("aria-expanded", "false");
      });
      if (!isOpen) {
        item.classList.add("is-open");
        panel.style.maxHeight = panel.scrollHeight + "px";
        btn.setAttribute("aria-expanded", "true");
      }
    });
  });
  // 8. Mobile navigation menu
  const menuToggle = document.getElementById("menu-toggle");
  const menuDrawer = document.getElementById("mobile-drawer");
  const menuPanel = document.getElementById("mobile-drawer-panel");
  const menuClose = document.getElementById("menu-close");
  if (menuToggle && menuDrawer && menuPanel && menuClose) {
    let menuOpen = false;
    let menuScrollLock = null;

    function setMenu(open, restoreFocus) {
      if (open === menuOpen) return;
      menuOpen = open;
      const body = document.body;
      menuDrawer.classList.toggle("is-open", open);
      menuDrawer.setAttribute("aria-hidden", open ? "false" : "true");
      menuToggle.setAttribute("aria-expanded", open ? "true" : "false");

      if (open) {
        // Preserve the room's own scroll lock if the menu is opened from inside the room.
        if (!roomScrollLock) {
          menuScrollLock = {
            x: window.scrollX || 0,
            y: window.scrollY || window.pageYOffset || 0,
            top: body.style.top,
            left: body.style.left,
            position: body.style.position,
            width: body.style.width
          };
          body.style.position = "fixed";
          body.style.top = -menuScrollLock.y + "px";
          body.style.left = -menuScrollLock.x + "px";
          body.style.width = "100%";
          document.documentElement.classList.add("menu-scroll-locked");
          body.classList.add("menu-scroll-locked");
        }
        menuClose.focus({ preventScroll: true });
      } else {
        if (menuScrollLock) {
          const saved = menuScrollLock;
          menuScrollLock = null;
          document.documentElement.classList.remove("menu-scroll-locked");
          body.classList.remove("menu-scroll-locked");
          body.style.position = saved.position;
          body.style.top = saved.top;
          body.style.left = saved.left;
          body.style.width = saved.width;
          window.scrollTo({ left: saved.x, top: saved.y, behavior: "instant" });
        }
        if (restoreFocus !== false && menuToggle.getClientRects().length) {
          menuToggle.focus({ preventScroll: true });
        }
      }
    }

    menuToggle.addEventListener("click", (e) => {
      e.stopPropagation();
      setMenu(!menuOpen, true);
    });
    menuClose.addEventListener("click", () => setMenu(false, true));

    document.addEventListener("click", (e) => {
      if (!menuOpen) return;
      if (e.target instanceof Node && (menuPanel.contains(e.target) || menuToggle.contains(e.target))) return;
      setMenu(false, true);
    });

    menuPanel.querySelectorAll('a[href^="#"]').forEach((link) => {
      link.addEventListener("click", (e) => {
        if (e.defaultPrevented || e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        const hash = link.getAttribute("href");
        const target = document.getElementById(hash.slice(1));
        if (!target) return;
        e.preventDefault();
        setMenu(false, false);
        if (heroMode !== "facade") exitRoom(true);

        const header = document.getElementById("site-header");
        const offset = target === wrap ? 0 : (header ? header.offsetHeight : 0);
        const top = target === wrap ? 0 : Math.max(0, target.getBoundingClientRect().top + window.scrollY - offset);
        const max = Math.max(0, document.documentElement.scrollHeight - window.innerHeight);
        if (location.hash !== hash) history.pushState(null, "", hash);
        if (!target.hasAttribute("tabindex")) {
          target.setAttribute("tabindex", "-1");
          target.classList.add("menu-scroll-target");
        }
        target.focus({ preventScroll: true });
        window.scrollTo({ top: Math.min(top, max), behavior: reduceMotion ? "instant" : "smooth" });
      });
    });

    menuPanel.querySelectorAll('a:not([href^="#"])').forEach((link) => {
      link.addEventListener("click", () => setMenu(false, true));
    });

    document.addEventListener("keydown", (e) => {
      if (!menuOpen) return;
      if (e.key === "Escape" || e.key === "Esc") {
        e.preventDefault();
        e.stopImmediatePropagation();
        setMenu(false, true);
        return;
      }
      if (e.key === "Tab") {
        const focusable = Array.from(menuPanel.querySelectorAll('a[href], button:not([disabled])'));
        if (!focusable.length) return;
        const first = focusable[0], last = focusable[focusable.length - 1];
        if (e.shiftKey && (document.activeElement === first || !menuPanel.contains(document.activeElement))) {
          e.preventDefault();
          last.focus({ preventScroll: true });
        } else if (!e.shiftKey && (document.activeElement === last || !menuPanel.contains(document.activeElement))) {
          e.preventDefault();
          first.focus({ preventScroll: true });
        }
      }
    }, true);

    document.addEventListener("touchmove", (e) => {
      if (!menuOpen || !e.cancelable) return;
      const inside = e.target instanceof Node && menuPanel.contains(e.target);
      if (!inside || menuPanel.scrollHeight <= menuPanel.clientHeight + 1) e.preventDefault();
    }, { passive: false });

    const desktopMenuQuery = window.matchMedia("(min-width: 960px)");
    const closeOnDesktop = () => {
      if (menuOpen && desktopMenuQuery.matches) setMenu(false, false);
    };
    if (desktopMenuQuery.addEventListener) desktopMenuQuery.addEventListener("change", closeOnDesktop);
    else if (desktopMenuQuery.addListener) desktopMenuQuery.addListener(closeOnDesktop);
  }
})();
