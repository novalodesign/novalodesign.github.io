import * as THREE from "https://esm.sh/three@0.170.0";
import { GLTFLoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/GLTFLoader.js";
import { RGBELoader } from "https://esm.sh/three@0.170.0/examples/jsm/loaders/RGBELoader.js";

export const TREATMENTS = {
  lavado: {
    id: "lavado",
    tag: "01 · DETALLADO EXTERIOR",
    title: "LAVADO Y SECADO A MANO",
    desc: "Lavado exterior hasta el más mínimo detalle, limpieza de llantas, pasos de rueda y secado a mano.",
    roughness: 0.24,
    clearcoat: 0.65,
    foam: 1.0,
    beads: 0.15,
    sweep: 0.0,
    cabinGlow: 0.0,
    camYaw: -0.58,
    camPitch: 0.24,
    camDist: 5.5,
  },
  pulido: {
    id: "pulido",
    tag: "02 · PULIDO DE CORRECCIÓN",
    title: "ADIÓS A SWIRLS Y MARCAS",
    desc: "Pulido en varios pasos para eliminar swirls, marcas de cal, resinas, pulverizados y arañazos superficiales.",
    roughness: 0.06,
    clearcoat: 1.0,
    foam: 0.0,
    beads: 0.0,
    sweep: 1.0,
    cabinGlow: 0.0,
    camYaw: 0.42,
    camPitch: 0.34,
    camDist: 4.9,
  },
  ceramico: {
    id: "ceramico",
    tag: "03 · TRATAMIENTO CERÁMICO",
    title: "ANCLAJE Y PROTECCIÓN",
    desc: "Con pulido previo para promover un correcto anclaje, creando una capa hidrofóbica duradera.",
    roughness: 0.04,
    clearcoat: 1.0,
    foam: 0.0,
    beads: 1.0,
    sweep: 0.2,
    cabinGlow: 0.0,
    camYaw: -2.42,
    camPitch: 0.28,
    camDist: 5.2,
  },
  interior: {
    id: "interior",
    tag: "04 · DETALLADO COMPLETO",
    title: "INTERIOR, CERA Y LUNAS",
    desc: "Limpieza interior de cuero, tapicería y moqueta, más encerado de pintura y llantas y sellado de lunas.",
    roughness: 0.12,
    clearcoat: 0.85,
    foam: 0.0,
    beads: 0.0,
    sweep: 0.0,
    cabinGlow: 1.0,
    camYaw: 1.18,
    camPitch: 0.44,
    camDist: 4.7,
  },
};


export class CarDetailingScene {
  constructor(canvas, opts = {}) {
    this.canvas = canvas;
    this.opts = {
      bgHex: opts.bgHex ?? 0x070e18,
      paintHex: opts.paintHex ?? 0xb81d24,
      paintTint: opts.paintTint ?? 0xffffff,
      lightHex: opts.lightHex ?? 0xd8e8f8,
      warmHex: opts.warmHex ?? 0xffd7b0,
      modelUrl: opts.modelUrl ?? "./models/car.glb",
      hdrUrl: opts.hdrUrl ?? "./models/studio.hdr",
      ...opts,
    };

    this.state = {
      camYaw: -0.62,
      camPitch: 0.24,
      camDist: 5.7,
      carX: 0.85,
      carY: 0.0,
      carYaw: 0.0,
      roughness: 0.36,
      clearcoat: 0.55,
      foam: 0.0,
      beads: 0.0,
      sweep: 0.0,
      cabinGlow: 0.0,
      wheelSpin: 0.0,
    };
    this.target = { ...this.state };
    this.interactive = false;
    this.dragYaw = 0;
    this.dragPitch = 0;
    this.activeTreatment = "pulido";
    this.clock = new THREE.Clock();
    this.paintMats = [];
    this.ready = false;

    this._initRenderer();
    this._initLights();
    this._buildStudio();
    this.carRoot = new THREE.Group();
    this.scene.add(this.carRoot);
    this._buildFoamParticles();
    this._buildWaterBeads();
    this._initDrag();
    this._resize();
    window.addEventListener("resize", () => this._resize());
    this._loadAssets();
    this._animate();
  }

  _initRenderer() {
    const mobile = window.innerWidth < 860 || window.matchMedia("(pointer: coarse)").matches;
    this.renderer = new THREE.WebGLRenderer({
      canvas: this.canvas,
      antialias: !mobile,
      alpha: true,
      powerPreference: "high-performance",
    });
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, mobile ? 1.25 : 1.75));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.05;
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(this.opts.bgHex, 0.035);

    this.camera = new THREE.PerspectiveCamera(32, 1, 0.1, 80);
    this.camera.position.set(3.5, 1.5, 4.5);
  }

  _initLights() {
    this.scene.add(new THREE.AmbientLight(this.opts.lightHex, 0.18));

    const key = new THREE.DirectionalLight(0xffffff, 1.55);
    key.position.set(4.2, 7.2, 3.6);
    key.castShadow = true;
    key.shadow.mapSize.set(window.innerWidth < 860 ? 1024 : 2048, window.innerWidth < 860 ? 1024 : 2048);
    key.shadow.camera.near = 1;
    key.shadow.camera.far = 24;
    const d = 6;
    key.shadow.camera.left = -d;
    key.shadow.camera.right = d;
    key.shadow.camera.top = d;
    key.shadow.camera.bottom = -d;
    key.shadow.bias = -0.0004;
    key.shadow.radius = 4;
    this.scene.add(key);

    const rim = new THREE.DirectionalLight(this.opts.lightHex, 1.15);
    rim.position.set(-5.2, 3.4, -4.2);
    this.scene.add(rim);

    const fill = new THREE.DirectionalLight(this.opts.warmHex, 0.35);
    fill.position.set(2.5, 1.6, 5.5);
    this.scene.add(fill);

    this.sweepLight = new THREE.PointLight(0xffffff, 0, 8, 1.5);
    this.sweepLight.position.set(0, 2.4, 0);
    this.scene.add(this.sweepLight);

    this.cabinLight = new THREE.PointLight(this.opts.warmHex, 0, 3.4, 2);
    this.cabinLight.position.set(0, 0.85, 0);
    this.carRoot = this.carRoot || new THREE.Group();
  }

  _buildStudio() {
    const floor = new THREE.Mesh(
      new THREE.CircleGeometry(16, 72),
      new THREE.MeshStandardMaterial({
        color: this.opts.bgHex,
        roughness: 0.42,
        metalness: 0.22,
      })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = true;
    this.scene.add(floor);

    // soft contact shadow
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 256;
    const g = c.getContext("2d");
    const grd = g.createRadialGradient(128, 128, 18, 128, 128, 124);
    grd.addColorStop(0, "rgba(0,0,0,0.62)");
    grd.addColorStop(0.45, "rgba(0,0,0,0.28)");
    grd.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = grd;
    g.fillRect(0, 0, 256, 256);
    const tex = new THREE.CanvasTexture(c);
    this.contact = new THREE.Mesh(
      new THREE.PlaneGeometry(5.6, 2.7),
      new THREE.MeshBasicMaterial({ map: tex, transparent: true, depthWrite: false })
    );
    this.contact.rotation.x = -Math.PI / 2;
    this.contact.position.y = 0.012;
    this.scene.add(this.contact);
  }

  async _loadAssets() {
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    pmrem.compileEquirectangularShader();
    try {
      const hdr = await new RGBELoader().loadAsync(this.opts.hdrUrl);
      hdr.mapping = THREE.EquirectangularReflectionMapping;
      const env = pmrem.fromEquirectangular(hdr).texture;
      this.scene.environment = env;
      hdr.dispose();
    } catch (err) {
      console.warn("HDR no disponible", err);
    }
    pmrem.dispose();

    const gltf = await new GLTFLoader().loadAsync(this.opts.modelUrl);
    const model = gltf.scene;

    const box = new THREE.Box3().setFromObject(model);
    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const length = Math.max(size.x, size.z);
    const scale = 4.35 / length;
    model.position.sub(center);
    model.scale.setScalar(scale);
    // length is along Z in the source model; rotate so the nose points to -X like the previous scene
    model.rotation.y = Math.PI / 2;

    const wrapper = new THREE.Group();
    wrapper.add(model);
    wrapper.updateMatrixWorld(true);
    const box2 = new THREE.Box3().setFromObject(wrapper);
    const c2 = box2.getCenter(new THREE.Vector3());
    wrapper.position.x -= c2.x;
    wrapper.position.z -= c2.z;
    wrapper.position.y -= box2.min.y;
    const box3 = new THREE.Box3().setFromObject(wrapper);
    this.carBounds = { min: box3.min.clone(), max: box3.max.clone() };
    this._placeBeadsOnBody();
    this.carRoot.add(wrapper);
    this.carRoot.add(this.cabinLight);
    this.model = wrapper;

    model.traverse((obj) => {
      if (!obj.isMesh) return;
      obj.castShadow = true;
      obj.receiveShadow = true;
      const name = (obj.material && obj.material.name) || "";
      const src = obj.material;
      if (true) {
        const mat = new THREE.MeshPhysicalMaterial({
          map: src.map || null,
          normalMap: src.normalMap || null,
          roughnessMap: src.roughnessMap || null,
          metalnessMap: src.metalnessMap || null,
          color: 0xffffff,
          metalness: 0.35,
          roughness: 1.0,
          clearcoat: 0.85,
          clearcoatRoughness: 0.06,
          envMapIntensity: 1.25,
        });
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        if (mat.normalMap) mat.normalScale.set(0.55, 0.55);
        obj.material = mat;
        this.paintMats.push(mat);
      } else if (name === "body") {
        const mat = new THREE.MeshPhysicalMaterial({
          map: src.map || null,
          normalMap: src.normalMap || null,
          roughnessMap: src.roughnessMap || null,
          metalnessMap: src.metalnessMap || null,
          color: this.opts.paintTint,
          metalness: 0.72,
          roughness: this.state.roughness,
          clearcoat: this.state.clearcoat,
          clearcoatRoughness: 0.035,
          envMapIntensity: 1.35,
        });
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        obj.material = mat;
        this.paintMats.push(mat);
      } else if (name === "glass") {
        obj.material = new THREE.MeshPhysicalMaterial({
          color: 0x0c1218,
          metalness: 0.0,
          roughness: 0.04,
          transmission: 0.72,
          thickness: 0.35,
          ior: 1.45,
          transparent: true,
          opacity: 1,
          envMapIntensity: 1.6,
          clearcoat: 1,
          clearcoatRoughness: 0.02,
        });
        obj.castShadow = false;
      } else {
        const mat = src.clone();
        mat.envMapIntensity = 1.05;
        if (mat.map) mat.map.colorSpace = THREE.SRGBColorSpace;
        obj.material = mat;
      }
    });

    this.ready = true;
    this.canvas.dataset.modelReady = "1";
  }

  _buildFoamParticles() {
    const count = 280;
    const positions = new Float32Array(count * 3);
    this.foamMeta = [];
    for (let i = 0; i < count; i++) {
      const x = (Math.random() - 0.5) * 4.5;
      const y = 0.35 + Math.random() * 2.1;
      const z = (Math.random() - 0.5) * 2.15;
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      this.foamMeta.push({ speed: 0.55 + Math.random() * 0.85, baseX: x, baseZ: z });
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));

    const foamCanvas = document.createElement("canvas");
    foamCanvas.width = 64;
    foamCanvas.height = 64;
    const fctx = foamCanvas.getContext("2d");
    const grd = fctx.createRadialGradient(32, 32, 2, 32, 32, 30);
    grd.addColorStop(0, "rgba(255,255,255,0.95)");
    grd.addColorStop(0.45, "rgba(244,248,252,0.72)");
    grd.addColorStop(1, "rgba(244,248,252,0)");
    fctx.fillStyle = grd;
    fctx.fillRect(0, 0, 64, 64);
    const foamSprite = new THREE.CanvasTexture(foamCanvas);
    this.foamMat = new THREE.PointsMaterial({
      map: foamSprite,
      color: 0xf4f7fb,
      size: 0.07,
      transparent: true,
      opacity: 0,
      depthWrite: false,
    });
    this.foamPoints = new THREE.Points(geo, this.foamMat);
    this.carRoot.add(this.foamPoints);
  }

  _buildWaterBeads() {
    const count = 110;
    const beadGeo = new THREE.SphereGeometry(0.048, 12, 12);
    this.beadMat = new THREE.MeshPhysicalMaterial({
      color: 0xeaf4ff,
      metalness: 0.05,
      roughness: 0.02,
      transmission: 0.55,
      transparent: true,
      opacity: 0,
      clearcoat: 1,
    });
    this.beadsMesh = new THREE.InstancedMesh(beadGeo, this.beadMat, count);
    this.beadSeeds = [];
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const onHood = i < 64;
      const x = onHood ? -1.85 + Math.random() * 1.25 : -0.25 + Math.random() * 1.15;
      const y = onHood ? 0.78 + Math.random() * 0.08 : 1.18 + Math.random() * 0.04;
      const z = (Math.random() - 0.5) * (onHood ? 1.35 : 1.05);
      const scale = 0.7 + Math.random() * 0.7;
      this.beadSeeds.push({ x, y, z, scale, phase: Math.random() * Math.PI * 2 });
      dummy.position.set(x, y, z);
      dummy.scale.set(scale, scale * 0.55, scale);
      dummy.updateMatrix();
      this.beadsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.carRoot.add(this.beadsMesh);
  }

  _placeBeadsOnBody() {
    if (!this.carBounds || !this.beadSeeds) return;
    const min = this.carBounds.min;
    const max = this.carBounds.max;
    const len = max.x - min.x;
    const width = max.z - min.z;
    const height = max.y - min.y;
    const dummy = new THREE.Object3D();
    for (let i = 0; i < this.beadSeeds.length; i++) {
      const onHood = i < 64;
      const x = onHood
        ? min.x + len * (0.12 + Math.random() * 0.22)
        : min.x + len * (0.42 + Math.random() * 0.22);
      const y = onHood ? min.y + height * 0.66 : max.y + 0.012;
      const z = (Math.random() - 0.5) * width * (onHood ? 0.62 : 0.48);
      const scale = 0.7 + Math.random() * 0.7;
      this.beadSeeds[i] = { x, y, z, scale, phase: Math.random() * Math.PI * 2 };
      dummy.position.set(x, y, z);
      dummy.scale.set(scale, scale * 0.55, scale);
      dummy.updateMatrix();
      this.beadsMesh.setMatrixAt(i, dummy.matrix);
    }
    this.beadsMesh.instanceMatrix.needsUpdate = true;
  }

  _initDrag() {
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const onDown = (e) => {
      if (!this.interactive) return;
      dragging = true;
      const p = e.touches ? e.touches[0] : e;
      lastX = p.clientX;
      lastY = p.clientY;
    };
    const onMove = (e) => {
      if (!dragging || !this.interactive) return;
      const p = e.touches ? e.touches[0] : e;
      const dx = p.clientX - lastX;
      const dy = p.clientY - lastY;
      lastX = p.clientX;
      lastY = p.clientY;
      this.dragYaw -= dx * 0.009;
      this.dragPitch = Math.max(-0.14, Math.min(0.32, this.dragPitch + dy * 0.005));
    };
    const onUp = () => { dragging = false; };
    this.canvas.addEventListener("pointerdown", onDown);
    window.addEventListener("pointermove", onMove);
    window.addEventListener("pointerup", onUp);
  }

  setTarget(partial) {
    Object.assign(this.target, partial);
  }

  applyTreatment(id) {
    const t = TREATMENTS[id];
    if (!t) return;
    this.activeTreatment = id;
    this.dragYaw = 0;
    this.dragPitch = 0;
    this.setTarget({
      roughness: t.roughness,
      clearcoat: t.clearcoat,
      foam: t.foam,
      beads: t.beads,
      sweep: t.sweep,
      cabinGlow: t.cabinGlow,
      camYaw: t.camYaw,
      camPitch: t.camPitch,
      camDist: t.camDist,
      carX: 0,
      carY: 0,
    });
  }

  _resize() {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h, false);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  _animate() {
    requestAnimationFrame(() => this._animate());
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const t = this.clock.elapsedTime;

    const ease = 1 - Math.exp(-dt * 5.2);
    for (const k of Object.keys(this.state)) {
      this.state[k] += (this.target[k] - this.state[k]) * ease;
    }

    this.carRoot.position.set(this.state.carX, this.state.carY, 0);
    this.carRoot.rotation.y = this.state.carYaw + (this.interactive ? 0 : Math.sin(t * 0.4) * 0.035);
    if (this.contact) {
      this.contact.position.x = this.state.carX;
      this.contact.position.z = 0;
    }

    for (const mat of this.paintMats) {
      mat.roughness = this.state.roughness;
      mat.clearcoat = this.state.clearcoat;
      mat.clearcoatRoughness = 0.03 + (1 - this.state.clearcoat) * 0.08;
    }

    this.foamMat.opacity = this.state.foam * 0.78;
    if (this.state.foam > 0.02) {
      const pos = this.foamPoints.geometry.attributes.position;
      for (let i = 0; i < this.foamMeta.length; i++) {
        let y = pos.getY(i) - dt * this.foamMeta[i].speed * 1.25;
        if (y < 0.05) y = 2.35;
        pos.setY(i, y);
        pos.setX(i, this.foamMeta[i].baseX + Math.sin(t * 2 + i) * 0.035);
      }
      pos.needsUpdate = true;
    }

    this.sweepLight.intensity = this.state.sweep * 4.2;
    this.sweepLight.position.set(Math.sin(t * 1.7) * 2.0, 2.05, Math.cos(t * 1.7) * 0.7);

    this.beadMat.opacity = this.state.beads * 0.9;
    if (this.state.beads > 0.02) {
      const dummy = new THREE.Object3D();
      for (let i = 0; i < this.beadSeeds.length; i++) {
        const b = this.beadSeeds[i];
        const slide = ((t * 0.22 + b.phase) % 1) * 0.12 * this.state.beads;
        dummy.position.set(b.x, b.y - slide * 0.12, b.z + (b.z > 0 ? slide : -slide));
        dummy.scale.set(b.scale, b.scale * 0.52, b.scale);
        dummy.updateMatrix();
        this.beadsMesh.setMatrixAt(i, dummy.matrix);
      }
      this.beadsMesh.instanceMatrix.needsUpdate = true;
    }

    this.cabinLight.intensity = this.state.cabinGlow * 3.6;

    const yaw = this.state.camYaw + (this.interactive ? this.dragYaw : 0);
    const pitch = Math.max(0.08, Math.min(0.72, this.state.camPitch + (this.interactive ? this.dragPitch : 0)));
    const dist = this.state.camDist;
    const cx = this.state.carX;
    this.camera.position.set(
      cx + Math.cos(pitch) * Math.sin(yaw) * dist,
      0.62 + Math.sin(pitch) * dist,
      Math.cos(pitch) * Math.cos(yaw) * dist
    );
    this.camera.lookAt(cx, 0.62, 0);
    this.renderer.render(this.scene, this.camera);
  }
}
