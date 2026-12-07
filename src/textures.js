import * as THREE from "three";
import { mulberry32 } from "./palette.js";

function makeCanvas(w, h) {
  const c = document.createElement("canvas");
  c.width = w;
  c.height = h;
  return c;
}

function toTexture(canvas, { srgb = true, repeatX = 1, repeatY = 1, wrapClamp = false } = {}) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = wrapClamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.wrapT = wrapClamp ? THREE.ClampToEdgeWrapping : THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

function paintPaperGrain(ctx, w, h, seed, alpha = 0.08) {
  const rng = mulberry32(seed);
  for (let i = 0; i < 4200; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const r = 0.6 + rng() * 1.6;
    ctx.fillStyle = rng() > 0.5 ? `rgba(255,250,240,${alpha})` : `rgba(28,32,42,${alpha * 1.15})`;
    ctx.fillRect(x, y, r, r);
  }
  ctx.lineWidth = 0.7;
  for (let i = 0; i < 240; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 6 + rng() * 16;
    const ang = rng() * Math.PI * 2;
    ctx.strokeStyle = `rgba(34,40,54,${alpha * 0.75})`;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(ang) * len, y + Math.sin(ang) * len);
    ctx.stroke();
  }
}

function paintCrosshatch(ctx, w, h, seed, density = 120, inkAlpha = 0.14) {
  const rng = mulberry32(seed + 77);
  ctx.lineWidth = 1.0;
  ctx.strokeStyle = `rgba(14,18,26,${inkAlpha})`;
  for (let i = 0; i < density; i++) {
    const x = rng() * w;
    const y = rng() * h;
    const len = 18 + rng() * 48;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len * 0.75, y + len * 0.65);
    ctx.stroke();
  }
}

export function createTextures() {
  // 1. Neutral Cream Cold-Pressed Paper Tooth (tints cleanly with material.color!)
  const paperC = makeCanvas(512, 512);
  const pCtx = paperC.getContext("2d");
  const grad = pCtx.createLinearGradient(0, 0, 0, 512);
  grad.addColorStop(0, "#f2ece1");
  grad.addColorStop(1, "#dad2c4");
  pCtx.fillStyle = grad;
  pCtx.fillRect(0, 0, 512, 512);
  paintPaperGrain(pCtx, 512, 512, 101, 0.10);
  paintCrosshatch(pCtx, 512, 512, 101, 110, 0.10);

  const paperBumpC = makeCanvas(512, 512);
  const pbCtx = paperBumpC.getContext("2d");
  pbCtx.fillStyle = "#808080";
  pbCtx.fillRect(0, 0, 512, 512);
  paintPaperGrain(pbCtx, 512, 512, 102, 0.28);

  // 2. Wet Brick Wall + Weather Streaks (clean, non-repetitive)
  const brickC = makeCanvas(512, 512);
  const bCtx = brickC.getContext("2d");
  bCtx.fillStyle = "#1b212e";
  bCtx.fillRect(0, 0, 512, 512);
  const rngB = mulberry32(203);
  const rows = 16;
  const cols = 8;
  const bh = 512 / rows;
  const bw = 512 / cols;
  for (let r = 0; r < rows; r++) {
    const off = (r % 2) * (bw * 0.5);
    for (let c = -1; c <= cols; c++) {
      const shade = 44 + Math.floor(rngB() * 24);
      bCtx.fillStyle = `rgb(${shade}, ${shade + 8}, ${shade + 20})`;
      bCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh - 4);
      if (rngB() > 0.70) {
        bCtx.fillStyle = "rgba(9, 11, 16, 0.24)";
        bCtx.fillRect(c * bw + off + 2, r * bh + 2, bw - 4, bh * 0.45);
      }
    }
  }
  for (let i = 0; i < 42; i++) {
    const x = rngB() * 512;
    const h = 80 + rngB() * 260;
    const g = bCtx.createLinearGradient(x, 0, x, h);
    g.addColorStop(0, "rgba(8,10,14,0.38)");
    g.addColorStop(1, "rgba(8,10,14,0)");
    bCtx.fillStyle = g;
    bCtx.fillRect(x, 0, 3 + rngB() * 7, h);
  }
  paintCrosshatch(bCtx, 512, 512, 204, 150, 0.22);

  // 3. Wet Cobblestone Albedo + Puddle Roughness Map
  const cobC = makeCanvas(512, 512);
  const cCtx = cobC.getContext("2d");
  const cobRoughC = makeCanvas(512, 512);
  const crCtx = cobRoughC.getContext("2d");

  cCtx.fillStyle = "#121720";
  cCtx.fillRect(0, 0, 512, 512);
  crCtx.fillStyle = "#343434";
  crCtx.fillRect(0, 0, 512, 512);

  const rngC = mulberry32(309);
  for (let r = 0; r < 14; r++) {
    const y = r * (512 / 14);
    const offset = (r % 2) * 18;
    for (let c = -1; c < 12; c++) {
      const x = c * (512 / 11) + offset;
      const w = 36 + rngC() * 8;
      const h = 28 + rngC() * 5;
      const lum = 40 + Math.floor(rngC() * 24);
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
  for (let i = 0; i < 6; i++) {
    const px = 70 + rngC() * 370;
    const py = 70 + rngC() * 370;
    const rx = 55 + rngC() * 75;
    const ry = 30 + rngC() * 45;
    const gP = crCtx.createRadialGradient(px, py, 4, px, py, rx);
    gP.addColorStop(0, "rgba(15,15,15,0.95)");
    gP.addColorStop(1, "rgba(15,15,15,0)");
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
    const v = Math.floor(38 + wave * 34);
    tCtx.fillStyle = `rgb(${v}, ${v + 7}, ${v + 15})`;
    tCtx.fillRect(x, 0, 1, 512);
    const bv = Math.floor(60 + wave * 150);
    tbCtx.fillStyle = `rgb(${bv},${bv},${bv})`;
    tbCtx.fillRect(x, 0, 1, 512);
  }
  paintPaperGrain(tCtx, 512, 512, 412, 0.08);
  const rngT = mulberry32(415);
  for (let i = 0; i < 18; i++) {
    const rx = rngT() * 512;
    const ry = rngT() * 512;
    const rg = tCtx.createRadialGradient(rx, ry, 2, rx, ry, 34);
    rg.addColorStop(0, "rgba(138, 82, 42, 0.38)");
    rg.addColorStop(1, "rgba(138, 82, 42, 0)");
    tCtx.fillStyle = rg;
    tCtx.fillRect(rx - 36, ry - 36, 72, 72);
  }

  // 5. Kite Organic Stitched Shadow Patchwork (angled silhouette scraps + diagonal golden seams!)
  const kiteC = makeCanvas(512, 512);
  const kCtx = kiteC.getContext("2d");
  const kiteEmC = makeCanvas(512, 512);
  const keCtx = kiteEmC.getContext("2d");

  kCtx.fillStyle = "#161d2b";
  kCtx.fillRect(0, 0, 512, 512);
  keCtx.fillStyle = "#000000";
  keCtx.fillRect(0, 0, 512, 512);

  const patchPolys = [
    [[0, 0], [210, 0], [180, 155], [0, 185]],
    [[210, 0], [390, 0], [340, 140], [180, 155]],
    [[390, 0], [512, 0], [512, 175], [340, 140]],
    [[0, 185], [180, 155], [225, 320], [95, 360], [0, 310]],
    [[180, 155], [340, 140], [385, 295], [225, 320]],
    [[340, 140], [512, 175], [512, 345], [385, 295]],
    [[0, 310], [95, 360], [130, 512], [0, 512]],
    [[95, 360], [225, 320], [295, 512], [130, 512]],
    [[225, 320], [385, 295], [512, 345], [512, 512], [295, 512]],
  ];

  const patchShades = ["#0c1018", "#1c2434", "#121722", "#222b3d", "#0e131c"];
  patchPolys.forEach((poly, idx) => {
    kCtx.fillStyle = patchShades[idx % patchShades.length];
    kCtx.beginPath();
    kCtx.moveTo(poly[0][0], poly[0][1]);
    for (let i = 1; i < poly.length; i++) kCtx.lineTo(poly[i][0], poly[i][1]);
    kCtx.closePath();
    kCtx.fill();

    const cx = poly.reduce((a, p) => a + p[0], 0) / poly.length;
    const cy = poly.reduce((a, p) => a + p[1], 0) / poly.length;
    kCtx.fillStyle = "rgba(6, 8, 12, 0.55)";
    kCtx.beginPath();
    kCtx.arc(cx, cy - 12, 13, 0, Math.PI * 2);
    kCtx.ellipse(cx, cy + 18, 18, 22, 0, 0, Math.PI * 2);
    kCtx.fill();

    for (let i = 0; i < poly.length; i++) {
      const a = poly[i];
      const b = poly[(i + 1) % poly.length];
      const dx = b[0] - a[0];
      const dy = b[1] - a[1];
      const len = Math.hypot(dx, dy);
      if (len < 15) continue;
      const nx = (-dy / len) * 6.5;
      const ny = (dx / len) * 6.5;
      const steps = Math.max(3, Math.floor(len / 18));
      for (let s = 1; s < steps; s++) {
        const u = s / steps;
        const px = a[0] + dx * u;
        const py = a[1] + dy * u;
        for (const ctx of [kCtx, keCtx]) {
          ctx.strokeStyle = ctx === keCtx ? "#e89f38" : "#f4b456";
          ctx.lineWidth = ctx === keCtx ? 2.4 : 2.0;
          ctx.beginPath();
          ctx.moveTo(px - nx, py - ny);
          ctx.lineTo(px + nx, py + ny);
          ctx.stroke();
        }
      }
    }
  });
  paintPaperGrain(kCtx, 512, 512, 556, 0.06);

  // 6. Linen Bedsheet Texture
  const linenC = makeCanvas(256, 256);
  const lCtx = linenC.getContext("2d");
  lCtx.fillStyle = "#e3dbd0";
  lCtx.fillRect(0, 0, 256, 256);
  paintPaperGrain(lCtx, 256, 256, 610, 0.08);
  lCtx.strokeStyle = "rgba(44, 53, 69, 0.25)";
  lCtx.lineWidth = 4;
  lCtx.strokeRect(6, 6, 244, 244);

  // 7. Radial Soft Glow Sprite
  const glowC = makeCanvas(256, 256);
  const gCtx = glowC.getContext("2d");
  const gg = gCtx.createRadialGradient(128, 128, 0, 128, 128, 128);
  gg.addColorStop(0, "rgba(255, 226, 152, 1.0)");
  gg.addColorStop(0.28, "rgba(244, 169, 64, 0.52)");
  gg.addColorStop(0.68, "rgba(244, 169, 64, 0.12)");
  gg.addColorStop(1, "rgba(244, 169, 64, 0.0)");
  gCtx.fillStyle = gg;
  gCtx.fillRect(0, 0, 256, 256);

  // 8. Soft Feathered Light Beam Alpha Map (opaque grayscale over #000000 so WebGL alphaMap reads green channel cleanly!)
  const beamC = makeCanvas(256, 256);
  const bmCtx = beamC.getContext("2d");
  bmCtx.fillStyle = "#000000";
  bmCtx.fillRect(0, 0, 256, 256);
  const bmGradV = bmCtx.createLinearGradient(0, 0, 0, 256);
  bmGradV.addColorStop(0.0, "#000000");
  bmGradV.addColorStop(0.14, "#ffffff");
  bmGradV.addColorStop(0.55, "#787878");
  bmGradV.addColorStop(1.0, "#000000");
  bmCtx.fillStyle = bmGradV;
  bmCtx.fillRect(0, 0, 256, 256);

  // Multiply with horizontal center bell curve so side edges fade smoothly to black
  bmCtx.globalCompositeOperation = "multiply";
  const bmGradH = bmCtx.createLinearGradient(0, 0, 256, 0);
  bmGradH.addColorStop(0.0, "#000000");
  bmGradH.addColorStop(0.25, "#9a9a9a");
  bmGradH.addColorStop(0.50, "#ffffff");
  bmGradH.addColorStop(0.75, "#9a9a9a");
  bmGradH.addColorStop(1.0, "#000000");
  bmCtx.fillStyle = bmGradH;
  bmCtx.fillRect(0, 0, 256, 256);
  bmCtx.globalCompositeOperation = "source-over";

  // 9. Layered Smog Cloud Card
  const smogC = makeCanvas(512, 256);
  const sCtx = smogC.getContext("2d");
  sCtx.clearRect(0, 0, 512, 256);
  const rngS = mulberry32(701);
  for (let i = 0; i < 24; i++) {
    const cx = 40 + rngS() * 432;
    const cy = 60 + rngS() * 140;
    const r = 45 + rngS() * 75;
    const sg = sCtx.createRadialGradient(cx, cy, 4, cx, cy, r);
    sg.addColorStop(0, "rgba(46, 54, 72, 0.88)");
    sg.addColorStop(0.6, "rgba(28, 35, 48, 0.56)");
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
    kiteMap: toTexture(kiteC, { srgb: true, wrapClamp: true }),
    kiteEmissive: toTexture(kiteEmC, { srgb: true, wrapClamp: true }),
    linenMap: toTexture(linenC, { srgb: true }),
    glowMap: toTexture(glowC, { srgb: true, wrapClamp: true }),
    beamMap: toTexture(beamC, { srgb: false, wrapClamp: true }),
    smogMap: toTexture(smogC, { srgb: true, wrapClamp: true }),
  };
}
