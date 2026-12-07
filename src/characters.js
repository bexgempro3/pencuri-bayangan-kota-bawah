import * as THREE from "three";
import { PALETTE, clamp, lerp } from "./palette.js";

function makeCardGeo(points, depth = 0.036, bevel = 0.007) {
  const shape = new THREE.Shape();
  shape.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    shape.lineTo(points[i][0], points[i][1]);
  }
  shape.closePath();
  const geo = new THREE.ExtrudeGeometry(shape, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
    curveSegments: 8,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function makeRoundRectGeo(w, h, r = 0.02, depth = 0.035, bevel = 0.006) {
  const hw = w * 0.5;
  const hh = h * 0.5;
  const cr = Math.min(r, hw * 0.45, hh * 0.45);
  const s = new THREE.Shape();
  s.moveTo(-hw + cr, -hh);
  s.lineTo(hw - cr, -hh);
  s.quadraticCurveTo(hw, -hh, hw, -hh + cr);
  s.lineTo(hw, hh - cr);
  s.quadraticCurveTo(hw, hh, hw - cr, hh);
  s.lineTo(-hw + cr, hh);
  s.quadraticCurveTo(-hw, hh, -hw, hh - cr);
  s.lineTo(-hw, -hh + cr);
  s.quadraticCurveTo(-hw, -hh, -hw + cr, -hh);
  const geo = new THREE.ExtrudeGeometry(s, {
    depth,
    bevelEnabled: bevel > 0,
    bevelThickness: bevel,
    bevelSize: bevel,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth * 0.5);
  return geo;
}

function makeMatPair(colorHex, tex, { roughness = 0.85, metalness = 0.05, emissive = 0x000000, emissiveIntensity = 0 } = {}) {
  const front = new THREE.MeshStandardMaterial({
    color: colorHex,
    map: tex?.paperMap || null,
    bumpMap: tex?.paperBump || null,
    bumpScale: 0.008,
    roughness,
    metalness,
    emissive,
    emissiveIntensity,
  });
  const sideInk = new THREE.MeshStandardMaterial({
    color: PALETTE.ink,
    roughness: 0.92,
    metalness: 0.05,
  });
  return [front, sideInk];
}

function addCard(parent, geo, mats, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, cast = true, receive = true } = {}) {
  const m = new THREE.Mesh(geo, mats);
  m.position.set(x, y, z);
  m.rotation.set(rx, ry, rz);
  m.castShadow = cast;
  m.receiveShadow = receive;
  parent.add(m);
  return m;
}

function createBrassLantern(tex) {
  const g = new THREE.Group();
  const brassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brass,
    roughness: 0.32,
    metalness: 0.78,
  });
  const glassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 2.2,
    roughness: 0.15,
  });
  const handle = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.008, 8, 16, Math.PI), brassMat);
  handle.position.y = 0.0;
  g.add(handle);

  const cap = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.07, 8), brassMat);
  cap.position.y = -0.05;
  g.add(cap);

  const glass = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.12, 8), glassMat);
  glass.position.y = -0.14;
  g.add(glass);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.03, 8), brassMat);
  base.position.y = -0.21;
  g.add(base);

  const halo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: PALETTE.amber,
      transparent: true,
      opacity: 0.75,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  halo.position.y = -0.14;
  halo.scale.set(0.65, 0.65, 1);
  g.add(halo);

  const light = new THREE.PointLight(PALETTE.amber, 1.8, 5.5, 1.8);
  light.position.set(0, -0.14, 0.08);
  g.add(light);

  return { group: g, light, halo, glassMat };
}

export function createNala(tex) {
  const root = new THREE.Group();
  root.name = "nala";

  const coatMat = makeMatPair(0x323d52, tex, { roughness: 0.82 });
  const boneMat = makeMatPair(0xe6ddd0, tex, { roughness: 0.76 });
  const inkMat = makeMatPair(0x161c28, tex, { roughness: 0.88 });
  const skinMat = makeMatPair(0xe4c2a2, tex, { roughness: 0.70 });
  const hatBandMat = makeMatPair(0xc2863e, tex, { roughness: 0.65 });
  const brassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brass,
    roughness: 0.28,
    metalness: 0.82,
  });
  const copperMat = new THREE.MeshStandardMaterial({
    color: 0xa45d36,
    roughness: 0.34,
    metalness: 0.78,
  });
  const monocleGlowMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 2.6,
    roughness: 0.15,
  });

  // Hips root (y = 0.80m above ground so boots touch y=0)
  const hips = new THREE.Group();
  hips.position.set(0, 0.80, 0);
  root.add(hips);

  addCard(hips, makeRoundRectGeo(0.32, 0.16, 0.04, 0.06), coatMat, { y: 0.03 });
  addCard(hips, makeRoundRectGeo(0.34, 0.055, 0.015, 0.072), inkMat, { y: 0.09, z: 0.005 });
  const buckle = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.055, 0.082), brassMat);
  buckle.position.set(0, 0.09, 0.012);
  hips.add(buckle);

  // Coat tails (independent wind-lagging flaps)
  const coatTailL = new THREE.Group();
  coatTailL.position.set(-0.09, 0.06, -0.028);
  hips.add(coatTailL);
  addCard(
    coatTailL,
    makeCardGeo([[-0.11, 0], [0.09, 0], [0.12, -0.56], [-0.17, -0.52]], 0.022, 0.005),
    coatMat
  );

  const coatTailR = new THREE.Group();
  coatTailR.position.set(0.09, 0.06, -0.022);
  hips.add(coatTailR);
  addCard(
    coatTailR,
    makeCardGeo([[-0.09, 0], [0.11, 0], [0.17, -0.52], [-0.12, -0.56]], 0.022, 0.005),
    coatMat
  );

  // Articulated legs (thigh -> knee -> shin -> boot)
  function buildLeg(side) {
    const hipPiv = new THREE.Group();
    hipPiv.position.set(side * 0.095, -0.02, side * 0.014);
    hips.add(hipPiv);
    addCard(hipPiv, makeRoundRectGeo(0.115, 0.40, 0.04, 0.042), inkMat, { y: -0.19 });

    const kneePiv = new THREE.Group();
    kneePiv.position.set(0, -0.39, 0);
    hipPiv.add(kneePiv);
    addCard(kneePiv, makeRoundRectGeo(0.095, 0.34, 0.03, 0.038), inkMat, { y: -0.16 });
    // Boot
    addCard(
      kneePiv,
      makeCardGeo([[-0.055, 0], [0.055, 0], [0.115, -0.08], [0.115, -0.125], [-0.065, -0.125]], 0.05, 0.006),
      makeMatPair(0x0c0e14, tex, { roughness: 0.52 }),
      { y: -0.265, z: 0.01 }
    );
    return { hipPiv, kneePiv };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  // Torso
  const torso = new THREE.Group();
  torso.position.set(0, 0.10, 0);
  hips.add(torso);
  addCard(
    torso,
    makeCardGeo([[-0.17, 0], [0.17, 0], [0.22, 0.48], [0.15, 0.56], [-0.15, 0.56], [-0.22, 0.48]], 0.068, 0.009),
    coatMat
  );
  // Bone-white V collar & scarf lapel
  addCard(
    torso,
    makeCardGeo([[-0.13, 0.53], [0.13, 0.53], [0.06, 0.24], [0, 0.18], [-0.06, 0.24]], 0.02, 0.004),
    boneMat,
    { z: 0.036 }
  );
  // Brass coat buttons
  for (let i = 0; i < 3; i++) {
    const btn = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.016, 10), brassMat);
    btn.rotation.x = Math.PI * 0.5;
    btn.position.set(0.045, 0.14 + i * 0.09, 0.048);
    torso.add(btn);
  }

  // Head + Fedora + Monocle
  const head = new THREE.Group();
  head.position.set(0, 0.56, 0.01);
  torso.add(head);
  // Neck
  addCard(head, makeRoundRectGeo(0.09, 0.10, 0.02, 0.04), skinMat, { y: 0.03, z: -0.005 });
  // Face plate
  addCard(
    head,
    makeCardGeo([[-0.105, 0.07], [0.095, 0.06], [0.13, 0.16], [0.105, 0.29], [-0.11, 0.29], [-0.125, 0.17]], 0.058, 0.008),
    skinMat
  );
  // Dark inked hair tuft under hat
  addCard(
    head,
    makeCardGeo([[-0.135, 0.15], [-0.04, 0.24], [0.09, 0.24], [-0.11, 0.31], [-0.15, 0.23]], 0.064, 0.005),
    inkMat,
    { z: -0.004 }
  );
  // Eyes
  const eyeGeo = new THREE.BoxGeometry(0.024, 0.016, 0.014);
  const eyeL = new THREE.Mesh(eyeGeo, new THREE.MeshStandardMaterial({ color: PALETTE.ink }));
  eyeL.position.set(-0.02, 0.195, 0.044);
  head.add(eyeL);

  // Glowing Amber Monocle + SpotLight Beam
  const monocleGroup = new THREE.Group();
  monocleGroup.position.set(0.055, 0.195, 0.050);
  head.add(monocleGroup);
  const monocleRing = new THREE.Mesh(new THREE.TorusGeometry(0.032, 0.006, 8, 18), brassMat);
  monocleGroup.add(monocleRing);
  const monocleGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.01, 14), monocleGlowMat);
  monocleGlass.rotation.x = Math.PI * 0.5;
  monocleGroup.add(monocleGlass);

  const monocleHalo = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: PALETTE.amber,
      transparent: true,
      opacity: 0.7,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  monocleHalo.scale.set(0.32, 0.32, 1);
  monocleHalo.position.z = 0.015;
  monocleGroup.add(monocleHalo);

  // Volumetric monocle searchlight cone (toggled on in S5/S7!)
  const beamGeo = new THREE.ConeGeometry(1.15, 5.2, 20, 1, true);
  beamGeo.translate(0, -2.6, 0);
  beamGeo.rotateX(-Math.PI * 0.5);
  const beamMat = new THREE.MeshBasicMaterial({
    color: PALETTE.amber,
    transparent: true,
    opacity: 0.0,
    side: THREE.DoubleSide,
    blending: THREE.AdditiveBlending,
    depthWrite: false,
  });
  const monocleBeam = new THREE.Mesh(beamGeo, beamMat);
  monocleBeam.position.z = 0.02;
  monocleGroup.add(monocleBeam);

  // Noir Fedora Hat
  const hat = new THREE.Group();
  hat.position.set(-0.01, 0.27, 0.005);
  hat.rotation.z = -0.10;
  head.add(hat);
  // Hat brim
  addCard(hat, makeRoundRectGeo(0.42, 0.036, 0.015, 0.17, 0.005), coatMat, { y: 0.01 });
  // Hat crown
  addCard(
    hat,
    makeCardGeo([[-0.125, 0.02], [0.125, 0.02], [0.095, 0.155], [0.01, 0.13], [-0.095, 0.155]], 0.11, 0.008),
    coatMat
  );
  // Ochre ribbon band
  addCard(hat, makeRoundRectGeo(0.245, 0.028, 0.006, 0.116, 0.003), hatBandMat, { y: 0.042 });

  // Right Arm (Organic coat sleeve + match flame)
  const shoulderR = new THREE.Group();
  shoulderR.rotation.order = "ZXY";
  shoulderR.position.set(0.20, 0.48, 0.024);
  torso.add(shoulderR);
  addCard(shoulderR, makeRoundRectGeo(0.095, 0.28, 0.035, 0.04), coatMat, { y: -0.12 });

  const elbowR = new THREE.Group();
  elbowR.position.set(0, -0.25, 0);
  shoulderR.add(elbowR);
  addCard(elbowR, makeRoundRectGeo(0.082, 0.25, 0.03, 0.036), coatMat, { y: -0.11 });
  addCard(elbowR, makeRoundRectGeo(0.068, 0.09, 0.025, 0.034), skinMat, { y: -0.245 });

  // Matchstick + flame on right hand
  const matchGroup = new THREE.Group();
  matchGroup.position.set(0.02, -0.275, 0.02);
  elbowR.add(matchGroup);
  const matchStick = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.009, 0.009), new THREE.MeshStandardMaterial({ color: 0xe6d4b3 }));
  matchStick.position.set(0.025, 0, 0);
  matchGroup.add(matchStick);
  const flameSprite = new THREE.Sprite(
    new THREE.SpriteMaterial({
      map: tex.glowMap,
      color: 0xffb347,
      transparent: true,
      opacity: 0.9,
      blending: THREE.AdditiveBlending,
      depthWrite: false,
    })
  );
  flameSprite.position.set(0.06, 0.02, 0);
  flameSprite.scale.set(0.28, 0.34, 1);
  matchGroup.add(flameSprite);
  const matchLight = new THREE.PointLight(0xffa73b, 0, 4.0, 1.8);
  matchLight.position.set(0.06, 0.04, 0.08);
  matchGroup.add(matchLight);
  matchGroup.visible = false;

  // Left Arm (Brass & Copper Mechanical Prosthetic!)
  const shoulderL = new THREE.Group();
  shoulderL.rotation.order = "ZXY";
  shoulderL.position.set(-0.20, 0.48, -0.022);
  torso.add(shoulderL);
  addCard(shoulderL, makeRoundRectGeo(0.095, 0.27, 0.035, 0.04), coatMat, { y: -0.115 });

  const elbowL = new THREE.Group();
  elbowL.position.set(0, -0.245, 0);
  shoulderL.add(elbowL);
  // Exposed brass elbow joint gear
  const elbowGear = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.054, 12), brassMat);
  elbowGear.rotation.x = Math.PI * 0.5;
  elbowL.add(elbowGear);

  // Mechanical forearm plates + piston
  const forearmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.074, 0.24, 0.042), copperMat);
  forearmMesh.position.set(0, -0.12, 0);
  forearmMesh.castShadow = true;
  elbowL.add(forearmMesh);
  const pistonStrip = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.19, 0.048), monocleGlowMat);
  pistonStrip.position.set(0.012, -0.12, 0);
  elbowL.add(pistonStrip);
  // Mechanical clamp fingers
  const palmMesh = new THREE.Mesh(new THREE.BoxGeometry(0.068, 0.075, 0.044), brassMat);
  palmMesh.position.set(0, -0.265, 0);
  elbowL.add(palmMesh);

  // Hanging lantern mount inside left mechanical hand
  const lanternMount = new THREE.Group();
  lanternMount.position.set(0.01, -0.30, 0.02);
  elbowL.add(lanternMount);
  const lantern = createBrassLantern(tex);
  lanternMount.add(lantern.group);
  lanternMount.visible = false;

  // Detached shadow shape anchored to Nala's feet (for S9 peel!)
  const castShadowMeshes = [];
  root.traverse((obj) => {
    if (obj.isMesh && obj.castShadow) castShadowMeshes.push(obj);
  });

  function setCastShadow(enabled) {
    for (const m of castShadowMeshes) m.castShadow = enabled;
  }

  function setPose(p = {}) {
    const walk = p.walk || 0;
    const speed = p.walkAmp ?? 0.55;
    const wind = p.wind || 0;
    const crouch = p.crouch || 0;
    const climb = p.climb || 0;

    hips.position.y = 0.80 - crouch * 0.18 + Math.abs(Math.sin(walk)) * 0.03 * speed;
    hips.rotation.z = (p.lean || 0) - crouch * 0.12;
    torso.rotation.z = (p.torsoLean || 0) - crouch * 0.24;
    head.rotation.z = (p.headTilt || 0) + crouch * 0.16;

    // Legs
    const sL = climb > 0 ? Math.sin(climb) : Math.sin(walk) * speed;
    const sR = climb > 0 ? Math.sin(climb + Math.PI) : Math.sin(walk + Math.PI) * speed;
    legL.hipPiv.rotation.z = p.legL ?? sL * 0.85 + crouch * 0.55;
    legL.kneePiv.rotation.z = p.kneeL ?? Math.max(0, -sL) * 0.85 - crouch * 0.95;
    legR.hipPiv.rotation.z = p.legR ?? sR * 0.85 - crouch * 0.25;
    legR.kneePiv.rotation.z = p.kneeR ?? Math.max(0, -sR) * 0.85 - crouch * 0.65;

    // Coat tails lag slightly behind movement + wind
    coatTailL.rotation.z = -0.10 - wind * 0.42 + Math.sin(walk - 0.35) * 0.14 * speed;
    coatTailR.rotation.z = -0.05 - wind * 0.36 + Math.sin(walk - 0.55) * 0.12 * speed;

    // Arms (abduction Z then flexion X)
    shoulderR.rotation.z = p.armR ?? (-sL * 0.55 - 0.08);
    elbowR.rotation.z = p.elbowR ?? 0.35;
    shoulderL.rotation.z = p.armL ?? (-sR * 0.50 + 0.08);
    elbowL.rotation.z = p.elbowL ?? 0.42;

    // Match & Lantern & Monocle beam
    const matchOn = p.match > 0.01;
    matchGroup.visible = matchOn;
    if (matchOn) {
      matchLight.intensity = p.match * 2.8;
      flameSprite.material.opacity = clamp(p.match, 0, 1);
      flameSprite.scale.setScalar(0.24 + 0.06 * p.match);
    }

    const lanternOn = p.lantern > 0.01;
    lanternMount.visible = lanternOn;
    if (lanternOn) {
      lantern.light.intensity = p.lantern * 2.4;
      lantern.halo.material.opacity = 0.72 * p.lantern;
      lantern.group.rotation.z = -shoulderL.rotation.z - elbowL.rotation.z - torso.rotation.z + wind * 0.18;
    }

    const beamOn = p.beam || 0;
    monocleBeam.visible = beamOn > 0.01;
    beamMat.opacity = beamOn * 0.16;
    monocleGlowMat.emissiveIntensity = 1.6 + beamOn * 2.4;
    monocleBeam.rotation.y = p.beamYaw || 0;
    monocleBeam.rotation.z = p.beamPitch || -0.15;
  }

  return { root, setPose, setCastShadow, hips, torso, head, lantern };
}

export function createReno(tex) {
  const root = new THREE.Group();
  root.name = "reno";

  const ponchoMat = makeMatPair(0xc98a42, tex, { roughness: 0.84 });
  const slateMat = makeMatPair(0x465570, tex, { roughness: 0.82 });
  const inkMat = makeMatPair(0x181e2a, tex, { roughness: 0.88 });
  const skinMat = makeMatPair(0xe0bd9b, tex, { roughness: 0.72 });
  const brassMat = new THREE.MeshStandardMaterial({ color: PALETTE.brass, roughness: 0.25, metalness: 0.85 });
  const goldMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 1.8,
    roughness: 0.2,
  });

  const hips = new THREE.Group();
  hips.position.set(0, 0.56, 0);
  root.add(hips);

  function buildLeg(side) {
    const hipPiv = new THREE.Group();
    hipPiv.position.set(side * 0.07, -0.02, side * 0.012);
    hips.add(hipPiv);
    addCard(hipPiv, makeRoundRectGeo(0.085, 0.28, 0.03, 0.034), slateMat, { y: -0.13, cast: false });

    const kneePiv = new THREE.Group();
    kneePiv.position.set(0, -0.26, 0);
    hipPiv.add(kneePiv);
    addCard(kneePiv, makeRoundRectGeo(0.072, 0.24, 0.025, 0.03), slateMat, { y: -0.11, cast: false });
    addCard(
      kneePiv,
      makeCardGeo([[-0.04, 0], [0.04, 0], [0.085, -0.06], [0.085, -0.095], [-0.045, -0.095]], 0.038, 0.005),
      inkMat,
      { y: -0.185, z: 0.006, cast: false }
    );
    return { hipPiv, kneePiv };
  }
  const legL = buildLeg(-1);
  const legR = buildLeg(1);

  const torso = new THREE.Group();
  torso.position.set(0, 0.05, 0);
  hips.add(torso);

  // Ragged Patched Poncho
  addCard(
    torso,
    makeCardGeo([[-0.18, -0.06], [-0.08, -0.02], [0.02, -0.09], [0.14, -0.02], [0.21, -0.07], [0.14, 0.42], [-0.14, 0.42]], 0.055, 0.007),
    ponchoMat,
    { cast: false }
  );
  // Stitched dark pocket patch on poncho
  addCard(torso, makeRoundRectGeo(0.11, 0.12, 0.01, 0.012, 0.003), slateMat, { x: -0.05, y: 0.12, z: 0.032, cast: false });

  // Satchel bulging with dark rolled shadows
  const satchel = new THREE.Group();
  satchel.position.set(-0.14, 0.08, -0.03);
  torso.add(satchel);
  addCard(satchel, makeRoundRectGeo(0.18, 0.20, 0.02, 0.05, 0.005), makeMatPair(0x4c3726, tex), { cast: false });
  // Curled dark shadow rolls peeking out
  const roll1 = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.14, 10), inkMat[0]);
  roll1.rotation.z = 0.35;
  roll1.position.set(-0.02, 0.10, 0);
  satchel.add(roll1);
  const roll2 = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.12, 10), inkMat[0]);
  roll2.rotation.z = -0.25;
  roll2.position.set(0.04, 0.09, 0.01);
  satchel.add(roll2);

  // 2-Segment Articulated Scarf
  const scarf1 = new THREE.Group();
  scarf1.position.set(-0.08, 0.39, -0.025);
  torso.add(scarf1);
  addCard(scarf1, makeRoundRectGeo(0.24, 0.068, 0.02, 0.02, 0.004), slateMat, { x: -0.10, cast: false });
  const scarf2 = new THREE.Group();
  scarf2.position.set(-0.21, 0, 0);
  scarf1.add(scarf2);
  addCard(scarf2, makeCardGeo([[0, 0.03], [-0.24, 0.01], [-0.27, -0.05], [0, -0.03]], 0.016, 0.003), slateMat, { cast: false });

  // Head + Messy Ink Hair
  const head = new THREE.Group();
  head.position.set(0, 0.42, 0.008);
  torso.add(head);
  addCard(head, makeRoundRectGeo(0.075, 0.08, 0.02, 0.034), skinMat, { y: 0.03, cast: false });
  addCard(
    head,
    makeCardGeo([[-0.095, 0.05], [0.09, 0.05], [0.115, 0.15], [0.09, 0.25], [-0.09, 0.25], [-0.11, 0.14]], 0.05, 0.007),
    skinMat,
    { cast: false }
  );
  // Spiky messy hair silhouette
  addCard(
    head,
    makeCardGeo([
      [-0.13, 0.13], [-0.15, 0.23], [-0.08, 0.31], [0.02, 0.32],
      [0.12, 0.28], [0.14, 0.20], [0.04, 0.22], [-0.04, 0.24], [-0.11, 0.17]
    ], 0.058, 0.006),
    inkMat,
    { z: -0.003, cast: false }
  );
  // Expressive eye highlights
  const eyeW = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.018, 0.012), new THREE.MeshBasicMaterial({ color: 0xf5efe6 }));
  eyeW.position.set(0.05, 0.155, 0.032);
  head.add(eyeW);
  const pupil = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.014, 0.014), new THREE.MeshBasicMaterial({ color: PALETTE.ink }));
  pupil.position.set(0.055, 0.155, 0.034);
  head.add(pupil);

  // Arms + Giant Curved Brass Darning Needle + Golden Thread
  const shoulderL = new THREE.Group();
  shoulderL.rotation.order = "ZXY";
  shoulderL.position.set(-0.15, 0.36, -0.02);
  torso.add(shoulderL);
  addCard(shoulderL, makeRoundRectGeo(0.075, 0.22, 0.025, 0.03), ponchoMat, { y: -0.095, cast: false });
  const elbowL = new THREE.Group();
  elbowL.position.set(0, -0.19, 0);
  shoulderL.add(elbowL);
  addCard(elbowL, makeRoundRectGeo(0.065, 0.19, 0.02, 0.026), skinMat, { y: -0.085, cast: false });

  const shoulderR = new THREE.Group();
  shoulderR.rotation.order = "ZXY";
  shoulderR.position.set(0.15, 0.36, 0.02);
  torso.add(shoulderR);
  addCard(shoulderR, makeRoundRectGeo(0.075, 0.22, 0.025, 0.03), ponchoMat, { y: -0.095, cast: false });
  const elbowR = new THREE.Group();
  elbowR.position.set(0, -0.19, 0);
  shoulderR.add(elbowR);
  addCard(elbowR, makeRoundRectGeo(0.065, 0.19, 0.02, 0.026), skinMat, { y: -0.085, cast: false });

  // Giant Brass Darning Needle
  const needleGroup = new THREE.Group();
  needleGroup.position.set(0.02, -0.18, 0.02);
  elbowR.add(needleGroup);
  const needleBlade = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.38, 8), brassMat);
  needleBlade.rotation.z = -Math.PI * 0.5;
  needleBlade.position.x = 0.14;
  needleGroup.add(needleBlade);
  const needleEye = new THREE.Mesh(new THREE.TorusGeometry(0.022, 0.005, 8, 14), brassMat);
  needleEye.position.x = -0.05;
  needleGroup.add(needleEye);
  // Glowing golden thread trailing from needle eye
  const threadCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.05, 0, 0),
    new THREE.Vector3(-0.14, -0.07, 0.02),
    new THREE.Vector3(-0.26, -0.02, -0.02),
    new THREE.Vector3(-0.36, -0.11, 0),
  ]);
  const threadMesh = new THREE.Mesh(new THREE.TubeGeometry(threadCurve, 12, 0.005, 6, false), goldMat);
  needleGroup.add(threadMesh);

  function setCastShadow(enabled) {
    root.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = enabled;
    });
  }

  function setPose(p = {}) {
    const walk = p.walk || 0;
    const amp = p.walkAmp ?? 0.65;
    const crouch = p.crouch || 0;
    const wind = p.wind || 0;

    hips.position.y = 0.56 - crouch * 0.14 + Math.abs(Math.sin(walk)) * 0.028 * amp;
    hips.rotation.z = (p.lean || 0) - crouch * 0.16;
    torso.rotation.z = (p.torsoLean || 0) - crouch * 0.22;
    head.rotation.z = (p.headTilt || 0) + crouch * 0.20;

    const sL = Math.sin(walk) * amp;
    const sR = Math.sin(walk + Math.PI) * amp;
    legL.hipPiv.rotation.z = p.legL ?? sL * 0.95 + crouch * 0.5;
    legL.kneePiv.rotation.z = p.kneeL ?? Math.max(0, -sL) * 0.95 - crouch * 0.9;
    legR.hipPiv.rotation.z = p.legR ?? sR * 0.95 - crouch * 0.2;
    legR.kneePiv.rotation.z = p.kneeR ?? Math.max(0, -sR) * 0.95 - crouch * 0.6;

    // Scarf trails with wind and lagged oscillation
    scarf1.rotation.z = 0.14 + wind * 0.35 + Math.sin(walk - 0.3) * 0.18;
    scarf2.rotation.z = -0.10 + wind * 0.28 + Math.sin(walk - 0.7) * 0.24;

    shoulderR.rotation.z = p.armR ?? (-sL * 0.65 + 0.22);
    elbowR.rotation.z = p.elbowR ?? 0.55;
    shoulderL.rotation.z = p.armL ?? (-sR * 0.65 - 0.15);
    elbowL.rotation.z = p.elbowL ?? 0.45;
    needleGroup.visible = p.showNeedle !== false;
  }

  return { root, setPose, setCastShadow, hips, torso, head, needleGroup };
}

export function createCitizen(tex, { isBaker = false, coatColor = 0x262e3d } = {}) {
  const root = new THREE.Group();
  const bodyMat = makeMatPair(isBaker ? 0xded6c8 : coatColor, tex, { roughness: 0.84 });
  const darkMat = makeMatPair(0x232c3c, tex, { roughness: 0.86 });
  const skinMat = makeMatPair(0xddb998, tex, { roughness: 0.74 });

  const hips = new THREE.Group();
  hips.position.set(0, 0.72, 0);
  root.add(hips);

  const legL = new THREE.Group();
  legL.position.set(-0.08, 0.08, -0.01);
  hips.add(legL);
  addCard(legL, makeRoundRectGeo(0.105, 0.74, 0.03, 0.036), darkMat, { y: -0.37, cast: false });
  addCard(legL, makeRoundRectGeo(0.14, 0.08, 0.02, 0.044), makeMatPair(0x0d1016, tex), { x: 0.02, y: -0.74, cast: false });

  const legR = new THREE.Group();
  legR.position.set(0.08, 0.08, 0.01);
  hips.add(legR);
  addCard(legR, makeRoundRectGeo(0.105, 0.74, 0.03, 0.036), darkMat, { y: -0.37, cast: false });
  addCard(legR, makeRoundRectGeo(0.14, 0.08, 0.02, 0.044), makeMatPair(0x0d1016, tex), { x: 0.02, y: -0.74, cast: false });

  const torso = new THREE.Group();
  torso.position.set(0, 0.0, 0);
  hips.add(torso);
  addCard(
    torso,
    makeCardGeo([[-0.19, 0], [0.19, 0], [0.21, 0.54], [-0.21, 0.54]], 0.064, 0.008),
    bodyMat,
    { cast: false }
  );

  const head = new THREE.Group();
  head.position.set(0, 0.54, 0.005);
  torso.add(head);
  addCard(head, makeRoundRectGeo(0.18, 0.21, 0.05, 0.052), skinMat, { y: 0.12, cast: false });
  const cEye = new THREE.Mesh(new THREE.BoxGeometry(0.022, 0.016, 0.014), new THREE.MeshBasicMaterial({ color: PALETTE.ink }));
  cEye.position.set(0.045, 0.145, 0.036);
  head.add(cEye);

  if (isBaker) {
    // Baker toque hat & moustache
    addCard(
      head,
      makeCardGeo([[-0.11, 0.21], [0.11, 0.21], [0.14, 0.36], [0, 0.41], [-0.14, 0.36]], 0.06, 0.007),
      makeMatPair(0xdcd3c5, tex),
      { cast: false }
    );
    addCard(head, makeRoundRectGeo(0.13, 0.035, 0.01, 0.02), makeMatPair(0x52453b, tex), { x: 0.02, y: 0.095, z: 0.034, cast: false });
  } else {
    // Bowler hat
    addCard(head, makeRoundRectGeo(0.28, 0.03, 0.01, 0.09), darkMat, { y: 0.215, cast: false });
    addCard(head, makeRoundRectGeo(0.18, 0.11, 0.04, 0.07), darkMat, { y: 0.27, cast: false });
  }

  const armR = new THREE.Group();
  armR.position.set(0.20, 0.45, 0.025);
  torso.add(armR);
  addCard(armR, makeRoundRectGeo(0.085, 0.42, 0.025, 0.034), bodyMat, { y: -0.18, cast: false });

  function setCastShadow(enabled) {
    root.traverse((obj) => {
      if (obj.isMesh) obj.castShadow = enabled;
    });
  }

  function setPose({ walk = 0, sit = 0, headTilt = 0, armRaise = 0 } = {}) {
    hips.position.y = lerp(0.72, 0.48, sit);
    legL.rotation.z = sit * 1.35 + Math.sin(walk) * 0.45 * (1 - sit);
    legR.rotation.z = sit * 1.30 - Math.sin(walk) * 0.45 * (1 - sit);
    torso.rotation.z = sit * -0.16;
    head.rotation.z = headTilt - sit * 0.22;
    armR.rotation.z = armRaise - Math.sin(walk) * 0.35 * (1 - sit);
  }

  return { root, setPose, setCastShadow, head, torso };
}

/**
 * Articulates a peelable, wall-crawling 2.5D ink shadow silhouette!
 * Segments curl smoothly off walls/ground like wet dark paper.
 */
export function createShadowEntity({ height = 1.55, width = 0.56, breadMemory = false } = {}) {
  const root = new THREE.Group();
  const segCount = 6;
  const segH = height / segCount;
  const inkMat = new THREE.MeshStandardMaterial({
    color: 0x06080c,
    roughness: 0.96,
    metalness: 0.02,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0xf5efe6, transparent: true, opacity: 0 });
  const goldTrimMat = new THREE.MeshStandardMaterial({
    color: PALETTE.amber,
    emissive: PALETTE.amber,
    emissiveIntensity: 0,
    roughness: 0.3,
  });

  const pivots = [];
  let parent = root;
  for (let i = 0; i < segCount; i++) {
    const piv = new THREE.Group();
    piv.position.set(0, i === 0 ? 0 : segH, 0);
    parent.add(piv);

    const wScale = i === segCount - 1 ? 0.58 : i >= 3 ? 1.0 : 0.72;
    const segW = width * wScale;
    const geo = new THREE.BoxGeometry(segW, segH + 0.015, 0.012);
    geo.translate(0, segH * 0.5, 0);
    const mesh = new THREE.Mesh(geo, inkMat);
    piv.add(mesh);

    if (i === segCount - 1) {
      // Head silhouette eyes (visible when frightened in S5)
      const eyeL = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.018), eyeMat);
      eyeL.position.set(-0.055, segH * 0.55, 0.004);
      piv.add(eyeL);
      const eyeR = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.018, 0.018), eyeMat);
      eyeR.position.set(0.055, segH * 0.55, 0.004);
      piv.add(eyeR);
    }
    pivots.push(piv);
    parent = piv;
  }

  // Optional trembling little arms holding a rising bread-steam silhouette (for S5)
  let memoryGroup = null;
  if (breadMemory) {
    memoryGroup = new THREE.Group();
    memoryGroup.position.set(0, height * 0.58, 0.018);
    root.add(memoryGroup);
    const loaf = new THREE.Mesh(new THREE.CapsuleGeometry(0.08, 0.14, 4, 8), inkMat);
    loaf.rotation.z = Math.PI * 0.5;
    memoryGroup.add(loaf);
    const steamMat = new THREE.MeshBasicMaterial({ color: 0xd8cfc2, transparent: true, opacity: 0.55 });
    for (let s = 0; s < 3; s++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.035 + s * 0.01, 8, 8), steamMat);
      puff.position.set((s - 1) * 0.05, 0.12 + s * 0.08, 0);
      memoryGroup.add(puff);
    }
    memoryGroup.visible = false;
  }

  function setCurl({ peel = 0, sway = 0, eyeGlow = 0, showMemory = false, goldGlow = 0, time = 0 } = {}) {
    eyeMat.opacity = clamp(eyeGlow, 0, 1);
    goldTrimMat.emissiveIntensity = goldGlow;
    for (let i = 0; i < pivots.length; i++) {
      const tNorm = i / pivots.length;
      const curlAmt = clamp((peel - tNorm * 0.35) * 1.4, 0, 1);
      pivots[i].rotation.x = curlAmt * 0.42 + Math.sin(time * 4.5 + i * 0.8) * sway * 0.14;
      pivots[i].rotation.z = Math.cos(time * 3.8 + i * 0.6) * sway * 0.10;
    }
    if (memoryGroup) {
      memoryGroup.visible = showMemory;
      if (showMemory) {
        memoryGroup.children.forEach((c, idx) => {
          if (idx > 0) c.position.y = 0.12 + idx * 0.07 + ((time * 0.25 + idx * 0.15) % 0.16);
        });
      }
    }
  }

  return { root, setCurl };
}

export function createKite(tex) {
  const root = new THREE.Group();
  root.name = "kite";

  const bambooMat = new THREE.MeshStandardMaterial({
    color: 0x5c4733,
    roughness: 0.72,
    metalness: 0.08,
  });
  const brassMat = new THREE.MeshStandardMaterial({
    color: PALETTE.brass,
    roughness: 0.28,
    metalness: 0.84,
  });

  // Main diamond bamboo spine & bow cross-spar (3.0m wide x 3.6m tall)
  const vSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.020, 3.6, 10), bambooMat);
  vSpar.castShadow = true;
  root.add(vSpar);

  const hSpar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 3.0, 10), bambooMat);
  hSpar.rotation.z = Math.PI * 0.5;
  hSpar.position.y = 0.48;
  hSpar.castShadow = true;
  root.add(hSpar);

  // Brass corner ferrules
  for (const [fx, fy] of [[0, 1.8], [0, -1.8], [-1.5, 0.48], [1.5, 0.48], [0, 0.48]]) {
    const ferr = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), brassMat);
    ferr.position.set(fx, fy, 0);
    root.add(ferr);
  }

  // Perimeter tension frame tubes
  const framePts = [
    new THREE.Vector3(0, 1.8, 0),
    new THREE.Vector3(1.5, 0.48, 0),
    new THREE.Vector3(0, -1.8, 0),
    new THREE.Vector3(-1.5, 0.48, 0),
    new THREE.Vector3(0, 1.8, 0),
  ];
  const frameTube = new THREE.Mesh(
    new THREE.TubeGeometry(new THREE.CatmullRomCurve3(framePts), 4, 0.012, 6, false),
    bambooMat
  );
  root.add(frameTube);

  // Stitched citizen shadow sail panels (left upper, right upper, lower body, + missing wingtip!)
  const sailMat = new THREE.MeshStandardMaterial({
    map: tex.kiteMap,
    emissive: new THREE.Color(PALETTE.amber),
    emissiveMap: tex.kiteEmissive,
    emissiveIntensity: 0.35,
    roughness: 0.85,
    side: THREE.DoubleSide,
  });

  function makeTriPanel(pts, mat) {
    const s = new THREE.Shape();
    s.moveTo(pts[0][0], pts[0][1]);
    s.lineTo(pts[1][0], pts[1][1]);
    s.lineTo(pts[2][0], pts[2][1]);
    s.closePath();
    const g = new THREE.ShapeGeometry(s);
    const pos = g.attributes.position;
    const uv = g.attributes.uv;
    for (let i = 0; i < pos.count; i++) {
      uv.setXY(i, (pos.getX(i) + 1.5) / 3.0, (pos.getY(i) + 1.8) / 3.6);
    }
    uv.needsUpdate = true;
    const m = new THREE.Mesh(g, mat);
    m.castShadow = true;
    return m;
  }

  const panelLeftTop = makeTriPanel([[0, 1.76], [-1.46, 0.48], [0, 0.48]], sailMat);
  panelLeftTop.position.z = -0.008;
  root.add(panelLeftTop);

  const panelLeftBot = makeTriPanel([[-1.46, 0.48], [0, -1.74], [0, 0.48]], sailMat);
  panelLeftBot.position.z = -0.008;
  root.add(panelLeftBot);

  const panelRightBot = makeTriPanel([[0, 0.48], [1.46, 0.48], [0, -1.74]], sailMat);
  panelRightBot.position.z = -0.008;
  root.add(panelRightBot);

  const panelRightInner = makeTriPanel([[0, 1.76], [0.85, 1.0], [0, 0.48]], sailMat);
  panelRightInner.position.z = -0.008;
  root.add(panelRightInner);

  // Missing final wingtip patch (filled by Nala's shadow in S9!)
  const finalTipMat = sailMat.clone();
  finalTipMat.polygonOffset = true;
  finalTipMat.polygonOffsetFactor = -1;
  finalTipMat.polygonOffsetUnits = -1;
  const finalTipPatch = makeTriPanel([[0.85, 1.0], [1.46, 0.48], [0, 0.48]], finalTipMat);
  finalTipPatch.position.z = 0.008;
  root.add(finalTipPatch);

  // Undulating multi-segment ribbon tail
  const tailSegments = [];
  let tailParent = root;
  const ribbonMat = new THREE.MeshStandardMaterial({
    color: 0x161b26,
    emissive: PALETTE.amber,
    emissiveIntensity: 0.45,
    roughness: 0.80,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 7; i++) {
    const piv = new THREE.Group();
    piv.position.set(0, i === 0 ? -1.8 : -0.45, 0);
    tailParent.add(piv);
    const strip = new THREE.Mesh(new THREE.PlaneGeometry(0.16 - i * 0.012, 0.48), ribbonMat);
    strip.position.y = -0.24;
    piv.add(strip);
    tailSegments.push(piv);
    tailParent = piv;
  }

  function setState({ stitchGlow = 0.4, hasFinalTip = true, tipFade = 1.0, flutter = 0.3, time = 0 } = {}) {
    sailMat.emissiveIntensity = stitchGlow;
    finalTipPatch.visible = hasFinalTip && tipFade > 0.02;
    finalTipMat.emissiveIntensity = stitchGlow * 1.4;
    finalTipMat.transparent = tipFade < 0.99;
    finalTipMat.opacity = clamp(tipFade, 0, 1);
    ribbonMat.emissiveIntensity = stitchGlow * 0.4;

    for (let i = 0; i < tailSegments.length; i++) {
      tailSegments[i].rotation.z = Math.sin(time * 5.2 - i * 0.65) * (0.14 + flutter * 0.32);
      tailSegments[i].rotation.x = Math.cos(time * 4.1 - i * 0.55) * (0.08 + flutter * 0.22);
    }
  }

  return { root, setState };
}
