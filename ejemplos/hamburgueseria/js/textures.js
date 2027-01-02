import * as THREE from "three";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return { canvas: c, ctx: c.getContext("2d") };
}

function finalizeTexture(canvas, isColor = true) {
  const tex = new THREE.CanvasTexture(canvas);
  if (isColor) tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.needsUpdate = true;
  return tex;
}

export function createBriocheTextures() {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  // Warm golden-amber brioche gradient from crown to pale waist
  const grad = ctx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0.0, "#7b340c");
  grad.addColorStop(0.28, "#b85f1b");
  grad.addColorStop(0.62, "#d88a36");
  grad.addColorStop(0.86, "#e8be7d");
  grad.addColorStop(1.0, "#edd09f");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  // Subtle baked crust mottling
  for (let i = 0; i < 1600; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 2 + Math.random() * 14;
    ctx.fillStyle = Math.random() > 0.5 ? "rgba(110, 42, 10, 0.05)" : "rgba(255, 224, 165, 0.05)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  // Bump map
  const { canvas: b, ctx: bctx } = makeCanvas(256, 256);
  bctx.fillStyle = "#808080";
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 2400; i++) {
    const v = 105 + Math.floor(Math.random() * 48);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.fillRect(Math.random() * 256, Math.random() * 256, 3, 3);
  }

  return {
    map: finalizeTexture(c, true),
    bumpMap: finalizeTexture(b, false),
  };
}

export function createPattyTextures(isVeggie = false) {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = isVeggie ? "#6f4a24" : "#3a1b10";
  ctx.fillRect(0, 0, 512, 512);

  const colors = isVeggie
    ? ["#8a5d2d", "#5c3b1b", "#a97b3b", "#4b6b2c", "#3e2712"]
    : ["#230e08", "#4d2315", "#65311c", "#1a0a05", "#7a3e23"];

  for (let i = 0; i < 3200; i++) {
    const x = Math.random() * 512;
    const y = Math.random() * 512;
    const r = 1.5 + Math.random() * 9;
    ctx.fillStyle = colors[Math.floor(Math.random() * colors.length)];
    ctx.globalAlpha = 0.45 + Math.random() * 0.45;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;

  // Crispy seared char flecks
  for (let i = 0; i < 400; i++) {
    ctx.fillStyle = isVeggie ? "rgba(42, 24, 10, 0.35)" : "rgba(18, 6, 3, 0.55)";
    ctx.beginPath();
    ctx.arc(Math.random() * 512, Math.random() * 512, 2 + Math.random() * 6, 0, Math.PI * 2);
    ctx.fill();
  }

  const { canvas: b, ctx: bctx } = makeCanvas(256, 256);
  bctx.fillStyle = "#666";
  bctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 3000; i++) {
    const v = 40 + Math.floor(Math.random() * 190);
    bctx.fillStyle = `rgb(${v},${v},${v})`;
    bctx.beginPath();
    bctx.arc(Math.random() * 256, Math.random() * 256, 1 + Math.random() * 4, 0, Math.PI * 2);
    bctx.fill();
  }

  return {
    map: finalizeTexture(c, true),
    bumpMap: finalizeTexture(b, false),
  };
}

export function createTomatoTexture() {
  const { canvas: c, ctx } = makeCanvas(256, 256);
  const cx = 128;
  const cy = 128;
  const g = ctx.createRadialGradient(cx, cy, 10, cx, cy, 128);
  g.addColorStop(0, "#e6523e");
  g.addColorStop(0.65, "#c9271b");
  g.addColorStop(0.92, "#a91c14");
  g.addColorStop(1, "#7d120c");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);

  // Seed pockets
  ctx.fillStyle = "rgba(130, 18, 12, 0.65)";
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    ctx.save();
    ctx.translate(cx + Math.cos(a) * 58, cy + Math.sin(a) * 58);
    ctx.rotate(a);
    ctx.beginPath();
    ctx.ellipse(0, 0, 24, 15, 0, 0, Math.PI * 2);
    ctx.fill();
    // Seeds
    ctx.fillStyle = "#f2d68a";
    for (let s = -1; s <= 1; s++) {
      ctx.beginPath();
      ctx.ellipse(s * 7, (s % 2) * 4, 3.2, 1.8, 0.3, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.fillStyle = "rgba(130, 18, 12, 0.65)";
    ctx.restore();
  }
  return finalizeTexture(c, true);
}

export function createBaconTexture() {
  const { canvas: c, ctx } = makeCanvas(256, 128);
  ctx.fillStyle = "#6e1f16";
  ctx.fillRect(0, 0, 256, 128);
  const bands = [
    { y: 16, h: 18, col: "#e9c5a2" },
    { y: 42, h: 24, col: "#85281c" },
    { y: 74, h: 16, col: "#dfaf82" },
    { y: 98, h: 18, col: "#56160f" },
  ];
  for (const band of bands) {
    ctx.fillStyle = band.col;
    ctx.beginPath();
    ctx.moveTo(0, band.y);
    for (let x = 0; x <= 256; x += 16) {
      ctx.lineTo(x, band.y + Math.sin(x * 0.05) * 6);
    }
    for (let x = 256; x >= 0; x -= 16) {
      ctx.lineTo(x, band.y + band.h + Math.cos(x * 0.04) * 5);
    }
    ctx.closePath();
    ctx.fill();
  }
  return finalizeTexture(c, true);
}

export function createPlanchaTextures() {
  const { canvas: c, ctx } = makeCanvas(512, 512);
  ctx.fillStyle = "#181412";
  ctx.fillRect(0, 0, 512, 512);

  // Warm heat glow in center of cast-iron plancha
  const g = ctx.createRadialGradient(256, 256, 20, 256, 256, 240);
  g.addColorStop(0, "rgba(232, 92, 26, 0.36)");
  g.addColorStop(0.55, "rgba(120, 42, 14, 0.14)");
  g.addColorStop(1, "rgba(13, 10, 8, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);

  // Cast-iron grain + grill sear streaks
  for (let i = 0; i < 2500; i++) {
    const v = 18 + Math.floor(Math.random() * 28);
    ctx.fillStyle = `rgba(${v},${v - 3},${v - 5},0.35)`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 4, 2);
  }
  return finalizeTexture(c, true);
}

export function createEmberSprite() {
  const { canvas: c, ctx } = makeCanvas(64, 64);
  const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 30);
  g.addColorStop(0, "rgba(255, 220, 150, 1)");
  g.addColorStop(0.35, "rgba(238, 114, 38, 0.7)");
  g.addColorStop(1, "rgba(238, 114, 38, 0)");
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 64);
  return finalizeTexture(c, true);
}
