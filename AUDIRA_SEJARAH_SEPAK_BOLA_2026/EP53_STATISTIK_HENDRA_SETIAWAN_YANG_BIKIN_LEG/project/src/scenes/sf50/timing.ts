// EP50 Mike Tyson timing. Every cut and beat is read from the locked VO (timeline.json, Audio Master Clock, 2026-11-27).
// Clips: hook naik konteks tokyo sidang gigitan uang payoff outro.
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
// ---------------------------------------------------------------- beats (VO seconds)
export const T = {
  // hook
  mike: W("hook", "mike"),
  termuda: W("hook", "termuda"),
  laluH: W("hook", "lalu"),
  runtuh: W("hook", "runtuh"),
  // naik
  debut: W("naik", "debut"),
  y1985: W("naik", "1985"),
  umur18: W("naik", "umur"),
  sembilan: W("naik", "sembilan"),
  semua: W("naik", "semua"),
  ko19: W("naik", "ko"),
  laluN: W("naik", "lalu"),
  november: W("naik", "november"),
  jatuhkan: W("naik", "menjatuhkan"),
  trevor: W("naik", "trevor"),
  umurnya: W("naik", "umurnya"),
  duaPuluh: W("naik", "dua"),
  // konteks
  anak: W("konteks", "anak"),
  ibunya: W("konteks", "ibunya"),
  cus: W("konteks", "cus"),
  // tokyo
  tapiT: W("tokyo", "tapi"),
  feb1990: W("tokyo", "februari"),
  tokyo: W("tokyo", "tokyo"),
  buster: W("tokyo", "buster"),
  jatuhT: W("tokyo", "menjatuhkannya"),
  ronde10: W("tokyo", "ronde"),
  pertama: W("tokyo", "pertama"),
  koT: W("tokyo", "ko"),
  lepas: W("tokyo", "lepas"),
  // sidang
  feb1992: W("sidang", "februari"),
  juri: W("sidang", "juri"),
  bersalah: W("sidang", "bersalah"),
  vonis: W("sidang", "vonisnya"),
  membantah: W("sidang", "tyson"),
  banding: W("sidang", "banding"),
  diaS: W("sidang", "dia"),
  tigaTahun: W("sidang", "tiga"),
  // gigitan
  kembali: W("gigitan", "dia"),
  evander: W("gigitan", "evander"),
  laga: W("gigitan", "laga"),
  menggigit: W("gigitan", "menggigit"),
  dq: W("gigitan", "didiskualifikasi"),
  honor: W("gigitan", "honor"),
  ditahan: W("gigitan", "tiga", 1),
  // uang
  laluU: W("uang", "lalu"),
  empatRatus: W("uang", "empat"),
  agustus: W("uang", "agustus"),
  pailit: W("uang", "pailit"),
  utang: W("uang", "utang"),
  // payoff
  meski: W("payoff", "meski"),
  lima: W("payoff", "lima"),
  empat44: W("payoff", "empat"),
  lewat: W("payoff", "lewat"),
  tahun: W("payoff", "tahun"),
  hall: W("payoff", "hall"),
  // outro
  outro: S("outro").start,
  audira: W("outro", "audira"),
  juara: W("outro", "juara"),
};

// ---------------------------------------------------------------- scene cuts
export const CUT = {
  gym: S("naik").start - 0.35,
  albany: T.sembilan - 0.15,
  champ: T.laluN - 0.15,
  street: S("konteks").start - 0.3,
  tokyo: S("tokyo").start - 0.2,
  court: S("sidang").start - 0.2,
  cell: T.diaS - 0.1,
  vegas: S("gigitan").start - 0.2,
  office: S("uang").start - 0.2,
  museum: S("payoff").start - 0.2,
  out: S("outro").start - 0.2,
};
