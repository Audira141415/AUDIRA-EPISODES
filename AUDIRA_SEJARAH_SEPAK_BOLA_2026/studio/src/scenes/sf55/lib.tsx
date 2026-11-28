// EP55 (sf55) shared kit: timeline, Y2KCHROME palette, easing, shot cuts and karaoke. Pure functions of t (seconds).
import React from "react";
import tl from "./timeline.json";
import { F_CAPTION } from "./fonts.ts";

export const TOTAL: number = tl.total;
export const OUTRO_AT = TOTAL - 3.8;

// Y2KCHROME, deep sky (aqua horizon -> royal blue -> violet top), periwinkle stage, navy ink.
export const C = {
  skyTop: "#3B1E94",
  skyHigh: "#2438C4",
  skyMid: "#2D7BEA",
  horizon: "#86ECF2",
  navy: "#0A1A4E",
  navyDeep: "#060F33",
  stage: "#8E97EA",
  chrome: "#F2F6FA",
  ink: "#06306E",
  accent: "#00A3FF",
  pink: "#FF8AD8",
  lime: "#B8FF6A",
  cyan: "#6AF5FF",
  red: "#E0141E",
};

type Word = { w: string; s: number; e: number };
const CLIPS = tl.clips as { id: string; words: Word[] }[];

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x); };
export const ease = (k: number) => { const x = clamp(k); return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2; };
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const outBack = (k: number) => { const x = clamp(k), c = 1.7; return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2); };
/** 0..1 window with fade in/out. */
export const win = (t: number, a: number, b: number, fi = 0.18, fo = 0.22) => Math.min(clamp((t - a) / fi), clamp((b - t) / fo));

/** Shot cuts (VO seconds), one main object per shot. */
export const CUTS = {
  hook: [0, 11.7],
  debut: [11.7, 21.85],
  benetton: [21.85, 33.55],
  ferrari: [33.55, 43.2],
  beruntun: [43.2, 47.9],
  puncak: [47.9, 59.2],
  angka: [59.2, 70.75],
  hamilton: [70.75, 86.7],
  payoff: [86.7, 999],
} as const;
export type ShotId = keyof typeof CUTS;
export const shotAt = (t: number): ShotId => {
  let id: ShotId = "hook";
  (Object.keys(CUTS) as ShotId[]).forEach((k) => { if (t >= CUTS[k][0]) id = k; });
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
      <div style={{ display: "flex", gap: "0.42em", padding: "12px 30px 16px", borderRadius: 26, background: "rgba(6,15,51,0.62)", border: "1.5px solid rgba(255,255,255,0.16)", fontFamily: F_CAPTION, fontWeight: 800, fontSize: 62, lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {line.map((w, j) => {
          const on = t >= w.s - 0.03 && t < w.e + 0.02, past = t >= w.s - 0.03;
          return <span key={j} style={{ color: on ? C.lime : "#ffffff", opacity: past ? 1 : 0.75, transform: `scale(${on ? 1.05 : 1})`, textShadow: `0 3px 0 ${C.navyDeep}, 0 0 14px rgba(6,15,51,0.9)` }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};
