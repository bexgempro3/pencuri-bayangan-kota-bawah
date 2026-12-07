import { mulberry32, clamp, smoothstep } from "./palette.js";

function parseVttTime(str) {
  const m = str.trim().match(/(?:(\d+):)?(\d+):(\d+(?:\.\d+)?)/);
  if (!m) return 0;
  return Number(m[1] || 0) * 3600 + Number(m[2]) * 60 + Number(m[3]);
}

export function parseVtt(vttText) {
  const blocks = String(vttText).replace(/\r\n/g, "\n").split(/\n{2,}/);
  const cues = [];
  for (const b of blocks) {
    const lines = b.trim().split("\n");
    const timeIdx = lines.findIndex((l) => l.includes("-->"));
    if (timeIdx === -1) continue;
    const [sStr, eStr] = lines[timeIdx].split("-->");
    const text = lines.slice(timeIdx + 1).join("\n").trim();
    if (text) {
      cues.push({ start: parseVttTime(sStr), end: parseVttTime(eStr), text });
    }
  }
  return cues;
}

export function createOverlay(canvas, cues = []) {
  const ctx = canvas.getContext("2d");
  const W = canvas.width;
  const H = canvas.height;
  const rng = mulberry32(4242);

  // Pre-seeded deterministic rain particles & floating dawn motes
  const rainDrops = Array.from({ length: 165 }, () => ({
    x0: rng() * (W + 300) - 150,
    y0: rng() * H,
    speed: 620 + rng() * 440,
    len: 14 + rng() * 24,
    alpha: 0.14 + rng() * 0.24,
    width: rng() > 0.7 ? 1.5 : 0.9,
  }));

  const dawnMotes = Array.from({ length: 48 }, () => ({
    x0: rng() * W,
    y0: rng() * H,
    r: 1.4 + rng() * 2.6,
    speedY: 16 + rng() * 22,
    swayAmp: 12 + rng() * 18,
    phase: rng() * Math.PI * 2,
  }));

  const vignette = ctx.createRadialGradient(W * 0.5, H * 0.48, W * 0.25, W * 0.5, H * 0.5, W * 0.72);
  vignette.addColorStop(0, "rgba(9, 11, 16, 0.0)");
  vignette.addColorStop(0.75, "rgba(9, 11, 16, 0.18)");
  vignette.addColorStop(1, "rgba(9, 11, 16, 0.58)");

  function drawRoundedRect(x, y, w, h, r) {
    ctx.beginPath();
    ctx.roundRect(x, y, w, h, r);
  }

  function render(t, { rain = 0.85, wind = 0.3, dawn = 0, flash = 0, sheetWipe = 0, fadeBlack = 0, showSubs = true } = {}) {
    ctx.clearRect(0, 0, W, H);

    // 1. Deterministic Diagonal Rain Streaks
    if (rain > 0.02) {
      const slope = -0.20 - wind * 0.24;
      ctx.lineCap = "round";
      for (let i = 0; i < rainDrops.length; i++) {
        const d = rainDrops[i];
        const y = (d.y0 + t * d.speed) % (H + 60) - 30;
        const x = ((d.x0 + t * d.speed * slope) % (W + 260) + (W + 260)) % (W + 260) - 130;
        ctx.strokeStyle = `rgba(186, 206, 235, ${(d.alpha * rain).toFixed(3)})`;
        ctx.lineWidth = d.width;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + d.len * slope, y + d.len);
        ctx.stroke();
      }
    }

    // 2. Floating Golden Sunlit Dust Motes in Act V
    if (dawn > 0.05) {
      for (let i = 0; i < dawnMotes.length; i++) {
        const m = dawnMotes[i];
        const y = ((m.y0 - t * m.speedY) % H + H) % H;
        const x = m.x0 + Math.sin(t * 1.1 + m.phase) * m.swayAmp;
        ctx.fillStyle = `rgba(255, 212, 121, ${(0.42 * dawn).toFixed(3)})`;
        ctx.beginPath();
        ctx.arc(x, y, m.r, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // 3. Soft Sheet-Slap Transition Wipe (S4 -> S5)
    if (sheetWipe > 0.005) {
      const wipeX = (1 - sheetWipe) * -W + (sheetWipe > 0.5 ? (sheetWipe - 0.5) * 2 * W : 0);
      ctx.save();
      ctx.globalAlpha = Math.sin(sheetWipe * Math.PI) * 0.92;
      ctx.fillStyle = "#D8CFC2";
      ctx.beginPath();
      ctx.moveTo(wipeX - 180, 0);
      ctx.lineTo(wipeX + W * 0.85, 0);
      ctx.quadraticCurveTo(wipeX + W * 0.98, H * 0.5, wipeX + W * 0.78, H);
      ctx.lineTo(wipeX - 180, H);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    // 4. Vignette & Lightning Flash
    ctx.fillStyle = vignette;
    ctx.fillRect(0, 0, W, H);
    if (flash > 0.01) {
      ctx.fillStyle = `rgba(235, 242, 255, ${(flash * 0.42).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }

    // 5. Opening Title Card (0.7s -> 5.2s, held >= 4s cleanly in upper-left sky space)
    if (t >= 0.7 && t <= 5.4) {
      const aIn = smoothstep(0.7, 1.35, t);
      const aOut = 1 - smoothstep(4.6, 5.4, t);
      const alpha = clamp(aIn * aOut, 0, 1);
      if (alpha > 0.01) {
        ctx.save();
        ctx.globalAlpha = alpha;
        const slide = (1 - aIn) * 14;
        ctx.textAlign = "left";
        ctx.fillStyle = "#F4A940";
        ctx.font = '600 13px "CaptionFont", sans-serif';
        ctx.fillText("ANIMASI PENDEK 2.5D", 84, 92 + slide);

        ctx.fillStyle = "#F5EFE6";
        ctx.shadowColor = "rgba(9, 11, 16, 0.9)";
        ctx.shadowBlur = 14;
        ctx.font = '700 46px "DisplayFont", serif';
        ctx.fillText("PENCURI BAYANGAN", 82, 144 + slide);
        ctx.fillText("KOTA BAWAH", 82, 194 + slide);

        ctx.shadowBlur = 0;
        ctx.fillStyle = "#F4A940";
        ctx.fillRect(84, 212 + slide, 112 * aIn, 2.5);
        ctx.restore();
      }
    }

    // 6. Closing Title Card (128.4s -> 132.0s)
    if (t >= 128.4) {
      const a = smoothstep(128.4, 129.4, t) * (1 - smoothstep(131.3, 132.0, t));
      if (a > 0.01) {
        ctx.save();
        ctx.globalAlpha = a;
        ctx.textAlign = "center";
        ctx.fillStyle = "#F5EFE6";
        ctx.shadowColor = "rgba(9, 11, 16, 0.85)";
        ctx.shadowBlur = 16;
        ctx.font = '700 38px "DisplayFont", serif';
        ctx.fillText("PENCURI BAYANGAN KOTA BAWAH", W * 0.5, 160);
        ctx.shadowBlur = 0;
        ctx.fillStyle = "#F4A940";
        ctx.font = '600 14px "CaptionFont", sans-serif';
        ctx.fillText("TAMAT", W * 0.5, 192);
        ctx.restore();
      }
    }

    // 7. VTT-Synced Indonesian Subtitles
    if (showSubs && cues.length) {
      const cue = cues.find((c) => t >= c.start && t <= c.end);
      if (cue) {
        const lines = cue.text.split("\n");
        ctx.save();
        ctx.font = '600 22px "CaptionFont", sans-serif';
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";

        const lineH = 29;
        let maxW = 0;
        for (const l of lines) maxW = Math.max(maxW, ctx.measureText(l).width);
        const boxW = maxW + 44;
        const boxH = lines.length * lineH + 18;
        const boxX = (W - boxW) * 0.5;
        const boxY = H - 56 - boxH * 0.5;

        ctx.fillStyle = "rgba(9, 11, 16, 0.82)";
        drawRoundedRect(boxX, boxY, boxW, boxH, 8);
        ctx.fill();

        // Crisp amber left accent bar
        ctx.fillStyle = "#F4A940";
        drawRoundedRect(boxX, boxY + 6, 4, boxH - 12, 2);
        ctx.fill();

        ctx.fillStyle = "#F5EFE6";
        for (let i = 0; i < lines.length; i++) {
          const ly = boxY + 11 + lineH * (i + 0.5);
          ctx.fillText(lines[i], W * 0.5 + 2, ly);
        }
        ctx.restore();
      }
    }

    // 8. Fade in / out black curtain
    if (fadeBlack > 0.005) {
      ctx.fillStyle = `rgba(9, 11, 16, ${clamp(fadeBlack, 0, 1).toFixed(3)})`;
      ctx.fillRect(0, 0, W, H);
    }
  }

  return { render };
}
