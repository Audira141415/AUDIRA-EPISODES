// EP27 Evolusi Manusia — CHRONICLE 2D, multi-scene director on the VO clock (film t = VO t + OFF).
// Authored on a 1080 × 1920 canvas; the preview (540 × 960) scales the whole stage down.
import React from "react";
import { AbsoluteFill, Easing, interpolate, useCurrentFrame, useVideoConfig } from "remotion";
import { Figure, Pose } from "../../lib/fig";
import { Finish, Fog, MOODS, Sky, W, H } from "../../lib/set";
import { BrandPlate, C, Card, Counter, NameTag, useFonts, useIn, useOut } from "../../lib/hud";
import { AudiraOutro } from "../../brand/AudiraOutro";
import { AudiraSignature, Anchor } from "../../brand/AudiraSignature";
import words from "../../../public/audio/vo-words.json";
import {
  AFRICA_NORTH, IBERIA, SINAI, JEBEL_IRHOUD, SIBERIA_ALTAI, ALTAI_RIDGE, OB_RIVER, DENISOVA_CAVE,
  INDONESIA, LIANG_BUA, LUZON, LUZON_PIN, WORLD, WORLD_PINS, Pin,
} from "./map";

export const OFF = 0.3;
export const EVOLUSI_SECONDS = 98.4;
const v = (x: number) => x + OFF; // VO second -> film second
const EO = Easing.bezier(0.33, 0, 0.2, 1);
const TEAL = "#4FD1C5";
const AMBER = "#E8963A";

const useT = () => {
  const f = useCurrentFrame();
  const { fps } = useVideoConfig();
  return f / fps;
};
const lerp = (t: number, a: number, b: number, v0: number, v1: number) =>
  interpolate(t, [a, b], [v0, v1], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: EO });
const clamp01 = (x: number) => Math.min(1, Math.max(0, x));

// ---------- camera + stage helpers ----------
type Cam = { s?: [number, number]; x?: [number, number]; y?: [number, number] };
const Shot: React.FC<{ a: number; b: number; cam?: Cam; hud?: React.ReactNode; wipe?: boolean; children: React.ReactNode }> = ({ a, b, cam = {}, hud, wipe, children }) => {
  const t = useT();
  if (t < a || t >= b + 0.25) return null;
  const op = a <= 0 ? 1 : lerp(t, a, a + 0.25, 0, 1);
  const s = cam.s ?? [1, 1.08], x = cam.x ?? [0, 0], y = cam.y ?? [0, 0];
  // camera never parks: near-linear ramp + slow continuous sway
  const k = (q: [number, number]) => interpolate(t, [a, b + 0.25], [q[0], q[1]], { extrapolateLeft: "clamp", extrapolateRight: "clamp", easing: Easing.bezier(0.2, 0, 0.8, 1) });
  const sc = 1 + (k(s) - 1) * 1.5;
  const cx = k(x) * 1.6 + 26 * Math.sin(t * 0.9 + a), cy = k(y) * 1.6 + 18 * Math.sin(t * 0.7 + a * 1.3);
  const clip = wipe ? `inset(0 ${(1 - lerp(t, a, a + 0.45, 0, 1)) * 100}% 0 0)` : undefined;
  return (
    <AbsoluteFill style={{ opacity: wipe ? 1 : op, clipPath: clip }}>
      <AbsoluteFill style={{ transform: `translate(${cx}px,${cy}px) scale(${Math.max(sc, 1.04 + 2.2 * Math.max(Math.abs(cx) / W, Math.abs(cy) / H))})`, transformOrigin: "50% 55%" }}>{children}</AbsoluteFill>
      {hud}
    </AbsoluteFill>
  );
};

const Svg: React.FC<{ children: React.ReactNode; style?: React.CSSProperties }> = ({ children, style }) => (
  <svg width={W} height={H} style={{ position: "absolute", inset: 0, ...style }}>{children}</svg>
);

// Directional light: beams fanning from one source point, with dust motes (screen-blended).
const Rays: React.FC<{ id: string; sx: number; sy: number; xs: number[]; y1?: number; color?: string; o?: number }> = ({ id, sx, sy, xs, y1 = 1400, color = "#FFE6B0", o = 0.16 }) => {
  const t = useT();
  return (
    <Svg style={{ mixBlendMode: "screen" }}>
      <defs>
        <linearGradient id={`ray${id}`} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor={color} stopOpacity="0.9" />
          <stop offset="1" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>
      {xs.map((x, i) => {
        const sw = Math.sin(t * 0.4 + i * 1.7) * 26;
        return <path key={i} d={`M${sx - 16},${sy} L${sx + 16},${sy} L${x + 110 + sw},${y1} L${x - 110 + sw},${y1} Z`} fill={`url(#ray${id})`} opacity={o * (0.8 + 0.2 * Math.sin(t * 1.3 + i))} />;
      })}
      {xs.flatMap((x, i) => Array.from({ length: 12 }).map((_, j) => {
        const n = i * 12 + j, u = (((n * 0.618) % 1) + t * (0.02 + (n % 5) * 0.006)) % 1;
        const px = sx + (x - sx) * u + Math.sin(n * 2.3 + t * 0.5) * (14 + 70 * u);
        const py = sy + (y1 - sy) * u;
        return <circle key={`d${n}`} cx={px} cy={py} r={1.6 + (n % 3)} fill={color} opacity={o * 2.4 * (0.4 + 0.6 * Math.abs(Math.sin(n + t)))} />;
      }))}
    </Svg>
  );
};

const Grain: React.FC = () => {
  const f = useCurrentFrame();
  return (
    <svg width={W} height={H} style={{ position: "absolute", inset: 0, mixBlendMode: "overlay", opacity: 0.2, pointerEvents: "none" }}>
      <filter id="grainF"><feTurbulence type="fractalNoise" baseFrequency="0.85" numOctaves={2} seed={f % 24} /><feColorMatrix type="saturate" values="0" /></filter>
      <rect width={W} height={H} filter="url(#grainF)" />
    </svg>
  );
};

const Tint: React.FC<{ color: string; o: number }> = ({ color, o }) => <AbsoluteFill style={{ background: color, opacity: o, mixBlendMode: "multiply" }} />;

// Foreground occluder: blurred dark shapes at the frame edge (depth cue).
const Occluder: React.FC<{ kind: "grass" | "rock" | "leaves" | "post" | "curtain"; side?: "left" | "right"; color?: string }> = ({ kind, side = "left", color = "#030405" }) => {
  const t = useT();
  const flip = side === "right" ? `translate(${W},0) scale(-1,1)` : undefined;
  let body: React.ReactNode = null;
  if (kind === "grass") {
    body = Array.from({ length: 26 }).map((_, i) => {
      const x = -40 + i * 46, h = 160 + ((i * 53) % 120), sw = Math.sin(t * 1.1 + i) * 14;
      return <path key={i} d={`M${x - 16},${H} Q${x + sw * 0.5},${H - h * 0.6} ${x + 18 + sw},${H - h} Q${x + 8},${H - h * 0.5} ${x + 16},${H} Z`} fill={color} />;
    });
  } else if (kind === "rock") {
    body = <path d={`M-60,${H} L-60,1600 Q40,1540 150,1580 Q260,1620 300,1720 Q330,1820 320,${H} Z`} fill={color} />;
  } else if (kind === "leaves") {
    body = Array.from({ length: 7 }).map((_, i) => {
      const cx = 40 + i * 30, cy = 1640 + (i % 3) * 90, r = 6 * Math.sin(t * 0.8 + i);
      return <ellipse key={i} cx={cx} cy={cy} rx={150} ry={46} transform={`rotate(${-50 + i * 18 + r} ${cx} ${cy})`} fill={color} />;
    });
  } else if (kind === "post") {
    body = <><rect x={-20} y={0} width={110} height={H} fill={color} /><rect x={86} y={0} width={10} height={H} fill="#3A2E22" opacity={0.6} /></>;
  } else {
    body = <path d={`M-40,0 L160,0 Q120,600 170,1100 Q210,1500 140,${H} L-40,${H} Z`} fill={color} />;
  }
  return <Svg style={{ filter: "blur(9px)" }}><g transform={flip}>{body}</g></Svg>;
};

// Noise texture clipped to the shape it fills (stone, map paper, glass, bone).
const GritDef: React.FC<{ id: string; freq?: number; rgb?: [number, number, number] }> = ({ id, freq = 0.9, rgb = [1, 1, 1] }) => (
  <filter id={id} x="0" y="0" width="100%" height="100%">
    <feTurbulence type="fractalNoise" baseFrequency={freq} numOctaves={3} seed={7} result="n" />
    <feColorMatrix in="n" type="matrix" values={`0 0 0 0 ${rgb[0]} 0 0 0 0 ${rgb[1]} 0 0 0 0 ${rgb[2]} 0 0 0 1.6 -0.55`} result="a" />
    <feComposite in="a" in2="SourceAlpha" operator="in" />
  </filter>
);

// Watermark kept low-left: clear of top HUD, the c06 glow/figure and the mirror.
const WM_ANCHORS: Anchor[] = [
  { x: 0.06, y: 0.675, align: "left" },
  { x: 0.06, y: 0.675, align: "left" },
  { x: 0.06, y: 0.675, align: "left" },
  { x: 0.06, y: 0.675, align: "left" },
];

// ---------- HUD ----------
const Headline: React.FC<{ at: number; out?: number; top?: number; text: string; size?: number; color?: string }> = ({ at, out = 999, top = 252, text, size = 108, color = C.gold }) => {
  const a = useIn(at, 0.45) * useOut(out);
  return (
    <div style={{ position: "absolute", top, left: 60, width: W - 120, textAlign: "center", opacity: a, transform: `scale(${1.15 - 0.15 * a})` }}>
      <div style={{ fontFamily: "Anton", fontSize: size, lineHeight: 1.0, color, textShadow: "0 8px 40px rgba(0,0,0,.7)", letterSpacing: 1 }}>{text}</div>
    </div>
  );
};

const BigDate: React.FC<{ at: number; out?: number; top?: number; small: string; big: string; size?: number; color?: string }> = ({ at, out = 999, top = 252, small, big, size = 96, color = C.gold }) => {
  const a = useIn(at) * useOut(out);
  return (
    <div style={{ position: "absolute", top, left: 0, width: W, textAlign: "center", opacity: a, transform: `translateY(${(1 - a) * -30}px)` }}>
      <div style={{ display: "inline-flex", alignItems: "center", gap: 20, fontFamily: "BarlowX", fontSize: 46, letterSpacing: 6, color: C.cream, textShadow: "0 3px 14px rgba(0,0,0,.8)" }}>
        <span style={{ width: 90 * a, height: 3, background: color }} />{small}<span style={{ width: 90 * a, height: 3, background: color }} />
      </div>
      <div style={{ fontFamily: "Anton", fontSize: size, lineHeight: 1.08, color, textShadow: "0 6px 30px rgba(0,0,0,.7)", letterSpacing: 2 }}>{big}</div>
    </div>
  );
};

// Callout chip, ≥128 px tall.
const Chip: React.FC<{ at: number; out?: number; x: number; y: number; text: string; color?: string }> = ({ at, out = 999, x, y, text, color = C.gold }) => {
  const a = useIn(at, 0.35) * useOut(out);
  const t = useT();
  const pop = 1 + 0.12 * Math.max(0, 1 - (t - at) / 0.3) * (t >= at ? 1 : 0);
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: a, transform: `scale(${pop})`, transformOrigin: "left center", background: "rgba(11,12,16,.84)", border: `3px solid ${color}`, padding: "24px 34px", fontFamily: "Anton", fontSize: 74, lineHeight: 1.05, color, whiteSpace: "nowrap", boxShadow: "0 14px 40px rgba(0,0,0,.5)" }}>{text}</div>
  );
};

// Percentage range that rolls up, with a filling bar.
const StatBar: React.FC<{ at: number; out?: number; top: number; lo: number; hi: number; label: string; color: string; max?: number }> = ({ at, out = 999, top, lo, hi, label, color, max = 8 }) => {
  const t = useT();
  const a = useIn(at, 0.35) * useOut(out);
  const p = lerp(t, at, at + 1.0, 0, 1);
  const l = Math.round(lo * p), h = Math.round(hi * p);
  return (
    <div style={{ position: "absolute", top, left: 70, width: 940, opacity: a, background: "rgba(11,12,16,.8)", borderLeft: `10px solid ${color}`, padding: "16px 28px 22px" }}>
      <div style={{ fontFamily: "Anton", fontSize: 108, lineHeight: 1, color, whiteSpace: "nowrap" }}>{`${l}–${h}%`}</div>
      <div style={{ fontFamily: "BarlowX", fontSize: 44, lineHeight: 1.15, color: C.cream, letterSpacing: 2, whiteSpace: "nowrap", marginTop: 8 }}>{label}</div>
      <div style={{ position: "relative", height: 22, marginTop: 14, background: "rgba(246,233,207,.14)" }}>
        <div style={{ position: "absolute", left: `${(lo / max) * 100 * p}%`, width: `${((hi - lo) / max) * 100 * p}%`, top: 0, bottom: 0, background: color, boxShadow: `0 0 18px ${color}` }} />
        <div style={{ position: "absolute", left: 0, width: `${(lo / max) * 100 * p}%`, top: 0, bottom: 0, background: color, opacity: 0.45 }} />
      </div>
    </div>
  );
};

// Karaoke: phrase groups from the VO words; active word gold, others cream ≥ 0.75.
type Wd = { text: string; start: number; end: number };
const GROUPS: Wd[][] = (() => {
  const out: Wd[][] = [];
  let g: Wd[] = [];
  (words as Wd[]).forEach((w, i, arr) => {
    g.push(w);
    const nx = arr[i + 1];
    const len = [...g, ...(nx ? [nx] : [])].map((x) => x.text).join(" ").length;
    if (!nx || /[.:,?!]$/.test(w.text) || g.length >= 4 || nx.start - w.end > 0.25 || len > 24) { out.push(g); g = []; }
  });
  return out;
})();
const Karaoke: React.FC = () => {
  const t = useT() - OFF;
  const g = GROUPS.find((gr, i) => t >= gr[0].start - 0.05 && t < (GROUPS[i + 1]?.[0].start ?? gr[gr.length - 1].end + 0.6) - 0.05 && t < gr[gr.length - 1].end + 0.6);
  if (!g) return null;
  return (
    <div style={{ position: "absolute", top: 1400, left: 40, width: W - 80, textAlign: "center" }}>
      <span style={{ display: "inline-block", whiteSpace: "nowrap", background: "rgba(11,12,16,.72)", padding: "10px 26px", borderRadius: 12 }}>
        {g.map((w, i) => {
          const on = t >= w.start && t < w.end + 0.05;
          const done = t >= w.end;
          return <span key={i} style={{ display: "inline-block", margin: "0 0.2em", fontFamily: "Jakarta", fontSize: 58, color: on ? C.gold : C.cream, opacity: on || done ? 1 : 0.75, transform: `scale(${on ? 1.04 : 1})` }}>{w.text}</span>;
        })}
      </span>
    </div>
  );
};

// ---------- shared drawing ----------
const MapBg: React.FC = () => (
  <Svg>
    <defs>
      <radialGradient id="mapbg" cx="50%" cy="45%" r="75%">
        <stop offset="0" stopColor="#22405A" />
        <stop offset="1" stopColor="#0A1622" />
      </radialGradient>
      <pattern id="mapdots" width="28" height="28" patternUnits="userSpaceOnUse"><circle cx="14" cy="14" r="2.4" fill="#5A86A8" opacity="0.6" /></pattern>
    </defs>
    <rect width={W} height={H} fill="url(#mapbg)" />
    <rect width={W} height={H} fill="url(#mapdots)" />
    {Array.from({ length: 9 }).map((_, i) => <line key={`g${i}`} x1={0} y1={260 + i * 190} x2={W} y2={260 + i * 190} stroke="#5A86A8" strokeWidth={1.2} opacity={0.25} />)}
    {Array.from({ length: 6 }).map((_, i) => <line key={`m${i}`} x1={90 + i * 180} y1={0} x2={90 + i * 180} y2={H} stroke="#5A86A8" strokeWidth={1.2} opacity={0.22} />)}
  </Svg>
);
// Land defs (vellum-like fill + lit coast); reuse by id "land".
const LandDefs: React.FC = () => (
  <defs>
    <linearGradient id="land" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stopColor="#4F7590" />
      <stop offset="0.6" stopColor="#2C4A60" />
      <stop offset="1" stopColor="#1C3346" />
    </linearGradient>
    <GritDef id="landGrit" freq={0.75} rgb={[0.85, 0.93, 1]} />
    <pattern id="hatch" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(35)"><line x1="0" y1="0" x2="0" y2="14" stroke="#A8D0EA" strokeWidth="1" opacity="0.18" /></pattern>
  </defs>
);
const Land: React.FC<{ d: string; sw?: number }> = ({ d, sw = 3 }) => (
  <g>
    <path d={d} fill="url(#land)" stroke="#A8D0EA" strokeWidth={sw} strokeLinejoin="round" />
    <path d={d} fill="url(#hatch)" />
    <path d={d} fill="#FFFFFF" filter="url(#landGrit)" opacity={0.3} />
    <path d={d} fill="none" stroke="#A8D0EA" strokeWidth={sw * 4} opacity={0.12} strokeLinejoin="round" />
  </g>
);
const MapPin: React.FC<{ p: Pin; at: number; color?: string; r?: number }> = ({ p, at, color = C.gold, r = 16 }) => {
  const t = useT();
  if (t < at) return null;
  const drop = lerp(t, at, at + 0.35, -60, 0);
  const ring = ((t - at) % 1.2) / 1.2;
  return (
    <g transform={`translate(${p.x},${p.y})`}>
      <circle r={r * (1 + 3 * ring)} fill="none" stroke={color} strokeWidth={3} opacity={1 - ring} />
      <g transform={`translate(0,${drop})`}>
        <path d={`M0,0 L${-r * 0.8},${-r * 1.6} A${r},${r} 0 1 1 ${r * 0.8},${-r * 1.6} Z`} fill={color} stroke="#1A120C" strokeWidth={2.5} />
        <circle cy={-r * 2.1} r={r * 0.4} fill="#1A120C" />
      </g>
    </g>
  );
};

// DNA helix between A and B; returns strand paths and rungs (u = 0..1 along the axis).
function helix(ax: number, ay: number, bx: number, by: number, amp: number, period: number, phase: number, n = 90) {
  const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy) || 1;
  const nx = -dy / L, ny = dx / L;
  let s1 = "", s2 = "";
  const rungs: { x1: number; y1: number; x2: number; y2: number; u: number; z: number }[] = [];
  for (let i = 0; i <= n; i++) {
    const u = i / n, px = ax + dx * u, py = ay + dy * u;
    const ang = ((u * L) / period) * Math.PI * 2 + phase;
    const o = Math.sin(ang) * amp;
    s1 += `${i ? "L" : "M"}${px + nx * o},${py + ny * o} `;
    s2 += `${i ? "L" : "M"}${px - nx * o},${py - ny * o} `;
    if (i % 2 === 0) rungs.push({ x1: px + nx * o, y1: py + ny * o, x2: px - nx * o, y2: py - ny * o, u, z: Math.cos(ang) });
  }
  return { s1, s2, rungs };
}
const Helix: React.FC<{ ax: number; ay: number; bx: number; by: number; amp: number; period: number; phase: number; color?: (u: number) => string; width?: number; n?: number }> = ({ ax, ay, bx, by, amp, period, phase, color = () => C.cream, width = 8, n }) => {
  const h = helix(ax, ay, bx, by, amp, period, phase, n);
  return (
    <g>
      {h.rungs.map((r, i) => <line key={i} x1={r.x1} y1={r.y1} x2={r.x2} y2={r.y2} stroke={color(r.u)} strokeWidth={width * 0.7} strokeLinecap="round" opacity={0.45 + 0.45 * Math.abs(r.z)} />)}
      <path d={h.s1} fill="none" stroke="#BFE6FF" strokeWidth={width * 3} opacity={0.12} />
      <path d={h.s1} fill="none" stroke="#E8F4FF" strokeWidth={width} strokeLinecap="round" />
      <path d={h.s2} fill="none" stroke="#9FC4E0" strokeWidth={width} strokeLinecap="round" opacity={0.85} />
    </g>
  );
};

// Stocky build: squash a Figure horizontally wider (Neanderthal).
const Stocky: React.FC<{ x: number; y: number; children: React.ReactNode }> = ({ x, y, children }) => (
  <g transform={`translate(${x},${y}) scale(1.26,0.92) translate(${-x},${-y})`}>{children}</g>
);

// Dust that rises from a fading silhouette.
const Dust: React.FC<{ x: number; y: number; h: number; t0: number; color: string; seed: number }> = ({ x, y, h, t0, color, seed }) => {
  const t = useT();
  if (t < t0 || t > t0 + 3) return null;
  const u = t - t0;
  return (
    <g>
      {Array.from({ length: 34 }).map((_, i) => {
        const k = (i * 0.618 + seed * 0.13) % 1, k2 = (i * 0.37 + seed * 0.29) % 1;
        const px = x + (k - 0.5) * h * 0.35 + u * (40 + 90 * k2) + Math.sin(u * 3 + i) * 8;
        const py = y - h * k2 - u * (50 + 80 * k);
        return <circle key={i} cx={px} cy={py} r={2 + 3 * k} fill={color} opacity={clamp01(1 - u / 2.6) * (0.5 + 0.5 * k2)} />;
      })}
    </g>
  );
};

// ---------- scenes ----------
// c00 Hook: dusk hill, four kinds of human; three turn to dust.
const HookSet: React.FC = () => {
  const t = useT();
  const fade = (a: number) => 1 - lerp(t, v(a), v(a + 1.2), 0, 1);
  const crest = (x: number) => 1316 - 40 * Math.sin((x / W) * Math.PI);
  return (
    <>
      <Sky mood={MOODS.dusk} sunX={620} sunY={1150} sunR={240} />
      <Svg>
        <path d="M0,1180 L120,1120 L260,1150 L420,1080 L560,1130 L700,1070 L860,1120 L1080,1090 L1080,1300 L0,1300 Z" fill="#5A3A2E" opacity={0.75} />
        <path d="M0,1230 L180,1190 L380,1215 L600,1170 L820,1210 L1080,1180 L1080,1340 L0,1340 Z" fill="#3A2620" opacity={0.85} />
      </Svg>
      <Rays id="hook" sx={620} sy={1150} xs={[80, 330, 900, 1080]} y1={240} color="#FFD9A0" o={0.12} />
      <Fog color={MOODS.dusk.fog} y={1220} h={260} opacity={0.5} />
      <Svg>
        <defs>
          <linearGradient id="hill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#2A1A14" />
            <stop offset="1" stopColor="#0E0907" />
          </linearGradient>
        </defs>
        <path d={`M-20,${crest(0)} Q540,${1236} 1100,${crest(1080)} L1100,${H} L-20,${H} Z`} fill="url(#hill)" />
        <path d={`M-20,${crest(0)} Q540,${1236} 1100,${crest(1080)}`} fill="none" stroke="#FFB870" strokeWidth={4} opacity={0.7} />
        {Array.from({ length: 40 }).map((_, i) => <path key={i} d={`M${i * 28},${1340 + (i % 4) * 60} q6,-26 12,0`} stroke="#4A2E22" strokeWidth={3} fill="none" opacity={0.7} />)}
        <Figure x={270} y={1286} h={440} pose="stand" contour={C.gold} glow={1.4} angles={{ head: -6 }} />
        <g opacity={fade(4.8)}>
          <Stocky x={470} y={1282}><Figure x={470} y={1282} h={380} pose="walk" phase={0.15 + t * 0.05} contour={AMBER} glow={1} /></Stocky>
        </g>
        <g opacity={fade(5.4)}><Figure x={650} y={1278} h={230} pose="stand" contour="#EBDDBE" glow={0.9} angles={{ uaA: 20, uaB: -14 }} /></g>
        <g opacity={0.6 * fade(6.0)} style={{ filter: "blur(2.5px)" }}><Figure x={850} y={1286} h={410} pose="stand" contour={TEAL} glow={1.2} angles={{ lean: -3, head: 8 }} /></g>
        <Dust x={470} y={1282} h={380} t0={v(4.8)} color="#FFC890" seed={1} />
        <Dust x={650} y={1278} h={230} t0={v(5.4)} color="#F6E9CF" seed={2} />
        <Dust x={850} y={1286} h={410} t0={v(6.0)} color={TEAL} seed={3} />
      </Svg>
      <Occluder kind="grass" />
    </>
  );
};

// c01a: Africa map, dive to Morocco.
const IrhoudMap: React.FC = () => {
  const t = useT();
  const p = lerp(t, v(8.0), v(11.6), 0, 1);
  const s = 1 + 1.3 * p;
  const tx = (560 - JEBEL_IRHOUD.x * s) * p, ty = (900 - JEBEL_IRHOUD.y * s) * p;
  return (
    <>
      <MapBg />
      <Svg>
        <LandDefs />
        <g transform={`translate(${tx},${ty}) scale(${s})`}>
          <Land d={IBERIA} sw={3 / s} />
          <Land d={AFRICA_NORTH} sw={3 / s} />
          <Land d={SINAI} sw={2 / s} />
          <path d="M300,560 C420,600 560,580 700,620" stroke="#A8D0EA" strokeWidth={2 / s} strokeDasharray="10 8" fill="none" opacity={0.4} />
          <text x={520} y={720} fontFamily="BarlowX" fontSize={46} fill="#A8D0EA" opacity={0.5} letterSpacing={10}>AFRIKA</text>
          <MapPin p={JEBEL_IRHOUD} at={v(9.4)} r={16 / Math.sqrt(s)} />
        </g>
      </Svg>
      <Occluder kind="post" side="right" color="#04080D" />
    </>
  );
};

// c01b: fossil skull on a stone table under a lamp.
const SkullTable: React.FC = () => {
  const t = useT();
  const sway = Math.sin(t * 0.8) * 4;
  return (
    <>
      <Svg>
        <defs>
          <radialGradient id="room1" cx="50%" cy="58%" r="70%"><stop offset="0" stopColor="#5A4430" /><stop offset="0.5" stopColor="#2A1E16" /><stop offset="1" stopColor="#0E0A08" /></radialGradient>
          <linearGradient id="stoneTop" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#9A8C7C" /><stop offset="1" stopColor="#5E5348" /></linearGradient>
          <linearGradient id="stoneFront" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#4A4038" /><stop offset="1" stopColor="#1C1714" /></linearGradient>
          <linearGradient id="bone" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#EADBB4" /><stop offset="0.55" stopColor="#B8A27A" /><stop offset="1" stopColor="#6E5C40" /></linearGradient>
          <GritDef id="skullGrit" freq={1.1} rgb={[0.22, 0.18, 0.12]} />
          <linearGradient id="shade" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2A2620" /><stop offset="0.5" stopColor="#8A8070" /><stop offset="1" stopColor="#2A2620" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#room1)" />
        {/* shelves in the back */}
        {[620, 820].map((y) => <rect key={y} x={0} y={y} width={W} height={14} fill="#3A2C20" opacity={0.6} />)}
        {[140, 260, 820, 940].map((x, i) => <rect key={x} x={x} y={(i % 2 ? 820 : 620) - 70} width={50} height={70} fill="#1A130E" opacity={0.7} />)}
        {/* table */}
        <path d="M110,1150 L970,1150 L1040,1290 L40,1290 Z" fill="url(#stoneTop)" />
        {Array.from({ length: 30 }).map((_, i) => <circle key={i} cx={80 + ((i * 97) % 920)} cy={1160 + ((i * 41) % 120)} r={2 + (i % 3)} fill="#3E352C" opacity={0.5} />)}
        <path d="M200,1200 C340,1190 420,1230 560,1210" stroke="#4A4036" strokeWidth={2} fill="none" opacity={0.6} />
        <rect x={40} y={1290} width={1000} height={700} fill="url(#stoneFront)" />
        <rect x={40} y={1290} width={1000} height={700} fill="#FFFFFF" filter="url(#skullGrit)" opacity={0.6} />
        <line x1={40} y1={1292} x2={1040} y2={1292} stroke="#C8B89A" strokeWidth={3} opacity={0.6} />
        {/* skull (fossil cranium, side view) */}
        <ellipse cx={560} cy={1196} rx={230} ry={26} fill="#000" opacity={0.45} />
        <g transform={`translate(0,${sway * 0.3})`}>
          <path d="M370,1190 C350,1090 400,980 530,958 C640,942 714,992 734,1052 L748,1084 L722,1094 L728,1126 L752,1148 L732,1170 L700,1186 Z" fill="url(#bone)" stroke="#4A3C28" strokeWidth={3} />
          <ellipse cx={672} cy={1086} rx={28} ry={22} fill="#2A2016" opacity={0.85} />
          <path d="M470,990 C500,1040 470,1080 520,1120" stroke="#6E5C40" strokeWidth={3} fill="none" />
          <path d="M600,975 C590,1010 620,1030 610,1060" stroke="#6E5C40" strokeWidth={2.5} fill="none" />
          <path d="M420,1060 C460,1050 470,1100 440,1140" stroke="#8C7856" strokeWidth={2} fill="none" opacity={0.8} />
          <path d="M520,960 C600,950 670,980 700,1010" stroke="#FFF2CF" strokeWidth={5} fill="none" opacity={0.55} />
        </g>
        {/* paper tag */}
        <g transform="translate(790,1206) rotate(-7)">
          <rect x={0} y={0} width={150} height={66} fill="#E8DCC0" stroke="#8A7A5A" strokeWidth={2} />
          
        </g>
        {/* lamp */}
        <line x1={540} y1={0} x2={540} y2={300} stroke="#1A1612" strokeWidth={6} />
        <path d="M450,380 L630,380 L590,300 L490,300 Z" fill="url(#shade)" stroke="#C8B89A" strokeWidth={2} />
        <ellipse cx={540} cy={380} rx={90} ry={12} fill="#FFE8B0" />
      </Svg>
      <Rays id="lamp" sx={540} sy={384} xs={[330, 540, 750]} y1={1220} color="#FFE2A8" o={0.2} />
      <Fog color="#6A4E34" y={900} h={500} opacity={0.25} />
      <BrandPlate x={150} y={650} scale={0.95} text="AUDIRA · SAINS" />
      <Occluder kind="post" />
    </>
  );
};

// c02: snowy plain, campfire, Neanderthal walking.
const SnowSet: React.FC = () => {
  const t = useT();
  const a = v(17.2), b = v(26.1);
  const wx = lerp(t, a, b, 230, 600);
  const fl = (i: number) => 1 + 0.18 * Math.sin(t * 9 + i * 2.1) + 0.1 * Math.sin(t * 15 + i);
  return (
    <>
      <Sky mood={MOODS.steel} sunX={180} sunY={560} sunR={110} />
      <Svg>
        <defs>
          <linearGradient id="snow" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#D8E3EE" /><stop offset="0.5" stopColor="#9FB1C4" /><stop offset="1" stopColor="#5A6C80" /></linearGradient>
          <radialGradient id="fireGlow"><stop offset="0" stopColor="#FFB050" stopOpacity="0.85" /><stop offset="0.4" stopColor="#E8702A" stopOpacity="0.35" /><stop offset="1" stopColor="#E8702A" stopOpacity="0" /></radialGradient>
          <linearGradient id="log" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#7A5232" /><stop offset="1" stopColor="#2E1C10" /></linearGradient>
        </defs>
        <path d="M0,1130 L140,1010 L260,1080 L400,960 L520,1060 L660,980 L800,1070 L940,990 L1080,1060 L1080,1220 L0,1220 Z" fill="#6E7E92" />
        <path d="M400,960 L440,1000 L420,1004 L460,1040 L520,1060 L400,1000 Z M140,1010 L170,1040 L120,1046 Z" fill="#E6EEF6" opacity={0.8} />
        <path d={`M0,1200 Q300,1160 600,1190 Q860,1215 1080,1185 L1080,${H} L0,${H} Z`} fill="url(#snow)" />
        {Array.from({ length: 12 }).map((_, i) => <path key={i} d={`M${-40 + i * 100},${1420 + (i % 3) * 120} q60,-30 120,0`} stroke="#E8F0F8" strokeWidth={5} fill="none" opacity={0.5} />)}
        {/* footprints behind the walker */}
        {Array.from({ length: 10 }).map((_, i) => { const fx = wx - 40 - i * 46; return fx > -20 ? <ellipse key={i} cx={fx} cy={1290 + (i % 2) * 14} rx={14} ry={5} fill="#5A6C80" opacity={0.6} /> : null; })}
        <circle cx={760} cy={1270} r={420} fill="url(#fireGlow)" />
        {/* fire */}
        <rect x={700} y={1300} width={130} height={20} rx={10} fill="url(#log)" transform="rotate(-12 765 1310)" />
        <rect x={700} y={1300} width={130} height={20} rx={10} fill="url(#log)" transform="rotate(14 765 1310)" />
        {[0, 1, 2].map((i) => <path key={i} d={`M${740 + i * 16},1305 Q${730 + i * 20},${1250 - 30 * fl(i)} ${762 + i * 6},${1200 - 60 * fl(i) + i * 20} Q${790 - i * 6},${1250 - 20 * fl(i)} ${780 + i * 8},1305 Z`} fill={["#E8602A", "#FFA040", "#FFE08A"][i]} opacity={0.95} />)}
        {Array.from({ length: 16 }).map((_, i) => { const u = ((t * 0.6 + i * 0.137) % 1); return <circle key={i} cx={765 + Math.sin(i * 3 + t * 2) * 30 * u} cy={1260 - u * 420} r={2.5} fill="#FFD080" opacity={1 - u} />; })}
        <Stocky x={wx} y={1288}><Figure x={wx} y={1288} h={400} pose="walk" phase={t * 0.85} contour={AMBER} glow={1.2} /></Stocky>
        <Stocky x={880} y={1284}><Figure x={880} y={1284} h={300} pose="crouch" contour={AMBER} glow={0.9} facing={-1} opacity={0.9} /></Stocky>
        {/* in-world brand post */}
        <rect x={120} y={1120} width={12} height={150} fill="#2E1C10" />
      </Svg>
      <BrandPlate x={170} y={1060} scale={0.95} text="AUDIRA · SAINS" />
      <Fog color="#B8C6D6" y={1180} h={220} opacity={0.4} />
      <Svg>
        {Array.from({ length: 130 }).map((_, i) => {
          const k = (i * 0.618) % 1, z = 0.4 + ((i * 0.37) % 1) * 0.9;
          const y = ((k * H + t * 90 * z) % (H + 40)) - 20;
          const x = ((i * 83) % W) + Math.sin(t * 0.9 + i) * 24 - t * 8 * z;
          return <circle key={i} cx={((x % W) + W) % W} cy={y} r={1.6 * z + 1} fill="#F2F6FA" opacity={0.45 + 0.4 * z} />;
        })}
      </Svg>
      <Occluder kind="rock" color="#0A0E14" />
    </>
  );
};

// c03: Denisova cave, flashlight on a finger bone -> DNA, misty figure with "?".
const CaveSet: React.FC = () => {
  const t = useT();
  const beam = lerp(t, v(26.3), v(27.1), 0, 1);
  const morph = lerp(t, v(29.8), v(31.2), 0, 1);
  const grow = lerp(t, v(30.2), v(32.0), 0, 1);
  const mist = lerp(t, v(31.4), v(32.4), 0, 1);
  return (
    <>
      <Svg>
        <defs>
          <radialGradient id="cave" cx="45%" cy="58%" r="70%"><stop offset="0" stopColor="#5A4C42" /><stop offset="0.45" stopColor="#2E2622" /><stop offset="1" stopColor="#0E0B0A" /></radialGradient>
          <linearGradient id="ledge" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#8A7A6A" /><stop offset="1" stopColor="#2A221C" /></linearGradient>
          <linearGradient id="beam" x1="1" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF4D8" stopOpacity="0.9" /><stop offset="1" stopColor="#FFF4D8" stopOpacity="0.1" /></linearGradient>
          <linearGradient id="bone2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#FFF6DE" /><stop offset="0.55" stopColor="#E2D0A4" /><stop offset="1" stopColor="#8A7450" /></linearGradient>
          <linearGradient id="stal" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#2A221C" /><stop offset="0.55" stopColor="#5E5044" /><stop offset="0.8" stopColor="#9A8A78" /><stop offset="1" stopColor="#3A302A" /></linearGradient>
          <linearGradient id="wallL" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#120E0C" /><stop offset="0.8" stopColor="#3E342C" /><stop offset="1" stopColor="#8A7A68" /></linearGradient>
          <linearGradient id="wallR" x1="1" y1="0" x2="0" y2="0"><stop offset="0" stopColor="#120E0C" /><stop offset="0.8" stopColor="#3E342C" /><stop offset="1" stopColor="#B8A488" /></linearGradient>
          <linearGradient id="ceil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#0C0908" /><stop offset="0.8" stopColor="#2C241E" /><stop offset="1" stopColor="#5A4C40" /></linearGradient>
          <radialGradient id="mouth3" cx="50%" cy="50%" r="50%"><stop offset="0" stopColor="#CFE6F4" stopOpacity="0.75" /><stop offset="0.5" stopColor="#7FA6C0" stopOpacity="0.3" /><stop offset="1" stopColor="#7FA6C0" stopOpacity="0" /></radialGradient>
          <GritDef id="caveGrit" freq={0.8} rgb={[0.75, 0.66, 0.55]} />
          <GritDef id="boneGrit" freq={1.6} rgb={[0.42, 0.32, 0.18]} />
        </defs>
        <rect width={W} height={H} fill="url(#cave)" />
        {/* daylight from the cave mouth, deep behind */}
        <ellipse cx={540} cy={640} rx={420} ry={260} fill="url(#mouth3)" />
        {/* ceiling with strata and rim-lit stalactites */}
        <path d="M0,0 L1080,0 L1080,420 Q900,380 820,470 Q700,560 560,480 Q420,400 300,520 Q180,640 0,560 Z" fill="url(#ceil)" />
        <path d="M0,0 L1080,0 L1080,420 Q900,380 820,470 Q700,560 560,480 Q420,400 300,520 Q180,640 0,560 Z" fill="#FFFFFF" filter="url(#caveGrit)" opacity={0.55} />
        {[200, 300, 380, 440].map((y, i) => <path key={y} d={`M0,${y + 60} Q300,${y - 40 + i * 20} 560,${y + 10} T1080,${y - 80}`} fill="none" stroke="#7A6A5A" strokeWidth={3} opacity={0.35} />)}
        <path d="M1080,420 Q900,380 820,470 Q700,560 560,480 Q420,400 300,520 Q180,640 0,560" fill="none" stroke="#C8B496" strokeWidth={5} opacity={0.55} />
        {[[120, 520, 150], [250, 470, 210], [400, 430, 170], [640, 500, 230], [760, 460, 150], [900, 400, 200], [1010, 410, 140]].map(([x, y, h], i) => (
          <g key={i}>
            <path d={`M${x - 34},${y - 20} Q${x - 10},${y + h * 0.5} ${x + 2},${y + h} Q${x + 12},${y + h * 0.5} ${x + 34},${y - 20} Z`} fill="url(#stal)" />
            <path d={`M${x - 34},${y - 20} Q${x - 10},${y + h * 0.5} ${x + 2},${y + h} Q${x + 12},${y + h * 0.5} ${x + 34},${y - 20} Z`} fill="#FFFFFF" filter="url(#caveGrit)" opacity={0.6} />
            <path d={`M${x + 34},${y - 20} Q${x + 12},${y + h * 0.5} ${x + 2},${y + h}`} fill="none" stroke="#E8D2A8" strokeWidth={4} opacity={0.75} />
          </g>
        ))}
        {/* side walls, rim lit toward the beam */}
        <path d="M0,1700 L0,620 Q90,700 140,860 Q190,1040 200,1300 L230,1700 Z" fill="url(#wallL)" />
        <path d="M1080,1700 L1080,560 Q990,680 960,860 Q930,1080 930,1300 L900,1700 Z" fill="url(#wallR)" />
        <path d="M0,1700 L0,620 Q90,700 140,860 Q190,1040 200,1300 L230,1700 Z M1080,1700 L1080,560 Q990,680 960,860 Q930,1080 930,1300 L900,1700 Z" fill="#FFFFFF" filter="url(#caveGrit)" opacity={0.6} />
        <path d="M0,620 Q90,700 140,860 Q190,1040 200,1300" fill="none" stroke="#C8B496" strokeWidth={5} opacity={0.5} />
        <path d="M1080,560 Q990,680 960,860 Q930,1080 930,1300" fill="none" stroke="#F2DCB0" strokeWidth={6} opacity={0.7} />
        {/* ledge */}
        <path d="M220,1170 Q480,1130 780,1160 L820,1240 Q500,1270 200,1250 Z" fill="url(#ledge)" />
        <path d="M220,1170 Q480,1130 780,1160 L820,1240 Q500,1270 200,1250 Z" fill="#FFFFFF" filter="url(#caveGrit)" opacity={0.6} />
        <path d="M220,1170 Q480,1130 780,1160" fill="none" stroke="#E8D2A8" strokeWidth={4} opacity={0.6} />
        {/* floor rubble */}
        <rect x={0} y={1250} width={W} height={H - 1250} fill="#1E1814" />
        {Array.from({ length: 24 }).map((_, i) => <ellipse key={i} cx={(i * 131) % W} cy={1320 + ((i * 59) % 500)} rx={30 + (i % 4) * 14} ry={12 + (i % 3) * 6} fill={i % 2 ? "#3A302A" : "#4A3E34"} />)}
        {/* flashlight beam from the upper right */}
        <path d="M1060,300 L1100,340 L640,1230 L330,1150 Z" fill="url(#beam)" opacity={0.38 * beam} style={{ mixBlendMode: "screen" }} />
        <ellipse cx={490} cy={1180} rx={190} ry={60} fill="#FFF0C8" opacity={0.28 * beam} />
        {/* finger bone */}
        <ellipse cx={470} cy={1120} rx={260} ry={110} fill={C.gold} opacity={0.22 * beam * (1 - morph)} style={{ filter: "blur(22px)" }} />
        <g opacity={1 - morph} transform="translate(470,1120) rotate(-8) scale(2.6)">
          <ellipse cx={0} cy={14} rx={62} ry={8} fill="#000" opacity={0.45} />
          <g stroke={C.gold} strokeWidth={5} opacity={0.5} style={{ filter: "blur(3px)" }}>
            <rect x={-44} y={-10} width={88} height={20} rx={10} fill="none" />
          </g>
          <rect x={-44} y={-10} width={88} height={20} rx={10} fill="url(#bone2)" stroke={C.gold} strokeWidth={1.6} />
          <ellipse cx={-44} cy={0} rx={14} ry={16} fill="url(#bone2)" stroke={C.gold} strokeWidth={1.6} />
          <ellipse cx={44} cy={0} rx={12} ry={14} fill="url(#bone2)" stroke={C.gold} strokeWidth={1.6} />
          <rect x={-44} y={-10} width={88} height={20} rx={10} fill="#FFFFFF" filter="url(#boneGrit)" opacity={0.8} />
          <path d="M-40,-8 Q0,-12 40,-8" fill="none" stroke="#FFFBEA" strokeWidth={2.4} opacity={0.9} />
          <circle r={50} fill={TEAL} opacity={0.5 * Math.sin(morph * Math.PI)} style={{ filter: "blur(10px)" }} />
        </g>
        {grow > 0 ? (
          <g opacity={grow}>
            <circle cx={470} cy={1000} r={170} fill={TEAL} opacity={0.12} />
            <Helix ax={470} ay={1150} bx={470} by={1150 - 520 * grow} amp={60} period={220} phase={t * 2.4} width={7} color={(u) => (u > 0.35 && u < 0.6 ? TEAL : "#F2E6C6")} />
          </g>
        ) : null}
        {/* misty unknown human */}
        <circle cx={790} cy={1080} r={200} fill={TEAL} opacity={0.16 * mist} style={{ filter: "blur(20px)" }} />
        <g opacity={0.82 * mist} style={{ filter: "blur(1.5px)" }}>
          <Figure x={790} y={1286} h={400} pose="wave" phase={t * 0.25} contour={TEAL} glow={2.2} facing={-1} />
        </g>
        <text x={790} y={850} textAnchor="middle" fontFamily="Anton" fontSize={210} fill={TEAL} opacity={lerp(t, v(32.2), v(32.7), 0, 1) * (0.85 + 0.15 * Math.sin(t * 4))}>?</text>
      </Svg>
      <Fog color="#9AB4C8" y={600} h={300} opacity={0.12} />
      <Fog color="#5A6A78" y={1080} h={420} opacity={0.24} />
      <Fog color="#0A0806" y={1480} h={360} opacity={0.6} />
      <Occluder kind="rock" side="right" color="#060504" />
      <Occluder kind="rock" side="left" color="#060504" />
    </>
  );
};

const DenisovaInset: React.FC<{ at: number; out: number }> = ({ at, out }) => {
  const a = useIn(at, 0.4) * useOut(out);
  return (
    <div style={{ position: "absolute", left: 590, top: 300, width: 420, height: 300, opacity: a, border: "4px solid #FFFFFF", outline: `4px solid ${TEAL}`, background: "#16324A", overflow: "hidden", boxShadow: `0 0 40px ${TEAL}88, 0 14px 40px rgba(0,0,0,.6)` }}>
      <svg width={420} height={300} viewBox="0 200 1080 772">
        <defs>
          <radialGradient id="insetbg" cx="50%" cy="50%" r="70%"><stop offset="0" stopColor="#3C6C92" /><stop offset="1" stopColor="#16324A" /></radialGradient>
          <linearGradient id="insetLand" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#B8D4E6" /><stop offset="1" stopColor="#7FA6C0" /></linearGradient>
        </defs>
        <rect x={0} y={200} width={1080} height={772} fill="url(#insetbg)" />
        <path d={SIBERIA_ALTAI} fill="url(#insetLand)" stroke="#FFFFFF" strokeWidth={8} strokeLinejoin="round" />
        <path d={ALTAI_RIDGE} fill="none" stroke="#3A4A58" strokeWidth={9} opacity={0.85} />
        <path d={OB_RIVER} fill="none" stroke="#1E78C8" strokeWidth={9} opacity={0.95} />
        <MapPin p={DENISOVA_CAVE} at={at + 0.3} color={TEAL} r={34} />
        
      </svg>
    </div>
  );
};

// c04 map of Indonesia + Luzon on one canvas, driven by a view.
type View = { s: number; tx: number; ty: number };
const viewOn = (p: Pin, s: number, tx: number, ty: number): View => ({ s, tx: tx - p.x * s, ty: ty - p.y * s });
const IndoMap: React.FC<{ view: View; blur?: number; pinAt: number; luzonAt: number }> = ({ view, blur = 0, pinAt, luzonAt }) => (
  <>
    <MapBg />
    <Svg style={{ filter: blur > 0.3 ? `blur(${blur}px)` : undefined }}>
      <LandDefs />
      <g transform={`translate(${view.tx},${view.ty}) scale(${view.s})`}>
        {Object.values(INDONESIA).map((d, i) => <Land key={`i${i}`} d={d} sw={3 / view.s} />)}
        {Object.values(LUZON).map((d, i) => <Land key={`l${i}`} d={d} sw={3 / view.s} />)}
        <text x={180} y={980} fontFamily="BarlowX" fontSize={40} fill="#A8D0EA" opacity={0.5} letterSpacing={8}>SAMUDRA HINDIA</text>
        <MapPin p={LIANG_BUA} at={pinAt} r={18 / Math.sqrt(view.s)} />
        <MapPin p={LUZON_PIN} at={luzonAt} r={18 / Math.sqrt(view.s)} color="#F2E2B8" />
      </g>
    </Svg>
  </>
);
const IndoDive: React.FC = () => {
  const t = useT();
  const p = lerp(t, v(35.8), v(38.6), 0, 1);
  const s = 1 + 1.3 * p;
  const end = viewOn(LIANG_BUA, s, 540, 980);
  return <IndoMap view={{ s, tx: end.tx * p, ty: end.ty * p + 60 * (1 - p) }} pinAt={v(36.6)} luzonAt={999} />;
};
const LuzonWhip: React.FC = () => {
  const t = useT();
  const k = lerp(t, v(47.9), v(48.4), 0, 1);
  const A = viewOn(LIANG_BUA, 2.3, 540, 980), B = viewOn(LUZON_PIN, 2.0, 540, 1000);
  const push = 1 + Math.max(0, t - v(48.4)) * 0.03;
  const s = (A.s + (B.s - A.s) * k) * push;
  const view = { s, tx: (A.tx + (B.tx - A.tx) * k) * push + 540 * (1 - push), ty: (A.ty + (B.ty - A.ty) * k) * push + 1000 * (1 - push) };
  return <IndoMap view={view} blur={Math.sin(k * Math.PI) * 14} pinAt={0} luzonAt={v(48.3)} />;
};

// c04b: Flores forest, Liang Bua cave mouth, small human beside a ruler.
const FloresSet: React.FC = () => {
  const t = useT();
  const rise = lerp(t, v(41.2), v(42.0), 0, 1);
  const pxcm = 230 / 106;
  const rulerH = 120 * pxcm * rise;
  const foot = 1290;
  return (
    <>
      <Sky mood={MOODS.noon} sunX={150} sunY={420} sunR={200} />
      <Svg>
        <defs>
          <linearGradient id="lime" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#C8BBA0" /><stop offset="0.5" stopColor="#8E8270" /><stop offset="1" stopColor="#4A4236" /></linearGradient>
          <radialGradient id="mouth" cx="50%" cy="70%" r="60%"><stop offset="0" stopColor="#1A120C" /><stop offset="1" stopColor="#3A2E22" /></radialGradient>
          <linearGradient id="wood" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#E2BC74" /><stop offset="1" stopColor="#A57836" /></linearGradient>
          <linearGradient id="soil" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#5A4628" /><stop offset="1" stopColor="#22180E" /></linearGradient>
        </defs>
        {/* limestone cliff with strata */}
        <path d="M230,1380 L260,880 Q300,620 420,560 Q600,480 800,520 Q980,560 1080,640 L1080,1380 Z" fill="url(#lime)" />
        {Array.from({ length: 8 }).map((_, i) => <path key={i} d={`M${280 + i * 6},${640 + i * 90} Q640,${600 + i * 92} 1080,${660 + i * 88}`} stroke="#5E5446" strokeWidth={3} fill="none" opacity={0.5} />)}
        <path d="M430,1380 L440,1040 Q470,860 610,840 Q760,840 800,1020 L820,1380 Z" fill="url(#mouth)" />
        <path d="M440,1040 Q470,860 610,840 Q760,840 800,1020" stroke="#E8DCC0" strokeWidth={4} fill="none" opacity={0.5} />
        {/* canopy (back) */}
        {Array.from({ length: 14 }).map((_, i) => <ellipse key={i} cx={-40 + i * 90} cy={470 + (i % 3) * 50} rx={120} ry={70} fill={i % 2 ? "#1E3A22" : "#2A4A2A"} opacity={0.9} />)}
        {/* ground */}
        <path d={`M0,1280 Q540,1262 1080,1290 L1080,${H} L0,${H} Z`} fill="url(#soil)" />
        {Array.from({ length: 30 }).map((_, i) => <path key={i} d={`M${i * 38},${1320 + (i % 5) * 70} q8,-30 16,0`} stroke="#3E5A2A" strokeWidth={4} fill="none" />)}
        {/* small human + ruler */}
        <Figure x={480} y={foot} h={230} pose="stand" contour="#F2E2B8" glow={1.2} angles={{ head: -4, uaA: 14 }} />
        <rect x={560} y={foot - rulerH} width={34} height={rulerH} fill="url(#wood)" stroke="#5A3E1A" strokeWidth={2} />
        {Array.from({ length: 13 }).map((_, i) => { const y = foot - i * 10 * pxcm; return y >= foot - rulerH - 0.5 ? <line key={i} x1={560} y1={y} x2={560 + (i % 5 === 0 ? 24 : 14)} y2={y} stroke="#3A2810" strokeWidth={2} /> : null; })}
        <line x1={470} y1={foot - 230} x2={600} y2={foot - 230} stroke={C.gold} strokeWidth={4} strokeDasharray="10 8" opacity={lerp(t, v(42.0), v(42.4), 0, 1)} />
      </Svg>
      <Rays id="flores" sx={150} sy={420} xs={[360, 560, 760, 960]} y1={1380} color="#FFF0C0" o={0.15} />
      <Fog color="#C8C0A0" y={1260} h={260} opacity={0.3} />
      <BrandPlate x={170} y={1100} scale={0.95} text="AUDIRA · SAINS" />
      <Occluder kind="leaves" color="#06100A" />
      <Occluder kind="leaves" side="right" color="#06100A" />
    </>
  );
};

// c05: world map, out of Africa, meeting zones, footprints and bloom.
const ARROW_MAIN = "M468,920 C520,860 540,780 560,720";
const ARROW_WEST = "M560,720 C520,690 480,664 452,646";
const ARROW_EAST = "M560,720 C640,700 740,740 820,790 C900,840 960,920 1004,984";
const WorldSet: React.FC = () => {
  const t = useT();
  const pM = lerp(t, v(52.8), v(54.4), 0, 1);
  const pW = lerp(t, v(54.2), v(55.4), 0, 1);
  const pE = lerp(t, v(54.6), v(56.6), 0, 1);
  const zA = lerp(t, v(53.4), v(54.2), 0, 1), zT = lerp(t, v(54.4), v(55.2), 0, 1);
  const bloom = lerp(t, v(58.6), v(60.0), 0, 1);
  const trail = (from: Pin, to: Pin, at: number, color: string, key: string) => (
    <g key={key}>
      {Array.from({ length: 7 }).map((_, i) => {
        const u = (i + 1) / 8;
        if (t < at + i * 0.22) return null;
        const x = from.x + (to.x - from.x) * u, y = from.y + (to.y - from.y) * u;
        const ang = (Math.atan2(to.y - from.y, to.x - from.x) * 180) / Math.PI + 90;
        const side = i % 2 ? 8 : -8;
        return <ellipse key={i} cx={x} cy={y} rx={5} ry={9} transform={`rotate(${ang} ${x} ${y}) translate(${side},0)`} fill={color} opacity={0.95} />;
      })}
    </g>
  );
  return (
    <>
      <MapBg />
      <Svg>
        <LandDefs />
        <defs>
          <radialGradient id="zA"><stop offset="0" stopColor={AMBER} stopOpacity="0.6" /><stop offset="1" stopColor={AMBER} stopOpacity="0" /></radialGradient>
          <radialGradient id="zT"><stop offset="0" stopColor={TEAL} stopOpacity="0.55" /><stop offset="1" stopColor={TEAL} stopOpacity="0" /></radialGradient>
          <radialGradient id="bl"><stop offset="0" stopColor="#FFF6DA" stopOpacity="1" /><stop offset="0.4" stopColor="#FFD58A" stopOpacity="0.5" /><stop offset="1" stopColor="#FFD58A" stopOpacity="0" /></radialGradient>
        </defs>
        <g transform="translate(520,800) scale(0.8) translate(-520,-800)">
        {Object.values(WORLD).map((d, i) => <Land key={i} d={d} />)}
        <circle cx={WORLD_PINS.neanderthal.x} cy={WORLD_PINS.neanderthal.y} r={190 * zA} fill="url(#zA)" />
        <circle cx={WORLD_PINS.denisova.x} cy={WORLD_PINS.denisova.y} r={210 * zT} fill="url(#zT)" />
        {[ARROW_MAIN, ARROW_WEST, ARROW_EAST].map((d, i) => (
          <g key={i}>
            <path d={d} pathLength={1} fill="none" stroke="#FFFFFF" strokeWidth={22} opacity={0.15} strokeDasharray="1 1" strokeDashoffset={1 - [pM, pW, pE][i]} strokeLinecap="round" />
            <path d={d} pathLength={1} fill="none" stroke="#FFFFFF" strokeWidth={9} strokeDasharray="1 1" strokeDashoffset={1 - [pM, pW, pE][i]} strokeLinecap="round" />
          </g>
        ))}
        {pW >= 1 ? <path d="M452,646 l30,-2 l-14,26 Z" fill="#FFFFFF" /> : null}
        {pE >= 1 ? <path d="M1004,984 l-6,-30 l26,12 Z" fill="#FFFFFF" /> : null}
        {/* two footprint trails meet: sapiens (white) and the locals */}
        {trail({ x: 600, y: 860 }, WORLD_PINS.meetWest, v(56.6), "#FFFFFF", "w1")}
        {trail({ x: 380, y: 600 }, WORLD_PINS.meetWest, v(56.8), AMBER, "w2")}
        {trail({ x: 700, y: 900 }, WORLD_PINS.meetEast, v(57.2), "#FFFFFF", "e1")}
        {trail({ x: 860, y: 640 }, WORLD_PINS.meetEast, v(57.4), TEAL, "e2")}
        {bloom > 0 ? [WORLD_PINS.meetWest, WORLD_PINS.meetEast].map((p, i) => (
          <g key={i} style={{ mixBlendMode: "screen" }}>
            <circle cx={p.x} cy={p.y} r={40 + 140 * bloom} fill="url(#bl)" opacity={0.9} />
            <circle cx={p.x} cy={p.y} r={30 + 200 * bloom} fill="none" stroke="#FFE6B0" strokeWidth={4} opacity={1 - bloom} />
          </g>
        )) : null}
        <MapPin p={WORLD_PINS.origin} at={v(52.6)} />
        </g>
      </Svg>
      <Fog color="#6EA8D0" y={380} h={300} opacity={0.08} />
      <Fog color="#0A1622" y={1180} h={420} opacity={0.5} />
      <div style={{ position: "absolute", left: 140, top: 770, opacity: zA, fontFamily: "BarlowX", fontSize: 44, color: AMBER, letterSpacing: 3, textShadow: "0 3px 12px #000" }}>NEANDERTHAL</div>
      <div style={{ position: "absolute", left: 640, top: 520, opacity: zT, fontFamily: "BarlowX", fontSize: 44, color: TEAL, letterSpacing: 3, textShadow: "0 3px 12px #000" }}>DENISOVA</div>
      <div style={{ position: "absolute", left: 360, top: 1000, opacity: pM, fontFamily: "BarlowX", fontSize: 44, color: C.cream, letterSpacing: 3, textShadow: "0 3px 12px #000" }}>SAPIENS</div>
      <BrandPlate x={170} y={1150} scale={0.95} text="AUDIRA · SAINS" />
      <Occluder kind="post" side="right" color="#04080D" />
      <Occluder kind="rock" side="left" color="#04080D" />
    </>
  );
};

// c06: giant DNA helix with amber/teal segments, flowing into a body.
const HelixSet: React.FC = () => {
  const t = useT();
  const x1 = lerp(t, v(72.2), v(73.4), 1160, 830);
  const body = lerp(t, v(72.4), v(73.4), 0, 1);
  const seg = (u: number) => {
    const q = (((u - t * 0.04) % 1) + 1) % 1;
    if (t > v(65.0) && ((q > 0.12 && q < 0.2) || (q > 0.62 && q < 0.68))) return AMBER;
    if (t > v(69.5) && q > 0.38 && q < 0.48) return TEAL;
    return "#CFE3F4";
  };
  return (
    <>
      <Svg>
        <defs>
          <radialGradient id="lab" cx="30%" cy="30%" r="90%"><stop offset="0" stopColor="#2E4A62" /><stop offset="0.6" stopColor="#14222E" /><stop offset="1" stopColor="#070C12" /></radialGradient>
          <linearGradient id="floor6" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#1E3040" /><stop offset="1" stopColor="#0A1018" /></linearGradient>
        </defs>
        <rect width={W} height={H} fill="url(#lab)" />
        {Array.from({ length: 18 }).map((_, i) => <circle key={i} cx={(i * 197 + t * 6 * (1 + (i % 3))) % W} cy={300 + ((i * 311) % 900)} r={20 + (i % 4) * 16} fill={i % 3 ? "#6EC8FF" : "#F5B54A"} opacity={0.08} style={{ filter: "blur(6px)" }} />)}
        <rect x={0} y={1260} width={W} height={H - 1260} fill="url(#floor6)" />
        <line x1={0} y1={1260} x2={W} y2={1260} stroke="#6EC8FF" strokeWidth={2} opacity={0.35} />
        {/* floor reflection */}
        <g transform="translate(0,2520) scale(1,-1)" opacity={0.16}>
          <Helix ax={-80} ay={1060} bx={x1} by={1060} amp={130} period={320} phase={t * 2} color={seg} width={10} />
        </g>
        <Helix ax={-80} ay={1060} bx={x1} by={1060} amp={130} period={320} phase={t * 2} color={seg} width={10} />
        {body > 0 ? (
          <g opacity={body}>
            <circle cx={862} cy={1030} r={250} fill="#F5B54A" opacity={0.18} style={{ filter: "blur(20px)" }} />
            <circle cx={862} cy={1000} r={140} fill="#FFE2A0" opacity={0.14} style={{ filter: "blur(14px)" }} />
            <Figure x={870} y={1288} h={470} pose="stand" contour={C.gold} glow={2.4} fill="#0B1218" angles={{ uaA: 24, uaB: -24, faA: 10, faB: -10 }} />
            <Helix ax={866} ay={1120} bx={866} by={935} amp={22} period={90} phase={t * 3} color={seg} width={4} n={40} />
          </g>
        ) : null}
      </Svg>
      <Rays id="lab" sx={160} sy={240} xs={[300, 560, 820]} y1={1300} color="#BFE6FF" o={0.1} />
      <Fog color="#6EC8FF" y={760} h={360} opacity={0.07} />
      <Fog color="#2E4A62" y={1250} h={200} opacity={0.4} />
      <Fog color="#0A1620" y={1480} h={320} opacity={0.6} />
      <Occluder kind="post" color="#03070B" />
      <Occluder kind="rock" side="right" color="#03070B" />
    </>
  );
};

// c07a: branching timeline, branches go dark one by one; gold branch stays.
const BRANCHES = [
  { name: "NEANDERTHAL", color: AMBER, d: "M540,1240 C460,1120 360,1040 260,900", tip: { x: 260, y: 900 }, die: 78.3 },
  { name: "DENISOVA", color: TEAL, d: "M540,1120 C620,1020 760,960 840,860", tip: { x: 840, y: 860 }, die: 79.8 },
  { name: "FLORESIENSIS", color: "#EBDDBE", d: "M540,1330 C420,1300 260,1260 150,1180", tip: { x: 150, y: 1180 }, die: 81.0 },
  { name: "LUZONENSIS", color: "#EBDDBE", d: "M540,1290 C660,1260 820,1220 930,1130", tip: { x: 930, y: 1130 }, die: 82.2 },
];
const TreeSet: React.FC = () => {
  const t = useT();
  const grow = lerp(t, v(76.2), v(77.6), 0, 1);
  return (
    <>
      <Sky mood={MOODS.amber} sunX={760} sunY={520} sunR={200} />
      <Rays id="tree" sx={760} sy={520} xs={[200, 460, 980]} y1={1500} color="#FFD58A" o={0.12} />
      <Svg>
        <defs>
          <linearGradient id="bark" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#3A2414" /><stop offset="0.5" stopColor="#7A5030" /><stop offset="1" stopColor="#2A1A0E" /></linearGradient>
          <linearGradient id="earth7" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3A2214" /><stop offset="1" stopColor="#120A06" /></linearGradient>
        </defs>
        {/* era ticks */}
        {[["300 RB", 1360], ["100 RB", 1180], ["40 RB", 980], ["KINI", 640]].map(([l, y]) => (
          <g key={l as string}><line x1={40} y1={y as number} x2={110} y2={y as number} stroke="#F6E9CF" strokeWidth={3} opacity={0.6} /><text x={40} y={(y as number) - 12} fontFamily="BarlowX" fontSize={40} fill="#F6E9CF" opacity={0.75}>{l}</text></g>
        ))}
        <path d={`M0,1440 Q540,1400 1080,1440 L1080,${H} L0,${H} Z`} fill="url(#earth7)" />
        {Array.from({ length: 7 }).map((_, i) => <path key={i} d={`M540,1440 C${500 + i * 14},1520 ${300 + i * 70},1580 ${120 + i * 140},${1700 + (i % 2) * 80}`} stroke="#5A3A20" strokeWidth={8 - i * 0.6} fill="none" opacity={0.7} />)}
        <path d="M520,1450 L530,1100 L550,1100 L560,1450 Z" fill="url(#bark)" />
        {BRANCHES.map((b, i) => {
          const dead = lerp(t, v(b.die), v(b.die + 0.6), 0, 1);
          const col = interpolateColor(b.color, "#3A3430", dead);
          return (
            <g key={b.name}>
              <path d={b.d} pathLength={1} fill="none" stroke={col} strokeWidth={14} strokeLinecap="round" strokeDasharray="1 1" strokeDashoffset={1 - grow} opacity={1 - 0.55 * dead} />
              <g opacity={grow * (1 - 0.75 * dead)}>
                <Figure x={b.tip.x} y={b.tip.y} h={90} pose={(["walk", "stand", "stand", "walk"] as Pose[])[i]} phase={0.2} contour={col} glow={0.6 * (1 - dead)} />
              </g>
              <text x={b.tip.x} y={b.tip.y + 54} textAnchor="middle" fontFamily="BarlowX" fontSize={40} fill={col} opacity={grow * (1 - 0.5 * dead)} letterSpacing={2}>{b.name}</text>
              {dead > 0.5 ? <text x={b.tip.x + 60} y={b.tip.y - 40} fontFamily="Anton" fontSize={54} fill="#8A7A6A">†</text> : null}
            </g>
          );
        })}
        {/* gold sapiens branch to the present */}
        <path d="M540,1100 C560,960 600,820 700,660" pathLength={1} fill="none" stroke={C.gold} strokeWidth={30} opacity={0.25} strokeDasharray="1 1" strokeDashoffset={1 - grow} strokeLinecap="round" />
        <path d="M540,1100 C560,960 600,820 700,660" pathLength={1} fill="none" stroke={C.gold} strokeWidth={16} strokeDasharray="1 1" strokeDashoffset={1 - grow} strokeLinecap="round" />
        <g opacity={grow}><Figure x={700} y={650} h={110} pose="stand" contour={C.gold} glow={1.4} /></g>
        <text x={760} y={640} fontFamily="BarlowX" fontSize={40} fill={C.gold} opacity={grow} letterSpacing={2}>SAPIENS</text>
      </Svg>
      <Fog color="#B8642E" y={1400} h={200} opacity={0.35} />
      <Occluder kind="leaves" side="right" color="#0A0604" />
    </>
  );
};
function interpolateColor(a: string, b: string, k: number) {
  const pa = [1, 3, 5].map((i) => parseInt(a.slice(i, i + 2), 16)), pb = [1, 3, 5].map((i) => parseInt(b.slice(i, i + 2), 16));
  return `rgb(${pa.map((x, i) => Math.round(x + (pb[i] - x) * k)).join(",")})`;
}

// c07b: a child looks into a mirror; the reflection fills with glowing DNA.
const MirrorSet: React.FC = () => {
  const t = useT();
  const dna = lerp(t, v(87.8), v(91.5), 0, 1);
  const mx = 700, my = 940, rx = 190, ry = 300;
  return (
    <>
      <Svg>
        <defs>
          <linearGradient id="wall" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6A4A30" /><stop offset="0.5" stopColor="#3A2818" /><stop offset="1" stopColor="#1A120A" /></linearGradient>
          <linearGradient id="glass" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#7A90A4" /><stop offset="0.5" stopColor="#3A4C5E" /><stop offset="1" stopColor="#1E2A36" /></linearGradient>
          <linearGradient id="frame" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#E8C27A" /><stop offset="0.5" stopColor="#8A5E2A" /><stop offset="1" stopColor="#4A3014" /></linearGradient>
          <linearGradient id="planks" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#6A4426" /><stop offset="1" stopColor="#24160C" /></linearGradient>
          <GritDef id="glassGrit" freq={0.6} rgb={[0.85, 0.92, 1]} />
          <GritDef id="woodGrit" freq={0.5} rgb={[0.2, 0.12, 0.05]} />
          <linearGradient id="streak" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor="#FFFFFF" stopOpacity="0" /><stop offset="0.46" stopColor="#FFFFFF" stopOpacity="0.22" /><stop offset="0.52" stopColor="#FFFFFF" stopOpacity="0.04" /><stop offset="0.6" stopColor="#FFFFFF" stopOpacity="0.15" /><stop offset="1" stopColor="#FFFFFF" stopOpacity="0" /></linearGradient>
          <clipPath id="mirrorClip"><ellipse cx={mx} cy={my} rx={rx - 8} ry={ry - 8} /></clipPath>
        </defs>
        <rect width={W} height={H} fill="url(#wall)" />
        {/* window light from the left */}
        <path d="M60,420 L300,420 L300,860 L60,860 Z" fill="#FFE0A0" opacity={0.55} />
        <path d="M180,420 L180,860 M60,640 L300,640" stroke="#3A2414" strokeWidth={12} />
        {/* floor */}
        <path d={`M0,1290 L1080,1290 L1080,${H} L0,${H} Z`} fill="url(#planks)" />
        <path d={`M0,1290 L1080,1290 L1080,${H} L0,${H} Z`} fill="#FFFFFF" filter="url(#woodGrit)" opacity={0.7} />
        {Array.from({ length: 9 }).map((_, i) => <line key={i} x1={540 + (i - 4) * 60} y1={1290} x2={540 + (i - 4) * 300} y2={H} stroke="#1A0E06" strokeWidth={3} opacity={0.6} />)}
        <ellipse cx={mx} cy={1296} rx={230} ry={22} fill="#000" opacity={0.4} />
        {/* mirror */}
        <rect x={mx - 14} y={my + ry - 10} width={28} height={64} fill="url(#frame)" />
        <ellipse cx={mx} cy={my} rx={rx + 14} ry={ry + 14} fill="url(#frame)" />
        <ellipse cx={mx} cy={my} rx={rx} ry={ry} fill="url(#glass)" stroke="#2A1A0A" strokeWidth={4} />
        <ellipse cx={mx} cy={my} rx={rx} ry={ry} fill="#FFFFFF" filter="url(#glassGrit)" opacity={0.18} />
        <ellipse cx={mx} cy={my} rx={rx} ry={ry} fill="url(#streak)" />
        <g clipPath="url(#mirrorClip)">
          <circle cx={mx - 20} cy={my + 60} r={220 * dna} fill={C.gold} opacity={0.22} />
          <Figure x={mx - 30} y={my + 250} h={300} pose="stand" contour={C.gold} glow={1 + dna} fill={dna > 0 ? "rgba(7,8,11,.55)" : "#07080B"} facing={-1} />
          {dna > 0 ? (
            <g opacity={dna}>
              <Helix ax={mx - 34} ay={my + 170} bx={mx - 34} by={my + 170 - 210 * dna} amp={20} period={80} phase={t * 3} width={4} n={40} color={(u) => (u < 0.33 ? AMBER : u < 0.66 ? TEAL : C.gold)} />
              {Array.from({ length: 24 }).map((_, i) => { const u = ((t * 0.3 + i * 0.13) % 1); return <circle key={i} cx={mx - 34 + Math.sin(i * 2 + t) * 60} cy={my + 220 - u * 300} r={3} fill={i % 3 ? C.gold : TEAL} opacity={(1 - u) * dna} />; })}
            </g>
          ) : null}
          <path d={`M${mx - 160},${my - 200} L${mx - 60},${my - 300} L${mx + 40},${my - 300} L${mx - 120},${my - 100} Z`} fill="#FFFFFF" opacity={0.12} />
        </g>
        {/* the child */}
        <circle cx={400} cy={1130} r={190} fill={C.gold} opacity={0.14} style={{ filter: "blur(18px)" }} />
        <Figure x={400} y={1288} h={320} pose="stand" contour={C.gold} glow={1.9} angles={{ head: 6, uaA: 30, faA: 30 }} />
      </Svg>
      <Rays id="win" sx={180} sy={640} xs={[520, 760, 980]} y1={1500} color="#FFE6B0" o={0.14} />
      <Fog color="#7A5030" y={1300} h={240} opacity={0.3} />
      <BrandPlate x={540} y={540} scale={0.95} text="AUDIRA · SAINS" />
      <Occluder kind="curtain" color="#0A0604" />
    </>
  );
};

// ---------- film ----------
const Stage: React.FC = () => {
  const t = useT();
  return (
    <AbsoluteFill style={{ background: "#05070D" }}>
      {/* c00 Hook */}
      <Shot a={0} b={v(8.0)} cam={{ s: [1.0, 1.12] }} hud={<Headline at={0} top={252} text="DULU: BANYAK JENIS MANUSIA" size={112} />}>
        <HookSet />
      </Shot>

      {/* c01 Jebel Irhoud */}
      <Shot a={v(8.0)} b={v(12.0)} cam={{ s: [1.0, 1.06], x: [10, -10] }} hud={<NameTag at={v(9.7)} out={v(11.0)} x={600} y={950} name="JEBEL IRHOUD" sub="MAROKO" />}>
        <IrhoudMap />
      </Shot>
      <Shot a={v(12.0)} b={v(17.2)} wipe cam={{ s: [1.02, 1.12], y: [0, -20] }}>
        <SkullTable />
      </Shot>
      <Counter at={v(11.16)} out={v(16.9)} roll={1.44} to={315000} label="TAHUN LALU" top={290} size={190} />

      {/* c02 Neanderthal */}
      <Shot a={v(17.2)} b={v(26.1)} cam={{ s: [1.04, 1.1], x: [40, -50] }} hud={<NameTag at={v(18.6)} out={v(25.6)} x={80} y={300} name="NEANDERTHAL" sub="EROPA & ASIA" color={AMBER} />}>
        <SnowSet />
      </Shot>

      {/* c03 Denisova */}
      <Shot a={v(26.1)} b={v(35.6)} cam={{ s: [1.0, 1.14], x: [-20, 20] }} hud={<>
        <NameTag at={v(26.5)} out={v(35.2)} x={80} y={300} name="GUA DENISOVA" sub="SIBERIA" color={TEAL} />
        <DenisovaInset at={v(26.8)} out={v(32.0)} />
        <BigDate at={v(32.2)} out={v(35.2)} top={470} small="DNA DIBACA" big="2010" size={84} color={TEAL} />
      </>}>
        <CaveSet />
      </Shot>

      {/* c04 Flores + Luzon */}
      <Shot a={v(35.6)} b={v(39.0)} cam={{ s: [1.0, 1.05] }} hud={<NameTag at={v(37.0)} x={580} y={1010} name="FLORES" sub="INDONESIA" />}>
        <IndoDive />
      </Shot>
      <Shot a={v(39.0)} b={v(47.9)} cam={{ s: [1.02, 1.12], x: [30, -20] }} hud={<>
        <Chip at={v(42.0)} out={v(44.9)} x={640} y={1010} text="106 CM" />
        <BigDate at={v(45.2)} out={v(47.7)} small="LIANG BUA · FLORES" big="100.000–60.000 TAHUN" size={92} />
      </>}>
        <FloresSet />
      </Shot>
      <Shot a={v(47.9)} b={v(52.4)} cam={{ s: [1.0, 1.06], y: [10, -10] }} hud={<Card at={v(48.2)} out={v(52.1)} top={300} title="HOMO LUZONENSIS" lines={["Pulau Luzon, Filipina"]} color="#F2E2B8" />}>
        <LuzonWhip />
      </Shot>

      {/* c05 out of Africa */}
      <Shot a={v(52.4)} b={v(62.6)} cam={{ s: [1.0, 1.12], x: [20, -30] }} hud={<Headline at={v(57.4)} out={v(62.3)} top={252} text="BERTEMU & PUNYA ANAK" size={98} />}>
        <WorldSet />
      </Shot>

      {/* c06 DNA */}
      <Shot a={v(62.6)} b={v(76.1)} cam={{ s: [1.02, 1.14], x: [-30, 30] }} hud={<>
        <StatBar at={v(65.25)} out={v(75.8)} top={260} lo={1} hi={4} label={"DNA NEANDERTHAL · luar Afrika"} color={AMBER} />
        <StatBar at={v(69.7)} out={v(75.8)} top={540} lo={4} hi={6} label={"DNA DENISOVA · Papua & Melanesia"} color={TEAL} />
      </>}>
        <HelixSet />
      </Shot>

      {/* c07 timeline -> mirror */}
      <Shot a={v(76.1)} b={v(84.6)} cam={{ s: [1.0, 1.14], x: [0, -50], y: [0, 30] }} hud={<BigDate at={v(77.8)} out={v(82.6)} small="NEANDERTHAL PUNAH" big="±40.000 TAHUN LALU" size={100} color={AMBER} />}>
        <TreeSet />
      </Shot>
      <Shot a={v(84.6)} b={EVOLUSI_SECONDS} cam={{ s: [1.0, 1.16], x: [-20, 30] }} hud={<Headline at={v(88.0)} out={EVOLUSI_SECONDS - 3.2} top={252} text="JEJAK MEREKA ADA DI DALAM DIRIMU" size={96} />}>
        <MirrorSet />
      </Shot>

      <Finish vignette={0.55} />
      <Grain />
      {t < EVOLUSI_SECONDS - 3 ? <Karaoke /> : null}
      <Tint color="#FFFFFF" o={0} />
    </AbsoluteFill>
  );
};

export const EvolusiFilm: React.FC = () => {
  useFonts();
  const { width } = useVideoConfig();
  const k = width / W;
  return (
    <AbsoluteFill style={{ background: "#05070D" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: W, height: H, transform: `scale(${k})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <Stage />
      </div>
      <AudiraOutro code="SAINS" />
      <AudiraSignature seed="evolusi-manusia" handle="@AudiraSains" scale={1.45} handleScale={1.15} anchors={WM_ANCHORS} />
    </AbsoluteFill>
  );
};
