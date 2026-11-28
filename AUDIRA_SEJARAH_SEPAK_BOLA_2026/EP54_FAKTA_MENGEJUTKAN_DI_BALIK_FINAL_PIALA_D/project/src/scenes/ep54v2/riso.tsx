// EP54 v2 (RISOFORGE, 2D): risograph zine kit drawn in code. Layout px are 1080x1920 (the stage scales
// them). Spot inks overprint with multiply; grain + halftone keep big areas from reading as flat plastic.
// Figures are faceless silhouettes built from joint angles, so every beat can act out the narration.
import React from "react";
import { FONT } from "../../core/type/fonts.ts";
import { clamp01, easeOutBack, easeOutCubic } from "../ep54/timing.ts";

export const PAPER = "#F6F0E2";
export const BLUE = "#0078BF";
export const BLUE_D = "#005A91";
export const PINK = "#FF48B0";
export const PINK_D = "#D62E8E";
export const YELLOW = "#FFE800";
export const INK = "#1B1A33";
export const GOLD = "#E8A317";
export const GRASS = "#2F8A57";
export const GRASS_D = "#236E45";

const D = Math.PI / 180;
const dir = (a: number): [number, number] => [Math.sin(a * D), Math.cos(a * D)];
const add = (p: [number, number], v: [number, number], k: number): [number, number] => [p[0] + v[0] * k, p[1] + v[1] * k];

export type Pose = { lean: number; aL: [number, number]; aR: [number, number]; lL: [number, number]; lR: [number, number]; head?: number };
// angles from straight down, + = forward (towards the figure's facing side); second value bends the lower segment
export const POSES = {
  stand: { lean: 2, aL: [-8, 10], aR: [10, 12], lL: [-5, 0], lR: [5, 0] },
  sad: { lean: 18, aL: [-4, 4], aR: [6, 6], lL: [-4, 0], lR: [4, 0], head: 30 },
  runA: { lean: 14, aL: [45, 70], aR: [-40, 60], lL: [-30, 50], lR: [45, -70] },
  runB: { lean: 14, aL: [-40, 60], aR: [45, 70], lL: [45, -70], lR: [-30, 50] },
  windup: { lean: 6, aL: [-50, 30], aR: [40, 40], lL: [-8, 4], lR: [-45, 70] },
  kick: { lean: -8, aL: [70, 20], aR: [-60, 20], lL: [-12, 6], lR: [80, -6] },
  volley: { lean: -40, aL: [120, 10], aR: [-110, 20], lL: [-10, 60], lR: [118, -4] },
  jump: { lean: -4, aL: [160, 10], aR: [-160, -10], lL: [-20, 60], lR: [30, 50] },
  arms: { lean: 0, aL: [165, 5], aR: [-165, -5], lL: [-6, 0], lR: [6, 0] },
  hand: { lean: 4, aL: [-10, 10], aR: [128, 20], lL: [-10, 4], lR: [12, 0] },
  dive: { lean: 0, aL: [170, 0], aR: [-175, 0], lL: [-8, 10], lR: [10, 6] },
  keeper: { lean: 8, aL: [60, -40], aR: [-60, 40], lL: [-18, 16], lR: [18, -16] },
  slide: { lean: -30, aL: [150, 10], aR: [-150, -10], lL: [60, -100], lR: [95, -10] },
} satisfies Record<string, Pose>;

export const mixPose = (a: Pose, b: Pose, k: number): Pose => {
  const m = (x: number, y: number) => x + (y - x) * k;
  const m2 = (x: [number, number], y: [number, number]): [number, number] => [m(x[0], y[0]), m(x[1], y[1])];
  return { lean: m(a.lean, b.lean), aL: m2(a.aL, b.aL), aR: m2(a.aR, b.aR), lL: m2(a.lL, b.lL), lR: m2(a.lR, b.lR), head: m(a.head ?? 0, b.head ?? 0) };
};
export const runPose = (t: number, hz = 2.4) => mixPose(POSES.runA, POSES.runB, 0.5 + 0.5 * Math.sin(t * hz * Math.PI * 2));

type FigProps = { x: number; y: number; h: number; ink: string; shade?: string; pose: Pose; face?: 1 | -1; rot?: number; lift?: number; num?: string; stripes?: boolean; reg?: string };
// (x, y) is the ground point under the figure; h is the standing height in px
export const Figure: React.FC<FigProps> = ({ x, y, h, ink, shade, pose, face = 1, rot = 0, lift = 0, num, stripes, reg = YELLOW }) => {
  const s = h / 100;
  const hip: [number, number] = [0, 0];
  const up = 180 - pose.lean;
  const neck = add(hip, dir(up), 30);
  const sh = add(hip, dir(up), 27);
  const head = add(neck, dir(up - (pose.head ?? 0)), 12);
  const limb = (o: [number, number], a: [number, number], l1: number, l2: number) => {
    const j = add(o, dir(a[0]), l1);
    const e = add(j, dir(a[0] + a[1]), l2);
    return `M${o[0]},${o[1]} L${j[0]},${j[1]} L${e[0]},${e[1]}`;
  };
  const back = shade ?? ink;
  const body = (c: string, cb: string, extra: boolean, o = 0) => (
    <g strokeLinecap="round" strokeLinejoin="round" fill="none">
      <path d={limb(sh, pose.aL, 17, 16)} stroke={cb} strokeWidth={9 + o} />
      <path d={limb(hip, pose.lL, 25, 25)} stroke={cb} strokeWidth={11 + o} />
      <path d={`M${hip[0]},${hip[1]} L${sh[0]},${sh[1]}`} stroke={c} strokeWidth={19 + o} />
      <path d={limb(hip, pose.lR, 25, 25)} stroke={c} strokeWidth={11 + o} />
      <path d={limb(sh, pose.aR, 17, 16)} stroke={c} strokeWidth={9 + o} />
      <circle cx={head[0]} cy={head[1]} r={10 + o / 2} fill={c} />
      {extra && stripes ? (
        <g stroke={PAPER} strokeWidth={2.6} opacity={0.9}>
          {[-4.5, 0, 4.5].map((dx) => {
            const a = add(hip, [Math.cos(pose.lean * D), Math.sin(pose.lean * D)], dx);
            const b = add(a, dir(up), 25);
            return <path key={dx} d={`M${a[0]},${a[1] - 2} L${b[0]},${b[1]}`} />;
          })}
        </g>
      ) : null}
      {extra && num && false ? (
        <text x={(hip[0] + sh[0]) / 2} y={(hip[1] + sh[1]) / 2 + 4} fontSize={11} fontFamily={FONT} fontWeight={600} fill={stripes ? INK : PAPER} textAnchor="middle" transform={`rotate(${-pose.lean} ${(hip[0] + sh[0]) / 2} ${(hip[1] + sh[1]) / 2})`}>{num}</text>
      ) : null}
    </g>
  );
  return (
    <g>
      <ellipse cx={x + h * 0.03} cy={y + 8} rx={h * 0.27} ry={h * 0.05} fill={PINK} opacity={0.55 / (1 + lift / 80)} style={{ mixBlendMode: "multiply" }} />
      <ellipse cx={x} cy={y + 4} rx={h * 0.22} ry={h * 0.04} fill={INK} opacity={0.6 / (1 + lift / 80)} />
      <g transform={`translate(${x} ${y - 49 * s - lift}) rotate(${rot}) scale(${s * face} ${s})`}>
        <g transform="translate(3 2.2)" opacity={0.75} style={{ mixBlendMode: "multiply" }}>{body(reg, reg, false)}</g>
        {body(PAPER, PAPER, false, 11)}
        {body(INK, INK, false, 5)}
        {body(ink, back, true)}
      </g>
    </g>
  );
};

export const Ball: React.FC<{ x: number; y: number; r: number; spin?: number; gold?: boolean }> = ({ x, y, r, spin = 0, gold }) => (
  <g transform={`translate(${x} ${y}) rotate(${spin})`}>
    <circle r={r} fill={gold ? GOLD : "#FFFDF5"} stroke={INK} strokeWidth={r * 0.13} />
    <polygon points={[0, 1, 2, 3, 4].map((i) => `${Math.sin(i * 72 * D) * r * 0.4},${-Math.cos(i * 72 * D) * r * 0.4}`).join(" ")} fill={INK} />
    {[0, 1, 2, 3, 4].map((i) => (
      <path key={i} d={`M${Math.sin(i * 72 * D) * r * 0.4},${-Math.cos(i * 72 * D) * r * 0.4} L${Math.sin(i * 72 * D) * r * 0.92},${-Math.cos(i * 72 * D) * r * 0.92}`} stroke={INK} strokeWidth={r * 0.1} />
    ))}
  </g>
);

// front-view goal: posts + grid net that stretches away from the impact point
export const GoalFront: React.FC<{ x: number; y: number; w: number; h: number; bulge?: number; bx?: number; by?: number; net?: string }> = ({ x, y, w, h, bulge = 0, bx = 0.5, by = 0.5, net = INK }) => {
  const N = 14, M = 8;
  const px = (u: number, v: number): [number, number] => {
    const X = x + u * w, Y = y + v * h;
    const dx = X - (x + bx * w), dy = Y - (y + by * h);
    const g = Math.exp(-(dx * dx + dy * dy) / (2 * (w * 0.16) ** 2));
    return [X - dx * g * bulge * 0.35, Y - dy * g * bulge * 0.35];
  };
  const line = (pts: [number, number][]) => "M" + pts.map((p) => `${p[0].toFixed(1)},${p[1].toFixed(1)}`).join(" L");
  const paths: string[] = [];
  for (let i = 0; i <= N; i++) paths.push(line(Array.from({ length: 13 }, (_, k) => px(i / N, k / 12))));
  for (let j = 0; j <= M; j++) paths.push(line(Array.from({ length: 17 }, (_, k) => px(k / 16, j / M))));
  const post = Math.max(10, w * 0.028);
  return (
    <g>
      <rect x={x} y={y} width={w} height={h} fill={net} opacity={0.14} />
      <g stroke={net} strokeWidth={2.2} opacity={0.6} fill="none">{paths.map((d, i) => <path key={i} d={d} />)}</g>
      <g fill={PAPER} stroke={INK} strokeWidth={4}>
        <rect x={x - post} y={y - post} width={w + post * 2} height={post} />
        <rect x={x - post} y={y - post} width={post} height={h + post} />
        <rect x={x + w} y={y - post} width={post} height={h + post} />
      </g>
    </g>
  );
};

// side-view goal (open to the left when side = "R")
export const GoalSide: React.FC<{ x: number; y: number; d: number; h: number; side?: "L" | "R"; bulge?: number }> = ({ x, y, d, h, side = "R", bulge = 0 }) => {
  const k = side === "R" ? 1 : -1;
  const bx = x + k * d, bt = y - h * 0.82;
  const mid = bx + k * bulge * 40;
  const lines: string[] = [];
  for (let i = 1; i < 8; i++) {
    const v = i / 8;
    lines.push(`M${x},${y - h + h * v} Q${mid},${bt + (y - bt) * v} ${bx},${bt + (y - bt) * v}`);
  }
  for (let i = 1; i < 6; i++) {
    const u = i / 6;
    lines.push(`M${x + k * d * u},${y - h + (h - (y - bt)) * u * 0.2 + (h * 0.18) * u} L${x + k * d * u + k * bulge * 30 * Math.sin(u * Math.PI)},${y}`);
  }
  return (
    <g>
      <path d={`M${x},${y - h} L${bx},${bt} L${bx},${y} L${x},${y} Z`} fill={INK} opacity={0.13} />
      <g stroke={INK} strokeWidth={2.2} opacity={0.55} fill="none">{lines.map((p, i) => <path key={i} d={p} />)}</g>
      <path d={`M${x},${y} L${x},${y - h} L${bx},${bt} L${bx},${y}`} fill="none" stroke={INK} strokeWidth={22} strokeLinejoin="round" />
      <path d={`M${x},${y} L${x},${y - h} L${bx},${bt} L${bx},${y}`} fill="none" stroke={PAPER} strokeWidth={13} strokeLinejoin="round" />
    </g>
  );
};

// grass from the horizon down, mowed stripes + halftone shade
export const Pitch: React.FC<{ horizon: number; tint?: string; shift?: number }> = ({ horizon, tint = GRASS, shift = 0 }) => (
  <div style={{ position: "absolute", left: -200, right: -200, top: horizon, bottom: -200, background: `repeating-linear-gradient(90deg, ${tint} ${shift}px, ${tint} ${shift + 90}px, ${GRASS_D} ${shift + 90}px, ${GRASS_D} ${shift + 180}px)` }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle, rgba(27,26,51,0.35) 32%, transparent 36%)`, backgroundSize: "16px 16px", mixBlendMode: "multiply", opacity: 0.55 }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(27,26,51,0.35), rgba(27,26,51,0) 40%)" }} />
  </div>
);

// rows of faceless fans, halftone printed; wave = arms up ripple
export const Crowd: React.FC<{ y: number; rows: number; t: number; size?: number; seed?: number; inks?: string[] }> = ({ y, rows, t, size = 34, seed = 3, inks = [BLUE, PINK, INK, YELLOW, PAPER] }) => {
  const items: React.ReactNode[] = [];
  for (let r = 0; r < rows; r++) {
    const s = size * (1 + r * 0.16);
    const n = Math.ceil(1180 / (s * 1.1));
    for (let i = 0; i < n; i++) {
      const h = Math.sin((i + 1) * 12.9898 + (r + seed) * 78.233) * 43758.5453;
      const rnd = h - Math.floor(h);
      const cx = -50 + i * s * 1.1 + (r % 2) * s * 0.5;
      const cy = y + r * s * 0.95;
      const wave = Math.max(0, Math.sin(t * 3 - i * 0.35 + r));
      const c = inks[Math.floor(rnd * inks.length)];
      items.push(
        <g key={`${r}-${i}`}>
          <rect x={cx - s * 0.42} y={cy - s * 0.1} width={s * 0.84} height={s * 0.9} rx={s * 0.3} fill={c} stroke={INK} strokeWidth={1.5} />
          <circle cx={cx} cy={cy - s * 0.32} r={s * 0.28} fill={c} stroke={INK} strokeWidth={1.5} />
          {wave > 0.55 ? <path d={`M${cx - s * 0.35},${cy} l${-s * 0.12},${-s * 0.6} M${cx + s * 0.35},${cy} l${s * 0.12},${-s * 0.6}`} stroke={c === PAPER ? INK : c} strokeWidth={s * 0.16} strokeLinecap="round" /> : null}
        </g>,
      );
    }
  }
  return <g>{items}</g>;
};

// paper ground with spot-ink halftone + fibre grain; ink = the page's dominant drum
export const Paper: React.FC<{ color: string; dot?: string; angle?: number; children?: React.ReactNode }> = ({ color, dot = "rgba(27,26,51,0.10)", angle = 15, children }) => (
  <div style={{ position: "absolute", inset: -200, background: color }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `radial-gradient(circle, ${dot} 30%, transparent 34%)`, backgroundSize: "22px 22px", transform: `rotate(${angle}deg)` }} />
    {children}
  </div>
);

const NOISE = `url("data:image/svg+xml;utf8,${encodeURIComponent(
  "<svg xmlns='http://www.w3.org/2000/svg' width='360' height='360'><filter id='n'><feTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='3' stitchTiles='stitch'/><feColorMatrix values='0 0 0 0 0.11 0 0 0 0 0.10 0 0 0 0 0.2 0 0 0 0.9 -0.25'/></filter><rect width='360' height='360' filter='url(%23n)'/></svg>",
)}")`;
// printed-paper finish on top of everything: grain re-rolls at 10 fps (riso drum jitter) + soft vignette
export const Grain: React.FC<{ t: number }> = ({ t }) => {
  const k = Math.floor(t * 10);
  return (
    <>
      <div style={{ position: "absolute", inset: 0, backgroundImage: NOISE, backgroundPosition: `${(k * 137) % 360}px ${(k * 251) % 360}px`, mixBlendMode: "multiply", opacity: 0.28, pointerEvents: "none" }} />
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse 80% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(27,26,51,0.22) 100%)", pointerEvents: "none" }} />
    </>
  );
};

// 2D camera: the whole page drifts (pan / zoom / tilt) so no frame is parked; keys in layout px
export type Cam = { x: number; y: number; s: number; r?: number };
export const camAt = (t: number, a: number, b: number, from: Cam, to: Cam): Cam => {
  const k = clamp01((t - a) / (b - a));
  const e = k * k * (3 - 2 * k);
  const m = (p: number, q: number) => p + (q - p) * e;
  return { x: m(from.x, to.x), y: m(from.y, to.y), s: m(from.s, to.s), r: m(from.r ?? 0, to.r ?? 0) };
};
export const CamView: React.FC<{ cam: Cam; children: React.ReactNode }> = ({ cam, children }) => (
  <div style={{ position: "absolute", inset: 0, transform: `translate(${cam.x}px, ${cam.y}px) scale(${cam.s}) rotate(${cam.r ?? 0}deg)`, transformOrigin: "50% 45%" }}>{children}</div>
);
export const Svg: React.FC<{ children: React.ReactNode }> = ({ children }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", left: 0, top: 0, overflow: "visible" }}>{children}</svg>
);

// solid ink data card: slides in (no fade, so a still never catches it half-transparent)
export const Card: React.FC<{ t: number; a: number; b?: number; x?: number; y: number; w?: number; title: string; sub?: string; size?: number; bg?: string; fg?: string; shadow?: string; tilt?: number; align?: "left" | "center" }> = ({ t, a, b = 1e9, x = 80, y, w = 920, title, sub, size = 72, bg = INK, fg = PAPER, shadow = PINK, tilt = -1.5, align = "left" }) => {
  if (t < a || t >= b) return null;
  const k = easeOutCubic(clamp01((t - a) / 0.28));
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, display: "flex", justifyContent: align === "center" ? "center" : "flex-start", transform: `translateX(${(1 - k) * -120}px) rotate(${tilt}deg)`, fontFamily: FONT }}>
      <div style={{ background: bg, color: fg, padding: "18px 34px 20px", borderRadius: 6, boxShadow: `12px 12px 0 ${shadow}`, maxWidth: w }}>
        <div style={{ fontSize: Math.round(size * 1.1), fontWeight: 600, lineHeight: 1.02, letterSpacing: 1 }}>{title}</div>
        {sub ? <div style={{ fontSize: 52, fontWeight: 600, marginTop: 10, color: fg === PAPER ? YELLOW : INK, letterSpacing: 2 }}>{sub}</div> : null}
      </div>
    </div>
  );
};

// rubber stamp that slams in
export const Stamp: React.FC<{ t: number; a: number; b?: number; x: number; y: number; text: string; size?: number; color?: string; rot?: number; fill?: string }> = ({ t, a, b = 1e9, x, y, text, size = 120, color = PINK, rot = -10, fill = PAPER }) => {
  if (t < a || t >= b) return null;
  const k = easeOutBack(clamp01((t - a) / 0.3));
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${rot}deg) scale(${0.4 + 0.6 * k})`, fontFamily: FONT }}>
      <div style={{ border: `10px solid ${color}`, color, background: fill, padding: "4px 30px", fontSize: size, fontWeight: 600, lineHeight: 1.05, borderRadius: 14, whiteSpace: "nowrap", boxShadow: `8px 8px 0 ${INK}` }}>{text}</div>
    </div>
  );
};

// dark riso haze plate behind a subject: lifts subject/background value separation
export const Haze: React.FC<{ x: number; y: number; rx: number; ry: number; o?: number }> = ({ x, y, rx, ry, o: o0 = 0.5 }) => { const o = Math.min(0.85, o0 * 1.6); return (
  <div style={{ position: "absolute", left: x - rx, top: y - ry, width: rx * 2, height: ry * 2, borderRadius: "50%", background: `radial-gradient(ellipse at 50% 50%, rgba(27,26,51,${o}) 0%, rgba(27,26,51,${o * 0.6}) 45%, rgba(27,26,51,0) 72%)`, pointerEvents: "none" }} />
); };

// spot-ink glow ring for key objects (ball, trophy, stopwatch)
export const Glow: React.FC<{ x: number; y: number; r: number; c?: string; t?: number }> = ({ x, y, r, c = YELLOW, t = 0 }) => {
  const p = 1 + 0.06 * Math.sin(t * 5);
  return (
    <g style={{ mixBlendMode: "screen" }}>
      <circle cx={x} cy={y} r={r * 1.9 * p} fill={c} opacity={0.18} />
      <circle cx={x} cy={y} r={r * 1.45 * p} fill={c} opacity={0.32} />
      <circle cx={x} cy={y} r={r * 1.15} fill="none" stroke={c} strokeWidth={r * 0.14} opacity={0.9} />
    </g>
  );
};

// big back-view player (low angle from behind): head, striped shirt with number, shorts, legs; kick = 0..1
export const BackFigure: React.FC<{ x: number; y: number; h: number; ink: string; shade: string; num?: string; stripes?: boolean; kick?: number; arms?: number }> = ({ x, y, h, ink, shade, num, stripes, kick = 0, arms = 0 }) => {
  const s = h / 100;
  const legR = -38 * Math.sin(Math.min(1, kick) * Math.PI * 0.9);
  const sh = (o: number, c: string) => (
    <g strokeLinecap="round" strokeLinejoin="round">
      <path d="M-8,-40 L-8,-4" stroke={c} strokeWidth={9 + o} />
      <path d="M8,-40 L8,-4" stroke={c} strokeWidth={9 + o} transform={`rotate(${legR} 8 -40)`} />
      <path d={`M-17,-80 L${-26 - arms * 6},${-56 - arms * 34}`} stroke={c} strokeWidth={7 + o} />
      <path d={`M17,-80 L${26 + arms * 6},${-56 - arms * 34}`} stroke={c} strokeWidth={7 + o} />
      <path d="M-18,-84 L18,-84 L15,-48 L-15,-48 Z" fill={c} stroke={c} strokeWidth={o} />
      <rect x={-15 - o / 2} y={-50 - o / 2} width={30 + o} height={12 + o} fill={c} />
      <circle cx={0} cy={-93} r={9 + o / 2} fill={c} />
    </g>
  );
  return (
    <g>
      <ellipse cx={x + h * 0.04} cy={y + 8} rx={h * 0.24} ry={h * 0.05} fill={PINK} opacity={0.55} style={{ mixBlendMode: "multiply" }} />
      <ellipse cx={x} cy={y + 4} rx={h * 0.2} ry={h * 0.04} fill={INK} opacity={0.6} />
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <g transform="translate(2.4 1.6)" opacity={0.7} style={{ mixBlendMode: "multiply" }}>{sh(0, YELLOW)}</g>
        {sh(9, PAPER)}
        {sh(4.5, INK)}
        <g strokeLinecap="round" strokeLinejoin="round">
          <path d="M-8,-40 L-8,-4" stroke={shade} strokeWidth={9} />
          <path d="M8,-40 L8,-4" stroke={shade} strokeWidth={9} transform={`rotate(${legR} 8 -40)`} />
          <path d={`M-17,-80 L${-26 - arms * 6},${-56 - arms * 34}`} stroke={ink} strokeWidth={7} />
          <path d={`M17,-80 L${26 + arms * 6},${-56 - arms * 34}`} stroke={ink} strokeWidth={7} />
          <path d="M-18,-84 L18,-84 L15,-48 L-15,-48 Z" fill={stripes ? PAPER : ink} />
          {stripes ? [-12, -4, 4, 12].map((dx) => <rect key={dx} x={dx - 2.6} y={-84} width={5.2} height={36} fill={ink} />) : null}
          <rect x={-15} y={-50} width={30} height={12} fill={INK} />
          <circle cx={0} cy={-93} r={9} fill={INK} />
          {num ? <rect x={-22} y={-76} width={44} height={26} rx={4} fill={PAPER} stroke={INK} strokeWidth={2} /> : null}
          {num ? <g stroke={INK} strokeWidth={3.4} fill="none" strokeLinecap="round"><path d="M-12,-71 L-8,-74 L-8,-55" /><ellipse cx={7} cy={-64.5} rx={6} ry={9} /></g> : null}
        </g>
      </g>
    </g>
  );
};

// fills the dead strip under the caption line (y 1350-1540): riso stripe floor + crowd silhouette band (no text)
export const FloorBand: React.FC<{ t: number }> = ({ t }) => (
  <div style={{ position: "absolute", left: 0, top: 1350, width: 1080, height: 570, overflow: "hidden", pointerEvents: "none" }}>
    <svg width={1080} height={110} style={{ position: "absolute", left: 0, top: 0 }}>
      {Array.from({ length: 28 }, (_, i) => {
        const cx = i * 40 + ((t * 30) % 40) - 20;
        const bob = Math.max(0, Math.sin(t * 3 - i * 0.6)) * 10;
        return <g key={i} fill={INK}><circle cx={cx} cy={40 - bob} r={15} /><rect x={cx - 19} y={52 - bob} width={38} height={70} rx={14} /></g>;
      })}
    </svg>
    <div style={{ position: "absolute", left: 0, top: 96, width: 1080, height: 474, background: INK }}>
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(-30deg, ${PINK} 0 14px, transparent 14px 46px)`, backgroundPosition: `${(t * 40) % 92}px 0`, opacity: 0.55, mixBlendMode: "screen" }} />
      <div style={{ position: "absolute", inset: 0, background: `repeating-linear-gradient(60deg, ${BLUE} 0 8px, transparent 8px 40px)`, opacity: 0.45, mixBlendMode: "screen" }} />
    </div>
  </div>
);
