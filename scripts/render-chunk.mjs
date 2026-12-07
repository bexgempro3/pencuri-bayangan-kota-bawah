#!/usr/bin/env node
/**
 * Chunked Playwright -> FFmpeg frame renderer for GitHub Actions matrix jobs.
 * Renders exact frame range [startFrame, endFrame) with deterministic t = f / fps.
 */

import * as fs from "node:fs";
import * as os from "node:os";
import * as path from "node:path";
import { execFileSync, spawn } from "node:child_process";
import { loadPlaywright, openFilmPage, parseSize, startServer } from "../tools/cinecode/_page.mjs";

function parseArgs(argv) {
  const flags = {};
  const pos = [];
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a.startsWith("--")) {
      const k = a.slice(2);
      const next = argv[i + 1];
      const isBool = !next || next.startsWith("--");
      flags[k] = isBool ? true : next;
      if (!isBool) i++;
    } else {
      pos.push(a);
    }
  }
  return { flags, pos };
}

async function main() {
  const { flags, pos } = parseArgs(process.argv.slice(2));
  const filmDir = path.resolve(pos[0] || ".");
  const startFrame = Number(flags["start-frame"]);
  const endFrame = Number(flags["end-frame"]);
  const fps = Number(flags.fps || 24);
  const reqWorkers = Number(flags.workers || 2);
  const crf = String(flags.crf ?? 21);
  const preset = String(flags.preset || "medium");
  const { width, height } = parseSize(flags.size || "1280x720");
  const outPath = path.resolve(flags.out || path.join(filmDir, "out/chunk.mp4"));

  if (!Number.isInteger(startFrame) || !Number.isInteger(endFrame) || endFrame <= startFrame || startFrame < 0) {
    throw new Error(`Invalid frame range: [${startFrame}, ${endFrame})`);
  }

  fs.mkdirSync(path.dirname(outPath), { recursive: true });
  const playwright = loadPlaywright(filmDir);
  const srv = await startServer(filmDir);
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "cinecode-chunk-"));
  const childProcs = new Set();
  const activePages = new Set();

  const cleanup = () => {
    for (const p of childProcs) {
      try { p.kill("SIGKILL"); } catch {}
    }
    try { fs.rmSync(tmpDir, { recursive: true, force: true }); } catch {}
  };

  try {
    const chunkFrames = endFrame - startFrame;
    const workers = Math.min(Math.max(1, reqWorkers), chunkFrames);
    const perWorker = Math.ceil(chunkFrames / workers);
    const t0 = Date.now();
    console.log(`Rendering chunk [${startFrame}, ${endFrame}) (${chunkFrames} frames @ ${fps}fps) with ${workers} worker(s)...`);

    let abortErr = null;
    const segFiles = [];

    await Promise.all(
      Array.from({ length: workers }, async (_, w) => {
        const s = startFrame + w * perWorker;
        const e = Math.min(endFrame, s + perWorker);
        if (s >= e) return;

        const segName = `seg_${w}.mp4`;
        segFiles[w] = segName;

        const ctx = await openFilmPage(playwright, srv.url, {
          width,
          height,
          angle: flags.angle,
          query: flags.q || "",
          quiet: w > 0,
        });
        activePages.add(ctx);

        const ff = spawn(
          "ffmpeg",
          [
            "-y",
            "-loglevel", "error",
            "-f", "image2pipe",
            "-framerate", String(fps),
            "-c:v", "mjpeg",
            "-i", "-",
            "-r", String(fps),
            "-vsync", "cfr",
            "-c:v", "libx264",
            "-preset", preset,
            "-crf", crf,
            "-pix_fmt", "yuv420p",
            "-g", String(fps),
            "-bf", "2",
            "-video_track_timescale", "24000",
            "-movflags", "+faststart",
            segName,
          ],
          { cwd: tmpDir, stdio: ["pipe", "inherit", "inherit"] }
        );
        childProcs.add(ff);

        let ffErr = null;
        const closed = new Promise((resolve) => {
          ff.on("error", (err) => { ffErr = err; resolve(-1); });
          ff.on("close", (code) => { childProcs.delete(ff); resolve(code); });
        });
        ff.stdin.on("error", () => {
          ffErr ??= new Error(`ffmpeg stdin closed early in worker ${w}`);
        });

        try {
          for (let f = s; f < e && !ffErr && !abortErr; f++) {
            await ctx.page.evaluate(async (sec) => {
              await window.render(sec);
            }, f / fps);
            if (ctx.getFatal()) {
              abortErr ??= ctx.getFatal();
              break;
            }
            const buf = await ctx.page.screenshot({ type: "jpeg", quality: 95 });
            if (ffErr || abortErr) break;
            if (!ff.stdin.write(buf)) {
              await Promise.race([new Promise((r) => ff.stdin.once("drain", r)), closed]);
            }
            if ((f - s) % 60 === 0 || f === e - 1) {
              const lost = await ctx.glLost();
              if (lost) {
                abortErr ??= new Error(`WebGL context lost (${lost}) near frame ${f}`);
                break;
              }
            }
          }
        } finally {
          ff.stdin.end();
          const code = await closed;
          activePages.delete(ctx);
          await ctx.close();
          if (!abortErr && (ffErr || code !== 0)) {
            abortErr = ffErr || new Error(`ffmpeg exited ${code} in worker ${w}`);
          }
        }
      })
    );

    if (abortErr) throw abortErr;

    const validSegs = segFiles.filter(Boolean);
    if (validSegs.length === 1) {
      fs.copyFileSync(path.join(tmpDir, validSegs[0]), outPath);
    } else {
      fs.writeFileSync(path.join(tmpDir, "segs.txt"), validSegs.map((x) => `file '${x}'`).join("\n") + "\n");
      execFileSync(
        "ffmpeg",
        ["-y", "-loglevel", "error", "-f", "concat", "-safe", "0", "-i", "segs.txt", "-c", "copy", "-movflags", "+faststart", outPath],
        { cwd: tmpDir, stdio: "inherit" }
      );
    }

    console.log(`Chunk done -> ${path.relative(process.cwd(), outPath)} (${((Date.now() - t0) / 1000).toFixed(1)}s)`);
  } finally {
    for (const p of activePages) await p.close();
    await srv.close();
    cleanup();
  }
}

main().catch((err) => {
  console.error(`Error: ${err.message}`);
  process.exit(1);
});
