// Shared constants and math helpers.
export const VW = 1920, VH = 1080;
export const PHYS = {
  gravity: 2600, maxFall: 1500, walk: 260, run: 430, sprint: 640, sneak: 120,
  accel: 2400, airAccel: 1400, friction: 3000, jump: 960, coyote: 0.1, buffer: 0.12,
  jumpCut: 0.45, stumbleV: 1150, deathV: 1700, climb: 260, stepUp: 26
};
export const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
export const lerp = (a, b, t) => a + (b - a) * t;
export const approach = (v, t, d) => (v < t ? Math.min(v + d, t) : Math.max(v - d, t));
export const rand = (a, b) => a + Math.random() * (b - a);
export const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);
export function rng(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s + 0x6D2B79F5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
export function stepGravity(b, dt, scale = 1) {
  const g = b.gDir || 1;
  b.vy += PHYS.gravity * scale * g * dt;
  const m = PHYS.maxFall;
  if (b.vy * g > m) b.vy = m * g;
}
