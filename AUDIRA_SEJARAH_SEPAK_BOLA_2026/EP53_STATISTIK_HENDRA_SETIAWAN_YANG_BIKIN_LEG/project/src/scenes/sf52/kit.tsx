// EP52 props (CHRONICLE 2D, base copied from sf47 FILMNOIR kit). People are faceless backlit silhouettes with a cold rim; no real faces, no club crests.
import React from "react";
import { random } from "remotion";
import { C, F_STAMP, Glow, Svg, TEX, clamp, lerp, seg, type V } from "./lib.tsx";

// ---------------------------------------------------------------- silhouettes
/** Joint set in local units: feet on y = 0, standing height about 760. */
export type Body = { head: V; neck: V; hip: V; kneeL: V; kneeR: V; footL: V; footR: V; elbL: V; elbR: V; handL: V; handR: V };
export const STAND: Body = { head: [0, -700], neck: [0, -610], hip: [0, -380], kneeL: [-34, -190], kneeR: [34, -190], footL: [-50, 0], footR: [50, 0], elbL: [-70, -470], elbR: [70, -470], handL: [-80, -350], handR: [80, -350] };
/** On both knees, bowed, hands on the back of the head (own-goal despair). Faces +x. */
export const KNEEL: Body = { head: [96, -392], neck: [60, -440], hip: [-40, -250], kneeL: [40, -40], kneeR: [90, -30], footL: [-190, -6], footR: [-160, 0], elbL: [150, -470], elbR: [10, -500], handL: [70, -440], handR: [50, -452] };
export const ARMS_UP: Body = { ...STAND, elbL: [-110, -760], elbR: [110, -760], handL: [-130, -900], handR: [130, -900] };
export const PUSH: Body = { head: [70, -680], neck: [50, -600], hip: [-20, -370], kneeL: [10, -190], kneeR: [60, -200], footL: [-120, 0], footR: [110, 0], elbL: [150, -520], elbR: [130, -470], handL: [250, -560], handR: [240, -500] };
/** Barbell locked overhead (snatch / jerk finish). */
export const LIFT: Body = { head: [0, -700], neck: [0, -610], hip: [0, -380], kneeL: [-70, -190], kneeR: [70, -190], footL: [-110, 0], footR: [110, 0], elbL: [-150, -760], elbR: [150, -760], handL: [-220, -900], handR: [220, -900] };
/** Barbell racked on the shoulders (clean). */
export const RACK: Body = { head: [0, -690], neck: [0, -600], hip: [0, -360], kneeL: [-80, -170], kneeR: [80, -170], footL: [-110, 0], footR: [110, 0], elbL: [-120, -560], elbR: [120, -560], handL: [-150, -640], handR: [150, -640] };
/** One arm raised high holding something (medal / shuttle hit). */
export const HOLD_UP: Body = { ...STAND, elbR: [90, -760], handR: [110, -920], elbL: [-70, -470], handL: [-60, -340] };
/** Overhead smash, racket arm cocked behind the head. */
export const SMASH: Body = { head: [20, -690], neck: [10, -600], hip: [-10, -370], kneeL: [-80, -180], kneeR: [60, -200], footL: [-160, 0], footR: [120, -10], elbL: [-140, -720], handL: [-160, -860], elbR: [120, -760], handR: [60, -900] };
/** Arm stretched forward handing something over. */
export const GIVE: Body = { ...STAND, elbR: [130, -540], handR: [250, -560] };
export const mixBody = (p: Body, q: Body, k: number): Body => {
  const o = {} as Body;
  (Object.keys(p) as (keyof Body)[]).forEach((n) => { o[n] = [lerp(p[n][0], q[n][0], k), lerp(p[n][1], q[n][1], k)]; });
  return o;
};
const bodyPaths = (b: Body) => {
  const L = (a: V, c: V) => `M${a[0]} ${a[1]} L${c[0]} ${c[1]}`;
  return {
    torso: L(b.neck, b.hip),
    legs: [L(b.hip, b.kneeL) + L(b.kneeL, b.footL).replace("M", " M"), L(b.hip, b.kneeR) + L(b.kneeR, b.footR).replace("M", " M")],
    arms: [L(b.neck, b.elbL) + L(b.elbL, b.handL).replace("M", " M"), L(b.neck, b.elbR) + L(b.elbR, b.handR).replace("M", " M")],
  };
};
/** One faceless person: flat dark fill + a cold rim offset toward the key light (upper left by default). */
export const Person: React.FC<{ x: number; y: number; s?: number; body: Body; flip?: boolean; tone?: string; rim?: number; rimDir?: V; shirt?: string; rimColor?: string; ina?: boolean }> = ({ x, y, s = 1, body, flip, tone = "#0b0c0f", rim = 0.8, rimDir = [-7, -5], shirt, rimColor = C.rim, ina }) => {
  const p = bodyPaths(body);
  const draw = (fill: string, dx = 0, dy = 0, o = 1) => (
    <g transform={`translate(${dx} ${dy})`} opacity={o} stroke={fill} strokeLinecap="round" strokeLinejoin="round" fill="none">
      {p.legs.map((d, i) => <path key={`l${i}`} d={d} strokeWidth={58} />)}
      <path d={p.torso} strokeWidth={128} />
      {p.arms.map((d, i) => <path key={`a${i}`} d={d} strokeWidth={42} />)}
      <circle cx={body.neck[0]} cy={body.neck[1] - 10} r={30} fill={fill} stroke="none" />
      <ellipse cx={body.head[0]} cy={body.head[1]} rx={50} ry={58} fill={fill} stroke="none" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${flip ? -s : s} ${s})`}>
      <ellipse cx={0} cy={6} rx={170} ry={20} fill="#000" opacity={0.6} style={{ filter: "blur(10px)" }} />
      {ina && draw("#f4f1ea", flip ? 8 : -8, 3, 0.95)}
      {rim > 0 && draw(ina ? "#e3242f" : rimColor, flip ? -rimDir[0] : rimDir[0], rimDir[1], rim)}
      {draw(tone)}
      {shirt && <path d={p.torso} stroke={shirt} strokeWidth={96} strokeLinecap="round" opacity={0.5} />}
    </g>
  );
};
/** Side view of a man on both knees, torso bowed forward, head dropped, both hands clasped on the back of the head.
 *  Drawn as explicit shapes so head, arms and torso read apart (the stroke Person merged them). Faces +x, knees on y = 0. */
export const Kneeler: React.FC<{ x: number; y: number; s?: number; tone?: string; rim?: number; rimDir?: V }> = ({ x, y, s = 1, tone = "#0b0c0f", rim = 1, rimDir = [-6, -8] }) => {
  const draw = (fill: string, dx = 0, dy = 0, o = 1) => (
    <g transform={`translate(${dx} ${dy})`} opacity={o} fill={fill} stroke={fill} strokeLinecap="round" strokeLinejoin="round">
      {/* shins flat on the grass behind the knees, feet pointing back */}
      <path d="M40 -26 L-170 -22" strokeWidth={54} fill="none" />
      <path d="M-170 -22 L-218 -6" strokeWidth={30} fill="none" />
      {/* thigh: knee up to hip */}
      <path d="M40 -30 L0 -220" strokeWidth={92} fill="none" />
      {/* torso bowed about 45 degrees: rounded back on top, belly underneath */}
      <path d="M-48 -240 Q-30 -380 80 -440 Q150 -478 196 -430 Q214 -396 178 -372 Q110 -320 64 -200 Z" stroke="none" />
      {/* far arm: elbow up beside the head, forearm back to the nape */}
      <path d="M150 -440 L280 -515 L236 -444" strokeWidth={34} fill="none" opacity={0.9} />
      {/* head dropped in front of and below the shoulders, on a short neck */}
      <path d="M176 -410 L222 -384" strokeWidth={44} fill="none" />
      <ellipse cx={256} cy={-352} rx={50} ry={56} transform="rotate(-35 256 -352)" stroke="none" />
      {/* near arm: elbow out in front, forearm back over the skull, hand on the back of the head */}
      <path d="M140 -420 L318 -470 L246 -414" strokeWidth={38} fill="none" />
      <ellipse cx={240} cy={-410} rx={30} ry={22} transform="rotate(-30 240 -410)" stroke="none" />
    </g>
  );
  return (
    <g transform={`translate(${x} ${y}) scale(${s})`}>
      <ellipse cx={-60} cy={8} rx={230} ry={22} fill="#000" opacity={0.65} style={{ filter: "blur(10px)" }} />
      {rim > 0 && draw(C.rim, rimDir[0], rimDir[1], rim)}
      {draw(tone)}
    </g>
  );
};
/** Rows of seeded head-and-shoulder silhouettes (crowd). raise = share of raised arms. */
export const Crowd: React.FC<{ t: number; seed: string; y: number; rows?: number; n?: number; s?: number; raise?: number; sway?: number; push?: number; tone?: string; rim?: number; x0?: number; w?: number }> = ({ t, seed, y, rows = 3, n = 14, s = 1, raise = 0, sway = 1, push = 0, tone = "#0a0b0d", rim = 0.5, x0 = -120, w = 1320 }) => (
  <Svg>
    {Array.from({ length: rows }, (_, r) => (
      <g key={r}>
        {Array.from({ length: n }, (_, i) => {
          const R = (k: number) => random(`${seed}-${r}-${i}-${k}`);
          const sc = s * (0.78 + 0.12 * r) * (0.9 + R(0) * 0.2);
          const px = x0 + ((i + (r % 2) * 0.5 + R(1) * 0.4) / n) * w + Math.sin(t * (1.3 + R(2)) + R(3) * 6) * 8 * sway + push * (14 + R(4) * 30) * Math.sin(t * 3 + R(5) * 6);
          const py = y + r * 120 * s + Math.abs(Math.sin(t * (2 + R(6) * 2) + R(7) * 6)) * 10 * sway;
          const up = R(8) < raise;
          const b = up ? ARMS_UP : STAND;
          return <Person key={i} x={px} y={py + 620 * sc} s={sc} body={b} tone={tone} rim={rim * (0.4 + 0.6 * R(9))} />;
        })}
      </g>
    ))}
  </Svg>
);

// ---------------------------------------------------------------- football hook
/** Goal frame seen from the pitch, slightly from the side. Net cells ripple from `hit` (s). */
export const Goal: React.FC<{ t: number; x: number; y: number; w: number; h: number; hit?: number }> = ({ t, x, y, w, h, hit = 999 }) => {
  const r = t > hit ? Math.exp(-(t - hit) * 2.4) * Math.sin((t - hit) * 16) : 0;
  const cols = 16, rows = 9, back = 150;
  return (
    <Svg>
      <defs>
        <linearGradient id="post47" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor="#6d747c" /><stop offset="0.35" stopColor="#f4f1e8" /><stop offset="0.6" stopColor="#c9ccd0" /><stop offset="1" stopColor="#3a3f45" /></linearGradient>
      </defs>
      <g stroke="#d7dbe0" strokeOpacity={0.45} strokeWidth={2.4} fill="none">
        {Array.from({ length: cols + 1 }, (_, i) => {
          const u = i / cols, bx = x + u * w, k = 1 - Math.abs(u - 0.55) * 1.6;
          return <path key={`c${i}`} d={`M${bx} ${y} Q${bx + 30 + r * 60 * k} ${y + h * 0.5} ${bx + 20} ${y + h + 20}`} />;
        })}
        {Array.from({ length: rows + 1 }, (_, j) => {
          const v = j / rows, by = y + v * h;
          return <path key={`r${j}`} d={`M${x} ${by} Q${x + w / 2} ${by + 40 * v + r * 70 * Math.sin(v * 3)} ${x + w} ${by}`} />;
        })}
        <path d={`M${x} ${y} L${x + back} ${y + back * 0.5} L${x + w - back * 0.2} ${y + back * 0.5} L${x + w} ${y}`} />
      </g>
      <rect x={x - 22} y={y - 22} width={w + 44} height={24} fill="url(#post47)" />
      <rect x={x - 22} y={y - 22} width={24} height={h + 30} fill="url(#post47)" />
      <rect x={x + w - 2} y={y - 22} width={24} height={h + 30} fill="url(#post47)" />
      <path d={`M${x - 22} ${y + 2} h${w + 44}`} stroke="#000" strokeOpacity={0.35} strokeWidth={4} />
    </Svg>
  );
};
export const Ball: React.FC<{ x: number; y: number; r: number; spin: number }> = ({ x, y, r, spin }) => (
  <Svg>
    <defs>
      <radialGradient id="ball47" cx="0.32" cy="0.28" r="0.9"><stop offset="0" stopColor="#ffffff" /><stop offset="0.45" stopColor="#c9c7c0" /><stop offset="0.85" stopColor="#3b3d40" /><stop offset="1" stopColor="#141516" /></radialGradient>
      <clipPath id="ballc47"><circle cx={x} cy={y} r={r} /></clipPath>
    </defs>
    <ellipse cx={x + r * 0.2} cy={y + r * 0.96} rx={r * 1.2} ry={r * 0.22} fill="#000" opacity={0.7} style={{ filter: "blur(6px)" }} />
    <circle cx={x} cy={y} r={r} fill="url(#ball47)" />
    <g clipPath="url(#ballc47)" transform={`rotate(${spin} ${x} ${y})`} fill="#111" opacity={0.75}>
      {[[0, 0], [0.95, 0.2], [-0.8, 0.6], [0.3, -0.98], [-0.6, -0.85], [0.7, 0.95]].map(([u, v], i) => (
        <polygon key={i} points={Array.from({ length: 5 }, (_, k) => { const a = (k / 5) * Math.PI * 2 - Math.PI / 2; return `${x + u * r + Math.cos(a) * r * 0.32},${y + v * r + Math.sin(a) * r * 0.32}`; }).join(" ")} />
      ))}
    </g>
    <circle cx={x} cy={y} r={r} fill="none" stroke={C.rim} strokeOpacity={0.5} strokeWidth={4} />
  </Svg>
);
/** Grass strip with mown stripes and a white line, lit from the left. */
export const Pitch: React.FC<{ y: number; light?: string }> = ({ y, light = "radial-gradient(ellipse 900px 500px at 420px 120px, #fff, #555 55%, #0d0e10 100%)" }) => (
  <div style={{ position: "absolute", left: -500, top: y, width: 2080, height: 1400, overflow: "hidden", background: "#3c4038" }}>
    <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(90deg, rgba(255,255,255,0.07) 0 160px, rgba(0,0,0,0.12) 160px 320px)" }} />
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.floor})`, backgroundSize: "700px auto", mixBlendMode: "overlay", opacity: 0.8 }} />
    <div style={{ position: "absolute", left: 0, right: 0, top: 26, height: 14, background: "#e9e6dc", opacity: 0.85 }} />
    <div style={{ position: "absolute", inset: 0, background: light, mixBlendMode: "multiply" }} />
  </div>
);

// ---------------------------------------------------------------- stadium pieces
/** Concrete terrace steps receding upward (side light from the left). */
export const Terrace: React.FC<{ y: number; steps?: number; h?: number; tint?: string; light?: string }> = ({ y, steps = 9, h = 110, tint = "#5d6066", light = "radial-gradient(ellipse 1100px 900px at 300px 300px, #fff, #666 50%, #111 100%)" }) => (
  <div style={{ position: "absolute", left: -500, top: y, width: 2080, height: steps * h, overflow: "hidden" }}>
    {Array.from({ length: steps }, (_, i) => (
      <div key={i} style={{ position: "absolute", left: 0, right: 0, top: i * h, height: h, background: `linear-gradient(180deg, #c8c4bb 0 10%, ${tint} 16%, #2a2c30 100%)` }} />
    ))}
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.plaster})`, backgroundSize: "900px auto", mixBlendMode: "overlay" }} />
    <div style={{ position: "absolute", inset: 0, background: light, mixBlendMode: "multiply" }} />
  </div>
);
/** Floodlight tower head (grid of lamps) with glare. */
export const Flood: React.FC<{ x: number; y: number; s?: number; on?: number }> = ({ x, y, s = 1, on = 1 }) => (
  <>
    <Svg>
      <g transform={`translate(${x} ${y}) scale(${s})`}>
        <rect x={-18} y={120} width={36} height={1400} fill="#0b0c0e" />
        <rect x={-130} y={-10} width={260} height={150} rx={6} fill="#15171a" />
        {Array.from({ length: 12 }, (_, i) => <rect key={i} x={-116 + (i % 4) * 60} y={4 + Math.floor(i / 4) * 44} width={50} height={36} rx={4} fill={on > 0.5 ? "#fffbe9" : "#2a2c30"} opacity={0.6 + 0.4 * on} />)}
      </g>
    </Svg>
    <Glow x={x} y={y + 60 * s} r={260 * s} o={0.75 * on} color="#fff6dc" />
    <Glow x={x} y={y + 60 * s} r={90 * s} o={0.9 * on} color="#ffffff" />
  </>
);
/** Steel door in a concrete wall, optional bolt. open 0..1 swings the leaf inward. */
export const SteelDoor: React.FC<{ x: number; y: number; w: number; h: number; open?: number; label?: string; glow?: number }> = ({ x, y, w, h, open = 0, label, glow = 0 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, height: h }}>
    <div style={{ position: "absolute", inset: -26, background: "#1a1c1f", boxShadow: "inset 0 0 40px #000, 0 30px 60px rgba(0,0,0,0.8)" }} />
    <div style={{ position: "absolute", inset: 0, background: glow ? `radial-gradient(ellipse at 50% 70%, rgba(255,240,210,${glow}), rgba(40,40,40,${glow * 0.4}) 70%, #050506)` : "#050506" }} />
    <div style={{ position: "absolute", left: 0, top: 0, width: w, height: h, transformOrigin: "0 50%", transform: `perspective(1400px) rotateY(${-open * 70}deg)`, background: "linear-gradient(90deg, #474c53, #8d949c 35%, #5b6168 70%, #2a2d31)", boxShadow: "inset 0 0 0 10px #2c3035" }}>
      <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.brushed})`, backgroundSize: "500px auto", mixBlendMode: "overlay", opacity: 0.9 }} />
      {[0.2, 0.5, 0.8].map((v) => <div key={v} style={{ position: "absolute", left: 18, right: 18, top: `${v * 100}%`, height: 10, background: "#2e3237", boxShadow: "0 2px 0 rgba(255,255,255,0.18)" }} />)}
      {Array.from({ length: 10 }, (_, i) => <div key={i} style={{ position: "absolute", left: i % 2 ? w - 34 : 22, top: 30 + Math.floor(i / 2) * (h - 60) / 4, width: 12, height: 12, borderRadius: 6, background: "#c9cdd2", boxShadow: "1px 2px 2px #000" }} />)}
    </div>
    {label && <div style={{ position: "absolute", left: 0, right: 0, top: -96, textAlign: "center", fontFamily: F_STAMP, fontSize: 56, color: C.bone, letterSpacing: 3, textShadow: "0 4px 14px #000" }}>{label}</div>}
  </div>
);
/** Vertical bars (fence / cage). */
export const Bars: React.FC<{ x: number; y: number; w: number; h: number; gap?: number; thick?: number; tone?: string; top?: boolean }> = ({ x, y, w, h, gap = 70, thick = 16, tone = "#16181b", top = true }) => (
  <Svg>
    <defs><linearGradient id={`bar47${thick}`} x1="0" y1="0" x2="1" y2="0"><stop offset="0" stopColor={tone} /><stop offset="0.3" stopColor="#8a929b" /><stop offset="0.55" stopColor={tone} /><stop offset="1" stopColor="#050506" /></linearGradient></defs>
    {Array.from({ length: Math.floor(w / gap) + 1 }, (_, i) => <rect key={i} x={x + i * gap} y={y} width={thick} height={h} fill={`url(#bar47${thick})`} />)}
    {top && <rect x={x - 10} y={y} width={w + 30} height={thick * 1.4} fill={`url(#bar47${thick})`} />}
    <rect x={x - 10} y={y + h * 0.55} width={w + 30} height={thick} fill={`url(#bar47${thick})`} opacity={0.9} />
  </Svg>
);
/** Generic two-tone knitted scarf (no crest, no text), hanging or lying. */
export const Scarf: React.FC<{ x: number; y: number; deg?: number; len?: number; a?: string; b?: string }> = ({ x, y, deg = 0, len = 420, a = "#c8c3b6", b = "#2b2d31" }) => (
  <div style={{ position: "absolute", left: x, top: y, width: 80, height: len, transformOrigin: "40px 0", transform: `rotate(${deg}deg)`, background: `repeating-linear-gradient(180deg, ${a} 0 46px, ${b} 46px 92px)`, boxShadow: "8px 14px 24px rgba(0,0,0,0.7)", borderRadius: 6 }}>
    <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.cloth})`, backgroundSize: "160px auto", mixBlendMode: "overlay" }} />
    <div style={{ position: "absolute", left: 4, right: 4, bottom: -26, height: 26, background: `repeating-linear-gradient(90deg, ${a} 0 5px, transparent 5px 10px)` }} />
    <div style={{ position: "absolute", inset: 0, background: "linear-gradient(90deg, rgba(0,0,0,0.5), transparent 40%, rgba(255,255,255,0.15) 60%, rgba(0,0,0,0.5))" }} />
  </div>
);
/** Candle with a flickering flame. lit 0..1. */
export const Candle: React.FC<{ t: number; x: number; y: number; s?: number; lit?: number; seed?: number }> = ({ t, x, y, s = 1, lit = 1, seed = 0 }) => {
  const fl = 1 + 0.08 * Math.sin(t * 13 + seed * 3) + 0.05 * Math.sin(t * 29 + seed);
  return (
    <>
      <Glow x={x} y={y - 40 * s} r={240 * s * lit} o={0.55 * lit} color={C.candle} />
      <div style={{ position: "absolute", left: x - 34 * s, top: y, width: 68 * s, height: 190 * s, borderRadius: `${10 * s}px`, background: "linear-gradient(90deg, #6f6658, #efe6d2 40%, #c9bea8 70%, #4a443b)", boxShadow: `0 ${20 * s}px ${30 * s}px rgba(0,0,0,0.7)` }}>
        <div style={{ position: "absolute", inset: 0, background: `radial-gradient(ellipse at 50% 0%, rgba(255,200,120,${0.7 * lit}), transparent 60%)` }} />
      </div>
      <div style={{ position: "absolute", left: x - 3 * s, top: y - 16 * s, width: 6 * s, height: 18 * s, background: "#1b1714" }} />
      {lit > 0.02 && (
        <div style={{ position: "absolute", left: x - 16 * s, top: y - 76 * s, width: 32 * s, height: 64 * s * fl * lit, transformOrigin: "50% 100%", transform: `scaleY(${lit})`, borderRadius: "50% 50% 45% 45% / 70% 70% 30% 30%", background: "radial-gradient(ellipse at 50% 75%, #fff 0 18%, #ffe39a 40%, #ff9a2e 75%, transparent 100%)", filter: "blur(1px)", mixBlendMode: "screen" }} />
      )}
    </>
  );
};
/** Wooden plaque with stamped text (dates, brand). glow 0..1 = lamp above it on. */
export const Plaque: React.FC<{ x: number; y: number; w: number; h: number; text: string; size: number; glow?: number; color?: string }> = ({ x, y, w, h, text, size, glow = 1, color = C.bone }) => (
  <>
    <Glow x={x + w / 2} y={y - 20} r={w * 0.9} o={0.45 * glow} />
    <div style={{ position: "absolute", left: x, top: y, width: w, height: h, background: "#3a2f25", backgroundImage: `url(${TEX.wood})`, backgroundSize: "600px auto", backgroundBlendMode: "multiply", boxShadow: "inset 0 0 0 6px rgba(0,0,0,0.5), 0 24px 40px rgba(0,0,0,0.8)", display: "flex", alignItems: "center", justifyContent: "center", filter: `brightness(${0.35 + 0.75 * glow})` }}>
      <span style={{ fontFamily: F_STAMP, fontSize: size, letterSpacing: 4, whiteSpace: "nowrap", color, textShadow: "0 2px 0 #000, 0 0 18px rgba(255,220,150,0.25)" }}>{text}</span>
    </div>
  </>
);
/** Score board panel: two rows of team text + score. */
export const Board: React.FC<{ x: number; y: number; w: number; rows: [string, string][]; flick?: number }> = ({ x, y, w, rows, flick = 1 }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, padding: "26px 34px", background: "#0d0e10", border: "14px solid #2b2e33", boxShadow: "0 40px 70px rgba(0,0,0,0.85), inset 0 0 40px #000" }}>
    {rows.map(([n, s], i) => (
      <div key={i} style={{ display: "flex", justifyContent: "space-between", fontFamily: F_STAMP, fontSize: 92, lineHeight: 1.18, color: "#f6efd8", opacity: flick, textShadow: "0 0 18px rgba(255,236,190,0.55)" }}>
        <span>{n}</span><span>{s}</span>
      </div>
    ))}
  </div>
);
/** Arrow path that draws itself between a and b (0..1). */
export const Arrow: React.FC<{ pts: V[]; k: number; color?: string; w?: number }> = ({ pts, k, color = C.bone, w = 14 }) => {
  const d = pts.map((p, i) => `${i ? "L" : "M"}${p[0]} ${p[1]}`).join(" ");
  const len = pts.slice(1).reduce((s, p, i) => s + Math.hypot(p[0] - pts[i][0], p[1] - pts[i][1]), 0);
  const e = pts[pts.length - 1], f = pts[pts.length - 2], ang = Math.atan2(e[1] - f[1], e[0] - f[0]) * 180 / Math.PI;
  return (
    <Svg>
      <path d={d} stroke={color} strokeWidth={w} fill="none" strokeLinecap="round" strokeLinejoin="round" strokeDasharray={len} strokeDashoffset={len * (1 - clamp(k))} />
      {k > 0.95 && <path transform={`translate(${e[0]} ${e[1]}) rotate(${ang})`} d={`M${-w * 3} ${-w * 2.4} L${w * 0.6} 0 L${-w * 3} ${w * 2.4} Z`} fill={color} />}
    </Svg>
  );
};
export { seg };
