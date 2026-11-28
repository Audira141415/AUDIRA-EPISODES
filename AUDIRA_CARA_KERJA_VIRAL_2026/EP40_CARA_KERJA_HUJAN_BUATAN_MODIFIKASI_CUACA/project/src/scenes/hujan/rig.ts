// EP40 NANOFORGE camera: one space per shot (scenes sit 100 units apart on x), hard cuts between them.
// Keys are framings {target, az, el, dist, fov}; az 0 = camera on +z looking -z, az +pi/2 = camera east.
// A key with cut:true starts a new segment; Hermite (Catmull-Rom) interpolation never crosses a cut,
// and the segment ends use one-sided slopes so the camera keeps moving into and out of every cut.
//   npm run audit:rig -- src/scenes/hujan/rig.ts rigPose --frames=5598 --fps=60
type V3 = [number, number, number];
type Key = { t: number; tg: V3; az: number; el: number; dist: number; fov: number; cut?: boolean };

const KEYS: Key[] = [
  // S0 hook: chase the plane, then settle on the cover framing and the raining cloud
  { t: 0, tg: [-1.4, 5.0, 0.3], az: -0.7, el: 0.06, dist: 6.0, fov: 38, cut: true },
  { t: 1.9, tg: [-0.1, 3.9, 0.1], az: -0.42, el: 0.1, dist: 9.8, fov: 38 },
  { t: 4.0, tg: [0.3, 3.0, 0], az: -0.25, el: 0.08, dist: 11.5, fov: 38 },
  { t: 5.5, tg: [0.3, 2.2, 0], az: -0.18, el: 0.06, dist: 11.8, fov: 38 },
  { t: 8.44, tg: [0.6, 1.9, 0], az: 0.12, el: 0.04, dist: 10.6, fov: 38 },
  // S1 micro: inside the cloud, droplets, NaCl nucleus, the drop falls
  { t: 8.44, tg: [100, 2.25, 0], az: 0.55, el: 0.16, dist: 6.4, fov: 36, cut: true },
  { t: 11.5, tg: [100, 2.1, 0], az: 0.18, el: 0.1, dist: 4.8, fov: 36 },
  { t: 14.6, tg: [100, 2.0, 0], az: -0.22, el: 0.12, dist: 3.6, fov: 36 },
  { t: 17.0, tg: [100, 1.9, 0], az: -0.5, el: 0.08, dist: 3.8, fov: 36 },
  { t: 18.51, tg: [100, 0.2, 0], az: -0.72, el: 0.26, dist: 4.8, fov: 36 },
  // S2 two materials: AgI (cold, left) vs NaCl (warm, right)
  { t: 18.51, tg: [199, 2.15, 0], az: 0.5, el: 0.1, dist: 4.4, fov: 36, cut: true },
  { t: 21.6, tg: [199, 2.0, 0], az: 0.12, el: 0.18, dist: 3.6, fov: 36 },
  { t: 24.6, tg: [199.5, 2.0, 0], az: -0.06, el: 0.12, dist: 6.2, fov: 36 },
  { t: 26.8, tg: [200, 2.0, 0], az: 0.04, el: 0.08, dist: 9.2, fov: 36 },
  { t: 28.8, tg: [201, 2.0, 0], az: -0.2, el: 0.1, dist: 4.2, fov: 36 },
  { t: 32.63, tg: [201, 1.9, 0], az: -0.55, el: 0.18, dist: 3.4, fov: 36 },
  // S3a seeding column: grains fall into droplets, drops grow and fall
  { t: 32.63, tg: [300, 4.2, 0], az: 0.42, el: 0.2, dist: 5.8, fov: 36, cut: true },
  { t: 35.5, tg: [300, 3.0, 0], az: 0.15, el: 0.1, dist: 4.2, fov: 36 },
  { t: 37.9, tg: [300, 2.2, 0], az: -0.15, el: 0.05, dist: 3.8, fov: 36 },
  { t: 39.9, tg: [300, 0.9, 0], az: -0.38, el: 0.2, dist: 6.2, fov: 36 },
  // S3b 1946 freezer chamber
  { t: 39.9, tg: [320, 1.7, 0], az: 0.5, el: 0.18, dist: 6.6, fov: 36, cut: true },
  { t: 42.0, tg: [320, 1.6, 0], az: 0.16, el: 0.12, dist: 4.6, fov: 36 },
  { t: 44.54, tg: [320, 1.8, 0], az: -0.25, el: 0.1, dist: 4.0, fov: 36 },
  // S4 holographic map: overview, Riau, Batam, Jakarta, wide for BPPT -> BRIN
  { t: 44.54, tg: [400, 0, 0.4], az: 0.0, el: 1.05, dist: 11.5, fov: 36, cut: true },
  { t: 46.5, tg: [399.6, 0, 0.1], az: 0.05, el: 0.95, dist: 9.6, fov: 36 },
  { t: 48.5, tg: [398.4, 0, -0.7], az: 0.15, el: 0.8, dist: 5.2, fov: 36 },
  { t: 50.6, tg: [399.3, 0, -1.0], az: 0.3, el: 0.75, dist: 4.8, fov: 36 },
  { t: 53.0, tg: [400.3, 0, 0.8], az: 0.15, el: 0.85, dist: 6.2, fov: 36 },
  { t: 55.3, tg: [400.9, 0, 2.0], az: 0.0, el: 0.8, dist: 4.8, fov: 36 },
  { t: 57.8, tg: [400.4, 0, 0.8], az: -0.1, el: 0.95, dist: 8.6, fov: 36 },
  { t: 61.73, tg: [400, 0, 0.5], az: -0.22, el: 1.0, dist: 10.4, fov: 36 },
  // S5 limits: clear sky, then humidity + cloud
  { t: 61.73, tg: [499.6, 3.0, 0], az: -0.6, el: 0.1, dist: 9.2, fov: 36, cut: true },
  { t: 64.9, tg: [500.1, 2.7, 0], az: -0.3, el: 0.05, dist: 8.2, fov: 36 },
  { t: 68.2, tg: [500.5, 2.4, 0], az: 0.0, el: 0.08, dist: 8.8, fov: 36 },
  { t: 71.55, tg: [500.8, 2.2, 0], az: 0.25, el: 0.1, dist: 8.0, fov: 36 },
  // S6 NRC 2003 split: seeded vs unseeded
  { t: 71.55, tg: [600, 2.1, 0], az: 0.35, el: 0.12, dist: 9.8, fov: 36, cut: true },
  { t: 75.8, tg: [600, 2.0, 0], az: 0.1, el: 0.1, dist: 8.8, fov: 36 },
  { t: 78.5, tg: [600, 1.9, 0], az: -0.1, el: 0.2, dist: 8.2, fov: 36 },
  { t: 82.52, tg: [600, 2.0, 0], az: -0.32, el: 0.15, dist: 9.0, fov: 36 },
  // S7a conclusion: rain on a dark landscape
  { t: 82.52, tg: [700, 2.4, 0], az: -0.5, el: 0.22, dist: 12.5, fov: 38, cut: true },
  { t: 86.8, tg: [700.5, 2.0, 0], az: -0.15, el: 0.3, dist: 10.2, fov: 38 },
  // S7b one grain -> millions of drops, pull-back under the outro
  { t: 86.8, tg: [720, 2.0, 0], az: 0.42, el: 0.1, dist: 2.7, fov: 36, cut: true },
  { t: 89.4, tg: [720, 1.8, 0], az: 0.0, el: 0.12, dist: 4.6, fov: 36 },
  { t: 93.3, tg: [720, 1.6, 0], az: -0.32, el: 0.2, dist: 9.2, fov: 36 },
];

/** Index of the first key of the segment that holds t. */
const segStart = (t: number) => {
  let s = 0;
  for (let i = 0; i < KEYS.length; i++) if (KEYS[i].cut && KEYS[i].t <= t) s = i;
  return s;
};
const segEnd = (s: number) => {
  let e = s + 1;
  while (e < KEYS.length && !KEYS[e].cut) e++;
  return e - 1;
};

type Ch = (k: Key) => number;
const hermite = (t: number, ch: Ch) => {
  const s = segStart(t), e = segEnd(s);
  const K = KEYS;
  if (e === s) return ch(K[s]);
  if (t >= K[e].t) {
    // past the last key of the final segment: keep drifting with the end slope
    const sl = (ch(K[e]) - ch(K[e - 1])) / (K[e].t - K[e - 1].t);
    return ch(K[e]) + sl * (t - K[e].t);
  }
  let i = s;
  while (K[i + 1].t < t) i++;
  const a = K[i], b = K[i + 1];
  const slope = (j: number) => {
    if (j === s) return (ch(K[j + 1]) - ch(K[j])) / (K[j + 1].t - K[j].t);
    if (j === e) return (ch(K[j]) - ch(K[j - 1])) / (K[j].t - K[j - 1].t);
    const p = K[j - 1], n = K[j + 1];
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
/** Shot index (0..9) at time t: which space the camera is in. */
export const shotAt = (t: number) => KEYS.slice(0, segStart(t) + 1).filter((k) => k.cut).length - 1;
/** Pose by frame for audit:rig (60 fps film clock by default). */
export const rigPose = (f: number, fps = 60) => {
  const p = poseAt(f / fps);
  return { position: p.pos, target: p.target, fov: p.fov };
};
export const camDist = (p: Pose) => Math.hypot(p.pos[0] - p.target[0], p.pos[1] - p.target[1], p.pos[2] - p.target[2]);

/** World point -> 1080x1920 layout px (null when behind the camera). */
export const project = (p: Pose, w: V3, aspect = 1080 / 1920): { x: number; y: number; depth: number } | null => {
  const f = [p.target[0] - p.pos[0], p.target[1] - p.pos[1], p.target[2] - p.pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  // right = f x up(0,1,0)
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
