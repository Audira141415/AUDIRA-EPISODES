// EP12 Kenapa Kita Lupa Mimpi — scene clock locked to the Cartesia VO (public/audio/vo-words.json, 78.72 s).
export const VO_END = 78.72;
export const OUTRO_SECONDS = 2.9;
export const MIMPI_SECONDS = 81.6;

export type SceneId = "hook" | "brain" | "many" | "inertia" | "twins" | "mouse" | "hoop" | "book" | "outro";

/** [start, end) in film seconds. Cuts sit in VO pauses between sentences. */
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "hook", start: 0, end: 6.8 }, // "Semalam kamu mimpi seru banget ... Ke mana mimpinya pergi?"
  { id: "brain", start: 6.8, end: 17.6 }, // tidak dihapus, tidak sempat disimpan, ±2 menit
  { id: "many", start: 17.6, end: 25.3 }, // mimpi lebih banyak, REM + nyenyak
  { id: "inertia", start: 25.3, end: 34.6 }, // sleep inertia, kaca berembun
  { id: "twins", start: 34.6, end: 44.6 }, // 18 pengingat mimpi, peka suara, terbangun lama
  { id: "mouse", start: 44.6, end: 57.5 }, // 2019 tikus hipotalamus, belum terbukti
  { id: "hoop", start: 57.5, end: 65.3 }, // 1983 Crick & Mitchison
  { id: "book", start: 65.3, end: 73.1 }, // diam, pejam, tulis
  { id: "outro", start: 73.1, end: MIMPI_SECONDS }, // ceritakan di komentar, loop + outro card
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
