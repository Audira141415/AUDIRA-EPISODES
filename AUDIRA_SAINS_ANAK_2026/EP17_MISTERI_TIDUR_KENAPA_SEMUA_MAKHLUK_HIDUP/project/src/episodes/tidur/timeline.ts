// EP17 Misteri Tidur — scene clock locked to the Cartesia VO (public/audio/vo-words.json, 94,80 s).
// Film = 98.5 s: VO 0–94,8 + end hold to 95,3 + AUDIRA outro card 95,3–98,5. Cuts sit in VO pauses.
export const VO_END = 94.8;
export const OUTRO_START = 95.3;
export const TIDUR_SECONDS = 98.5;

export type SceneId = "hook" | "intro" | "ubur" | "tikus" | "burung" | "otak" | "ingatan" | "payoff" | "outro";

/** [start, end) in film seconds. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 7.7 },
  { id: "intro", start: 7.7, end: 17.3 },
  { id: "ubur", start: 17.3, end: 33.4 },
  { id: "tikus", start: 33.4, end: 44.8 },
  { id: "burung", start: 44.8, end: 54.55 },
  { id: "otak", start: 54.55, end: 65.85 },
  { id: "ingatan", start: 65.85, end: 85.98 },
  { id: "payoff", start: 85.98, end: OUTRO_START },
  { id: "outro", start: OUTRO_START, end: TIDUR_SECONDS },
];

/** VO word cues (film seconds) for callouts and SFX hits. */
export const CUE = {
  noBrain: 1.87, // "otak,"
  question: 4.81, // "Kenapa?"
  halo: 7.9,
  audira: 8.42,
  iconMakan: 11.15, iconMain: 11.84, iconBahaya: 13.45,
  y2017: 17.4,
  sentuhan: 25.09,
  lesu: 28.17,
  hydra: 29.11,
  y1989: 33.73,
  hari1132: 39.33,
  makan: 42.05,
  menyusut: 44.11,
  satuMata: 47.75,
  setengahOtak: 49.36,
  bahaya: 51.21,
  y2013: 54.8,
  persen60: 59.21,
  limbah: 63.6,
  amiloid: 64.81,
  ingatan: 67.44,
  putarUlang: 70.41,
  simpan: 72.84,
  teori: 76.55,
  y2008: 78.76,
  cirelli: 80.56,
  belumAda: 86.16,
  jam911: 91.24,
  bersih: 93.27,
} as const;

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
