import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { RGBELoader } from 'three/addons/loaders/RGBELoader.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

function createSmokeTexture() {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const ctx = c.getContext('2d');
  // Multi-layered soft organic volumetric smoke clouds (dark-studio lit, never solid white)
  const puffs = [
    [128, 134, 96, 0.24],
    [94, 126, 68, 0.20],
    [162, 138, 70, 0.19],
    [118, 162, 62, 0.17],
    [144, 106, 56, 0.15],
    [80, 148, 48, 0.12],
    [176, 114, 46, 0.12],
  ];
  for (const [x, y, r, a] of puffs) {
    const g = ctx.createRadialGradient(x, y, r * 0.08, x, y, r);
    g.addColorStop(0, `rgba(190, 206, 222, ${a})`);
    g.addColorStop(0.45, `rgba(116, 134, 152, ${a * 0.55})`);
    g.addColorStop(1, 'rgba(24, 38, 54, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.needsUpdate = true;
  return tex;
}

function createSwirlMaps() {
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#484848';
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(235, 240, 248, 0.28)';
  ctx.lineWidth = 1.1;
  for (let i = 0; i < 160; i++) {
    const cx = (i * 97) % 512;
    const cy = (i * 151) % 512;
    const r = 18 + (i % 42);
    const a0 = (i * 0.7) % (Math.PI * 2);
    ctx.beginPath();
    ctx.arc(cx, cy, r, a0, a0 + 1.45);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  return tex;
}

function buildHexGridLines(radius, cols, rows, colorHex, tubeRadius) {
  const group = new THREE.Group();
  const mat = new THREE.MeshBasicMaterial({ color: colorHex });
  const dx = radius * 1.52;
  const dy = radius * Math.sqrt(3) * 1.01;
  const seen = new Set();

  for (let row = -rows; row <= rows; row++) {
    for (let col = -cols; col <= cols; col++) {
      const cx = col * dx;
      const cz = row * dy + (Math.abs(col) % 2 === 1 ? dy * 0.5 : 0);
      if (Math.hypot(cx * 0.85, cz * 0.65) > 3.6) continue;
      const pts = [];
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI / 3) * i;
        pts.push(new THREE.Vector3(cx + Math.cos(a) * radius, 0, cz + Math.sin(a) * radius));
      }
      for (let i = 0; i < 6; i++) {
        const p1 = pts[i];
        const p2 = pts[(i + 1) % 6];
        const k1 = `${p1.x.toFixed(2)},${p1.z.toFixed(2)}`;
        const k2 = `${p2.x.toFixed(2)},${p2.z.toFixed(2)}`;
        const key = k1 < k2 ? `${k1}|${k2}` : `${k2}|${k1}`;
        if (seen.has(key)) continue;
        seen.add(key);

        const len = p1.distanceTo(p2);
        const geo = new THREE.CylinderGeometry(tubeRadius, tubeRadius, len, 6);
        const mesh = new THREE.Mesh(geo, mat);
        mesh.position.copy(p1).add(p2).multiplyScalar(0.5);
        mesh.quaternion.setFromUnitVectors(
          new THREE.Vector3(0, 1, 0),
          new THREE.Vector3().subVectors(p2, p1).normalize()
        );
        group.add(mesh);
      }
    }
  }
  return group;
}

export async function createStudioScene({ canvas, onIntroComplete, onReady, forceIntro = false }) {
  let gl = null;
  try {
    gl = canvas.getContext('webgl2', { antialias: true, powerPreference: 'high-performance' })
      || canvas.getContext('webgl', { antialias: true });
  } catch (_) {
    gl = null;
  }
  if (!gl) {
    document.body.classList.add('no-webgl');
    document.body.classList.remove('intro-active');
    if (onIntroComplete) onIntroComplete();
    if (onReady) onReady({ fallback: true });
    return {
      setScrollProgress() {},
      skipIntro() {},
      setIntroTime() {},
      isFallback: true,
    };
  }

  const renderer = new THREE.WebGLRenderer({
    canvas,
    context: gl,
    antialias: true,
    alpha: false,
    powerPreference: 'high-performance',
    preserveDrawingBuffer: true,
  });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.75));
  renderer.setSize(window.innerWidth, window.innerHeight, false);
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x07111C);
  scene.fog = new THREE.FogExp2(0x07111C, 0.032);

  const camera = new THREE.PerspectiveCamera(28, window.innerWidth / window.innerHeight, 0.1, 120);

  // Environment map: Poly Haven HDR + workshop hexagonal softbox ceiling
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envScene = new THREE.Scene();
  try {
    const hdr = await new RGBELoader().loadAsync('./models/studio.hdr');
    hdr.mapping = THREE.EquirectangularReflectionMapping;
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(32, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        uniforms: { map: { value: hdr } },
        vertexShader: 'varying vec3 p; void main(){ p = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D map; varying vec3 p; void main(){ vec3 d = normalize(p); vec2 uv = vec2(atan(d.z, d.x) / 6.2831853 + 0.5, asin(d.y) / 3.1415926 + 0.5); vec3 c = texture2D(map, uv).rgb; float base = mix(0.012, 0.075, smoothstep(-0.1, 0.85, d.y)); gl_FragColor = vec4(c * 0.18 + vec3(base * 0.7, base * 0.85, base * 1.1), 1.0); }'
      })
    );
    envScene.add(sky);
  } catch (_) {
    envScene.background = new THREE.Color(0x091320);
  }

  const envHex = buildHexGridLines(0.95, 3, 4, new THREE.Color(5.8, 6.1, 6.5), 0.058);
  envHex.position.set(0, 4.2, 0);
  envScene.add(envHex);

  function addEnvPanel(pos, scale, intensity) {
    const m = new THREE.Mesh(
      new THREE.PlaneGeometry(1, 1),
      new THREE.MeshBasicMaterial({ color: new THREE.Color(intensity * 0.92, intensity * 0.97, intensity), side: THREE.DoubleSide })
    );
    m.position.set(...pos);
    m.scale.set(scale[0], scale[1], 1);
    m.lookAt(0, 0.6, 0);
    envScene.add(m);
  }
  addEnvPanel([-8.5, 3.2, 0], [1.0, 14], 5.0);
  addEnvPanel([8.5, 3.2, 0], [1.0, 14], 5.0);
  addEnvPanel([0, 3.0, 10], [12, 0.85], 3.4);
  addEnvPanel([0, 3.0, -10], [12, 0.85], 3.6);

  scene.environment = pmrem.fromScene(envScene, 0.012, 0.1, 60).texture;
  pmrem.dispose();

  // Subtle architectural hexagonal ceiling fixture
  const ceilingHex = buildHexGridLines(0.68, 2, 3, new THREE.Color(0.86, 0.91, 0.96), 0.015);
  ceilingHex.position.set(0, 3.15, 0);
  scene.add(ceilingHex);

  // Studio lights
  const keyLight = new THREE.DirectionalLight(0xf3f7ff, 2.05);
  keyLight.position.set(3.5, 8.5, 4.5);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.left = -4.5;
  keyLight.shadow.camera.right = 4.5;
  keyLight.shadow.camera.top = 4.5;
  keyLight.shadow.camera.bottom = -4.5;
  keyLight.shadow.radius = 5;
  keyLight.shadow.bias = -0.0005;
  scene.add(keyLight);

  const rimLight = new THREE.DirectionalLight(0xdbe8f8, 1.55);
  rimLight.position.set(-5, 4.2, -5.5);
  scene.add(rimLight);

  const polishSweepLight = new THREE.PointLight(0xffffff, 0, 7, 2);
  polishSweepLight.position.set(1.8, 2.1, -1.0);
  scene.add(polishSweepLight);

  // Subtle reflective dark workshop floor
  const mirrorFloor = new Reflector(new THREE.PlaneGeometry(55, 55), {
    clipBias: 0.003,
    textureWidth: 1024,
    textureHeight: 640,
    color: 0xffffff,
    shader: {
      uniforms: { color: { value: null }, tDiffuse: { value: null }, textureMatrix: { value: null } },
      vertexShader: `uniform mat4 textureMatrix; varying vec4 vUv; varying vec3 wp;
        void main(){ vUv = textureMatrix * vec4(position, 1.0); wp = (modelMatrix * vec4(position, 1.0)).xyz; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
      fragmentShader: `uniform sampler2D tDiffuse; varying vec4 vUv; varying vec3 wp;
        void main(){
          vec2 uv = vUv.xy / vUv.w;
          vec3 c = vec3(0.0);
          c += texture2D(tDiffuse, uv).rgb * 0.24;
          c += texture2D(tDiffuse, uv + vec2(0.0022, 0.0012)).rgb * 0.19;
          c += texture2D(tDiffuse, uv - vec2(0.0022, 0.0012)).rgb * 0.19;
          c += texture2D(tDiffuse, uv + vec2(-0.0018, 0.0038)).rgb * 0.19;
          c += texture2D(tDiffuse, uv - vec2(-0.0018, 0.0038)).rgb * 0.19;
          float fade = 1.0 - smoothstep(1.8, 6.2, length(wp.xz * vec2(1.25, 0.65)));
          vec3 base = vec3(0.009, 0.022, 0.038) + vec3(0.008, 0.015, 0.024) * fade;
          c *= 0.10 * fade;
          gl_FragColor = vec4(base + c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`
    }
  });
  mirrorFloor.rotation.x = -Math.PI / 2;
  mirrorFloor.position.y = -0.005;
  mirrorFloor.renderOrder = 0;
  scene.add(mirrorFloor);

  const shadowCatcher = new THREE.Mesh(
    new THREE.PlaneGeometry(24, 24),
    new THREE.ShadowMaterial({ opacity: 0.32, depthWrite: false })
  );
  shadowCatcher.rotation.x = -Math.PI / 2;
  shadowCatcher.receiveShadow = true;
  shadowCatcher.position.y = 0.001;
  scene.add(shadowCatcher);

  // Tight soft contact shadow tucked neatly under wheelbase
  const shCanvas = document.createElement('canvas');
  shCanvas.width = shCanvas.height = 128;
  const shCtx = shCanvas.getContext('2d');
  const shGrad = shCtx.createRadialGradient(64, 64, 16, 64, 64, 60);
  shGrad.addColorStop(0, 'rgba(2, 6, 12, 0.88)');
  shGrad.addColorStop(0.58, 'rgba(2, 6, 12, 0.45)');
  shGrad.addColorStop(1, 'rgba(2, 6, 12, 0)');
  shCtx.fillStyle = shGrad;
  shCtx.fillRect(0, 0, 128, 128);
  const contactShadow = new THREE.Mesh(
    new THREE.PlaneGeometry(2.05, 4.35),
    new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(shCanvas), transparent: true, depthWrite: false })
  );
  contactShadow.rotation.x = -Math.PI / 2;
  contactShadow.position.y = 0.003;

  const loader = new GLTFLoader();
  const gltf = await loader.loadAsync('./models/coche.glb');
  const model = gltf.scene;

  const swirlTex = createSwirlMaps();
  const paintMat = new THREE.MeshPhysicalMaterial({
    color: 0x04070c,
    metalness: 0.58,
    roughness: 0.14,
    clearcoat: 1.0,
    clearcoatRoughness: 0.02,
    envMapIntensity: 1.48,
    bumpMap: swirlTex,
    bumpScale: 0.0,
  });

  const redLedMats = [];
  const whiteLedMats = [];
  const wheels = [];

  model.traverse((obj) => {
    if (/^Wheel_(FL|FR|RL|RR)$/.test(obj.name)) {
      wheels.push(obj);
    }
    if (!obj.isMesh) return;
    obj.castShadow = true;
    obj.receiveShadow = true;

    const remap = (m) => {
      const n = m.name || '';
      if (/^Paint|^paint|Body Paint|Car Paint|^Body$/.test(n)) {
        return paintMat;
      }
      if (/^Plate$|^Plate_Back$/.test(n)) {
        return new THREE.MeshStandardMaterial({ name: n, color: 0x080c12, roughness: 0.45, metalness: 0.15 });
      }
      if (/LED_Red|Brakelight/.test(n)) {
        const lm = m.clone();
        lm.color = new THREE.Color(0x5a0606);
        lm.emissive = new THREE.Color(1.0, 0.04, 0.02);
        lm.emissiveIntensity = 0.15;
        redLedMats.push(lm);
        return lm;
      }
      if (/^LED$|^Headlight$/.test(n)) {
        const lm = m.clone();
        lm.emissive = new THREE.Color(0.95, 0.97, 1.0);
        lm.emissiveIntensity = 0.15;
        whiteLedMats.push(lm);
        return lm;
      }
      return m;
    };
    obj.material = Array.isArray(obj.material) ? obj.material.map(remap) : remap(obj.material);
  });

  const carGroup = new THREE.Group();
  const normWrap = new THREE.Group();
  normWrap.add(model);
  let box = new THREE.Box3().setFromObject(model);
  const size = box.getSize(new THREE.Vector3());
  model.scale.multiplyScalar(4.65 / Math.max(size.x, size.z));
  normWrap.updateMatrixWorld(true);
  box = new THREE.Box3().setFromObject(normWrap);
  const center = box.getCenter(new THREE.Vector3());
  normWrap.position.set(-center.x, -box.min.y, -center.z);

  carGroup.add(normWrap);
  carGroup.add(contactShadow);
  scene.add(carGroup);

  // Volumetric Tire Smoke System (grounded, low, dark-lit workshop smoke)
  const smokeGroup = new THREE.Group();
  scene.add(smokeGroup);
  const smokeTex = createSmokeTexture();
  const smokeParticles = [];
  const SMOKE_COUNT = 76;

  for (let i = 0; i < SMOKE_COUNT; i++) {
    const mat = new THREE.SpriteMaterial({
      map: smokeTex,
      color: new THREE.Color().setHSL(0.58, 0.12, 0.48 + (i % 5) * 0.04),
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    const sp = new THREE.Sprite(mat);
    const seed = (i * 0.6180339887) % 1;
    const spawnT = 0.04 + (i / SMOKE_COUNT) * 0.44;
    const spawnX = -6.2 + (i / SMOKE_COUNT) * 12.8 + (seed - 0.5) * 0.9;
    const spawnY = 0.22 + (i % 5) * 0.09;
    const spawnZ = (seed - 0.5) * 1.45;
    sp.position.set(spawnX, spawnY, spawnZ);
    smokeGroup.add(sp);
    smokeParticles.push({
      sprite: sp,
      mat,
      spawnT,
      spawnX,
      spawnY,
      spawnZ,
      driftX: -0.75 - seed * 1.15,
      driftY: 0.35 + (i % 4) * 0.16,
      baseScale: 1.05 + (i % 5) * 0.28,
      maxScale: 2.6 + seed * 1.9,
      rotSpeed: (seed - 0.5) * 0.85,
      initRot: seed * Math.PI * 2,
      peakOpacity: 0.30 + (i % 4) * 0.07,
    });
  }

  // Subtle horizontal speed-streak planes behind the car during peak dash
  const streakGroup = new THREE.Group();
  const streakMat = new THREE.MeshBasicMaterial({
    color: 0xcbd8e6,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  for (let i = 0; i < 6; i++) {
    const sm = new THREE.Mesh(new THREE.PlaneGeometry(3.6 + i * 0.5, 0.028), streakMat);
    sm.position.set(-2.5 - i * 0.3, 0.35 + i * 0.14, 0.95);
    streakGroup.add(sm);
  }
  const redStreakMat = new THREE.MeshBasicMaterial({
    color: 0xff2218,
    transparent: true,
    opacity: 0,
    depthWrite: false,
  });
  const redStreak = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 0.07), redStreakMat);
  redStreak.position.set(-3.2, 0.78, 0.86);
  streakGroup.add(redStreak);
  carGroup.add(streakGroup);

  const INTRO_DURATION = 2.25;
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const alreadySeen = sessionStorage.getItem('dch_intro_seen') === '1';
  let introRunning = forceIntro || (!reducedMotion && !alreadySeen);
  let introElapsed = 0;
  let manualIntroTime = null;
  let scrollProgress = 0;
  let heroLightIgnition = introRunning ? 0 : 1;

  function finishIntro() {
    if (!introRunning && manualIntroTime === null) return;
    introRunning = false;
    manualIntroTime = null;
    smokeGroup.visible = false;
    streakGroup.visible = false;
    canvas.style.filter = '';
    carGroup.position.set(0, 0, 0);
    carGroup.rotation.set(0, 0, 0);
    sessionStorage.setItem('dch_intro_seen', '1');
    document.body.classList.remove('intro-active');
    if (onIntroComplete) onIntroComplete();
  }

  if (!introRunning) {
    smokeGroup.visible = false;
    streakGroup.visible = false;
    document.body.classList.remove('intro-active');
    if (onIntroComplete) onIntroComplete();
  }

  function applyIntroPose(t) {
    const mobile = window.innerWidth < 900;
    const u = Math.min(Math.max(t / INTRO_DURATION, 0), 1);
    smokeGroup.visible = u < 0.90;

    // Phase A (0 -> 0.50): High-speed horizontal side-to-side dash right across center screen
    if (u < 0.50) {
      const dash = u / 0.50;
      const startX = mobile ? -4.8 : -7.4;
      const endX = mobile ? 5.6 : 8.4;
      // Smooth punchy drive so car is dead-center at u ~ 0.23 (t ~ 0.52s)
      const ease = THREE.MathUtils.lerp(dash, dash * dash * (3 - 2 * dash), 0.35);
      const x = THREE.MathUtils.lerp(startX, endX, ease);

      carGroup.visible = true;
      carGroup.position.set(x, 0, 0);
      carGroup.rotation.set(0, Math.PI / 2, Math.sin(dash * Math.PI) * 0.025);

      const spin = dash * 32.0;
      for (const w of wheels) w.rotation.x = spin;

      const vel = Math.sin(dash * Math.PI);
      streakGroup.visible = true;
      streakMat.opacity = vel * 0.26;
      redStreakMat.opacity = vel * 0.65;
      canvas.style.filter = vel > 0.25 ? `blur(${(vel * 1.15).toFixed(2)}px)` : '';

      for (const m of redLedMats) m.emissiveIntensity = 3.2;
      for (const m of whiteLedMats) m.emissiveIntensity = 2.4;

      camera.fov = mobile ? 36 : 27;
      camera.updateProjectionMatrix();
      camera.position.set(0, mobile ? 1.15 : 1.08, mobile ? 10.2 : 9.4);
      camera.lookAt(0, mobile ? 0.65 : 0.72, 0);
    } else {
      // Phase B (0.50 -> 1.0): Smoke dissipates cleanly, revealing studio portada
      const reveal = (u - 0.50) / 0.50;
      const smooth = 1 - Math.pow(1 - reveal, 3);
      streakGroup.visible = false;
      canvas.style.filter = '';

      carGroup.position.set(0, 0, 0);
      carGroup.rotation.set(0, 0, 0);
      heroLightIgnition = smooth;

      applyScrollPose(0, smooth);
    }

    // Update volumetric tire smoke (strictly low, dissipates completely by u=0.88)
    for (const p of smokeParticles) {
      const age = (u - p.spawnT) / (0.88 - p.spawnT + 0.001);
      if (age <= 0 || u >= 0.89) {
        p.mat.opacity = 0;
        continue;
      }
      const fadeIn = Math.min(age * 5.0, 1);
      const fadeOut = 1 - Math.pow(Math.max((u - 0.44) / 0.44, 0), 1.5);
      p.mat.opacity = p.peakOpacity * fadeIn * fadeOut;
      const sc = THREE.MathUtils.lerp(p.baseScale, p.maxScale, Math.min(age * 1.1, 1));
      p.sprite.scale.set(sc * 1.35, sc * 0.82, 1);
      p.sprite.position.set(
        p.spawnX + p.driftX * age,
        p.spawnY + p.driftY * age,
        p.spawnZ + Math.sin(age * 3 + p.initRot) * 0.25
      );
      p.mat.rotation = p.initRot + age * p.rotSpeed;
    }
  }

  function applyScrollPose(p, lightAmt = 1) {
    const mobile = window.innerWidth < 900;
    const clamped = Math.min(Math.max(p, 0), 1);

    const isPolish = clamped > 0.42;
    const tHero = Math.min(clamped / 0.46, 1);
    const tPolish = Math.min(Math.max((clamped - 0.42) / 0.54, 0), 1);

    // Desktop: strong negative target X pushes the entire car cleanly into the RIGHT 58% of viewport (ZERO text overlap!)
    // Mobile: strong positive target Y pushes the entire car cleanly into the LOWER 52% of viewport (ZERO text overlap!)
    const heroYaw = THREE.MathUtils.lerp(2.38, 1.92, tHero);
    const heroDist = mobile ? 9.6 : 8.15;
    const heroCamX = Math.sin(heroYaw) * heroDist;
    const heroCamZ = Math.cos(heroYaw) * heroDist;
    const heroCamY = mobile ? 1.72 : 1.58;

    const heroTargetX = mobile ? 0.0 : -1.92;
    const heroTargetY = mobile ? 1.48 : 0.66;
    const heroTargetZ = mobile ? 0.0 : 0.35;

    // Polishing close-up camera
    const polYaw = THREE.MathUtils.lerp(1.58, 0.96, tPolish);
    const polDist = mobile ? 6.4 : 5.25;
    const polCamX = Math.sin(polYaw) * polDist;
    const polCamZ = Math.cos(polYaw) * polDist;
    const polCamY = mobile ? 1.65 : 1.52;

    const polTargetX = mobile ? 0.0 : -1.35;
    const polTargetY = mobile ? 1.32 : 0.72;
    const polTargetZ = mobile ? -0.05 : -0.1;

    const blend = THREE.MathUtils.smoothstep(clamped, 0.36, 0.58);
    camera.fov = mobile ? 30 : 27;
    camera.updateProjectionMatrix();

    camera.position.set(
      THREE.MathUtils.lerp(heroCamX, polCamX, blend),
      THREE.MathUtils.lerp(heroCamY, polCamY, blend),
      THREE.MathUtils.lerp(heroCamZ, polCamZ, blend)
    );
    camera.lookAt(
      THREE.MathUtils.lerp(heroTargetX, polTargetX, blend),
      THREE.MathUtils.lerp(heroTargetY, polTargetY, blend),
      THREE.MathUtils.lerp(heroTargetZ, polTargetZ, blend)
    );

    if (isPolish) {
      const defect = 1 - THREE.MathUtils.smoothstep(tPolish, 0.08, 0.92);
      paintMat.roughness = THREE.MathUtils.lerp(0.11, 0.34, defect);
      paintMat.clearcoatRoughness = THREE.MathUtils.lerp(0.014, 0.24, defect);
      paintMat.bumpScale = defect * 0.018;
      polishSweepLight.intensity = Math.sin(tPolish * Math.PI) * 5.5;
      polishSweepLight.position.set(
        THREE.MathUtils.lerp(1.4, 2.2, tPolish),
        1.85,
        THREE.MathUtils.lerp(-1.9, 1.8, tPolish)
      );
    } else {
      paintMat.roughness = 0.13;
      paintMat.clearcoatRoughness = 0.018;
      paintMat.bumpScale = 0.0;
      polishSweepLight.intensity = 0;
    }

    const redGlow = THREE.MathUtils.lerp(0.15, 3.1, lightAmt);
    const whiteGlow = THREE.MathUtils.lerp(0.15, 2.1, lightAmt);
    for (const m of redLedMats) m.emissiveIntensity = redGlow;
    for (const m of whiteLedMats) m.emissiveIntensity = whiteGlow;
  }

  let lastTs = performance.now();
  function animate(now) {
    requestAnimationFrame(animate);
    const dt = Math.min((now - lastTs) / 1000, 0.05);
    lastTs = now;

    if (manualIntroTime !== null) {
      applyIntroPose(manualIntroTime);
    } else if (introRunning) {
      introElapsed += dt;
      if (introElapsed >= INTRO_DURATION) {
        finishIntro();
        applyScrollPose(scrollProgress, 1);
      } else {
        applyIntroPose(introElapsed);
      }
    } else {
      heroLightIgnition = Math.min(heroLightIgnition + dt * 1.8, 1);
      applyScrollPose(scrollProgress, heroLightIgnition);
    }

    renderer.render(scene, camera);
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setSize(w, h, false);
  }
  window.addEventListener('resize', handleResize);

  if (introRunning) {
    applyIntroPose(0.01);
  } else {
    applyScrollPose(0, 1);
  }
  renderer.render(scene, camera);
  requestAnimationFrame(animate);

  if (onReady) onReady({ fallback: false });

  return {
    setScrollProgress(p) {
      scrollProgress = p;
    },
    skipIntro() {
      finishIntro();
    },
    setIntroTime(t) {
      manualIntroTime = t;
      if (t !== null) {
        introRunning = true;
        document.body.classList.add('intro-active');
        applyIntroPose(t);
        renderer.render(scene, camera);
      }
    },
    isIntroRunning() {
      return introRunning;
    },
    isFallback: false,
  };
}
