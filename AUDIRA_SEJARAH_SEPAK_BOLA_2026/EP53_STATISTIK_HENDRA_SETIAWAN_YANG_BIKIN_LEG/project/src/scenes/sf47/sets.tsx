// EP47 sets (FILMNOIR 2D). Seventeen shots, every cut on the first VO word of the next beat:
//   A1 ball into the goal · A2 defender kneels · A3 empty night car park, Medellín (2 JULI 1994, DITEMBAK 6 KALI)
//   B  corridor with five date plaques + AUDIRA plaque
//   L1 scoreboard PERU 0 ARGENTINA 1 + GOL DIANULIR · L2 steel door, gas, 328 KORBAN RESMI
//   H1 Brussels night terrace · H2 brick wall collapses, 39 TEWAS / 600+ TERLUKA
//   S1 Sheffield gate C opens · S2 pen bars, 97 · S3 Taylor Report 1990
//   K1 Malang night stadium · K2 gas into the stand · K3 exit door, 135 TEWAS / 583 TERLUKA / early counts 125 · 133
//   P1 four narrow doors: PINTU SEMPIT, PANIK, TERLAMBAT · P2 five candles with year and toll
//   O  dawn, scarf on the fence, plaque AUDIRA · MENGENANG
// Facts on screen only from research/SOURCE_REGISTER.md. People are faceless silhouettes; no crests, no weapons.
import React from "react";
import { random } from "remotion";
import { Beam, C, Dust, F_LABEL, F_STAMP, Glow, Layer, Plane, Shot, Smoke, Stamp, Svg, TEX, TOTAL, Tag, Title, W, clamp, lerp, seg } from "./lib.tsx";
import { Ball, Bars, Board, Candle, Crowd, Flood, Goal, Kneeler, PUSH, Person, Pitch, Plaque, Scarf, SteelDoor, Terrace, mixBody, STAND } from "./kit.tsx";

// ---------------------------------------------------------------- cuts (seconds, from the locked VO)
export const CUT = {
  A1: 0,
  A2: W("hook", "beberapa"),
  A3: W("hook", "tewas"),
  B: W("konteks", "ini"),
  L1: W("lima", "lima"),
  L2: W("lima", "gas"),
  H1: W("heysel", "brussel"),
  H2: W("heysel", "suporter"),
  S1: W("hills", "sheffield"),
  S2: W("hills", "kandang"),
  S3: W("hills", "laporan"),
  K1: W("kanjuruhan", "malang"),
  K2: W("kanjuruhan", "gas"),
  K3: W("kanjuruhan", "seratus"),
  P1: W("payoff", "polanya"),
  P2: W("payoff", "setiap"),
  O: W("outro", "audira"),
  END: TOTAL,
};
type FC = React.FC<{ t: number }>;
export type ShotDef = { id: keyof typeof CUT; a: number; b: number; Pic: FC; Hud: FC };

/** Multiply light for a default Plane (offset -500, -400): a pool at screen (x, y). */
const pool = (x: number, y: number, rx: number, ry: number, mid = "#777", edge = "#141414") =>
  `radial-gradient(ellipse ${rx}px ${ry}px at ${x + 500}px ${y + 400}px, #fff, ${mid} 45%, ${edge} 100%)`;
/** Dark band that keeps the bottom of the frame filled and caption-safe. */
const FloorFade: React.FC<{ from?: number; o?: number }> = ({ from = 1380, o = 0.85 }) => (
  <div style={{ position: "absolute", left: -200, right: -200, top: from, height: 1920 - from + 400, background: `linear-gradient(180deg, transparent, rgba(5,6,8,${o}) 40%)` }} />
);

// ================================================================= A · HOOK
const A1: FC = ({ t }) => {
  const a = CUT.A1, b = CUT.A2, hit = W("hook", "gol") + 0.2;
  const k = clamp(t / hit);
  const bx = lerp(880, 560, k), by = lerp(1520, 900, Math.pow(k, 0.85)), br = lerp(74, 30, k);
  const settle = t > hit ? Math.exp(-(t - hit) * 3) : 0;
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: 40, z: 1.0 }} to={{ x: 0, y: -10, z: 1.2 }}>
      <Layer d={0.15} blur={5}><Plane tex={TEX.crowd} tint="#2d3036" size={900} light={pool(380, 300, 900, 600, "#666")} /></Layer>
      <Layer d={0.4}><Glow x={250} y={250} r={420} o={0.5} color="#fff3d6" /></Layer>
      <Layer d={0.55}><Pitch y={930} /></Layer>
      <Layer d={0.6}><Goal t={t} x={190} y={560} w={700} h={400} hit={hit} /></Layer>
      <Layer d={0.62}>{t < b && <Ball x={k < 1 ? bx : 590 + settle * 30} y={k < 1 ? by : 920} r={k < 1 ? br : 30} spin={t * 420} />}</Layer>
      <Beam x={250} y={-80} len={1500} w0={80} w1={900} deg={-18} o={0.32} />
      <Layer d={0.9}><Dust t={t} seed="a1" o={0.45} /></Layer>
      <Layer d={1.25}><Crowd t={t} seed="a1fg" y={1600} rows={1} n={7} s={1.25} tone="#050607" rim={0.35} /></Layer>
      <FloorFade from={1500} />
    </Shot>
  );
};
const A1Hud: FC = ({ t }) => <Title t={t} a={W("hook", "gol") - 0.1} b={CUT.A2} kicker="PIALA DUNIA 1994" text="GOL BUNUH DIRI" />;

const A2Pic: React.FC<{ t: number; still?: boolean }> = ({ t, still }) => (
  <>
    <Layer d={0.15} blur={7}><Plane tex={TEX.crowd} tint="#24272c" size={900} light={pool(540, 300, 800, 600, "#555")} /></Layer>
    <Layer d={0.4} blur={2}><Pitch y={1000} light={`radial-gradient(ellipse 700px 420px at 1040px 260px, #fff, #4a4a4a 55%, #0b0b0c 100%)`} /></Layer>
    <Layer d={0.4} blur={2}><Goal t={t} x={40} y={500} w={1000} h={540} /></Layer>
    <Layer d={0.45} blur={1.5}><Ball x={870} y={985} r={36} spin={10} /></Layer>
    <Beam x={520} y={-60} len={1400} w0={60} w1={620} deg={2} o={0.42} />
    <Layer d={1}><Glow x={520} y={1250} r={460} ry={110} o={0.55} color="#fff0d0" /></Layer>
    <Layer d={1}><Svg><Kneeler x={400} y={1220} s={0.95} rim={1} rimDir={[-5, -9]} /></Svg></Layer>
    <Layer d={1.2}><Dust t={still ? 3 : t} seed="a2" o={0.5} /></Layer>
    <Layer d={1.3}><Pitch y={1420} light="linear-gradient(180deg, #444, #0a0a0a 60%)" /></Layer>
    <Layer d={1.4} blur={4}><Crowd t={still ? 3 : t} seed="a2fg" y={1660} rows={1} n={6} s={1.3} tone="#040505" rim={0.3} sway={0.4} /></Layer>
    <FloorFade from={1560} o={0.6} />
  </>
);
const A2: FC = ({ t }) => (
  <Shot t={t} a={CUT.A2} b={CUT.A3} from={{ x: -30, y: 0, z: 1.0 }} to={{ x: 20, y: 20, z: 1.14 }}>
    <A2Pic t={t} />
  </Shot>
);
const A2Hud: FC = ({ t }) => <Tag t={t} a={W("hook", "bek")} b={CUT.A3} y={300} size={60} text="ANDRÉS ESCOBAR · KOLOMBIA" />;

const Car: React.FC = () => (
  <Svg>
    <defs><linearGradient id="car47" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stopColor="#3a3f46" /><stop offset="0.4" stopColor="#15171a" /><stop offset="1" stopColor="#050506" /></linearGradient></defs>
    <g transform="translate(560 1170)">
      <ellipse cx={10} cy={8} rx={470} ry={34} fill="#000" opacity={0.7} style={{ filter: "blur(12px)" }} />
      <path d="M-380 -10 L-380 -100 Q-372 -138 -320 -150 L-190 -160 L-118 -262 Q-96 -284 -52 -286 L160 -286 Q200 -284 226 -258 L310 -162 L380 -144 Q410 -132 410 -90 L410 -10 Z" fill="url(#car47)" />
      <path d="M-170 -170 L-108 -252 Q-92 -268 -60 -268 L40 -268 L40 -170 Z" fill="#8c98a6" opacity={0.35} />
      <path d="M60 -170 L60 -268 L150 -268 Q186 -266 206 -246 L274 -170 Z" fill="#8c98a6" opacity={0.28} />
      <path d="M-370 -150 Q0 -176 400 -146" stroke={C.rim} strokeOpacity={0.55} strokeWidth={4} fill="none" />
      <path d="M-120 -272 L170 -280" stroke={C.rim} strokeOpacity={0.6} strokeWidth={4} />
      {[-230, 250].map((x) => <g key={x}><circle cx={x} cy={-10} r={74} fill="#060607" /><circle cx={x} cy={-10} r={34} fill="#3b3f44" /></g>)}
    </g>
  </Svg>
);
const A3: FC = ({ t }) => (
  <Shot t={t} a={CUT.A3} b={CUT.B} from={{ x: 40, y: -30, z: 1.12 }} to={{ x: -30, y: 10, z: 1.0 }}>
    <Layer d={0.2}><Plane tex={TEX.plaster} tint="#1b1e23" light={pool(300, 700, 700, 900, "#555", "#0b0b0c")} /></Layer>
    <Layer d={0.3}>
      <div style={{ position: "absolute", left: 640, top: 730, fontFamily: F_STAMP, fontSize: 120, letterSpacing: 10, color: "#ff5a63", textShadow: "0 0 18px #ff2b3a, 0 0 60px #ff2b3a", opacity: 0.85 + 0.15 * Math.sin(t * 23) * (Math.sin(t * 3) > 0.7 ? 1 : 0) }}>BAR</div>
      <Glow x={760} y={800} r={330} color={C.red} o={0.35} />
    </Layer>
    <Layer d={0.5}><Plane tex={TEX.floor} tint="#202328" y={1080} h={1400} size={800} light={`radial-gradient(ellipse 600px 300px at 800px 120px, #fff, #555 50%, #090909 100%)`} /></Layer>
    <Layer d={0.5}><Glow x={300} y={1240} r={360} ry={70} o={0.5} /><Glow x={760} y={1260} r={260} ry={50} o={0.35} color={C.red} /></Layer>
    <Layer d={0.55}><Svg><rect x={286} y={420} width={16} height={720} fill="#0c0d0f" /><rect x={250} y={400} width={110} height={30} rx={8} fill="#1a1c1f" /></Svg><Glow x={300} y={440} r={160} o={0.9} color="#fff3d6" /></Layer>
    <Beam x={300} y={430} len={820} w0={60} w1={620} o={0.5} />
    <Layer d={0.75}><Car /></Layer>
    <Layer d={1}><Smoke t={t - CUT.A3} x={-300} y={900} w={1400} o={0.18} v={22} /></Layer>
    <Layer d={1.35}><Bars x={-40} y={1460} w={1200} h={700} gap={92} thick={12} tone="#0b0c0e" /></Layer>
    <FloorFade from={1520} o={0.6} />
  </Shot>
);
const A3Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.A3} b={CUT.B} kicker="MEDELLÍN · KOLOMBIA" text="2 JULI 1994" />
    <Stamp t={t} a={W("hook", "enam")} b={CUT.B} y={505} size={92} text="DITEMBAK 6 KALI" />
  </>
);

// ================================================================= B · CORRIDOR
const DATES = ["1964", "1985", "1989", "1994", "2022"];
const B: FC = ({ t }) => {
  const on = (i: number) => seg(t, W("konteks", "lima") + i * 0.22, W("konteks", "lima") + i * 0.22 + 0.15);
  return (
    <Shot t={t} a={CUT.B} b={CUT.L1} from={{ x: 0, y: 0, z: 1.0 }} to={{ x: 0, y: -30, z: 1.24 }}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#15171b" light={pool(540, 720, 500, 700, "#444", "#060607")} /></Layer>
      <Layer d={0.25}>
        <div style={{ position: "absolute", left: 420, top: 580, width: 240, height: 360, background: "radial-gradient(ellipse at 50% 80%, #fffdf2, #cfd6d0 40%, #6b7378 100%)", boxShadow: "0 0 120px 40px rgba(255,248,225,0.35)" }} />
        <Glow x={540} y={800} r={380} o={0.55} color="#fff8e1" />
      </Layer>
      <Layer d={0.4}>
        <Svg>
          <path d="M-200 -100 L420 580 L420 940 L-200 2100 Z" fill="#202328" /><path d="M1280 -100 L660 580 L660 940 L1280 2100 Z" fill="#1c1f24" />
          <path d="M-200 2100 L420 940 L660 940 L1280 2100 Z" fill="#2a2c30" />
          <path d="M420 580 L-200 -100 M660 580 L1280 -100 M420 940 L-200 2100 M660 940 L1280 2100" stroke={C.rim} strokeOpacity={0.25} strokeWidth={3} />
        </Svg>
        <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.plaster})`, backgroundSize: "800px auto", mixBlendMode: "overlay", opacity: 0.5 }} />
      </Layer>
      <Layer d={0.5}><Plaque x={410} y={620} w={260} h={104} text="AUDIRA" size={70} glow={seg(t, W("konteks", "audira") - 0.1, W("konteks", "audira") + 0.2)} /></Layer>
      <Layer d={0.7}>
        {DATES.map((d, i) => <Plaque key={d} x={i % 2 ? 700 : 60} y={620 + i * 120} w={320} h={104} text={d} size={78} glow={on(i)} />)}
      </Layer>
      <Layer d={0.8}><Dust t={t} seed="b" o={0.4} /></Layer>
      <Layer d={1.4}><Svg><rect x={-60} y={-200} width={150} height={2400} fill="#08090b" /><rect x={990} y={-200} width={150} height={2400} fill="#08090b" /><rect x={86} y={-200} width={6} height={2400} fill={C.rim} opacity={0.4} /><rect x={988} y={-200} width={6} height={2400} fill={C.rim} opacity={0.3} /></Svg></Layer>
      <FloorFade from={1440} />
    </Shot>
  );
};
const BHud: FC = ({ t }) => <Title t={t} a={W("konteks", "lima")} b={CUT.L1} size={112} text="LIMA TRAGEDI" kicker="POLA YANG BERULANG" y={250} />;

// ================================================================= L · LIMA 1964
const L1: FC = ({ t }) => {
  const rage = seg(t, W("lima", "penonton"), W("lima", "mengamuk") + 0.4);
  return (
    <Shot t={t} a={CUT.L1} b={CUT.L2} from={{ x: 0, y: -40, z: 1.08 }} to={{ x: 0, y: 30, z: 1.0 }}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#1a1c20" light={pool(540, 600, 800, 600, "#3a3a3a", "#070708")} /></Layer>
      <Layer d={0.3}><Board x={160} y={560} w={760} rows={[["PERU", "0"], ["ARGENTINA", "1"]]} flick={0.85 + 0.15 * Math.sin(t * 40) * (t < CUT.L1 + 0.6 ? 1 : 0)} /><Glow x={540} y={700} r={520} o={0.25} color="#fff2cc" /></Layer>
      <Layer d={0.5}><Terrace y={980} steps={9} h={110} /></Layer>
      <Beam x={120} y={-60} len={1700} w0={60} w1={900} deg={-14} o={0.3} />
      <Layer d={0.7}><Crowd t={t} seed="l1" y={1030} rows={3} n={11} s={0.85} raise={0.15 + 0.5 * rage} push={rage} /></Layer>
      <Layer d={0.9}><Dust t={t} seed="l1d" o={0.35} /></Layer>
      <FloorFade from={1520} />
    </Shot>
  );
};
const L1Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.L1} b={W("lima", "gol") - 0.05} kicker="LIMA · PERU" text="24 MEI 1964" />
    <Title t={t} a={W("lima", "gol")} b={CUT.L2} kicker="LIMA · PERU" text="24 MEI 1964" />
    <Stamp t={t} a={W("lima", "dianulir")} b={CUT.L2} y={900} size={104} text="GOL DIANULIR" />
  </>
);
const L2: FC = ({ t }) => {
  const gas = seg(t, CUT.L2, CUT.L2 + 1.2), crush = seg(t, W("lima", "massa"), W("lima", "terjepit") + 0.5);
  return (
    <Shot t={t} a={CUT.L2} b={CUT.H1} from={{ x: 0, y: 30, z: 1.0 }} to={{ x: 0, y: -10, z: 1.16 }}>
      <Layer d={0.15}><Plane tex={TEX.plaster} tint="#30343a" light={pool(540, 760, 620, 700, "#666", "#0b0b0c")} /></Layer>
      <Layer d={0.35}><SteelDoor x={330} y={560} w={420} h={640} /></Layer>
      <Beam x={540} y={-80} len={1300} w0={80} w1={700} o={0.38} />
      <Layer d={0.6}>{[0, 1, 2, 3].map((i) => <Smoke key={i} t={t - CUT.L2} x={-500 + i * 260} y={420 + i * 160} w={1500} o={0.34 * gas} v={14 + i * 8} />)}</Layer>
      <Layer d={0.85}><Crowd t={t} seed="l2" y={1040} rows={2} n={9} s={1.0} raise={0.25} push={crush} sway={1 + crush} x0={60} w={960} /></Layer>
      <Layer d={1.1}><Smoke t={t - CUT.L2} x={-700} y={1250} w={2000} o={0.4 * gas} v={30} /></Layer>
      <FloorFade from={1540} />
    </Shot>
  );
};
const L2Hud: FC = ({ t }) => (
  <>
    <Tag t={t} a={CUT.L2} b={W("lima", "korban") - 0.05} y={300} size={60} text="GAS AIR MATA" />
    <Tag t={t} a={W("lima", "massa")} b={W("lima", "korban") - 0.05} y={400} size={52} text="TERJEPIT DI PINTU BAJA" />
    <Title t={t} a={W("lima", "korban")} b={CUT.H1} size={170} kicker="KORBAN RESMI" text="328" />
    <Tag t={t} a={W("lima", "mungkin")} b={CUT.H1} y={1170} size={52} text="MUNGKIN LEBIH" />
  </>
);

// ================================================================= H · HEYSEL 1985
const H1: FC = ({ t }) => (
  <Shot t={t} a={CUT.H1} b={CUT.H2} from={{ x: -60, y: 0, z: 1.05 }} to={{ x: 60, y: -20, z: 1.12 }}>
    <Layer d={0.1}><Plane tex={TEX.plaster} tint="#0f1115" light={pool(540, 500, 900, 500, "#333", "#050506")} /></Layer>
    <Layer d={0.3}><Flood x={110} y={560} s={0.8} /><Flood x={970} y={600} s={0.8} /></Layer>
    <Beam x={110} y={620} len={1200} w0={140} w1={700} deg={-22} o={0.28} />
    <Beam x={970} y={660} len={1200} w0={140} w1={700} deg={22} o={0.24} />
    <Layer d={0.5}><Terrace y={720} steps={8} h={110} light={pool(40, 100, 900, 700, "#555", "#0d0d0e")} /></Layer>
    <Layer d={0.7}><Crowd t={t} seed="h1" y={760} rows={4} n={12} s={0.72} raise={0.3 + 0.2 * Math.sin(t)} /></Layer>
    <Layer d={0.9}><Smoke t={t - CUT.H1} x={-400} y={700} w={1700} o={0.16} v={18} /></Layer>
    <Layer d={1.3}><Bars x={-60} y={1420} w={1260} h={700} gap={130} thick={18} /></Layer>
    <FloorFade from={1500} />
  </Shot>
);
const H1Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.H1} b={CUT.H2} kicker="BRUSSEL · BELGIA" text="MEI 1985" />
    <Tag t={t} a={W("heysel", "sebelum")} b={CUT.H2} y={1170} size={50} text="SEBELUM FINAL PIALA CHAMPIONS" />
  </>
);
const BRICK = { x: 560, y: 560, cols: 8, rows: 13, w: 68, h: 44 };
const Wall: React.FC<{ t: number; at: number; crack: number }> = ({ t, at, crack }) => (
  <Svg>
    {Array.from({ length: BRICK.rows }, (_, r) => Array.from({ length: BRICK.cols }, (_, c) => {
      const R = (k: number) => random(`brick-${r}-${c}-${k}`);
      const d = (BRICK.rows - r) * 0.025 + R(0) * 0.25;
      const k = clamp(t - at - d) * 1.3;
      const x = BRICK.x + c * BRICK.w + (r % 2) * BRICK.w * 0.5 + (R(1) - 0.2) * 260 * k;
      const floor = 1150 + R(4) * 120 - r * 6, y = Math.min(BRICK.y + r * BRICK.h + 1100 * k * k, floor), land = y >= floor ? 0.6 : 1;
      const tone = 60 + Math.floor(R(2) * 40);
      return (
        <rect key={`${r}-${c}`} x={x} y={y} width={BRICK.w - 6} height={BRICK.h - 6} rx={3} fill={`rgb(${tone},${tone - 6},${tone - 12})`} stroke="#0a0a0a" strokeWidth={3}
          transform={`rotate(${(R(3) - 0.5) * 160 * Math.min(k, land)} ${x + BRICK.w / 2} ${y + BRICK.h / 2})`} />
      );
    }))}
    <path d="M760 560 L720 700 L790 820 L700 980 L760 1130" stroke="#000" strokeWidth={7} fill="none" strokeDasharray={700} strokeDashoffset={700 * (1 - crack)} opacity={t < at ? 1 : 0} />
  </Svg>
);
const H2: FC = ({ t }) => {
  const at = W("heysel", "runtuh") - 0.1, press = seg(t, CUT.H2, W("heysel", "tembok") + 0.3);
  const lean = mixBody(STAND, PUSH, 0.4 + 0.6 * press);
  return (
    <Shot t={t} a={CUT.H2} b={CUT.S1} from={{ x: -40, y: 0, z: 1.0 }} to={{ x: 40, y: 20, z: 1.12 }} shakeAt={at}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#121418" light={pool(700, 600, 700, 700, "#444", "#060607")} /></Layer>
      <Beam x={820} y={-60} len={1600} w0={60} w1={700} deg={8} o={0.36} />
      <Layer d={0.6}><Wall t={t} at={at} crack={seg(t, W("heysel", "tembok") - 0.1, at)} /></Layer>
      <Layer d={0.75}><Svg>{[170, 290, 410, 520].map((x, i) => <Person key={x} x={x} y={1200 + (i % 2) * 40} s={0.82 + (i % 2) * 0.08} body={i === 3 ? lean : mixBody(STAND, PUSH, 0.3 + 0.7 * press * (0.6 + i * 0.12))} rim={0.9} rimDir={[7, -6]} flip={false} />)}</Svg></Layer>
      <Layer d={0.9}>{t > at && [0, 1, 2].map((i) => <Smoke key={i} t={t - at} x={360 + i * 120} y={760 + i * 120 - (t - at) * 40} w={900 + (t - at) * 240} o={0.5 * Math.exp(-(t - at) * 0.35)} v={20} />)}</Layer>
      <Layer d={1.1}><Dust t={t} seed="h2" n={60} o={0.55} /></Layer>
      <Layer d={1.3}><Plane tex={TEX.brick} tint="#2a2420" y={1440} h={900} size={500} light="linear-gradient(180deg, #888, #111 70%)" /><Scarf x={700} y={1430} deg={-70} len={380} /></Layer>
      <FloorFade from={1560} o={0.6} />
    </Shot>
  );
};
const H2Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={W("heysel", "tiga")} b={CUT.S1} size={140} text="39 TEWAS" />
    <Tag t={t} a={W("heysel", "lebih")} b={CUT.S1} y={480} size={64} text="600+ TERLUKA" />
  </>
);

// ================================================================= S · HILLSBOROUGH 1989
const S1: FC = ({ t }) => {
  const open = seg(t, W("hills", "dibuka") - 0.1, W("hills", "dibuka") + 0.5);
  return (
    <Shot t={t} a={CUT.S1} b={CUT.S2} from={{ x: 0, y: -160, z: 1.0 }} to={{ x: 0, y: 40, z: 1.1 }}>
      <Layer d={0.1}><div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1500, background: "linear-gradient(180deg, #d9dcdc, #9da3a6 60%, #6b7075)" }} /><Smoke t={t - CUT.S1} x={-500} y={0} w={2000} o={0.25} v={10} /></Layer>
      <Layer d={0.35}><Plane tex={TEX.brick} tint="#3d3833" y={600} h={1500} size={520} light={pool(540, 300, 900, 700, "#888", "#222")} /></Layer>
      <Layer d={0.45}><SteelDoor x={300} y={700} w={480} h={500} open={open} glow={0.6 * open} label={t >= W("hills", "satu") ? "GERBANG C" : undefined} /></Layer>
      <Layer d={0.8}><Crowd t={t} seed="s1" y={1070} rows={3} n={10} s={0.95} push={open} tone="#0d0e10" rim={0.3} /></Layer>
      <FloorFade from={1540} />
    </Shot>
  );
};
const S1Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.S1} b={CUT.S2} kicker="SHEFFIELD · INGGRIS" text="APRIL 1989" />
    <Tag t={t} a={W("hills", "semifinal")} b={W("hills", "satu") - 0.05} y={1170} size={54} text="SEMIFINAL PIALA FA" />
  </>
);
const S2: FC = ({ t }) => {
  const press = seg(t, CUT.S2, W("hills", "sesak") + 0.3);
  return (
    <Shot t={t} a={CUT.S2} b={CUT.S3} from={{ x: 0, y: 0, z: 1.0 }} to={{ x: 0, y: 20, z: 1.12 }}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#2e3237" light={pool(540, 400, 900, 600, "#888", "#111")} /></Layer>
      <Layer d={0.5}><Crowd t={t} seed="s2" y={640} rows={5} n={13} s={0.78} push={1 + press} sway={0.6} raise={0.12} /></Layer>
      <Beam x={540} y={-100} len={1500} w0={200} w1={1000} o={0.22} />
      <Layer d={1.2}><Bars x={-80} y={-200} w={1300} h={2400} gap={110} thick={22} tone="#0e1012" top={false} /></Layer>
      <FloorFade from={1480} />
    </Shot>
  );
};
const S2Hud: FC = ({ t }) => (
  <>
    <Tag t={t} a={CUT.S2} b={W("hills", "sembilan") - 0.05} y={300} size={58} text="KANDANG KELEWAT SESAK" />
    <Title t={t} a={W("hills", "sembilan")} b={CUT.S3} size={220} kicker="KORBAN JIWA" text="97" />
  </>
);
const S3: FC = ({ t }) => {
  const u = seg(t, W("hills", "polisi"), W("hills", "massa") + 0.2);
  return (
    <Shot t={t} a={CUT.S3} b={CUT.K1} from={{ x: 0, y: 40, z: 1.02 }} to={{ x: 20, y: -20, z: 1.14, r: 0.6 }}>
      <Layer d={0.2}><Plane tex={TEX.wood} tint="#2a211a" size={700} light={pool(540, 700, 700, 800, "#666", "#0b0907")} /></Layer>
      <Layer d={0.6}>
        <div style={{ position: "absolute", left: 160, top: 360, width: 760, height: 880, transform: "rotate(-3deg)", background: "#e8e1d0", backgroundImage: `url(${TEX.paper})`, backgroundSize: "760px auto", backgroundBlendMode: "multiply", boxShadow: "0 40px 80px rgba(0,0,0,0.85)", padding: "56px 60px" }}>
          <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 48, letterSpacing: 6, color: "#2a2a2a" }}>LAPORAN TAYLOR</div>
          <div style={{ fontFamily: F_STAMP, fontSize: 96, color: "#151515", lineHeight: 1.05 }}>1990</div>
          {Array.from({ length: 6 }, (_, i) => <div key={i} style={{ height: 14, margin: "20px 0", width: `${70 + random(`ln${i}`) * 30}%`, background: "#9b968b" }} />)}
          <div style={{ position: "relative", display: "inline-block", fontFamily: F_LABEL, fontWeight: 800, fontSize: 52, color: "#111", lineHeight: 1.1, margin: "10px 0" }}>
            POLISI GAGAL MENGENDALIKAN MASSA
            <div style={{ position: "absolute", left: 0, bottom: -8, height: 8, width: `${u * 100}%`, background: C.red }} />
          </div>
          {Array.from({ length: 4 }, (_, i) => <div key={i} style={{ height: 14, margin: "20px 0", width: `${60 + random(`lm${i}`) * 35}%`, background: "#9b968b" }} />)}
        </div>
      </Layer>
      <Beam x={820} y={-100} len={1500} w0={60} w1={800} deg={14} o={0.3} />
      <Layer d={1.05}><div style={{ position: "absolute", left: -140, top: 1470, width: 1360, height: 700, transform: "rotate(3deg)", background: "#7a6a50", backgroundImage: `url(${TEX.paper})`, backgroundSize: "700px auto", backgroundBlendMode: "multiply", boxShadow: "0 -20px 60px rgba(0,0,0,0.8)" }}><div style={{ position: "absolute", inset: 0, background: "linear-gradient(180deg, rgba(255,240,210,0.25), rgba(0,0,0,0.75) 70%)" }} /></div></Layer>
      <Layer d={1.2}><Svg><rect x={600} y={1560} width={560} height={26} rx={13} fill="#0c0c0d" transform="rotate(-12 600 1560)" /><rect x={600} y={1554} width={560} height={6} fill={C.rim} opacity={0.5} transform="rotate(-12 600 1560)" /></Svg></Layer>
      <FloorFade from={1500} o={0.7} />
    </Shot>
  );
};

// ================================================================= K · KANJURUHAN 2022
const NightStadium: React.FC<{ t: number; seed: string; raise?: number; push?: number }> = ({ t, seed, raise = 0.25, push = 0 }) => (
  <>
    <Layer d={0.1}><Plane tex={TEX.plaster} tint="#0d0f13" light={pool(540, 400, 900, 500, "#333", "#040405")} /></Layer>
    <Layer d={0.3}><Flood x={130} y={560} s={0.8} /><Flood x={950} y={540} s={0.8} /></Layer>
    <Beam x={130} y={610} len={1300} w0={160} w1={800} deg={-24} o={0.26} />
    <Beam x={950} y={590} len={1300} w0={160} w1={800} deg={24} o={0.26} />
    <Layer d={0.5}><Terrace y={700} steps={7} h={110} light={pool(40, 100, 900, 600, "#555", "#0b0b0c")} /></Layer>
    <Layer d={0.65}><Crowd t={t} seed={seed} y={740} rows={4} n={13} s={0.66} raise={raise} push={push} /></Layer>
  </>
);
const K1: FC = ({ t }) => (
  <Shot t={t} a={CUT.K1} b={CUT.K2} from={{ x: 0, y: -60, z: 1.12 }} to={{ x: 0, y: 20, z: 1.0 }}>
    <NightStadium t={t} seed="k1" />
    <Layer d={0.9}><Pitch y={1260} light="radial-gradient(ellipse 900px 400px at 1040px 60px, #fff, #555 50%, #0b0b0c 100%)" /></Layer>
    <FloorFade from={1520} />
  </Shot>
);
const K1Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.K1} b={CUT.K2} kicker="MALANG · INDONESIA" text="1 OKTOBER 2022" size={118} />
    <Tag t={t} a={W("kanjuruhan", "arema")} b={CUT.K2} y={1170} size={54} text="AREMA KALAH DARI PERSEBAYA" />
  </>
);
const K2: FC = ({ t }) => {
  const at = CUT.K2;
  const trail = (i: number) => clamp((t - at - i * 0.35) / 0.9);
  const ends: [number, number, number, number][] = [[200, 1700, 330, 820], [560, 1760, 600, 760], [900, 1700, 800, 860]];
  return (
    <Shot t={t} a={at} b={CUT.K3} from={{ x: 0, y: 20, z: 1.0 }} to={{ x: 0, y: -30, z: 1.16 }}>
      <NightStadium t={t} seed="k2" raise={0.2 + 0.5 * seg(t, at, at + 2)} push={seg(t, W("kanjuruhan", "massa"), W("kanjuruhan", "keluar"))} />
      <Layer d={0.8}>
        <Svg>{ends.map(([x0, y0, x1, y1], i) => { const k = trail(i); const len = 1100; return <path key={i} d={`M${x0} ${y0} Q${(x0 + x1) / 2} ${y1 - 300} ${x1} ${y1}`} stroke="#e8e6df" strokeOpacity={0.55} strokeWidth={14} fill="none" strokeLinecap="round" strokeDasharray={len} strokeDashoffset={len * (1 - k)} style={{ filter: "blur(4px)" }} />; })}</Svg>
        {ends.map(([, , x1, y1], i) => trail(i) > 0.9 && <Smoke key={i} t={t - at} x={x1 - 500 - (t - at) * 40} y={y1 - 300} w={1000 + (t - at - i * 0.35) * 260} o={0.55} v={12} />)}
      </Layer>
      <Layer d={1.1}><Smoke t={t - at} x={-600} y={1100} w={2200} o={0.35 * seg(t, at + 0.8, at + 2.5)} v={20} /></Layer>
      <Layer d={1.2}><Pitch y={1420} light="linear-gradient(180deg, #555, #0a0a0a 60%)" /></Layer>
      <FloorFade from={1520} />
    </Shot>
  );
};
const K2Hud: FC = ({ t }) => (
  <>
    <Tag t={t} a={CUT.K2} b={CUT.K3} y={300} size={60} text="GAS AIR MATA KE TRIBUN" />
    <Tag t={t} a={W("kanjuruhan", "massa")} b={CUT.K3} y={1170} size={52} text="BERDESAKAN DI PINTU KELUAR" />
  </>
);
const K3: FC = ({ t }) => (
  <Shot t={t} a={CUT.K3} b={CUT.P1} from={{ x: 0, y: 30, z: 1.0 }} to={{ x: 0, y: -20, z: 1.15 }}>
    <Layer d={0.15}><Plane tex={TEX.plaster} tint="#24272c" light={pool(540, 560, 380, 500, "#666", "#060608")} /></Layer>
    <Layer d={0.3}><Flood x={120} y={420} s={0.7} /><Flood x={960} y={400} s={0.7} /></Layer>
    {/* the exit: one narrow lit gap at the top of the stairs, the crowd funnels into it */}
    <Layer d={0.4}><SteelDoor x={470} y={600} w={140} h={270} open={0.5} glow={0.9} /></Layer>
    <Beam x={540} y={700} len={900} w0={120} w1={620} deg={180} o={0.18} />
    <Layer d={0.55}><Terrace y={860} steps={8} h={95} light={pool(540, 0, 500, 700, "#777", "#0b0b0c")} /></Layer>
    <Layer d={0.7}><Crowd t={t} seed="k3" y={1000} rows={3} n={9} s={0.7} push={1.2} raise={0.2} sway={1.4} x0={200} w={680} /></Layer>
    <Layer d={0.8}><Smoke t={t - CUT.K3} x={-500} y={620} w={1700} o={0.3} v={16} /><Smoke t={t - CUT.K3} x={-200} y={960} w={1500} o={0.24} v={-10} /></Layer>
    <Layer d={1.0}><Scarf x={240} y={1500} deg={-78} len={360} /><Scarf x={820} y={1580} deg={-100} len={320} a="#9da4ab" /></Layer>
    <Layer d={1.2}><Dust t={t} seed="k3" o={0.45} /></Layer>
    <FloorFade from={1540} o={0.6} />
  </Shot>
);
const K3Hud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.K3} b={CUT.P1} size={140} text="135 TEWAS" />
    <Tag t={t} a={W("kanjuruhan", "lima", 1)} b={CUT.P1} y={470} size={64} text="583 TERLUKA" />
    <Tag t={t} a={W("kanjuruhan", "angka")} b={CUT.P1} y={1160} size={48} text="VERSI AWAL: POLRI 125 · POSKO 133" />
  </>
);

// ================================================================= P · PAYOFF
const DOORS = ["1964", "1985", "1989", "2022"];
const P1: FC = ({ t }) => {
  const late = seg(t, W("payoff", "terlambat"), W("payoff", "terlambat") + 0.8);
  const panic = seg(t, W("payoff", "massa"), W("payoff", "panik") + 0.3);
  return (
    <Shot t={t} a={CUT.P1} b={CUT.P2} from={{ x: 0, y: -20, z: 1.16 }} to={{ x: 0, y: 10, z: 1.0 }}>
      <Layer d={0.15}><Plane tex={TEX.plaster} tint="#1d2024" light={pool(540, 800, 800, 600, "#555", "#08080a")} /></Layer>
      <Layer d={0.45}>
        {DOORS.map((d, i) => {
          const x = 90 + i * 240;
          return (
            <React.Fragment key={d}>
              <div style={{ position: "absolute", left: x - 20, top: 600, fontFamily: F_STAMP, fontSize: 56, color: C.bone, width: 210, textAlign: "center", textShadow: "0 3px 12px #000" }}>{d}</div>
              <SteelDoor x={x + 20} y={700} w={130} h={430} open={0.25} glow={0.8 * (1 - late)} />
            </React.Fragment>
          );
        })}
      </Layer>
      <Layer d={0.75}><Crowd t={t} seed="p1" y={1010} rows={1} n={9} s={0.62} push={panic * 2} raise={0.4 * panic} x0={20} w={1040} /></Layer>
      <Layer d={1.1}><Plane tex={TEX.floor} tint="#1c1e21" y={1300} h={900} size={700} light="linear-gradient(180deg, #777, #0c0c0c 60%)" /></Layer>
      <FloorFade from={1500} />
    </Shot>
  );
};
const P1Hud: FC = ({ t }) => (
  <>
    <Tag t={t} a={W("payoff", "pintu")} b={CUT.P2} y={270} size={60} text="PINTU SEMPIT" />
    <Tag t={t} a={W("payoff", "panik")} b={CUT.P2} y={375} size={60} text="PANIK" />
    <Tag t={t} a={W("payoff", "terlambat")} b={CUT.P2} y={480} size={60} text="TERLAMBAT" />
  </>
);
const TOLL: [string, string][] = [["1964", "328"], ["1985", "39"], ["1989", "97"], ["1994", "1"], ["2022", "135"]];
const P2Pic: React.FC<{ t: number; lit?: number }> = ({ t, lit }) => (
  <>
    <Layer d={0.1}><Plane tex={TEX.plaster} tint="#121418" light={pool(540, 900, 700, 500, "#3a3a3a", "#050506")} /></Layer>
    <Layer d={0.7}>
      <Plane tex={TEX.wood} tint="#2b221b" x={-300} y={1020} w={1680} h={1000} size={600} light="linear-gradient(180deg, #aa8866, #120d0a 50%)" />
      {TOLL.map(([y, n], i) => {
        const x = 140 + i * 200;
        const l = lit ?? seg(t, CUT.P2 + i * 0.2, CUT.P2 + i * 0.2 + 0.3);
        return (
          <React.Fragment key={y}>
            <Candle t={t} x={x} y={820} lit={l} seed={i} />
            <div style={{ position: "absolute", left: x - 100, width: 200, top: 1050, textAlign: "center", opacity: 0.35 + 0.65 * l }}>
              <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 2, color: C.bone }}>{y}</div>
              <div style={{ fontFamily: F_STAMP, fontSize: 72, lineHeight: 1, color: C.candle, textShadow: "0 0 18px rgba(255,180,80,0.5)" }}>{n}</div>
            </div>
          </React.Fragment>
        );
      })}
    </Layer>
    <Layer d={0.9}><Dust t={t} seed="p2" o={0.3} n={30} /></Layer>
    <FloorFade from={1520} o={0.7} />
  </>
);
const P2: FC = ({ t }) => (
  <Shot t={t} a={CUT.P2} b={CUT.O} from={{ x: 0, y: 0, z: 1.12 }} to={{ x: 0, y: 20, z: 1.0 }}>
    <P2Pic t={t} />
  </Shot>
);
const P2Hud: FC = ({ t }) => <Title t={t} a={W("payoff", "keluarga")} b={CUT.O} size={104} kicker="SETIAP ANGKA ADALAH" text="KELUARGA" y={300} />;

// ================================================================= O · OUTRO
const O: FC = ({ t }) => (
  <Shot t={t} a={CUT.O} b={CUT.END} from={{ x: 0, y: 60, z: 1.04 }} to={{ x: 0, y: -120, z: 1.0 }}>
    <Layer d={0.1}><div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 1600, background: "linear-gradient(180deg, #2b2f36, #8a8780 55%, #d8c8a6 80%, #e9dcc0)" }} /><Glow x={540} y={1050} r={600} ry={260} o={0.55} color="#ffe9c2" /></Layer>
    <Layer d={0.3}><Terrace y={980} steps={6} h={90} tint="#4a4c50" light={pool(40, 0, 1000, 500, "#777", "#1a1a1a")} /></Layer>
    <Layer d={0.5}><Plaque x={120} y={560} w={840} h={130} text="AUDIRA · MENGENANG" size={66} /></Layer>
    <Layer d={0.9}><Bars x={-60} y={1180} w={1260} h={900} gap={100} thick={16} tone="#101113" /><Scarf x={170} y={1400} deg={4} len={430} /><Candle t={t} x={860} y={1470} s={0.8} /></Layer>
    <Layer d={1.1}><Dust t={t} seed="o" o={0.35} n={30} /></Layer>
    <FloorFade from={1560} o={0.6} />
  </Shot>
);
const OHud: FC = ({ t }) => <Tag t={t} a={W("outro", "jaga")} b={TOTAL - 3.8} y={300} size={56} text="JAGA DIRIMU DAN SESAMA" />;

const S3Hud: FC = ({ t }) => <Tag t={t} a={CUT.S3} b={CUT.K1} y={250} size={50} text="DOKUMEN RESMI INGGRIS" />;

const list: [keyof typeof CUT, FC, FC][] = [
  ["A1", A1, A1Hud], ["A2", A2, A2Hud], ["A3", A3, A3Hud], ["B", B, BHud], ["L1", L1, L1Hud], ["L2", L2, L2Hud],
  ["H1", H1, H1Hud], ["H2", H2, H2Hud], ["S1", S1, S1Hud], ["S2", S2, S2Hud], ["S3", S3, S3Hud],
  ["K1", K1, K1Hud], ["K2", K2, K2Hud], ["K3", K3, K3Hud], ["P1", P1, P1Hud], ["P2", P2, P2Hud], ["O", O, OHud],
];
const ids = Object.keys(CUT) as (keyof typeof CUT)[];
export const SHOTS: ShotDef[] = list.map(([id, Pic, Hud]) => ({ id, a: CUT[id], b: CUT[ids[ids.indexOf(id) + 1]], Pic, Hud }));
export { A2Pic, P2Pic };
