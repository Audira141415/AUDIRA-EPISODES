// BEDAH 2D layer, laid out on a 1080 × 1920 frame and scaled to the render size.
//   <Captions>  the voice-over, a short phrase at a time; words light up as they are spoken (layout never jumps)
//   <Pin>       a term pinned to a thing in the scene: dot on the object, leader line, label
//   <Stroke>    white marker line drawn on over time (straight, polyline, dashed, with an arrow head)
// Points for Pin / Stroke come from `project()` so the marks stick to the 3D scene while the camera drifts.

import React from "react";
import { F_CAPTION } from "./fonts.ts";

const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const lin = (s: number, a: number, b: number) => c01((s - a) / (b - a));
const out3 = (x: number) => 1 - Math.pow(1 - c01(x), 3);
const SHADOW = "0 2px 10px rgba(0,0,0,0.5), 0 1px 3px rgba(0,0,0,0.65)";

/** Layout size of the 2D layer: 1080 × 1920 (portrait) or 1920 × 1080 (landscape), scaled to the render size. */
export const LayoutCtx = React.createContext({ w: 1080, h: 1920 });
export const Frame: React.FC<{ scale: number; w?: number; h?: number; children: React.ReactNode }> = ({ scale, w = 1080, h = 1920, children }) => (
  <LayoutCtx.Provider value={{ w, h }}>
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transform: `scale(${scale})`, transformOrigin: "0 0", pointerEvents: "none" }}>{children}</div>
  </LayoutCtx.Provider>
);

// ------------------------------------------------------------------ captions
export type Word = { w: string; t: number };
export type Line = { text: string; t0: number; t1: number };

/** Evenly paced words for a line (until real VO word timings replace them). */
export const pace = (text: string, t0: number, t1: number): Word[] => {
  const raw = text.split(/\s+/).filter(Boolean);
  const weights = raw.map((w) => 0.55 + w.replace(/[,.?!]/g, "").length * 0.085 + (/[,.?!]$/.test(w) ? 0.5 : 0));
  const tot = weights.reduce((a, b) => a + b, 0);
  let acc = 0;
  return raw.map((w, i) => {
    const t = t0 + ((t1 - t0) * acc) / tot;
    acc += weights[i];
    return { w, t };
  });
};

/** Split words into phrases of ≤ `max` words and ≤ `maxChars` characters, breaking after punctuation. */
export const chunk = (words: Word[], max = 3, maxChars = 21): Word[][] => {
  const chunks: Word[][] = [];
  let cur: Word[] = [];
  const chars = (c: Word[]) => c.reduce((n, w) => n + w.w.length + 1, -1);
  for (const w of words) {
    if (cur.length && (cur.length >= max || chars(cur) + 1 + w.w.length > maxChars)) { chunks.push(cur); cur = []; }
    cur.push(w);
    if (/[,.?!]$/.test(w.w)) { chunks.push(cur); cur = []; }
  }
  if (cur.length) chunks.push(cur);
  // avoid a lone orphan word when it still fits on the previous phrase
  for (let i = chunks.length - 1; i > 0; i--) {
    const prev = chunks[i - 1];
    if (chunks[i].length === 1 && !/[,.?!]$/.test(prev[prev.length - 1].w) && chars(prev) + 1 + chunks[i][0].w.length <= maxChars + 3) { prev.push(...chunks[i]); chunks.splice(i, 1); }
  }
  return chunks;
};

/** `ends[i]` = when phrase i must be gone (end of its sentence): a caption never hangs over the next shot. */
export const Captions: React.FC<{ s: number; chunks: Word[][]; ends?: number[]; y?: number; hold?: number }> = ({ s, chunks, ends, y, hold = 0.9 }) => {
  const L = React.useContext(LayoutCtx);
  const top = y ?? (L.w > L.h ? Math.round(L.h * 0.8) : 1196);
  let ci = -1;
  for (let i = 0; i < chunks.length; i++) if (s >= chunks[i][0].t - 0.02) ci = i;
  if (ci < 0) return null;
  const ch = chunks[ci];
  const last = ch[ch.length - 1].t;
  const end = ends?.[ci] ?? last + hold;
  if (s > end) return null;
  return (
    <div style={{ position: "absolute", left: 40, right: 40, top: top, textAlign: "center", fontFamily: F_CAPTION, fontWeight: 700, fontSize: 56, lineHeight: 1.2, letterSpacing: -0.4, color: "#fff", textShadow: SHADOW, whiteSpace: "nowrap", opacity: 1 - lin(s, end - 0.12, end) }}>
      {ch.map((w, i) => (
        <span key={i} style={{ opacity: lin(s, w.t - 0.03, w.t + 0.07) }}>{w.w.replace(/[,.]$/, "")}{i < ch.length - 1 ? " " : ""}</span>
      ))}
    </div>
  );
};

// ------------------------------------------------------------------ pin label
/** `at` = projected anchor (0..1, y down). The label sits `dx, dy` px away at the end of a thin leader. */
export const Pin: React.FC<{ s: number; t0: number; t1: number; at: { x: number; y: number }; text: string; dx?: number; dy?: number; band?: [number, number] }> = ({ s, t0, t1, at, text, dx = 90, dy = -150, band }) => {
  const L = React.useContext(LayoutCtx);
  if (s < t0 || s > t1) return null;
  const e = out3(lin(s, t0, t0 + 0.45)), o = Math.min(lin(s, t0, t0 + 0.2), 1 - lin(s, t1 - 0.25, t1));
  const x = at.x * L.w, y = at.y * L.h;
  // keep the label inside the frame: flip it to the other side of the anchor when it would run off the edge
  const wText = text.length * 24 + 90;
  let ddx = dx;
  if (dx >= 0 && x + dx + wText > L.w - 30) ddx = -Math.max(40, Math.abs(dx));
  else if (dx < 0 && x + dx - wText < 30) ddx = Math.max(40, Math.abs(dx));
  let ddy = dy;
  if (y + dy < 110) ddy = Math.abs(dy);
  else if (y + dy > L.h - 70) ddy = -Math.abs(dy);
  // EP18: labels live in the free band between the data cards (top) and the subtitle (bottom)
  if (band) ddy = Math.min(band[1], Math.max(band[0], y + ddy)) - y;
  const lx = x + ddx * e, ly = y + ddy * e;
  const right = ddx >= 0;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      <svg width={L.w} height={L.h} style={{ position: "absolute", inset: 0, overflow: "visible", filter: "drop-shadow(0 1px 3px rgba(0,0,0,0.5))" }}>
        <line x1={x} y1={y} x2={lx} y2={ly} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
        <circle cx={x} cy={y} r={8 * e} fill="#fff" />
        <line x1={lx} y1={ly} x2={lx + (right ? 1 : -1) * 26 * e} y2={ly} stroke="#fff" strokeWidth={3} strokeLinecap="round" />
      </svg>
      <div style={{ position: "absolute", left: right ? lx + 38 : undefined, right: right ? undefined : L.w - lx + 38, top: ly - 34, fontFamily: F_CAPTION, fontWeight: 800, fontSize: 40, lineHeight: "52px", letterSpacing: -0.2, color: "#fff", background: "rgba(12,18,26,0.88)", padding: "8px 18px", borderRadius: 12, borderLeft: right ? "6px solid #FFB23E" : undefined, borderRight: right ? undefined : "6px solid #FFB23E", whiteSpace: "nowrap", opacity: lin(s, t0 + 0.25, t0 + 0.5), transform: `translateX(${(right ? -1 : 1) * (1 - out3(lin(s, t0 + 0.2, t0 + 0.6))) * 14}px)` }}>{text}</div>
    </div>
  );
};

// ------------------------------------------------------------------ marker strokes
export type P2 = { x: number; y: number };
/** White marker polyline through projected points, drawn on over [t0, t0 + dur], fading out at t1. */
export const Stroke: React.FC<{ s: number; t0: number; t1: number; pts: P2[]; dur?: number; width?: number; dash?: string; arrow?: boolean; close?: boolean; color?: string }> = ({ s, t0, t1, pts, dur = 0.5, width = 7, dash, arrow, close, color = "#fff" }) => {
  const LY = React.useContext(LayoutCtx);
  if (s < t0 || s > t1 || pts.length < 2) return null;
  const P = pts.map((p) => [p.x * LY.w, p.y * LY.h] as const);
  if (close) P.push(P[0]);
  let L = 0;
  const segs = P.slice(1).map((p, i) => { const l = Math.hypot(p[0] - P[i][0], p[1] - P[i][1]); L += l; return l; });
  const e = out3(lin(s, t0, t0 + dur)), o = 1 - lin(s, t1 - 0.25, t1);
  // partial path up to e·L
  let left = e * L;
  const d: string[] = [`M${P[0][0].toFixed(1)} ${P[0][1].toFixed(1)}`];
  let tip = P[0], dirx = 1, diry = 0;
  for (let i = 0; i < segs.length && left > 0; i++) {
    const k = Math.min(1, left / Math.max(segs[i], 1e-3));
    const x = P[i][0] + (P[i + 1][0] - P[i][0]) * k, y = P[i][1] + (P[i + 1][1] - P[i][1]) * k;
    d.push(`L${x.toFixed(1)} ${y.toFixed(1)}`);
    tip = [x, y];
    dirx = (P[i + 1][0] - P[i][0]) / Math.max(segs[i], 1e-3);
    diry = (P[i + 1][1] - P[i][1]) / Math.max(segs[i], 1e-3);
    left -= segs[i];
  }
  const ah = width * 3.4;
  return (
    <svg width={LY.w} height={LY.h} style={{ position: "absolute", inset: 0, overflow: "visible", opacity: o, filter: "drop-shadow(0 1px 4px rgba(0,0,0,0.45))" }}>
      <path d={d.join(" ")} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" strokeDasharray={dash} />
      {arrow && e > 0.08 ? (
        <path d={`M${tip[0] - dirx * ah - diry * ah * 0.62} ${tip[1] - diry * ah + dirx * ah * 0.62} L${tip[0]} ${tip[1]} L${tip[0] - dirx * ah + diry * ah * 0.62} ${tip[1] - diry * ah - dirx * ah * 0.62}`} fill="none" stroke={color} strokeWidth={width} strokeLinecap="round" strokeLinejoin="round" />
      ) : null}
    </svg>
  );
};

// ------------------------------------------------------------------ free tag (a short word or number at a point)
export const Tag: React.FC<{ s: number; t0: number; t1: number; at: P2; text: string; size?: number; dx?: number; dy?: number }> = ({ s, t0, t1, at, text, size = 46, dx = 0, dy = 0 }) => {
  const L = React.useContext(LayoutCtx);
  if (s < t0 || s > t1) return null;
  const o = Math.min(lin(s, t0, t0 + 0.25), 1 - lin(s, t1 - 0.25, t1));
  const rise = (1 - out3(lin(s, t0, t0 + 0.4))) * 12;
  return (
    <div style={{ position: "absolute", left: at.x * L.w + dx, top: at.y * L.h + dy + rise, transform: "translate(-50%, -50%)", fontFamily: F_CAPTION, fontWeight: 800, fontSize: size, letterSpacing: -0.3, color: "#fff", textShadow: SHADOW, whiteSpace: "nowrap", opacity: o }}>{text}</div>
  );
};
