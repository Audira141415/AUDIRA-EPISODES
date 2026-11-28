// EP52 archive props (CHRONICLE 2D): medals, archive folder, clippings, ink stamps, frozen sample rack,
// podium, flip calendar, dot-matrix results board, badminton court, medal grid, stadium plaza.
// No Olympic rings, no IOC/federation logos, no flags or names of disqualified athletes.
import React from "react";
import { random } from "remotion";
import { C, F_CAPTION, F_LABEL, F_STAMP, Glow, Svg, TEX, clamp, lerp, seg } from "./lib.tsx";

const METAL = {
  gold: ["#fff6d0", "#f2c14e", "#a86f12", "#4a2c05"],
  silver: ["#ffffff", "#d9dee5", "#8c96a3", "#30363e"],
  bronze: ["#ffe0c2", "#cd8148", "#7d4318", "#2e1606"],
} as const;
export type Metal = keyof typeof METAL;

/** Generic medal with a red-white ribbon. spin = radians around the vertical axis; shine 0..1 sweeps a highlight. */
export const Medal: React.FC<{ x: number; y: number; r: number; metal?: Metal; spin?: number; shine?: number; ribbon?: boolean; id: string; glow?: number }> = ({ x, y, r, metal = "gold", spin = 0, shine = 0.5, ribbon = true, id, glow = 0.5 }) => {
  const m = METAL[metal];
  const sx = Math.max(0.08, Math.abs(Math.cos(spin)));
  return (
    <>
      <Glow x={x} y={y} r={r * 2.4} o={glow} color={m[1]} />
      <Svg>
        <defs>
          <radialGradient id={`md${id}`} cx={0.35 + 0.3 * shine} cy="0.3" r="0.95"><stop offset="0" stopColor={m[0]} /><stop offset="0.42" stopColor={m[1]} /><stop offset="0.82" stopColor={m[2]} /><stop offset="1" stopColor={m[3]} /></radialGradient>
          <linearGradient id={`mr${id}`} x1="0" y1="0" x2="1" y2="1"><stop offset="0" stopColor={m[3]} /><stop offset="0.5" stopColor={m[0]} /><stop offset="1" stopColor={m[2]} /></linearGradient>
        </defs>
        {ribbon && (
          <g>
            <path d={`M${x - r * 0.95} ${y - r * 3.2} L${x - r * 0.15} ${y - r * 0.85} L${x + r * 0.35} ${y - r * 0.85} L${x - r * 0.35} ${y - r * 3.2} Z`} fill={C.ina} />
            <path d={`M${x - r * 0.65} ${y - r * 3.2} L${x + r * 0.02} ${y - r * 1.1} L${x + r * 0.12} ${y - r * 1.1} L${x - r * 0.5} ${y - r * 3.2} Z`} fill="#f4f1ea" />
            <path d={`M${x + r * 0.95} ${y - r * 3.2} L${x + r * 0.15} ${y - r * 0.85} L${x - r * 0.35} ${y - r * 0.85} L${x + r * 0.35} ${y - r * 3.2} Z`} fill="#b81822" />
            <path d={`M${x + r * 0.85} ${y - r * 3.2} L${x + r * 0.1} ${y - r * 1.0}`} stroke="#f4f1ea" strokeWidth={r * 0.1} opacity={0.85} />
            <rect x={x - r * 0.28} y={y - r * 1.1} width={r * 0.56} height={r * 0.3} rx={r * 0.06} fill={`url(#mr${id})`} />
          </g>
        )}
        <g transform={`translate(${x} ${y}) scale(${sx} 1)`}>
          <ellipse cx={r * 0.12} cy={r * 0.16} rx={r} ry={r} fill="#000" opacity={0.55} style={{ filter: "blur(8px)" }} />
          <circle r={r} fill={`url(#mr${id})`} />
          <circle r={r * 0.9} fill={`url(#md${id})`} />
          <circle r={r * 0.68} fill="none" stroke={m[3]} strokeOpacity={0.45} strokeWidth={r * 0.035} />
          {/* laurel: two arcs of leaves (generic, no emblem) */}
          {Array.from({ length: 9 }, (_, i) => {
            const a = -Math.PI * 0.85 + (i / 8) * Math.PI * 0.7;
            return [-1, 1].map((sd) => (
              <ellipse key={`${i}${sd}`} cx={Math.cos(a) * r * 0.55 * sd} cy={-Math.sin(a) * r * 0.55 * -1} rx={r * 0.1} ry={r * 0.045} transform={`rotate(${(a * 180) / Math.PI * sd + 90 * sd} ${Math.cos(a) * r * 0.55 * sd} ${Math.sin(a) * r * 0.55})`} fill={m[2]} opacity={0.75} />
            ));
          })}
          <path d={`M0 ${-r * 0.3} L${r * 0.09} ${-r * 0.09} L${r * 0.3} ${-r * 0.08} L${r * 0.13} ${r * 0.06} L${r * 0.19} ${r * 0.28} L0 ${r * 0.15} L${-r * 0.19} ${r * 0.28} L${-r * 0.13} ${r * 0.06} L${-r * 0.3} ${-r * 0.08} L${-r * 0.09} ${-r * 0.09} Z`} fill={m[0]} stroke={m[2]} strokeWidth={r * 0.02} opacity={0.9} />
          <ellipse cx={lerp(-r * 0.5, r * 0.5, shine)} cy={-r * 0.35} rx={r * 0.16} ry={r * 0.6} transform={`rotate(28 ${lerp(-r * 0.5, r * 0.5, shine)} ${-r * 0.35})`} fill="#fff" opacity={0.35} style={{ filter: "blur(4px)" }} />
        </g>
      </Svg>
    </>
  );
};

/** Paper sheet with texture (base for clippings, folders, calendars). */
const Paper: React.FC<{ tint?: string; style?: React.CSSProperties; children?: React.ReactNode }> = ({ tint = C.paper, style, children }) => (
  <div style={{ position: "absolute", background: tint, overflow: "hidden", boxShadow: "0 26px 50px rgba(0,0,0,0.7), inset 0 0 60px rgba(90,60,20,0.35)", ...style }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.paper})`, backgroundSize: "700px auto", mixBlendMode: "multiply", opacity: 0.85 }} />
    {children}
  </div>
);

/** Manila archive folder lying on the desk, with a typed tab label. */
export const Folder: React.FC<{ x: number; y: number; w: number; h: number; deg?: number; label?: string; open?: number }> = ({ x, y, w, h, deg = 0, label = "ARSIP · AUDIRA", open = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h, transform: `rotate(${deg}deg)` }}>
    <Paper tint="#c79f5e" style={{ left: 0, top: 0, width: w, height: h, borderRadius: 10 }} />
    <Paper tint="#d3ad6c" style={{ left: 40, top: -54, width: 330, height: 80, borderRadius: "14px 14px 0 0" }}>
      <div style={{ position: "absolute", left: 22, top: 12, fontFamily: F_LABEL, fontWeight: 800, fontSize: 40, letterSpacing: 3, color: "#3a2410" }}>{label}</div>
    </Paper>
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "50% 0", transform: `perspective(1600px) rotateX(${open * 75}deg)`, background: "#b98f50", borderRadius: 10, opacity: open > 0.01 ? 1 : 0, boxShadow: "0 20px 40px rgba(0,0,0,0.6)" }} />
  </div>
);

/** Newspaper clipping. strike 0..1 draws a red marker line through the headline. */
export const Clipping: React.FC<{ x: number; y: number; w: number; deg?: number; head: string; kicker?: string; strike?: number; size?: number; lines?: number }> = ({ x, y, w, deg = 0, head, kicker, strike = 0, size = 86, lines = 6 }) => (
  <Paper style={{ left: x, top: y, width: w, transform: `rotate(${deg}deg)`, padding: "26px 30px 30px", clipPath: "polygon(0 2%, 4% 0, 30% 1.5%, 55% 0, 80% 1.2%, 100% 0, 99% 40%, 100% 100%, 70% 98.5%, 40% 100%, 8% 98.8%, 0 100%)" }}>
    {kicker && <div style={{ position: "relative", fontFamily: F_LABEL, fontWeight: 800, fontSize: 34, letterSpacing: 4, color: "#5b4a30", borderBottom: "3px solid #3b2f20", paddingBottom: 6 }}>{kicker}</div>}
    <div style={{ position: "relative", fontFamily: F_STAMP, fontSize: size, lineHeight: 1.02, color: "#1d1812", marginTop: 12 }}>
      {head}
      {strike > 0 && (
        <svg style={{ position: "absolute", left: -12, top: 0, width: "106%", height: "100%", overflow: "visible" }} viewBox="0 0 100 100" preserveAspectRatio="none">
          <path d="M0 58 C 25 50, 60 64, 100 46" stroke={C.ina} strokeWidth={9} fill="none" strokeLinecap="round" pathLength={1} strokeDasharray={1} strokeDashoffset={1 - clamp(strike)} vectorEffect="non-scaling-stroke" style={{ strokeWidth: 16 }} />
        </svg>
      )}
    </div>
    {Array.from({ length: lines }, (_, i) => <div key={i} style={{ position: "relative", height: 12, marginTop: 14, width: `${70 + random(`cl${head}${i}`) * 30}%`, background: "#6e6250", opacity: 0.55 }} />)}
  </Paper>
);

/** Rubber ink stamp printed on paper (in-world). k = impact 0..1 (scale down from 1.6). crack 0..1 splits it. */
export const InkStamp: React.FC<{ x: number; y: number; text: string; k: number; color?: string; deg?: number; size?: number; crack?: number; o?: number }> = ({ x, y, text, k, color = C.ina, deg = -8, size = 120, crack = 0, o = 1 }) => {
  if (k <= 0) return null;
  const e = 1 - Math.pow(1 - clamp(k), 3);
  const part = (clip: string, dx: number, dy: number, rot: number) => (
    <div style={{ position: "absolute", left: 0, top: 0, clipPath: clip, transform: `translate(${dx}px, ${dy}px) rotate(${rot}deg)` }}>
      <span style={{ display: "inline-block", fontFamily: F_STAMP, fontSize: size, lineHeight: 1, letterSpacing: 5, color, border: `${size * 0.08}px solid ${color}`, padding: `${size * 0.14}px ${size * 0.26}px ${size * 0.1}px`, whiteSpace: "nowrap", WebkitMaskImage: `url(${TEX.grain})`, WebkitMaskSize: "300px", maskImage: `url(${TEX.grain})`, maskSize: "300px", textShadow: `0 0 2px ${color}` }}>{text}</span>
    </div>
  );
  const c = clamp(crack);
  return (
    <div style={{ position: "absolute", left: x, top: y, transform: `translate(-50%, -50%) rotate(${deg}deg) scale(${1.6 - 0.6 * e})`, opacity: o * clamp(k * 4), mixBlendMode: "multiply" }}>
      <div style={{ position: "relative" }}>
        <span style={{ visibility: "hidden", fontFamily: F_STAMP, fontSize: size, letterSpacing: 5, border: `${size * 0.08}px solid`, padding: `${size * 0.14}px ${size * 0.26}px ${size * 0.1}px`, display: "inline-block", whiteSpace: "nowrap" }}>{text}</span>
        {part("polygon(0 0, 52% 0, 44% 40%, 56% 62%, 47% 100%, 0 100%)", -c * 26, c * 10, -c * 4)}
        {part("polygon(52% 0, 100% 0, 100% 100%, 47% 100%, 56% 62%, 44% 40%)", c * 30, -c * 6, c * 5)}
      </div>
    </div>
  );
};

/** Freezer rack of sample vials. lift = index raised by liftK (0..1). */
export const Vials: React.FC<{ t: number; x: number; y: number; cols?: number; rows?: number; gap?: number; lift?: number; liftK?: number; label?: string; hot?: number }> = ({ t, x, y, cols = 7, rows = 3, gap = 120, lift = -1, liftK = 0, label = "2012", hot = 0 }) => (
  <>
    {Array.from({ length: rows }, (_, r) => (
      <React.Fragment key={r}>
        <div style={{ position: "absolute", left: x - 40, top: y + r * 330 + 230, width: cols * gap + 60, height: 26, background: "linear-gradient(180deg, #e9f2f7, #7d8c97 50%, #2a3138)", boxShadow: "0 18px 30px rgba(0,0,0,0.7)" }} />
        {Array.from({ length: cols }, (_, i) => {
          const idx = r * cols + i, up = idx === lift ? liftK : 0;
          const vx = x + i * gap, vy = y + r * 330 - up * 160;
          const on = idx === lift && hot > 0;
          return (
            <div key={i} style={{ position: "absolute", left: vx, top: vy, width: 62, height: 230 }}>
              {on && <div style={{ position: "absolute", left: -70, top: -70, width: 200, height: 370, background: `radial-gradient(closest-side, rgba(255,70,80,${0.65 * hot}), transparent)` }} />}
              <div style={{ position: "absolute", left: 4, top: 0, width: 54, height: 40, borderRadius: 6, background: on ? "#d0202c" : "#3f6f8f", boxShadow: "inset 0 -6px 8px rgba(0,0,0,0.4)" }} />
              <div style={{ position: "absolute", left: 0, top: 36, width: 62, height: 194, borderRadius: "6px 6px 30px 30px", background: "linear-gradient(90deg, rgba(200,230,245,0.35), rgba(255,255,255,0.8) 30%, rgba(160,200,220,0.4) 60%, rgba(60,90,110,0.6))", border: "2px solid rgba(220,240,250,0.7)" }}>
                <div style={{ position: "absolute", left: 6, right: 6, bottom: 8, height: 90, borderRadius: "4px 4px 24px 24px", background: on ? "linear-gradient(180deg, #ffd56b, #d99a1c)" : "linear-gradient(180deg, #f3e3a0, #c9a54c)", opacity: 0.85 }} />
                <div style={{ position: "absolute", left: 0, right: 0, top: 34, height: 46, background: C.paper, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_STAMP, fontSize: 26, color: "#222" }}>{label}</div>
                <div style={{ position: "absolute", inset: 0, borderRadius: "6px 6px 30px 30px", background: `linear-gradient(180deg, rgba(255,255,255,${0.45 + 0.1 * Math.sin(t + idx)}), transparent 25%)` }} />
              </div>
            </div>
          );
        })}
      </React.Fragment>
    ))}
  </>
);

/** Horizontal scanner band sweeping across (lab). */
export const ScanLine: React.FC<{ x: number; y: number; w: number; o?: number; color?: string }> = ({ x, y, w, o = 0.8, color = C.teal }) => (
  <>
    <div style={{ position: "absolute", left: x, top: y - 60, width: w, height: 120, opacity: o * 0.5, background: `linear-gradient(180deg, transparent, ${color}, transparent)`, mixBlendMode: "screen", filter: "blur(10px)" }} />
    <div style={{ position: "absolute", left: x, top: y - 2, width: w, height: 5, opacity: o, background: "#e9fbff", boxShadow: `0 0 24px ${color}, 0 0 60px ${color}` }} />
  </>
);

/** Three-step podium (2 · 1 · 3). Top surfaces at y - heights. */
export const PODIUM_H = { 1: 420, 2: 300, 3: 220 } as const;
export const Podium: React.FC<{ x: number; y: number; w: number }> = ({ x, y, w }) => {
  const bw = w / 3;
  const block = (n: 1 | 2 | 3, bx: number) => (
    <div key={n} style={{ position: "absolute", left: bx, top: y - PODIUM_H[n], width: bw + 2, height: PODIUM_H[n] + 400, background: "linear-gradient(90deg, #8b8276, #e3d8c2 30%, #b7ab95 70%, #5c554b)", boxShadow: "inset 0 14px 0 rgba(255,255,255,0.35), inset 0 -60px 80px rgba(0,0,0,0.5)" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.plaster})`, backgroundSize: "600px auto", mixBlendMode: "multiply", opacity: 0.7 }} />
      <div style={{ position: "absolute", left: 0, right: 0, top: 40, textAlign: "center", fontFamily: F_STAMP, fontSize: 150, color: "#3d342a", opacity: 0.85, textShadow: "0 2px 0 rgba(255,255,255,0.4)" }}>{n}</div>
    </div>
  );
  return <>{block(2, x)}{block(1, x + bw)}{block(3, x + 2 * bw)}</>;
};

/** Wall calendar: big year on a page; flip 0..1 tears the page up to reveal `next`. */
export const Calendar: React.FC<{ x: number; y: number; w: number; h: number; year: string; next?: string; flip?: number; sub?: string; nextSub?: string }> = ({ x, y, w, h, year, next, flip = 0, sub, nextSub }) => {
  const page = (yr: string, sb?: string) => (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: h * 0.2, background: C.ina, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_LABEL, fontWeight: 800, fontSize: h * 0.08, letterSpacing: 6, color: "#fff" }}>{sb ?? "TAHUN"}</div>
      <div style={{ position: "absolute", left: 0, right: 0, top: h * 0.26, textAlign: "center", fontFamily: F_STAMP, fontSize: h * 0.5, lineHeight: 1, color: "#1d1812" }}>{yr}</div>
      {Array.from({ length: 3 }, (_, i) => <div key={i} style={{ position: "absolute", left: "12%", right: "12%", top: h * (0.84 + i * 0.045), height: 6, background: "#8a7b63", opacity: 0.4 }} />)}
    </>
  );
  const f = clamp(flip);
  return (
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
      {next && <Paper style={{ left: 0, top: 0, width: w, height: h }}>{page(next, nextSub)}</Paper>}
      {f < 0.98 && (
        <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "50% 0", transform: `perspective(1800px) rotateX(${-f * 100}deg)`, opacity: 1 - seg(f, 0.75, 0.98) }}>
          <Paper style={{ left: 0, top: 0, width: w, height: h }}>{page(year, sub)}</Paper>
          <div style={{ position: "absolute", inset: 0, background: `rgba(0,0,0,${f * 0.5})` }} />
        </div>
      )}
      {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: "absolute", left: w * (0.12 + i * 0.152), top: -26, width: 22, height: 56, borderRadius: 11, background: "linear-gradient(90deg, #444, #ddd, #555)", boxShadow: "0 4px 6px #000" }} />)}
    </div>
  );
};

/** Dot-matrix results board. rows: [rank, label, value]; hi = highlighted row (amber, flicker-in at hiK). */
export const DotBoard: React.FC<{ x: number; y: number; w: number; title: string; rows: [string, string, string][]; hi?: number; hiK?: number; size?: number }> = ({ x, y, w, title, rows, hi = -1, hiK = 1, size = 84 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, padding: "28px 36px 30px", background: "#08090b", border: "16px solid #23262b", borderRadius: 8, boxShadow: "0 50px 90px rgba(0,0,0,0.85), inset 0 0 50px #000" }}>
    <div style={{ fontFamily: F_STAMP, fontSize: size * 0.62, letterSpacing: 8, color: C.amber, textShadow: `0 0 18px ${C.amber}`, borderBottom: "4px dashed #3a2a12", paddingBottom: 10, marginBottom: 10 }}>{title}</div>
    {rows.map(([n, l, v], i) => {
      const on = i === hi;
      const col = on ? (hiK > 0.5 ? "#ffd27a" : "#5a4a2a") : "#e6d3a8";
      return (
        <div key={i} style={{ display: "flex", gap: 30, fontFamily: F_STAMP, fontSize: size, lineHeight: 1.16, color: col, opacity: on ? 1 : 0.78, textShadow: on ? "0 0 22px rgba(255,190,80,0.9)" : "0 0 12px rgba(255,200,120,0.35)", background: on ? `rgba(255,170,40,${0.16 * hiK})` : undefined, padding: "0 12px" }}>
          <span style={{ width: size * 0.7 }}>{n}</span><span style={{ flex: 1 }}>{l}</span><span>{v}</span>
        </div>
      );
    })}
    <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle, transparent 2.2px, rgba(8,9,11,0.55) 3px)", backgroundSize: "7px 7px", pointerEvents: "none" }} />
  </div>
);

/** Barbell with bumper plates; centre at (x, y). */
export const Barbell: React.FC<{ x: number; y: number; w?: number; deg?: number; s?: number }> = ({ x, y, w = 760, deg = 0, s = 1 }) => {
  const plate = (px: number, h: number, c: string, k: string) => <rect key={k} x={px} y={-h / 2} width={34} height={h} rx={6} fill={c} stroke="#000" strokeOpacity={0.5} strokeWidth={3} />;
  return (
    <Svg>
      <defs><linearGradient id="bar52" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#f2f4f6" /><stop offset="0.5" stopColor="#8d959e" /><stop offset="1" stopColor="#2b2f34" /></linearGradient></defs>
      <g transform={`translate(${x} ${y}) rotate(${deg}) scale(${s})`}>
        <rect x={-w / 2} y={-9} width={w} height={18} rx={8} fill="url(#bar52)" />
        {[-1, 1].map((sd) => (
          <g key={sd} transform={`scale(${sd} 1)`}>
            {plate(w / 2 - 210, 300, "#b71c26", `a${sd}`)}
            {plate(w / 2 - 172, 300, "#b71c26", `b${sd}`)}
            {plate(w / 2 - 134, 270, "#1f4fa0", `c${sd}`)}
            {plate(w / 2 - 98, 200, "#d8b02a", `d${sd}`)}
            <rect x={w / 2 - 64} y={-24} width={26} height={48} rx={4} fill="#c9cdd2" />
          </g>
        ))}
      </g>
    </Svg>
  );
};

/** Badminton court floor in perspective with white lines and a net. */
export const Court: React.FC<{ y: number; netY?: number }> = ({ y, netY = 0 }) => (
  <>
    <div style={{ position: "absolute", left: -500, top: y, width: 2080, height: 1500, background: "linear-gradient(180deg, #0f3a33, #1d5c4f 40%, #0b2a25)", overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.floor})`, backgroundSize: "800px auto", mixBlendMode: "overlay", opacity: 0.7 }} />
    </div>
    <Svg>
      <g stroke="#f2efe6" strokeWidth={8} fill="none" opacity={0.85}>
        <path d={`M300 ${y + 10} L780 ${y + 10} L1180 ${y + 900} L-100 ${y + 900} Z`} />
        <path d={`M540 ${y + 10} L540 ${y + 900}`} />
        <path d={`M200 ${y + 230} L880 ${y + 230}`} />
        <path d={`M120 ${y + 420} L960 ${y + 420}`} />
      </g>
      {netY > 0 && (
        <g>
          <rect x={150} y={netY} width={780} height={110} fill="none" />
          {Array.from({ length: 40 }, (_, i) => <line key={`v${i}`} x1={150 + i * 20} y1={netY} x2={150 + i * 20} y2={netY + 110} stroke="#ddd" strokeOpacity={0.35} strokeWidth={2} />)}
          {Array.from({ length: 6 }, (_, j) => <line key={`h${j}`} x1={150} y1={netY + j * 22} x2={930} y2={netY + j * 22} stroke="#ddd" strokeOpacity={0.35} strokeWidth={2} />)}
          <rect x={150} y={netY - 8} width={780} height={14} fill="#f4f1ea" />
          <rect x={136} y={netY - 20} width={16} height={360} fill="#c9ccd1" />
          <rect x={928} y={netY - 20} width={16} height={360} fill="#c9ccd1" />
        </g>
      )}
    </Svg>
  </>
);

/** Shuttlecock: cork head at (x, y), feathers trailing toward deg (0 = feathers up). */
export const Shuttle: React.FC<{ x: number; y: number; s?: number; deg?: number; trail?: number }> = ({ x, y, s = 1, deg = 0, trail = 0 }) => (
  <Svg>
    {trail > 0 && <path d={`M${x} ${y} l${-Math.sin((deg * Math.PI) / 180) * -260 * trail} ${Math.cos((deg * Math.PI) / 180) * -260 * trail}`} stroke="#fff" strokeWidth={14 * s} strokeOpacity={0.25} strokeLinecap="round" style={{ filter: "blur(6px)" }} />}
    <g transform={`translate(${x} ${y}) rotate(${deg}) scale(${s})`}>
      <path d="M-14 -10 L-44 -96 L44 -96 L14 -10 Z" fill="#f7f5ef" stroke="#bbb" strokeWidth={2} />
      {[-30, -10, 10, 30].map((u) => <line key={u} x1={u * 0.3} y1={-10} x2={u} y2={-96} stroke="#999" strokeWidth={2} />)}
      <ellipse cx={0} cy={0} rx={18} ry={16} fill="#e6dccb" stroke="#8a7b63" strokeWidth={3} />
    </g>
  </Svg>
);

/** Racket held at (x, y) pointing deg. */
export const Racket: React.FC<{ x: number; y: number; deg: number; s?: number }> = ({ x, y, deg, s = 1 }) => (
  <Svg>
    <g transform={`translate(${x} ${y}) rotate(${deg}) scale(${s})`}>
      <rect x={-6} y={-150} width={12} height={150} fill="#222" />
      <ellipse cx={0} cy={-230} rx={58} ry={82} fill="rgba(255,255,255,0.08)" stroke="#e7e3da" strokeWidth={9} />
      {Array.from({ length: 7 }, (_, i) => <line key={i} x1={-50 + i * 16} y1={-300} x2={-50 + i * 16} y2={-160} stroke="#ddd" strokeOpacity={0.4} strokeWidth={2} />)}
    </g>
  </Svg>
);

/** Generic oval stadium silhouette with a ring roof (no real-stadium likeness). */
export const Stadium: React.FC<{ y: number; lit?: number }> = ({ y, lit = 1 }) => (
  <Svg>
    <defs><linearGradient id="st52" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#2b1d22" /><stop offset="1" stopColor="#0c0a0d" /></linearGradient></defs>
    <path d={`M-80 ${y + 260} Q 540 ${y - 200} 1160 ${y + 260} L1160 ${y + 600} L-80 ${y + 600} Z`} fill="url(#st52)" />
    <path d={`M-40 ${y + 210} Q 540 ${y - 240} 1120 ${y + 210}`} stroke="#d7c2a0" strokeOpacity={0.55} strokeWidth={14} fill="none" />
    {Array.from({ length: 22 }, (_, i) => {
      const u = i / 21, px = lerp(-20, 1100, u), py = y + 230 - Math.sin(u * Math.PI) * 330;
      return <line key={i} x1={px} y1={py} x2={px} y2={y + 600} stroke="#000" strokeOpacity={0.45} strokeWidth={10} />;
    })}
    {Array.from({ length: 30 }, (_, i) => {
      const u = (i + 0.5) / 30, px = lerp(0, 1080, u), py = y + 330 - Math.sin(u * Math.PI) * 300;
      return <rect key={`w${i}`} x={px - 10} y={py} width={20} height={34} fill={C.amber} opacity={lit * (0.35 + 0.4 * random(`sw${i}`))} />;
    })}
  </Svg>
);

/** 8 x 5 grid of 40 medal discs; n = how many lit so far; first `gold` are gold. */
export const MedalGrid: React.FC<{ x: number; y: number; n: number; gold?: number; cell?: number; t: number }> = ({ x, y, n, gold = 10, cell = 150, t }) => (
  <Svg>
    <defs>
      <radialGradient id="mg52g" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#fff6d0" /><stop offset="0.5" stopColor="#f2c14e" /><stop offset="1" stopColor="#6d4508" /></radialGradient>
      <radialGradient id="mg52s" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#f6f8fb" /><stop offset="0.55" stopColor="#9aa4b0" /><stop offset="1" stopColor="#2b3138" /></radialGradient>
      <radialGradient id="mg52b" cx="0.35" cy="0.3" r="0.9"><stop offset="0" stopColor="#ffd8b5" /><stop offset="0.55" stopColor="#b56c35" /><stop offset="1" stopColor="#3a1c08" /></radialGradient>
    </defs>
    {Array.from({ length: 40 }, (_, i) => {
      const c = i % 5, r = Math.floor(i / 5), cx = x + c * cell, cy = y + r * cell * 0.86;
      const on = i < n, isG = i < gold;
      const k = clamp(n - i);
      const fill = isG ? "url(#mg52g)" : i % 2 ? "url(#mg52s)" : "url(#mg52b)";
      const pulse = isG && on ? 1 + 0.05 * Math.sin(t * 6 + i) : 1;
      return (
        <g key={i} transform={`translate(${cx} ${cy}) scale(${(0.6 + 0.4 * k) * pulse})`} opacity={on ? 1 : 0.18}>
          {isG && on && <circle r={cell * 0.5} fill="#ffd56b" opacity={0.25} style={{ filter: "blur(10px)" }} />}
          <circle r={cell * 0.36} fill={on ? fill : "#3a3f47"} stroke="#000" strokeOpacity={0.5} strokeWidth={4} />
          <circle r={cell * 0.26} fill="none" stroke="#000" strokeOpacity={0.25} strokeWidth={3} />
        </g>
      );
    })}
  </Svg>
);

/** Desk surface (wood) receding up; keeps a warm lamp pool at (lx, ly) in screen px. */
export const Desk: React.FC<{ y: number; lx?: number; ly?: number }> = ({ y, lx = 540, ly = 300 }) => (
  <div style={{ position: "absolute", left: -500, top: y, width: 2080, height: 2000, background: "#4a3322", overflow: "hidden" }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.wood})`, backgroundSize: "900px auto", mixBlendMode: "overlay" }} />
    <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse 900px 700px at ${lx + 500}px ${ly}px, #fff, #8a6a4a 45%, #160e08 100%)`, mixBlendMode: "multiply" }} />
  </div>
);

/** Typed caption card in-world (e.g. "IOC PUTUSKAN · NOV 2020"), text only. */
export const Card: React.FC<{ x: number; y: number; w: number; deg?: number; top: string; big: string; color?: string }> = ({ x, y, w, deg = 0, top, big, color = "#1d1812" }) => (
  <Paper style={{ left: x, top: y, width: w, transform: `rotate(${deg}deg)`, padding: "24px 30px", borderTop: `16px solid ${C.ina}` }}>
    <div style={{ position: "relative", fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 4, color: "#5b4a30" }}>{top}</div>
    <div style={{ position: "relative", fontFamily: F_STAMP, fontSize: 96, lineHeight: 1.02, color }}>{big}</div>
    <div style={{ position: "relative", fontFamily: F_CAPTION, fontWeight: 500, fontSize: 30, color: "#6e6250", marginTop: 6 }}>Arsip resmi · catatan hasil</div>
  </Paper>
);
