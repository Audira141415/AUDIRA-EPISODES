// EP60 Rekor Badminton Indonesia — BATIKFORGE scene clock locked to the Cartesia VO
// (public/audio/vo-words.json, 97.48 s). Film = 100.5 s: VO 0–97.5 + AUDIRA outro card 97.5–100.5.
export const VO_END = 97.5;
export const OUTRO_SECONDS = 3;
export const BADMINTON_SECONDS = 100.5;

export type SceneId = "c00" | "c01" | "c02" | "c03" | "c04" | "c05" | "c06" | "c07";

/** [start, end) in film seconds. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "c00", start: 0, end: 3.82 },
  { id: "c01", start: 3.82, end: 10.06 },
  { id: "c02", start: 10.06, end: 24.8 },
  { id: "c03", start: 24.8, end: 37.72 },
  { id: "c04", start: 37.72, end: 52.98 },
  { id: "c05", start: 52.98, end: 71.38 },
  { id: "c06", start: 71.38, end: 85.68 },
  { id: "c07", start: 85.68, end: BADMINTON_SECONDS + 1 },
];

export const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];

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

/** Deterministic random. */
export const rnd = (seed: number) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};
