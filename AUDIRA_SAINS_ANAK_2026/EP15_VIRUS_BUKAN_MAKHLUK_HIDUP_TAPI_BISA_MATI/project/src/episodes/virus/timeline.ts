// EP15 Virus Bukan Makhluk Hidup, Tapi Bisa Mati — scene clock locked to the Cartesia VO (public/audio/vo-words.json, 83.08 s).
export const VO_END = 83.08;
export const OUTRO_SECONDS = 3.2;
export const VIRUS_SECONDS = 86.8;

export type SceneId = "hook" | "soap" | "inert" | "hijack" | "lab" | "giant" | "history" | "outro";

/** [start, end) in film seconds. Cuts sit in VO pauses between sentences. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 5.0 }, // "Virus itu bukan makhluk hidup. Tapi sabun bisa membunuhnya. Kok bisa?"
  { id: "soap", start: 5.0, end: 17.9 }, // sabun robek selaput lemak, isi tumpah, inaktif, Audira Sains
  { id: "inert", start: 17.9, end: 27.2 }, // tidak makan / bernapas / energi, diam seperti debu
  { id: "hijack", start: 27.2, end: 35.8 }, // menempel, menyuntik, ribuan salinan, sel pecah
  { id: "lab", start: 35.8, end: 52.5 }, // 1892 Ivanovsky saringan, 1935 Stanley kristal
  { id: "giant", start: 52.5, end: 63.2 }, // Pithovirus 1,5 µm, hidup hanya di dalam sel?
  { id: "history", start: 63.2, end: 75.8 }, // flu 1918 50 juta, vaksin, 1980 cacar hilang
  { id: "outro", start: 75.8, end: VIRUS_SECONDS }, // kecil, tidak hidup, tapi kuat; wastafel: sabun + outro card
];

export const sceneAt = (t: number) => SCENES.find((s) => t >= s.start && t < s.end) ?? SCENES[SCENES.length - 1];
export const span = (id: SceneId) => SCENES.find((s) => s.id === id)!;
export const prog = (t: number, id: SceneId) => {
  const s = span(id);
  return Math.min(1, Math.max(0, (t - s.start) / (s.end - s.start)));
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
