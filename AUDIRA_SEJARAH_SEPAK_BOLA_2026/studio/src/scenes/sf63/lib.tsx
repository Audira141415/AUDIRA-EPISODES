// EP63 (sf63) shared kit: timeline, HISTORYMAP palette, easing, shot cuts and karaoke. Pure functions of t (seconds).
import React from "react";
import tl from "./timeline.json";
import { F_CAPTION } from "./fonts.ts";

export const TOTAL: number = tl.total;
export const OUTRO_AT = TOTAL - 3.8;

// HISTORYMAP (ART_DIRECTION): bone paper, ink brown, gold timeline, merah putih accent, night blue.
export const C = {
  bone: "#F2EBDD",
  paper: "#E9DDC4",
  land: "#D9C49A",
  ink: "#2A1E14",
  inkSoft: "#5A4630",
  gold: "#C9A227",
  goldHi: "#E8C766",
  red: "#C8102E",
  night: "#0E1A2B",
  nightDeep: "#070E18",
  ocean: "#121822",
  white: "#FFFFFF",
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

/** Shot cuts (VO seconds, snapped to VO silences). Ten shots, eight story beats (S1..S8). */
export const CUTS = {
  hook: [0, 4.742], // S1
  reims: [4.742, 17.974], // S2
  t1958: [17.974, 29.101], // S3
  luka: [29.101, 44.823], // S4 (3D)
  angin: [44.823, 56.844], // S5 (3D)
  jeddah: [56.844, 65.9], // S6 map
  fog: [65.9, 67.982], // S6 goal in fog (3D)
  pola: [67.982, 78.45], // S7 timeline
  desk: [78.45, 83.553], // S7 empty desk (3D)
  pintu: [83.553, 999], // S8 (3D)
} as const;
export type ShotId = keyof typeof CUTS;
export const shotAt = (t: number): ShotId => {
  let id: ShotId = "hook";
  (Object.keys(CUTS) as ShotId[]).forEach((k) => { if (t >= CUTS[k][0]) id = k; });
  return id;
};
export const IS3D: Record<ShotId, boolean> = { hook: false, reims: false, t1958: false, luka: true, angin: true, jeddah: false, fog: true, pola: false, desk: true, pintu: true };

// ---- karaoke: one line, <= 24 characters, y 1300; cut at punctuation, never one orphan word
const LINES: Word[][] = [];
for (const c of CLIPS) {
  let cur: Word[] = [];
  const len = (ws: Word[]) => ws.map((w) => w.w).join(" ").length;
  const lines: Word[][] = [];
  for (const w of c.words) {
    if (cur.length && len([...cur, w]) > 24) { lines.push(cur); cur = []; }
    cur.push(w);
    if (/[.!?,:]$/.test(w.w) && len(cur) > 8) { lines.push(cur); cur = []; }
  }
  if (cur.length) lines.push(cur);
  // orphan guard: a one-word line borrows the last word of the line before it
  for (let i = 1; i < lines.length; i++) {
    if (lines[i].length === 1 && lines[i - 1].length > 2 && !/[.!?]$/.test(lines[i - 1][lines[i - 1].length - 1].w)) lines[i].unshift(lines[i - 1].pop()!);
  }
  // weak-end guard: a line never ends on a preposition or conjunction; carry it to the next line
  for (let i = 0; i < lines.length - 1; i++) {
    const l = lines[i];
    if (l.length > 2 && /^(di|dari|ke|dan|yang)$/i.test(l[l.length - 1].w) && len([l[l.length - 1], ...lines[i + 1]]) <= 26) lines[i + 1].unshift(l.pop()!);
  }
  LINES.push(...lines);
}
export const Karaoke: React.FC<{ t: number; y?: number }> = ({ t, y = 1300 }) => {
  let i = -1;
  LINES.forEach((l, j) => { if (t >= l[0].s - 0.05) i = j; });
  if (i < 0) return null;
  const line = LINES[i], end = line[line.length - 1].e + 0.35;
  if (t > end) return null;
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: y - 14, display: "flex", justifyContent: "center" }}>
      <div style={{ display: "flex", gap: "0.42em", padding: "12px 30px 16px", borderRadius: 22, background: "rgba(14,26,43,0.72)", border: `2px solid rgba(201,162,39,0.55)`, fontFamily: F_CAPTION, fontWeight: 800, fontSize: 60, lineHeight: 1.2, whiteSpace: "nowrap" }}>
        {line.map((w, j) => {
          const on = t >= w.s - 0.03 && t < w.e + 0.02, past = t >= w.s - 0.03;
          return <span key={j} style={{ color: on ? C.goldHi : C.bone, opacity: past ? 1 : 0.72, transform: `scale(${on ? 1.05 : 1})`, textShadow: `0 3px 0 ${C.nightDeep}, 0 0 14px rgba(7,14,24,0.9)` }}>{w.w}</span>;
        })}
      </div>
    </div>
  );
};
