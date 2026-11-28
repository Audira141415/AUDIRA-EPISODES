// EP48 timing. Every cut and beat is read from the locked VO (timeline.json, Audio Master Clock, 2026-11-27).
import tl from "./timeline.json";

export type Word = { w: string; s: number; e: number };
export type Clip = { id: string; section: string; text: string; start: number; end: number; words: Word[] };
export const CLIPS = tl.clips as Clip[];
export const TOTAL: number = tl.total;
export const VO_END: number = tl.voEnd;
/** AudiraOutro (Root.tsx) covers the last 3.8 s of the composition. */
export const OUTRO_AT = TOTAL - 3.8;

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");
/** Start (s) of the nth word in clip `id` that starts with `prefix` (throws on drift). */
export const W = (id: string, prefix: string, nth = 0) => {
  const ws = CLIPS.find((c) => c.id === id)!.words.filter((w) => norm(w.w).startsWith(norm(prefix)));
  if (!ws[nth]) throw new Error(`timing drift: ${id} "${prefix}"#${nth}`);
  return ws[nth].s;
};
const S = (id: string) => CLIPS.find((c) => c.id === id)!;

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const smooth = (k: number) => {
  const x = clamp(k);
  return x * x * (3 - 2 * x);
};
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const win = (t: number, a: number, b: number, fi = 0.25, fo = 0.25) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const pop = (t: number, a: number) => {
  const k = clamp((t - a) / 0.28);
  if (k <= 0) return 0;
  return k < 0.6 ? (k / 0.6) * 1.08 : 1.08 - ((k - 0.6) / 0.4) * 0.08;
};

// ---------------------------------------------------------------- beats (VO seconds)
export const T = {
  // s1 hook
  dua215: W("s1", "dua"),
  dunia: W("s1", "dunia"),
  tak: W("s1", "tak"),
  mitos: W("s1", "mitos"),
  // s2 jawaban
  faktanya: S("s2").start,
  endo: W("s2", "endo"),
  mengalahkan: W("s2", "mengalahkan"),
  enam: W("s2", "enam"),
  beruntun: W("s2", "beruntun"),
  termasuk: W("s2", "termasuk"),
  final: W("s2", "final"),
  kalah: W("s2", "kalah"),
  ketiga: W("s2", "ketiga"),
  // s3 asal
  padahal: S("s3").start,
  ditolak: W("s3", "ditolak"),
  audisi: W("s3", "audisi"),
  kecil: W("s3", "kecil"),
  latihan: W("s3", "latihan"),
  lolos: W("s3", "lolos"),
  tahun2007: W("s3", "tahun"),
  // s4 minions
  bersama: S("s4").start,
  minions: W("s4", "minions"),
  mungil: W("s4", "mungil"),
  cepat: W("s4", "cepat"),
  tahun2017: W("s4", "tahun"),
  juara: W("s4", "juara"),
  naik: W("s4", "naik"),
  menyapu: W("s4", "menyapu"),
  // s5 puncak
  tahun2018: S("s5").start,
  delapan: W("s5", "delapan", 1),
  emas: W("s5", "emas"),
  pemain: W("s5", "pemain"),
  // s6 kalah
  tapi: S("s6").start,
  perempat1: W("s6", "perempat"),
  perempat2: W("s6", "perempat", 1),
  aaron: W("s6", "aaron"),
  lalu: W("s6", "lalu"),
  takhta: W("s6", "takhta"),
  direbut: W("s6", "direbut"),
  hoki: W("s6", "hoki"),
  // s7 refleks
  refleksA: S("s7").start,
  nol: W("s7", "nol"),
  kedipan: W("s7", "kedipan"),
  seratus: W("s7", "seratus"),
  milidetik: W("s7", "milidetik"),
  senjata: W("s7", "senjata"),
  bukan: W("s7", "bukan"),
  permainan: W("s7", "permainan"),
  net: W("s7", "net"),
  // s8 payoff
  pensiun: S("s8").start,
  kalahBerkali: W("s8", "kalah"),
  bertahan: W("s8", "bertahan"),
  dua215b: W("s8", "dua", 2),
  puncak: W("s8", "puncak"),
  audira: W("s8", "audira"),
};

/** Scene cuts (s). */
export const CUT = {
  b1: T.faktanya,
  b2: T.termasuk,
  c: T.padahal,
  d1: T.bersama,
  d2: T.tahun2017,
  e: T.tahun2018,
  f1: T.tapi,
  f2: T.lalu,
  g1: T.refleksA,
  g2: T.senjata,
  h: T.pensiun,
  out: OUTRO_AT,
};
