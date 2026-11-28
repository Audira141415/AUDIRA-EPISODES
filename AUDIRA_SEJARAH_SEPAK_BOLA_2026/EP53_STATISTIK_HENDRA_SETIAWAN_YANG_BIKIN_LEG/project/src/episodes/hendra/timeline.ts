// EP53 Statistik Hendra Setiawan — scene clock locked to the Cartesia VO (public/audio/vo-words.json, 93.96 s).
export const VO_END = 93.96;
export const OUTRO_SECONDS = 2.9;
export const EP53_SECONDS = 96.9;

export type SceneId = "hook" | "intro" | "kido" | "ahsan" | "daddies" | "thomas" | "rare" | "payoff";

/** [start, end) in film seconds. Cuts sit in VO pauses between sentences. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 8.0 }, // c00 juara dunia di umur 35 · kue lilin 35 di lapangan
  { id: "intro", start: 8.0, end: 21.0 }, // c01 Pemalang 1984 · 20 tahun · 631–240
  { id: "kido", start: 21.0, end: 37.5 }, // c02 Kido 2007 #1 · Beijing 2008 · 17 Agustus
  { id: "ahsan", start: 37.5, end: 49.5 }, // c03 Ahsan #1 2013 · JD 2013 & 2015 · AG 2014
  { id: "daddies", start: 49.5, end: 58.4 }, // c04 2019 · 11 final · All England · Basel · The Daddies
  { id: "thomas", start: 58.4, end: 65.5 }, // c05 2021 Piala Thomas · 19 tahun
  { id: "rare", start: 65.5, end: 79.0 }, // c06 4 gelar utama · #1 dunia ×2
  { id: "payoff", start: 79.0, end: EP53_SECONDS }, // c07 Istora 2025 · senior 2 gelar · outro
];

export const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];
export const span = (id: SceneId) => SCENES.find((s) => s.id === id)!;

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
/** Stop-motion clock: puppets pose on twos (12 per second). */
export const st = (t: number) => Math.floor(t * 12) / 12;
