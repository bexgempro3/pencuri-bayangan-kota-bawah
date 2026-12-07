export const PALETTE = {
  skyNight: 0x141923,
  skyDawn: 0x4b576d,
  skyGold: 0xe8b566,
  ink: 0x090b10,
  charcoal: 0x1b212d,
  brickMid: 0x2c3545,
  slateWarm: 0x3f495c,
  heroBone: 0xd8cfc2,
  ochre: 0x9b703d,
  brass: 0xd99b3b,
  amber: 0xf4a940,
  sunlight: 0xffd479,
  coolRim: 0x8ba7d0,
  crimsonBeacon: 0xd9483b,
  captionText: "#F5EFE6",
  captionBg: "rgba(9, 11, 16, 0.80)",
};

export const STAGE = {
  alleyGroundY: 0.0,
  sidewalkY: 0.14,
  benchTopY: 0.48,
  awningY: 2.6,
  catwalkY: 3.2,
  roofAY: 6.2,
  roofBY: 6.8,
  clotheslineY: 8.4,
  craneDeckY: 18.0,
  smogY: 26.5,
};

export function groundY(x, z = 0) {
  if (x >= -14 && x <= 14 && z >= -10 && z <= 6) {
    if (z <= -3.2 || z >= 3.2) return STAGE.sidewalkY;
    return STAGE.alleyGroundY;
  }
  return STAGE.alleyGroundY;
}

export function roofY(x) {
  if (x >= -6 && x <= 6.5) return STAGE.roofAY;
  if (x >= 9.2 && x <= 22) return STAGE.roofBY;
  return STAGE.alleyGroundY;
}

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function () {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function clamp(v, lo, hi) {
  return Math.max(lo, Math.min(hi, v));
}

export function lerp(a, b, t) {
  return a + (b - a) * t;
}

export function smoothstep(a, b, x) {
  const t = clamp((x - a) / (b - a || 1), 0, 1);
  return t * t * (3 - 2 * t);
}

export function rangeProgress(t, a, b) {
  return clamp((t - a) / (b - a || 1), 0, 1);
}

export function easeOutCubic(x) {
  const t = clamp(x, 0, 1);
  return 1 - Math.pow(1 - t, 3);
}

export function easeInOutCubic(x) {
  const t = clamp(x, 0, 1);
  return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
}

export function easeOutBack(x) {
  const t = clamp(x, 0, 1);
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
}
