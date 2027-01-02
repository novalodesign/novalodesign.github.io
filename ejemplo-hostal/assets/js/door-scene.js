/* ==========================================================================
   TU HOSTAL — Three.js illustrated recreation of an example façade
   (Centro histórico) based on a generic façade:
   ochre upper wall, white moulding band, brown textured zócalo, burgundy
   cursive painted sign + tagline, nº 1, dark-framed double glass doors,
   black mailbox, blue "H / CIUDAD" plaque, iron-grilled window with tile
   frame, first-floor balcony + forged lantern, hexagonal street paving.
   The doorway is a real opening: the interior photo layer behind shows through.
   ========================================================================== */

(function () {
  "use strict";

  function canvas(w, h) { const c = document.createElement("canvas"); c.width = w; c.height = h; return c; }
  function tex(c, rx, ry) {
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    if (rx) t.repeat.set(rx, ry || rx);
    t.anisotropy = 8;
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }
  function noise(ctx, w, h, n, alpha, dark, light) {
    for (let i = 0; i < n; i++) {
      const x = Math.random() * w, y = Math.random() * h, r = 0.6 + Math.random() * 2.2;
      ctx.fillStyle = Math.random() < 0.5 ? dark : light;
      ctx.globalAlpha = alpha * (0.4 + Math.random() * 0.6);
      ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
    }
    ctx.globalAlpha = 1;
  }

  // Clean, bright, warm mustard-yellow plaster with very subtle fine grain
  function ochreTexture() {
    const c = canvas(512, 512), x = c.getContext("2d");
    const img = x.createImageData(512, 512);
    let seed = 28;
    function grain() { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }
    for (let i = 0; i < img.data.length; i += 4) {
      const n = (grain() - 0.5) * 5;
      img.data[i] = 238 + n;
      img.data[i + 1] = 184 + n;
      img.data[i + 2] = 62 + n * 0.6;
      img.data[i + 3] = 255;
    }
    x.putImageData(img, 0, 0);
    // Keep the random sequence used by the remaining textures unchanged.
    for (let i = 0; i < 90 * 4 + 9000 * 5; i++) Math.random();
    return tex(c, 2, 2);
  }

  // Brown / terracotta textured zócalo (small stone-chip render)
  function zocaloTexture() {
    const c = canvas(512, 512), x = c.getContext("2d");
    x.fillStyle = "#8E6A55"; x.fillRect(0, 0, 512, 512);
    for (let i = 0; i < 14000; i++) {
      const px = Math.random() * 512, py = Math.random() * 512;
      const w = 1.5 + Math.random() * 3.5, h = 1.2 + Math.random() * 2.6;
      const palette = ["#7A5844", "#A07A62", "#6B4A39", "#9C7458", "#B08A6E", "#5E4032", "#8A6249"];
      x.fillStyle = palette[(Math.random() * palette.length) | 0];
      x.globalAlpha = 0.55 + Math.random() * 0.4;
      x.fillRect(px, py, w, h);
    }
    x.globalAlpha = 1;
    return tex(c, 3, 1.2);
  }

  function creamTexture(base) {
    const c = canvas(256, 256), x = c.getContext("2d");
    x.fillStyle = base; x.fillRect(0, 0, 256, 256);
    noise(x, 256, 256, 3000, 0.12, "rgba(120,100,80,1)", "rgba(255,255,255,1)");
    return tex(c, 2, 2);
  }

  // Hexagonal grey paving of the narrow street
  function hexTexture() {
    const c = canvas(512, 512), x = c.getContext("2d");
    x.fillStyle = "#8E8F93"; x.fillRect(0, 0, 512, 512);
    const R = 22; // hex radius
    const w = Math.sqrt(3) * R, h = 1.5 * R;
    for (let row = -1; row < 512 / h + 2; row++) {
      for (let col = -1; col < 512 / w + 2; col++) {
        const cx = col * w + (row % 2 ? w / 2 : 0), cy = row * h;
        const shade = 128 + Math.floor(Math.random() * 26);
        x.beginPath();
        for (let k = 0; k < 6; k++) {
          const a = Math.PI / 180 * (60 * k - 30);
          const px = cx + (R - 1.6) * Math.cos(a), py = cy + (R - 1.6) * Math.sin(a);
          if (k === 0) x.moveTo(px, py); else x.lineTo(px, py);
        }
        x.closePath();
        x.fillStyle = "rgb(" + shade + "," + (shade + 1) + "," + (shade + 5) + ")";
        x.fill();
      }
    }
    noise(x, 512, 512, 4000, 0.12, "rgba(60,60,64,1)", "rgba(220,220,224,1)");
    return tex(c, 6, 6);
  }

  // Decorative tile frame around the window (cream tiles with red/blue motifs)
  function tileFrameTexture() {
    const c = canvas(128, 512), x = c.getContext("2d");
    x.fillStyle = "#E9DCC4"; x.fillRect(0, 0, 128, 512);
    const s = 64;
    for (let i = 0; i < 8; i++) {
      const cy = i * s + s / 2, cx = 64;
      x.strokeStyle = "rgba(120,90,60,0.35)"; x.lineWidth = 2;
      x.strokeRect(2, i * s + 2, 124, s - 4);
      x.fillStyle = "#B5452F";
      x.beginPath(); x.ellipse(cx, cy, 20, 13, 0, 0, Math.PI * 2); x.fill();
      x.fillStyle = "#2F5E8F";
      [[cx - 26, cy - 20], [cx + 26, cy - 20], [cx - 26, cy + 20], [cx + 26, cy + 20]].forEach(function (p) {
        x.beginPath(); x.arc(p[0], p[1], 6, 0, Math.PI * 2); x.fill();
      });
      x.fillStyle = "#E9DCC4";
      x.beginPath(); x.arc(cx, cy, 5, 0, Math.PI * 2); x.fill();
      x.strokeStyle = "#C89A3C"; x.lineWidth = 2;
      x.beginPath(); x.moveTo(cx - 40, cy); x.lineTo(cx - 30, cy); x.moveTo(cx + 30, cy); x.lineTo(cx + 40, cy); x.stroke();
    }
    return tex(c, 1, 1);
  }

  // Ornate wrought-iron window grille (transparent background)
  function grilleTexture() {
    const c = canvas(512, 640), x = c.getContext("2d");
    x.clearRect(0, 0, 512, 640);
    x.strokeStyle = "#141312"; x.fillStyle = "#141312"; x.lineCap = "round";
    // vertical bars
    const bars = [40, 112, 184, 256, 328, 400, 472];
    x.lineWidth = 9;
    bars.forEach(function (bx) { x.beginPath(); x.moveTo(bx, 0); x.lineTo(bx, 640); x.stroke(); });
    // horizontal rails
    x.lineWidth = 11;
    [70, 560].forEach(function (ry) { x.beginPath(); x.moveTo(0, ry); x.lineTo(512, ry); x.stroke(); });
    x.lineWidth = 7;
    [300, 330].forEach(function (ry) { x.beginPath(); x.moveTo(0, ry); x.lineTo(512, ry); x.stroke(); });
    // ornamental scrolls between bars in the middle band
    x.lineWidth = 6;
    for (let i = 0; i < bars.length - 1; i++) {
      const a = bars[i], b = bars[i + 1], m = (a + b) / 2;
      // upper arches meeting in a point
      x.beginPath(); x.moveTo(a, 300); x.bezierCurveTo(a + 6, 230, m - 4, 200, m, 170); x.bezierCurveTo(m + 4, 200, b - 6, 230, b, 300); x.stroke();
      // lower mirrored arches
      x.beginPath(); x.moveTo(a, 330); x.bezierCurveTo(a + 6, 400, m - 4, 430, m, 460); x.bezierCurveTo(m + 4, 430, b - 6, 400, b, 330); x.stroke();
      // curls
      x.beginPath(); x.arc(m - 14, 262, 10, 0, Math.PI * 1.6); x.stroke();
      x.beginPath(); x.arc(m + 14, 262, 10, Math.PI * 1.4, Math.PI * 3); x.stroke();
      x.beginPath(); x.arc(m - 14, 372, 10, 0, Math.PI * 1.6); x.stroke();
      x.beginPath(); x.arc(m + 14, 372, 10, Math.PI * 1.4, Math.PI * 3); x.stroke();
      // small centre rosette
      x.beginPath(); x.arc(m, 315, 7, 0, Math.PI * 2); x.fill();
    }
    // spear tips feel: small finials on rails
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    return t;
  }

  // Blue hostal plaque: white "H" with bed symbol + "CIUDAD"
  function plaqueTexture() {
    const c = canvas(512, 700), x = c.getContext("2d");
    x.fillStyle = "#1F5FB5"; x.fillRect(0, 0, 512, 700);
    x.strokeStyle = "#E8EEF7"; x.lineWidth = 10; x.strokeRect(18, 18, 476, 664);
    x.fillStyle = "#FFFFFF";
    x.font = "700 250px Georgia, 'Times New Roman', serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("H", 256, 230);
    // small bed glyph under the H
    x.fillRect(196, 372, 120, 14);
    x.fillRect(196, 350, 14, 50);
    x.fillRect(302, 360, 14, 40);
    x.beginPath(); x.arc(232, 362, 11, 0, Math.PI * 2); x.fill();
    x.fillRect(150, 440, 212, 6);
    x.font = "700 62px Arial, Helvetica, sans-serif";
    x.fillText("CIUDAD", 256, 560);
    return tex(c);
  }

  // Painted cursive signs (burgundy with darker extruded shadow), transparent bg
  function signTexture(lines, fontPx, w, h, lineGap) {
    const c = canvas(w, h), x = c.getContext("2d");
    x.clearRect(0, 0, w, h);
    x.textAlign = "center"; x.textBaseline = "middle";
    x.font = fontPx + "px 'Pacifico', cursive";
    const total = lines.length * fontPx * lineGap;
    lines.forEach(function (ln, i) {
      const y = h / 2 - total / 2 + fontPx * lineGap * (i + 0.5);
      // painted 3D shadow (down-right, darker)
      x.fillStyle = "rgba(70,14,28,0.85)";
      for (let k = 6; k >= 1; k--) x.fillText(ln, w / 2 + k * 1.6, y + k * 2.0);
      x.fillStyle = "#9A2F4C";
      x.fillText(ln, w / 2, y);
      // subtle top highlight
      x.fillStyle = "rgba(196,84,112,0.55)";
      x.fillText(ln, w / 2 - 1.5, y - 2);
      x.fillStyle = "#9A2F4C";
      x.fillText(ln, w / 2 - 0.5, y - 0.5);
    });
    const t = new THREE.CanvasTexture(c);
    t.anisotropy = 8;
    if (THREE.sRGBEncoding) t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function numberTexture() {
    const c = canvas(128, 96), x = c.getContext("2d");
    x.clearRect(0, 0, 128, 96);
    x.fillStyle = "#1B1A19";
    x.font = "700 70px Arial, Helvetica, sans-serif";
    x.textAlign = "center"; x.textBaseline = "middle";
    x.fillText("1", 64, 50);
    return new THREE.CanvasTexture(c);
  }

  function initDoorScene() {
    const canvasEl = document.getElementById("door-canvas");
    if (!canvasEl || typeof THREE === "undefined") return null;
    const smallScreen = Math.min(window.innerWidth, window.innerHeight) < 820 || window.innerWidth < 900 || (window.matchMedia && window.matchMedia("(pointer: coarse)").matches);
    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({ canvas: canvasEl, alpha: true, antialias: !smallScreen, powerPreference: "high-performance" });
    } catch (e) { return null; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, smallScreen ? 1.5 : 2));
    renderer.setClearColor(0x000000, 0);
    renderer.shadowMap.enabled = !smallScreen;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputEncoding = THREE.sRGBEncoding;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(40, 16 / 9, 0.05, 80);

    scene.add(new THREE.HemisphereLight(0xfff1dc, 0x6b5646, 0.75));
    const sun = new THREE.DirectionalLight(0xffe6c2, 0.95);
    sun.position.set(-4, 8, 9);
    scene.add(sun);
    const fill = new THREE.DirectionalLight(0xdfe9f5, 0.25);
    fill.position.set(6, 3, 5);
    scene.add(fill);

    const ochre = new THREE.MeshStandardMaterial({ map: ochreTexture(), roughness: 0.92 });
    const zoc = new THREE.MeshStandardMaterial({ map: zocaloTexture(), roughness: 0.95 });
    const white = new THREE.MeshStandardMaterial({ map: creamTexture("#EFEAE0"), roughness: 0.8 });
    const cream = new THREE.MeshStandardMaterial({ map: creamTexture("#E4D8C4"), roughness: 0.85 });
    const stone = new THREE.MeshStandardMaterial({ map: creamTexture("#CFC6B8"), roughness: 0.8 });
    const iron = new THREE.MeshStandardMaterial({ color: 0x161514, roughness: 0.5, metalness: 0.55 });
    const frameDark = new THREE.MeshStandardMaterial({ color: 0x1D1E20, roughness: 0.42, metalness: 0.45 });
    const glass = new THREE.MeshPhysicalMaterial({ color: 0xbfd0d6, transparent: true, opacity: 0.07, roughness: 0.06, metalness: 0.0, depthWrite: false });
    const recessWall = new THREE.MeshStandardMaterial({ color: 0xE8E2D8, roughness: 0.9 });
    const floorIn = new THREE.MeshStandardMaterial({ color: 0xD8D3CB, roughness: 0.6 });

    const root = new THREE.Group();
    scene.add(root);

    // ---- Dimensions (metres-ish) ----
    const G = -2.3;               // ground level
    const doorW = 1.7, doorH = 2.75;
    const doorTop = G + doorH;    // -0.45? wait G+doorH = 0.45
    const zocaloTop = G + 1.35;   // -0.95
    const bandY = 2.55;           // white moulding band (underside of first-floor balcony slab)
    const wallZ = 0;              // front face of façade

    function box(w, h, d, mat, x, y, z, parent) {
      const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
      m.position.set(x, y, z);
      (parent || root).add(m);
      return m;
    }
    function plane(w, h, mat, x, y, z, parent) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), mat);
      m.position.set(x, y, z);
      (parent || root).add(m);
      return m;
    }

    // ---- Façade wall built around the doorway opening ----
    const D = 0.4; // wall thickness
    const leftEdge = -doorW / 2, rightEdge = doorW / 2;
    // left of door (ochre + zócalo) up to band
    box(6.0, bandY - G, D, ochre, leftEdge - 3.0, (bandY + G) / 2, -D / 2);
    // right of door
    box(9.0, bandY - G, D, ochre, rightEdge + 4.5, (bandY + G) / 2, -D / 2);
    // above door up to band
    box(doorW, bandY - doorTop, D, ochre, 0, (bandY + doorTop) / 2, -D / 2);

    // zócalo overlay (brown textured) on left and right of the doorway
    const zH = zocaloTop - G;
    box(6.0, zH, 0.05, zoc, leftEdge - 3.0, G + zH / 2, 0.025);
    box(9.0 - 0.0, zH, 0.05, zoc, rightEdge + 4.5, G + zH / 2, 0.025);
    // light stone trim on top of zócalo and at its base
    box(6.0, 0.09, 0.09, white, leftEdge - 3.0, zocaloTop + 0.03, 0.045);
    box(9.0, 0.09, 0.09, white, rightEdge + 4.5, zocaloTop + 0.03, 0.045);
    box(6.0, 0.12, 0.07, stone, leftEdge - 3.0, G + 0.06, 0.035);
    box(9.0, 0.12, 0.07, stone, rightEdge + 4.5, G + 0.06, 0.035);

    // ---- Doorway surround: light stone jambs + lintel, slightly projecting ----
    const jambW = 0.26;
    box(jambW, doorH + 0.1, 0.16, stone, leftEdge - jambW / 2, G + doorH / 2, 0.08);
    box(jambW, doorH + 0.1, 0.16, stone, rightEdge + jambW / 2, G + doorH / 2, 0.08);
    box(doorW + jambW * 2, 0.2, 0.16, stone, 0, doorTop + 0.1, 0.08);
    // decorative tile band framing the doorway (thin patterned border)
    const tileMat = new THREE.MeshStandardMaterial({ map: tileFrameTexture(), roughness: 0.5 });
    box(0.1, doorH + 0.1, 0.02, tileMat, leftEdge - jambW - 0.05, G + doorH / 2, 0.012);
    box(0.1, doorH + 0.1, 0.02, tileMat, rightEdge + jambW + 0.05, G + doorH / 2, 0.012);
    box(doorW + jambW * 2 + 0.2, 0.1, 0.02, tileMat, 0, doorTop + 0.25, 0.012);

    // recess interior (side walls + ceiling) so the opening has depth
    const recD = 0.55;
    box(0.04, doorH, recD, recessWall, leftEdge + 0.02, G + doorH / 2, -recD / 2);
    box(0.04, doorH, recD, recessWall, rightEdge - 0.02, G + doorH / 2, -recD / 2);
    box(doorW, 0.04, recD, recessWall, 0, doorTop - 0.02, -recD / 2);
    // tiled lower part of the recess side walls (like the real entrance)
    box(0.045, zH, recD, zoc, leftEdge + 0.025, G + zH / 2, -recD / 2);
    box(0.045, zH, recD, zoc, rightEdge - 0.025, G + zH / 2, -recD / 2);
    // marble threshold step
    box(doorW + 0.5, 0.08, 0.75, white, 0, G + 0.04, 0.2);

    // black mailbox on the left wall of the recess
    const mailbox = new THREE.Group();
    box(0.05, 0.42, 0.3, iron, 0, 0, 0, mailbox);
    box(0.052, 0.03, 0.2, new THREE.MeshStandardMaterial({ color: 0x050505 }), 0.004, 0.12, 0, mailbox);
    mailbox.position.set(leftEdge + 0.06, G + zH + 0.45, -0.28);
    root.add(mailbox);

    // ---- Dark-framed double glass doors, set back in the recess ----
    const doorZ = -0.42;
    const leafW = doorW / 2 - 0.01;
    function glassLeaf(isLeft) {
      const pivot = new THREE.Group();
      pivot.position.set(isLeft ? leftEdge : rightEdge, G, doorZ);
      const leaf = new THREE.Group();
      leaf.position.set(isLeft ? leafW / 2 : -leafW / 2, doorH / 2, 0);
      pivot.add(leaf);
      const fw = 0.07;
      // frame
      box(leafW, fw, 0.06, frameDark, 0, doorH / 2 - fw / 2, 0, leaf);
      box(leafW, fw, 0.06, frameDark, 0, -doorH / 2 + fw / 2, 0, leaf);
      box(fw, doorH, 0.06, frameDark, -leafW / 2 + fw / 2, 0, 0, leaf);
      box(fw, doorH, 0.06, frameDark, leafW / 2 - fw / 2, 0, 0, leaf);
      // middle rail
      box(leafW, 0.05, 0.055, frameDark, 0, -doorH / 2 + 0.95, 0, leaf);
      // glass panes
      const gp = new THREE.Mesh(new THREE.PlaneGeometry(leafW - fw * 2, doorH - fw * 2), glass);
      gp.position.z = 0.0;
      leaf.add(gp);
      // vertical pull handle near the meeting stile
      const hx = isLeft ? leafW / 2 - 0.12 : -leafW / 2 + 0.12;
      const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.55, 10), new THREE.MeshStandardMaterial({ color: 0xB9BDC2, metalness: 0.85, roughness: 0.25 }));
      handle.position.set(hx, -0.25, 0.06);
      leaf.add(handle);
      root.add(pivot);
      return pivot;
    }
    const leftDoor = glassLeaf(true);
    const rightDoor = glassLeaf(false);

    // nº 1 above the door
    const num = plane(0.26, 0.2, new THREE.MeshBasicMaterial({ map: numberTexture(), transparent: true }), 0, doorTop + 0.42, 0.012);

    // ---- Painted signs ----
    const signMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const tagMat = new THREE.MeshBasicMaterial({ transparent: true, depthWrite: false });
    const sign = plane(6.3, 1.2, signMat, 0.35, 1.66, 0.02);
    const tag = plane(3.55, 1.09, tagMat, 5.35, 1.82, 0.02);
    let signsReady = false;
    function paintSigns() {
      signMat.map = signTexture(["Tu Hostal"], 360, 2800, 520, 1.0);
      signMat.needsUpdate = true;
      tagMat.map = signTexture(["Un Trocito De", "Tu Hogar", "En Tu Ciudad"], 118, 1500, 460, 1.12);
      tagMat.needsUpdate = true;
      signsReady = true;
      renderAt(currentProgress < 0 ? 0 : currentProgress, true);
      // Safari may need a second upload before transparent sign textures appear.
      [100, 450].forEach(function (delay) {
        setTimeout(function () {
          signMat.map.needsUpdate = true;
          tagMat.map.needsUpdate = true;
          if (currentProgress === 0 && canvasEl.closest(".door-canvas-layer").style.visibility !== "hidden") {
            renderAt(0, true);
          }
        }, delay);
      });
    }
    if (document.fonts && document.fonts.load) {
      document.fonts.load("100px 'Pacifico'").then(paintSigns, paintSigns);
    } else { paintSigns(); }

    // ---- Blue hostal plaque to the right of the door ----
    const plaque = new THREE.Group();
    box(0.62, 0.86, 0.04, new THREE.MeshStandardMaterial({ color: 0xE8EEF7, roughness: 0.4 }), 0, 0, 0, plaque);
    plane(0.6, 0.84, new THREE.MeshStandardMaterial({ map: plaqueTexture(), roughness: 0.35 }), 0, 0, 0.022, plaque);
    plaque.position.set(rightEdge + 0.78, G + 1.95, 0.02);
    root.add(plaque);

    // small utility hatch on the zócalo
    const hatch = box(0.62, 0.46, 0.03, new THREE.MeshStandardMaterial({ color: 0xCFC8BC, roughness: 0.7 }), rightEdge + 1.25, G + 0.62, 0.06);

    // ---- Window to the right with tile frame + ornate iron grille ----
    const winX = rightEdge + 2.75, winW = 1.45, winH = 2.05;
    const winBottom = zocaloTop + 0.02, winCY = winBottom + winH / 2;
    // tile frame
    const tf = 0.2;
    box(tf, winH + tf * 2, 0.03, tileMat, winX - winW / 2 - tf / 2, winCY, 0.015);
    box(tf, winH + tf * 2, 0.03, tileMat, winX + winW / 2 + tf / 2, winCY, 0.015);
    box(winW, tf, 0.03, tileMat, winX, winBottom + winH + tf / 2, 0.015);
    // white stone surround / sill
    box(winW + tf * 2 + 0.12, 0.1, 0.14, white, winX, winBottom - 0.05, 0.07);
    box(0.06, winH + tf * 2, 0.06, white, winX - winW / 2 - tf - 0.03, winCY, 0.03);
    box(0.06, winH + tf * 2, 0.06, white, winX + winW / 2 + tf + 0.03, winCY, 0.03);
    // dark glazed window
    plane(winW, winH, new THREE.MeshStandardMaterial({ color: 0x2A2D2C, roughness: 0.2, metalness: 0.2 }), winX, winCY, 0.006);
    // curtain hint
    plane(winW * 0.92, winH * 0.95, new THREE.MeshStandardMaterial({ color: 0xCFC6B2, roughness: 0.9 }), winX, winCY, 0.008);
    // grille
    plane(winW - 0.04, winH - 0.04, new THREE.MeshBasicMaterial({ map: grilleTexture(), transparent: true, alphaTest: 0.4 }), winX, winCY, 0.07);

    // ---- White moulding band + first-floor balcony slab ----
    box(16, 0.26, 0.62, white, 1.5, bandY + 0.13, 0.1);
    box(16, 0.08, 0.7, white, 1.5, bandY + 0.3, 0.12);
    // first floor wall (ochre continues) with balcony
    box(22, 12, D, ochre, 1.5, bandY + 0.34 + 6, -D / 2);
    // balcony door (dark framed glass) behind railing
    const balX = 1.2;
    box(1.25, 2.15, 0.05, frameDark, balX, bandY + 0.34 + 1.08, 0.01);
    plane(1.1, 2.0, new THREE.MeshStandardMaterial({ color: 0x3A3632, roughness: 0.25 }), balX, bandY + 0.34 + 1.05, 0.04);
    // balcony railing: vertical bars + top rail, slightly projecting
    const rail = new THREE.Group();
    const railW = 1.9, railH = 1.05, railZ = 0.62;
    for (let i = 0; i <= 14; i++) {
      const bx = -railW / 2 + (railW / 14) * i;
      box(0.025, railH, 0.025, iron, bx, railH / 2, railZ, rail);
    }
    box(railW + 0.06, 0.04, 0.05, iron, 0, railH, railZ, rail);
    box(railW + 0.06, 0.03, 0.04, iron, 0, 0.08, railZ, rail);
    box(0.03, railH, railZ, iron, -railW / 2, railH / 2, railZ / 2, rail);
    box(0.03, railH, railZ, iron, railW / 2, railH / 2, railZ / 2, rail);
    box(0.04, 0.04, railZ, iron, -railW / 2, railH, railZ / 2, rail);
    box(0.04, 0.04, railZ, iron, railW / 2, railH, railZ / 2, rail);
    rail.position.set(balX, bandY + 0.34, 0);
    root.add(rail);

    // ---- Forged lantern on a bracket, left of the balcony ----
    const lantern = new THREE.Group();
    // wall bracket arm with scroll
    box(0.05, 0.05, 0.95, iron, 0, 0.55, 0.48, lantern);
    const scroll = new THREE.Mesh(new THREE.TorusGeometry(0.2, 0.018, 8, 24, Math.PI * 1.2), iron);
    scroll.rotation.y = Math.PI / 2;
    scroll.position.set(0, 0.34, 0.3);
    lantern.add(scroll);
    box(0.05, 0.5, 0.05, iron, 0, 0.3, 0.02, lantern);
    // lamp body
    const lampGlass = new THREE.MeshStandardMaterial({ color: 0xfff0cf, emissive: 0xffc978, emissiveIntensity: 0.35, transparent: true, opacity: 0.85 });
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.12, 0.42, 6), lampGlass);
    body.position.set(0, 0.22, 0.9);
    lantern.add(body);
    for (let k = 0; k < 6; k++) {
      const a = (k / 6) * Math.PI * 2 + Math.PI / 6;
      const bar = box(0.018, 0.44, 0.018, iron, Math.cos(a) * 0.15, 0.22, 0.9 + Math.sin(a) * 0.15, lantern);
    }
    const cap = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.16, 6), iron);
    cap.position.set(0, 0.5, 0.9);
    lantern.add(cap);
    const finial = new THREE.Mesh(new THREE.SphereGeometry(0.035, 10, 10), iron);
    finial.position.set(0, 0.6, 0.9);
    lantern.add(finial);
    lantern.position.set(-1.55, bandY + 0.55, 0.0);
    root.add(lantern);

    // ---- Neighbouring building to the left (cream, dark door) for street context ----
    const nbX0 = leftEdge - 6.0;
    box(3.2, bandY + 2.9 - G, D, cream, nbX0 - 1.6, (bandY + 2.9 + G) / 2, -D / 2 - 0.02);
    box(3.2, 0.22, 0.5, white, nbX0 - 1.6, bandY + 0.12, 0.06);
    box(1.1, 2.5, 0.06, new THREE.MeshStandardMaterial({ color: 0x3B2A22, roughness: 0.6 }), nbX0 - 1.5, G + 1.25, 0.02);
    box(1.3, 0.12, 0.12, stone, nbX0 - 1.5, G + 2.56, 0.05);
    // downpipe at the corner
    const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, bandY + 2.9 - G, 10), new THREE.MeshStandardMaterial({ color: 0x6E6258, roughness: 0.7 }));
    pipe.position.set(nbX0 + 0.02, (bandY + 2.9 + G) / 2, 0.05);
    root.add(pipe);

    // ---- Street: hexagonal paving + bollard ----
    const street = new THREE.Mesh(new THREE.PlaneGeometry(40, 26), new THREE.MeshStandardMaterial({ map: hexTexture(), roughness: 0.95 }));
    street.rotation.x = -Math.PI / 2;
    street.position.set(0, G, 12.6);
    root.add(street);
    // asphalt strip suggestion in the middle of the street
    const asphalt = new THREE.Mesh(new THREE.PlaneGeometry(40, 3.2), new THREE.MeshStandardMaterial({ color: 0x5D5E63, roughness: 0.95 }));
    asphalt.rotation.x = -Math.PI / 2;
    asphalt.position.set(0, G + 0.004, 5.6);
    root.add(asphalt);
    const bollard = new THREE.Group();
    const bol = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.085, 0.95, 16), iron);
    bol.position.y = 0.475;
    bollard.add(bol);
    const bandMat = new THREE.MeshStandardMaterial({ color: 0xE6E6E2, roughness: 0.5 });
    [0.72, 0.6].forEach(function (by) {
      const b = new THREE.Mesh(new THREE.CylinderGeometry(0.078, 0.078, 0.06, 16), bandMat);
      b.position.y = by; bollard.add(b);
    });
    bollard.position.set(-1.75, G, 1.55);
    root.add(bollard);

// Static warm interior light seen through the closed glass doors.
    // Fades away while the doors open; no additional lights or idle render loop.
    const glowCanvas = canvas(128, 256);
    const glowCtx = glowCanvas.getContext("2d");
    const warm = glowCtx.createRadialGradient(64, 120, 4, 64, 128, 150);
    warm.addColorStop(0, "rgba(255, 239, 195, 1)");
    warm.addColorStop(0.45, "rgba(255, 199, 119, 0.94)");
    warm.addColorStop(1, "rgba(222, 145, 65, 0.86)");
    glowCtx.fillStyle = warm;
    glowCtx.fillRect(0, 0, 128, 256);
    const glowTex = new THREE.CanvasTexture(glowCanvas);
    if (THREE.sRGBEncoding) glowTex.encoding = THREE.sRGBEncoding;
    const glowMat = new THREE.MeshBasicMaterial({
      map: glowTex, transparent: true, opacity: 0.82,
      depthWrite: false, side: THREE.DoubleSide
    });
    const glowPanes = [leftDoor, rightDoor].map(function (pivot) {
      const pane = new THREE.Mesh(new THREE.PlaneGeometry(leafW - 0.14, doorH - 0.14), glowMat);
      pane.position.z = -0.025;
      pivot.children[0].add(pane);
      return pane;
    });

    const raycaster = new THREE.Raycaster();
    const pointerNdc = new THREE.Vector2();
    let anchorListener = null;

    function projectPoint(x, y, z) {
      const q = root.localToWorld(new THREE.Vector3(x, y, z)).project(camera);
      return { x: (q.x * 0.5 + 0.5) * lockedW, y: (-q.y * 0.5 + 0.5) * lockedH };
    }

    function getDoorAnchor() {
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      const y = G + doorH * 0.43;
      const center = projectPoint(0, y, doorZ);
      const top = projectPoint(0, doorTop, doorZ);
      const bottom = projectPoint(0, G, doorZ);
      const left = projectPoint(leftEdge, y, doorZ);
      const right = projectPoint(rightEdge, y, doorZ);

      function screenBounds(obj) {
        const v = new THREE.Box3().setFromObject(obj);
        const xs = [], ys = [];
        [v.min.x, v.max.x].forEach(function (x) {
          [v.min.y, v.max.y].forEach(function (yy) {
            [v.min.z, v.max.z].forEach(function (z) {
              const q = new THREE.Vector3(x, yy, z).project(camera);
              xs.push((q.x * 0.5 + 0.5) * lockedW);
              ys.push((-q.y * 0.5 + 0.5) * lockedH);
            });
          });
        });
        return { left: Math.min.apply(null, xs), right: Math.max.apply(null, xs),
                 top: Math.min.apply(null, ys), bottom: Math.max.apply(null, ys) };
      }
      function localBounds(x0, x1, y0, y1, z0, z1) {
        const xs = [], ys = [];
        [x0, x1].forEach(function (x) {
          [y0, y1].forEach(function (yy) {
            [z0, z1].forEach(function (z) {
              const q = projectPoint(x, yy, z);
              xs.push(q.x); ys.push(q.y);
            });
          });
        });
        return { left: Math.min.apply(null, xs), right: Math.max.apply(null, xs),
                 top: Math.min.apply(null, ys), bottom: Math.max.apply(null, ys) };
      }
      const frame = localBounds(leftEdge - jambW - 0.1, rightEdge + jambW + 0.1,
                                G, doorTop + 0.3, 0, 0.16);
      // Keep the lower threshold clear as well.
      frame.left = Math.min(frame.left, localBounds(-doorW / 2 - 0.25, doorW / 2 + 0.25, G, G + 0.08, -0.175, 0.575).left);
      frame.right = Math.max(frame.right, localBounds(-doorW / 2 - 0.25, doorW / 2 + 0.25, G, G + 0.08, -0.175, 0.575).right);
      const windowOuter = winW / 2 + tf + 0.06;
      return {
        x: center.x, y: center.y, width: lockedW, height: lockedH,
        door: { left: left.x, right: right.x, top: top.y, bottom: bottom.y },
        frame: frame,
        signs: [screenBounds(sign), screenBounds(tag)],
        plaque: screenBounds(plaque),
        window: localBounds(winX - windowOuter, winX + windowOuter, winBottom - 0.1, winBottom + winH + tf, 0, 0.14),
        number: screenBounds(num),
        minor: [screenBounds(hatch), screenBounds(bollard)]
      };
    }

    function hitTestDoor(clientX, clientY) {
      if (currentProgress > 0.0005) return false;
      const rect = canvasEl.getBoundingClientRect();
      if (!rect.width || !rect.height) return false;
      pointerNdc.set(
        ((clientX - rect.left) / rect.width) * 2 - 1,
        -((clientY - rect.top) / rect.height) * 2 + 1
      );
      camera.updateMatrixWorld();
      scene.updateMatrixWorld();
      raycaster.setFromCamera(pointerNdc, camera);
      const hits = raycaster.intersectObjects(root.children, true);
      for (let i = 0; i < hits.length; i++) {
        const obj = hits[i].object;
        if (obj === sign || obj === tag) continue;
        let visible = true;
        for (let p = obj; p; p = p.parent) {
          if (!p.visible) { visible = false; break; }
        }
        if (!visible) continue;
        for (let p = obj; p; p = p.parent) {
          if (p === leftDoor || p === rightDoor) return true;
        }
        return false;
      }
      return false;
    }


    let currentProgress = -1;
    let portrait = false;
    let lockedW = 0;
    let lockedH = 0;
    let viewOffsetActive = false;

    function resize() {
      const stageEl = canvasEl.closest ? canvasEl.closest(".walkthrough-stage") : null;
      const w = (stageEl && stageEl.offsetWidth) || canvasEl.clientWidth || window.innerWidth;
      const h = (stageEl && stageEl.offsetHeight) || canvasEl.clientHeight || window.innerHeight;
      if (w <= 0 || h <= 0) return;
      lockedW = w;
      lockedH = h;
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      portrait = w / h < 0.8;
      camera.fov = portrait ? 66 : 40;
      if (!portrait && viewOffsetActive) {
        camera.clearViewOffset();
        viewOffsetActive = false;
      }
      camera.updateProjectionMatrix();
      currentProgress = -1;
    }
    resize();
    let lastResizeW = window.innerWidth;
    window.addEventListener("resize", function () {
      // Strictly ignore height-only resizes (iOS Safari toolbar show/hide)
      if (window.innerWidth === lastResizeW) return;
      lastResizeW = window.innerWidth;
      resize();
    });

    function clamp01(v) { return Math.max(0, Math.min(1, v)); }
    function smoothstep(a, b, v) { const t = clamp01((v - a) / (b - a)); return t * t * (3 - 2 * t); }

    const camTarget = new THREE.Vector3();
    function renderAt(progress, force) {
      const p = clamp01(progress);
      if (!force && Math.abs(p - currentProgress) < 0.00005) return;
      currentProgress = p;

      // doors swing inward
      const open = smoothstep(0.16, 0.62, p);
      const maxA = Math.PI * 0.52;
      leftDoor.rotation.y = -open * maxA;
      rightDoor.rotation.y = open * maxA;
      glowMat.opacity = 0.82 * (1 - smoothstep(0, 0.48, p));
      glowPanes.forEach(function (pane) { pane.visible = glowMat.opacity > 0.001; });

      // camera: establishing view -> approach -> pass through the doorway
      const walk = smoothstep(0.2, 1.0, p);
      const startZ = portrait ? 16.5 : 11.2;
      const startX = portrait ? 2.45 : 1.45;
      const startY = portrait ? 0.5 : 0.95;
      const endZ = -0.75;
      // ease toward the door axis as we approach
      const axis = smoothstep(0.2, 0.75, p);
      camera.position.z = startZ + (endZ - startZ) * walk;
      camera.position.x = startX + (0 - startX) * axis;
      camera.position.y = startY + (G + 1.55 - startY) * walk;
      camTarget.set(
        (portrait ? 2.45 : 1.35) * (1 - axis),
        (portrait ? 0.3 : 0.7) + ((G + 1.45) - (portrait ? 0.3 : 0.7)) * walk,
        -3
      );
      camera.lookAt(camTarget);
      // Portrait: lift the establishing view using cached dimensions (zero layout read in rAF)
      if (portrait && lockedW > 0 && lockedH > 0) {
        const shift = 0.18 * (1 - smoothstep(0.02, 0.5, p));
        if (shift > 0.0005) {
          camera.setViewOffset(lockedW, lockedH, 0, shift * lockedH, lockedW, lockedH);
          viewOffsetActive = true;
        } else if (viewOffsetActive) {
          camera.clearViewOffset();
          viewOffsetActive = false;
        }
      }
      renderer.render(scene, camera);
      if (p === 0 && anchorListener) anchorListener(getDoorAnchor());
    }
    renderAt(0, true);

    return {
      renderAt: renderAt, resize: resize, signsReady: function () { return signsReady; },
      getDoorAnchor: getDoorAnchor, hitTestDoor: hitTestDoor,
      onDoorAnchor: function (fn) {
        anchorListener = fn;
        if (currentProgress === 0 && fn) fn(getDoorAnchor());
      }
    };
  }

  window.initHostalDoorScene = initDoorScene;
})();
