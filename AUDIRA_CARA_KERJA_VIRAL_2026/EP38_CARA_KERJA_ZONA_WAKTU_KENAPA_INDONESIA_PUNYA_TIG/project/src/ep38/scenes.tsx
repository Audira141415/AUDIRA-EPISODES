// EP38 Zona Waktu — scenes S1–S7. Each gets global t (s) and local lt (s since scene start), draws in 1080 × 1920.
// PAPERWORLD: key light upper-left (Rays + LightPool), long cast shadows via P/Layered, cream haze between BG and MG,
// blurred FG paper at the bottom corners (DOF), camera never parks. Safe zone: callouts y 300–420, caption plate
// 1246–1358, bottom 380 px free of text. No real faces, logos or landmarks (rule 15).
import React from "react";
import { C, P, PaperDefs, Layered, Mountain, LightPool, Rays, Figure, blob, circle, ellipse, rect, wave, waveLine, hash, ramp, ease, easeOut, lerp, mix } from "./pieces";

export type SceneProps = { t: number; lt: number };

const Frame: React.FC<{ children: React.ReactNode; bg: [string, string]; id: string; vig?: number }> = ({ children, bg, id, vig = 0.42 }) => (
  <svg width={1080} height={1920} viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
    <PaperDefs />
    <defs>
      <filter id="pdof" x="-40%" y="-40%" width="180%" height="180%"><feGaussianBlur stdDeviation="9" /></filter>
      <filter id="pbg" x="-10%" y="-10%" width="120%" height="120%"><feGaussianBlur stdDeviation="2.2" /></filter>
      <linearGradient id={`bg-${id}`} x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor={bg[0]} />
        <stop offset="0.75" stopColor={bg[1]} />
      </linearGradient>
      <radialGradient id={`vig-${id}`} cx="0.5" cy="0.44" r="0.75">
        <stop offset="0.5" stopColor="#3A2614" stopOpacity="0" />
        <stop offset="1" stopColor="#3A2614" stopOpacity={vig} />
      </radialGradient>
    </defs>
    <rect width={1080} height={1920} fill={`url(#bg-${id})`} />
    {children}
    <defs>
      <radialGradient id={`key-${id}`} cx="0.12" cy="0.08" r="0.85">
        <stop offset="0" stopColor="#FFF4DE" stopOpacity="0.5" />
        <stop offset="0.45" stopColor="#FFE9C2" stopOpacity="0.12" />
        <stop offset="1" stopColor="#FFE9C2" stopOpacity="0" />
      </radialGradient>
      <linearGradient id={`fall-${id}`} x1="0.1" y1="0.05" x2="0.95" y2="1">
        <stop offset="0.5" stopColor="#2A1608" stopOpacity="0" />
        <stop offset="1" stopColor="#2A1608" stopOpacity="0.34" />
      </linearGradient>
    </defs>
    <rect width={1080} height={1920} fill={`url(#key-${id})`} />
    <rect width={1080} height={1920} fill={`url(#fall-${id})`} />
    <rect width={1080} height={1920} fill={`url(#vig-${id})`} />
  </svg>
);

const cam = (s: number, ox: number, oy: number, tx = 0, ty = 0, rot = 0) =>
  `translate(${ox + tx},${oy + ty}) rotate(${rot}) scale(${s}) translate(${-ox},${-oy})`;
const sway = (t: number, a = 1) => Math.sin(t * 0.7) * 0.5 * a;

/** Cream haze sheet between BG and MG. */
const Haze: React.FC<{ op?: number; y?: number }> = ({ op = 0.4, y = 0 }) => (
  <rect x={-100} y={y} width={1280} height={2100} fill={C.cream} opacity={op} />
);

/** Sharp paper diorama ground (two parallax strips, trees, tufts) filling the lower band, plus blurred FG corners (DOF). */
const groundPath = (y: number, amp: number, seed: number) => {
  let d = `M-260,2100 L-260,${y}`;
  for (let x = -260; x <= 1340; x += 30) d += ` L${x},${(y + Math.sin(x / 190 + seed) * amp + Math.sin(x / 71 + seed * 2.1) * amp * 0.35).toFixed(1)}`;
  return d + " L1340,2100Z";
};
const Tree: React.FC<{ x: number; y: number; s: number; col: string; seed: number }> = ({ x, y, s, col, seed }) => (
  <g transform={`translate(${x},${y}) scale(${s})`}>
    <Layered depth={0.8} draw={(c) => (
      <g>
        <path d={rect(-9, -70, 18, 76)} fill={c ?? C.wood} />
        <path d={blob(62, seed, 11, 0.18, 1, 0.9)} transform="translate(0,-112)" fill={c ?? col} />
        <path d={blob(40, seed + 5, 10, 0.2)} transform="translate(-34,-80)" fill={c ?? mix(col, "#000000", 0.12)} />
      </g>
    )} />
  </g>
);
const Tuft: React.FC<{ x: number; y: number; col: string }> = ({ x, y, col }) => (
  <P d={`M${x - 26},${y} L${x - 14},${y - 54} L${x - 4},${y - 8} L${x + 6},${y - 66} L${x + 14},${y - 6} L${x + 28},${y - 46} L${x + 30},${y}Z`} fill={col} depth={0.5} />
);
const DOF: React.FC<{ t: number; col?: string; seed?: number }> = ({ t, col = C.grassDk, seed = 1 }) => {
  const back = Math.sin(t * 0.9 + seed) * 26;
  const front = Math.sin(t * 0.9 + seed) * 52;
  return (
    <g>
      <g transform={`translate(${back},0)`}>
        <P d={groundPath(1585, 26, seed)} fill={mix(col, "#F3E3C0", 0.45)} depth={0.9} />
        <Tree x={150 + (seed % 3) * 40} y={1612} s={0.85} col={mix(col, "#ffffff", 0.12)} seed={seed + 2} />
        <Tree x={900 - (seed % 4) * 30} y={1600} s={0.7} col={col} seed={seed + 6} />
      </g>
      <g transform={`translate(${front},0)`}>
        <P d={groundPath(1712, 34, seed + 4)} fill={col} depth={1.1} />
        <Tuft x={300} y={1730} col={mix(col, "#000000", 0.15)} />
        <Tuft x={690} y={1722} col={mix(col, "#ffffff", 0.1)} />
        <Tree x={1010} y={1760} s={1.05} col={mix(col, "#000000", 0.1)} seed={seed + 11} />
      </g>
      <g filter="url(#pdof)">
        <path d={blob(230, seed + 3, 12, 0.22, 1.1, 0.75)} transform={`translate(${-20 + Math.sin(t * 0.6) * 10},1900)`} fill={mix(col, "#000000", 0.25)} />
        <path d={blob(240, seed + 17, 12, 0.22, 1.1, 0.75)} transform={`translate(${1100 + Math.sin(t * 0.5) * 10},1890)`} fill={mix(col, "#000000", 0.2)} />
      </g>
    </g>
  );
};

const Sun: React.FC<{ x: number; y: number; r: number; col?: string }> = ({ x, y, r, col = C.wita }) => (
  <g>
    <path d={circle(x, y, r * 1.9)} fill={mix(col, "#ffffff", 0.55)} opacity={0.35} filter="url(#psoft)" />
    <P d={circle(x, y, r)} fill={col} noShadow />
  </g>
);

/** Paper wall clock, centred at 0,0. `hour` is decimal (7.5 = 07:30). `sec` optional sweeping second hand. */
const Clock: React.FC<{ r: number; hour: number; rim?: string; sec?: number; label?: string }> = ({ r, hour, rim = C.inkP, sec, label }) => {
  const ha = ((hour % 12) / 12) * 360;
  const ma = (hour % 1) * 360;
  return (
    <g>
      <P d={circle(0, 0, r)} fill={rim} depth={0.9} />
      <P d={circle(0, 0, r * 0.86)} fill="#FBF5E8" noShadow />
      {Array.from({ length: 12 }, (_, i) => (
        <rect key={i} x={-r * 0.025} y={-r * 0.8} width={r * 0.05} height={i % 3 === 0 ? r * 0.16 : r * 0.08} fill={C.inkP} transform={`rotate(${i * 30})`} />
      ))}
      <g transform={`rotate(${ha})`}><path d={`M${-r * 0.06},${r * 0.08} L0,${-r * 0.48} L${r * 0.06},${r * 0.08}Z`} fill={C.inkP} /></g>
      <g transform={`rotate(${ma})`}><path d={`M${-r * 0.04},${r * 0.1} L0,${-r * 0.7} L${r * 0.04},${r * 0.1}Z`} fill={C.inkP} /></g>
      {sec !== undefined ? <g transform={`rotate(${sec * 6})`}><rect x={-1.5} y={-r * 0.74} width={3} height={r * 0.86} fill={C.wit} /></g> : null}
      <path d={circle(0, 0, r * 0.07)} fill={C.wit} />
      {label ? (
        <g transform={`translate(0,${r + 52})`}>
          <P d={rect(-label.length * 15 - 24, -34, label.length * 30 + 48, 64)} fill="#FBF5E8" depth={0.5} />
          <text x={0} y={14} textAnchor="middle" fontFamily="Anton" fontSize={44} fill={C.inkP} letterSpacing={2}>{label}</text>
        </g>
      ) : null}
    </g>
  );
};

/** Generic stilt house (no landmark), feet at 0,0. */
const StiltHouse: React.FC<{ col: string; w?: number }> = ({ col, w = 120 }) => (
  <Layered depth={0.6} draw={(o) => (
    <g>
      {[-0.38, -0.1, 0.18, 0.4].map((k, i) => <rect key={i} x={w * k - 4} y={-48} width={8} height={48} fill={o ?? C.wood} />)}
      <path d={rect(-w / 2, -w * 0.62 - 44, w, w * 0.62)} fill={o ?? col} />
      <path d={`M${-w / 2 - 16},${-w * 0.62 - 44} L0,${-w * 1.08 - 44} L${w / 2 + 16},${-w * 0.62 - 44}Z`} fill={o ?? mix(C.wit, "#000000", 0.15)} />
      <path d={`M${-w * 0.14},${-44} L${w * 0.14},${-44} L${w * 0.14},${-w * 0.36 - 44} L${-w * 0.14},${-w * 0.36 - 44}Z`} fill={o ?? mix(col, "#000000", 0.3)} />
      <path d={`M${-w * 0.02},${-w * 0.62 - 44} L${w * 0.02},${-w * 0.62 - 44} L${w * 0.02},${-44} L${-w * 0.02},${-44}Z`} fill={o ?? mix(col, "#ffffff", 0.25)} opacity={0.6} />
    </g>
  )} />
);

/** Paper fishing boat, waterline at 0,0. */
const Boat: React.FC<{ col?: string; sail?: string; rock?: number }> = ({ col = C.wit, sail = "#FBF5E8", rock = 0 }) => (
  <g transform={`rotate(${rock})`}>
    <Layered depth={0.5} draw={(o) => (
      <g>
        <path d="M-90,-30 L90,-30 L64,8 L-64,8Z" fill={o ?? col} />
        <rect x={-3} y={-150} width={6} height={122} fill={o ?? C.wood} />
        <path d="M6,-146 L6,-38 L76,-40Z" fill={o ?? sail} />
        <path d="M-6,-130 L-6,-40 L-58,-42Z" fill={o ?? mix(sail, "#000000", 0.08)} />
      </g>
    )} />
  </g>
);

/** Paper palm-ish tree with fold creases, base at 0,0. */
const Palm: React.FC<{ h?: number; lean?: number }> = ({ h = 220, lean = 8 }) => (
  <Layered depth={0.6} draw={(o) => (
    <g transform={`rotate(${lean})`}>
      <path d={`M-9,0 Q-4,${-h * 0.5} 0,${-h} L8,${-h} Q4,${-h * 0.5} 9,0Z`} fill={o ?? C.wood} />
      {[-150, -110, -70, -30, 10].map((a, i) => (
        <path key={i} d={`M4,${-h} q${Math.cos((a * Math.PI) / 180) * 70},${Math.sin((a * Math.PI) / 180) * 70 - 10} ${Math.cos((a * Math.PI) / 180) * 120},${Math.sin((a * Math.PI) / 180) * 120 + 30} q-40,-20 -${Math.cos((a * Math.PI) / 180) * 120},-${Math.sin((a * Math.PI) / 180) * 120 + 30}Z`} fill={o ?? (i % 2 ? C.grass : C.grassDk)} />
      ))}
    </g>
  )} />
);

/** Rolling paper hill band (top edge y). */
const Hills: React.FC<{ y: number; seed: number; col: string; amp?: number; depth?: number; x0?: number; x1?: number }> = ({ y, seed, col, amp = 40, depth = 1, x0 = -200, x1 = 1300 }) => {
  let d = `M${x0},2200 L${x0},${y}`;
  for (let x = x0; x <= x1; x += 30) d += ` L${x},${(y + Math.sin(x / 210 + seed) * amp + Math.sin(x / 83 + seed * 2.3) * amp * 0.3).toFixed(1)}`;
  return <P d={d + ` L${x1},2200Z`} fill={col} depth={depth} />;
};

// ── Indonesia map pieces (local 0..1000 × 0..440) ──────────────────────────────────────────
const poly = (pts: number[][]) => "M" + pts.map((p) => p.join(",")).join(" L") + "Z";
const ISLANDS: { d: string; zone: 0 | 1 | 2 }[] = [
  { d: poly([[30, 60], [80, 40], [150, 110], [230, 190], [290, 255], [302, 300], [262, 302], [180, 232], [100, 152], [40, 100]]), zone: 0 }, // Sumatra
  { d: poly([[300, 330], [360, 318], [440, 333], [520, 343], [542, 360], [470, 366], [390, 356], [310, 352]]), zone: 0 }, // Java
  { d: poly([[330, 120], [380, 70], [450, 58], [500, 90], [520, 150], [492, 230], [420, 262], [360, 242], [330, 190]]), zone: 0 }, // Kalimantan
  { d: poly([[560, 140], [600, 108], [642, 118], [602, 150], [592, 180], [642, 190], [662, 230], [622, 226], [602, 216], [602, 270], [576, 292], [566, 240], [540, 200]]), zone: 1 }, // Sulawesi
  { d: poly([[788, 190], [850, 178], [920, 210], [990, 250], [996, 342], [950, 346], [900, 300], [850, 272], [818, 250], [780, 232], [760, 210]]), zone: 2 }, // Papua
];
const SMALL: { x: number; y: number; r: number; zone: 0 | 1 | 2 }[] = [
  { x: 562, y: 366, r: 12, zone: 1 }, { x: 604, y: 371, r: 15, zone: 1 }, { x: 652, y: 375, r: 17, zone: 1 }, { x: 700, y: 378, r: 13, zone: 1 },
  { x: 742, y: 382, r: 12, zone: 1 }, { x: 722, y: 180, r: 16, zone: 2 }, { x: 748, y: 250, r: 20, zone: 2 }, { x: 702, y: 232, r: 13, zone: 2 },
];
const SHEETS = [
  "M0,0 L450,0 L450,300 L548,300 L548,440 L0,440Z",
  "M450,0 L690,0 L690,440 L548,440 L548,300 L450,300Z",
  "M690,0 L1000,0 L1000,440 L690,440Z",
];
const ZCOL = [C.wib, C.wita, C.wit];

/** Indonesia on three zone sheets. lift(i) 0..1 raises sheet i; tint 0..1 colours the sheets. */
const IndoMap: React.FC<{ lift: (i: number) => number; tint: number; dim?: (i: number) => number }> = ({ lift, tint, dim = () => 1 }) => (
  <g>
    {[0, 1, 2].map((i) => {
      const l = lift(i);
      return (
        <g key={i} transform={`translate(${-l * 10},${-l * 46})`} opacity={dim(i)}>
          <P d={SHEETS[i]} fill={mix(C.sea, ZCOL[i], tint * 0.55)} depth={0.5 + l * 0.9} edge="#F6EEDC" />
          {[0, 1, 2, 3, 4, 5].map((k) => <path key={k} d={waveLine(40 + k * 70, 4, 90, k)} stroke="#FFFFFF" strokeOpacity={0.22} strokeWidth={3} fill="none" clipPath={`url(#sheet-${i})`} />)}
          {ISLANDS.filter((s) => s.zone === i).map((s, k) => <P key={k} d={s.d} fill={mix(C.sand, C.grass, 0.55)} depth={0.35 + l * 0.4} edge="#FFF6E2" />)}
          {SMALL.filter((s) => s.zone === i).map((s, k) => <P key={k} d={ellipse(s.x, s.y, s.r * 1.4, s.r * 0.8)} fill={mix(C.sand, C.grass, 0.55)} depth={0.25} />)}
        </g>
      );
    })}
    <defs>{SHEETS.map((d, i) => <clipPath key={i} id={`sheet-${i}`}><path d={d} /></clipPath>)}</defs>
  </g>
);

/** 3/4 tilted diorama transform for the 1000 × 440 map, centred at cx, cy. */
const tilt = (cx: number, cy: number, s = 1) => `translate(${cx},${cy}) scale(${s}) rotate(-3) scale(1,0.74) skewX(-9) translate(-500,-220)`;

// ── Globe with 24 meridian strips ─────────────────────────────────────────────────────────
const LAND: [number, number, number, number][] = [[-100, 40, 120, 1], [-60, -15, 90, 2], [15, 48, 70, 3], [20, 5, 105, 4], [90, 45, 140, 5], [120, -2, 60, 6], [135, -25, 70, 7]];
const meridian = (r: number, a: number, down: boolean) => {
  const pts: string[] = [];
  for (let k = 0; k <= 16; k++) {
    const y = -r + (2 * r * (down ? k : 16 - k)) / 16;
    const x = r * Math.sin(a) * Math.sqrt(Math.max(0, 1 - (y / r) ** 2));
    pts.push(`${x.toFixed(1)},${y.toFixed(1)}`);
  }
  return pts.join(" L");
};
const Globe: React.FC<{ r: number; rot: number; tint: (i: number) => string | null; liftIdx?: number; lift?: number; id: string }> = ({ r, rot, tint, liftIdx = -1, lift = 0, id }) => {
  const clampA = (a: number) => Math.max(-Math.PI / 2, Math.min(Math.PI / 2, a));
  const strip = (i: number) => {
    const a0 = ((((i * 15 + rot) % 360) + 540) % 360) - 180;
    const a1 = a0 + 15;
    if (a1 < -90 || a0 > 90) return null;
    return { d: `M${meridian(r, clampA((a0 * Math.PI) / 180), true)} L${meridian(r, clampA((a1 * Math.PI) / 180), false)}Z`, mid: ((a0 + 7.5) * Math.PI) / 180 };
  };
  return (
    <g>
      <defs><clipPath id={`gl-${id}`}><path d={circle(0, 0, r)} /></clipPath></defs>
      <P d={circle(0, 0, r)} fill={C.sea} depth={1.3} />
      <g clipPath={`url(#gl-${id})`}>
        {Array.from({ length: 24 }, (_, i) => {
          const s = strip(i);
          const col = tint(i);
          if (!s || i === liftIdx) return null;
          return <path key={i} d={s.d} fill={col ?? (i % 2 ? C.sea : C.seaDk)} opacity={col ? 0.95 : 0.85} />;
        })}
        {LAND.map(([lon, lat, size, seed], i) => {
          const a = ((lon + rot) * Math.PI) / 180;
          if (Math.cos(a) < 0) return null;
          const x = r * Math.sin(a) * Math.cos((lat * Math.PI) / 180);
          const y = -r * Math.sin((lat * Math.PI) / 180);
          return <path key={i} d={blob(size * (r / 360), seed * 13, 11, 0.24, Math.max(0.15, Math.cos(a)), 0.8)} transform={`translate(${x},${y})`} fill={mix(C.sand, C.grass, 0.5)} opacity={0.92} />;
        })}
        {Array.from({ length: 24 }, (_, i) => {
          const s = strip(i);
          return s ? <path key={i} d={s.d} fill="none" stroke="#FBF5E8" strokeOpacity={0.55} strokeWidth={2.5} /> : null;
        })}
        <path d={`M0,${-r} A${r},${r} 0 0,1 0,${r} A${r * 0.28},${r} 0 0,1 0,${-r}Z`} fill={C.inkP} opacity={0.32} transform={`translate(${r * 0.18},0)`} />
        <path d={circle(-r * 0.35, -r * 0.4, r * 0.5)} fill="#FFF4DC" opacity={0.18} filter="url(#psoft)" />
      </g>
      {liftIdx >= 0 && strip(liftIdx) ? (() => {
        const s = strip(liftIdx)!;
        return (
          <g transform={`translate(${Math.sin(s.mid) * 40 * lift + 60 * lift},${-40 * lift}) scale(${1 + 0.2 * lift})`}>
            <P d={s.d} fill={C.wita} depth={0.4 + lift} edge="#FFF2CF" />
          </g>
        );
      })() : null}
    </g>
  );
};

// ── S1 Hook: Sabang dawn vs Merauke mid-morning, two clocks on a paper string ─────────────
export const S1: React.FC<SceneProps> = ({ t, lt }) => {
  const s = 1.02 + lt * 0.022;
  const tx = -ease(ramp(lt, 3, 8.2)) * 70;
  const pop = (a: number) => easeOut(ramp(lt, a, a + 0.6));
  return (
    <Frame id="s1" bg={[C.sky, C.cream]}>
      <g transform={cam(s, 540, 900, tx + 20, 0, sway(t))}>
        {/* left half: Sabang, low sun, sea */}
        <path d={rect(-200, 0, 740, 1920)} fill={C.dawn} opacity={0.85} />
        <Sun x={140} y={930} r={70} col="#F2A35B" />
        {/* right half: Merauke, high sun */}
        <path d={rect(540, 0, 800, 1920)} fill={mix(C.sky, "#ffffff", 0.2)} opacity={0.9} />
        <Sun x={900} y={500} r={64} col={C.wita} />
        <g filter="url(#pbg)">
          <g transform="translate(250,1040)"><Mountain w={700} h={300} seed={4} col="#C9A98A" cap={0} depth={0.8} /></g>
          <g transform="translate(860,1040)"><Mountain w={700} h={250} seed={9} col="#A9B98E" cap={0} depth={0.8} /></g>
        </g>
        <Haze op={0.32} y={700} />
        <P d={wave(1040, 10, 160, t * 1.6, -200, 540)} fill={C.sea} depth={0.6} />
        <P d={wave(1070, 12, 140, t * 2 + 1, -200, 540)} fill={C.seaDk} depth={0.6} />
        <g transform={`translate(${300 + Math.sin(t) * 10},1062)`}><Boat rock={Math.sin(t * 1.6) * 3} /></g>
        <Hills y={1110} seed={2} col={C.sand} amp={14} depth={0.8} x0={-200} x1={540} />
        <g transform="translate(90,1130)"><Palm h={240} lean={-6} /></g>
        <g transform={`translate(420,${1130 + (1 - pop(1.2)) * 200})`} opacity={pop(1.2)}><StiltHouse col="#E8C9A0" w={110} /></g>
        <Hills y={1060} seed={5} col={C.grass} amp={26} depth={0.9} x0={540} x1={1300} />
        <g transform={`translate(700,${1100 + (1 - pop(1.6)) * 200})`} opacity={pop(1.6)}><StiltHouse col="#D9B98E" w={100} /></g>
        <g transform="translate(960,1110)"><Palm h={200} lean={7} /></g>
        <g transform="translate(860,1110) scale(1.4)"><Figure pose="walk" color={C.wib} step={Math.sin(t * 6)} /></g>
        <g transform="translate(230,1150) scale(1.3)"><Figure pose="stand" color={C.wit} /></g>
        {/* torn paper divider */}
        <P d={`M532,-50 ${Array.from({ length: 30 }, (_, i) => `L${532 + (hash(i * 3.3) - 0.5) * 16},${i * 70}`).join(" ")} L548,2100 L552,2100 L552,-50Z`} fill="#FBF5E8" depth={0.7} />
        {/* string between the clocks */}
        <path d={`M270,${700} Q540,${790 + Math.sin(t * 2) * 8} 810,700`} stroke={C.wit} strokeWidth={5} fill="none" strokeDasharray="14 8" opacity={pop(0.2)} />
        <g transform={`translate(270,640) scale(${0.6 + 0.4 * pop(0.2)}) rotate(${-4 + Math.sin(t * 1.3) * 2})`} opacity={pop(0.2)}>
          <Clock r={140} hour={7 + lt * 0.004} rim={C.wib} label="SABANG" />
        </g>
        <g transform={`translate(810,640) scale(${0.6 + 0.4 * pop(1.9)}) rotate(${4 + Math.sin(t * 1.1) * 2})`} opacity={pop(1.9)}>
          <Clock r={140} hour={9 + lt * 0.004} rim={C.wit} label="MERAUKE" />
        </g>
        <LightPool x={420} y={1120} rx={460} ry={140} col="#FFE7B0" op={0.4} />
      </g>
      <Rays x={-120} y={-80} op={0.2} col="#FFF1CC" t={t} />
      <DOF t={t} seed={1} />
    </Frame>
  );
};

// ── S2 Bumi berputar: 24 strips, one 15° wedge lifts out ───────────────────────────────────
export const S2: React.FC<SceneProps> = ({ t, lt }) => {
  const s = 1 + lt * 0.018;
  const rot = 40 + lt * 9;
  const wedge = ease(ramp(t, 12.6, 13.6));
  const three = ease(ramp(t, 16.6, 17.2));
  const hourTick = ease(ramp(t, 13.9, 14.5));
  const idx = 18;
  return (
    <Frame id="s2" bg={["#E6D8BE", C.cream]}>
      <g filter="url(#pbg)">
        {Array.from({ length: 14 }, (_, i) => <path key={i} d={circle(hash(i) * 1080, 450 + hash(i + 5) * 900, 3 + hash(i + 9) * 4)} fill="#FBF5E8" opacity={0.7} />)}
        <g transform="translate(200,1460)"><Mountain w={900} h={320} seed={21} col="#CDB89A" cap={0} depth={0.8} /></g>
        <g transform="translate(900,1480)"><Mountain w={800} h={280} seed={23} col="#BFAE90" cap={0} depth={0.8} /></g>
      </g>
      <Haze op={0.38} y={1100} />
      <g transform={cam(s, 540, 860, -lt * 4, 0, sway(t))}>
        <Sun x={110} y={620} r={80} />
        <path d={`M200,820 L${300 + lt * 3},800`} stroke="#FFE7B0" strokeWidth={50} opacity={0.18} filter="url(#psoft)" />
        <g transform={`translate(560,860) rotate(-12)`}>
          <Globe id="s2" r={350} rot={rot} liftIdx={wedge > 0.01 ? idx : -1} lift={wedge}
            tint={(i) => (three > 0 && (i === 6 || i === 7 || i === 8) ? mix(C.sea, [C.wib, C.wita, C.wit][i - 6], three) : null)} />
          <rect x={-4} y={-410} width={8} height={60} fill={C.inkP} />
          <rect x={-4} y={350} width={8} height={60} fill={C.inkP} />
        </g>
        <P d={ellipse(560, 1290, 300, 34)} fill={C.wood} depth={0.6} />
        {/* rotation arrow */}
        <path d={`M300,${500} Q560,${410} 820,${500}`} stroke={C.wit} strokeWidth={10} fill="none" strokeLinecap="round" strokeDasharray={`${300 * ease(ramp(lt, 0.3, 1.6))} 1000`} />
        <path d="M812,470 L848,512 L796,520Z" fill={C.wit} opacity={ease(ramp(lt, 1.4, 1.7))} />
        <g transform={`translate(910,1090) scale(${0.5 + 0.5 * easeOut(ramp(t, 13.7, 14.2))})`} opacity={easeOut(ramp(t, 13.7, 14.2))}>
          <Clock r={95} hour={7 + hourTick} rim={C.wita} />
        </g>
      </g>
      <Rays x={-120} y={-80} op={0.18} t={t} />
      <DOF t={t} seed={4} col="#B69A72" />
    </Frame>
  );
};

// ── S3 Kereta 1800-an → Fleming 24 zona → Greenwich ───────────────────────────────────────
const LAND2D = [
  { x: 210, y: 690, r: 150, sx: 1, sy: 1.2, seed: 2 }, { x: 290, y: 980, r: 110, sx: 0.8, sy: 1.5, seed: 4 },
  { x: 540, y: 660, r: 80, sx: 1.1, sy: 0.8, seed: 6 }, { x: 560, y: 900, r: 120, sx: 0.9, sy: 1.3, seed: 8 },
  { x: 790, y: 700, r: 190, sx: 1.2, sy: 0.9, seed: 10 }, { x: 880, y: 1030, r: 80, sx: 1.3, sy: 0.8, seed: 12 },
];
const Locomotive: React.FC<{ t: number }> = ({ t }) => (
  <g>
    <Layered depth={0.9} draw={(o) => (
      <g>
        <path d={rect(-210, -150, 300, 110)} fill={o ?? C.inkP} />
        <path d={ellipse(-60, -150, 150, 18)} fill={o ?? mix(C.inkP, "#ffffff", 0.15)} />
        <path d={rect(90, -230, 130, 190)} fill={o ?? C.wit} />
        <path d={rect(76, -250, 158, 26)} fill={o ?? C.inkP} />
        <path d={rect(115, -205, 80, 60)} fill={o ?? "#FBE3A8"} />
        <path d="M-170,-150 L-190,-250 L-130,-250 L-150,-150Z" fill={o ?? C.inkP} />
        <path d="M-230,-40 L-270,-10 L-210,-10Z" fill={o ?? C.wit} />
        <path d={rect(-220, -60, 450, 20)} fill={o ?? mix(C.wit, "#000000", 0.25)} />
      </g>
    )} />
    {[-160, -70, 30, 160].map((x, i) => (
      <g key={i} transform={`translate(${x},-20) rotate(${t * 220})`}>
        <P d={circle(0, 0, i === 3 ? 44 : 38)} fill={C.wood} depth={0.4} />
        <rect x={-3} y={-34} width={6} height={68} fill="#FBF5E8" opacity={0.7} />
      </g>
    ))}
    {[0, 1, 2, 3].map((k) => {
      const ph = (t * 0.9 + k * 0.25) % 1;
      return <path key={k} d={blob(30 + ph * 50, k * 7 + 3, 10, 0.2)} transform={`translate(${-160 - ph * 120},${-270 - ph * 220})`} fill="#FBF5E8" opacity={0.85 * (1 - ph)} />;
    })}
  </g>
);

export const S3: React.FC<SceneProps> = ({ t, lt }) => {
  const mapK = ease(ramp(t, 25.3, 26.3));
  const trainX = lerp(-500, 470, easeOut(ramp(lt, 0.2, 3.6)));
  const crane = ease(ramp(t, 26.3, 34.7));
  const strips = (i: number) => ease(ramp(t, 27.0 + i * 0.03, 27.4 + i * 0.03));
  const gw = ease(ramp(t, 33.0, 33.6));
  const pins = ease(ramp(t, 31.3, 31.9));
  return (
    <Frame id="s3" bg={["#E9D9BA", C.cream]}>
      {/* A: station of the 1800s */}
      <g opacity={1 - mapK}>
        <g filter="url(#pbg)">
          <g transform="translate(240,1000)"><Mountain w={800} h={320} seed={31} col="#C4AE8C" cap={0} depth={0.8} /></g>
          <g transform="translate(880,1010)"><Mountain w={760} h={260} seed={33} col="#B5A385" cap={0} depth={0.8} /></g>
        </g>
        <Haze op={0.38} y={600} />
        <g transform={cam(1.04 + lt * 0.012, 540, 900, -lt * 12, 0, sway(t))}>
          <P d={rect(-200, 1000, 1500, 60)} fill={C.wood} depth={0.6} />
          <P d={rect(-200, 1180, 1500, 700)} fill="#D8C4A0" depth={0.8} />
          <path d={rect(-200, 1150, 1500, 10)} fill={C.iron} />
          <path d={rect(-200, 1172, 1500, 8)} fill={C.iron} />
          {[160, 540, 920].map((x, i) => (
            <g key={i} transform={`translate(${x},0)`}>
              <P d={rect(-10, 560, 20, 450)} fill={C.inkP} depth={0.6} />
              <g transform={`translate(0,540) rotate(${Math.sin(t * 1.7 + i) * 3})`}>
                <Clock r={110} hour={[7.15, 7.6, 8.35][i] + Math.sin(t * (2 + i)) * 0.03} sec={t * (40 + i * 17)} rim={[C.wib, C.wita, C.wit][i]} />
              </g>
            </g>
          ))}
          <g transform={`translate(${trainX},1150)`}><Locomotive t={t} /></g>
          {[[150, C.wib, "carry"], [330, C.wit, "stand"], [720, C.wita, "raise"], [940, C.coat, "walk"]].map(([x, col, pose], i) => (
            <g key={i} transform={`translate(${x},1240) scale(1.55)`}><Figure pose={pose as "stand"} color={col as string} step={Math.sin(t * 5 + i)} /></g>
          ))}
        </g>
      </g>
      {/* B: world map with 24 strips, Greenwich at 0° */}
      <g opacity={mapK}>
        <g transform={cam(1.08 - crane * 0.1, 540, 860, lerp(40, -30, crane), lerp(60, -40, crane), sway(t))}>
          <P d={rect(50, 470, 980, 760)} fill={C.sea} depth={1} edge="#F6EEDC" />
          {Array.from({ length: 24 }, (_, i) => (
            <path key={i} d={rect(50 + i * (980 / 24), 470, 980 / 24, 760)} fill={i % 2 ? "#FBF5E8" : C.seaDk} opacity={0.22 * strips(i)} />
          ))}
          {LAND2D.map((l, i) => <g key={i} transform={`translate(${l.x},${l.y})`}><P d={blob(l.r, l.seed * 11, 12, 0.24, l.sx, l.sy)} fill={mix(C.sand, C.grass, 0.5)} depth={0.4} edge="#FFF6E2" /></g>)}
          {Array.from({ length: 25 }, (_, i) => (
            <rect key={i} x={50 + i * (980 / 24) - 1.5} y={470} width={3} height={760 * strips(Math.min(23, i))} fill={C.inkP} opacity={0.45} />
          ))}
          {Array.from({ length: 26 }, (_, i) => {
            const l = LAND2D[i % LAND2D.length];
            const x = l.x + (hash(i * 2.1) - 0.5) * l.r * l.sx;
            const y = l.y + (hash(i * 3.7) - 0.5) * l.r * l.sy;
            const k = easeOut(ramp(t, 31.3 + i * 0.03, 31.6 + i * 0.03));
            return <g key={i} transform={`translate(${x},${y}) scale(${k})`} opacity={pins}><path d={circle(0, 0, 9)} fill={C.wit} /><path d={circle(-2, -2, 3)} fill="#FFF" opacity={0.6} /></g>;
          })}
          <rect x={540 - 5} y={470} width={10} height={760 * gw} fill={C.wita} />
          <g transform={`translate(540,${640 - (1 - gw) * 60}) scale(${0.4 + 0.6 * gw})`} opacity={gw}>
            <Layered depth={0.6} draw={(o) => (
              <g>
                <rect x={-4} y={-10} width={8} height={70} fill={o ?? C.inkP} />
                <path d={circle(0, -40, 34)} fill={o ?? C.wita} />
              </g>
            )} />
            <text x={0} y={-28} textAnchor="middle" fontFamily="Anton" fontSize={34} fill={C.inkP}>0°</text>
          </g>
        </g>
      </g>
      <Rays x={-120} y={-80} op={0.18} t={t} />
      <DOF t={t} seed={7} col="#8C7356" />
    </Frame>
  );
};

// ── S4 Tiga zona Indonesia: three sheets lift in turn, push-in left → right ────────────────
export const S4: React.FC<SceneProps> = ({ t, lt }) => {
  const on = (a: number) => ease(ramp(t, a, a + 0.6));
  const focus = t < 42.9 ? 0 : t < 47.2 ? 1 : t < 51.3 ? 2 : -1;
  const lift = (i: number) => (focus === i ? on([37.0, 42.9, 47.2][i]) : focus === -1 ? 0.35 : 0.15 * on([37.0, 42.9, 47.2][i]));
  const fx = [300, 610, 860][Math.max(0, focus)];
  const zoomIn = ease(ramp(t, 36.4, 38.0)) * (1 - ease(ramp(t, 51.3, 53.0)));
  const camX = lerp(540, fx, zoomIn);
  const s = 1 + 0.38 * zoomIn + lt * 0.014;
  const tint = ease(ramp(t, 36.3, 37.2));
  return (
    <Frame id="s4" bg={["#E3D3B2", C.cream]}>
      <g filter="url(#pbg)">
        <g transform="translate(240,640)"><Mountain w={900} h={260} seed={41} col="#CBB796" cap={0} depth={0.7} /></g>
        <g transform="translate(860,650)"><Mountain w={800} h={220} seed={43} col="#BCA988" cap={0} depth={0.7} /></g>
      </g>
      <Haze op={0.4} y={420} />
      <g transform={cam(s, camX, 860, 540 - camX + Math.sin(t * 0.8) * 30 - lt * 6, Math.sin(t * 0.5) * 20, sway(t, 2))}>
        <P d={rect(-120, 1180, 1320, 900)} fill={C.wood} depth={0.7} />
        <g transform={tilt(540, 880, 1.02)}>
          <IndoMap lift={lift} tint={tint} />
          {[0, 1, 2].map((i) => {
            const k = easeOut(ramp(t, [37.0, 42.9, 47.2][i] + 0.2, [37.0, 42.9, 47.2][i] + 0.9));
            const pos = [[200, 150], [600, 300], [860, 120]][i];
            return (
              <g key={i} transform={`translate(${pos[0] - lift(i) * 10},${pos[1] - lift(i) * 46}) skewX(9) scale(1,1.35) scale(${0.3 + 0.7 * k})`} opacity={k}>
                <Clock r={70} hour={7 + i + (t - 37) * 0.003} sec={t * 6} rim={ZCOL[i]} />
              </g>
            );
          })}
          {/* generic villages and boats on the islands */}
          {[[120, 120, 0], [380, 340, 0], [610, 250, 1], [660, 372, 1], [900, 300, 2]].map(([x, y, z], i) => (
            <g key={i} transform={`translate(${x},${y - lift(z) * 46}) skewX(9) scale(0.42,0.57)`}><StiltHouse col={["#E8C9A0", "#D9B98E", "#F0D7B4"][i % 3]} w={110} /></g>
          ))}
          {[[250, 400], [700, 420], [760, 120]].map(([x, y], i) => (
            <g key={i} transform={`translate(${x + Math.sin(t + i) * 6},${y}) skewX(9) scale(0.35,0.47)`}><Boat rock={Math.sin(t * 1.5 + i) * 4} col={ZCOL[i]} /></g>
          ))}
          <g opacity={ease(ramp(t, 38.9, 39.5)) * (focus === 0 ? 1 : 0.85)}>
            <path d={rect(186,218,268,44)} fill="#FBF5E8" opacity={1} /><text x={200} y={250} fontFamily="Anton" fontSize={30} fill={C.inkP} letterSpacing={2}>SUMATRA · JAWA</text>
          </g>
          <g opacity={ease(ramp(t, 44.6, 45.2)) * (focus === 1 ? 1 : 0.85)}>
            <path d={rect(576,388,200,44)} fill="#FBF5E8" opacity={1} /><text x={590} y={420} fontFamily="Anton" fontSize={30} fill={C.inkP} letterSpacing={2}>BALI · NTT</text>
          </g>
          <g opacity={ease(ramp(t, 49.1, 49.7)) * (focus === 2 ? 1 : 0.85)}>
            <path d={rect(746,368,268,44)} fill="#FBF5E8" opacity={1} /><text x={760} y={400} fontFamily="Anton" fontSize={30} fill={C.inkP} letterSpacing={2}>MALUKU · PAPUA</text>
          </g>
        </g>
        <LightPool x={420} y={820} rx={520} ry={220} op={0.3} />
      </g>
      <Rays x={-120} y={-80} op={0.18} t={t} />
      <DOF t={t} seed={10} col={C.grassDk} />
    </Frame>
  );
};

// ── S5 Batas lurus 15° berbelok: China satu zona, India +5:30, Nepal +5:45 ─────────────────
const LINE_X = [140, 260, 380, 500, 620, 740, 860, 980];
const bendX = (i: number, y: number, k: number) => LINE_X[i] + k * (Math.sin(y / 70 + i * 1.7) * 26 + (y > 760 && y < 1000 ? (i % 2 ? 46 : -38) : 0) + (y > 1040 ? 30 * Math.sin(i) : 0));
export const S5: React.FC<SceneProps> = ({ t, lt }) => {
  const bend = ease(ramp(t, 60.8, 62.4));
  const china = easeOut(ramp(t, 63.3, 64.1));
  const india = easeOut(ramp(t, 67.5, 68.1));
  const nepal = easeOut(ramp(t, 69.5, 70.0));
  const s = 1.04 + lt * 0.028;
  const tx = -lt * 20 + 120;
  const rack = ease(ramp(t, 66.8, 67.6));
  return (
    <Frame id="s5" bg={["#E6D6B6", C.cream]}>
      <g filter="url(#pbg)">
        <g transform="translate(200,560)"><Mountain w={800} h={240} seed={51} col="#CDB898" cap={0.2} depth={0.7} /></g>
        <g transform="translate(860,560)"><Mountain w={800} h={280} seed={53} col="#BEAA88" cap={0.25} depth={0.7} /></g>
      </g>
      <Haze op={0.38} y={380} />
      <g transform={cam(s, 540, 880, tx, Math.sin(t * 0.6) * 16, sway(t, 2))}>
        <P d={rect(60, 470, 960, 780)} fill={mix(C.sand, C.grass, 0.35)} depth={1} edge="#F6EEDC" />
        {Array.from({ length: 8 }, (_, i) => <path key={i} d={rect(60 + i * 120, 470, 120, 780)} fill={i % 2 ? "#FBF5E8" : C.inkP} opacity={0.06} />)}
        {/* China: one big block that spans five strips */}
        <g opacity={china} transform={`translate(0,${(1 - china) * -40})`} filter={rack > 0.5 ? "url(#pbg)" : undefined}>
          <P d={poly([[270, 560], [520, 520], [800, 560], [870, 650], [840, 760], [700, 800], [500, 790], [330, 740], [260, 650]])} fill={C.wit} depth={1 + china * 0.5} edge="#F3D3C6" />
          <text x={565} y={690} textAnchor="middle" fontFamily="Anton" fontSize={64} fill="#FBF5E8" letterSpacing={3}>1 ZONA</text>
          {[0, 1, 2, 3, 4].map((k) => <rect key={k} x={290 + k * 116} y={600} width={4} height={160} fill="#FBF5E8" opacity={0.35} />)}
        </g>
        {/* the meridian lines: straight, then bending around borders */}
        {LINE_X.map((_, i) => {
          let d = "";
          for (let y = 470; y <= 1250; y += 20) d += `${y === 470 ? "M" : " L"}${bendX(i, y, bend).toFixed(1)},${y}`;
          const hidden = china > 0.5 && i >= 2 && i <= 5;
          return <path key={i} d={d} stroke={C.inkP} strokeWidth={6} strokeDasharray={hidden ? "4 18" : undefined} fill="none" opacity={hidden ? 0.35 : 0.85} strokeLinecap="round" />;
        })}
        {/* India + Nepal */}
        <g opacity={india} transform={`translate(430,${1020 + (1 - india) * 60}) scale(${0.6 + 0.4 * india})`}>
          <P d={poly([[-120, -150], [60, -160], [120, -80], [60, 40], [0, 150], [-40, 60], [-110, -40]])} fill={C.wita} depth={1} edge="#F6E3B8" />
          <g transform="translate(210,-20)"><Clock r={58} hour={5.5} rim={C.wita} /></g>
        </g>
        <g opacity={nepal} transform={`translate(470,${852 + (1 - nepal) * 40}) scale(${0.6 + 0.4 * nepal})`}>
          <P d={poly([[-80, -16], [40, -30], [90, 0], [60, 20], [-70, 20]])} fill={C.wib} depth={0.8} />
          <g transform="translate(-190,-10)"><Clock r={50} hour={5.75} rim={C.wib} /></g>
        </g>
      </g>
      <Rays x={-120} y={-80} op={0.18} t={t} />
      <DOF t={t} seed={13} col="#8C7356" />
    </Frame>
  );
};

// ── S6 Wacana 2012: three sheets fold toward one +8, then reopen ───────────────────────────
export const S6: React.FC<SceneProps> = ({ t, lt }) => {
  const fold = ease(ramp(t, 74.3, 76.4)) * (1 - ease(ramp(t, 79.0, 80.2)));
  const s = 1 + 0.12 * ease(ramp(lt, 0, 4.5)) - 0.14 * ease(ramp(t, 78.0, 80.9)) + lt * 0.01;
  const cal = easeOut(ramp(t, 71.6, 72.3));
  const X = [220, 540, 860];
  return (
    <Frame id="s6" bg={["#E8D7B6", C.cream]}>
      <g filter="url(#pbg)">
        <g transform="translate(540,700)"><Mountain w={1300} h={240} seed={61} col="#CDB898" cap={0} depth={0.7} /></g>
      </g>
      <Haze op={0.4} y={500} />
      <g transform={cam(s, 540, 900, Math.sin(t * 0.6) * 18 - lt * 5, -lt * 3, sway(t, 2))}>
        <P d={rect(-120, 1150, 1320, 900)} fill={C.wood} depth={0.7} />
        <g transform={`translate(190,${560 - (1 - cal) * 80}) rotate(-8) scale(${0.6 + 0.4 * cal})`} opacity={cal}>
          <P d={rect(-110, -80, 220, 170)} fill="#FBF5E8" depth={0.8} />
          <path d={rect(-110, -80, 220, 44)} fill={C.wit} />
          <text x={0} y={60} textAnchor="middle" fontFamily="Anton" fontSize={76} fill={C.inkP}>2012</text>
        </g>
        {[0, 1, 2].map((i) => {
          const x = lerp(X[i], 540, fold);
          const rotY = i === 1 ? 1 : 1 - fold * 0.75;
          const col = mix(ZCOL[i], C.wita, fold);
          return (
            <g key={i} transform={`translate(${x},${880 - (i === 1 ? fold * 30 : 0)}) scale(${rotY},1) rotate(${(i - 1) * (5 - fold * 5)})`}>
              <P d={rect(-140, -230, 280, 460)} fill={col} depth={0.7 + fold * 0.4} edge="#FFF2DA" />
              <path d="M0,-230 L0,230" stroke="#FFF6E2" strokeOpacity={0.4} strokeWidth={3} />
              <text x={0} y={30} textAnchor="middle" fontFamily="Anton" fontSize={120} fill="#FBF5E8" opacity={1 - fold * (i === 1 ? 0 : 1)}>{i === 1 && fold > 0.5 ? "+8" : ["+7", "+8", "+9"][i]}</text>
              <text x={0} y={140} textAnchor="middle" fontFamily="Anton" fontSize={44} fill="#FBF5E8" opacity={(1 - fold) * 0.9} letterSpacing={3}>{["WIB", "WITA", "WIT"][i]}</text>
            </g>
          );
        })}
        <LightPool x={460} y={980} rx={480} ry={200} op={0.3} />
      </g>
      <Rays x={-120} y={-80} op={0.18} t={t} />
      <DOF t={t} seed={16} col={C.grassDk} />
    </Frame>
  );
};

// ── S7 Payoff: globe + Indonesia, three clocks ticking in sync, wide pull-back ─────────────
export const S7: React.FC<SceneProps> = ({ t, lt }) => {
  const s = 1.14 - 0.16 * ease(ramp(lt, 0, 7));
  const merge = ease(ramp(t, 81.2, 82.6));
  const brand = easeOut(ramp(t, 85.7, 86.4)) * (1 - ease(ramp(t, 87.7, 88.2)));
  return (
    <Frame id="s7" bg={["#E6D3AE", C.cream]}>
      <g filter="url(#pbg)">
        <g transform="translate(200,1300)"><Mountain w={900} h={300} seed={71} col="#CBB796" cap={0} depth={0.7} /></g>
        <g transform="translate(900,1320)"><Mountain w={800} h={260} seed={73} col="#BCA988" cap={0} depth={0.7} /></g>
      </g>
      <Haze op={0.36} y={900} />
      <g transform={cam(s, 540, 860, Math.sin(t * 0.5) * 24 - lt * 4, Math.sin(t * 0.7) * 12, sway(t, 2))}>
        <Sun x={130} y={520} r={70} />
        <g transform={`translate(540,${lerp(760, 640, merge)}) scale(${lerp(0.95, 0.72, merge)})`}>
          <Globe id="s7" r={300} rot={60 + t * 6} tint={(i) => (i >= 6 && i <= 8 ? [C.wib, C.wita, C.wit][i - 6] : null)} />
        </g>
        <g opacity={merge}>
          <g transform={tilt(540, 1060, 0.82)}>
            <IndoMap lift={() => 0.25} tint={1} />
          </g>
          {[0, 1, 2].map((i) => (
            <g key={i} transform={`translate(${[290, 540, 790][i]},${1000 + Math.sin(t * 1.5 + i) * 4})`}>
              <Clock r={62} hour={7 + i + (t - 81) * 0.01} sec={t * 6} rim={ZCOL[i]} />
            </g>
          ))}
        </g>
        <g transform={`translate(540,${480 - (1 - brand) * 40})`} opacity={brand}>
          <P d={rect(-150, -38, 300, 70)} fill="#FBF5E8" depth={0.6} />
          <text x={0} y={16} textAnchor="middle" fontFamily="Anton" fontSize={46} fill={C.inkP} letterSpacing={6}>AUDIRA</text>
        </g>
        <LightPool x={420} y={900} rx={520} ry={220} op={0.3} />
      </g>
      <Rays x={-120} y={-80} op={0.2} t={t} />
      <DOF t={t} seed={19} col={C.grassDk} />
    </Frame>
  );
};

export const SCENE_MAP: Record<string, React.FC<SceneProps>> = { S1, S2, S3, S4, S5, S6, S7 };
