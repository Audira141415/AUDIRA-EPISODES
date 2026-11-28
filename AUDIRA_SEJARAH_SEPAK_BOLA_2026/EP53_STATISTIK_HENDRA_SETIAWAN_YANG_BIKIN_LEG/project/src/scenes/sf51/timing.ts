// EP51 timing (Michael Jordan, 6 Finals 0 losses). Every cut and beat is read from the locked VO (timeline.json,
// Audio Master Clock, 2026-11-27). Cuts follow EP51 docs/STORYBOARD.md (9 visual sets, 11 scene slots).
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
  enam: W("hook", 0, "Enam"),
  nba: W("hook", 5, "NBA"),
  enam2: W("hook", 6, "Enam"),
  juara: W("hook", 8, "juara"),
  nol: W("hook", 9, "Nol"),
  kalah: W("hook", 11, "kalah"),
  // jawaban
  itu: W("jawaban", 0, "Itu"),
  michael: W("jawaban", 1, "Michael"),
  chicago: W("jawaban", 4, "Chicago"),
  juaraJ: W("jawaban", 6, "Juara"),
  y91: W("jawaban", 7, "sembilan"),
  y92: W("jawaban", 10, "sembilan"),
  y93: W("jawaban", 13, "sembilan"),
  pensiun: W("jawaban", 16, "Pensiun"),
  bisbol: W("jawaban", 20, "bisbol"),
  kembali: W("jawaban", 21, "kembali"),
  juaraLagi: W("jawaban", 23, "juara"),
  y96: W("jawaban", 25, "sembilan"),
  y97: W("jawaban", 28, "sembilan"),
  y98: W("jawaban", 31, "sembilan"),
  // mvp
  dan: W("mvp", 0, "Dan"),
  pemain: W("mvp", 9, "pemain"),
  enamMvp: W("mvp", 11, "Enam"),
  mvp: W("mvp", 12, "MVP"),
  rekor: W("mvp", 14, "rekor"),
  lebron: W("mvp", 18, "LeBron"),
  empat: W("mvp", 24, "empat"),
  // topskor
  soal: W("topskor", 0, "Soal"),
  sepuluh: W("topskor", 4, "sepuluh"),
  tujuh: W("topskor", 12, "Tujuh"),
  beruntun: W("topskor", 15, "beruntun"),
  rata: W("topskor", 16, "Rata"),
  p301: W("topskor", 18, "tiga"),
  tertinggi: W("topskor", 25, "tertinggi"),
  playoff: W("topskor", 29, "playoff"),
  p334: W("topskor", 31, "tiga"),
  // koreksi
  tapi: W("koreksi", 0, "Tapi"),
  musim: W("koreksi", 5, "Musim"),
  bulls: W("koreksi", 9, "Bulls"),
  w72: W("koreksi", 11, "tujuh"),
  duaPuluh: W("koreksi", 15, "Dua"),
  golden: W("koreksi", 19, "Golden"),
  w73: W("koreksi", 23, "tujuh"),
  danR: W("koreksi", 26, "Dan"),
  bill: W("koreksi", 27, "Bill"),
  sebelas: W("koreksi", 30, "sebelas"),
  // kenapa
  jadi: W("kenapa", 0, "Jadi"),
  gabungan: W("kenapa", 5, "gabungannya"),
  juaraK: W("kenapa", 6, "Juara"),
  terbaik: W("kenapa", 10, "terbaik"),
  enamK1: W("kenapa", 14, "Enam"),
  enamK2: W("kenapa", 18, "enam"),
  enamK3: W("kenapa", 21, "enam"),
  sekali: W("kenapa", 29, "Sekali"),
  kalahK: W("kenapa", 31, "kalah"),
  hilang: W("kenapa", 35, "hilang"),
  // payoff
  sampai: W("payoff", 0, "Sampai"),
  enamP: W("payoff", 9, "enam"),
  mvpP: W("payoff", 10, "MVP"),
  kalahP: W("payoff", 16, "kalah"),
  // outro
  ikuti: W("outro", 0, "Ikuti"),
  audira: W("outro", 1, "Audira"),
  danO: W("outro", 5, "Dan"),
  ingat: W("outro", 11, "ingat"),
  ini: W("outro", 14, "ini"),
};

// ---------------------------------------------------------------- scenes (cuts = first word of the next beat)
export const CUT = {
  B1: T.itu - 0.05,
  B2: T.pensiun - 0.05,
  B3: T.juaraLagi - 0.28,
  C: T.dan - 0.05,
  D: T.soal - 0.05,
  E1: T.tapi - 0.05,
  E2: T.danR - 0.05,
  F: T.jadi - 0.05,
  G: T.sampai - 0.05,
  OUT: T.ikuti - 0.05,
};
export type SceneId = "A" | "B1" | "B2" | "B3" | "C" | "D" | "E1" | "E2" | "F" | "G" | "OUT";
export const sceneAt = (t: number): SceneId =>
  t < CUT.B1 ? "A"
  : t < CUT.B2 ? "B1"
  : t < CUT.B3 ? "B2"
  : t < CUT.C ? "B3"
  : t < CUT.D ? "C"
  : t < CUT.E1 ? "D"
  : t < CUT.E2 ? "E1"
  : t < CUT.F ? "E2"
  : t < CUT.G ? "F"
  : t < CUT.OUT ? "G"
  : "OUT";
/** Pixel-wipe direction per cut: the exit vector of one scene is the entry vector of the next. */
export const WIPES: { at: number; dir: "down" | "right" | "left" | "up" }[] = [
  { at: CUT.B1, dir: "right" },
  { at: CUT.B2, dir: "right" },
  { at: CUT.B3, dir: "left" },
  { at: CUT.C, dir: "down" },
  { at: CUT.D, dir: "right" },
  { at: CUT.E1, dir: "up" },
  { at: CUT.E2, dir: "right" },
  { at: CUT.F, dir: "down" },
  { at: CUT.G, dir: "up" },
  { at: CUT.OUT, dir: "down" },
];
