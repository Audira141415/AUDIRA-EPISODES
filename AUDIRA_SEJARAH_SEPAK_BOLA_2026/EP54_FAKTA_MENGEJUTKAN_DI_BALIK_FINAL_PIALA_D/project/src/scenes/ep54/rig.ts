// EP54 camera: one key list per scene (hard cuts between locations), Hermite through target, azimuth,
// elevation, log-distance and fov inside each scene so the camera never parks. Keys in seconds (VO clock).
// Studio scenes are in metres; pitch scenes use the core/sport scale (M = 0.6 units per metre).
import { CUTS } from "./timing.ts";

type V3 = [number, number, number];
type Key = { t: number; tg: V3; az: number; el: number; dist: number; fov?: number };
const PI = Math.PI;
const SEG: Key[][] = [
  // s0 studio: jib descent onto the scorebug
  [
    { t: 0, tg: [0, 1.5, 0.6], az: 0.3, el: 0.62, dist: 9.5 },
    { t: 4.0, tg: [0, 1.25, 0.8], az: 0.12, el: 0.36, dist: 7.6 },
    { t: 8.0, tg: [0, 1.15, 0.9], az: -0.06, el: 0.16, dist: 6.6 },
    { t: 11.3, tg: [0, 1.15, 0.9], az: -0.2, el: 0.12, dist: 6.2 },
  ],
  // s1 Lusail from the air, descending to the stands, then the teams on the pitch
  [
    { t: 11.3, tg: [0, 0, 0], az: 0.45, el: 1.0, dist: 190 },
    { t: 16.0, tg: [0, 0, -2], az: 0.25, el: 0.78, dist: 150 },
    { t: 17.8, tg: [0, 0, -3], az: 0.18, el: 0.72, dist: 138 },
    { t: 20.0, tg: [-14, 4, -10], az: 0.95, el: 0.32, dist: 30 },
    { t: 23.4, tg: [-16, 5, -2], az: 1.25, el: 0.26, dist: 24 },
    { t: 26.2, tg: [0, 0.8, 0], az: 0.55, el: 0.3, dist: 16 },
    { t: 29.45, tg: [0, 0.8, 0], az: 0.2, el: 0.2, dist: 11 },
  ],
  // s2 2-0: Messi penalty (+z goal), Di Maria, France without a shot
  [
    { t: 29.45, tg: [0, 0.7, 26], az: PI - 0.5, el: 0.26, dist: 9 },
    { t: 32.6, tg: [0, 0.75, 27], az: PI - 0.15, el: 0.15, dist: 6.4 },
    { t: 33.5, tg: [0.6, 0.85, 29.5], az: PI - 0.05, el: 0.14, dist: 5.6 },
    { t: 34.9, tg: [-2.5, 0.8, 25], az: PI - 0.85, el: 0.2, dist: 9.5 },
    { t: 36.2, tg: [-1.6, 0.8, 28.5], az: PI - 0.55, el: 0.18, dist: 8 },
    { t: 38.5, tg: [-4.5, 0.9, 25], az: PI - 0.3, el: 0.2, dist: 6.5 },
    { t: 38.6, tg: [0.5, 1.0, 3.2], az: 1.25, el: 0.16, dist: 6.8 },
    { t: 43.05, tg: [0, 1.0, -1.5], az: 0.75, el: 0.18, dist: 6 },
  ],
  // s3 comeback: Mbappe penalty (-z goal), 97 seconds, the volley
  [
    { t: 43.05, tg: [0, 0.8, -27], az: 0.45, el: 0.22, dist: 8.5 },
    { t: 45.9, tg: [0, 0.8, -27.5], az: 0.12, el: 0.15, dist: 6.4 },
    { t: 46.5, tg: [-0.8, 0.9, -30], az: 0.02, el: 0.14, dist: 5.6 },
    { t: 47.5, tg: [-0.8, 0.9, -30], az: 0.0, el: 0.14, dist: 5.8 },
    { t: 47.6, tg: [3.0, 0.8, -14.5], az: 0.35, el: 0.16, dist: 6.5 },
    { t: 50.4, tg: [2.0, 0.8, -18.6], az: 0.3, el: 0.15, dist: 6.8 },
    { t: 51.3, tg: [2.5, 0.9, -20.5], az: 0.25, el: 0.15, dist: 8 },
    { t: 52.4, tg: [0.9, 0.9, -23.5], az: 0.15, el: 0.14, dist: 7.5 },
    { t: 55.9, tg: [-1, 1.1, -22.5], az: 0.3, el: 0.24, dist: 6 },
  ],
  // s4 extra time: Messi 3-2 (+z), Montiel handball, Mbappe 3-3 (-z), the hat-trick
  [
    { t: 55.9, tg: [0.5, 0.8, 29], az: PI - 0.35, el: 0.32, dist: 8.5 },
    { t: 58.3, tg: [0.6, 0.8, 29.5], az: PI - 0.05, el: 0.24, dist: 6 },
    { t: 61.2, tg: [1.0, 1.0, 28.3], az: PI + 0.35, el: 0.2, dist: 6.4 },
    { t: 61.3, tg: [0, 1.1, -21.5], az: 0.95, el: 0.15, dist: 6.6 },
    { t: 64.5, tg: [0.3, 0.7, -22.7], az: 0.55, el: 0.14, dist: 6.0 },
    { t: 66.3, tg: [0.25, 0.72, -23.2], az: 0.4, el: 0.14, dist: 6.2 },
    { t: 67.6, tg: [0, 0.8, -27.5], az: 0.18, el: 0.15, dist: 6.4 },
    { t: 68.5, tg: [-0.5, 0.9, -29], az: 0.0, el: 0.14, dist: 6 },
    { t: 71.2, tg: [0.2, 1.2, -26.2], az: -0.65, el: 0.19, dist: 5.8 },
    { t: 72.85, tg: [0.3, 1.35, -25.5], az: -1.3, el: 0.3, dist: 6.2 },
    { t: 75.45, tg: [0.3, 1.2, -24], az: -1.6, el: 0.62, dist: 12 },
  ],
  // s5 shootout at the -z goal: Martinez, Coman saved, Tchouameni wide, Montiel scores, three stars
  [
    { t: 75.45, tg: [0, 1.0, -10], az: 0.25, el: 0.3, dist: 20 },
    { t: 77.0, tg: [0, 1.1, -29.5], az: 0.12, el: 0.1, dist: 6.4 },
    { t: 78.5, tg: [0, 0.8, -28.4], az: -0.4, el: 0.16, dist: 9 },
    { t: 80.2, tg: [0.4, 0.8, -28.8], az: -0.48, el: 0.16, dist: 9 },
    { t: 81.8, tg: [0, 0.8, -28.8], az: -0.42, el: 0.16, dist: 9 },
    { t: 83.4, tg: [0, 1.0, -24], az: 0.3, el: 0.3, dist: 11 },
    { t: 85.4, tg: [0, 2.6, -30.5], az: 0.15, el: 0.05, dist: 8.6 },
    { t: 89.8, tg: [0, 2.6, -30.5], az: -0.12, el: 0.06, dist: 7.4 },
  ],
  // s6 trophy and Golden Ball at the centre spot
  [
    { t: 89.8, tg: [0, 1.0, 0], az: -0.6, el: 0.12, dist: 6.2 },
    { t: 93.5, tg: [0, 1.0, 0], az: 0.0, el: 0.1, dist: 5.6 },
    { t: 97.0, tg: [0, 1.05, 0], az: 0.55, el: 0.14, dist: 5.8 },
    { t: 100.2, tg: [0, 1.4, 0], az: 0.8, el: 0.42, dist: 13 },
  ],
  // s7 studio close and outro
  [
    { t: 100.2, tg: [0, 1.15, 0.9], az: 0.25, el: 0.1, dist: 5.6 },
    { t: 103.3, tg: [0, 1.15, 0.9], az: 0.0, el: 0.14, dist: 6.2 },
    { t: 109, tg: [0, 1.3, 0.8], az: -0.15, el: 0.34, dist: 8.5 },
  ],
];

type Ch = (k: Key) => number;
// Hermite through the keys of one scene; a key pair closer than 0.2 s is a hard cut inside the scene.
const hermite = (K: Key[], t: number, ch: Ch) => {
  if (t <= K[0].t) return ch(K[0]);
  if (t >= K[K.length - 1].t) return ch(K[K.length - 1]);
  let i = 0;
  while (K[i + 1].t < t) i++;
  const a = K[i], b = K[i + 1];
  if (b.t - a.t < 0.2) return ch(b);
  const slope = (j: number) => {
    if (j === 0 || j === K.length - 1) return 0;
    const p = K[j - 1], n = K[j + 1];
    if (n.t - K[j].t < 0.2 || K[j].t - p.t < 0.2) return 0;
    return ((ch(n) - ch(K[j])) / (n.t - K[j].t) + (ch(K[j]) - ch(p)) / (K[j].t - p.t)) / 2;
  };
  const h = b.t - a.t;
  const u = (t - a.t) / h;
  const u2 = u * u, u3 = u2 * u;
  return (2 * u3 - 3 * u2 + 1) * ch(a) + (u3 - 2 * u2 + u) * h * slope(i) + (-2 * u3 + 3 * u2) * ch(b) + (u3 - u2) * h * slope(i + 1);
};

export type Pose = { pos: V3; target: V3; fov: number };
export const camDist = (p: Pose) => Math.hypot(p.pos[0] - p.target[0], p.pos[1] - p.target[1], p.pos[2] - p.target[2]);
export const poseAt = (t: number): Pose => {
  let s = 0;
  while (s < SEG.length - 1 && t >= CUTS[s + 1]) s++;
  const K = SEG[s];
  const tg: V3 = [hermite(K, t, (k) => k.tg[0]), hermite(K, t, (k) => k.tg[1]), hermite(K, t, (k) => k.tg[2])];
  const az = hermite(K, t, (k) => k.az);
  const el = hermite(K, t, (k) => k.el);
  const dist = Math.exp(hermite(K, t, (k) => Math.log(k.dist)));
  const fov = hermite(K, t, (k) => k.fov ?? 42);
  const pos: V3 = [tg[0] + dist * Math.sin(az) * Math.cos(el), tg[1] + dist * Math.sin(el), tg[2] + dist * Math.cos(az) * Math.cos(el)];
  return { pos, target: tg, fov };
};
