// EP59 Derek Redmond, Barcelona 1992 — TIMEFORGE "bronze time museum". Scene clock locked to the Cartesia VO
// (public/audio/vo-words.json, 95.79 s). Film = 98.8 s: VO 0–95.79 + AUDIRA outro card 95.8–98.8.
// Cuts are snapped to VO word gaps.
export const VO_END = 95.79;
export const OUTRO_SECONDS = 3;
export const REDMOND_SECONDS = 98.8;

/** One clean bronze set per emotional beat. Each set is rendered only inside its own window. */
export type SetId = "hook" | "board" | "clinic" | "sprint" | "injury" | "father" | "finish" | "torch" | "memoriam" | "monument";

/** [start, end) in film seconds. */
export const SETS: { id: SetId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 8.43 },
  { id: "board", start: 8.43, end: 18.43 },
  { id: "clinic", start: 18.43, end: 27.81 },
  { id: "sprint", start: 27.81, end: 37.82 },
  { id: "injury", start: 37.82, end: 50.04 },
  { id: "father", start: 50.04, end: 62.03 },
  { id: "finish", start: 62.03, end: 76.9 },
  { id: "torch", start: 76.9, end: 84.15 },
  { id: "memoriam", start: 84.15, end: 87.93 },
  { id: "monument", start: 87.93, end: REDMOND_SECONDS + 1 },
];

export const setAt = (t: number) => SETS.find((s) => t >= s.start && t < s.end) ?? SETS[SETS.length - 1];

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
/** 0 → 1.12 → 1 pop starting at `at`. */
export const pop = (t: number, at: number, d = 0.4) => {
  if (t <= at) return 0;
  const k = (t - at) / d;
  if (k >= 1) return 1;
  return k < 0.6 ? (k / 0.6) * 1.12 : 1.12 - ((k - 0.6) / 0.4) * 0.12;
};
/** Camera ease that never parks: half linear, half smoothstep. */
export const glide = (x: number) => 0.5 * clamp01(x) + 0.5 * smooth(x);
/** Piecewise-linear keyframes [time, value…] → value at t (smoothstep between keys). */
export const keys = (t: number, k: [number, ...number[]][]): number[] => {
  if (t <= k[0][0]) return k[0].slice(1);
  for (let i = 1; i < k.length; i++) {
    if (t < k[i][0]) {
      const a = k[i - 1];
      const b = k[i];
      const u = smooth((t - a[0]) / (b[0] - a[0]));
      return a.slice(1).map((v, j) => lerp(v, b[j + 1], u));
    }
  }
  return k[k.length - 1].slice(1);
};

/** Deterministic random. */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
