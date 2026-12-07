# Playbook: *Pencuri Bayangan Kota Bawah*

## 1. Concept & Creative Direction
- **Logline:** Di kota vertikal yang tenggelam di bawah dinding kabut asap permanen, seorang detektif bertangan mekanik memburu bocah tak berbayangan yang mencuri bayangan warga—hingga ia menemukan bahwa bayangan-bayangan itu dijahit menjadi layang-layang raksasa untuk merobek langit dan menarik matahari kembali.
- **Creative Differentiation:** Instead of a standard mystery chase ending in capture and moral lecturing, the twist hinges on the physical materiality of the 2.5D medium itself: shadows are literal inked paper-thin silhouettes peeled from brick walls and stitched with glowing gold thread into a lifting sail. Opening directly on shadowless pedestrians under streetlamps creates instant visual intrigue before the detective even speaks.
- **Narrative / Structural Arc:**
  1. **Setup (0–39.4s):** Citizens lose their shadows & memories; Nala hears snipping shears and catches Reno peeling a baker's shadow off a brick wall.
  2. **Escalation (39.4–70.0s):** High-speed 2.5D rooftop & laundry-line chase; a loose shadow escapes and reveals a human memory shape; ascent up the iron crane tower toward the smog wall.
  3. **Turning Point (70.0–94.6s):** Nala corners Reno at the top rigging, pauses (`0.7s` hush), and sees the half-finished giant shadow kite—plus the fact that Reno has no shadow of his own.
  4. **Climax (94.6–110.8s):** Nala peels loose her own shadow for the final wingtip; together they launch the kite into the gale, tearing open the smog ceiling in a cascade of golden sunlight.
  5. **Resolution (110.8–132.0s):** Detached shadows drift back down like warm ink petals to the waking city; Nala and Reno sit side by side casting one long shared shadow.
- **Signature Shot:** **S10 (Launch & Smog Break)** — Continuous 2.5D crane-pullback tracking the glowing stitched shadow kite surging from the dark rain-lashed crane tower straight upward through undulating cardstock cloud layers until golden sunbeams shatter the smog ceiling down the city shafts.
- **Medium-Native Transitions:** Foreground passing silhouettes (clothesline sheets whipping across frame, iron girder wipes, ascending smog-veil wipes, descending sunlit ink-petal matches).
- **Target Duration & Voice:** **132 seconds (`3,168 frames @ 24fps`)**, Bahasa Indonesia first-person noir narration from Detektif Nala (`voice: Gacrux`, calm weathered delivery with deliberate action breathing room).

## 2. Asset & Material Breakdown
| Asset | Role | Key Sub-Parts & Silhouette | Material / Surface Spec | Moving Parts & Pivots |
| :--- | :--- | :--- | :--- | :--- |
| `nala` | Hero Detective | Layered beveled trench coat, wide noir fedora, brass-copper mechanical left forearm/hand, glowing amber monocle, hip lantern | Matte charcoal paper (`#1B212D`), bone collar (`#D8CFC2`), brushed brass (`#D99B3B`) + emissive lens (`#F4A940`) | `root -> hips -> torso -> head/hat`, `coatTail` (`0.15s` wind lag), `shoulderL -> elbowL -> handL`, `shoulderR -> elbowR -> handR`, `legL/R -> kneeL/R` |
| `reno` | Shadow Thief | Nimble crouched frame, patched poncho, ragged scarf, bare/booted quick legs, curved brass darning needle + satchel; `castShadow=false` | Weathered slate/ochre weave (`#3A4354`, `#8F6A3A`), ink contour bevels, glowing gold thread | `root -> torso -> head -> scarfTail` (`0.12s` lag), `armL/R -> needle`, `legL/R -> kneeL/R` |
| `shadowEntity` | Loose Shadows | Cut-out expressive ink silhouette figures (`bakerShadow`, `looseCatShadow`, `nalaShadow`, `cityShadows`) with faint white eye slits | Deep matte ink (`#090B10`) with gold-stitched edge trim when sewn, `polygonOffset` anti-Z-fight | Wall-crawl wave deform, peel-fold curl factor (`0..1`), floating flutter phase |
| `kite` | Climax Hero Setpiece | 3.2m diamond-wing bamboo-and-brass skeleton woven with 14 stitched citizen shadows and glowing golden seams | Charred bamboo spars (`#5A4634`), brass rivets (`#D99B3B`), translucent stitched ink sails + emissive `#F4A940` thread | `wingFlexL/R`, `tailRibbon` undulating sinusoidal segments, `spoolSpin` |
| `tenements` | Environment Tiers | 6 parallax Z-tiers of beveled brick buildings, mansard roofs, chimney pots, tin awnings, wet cobbled lane | Crosshatched slate brick (`#2C3545`), wet specular puddles (`roughness: 0.18`), tin ripples | Chimney smoke puffs, flickering window cutouts, swinging clotheslines (`bedsheets`) |
| `craneTower` | Act III–IV Stage | Riveted iron truss tower rising above tenement roofs into volumetric smog banks | Dark oxidized iron (`#1E2430`) with wet specular edges and amber warning beacon | Pulley wheel spin, wind-flexed guide cables, billowing smog layers |

## 3. Spatial Layout & Clearance Notes
- **Locations / Stages (toggled via `group.visible` per act for lean draw calls):**
  - **Zone 1 — Lower Alley (`x: [-14..14], z: [-10..6]`):** `groundY(x, z) = 0.0` (wet cobblestone street), bench top `y = 0.48` at `(-2.2, -1.2)`, catwalk deck `y = 3.2` (`z = -2.4`), tin awning `y = 2.6` (`x = 1.5, z = -1.6`).
  - **Zone 2 — Rooftop Corridor (`x: [-22..22], z: [-12..8]`):** `roofY(x)`: Building A `0.0..6.5` (`y = 6.2`), gap `6.5..9.2`, Building B `9.2..16.5` (`y = 6.8`), clothesline span `x: 5.5..10.5` at `y = 8.4, z = -0.8`.
  - **Zone 3 — Crane Tower & Smog Deck (`x: [-12..12], y: [10..34], z: [-12..6]`):** Tower platform deck `y = 18.0`, kite assembly cradle `(-1.6, 18.0, -1.2)`, smog ceiling deck `y = 26.0..30.0`.
- **Camera Safe Corridors:** `camera.near = 0.1`, `camera.far = 140`; foreground parallax props restricted to `z >= 2.2` when camera operates in `z: [4.0..12.0]`; back-facing alley walls placed behind `z = -8.5` so no geometry blocks camera arcs.

## 4. Shot-by-Shot Action Beat Sheet
*(Locked directly to `audio/subtitles.vtt` cues, `DUR = 132.0s`.)*

| Shot | Time (s) | Framing, Lens & Camera Move | Subject Action (Primary) | World Reaction (Secondary) | Ambient Motion | Transition In/Out | Audio / `EV` Cues |
| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |
| S1 | `0.0–14.2` | Wide 32mm crane down across 6 Z-depth tiers | Shadowless citizens walk past streetlamps looking at empty heels | Wet cobblestone reflections ripple under boots; lamp pools flicker | Diagonal rain sheets, drifting chimney smoke, smog ceiling | Fade in from rain ink -> Title hold (`4.2s`) -> Parallax girder wipe | `amb_city_rain`, `bell_toll`, `lamp_hum` |
| S2 | `14.2–26.8` | Medium 48mm lateral track along catwalk | Nala strikes match with mechanical hand (`16.8s`); tall shadow trails | Amber flare lights wet brick & fedora; water droplets steam off iron | Catwalk drip splashes, distant mist drift | Girder wipe in -> Hard match-cut on shear snip | `servo_click`, `match_strike`, `shear_snip` |
| S3 | `26.8–39.4` | High 35mm parallax crane down to alley bench | Reno peels sleeping baker's shadow (`32.2s`) into satchel; Nala leaps | Baker slumps slightly; wet wall edge curls; awning readies impact | Clotheslines sway above alley, streetlamp cone hums | Match-cut in -> Tin-awning whip pan | `paper_peel`, `shear_snip`, `footstep_burst` |
| S4 | `39.4–50.8` | Dynamic 40mm lateral dolly rooftop chase | Nala lands on tin (`40.4s`); Reno leaps chimney gap (zero shadow!) | Awning bends spraying water; white bedsheets whip across foreground | Heavy rooftop gale, rain gusts angling steeper | Whip pan in -> Sheet-slap wipe across lens | `nala_land_tin`, `footstep_roof`, `cloth_whip`, `grappling_clack` |
| S5 | `50.8–60.4` | Tight 55mm over-shoulder + flashlight beam | Loose shadow pops from satchel (`51.7s`), crawls wall, ducks behind vent | Nala's monocle beam pins trembling silhouette bread-steam hands (`55.0s`) | Vent louver rattles, rain streaks bisect light cone | Sheet-slap wipe in -> Vertical tilt up crane | `shadow_scurry`, `monocle_whir`, `shadow_flutter` |
| S6 | `60.4–70.0` | Low-angle 28mm upward crane along iron tower | Reno scrambles up wet truss rungs; Nala climbs relentlessly below | Raindrops shake off rungs as metal creaks; red crane beacon pulses | Thick ochre smog swirls faster with altitude | Tilt up in -> Fog-bank push into tower deck | `metal_rung`, `wind_rise`, `tower_creak` |
| S7 | `70.0–81.2` | Medium two-shot 50mm arc on crane platform | Nala lunges for satchel (`72.6s`)—freezes seeing giant bamboo kite (`76.5s`) | Monocle beam reveals Reno's shadowless boots & glowing bamboo frame | Kite ribbons flutter violently in pre-storm gust | Fog wipe in -> Slow rack push toward kite | `servo_lock`, `thunder_distant`, `kite_flutter` |
| S8 | `81.2–94.6` | Macro 85mm insert -> quiet two-shot | *0.7s hush (`80.5–81.2s`)*; Reno stitches shadows with glowing gold thread | Stitched shadows ripple softly like breathing fabric; bare wingtip waits | Soft mist eddies around lantern, light drizzle | Push in -> Subtle breathing beat -> Thunder crack | `hush_pause`, `needle_shimmer`, `thread_pull` |
| S9 | `94.6–103.5` | Medium 50mm low-angle resolve | Thunder (`96.2s`); Nala steps to lantern (`97.3s`), peels own shadow onto wingtip | Ground beneath Nala clears; loose shadow locks onto bamboo spar | Storm wind accelerates; sparks drift from lamp | Thunder cue -> Whip-tilt upward to kite launch | `thunder_crack`, `shadow_peel_nala`, `final_stitch` |
| S10 | `103.5–110.8` | **SIGNATURE:** 35mm->24mm sweeping crane pullback | Nala & Reno release kite (`103.8s`); sails glow gold (`107.4s`), tear smog (`109.2s`) | Kite shreds dense cardstock smog ceiling, spilling golden sunbeams down | Swirling storm vortex parting into radiant dust motes | Upward launch -> Sunburst bloom transition | `kite_launch`, `sail_snap`, `smog_shatter` |
| S11 | `110.8–120.4` | Wide 32mm crane down sunlit vertical alley | Detached shadows drift down like ink petals and snap to heels (`114.2s`) | Baker wakes blinking in warm sunlight (`117.5s`); puddles turn warm gold | Drifting sunlit dust motes, gentle morning breeze | Sunburst match -> Smooth crane up to roof | `petal_drift`, `shadow_snap`, `city_awaken` |
| S12 | `120.4–132.0` | Wide 45mm steady hero closing frame | Nala and Reno sit on roof ledge watching kite aloft, casting one shared shadow | Shared shadow stretches warmly across wet tiles; kite dances in bright sky | Golden haze & gentle cloth tail ripple -> End title | Clean fade out on closing title (`128.5–132.0s`) | `kite_hum_warm`, `chime_resolve` |

## 5. Sound Design Map
| Cue / Bed | Source (`sfx.mjs` CC0 / `dsp.py` Hybrid) | Acoustic Anatomy / Processing | Timing / Trigger | Space & Gain |
| :--- | :--- | :--- | :--- | :--- |
| `amb_city_rain` | CC0 rain recording + `brown()` distant storm undertone | `hp(75)` clean low-end + stereo `duck(amount=0.50)` under narration | `0.0–108.0s` (dips at `S8` hush) | Stereo wide, `-18 dB` base |
| `amb_high_wind` | CC0 wind gust + `swept_bp(pink())` altitude shift | Crossfades up cleanly during S6 ascent -> S10 launch | `58.0–111.0s` | `room(size=0.72, mix=0.26)` |
| `amb_morning_city` | CC0 light morning air + distant soft chime shimmer | Fades in warmly as sunbeams pierce smog ceiling | `107.0–132.0s` | Open outdoor, gentle duck |
| `bell_toll` / `lamp_hum` | CC0 distant bell + `dsp.py` warm 120 Hz transformer hum | Low-passed bell (`lp(2200)`) + subtle buzz envelope | `EV: bell_toll`, `lamp_hum` | Pan `-0.35`, `room(size=0.70)` |
| `servo_click` / `monocle_whir` | `dsp.py` `modal()` metallic micro-clicks + `swept_bp` gear whine | Sharp `2ms` transient + `2400/4100 Hz` brass modes, pitch `±8%` | `EV: servo_*`, `monocle_whir` | Near dry pan `-0.15..+0.15` |
| `match_strike` | `dsp.py` crisp friction noise burst + `lp` soft flame whoosh | `40ms` crisp strike + `0.35s` warm air bloom | `EV: match_strike` | Center-left `-0.1` |
| `shear_snip` / `paper_peel` | `dsp.py` twin metallic `modal` blades + filtered fibrous rip | Crisp metallic ring (`3200/5400 Hz`) + dark parchment tear | `EV: shear_snip`, `paper_peel` | Pan `+0.25`, `room(0.42)` |
| `footsteps` / `nala_land_tin` | CC0 wet stone/metal footsteps + `dsp.py` tin sheet modal impact | Pitch-varied (`0.92–1.08`) per stride + resonant tin ring | `EV: footstep_*`, `nala_land_tin` | Dynamic pan tracking action |
| `cloth_whip` / `kite_launch` | CC0 cloth snap + `dsp.py` `swept_bp(pink())` gale whoosh | Sharp crack transient + rising resonant sail thrum | `EV: cloth_whip`, `kite_launch` | Wide stereo `-0.4..+0.4` |
| `needle_shimmer` / `smog_shatter` | `dsp.py` `plucked()` golden harmonic + sub-bass `sweep(95->32)` + CC0 thunder layer | Warm crystalline pluck on every golden stitch; deep resonant bloom at smog break | `EV: needle_shimmer`, `smog_shatter` | Rich reverb tail (`size=0.75`) |
| `shadow_snap` / `chime_resolve` | `dsp.py` soft suede-ink thump + `modal()` glass/brass harmonics | Soft low click when shadows reunite + warm closing chord | `EV: shadow_snap`, `chime_resolve` | Warm centered stereo |

- **Intentional Silences / Breathing Beats:** `80.5–81.2s` (rain and wind pull down `14 dB` right as Nala lowers her arm upon seeing the kite frame before Reno's stitching begins) and `103.0–103.6s` (brief breathless hush right before the kite launches into the gale).
