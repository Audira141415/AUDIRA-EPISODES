// EP52 (sf52) CHRONICLE 2D kit, copied from sf47 (FILMNOIR gold fakta-olahraga-EP13 lib) with a warm archive palette. Everything is a pure function of t (seconds).
import React from "react";
import { random, Img, AbsoluteFill } from "remotion";
import tl from "./timeline.json";
import plaster from "./tex/plaster.jpg";
import brick from "./tex/brick.jpg";
import wood from "./tex/wood.jpg";
import paper from "./tex/paper.jpg";
import cloth from "./tex/cloth.jpg";
import brushed from "./tex/brushed.jpg";
import floor from "./tex/floor.jpg";
import smoke from "./tex/smoke.png";
import grain from "./tex/grain.jpg";
import crowd from "./tex/crowd.jpg";
import { F_CAPTION, F_LABEL, F_STAMP } from "./fonts.ts";

export { F_CAPTION, F_LABEL, F_STAMP };
export const TEX = { plaster, brick, wood, paper, cloth, brushed, floor, smoke, grain, crowd };
export const C = { ink: "#07080a", wall: "#23272e", steel: "#aab4c0", cloth: "#d9d6cd", key: "#ffe3a0", rim: "#a3bfdb", red: "#ff2b3a", bone: "#f1ece0", candle: "#ffc35c", gold: "#f2c14e", silver: "#d9dee5", bronze: "#cd8148", paper: "#ebe1c8", ina: "#e3242f", amber: "#ffb45c", teal: "#7fd3e6" };
export type V = [number, number];
export const TOTAL: number = tl.total;
export const OUTRO_AT = TOTAL - 3.8;

// ---- timing
type Word = { w: string; s: number; e: number };
const CLIPS = tl.clips as { id: string; words: Word[] }[];
const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9-]/g, "");
/** Start (s) of the nth word in section `id` starting with `prefix` (throws on drift). */
export const W = (id: string, prefix: string, nth = 0) => {
  const ws = CLIPS.find((c) => c.id === id)!.words.filter((w) => norm(w.w).startsWith(prefix));
  if (!ws[nth]) throw new Error(`timing drift: ${id} "${prefix}"#${nth}`);
  return ws[nth].s;
};
export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, k: number) => a + (b - a) * k;
export const smooth = (k: number) => { const x = clamp(k); return x * x * (3 - 2 * x); };
export const seg = (t: number, a: number, b: number) => smooth((t - a) / (b - a));
export const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
export const win = (t: number, a: number, b: number, fi = 0.2, fo = 0.2) => Math.min(seg(t, a, a + fi), 1 - seg(t, b - fo, b));
export const pop = (t: number, a: number) => { const k = clamp((t - a) / 0.26); return k <= 0 ? 0 : k < 0.6 ? (k / 0.6) * 1.08 : 1.08 - ((k - 0.6) / 0.4) * 0.08; };

// ---- camera: linear pan/zoom per shot (no ease-out at the ends, G13); parallax per layer depth d (0 far .. 1 subject .. >1 near)
export type CamKey = { x: number; y: number; z: number; r?: number };
const CamCtx = React.createContext<CamKey>({ x: 0, y: 0, z: 1, r: 0 });
export const Shot: React.FC<{ t: number; a: number; b: number; from: CamKey; to: CamKey; shakeAt?: number; children: React.ReactNode }> = ({ t, a, b, from, to, shakeAt, children }) => {
  if (t < a || t >= b) return null;
  const k = (t - a) / (b - a);
  const sh = shakeAt !== undefined && t >= shakeAt ? Math.exp(-(t - shakeAt) * 9) * 16 : 0;
  const cam = {
    x: lerp(from.x, to.x, k) + Math.sin(t * 0.9) * 6 + sh * Math.sin(t * 71),
    y: lerp(from.y, to.y, k) + Math.cos(t * 0.7) * 5 + sh * Math.cos(t * 83),
    z: lerp(from.z, to.z, k),
    r: lerp(from.r ?? 0, to.r ?? 0, k),
  };
  return <CamCtx.Provider value={cam}><AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>{children}</AbsoluteFill></CamCtx.Provider>;
};
/** Parallax layer. Camera x/y in px: positive x moves the view right (content goes left). */
export const Layer: React.FC<{ d: number; blur?: number; o?: number; blend?: React.CSSProperties["mixBlendMode"]; children: React.ReactNode }> = ({ d, blur = 0, o = 1, blend, children }) => {
  const c = React.useContext(CamCtx);
  return (
    <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, opacity: o, mixBlendMode: blend, filter: blur ? `blur(${blur}px)` : undefined, transformOrigin: "540px 860px", transform: `translate(${-c.x * d}px, ${-c.y * d}px) scale(${1 + (c.z - 1) * (0.35 + 0.65 * d)}) rotate(${(c.r ?? 0) * (0.5 + d / 2)}deg)` }}>
      {children}
    </div>
  );
};
export const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible", ...style }}>{children}</svg>
);
/** Textured plane with a base tint and a light pool. size = texture px; light = css gradient multiplied on top. */
export const Plane: React.FC<{ tex: string; x?: number; y?: number; w?: number; h?: number; tint?: string; size?: number; light?: string; k?: number; style?: React.CSSProperties }> = ({ tex, x = -500, y = -400, w = 2080, h = 2720, tint = C.wall, size = 1100, light, k = 1, style }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: tint, isolation: "isolate", overflow: "hidden", ...style }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${tex})`, backgroundSize: `${size}px auto`, mixBlendMode: "overlay", opacity: k }} />
    {light && <div style={{ position: "absolute", inset: 0, background: light, mixBlendMode: "multiply" }} />}
  </div>
);
/** Volumetric beam from (x,y): width w0 to w1 over length len, rotated deg (0 = straight down). */
export const Beam: React.FC<{ x: number; y: number; len: number; w0?: number; w1: number; deg?: number; o?: number; color?: string; blur?: number }> = ({ x, y, len, w0 = 40, w1, deg = 0, o = 0.4, color = C.key, blur = 14 }) => {
  const id = `bm${x}${y}${w1}${deg}`.replace(/[^a-z0-9]/gi, "");
  return (
    <Svg style={{ mixBlendMode: "screen", filter: `blur(${blur}px)`, opacity: o }}>
      <defs><linearGradient id={id} x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor={color} stopOpacity="0.95" /><stop offset="0.5" stopColor={color} stopOpacity="0.42" /><stop offset="1" stopColor={color} stopOpacity="0" /></linearGradient></defs>
      <path transform={`translate(${x} ${y}) rotate(${deg})`} d={`M${-w0 / 2} 0 L${w0 / 2} 0 L${w1 / 2} ${len} L${-w1 / 2} ${len} Z`} fill={`url(#${id})`} />
    </Svg>
  );
};
export const Glow: React.FC<{ x: number; y: number; r: number; color?: string; o?: number; ry?: number }> = ({ x, y, r, color = C.key, o = 0.5, ry }) => (
  <div style={{ position: "absolute", left: x - r, top: y - (ry ?? r), width: 2 * r, height: 2 * (ry ?? r), opacity: o, mixBlendMode: "screen", background: `radial-gradient(closest-side, ${color}, transparent)` }} />
);
export const Smoke: React.FC<{ t: number; x: number; y: number; w: number; o?: number; v?: number }> = ({ t, x, y, w, o = 0.25, v = 18 }) => (
  <Img src={smoke} style={{ position: "absolute", left: x + t * v, top: y, width: w, opacity: o, mixBlendMode: "screen" }} />
);
export const Dust: React.FC<{ t: number; n?: number; seed: string; o?: number; box?: [number, number, number, number] }> = ({ t, n = 46, seed, o = 0.6, box = [-60, 100, 1200, 1500] }) => (
  <Svg style={{ mixBlendMode: "screen", opacity: o }}>
    {Array.from({ length: n }, (_, i) => {
      const r = (k: number) => random(`${seed}-${i}-${k}`);
      const x = box[0] + ((r(0) * box[2] + t * (14 + r(1) * 34)) % box[2]);
      const y = box[1] + ((r(2) * box[3] + t * (-6 + r(3) * 26) + box[3]) % box[3]);
      return <circle key={i} cx={x} cy={y} r={1.2 + r(4) ** 3 * 5} fill={C.bone} opacity={(0.18 + r(5) * 0.5) * (0.6 + 0.4 * Math.sin(t * (1 + r(6) * 2) + r(7) * 6))} />;
    })}
  </Svg>
);
/** Film finish on top of the picture, under the HUD. */
export const Finish: React.FC<{ frame: number }> = ({ frame }) => (
  <>
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 84% 78% at 50% 46%, transparent 56%, rgba(2,3,5,0.62) 100%)" }} />
    <AbsoluteFill style={{ background: "linear-gradient(180deg, rgba(4,5,7,0.62) 0%, transparent 16%, transparent 66%, rgba(4,5,7,0.5) 92%)" }} />
    <AbsoluteFill style={{ backgroundImage: `url(${grain})`, backgroundPosition: `${Math.floor(random(`gx${Math.floor(frame / 2)}`) * 512)}px ${Math.floor(random(`gy${Math.floor(frame / 2)}`) * 512)}px`, mixBlendMode: "overlay", opacity: 0.16 }} />
  </>
);

// ---- HUD (y from 280, secondary text >= 40 px)
export const Title: React.FC<{ t: number; a: number; b: number; text: string; y?: number; size?: number; color?: string; kicker?: string }> = ({ t, a, b, text, y = 290, size = 132, color = C.bone, kicker }) => {
  const v = win(t, a, b, 0.12, 0.22);
  if (v <= 0) return null;
  const k = 1 - Math.pow(1 - clamp((t - a) / 0.22), 3);
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: y, textAlign: "center", opacity: v }}>
      {kicker && <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 48, letterSpacing: 8, color: C.bone, textShadow: "0 2px 16px #000" }}>{kicker}</div>}
      <div style={{ fontFamily: F_STAMP, fontSize: size, lineHeight: 1.04, letterSpacing: 2, color, textShadow: "0 8px 34px rgba(0,0,0,0.8)", transform: `scale(${1.28 - 0.28 * k})` }}>{text}</div>
    </div>
  );
};
/** Ink stamp in a box (verdicts). */
export const Stamp: React.FC<{ t: number; a: number; b: number; text: string; y: number; color?: string; size?: number }> = ({ t, a, b, text, y, color = C.red, size = 118 }) => {
  const v = win(t, a, b, 0.06, 0.22);
  if (v <= 0) return null;
  const k = clamp((t - a) / 0.16);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: v }}>
      <span style={{ display: "inline-block", fontFamily: F_STAMP, fontSize: size, lineHeight: 1, letterSpacing: 4, color, border: `9px solid ${color}`, padding: "18px 34px 14px", background: "rgba(7,8,10,0.62)", transform: `scale(${1.7 - 0.7 * (1 - Math.pow(1 - k, 3))})` }}>{text}</span>
    </div>
  );
};
export const Tag: React.FC<{ t: number; a: number; b: number; text: string; x?: number; y: number; align?: "left" | "center"; size?: number; line?: V }> = ({ t, a, b, text, x = 540, y, align = "center", size = 56, line }) => {
  const v = win(t, a, b, 0.15, 0.2);
  if (v <= 0) return null;
  return (
    <>
      {line && <Svg style={{ opacity: v }}><line x1={x} y1={y + size} x2={lerp(x, line[0], seg(t, a, a + 0.35))} y2={lerp(y + size, line[1], seg(t, a, a + 0.35))} stroke={C.bone} strokeWidth={4} /><circle cx={line[0]} cy={line[1]} r={10 * seg(t, a + 0.3, a + 0.45)} fill="none" stroke={C.bone} strokeWidth={4} /></Svg>}
      <div style={{ position: "absolute", left: align === "center" ? x - 480 : x, width: 960, top: y, textAlign: align, opacity: v }}>
        <span style={{ display: "inline-block", fontFamily: F_LABEL, fontWeight: 800, fontSize: size, letterSpacing: 3, color: C.ink, background: C.bone, padding: "6px 26px 4px", transform: `scale(${pop(t, a)})`, boxShadow: "0 10px 34px rgba(0,0,0,0.6)" }}>{text}</span>
      </div>
    </>
  );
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
    <div style={{ position: "absolute", left: 30, right: 30, top: y, display: "flex", justifyContent: "center", gap: "0.42em", fontFamily: F_CAPTION, fontWeight: 800, fontSize: 62, lineHeight: 1.2, whiteSpace: "nowrap" }}>
      {line.map((w, j) => {
        const on = t >= w.s - 0.03 && t < w.e + 0.02, past = t >= w.s - 0.03;
        return <span key={j} style={{ color: on ? "#ffffff" : C.bone, opacity: past ? 1 : 0.72, transform: `scale(${on ? 1.04 : 1})`, textShadow: "0 3px 4px #000, 0 0 22px rgba(0,0,0,0.95), 0 0 46px rgba(0,0,0,0.8)" }}>{w.w}</span>;
      })}
    </div>
  );
};
