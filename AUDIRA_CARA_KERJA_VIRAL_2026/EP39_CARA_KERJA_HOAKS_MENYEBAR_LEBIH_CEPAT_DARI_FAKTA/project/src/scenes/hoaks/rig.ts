// EP39 camera: one continuous move through the virtual news studio. Keys in seconds (VO clock);
// Hermite through target / azimuth / elevation / log-distance / fov so the camera never parks.
type V3 = [number, number, number];
type Key = { t: number; tg: V3; az: number; el: number; dist: number; fov: number };
const KEYS: Key[] = [
  // s0 share tree (front of desk)
  { t: 0, tg: [0, 1.15, 3.6], az: 0.42, el: 0.2, dist: 5.8, fov: 42 },
  { t: 3.5, tg: [0, 1.2, 3.6], az: 0.22, el: 0.18, dist: 5.0, fov: 42 },
  { t: 6.6, tg: [0, 1.3, 3.6], az: 0.02, el: 0.17, dist: 4.6, fov: 42 },
  // s1 riset wall + desk
  { t: 9.2, tg: [0, 2.2, -1.9], az: 0.12, el: 0.06, dist: 6.4, fov: 42 },
  { t: 13.0, tg: [0, 2.3, -1.9], az: -0.12, el: 0.05, dist: 5.6, fov: 42 },
  { t: 17.0, tg: [0, 2.35, -1.9], az: 0.08, el: 0.04, dist: 5.1, fov: 42 },
  // s2 kebaruan station (left)
  { t: 21.6, tg: [-4.5, 1.25, 2.5], az: -0.5, el: 0.14, dist: 4.6, fov: 42 },
  { t: 25.6, tg: [-4.5, 1.35, 2.5], az: -0.22, el: 0.12, dist: 4.1, fov: 42 },
  { t: 28.6, tg: [-4.5, 1.75, 2.5], az: -0.08, el: 0.14, dist: 3.4, fov: 42 },
  { t: 31.6, tg: [-4.5, 1.45, 2.5], az: 0.06, el: 0.13, dist: 4.0, fov: 42 },
  // s3 emosi station (right)
  { t: 35.0, tg: [4.5, 1.25, 2.6], az: 0.5, el: 0.12, dist: 4.6, fov: 42 },
  { t: 38.6, tg: [4.5, 1.3, 2.7], az: 0.2, el: 0.1, dist: 4.2, fov: 42 },
  { t: 42.2, tg: [4.5, 1.0, 3.4], az: 0.05, el: 0.28, dist: 2.6, fov: 42 },
  { t: 43.8, tg: [4.5, 1.05, 3.3], az: -0.05, el: 0.24, dist: 3.0, fov: 42 },
  // s4 bot + humans + algoritma
  { t: 47.0, tg: [0.2, 1.0, 6.5], az: -0.4, el: 0.2, dist: 5.3, fov: 42 },
  { t: 51.4, tg: [0.4, 1.05, 6.5], az: 0.3, el: 0.18, dist: 4.9, fov: 42 },
  { t: 55.4, tg: [0.6, 1.2, 6.5], az: 0.12, el: 0.42, dist: 5.8, fov: 42 },
  { t: 57.8, tg: [0.4, 1.25, 6.5], az: -0.05, el: 0.36, dist: 6.2, fov: 42 },
  // s5 UU ITE: wall + desk props
  { t: 61.4, tg: [0, 2.0, -1.2], az: -0.22, el: 0.12, dist: 5.6, fov: 42 },
  { t: 65.6, tg: [0, 1.95, -1.0], az: 0.18, el: 0.12, dist: 5.0, fov: 42 },
  { t: 69.4, tg: [0, 1.4, 0.55], az: 0.05, el: 0.38, dist: 3.0, fov: 42 },
  // s6 pola + penutup: tree again, then wide pull-back
  { t: 73.6, tg: [0, 1.2, 3.6], az: 0.32, el: 0.2, dist: 5.2, fov: 42 },
  { t: 79.0, tg: [0, 1.25, 3.6], az: -0.15, el: 0.18, dist: 4.4, fov: 42 },
  { t: 84.0, tg: [0, 1.25, 2.4], az: -0.05, el: 0.4, dist: 7.5, fov: 42 },
  { t: 90.5, tg: [0, 1.2, 1.5], az: 0.12, el: 0.52, dist: 13.0, fov: 42 },
];

type Ch = (k: Key) => number;
const hermite = (t: number, ch: Ch) => {
  const K = KEYS;
  if (t <= K[0].t) return ch(K[0]);
  if (t >= K[K.length - 1].t) return ch(K[K.length - 1]);
  let i = 0;
  while (K[i + 1].t < t) i++;
  const a = K[i], b = K[i + 1];
  const slope = (j: number) => {
    const p = K[Math.max(0, j - 1)], n = K[Math.min(K.length - 1, j + 1)];
    if (j === 0 || j === K.length - 1) return 0;
    return ((ch(n) - ch(K[j])) / (n.t - K[j].t) + (ch(K[j]) - ch(p)) / (K[j].t - p.t)) / 2;
  };
  const h = b.t - a.t;
  const u = (t - a.t) / h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ch(a) + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * ch(b) + (u3 - u2) * h * slope(i + 1);
};

export type Pose = { pos: V3; target: V3; fov: number };
export const poseAt = (t: number): Pose => {
  const tg: V3 = [hermite(t, (k) => k.tg[0]), hermite(t, (k) => k.tg[1]), hermite(t, (k) => k.tg[2])];
  const az = hermite(t, (k) => k.az);
  const el = hermite(t, (k) => k.el);
  const dist = Math.exp(hermite(t, (k) => Math.log(k.dist)));
  const fov = hermite(t, (k) => k.fov);
  const pos: V3 = [tg[0] + dist * Math.sin(az) * Math.cos(el), tg[1] + dist * Math.sin(el), tg[2] + dist * Math.cos(az) * Math.cos(el)];
  return { pos, target: tg, fov };
};
export const rigPose = (f: number, fps = 60) => {
  const p = poseAt(f / fps);
  return { position: p.pos, target: p.target, fov: p.fov };
};
export const camDist = (p: Pose) => Math.hypot(p.pos[0] - p.target[0], p.pos[1] - p.target[1], p.pos[2] - p.target[2]);

export const project = (p: Pose, w: V3, aspect = 1080 / 1920): { x: number; y: number; depth: number } | null => {
  const f = [p.target[0] - p.pos[0], p.target[1] - p.pos[1], p.target[2] - p.pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  let r = [-f[2], 0, f[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const d = [w[0] - p.pos[0], w[1] - p.pos[1], w[2] - p.pos[2]];
  const zc = d[0] * f[0] + d[1] * f[1] + d[2] * f[2];
  if (zc <= 0.05) return null;
  const xc = d[0] * r[0] + d[1] * r[1] + d[2] * r[2];
  const yc = d[0] * u[0] + d[1] * u[1] + d[2] * u[2];
  const th = Math.tan(((p.fov * Math.PI) / 180) / 2);
  const nx = xc / (zc * th * aspect), ny = yc / (zc * th);
  return { x: ((nx + 1) / 2) * 1080, y: ((1 - ny) / 2) * 1920, depth: zc };
};
