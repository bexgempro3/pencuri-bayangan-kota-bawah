#!/usr/bin/env node
import * as fs from "node:fs";
import * as path from "node:path";

const outDir = path.resolve("assets/fonts");
fs.mkdirSync(outDir, { recursive: true });

function copyFont(pkg, matcher, destName) {
  const dir = path.resolve("node_modules", pkg, "files");
  if (!fs.existsSync(dir)) {
    throw new Error(`Font directory missing: ${dir}`);
  }
  const files = fs.readdirSync(dir).sort();
  const pick = files.find((f) => matcher.test(f));
  if (!pick) {
    throw new Error(`No matching font in ${dir} (found: ${files.slice(0, 8).join(", ")})`);
  }
  fs.copyFileSync(path.join(dir, pick), path.join(outDir, destName));
  console.log(`Copied ${pick} -> assets/fonts/${destName}`);
}

copyFont("@fontsource/cormorant-garamond", /latin-700-normal\.woff2$/, "display.woff2");
copyFont("@fontsource/plus-jakarta-sans", /latin-600-normal\.woff2$/, "caption.woff2");
