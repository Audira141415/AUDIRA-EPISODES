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
  umur: W("hook", 0, "Umur"),
  badan: W("hook", 3, "badannya"),
  masa: W("hook", 7, "Masa"),
  terancam: W("hook", 12, "terancam"),
  // konteks
  anak: W("konteks", 0, "Anak"),
  messi: W("konteks", 3, "Messi"),
  rosario: W("konteks", 5, "Rosario"),
  dokter: W("konteks", 7, "Dokter"),
  hormon: W("konteks", 10, "hormon"),
  padahal: W("konteks", 12, "Padahal"),
  newells: W("konteks", 14, "Newell"),
  lima500: W("konteks", 20, "lima"),
  enam: W("konteks", 24, "enam"),
  // terapi
  terapi: W("terapi", 0, "Terapi"),
  sebelas: W("terapi", 3, "sebelas"),
  selesai: W("terapi", 4, "selesai"),
  empatbelas: W("terapi", 6, "empat"),
  barcelona: W("terapi", 10, "Barcelona"),
  tigabelas: W("terapi", 13, "tiga"),
  direktur: W("terapi", 15, "Direkturnya"),
  carles: W("terapi", 16, "Carles"),
  serbet: W("terapi", 21, "serbet"),
  tanggal: W("terapi", 23, "empat"),
  // trofi
  balon: W("trofi", 0, "Balon"),
  y2009: W("trofi", 4, "tahun"),
  empatMenang: W("trofi", 10, "empat"),
  kelima: W("trofi", 13, "Kelima"),
  keenam: W("trofi", 18, "keenam"),
  ketujuh: W("trofi", 23, "ketujuh"),
  // lusail
  desember: W("lusail", 0, "Desember"),
  lusail: W("lusail", 7, "Lusail"),
  argentina: W("lusail", 8, "Argentina"),
  piala: W("lusail", 10, "Piala"),
  adu: W("lusail", 13, "adu"),
  empatDua: W("lusail", 15, "empat"),
  // paris
  oktober: W("paris", 0, "Tiga"),
  paris: W("paris", 9, "Paris"),
  kedelapan: W("paris", 13, "kedelapan"),
  poin: W("paris", 15, "Poinnya"),
  p462: W("paris", 16, "empat"),
  haaland: W("paris", 21, "Erling"),
  p357: W("paris", 24, "tiga"),
  mbappe: W("paris", 29, "Kylian"),
  p270: W("paris", 31, "dua"),
  // rekor
  rekor: W("rekor", 0, "Rekor"),
  ronaldo: W("rekor", 5, "Cristiano"),
  lima5: W("rekor", 8, "lima"),
  cruyff: W("rekor", 9, "Johan"),
  platini: W("rekor", 11, "Michel"),
  vanBasten: W("rekor", 14, "Marco"),
  tiga3: W("rekor", 18, "tiga"),
  messi2: W("rekor", 19, "Messi"),
  tigaKlub: W("rekor", 25, "tiga"),
  // outro
  tinggi: W("outro", 0, "Tinggi"),
  meter: W("outro", 5, "tujuh"),
  tapi: W("outro", 7, "Tapi"),
  lahir: W("outro", 13, "lahir"),
  ikuti: W("outro", 17, "Ikuti"),
};

// ---------------------------------------------------------------- scenes (cuts = first word of the next beat)
export const CUT = {
  B: T.anak - 0.05,
  C1: T.terapi - 0.05,
  C2: T.barcelona - 0.1,
  D: T.balon - 0.05,
  E1: T.desember - 0.1,
  E2: T.oktober - 0.1,
  F: T.rekor - 0.1,
  OUT: T.tinggi - 0.05,
};
export type SceneId = "A" | "B" | "C1" | "C2" | "D" | "E1" | "E2" | "F" | "OUT";
export const sceneAt = (t: number): SceneId =>
  t < CUT.B ? "A"
  : t < CUT.C1 ? "B"
  : t < CUT.C2 ? "C1"
  : t < CUT.D ? "C2"
  : t < CUT.E1 ? "D"
  : t < CUT.E2 ? "E1"
  : t < CUT.F ? "E2"
  : t < CUT.OUT ? "F"
  : "OUT";
/** Pixel-wipe direction per cut: the exit vector of one scene is the entry vector of the next. */
export const WIPES: { at: number; dir: "down" | "right" | "left" | "up" }[] = [
  { at: CUT.B, dir: "down" },
  { at: CUT.C1, dir: "right" },
  { at: CUT.C2, dir: "right" },
  { at: CUT.D, dir: "up" },
  { at: CUT.E1, dir: "down" },
  { at: CUT.E2, dir: "right" },
  { at: CUT.F, dir: "up" },
  { at: CUT.OUT, dir: "down" },
];
