#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";
import { execFileSync } from "node:child_process";

const SFX_SCRIPT = path.resolve("tools/cinecode/sfx.mjs");
const OUT_DIR = path.resolve("assets/sfx");
fs.mkdirSync(OUT_DIR, { recursive: true });

const CLIPS = [
  { name: "rain.wav", url: "https://cdn.freesound.org/previews/231/231686_3635427-hq.mp3", trim: "0:18" },
  { name: "storm_rain.wav", url: "https://cdn.freesound.org/previews/359/359151_4710044-hq.mp3", trim: "0:18" },
  { name: "thunder.wav", url: "https://cdn.freesound.org/previews/234/234536_4238641-hq.mp3", trim: "0:8" },
  { name: "wind.wav", url: "https://cdn.freesound.org/previews/146/146932_1274078-hq.mp3", trim: "0:7" },
  { name: "footstep_stone.wav", url: "https://cdn.freesound.org/previews/197/197778_2475994-hq.mp3", trim: "0:0.45" },
  { name: "footstep_concrete.wav", url: "https://cdn.freesound.org/previews/166/166506_2792951-hq.mp3", trim: "0:0.42" },
  { name: "bell.wav", url: "https://cdn.freesound.org/previews/509/509104_7473420-hq.mp3", trim: "0:7" },
  { name: "cloth.wav", url: "https://cdn.freesound.org/previews/163/163164_2841386-hq.mp3", trim: "0:1.6" },
  { name: "metal_hit.wav", url: "https://cdn.freesound.org/previews/321/321482_5485024-hq.mp3", trim: "0:1.5" },
  { name: "chime_wind.wav", url: "https://cdn.freesound.org/previews/169/169855_3126007-hq.mp3", trim: "0:3.3" },
];

for (const c of CLIPS) {
  const out = path.join(OUT_DIR, c.name);
  if (fs.existsSync(out)) {
    console.log(`Cached ${c.name}`);
    continue;
  }
  const args = [SFX_SCRIPT, "get", "--url", c.url, "--out", out];
  if (c.trim) args.push("--trim", c.trim);
  execFileSync("node", args, { stdio: "inherit" });
}
