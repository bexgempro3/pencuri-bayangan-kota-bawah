import * as THREE from "three";
import { mulberry32 } from "./palette.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1 } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function paintPaperGrain(ctx, w, h, seed, alpha = 0.09) {
  const rng = mulberry32(seed);
  for (let i = 0; i < 4200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 1.6;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,248,232,${alpha})` : `rgba(6,8,12,${alpha * 1.4})`;
    ctx.fillRect(x, y, r, r);
  }
  // Subtle paper fibers
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 220; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 6 + rng() * 16;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle = `rgba(18,22,32,${alpha * 0.85})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

function paintCrosshatch(ctx, w, h, seed, density = 140, inkAlpha = 0.24) {
  const rng = mulberry32(seed + 77);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = `rgba(9,11,16,${inkAlpha})`;
  for (let i = 0; i < density; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 18 + rng() * 54;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.75, y + len * 0.65);
    ctx.stroke();
    if (rng() > 0.62) {
      ctx.beginPath();
      ctx.moveTo(x + len * 0.55, y);
      ctx.lineTo(x - len * 0.2, y + len * 0.75);
      ctx.stroke();
    }
  }
}

export function createTextures() {
  // 1. Cardboard / Inked Gouache Paper (albedo + bump)
  const paperC = makeCanvas(512, 512);
  const pCtx = paperC.getContext("2d");
  const grad = pCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#384356");
  grad.addColorStop(1, "#202733");
  pCtx.fillStyle = grad;
  pCtx.fillRect(0, 0, 512, 512);
  paintPaperGrain(pCtx, 512, 512, 101, 0.11);
  paintCrosshatch(pCtx, 512, 512, 101, 180, 0.22);

  const paperBumpC = makeCanvas(512, 512);
  const pbCtx = paperBumpC.getContext("2d");
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 512, 512);
  paintPaperGrain(pbCtx, 512, 512, 102, 0.28);

  // 2. Wet Brick Wall + Weather Streaks + Torn Notice
  const brickC = makeCanvas(512, 512);
  const bCtx = brickC.getContext("2d");
  bCtx.fillStyle = "#222938";
  bCtx.fillRect(0, 0, 512, 512);
  const rngB = mulberry32(203);
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 34 + Math.floor(rngB() * 20);
      bCtx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 20})`;
      bCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      if (rngB() > 0.72) {
        bCtx.fillStyle = "rgba(9, 11, 16, 0.26)";
        bCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh * 0.45);
      }
    }
  }
  // Vertical rain grime streaks
  for (let i = 0; i < 48; i++) {
    const x = rngB() * 512;
    const h = 80 + rngB() * 280;
    const g = bCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, "rgba(8,10,14,0.42)");
    g.addColorStop(1, "rgba(8,10,14,0)");
    bCtx.fillStyle = g;
    bCtx.fillRect(x, 0, 3 + rngB() * 7, h);
  }
  paintCrosshatch(bCtx, 512, 512, 204, 150, 0.20);
  // Tattered poster accent on brick
  bCtx.fillStyle = "#cfc3b0";
  bCtx.fillRect(324, 240, 62, 84);
  bCtx.fillStyle = "#141923";
  bCtx.fillRect(334, 256, 42, 8);
  bCtx.fillRect(334, 274, 34, 5);
  bCtx.fillRect(334, 286, 40, 5);

  // 3. Wet Cobblestone Albedo + Puddle Roughness Map
  const cobC = makeCanvas(512, 512);
  const cCtx = cobC.getContext("2d");
  const cobRoughC = makeCanvas(512, 512);
  const crCtx = cobRoughC.getContext("2d");

  cCtx.fillStyle = "#10141c";
  cCtx.fillRect(0, 0, 512, 512);
  crCtx.fillStyle = "#363636"; // dark = wet specular mortar
  crCtx.fillRect(0, 0, 512, 512);

  const rngC = mulberry32(309);
  for (let r = 0; r < 14; r++) {
    const y = r * (512 / 14);
    const offset = (r % 2) * 18;
    for (let c = -1; c < 12; c++) {
      const x = c * (512 / 11) + offset;
      const w = 36 + rngC() * 8;
      const h = 28 + rngC() * 5;
      const lum = 36 + Math.floor(rngC() * 22);
      cCtx.fillStyle = `rgb(${lum}, ${lum + 7}, ${lum + 16})`;
      cCtx.beginPath();
      cCtx.roundRect(x + 2, y + 2, w, h, 7);
      cCtx.fill();

      const rough = Math.floor(95 + rngC() * 75);
      crCtx.fillStyle = `rgb(${rough},${rough},${rough})`;
      crCtx.beginPath();
      crCtx.roundRect(x + 2, y + 2, w, h, 7);
      crCtx.fill();
    }
  }
  // Puddle mirror patches (low roughness = bright specular amber reflections)
  for (let i = 0; i < 6; i++) {
    const px = 70 + rngC() * 370;
    const py = 70 + rngC() * 370;
    const rx = 50 + rngC() * 75;
    const ry = 28 + rngC() * 44;
    const gP = crCtx.createRadialGradient(px, py, 4, px, py, rx);
    gP.addColorStop(0, "rgba(18,18,18,0.95)");
    gP.addColorStop(1, "rgba(18,18,18,0)");
    crCtx.fillStyle = gP;
    crCtx.beginPath();
    crCtx.ellipse(px, py, rx, ry, 0, 0, Math.PI * 2);
    crCtx.fill();
  }

  // 4. Corrugated Tin Roof (albedo + bump)
  const tinC = makeCanvas(512, 512);
  const tCtx = tinC.getContext("2d");
  const tinBumpC = makeCanvas(512, 512);
  const tbCtx = tinBumpC.getContext("2d");
  for (let x = 0; x < 512; x++) {
    const wave = 0.5 + 0.5 * Math.sin((x / 512) * Math.PI * 2 * 24);
    const v = Math.floor(32 + wave * 28);
    tCtx.fillStyle = `rgb(${v}, ${v + 6}, ${v + 13})`;
    tCtx.fillRect(x, 0, 1, 512);
    const bv = Math.floor(60 + wave * 150);
    tbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    tbCtx.fillRect(x, 0, 1, 512);
  }
  paintPaperGrain(tCtx, 512, 512, 412, 0.08);
  // Subtle rust blotches
  const rngT = mulberry32(415);
  for (let i = 0; i < 18; i++) {
    const rx = rngT() * 512;
    const ry = rngT() * 512;
    const rg = tCtx.createRadialGradient(rx, ry, 2, rx, ry, 34);
    rg.addColorStop(0, "rgba(128, 76, 38, 0.35)");
    rg.addColorStop(1, "rgba(128, 76, 38, 0)");
    tCtx.fillStyle = rg;
    tCtx.fillRect(rx - 36, ry - 36, 72, 72);
  }

  // 5. Kite Stitched Shadow Patchwork (albedo + golden stitch emissive)
  const kiteC = makeCanvas(512, 512);
  const kCtx = kiteC.getContext("2d");
  const kiteEmC = makeCanvas(512, 512);
  const keCtx = kiteEmC.getContext("2d");
  kCtx.fillStyle = "#10141c";
  kCtx.fillRect(0, 0, 512, 512);
  keCtx.fillStyle = "#000000";
  keCtx.fillRect(0, 0, 512, 512);

  const rngK = mulberry32(555);
  // Subtle torn silhouette patches
  for (let i = 0; i < 16; i++) {
    const x = rngK() * 440;
    const y = rngK() * 440;
    const w = 60 + rngK() * 90;
    const h = 60 + rngK() * 90;
    kCtx.fillStyle = i % 2 === 0 ? "#090b10" : "#181f2c";
    kCtx.fillRect(x, y, w, h);
    // Gold X-stitches along patch border
    keCtx.strokeStyle = "#f4a940";
    keCtx.lineWidth = 3;
    kCtx.strokeStyle = "#f4a940";
    kCtx.lineWidth = 2.5;
    for (let s = 0; s < w; s += 14) {
      for (const ctx of [kCtx, keCtx]) {
        ctx.beginPath();
        ctx.moveTo(x + s, y - 4);
        ctx.lineTo(x + s + 8, y + 4);
        ctx.moveTo(x + s + 8, y - 4);
        ctx.lineTo(x + s, y + 4);
        ctx.stroke();
      }
    }
  }
  paintPaperGrain(kCtx, 512, 512, 556, 0.06);

  // 6. Linen Bedsheet Texture (for rooftop clotheslines)
  const linenC = makeCanvas(256, 256);
  const lCtx = linenC.getContext("2d");
  lCtx.fillStyle = "#d8cfc2";
  lCtx.fillRect(0, 0, 256, 256);
  paintPaperGrain(lCtx, 256, 256, 610, 0.08);
  lCtx.strokeStyle = "rgba(44, 53, 69, 0.25)";
  lCtx.lineWidth = 4;
  lCtx.strokeRect(6, 6, 244, 244);

  // 7. Radial Soft Glow Sprite
  const glowC = makeCanvas(256, 256);
  const gCtx = glowC.getContext("2d");
  const gg = gCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gg.addColorStop(0, "rgba(255, 224, 148, 1.0)");
  gg.addColorStop(0.25, "rgba(244, 169, 64, 0.55)");
  gg.addColorStop(0.65, "rgba(244, 169, 64, 0.14)");
  gg.addColorStop(1, "rgba(244, 169, 64, 0.0)");
  gCtx.fillStyle = gg;
  gCtx.fillRect(0, 0, 256, 256);

  // 8. Layered Smog Cloud Card
  const smogC = makeCanvas(512, 256);
  const sCtx = smogC.getContext("2d");
  sCtx.clearRect(0, 0, 512, 256);
  const rngS = mulberry32(701);
  for (let i = 0; i < 24; i++) {
    const cx = 40 + rngS() * 432;
    const cy = 60 + rngS() * 140;
    const r = 45 + rngS() * 75;
    const sg = sCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    sg.addColorStop(0, "rgba(38, 46, 62, 0.85)");
    sg.addColorStop(0.6, "rgba(26, 32, 44, 0.55)");
    sg.addColorStop(1, "rgba(20, 25, 35, 0.0)");
    sCtx.fillStyle = sg;
    sCtx.beginPath();
    sCtx.arc(cx, cy, r, 0, Math.PI * 2);
    sCtx.fill();
  }

  return {
    paperMap: toTexture(paperC, { srgb: true }),
    paperBump: toTexture(paperBumpC, { srgb: false }),
    brickMap: toTexture(brickC, { srgb: true, repeatX: 2, repeatY: 2 }),
    cobbleMap: toTexture(cobC, { srgb: true, repeatX: 5, repeatY: 4 }),
    cobbleRough: toTexture(cobRoughC, { srgb: false, repeatX: 5, repeatY: 4 }),
    tinMap: toTexture(tinC, { srgb: true, repeatX: 2, repeatY: 2 }),
    tinBump: toTexture(tinBumpC, { srgb: false, repeatX: 2, repeatY: 2 }),
    kiteMap: toTexture(kiteC, { srgb: true }),
    kiteEmissive: toTexture(kiteEmC, { srgb: true }),
    linenMap: toTexture(linenC, { srgb: true }),
    glowMap: toTexture(glowC, { srgb: true }),
    smogMap: toTexture(smogC, { srgb: true }),
  };
}
