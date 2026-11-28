// EP46 timing (Messi, 8 Ballon d'Or). Every cut and beat is read from the locked VO (timeline.json, Audio Master Clock, 2026-11-22).
// Cuts follow EP46 docs/STORYBOARD.md (9 scenes).
import tl from "./timeline.json";

export type Word = { w: string; s: number; e: number };
export type Clip = { id: string; section: string; text: string; start: number; end: number; words: Word[] };
export const CLIPS = tl.clips as Clip[];
export const TOTAL: number = tl.total;
export const VO_END: number = tl.voEnd;
/** AudiraOutro (Root.tsx) covers the last 3.8 s of the composition. */
export const OUTRO_AT = TOTAL - 3.8;

/** Start (s) of word i in clip id; `expect` guards against index drift (prefix, case-insensitive). */
export const W = (id: string, i: number, expect: string) => {
  const w = CLIPS.find((c) => c.id === id)!.words[i];
  if (!w || !w.w.toLowerCase().startsWith(expect.toLowerCase())) throw new Error(`timing drift: ${id}[${i}] = ${w?.w} (expected ${expect})`);
  return w.s;
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};
/** 0→1 between a and b, smoothstep. */
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
/** 0→1 over [a, a+fi], 1→0 over [b-fo, b]. */
export const win = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
/** Pop-in scale: 0 → 1.08 → 1 over 0.28 s from a. */
export const pop = (t: number, a: number) => {
  const k = clamp((t - a) / 0.28);
  if (k <= 0) return 0;
  return k < 0.6 ? (k / 0.6) * 1.08 : 1.08 - ((k - 0.6) / 0.4) * 0.08;
};

// ---------------------------------------------------------------- beats (VO seconds)
export const T = {
  // hook
  dua22: W("hook", 0, "Dua"),
  gol: W("hook", 3, "gol"),
  rekor: W("hook", 8, "rekor"),
  // jawaban
  pemilik: W("jawaban", 0, "Pemiliknya"),
  kylian: W("jawaban", 1, "Kylian"),
  umur27: W("jawaban", 3, "umurnya"),
  menggeser: W("jawaban", 9, "menggeser"),
  messi: W("jawaban", 10, "Messi"),
  piala: W("jawaban", 12, "Piala"),
  y2026: W("jawaban", 14, "dua"),
  empat: W("jawaban", 19, "Empat"),
  final: W("jawaban", 25, "final"),
  rekor2: W("jawaban", 28, "rekor"),
  // sepatu
  sepuluh: W("sepatu", 5, "sepuluh"),
  sepatu: W("sepatu", 9, "Sepatu"),
  kedua: W("sepatu", 11, "kedua"),
  belum: W("sepatu", 12, "Belum"),
  duaKali: W("sepatu", 18, "dua"),
  // remaja
  rekornya: W("remaja", 0, "Rekornya"),
  umur18: W("remaja", 4, "Umur"),
  hari350: W("remaja", 8, "tiga"),
  gol10: W("remaja", 16, "sepuluh"),
  ucl: W("remaja", 18, "Liga"),
  termuda: W("remaja", 20, "Belum"),
  // madrid
  real: W("madrid", 1, "Real"),
  g100: W("madrid", 3, "Seratus"),
  l116: W("madrid", 7, "seratus"),
  musim: W("madrid", 11, "Musim"),
  pichichi: W("madrid", 16, "Pichichi"),
  g25: W("madrid", 17, "dua"),
  l31: W("madrid", 22, "tiga"),
  // kalender
  tahun: W("kalender", 0, "Tahun"),
  g59: W("kalender", 8, "lima"),
  menyamai: W("kalender", 15, "menyamai"),
  ronaldo: W("kalender", 17, "Cristiano"),
  // eropa
  uclE: W("eropa", 1, "Liga"),
  g71: W("eropa", 3, "tujuh"),
  raul: W("eropa", 8, "Raúl"),
  paris: W("eropa", 10, "Paris"),
  g256: W("eropa", 12, "dua"),
  prancis: W("eropa", 18, "Prancis"),
  g67: W("eropa", 19, "enam"),
  duaduanya: W("eropa", 22, "Dua-duanya"),
  // payoff
  papan: W("payoff", 0, "Lima"),
  satuNama: W("payoff", 3, "satu"),
  umur30: W("payoff", 8, "umurnya"),
  soal: W("payoff", 12, "Soal"),
  tapi: W("payoff", 19, "Tapi"),
  angka: W("payoff", 21, "angka"),
  legenda: W("payoff", 23, "legenda"),
  bergeser: W("payoff", 25, "bergeser"),
  // outro
  audira: W("outro", 0, "Audira"),
  satuAngka: W("outro", 5, "satu"),
  dua22b: W("outro", 7, "Dua"),
};

// ---------------------------------------------------------------- scenes (cuts = first word of the next beat)
export const CUT = {
  B1: T.kylian - 0.1,
  B2: T.empat - 0.1,
  C1: W("sepatu", 0, "Di") - 0.05,
  C2: T.rekornya - 0.05,
  C3: W("madrid", 0, "Lalu") - 0.05,
  D1: T.tahun - 0.05,
  D2: W("eropa", 0, "Di") - 0.05,
  E: T.papan - 0.1,
  F: T.audira - 0.05,
  OUT: OUTRO_AT,
};
export type SceneId = "A" | "B1" | "B2" | "C1" | "C2" | "C3" | "D1" | "D2" | "E" | "F" | "OUT";
const ORDER: [SceneId, number][] = [["B1", CUT.B1], ["B2", CUT.B2], ["C1", CUT.C1], ["C2", CUT.C2], ["C3", CUT.C3], ["D1", CUT.D1], ["D2", CUT.D2], ["E", CUT.E], ["F", CUT.F], ["OUT", CUT.OUT]];
export const sceneAt = (t: number): SceneId => {
  let s: SceneId = "A";
  for (const [id, at] of ORDER) if (t >= at) s = id;
  return s;
};
/** Pixel-wipe direction per cut: the exit vector of one scene is the entry vector of the next. No wipe into OUT (AudiraOutro covers it). */
export const WIPES: { at: number; dir: "down" | "right" | "left" | "up" }[] = [
  { at: CUT.B1, dir: "down" },
  { at: CUT.B2, dir: "right" },
  { at: CUT.C1, dir: "up" },
  { at: CUT.C2, dir: "right" },
  { at: CUT.C3, dir: "down" },
  { at: CUT.D1, dir: "left" },
  { at: CUT.D2, dir: "down" },
  { at: CUT.E, dir: "up" },
  { at: CUT.F, dir: "down" },
];
