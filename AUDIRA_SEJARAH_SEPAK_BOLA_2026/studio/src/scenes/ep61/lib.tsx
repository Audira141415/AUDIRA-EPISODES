// EP61 (ep61) shared kit: timeline, TOYDIORAMA palette, easing, word clock W(), shot cuts, camera keys and karaoke.
// Everything is a pure function of t (seconds on the locked Cartesia VO clock).
import React from "react";
import tl from "./timeline.json";
import { F_CAPTION } from "./fonts.ts";

export const TOTAL: number = tl.total;
export const VO_END: number = tl.voEnd;
export const OUTRO_AT = TOTAL - 3.8;

// Palette kept from the TACTICBOARD draft (now TOYDIORAMA) + episode accents (white-gold boot, dusk grief, LED).
export const C = {
  void: "#070B10",
  floor: "#0C1218",
  grassLight: "#46A04C",
  grassDark: "#337F39",
  chalk: "#F4F6EE",
  frame: "#1A2128",
  frameEdge: "#9AA6B2",
  home: "#FF5A3C",
  away: "#2F7BFF",
  lane: "#FFE27A",
  gold: "#FFC94A",
  hud: "#E8FFF0",
  slate: "#16211C",
  paper: "#F3ECDC",
  ink: "#1B2430",
  dusk: "#3B2C4F",
  led: "#FF9A2E",
};

type Word = { w: string; s: number; e: number };
const CLIPS = tl.clips as { id: string; words: Word[] }[];

/** Start (s) of word i in clip id; `expect` (prefix, case-insensitive) guards against index drift. */
export const W = (id: string, i: number, expect: string) => {
  const w = CLIPS.find((c) => c.id === id)?.words[i];
  if (!w || !w.w.toLowerCase().startsWith(expect.toLowerCase())) throw new Error(`timing drift: ${id}[${i}] = ${w?.w} (expected ${expect})`);
  return w.s;
};

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x); };
export const ease = (k: number) => { const x = clamp(k); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const outBack = (k: number) => { const x = clamp(k), c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** 0..1 window with fade in/out. */
export const win = (t: number, a: number, b: number, fi = 0.18, fo = 0.22) => Math.min(clamp((t - a) / fi), clamp((b - t) / fo));
export const pop = (t: number, a: number, d = 0.45) => (t < a ? 0 : outBack((t - a) / d));

// ---- beats (word starts on the VO clock)
export const T = {
  menipu: W("c00_hook", 2, "menipu"),
  sepatu: W("c00_hook", 5, "sepatu"),
  mistar: W("c00_hook", 9, "mistar"),
  kembali: W("c00_hook", 14, "kembali"),
  nike: W("c01_intro", 1, "Nike"),
  y2005: W("c01_intro", 3, "2005"),
  sejuta: W("c01_intro", 6, "sejuta"),
  youtube: W("c01_intro", 9, "YouTube"),
  ronaldinho: W("c01_intro", 11, "Ronaldinho"),
  tapi: W("c01_intro", 12, "Tapi"),
  porto: W("c01_intro", 18, "Porto"),
  brasil: W("c01_intro", 20, "Brasil"),
  y1980: W("c02", 3, "1980"),
  vila: W("c02", 6, "Vila"),
  ayah: W("c02", 8, "Ayahnya"),
  joao: W("c02", 9, "Jo"),
  galangan: W("c02", 11, "galangan"),
  gremio: W("c02", 16, "Gr"),
  rumah: W("c02", 19, "rumah"),
  januari: W("c02", 21, "Januari"),
  y1989: W("c02", 22, "1989"),
  meninggal: W("c02", 25, "meninggal"),
  delapan: W("c02", 33, "delapan"),
  setahun: W("c03", 0, "Setahun"),
  melarang: W("c03", 3, "melarang"),
  dua: W("c03", 11, "dua"),
  sentuhan: W("c03", 12, "sentuhan"),
  menangis: W("c03", 16, "menangis"),
  paham: W("c03", 20, "paham"),
  futsal: W("c04", 3, "futsal"),
  pantai: W("c04", 5, "sepak"),
  sempit: W("c04", 13, "ruang"),
  umur: W("c04", 15, "Umur"),
  tigabelas: W("c04", 16, "tiga"),
  mencetak: W("c04", 19, "mencetak"),
  skor: W("c04", 24, "23-0"),
  elastico: W("c05", 1, "elastico"),
  bukan: W("c05", 2, "Bukan"),
  sergio: W("c05", 8, "S"),
  rivelino: W("c05", 11, "Rivelino"),
  y1964: W("c05", 13, "1964"),
  piala: W("c05", 16, "Piala"),
  y1970: W("c05", 18, "1970"),
  meniru: W("c05", 20, "meniru"),
  rekaman: W("c05", 22, "rekaman"),
  dorong: W("c06", 2, "mendorong"),
  lalu: W("c06", 7, "lalu"),
  memutar: W("c06", 11, "memutar"),
  balik: W("c06", 13, "menariknya"),
  bek: W("c06", 15, "Bek"),
  nigeria: W("c06", 20, "Nigeria"),
  gaucho: W("c06", 25, "The"),
  p2005: W("c07_payoff", 1, "2005"),
  fifa: W("c07_payoff", 4, "Pemain"),
  poin960: W("c07_payoff", 9, "960"),
  real: W("c07_payoff", 13, "Real"),
  bernabeu: W("c07_payoff", 19, "Bernab"),
  iklanTadi: W("c07_payoff", 20, "Iklan"),
  efek: W("c07_payoff", 23, "efek"),
  triknya: W("c07_payoff", 26, "triknya"),
  audira: W("c07_payoff", 32, "Audira"),
};

/** Shot cuts (VO seconds), one lit hero per shot. Seven environments:
 *  E1 crossbar (hook, payoff) · E2 TV + Brazil map (tv, map) · E3 house + pool (house, dusk)
 *  E4 tactic board 2-touch (touch) · E5 beach futsal (beach) · E6 chalk history board (history, elastico, africa)
 *  E7 night stadium (stadium). */
export const CUTS = {
  hook: [0, 7.8],
  tv: [7.8, 13.75],
  map: [13.75, 17.75],
  house: [17.75, 30.6],
  dusk: [30.6, 37.05],
  touch: [37.05, 47.15],
  beach: [47.15, 55.95],
  history: [55.95, 69.95],
  elastico: [69.95, 77.35],
  africa: [77.35, 80.25],
  stadium: [80.25, 88.2],
  payoff: [88.2, 999],
} as const;
export type ShotId = keyof typeof CUTS;
export const SHOT_IDS = Object.keys(CUTS) as ShotId[];
export const shotAt = (t: number): ShotId => {
  let id: ShotId = "hook";
  SHOT_IDS.forEach((k) => { if (t >= CUTS[k][0]) id = k; });
  return id;
};

// ---- karaoke: one line, <= 24 characters, y 1300
const LINES: Word[][] = [];
for (const c of CLIPS) {
  let cur: Word[] = [];
  const len = (ws: Word[]) => ws.map((w) => w.w).join(" ").length;
  for (const w of c.words) {
    if (cur.length && len([...cur, w]) > 24) { LINES.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?,]$/.test(w.w) && len(cur) > 8) { LINES.push(cur); cur = []; }
  }
  if (cur.length) LINES.push(cur);
}
export const Karaoke: React.FC<{ t: number; y?: number }> = ({ t, y = 1300 }) => {
  let i = -1;
  LINES.forEach((l, j) => { if (t >= l[0].s - 0.05) i = j; });
  if (i < 0) return null;
  const line = LINES[i], end = line[line.length - 1].e + 0.35;
  if (t > end) return null;
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: y - 14, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: "0.42em", padding: "12px 30px 16px", borderRadius: 26, background: "rgba(7,11,16,0.86)", border: "2px solid rgba(244,246,238,0.3)", fontFamily: F_CAPTION, fontWeight: 800, fontSize: 62, lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {line.map((w, j) => {
          const on = t >= w.s - 0.03 && t < w.e + 0.02, past = t >= w.s - 0.03;
          return <span key={j} style={{ color: on ? C.lane : "#ffffff", opacity: past ? 1 : 0.75, transform: `scale(${on ? 1.05 : 1})`, textShadow: `0 3px 0 ${C.void}, 0 0 14px rgba(7,11,16,0.9)` }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};
