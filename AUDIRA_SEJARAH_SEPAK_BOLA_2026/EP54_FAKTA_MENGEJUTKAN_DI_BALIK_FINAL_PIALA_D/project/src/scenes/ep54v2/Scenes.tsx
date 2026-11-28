// EP54 v2 scenes (RISOFORGE). One component per narration block, same cut points as v1 (timing.ts).
// Every data beat is acted out: the ball, the goal and a figure are on screen when the number lands.
import React from "react";
import { FONT } from "../../core/type/fonts.ts";
import { CUE } from "../ep54/cues.ts";
import { clamp01, easeOutBack, easeOutCubic, mix } from "../ep54/timing.ts";
import {
  BLUE, BLUE_D, Ball, CamView, Card, Crowd, Figure, GOLD, GoalFront, GoalSide, INK, PAPER, PINK, PINK_D, POSES,
  BackFigure, Glow, Haze, Paper, Pitch, Stamp, Svg, YELLOW, camAt, mixPose, runPose, type Cam, type Pose,
} from "./riso.tsx";

type P = { t: number };
const k01 = (t: number, a: number, b: number) => clamp01((t - a) / (b - a));
const lerp2 = (p: [number, number], q: [number, number], k: number, arc = 0): [number, number] => [mix(p[0], q[0], k), mix(p[1], q[1], k) - arc * 4 * k * (1 - k)];
// drift cam across a block so no frame parks (s ~1-1.5 %/s)
const drift = (t: number, a: number, b: number, from: Cam, to: Cam) => camAt(t, a, b, from, to);

const Big: React.FC<{ x?: number; y: number; w?: number; text: string; size: number; color: string; shadow?: string; align?: "left" | "center" | "right"; sx?: number; bg?: string }> = ({ x = 0, y, w = 1080, text, size, color, shadow = INK, align = "center", sx = 1, bg }) => (
  <div style={{ position: "absolute", left: x, top: y, width: w, textAlign: align, fontFamily: FONT, fontWeight: 600, fontSize: size, lineHeight: 1, color, transform: `scale(${sx})`, letterSpacing: 2 }}>
    <span style={{ display: "inline-block", background: bg, padding: bg ? "10px 36px 18px" : 0, borderRadius: 12, textShadow: bg ? "none" : `7px 7px 0 ${shadow}`, boxShadow: bg ? `12px 12px 0 ${shadow}` : "none" }}>{text}</span>
  </div>
);

// ---------- shared penalty view (front on: goal, keeper, kicker in profile, ball flight) ----------
type PenProps = { t: number; kick: number; kicker: string; kShade: string; keeper: string; target: [number, number]; dive: 1 | -1; result: "goal" | "save" | "wide"; stripes?: boolean; num?: string; dark?: boolean };
const GX = 170, GY = 520, GW = 740, GH = 380;
const Penalty: React.FC<PenProps> = ({ t, kick, kicker, kShade, keeper, target, dive, result, stripes, num, dark }) => {
  const fly = 0.42;
  const k = k01(t, kick, kick + fly);
  const spot: [number, number] = [600, 1295];
  let ball: [number, number] = spot;
  let r = 28;
  if (t >= kick) {
    if (result === "save") {
      const kk = Math.min(k, 0.82);
      ball = lerp2(spot, target, kk / 0.82 * 0.82, 60);
      r = mix(28, 15, kk);
      if (k >= 0.82) { const d = t - (kick + fly * 0.82); ball = [ball[0] + dive * 40 * d, ball[1] + 400 * d * d + 160 * d]; }
    } else if (result === "wide") {
      const ext = clamp01((t - kick) / 1.4);
      const far: [number, number] = [target[0] + 150, target[1] - 40];
      ball = ext < fly ? lerp2(spot, target, ext / fly, 60) : lerp2(target, far, (ext - fly) / (1 - fly));
      r = ext < fly ? mix(28, 15, ext / fly) : 15;
    } else {
      ball = lerp2(spot, target, k, 60);
      r = mix(28, 15, k);
    }
  }
  const hit = result === "goal" ? Math.max(0, t - (kick + fly)) : -1;
  const bulge = hit >= 0 ? Math.exp(-hit * 2.2) * Math.sin(Math.min(1, hit / 0.15) * Math.PI / 2) : 0;
  // keeper: set, then dive (rotate + slide + lift)
  const dv = easeOutCubic(k01(t, kick + 0.02, kick + 0.4));
  const kx = 540 + dive * 230 * dv;
  const keeperPose: Pose = mixPose(POSES.keeper, POSES.dive, dv);
  // kicker: run-up, plant, strike, follow-through
  const run = k01(t, kick - 1.1, kick - 0.12);
  const kxr = mix(120, 440, run);
  const kp: Pose = t < kick - 0.12 ? runPose(t, 2.6) : t < kick ? mixPose(POSES.windup, POSES.kick, k01(t, kick - 0.12, kick)) : POSES.kick;
  const streak = result === "wide" && t > kick + 0.25 && t < kick + 1.5;
  return (
    <>
      <Pitch horizon={860} />
      <Haze x={330} y={1060} rx={420} ry={420} o={0.42} />
      {dark ? <div style={{ position: "absolute", left: 120, width: 840, top: 1070, height: 6, background: PAPER, opacity: 0.85 }} /> : <div style={{ position: "absolute", left: 120, width: 840, top: 1070, height: 6, background: PAPER, opacity: 0.85 }} />}
      <Svg>
        <ellipse cx={spot[0]} cy={spot[1] + 22} rx={12} ry={5} fill={PAPER} />
        <GoalFront x={GX} y={GY} w={GW} h={GH} bulge={bulge} bx={(target[0] - GX) / GW} by={(target[1] - GY) / GH} net={dark ? PAPER : INK} />
        <Figure x={kx} y={900 - (dv > 0 ? 0 : 0)} h={300} ink={keeper} shade={keeper === BLUE ? BLUE_D : PINK_D} pose={keeperPose} face={dive} rot={dive * 78 * dv} lift={90 * Math.sin(dv * Math.PI * 0.9)} />
        {streak ? <path d={`M${target[0] - 140},${target[1] + 90} L${ball[0]},${ball[1]}`} stroke={YELLOW} strokeWidth={12} strokeLinecap="round" opacity={0.9} /> : null}
        <Glow x={ball[0]} y={ball[1]} r={r} t={t} />
        <Ball x={ball[0]} y={ball[1]} r={r} spin={t * 900} />
        <Figure x={kxr} y={1330} h={600} ink={kicker} shade={kShade} pose={kp} stripes={stripes} num={num} />
      </Svg>
    </>
  );
};

// ---------- s0 hook: 3-3, pens 4-2, France scored 3 and lost ----------
export const S0: React.FC<P> = ({ t }) => {
  const cam = drift(t, 0, 11.3, { x: 0, y: 0, s: 1.0, r: -0.6 }, { x: -20, y: 30, s: 1.06, r: 0.6 });
  const slam = easeOutBack(k01(t, 0.05, 0.6));
  const hop = Math.abs(Math.sin(t * 4.2)) * 40;
  return (
    <>
      <Paper color={YELLOW} dot="rgba(255,72,176,0.22)" />
      <CamView cam={cam}>
        <Pitch horizon={1120} shift={-t * 8} />
        <Haze x={540} y={1150} rx={560} ry={300} o={0.45} />
        <div style={{ position: "absolute", left: 90, top: 300, width: 900, transform: `translateY(${(1 - slam) * -520}px) rotate(-2deg)`, fontFamily: FONT }}>
          <div style={{ background: INK, borderRadius: 16, padding: "26px 30px 22px", boxShadow: `14px 14px 0 ${PINK}` }}>
            <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
              <div style={{ fontSize: 84, fontWeight: 600, color: PAPER, background: BLUE, padding: "4px 18px", borderRadius: 8 }}>ARG</div>
              <div style={{ fontSize: 170, fontWeight: 600, color: PAPER, lineHeight: 1 }}>3–3</div>
              <div style={{ fontSize: 84, fontWeight: 600, color: INK, background: PINK, padding: "4px 18px", borderRadius: 8 }}>FRA</div>
            </div>
            <div style={{ marginTop: 16, background: YELLOW, color: INK, fontSize: 56, fontWeight: 600, textAlign: "center", borderRadius: 8, padding: "6px 0" }}>ADU PENALTI 4–2</div>
          </div>
        </div>
        <Svg>
          <Figure x={800} y={1330} h={480} ink={BLUE} shade={BLUE_D} pose={POSES.arms} face={-1} lift={hop} stripes num="10" />
          <Figure x={270} y={1330} h={480} ink={PINK} shade={PINK_D} pose={POSES.sad} face={1} />
          <Glow x={540 + Math.sin(t * 2) * 30} y={1290} r={34} t={t} />
          <Ball x={540 + Math.sin(t * 2) * 30} y={1290} r={34} spin={t * 200} />
        </Svg>
        <Card t={t} a={CUE.kalah - 0.1} y={700} title="PRANCIS 3 GOL," sub="TAPI TETAP KALAH" size={76} />
        <Stamp t={t} a={CUE.qatar} x={560} y={960} text="QATAR 2022" size={84} color={BLUE} rot={8} />
      </CamView>
    </>
  );
};

// ---------- Lusail bowl (gold lattice facade around a halftone crowd) ----------
const Stadium: React.FC<{ t: number }> = ({ t }) => {
  const cx = 540, cy = 930;
  const tri: React.ReactNode[] = [];
  for (let i = 0; i < 30; i++) {
    const a0 = Math.PI * (i / 30), a1 = Math.PI * ((i + 1) / 30);
    const p = (a: number, rx: number, ry: number) => `${cx - Math.cos(a) * rx},${cy + Math.sin(a) * ry}`;
    tri.push(<polygon key={i} points={`${p(a0, 520, 250)} ${p(a1, 520, 250)} ${p((a0 + a1) / 2, 520, 360)}`} fill={i % 2 ? GOLD : "#F2C14E"} stroke={INK} strokeWidth={3} />);
    tri.push(<polygon key={`b${i}`} points={`${p(a1, 520, 360)} ${p(a0, 520, 360)} ${p((a0 + a1) / 2, 520, 250)}`} fill={i % 2 ? "#C9860F" : GOLD} stroke={INK} strokeWidth={3} />);
  }
  const lights = [0, 1, 2, 3].map((i) => 0.6 + 0.4 * Math.sin(t * 3 + i));
  return (
    <Svg>
      <defs>
        <radialGradient id="sky" cx="50%" cy="20%" r="70%"><stop offset="0" stopColor="#FFD9EC" /><stop offset="1" stopColor="#8FC6E8" /></radialGradient>
        <pattern id="ht" width="14" height="14" patternUnits="userSpaceOnUse" patternTransform="rotate(30)"><circle cx="7" cy="7" r="4" fill={PINK} /></pattern>
        <pattern id="htb" width="12" height="12" patternUnits="userSpaceOnUse" patternTransform="rotate(-20)"><circle cx="6" cy="6" r="3.6" fill={BLUE} /></pattern>
      </defs>
      <ellipse cx={cx} cy={cy - 10} rx={540} ry={250} fill={INK} />
      <ellipse cx={cx} cy={cy - 20} rx={500} ry={225} fill={PAPER} />
      <ellipse cx={cx} cy={cy - 20} rx={500} ry={225} fill="url(#ht)" opacity={0.9} />
      <ellipse cx={cx} cy={cy - 6} rx={420} ry={180} fill="url(#htb)" opacity={0.7} />
      <ellipse cx={cx} cy={cy + 10} rx={320} ry={120} fill="#3FA66A" stroke={PAPER} strokeWidth={5} />
      <path d={`M${cx},${cy - 110} L${cx},${cy + 130}`} stroke={PAPER} strokeWidth={4} />
      <ellipse cx={cx} cy={cy + 10} rx={50} ry={22} fill="none" stroke={PAPER} strokeWidth={4} />
      {tri}
      <path d={`M${cx - 520},${cy} A520,250 0 0 0 ${cx + 520},${cy}`} fill="none" stroke={INK} strokeWidth={8} />
      {[[-430, -170], [430, -170], [-250, -235], [250, -235]].map(([dx, dy], i) => (
        <g key={i}><circle cx={cx + dx} cy={cy + dy} r={22} fill={YELLOW} stroke={INK} strokeWidth={4} opacity={lights[i]} /><circle cx={cx + dx} cy={cy + dy} r={60} fill={YELLOW} opacity={0.18 * lights[i]} /></g>
      ))}
    </Svg>
  );
};

// ---------- s1: Sunday 18 Dec 2022, Lusail, 88,966 fans, ~1.5 bn viewers, ARG vs holders FRA ----------
export const S1: React.FC<P> = ({ t }) => {
  if (t < 18.0) {
    const cam = drift(t, 11.3, 18, { x: 0, y: -40, s: 1.0, r: -1 }, { x: 0, y: 30, s: 1.06, r: 0.5 });
    return (
      <>
        <Paper color="#8FC6E8" dot="rgba(255,72,176,0.2)" />
        <CamView cam={cam}>
          <Stadium t={t} />
        </CamView>
        <Card t={t} a={CUE.tanggal - 0.1} y={290} title="MINGGU" sub="18 DESEMBER 2022" size={72} shadow={BLUE} />
        <Card t={t} a={CUE.lusail - 0.45} x={140} y={1110} w={860} title="STADION LUSAIL" sub="QATAR" size={68} bg={GOLD} fg={INK} shadow={INK} tilt={1.5} />
      </>
    );
  }
  if (t < 26.2) {
    const cam = drift(t, 18, 26.2, { x: 30, y: 0, s: 1.02 }, { x: -40, y: -20, s: 1.06, r: -0.8 });
    const n = Math.round(88966 * easeOutCubic(k01(t, CUE.penonton, CUE.penonton + 1.6)));
    return (
      <>
        <Paper color={PINK} dot="rgba(27,26,51,0.18)" />
        <CamView cam={cam}>
          <Svg><Crowd y={720} rows={7} t={t} size={70} /></Svg>
        </CamView>
        <div style={{ position: "absolute", left: 80, top: 290, fontFamily: FONT }}>
          <div style={{ background: INK, color: YELLOW, fontSize: 150, fontWeight: 600, padding: "6px 30px", borderRadius: 10, boxShadow: `12px 12px 0 ${BLUE}`, transform: "rotate(-2deg)" }}>{n.toLocaleString("id-ID")}</div>
          <div style={{ background: PAPER, color: INK, fontSize: 52, fontWeight: 600, padding: "6px 24px", marginTop: 18, display: "inline-block", borderRadius: 8 }}>PENONTON DI STADION</div>
        </div>
        <Card t={t} a={CUE.fifa - 0.2} y={1060} title="±1,5 MILIAR PEMIRSA" sub="SUMBER: FIFA" size={68} bg={YELLOW} fg={INK} shadow={INK} tilt={1.2} />
      </>
    );
  }
  const cam = drift(t, 26.2, 29.45, { x: -40, y: 0, s: 1.0 }, { x: 40, y: -10, s: 1.06, r: 0.6 });
  const sway = (i: number) => Math.sin(t * 2.4 + i) * 6;
  return (
    <>
      <Paper color={PAPER} dot="rgba(0,120,191,0.16)" />
      <CamView cam={cam}>
        <Pitch horizon={980} shift={t * 10} />
        <Svg>
          {[0, 1, 2].map((i) => <Figure key={`a${i}`} x={120 + i * 130} y={1300 + i * 12} h={470} ink={BLUE} shade={BLUE_D} pose={{ ...POSES.stand, lean: 4 + sway(i) / 3 }} face={1} stripes num={["10", "11", "23"][i]} />)}
          {[0, 1, 2].map((i) => <Figure key={`f${i}`} x={960 - i * 130} y={1300 + i * 12} h={470} ink={PINK} shade={PINK_D} pose={{ ...POSES.stand, lean: 4 + sway(i + 3) / 3 }} face={-1} num={["10", "9", "7"][i]} />)}
          <Glow x={540} y={1290} r={34} t={t} />
          <Ball x={540} y={1290} r={34} spin={t * 120} />
        </Svg>
      </CamView>
      <Card t={t} a={CUE.argentina - 0.1} y={290} title="ARGENTINA vs PRANCIS" size={70} shadow={YELLOW} />
      <Stamp t={t} a={CUE.juaraBertahan} x={780} y={620} text="JUARA BERTAHAN" size={60} color={PINK} rot={6} />
    </>
  );
};

// ---------- s2: Messi pen 23', Di Maria 36' -> 2-0 at 80' ----------
export const S2: React.FC<P> = ({ t }) => {
  if (t < 35.0) {
    const cam = drift(t, 29.45, 35, { x: 0, y: 40, s: 1.0, r: 0.4 }, { x: 20, y: -10, s: 1.06, r: -0.4 });
    const kick = 32.45;
    const kx = mix(170, 330, easeOutCubic(k01(t, kick - 1.2, kick - 0.1)));
    const kk = k01(t, kick - 0.1, kick + 0.25);
    const fk = k01(t, kick, kick + 0.5);
    const target: [number, number] = [835, 590];
    const ball: [number, number] = t < kick ? [470, 1290] : lerp2([470, 1290], target, fk, 160);
    const br = t < kick ? 46 : mix(46, 14, fk);
    const bulge = t > kick + 0.5 ? Math.exp(-(t - kick - 0.5) * 2.2) : 0;
    const dv = easeOutCubic(k01(t, kick + 0.05, kick + 0.45));
    return (
      <>
        <Paper color="#CFE7F5" dot="rgba(0,120,191,0.16)" />
        <CamView cam={cam}>
          <Pitch horizon={760} />
          <Haze x={330} y={1000} rx={440} ry={520} o={0.5} />
          <Svg>
            <GoalFront x={330} y={520} w={560} h={240} bulge={bulge} bx={(target[0] - 330) / 560} by={(target[1] - 520) / 240} />
            <Figure x={610 - 160 * dv} y={760} h={210} ink={PINK} shade={PINK_D} pose={mixPose(POSES.keeper, POSES.dive, dv)} face={-1} rot={-78 * dv} lift={50 * Math.sin(dv * Math.PI * 0.9)} />
            <BackFigure x={kx} y={1330} h={760} ink={BLUE} shade={BLUE_D} num="10" stripes kick={kk} />
            {t > kick && fk < 1 ? <path d={`M470,1290 L${ball[0]},${ball[1]}`} stroke={YELLOW} strokeWidth={16} strokeLinecap="round" opacity={0.85} /> : null}
            <Glow x={ball[0]} y={ball[1]} r={br} t={t} />
            <Ball x={ball[0]} y={ball[1]} r={br} spin={t * 900} />
          </Svg>
        </CamView>
        <Card t={t} a={29.6} b={32.5} y={290} title="ARGENTINA MENGUASAI" size={66} shadow={BLUE} />
        <Card t={t} a={CUE.penalti1} y={290} title="MESSI · PENALTI 23'" size={72} shadow={BLUE} />
        <Stamp t={t} a={33.3} x={860} y={1000} text="1–0" size={120} color={BLUE} rot={-8} />
      </>
    );
  }
  if (t < 38.55) {
    const cam = drift(t, 35, 38.55, { x: 40, y: 0, s: 1.04 }, { x: -50, y: -20, s: 1.06, r: 0.8 });
    const run = k01(t, 34.6, 35.45);
    const rx = mix(60, 520, run);
    const shot = k01(t, 35.45, 35.75);
    const ball: [number, number] = t < 35.45 ? [rx + 90, 1290] : lerp2([610, 1290], [900, 1130], shot, 50);
    const hit = Math.max(0, t - 35.75);
    const bulge = t > 35.75 ? Math.exp(-hit * 2) : 0;
    return (
      <>
        <Paper color="#CFE7F5" dot="rgba(0,120,191,0.18)" />
        <CamView cam={cam}>
          <Pitch horizon={900} shift={-run * 600} />
          <Svg>
            <GoalSide x={740} y={1330} d={280} h={460} side="R" bulge={bulge} />
            <Figure x={840} y={1330} h={440} ink={PINK} shade={PINK_D} pose={mixPose(POSES.keeper, POSES.dive, k01(t, 35.5, 35.8))} face={-1} rot={-60 * k01(t, 35.5, 35.8)} />
            <Figure x={rx} y={1330} h={580} ink={BLUE} shade={BLUE_D} pose={t < 35.35 ? runPose(t, 3) : mixPose(POSES.windup, POSES.kick, k01(t, 35.35, 35.47))} stripes num="11" />
            <Ball x={ball[0]} y={ball[1]} r={24} spin={t * 800} />
          </Svg>
        </CamView>
        <Card t={t} a={CUE.diMaria - 0.4} y={290} title="DI MARIA 36'" sub="SERANGAN BALIK" size={76} shadow={BLUE} />
        <Stamp t={t} a={CUE.duaKosong} x={300} y={740} text="2–0" size={130} color={BLUE} rot={-6} />
      </>
    );
  }
  const cam = drift(t, 38.55, 43.05, { x: 0, y: 0, s: 1.0, r: 0.5 }, { x: 30, y: 20, s: 1.06, r: -0.5 });
  const wx = mix(220, 700, k01(t, 38.55, 43.05));
  const step = Math.sin(t * 5);
  return (
    <>
      <Paper color="#E9E2CF" dot="rgba(27,26,51,0.14)" />
      <CamView cam={cam}>
        <Pitch horizon={1000} shift={t * 14} tint="#4C9A6E" />
        <Svg>
          <Figure x={wx} y={1330} h={580} ink={PINK} shade={PINK_D} pose={{ ...POSES.sad, lL: [-14 * step, 6], lR: [14 * step, 6], lean: 16 }} num="10" />
          <g transform="translate(790 640)">
            <circle r={150} fill={PAPER} stroke={INK} strokeWidth={14} />
            <path d="M0,0 L0,-118" stroke={INK} strokeWidth={12} strokeLinecap="round" transform={`rotate(${mix(260, 300, k01(t, 38.55, 43))})`} />
            <path d="M0,0 L0,-118" stroke={PINK} strokeWidth={10} strokeLinecap="round" transform={`rotate(${t * 90})`} />
            <circle r={14} fill={INK} />
          </g>
        </Svg>
      </CamView>
      <div style={{ position: "absolute", left: 80, top: 290, fontFamily: FONT, transform: "rotate(-1.5deg)" }}>
        <div style={{ background: INK, color: PAPER, fontSize: 72, fontWeight: 600, padding: "10px 30px", borderRadius: 8, boxShadow: `12px 12px 0 ${BLUE}` }}>MENIT 80</div>
        <div style={{ background: BLUE, color: PAPER, fontSize: 64, fontWeight: 600, padding: "6px 26px", marginTop: 16, display: "inline-block", borderRadius: 8 }}>ARG 2–0 FRA</div>
      </div>
    </>
  );
};

// ---------- s3: Mbappe pen 80', volley 81' within 97 seconds -> 2-2, extra time ----------
export const S3: React.FC<P> = ({ t }) => {
  if (t < 47.6) {
    const cam = drift(t, 43.05, 47.6, { x: 30, y: 20, s: 1.0, r: 0.6 }, { x: -20, y: -10, s: 1.06, r: -0.4 });
    return (
      <>
        <Paper color="#FFC4E1" dot="rgba(255,72,176,0.25)" />
        <CamView cam={cam}>
          <Penalty t={t} kick={45.9} kicker={PINK} kShade={PINK_D} keeper={BLUE} target={[255, 625]} dive={1} result="goal" num="10" />
        </CamView>
        <Card t={t} a={CUE.mbappe1 - 0.2} y={290} title="MBAPPE · PENALTI 80'" size={72} shadow={PINK} />
        <Stamp t={t} a={46.6} x={820} y={1010} text="2–1" size={120} color={PINK} rot={7} />
      </>
    );
  }
  const cam = drift(t, 47.6, 55.9, { x: 0, y: 20, s: 1.0, r: -0.4 }, { x: -20, y: -20, s: 1.06, r: 0.5 });
  const vt = t < 51.7 ? t : t - 3.6; // replay of the volley lands its net hit at 52.6
  const cross = k01(vt, 48.0, 48.6);
  const shot = k01(vt, 48.6, 49.0);
  const C: [number, number] = [520, 1080];
  const G: [number, number] = [940, 1130];
  const ball: [number, number] = vt < 48.0 ? [-60, 760] : vt < 48.6 ? lerp2([-60, 760], C, cross, 160) : vt < 49.0 ? lerp2(C, G, shot, 30) : [G[0] + Math.min(0.25, vt - 49.0) * 120, G[1] + Math.min(0.4, vt - 49) * 200];
  const hit = vt - 49.0;
  const bulge = hit > 0 ? Math.exp(-hit * 2.2) * Math.sin(Math.min(1, hit / 0.12) * Math.PI / 2) : 0;
  const vp = vt < 48.3 ? runPose(vt, 2.6) : mixPose(POSES.windup, POSES.volley, k01(vt, 48.35, 48.62));
  const lift = 120 * Math.sin(Math.PI * k01(vt, 48.2, 49.3));
  const secs = Math.round(97 * easeOutCubic(k01(t, CUE.detik97, CUE.detik97 + 0.7)));
  const ang = 359.9 * (secs / 97);
  const fra = t < 48.21 ? 0 : t < 48.76 ? 1 : 2;
  const flipK = (a: number) => Math.abs(Math.cos(k01(t, a, a + 0.18) * Math.PI));
  const fy = t < 48.5 ? flipK(48.12) : flipK(48.67);
  return (
    <>
      <Paper color="#FFC4E1" dot="rgba(255,72,176,0.25)" />
      <CamView cam={cam}>
        <Pitch horizon={1000} shift={-t * 12} />
        <Haze x={620} y={1080} rx={560} ry={400} o={0.45} />
        <Svg>
          <GoalSide x={730} y={1330} d={300} h={470} side="R" bulge={bulge} />
          <Figure x={mix(300, 400, k01(vt, 47.6, 48.6))} y={1330} h={600} ink={PINK} shade={PINK_D} pose={vp} lift={lift} rot={-10 * k01(vt, 48.4, 48.7)} />
          <Figure x={880} y={1330} h={460} ink={BLUE} shade={BLUE_D} pose={mixPose(POSES.keeper, POSES.dive, k01(vt, 48.75, 49.05))} face={-1} rot={-70 * k01(vt, 48.75, 49.05)} />
          {vt > 48.62 && vt < 49.05 ? <path d={`M${C[0]},${C[1]} L${ball[0]},${ball[1]}`} stroke={YELLOW} strokeWidth={14} strokeLinecap="round" /> : null}
          <Glow x={ball[0]} y={ball[1]} r={32} t={t} />
          <Ball x={ball[0]} y={ball[1]} r={32} spin={t * 900} />
        </Svg>
      </CamView>
      <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
        <Glow x={210} y={450} r={120} c={PINK} t={t} />
        <g transform="translate(210 450)">
          <circle r={130} fill={PAPER} stroke={INK} strokeWidth={14} />
          <path d={`M0,0 L0,-116 A116,116 0 ${ang > 180 ? 1 : 0} 1 ${116 * Math.sin(ang * Math.PI / 180)},${-116 * Math.cos(ang * Math.PI / 180)} Z`} fill={PINK} opacity={0.85} />
          <rect x={-22} y={-166} width={44} height={26} fill={INK} />
          <text y={36} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={104} fill={INK} stroke={PAPER} strokeWidth={6} paintOrder="stroke">{secs}</text>
        </g>
      </svg>
      <div style={{ position: "absolute", left: 380, top: 330, fontFamily: FONT, fontSize: 60, fontWeight: 600, color: PAPER, background: INK, padding: "8px 24px", borderRadius: 8, boxShadow: `10px 10px 0 ${PINK}`, transform: "rotate(2deg)", whiteSpace: "nowrap" }}>97 DETIK · 2 GOL</div>
      <div style={{ position: "absolute", left: 380, top: 470, display: "flex", alignItems: "center", gap: 14, fontFamily: FONT, fontWeight: 600, background: INK, padding: "12px 20px", borderRadius: 12, boxShadow: `10px 10px 0 ${BLUE}`, transform: "rotate(-1deg)" }}>
        <div style={{ fontSize: 56, color: PAPER, background: BLUE, padding: "2px 14px", borderRadius: 6 }}>ARG</div>
        <div style={{ fontSize: 110, color: PAPER, lineHeight: 1, width: 84, textAlign: "center" }}>2</div>
        <div style={{ fontSize: 90, color: YELLOW, lineHeight: 1 }}>–</div>
        <div style={{ fontSize: 110, color: PINK, lineHeight: 1, width: 84, textAlign: "center", background: "#2E2C58", borderRadius: 8, transform: `scaleY(${Math.max(0.06, fy)})` }}>{fra}</div>
        <div style={{ fontSize: 56, color: INK, background: PINK, padding: "2px 14px", borderRadius: 6 }}>FRA</div>
      </div>
      <Card t={t} a={CUE.voli - 0.2} b={CUE.perpanjangan - 0.1} x={380} y={650} w={640} title="VOLI 81'" size={60} bg={PINK} fg={INK} shadow={INK} />
      <Card t={t} a={CUE.perpanjangan - 0.1} x={380} y={650} w={640} title="PERPANJANGAN" sub="WAKTU" size={60} shadow={YELLOW} />
    </>
  );
};

// ---------- s4: Messi 108' 3-2, handball 118', Mbappe pen 3-3, Hurst 1966 ----------
export const S4: React.FC<P> = ({ t }) => {
  if (t < 61.2) {
    const cam = drift(t, 55.9, 61.2, { x: -30, y: 0, s: 1.02, r: 0.5 }, { x: 40, y: -20, s: 1.06, r: -0.5 });
    const shot = k01(t, 57.95, 58.35);
    const ball: [number, number] = t < 57.95 ? [mix(900, 470, k01(t, 56.6, 57.95)), mix(900, 1290, k01(t, 56.6, 57.95))] : lerp2([470, 1290], [170, 1150], shot, 30);
    const bulge = t > 58.35 ? Math.exp(-(t - 58.35) * 2) : 0;
    return (
      <>
        <Paper color="#CFE7F5" dot="rgba(0,120,191,0.18)" />
        <CamView cam={cam}>
          <Pitch horizon={960} shift={t * 10} />
          <Svg>
            <GoalSide x={360} y={1330} d={280} h={460} side="L" bulge={bulge} />
            <Figure x={290} y={1330} h={440} ink={PINK} shade={PINK_D} pose={mixPose(POSES.keeper, POSES.dive, k01(t, 57.7, 58.0))} face={1} rot={70 * k01(t, 57.7, 58.0)} lift={30} />
            <Figure x={580} y={1330} h={580} ink={BLUE} shade={BLUE_D} pose={t < 57.8 ? runPose(t, 2.6) : mixPose(POSES.windup, POSES.kick, k01(t, 57.8, 57.97))} face={-1} stripes num="10" />
            <Ball x={ball[0]} y={ball[1]} r={24} spin={-t * 800} />
          </Svg>
        </CamView>
        <Card t={t} a={CUE.tambahan - 0.1} b={CUE.gol3 - 0.1} y={290} title="BABAK TAMBAHAN" size={70} shadow={BLUE} />
        <Card t={t} a={CUE.gol3 - 0.1} y={290} title="MESSI 108'" sub="ARG 3–2 FRA" size={80} shadow={BLUE} />
      </>
    );
  }
  if (t < 67.0) {
    const cam = drift(t, 61.2, 67, { x: 0, y: 30, s: 1.0, r: -0.5 }, { x: -30, y: -20, s: 1.06, r: 0.5 });
    if (t >= CUE.tangan) {
      const d = t - CUE.tangan;
      const shake = Math.exp(-d * 6) * Math.sin(d * 70) * 12;
      const sq = 1 - 0.14 * Math.exp(-d * 5);
      const B: [number, number] = [612 + Math.min(d, 1.5) * 24, 1000 - Math.min(d, 1.5) * 16];
      const SK = "#F2CFA8";
      const fingers = "M440,950 L428,858 M472,942 L472,846 M504,948 L516,858 M410,1000 L366,948";
      const a118 = (118 / 120) * 359.9 * clamp01(d / 0.6);
      return (
        <>
          <Paper color={YELLOW} dot="rgba(255,72,176,0.28)" />
          <CamView cam={{ ...cam, x: cam.x + shake, s: cam.s * 1.02 }}>
            <Haze x={500} y={1000} rx={600} ry={430} o={0.55} />
            <Svg>
              {[0, 1, 2].map((i) => { const rr = 150 + ((d * 260 + i * 90) % 270); return <circle key={i} cx={B[0]} cy={B[1]} r={rr} fill="none" stroke={PINK} strokeWidth={14} opacity={Math.max(0, 1 - (rr - 150) / 270)} />; })}
              <g strokeLinecap="round" fill="none">
                <path d="M-80,700 L430,1000" stroke={PAPER} strokeWidth={200} />
                <path d="M-80,700 L430,1000" stroke={INK} strokeWidth={182} />
                <path d="M-80,700 L190,858" stroke={BLUE} strokeWidth={160} />
                <path d="M-60,652 L176,790 M-104,756 L150,906" stroke={PAPER} strokeWidth={22} />
                <path d="M190,858 L430,1000" stroke={SK} strokeWidth={122} />
                <path d={fingers} stroke={INK} strokeWidth={52} />
                <circle cx={470} cy={1010} r={92} fill={INK} />
                <path d={fingers} stroke={SK} strokeWidth={36} />
                <circle cx={470} cy={1010} r={80} fill={SK} />
              </g>
              <Glow x={B[0]} y={B[1]} r={130} c={PINK} t={t} />
              <g transform={`translate(${B[0]} ${B[1]}) scale(${sq} ${2 - sq}) translate(${-B[0]} ${-B[1]})`}><Ball x={B[0]} y={B[1]} r={130} spin={t * 120} /></g>
              <Glow x={860} y={1190} r={110} c={PAPER} t={t} />
              <g transform="translate(860 1190)">
                <circle r={112} fill={PAPER} stroke={INK} strokeWidth={12} />
                <path d={`M0,0 L0,-98 A98,98 0 ${a118 > 180 ? 1 : 0} 1 ${98 * Math.sin(a118 * Math.PI / 180)},${-98 * Math.cos(a118 * Math.PI / 180)} Z`} fill={PINK} opacity={0.8} />
                <rect x={-20} y={-142} width={40} height={24} fill={INK} />
                <text y={22} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={66} fill={INK} stroke={PAPER} strokeWidth={5} paintOrder="stroke">118'</text>
              </g>
            </Svg>
          </CamView>
          <Big y={500} text="HANDS!" size={190} color={YELLOW} shadow={PINK} bg={INK} sx={easeOutBack(k01(t, CUE.tangan, CUE.tangan + 0.35))} />
          <Card t={t} a={65.15} y={290} title="MENIT 118" sub="PENALTI UNTUK PRANCIS" size={76} shadow={PINK} />
        </>
      );
    }
    const shot = k01(t, 63.95, 64.42);
    const hand: [number, number] = [528, 760];
    const ball: [number, number] = t < 63.95 ? [250, 1170] : t < 64.42 ? lerp2([250, 1170], hand, shot, 40) : lerp2(hand, [690, 1000], k01(t, 64.42, 65.0), 80);
    return (
      <>
        <Paper color={PAPER} dot="rgba(255,72,176,0.16)" />
        <CamView cam={cam}>
          <Pitch horizon={820} />
          <Svg>
            <GoalFront x={240} y={560} w={600} h={260} />
            <path d="M120,980 L960,980 M120,980 L60,1260 M960,980 L1020,1260" stroke={PAPER} strokeWidth={6} fill="none" />
            <circle cx={540} cy={1090} r={13} fill={PAPER} stroke={INK} strokeWidth={3} />
            <Figure x={600} y={1120} h={420} ink={BLUE} shade={BLUE_D} pose={mixPose(POSES.stand, POSES.hand, k01(t, 63.8, 64.2))} face={-1} stripes num="2" />
            <Figure x={mix(130, 200, k01(t, 63.3, 63.95))} y={1330} h={580} ink={PINK} shade={PINK_D} pose={t < 63.75 ? runPose(t, 2.6) : mixPose(POSES.windup, POSES.kick, k01(t, 63.75, 63.95))} num="10" />
            {t > 64.42 && t < 65.0 ? <circle cx={hand[0]} cy={hand[1]} r={40 + (t - 64.42) * 160} fill="none" stroke={PINK} strokeWidth={8} opacity={1 - (t - 64.42) / 0.6} /> : null}
            <Ball x={ball[0]} y={ball[1]} r={24} spin={t * 700} />
          </Svg>
        </CamView>
        <Card t={t} a={CUE.tapi - 0.1} b={CUE.tangan} y={290} title="TAPI MBAPPE BELUM SELESAI" size={60} shadow={PINK} />
        <Stamp t={t} a={CUE.tangan} x={800} y={620} text="HANDS!" size={96} color={INK} fill={YELLOW} rot={8} />
        <Card t={t} a={65.15} y={290} title="MENIT 118" sub="PENALTI UNTUK PRANCIS" size={76} shadow={PINK} />
      </>
    );
  }
  if (t < 69.6) {
    const cam = drift(t, 67, 69.6, { x: 20, y: 0, s: 1.02 }, { x: -20, y: -20, s: 1.06, r: 0.6 });
    return (
      <>
        <Paper color="#FFC4E1" dot="rgba(255,72,176,0.25)" />
        <CamView cam={cam}>
          <Penalty t={t} kick={67.75} kicker={PINK} kShade={PINK_D} keeper={BLUE} target={[290, 820]} dive={1} result="goal" num="10" />
        </CamView>
        <Card t={t} a={CUE.penaltiKedua - 0.1} y={290} title="PENALTI KEDUA MBAPPE" size={66} shadow={PINK} />
      </>
    );
  }
  const cam = drift(t, 69.6, 75.45, { x: 0, y: 20, s: 1.0, r: -0.6 }, { x: 0, y: -30, s: 1.06, r: 0.6 });
  const sx = mix(160, 640, easeOutCubic(k01(t, 69.8, 71.2)));
  return (
    <>
      <Paper color={YELLOW} dot="rgba(255,72,176,0.22)" />
      <CamView cam={cam}>
        <Pitch horizon={1100} shift={t * 20} />
        <Big y={270} text="3–3" size={200} color={PINK} shadow={PINK} bg={INK} sx={1 + 0.04 * Math.sin(t * 3)} />
        <Svg>
          {["80'", "81'", "118'"].map((m, i) => {
            const on = easeOutBack(k01(t, 70.0 + i * 0.25, 70.3 + i * 0.25));
            return (
              <g key={m} transform={`translate(${250 + i * 290} 640) scale(${on})`}>
                <Ball x={0} y={0} r={62} spin={t * 60 + i * 40} />
                <rect x={-70} y={78} width={140} height={58} rx={8} fill={INK} />
                <text y={122} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={44} fill={PAPER}>{m}</text>
              </g>
            );
          })}
          <Figure x={sx} y={1330} h={540} ink={PINK} shade={PINK_D} pose={POSES.slide} face={1} num="10" lift={-30} />
        </Svg>
      </CamView>
      <Card t={t} a={CUE.hattrick - 0.1} b={CUE.hurst - 0.1} y={830} title="HATTRICK DI FINAL" size={70} shadow={PINK} />
      <Card t={t} a={CUE.hurst - 0.1} y={830} title="PERTAMA SEJAK" sub="GEOFF HURST · 1966" size={70} shadow={PINK} />
    </>
  );
};

// ---------- s5: shootout - Coman saved, Tchouameni wide, Montiel 4-2, third title since 1986 ----------
export const S5: React.FC<P> = ({ t }) => {
  const night = <Paper color="#24224A" dot="rgba(255,72,176,0.22)" />;
  if (t < 82.5) {
    const cam = drift(t, 75.45, 82.5, { x: 0, y: 20, s: 1.0, r: 0.4 }, { x: 0, y: -20, s: 1.06, r: -0.4 });
    const ev: [number, 0 | 1, number, boolean][] = [[76.2, 1, 0, true], [76.7, 0, 0, true], [79.3, 1, 1, false], [79.9, 0, 1, true], [81.35, 1, 2, false], [81.5, 0, 2, true], [81.62, 1, 3, true], [82.1, 0, 3, true]];
    const segs = [
      { kick: 78.9, tgt: [650, 830] as [number, number], res: "save", ink: PINK, keep: BLUE, dive: 1 },
      { kick: 80.95, tgt: [770, 790] as [number, number], res: "wide", ink: PINK, keep: BLUE, dive: -1 },
      { kick: 81.65, tgt: [450, 820] as [number, number], res: "goal", ink: BLUE, keep: PINK, dive: 1 },
    ];
    const sg = segs[t < 80.4 ? 0 : t < 82.0 ? 1 : 2];
    const spot: [number, number] = [540, 1120];
    const fk = k01(t, sg.kick, sg.kick + 0.4);
    let ball: [number, number] = spot;
    if (t >= sg.kick) {
      if (sg.res === "save") ball = fk < 0.85 ? lerp2(spot, sg.tgt, fk / 0.85) : lerp2(sg.tgt, [sg.tgt[0] + 170, sg.tgt[1] + 140], clamp01((t - sg.kick - 0.34) / 0.6));
      else if (sg.res === "wide") { const e = clamp01((t - sg.kick) / 1.1); ball = lerp2(spot, [sg.tgt[0] + (sg.tgt[0] - spot[0]) * 0.9, sg.tgt[1] + (sg.tgt[1] - spot[1]) * 0.9], e); }
      else ball = lerp2(spot, sg.tgt, fk);
    }
    const dv = easeOutCubic(k01(t, sg.kick + 0.02, sg.kick + 0.35));
    const kp = k01(t, sg.kick - 1.0, sg.kick);
    const kpos: [number, number] = [mix(420, 505, kp), mix(1300, 1170, kp)];
    const top = (x: number, y: number, ink: string, rx: number, arm = 0) => (
      <g>
        <ellipse cx={x + 6} cy={y + 10} rx={rx * 1.1} ry={rx * 0.62} fill={INK} opacity={0.45} />
        {arm ? <rect x={x - rx * (1 + arm)} y={y - 10} width={rx * 2 * (1 + arm)} height={20} rx={10} fill={ink} stroke={INK} strokeWidth={5} /> : null}
        <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.55} fill={ink} stroke={PAPER} strokeWidth={10} />
        <ellipse cx={x} cy={y} rx={rx} ry={rx * 0.55} fill={ink} stroke={INK} strokeWidth={5} />
        <circle cx={x} cy={y} r={rx * 0.38} fill={INK} />
      </g>
    );
    return (
      <>
        {night}
        <CamView cam={cam}>
          <div style={{ position: "absolute", left: -200, right: -200, top: 760, height: 700, background: `repeating-linear-gradient(0deg, #2F8A57 0 80px, #236E45 80px 160px)` }} />
          <Haze x={540} y={1000} rx={560} ry={330} o={0.35} />
          <Svg>
            <defs><pattern id="netx" width="16" height="16" patternUnits="userSpaceOnUse"><path d="M0,0 L16,16 M16,0 L0,16" stroke={PAPER} strokeWidth={2} opacity={0.6} /></pattern></defs>
            <rect x={400} y={770} width={280} height={70} fill="url(#netx)" stroke={PAPER} strokeWidth={8} />
            <path d="M-100,840 L1180,840 M160,840 L160,1190 L920,1190 L920,840 M300,840 L300,960 L780,960 L780,840" stroke={PAPER} strokeWidth={7} fill="none" />
            <path d="M440,1190 A120,90 0 0 0 640,1190" stroke={PAPER} strokeWidth={7} fill="none" />
            <circle cx={spot[0]} cy={spot[1]} r={9} fill={PAPER} />
            {top(540 + sg.dive * 130 * dv, 868, sg.keep, 60, dv)}
            {sg.res === "wide" && t > sg.kick ? <path d={`M${spot[0]},${spot[1]} L${ball[0]},${ball[1]}`} stroke={YELLOW} strokeWidth={14} strokeLinecap="round" opacity={0.9} /> : null}
            {sg.res !== "wide" && t > sg.kick && fk < 1 ? <path d={`M${spot[0]},${spot[1]} L${ball[0]},${ball[1]}`} stroke={YELLOW} strokeWidth={10} strokeLinecap="round" opacity={0.7} /> : null}
            <Glow x={ball[0]} y={ball[1]} r={28} t={t} />
            <Ball x={ball[0]} y={ball[1]} r={28} spin={t * 700} />
            {top(kpos[0], kpos[1], sg.ink, 68)}
          </Svg>
        </CamView>
        <div style={{ position: "absolute", left: 90, top: 300, fontFamily: FONT, background: INK, padding: "20px 24px", borderRadius: 14, boxShadow: `12px 12px 0 ${PINK}`, border: `4px solid ${PAPER}` }}>
          {(["ARG", "FRA"] as const).map((team, ri) => (
            <div key={team} style={{ display: "flex", alignItems: "center", gap: 18, marginTop: ri ? 18 : 0 }}>
              <div style={{ width: 170, fontSize: 70, fontWeight: 600, color: ri ? INK : PAPER, background: ri ? PINK : BLUE, borderRadius: 10, textAlign: "center", padding: "4px 0" }}>{team}</div>
              {[0, 1, 2, 3].map((i) => {
                const e = ev.find((x) => x[1] === ri && x[2] === i)!;
                const on = easeOutBack(k01(t, e[0], e[0] + 0.25));
                return (
                  <div key={i} style={{ width: 104, height: 104, borderRadius: 52, border: `6px dashed rgba(246,240,226,0.5)`, position: "relative" }}>
                    {t >= e[0] ? <div style={{ position: "absolute", inset: -6, borderRadius: 52, background: e[3] ? "#2FB36B" : "#E8403A", border: `6px solid ${PAPER}`, color: INK, fontSize: 66, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${on})` }}>{e[3] ? "✓" : "✗"}</div> : null}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
        <Card t={t} a={CUE.aduPenalti - 0.1} b={CUE.coman - 0.1} y={600} title="ADU PENALTI" size={66} bg={YELLOW} fg={INK} shadow={PINK} />
        <Card t={t} a={CUE.coman - 0.1} b={80.4} y={600} title="COMAN · DITEPIS" size={66} bg={PAPER} fg={INK} shadow={BLUE} />
        <Card t={t} a={80.4} b={82.0} y={600} title="TCHOUAMENI" sub="MELENCENG" size={62} bg={PINK} fg={INK} shadow={YELLOW} />
        <Card t={t} a={82.0} y={600} title="MONTIEL · GOL" size={66} bg={BLUE} fg={PAPER} shadow={YELLOW} />
      </>
    );
  }
  const cam = drift(t, 82.5, 89.8, { x: 0, y: 0, s: 1.0, r: -0.5 }, { x: 0, y: -40, s: 1.06, r: 0.5 });
  const rows: { team: string; ink: string; r: boolean[] }[] = [
    { team: "ARG", ink: BLUE, r: [true, true, true, true] },
    { team: "FRA", ink: PINK, r: [true, false, false, true] },
  ];
  const star = (cx: number, cy: number, R: number) => [0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((i) => { const rr = i % 2 ? R * 0.45 : R; const a = (i * 36) * Math.PI / 180; return `${cx + Math.sin(a) * rr},${cy - Math.cos(a) * rr}`; }).join(" ");
  const title = t >= CUE.ketiga - 0.1;
  return (
    <>
      {night}
      <CamView cam={cam}>
        <Pitch horizon={1120} shift={t * 12} />
        {!title ? (
          <div style={{ position: "absolute", left: 90, top: 330, width: 900, fontFamily: FONT }}>
            {rows.map((row, ri) => (
              <div key={row.team} style={{ display: "flex", alignItems: "center", gap: 22, marginBottom: 30 }}>
                <div style={{ width: 190, fontSize: 80, fontWeight: 600, color: row.ink === BLUE ? PAPER : INK, background: row.ink, borderRadius: 10, textAlign: "center", padding: "6px 0" }}>{row.team}</div>
                {row.r.map((ok, i) => {
                  const on = easeOutBack(k01(t, 82.6 + (i * 2 + (1 - ri)) * 0.18, 82.85 + (i * 2 + (1 - ri)) * 0.18));
                  return <div key={i} style={{ width: 130, height: 130, borderRadius: 65, background: ok ? "#2FB36B" : "#E8403A", border: `8px solid ${PAPER}`, color: PAPER, fontSize: 80, fontWeight: 600, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${on})` }}>{ok ? "✓" : "✗"}</div>;
                })}
              </div>
            ))}
          </div>
        ) : null}
        <Svg>
          {title ? [1978, 1986, 2022].map((y, i) => {
            const on = easeOutBack(k01(t, CUE.ketiga + i * 0.3, CUE.ketiga + 0.3 + i * 0.3));
            return (
              <g key={y} transform={`translate(${250 + i * 290} ${560 - (i === 2 ? 30 : 0)}) scale(${on})`}>
                <polygon points={star(0, 0, i === 2 ? 120 : 95)} fill={i === 2 ? YELLOW : GOLD} stroke={INK} strokeWidth={8} />
                <text y={(i === 2 ? 120 : 95) + 70} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={56} fill={PAPER}>{y}</text>
              </g>
            );
          }) : null}
          {[0, 1, 2, 3].map((i) => <Figure key={i} x={170 + i * 245} y={1330} h={440} ink={BLUE} shade={BLUE_D} pose={POSES.jump} face={i % 2 ? -1 : 1} lift={Math.abs(Math.sin(t * 4.4 + i)) * 70} stripes num={["10", "23", "4", "11"][i]} />)}
        </Svg>
      </CamView>
      <Stamp t={t} a={CUE.empatDua} b={CUE.ketiga - 0.1} x={540} y={870} text="ARG 4–2" size={110} color={BLUE} rot={-5} />
      <Card t={t} a={CUE.ketiga - 0.1} y={830} title="GELAR KETIGA" sub="PERTAMA SEJAK 1986" size={78} bg={YELLOW} fg={INK} shadow={PINK} />
    </>
  );
};

// ---------- s6: Golden Ball - only player to win it twice (2014, 2022) ----------
export const S6: React.FC<P> = ({ t }) => {
  const cam = drift(t, 89.8, 100.2, { x: 0, y: 40, s: 1.0, r: -0.5 }, { x: 0, y: -20, s: 1.06, r: 0.5 });
  const pop = easeOutBack(k01(t, 89.9, 90.6));
  const spin = t * 20;
  const R = 165, CX = 690, CY = 700;
  const sparks = Array.from({ length: 9 }, (_, i) => {
    const a = (i / 9) * Math.PI * 2 + t * 0.8;
    const d = R + 50 + 24 * Math.sin(t * 3 + i);
    return [CX + Math.cos(a) * d, CY + Math.sin(a) * d * 0.9, 0.5 + 0.5 * Math.sin(t * 6 + i * 2)];
  });
  const pt = (i: number, rr: number) => `${CX + Math.sin(i * 1.2566) * rr},${CY - Math.cos(i * 1.2566) * rr}`;
  return (
    <>
      <Paper color="#F7C948" dot="rgba(232,163,23,0.45)">
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(circle at 60% 36%, rgba(255,250,220,0.9), rgba(255,232,0,0.0) 40%), linear-gradient(180deg, #FFE800 0%, #E8A317 100%)", mixBlendMode: "multiply" }} />
      </Paper>
      <CamView cam={cam}>
        <Haze x={540} y={1000} rx={620} ry={560} o={0.5} />
        <Svg>
          <defs>
            <radialGradient id="gold" cx="38%" cy="32%" r="75%"><stop offset="0" stopColor="#FFF6C8" /><stop offset="0.35" stopColor="#F5C542" /><stop offset="0.8" stopColor="#C98A10" /><stop offset="1" stopColor="#7A4E05" /></radialGradient>
            <clipPath id="gb"><circle cx={CX} cy={CY} r={R} /></clipPath>
          </defs>
          <polygon points="520,885 860,885 905,1330 475,1330" fill={INK} stroke={PAPER} strokeWidth={6} />
          <polygon points="820,885 860,885 905,1330 860,1330" fill={BLUE_D} opacity={0.8} />
          <rect x={495} y={860} width={390} height={34} rx={6} fill={GOLD} stroke={INK} strokeWidth={6} />
          <rect x={510} y={1010} width={360} height={96} rx={10} fill={GOLD} stroke={PAPER} strokeWidth={6} />
          <text x={690} y={1076} textAnchor="middle" fontFamily={FONT} fontWeight={600} fontSize={52} fill={INK}>GOLDEN BALL</text>
          <polygon points="650,850 600,995 628,978 652,1004 682,862" fill={BLUE} stroke={INK} strokeWidth={4} />
          <polygon points="730,850 780,995 752,978 728,1004 698,862" fill={PINK} stroke={INK} strokeWidth={4} />
          <Glow x={CX} y={CY} r={R} c={PAPER} t={t} />
          <g transform={`translate(${CX} ${CY}) scale(${pop}) translate(${-CX} ${-CY})`}>
            <circle cx={CX} cy={CY} r={R} fill="url(#gold)" stroke={INK} strokeWidth={10} />
            <g clipPath="url(#gb)">
              <g transform={`rotate(${spin} ${CX} ${CY})`} stroke="#7A4E05" strokeWidth={6} fill="none" opacity={0.8}>
                <polygon points={[0, 1, 2, 3, 4].map((i) => pt(i, 58)).join(" ")} fill="#D9A21F" />
                {[0, 1, 2, 3, 4].map((i) => <path key={i} d={`M${pt(i, 58)} L${pt(i, 160)}`} />)}
              </g>
              <ellipse cx={CX - 55} cy={CY - 80} rx={48} ry={26} fill="#FFFBE6" opacity={0.75} transform={`rotate(-30 ${CX - 55} ${CY - 80})`} />
            </g>
          </g>
          <circle cx={CX} cy={858} r={22} fill={YELLOW} stroke={INK} strokeWidth={5} />
          {sparks.map(([x, y, o], i) => <path key={i} d={`M${x},${y - 20} L${x + 6},${y - 6} L${x + 20},${y} L${x + 6},${y + 6} L${x},${y + 20} L${x - 6},${y + 6} L${x - 20},${y} L${x - 6},${y - 6} Z`} fill={PAPER} stroke={INK} strokeWidth={3} opacity={o} />)}
          <BackFigure x={290} y={1330} h={760} ink={BLUE} shade={BLUE_D} num="10" stripes arms={0.3 + 0.06 * Math.sin(t * 2)} />
        </Svg>
      </CamView>
      <Stamp t={t} a={CUE.goldenBall + 0.3} x={950} y={600} text="2014" size={70} color={INK} rot={-10} fill={YELLOW} />
      <Stamp t={t} a={CUE.goldenBall + 0.6} x={950} y={770} text="2022" size={70} color={BLUE} rot={9} fill={PAPER} />
      <Card t={t} a={CUE.messi3 - 0.1} b={CUE.goldenBall - 0.1} y={280} title="MESSI" sub="PEMAIN TERBAIK TURNAMEN" size={80} shadow={GOLD} />
      <Card t={t} a={CUE.goldenBall - 0.1} b={CUE.belumAda - 0.1} y={280} title="GOLDEN BALL" sub="PEMAIN TERBAIK" size={86} shadow={GOLD} />
      <Card t={t} a={CUE.belumAda - 0.1} b={CUE.media - 0.1} y={280} title="SATU-SATUNYA" sub="RAIH DUA KALI" size={80} shadow={BLUE} />
      <Card t={t} a={CUE.media - 0.1} y={280} title="FINAL TERHEBAT" sub="SEPANJANG MASA" size={80} shadow={PINK} />
    </>
  );
};

// ---------- s7 payoff: 3 goals != champion, follow Audira ----------
export const S7: React.FC<P> = ({ t }) => {
  const cam = drift(t, 100.2, 106, { x: 0, y: 30, s: 1.0, r: 0.6 }, { x: 0, y: -30, s: 1.06, r: -0.6 });
  const b = Math.abs(Math.sin(t * 3.2));
  return (
    <>
      <Paper color={PINK} dot="rgba(255,232,0,0.3)" />
      <CamView cam={cam}>
        <Pitch horizon={1150} shift={t * 16} />
        <Big y={300} text="3 GOL" size={210} color={YELLOW} shadow={BLUE} bg={INK} sx={easeOutBack(k01(t, 100.25, 100.7))} />
        {t > 101.3 ? <Big y={560} text="≠ JUARA" size={140} color={INK} shadow={INK} bg={PAPER} sx={easeOutBack(k01(t, 101.3, 101.7))} /> : null}
        <Svg>
          <Figure x={260} y={1330} h={520} ink={PINK_D} shade={INK} pose={POSES.sad} num="10" />
          <Figure x={820} y={1330} h={520} ink={BLUE} shade={BLUE_D} pose={POSES.arms} face={-1} lift={b * 40} stripes num="10" />
          <Glow x={540} y={1280 - b * 200} r={34} t={t} />
          <Ball x={540} y={1280 - b * 200} r={34} spin={t * 300} />
        </Svg>
      </CamView>
      <Card t={t} a={CUE.ikuti - 0.1} y={820} title="IKUTI AUDIRA" sub="@AudiraSportFacts" size={84} bg={INK} fg={PAPER} shadow={YELLOW} align="center" />
    </>
  );
};
