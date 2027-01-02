import * as THREE from "three";

const clamp = (v, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a, b, t) => a + (b - a) * t;
export const smooth = (a, b, v) => {
  const t = clamp((v - a) / (b - a));
  return t * t * (3 - 2 * t);
};

// Dynamic tube with rounded, tapered ends. Coordinates are local to the burger.
class DynamicTube {
  constructor(material, segments = 40, radial = 14) {
    this.segments = segments;
    this.radial = radial;
    this.geometry = new THREE.BufferGeometry();
    this.positions = new Float32Array((segments + 1) * (radial + 1) * 3);
    this.geometry.setAttribute("position", new THREE.BufferAttribute(this.positions, 3).setUsage(THREE.DynamicDrawUsage));
    const indices = [];
    for (let j = 0; j < segments; j++) {
      for (let i = 0; i < radial; i++) {
        const a = j * (radial + 1) + i;
        const b = a + radial + 1;
        indices.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.geometry.setIndex(indices);
    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
    this.mesh.castShadow = true;
    this.curve = new THREE.CubicBezierCurve3(new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3());
    this.p = new THREE.Vector3();
    this.tangent = new THREE.Vector3();
    this.n = new THREE.Vector3();
    this.b = new THREE.Vector3();
  }

  update(points, from, to, radiusAt) {
    const visible = to - from > 0.002;
    this.mesh.visible = visible;
    if (!visible) return;
    const c = this.curve;
    c.v0.copy(points[0]); c.v1.copy(points[1]); c.v2.copy(points[2]); c.v3.copy(points[3]);
    let k = 0;
    for (let j = 0; j <= this.segments; j++) {
      const u = j / this.segments;
      const t = lerp(from, to, u);
      c.getPoint(t, this.p);
      c.getTangent(t, this.tangent).normalize();
      // The stream is mostly vertical, so the forward axis gives a stable frame.
      this.n.set(0, 0, 1).addScaledVector(this.tangent, -this.tangent.z);
      if (this.n.lengthSq() < 0.0001) this.n.set(1, 0, 0);
      this.n.normalize();
      this.b.crossVectors(this.tangent, this.n).normalize();
      const endShape = Math.sqrt(clamp(Math.min(u + 0.04, 1 - u + 0.012) / 0.055));
      const r = radiusAt(t, u) * Math.max(0.08, endShape);
      for (let i = 0; i <= this.radial; i++) {
        const a = (i / this.radial) * Math.PI * 2;
        const x = Math.cos(a) * r;
        const y = Math.sin(a) * r;
        this.positions[k++] = this.p.x + this.n.x * x + this.b.x * y;
        this.positions[k++] = this.p.y + this.n.y * x + this.b.y * y;
        this.positions[k++] = this.p.z + this.n.z * x + this.b.z * y;
      }
    }
    this.geometry.attributes.position.needsUpdate = true;
    this.geometry.computeVertexNormals();
  }
}

const DRIPS = [
  { a: 1.52, w: 0.25, l: 0.64, delay: 0.00 },
  { a: 1.00, w: 0.21, l: 0.39, delay: 0.08 },
  { a: 2.04, w: 0.23, l: 0.51, delay: 0.04 },
  { a: 0.48, w: 0.20, l: 0.80, delay: 0.02 },
  { a: 2.53, w: 0.16, l: 0.48, delay: 0.10 },
  { a: -0.08, w: 0.18, l: 0.60, delay: 0.06 },
  { a: 3.10, w: 0.20, l: 0.76, delay: 0.03 },
  { a: -0.72, w: 0.17, l: 0.50, delay: 0.09 },
  { a: -1.35, w: 0.21, l: 0.82, delay: 0.01 },
  { a: -2.00, w: 0.16, l: 0.57, delay: 0.07 },
  { a: -2.62, w: 0.19, l: 0.68, delay: 0.05 },
];

function angleDiff(a, b) {
  return Math.atan2(Math.sin(a - b), Math.cos(a - b));
}

export class CheesePour {
  constructor(parent) {
    this.group = new THREE.Group();
    parent.add(this.group);
    this.group.visible = false;

    this.material = new THREE.MeshPhysicalMaterial({
      color: 0xf39a06,
      emissive: 0x4b2100,
      emissiveIntensity: 0.28,
      roughness: 0.23,
      metalness: 0,
      clearcoat: 1,
      clearcoatRoughness: 0.13,
      sheen: 0.45,
      sheenColor: new THREE.Color(0xffc65c),
      side: THREE.DoubleSide,
    });

    this.poolGroup = new THREE.Group();
    this.group.add(this.poolGroup);

    this.A = 192;
    this.R = 60;
    const count = (this.R + 1) * (this.A + 1);
    this.poolGeo = new THREE.BufferGeometry();
    this.poolPos = new Float32Array(count * 2 * 3);
    this.poolGeo.setAttribute("position", new THREE.BufferAttribute(this.poolPos, 3).setUsage(THREE.DynamicDrawUsage));
    const idx = [];
    const row = this.A + 1;
    for (let j = 0; j < this.R; j++) {
      for (let i = 0; i < this.A; i++) {
        const a = j * row + i;
        const b = a + row;
        idx.push(a, a + 1, b, b, a + 1, b + 1);
      }
    }
    this.poolGeo.setIndex(idx);
    this.pool = new THREE.Mesh(this.poolGeo, this.material.clone());
    this.pool.frustumCulled = false;
    this.pool.castShadow = true;
    this.pool.receiveShadow = false;
    this.poolGroup.add(this.pool);

    this.stream = new DynamicTube(this.material, 48, 16);
    this.group.add(this.stream.mesh);
    this._makeBottle();

    // Teardrop-shaped drops stretch, detach and fall from the longest cheese tongues.
    const dropProfile = [];
    for (let i = 0; i <= 20; i++) {
      const t = i / 20;
      const y = -0.16 + t * 0.43;
      const r = i === 0 || i === 20 ? 0 : 0.105 * Math.pow(Math.sin(Math.PI * t), 0.85) * (1.15 - 0.65 * t);
      dropProfile.push(new THREE.Vector2(r, y));
    }
    const dropGeo = new THREE.LatheGeometry(dropProfile, 16);
    this.drops = [DRIPS[0], DRIPS[2], DRIPS[3]].map((d, i) => {
      const mat = this.material.clone();
      const mesh = new THREE.Mesh(dropGeo, mat);
      mesh.visible = false;
      this.poolGroup.add(mesh);
      return { d, mesh, mat, start: 0.66 + i * 0.035 };
    });

    this.tip = new THREE.Vector3();
    this.direction = new THREE.Vector3(-0.43, -0.90, 0.03).normalize();
    const yAxis = this.direction;
    const xAxis = new THREE.Vector3().crossVectors(yAxis, new THREE.Vector3(0, 0, 1)).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
    this.baseQuaternion = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
    this.points = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
    this.lastSpread = -1;
  }

  _makeBottle() {
    this.bottle = new THREE.Group();
    this.group.add(this.bottle);

    const cream = new THREE.MeshPhysicalMaterial({
      color: 0xe9d8b8, roughness: 0.32, clearcoat: 0.45, clearcoatRoughness: 0.25,
    });
    const brown = new THREE.MeshStandardMaterial({ color: 0x9b5428, roughness: 0.32 });
    const profile = [
      [0, 0], [0.30, 0], [0.39, 0.035], [0.44, 0.12], [0.46, 0.25],
      [0.46, 1.30], [0.445, 1.43], [0.39, 1.57], [0.28, 1.70],
      [0.19, 1.79], [0.18, 1.89], [0, 1.89],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const body = new THREE.Mesh(new THREE.LatheGeometry(profile, 48), cream);
    this.bottle.add(body);

    const canvas = document.createElement("canvas");
    canvas.width = 1024; canvas.height = 512;
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = "#382012";
    ctx.fillRect(0, 0, 1024, 512);
    ctx.strokeStyle = "#e8b64e";
    ctx.lineWidth = 5;
    ctx.strokeRect(22, 22, 980, 468);
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillStyle = "#fff0d3";
    ctx.font = "190px Anton, Impact, sans-serif";
    ctx.fillText("PLANCHA BRAVA", 512, 205, 900);
    ctx.fillStyle = "#f2ad25";
    ctx.font = "600 72px 'Plus Jakarta Sans', sans-serif";
    ctx.fillText("CHEDDAR", 512, 365);
    const labelTex = new THREE.CanvasTexture(canvas);
    labelTex.colorSpace = THREE.SRGBColorSpace;
    this.labelTex = labelTex;
    document.fonts?.ready.then(() => {
      ctx.fillStyle = "#382012";
      ctx.fillRect(0, 0, 1024, 512);
      ctx.strokeRect(22, 22, 980, 468);
      ctx.fillStyle = "#fff0d3";
      ctx.font = "190px Anton, Impact, sans-serif";
      ctx.fillText("PLANCHA BRAVA", 512, 205, 900);
      ctx.fillStyle = "#f2ad25";
      ctx.font = "600 72px 'Plus Jakarta Sans', sans-serif";
      ctx.fillText("CHEDDAR", 512, 365);
      labelTex.needsUpdate = true;
    });

    // Cylinder theta=0 is +Z; centre the label on the front.
    const label = new THREE.Mesh(
      new THREE.CylinderGeometry(0.464, 0.464, 0.86, 48, 1, true, -1.05, 2.10),
      new THREE.MeshStandardMaterial({ map: labelTex, roughness: 0.4 })
    );
    label.position.y = 0.79;
    // The bottle is inverted while pouring; turn the printed label so it remains readable.
    labelTex.center.set(0.5, 0.5);
    labelTex.rotation = Math.PI;
    this.bottle.add(label);

    const cap = new THREE.Mesh(new THREE.CylinderGeometry(0.235, 0.235, 0.23, 40), brown);
    cap.position.y = 1.94;
    this.bottle.add(cap);
    for (let i = 0; i < 3; i++) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.233, 0.012, 6, 40), brown);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 1.86 + i * 0.065;
      this.bottle.add(ring);
    }
    const nozzleProfile = [
      [0, 2.04], [0.19, 2.04], [0.18, 2.12], [0.155, 2.20],
      [0.125, 2.48], [0.12, 2.55], [0.10, 2.56], [0, 2.56],
    ].map(([x, y]) => new THREE.Vector2(x, y));
    const nozzle = new THREE.Mesh(new THREE.LatheGeometry(nozzleProfile, 32), brown);
    this.bottle.add(nozzle);

    for (const y of [0.16, 1.39]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.453, 0.018, 8, 48), cream);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = y;
      this.bottle.add(ring);
    }
    this.bottle.traverse((o) => {
      if (o.isMesh) { o.castShadow = true; o.receiveShadow = true; }
    });
    this.bottle.scale.setScalar(0.64);
  }

  setBurger(bunCenter, bottom) {
    // A continuous outer profile over the bun dome and down the whole burger.
    const top = bunCenter + 1.15;
    const points = [];
    for (let i = 0; i <= 60; i++) {
      const phi = (i / 60) * Math.PI * 0.5;
      points.push(new THREE.Vector2(1.73 * Math.sin(phi), bunCenter + 1.15 * Math.cos(phi)));
    }
    // Ease outward from the bun rim so the cheese clears the fillings.
    const transition = new THREE.CubicBezierCurve(
      new THREE.Vector2(1.73, bunCenter),
      new THREE.Vector2(1.73, bunCenter - 0.16),
      new THREE.Vector2(1.85, bunCenter - 0.24),
      new THREE.Vector2(1.85, bunCenter - 0.48)
    );
    for (let i = 1; i <= 24; i++) points.push(transition.getPoint(i / 24));
    const lower = bunCenter - 0.48;
    for (let y = lower - 0.06; y > bottom - 1.6; y -= 0.06) {
      points.push(new THREE.Vector2(1.85, y));
    }
    this.profile = [];
    let length = 0;
    for (let i = 0; i < points.length; i++) {
      if (i > 0) length += points[i].distanceTo(points[i - 1]);
      this.profile.push({ r: points[i].x, y: points[i].y - top, d: length });
    }
    this.bunTop = top;
    this.domeLength = this.profile[60].d;
    const original = this.profile.map((p) => ({ ...p }));
    // Resample uniformly, then smooth the transition from the dome to the sides.
    // Keep the dome itself and the lower vertical sides unchanged.
    const dense = [];
    for (let d = 0; d <= length; d += 0.04) {
      let j = 1;
      while (j < original.length - 1 && original[j].d < d) j++;
      const a = original[j - 1], b = original[j];
      const t = clamp((d - a.d) / Math.max(0.000001, b.d - a.d));
      dense.push({ r: lerp(a.r, b.r, t), y: lerp(a.y, b.y, t), d });
    }
    if (dense.length > 0) {
      const dome = this.domeLength;
      let result = dense.map((p) => ({ ...p }));
      for (let pass = 0; pass < 5; pass++) {
        result = result.map((p, i) => {
          if (i === 0 || i === result.length - 1) return p;
          const w = smooth(dome - 0.65, dome - 0.25, p.d) *
                    (1 - smooth(dome + 0.55, dome + 0.95, p.d));
          return {
            r: lerp(p.r, (result[i - 1].r + 2 * p.r + result[i + 1].r) / 4, w),
            y: lerp(p.y, (result[i - 1].y + 2 * p.y + result[i + 1].y) / 4, w),
            d: p.d,
          };
        });
      }
      this.profile = result;
    }
    let sideEnd = this.profile.find((p) => p.y <= bottom + 0.18 - top);
    this.sideEnd = sideEnd ? sideEnd.d : this.domeLength + 2.4;
  }

  _endDistance(a, spread) {
    const dome = this.domeLength || 2.3;
    const sideEnd = this.sideEnd || 4.8;
    // Vary the points at which the coat meets the sides, leaving small windows
    // where the natural ingredients remain visible between the cheese drips.
    const wave = Math.sin(a * 7 + 0.4) * 0.5 + Math.sin(a * 11 - 0.8) * 0.5;
    if (spread < 0.40) {
      return lerp(0.06, dome, smooth(0.02, 0.40, spread)) +
        0.025 * wave * smooth(0.05, 0.25, spread);
    }
    let drip = 0;
    for (const d of DRIPS) {
      const q = Math.abs(angleDiff(a, d.a)) / (d.w * 1.20);
      if (q < 1) {
        const lobe = Math.pow(0.5 + 0.5 * Math.cos(Math.PI * q), 0.65);
        drip = Math.max(drip, lobe * (0.65 + d.l * 0.44) *
          smooth(0.40 + d.delay * 0.6, 0.94 + d.delay * 0.2, spread));
      }
    }
    const coat = lerp(dome, dome + 0.48 + 0.10 * wave, smooth(0.40, 0.85, spread));
    const longest = sideEnd + 0.30 - coat;
    return coat + drip * Math.max(0, longest);
  }

  _surface(dist) {
    const profile = this.profile;
    if (!profile) return [dist, 0.06];
    if (dist <= 0) return [0, profile[0].y];
    let lo = 0, hi = profile.length - 1;
    if (dist >= profile[hi].d) {
      const last = profile[hi];
      return [last.r, last.y - (dist - last.d)];
    }
    while (hi - lo > 1) {
      const mid = (lo + hi) >> 1;
      if (profile[mid].d < dist) lo = mid;
      else hi = mid;
    }
    const a = profile[lo], b = profile[hi];
    const t = (dist - a.d) / Math.max(0.000001, b.d - a.d);
    return [lerp(a.r, b.r, t), lerp(a.y, b.y, t)];
  }

  _updatePool(spread, time, flow) {
    const { A, R, poolPos } = this;
    const count = (R + 1) * (A + 1);
    let k = 0;
    for (let j = 0; j <= R; j++) {
      const u = j / R;
      for (let i = 0; i <= A; i++) {
        const a = (i / A) * Math.PI * 2;
        const end = this._endDistance(a, spread);
        // Keep the upper surface evenly mapped while only the outer drips stretch.
        const anchor = Math.min(end, lerp(0.036, (this.domeLength || 2.3) - 0.12, smooth(0.02, 0.55, spread)));
        const dist = u <= 0.6
          ? anchor * (u / 0.6)
          : lerp(anchor, end, (u - 0.6) / 0.4);
        const [r, y] = this._surface(dist);
        const edge = Math.sqrt(smooth(0, 0.06, 1 - u));
        const ripple = 0.006 * Math.sin(dist * 10 - time * 2.2) * Math.exp(-dist * 1.5) * flow;
        const thick = 0.035 * edge;
        const topY = y + thick;
        const side = smooth((this.domeLength || 2.3) * 0.45, (this.domeLength || 2.3), dist);
        const outerR = r + thick * side * 0.4;
        const poolY = y + thick * (1 - side * 0.5) + ripple;
        poolPos[k] = Math.cos(a) * outerR;
        poolPos[k + 1] = poolY;
        poolPos[k + 2] = Math.sin(a) * outerR;
        const b = k + count * 3;
        const innerR = Math.max(0, r - 0.055 * side);
        poolPos[b] = Math.cos(a) * innerR;
        poolPos[b + 1] = y - 0.025 * (1 - side);
        poolPos[b + 2] = Math.sin(a) * innerR;
        k += 3;
      }
    }
    this.poolGeo.attributes.position.needsUpdate = true;
    this.poolGeo.computeVertexNormals();
    const normals = this.poolGeo.attributes.normal;
    for (let i = 0; i <= A; i++) {
      normals.setXYZ(i, 0, 1, 0);
      normals.setXYZ(count + i, 0, -1, 0);
      // Match normals across the angular seam.
      for (let j = 0; j <= R && i === 0; j++) {
        const a = j * (A + 1);
        const b = a + A;
        const x = normals.getX(a) + normals.getX(b);
        const y = normals.getY(a) + normals.getY(b);
        const z = normals.getZ(a) + normals.getZ(b);
        const len = Math.hypot(x, y, z) || 1;
        normals.setXYZ(a, x / len, y / len, z / len);
        normals.setXYZ(b, x / len, y / len, z / len);
      }
    }
    normals.needsUpdate = true;
  }

  update(s, time, baseY, mobile) {
    const active = s.cheeseMix > 0.001 || s.bottle > 0.001;
    this.group.visible = active;
    if (!active) return;
    this.poolGroup.position.y = baseY;

    const mix = clamp(s.cheeseMix);
    this.pool.visible = mix > 0.001 && s.spread > 0.001;
    // Fade the coating without changing the shape of the coated burger.
    this.pool.scale.set(1, 1, 1);
    this.pool.position.y = 0;
    this.pool.material.opacity = smooth(0, 1, mix);
    const fading = mix < 0.999;
    if (this.pool.material.transparent !== fading) {
      this.pool.material.transparent = fading;
      this.pool.material.needsUpdate = true;
    }

    if (this.pool.visible) this._updatePool(s.spread, time, s.flow * (1 - s.cutoff));

    const enter = clamp(s.bottle);
    this.bottle.visible = enter > 0.001;
    const sweep = Math.sin(time * 0.65) * 0.12 + (s.spread - 0.5) * 0.22;
    const impactX = -0.04 + sweep * 0.25;
    const impactZ = 0.06;

    this.tip.set(
      0.20 + sweep * 0.45 + (1 - enter) * (mobile ? 0.8 : 0.65),
      baseY + 0.88 + (1 - enter) * 4.2,
      0.06
    );
    const tilt = (1 - enter) * -0.65;
    this.direction.set(-0.43, -0.90, 0.03).normalize();
    this.direction.applyAxisAngle(new THREE.Vector3(0, 0, 1), tilt);
    const yAxis = this.direction;
    const xAxis = new THREE.Vector3().crossVectors(yAxis, new THREE.Vector3(0, 0, 1)).normalize();
    const zAxis = new THREE.Vector3().crossVectors(xAxis, yAxis).normalize();
    this.bottle.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(xAxis, yAxis, zAxis));
    this.bottle.position.copy(this.tip).addScaledVector(this.direction, -2.56 * this.bottle.scale.x);

    const p = this.points;
    p[0].copy(this.tip).addScaledVector(this.direction, -0.015);
    p[1].copy(this.tip).addScaledVector(this.direction, 0.40);
    p[2].set(impactX + 0.015, baseY + 0.52, impactZ);
    p[3].set(impactX, baseY - 0.025, impactZ);
    const flow = clamp(s.flow);
    const cutoff = clamp(s.cutoff);
    this.stream.update(p, cutoff, flow, (t) => {
      const taper = lerp(0.125, 0.17, t);
      const travelling = 0.012 * Math.sin(t * 9 - time * 3.0);
      const stopThinning = 1 - 0.45 * smooth(0, 1, cutoff);
      return (taper + travelling) * stopThinning;
    });

    for (const drop of this.drops) {
      const phase = (s.spread - drop.start) / 0.27;
      const visible = phase > 0 && phase < 1 && mix > 0.01;
      drop.mesh.visible = visible;
      if (!visible) continue;
      const d = drop.d;
      const [r] = this._surface(this._endDistance(d.a, s.spread));
      const yEnd = this._surface(this._endDistance(d.a, s.spread))[1];
      const grow = smooth(0, 0.38, phase);
      const fall = clamp((phase - 0.38) / 0.62);
      drop.mesh.position.set(Math.cos(d.a) * (r + 0.035), yEnd - 0.10 * grow - 1.35 * fall * fall, Math.sin(d.a) * (r + 0.035));
      const fade = (1 - smooth(0.72, 1, phase)) * mix;
      drop.mesh.scale.set(
        Math.max(0.001, grow * (1 - 0.25 * Math.sin(Math.PI * fall)) * fade),
        Math.max(0.001, grow * (0.65 + 0.85 * smooth(0, 0.5, phase)) * fade),
        Math.max(0.001, grow * fade)
      );
    }
  }
}
