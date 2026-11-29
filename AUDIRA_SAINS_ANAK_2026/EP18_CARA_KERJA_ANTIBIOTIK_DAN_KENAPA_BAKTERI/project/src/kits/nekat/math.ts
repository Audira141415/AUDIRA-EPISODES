// NEKAT maths: vectors, easing, seeded random, two-bone IK. Pure functions only (same frame in, same pose out).
export type V3 = [number, number, number];

export const clamp = (x: number, lo = 0, hi = 1) => (x < lo ? lo : x > hi ? hi : x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
export const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
export const lin = (x: number, a: number, b: number) => clamp((x - a) / (b - a));
export const smooth = (t: number) => {
  const x = clamp(t);
  return x * x * (3 - 2 * x);
};
export const smoother = (t: number) => {
  const x = clamp(t);
  return x * x * x * (x * (x * 6 - 15) + 10);
};
export const easeOut = (t: number) => 1 - Math.pow(1 - clamp(t), 3);
export const easeIn = (t: number) => Math.pow(clamp(t), 3);
/** overshoot then settle (pop-in), C1 at the end */
export const easeBack = (t: number, k = 1.9) => {
  const x = clamp(t) - 1;
  return 1 + (k + 1) * x * x * x + k * x * x;
};
/** 0 → 1 → 0 bump without a cusp */
export const bump = (t: number) => (t <= 0 || t >= 1 ? 0 : 0.5 - 0.5 * Math.cos(t * Math.PI * 2));
/** window: 0 before a, ramps to 1 over `r` s, holds, ramps down to 0 ending at b */
export const win = (t: number, a: number, b: number, r = 0.15) => smooth(lin(t, a, a + r)) * (1 - smooth(lin(t, b - r, b)));

export const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
export const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const mul = (a: V3, s: number): V3 => [a[0] * s, a[1] * s, a[2] * s];
export const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
export const len = (a: V3) => Math.hypot(a[0], a[1], a[2]);
export const norm = (a: V3): V3 => {
  const l = len(a) || 1;
  return [a[0] / l, a[1] / l, a[2] / l];
};
export const rotY = (p: V3, a: number): V3 => {
  const c = Math.cos(a), s = Math.sin(a);
  return [p[0] * c + p[2] * s, p[1], -p[0] * s + p[2] * c];
};

/** Deterministic PRNG (mulberry32). */
export const rng = (seed: number) => {
  let s = seed >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};
export const hash = (n: number) => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

/** Two-bone IK: elbow/knee between root and target (bone lengths a, b) bent toward `pole`. Returns [mid, end]. */
export const ik2 = (root: V3, target: V3, a: number, b: number, pole: V3): [V3, V3] => {
  let d = sub(target, root);
  let L = len(d);
  if (L < 1e-6) {
    d = [0, -1, 0];
    L = 1e-6;
  }
  const dir = mul(d, 1 / L);
  // never fully straight: near full extension the elbow would swing a lot for a tiny change in distance
  const Lc = Math.min((a + b) * 0.97, Math.max(Math.abs(a - b) + 1e-3, L));
  const x = (a * a - b * b + Lc * Lc) / (2 * Lc);
  const h = Math.sqrt(Math.max(0, a * a - x * x));
  let bend = sub(pole, mul(dir, dot(pole, dir)));
  if (len(bend) < 1e-5) bend = cross(dir, [1, 0, 0]);
  bend = norm(bend);
  return [add(add(root, mul(dir, x)), mul(bend, h)), add(root, mul(dir, Lc))];
};

/** Keyframed scalar/vector track: keys [{t, v}], eased with smootherstep between keys. */
export type Key<T> = { t: number; v: T; ease?: (x: number) => number };
export const track = (keys: Key<number[]>[], t: number): number[] => {
  if (t <= keys[0].t) return keys[0].v.slice();
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v.slice();
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u = (b.ease ?? smoother)(lin(t, a.t, b.t));
  return a.v.map((x, j) => mix(x, b.v[j], u));
};
