import * as THREE from "three";
import {
  PALETTE,
  STAGE,
  clamp,
  lerp,
  smoothstep,
  rangeProgress,
  easeOutCubic,
  easeInOutCubic,
  easeOutBack,
} from "./palette.js";
import { createNala, createReno, createCitizen, createShadowEntity, createKite } from "./characters.js";

export const FILM_DUR = 132.0;

export function buildEvents() {
  return [
    { t: 0.4, type: "bell_toll", v: 0.75, pan: -0.35 },
    { t: 2.0, type: "lamp_hum", v: 0.50, pan: -0.25 },
    { t: 6.5, type: "footstep_stone", v: 0.40, pan: -0.15 },
    { t: 9.2, type: "footstep_stone", v: 0.42, pan: 0.20 },
    { t: 14.3, type: "servo_click", v: 0.70, pan: -0.10 },
    { t: 16.8, type: "match_strike", v: 0.90, pan: -0.05 },
    { t: 22.9, type: "shear_snip", v: 0.85, pan: 0.25 },
    { t: 24.1, type: "shear_snip", v: 0.78, pan: 0.22 },
    { t: 27.4, type: "lamp_hum", v: 0.45, pan: -0.20 },
    { t: 31.8, type: "shear_snip", v: 0.80, pan: 0.05 },
    { t: 33.2, type: "paper_peel", v: 0.92, pan: 0.05 },
    { t: 38.8, type: "footstep_burst", v: 0.75, pan: -0.15 },
    { t: 40.4, type: "nala_land_tin", v: 1.00, pan: 0.10 },
    { t: 42.4, type: "footstep_roof", v: 0.72, pan: 0.15 },
    { t: 44.2, type: "footstep_roof", v: 0.78, pan: 0.25 },
    { t: 46.1, type: "footstep_roof", v: 0.82, pan: 0.0 },
    { t: 48.2, type: "cloth_whip", v: 0.95, pan: -0.20 },
    { t: 49.5, type: "grappling_clack", v: 0.85, pan: 0.10 },
    { t: 50.3, type: "cloth_whip", v: 1.00, pan: 0.0 },
    { t: 51.8, type: "shadow_scurry", v: 0.88, pan: 0.20 },
    { t: 54.4, type: "monocle_whir", v: 0.82, pan: -0.15 },
    { t: 56.2, type: "shadow_flutter", v: 0.75, pan: 0.25 },
    { t: 58.6, type: "shadow_scurry", v: 0.68, pan: 0.30 },
    { t: 61.5, type: "metal_rung", v: 0.76, pan: -0.10 },
    { t: 63.2, type: "metal_rung", v: 0.80, pan: 0.10 },
    { t: 65.0, type: "wind_rise", v: 0.85, pan: 0.0 },
    { t: 66.8, type: "metal_rung", v: 0.78, pan: -0.08 },
    { t: 68.5, type: "tower_creak", v: 0.86, pan: 0.20 },
    { t: 72.5, type: "servo_lock", v: 0.85, pan: -0.10 },
    { t: 75.8, type: "monocle_whir", v: 0.80, pan: 0.05 },
    { t: 77.6, type: "kite_flutter", v: 0.85, pan: 0.15 },
    { t: 79.0, type: "thunder_distant", v: 0.80, pan: -0.30 },
    { t: 81.2, type: "hush_pause", v: 0.50, pan: 0.0 },
    { t: 83.4, type: "needle_shimmer", v: 0.88, pan: 0.10 },
    { t: 86.2, type: "thread_pull", v: 0.82, pan: 0.12 },
    { t: 89.1, type: "needle_shimmer", v: 0.90, pan: 0.08 },
    { t: 92.2, type: "thread_pull", v: 0.78, pan: 0.15 },
    { t: 95.8, type: "thunder_crack", v: 0.98, pan: -0.20 },
    { t: 98.8, type: "shadow_peel_nala", v: 0.92, pan: -0.12 },
    { t: 101.6, type: "final_stitch", v: 0.95, pan: 0.15 },
    { t: 103.8, type: "kite_launch", v: 1.00, pan: 0.0 },
    { t: 106.5, type: "sail_snap", v: 0.96, pan: 0.10 },
    { t: 109.0, type: "smog_shatter", v: 1.00, pan: 0.0 },
    { t: 112.4, type: "petal_drift", v: 0.72, pan: -0.20 },
    { t: 114.6, type: "shadow_snap", v: 0.84, pan: -0.15 },
    { t: 116.2, type: "shadow_snap", v: 0.82, pan: 0.22 },
    { t: 118.2, type: "city_awaken", v: 0.78, pan: 0.0 },
    { t: 122.0, type: "kite_hum_warm", v: 0.75, pan: 0.0 },
    { t: 126.5, type: "chime_resolve", v: 0.85, pan: 0.0 },
  ];
}

export function createFilmDirector(scene, camera, renderer, tex, world, overlay) {
  // Lighting Setup (1 shadow-casting DirectionalLight + Hemisphere + Rim)
  const hemiLight = new THREE.HemisphereLight(0x526b94, 0x161b26, 0.78);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0x9fb8df, 1.55);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(2048, 2048);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 45;
  keyLight.shadow.camera.left = -12;
  keyLight.shadow.camera.right = 12;
  keyLight.shadow.camera.top = 12;
  keyLight.shadow.camera.bottom = -12;
  keyLight.shadow.bias = -0.0005;
  keyLight.shadow.normalBias = 0.025;
  scene.add(keyLight);
  scene.add(keyLight.target);

  const rimLight = new THREE.DirectionalLight(PALETTE.coolRim, 0.85);
  rimLight.position.set(-10, 14, -14);
  scene.add(rimLight);

  // Actors
  const nala = createNala(tex);
  const reno = createReno(tex);
  const baker = createCitizen(tex, { isBaker: true });
  const citizens = [
    createCitizen(tex, { coatColor: 0x242c3b }),
    createCitizen(tex, { coatColor: 0x333c4c }),
    createCitizen(tex, { coatColor: 0x2e2934 }),
  ];
  scene.add(nala.root, reno.root, baker.root, ...citizens.map((c) => c.root));

  // Hero Peelable Shadow Entities
  const bakerShadow = createShadowEntity({ height: 1.45, width: 0.56 });
  const looseShadow = createShadowEntity({ height: 1.38, width: 0.52, breadMemory: true });
  const nalaPeelShadow = createShadowEntity({ height: 1.68, width: 0.58 });
  scene.add(bakerShadow.root, looseShadow.root, nalaPeelShadow.root);

  // Floating ink-petal shadows returning to city in S11
  const returningPetals = [];
  const petalMat = new THREE.MeshBasicMaterial({ color: 0x090b10, side: THREE.DoubleSide });
  for (let i = 0; i < 14; i++) {
    const p = new THREE.Mesh(new THREE.PlaneGeometry(0.46, 0.92), petalMat);
    scene.add(p);
    returningPetals.push({
      mesh: p,
      startX: -7.5 + i * 1.2,
      targetX: i < 3 ? (i === 0 ? -2.2 : i === 1 ? -4.8 : 2.6) : -7 + (i % 7) * 2.1,
      targetZ: i === 0 ? -3.45 : -2.2 + (i % 3) * 0.7,
      delay: (i % 5) * 0.45,
    });
  }

  // Hero Giant Shadow Kite
  const kite = createKite(tex);
  scene.add(kite.root);

  // Studio QA Stage (for window.renderAsset)
  const studioGroup = new THREE.Group();
  studioGroup.visible = false;
  scene.add(studioGroup);
  const studioKey = new THREE.DirectionalLight(0xfff4e2, 2.8);
  studioKey.position.set(4, 6, 7);
  const studioFill = new THREE.DirectionalLight(0xaec6ec, 1.65);
  studioFill.position.set(-5, 3, 5);
  const studioRim = new THREE.DirectionalLight(0xf4a940, 1.35);
  studioRim.position.set(0, 4, -5);
  const studioPedestal = new THREE.Mesh(
    new THREE.CylinderGeometry(1.4, 1.5, 0.12, 24),
    new THREE.MeshStandardMaterial({ color: 0x384356, roughness: 0.82 })
  );
  studioPedestal.position.y = -0.06;
  studioGroup.add(studioKey, studioFill, studioRim, studioPedestal);

  // Practical accent light near Baker bench (S3) & Crane platform work light (S7-S9)
  const benchWarmLight = new THREE.PointLight(PALETTE.amber, 0, 8.5, 1.4);
  benchWarmLight.position.set(-1.5, 2.1, -2.0);
  scene.add(benchWarmLight);

  const craneWarmLight = new THREE.PointLight(PALETTE.amber, 0, 9.5, 1.4);
  craneWarmLight.position.set(-0.2, STAGE.craneDeckY + 2.5, 1.4);
  scene.add(craneWarmLight);

  // Pre-allocated scratch vectors
  const camPos = new THREE.Vector3();
  const camTarget = new THREE.Vector3();

  function setAllFilmVisible(vis) {
    nala.root.visible = vis;
    reno.root.visible = vis;
    baker.root.visible = vis;
    citizens.forEach((c) => (c.root.visible = vis));
    bakerShadow.root.visible = vis;
    looseShadow.root.visible = vis;
    nalaPeelShadow.root.visible = vis;
    returningPetals.forEach((p) => (p.mesh.visible = vis));
    kite.root.visible = vis;
    if (!vis) world.setZoneVisibility({ alley: false, roof: false, crane: false, backdrop: false });
  }

  function renderFilm(t) {
    studioGroup.visible = false;
    setAllFilmVisible(true);
    scene.background = new THREE.Color(PALETTE.skyNight);
    if (!scene.fog) scene.fog = new THREE.FogExp2(PALETTE.skyNight, 0.022);
    benchWarmLight.intensity = 0;
    craneWarmLight.intensity = 0;

    // Defaults cleared per frame cleanly
    baker.root.visible = false;
    citizens.forEach((c) => {
      c.root.visible = false;
      c.setCastShadow(false);
    });
    bakerShadow.root.visible = false;
    looseShadow.root.visible = false;
    nalaPeelShadow.root.visible = false;
    returningPetals.forEach((p) => (p.mesh.visible = false));
    kite.root.visible = false;
    world.updateKiteString(0, 0, 0, 0, 0, 0, false);

    // Global atmospheric arcs
    let dawn = 0;
    let smogSplit = 0;
    let sunIntensity = 0;
    let rain = 0.85;
    let wind = 0.30;
    let flash = 0;
    let sheetWipe = 0;
    let sheetGust = 0;
    let awningBend = 0;
    let fadeBlack = 0;
    let fov = 42;

    if (t < 0.8) fadeBlack = 1 - smoothstep(0.0, 0.8, t);
    if (t > 128.6) fadeBlack = lerp(0.0, 0.78, smoothstep(128.6, 130.6, t)) + lerp(0.0, 0.22, smoothstep(130.6, 132.0, t));

    // Lightning pulse helper
    const flashPulse = (center, width = 0.45) => {
      const d = Math.abs(t - center);
      return d < width ? Math.pow(1 - d / width, 2) : 0;
    };
    flash = Math.max(flashPulse(79.0, 0.38), flashPulse(95.8, 0.55));

    // Dawn / Smog break transition in S10-S12
    if (t >= 106.2) {
      smogSplit = easeInOutCubic(rangeProgress(t, 106.4, 109.6));
      dawn = easeInOutCubic(rangeProgress(t, 106.8, 111.5));
      sunIntensity = easeOutCubic(rangeProgress(t, 107.0, 109.8));
      rain = lerp(0.85, 0.0, smoothstep(107.2, 111.5, t));
    }
    if (t >= 80.5 && t <= 81.5) {
      rain = lerp(0.85, 0.30, Math.sin(rangeProgress(t, 80.5, 81.5) * Math.PI));
    }

    // Lighting base color blend (cool storm -> warm golden sun)
    const stormKeyColor = new THREE.Color(0x9fb8df);
    const dawnKeyColor = new THREE.Color(0xffd788);
    keyLight.color.copy(stormKeyColor).lerp(dawnKeyColor, dawn);
    keyLight.intensity = lerp(1.55, 2.75, dawn) + flash * 2.2;
    rimLight.intensity = lerp(0.85, 0.55, dawn);
    hemiLight.intensity = lerp(0.75, 1.35, dawn);

    const stormFogColor = new THREE.Color(PALETTE.skyNight);
    const dawnFogColor = new THREE.Color(0xc48f50);
    scene.fog.color.copy(stormFogColor).lerp(dawnFogColor, dawn);
    scene.fog.density = lerp(0.021, 0.008, dawn);

    // =========================================================================
    // SHOT CHOREOGRAPHY (S1..S12 locked to subtitles.vtt)
    // =========================================================================

    if (t < 14.2) {
      // S1: Establishing Vertical Lower City (0.0 - 14.2s)
      const p = rangeProgress(t, 0, 14.2);
      world.setZoneVisibility({ alley: true, roof: false, crane: false });
      fov = 38;
      camPos.set(lerp(-3.2, 0.8, easeInOutCubic(p)), lerp(8.8, 2.5, easeInOutCubic(p)), lerp(10.5, 7.2, p));
      camTarget.set(lerp(-0.8, -0.2, p), lerp(5.2, 1.5, easeInOutCubic(p)), -3.0);

      // Nala stands shadowed at catwalk far left looking down in silhouette
      nala.root.position.set(-5.8, STAGE.catwalkY, -4.0);
      nala.root.rotation.y = 0.25;
      nala.setCastShadow(true);
      nala.setPose({ wind: 0.35, lantern: 0.55, headTilt: -0.18 });
      reno.root.visible = false;

      // Baker sleeping on bench (with shadow BEFORE theft!)
      baker.root.visible = true;
      baker.root.position.set(-2.2, STAGE.sidewalkY, -3.5);
      baker.root.rotation.y = 0.1;
      baker.setPose({ sit: 1.0, headTilt: 0.22 });
      bakerShadow.root.visible = true;
      bakerShadow.root.position.set(-2.2, STAGE.sidewalkY + 0.05, -5.5);
      bakerShadow.setCurl({ peel: 0, sway: 0.05, time: t });

      // Shadowless pedestrians walking past streetlamps looking at empty ground
      citizens.forEach((c, idx) => {
        c.root.visible = true;
        c.setCastShadow(false);
        const dir = idx % 2 === 0 ? 1 : -1;
        const xStart = idx === 0 ? -7.5 : idx === 1 ? 6.8 : -2.0;
        const cx = xStart + dir * t * 0.42;
        c.root.position.set(cx, STAGE.alleyGroundY, -1.6 + idx * 0.75);
        c.root.rotation.y = dir > 0 ? Math.PI * 0.35 : -Math.PI * 0.35;
        c.setPose({ walk: t * 3.6 + idx * 1.4, headTilt: -0.35 });
      });

      keyLight.position.set(-8, 12, 8);
      keyLight.target.position.copy(camTarget);
    } else if (t < 26.8) {
      // S2: Meet Detektif Nala on Catwalk + Match Strike + Shear Snip (14.2 - 26.8s)
      const p = rangeProgress(t, 14.2, 26.8);
      world.setZoneVisibility({ alley: true, roof: false, crane: false });
      fov = 46;

      // Nala walks along catwalk (-4.8 -> +0.8), stops at t=22.8 when shears snip!
      const walkStop = smoothstep(14.2, 22.8, t);
      const nx = lerp(-4.8, 0.8, walkStop);
      nala.root.position.set(nx, STAGE.catwalkY, -4.1);
      nala.root.rotation.y = 0.28;
      nala.setCastShadow(true);

      const matchAmt = smoothstep(16.6, 17.0, t) * (1 - smoothstep(21.2, 22.4, t));
      const hearSnip = smoothstep(22.7, 23.6, t);
      const walkPhase = walkStop < 0.99 ? t * 4.2 : 0.2;
      nala.setPose({
        walk: walkPhase,
        walkAmp: 1 - smoothstep(22.2, 22.9, t),
        wind: 0.42,
        match: matchAmt,
        armR: matchAmt > 0.05 ? 1.15 : undefined,
        elbowR: matchAmt > 0.05 ? 1.05 : undefined,
        lantern: 0.8,
        headTilt: lerp(0.0, -0.32, hearSnip),
        torsoLean: lerp(0.0, -0.15, hearSnip),
      });
      reno.root.visible = false;

      camPos.set(nx + 0.6, STAGE.catwalkY + 1.25, 0.4);
      camTarget.set(nx + 0.3, STAGE.catwalkY + 1.15 - hearSnip * 0.45, -4.1);

      keyLight.position.set(nx - 4, 8, 2);
      keyLight.target.position.copy(nala.root.position);
    } else if (t < 39.4) {
      // S3: High-angle Reveal — Reno Peels Baker's Shadow (26.8 - 39.4s)
      const p = rangeProgress(t, 26.8, 39.4);
      world.setZoneVisibility({ alley: true, roof: false, crane: false });
      benchWarmLight.position.set(-2.0, 1.9, -3.4);
      benchWarmLight.intensity = 4.6;
      fov = 38;
      wind = 0.35;

      // Camera cranes down toward alley bench
      camPos.set(lerp(0.8, -0.4, p), lerp(5.4, 2.2, easeOutCubic(p)), lerp(4.8, 1.4, p));
      camTarget.set(-1.9, lerp(2.2, 0.9, p), -3.8);

      // Baker sleeping on bench
      baker.root.visible = true;
      baker.root.position.set(-2.2, STAGE.sidewalkY, -3.5);
      baker.root.rotation.y = 0.1;
      baker.setPose({ sit: 1.0, headTilt: 0.28 + Math.sin(t * 1.5) * 0.03 });

      // Reno crouching right beside bench, peeling Baker's shadow off brick wall!
      const peelP = easeInOutCubic(rangeProgress(t, 31.4, 36.2));
      const boltP = rangeProgress(t, 37.8, 39.4);
      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(lerp(-1.25, 2.8, boltP * boltP), STAGE.sidewalkY, -3.7);
      reno.root.rotation.y = boltP > 0.05 ? 0.2 : -0.35;
      reno.setPose({
        crouch: lerp(0.85, 0.25, boltP),
        walk: boltP > 0.05 ? t * 14 : 0,
        walkAmp: boltP > 0.05 ? 0.9 : 0,
        armR: lerp(0.95 + Math.sin(t * 6) * 0.25, -0.4, boltP),
        wind: 0.35 + boltP * 0.5,
      });

      // Baker's shadow curls UP off the brick wall & shrinks into Reno's satchel
      const tuck = smoothstep(36.0, 37.6, t);
      bakerShadow.root.visible = tuck < 0.98;
      bakerShadow.root.position.set(
        lerp(-2.1, reno.root.position.x - 0.15, tuck),
        lerp(STAGE.sidewalkY + 0.08, STAGE.sidewalkY + 0.55, tuck),
        lerp(-5.3, -3.7, tuck)
      );
      bakerShadow.root.scale.setScalar(1 - tuck * 0.72);
      bakerShadow.setCurl({ peel: peelP, sway: 0.35, time: t });

      // Nala leaps from catwalk down toward awning in final 1.2s of S3!
      const dropP = easeInOutCubic(rangeProgress(t, 38.2, 39.4));
      nala.root.position.set(lerp(0.8, 1.5, dropP), lerp(STAGE.catwalkY, STAGE.awningY + 0.06, dropP), lerp(-4.1, -4.4, dropP));
      nala.root.rotation.y = 0.2;
      nala.setCastShadow(true);
      nala.setPose({ crouch: dropP * 0.7, wind: 0.7, lantern: 0.9, armL: 0.65 });

      keyLight.position.set(-5.5, 7.5, 2.0);
      keyLight.target.position.set(-2.0, 1.0, -3.8);
    } else if (t < 50.8) {
      // S4: Dynamic Rooftop Pursuit & Billowing Clothesline (39.4 - 50.8s)
      const p = rangeProgress(t, 39.4, 50.8);
      world.setZoneVisibility({ alley: t < 41.4, roof: true, crane: false });
      fov = 40;
      wind = 0.65;
      craneWarmLight.position.set(13.5, STAGE.roofBY + 2.2, 0.2);
      craneWarmLight.intensity = 2.4;

      // Tin awning bend impulse right at 40.4s
      const impact = rangeProgress(t, 40.2, 41.4);
      awningBend = Math.sin(impact * Math.PI) * 0.24;

      // Reno sprints across Rooftop A -> leaps chimney gap -> Rooftop B (zero shadow!)
      const rx = lerp(2.6, 15.0, easeInOutCubic(p));
      const renoGapJump = Math.sin(rangeProgress(t, 45.2, 47.0) * Math.PI) * 1.45;
      const renoBaseY = rx < 6.5 ? STAGE.roofAY : rx > 9.2 ? STAGE.roofBY : STAGE.roofAY;
      reno.root.visible = true;
      reno.setCastShadow(false); // ZERO SHADOW!
      reno.root.position.set(rx, renoBaseY + renoGapJump, -0.35);
      reno.root.rotation.y = 0.25;
      reno.setPose({
        walk: t * 14.5,
        walkAmp: 0.92,
        lean: -0.18,
        wind: 0.78,
        crouch: renoGapJump > 0.2 ? 0.35 : 0.15,
      });

      // Nala rebounds off tin awning onto Roof A -> vaults gap through bedsheets onto Roof B!
      let nx, ny, nz = -0.45;
      if (t < 41.2) {
        const j = rangeProgress(t, 39.4, 41.2);
        nx = lerp(1.5, 0.2, j);
        ny = lerp(STAGE.awningY + 0.05, STAGE.roofAY, easeOutCubic(j)) + Math.sin(j * Math.PI) * 1.4;
        nz = lerp(-4.4, -0.45, j);
      } else {
        const rp = rangeProgress(t, 41.2, 50.8);
        nx = lerp(0.2, 11.4, easeInOutCubic(rp));
        const nalaJump = Math.sin(rangeProgress(t, 47.4, 49.4) * Math.PI) * 1.65;
        ny = (nx < 6.5 ? STAGE.roofAY : STAGE.roofBY) + nalaJump;
      }
      nala.root.position.set(nx, ny, nz);
      nala.root.rotation.y = 0.25;
      nala.setCastShadow(true);
      nala.setPose({
        walk: t * 12.2,
        walkAmp: 0.85,
        lean: -0.14,
        wind: 0.78,
        lantern: 0.85,
        crouch: t < 40.7 ? 0.65 : 0.1,
      });

      // Clothesline sheet gust when Reno & Nala pass gap x=6..10
      sheetGust = Math.max(
        Math.sin(rangeProgress(t, 45.6, 47.4) * Math.PI) * 0.9,
        Math.sin(rangeProgress(t, 48.0, 49.8) * Math.PI) * 1.15
      );
      sheetWipe = rangeProgress(t, 50.1, 50.8);

      // Lateral dolly camera tracking chase
      const camX = lerp(2.0, 12.2, p);
      camPos.set(camX, lerp(5.8, 9.2, smoothstep(0.0, 0.35, p)), 6.6);
      camTarget.set(lerp(nx + 1.5, rx - 0.8, 0.5), 7.4, -1.2);

      keyLight.position.set(camX - 4, 15, 2.5);
      keyLight.target.position.set(camX, 6.5, -1.2);
    } else if (t < 60.4) {
      // S5: Loose Shadow Escapes & Reveals Bread-Steam Hands (50.8 - 60.4s)
      const p = rangeProgress(t, 50.8, 60.4);
      world.setZoneVisibility({ alley: false, roof: true, crane: true });
      fov = 52;
      wind = 0.55;
      sheetWipe = t < 51.4 ? lerp(0.5, 1.0, rangeProgress(t, 50.8, 51.4)) : 0;

      // Nala arrives by Roof B edge shining monocle beam onto air vent
      nala.root.position.set(10.8, STAGE.roofBY, -1.4);
      nala.root.rotation.y = 0.25;
      nala.setCastShadow(true);
      const scanAngle = Math.sin(rangeProgress(t, 53.5, 58.0) * Math.PI) * 0.25;
      nala.setPose({
        walk: 0.2,
        walkAmp: 0,
        wind: 0.55,
        lantern: 0.7,
        beam: smoothstep(51.4, 52.8, t),
        beamYaw: 0.15 + scanAngle,
        beamPitch: -0.05,
        armR: 0.65,
      });

      // Reno peeks briefly from right chimney then dashes toward Crane Tower
      const fleeCrane = rangeProgress(t, 58.0, 60.4);
      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(lerp(15.6, 17.5, fleeCrane), STAGE.roofBY, -1.9);
      reno.root.rotation.y = 0.3;
      reno.setPose({ walk: fleeCrane > 0 ? t * 14 : 0, crouch: 0.5, wind: 0.6 });

      // Loose Shadow pops out from satchel, crawls up corrugated vent, freezes showing bread steam!
      const pop = easeOutBack(rangeProgress(t, 51.5, 53.0));
      const dart = easeInOutCubic(rangeProgress(t, 57.6, 59.8));
      looseShadow.root.visible = dart < 0.96;
      looseShadow.root.position.set(
        lerp(13.6, 16.5, dart),
        STAGE.roofBY + lerp(0.25, 1.4, pop) - dart * 0.3,
        -1.15
      );
      const freezeBeam = smoothstep(54.0, 55.0, t) * (1 - smoothstep(57.2, 58.2, t));
      looseShadow.setCurl({
        peel: 0.35 + Math.sin(t * 5) * 0.12,
        sway: 0.85 * (1 - freezeBeam * 0.7),
        eyeGlow: smoothstep(53.4, 54.4, t),
        showMemory: freezeBeam > 0.25,
        time: t,
      });

      camPos.set(lerp(10.0, 11.4, p), STAGE.roofBY + 1.45, lerp(3.4, 2.2, p));
      camTarget.set(lerp(12.8, 13.8, p), STAGE.roofBY + 1.15, -1.6);

      keyLight.position.set(8, 14, 3);
      keyLight.target.position.set(13.2, STAGE.roofBY + 0.8, -1.5);
    } else if (t < 70.0) {
      // S6: Upward Crane Climb Into Smog Ceiling (60.4 - 70.0s)
      const p = rangeProgress(t, 60.4, 70.0);
      world.setZoneVisibility({ alley: false, roof: true, crane: true });
      fov = 32; // dramatic low-angle upward crane!
      wind = lerp(0.55, 0.88, p);

      const renoY = lerp(10.2, 17.8, easeInOutCubic(p));
      const nalaY = lerp(7.8, 15.6, easeInOutCubic(p));

      craneWarmLight.position.set(-0.5, lerp(10.5, 17.5, p), 2.8);
      craneWarmLight.intensity = 3.8;

      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(-1.38, renoY, 0.85);
      reno.root.rotation.y = 0.0;
      reno.setPose({ walk: t * 8.5, walkAmp: 0.7, armR: 2.3, armL: 2.1, wind: 0.85 });

      nala.root.position.set(-1.38, nalaY, 0.85);
      nala.root.rotation.y = 0.0;
      nala.setCastShadow(true);
      nala.setPose({ climb: t * 6.8, armR: 2.2 + Math.sin(t * 6.8) * 0.5, armL: 2.2 - Math.sin(t * 6.8) * 0.5, lantern: 1.2, wind: 0.85 });

      camPos.set(lerp(2.4, 1.2, p), lerp(9.5, 16.5, p), lerp(6.2, 5.4, p));
      camTarget.set(-1.2, lerp(11.4, 18.2, p), 0.2);

      keyLight.position.set(-5, 22, 7);
      keyLight.target.position.set(-1.2, lerp(10, 17, p), 0);
    } else if (t < 81.2) {
      // S7: Confrontation on Crane Deck -> Spotlights Giant Kite (70.0 - 81.2s)
      const p = rangeProgress(t, 70.0, 81.2);
      world.setZoneVisibility({ alley: false, roof: false, crane: true });
      craneWarmLight.intensity = 2.6;
      fov = lerp(48, 42, smoothstep(75.5, 81.2, t));
      wind = 0.75;

      // Nala lunges forward (70.5-73.8), then stops dead as beam reveals Kite!
      const lunge = smoothstep(71.5, 73.8, t);
      const freeze = smoothstep(74.8, 76.2, t);
      const nx = lerp(-2.6, -1.35, lunge);

      nala.root.position.set(nx, STAGE.craneDeckY + 0.10, -0.5);
      nala.root.rotation.y = 0.25;
      nala.setCastShadow(true);
      nala.setPose({
        walk: lunge < 0.99 ? t * 6 : 0,
        walkAmp: lunge < 0.99 ? 0.5 : 0,
        armL: lerp(1.35, 0.25, freeze),
        lantern: 0.9,
        beam: 0.95,
        beamYaw: lerp(0.0, 0.25, freeze),
        wind: 0.68,
      });

      reno.root.visible = true;
      reno.setCastShadow(false); // Explicitly ZERO shadow under crane lamp!
      reno.root.position.set(0.35, STAGE.craneDeckY + 0.10, -0.5);
      reno.root.rotation.y = -0.35;
      reno.setPose({ crouch: 0.45 * (1 - freeze * 0.5), armR: 0.85, wind: 0.68 });

      // Giant Shadow Kite behind Reno (with bare right wingtip!)
      kite.root.visible = true;
      kite.root.position.set(1.65, STAGE.craneDeckY + 1.95, -1.65);
      kite.root.rotation.set(0.08, -0.22, -0.14);
      kite.setState({
        stitchGlow: 0.65 + Math.sin(t * 3.0) * 0.2,
        hasFinalTip: false,
        flutter: 0.85,
        time: t,
      });

      const beamPan = smoothstep(75.6, 79.8, t);
      camPos.set(lerp(-0.4, 0.4, beamPan), STAGE.craneDeckY + 1.65, lerp(4.6, 5.2, beamPan));
      camTarget.set(lerp(-0.6, 1.0, beamPan), STAGE.craneDeckY + 1.35, -1.1);

      keyLight.position.set(-4.5, STAGE.craneDeckY + 5, 2.5);
      keyLight.target.position.set(0.0, STAGE.craneDeckY + 0.8, -0.8);
    } else if (t < 94.6) {
      // S8: Macro Insert -> Reno Stitching with Golden Thread (81.2 - 94.6s)
      const p = rangeProgress(t, 81.2, 94.6);
      world.setZoneVisibility({ alley: false, roof: false, crane: true });
      craneWarmLight.intensity = 3.0;
      // Macro push in (81.2-88.0), then gentle widen to show bare tip & Nala watching
      const macroOut = easeInOutCubic(rangeProgress(t, 87.8, 94.6));
      fov = lerp(24, 44, macroOut);
      wind = 0.55;

      nala.root.position.set(-1.35, STAGE.craneDeckY + 0.10, -0.45);
      nala.root.rotation.y = 0.25;
      nala.setCastShadow(true);
      nala.setPose({ walkAmp: 0, lantern: 0.85, beam: 0.35, wind: 0.5, headTilt: -0.08 });

      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(0.55, STAGE.craneDeckY + 0.10, -0.65);
      reno.root.rotation.y = 0.15;
      const stitchWave = Math.sin(t * 4.2);
      reno.setPose({
        crouch: 0.55,
        armR: 1.05 + stitchWave * 0.35,
        elbowR: 0.75 - stitchWave * 0.25,
        armL: 0.65,
        wind: 0.45,
      });

      kite.root.visible = true;
      kite.root.position.set(1.55, STAGE.craneDeckY + 1.85, -1.45);
      kite.root.rotation.set(0.06, -0.25, -0.10);
      kite.setState({
        stitchGlow: 1.45 + 0.55 * Math.sin(t * 4.2),
        hasFinalTip: false,
        flutter: 0.55,
        time: t,
      });

      camPos.set(lerp(0.8, -0.1, macroOut), STAGE.craneDeckY + lerp(1.65, 1.45, macroOut), lerp(2.6, 4.6, macroOut));
      camTarget.set(lerp(1.15, 0.65, macroOut), STAGE.craneDeckY + lerp(1.45, 1.40, macroOut), -1.1);

      keyLight.position.set(-3.5, STAGE.craneDeckY + 4, 2.0);
      keyLight.target.position.set(0.8, STAGE.craneDeckY + 1.2, -1.0);
    } else if (t < 103.5) {
      // S9: Nala's Choice — She Peels Loose Her Own Shadow (94.6 - 103.5s)
      const p = rangeProgress(t, 94.6, 103.5);
      world.setZoneVisibility({ alley: false, roof: false, crane: true });
      craneWarmLight.intensity = 3.2;
      fov = 46;
      wind = lerp(0.65, 1.0, p);

      const stepLantern = easeInOutCubic(rangeProgress(t, 96.5, 98.5));
      const peelP = easeInOutCubic(rangeProgress(t, 98.8, 101.6));
      const tipLocked = smoothstep(101.2, 102.6, t);

      const nx = lerp(-1.35, -1.95, stepLantern);
      nala.root.position.set(nx, STAGE.craneDeckY + 0.10, -0.5);
      nala.root.rotation.y = 0.25;
      // Nala loses her ground shadow once she peels it!
      nala.setCastShadow(peelP < 0.35);
      nala.setPose({
        walk: stepLantern > 0.02 && stepLantern < 0.98 ? t * 6 : 0,
        walkAmp: stepLantern > 0.02 && stepLantern < 0.98 ? 0.45 : 0,
        armL: lerp(0.25, 1.1, peelP),
        armR: lerp(0.15, 1.25, tipLocked),
        lantern: 1.0,
        wind: wind,
      });

      // Nala's shadow rises clearly across amber deck & locks into final wingtip!
      nalaPeelShadow.root.visible = tipLocked < 0.95;
      nalaPeelShadow.root.position.set(
        lerp(-1.55, 2.05, peelP),
        STAGE.craneDeckY + 0.35 + Math.sin(peelP * Math.PI * 0.5) * 1.95,
        lerp(-0.25, -1.25, peelP)
      );
      nalaPeelShadow.root.rotation.set(lerp(-0.65, 0.0, peelP), 0.15, lerp(0.18, -0.25, peelP));
      nalaPeelShadow.root.scale.setScalar(1.1 - tipLocked * 0.45);
      nalaPeelShadow.setCurl({ peel: 0.35 + peelP * 0.55, sway: 0.75, eyeGlow: 0.45, time: t });

      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(0.35, STAGE.craneDeckY + 0.10, -0.55);
      reno.root.rotation.y = 0.1;
      reno.setPose({ crouch: 0.35, armR: 1.25 + Math.sin(t * 7) * 0.2, wind });

      kite.root.visible = true;
      kite.root.position.set(1.55, STAGE.craneDeckY + 1.95, -1.45);
      kite.root.rotation.set(0.08, -0.18, -0.06);
      kite.setState({
        stitchGlow: 1.8 + tipLocked * 1.4,
        hasFinalTip: tipLocked > 0.05,
        tipFade: tipLocked,
        flutter: 1.0,
        time: t,
      });

      camPos.set(-0.2, STAGE.craneDeckY + 1.5, 4.9);
      camTarget.set(0.1, STAGE.craneDeckY + 1.6, -1.0);

      keyLight.position.set(-4.0, STAGE.craneDeckY + 5, 2.2);
      keyLight.target.position.set(0.0, STAGE.craneDeckY + 1.2, -0.8);
    } else if (t < 110.8) {
      // S10: SIGNATURE SHOT — Launching the Giant Shadow Kite Through the Smog (103.5 - 110.8s)
      const p = rangeProgress(t, 103.5, 110.8);
      world.setZoneVisibility({ alley: false, roof: false, crane: true });
      fov = lerp(38, 26, easeOutCubic(p));
      wind = 1.0;

      nala.root.position.set(-1.1, STAGE.craneDeckY + 0.10, -0.5);
      nala.root.rotation.y = 0.2;
      nala.setCastShadow(false);
      nala.setPose({ armR: 2.35, armL: 2.15, headTilt: 0.42, wind: 1.0, lantern: 0.9 });

      reno.root.visible = true;
      reno.setCastShadow(false);
      reno.root.position.set(0.1, STAGE.craneDeckY + 0.10, -0.45);
      reno.root.rotation.y = -0.15;
      reno.setPose({ armR: 2.4, armL: 1.8, headTilt: 0.45, wind: 1.0, showNeedle: false });

      // Kite rockets upward from y=20 -> y=32, breaking through smog at y=26.5!
      const lift = easeInOutCubic(p);
      const kx = lerp(1.0, 2.8, lift) + Math.sin(t * 2.8) * 0.45;
      const ky = lerp(STAGE.craneDeckY + 2.2, 32.5, lift);
      const kz = lerp(-1.2, -3.6, lift);
      kite.root.visible = true;
      kite.root.position.set(kx, ky, kz);
      kite.root.rotation.set(-0.35 + Math.sin(t * 3.1) * 0.08, -0.15, Math.cos(t * 2.4) * 0.12);
      kite.setState({
        stitchGlow: 2.4 + smoothstep(106.5, 109.5, t) * 2.2,
        hasFinalTip: true,
        tipFade: 1.0,
        flutter: 1.25,
        time: t,
      });

      world.updateKiteString(0.1, STAGE.craneDeckY + 1.2, -0.45, kx, ky - 1.4, kz, true);

      // Sweeping Crane Pullback & Ascent following the Kite!
      camPos.set(lerp(0.6, 1.8, p), lerp(STAGE.craneDeckY + 1.8, 26.8, lift), lerp(5.4, 11.2, lift));
      camTarget.set(lerp(0.5, kx * 0.7, lift), lerp(STAGE.craneDeckY + 2.5, ky - 1.6, lift), lerp(-1.0, -2.5, lift));

      keyLight.position.set(6, 36, 8);
      keyLight.target.position.set(0, 24, -1);
    } else if (t < 120.4) {
      // S11: Shadows Return Like Ink Petals to Sunlit Alley (110.8 - 120.4s)
      const p = rangeProgress(t, 110.8, 120.4);
      world.setZoneVisibility({ alley: true, roof: false, crane: false });
      fov = 34;
      wind = 0.25;

      // Crane down through sunlit street
      camPos.set(lerp(0.8, -1.2, p), lerp(11.5, 2.4, easeOutCubic(p)), lerp(9.5, 5.8, p));
      camTarget.set(-1.4, lerp(6.0, 1.1, easeOutCubic(p)), -3.0);

      nala.root.visible = false;
      reno.root.visible = false;

      // Baker & citizens regain real cast shadows as ink petals land!
      const landedAll = smoothstep(114.2, 116.8, t);
      baker.root.visible = true;
      baker.root.position.set(-2.2, STAGE.sidewalkY, -3.5);
      baker.root.rotation.y = 0.15;
      baker.setCastShadow(landedAll > 0.65);
      const wakeStretch = smoothstep(116.5, 119.5, t);
      baker.setPose({
        sit: 1 - wakeStretch * 0.4,
        headTilt: lerp(0.25, 0.35, wakeStretch),
        armRaise: wakeStretch * 1.1,
      });

      citizens.forEach((c, idx) => {
        c.root.visible = true;
        c.setCastShadow(landedAll > 0.55);
        const cx = (idx === 0 ? -5.0 : idx === 1 ? 2.6 : 5.4) + t * 0.05;
        c.root.position.set(cx, STAGE.alleyGroundY, -1.4 + idx * 0.55);
        c.root.rotation.y = idx % 2 === 0 ? 0.3 : -0.35;
        c.setPose({
          walk: 0,
          headTilt: lerp(-0.2, 0.38, smoothstep(114.5, 118.5, t)),
          armRaise: smoothstep(115.5, 118.5, t) * 0.65,
        });
      });

      // Returning shadow petals drifting down from sky
      returningPetals.forEach((rp, idx) => {
        const dp = clamp((t - 111.0 - rp.delay) / 4.2, 0, 1);
        rp.mesh.visible = dp < 0.96;
        rp.mesh.position.set(
          lerp(rp.startX, rp.targetX, easeInOutCubic(dp)) + Math.sin(t * 2.5 + idx) * 0.35 * (1 - dp),
          lerp(13.5, 0.18, easeOutCubic(dp)),
          rp.targetZ
        );
        rp.mesh.rotation.set(dp * 1.5, t * 1.6 + idx, Math.sin(t * 2 + idx) * 0.5);
      });

      keyLight.position.set(8, 24, 6);
      keyLight.target.position.set(-1.5, 0.5, -2.5);
    } else {
      // S12: Closing Hero Frame — Sitting Together on Front Deck Casting One Shared Shadow (120.4 - 132.0s)
      const p = rangeProgress(t, 120.4, 132.0);
      world.setZoneVisibility({ alley: false, roof: false, crane: true });
      fov = 44;
      wind = 0.28;

      // Both sit at front lip of deck (z=1.35) casting one long united shadow behind them across wooden deck!
      nala.root.position.set(-0.68, STAGE.craneDeckY + 0.06, 1.32);
      nala.root.rotation.y = 0.18;
      nala.setCastShadow(true);
      nala.setPose({
        legL: 1.38,
        legR: 1.32,
        kneeL: -1.4,
        kneeR: -1.3,
        headTilt: 0.14,
        armL: 0.25,
        armR: 0.18,
        lantern: 0.35,
        wind: 0.22,
      });

      reno.root.visible = true;
      reno.setCastShadow(true); // RENO NOW HAS A SHARED SHADOW!
      reno.root.position.set(0.28, STAGE.craneDeckY + 0.06, 1.32);
      reno.root.rotation.y = -0.15;
      reno.setPose({
        legL: 1.35,
        legR: 1.28,
        kneeL: -1.35,
        kneeR: -1.25,
        headTilt: 0.16,
        armR: 0.72,
        wind: 0.22,
        showNeedle: false,
      });

      // Kite gliding serenely high in the sunlit sky above crane jib
      const kx = 2.6 + Math.sin(t * 0.9) * 0.55;
      const ky = 27.6 + Math.cos(t * 1.1) * 0.35;
      const kz = -8.5;
      kite.root.visible = true;
      kite.root.position.set(kx, ky, kz);
      kite.root.rotation.set(-0.22, -0.18, Math.sin(t * 0.8) * 0.08);
      kite.setState({ stitchGlow: 1.8, hasFinalTip: true, tipFade: 1.0, flutter: 0.35, time: t });
      world.updateKiteString(0.32, STAGE.craneDeckY + 0.95, 1.32, kx, ky - 1.3, kz, true);

      camPos.set(lerp(-0.4, -0.2, p), STAGE.craneDeckY + 3.05, lerp(6.6, 7.6, p));
      camTarget.set(0.5, STAGE.craneDeckY + 2.45, -2.5);

      // Angle key light forward-right so both cast one long united shadow visibly across the deck!
      keyLight.position.set(3.8, STAGE.craneDeckY + 4.5, 8.5);
      keyLight.target.position.set(-0.2, STAGE.craneDeckY, -1.5);
    }

    camera.fov = fov;
    camera.updateProjectionMatrix();
    camera.position.copy(camPos);
    camera.lookAt(camTarget);

    world.updateAtmosphere({
      time: t,
      wind,
      dawn,
      smogSplit,
      sunIntensity,
      awningBend,
      sheetGust,
    });

    renderer.render(scene, camera);
    overlay.render(t, { rain, wind, dawn, flash, sheetWipe, fadeBlack, showSubs: true });
  }

  function renderAsset(assetName, viewName = "three-quarter") {
    setAllFilmVisible(false);
    studioGroup.visible = true;
    scene.background = new THREE.Color(0x30394a);
    if (scene.fog) scene.fog.density = 0;
    benchWarmLight.intensity = 0;
    craneWarmLight.intensity = 0;
    keyLight.intensity = 0.0;
    rimLight.intensity = 0.0;
    hemiLight.intensity = 1.25;

    let targetObj = nala.root;
    let focusY = 0.95;
    let dist = 2.6;

    if (assetName === "nala") {
      nala.root.visible = true;
      nala.root.position.set(0, 0, 0);
      nala.root.rotation.set(0, 0, 0);
      nala.setCastShadow(true);
      nala.setPose({ walkAmp: 0, lantern: 1.0, beam: 0.0, armL: 0.35, armR: -0.15 });
      targetObj = nala.root;
      focusY = 0.98;
      dist = 3.1;
    } else if (assetName === "reno") {
      reno.root.visible = true;
      reno.root.position.set(0, 0, 0);
      reno.root.rotation.set(0, 0, 0);
      reno.setPose({ walkAmp: 0, armR: 0.45, showNeedle: true });
      targetObj = reno.root;
      focusY = 0.75;
      dist = 2.5;
    } else if (assetName === "kite") {
      kite.root.visible = true;
      kite.root.position.set(0, 2.2, 0);
      kite.root.rotation.set(0, 0, 0);
      kite.setState({ stitchGlow: 1.6, hasFinalTip: true, tipFade: 1.0, flutter: 0.25, time: 1.2 });
      targetObj = kite.root;
      focusY = 2.15;
      dist = 5.6;
    } else if (assetName === "baker") {
      baker.root.visible = true;
      baker.root.position.set(0, 0, 0);
      baker.root.rotation.set(0, 0, 0);
      baker.setPose({ sit: 0 });
      targetObj = baker.root;
      focusY = 0.92;
      dist = 2.9;
    }

    camera.fov = 38;
    camera.updateProjectionMatrix();

    if (viewName === "front") {
      camera.position.set(0, focusY, dist);
      camera.lookAt(0, focusY, 0);
    } else if (viewName === "side") {
      camera.position.set(dist, focusY, 0.25);
      camera.lookAt(0, focusY, 0);
    } else if (viewName === "detail") {
      const detY = assetName === "kite" ? focusY + 0.35 : focusY + 0.32;
      camera.position.set(dist * 0.42, detY, dist * 0.48);
      camera.lookAt(0, detY, 0);
    } else {
      camera.position.set(dist * 0.65, focusY + 0.25, dist * 0.78);
      camera.lookAt(0, focusY, 0);
    }

    renderer.render(scene, camera);
    overlay.render(0, { rain: 0, wind: 0, dawn: 0, flash: 0, sheetWipe: 0, fadeBlack: 0, showSubs: false });
  }

  return { renderFilm, renderAsset };
}
