import * as THREE from "three";
import { CheesePour, smooth } from "./cheese.js";
import {
  createBriocheTextures,
  createPattyTextures,
  createTomatoTexture,
  createBaconTexture,
  createPlanchaTextures,
  createEmberSprite,
} from "./textures.js";

export const BURGER_RECIPES = {
  clasica: {
    id: "clasica",
    title: "LA CLÁSICA",
    desc: "Brioche tostado, carne smash de vacuno, cheddar fundido, tomate, lechuga crujiente, pepinillos y salsa brava.",
    price: "11,50 €",
    layers: ["bottomBun", "sauceBrava", "lettuce", "patty1", "cheese1", "tomato", "pickles", "topBun"],
  },
  "bacon-bbq": {
    id: "bacon-bbq",
    title: "BACON BBQ",
    desc: "Brioche tostado, carne smash, cheddar fundido, bacon ahumado crujiente, aros de cebolla dorados y glaseado BBQ.",
    price: "13,50 €",
    layers: ["bottomBun", "sauceBbq", "patty1", "cheese1", "bacon", "onionRings", "sauceBbqTop", "topBun"],
  },
  "doble-smash": {
    id: "doble-smash",
    title: "DOBLE SMASH",
    desc: "Doble carne smash con bordes crujientes, doble cheddar fundido, cebolla caramelizada, jalapeños y salsa de la casa.",
    price: "14,00 €",
    layers: ["bottomBun", "sauceBrava", "patty1", "cheese1", "patty2", "cheese2", "jalapenos", "pickles", "topBun"],
  },
  veggie: {
    id: "veggie",
    title: "LA VEGGIE",
    desc: "Medallón crujiente de garbanzo y setas a la plancha, cheddar fundido, aguacate fresco, tomate, lechuga y salsa brava suave.",
    price: "12,00 €",
    layers: ["bottomBun", "sauceBrava", "lettuce", "pattyVeggie", "cheese1", "avocado", "tomato", "topBun"],
  },
};

export class BurgerScene {
  constructor(canvas) {
    this.canvas = canvas;
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = this.width <= 900;

    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(32, this.width / this.height, 0.1, 100);
    this.camera.position.set(0, this.isMobile ? 1.85 : 1.75, this.isMobile ? 13.8 : 10.6);
    this.camera.lookAt(0, 0, 0);

    this.renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.18;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    // Shared textures
    this.texBrioche = createBriocheTextures();
    this.texPatty = createPattyTextures(false);
    this.texVeggie = createPattyTextures(true);
    this.texTomato = createTomatoTexture();
    this.texBacon = createBaconTexture();
    this.texPlancha = createPlanchaTextures();
    this.texEmber = createEmberSprite();

    // One continuous set of values drives the whole scroll story.
    this.state = {
      screenX: this.isMobile ? 0.5 : 0.735,
      screenY: this.isMobile ? 0.43 : 0.52,
      groupScale: this.isMobile ? 0.82 : 1.12,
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
    this.renderState = { ...this.state };
    this.time = 0;
    this.manual = false;
    this.outgoing = [];
    this.reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

    // Interactive drag inertia
    this.drag = {
      active: false,
      lastX: 0,
      lastY: 0,
      offsetY: 0,
      offsetX: 0,
      velY: 0,
      velX: 0,
    };

    this.currentRecipeId = "clasica";
    this.layerItems = []; // { mesh, baseY, explodeOffset, dropOffset, dropVel, scaleAnim }
    this.clock = new THREE.Clock();
    this.rafId = null;

    this._setupEnvironment();
    this._setupLights();
    this._setupPlancha();
    this._setupEmbers();

    this.burgerRoot = new THREE.Group();
    this.scene.add(this.burgerRoot);
    this.layersRoot = new THREE.Group();
    this.burgerRoot.add(this.layersRoot);
    this.cheesePour = new CheesePour(this.burgerRoot);

    const fill = new THREE.DirectionalLight(0xffe2b8, 0.8);
    fill.position.set(-3, 2, 5);
    this.scene.add(fill);

    this.buildBurger("clasica", true, true);
    this._startLoop();
  }

  _setupEnvironment() {
    // Procedural warm studio reflections using PMREMGenerator
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x160f0b);

    const warmPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(14, 14),
      new THREE.MeshBasicMaterial({ color: 0xffe4c4, side: THREE.DoubleSide })
    );
    warmPanel.position.set(5, 7, 5);
    warmPanel.lookAt(0, 0, 0);
    envScene.add(warmPanel);

    const emberPanel = new THREE.Mesh(
      new THREE.PlaneGeometry(12, 8),
      new THREE.MeshBasicMaterial({ color: 0xff7b29, side: THREE.DoubleSide })
    );
    emberPanel.position.set(-6, 1, -5);
    emberPanel.lookAt(0, 0, 0);
    envScene.add(emberPanel);

    const envRT = pmrem.fromScene(envScene, 0.04);
    this.scene.environment = envRT.texture;
    pmrem.dispose();
  }

  _setupLights() {
    const hemi = new THREE.HemisphereLight(0xfff0dd, 0x2c1810, 0.95);
    this.scene.add(hemi);

    const key = new THREE.DirectionalLight(0xfff2df, 2.6);
    key.shadow.bias = -0.0003;
    key.shadow.normalBias = 0.035;
    key.shadow.radius = 3;
    key.position.set(4.5, 7.5, 5.5);
    key.castShadow = true;
    key.shadow.mapSize.set(1024, 1024);
    key.shadow.bias = -0.0003;
    this.scene.add(key);

    // Warm appetizing rim light
    const rim = new THREE.DirectionalLight(0xff8433, 2.2);
    rim.position.set(-5.5, 3.2, -4.5);
    this.scene.add(rim);

    // Subtle under-glow from the cast-iron plancha
    this.planchaLight = new THREE.PointLight(0xff5e1a, 0, 9, 1.8);
    this.planchaLight.position.set(0, -1.6, 0.5);
    this.scene.add(this.planchaLight);
  }

  _setupPlancha() {
    const geo = new THREE.CylinderGeometry(2.15, 2.25, 0.18, 64);
    const mat = new THREE.MeshStandardMaterial({
      map: this.texPlancha,
      roughness: 0.72,
      metalness: 0.48,
      transparent: true,
      opacity: 0,
    });
    this.planchaMesh = new THREE.Mesh(geo, mat);
    this.planchaMesh.position.set(0, -1.42, 0);
    this.planchaMesh.receiveShadow = true;
    this.scene.add(this.planchaMesh);
  }

  _setupEmbers() {
    const count = 48;
    const positions = new Float32Array(count * 3);
    this.emberSpeeds = new Float32Array(count);
    for (let i = 0; i < count; i++) {
      const a = Math.random() * Math.PI * 2;
      const r = 0.6 + Math.random() * 2.6;
      positions[i * 3] = Math.cos(a) * r;
      positions[i * 3 + 1] = -1.6 + Math.random() * 3.8;
      positions[i * 3 + 2] = Math.sin(a) * r;
      this.emberSpeeds[i] = 0.35 + Math.random() * 0.75;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    const mat = new THREE.PointsMaterial({
      map: this.texEmber,
      size: 0.22,
      transparent: true,
      opacity: 0.55,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    this.embers = new THREE.Points(geo, mat);
    this.scene.add(this.embers);
  }

  // --- Procedural Gourmet Ingredient Builders ---

  _makeBottomBun() {
    const g = new THREE.CylinderGeometry(1.56, 1.44, 0.46, 48, 6);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      if (y < -0.1) {
        const shrink = 1 - ((-0.1 - y) / 0.2) * 0.08;
        pos.setX(i, x * shrink);
        pos.setZ(i, z * shrink);
      }
    }
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      map: this.texBrioche.map,
      bumpMap: this.texBrioche.bumpMap,
      bumpScale: 0.025,
      roughness: 0.52,
      metalness: 0.02,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, height: 0.44 };
  }

  _makeTopBun() {
    const group = new THREE.Group();
    const domeGeo = new THREE.SphereGeometry(1.6, 48, 28, 0, Math.PI * 2, 0, Math.PI * 0.54);
    domeGeo.scale(1, 0.66, 1);
    const domeMat = new THREE.MeshStandardMaterial({
      map: this.texBrioche.map,
      bumpMap: this.texBrioche.bumpMap,
      bumpScale: 0.022,
      roughness: 0.28, // Butter-glazed sheen
      metalness: 0.04,
      clearcoat: 0.3,
    });
    const dome = new THREE.Mesh(domeGeo, domeMat);
    dome.castShadow = true;
    dome.receiveShadow = true;
    group.add(dome);

    // Bottom cap of top bun
    const cap = new THREE.Mesh(
      new THREE.CircleGeometry(1.56, 36),
      new THREE.MeshStandardMaterial({ color: 0xe6c38d, roughness: 0.85 })
    );
    cap.rotation.x = Math.PI / 2;
    cap.position.y = -0.02;
    group.add(cap);

    // 68 toasted sesame seeds placed organically on crown
    const seedGeo = new THREE.SphereGeometry(0.055, 10, 8);
    seedGeo.scale(1.55, 0.55, 0.85);
    const seedMat = new THREE.MeshStandardMaterial({
      color: 0xf4dfb4,
      roughness: 0.48,
      metalness: 0.02,
    });
    const seeds = new THREE.InstancedMesh(seedGeo, seedMat, 68);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < 68; i++) {
      // Golden angle distribution on top 65% of dome
      const t = (i + 0.5) / 68;
      const phi = Math.acos(1 - t * 0.58);
      const theta = i * 2.3999632;
      const r = 1.605;
      const x = r * Math.sin(phi) * Math.cos(theta);
      const y = r * Math.cos(phi) * 0.66;
      const z = r * Math.sin(phi) * Math.sin(theta);
      dummy.position.set(x, y, z);
      dummy.lookAt(x * 2, y * 3, z * 2);
      dummy.rotateZ(i * 1.1);
      dummy.updateMatrix();
      seeds.setMatrixAt(i, dummy.matrix);
    }
    group.add(seeds);

    return { mesh: group, height: 0.62 };
  }

  _makePatty(isVeggie = false) {
    // Organic smash patty with irregular crispy lacy rim
    const g = new THREE.CylinderGeometry(1.66, 1.68, 0.34, 64, 6);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const ang = Math.atan2(z, x);
      const rad = Math.hypot(x, z);
      if (rad > 0.2) {
        const edgeNoise =
          Math.sin(ang * 7) * 0.025 +
          Math.cos(ang * 13 + 1.2) * 0.017 +
          Math.sin(ang * 23 + y * 5) * 0.010;
        const scale = 1 + edgeNoise * (rad / 1.68);
        pos.setX(i, x * scale);
        pos.setZ(i, z * scale);
      }
      const bumpY = Math.sin(x * 4.5) * Math.cos(z * 4.5) * 0.028;
      pos.setY(i, y + bumpY);
    }
    g.computeVertexNormals();

    const tex = isVeggie ? this.texVeggie : this.texPatty;
    const mat = new THREE.MeshStandardMaterial({
      map: tex.map,
      bumpMap: tex.bumpMap,
      bumpScale: 0.065,
      roughness: isVeggie ? 0.72 : 0.48,
      metalness: 0.05,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, height: 0.32 };
  }

  _makeCheese(rotOffset = 0) {
    // Subdivided square slice with corners melted & draped downward
    const g = new THREE.BoxGeometry(2.40, 0.075, 2.40, 24, 2, 24);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const y = pos.getY(i);
      const z = pos.getZ(i);
      const dist = Math.hypot(x, z);
      let droop = 0;
      if (dist > 1.22) {
        const over = dist - 1.22;
        droop = -Math.pow(over, 1.85) * 0.48;
      }
      const wave = Math.sin(x * 2.5 + z * 2.1) * 0.015;
      pos.setY(i, y + droop + wave);
    }
    g.computeVertexNormals();

    const mat = new THREE.MeshStandardMaterial({
      color: 0xf4a518,
      emissive: 0x3b1800,
      emissiveIntensity: 0.22,
      roughness: 0.24,
      metalness: 0.03,
    });
    const mesh = new THREE.Mesh(g, mat);
    mesh.rotation.y = Math.PI * 0.22 + rotOffset;
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    return { mesh, height: 0.09 };
  }

  _makeLettuce() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x5fb632,
      roughness: 0.56,
      metalness: 0.01,
      side: THREE.DoubleSide,
    });
    // 5 ruffled overlapping lettuce leaves
    for (let l = 0; l < 5; l++) {
      const g = new THREE.RingGeometry(0.3, 1.72, 36, 4, (l / 5) * Math.PI * 2, Math.PI * 0.55);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const rad = Math.hypot(x, y);
        const ang = Math.atan2(y, x);
        const ruffle = Math.sin(ang * 14 + l * 2) * 0.14 * (rad / 1.7);
        pos.setZ(i, ruffle);
      }
      g.computeVertexNormals();
      const leaf = new THREE.Mesh(g, mat);
      leaf.rotation.x = -Math.PI / 2;
      leaf.position.y = (l % 2) * 0.03;
      leaf.castShadow = true;
      group.add(leaf);
    }
    return { mesh: group, height: 0.14 };
  }

  _makeTomato() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: this.texTomato,
      roughness: 0.22,
      metalness: 0.02,
    });
    const positions = [
      [-0.48, 0, -0.22],
      [0.48, 0.04, 0.24],
    ];
    for (const [x, y, z] of positions) {
      const slice = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.11, 32), mat);
      slice.position.set(x, y, z);
      slice.castShadow = true;
      group.add(slice);
    }
    return { mesh: group, height: 0.14 };
  }

  _makePickles() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0x457426,
      roughness: 0.35,
    });
    const innerMat = new THREE.MeshStandardMaterial({
      color: 0x8bb050,
      roughness: 0.4,
    });
    const coords = [
      [-0.65, 0.0, 0.45],
      [0.62, 0.02, 0.42],
      [0.05, 0.01, -0.68],
      [-0.55, 0.02, -0.45],
      [0.58, 0.0, -0.45],
    ];
    for (const [x, y, z] of coords) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.36, 0.08, 18), mat);
      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.085, 16), innerMat);
      p.add(core);
      p.position.set(x, y, z);
      p.rotation.z = (Math.random() - 0.5) * 0.12;
      group.add(p);
    }
    return { mesh: group, height: 0.1 };
  }

  _makeBacon() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      map: this.texBacon,
      roughness: 0.32,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
    for (let s = 0; s < 3; s++) {
      const g = new THREE.BoxGeometry(2.6, 0.06, 0.62, 22, 1, 4);
      const pos = g.attributes.position;
      for (let i = 0; i < pos.count; i++) {
        const x = pos.getX(i);
        const y = pos.getY(i);
        const z = pos.getZ(i);
        pos.setY(i, y + Math.sin(x * 3.8 + s * 1.4) * 0.09 + Math.cos(z * 4) * 0.02);
      }
      g.computeVertexNormals();
      const strip = new THREE.Mesh(g, mat);
      strip.position.set((s - 1) * 0.12, s * 0.045, (s - 1) * 0.42);
      strip.rotation.y = (s - 1) * 0.42 + 0.2;
      strip.castShadow = true;
      group.add(strip);
    }
    return { mesh: group, height: 0.18 };
  }

  _makeOnionRings() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({
      color: 0xc27428,
      roughness: 0.68,
      bumpMap: this.texBrioche.bumpMap,
      bumpScale: 0.05,
    });
    const specs = [
      [-0.45, 0, 0.35, 0.62],
      [0.48, 0.04, -0.25, 0.68],
      [-0.08, 0.08, -0.45, 0.56],
    ];
    for (const [x, y, z, r] of specs) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(r, 0.14, 14, 28), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y, z);
      ring.castShadow = true;
      group.add(ring);
    }
    return { mesh: group, height: 0.22 };
  }

  _makeJalapenos() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x3b7d1e, roughness: 0.32 });
    const coords = [
      [-0.6, 0, 0.45],
      [0.55, 0.02, 0.5],
      [0.12, 0.01, -0.58],
      [-0.58, 0.02, -0.35],
    ];
    for (const [x, y, z] of coords) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.07, 10, 20), mat);
      ring.rotation.x = Math.PI / 2;
      ring.position.set(x, y, z);
      group.add(ring);
    }
    return { mesh: group, height: 0.1 };
  }

  _makeAvocado() {
    const group = new THREE.Group();
    const mat = new THREE.MeshStandardMaterial({ color: 0x9fc24d, roughness: 0.42 });
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + 0.3;
      const g = new THREE.CylinderGeometry(0.58, 0.62, 0.12, 18, 1, false, 0, Math.PI * 0.85);
      const wedge = new THREE.Mesh(g, mat);
      wedge.position.set(Math.cos(a) * 0.55, i * 0.015, Math.sin(a) * 0.55);
      wedge.rotation.y = -a;
      group.add(wedge);
    }
    return { mesh: group, height: 0.14 };
  }

  _makeSauce(colorHex) {
    const g = new THREE.CylinderGeometry(1.42, 1.48, 0.06, 36);
    const pos = g.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i);
      const z = pos.getZ(i);
      const a = Math.atan2(z, x);
      const s = 1 + Math.sin(a * 5) * 0.045 + Math.cos(a * 8) * 0.025;
      pos.setX(i, x * s);
      pos.setZ(i, z * s);
    }
    g.computeVertexNormals();
    const mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: 0.14,
      metalness: 0.05,
    });
    const mesh = new THREE.Mesh(g, mat);
    return { mesh, height: 0.06 };
  }

  _createLayer(type) {
    switch (type) {
      case "bottomBun": return this._makeBottomBun();
      case "topBun": return this._makeTopBun();
      case "patty1": return this._makePatty(false);
      case "patty2": return this._makePatty(false);
      case "pattyVeggie": return this._makePatty(true);
      case "cheese1": return this._makeCheese(0);
      case "cheese2": return this._makeCheese(0.75);
      case "lettuce": return this._makeLettuce();
      case "tomato": return this._makeTomato();
      case "pickles": return this._makePickles();
      case "bacon": return this._makeBacon();
      case "onionRings": return this._makeOnionRings();
      case "jalapenos": return this._makeJalapenos();
      case "avocado": return this._makeAvocado();
      case "sauceBrava": return this._makeSauce(0xd95626);
      case "sauceBbq": return this._makeSauce(0x3a140c);
      case "sauceBbqTop": return this._makeSauce(0x45170d);
      default: return this._makePatty(false);
    }
  }

  _setLayerOpacity(layer, alpha) {
    alpha = Math.max(0, Math.min(1, alpha));
    layer.alpha = alpha;
    layer.mesh.visible = alpha > 0.002;
    if (layer.lastAlpha === alpha) return;
    layer.lastAlpha = alpha;
    for (const mat of layer.materials) {
      const transparent = alpha < 1;
      if (mat.transparent !== transparent) {
        mat.transparent = transparent;
        mat.needsUpdate = true;
      }
      mat.opacity = alpha;
      // Keep depth testing consistent throughout the fade.
      mat.depthWrite = true;
    }
  }

  _measureLayer(mesh) {
    mesh.updateMatrixWorld(true);
    const inverse = new THREE.Matrix4();
    if (mesh.parent) {
      mesh.parent.updateMatrixWorld(true);
      inverse.copy(mesh.parent.matrixWorld).invert();
    }
    const box = new THREE.Box3();
    const v = new THREE.Vector3();
    const instance = new THREE.Matrix4();
    mesh.traverse((o) => {
      if (!o.isMesh) return;
      const positions = o.geometry.attributes.position;
      const count = o.isInstancedMesh ? o.count : 1;
      for (let j = 0; j < count; j++) {
        if (o.isInstancedMesh) o.getMatrixAt(j, instance);
        for (let i = 0; i < positions.count; i++) {
          v.fromBufferAttribute(positions, i);
          if (o.isInstancedMesh) v.applyMatrix4(instance);
          v.applyMatrix4(o.matrixWorld).applyMatrix4(inverse);
          v.sub(mesh.position);
          box.expandByPoint(v);
        }
      }
    });
    return box;
  }

  _disposeLayer(layer) {
    layer.mesh.removeFromParent();
    layer.mesh.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      if (o.isInstancedMesh) o.dispose();
    });
    for (const m of layer.materials) m.dispose();
  }

  buildBurger(recipeId, animateDrop = true, initial = false) {
    const recipe = BURGER_RECIPES[recipeId] || BURGER_RECIPES.clasica;
    this.currentRecipeId = recipe.id;
    const animate = animateDrop && !this.reducedMotion;

    for (const old of this.layerItems) {
      if (animate) {
        old.exitTime = 0;
        old.exitAlpha = old.alpha ?? 1;
        old.exitY = old.mesh.position.y;
        this.outgoing.push(old);
      } else {
        this._disposeLayer(old);
      }
    }
    this.layerItems = [];

    const built = recipe.layers.map((type) => ({ ...this._createLayer(type), type }));
    // Flatten only the overlapping fillings, then stack using their actual bounds.
    const maxHeights = {
      lettuce: 0.12, cheese1: 0.12, cheese2: 0.12,
      patty1: 0.36, patty2: 0.36, pattyVeggie: 0.36,
      tomato: 0.13, pickles: 0.10, bacon: 0.14,
      onionRings: 0.23, jalapenos: 0.12, avocado: 0.12,
    };
    const gap = 0.012;
    let totalH = 0;
    built.forEach((item, idx) => {
      let box = this._measureLayer(item.mesh);
      const extent = box.max.y - box.min.y;
      const limit = maxHeights[item.type];
      if (limit && extent > limit) {
        item.mesh.scale.y = limit / extent;
        box.min.y *= item.mesh.scale.y;
        box.max.y *= item.mesh.scale.y;
      }
      item.minY = box.min.y;
      item.maxY = box.max.y;
      item.height = box.max.y - box.min.y;
      totalH += item.height + (idx > 0 ? gap : 0);
    });
    let cursorY = -totalH * 0.5;
    let firstPatty = built.findIndex((item) => item.type === "patty1" || item.type === "pattyVeggie");

    built.forEach((item, idx) => {
      const baseY = cursorY - item.minY;
      cursorY += item.height + gap;
      const explodeOffset = (idx - (built.length - 1) * 0.5) * 0.29;
      const materials = new Set();
      item.mesh.traverse((o) => {
        if (o.material) {
          for (const m of Array.isArray(o.material) ? o.material : [o.material]) materials.add(m);
        }
      });

      let delay = 0;
      let duration = 0.8;
      let startDrop = 0;
      let fadeIn = false;
      if (animate && initial) {
        // Start with the complete burger in view; the bun settles very gently.
        if (idx === built.length - 1) {
          startDrop = 0.12;
          delay = 0.05;
          duration = 0.9;
        }
      } else if (animate) {
        fadeIn = true;
        startDrop = idx === 0 ? 0.08 : 0.58 + idx * 0.045;
        delay = 0.32 + idx * 0.13;
        duration = idx === 0 ? 0.34 : 0.48;
      }

      const layer = {
        mesh: item.mesh,
        type: item.type,
        baseY,
        explodeOffset,
        dropOffset: startDrop,
        startDrop,
        delay,
        duration,
        elapsed: 0,
        fadeIn,
        abovePatty: idx > firstPatty,
        minY: item.minY,
        maxY: item.maxY,
        materials: [...materials],
        alpha: 1,
      };
      if (idx === firstPatty) this.pattyTop = baseY + 0.17;
      layer.mesh.position.y = baseY + startDrop;
      this.layersRoot.add(item.mesh);
      this.layerItems.push(layer);
      this._setLayerOpacity(layer, fadeIn ? 0 : 1);
    });

    const top = this.layerItems[this.layerItems.length - 1];
    const bottomLayer = this.layerItems[0];
    if (this.cheesePour && top && bottomLayer) {
      this.cheesePour.setBurger(top.baseY, bottomLayer.baseY + bottomLayer.minY);
    }
  }

  // Interactive drag handlers
  onPointerDown(x, y) {
    this.drag.active = true;
    this.drag.lastX = x;
    this.drag.lastY = y;
  }

  onPointerMove(x, y) {
    if (!this.drag.active) return;
    const dx = x - this.drag.lastX;
    const dy = y - this.drag.lastY;
    this.drag.lastX = x;
    this.drag.lastY = y;
    this.drag.velY = dx * 0.0085;
    this.drag.velX = dy * 0.0055;
    this.drag.offsetY += this.drag.velY;
    this.drag.offsetX = Math.max(-0.45, Math.min(0.55, this.drag.offsetX + this.drag.velX));
  }

  onPointerUp() {
    this.drag.active = false;
  }

  resize() {
    this.width = window.innerWidth;
    this.height = window.innerHeight;
    this.isMobile = this.width <= 900;
    this.camera.aspect = this.width / this.height;
    this.camera.position.y = this.isMobile ? 1.85 : 1.75;
    this.camera.position.z = this.isMobile ? 13.8 : 10.6;
    this.camera.lookAt(0, 0, 0);
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(this.width, this.height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, this.isMobile ? 1.5 : 2));
  }

  beginCapture() {
    this.manual = true;
    cancelAnimationFrame(this.rafId);
  }

  resetTime() {
    this.time = 0;
    this.renderState = { ...this.state };
  }

  _startLoop() {
    const tick = () => {
      if (this.manual) return;
      this.rafId = requestAnimationFrame(tick);
      const elapsed = this.clock.getDelta();
      if (!document.hidden) this.advance(Math.min(elapsed, 1));
    };
    tick();
  }

  advance(dt, snap = false) {
    this.time += dt;
    const t = this.time;
    const s = this.renderState;

    // Critically damped-style first-order easing, independent of frame rate.
    const follow = snap || this.reducedMotion ? 1 : 1 - Math.exp(-dt / 0.085);
    for (const key of Object.keys(this.state)) {
      s[key] += (this.state[key] - s[key]) * follow;
    }

    if (!this.drag.active) {
      const frame = dt * 60;
      this.drag.offsetY += this.drag.velY * frame;
      this.drag.velY *= Math.pow(0.88, frame);
      this.drag.velX *= Math.pow(0.88, frame);
    }

    const aspect = this.width / this.height;
    const fit = this.isMobile ? 1 : Math.min(1, Math.max(0.64, aspect / 1.6));
    const scale = s.groupScale * fit;
    const idle = this.reducedMotion ? 0 : Math.sin(t * 0.55) * 0.085;

    this.burgerRoot.position.set(0, 0, 0);
    this.burgerRoot.scale.setScalar(scale);
    this.burgerRoot.rotation.set(
      s.rotX + this.drag.offsetX,
      s.rotY + idle + this.drag.offsetY,
      0
    );

    const distance = this.isMobile ? 13.8 : 10.6;
    this.camera.position.set(
      Math.sin(s.orbit) * distance,
      this.isMobile ? 1.85 : 1.75 + 0.35 * s.open,
      Math.cos(s.orbit) * distance
    );
    this.camera.lookAt(0, 0, 0);
    this.camera.setViewOffset(
      this.width, this.height,
      (0.5 - s.screenX) * this.width,
      (0.5 - s.screenY) * this.height,
      this.width, this.height
    );

    for (let i = this.outgoing.length - 1; i >= 0; i--) {
      const old = this.outgoing[i];
      old.exitTime += dt;
      const p = Math.min(1, old.exitTime / 0.30);
      const e = smooth(0, 1, p);
      old.mesh.position.y = old.exitY + 0.16 * e;
      this._setLayerOpacity(old, old.exitAlpha * (1 - e));
      if (p >= 1) {
        this._disposeLayer(old);
        this.outgoing.splice(i, 1);
      }
    }

    for (const layer of this.layerItems) {
      layer.elapsed += dt;
      const p = Math.min(1, Math.max(0, (layer.elapsed - layer.delay) / layer.duration));
      // Gentle acceleration followed by a soft landing, without overshoot.
      const eased = p * p * p * (p * (p * 6 - 15) + 10);
      layer.dropOffset = layer.startDrop * (1 - eased);
      if (p >= 1) layer.dropOffset = 0;

      const opened = layer.abovePatty ? s.open : 0;
      layer.mesh.position.y = layer.baseY + layer.explodeOffset * s.explode + layer.dropOffset + opened * 1.15;
      layer.mesh.position.x = 0;
      layer.mesh.position.z = -opened * 1.3;

      // Finish fading in while the ingredient is still above the stack.
      const appear = layer.fadeIn ? smooth(0, 0.18, p) : 1;
      const cover = layer.abovePatty ? 1 - smooth(0.25, 0.88, s.open) : 1;
      this._setLayerOpacity(layer, p >= 1 && cover >= 1 ? 1 : appear * cover);
    }

    this.cheesePour.update(s, t, this.cheesePour.bunTop ?? this.pattyTop, this.isMobile);

    // The griddle follows the lower bun and shares the burger's scale.
    const bottom = this.layerItems.length ? this.layerItems[0].baseY - 0.22 : -0.96;
    this.planchaMesh.position.set(0, (bottom - 0.12) * scale, 0);
    this.planchaMesh.scale.setScalar(scale);
    this.planchaMesh.material.opacity = s.planchaOpacity;
    this.planchaMesh.visible = s.planchaOpacity > 0.01;
    this.planchaLight.position.set(0, -1.05 * scale, 1.2);
    this.planchaLight.intensity = s.planchaOpacity * 2.2;

    const posAttr = this.embers.geometry.attributes.position;
    for (let i = 0; i < posAttr.count; i++) {
      let y = posAttr.getY(i) + this.emberSpeeds[i] * dt * (this.reducedMotion ? 0 : 0.45);
      if (y > 2.4) y = -1.7;
      posAttr.setY(i, y);
    }
    posAttr.needsUpdate = true;
    this.embers.material.opacity = s.emberIntensity * 0.65;

    this.renderer.render(this.scene, this.camera);
  }
}
