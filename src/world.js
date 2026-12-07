import * as THREE from "three";
import { PALETTE, STAGE, mulberry32, clamp, lerp } from "./palette.js";

function makeBoxMesh(w, h, d, mat, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  return m;
}

function createStreetLamp(tex, { x, y = 0, z = 0, intensity = 2.6 } = {}) {
  const g = new THREE.Group();
  g.position.set(x, y, z);

  const ironMat = new THREE.MeshStandardMaterial({ color: 0x161b24, roughness: 0.55, metalness: 0.65 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.085, 4.4, 10), ironMat);
  pole.position.y = 2.2;
  pole.castShadow = true;
  g.add(pole);

  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.06, 0.06), ironMat);
  arm.position.set(0.28, 4.35, 0);
  g.add(arm);

  const hood = new THREE.Mesh(new THREE.ConeGeometry(0.26, 0.16, 8), ironMat);
  hood.position.set(0.55, 4.30, 0);
  g.add(hood);

  const bulbMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 3.0,
    roughness: 0.15,
  });
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), bulbMat);
  bulb.position.set(0.55, 4.18, 0);
  g.add(bulb);

  const coneMat = new THREE.MeshBasicMaterial({
    color: PALETTE.amber,
    alphaMap: tex.beamMap,
    transparent: true,
    opacity: 0.24,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75, 4.2, 24, 1, true), coneMat);
  cone.position.set(0.55, 2.08, 0);
  g.add(cone);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: PALETTE.amber,
      transparent: true,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.set(0.55, 4.18, 0.05);
  halo.scale.set(1.5, 1.5, 1);
  g.add(halo);

  const light = new THREE.PointLight(PALETTE.amber, intensity, 11, 1.6);
  light.position.set(0.55, 4.0, 0.25);
  g.add(light);

  return { group: g, light, bulbMat, coneMat, halo };
}

export function createWorld(scene, tex) {
  const rng = mulberry32(808);

  // Materials
  const brickMat = new THREE.MeshStandardMaterial({
    map: tex.brickMap,
    bumpMap: tex.paperBump,
    bumpScale: 0.015,
    roughness: 0.85,
    metalness: 0.05,
  });
  const paperDarkMat = new THREE.MeshStandardMaterial({
    color: 0x1d2330,
    map: tex.paperMap,
    bumpMap: tex.paperBump,
    bumpScale: 0.012,
    roughness: 0.90,
  });
  const cobbleMat = new THREE.MeshStandardMaterial({
    map: tex.cobbleMap,
    roughnessMap: tex.cobbleRough,
    roughness: 0.72,
    metalness: 0.08,
  });
  const tinMat = new THREE.MeshStandardMaterial({
    map: tex.tinMap,
    bumpMap: tex.tinBump,
    bumpScale: 0.025,
    roughness: 0.42,
    metalness: 0.58,
  });
  const ironMat = new THREE.MeshStandardMaterial({
    color: 0x1b212c,
    roughness: 0.48,
    metalness: 0.65,
  });
  const windowLitMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.5,
    roughness: 0.3,
  });
  const windowDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0b0e15,
    roughness: 0.35,
  });
  const woodMat = new THREE.MeshStandardMaterial({
    color: 0x4b382a,
    map: tex.paperMap,
    roughness: 0.86,
  });

  // =========================================================================
  // 0. SKY, PARALLAX SILHOUETTES, SMOG CEILING & SUNBEAMS
  // =========================================================================
  const skyMat = new THREE.ShaderMaterial({
    uniforms: {
      uTopColor: { value: new THREE.Color(0x0b0f18) },
      uBotColor: { value: new THREE.Color(0x1f2838) },
    },
    vertexShader: `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 uTopColor;
      uniform vec3 uBotColor;
      varying vec2 vUv;
      void main() {
        vec3 col = mix(uBotColor, uTopColor, smoothstep(0.0, 1.0, vUv.y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
    depthWrite: false,
  });
  const skyBackdrop = new THREE.Mesh(new THREE.PlaneGeometry(180, 95), skyMat);
  skyBackdrop.position.set(4, 16, -42);
  scene.add(skyBackdrop);

  // 3 Parallax Background Tenement Skyline Layers (z = -30, -21, -14)
  const bgGroup = new THREE.Group();
  scene.add(bgGroup);
  const bgLayerSpecs = [
    { z: -30, color: 0x101520, count: 16, span: 72, minH: 14, maxH: 25 },
    { z: -21, color: 0x151b28, count: 14, span: 58, minH: 10, maxH: 21 },
    { z: -13.5, color: 0x1b2232, count: 12, span: 48, minH: 8, maxH: 18 },
  ];
  const bgWindows = [];
  for (const spec of bgLayerSpecs) {
    const layerMat = new THREE.MeshStandardMaterial({
      color: spec.color,
      map: tex.paperMap,
      roughness: 0.94,
    });
    for (let i = 0; i < spec.count; i++) {
      const w = 3.2 + rng() * 3.4;
      const h = spec.minH + rng() * (spec.maxH - spec.minH);
      const x = -spec.span * 0.5 + (i / (spec.count - 1)) * spec.span + (rng() - 0.5) * 1.4;
      const b = makeBoxMesh(w, h, 0.35, layerMat, { x, y: h * 0.5 - 2, z: spec.z, cast: false, receive: false });
      bgGroup.add(b);
      // Gable or water tower silhouette
      if (rng() > 0.45) {
        const cap = makeBoxMesh(w * 0.55, 1.6 + rng() * 1.6, 0.30, layerMat, { x, y: h - 1.2, z: spec.z - 0.05, cast: false, receive: false });
        bgGroup.add(cap);
      }
      // Subtle distant lit windows
      for (let r = 0; r < 3; r++) {
        if (rng() > 0.55) {
          const wy = 4 + rng() * (h - 7);
          const wx = x + (rng() - 0.5) * (w * 0.5);
          const wm = new THREE.Mesh(
            new THREE.PlaneGeometry(0.35, 0.55),
            new THREE.MeshBasicMaterial({ color: PALETTE.amber, transparent: true, opacity: 0.35 + rng() * 0.4 })
          );
          wm.position.set(wx, wy, spec.z + 0.20);
          bgGroup.add(wm);
          bgWindows.push(wm);
        }
      }
    }
  }

  // Smog Ceiling Bank (Layered 2.5D cardboard clouds at y=25.5..29.5)
  const smogGroup = new THREE.Group();
  scene.add(smogGroup);
  const smogCards = [];
  for (let i = 0; i < 14; i++) {
    const mat = new THREE.MeshBasicMaterial({
      map: tex.smogMap,
      color: i % 2 === 0 ? 0x3e4759 : 0x5c5346,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    const side = i % 2 === 0 ? -1 : 1;
    const baseX = (i - 6.5) * 3.4;
    const baseY = STAGE.smogY + (rng() - 0.5) * 2.6;
    const baseZ = -10 + (i % 4) * 3.5;
    const card = new THREE.Mesh(new THREE.PlaneGeometry(11.5, 5.2), mat);
    card.position.set(baseX, baseY, baseZ);
    smogGroup.add(card);
    smogCards.push({ card, mat, baseX, baseY, baseZ, side, speed: 0.35 + rng() * 0.55, phase: rng() * Math.PI * 2 });
  }

  // Sunbeam Shafts + Soft Sun Burst Halo (burst down in S10-S12)
  const sunbeamGroup = new THREE.Group();
  scene.add(sunbeamGroup);
  const sunShafts = [];
  for (let i = 0; i < 5; i++) {
    const sMat = new THREE.MeshBasicMaterial({
      color: PALETTE.sunlight,
      alphaMap: tex.beamMap,
      transparent: true,
      opacity: 0.0,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    });
    const shaft = new THREE.Mesh(new THREE.PlaneGeometry(5.5 + i * 0.8, 38), sMat);
    shaft.position.set(-4 + i * 3.6, 17, -3.5 + (i % 2) * 2.2);
    shaft.rotation.z = -0.22;
    sunbeamGroup.add(shaft);
    sunShafts.push({ shaft, mat: sMat });
  }
  const sunHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: PALETTE.sunlight,
      transparent: true,
      opacity: 0.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  sunHalo.position.set(2.5, 28.5, -10.0);
  sunHalo.scale.set(26, 26, 1);
  sunbeamGroup.add(sunHalo);

  // =========================================================================
  // 1. ZONE 1 — LOWER ALLEY (S1, S2, S3, S11)
  // =========================================================================
  const zoneAlley = new THREE.Group();
  scene.add(zoneAlley);

  // Cobblestone road + raised sidewalks
  const road = makeBoxMesh(36, 0.2, 16, cobbleMat, { x: 0, y: -0.10, z: -2, cast: false, receive: true });
  zoneAlley.add(road);
  const backSidewalk = makeBoxMesh(34, 0.14, 3.6, paperDarkMat, { x: 0, y: 0.07, z: -5.0, cast: false, receive: true });
  zoneAlley.add(backSidewalk);

  // Tenement buildings lining back of alley (z = -6.8)
  const alleyBuildings = [
    { x: -10, w: 6.4, h: 13.5, z: -7.2 },
    { x: -3.2, w: 7.2, h: 15.0, z: -6.8 },
    { x: 4.0, w: 6.8, h: 14.2, z: -7.1 },
    { x: 11.2, w: 7.0, h: 16.0, z: -6.9 },
  ];
  for (const b of alleyBuildings) {
    zoneAlley.add(makeBoxMesh(b.w, b.h, 2.4, brickMat, { x: b.x, y: b.h * 0.5, z: b.z, cast: true, receive: true }));
    // Window cutouts with cross-muntin frames (skip upper-left title zone)
    for (let row = 0; row < 3; row++) {
      for (let col = -1; col <= 1; col++) {
        const wx = b.x + col * 1.75;
        const wy = 4.5 + row * 3.1;
        const inTitleZone = wx < 1.2 && wy > 7.2;
        const lit = !inTitleZone && rng() > 0.52;
        const win = makeBoxMesh(0.72, 1.15, 0.06, lit ? windowLitMat : windowDarkMat, {
          x: wx,
          y: wy,
          z: b.z + 1.22,
          cast: false,
          receive: false,
        });
        zoneAlley.add(win);
        if (lit) {
          zoneAlley.add(makeBoxMesh(0.76, 0.06, 0.08, ironMat, { x: wx, y: wy, z: b.z + 1.25, cast: false }));
          zoneAlley.add(makeBoxMesh(0.06, 1.18, 0.08, ironMat, { x: wx, y: wy, z: b.z + 1.25, cast: false }));
        }
      }
    }
  }

  // Sleeping Baker's Bench at (-2.2, 0.14, -3.5) — flush against brick shadow wall
  const benchGroup = new THREE.Group();
  benchGroup.position.set(-2.2, STAGE.sidewalkY, -3.55);
  zoneAlley.add(benchGroup);
  benchGroup.add(makeBoxMesh(2.0, 0.08, 0.55, woodMat, { y: 0.34 }));
  benchGroup.add(makeBoxMesh(2.0, 0.44, 0.07, woodMat, { y: 0.62, z: -0.24 }));
  benchGroup.add(makeBoxMesh(0.08, 0.34, 0.5, ironMat, { x: -0.82, y: 0.17 }));
  benchGroup.add(makeBoxMesh(0.08, 0.34, 0.5, ironMat, { x: 0.82, y: 0.17 }));

  // Iron Catwalk (y = 3.2, z = -4.2) for Nala in S2
  const catwalk = new THREE.Group();
  catwalk.position.set(0, STAGE.catwalkY, -4.3);
  zoneAlley.add(catwalk);
  catwalk.add(makeBoxMesh(16, 0.14, 1.45, ironMat, { y: -0.07 }));
  for (let i = -7; i <= 7; i += 2) {
    catwalk.add(makeBoxMesh(0.06, 0.95, 0.06, ironMat, { x: i, y: 0.45, z: 0.68 }));
  }
  catwalk.add(makeBoxMesh(16, 0.06, 0.06, ironMat, { y: 0.92, z: 0.68 }));

  // Corrugated Tin Awning (hinged at wall so it bends when Nala drops onto it!)
  const tinAwningPivot = new THREE.Group();
  tinAwningPivot.position.set(1.5, STAGE.awningY, -5.5);
  zoneAlley.add(tinAwningPivot);
  const awningSheet = makeBoxMesh(3.2, 0.08, 2.2, tinMat, { x: 0, y: 0, z: 1.1, rx: 0.18 });
  tinAwningPivot.add(awningSheet);

  // Alley Streetlamps
  const alleyLamps = [
    createStreetLamp(tex, { x: -4.2, y: STAGE.sidewalkY, z: -3.2, intensity: 3.4 }),
    createStreetLamp(tex, { x: 3.2, y: STAGE.sidewalkY, z: -3.2, intensity: 3.0 }),
    createStreetLamp(tex, { x: -9.8, y: STAGE.sidewalkY, z: -3.2, intensity: 2.2 }),
  ];
  for (const l of alleyLamps) zoneAlley.add(l.group);

  // Foreground Framing Parallax Girders (kept below rooftop y=5.4 so never blocks S4!)
  const fgGirderL = makeBoxMesh(0.55, 5.4, 0.35, ironMat, { x: -10.5, y: 2.7, z: 2.8, cast: false });
  const fgGirderR = makeBoxMesh(0.50, 5.4, 0.35, ironMat, { x: 10.8, y: 2.7, z: 3.1, cast: false });
  zoneAlley.add(fgGirderL, fgGirderR);

  // =========================================================================
  // 2. ZONE 2 — ROOFTOP CORRIDOR & CLOTHESLINES (S4, S5)
  // =========================================================================
  const zoneRoof = new THREE.Group();
  scene.add(zoneRoof);

  // Building A (x = -6..6.5, top y = 6.2) & Building B (x = 9.2..22, top y = 6.8)
  const roofA = makeBoxMesh(12.5, 9.0, 9.5, brickMat, { x: 0.25, y: STAGE.roofAY - 4.5, z: -1.5 });
  const roofACap = makeBoxMesh(12.9, 0.32, 9.9, tinMat, { x: 0.25, y: STAGE.roofAY - 0.16, z: -1.5 });
  const roofB = makeBoxMesh(13.0, 9.6, 9.5, brickMat, { x: 15.7, y: STAGE.roofBY - 4.8, z: -1.5 });
  const roofBCap = makeBoxMesh(13.4, 0.32, 9.9, tinMat, { x: 15.7, y: STAGE.roofBY - 0.16, z: -1.5 });
  zoneRoof.add(roofA, roofACap, roofB, roofBCap);

  // Brick Chimneys + Animated Smoke Puffs
  const chimneyPositions = [
    { x: -2.5, y: STAGE.roofAY, z: -2.4 },
    { x: 4.2, y: STAGE.roofAY, z: -2.8 },
    { x: 11.4, y: STAGE.roofBY, z: -2.5 },
    { x: 16.8, y: STAGE.roofBY, z: -2.2 },
  ];
  const smokePuffs = [];
  const puffMat = new THREE.MeshBasicMaterial({ color: 0x222938, transparent: true, opacity: 0.45 });
  for (const cp of chimneyPositions) {
    zoneRoof.add(makeBoxMesh(0.95, 1.9, 0.95, brickMat, { x: cp.x, y: cp.y + 0.95, z: cp.z }));
    zoneRoof.add(makeBoxMesh(1.12, 0.18, 1.12, ironMat, { x: cp.x, y: cp.y + 1.92, z: cp.z }));
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.32 + s * 0.12, 8, 8), puffMat);
      puff.position.set(cp.x, cp.y + 2.2 + s * 0.65, cp.z);
      zoneRoof.add(puff);
      smokePuffs.push({ mesh: puff, baseX: cp.x, baseY: cp.y + 2.15, offset: s * 0.33 });
    }
  }

  // Corrugated Air Vent Housing (set back at z=-2.9 so rooftop sprint lane stays clear)
  const ventGroup = new THREE.Group();
  ventGroup.position.set(13.8, STAGE.roofBY, -2.9);
  zoneRoof.add(ventGroup);
  ventGroup.add(makeBoxMesh(2.4, 1.75, 1.6, tinMat, { y: 0.875 }));
  for (let l = 0; l < 4; l++) {
    ventGroup.add(makeBoxMesh(1.4, 0.08, 0.14, ironMat, { y: 0.45 + l * 0.28, z: 0.82, rx: 0.4 }));
  }

  // Rooftop Streetlamps
  const roofLamp1 = createStreetLamp(tex, { x: 2.0, y: STAGE.roofAY, z: -3.2, intensity: 3.6 });
  const roofLamp2 = createStreetLamp(tex, { x: 10.6, y: STAGE.roofBY, z: -3.2, intensity: 3.6 });
  zoneRoof.add(roofLamp1.group, roofLamp2.group);

  // Clothesline across roof gap (x = 5.6..10.4, y = 8.4, z = -0.8)
  const linePoleL = makeBoxMesh(0.08, 2.4, 0.08, ironMat, { x: 5.5, y: STAGE.roofAY + 1.2, z: -0.8 });
  const linePoleR = makeBoxMesh(0.08, 1.8, 0.08, ironMat, { x: 10.4, y: STAGE.roofBY + 0.9, z: -0.8 });
  const clotheslineRope = new THREE.Mesh(
    new THREE.CylinderGeometry(0.014, 0.014, 4.95, 6),
    ironMat
  );
  clotheslineRope.rotation.z = Math.PI * 0.5;
  clotheslineRope.position.set(7.95, STAGE.clotheslineY, -0.8);
  zoneRoof.add(linePoleL, linePoleR, clotheslineRope);

  const bedsheetMat = new THREE.MeshStandardMaterial({
    map: tex.linenMap,
    roughness: 0.92,
    side: THREE.DoubleSide,
  });
  const bedsheets = [];
  for (let i = 0; i < 5; i++) {
    const piv = new THREE.Group();
    piv.position.set(6.0 + i * 0.96, STAGE.clotheslineY, -0.8);
    zoneRoof.add(piv);
    const sheetGeo = new THREE.PlaneGeometry(0.84, 1.38, 1, 4);
    sheetGeo.translate(0, -0.69, 0);
    const sheet = new THREE.Mesh(sheetGeo, bedsheetMat);
    sheet.castShadow = true;
    piv.add(sheet);
    bedsheets.push({ piv, baseX: piv.position.x, phase: i * 0.7 });
  }

  // =========================================================================
  // 3. ZONE 3 — IRON CRANE TOWER & HIGH PLATFORM (S6, S7, S8, S9, S10, S12)
  // =========================================================================
  const zoneCrane = new THREE.Group();
  scene.add(zoneCrane);

  // 4 Vertical Corner Truss Posts (front posts stop cleanly at deck y=18.0 so cameras stay unobstructed!)
  zoneCrane.add(makeBoxMesh(0.18, 16.5, 0.18, ironMat, { x: -2.4, y: 14.25, z: -2.6 }));
  zoneCrane.add(makeBoxMesh(0.18, 16.5, 0.18, ironMat, { x: 2.4, y: 14.25, z: -2.6 }));
  zoneCrane.add(makeBoxMesh(0.18, 12.0, 0.18, ironMat, { x: -2.4, y: 12.0, z: 0.6 }));
  zoneCrane.add(makeBoxMesh(0.18, 12.0, 0.18, ironMat, { x: 2.4, y: 12.0, z: 0.6 }));
  // Cross bracing & climbing ladder rungs
  for (let y = 7.5; y < 22.0; y += 2.2) {
    zoneCrane.add(makeBoxMesh(4.9, 0.12, 0.12, ironMat, { y, z: -2.6 }));
    zoneCrane.add(makeBoxMesh(5.3, 0.08, 0.08, ironMat, { y: y + 1.1, z: -2.6, rz: 0.42 }));
    if (y < 17.5) {
      zoneCrane.add(makeBoxMesh(4.9, 0.12, 0.12, ironMat, { y, z: 0.6 }));
      zoneCrane.add(makeBoxMesh(5.3, 0.08, 0.08, ironMat, { y: y + 1.1, z: 0.6, rz: -0.42 }));
    }
  }
  for (let y = 7.0; y <= 18.0; y += 0.45) {
    zoneCrane.add(makeBoxMesh(0.68, 0.045, 0.045, ironMat, { x: -1.4, y, z: 0.72 }));
  }

  // High Crane Platform Deck (y = 18.0)
  zoneCrane.add(makeBoxMesh(8.4, 0.28, 5.2, ironMat, { x: 0, y: STAGE.craneDeckY - 0.14, z: -1.0 }));
  zoneCrane.add(makeBoxMesh(8.2, 0.10, 4.9, woodMat, { x: 0, y: STAGE.craneDeckY + 0.05, z: -1.0 }));
  // Guardrails around back & left edges
  zoneCrane.add(makeBoxMesh(8.4, 0.06, 0.06, ironMat, { x: 0, y: STAGE.craneDeckY + 0.95, z: -3.45 }));
  for (let x = -4.0; x <= 4.0; x += 1.6) {
    zoneCrane.add(makeBoxMesh(0.06, 0.95, 0.06, ironMat, { x, y: STAGE.craneDeckY + 0.48, z: -3.45 }));
  }

  // Overhead Jib Boom & Spinning Pulley Wheel + Blinking Beacon
  const jibBoom = makeBoxMesh(12.5, 0.45, 0.55, ironMat, { x: 2.2, y: 22.6, z: -1.2, rz: 0.12 });
  zoneCrane.add(jibBoom);
  const pulleyWheel = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.07, 8, 18), ironMat);
  pulleyWheel.position.set(2.4, 21.8, -1.2);
  zoneCrane.add(pulleyWheel);

  const beaconMat = new THREE.MeshStandardMaterial({
    color: PALETTE.crimsonBeacon,
    emissive: PALETTE.crimsonBeacon,
    emissiveIntensity: 1.5,
  });
  const beaconBulb = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 10), beaconMat);
  beaconBulb.position.set(-2.4, 22.9, 0.6);
  zoneCrane.add(beaconBulb);

  // Crane Practical Lantern Post at (-2.4, 18.0, -0.4) — Nala steps in front of it in S9!
  const craneLamp = createStreetLamp(tex, { x: -2.9, y: STAGE.craneDeckY, z: -0.6, intensity: 3.8 });
  zoneCrane.add(craneLamp.group);

  // Golden Kite Tether String (stretched between platform/roof & flying kite in S10-S12)
  const kiteStringMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.2,
    roughness: 0.3,
  });
  const kiteString = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.0, 6), kiteStringMat);
  kiteString.visible = false;
  scene.add(kiteString);

  function setZoneVisibility({ alley = false, roof = false, crane = false, backdrop = true } = {}) {
    zoneAlley.visible = alley;
    zoneRoof.visible = roof;
    zoneCrane.visible = crane;
    skyBackdrop.visible = backdrop;
    bgGroup.visible = backdrop;
    smogGroup.visible = backdrop;
    sunbeamGroup.visible = backdrop;
  }

  function updateAtmosphere({ time = 0, wind = 0.3, dawn = 0, smogSplit = 0, sunIntensity = 0, awningBend = 0, sheetGust = 0 } = {}) {
    // Interpolate sky colors from indigo storm -> golden dawn
    const topNight = new THREE.Color(0x0b0f18);
    const topDawn = new THREE.Color(0x364a6e);
    const botNight = new THREE.Color(0x1e2636);
    const botDawn = new THREE.Color(0xe6ad5c);
    skyMat.uniforms.uTopColor.value.copy(topNight).lerp(topDawn, dawn);
    skyMat.uniforms.uBotColor.value.copy(botNight).lerp(botDawn, dawn);

    // Tin awning bend reaction
    tinAwningPivot.rotation.x = awningBend;

    // Chimney smoke puffs
    for (const sp of smokePuffs) {
      const cycle = (time * 0.32 + sp.offset) % 1;
      sp.mesh.position.y = sp.baseY + cycle * 2.4;
      sp.mesh.position.x = sp.baseX + cycle * (0.8 + wind * 1.4);
      sp.mesh.scale.setScalar(0.6 + cycle * 1.1);
    }

    // Clothesline bedsheets whip smoothly with travel gusts
    for (const bs of bedsheets) {
      const gust = Math.sin(time * 4.5 + bs.phase) * (0.14 + wind * 0.25) + sheetGust;
      bs.piv.rotation.x = 0.12 + wind * 0.45 + gust * 0.55;
      bs.piv.rotation.z = Math.cos(time * 3.8 + bs.phase) * (0.08 + wind * 0.18);
    }

    // Crane pulley & blinking beacon
    pulleyWheel.rotation.z = time * 0.8;
    beaconMat.emissiveIntensity = 0.4 + 2.4 * Math.pow(0.5 + 0.5 * Math.sin(time * 3.8), 4);

    // Smog ceiling parting in S10-S12!
    for (const sc of smogCards) {
      const drift = Math.sin(time * sc.speed + sc.phase) * 0.65;
      const splitOffset = sc.side * smogSplit * 16.0;
      sc.card.position.x = sc.baseX + drift + splitOffset;
      sc.card.position.y = sc.baseY + smogSplit * 4.5;
      sc.mat.opacity = clamp(0.92 * (1 - smogSplit * 0.72), 0.12, 0.92);
    }

    // Sunbeam shafts descending + Sun Burst Halo
    for (let i = 0; i < sunShafts.length; i++) {
      const pulse = 0.85 + 0.15 * Math.sin(time * 1.4 + i);
      sunShafts[i].mat.opacity = sunIntensity * 0.42 * pulse;
      sunShafts[i].shaft.visible = sunIntensity > 0.01;
    }
    sunHalo.material.opacity = sunIntensity * 0.85;
    sunHalo.visible = sunIntensity > 0.01;

    // Lamp flicker life
    alleyLamps.forEach((l, idx) => {
      const flick = 0.92 + 0.08 * Math.sin(time * 11.0 + idx * 2.1);
      l.light.intensity = (3.1 - idx * 0.3) * flick * (1 - dawn * 0.55);
      l.coneMat.opacity = 0.24 * flick * (1 - dawn * 0.75);
    });
  }

  function updateKiteString(ax, ay, az, bx, by, bz, visible = true) {
    kiteString.visible = visible;
    if (!visible) return;
    const pA = new THREE.Vector3(ax, ay, az);
    const pB = new THREE.Vector3(bx, by, bz);
    const dir = new THREE.Vector3().subVectors(pB, pA);
    const len = dir.length();
    if (len < 0.01) {
      kiteString.visible = false;
      return;
    }
    kiteString.position.copy(pA).addScaledVector(dir, 0.5);
    kiteString.scale.set(1, len, 1);
    kiteString.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  }

  return {
    setZoneVisibility,
    updateAtmosphere,
    updateKiteString,
    zoneAlley,
    zoneRoof,
    zoneCrane,
    alleyLamps,
    craneLamp,
  };
}
