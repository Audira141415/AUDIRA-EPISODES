// EP52 sets (CHRONICLE 2D). Twelve shots, every cut on the first VO word of the next beat:
//   H   archive desk: gold medal + stamp "DICURI?" that cracks (hook question on frame 0)
//   L   London 2012 lifting platform: red-white lifter, jerk, bar dropped, board "4 · INA · 206 KG"
//   LAB frozen sample rack "2012", one vial lifted, scanner, POSITIF DOPING
//   POD podium 2-1-3: grey silhouettes on 1 and 3 stamped DIDISKUALIFIKASI, lifter climbs to 2 (PERAK), plaque AUDIRA · ARSIP
//   CAL wall calendar 2016 -> 2020 -> 2022 + card KOMITE OLIMPIADE · NOV 2020
//   GBK dusk stadium plaza, silver medal handed over: 18 SEP 2022, 10 TAHUN
//   BJ  Beijing 2008 dot-matrix board, INA 4 -> 3, bronze medal drops to a second lifter
//   ARS archive drawer, clipping "EMAS DICURI?" struck through
//   BCN night badminton court, Barcelona 1992, two smashing silhouettes + name plates
//   GRID 40 medal discs, 10 gold pulse
//   PAY spinning silver medal before the sample rack: TERTAHAN, BUKAN DICURI
//   OUT folder closes, stamp "TERTAHAN 10 TAHUN" (loops to the hook)
// Facts only from research/SOURCE_REGISTER.md. No faces, no Olympic rings, no logos, no names/flags of disqualified athletes.
import React from "react";
import { Beam, C, Dust, Glow, Layer, Plane, Shot, Smoke, Stamp, TEX, TOTAL, Tag, Title, W, clamp, lerp, seg, Svg } from "./lib.tsx";
import { GIVE, HOLD_UP, LIFT, Person, Plaque, RACK, SMASH, STAND, mixBody } from "./kit.tsx";
import { Barbell, Calendar, Card, Clipping, Court, Desk, DotBoard, Folder, InkStamp, Medal, MedalGrid, Podium, PODIUM_H, Racket, ScanLine, Shuttle, Stadium, Vials } from "./props.tsx";

// ---------------------------------------------------------------- cuts (seconds, from the locked VO)
export const CUT = {
  H: 0,
  L: W("jawab", "london"),
  LAB: W("jawab", "empat"),
  POD: W("kembang", "ini"),
  CAL: W("kembang", "komite"),
  GBK: W("kembang", "upacaranya"),
  BJ: W("kembang", "dan"),
  ARS: W("jelas", "lalu"),
  BCN: W("jelas", "emas", 1),
  GRID: W("jelas", "sampai"),
  PAY: W("payoff", "jadi"),
  OUT: W("outro", "kalau"),
  END: TOTAL,
};
type FC = React.FC<{ t: number }>;
export type ShotDef = { id: keyof typeof CUT; a: number; b: number; Pic: FC; Hud: FC };

const pool = (x: number, y: number, rx: number, ry: number, mid = "#777", edge = "#141414") =>
  `radial-gradient(ellipse ${rx}px ${ry}px at ${x + 500}px ${y + 400}px, #fff, ${mid} 45%, ${edge} 100%)`;
const FloorFade: React.FC<{ from?: number; o?: number }> = ({ from = 1380, o = 0.85 }) => (
  <div style={{ position: "absolute", left: -200, right: -200, top: from, height: 1920 - from + 400, background: `linear-gradient(180deg, transparent, rgba(5,6,8,${o}) 40%)` }} />
);
const Sky: React.FC<{ g: string }> = ({ g }) => <div style={{ position: "absolute", left: -500, top: -400, width: 2080, height: 2720, background: g }} />;

// ================================================================= H · HOOK (archive desk)
const HPic: React.FC<{ t: number }> = ({ t }) => {
  const hit = W("hook", "dicuri") + 0.05, crack = W("hook", "tidak") + 0.1;
  return (
    <>
      <Layer d={0.12} blur={6}><Plane tex={TEX.plaster} tint="#3a3026" size={1000} light={pool(260, 200, 900, 700, "#6a5a48", "#0e0b08")} /></Layer>
      <Layer d={0.2}><Glow x={240} y={160} r={520} o={0.45} color="#ffd9a0" /></Layer>
      <Layer d={0.45}><Desk y={760} lx={420} ly={160} /></Layer>
      <Layer d={0.55}>
        <Clipping x={640} y={900} w={420} deg={9} kicker="ARSIP OLAHRAGA" head="HASIL RESMI" size={64} lines={5} />
        <Folder x={110} y={860} w={820} h={470} deg={-3} />
      </Layer>
      <Layer d={0.7}>
        <Medal id="h" x={520} y={1080} r={150} metal="gold" spin={0.25 + Math.sin(t * 0.6) * 0.2} shine={0.3 + 0.2 * Math.sin(t)} glow={0.55} />
        <InkStamp x={540} y={1110} text="DICURI?" k={clamp((t - hit) / 0.18)} crack={seg(t, crack, crack + 0.5)} size={150} deg={-9} />
      </Layer>
      <Beam x={200} y={-120} len={1700} w0={90} w1={900} deg={-16} o={0.34} color="#ffdca8" />
      <Layer d={0.9}><Dust t={t} seed="h" o={0.5} /></Layer>
      <Layer d={1.3} blur={9}><Clipping x={-120} y={1420} w={520} deg={-14} head="1992" size={90} lines={2} /></Layer>
      <FloorFade from={1420} o={0.7} />
    </>
  );
};
const H: FC = ({ t }) => {
  const hit = W("hook", "dicuri") + 0.05;
  return (
    <Shot t={t} a={CUT.H} b={CUT.L} from={{ x: -20, y: 80, z: 1.0 }} to={{ x: 10, y: 40, z: 1.22 }} shakeAt={hit}>
      <HPic t={t} />
    </Shot>
  );
};
const HHud: FC = ({ t }) => (
  <>
    <Title t={t} a={-1} b={W("hook", "tapi")} kicker="MEDALI OLIMPIADE" text="EMAS INDONESIA DICURI?" size={150} y={250} />
    <Title t={t} a={W("hook", "tapi")} b={CUT.L} kicker="FAKTANYA" text="TERTAHAN 10 TAHUN" size={140} y={250} color={C.gold} />
  </>
);

// ================================================================= L · LONDON 2012
const L: FC = ({ t }) => {
  const a = CUT.L, b = CUT.LAB;
  const up = seg(t, W("jawab", "mengangkat"), W("jawab", "mengangkat") + 0.5);
  const drop = seg(t, W("jawab", "urutan"), W("jawab", "urutan") + 0.45);
  const walk = seg(t, W("jawab", "pulang"), b + 0.4);
  const s = 0.68, fx = lerp(540, 860, walk), fy = 1270;
  const body = drop > 0 ? mixBody(LIFT, STAND, drop) : mixBody(RACK, LIFT, up);
  const handY = fy + body.handR[1] * s;
  const barY = drop > 0 ? lerp(handY, fy - 150 * s, Math.pow(drop, 2)) : handY;
  const barX = drop > 0 ? 540 : fx;
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: 120, z: 1.12 }} to={{ x: 30, y: -40, z: 1.0 }} shakeAt={W("jawab", "urutan") + 0.4}>
      <Layer d={0.1}><Sky g="radial-gradient(ellipse 900px 1100px at 540px 500px, #3a2a3e, #150f19 60%, #07060a)" /></Layer>
      <Layer d={0.25} blur={6}><Plane tex={TEX.crowd} y={300} h={900} tint="#2a2230" size={900} light={pool(540, 500, 900, 500, "#5a4a60", "#08070a")} k={0.9} /></Layer>
      <Beam x={540} y={-200} len={1600} w0={120} w1={760} o={0.42} color="#fff1d6" />
      <Beam x={120} y={-160} len={1500} w0={60} w1={500} deg={-22} o={0.2} color="#ffd0e0" />
      <Layer d={0.5}>
        <div style={{ position: "absolute", left: 90, top: 1150, width: 900, height: 160, background: "linear-gradient(180deg, #b48a58, #5b3e22)", boxShadow: "0 30px 60px #000, inset 0 10px 0 rgba(255,255,255,0.2)" }}>
          <div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.wood})`, backgroundSize: "600px auto", mixBlendMode: "overlay" }} />
        </div>
      </Layer>
      <Layer d={0.62}>
        <Svg><Person x={fx} y={fy} s={s} body={body} ina tone="#0c0b0e" rim={1} /></Svg>
        <Barbell x={barX} y={barY} s={s} />
      </Layer>
      <Layer d={0.6}>{t >= W("jawab", "urutan") - 0.1 && (
        <div style={{ opacity: seg(t, W("jawab", "urutan") - 0.1, W("jawab", "urutan") + 0.2) }}>
          <DotBoard x={130} y={380} w={820} title="LONDON 2012 · HASIL" rows={[["1", "· · · · ·", ""], ["2", "· · · · ·", ""], ["3", "· · · · ·", ""], ["4", "INA", "206 KG"]]} hi={3} hiK={seg(t, W("jawab", "urutan"), W("jawab", "urutan") + 0.3)} size={60} />
        </div>
      )}</Layer>
      <Layer d={0.9}><Dust t={t} seed="l" o={0.45} /></Layer>
      <Layer d={1.3} blur={10}><Barbell x={1000} y={1640} s={1.4} deg={-6} /></Layer>
      <FloorFade from={1330} />
    </Shot>
  );
};
const LHud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.L} b={W("jawab", "citra")} kicker="ANGKAT BESI PUTRI" text="LONDON 2012" y={280} />
    <Tag t={t} a={W("jawab", "citra")} b={W("jawab", "urutan") - 0.1} y={290} size={58} text="CITRA FEBRIANTI · INDONESIA" />
    <Tag t={t} a={W("jawab", "total")} b={W("jawab", "urutan") - 0.1} y={390} size={84} text="TOTAL 206 KG" />
    <Tag t={t} a={W("jawab", "pulang")} b={CUT.LAB} y={270} size={56} text="URUTAN 4 · TANPA MEDALI" />
  </>
);

// ================================================================= LAB · re-test 2016
const LAB: FC = ({ t }) => {
  const a = CUT.LAB, b = CUT.POD;
  const liftK = seg(t, W("jawab", "sampel"), W("jawab", "sampel") + 0.7);
  const scan = lin(t, W("jawab", "diuji"), W("jawab", "peraih"));
  const hot = seg(t, W("jawab", "positif"), W("jawab", "positif") + 0.25);
  return (
    <Shot t={t} a={a} b={b} from={{ x: -80, y: 0, z: 1.04 }} to={{ x: 90, y: -30, z: 1.16 }}>
      <Layer d={0.1}><Plane tex={TEX.brushed} tint="#16283a" size={900} light={pool(540, 700, 1000, 900, "#3d6a88", "#04080d")} /></Layer>
      <Layer d={0.2}>{Array.from({ length: 6 }, (_, i) => <div key={i} style={{ position: "absolute", left: -200 + i * 260, top: -300, width: 14, height: 2600, background: "linear-gradient(90deg, #0b1620, #4b6f88, #0b1620)", opacity: 0.6 }} />)}</Layer>
      <Layer d={0.3}><Glow x={540} y={420} r={700} o={0.35} color="#9fe3ff" /></Layer>
      <Layer d={0.55}><Vials t={t} x={150} y={640} lift={3} liftK={liftK} hot={hot} /></Layer>
      <Layer d={0.6}>{scan > 0 && scan < 1 && <ScanLine x={60} y={lerp(560, 1220, scan)} w={960} />}</Layer>
      <Layer d={0.8}><Smoke t={t} x={-300} y={1000} w={1500} o={0.22} v={24} /></Layer>
      <Layer d={1.0}><Dust t={t} seed="lab" o={0.35} n={30} /></Layer>
      <Layer d={1.35} blur={12}><div style={{ position: "absolute", left: -140, top: 1380, width: 1400, height: 60, background: "linear-gradient(180deg, #8fb4c9, #1d2d38)" }} /></Layer>
      <FloorFade from={1340} />
    </Shot>
  );
};
const lin = (t: number, a: number, b: number) => clamp((t - a) / (b - a));
const LABHud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.LAB} b={W("jawab", "peraih")} kicker="SAMPEL LONDON 2012" text="UJI ULANG 2016" y={260} size={124} />
    <Tag t={t} a={W("jawab", "peraih")} b={CUT.POD} y={270} size={58} text="PERAIH EMAS & PERUNGGU" />
    <Stamp t={t} a={W("jawab", "positif")} b={CUT.POD} y={370} text="POSITIF DOPING" size={96} />
  </>
);

// ================================================================= POD · podium rearranged
const POD: FC = ({ t }) => {
  const a = CUT.POD, b = CUT.CAL;
  const dq = W("kembang", "dicabut"), climb = W("kembang", "naik");
  const gone = seg(t, dq + 0.6, dq + 1.4);
  const up = seg(t, climb, climb + 0.8);
  const base = 1240, px = 90, bw = 300;
  const g = (cx: number, top: number, body = STAND) => <Person x={cx} y={top} s={0.48} body={body} tone="#2a2d33" rimColor="#8c939c" rim={0.7} />;
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: -60, z: 1.18 }} to={{ x: 0, y: 40, z: 1.0 }}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#3b342d" size={1000} light={pool(540, 420, 900, 800, "#8a7a64", "#0e0c0a")} /></Layer>
      <Layer d={0.2}>{Array.from({ length: 5 }, (_, i) => <Clipping key={i} x={-60 + i * 240} y={180 + (i % 2) * 120} w={230} deg={-6 + i * 3} head={["1992", "2008", "2012", "2016", "2022"][i]} size={60} lines={3} />)}<div style={{ position: "absolute", inset: -400, background: "rgba(14,11,8,0.72)" }} /></Layer>
      <Beam x={540} y={-160} len={1500} w0={100} w1={820} o={0.32} color="#ffe2b0" />
      <Layer d={0.55}>
        <Podium x={px} y={base} w={bw * 3} />
        <Plaque x={160} y={1150} w={760} h={96} text="AUDIRA · ARSIP HASIL" size={54} glow={0.6} />
      </Layer>
      <Layer d={0.55}>
        <Svg>
          <g opacity={1 - gone}>{g(px + bw * 1.5, base - PODIUM_H[1])}{g(px + bw * 2.5, base - PODIUM_H[3])}</g>
          <Person x={lerp(px + bw * 0.5 - 40, px + bw * 0.5, up)} y={lerp(base + 20, base - PODIUM_H[2], up)} s={0.5} body={up > 0.95 ? HOLD_UP : STAND} ina tone="#0c0b0e" rim={1} />
        </Svg>
        <InkStamp x={px + bw * 1.5} y={base - PODIUM_H[1] - 160} text="DICABUT" k={clamp((t - dq) / 0.16)} size={64} deg={-10} />
        <InkStamp x={px + bw * 2.5} y={base - PODIUM_H[3] - 130} text="DICABUT" k={clamp((t - dq - 0.3) / 0.16)} size={64} deg={7} />
      </Layer>
      <Layer d={0.9}><Dust t={t} seed="pod" o={0.45} /></Layer>
      <Layer d={1.3} blur={10}><div style={{ position: "absolute", left: -200, top: 1500, width: 1500, height: 16, background: C.ina, boxShadow: "0 40px 0 #b8b0a0" }} /></Layer>
      <FloorFade from={1330} />
    </Shot>
  );
};
const PODHud: FC = ({ t }) => (
  <>
    <Title t={t} a={W("kembang", "tahun")} b={W("kembang", "perak") - 0.05} kicker="2 MEDALI DICABUT" text="2016" y={270} size={150} />
    <Title t={t} a={W("kembang", "perak") - 0.05} b={W("kembang", "tapi")} kicker="CITRA NAIK KE POSISI 2" text="PERAK" y={270} size={150} color={C.silver} />
    <Tag t={t} a={W("kembang", "tapi")} b={CUT.CAL} y={300} size={60} text="MEDALINYA BELUM DI TANGAN" />
  </>
);

// ================================================================= CAL · years pass
const CAL: FC = ({ t }) => {
  const a = CUT.CAL, b = CUT.GBK;
  const f1 = seg(t, a + 0.1, a + 0.8), f2 = seg(t, W("kembang", "puluh") + 0.25, b - 0.05);
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: 30, z: 1.0 }} to={{ x: 0, y: -10, z: 1.14 }}>
      <Layer d={0.1}><Plane tex={TEX.plaster} tint="#4a4035" size={900} light={pool(540, 600, 800, 900, "#8a7a64", "#120e0a")} /></Layer>
      <Beam x={900} y={-140} len={1600} w0={80} w1={700} deg={14} o={0.3} color="#ffe2b0" />
      <Layer d={0.5}>
        {f1 < 1 ? <Calendar x={190} y={400} w={700} h={600} year="2016" next="2020" flip={f1} sub="DICABUT" nextSub="DIPUTUSKAN" />
          : <Calendar x={190} y={400} w={700} h={600} year="2020" next="2022" flip={f2} sub="DIPUTUSKAN" nextSub="UPACARA" />}
      </Layer>
      <Layer d={0.7}>{t >= W("kembang", "november") - 0.2 && <div style={{ transform: `translateY(${(1 - seg(t, W("kembang", "november") - 0.2, W("kembang", "november") + 0.25)) * 400}px)` }}><Card x={140} y={900} w={800} deg={-4} top="KOMITE OLIMPIADE" big="PUTUSKAN · NOV 2020" /></div>}</Layer>
      <Layer d={1.0}><Dust t={t} seed="cal" o={0.45} /></Layer>
      <FloorFade from={1340} />
    </Shot>
  );
};
const CALHud: FC = ({ t }) => <Tag t={t} a={CUT.CAL} b={CUT.GBK} y={250} size={56} text="KEPUTUSAN RESMI" />;

// ================================================================= GBK · ceremony 2022
const GBK: FC = ({ t }) => {
  const a = CUT.GBK, b = CUT.BJ;
  const hand = seg(t, W("kembang", "delapan"), W("kembang", "delapan") + 1.2);
  const lift = seg(t, W("kembang", "sepuluh"), W("kembang", "sepuluh") + 0.6);
  const rx = 640, ry = 1270, s = 0.66;
  const body = mixBody(STAND, HOLD_UP, lift);
  const gx = lerp(360, 470, hand);
  const mx = lift > 0 ? rx + body.handR[0] * s : lerp(gx + 250 * s, rx - 30, hand);
  const my = lift > 0 ? ry + body.handR[1] * s + 50 : ry - 560 * s + 60;
  return (
    <Shot t={t} a={a} b={b} from={{ x: -60, y: 40, z: 1.0 }} to={{ x: 40, y: -30, z: 1.2 }} shakeAt={W("kembang", "sepuluh")}>
      <Layer d={0.05}><Sky g="linear-gradient(180deg, #1c2340 0%, #5a3a5c 35%, #d0705a 62%, #f2b46a 78%, #3a2420 100%)" /></Layer>
      <Layer d={0.12}><Glow x={540} y={820} r={620} ry={260} o={0.7} color="#ffcf8a" /></Layer>
      <Layer d={0.25}><Stadium y={560} lit={0.9} /></Layer>
      <Beam x={540} y={300} len={1300} w0={60} w1={700} o={0.3} color="#ffd9a0" />
      <Layer d={0.45}><div style={{ position: "absolute", left: -500, top: 1100, width: 2080, height: 1200, background: "linear-gradient(180deg, #4a3028, #1a100c)" }}><div style={{ position: "absolute", inset: 0, backgroundImage: `url(${TEX.floor})`, backgroundSize: "700px auto", mixBlendMode: "overlay", opacity: 0.8 }} /></div></Layer>
      <Layer d={0.6}>
        <Svg>
          <Person x={gx} y={ry} s={s} body={GIVE} tone="#141218" rimColor="#ffd09a" rim={0.9} rimDir={[6, -5]} />
          <Person x={rx} y={ry} s={s} body={body} flip ina tone="#0c0b0e" rim={1} />
        </Svg>
        <Medal id="gbk" x={mx} y={my} r={46} metal="silver" spin={t * 1.5} shine={0.5 + 0.5 * Math.sin(t * 2)} glow={0.7} ribbon={false} />
      </Layer>
      <Layer d={0.9}><Dust t={t} seed="gbk" o={0.5} /></Layer>
      <Layer d={1.35} blur={10}>{Array.from({ length: 9 }, (_, i) => <div key={i} style={{ position: "absolute", left: -100 + i * 160, top: 1420, width: 18, height: 600, background: "#120c0a" }} />)}<div style={{ position: "absolute", left: -200, top: 1440, width: 1500, height: 16, background: "#120c0a" }} /></Layer>
      <FloorFade from={1340} o={0.75} />
    </Shot>
  );
};
const GBKHud: FC = ({ t }) => (
  <>
    <Title t={t} a={W("kembang", "delapan")} b={W("kembang", "sepuluh")} kicker="GELORA BUNG KARNO · JAKARTA" text="18 SEP 2022" y={260} size={140} />
    <Title t={t} a={W("kembang", "sepuluh")} b={CUT.BJ} kicker="SETELAH LOMBA" text="10 TAHUN" y={260} size={190} color={C.gold} />
  </>
);

// ================================================================= BJ · Beijing 2008
const BJ: FC = ({ t }) => {
  const a = CUT.BJ, b = CUT.ARS;
  const sw = W("kembang", "uji");
  const fl = seg(t, sw, sw + 0.4);
  const drop = seg(t, W("kembang", "perunggu"), W("kembang", "perunggu") + 0.5);
  const rows: [string, string, string][] = fl < 0.5
    ? [["1", "· · · · ·", ""], ["2", "· · · · ·", ""], ["3", "· · · · ·", ""], ["4", "INA", ""]]
    : [["1", "· · · · ·", ""], ["2", "· · · · ·", ""], ["3", "INA", "PERUNGGU"], ["4", "· · · · ·", ""]];
  const fx = 820, fy = 1270, s = 0.6;
  const body = drop > 0.9 ? HOLD_UP : STAND;
  return (
    <Shot t={t} a={a} b={b} from={{ x: -70, y: 0, z: 1.06 }} to={{ x: 60, y: -20, z: 1.14 }}>
      <Layer d={0.08}><Sky g="radial-gradient(ellipse 1000px 1200px at 300px 500px, #5a1a1e, #2a0a0e 55%, #0a0304)" /></Layer>
      <Layer d={0.2} blur={5}><Plane tex={TEX.crowd} y={700} h={700} tint="#3a1418" size={900} light={pool(300, 400, 900, 500, "#6a3036", "#0a0304")} k={0.7} /></Layer>
      <Beam x={820} y={-160} len={1600} w0={80} w1={520} deg={6} o={0.35} color="#ffd8b0" />
      <Layer d={0.5}><DotBoard x={110} y={300} w={780} title="BEIJING 2008 · HASIL" rows={rows} hi={fl < 0.5 ? 3 : 2} hiK={fl < 0.5 ? 1 : seg(t, sw + 0.2, sw + 0.5)} size={66} /></Layer>
      <Layer d={0.62}>
        <div style={{ position: "absolute", left: 640, top: 1240, width: 400, height: 60, background: "linear-gradient(180deg, #8a6a48, #3a2414)", boxShadow: "0 20px 40px #000" }} />
        <Svg><Person x={fx} y={fy} s={s} body={body} flip ina tone="#0c0b0e" rim={1} /></Svg>
        {drop > 0 && <Medal id="bj" x={drop > 0.9 ? fx - 100 * s + 0 : fx - 40} y={drop > 0.9 ? fy - 900 * s + 40 : lerp(-200, fy - 560 * s, drop)} r={44} metal="bronze" spin={t * 2} glow={0.6} ribbon={false} />}
      </Layer>
      <Layer d={0.9}><Dust t={t} seed="bj" o={0.4} /></Layer>
      <Layer d={1.3} blur={10}><Clipping x={-160} y={1400} w={560} deg={-12} head="2008" size={100} lines={2} /></Layer>
      <FloorFade from={1330} />
    </Shot>
  );
};
const BJHud: FC = ({ t }) => (
  <>
    <Tag t={t} a={W("kembang", "lisa")} b={CUT.ARS} x={60} align="left" y={880} size={54} text="LISA RUMBEWAS" />
    <Tag t={t} a={W("kembang", "uji")} b={CUT.ARS} x={60} align="left" y={970} size={54} text="UJI ULANG 2016" />
    <Tag t={t} a={W("kembang", "perunggu")} b={CUT.ARS} x={60} align="left" y={1060} size={64} text="4 → PERUNGGU" />
  </>
);

// ================================================================= ARS · the "stolen gold" clipping
const ARS: FC = ({ t }) => {
  const a = CUT.ARS, b = CUT.BCN;
  const strike = seg(t, W("jelas", "tidak"), W("jelas", "tidak") + 0.7);
  return (
    <Shot t={t} a={a} b={b} from={{ x: 40, y: -40, z: 1.24 }} to={{ x: -20, y: 30, z: 1.02 }}>
      <Layer d={0.1}><Plane tex={TEX.wood} tint="#2f2218" size={900} light={pool(540, 500, 800, 900, "#6a5038", "#0b0806")} /></Layer>
      <Layer d={0.25}>{Array.from({ length: 4 }, (_, i) => <div key={i} style={{ position: "absolute", left: -40, top: 160 + i * 340, width: 1160, height: 300, background: "linear-gradient(180deg, #5c4a38, #2a2018)", border: "8px solid #1a130d", boxShadow: "inset 0 0 40px #000" }}><div style={{ position: "absolute", left: 480, top: 120, width: 120, height: 40, borderRadius: 8, background: "linear-gradient(180deg, #e8d7b0, #8a7450)" }} /></div>)}<div style={{ position: "absolute", inset: -300, background: "rgba(10,7,5,0.5)" }} /></Layer>
      <Beam x={300} y={-160} len={1700} w0={90} w1={900} deg={-12} o={0.36} color="#ffe0b0" />
      <Layer d={0.5}><Clipping x={620} y={560} w={420} deg={8} kicker="HASIL RESMI" head="ARSIP OLIMPIADE" size={58} lines={6} /></Layer>
      <Layer d={0.62}><Clipping x={110} y={460} w={640} deg={-5} kicker="KABAR VIRAL" head="EMAS DICURI?" size={118} lines={7} strike={strike} /></Layer>
      <Layer d={0.7}><InkStamp x={430} y={1060} text="TIDAK TERCATAT" k={clamp((t - W("jelas", "catatannya")) / 0.16)} size={64} deg={-6} /></Layer>
      <Layer d={0.95}><Dust t={t} seed="ars" o={0.45} /></Layer>
      <FloorFade from={1340} />
    </Shot>
  );
};
const ARSHud: FC = ({ t }) => <Tag t={t} a={W("jelas", "tidak")} b={CUT.BCN} y={270} size={58} text="TIDAK ADA DI ARSIP OLIMPIADE" />;

// ================================================================= BCN · Barcelona 1992
const BCN: FC = ({ t }) => {
  const a = CUT.BCN, b = CUT.GRID;
  const k = lin(t, a, a + 1.6);
  const sx = lerp(1180, 380, k), sy = lerp(520, 1000, k) - Math.sin(k * Math.PI) * 220;
  const hit = seg(t, a + 1.4, a + 1.7);
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: -80, z: 1.02 }} to={{ x: 0, y: 60, z: 1.16 }}>
      <Layer d={0.06}><Sky g="radial-gradient(ellipse 900px 900px at 540px 300px, #26354a, #0c1220 60%, #04060a)" /></Layer>
      <Layer d={0.15}>{[220, 860].map((x) => <React.Fragment key={x}><Glow x={x} y={180} r={260} o={0.75} color="#f6f2e4" /><Glow x={x} y={180} r={80} o={0.95} color="#ffffff" /></React.Fragment>)}</Layer>
      <Beam x={220} y={150} len={1500} w0={60} w1={620} deg={-8} o={0.26} color="#eef3ff" />
      <Beam x={860} y={150} len={1500} w0={60} w1={620} deg={8} o={0.26} color="#eef3ff" />
      <Layer d={0.4}><Court y={760} netY={720} /></Layer>
      <Layer d={0.6}>
        <Svg>
          <Person x={330} y={1270} s={0.6} body={mixBody(STAND, SMASH, hit)} ina tone="#0c0b0e" rim={1} />
          <Person x={760} y={1250} s={0.58} body={HOLD_UP} flip ina tone="#0c0b0e" rim={1} />
        </Svg>
        <Racket x={330 + 60 * 0.6} y={1270 - 900 * 0.6} deg={lerp(-60, 30, hit)} s={0.6} />
        <Racket x={760 - 110 * 0.58} y={1250 - 920 * 0.58} deg={-10} s={0.58} />
        <Shuttle x={sx} y={sy} s={0.9} deg={lerp(-120, -60, k)} trail={1 - k * 0.5} />
      </Layer>
      <Layer d={0.9}><Dust t={t} seed="bcn" o={0.35} n={30} /></Layer>
      <FloorFade from={1340} />
    </Shot>
  );
};
const BCNHud: FC = ({ t }) => (
  <>
    <Title t={t} a={CUT.BCN} b={W("jelas", "lewat")} kicker="EMAS PERTAMA INDONESIA" text="BARCELONA 1992" y={260} size={128} color={C.gold} />
    <Tag t={t} a={W("jelas", "susi")} b={CUT.GRID} x={40} align="left" y={300} size={56} text="SUSI SUSANTI" />
    <Tag t={t} a={W("jelas", "alan")} b={CUT.GRID} x={40} align="left" y={390} size={56} text="ALAN BUDIKUSUMA" />
  </>
);

// ================================================================= GRID · 40 medals
const GRID: FC = ({ t }) => {
  const a = CUT.GRID, b = CUT.PAY;
  const n = Math.floor(lerp(0, 40.99, lin(t, W("jelas", "indonesia"), W("jelas", "medali"))));
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: -60, z: 1.12 }} to={{ x: 0, y: 40, z: 1.0 }}>
      <Layer d={0.05}><Sky g="linear-gradient(180deg, #0f1424 0%, #2a2140 45%, #6a3a3a 85%, #2a1414 100%)" /></Layer>
      <Layer d={0.15}><Glow x={540} y={900} r={700} o={0.4} color="#ffcf8a" /></Layer>
      <Beam x={540} y={-120} len={1600} w0={100} w1={900} o={0.22} color="#ffe2b0" />
      <Layer d={0.5}><MedalGrid x={330} y={560} n={n} gold={10} cell={104} t={t} /></Layer>
      <Layer d={0.9}><Dust t={t} seed="grid" o={0.4} /></Layer>
      <Layer d={1.3} blur={9}><Folder x={-120} y={1420} w={700} h={400} deg={-8} /></Layer>
      <FloorFade from={1360} o={0.7} />
    </Shot>
  );
};
const GRIDHud: FC = ({ t }) => {
  const n = Math.floor(lerp(0, 40.99, lin(t, W("jelas", "indonesia"), W("jelas", "medali"))));
  const gold = W("jelas", "sepuluh");
  return (
    <>
      <Title t={t} a={CUT.GRID} b={gold} kicker="SAMPAI PARIS 2024" text={`${Math.min(40, n)} MEDALI`} y={250} size={140} />
      <Title t={t} a={gold} b={CUT.PAY} kicker="40 MEDALI, DI ANTARANYA" text="10 EMAS" y={250} size={170} color={C.gold} />
    </>
  );
};

// ================================================================= PAY · held, not stolen
const PayPic: React.FC<{ t: number }> = ({ t }) => {
  const imp = W("payoff", "mengembalikannya");
  const flash = t > imp ? Math.exp(-(t - imp) * 3) : 0;
  return (
    <>
      <Layer d={0.08}><Plane tex={TEX.brushed} tint="#14202c" size={900} light={pool(540, 700, 900, 900, "#3a5a74", "#05080c")} /></Layer>
      <Layer d={0.2} blur={4}><Vials t={t} x={150} y={300} rows={3} lift={-1} /></Layer>
      <Layer d={0.25}><div style={{ position: "absolute", inset: -400, background: "rgba(5,8,12,0.55)" }} /></Layer>
      <Layer d={0.3} blur={2}><Calendar x={30} y={560} w={260} h={230} year="2012" sub="LOMBA" /><Calendar x={790} y={560} w={260} h={230} year="2022" sub="DITERIMA" /></Layer>
      <Layer d={0.4}><Glow x={540} y={700} r={560} o={0.5 + flash * 0.4} color="#ffd98a" /></Layer>
      <Beam x={540} y={-160} len={1500} w0={90} w1={760} o={0.3 + flash * 0.3} color="#fff0cc" />
      <Layer d={0.6}><Medal id="pay" x={540} y={720} r={150} metal="silver" spin={t * 0.9} shine={0.5 + 0.5 * Math.sin(t * 1.3)} glow={0.6 + flash * 0.4} /></Layer>
      <Layer d={1.0}><Dust t={t} seed="pay" o={0.5} /></Layer>
      <FloorFade from={1360} o={0.7} />
    </>
  );
};
const PAY: FC = ({ t }) => (
  <Shot t={t} a={CUT.PAY} b={CUT.OUT} from={{ x: -30, y: 30, z: 1.0 }} to={{ x: 30, y: -20, z: 1.22 }} shakeAt={W("payoff", "mengembalikannya")}>
    <PayPic t={t} />
  </Shot>
);
const PAYHud: FC = ({ t }) => (
  <>
    <Tag t={t} a={CUT.PAY} b={W("payoff", "tertahan")} y={280} size={58} text="BUKAN DICURI WASIT" />
    <Title t={t} a={W("payoff", "tertahan")} b={CUT.OUT} kicker="OLEH DOPING LAWAN" text="TERTAHAN, BUKAN DICURI" y={980} size={104} color={C.gold} />
  </>
);

// ================================================================= OUT · folder closes
const OUT: FC = ({ t }) => {
  const a = CUT.OUT, b = CUT.END;
  const st = W("outro", "ceritakan");
  return (
    <Shot t={t} a={a} b={b} from={{ x: 0, y: 40, z: 1.2 }} to={{ x: 0, y: -40, z: 1.0 }}>
      <Layer d={0.12} blur={6}><Plane tex={TEX.plaster} tint="#3a3026" size={1000} light={pool(260, 200, 900, 700, "#6a5a48", "#0e0b08")} /></Layer>
      <Layer d={0.45}><Desk y={760} lx={420} ly={160} /></Layer>
      <Layer d={0.55}><Folder x={110} y={860} w={820} h={470} deg={-3} open={0} /></Layer>
      <Layer d={0.65}>
        <InkStamp x={520} y={1000} text="DICURI?" k={1} crack={1} size={120} deg={-9} o={1 - seg(t, st, st + 0.3)} />
        <InkStamp x={520} y={1070} text="TERTAHAN 10 TAHUN" k={clamp((t - st) / 0.18)} size={84} deg={-6} />
      </Layer>
      <Beam x={200} y={-120} len={1700} w0={90} w1={900} deg={-16} o={0.3} color="#ffdca8" />
      <Layer d={0.9}><Dust t={t} seed="out" o={0.45} /></Layer>
      <FloorFade from={1420} o={0.7} />
    </Shot>
  );
};
const OUTHud: FC = ({ t }) => <Tag t={t} a={W("outro", "dicuri")} b={TOTAL - 3.8} y={300} size={56} text="CERITAKAN KISAH 10 TAHUN INI" />;

const list: [keyof typeof CUT, FC, FC][] = [
  ["H", H, HHud], ["L", L, LHud], ["LAB", LAB, LABHud], ["POD", POD, PODHud], ["CAL", CAL, CALHud], ["GBK", GBK, GBKHud],
  ["BJ", BJ, BJHud], ["ARS", ARS, ARSHud], ["BCN", BCN, BCNHud], ["GRID", GRID, GRIDHud], ["PAY", PAY, PAYHud], ["OUT", OUT, OUTHud],
];
const ids = Object.keys(CUT) as (keyof typeof CUT)[];
export const SHOTS: ShotDef[] = list.map(([id, Pic, Hud]) => ({ id, a: CUT[id], b: CUT[ids[ids.indexOf(id) + 1]], Pic, Hud }));
export { HPic };
