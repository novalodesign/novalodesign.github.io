/* Novalo Design — Escena 3D interactiva en Three.js (portátil de estudio + órbitas doradas + emblema ND) */
(function () {
  const stage = document.getElementById("laptop-stage");
  const canvas = document.getElementById("laptop-canvas");
  const stageBadgeText = document.getElementById("stage-badge-text");
  const stageDot = document.getElementById("stage-dot");
  const fallbackImg = document.getElementById("stage-fallback-img");
  const stageButtons = Array.from(document.querySelectorAll(".stage-btn"));

  if (!stage || !canvas) return;

  const MODES = [
    {
      id: "basica",
      label: "01 · Web Básica — 130 €",
      img: "img/ejemplo-basica.png",
      lightHex: 0x7fd8be,
      dotColor: "#8CD9C0",
      glowCss: "rgba(127, 216, 190, 0.22)"
    },
    {
      id: "profesional",
      label: "02 · Web Profesional — 180 €",
      img: "img/ejemplo-profesional.png",
      lightHex: 0xe39b6d,
      dotColor: "#E39B6D",
      glowCss: "rgba(227, 155, 109, 0.24)"
    },
    {
      id: "avanzada",
      label: "03 · Web Avanzada — 210 €",
      img: "img/ejemplo-avanzada.png",
      lightHex: 0xedd6ae,
      dotColor: "#EDD6AE",
      glowCss: "rgba(213, 179, 124, 0.28)"
    }
  ];

  let currentIndex = 0;
  let autoTimer = null;

  function updateUI(idx) {
    const mode = MODES[idx];
    if (stageBadgeText) stageBadgeText.textContent = mode.label;
    if (stageDot) {
      stageDot.style.background = mode.dotColor;
      stageDot.style.boxShadow = "0 0 12px " + mode.dotColor;
    }
    if (fallbackImg) fallbackImg.src = mode.img;
    document.documentElement.style.setProperty("--stage-glow", mode.glowCss);

    stageButtons.forEach((btn, i) => {
      const active = i === idx;
      btn.classList.toggle("active", active);
      btn.setAttribute("aria-pressed", active ? "true" : "false");
      const bar = btn.querySelector(".stage-btn-bar");
      if (bar) {
        bar.style.animation = "none";
        if (active) {
          void bar.offsetWidth;
          bar.style.animation = "";
        }
      }
    });
  }

  function hasWebGL() {
    try {
      const test = document.createElement("canvas");
      return !!(window.WebGLRenderingContext && (test.getContext("webgl2") || test.getContext("webgl")));
    } catch (e) {
      return false;
    }
  }

  if (typeof THREE === "undefined" || !hasWebGL()) {
    stage.classList.add("no-webgl");
    updateUI(0);
    stageButtons.forEach((btn, idx) => {
      btn.addEventListener("click", () => {
        currentIndex = idx;
        updateUI(idx);
      });
    });
    return;
  }

  // ===== THREE.JS SETUP =====
  const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true,
    alpha: true,
    powerPreference: "high-performance"
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
  renderer.outputEncoding = THREE.sRGBEncoding;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.15;

  const scene = new THREE.Scene();

  const camera = new THREE.PerspectiveCamera(34, 1, 0.1, 100);
  camera.position.set(0, 1.18, 6.75);
  camera.lookAt(0, 0.05, 0);

  // ===== STUDIO LIGHTING =====
  const ambient = new THREE.AmbientLight(0xf5efe6, 0.68);
  scene.add(ambient);

  const hemi = new THREE.HemisphereLight(0xfff5e4, 0x161620, 0.78);
  scene.add(hemi);

  const keyLight = new THREE.DirectionalLight(0xfff4e0, 1.45);
  keyLight.position.set(4.5, 6.0, 5.5);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xd5b37c, 0.7);
  fillLight.position.set(-5.0, 2.5, 3.0);
  scene.add(fillLight);

  const rimLight = new THREE.PointLight(MODES[0].lightHex, 3.2, 14);
  rimLight.position.set(-2.2, 1.9, -2.4);
  scene.add(rimLight);

  const screenBounce = new THREE.PointLight(MODES[0].lightHex, 1.7, 7);
  screenBounce.position.set(0, 0.85, 0.9);
  scene.add(screenBounce);

  // ===== PROCEDURAL TEXTURES =====
  function makeKeyboardTexture() {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const ctx = c.getContext("2d");

    ctx.fillStyle = "#14151c";
    ctx.fillRect(0, 0, c.width, c.height);

    const grad = ctx.createLinearGradient(0, 0, c.width, c.height);
    grad.addColorStop(0, "rgba(255,255,255,0.04)");
    grad.addColorStop(0.5, "rgba(213,179,124,0.03)");
    grad.addColorStop(1, "rgba(0,0,0,0.22)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, c.width, c.height);

    // Keyboard recessed well
    ctx.fillStyle = "#0b0c10";
    ctx.fillRect(92, 66, 840, 316);
    ctx.strokeStyle = "rgba(213,179,124,0.24)";
    ctx.lineWidth = 2;
    ctx.strokeRect(92, 66, 840, 316);

    const rows = 5;
    const cols = 14;
    const padX = 108;
    const padY = 82;
    const keyW = 50;
    const keyH = 48;
    const gap = 8;

    for (let r = 0; r < rows; r++) {
      for (let col = 0; col < cols; col++) {
        let w = keyW;
        let x = padX + col * (keyW + gap);
        const y = padY + r * (keyH + gap);
        if (r === 4 && col >= 4 && col <= 9) {
          if (col === 4) {
            w = keyW * 6 + gap * 5;
          } else {
            continue;
          }
        }
        ctx.fillStyle = "#232631";
        ctx.fillRect(x, y, w, keyH);
        ctx.strokeStyle = "rgba(237,214,174,0.18)";
        ctx.lineWidth = 1;
        ctx.strokeRect(x + 0.5, y + 0.5, w - 1, keyH - 1);
      }
    }

    // Trackpad
    ctx.fillStyle = "#1c1f28";
    ctx.fillRect(332, 418, 360, 178);
    ctx.strokeStyle = "rgba(213,179,124,0.28)";
    ctx.lineWidth = 2;
    ctx.strokeRect(332, 418, 360, 178);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;
    tex.anisotropy = 4;
    return tex;
  }

  function makeBackLogoTexture() {
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = 512;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "#15161d";
    ctx.fillRect(0, 0, 512, 512);

    const rg = ctx.createRadialGradient(256, 256, 20, 256, 256, 250);
    rg.addColorStop(0, "rgba(213,179,124,0.12)");
    rg.addColorStop(1, "rgba(10,10,13,0)");
    ctx.fillStyle = rg;
    ctx.fillRect(0, 0, 512, 512);

    const tex = new THREE.CanvasTexture(c);
    tex.encoding = THREE.sRGBEncoding;

    // Stamp official Novalo Design ND circular emblem on the lid back
    const emblemImg = new Image();
    emblemImg.onload = function () {
      ctx.fillStyle = "#15161d";
      ctx.fillRect(0, 0, 512, 512);
      ctx.fillStyle = rg;
      ctx.fillRect(0, 0, 512, 512);
      ctx.drawImage(emblemImg, 156, 156, 200, 200);
      tex.needsUpdate = true;
    };
    emblemImg.src = "img/emblema-nd.png";

    return tex;
  }

  function makeFloorGlowTexture() {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const ctx = c.getContext("2d");
    const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 124);
    g.addColorStop(0, "rgba(255,255,255,0.42)");
    g.addColorStop(0.5, "rgba(255,255,255,0.12)");
    g.addColorStop(1, "rgba(255,255,255,0)");
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    return new THREE.CanvasTexture(c);
  }

  // ===== MATERIALS =====
  const chassisDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1b1c24,
    metalness: 0.84,
    roughness: 0.26
  });

  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: 0xd5b37c,
    metalness: 0.92,
    roughness: 0.2,
    emissive: 0x2b1e0a,
    emissiveIntensity: 0.25
  });

  const keyboardDeckMat = new THREE.MeshStandardMaterial({
    map: makeKeyboardTexture(),
    metalness: 0.55,
    roughness: 0.38
  });

  const backLidMat = new THREE.MeshStandardMaterial({
    map: makeBackLogoTexture(),
    metalness: 0.82,
    roughness: 0.25
  });

  const textureLoader = new THREE.TextureLoader();
  const screenTextures = MODES.map((m) => {
    const tex = textureLoader.load(
      m.img,
      (loaded) => {
        loaded.encoding = THREE.sRGBEncoding;
        loaded.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());
        loaded.needsUpdate = true;
      }
    );
    tex.encoding = THREE.sRGBEncoding;
    return tex;
  });

  const screenMat = new THREE.MeshBasicMaterial({
    map: screenTextures[0],
    color: 0xffffff
  });

  // ===== BUILD LAPTOP GROUP =====
  const root = new THREE.Group();
  scene.add(root);

  const laptop = new THREE.Group();
  laptop.position.y = -0.36;
  root.add(laptop);

  const baseW = 2.86;
  const baseH = 0.1;
  const baseD = 1.88;

  const baseBody = new THREE.Mesh(
    new THREE.BoxGeometry(baseW, baseH, baseD),
    chassisDarkMat
  );
  laptop.add(baseBody);

  // Gold chamfer rim around base sides (sits cleanly below top deck)
  const baseTrim = new THREE.Mesh(
    new THREE.BoxGeometry(baseW + 0.028, 0.022, baseD + 0.028),
    goldTrimMat
  );
  baseTrim.position.set(0, baseH * 0.22, 0);
  laptop.add(baseTrim);

  // Crisp top keyboard + trackpad deck sitting clearly above trim
  const keyboardPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(baseW - 0.04, baseD - 0.04),
    keyboardDeckMat
  );
  keyboardPlane.rotation.x = -Math.PI / 2;
  keyboardPlane.position.set(0, baseH * 0.5 + 0.003, 0);
  laptop.add(keyboardPlane);

  // Front thumb notch
  const notch = new THREE.Mesh(
    new THREE.BoxGeometry(0.46, 0.026, 0.05),
    goldTrimMat
  );
  notch.position.set(0, baseH * 0.25, baseD * 0.5 + 0.006);
  laptop.add(notch);

  // Hinge cylinder
  const hinge = new THREE.Mesh(
    new THREE.CylinderGeometry(0.042, 0.042, baseW * 0.78, 24),
    goldTrimMat
  );
  hinge.rotation.z = Math.PI * 0.5;
  hinge.position.set(0, baseH * 0.55, -baseD * 0.48);
  laptop.add(hinge);

  // Lid pivot at rear edge
  const lidPivot = new THREE.Group();
  lidPivot.position.set(0, baseH * 0.52, -baseD * 0.48);
  lidPivot.rotation.x = -0.26;
  laptop.add(lidPivot);

  const lidW = baseW;
  const lidH = 1.72;
  const lidT = 0.065;

  const lidShell = new THREE.Mesh(new THREE.BoxGeometry(lidW, lidH, lidT), [
    chassisDarkMat,
    chassisDarkMat,
    chassisDarkMat,
    chassisDarkMat,
    chassisDarkMat,
    backLidMat
  ]);
  lidShell.position.set(0, lidH * 0.5, 0);
  lidPivot.add(lidShell);

  const lidRim = new THREE.Mesh(
    new THREE.BoxGeometry(lidW + 0.024, lidH + 0.024, 0.024),
    goldTrimMat
  );
  lidRim.position.set(0, lidH * 0.5, 0);
  lidPivot.add(lidRim);

  const bezelPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(lidW - 0.05, lidH - 0.05),
    new THREE.MeshStandardMaterial({ color: 0x09090c, metalness: 0.4, roughness: 0.2 })
  );
  bezelPlane.position.set(0, lidH * 0.5, lidT * 0.5 + 0.002);
  lidPivot.add(bezelPlane);

  const screenW = lidW - 0.16;
  const screenH = screenW * (9 / 16);
  const screenMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(screenW, screenH),
    screenMat
  );
  screenMesh.position.set(0, lidH * 0.5 + 0.02, lidT * 0.5 + 0.006);
  lidPivot.add(screenMesh);

  const camDot = new THREE.Mesh(
    new THREE.CircleGeometry(0.016, 16),
    new THREE.MeshBasicMaterial({ color: 0x3b3d48 })
  );
  camDot.position.set(0, lidH - 0.052, lidT * 0.5 + 0.006);
  lidPivot.add(camDot);

  // ===== ORBITING 3D GEOMETRIC ACCENTS =====
  const orbitGroup = new THREE.Group();
  root.add(orbitGroup);

  const ring1 = new THREE.Mesh(
    new THREE.TorusGeometry(2.58, 0.012, 16, 96),
    goldTrimMat
  );
  ring1.rotation.set(1.38, 0.25, 0);
  ring1.position.y = -0.25;
  orbitGroup.add(ring1);

  const ring2 = new THREE.Mesh(
    new THREE.TorusGeometry(2.85, 0.008, 14, 96),
    new THREE.MeshStandardMaterial({
      color: 0xedd6ae,
      metalness: 0.9,
      roughness: 0.22,
      transparent: true,
      opacity: 0.48
    })
  );
  ring2.rotation.set(-0.98, 0.65, 0.25);
  orbitGroup.add(ring2);

  const orb1 = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 28, 28),
    goldTrimMat
  );
  orbitGroup.add(orb1);

  const gem = new THREE.Mesh(
    new THREE.OctahedronGeometry(0.13, 0),
    new THREE.MeshStandardMaterial({
      color: 0xf5efe6,
      metalness: 0.95,
      roughness: 0.12
    })
  );
  orbitGroup.add(gem);

  const particleCount = 48;
  const pPos = new Float32Array(particleCount * 3);
  for (let i = 0; i < particleCount; i++) {
    const r = 2.2 + Math.random() * 2.2;
    const theta = Math.random() * Math.PI * 2;
    const y = (Math.random() - 0.5) * 3.0;
    pPos[i * 3] = Math.cos(theta) * r;
    pPos[i * 3 + 1] = y;
    pPos[i * 3 + 2] = Math.sin(theta) * r - 0.6;
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute("position", new THREE.BufferAttribute(pPos, 3));
  const pMat = new THREE.PointsMaterial({
    color: 0xedd6ae,
    size: 0.045,
    transparent: true,
    opacity: 0.55
  });
  const particles = new THREE.Points(pGeo, pMat);
  scene.add(particles);

  const glowMat = new THREE.MeshBasicMaterial({
    map: makeFloorGlowTexture(),
    color: MODES[0].lightHex,
    transparent: true,
    opacity: 0.35,
    depthWrite: false
  });
  const floorGlow = new THREE.Mesh(new THREE.PlaneGeometry(4.6, 4.6), glowMat);
  floorGlow.rotation.x = -Math.PI / 2;
  floorGlow.position.y = -0.92;
  scene.add(floorGlow);

  // ===== STATE & COLOR TRANSITIONS =====
  const targetLightColor = new THREE.Color(MODES[0].lightHex);
  const currentLightColor = new THREE.Color(MODES[0].lightHex);
  let spinBoost = 0;

  function setMode(idx, fromUser) {
    currentIndex = idx;
    const mode = MODES[idx];
    updateUI(idx);
    targetLightColor.setHex(mode.lightHex);
    screenMat.map = screenTextures[idx];
    screenMat.needsUpdate = true;
    if (fromUser) {
      spinBoost = 0.55;
      resetAutoCycle();
    }
  }

  function resetAutoCycle() {
    if (autoTimer) clearInterval(autoTimer);
    autoTimer = setInterval(() => {
      setMode((currentIndex + 1) % MODES.length, false);
    }, 3600);
  }

  stageButtons.forEach((btn, idx) => {
    btn.addEventListener("click", () => setMode(idx, true));
  });

  window.novaloSet3DMode = function (idx) {
    if (idx >= 0 && idx < MODES.length) setMode(idx, true);
  };

  updateUI(0);
  resetAutoCycle();

  // ===== INTERACTION =====
  let pointerX = 0;
  let pointerY = 0;
  let smoothPX = 0;
  let smoothPY = 0;

  window.addEventListener("pointermove", (e) => {
    pointerX = (e.clientX / window.innerWidth) * 2 - 1;
    pointerY = (e.clientY / window.innerHeight) * 2 - 1;
  }, { passive: true });

  function resize() {
    const w = stage.clientWidth || 600;
    const h = stage.clientHeight || 480;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.fov = w < 460 ? 41 : 34;
    camera.updateProjectionMatrix();
  }
  resize();
  window.addEventListener("resize", resize);

  let lastTime = performance.now();
  let elapsed = 0;
  let rotAngle = -0.32;

  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTime) / 1000, 0.05);
    lastTime = now;
    elapsed += dt;

    currentLightColor.lerp(targetLightColor, Math.min(1, dt * 3.2));
    rimLight.color.copy(currentLightColor);
    screenBounce.color.copy(currentLightColor);
    glowMat.color.copy(currentLightColor);

    smoothPX += (pointerX - smoothPX) * Math.min(1, dt * 4.5);
    smoothPY += (pointerY - smoothPY) * Math.min(1, dt * 4.5);

    const scrollNorm = Math.min(window.scrollY / 700, 1);

    const backFactor = Math.pow(Math.sin(rotAngle * 0.5), 2);
    const baseSpeed = 0.28 + backFactor * 0.58 + spinBoost;
    rotAngle += dt * baseSpeed;
    spinBoost *= Math.max(0, 1 - dt * 3.2);

    laptop.rotation.y = rotAngle + smoothPX * 0.28;
    laptop.rotation.x = 0.14 + Math.sin(elapsed * 0.85) * 0.045 + smoothPY * 0.12 + scrollNorm * 0.18;
    laptop.rotation.z = Math.sin(elapsed * 0.6) * 0.025 - smoothPX * 0.05;
    laptop.position.y = -0.36 + Math.sin(elapsed * 1.35) * 0.075;

    ring1.rotation.z += dt * 0.18;
    ring1.rotation.x = 1.38 + Math.sin(elapsed * 0.5) * 0.08;
    ring2.rotation.z -= dt * 0.14;
    ring2.rotation.y = 0.65 + Math.cos(elapsed * 0.4) * 0.1;

    orb1.position.set(
      Math.cos(elapsed * 0.65) * 2.55,
      -0.35 + Math.sin(elapsed * 1.0) * 0.28,
      Math.sin(elapsed * 0.65) * 1.35 - 0.55
    );
    gem.position.set(
      Math.cos(elapsed * 0.52 + Math.PI) * 2.5,
      0.75 + Math.cos(elapsed * 0.85) * 0.3,
      Math.sin(elapsed * 0.52 + Math.PI) * 1.2 - 0.85
    );
    gem.rotation.y += dt * 0.9;
    gem.rotation.x += dt * 0.6;

    particles.rotation.y += dt * 0.035;

    renderer.render(scene, camera);
  }

  renderer.render(scene, camera);
  requestAnimationFrame(animate);
})();
