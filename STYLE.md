# Style: Ink-and-Cardboard Chiaroscuro 2.5D

## 1. Medium & Render Pipeline
- **Medium:** Hybrid Three.js WebGL2 2.5D stage (extruded beveled cardstock planes & articulated multi-layer puppet rigs in true 3D perspective) + transparent Canvas 2D overlay (rain streaks, vignette, typography, subtitles).
- **Render Passes:** WebGL2 `WebGLRenderer` (`antialias: true`, `SRGBColorSpace`, `ACESFilmicToneMapping`, `toneMappingExposure: 1.08`, `PCFSoftShadowMap` 2048px shadows) -> layered atmospheric fog (`FogExp2`) & custom volumetric/smog shader planes -> Canvas 2D overlay composited cleanly over WebGL.
- **Resolution & Frame Rate:** `1280x720 @ 24fps` (16:9 landscape).
- **Visual Craft Standard:** Every prop, wall, rooftop, and character reads like hand-cut illustrated heavy-stock paper and inked woodblock relief mounted in a deep theatrical miniature box—visible beveled edges (`0.025–0.08m` thickness), crisp crosshatched shading, physical cast shadows across Z-depth planes, and high-contrast chiaroscuro pools of amber light cutting through slate-indigo rain.

## 2. Color System
| Role | Hex | Usage & Coverage |
| :--- | :--- | :--- |
| Primary Background / Sky | `#141923` | Slate-indigo night sky, upper smog ceiling, distant depth fog (`FogExp2`) |
| Shadow / Dark Anchor | `#090B10` | Deep ink outlines, cast shadows, foreground silhouettes, detached living shadows |
| Midtone / Structure | `#2C3545` | Wet tenement brick, corrugated tin roofs, iron crane trusses, wet stone |
| Hero Subject | `#D8CFC2` | Warm bone-parchment gouache highlights, coat lapels, billowing laundry sheets |
| Focal Accent / Light | `#F4A940` | Amber streetlamps, monocle glow, golden stitching thread, match flare, sunbeams |
| Typography / Caption | `#F5EFE6` | Warm off-white titles and subtitles over `#090B10` (`0.78` alpha) translucent pill |

## 3. Surface, Material & Form Language
- **Geometry / Line Grammar:** Extruded `ExtrudeGeometry` and `RoundedBoxGeometry` cards with subtle `0.008–0.015m` bevels so angled camera arcs catch crisp rim highlights on board edges. Characters use layered flat-beveled relief plates offset cleanly along local Z (`0.008–0.016m` per garment layer) with bold inked perimeter contours and no exposed interior joint seams.
- **Surface Finish & Texture:** Seeded offscreen `<canvas>` procedural textures (`512x512` and `1024x1024`) baked once at init:
  - Cold-pressed ink/cardboard paper tooth (`map` + subtle `bumpMap`)
  - Woodblock ink crosshatching baked into shadow areas of building & garment textures
  - Wet cobblestone & corrugated tin `roughnessMap` (`0.22` wet sheen vs `0.78` dry matte brick)
  - Woven linen & stitched shadow-patch translucency
- **Scale & Detail Density:** Macro tiered architectural silhouettes -> medium rooftop props (chimney pots, clotheslines, iron rivets, crates, lampposts) -> micro accents (golden thread stitches, glowing glass filaments, rain splash rings, chalk posters).

## 4. Lighting, Value & Atmosphere
- **Key / Fill / Rim Setup:** Warm amber key/practical pools (`#F4A940` / `#FFC266`, high contrast) vs cool slate-indigo sky fill (`#4D648D`, low intensity) plus crisp cool moonlight/fog rim (`#8BA7D0`) separating dark ink coats from `#141923` backdrops. Act IV–V introduces a warm golden sunlight shaft (`#FFD479`) breaking downward through the smog ceiling.
- **Depth & Atmosphere:** 6 staggered parallax Z-depth tiers with progressive slate-blue atmospheric haze, custom GLSL drifting smog layers at upper altitude, and soft volumetric light-cone meshes around streetlamps and searchlights.
- **Post-FX Restraint:** Zero noisy per-frame grain overlays (preserving crisp H.264 encode quality) and subtle restrained bloom/glow only via additive light-cone and halo cards rather than heavy multi-pass blur.

## 5. Camera & Composition Grammar
- **Lens / Framing Set:** `32mm` wide architectural crane establishing shots, `45–50mm` natural tracking & two-shots, `75–90mm` close-up inserts (shears, match flare, golden needle stitching).
- **Motion Feel:** Deliberate theatrical parallax slides, weighted crane arcs, lateral dolly pursuits past foreground framing silhouettes (clotheslines, pipes, vents), eased with `cubic-bezier` / critically damped spring curves (`0.08–0.22s` follow-through lag on garments and hanging props).

## 6. Typography & Subtitles
- **Fonts (Self-Hosted):** Display serif (`Cormorant Garamond` Bold, `assets/fonts/display.woff2`) for film title and chapter/end cards; geometric humanist sans (`Plus Jakarta Sans` SemiBold, `assets/fonts/caption.woff2`) for bottom-centered subtitles.
- **Title & Caption Layout:** Titles positioned cleanly inside negative sky/smog space (`>= 8%` safe margins, `>= 3.5s` hold). Subtitles locked at `y = 89%` height, max `42` characters/line, dark translucent backing (`rgba(9, 11, 16, 0.78)`), thin `#F4A940` top/side accent or soft drop shadow, visible `>= 1.8s` and never overlapping hero hands/faces.

## 7. Acoustic Aesthetic
- **Spatial Character:** Tight wet-alley reflections (`room(size=0.42, mix=0.22, damp=0.55)`) in Acts I–II expanding to windswept high-altitude iron tower acoustics (`size=0.72, mix=0.28, damp=0.40`) in Acts III–IV, clearing into open morning air in Act V.
- **Sonic Palette:** Layered hybrid of real CC0 recordings (steady rain on tin/stone, distant thunder, wet footsteps, snapping bedsheets, iron clanks, distant tower bell) and custom `dsp.py` physical-modeling synthesis (match strike, brass mechanical servo ticks, shear snips, paper-peel rustle, golden thread chime, sub-bass smog break), gently ducked underneath intimate first-person narration.
