// EP56 BRONZEFORGE camera: one bronze set per beat (scenes sit 100 units apart on x), hard cuts between them.
// Keys are framings {target, az, el, dist, fov}; az 0 = camera on +z looking -z, az +pi/2 = camera east.
// A key with cut:true starts a new segment; Hermite (Catmull-Rom) interpolation never crosses a cut.
//   npm run audit:rig -- src/scenes/ep56/rig.ts rigPose --frames=5412 --fps=60
type V3 = [number, number, number];
type Key = { t: number; tg: V3; az: number; el: number; dist: number; fov: number; cut?: boolean };

const KEYS: Key[] = [
  // S0 hook: bowed champion on the podium, a foreign flag climbs the pole
  { t: 0, tg: [0, 1.5, 0], az: -0.5, el: 0.05, dist: 4.2, fov: 38, cut: true },
  { t: 2.5, tg: [0.4, 1.9, 0], az: -0.25, el: 0.12, dist: 5.4, fov: 38 },
  { t: 5.4, tg: [0.7, 2.4, -0.3], az: 0.0, el: 0.16, dist: 6.4, fov: 38 },
  // S1 Berlin 1936: the marathon runner tracks down the lane and breaks the tape
  { t: 5.4, tg: [100, 1.0, -10], az: 0.9, el: 0.12, dist: 4.4, fov: 38, cut: true },
  { t: 9.0, tg: [100, 1.0, -5], az: 0.72, el: 0.1, dist: 4.6, fov: 38 },
  { t: 12.5, tg: [100, 1.0, 0], az: 0.42, el: 0.12, dist: 5.2, fov: 38 },
  { t: 15.0, tg: [100, 1.05, 1.6], az: 0.12, el: 0.14, dist: 5.4, fov: 38 },
  { t: 17.6, tg: [100, 1.1, 2.4], az: -0.08, el: 0.15, dist: 5.2, fov: 38 },
  // S2 colony: the globe turns to verdigris, the oak sapling grows
  { t: 17.6, tg: [200, 1.6, 0], az: 0.5, el: 0.14, dist: 4.2, fov: 38, cut: true },
  { t: 22.0, tg: [200, 1.6, 0], az: 0.2, el: 0.12, dist: 3.6, fov: 38 },
  { t: 25.5, tg: [200, 1.2, 0.5], az: -0.1, el: 0.16, dist: 4.4, fov: 38 },
  { t: 29.8, tg: [200, 0.9, 0.9], az: -0.35, el: 0.28, dist: 3.0, fov: 38 },
  // S3 newspaper plate: the flag gets scratched out, the press is shut
  { t: 29.8, tg: [300, 1.2, 0], az: -0.4, el: 0.35, dist: 3.6, fov: 38, cut: true },
  { t: 32.4, tg: [300, 1.2, 0], az: -0.15, el: 0.3, dist: 2.4, fov: 38 },
  { t: 34.6, tg: [300, 1.2, 0], az: 0.15, el: 0.3, dist: 3.4, fov: 38 },
  { t: 37.3, tg: [300.4, 1.2, 0], az: 0.45, el: 0.26, dist: 4.6, fov: 38 },
  // S4 four gold medals, then the freight lift and the telegram that never came
  { t: 37.3, tg: [400, 1.35, 0], az: 0.3, el: 0.08, dist: 5.0, fov: 38, cut: true },
  { t: 41.2, tg: [400, 1.4, 0], az: 0.12, el: 0.06, dist: 4.7, fov: 38 },
  { t: 43.5, tg: [400.7, 1.3, 0], az: 0.05, el: 0.08, dist: 4.6, fov: 38 },
  { t: 46.0, tg: [401.6, 1.2, 0], az: -0.05, el: 0.1, dist: 4.6, fov: 38 },
  { t: 49.4, tg: [401.9, 1.0, 0.4], az: 0.1, el: 0.18, dist: 3.8, fov: 38 },
  // S5 1968 podium from behind, orbit to the silver figure's badge, then the empty chair
  { t: 49.4, tg: [500, 1.1, 0], az: 2.6, el: 0.12, dist: 5.2, fov: 38, cut: true },
  { t: 53.0, tg: [499.7, 1.2, 0], az: 1.3, el: 0.1, dist: 6.0, fov: 38 },
  { t: 55.6, tg: [499.4, 1.2, 0], az: 0.75, el: 0.08, dist: 5.8, fov: 38 },
  { t: 57.5, tg: [499.3, 1.15, 0], az: 0.6, el: 0.09, dist: 4.7, fov: 38 },
  { t: 59.5, tg: [499.95, 1.05, 0], az: 0.5, el: 0.11, dist: 4.4, fov: 38 },
  { t: 62.0, tg: [500.8, 1.0, 0], az: 0.3, el: 0.15, dist: 4.2, fov: 38 },
  { t: 64.5, tg: [501.6, 0.85, 0], az: 0.1, el: 0.2, dist: 4.4, fov: 38 },
  // S6 late recognition: a bronze timeline rail with star medal, torch, gavel
  { t: 64.5, tg: [597, 1.1, 0], az: 0.5, el: 0.14, dist: 4.6, fov: 38, cut: true },
  { t: 67.5, tg: [598, 1.2, 0], az: 0.3, el: 0.1, dist: 2.6, fov: 38 },
  { t: 70.5, tg: [599.5, 1.3, 0], az: 0.15, el: 0.1, dist: 3.0, fov: 38 },
  { t: 72.5, tg: [600.4, 1.5, 0], az: 0.05, el: 0.12, dist: 2.8, fov: 38 },
  { t: 75.5, tg: [601.6, 1.3, 0], az: -0.05, el: 0.14, dist: 3.4, fov: 38 },
  { t: 78.5, tg: [602.8, 0.8, 0], az: -0.2, el: 0.2, dist: 2.4, fov: 38 },
  { t: 82.0, tg: [602.8, 0.8, 0], az: -0.4, el: 0.22, dist: 3.2, fov: 38 },
  // S7 the medals polish bright on the AUDIRA plinth, pull back under the outro
  { t: 82.0, tg: [700, 1.4, 0], az: 0.4, el: 0.12, dist: 3.2, fov: 38, cut: true },
  { t: 84.6, tg: [700, 1.25, 0], az: 0.2, el: 0.08, dist: 2.6, fov: 38 },
  { t: 85.6, tg: [700, 0.75, 0.4], az: 0.0, el: 0.05, dist: 1.9, fov: 38 },
  { t: 87.5, tg: [700, 1.0, 0], az: -0.1, el: 0.1, dist: 3.6, fov: 38 },
  { t: 90.2, tg: [700, 1.1, 0], az: -0.3, el: 0.14, dist: 5.0, fov: 38 },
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
/** Shot index (0..7) at time t: which space the camera is in. */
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
