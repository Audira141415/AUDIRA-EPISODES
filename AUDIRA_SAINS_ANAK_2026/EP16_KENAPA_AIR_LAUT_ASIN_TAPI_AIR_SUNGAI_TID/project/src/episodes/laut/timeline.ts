// EP16 Kenapa Air Laut Asin — scene clock locked to the Cartesia VO (public/audio/vo-words.json, 81,69 s).
// Film = 85 s: VO 0–81,7 + AUDIRA outro card 82–85. Cuts sit in VO pauses (docs/SHOTPLAN_B.md).
export const VO_END = 81.69;
export const OUTRO_SECONDS = 3;
export const LAUT_SECONDS = 85;

export type SceneId = "hook" | "batu" | "sungai" | "uap" | "siklus" | "dasar" | "meja" | "payoff" | "outro";

/** [start, end) in film seconds. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 5.2 },
  { id: "batu", start: 5.2, end: 18.5 },
  { id: "sungai", start: 18.5, end: 29.44 },
  { id: "uap", start: 29.44, end: 42.99 },
  { id: "siklus", start: 42.99, end: 51.78 },
  { id: "dasar", start: 51.78, end: 59.57 },
  { id: "meja", start: 59.57, end: 67.68 },
  { id: "payoff", start: 67.68, end: 75.77 },
  { id: "outro", start: 75.77, end: LAUT_SECONDS },
];

export const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];
export const span = (id: SceneId) => SCENES.find((s) => s.id === id)!;
export const prog = (t: number, id: SceneId) => {
  const s = span(id);
  return clamp01((t - s.start) / (s.end - s.start));
};

export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const smooth = (x: number) => {
  const c = clamp01(x);
  return c * c * (3 - 2 * c);
};
/** 0→1 between a and b (film seconds), smoothstep. */
export const ramp = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export type V3 = [number, number, number];
export const lerp3 = (a: readonly number[], b: readonly number[], k: number) =>
  [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)] as V3;
/** Stop-motion clock: felt props animate "on twos" at 12 fps. */
export const step12 = (t: number) => Math.floor(t * 12) / 12;
/** 0 → 1.12 → 1 pop starting at `at`. */
export const pop = (t: number, at: number, d = 0.4) => {
  if (t <= at) return 0;
  const k = (t - at) / d;
  if (k >= 1) return 1;
  return k < 0.6 ? (k / 0.6) * 1.12 : 1.12 - ((k - 0.6) / 0.4) * 0.12;
};

/** Camera ease that never parks: half linear, half smoothstep (speed ≥ 0.5 at the ends). */
export const glide = (x: number) => 0.5 * clamp01(x) + 0.5 * smooth(x);

const cr = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);

/** Catmull-Rom through camera keys, k in 0…1. */
export const spline = (keys: readonly V3[], k: number): V3 => {
  const n = keys.length - 1;
  const x = clamp01(k) * n;
  const i = Math.min(n - 1, Math.floor(x));
  const u = x - i;
  const p0 = keys[Math.max(0, i - 1)];
  const p1 = keys[i];
  const p2 = keys[i + 1];
  const p3 = keys[Math.min(n, i + 2)];
  return [0, 1, 2].map((d) => cr(p0[d], p1[d], p2[d], p3[d], u)) as V3;
};

/** Deterministic random. */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
