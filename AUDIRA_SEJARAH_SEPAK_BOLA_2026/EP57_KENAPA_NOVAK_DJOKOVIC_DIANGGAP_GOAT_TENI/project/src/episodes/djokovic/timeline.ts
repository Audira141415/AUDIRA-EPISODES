// EP57 Kenapa Novak Djokovic Dianggap GOAT Tenis — DATAPHYSICAL scene clock locked to the Cartesia VO
// (public/audio/vo-words.json, 84.70 s). Film = 87.7 s: VO 0–84.70 + AUDIRA outro card 84.70–87.7.
export const VO_END = 84.7;
export const OUTRO_SECONDS = 3;
export const DJOKOVIC_SECONDS = 87.7;

export type SceneId = "c00" | "c01" | "c02" | "c03" | "c04" | "c05" | "c06" | "c07";
/** Diorama on the plinth: c00 + c01 share the hook diorama (no sink between them). */
export type Diorama = "hook" | "beograd" | "duopoly" | "wimbledon" | "cases" | "data" | "payoff";

/** [start, end) in film seconds. */
export const SCENES: { id: SceneId; start: number; end: number; d: Diorama }[] = [
  { id: "c00", start: 0, end: 7.96, d: "hook" },
  { id: "c01", start: 7.96, end: 14.3, d: "hook" },
  { id: "c02", start: 14.3, end: 22.99, d: "beograd" },
  { id: "c03", start: 22.99, end: 30.28, d: "duopoly" },
  { id: "c04", start: 30.28, end: 43.33, d: "wimbledon" },
  { id: "c05", start: 43.33, end: 56.88, d: "cases" },
  { id: "c06", start: 56.88, end: 73.11, d: "data" },
  { id: "c07", start: 73.11, end: DJOKOVIC_SECONDS + 1, d: "payoff" },
];

export const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];

/** Diorama span: first start … last end of the scenes that share it. */
export const dioramaSpan = (d: Diorama) => {
  const s = SCENES.filter((x) => x.d === d);
  return { start: s[0].start, end: s[s.length - 1].end };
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
