// EP49 film "Statistik Mbappé yang Membuat Para Legenda Terdiam" (PIXELSTORY). A 16-bit football game told in ten
// sets, every cut on a VO word (timing.ts, locked VO 2026-11-27):
//   A   HOOK      cover stadium (navy/red crowd), giant scoreboard "22 GOL PIALA DUNIA", striker on the spot
//   B1  PERINGKAT arcade screen in the stadium: TOP SKOR PIALA DUNIA, MBAPPÉ climbs over MESSI to rank 1
//   B2  FINAL     night goal from behind the spot: four balls hit the net, counter 1→4, stamp REKOR
//   C1  SEPATU    gala stage: two golden boots land on the podium, 2022 then 2026, stamp PERTAMA 2×
//   C2  REMAJA    afternoon pitch: a teenager in red/white scores again and again, UCL counter 0→10, TERMUDA
//   C3  MADRID    white stadium, late afternoon: the scoreboard counts 100 goals, then the Pichichi trophy
//   D1  KALENDER  room at night: wall calendar 2025 fills month by month, the TV shows 59 = 59
//   D2  EROPA     tactics table under a lamp: pixel map of western Europe, pins Madrid / Paris, France lights up
//   E   PAYOFF    stadium arcade "PAPAN REKOR": five rows light up, the legends' row slides down
//   F   OUTRO     cover stadium from a lower angle, crane up to the "22" (loops into the hook); then AudiraOutro
// Facts on screen only from research/SOURCE_REGISTER.md. Players are generic sprites: no faces, no crests, no numbers.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, rgba } from "../../kits/pixelstory/core/palette.ts";
import { hash } from "../../kits/pixelstory/core/noise.ts";
import { ease } from "../../kits/pixelstory/core/motion.ts";
import { CinematicCamera, Layer, SCREEN, type CameraState } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { cameraAt, drift } from "../../kits/pixelstory/camera/path.ts";
import { AlbedoView, PX, SpriteView } from "../../kits/pixelstory/pixel/views.tsx";
import type { Albedo } from "../../kits/pixelstory/environment/albedo.ts";
import type { Palette, Sprite } from "../../kits/pixelstory/pixel/sprite.ts";
import { Exposure, Glow, Grade, Grain, LightShaft, Vignette } from "../../kits/pixelstory/lighting/overlays.tsx";
import { spriteGainAt, spriteLightsAt } from "../../kits/pixelstory/lighting/spriteLight.ts";
import { FONT, useFonts } from "../../kits/pixelstory/typography/fonts.ts";
import { COVER_CAM, CoverText, StadiumShot, type LitLight } from "./StadiumShot.tsx";
import { ballFill, finishPlayer, goldBootFill, keeperDiveFill, playerFill, TEAM, trophyFill, type Pose } from "./sprites.ts";
import { CAFE, GOAL, PITCH, ROOM, STAGE, cafe, goal, pitch, room, stage } from "./sets.ts";
import { Captions, Chip, GREEN, NameCard, Pop, RED, Stamp, Wipe } from "./hud.tsx";
import { CUT, T, clamp, lerp, sceneAt, seg, win } from "./timing.ts";

// ---------------------------------------------------------------- caches (built once per tab)
const once = <X,>(make: () => X) => {
  let v: X | undefined;
  return () => (v ??= make());
};
const ROOM_SET = once(room);
const PITCH_SET = once(pitch);
const CAFE_SET = once(cafe);
const GOAL_SET = once(() => goal(49));
const STAGE_SET = once(stage);
const SPR = once(() => ({
  run0: finishPlayer(playerFill("run0")),
  run1: finishPlayer(playerFill("run1")),
  stand: finishPlayer(playerFill("stand")),
  kick: finishPlayer(playerFill("kick")),
  ball: finishPlayer(ballFill()),
  dive: finishPlayer(keeperDiveFill()),
  boot: goldBootFill(),
  trophy: trophyFill(),
}));
const NAVY = "#3D63D6";

// ---------------------------------------------------------------- helpers
type Key = { t: number; e?: (k: number) => number } & Partial<CameraState>;
const camAt = (t: number, ks: Key[], seed = 1, base: CameraState = { ...COVER_CAM, aperture: 6 }): CameraState => {
  const c = cameraAt(t * 60, ks.map((k) => ({ ...k, f: k.t * 60 })), base);
  const d = drift(t * 60, seed);
  return { ...c, x: c.x + d.x, y: c.y + d.y, roll: c.roll + d.roll };
};
/** Short decaying shake after `at` (deterministic); applied to sets only, never to HUD or captions. */
const shake = (t: number, at: number, amp = 18, dur = 0.14) => {
  const k = t - at;
  if (k < 0 || k > dur) return { x: 0, y: 0 };
  const i = Math.floor((k * 60) / 2);
  const fall = 1 - k / dur;
  return { x: (hash(i * 3 + Math.floor(at * 10)) - 0.5) * 2 * amp * fall, y: (hash(i * 5 + 1) - 0.5) * 2 * amp * fall };
};
const shakeAll = (t: number, ats: number[], amp = 16) =>
  ats.reduce(
    (a, at) => {
      const s = shake(t, at, amp);
      return { x: a.x + s.x, y: a.y + s.y };
    },
    { x: 0, y: 0 },
  );
const runPose = (t: number, phase = 0): Pose => (Math.floor((t * 60) / 8 + phase) % 2 === 0 ? "run0" : "run1");
const pixLabel: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
const camX = (artX: number) => (artX - 67.5) * PX;
const bounce = (color = "#FFC27A", i = 0.3): LitLight => ({ kind: "point", x: 67, y: 206, r: 150, i, color });

/** Sprite lit by the scene's own lights only (a second cyan rim read as a glitch line in EP19). */
const Lit: React.FC<{ s: Sprite; pal: Palette; x: number; y: number; lights: LitLight[]; ambient: number; flip?: boolean; scale?: number }> = ({ s, pal, x, y, lights, ambient, flip, scale }) => (
  <SpriteView
    sprite={s}
    pal={pal}
    anchor={{ x: Math.floor(s.w / 2), y: s.h - 1 }}
    x={x}
    y={y}
    flip={flip}
    scale={scale}
    lights={spriteLightsAt(lights, x, y - 12, { rim: 1, core: 0.3, width: 1 })}
    gain={spriteGainAt(lights, x, y - 12, ambient)}
  />
);

type Set3 = { back: Albedo; mid: Albedo; near: Albedo };
/** Three-plane set: back (z 1500), mid (z 1000, children), near (z 620, lifted ambient so the bottom third never goes black). */
const SetView: React.FC<{ cam: CameraState; set: Set3; lights: LitLight[]; ambient: number; exposure?: number; back?: React.ReactNode; children?: React.ReactNode }> = ({
  cam, set, lights, ambient, exposure = 1.1, back, children,
}) => {
  const opts = { ambient, exposure, dither: 0.42 };
  return (
    <CinematicCamera cam={cam}>
      <Layer z={1500} maxBlur={5}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        {back}
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={lights} opts={opts} />
        {children}
      </Layer>
      <Layer z={620} maxBlur={12}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: Math.max(0.32, ambient), exposure: 1.05, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};

/** Big stat callout: number + label (+ optional sub line). */
const StatBlock: React.FC<{ value: string | number; label: string; sub?: string; color?: string; border?: string }> = ({ value, label, sub, color = C.gold, border = C.gold }) => (
  <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${border}`, padding: "14px 30px 16px", display: "flex", flexDirection: "column", alignItems: "center", maxWidth: 940 }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 20 }}>
      <div style={{ fontFamily: FONT.display, fontSize: 124, color, lineHeight: 0.88 }}>{value}</div>
      <div style={{ ...pixLabel, fontSize: 44, fontWeight: 700, color: C.ivory, whiteSpace: "normal", maxWidth: 560, lineHeight: 1.15 }}>{label}</div>
    </div>
    {sub ? <div style={{ ...pixLabel, fontSize: 40, color: C.ivoryDim, marginTop: 12 }}>{sub}</div> : null}
  </div>
);
const count = (t: number, a: number, dur: number, to: number) => Math.round(to * seg(t, a, a + dur));

// ================================================================= A HOOK
const HookScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: 0.6, x: 0, y: 0, z: 0 }, { t: CUT.B1, x: 0, y: -90, z: 170, e: ease.cameraSoft }], 3, COVER_CAM);
  const blink = t > T.rekor && t < T.rekor + 0.5 && Math.floor((t - T.rekor) * 12) % 2 === 0 ? 1 : 0;
  return <StadiumShot cam={t < 0.6 ? COVER_CAM : cam} boost={1 + 0.15 * win(t, T.rekor, T.rekor + 0.6, 0.05, 0.4)} board={{ value: "22", label: "GOL PIALA DUNIA", flash: blink }} />;
};
const HookHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <CoverText o={t < T.rekor - 0.15 ? 1 : 1 - seg(t, T.rekor - 0.15, T.rekor + 0.05)} />
    <Pop t={t} a={T.rekor} b={CUT.B1} top={290}>
      <Chip text="REKOR SEPANJANG MASA" color={C.gold} border={C.gold} size={56} />
    </Pop>
  </>
);

// ================================================================= arcade screen (B1 ranking, E record board)
const Arcade: React.FC<{ t: number; title: string; children: React.ReactNode }> = ({ t, title, children }) => {
  const x = 10, y = 18, w = 115, h = 104;
  return (
    <>
      <Glow x={x + w / 2} y={y + h / 2} r={74} color="#7FA4FF" intensity={0.3} squash={0.9} />
      <div style={{ position: "absolute", left: x * PX, top: y * PX, width: w * PX, height: h * PX, background: "#0A0D1C", border: `16px solid #2B2A33`, boxShadow: `0 0 0 6px ${C.ink}, inset 0 0 0 4px ${rgba(NAVY, 0.7)}`, boxSizing: "border-box", padding: "26px 34px", overflow: "hidden" }}>
        <div style={{ ...pixLabel, fontSize: 44, fontWeight: 700, color: C.gold, textAlign: "center" }}>{title}</div>
        <div style={{ height: 4, background: rgba(C.gold, 0.5), margin: "18px 0 8px" }} />
        {children}
        <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, height: 80, top: ((t * 70) % 900) - 80, background: "rgba(200,220,255,0.05)" }} />
      </div>
    </>
  );
};

// ================================================================= B1 PERINGKAT
const RankRow: React.FC<{ rank: number; name: string; value?: string; hi: boolean; top: number; o?: number }> = ({ rank, name, value, hi, top, o = 1 }) => (
  <div style={{ position: "absolute", left: 34, right: 34, top, height: 150, display: "flex", alignItems: "center", justifyContent: "space-between", padding: "0 26px", border: `6px solid ${hi ? C.gold : rgba(C.ivory, 0.35)}`, background: hi ? rgba(C.gold, 0.16) : rgba(C.ivory, 0.04), opacity: o, boxSizing: "border-box" }}>
    <div style={{ display: "flex", alignItems: "baseline", gap: 22 }}>
      <div style={{ ...pixLabel, fontSize: 52, color: hi ? C.gold : C.ivoryDim }}>{`${rank}.`}</div>
      <div style={{ fontFamily: FONT.display, fontSize: 92, color: hi ? C.gold : C.ivory, lineHeight: 0.9 }}>{name}</div>
    </div>
    {value ? <div style={{ fontFamily: FONT.display, fontSize: 112, color: C.gold, lineHeight: 0.9 }}>{value}</div> : null}
  </div>
);
const RankScreen: React.FC<{ t: number }> = ({ t }) => {
  // before "menggeser": MESSI on top, MBAPPÉ below; then the rows swap (MBAPPÉ climbs, MESSI drops)
  const k = seg(t, T.menggeser, T.menggeser + 0.5);
  const rowA = 150, rowB = 330;
  const n22 = Math.round(lerp(18, 22, seg(t, T.kylian, T.kylian + 1.2)));
  return (
    <Arcade t={t} title="TOP SKOR PIALA DUNIA">
      <RankRow rank={k > 0.5 ? 2 : 1} name="MESSI" hi={false} top={lerp(rowA, rowB, k)} o={k > 0.5 ? 0.7 : 1} />
      <RankRow rank={k > 0.5 ? 1 : 2} name="MBAPPÉ" value={String(n22)} hi top={lerp(rowB, rowA, k)} />
      <div style={{ position: "absolute", left: 34, right: 34, top: 520, ...pixLabel, fontSize: 40, color: rgba(C.ivory, 0.75), textAlign: "center", whiteSpace: "normal", lineHeight: 1.3 }}>
        {t >= T.piala ? "SETELAH PIALA DUNIA 2026" : "GOL PIALA DUNIA"}
      </div>
      {t >= T.menggeser ? <div style={{ position: "absolute", right: 70, top: 360, fontFamily: FONT.display, fontSize: 90, color: GREEN, opacity: win(t, T.menggeser, T.menggeser + 1.4, 0.1, 0.4) }}>▲</div> : null}
    </Arcade>
  );
};
const RankScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.B1, x: 0, y: -330, z: -40 }, { t: T.menggeser, x: -10, y: -360, z: 90, e: ease.cameraSoft }, { t: CUT.B2, x: -20, y: -340, z: 170 }], 5, COVER_CAM);
  const sh = shake(t, T.menggeser + 0.45, 12);
  return <StadiumShot cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y }} hero={false} board={null} boost={0.95} mg={<RankScreen t={t} />} />;
};
const RankHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.kylian} b={T.menggeser - 0.05} top={1150}>
      <Chip text="KYLIAN MBAPPÉ · 27 TAHUN" color={C.ivory} border={NAVY} size={48} />
    </Pop>
    <Pop t={t} a={T.piala} b={CUT.B2} top={1150}>
      <Chip text="PER NOV 2026" color={C.gold} border={C.gold} size={44} />
    </Pop>
  </>
);

// ================================================================= B2 FINAL (four balls into the net)
const SHOTS = [
  { at: () => T.empat + 0.05, to: { x: 38, y: 122 }, dive: -1 },
  { at: () => T.empat + 0.5, to: { x: 96, y: 118 }, dive: 1 },
  { at: () => T.empat + 0.95, to: { x: 46, y: 150 }, dive: 1 },
  { at: () => T.empat + 1.4, to: { x: 88, y: 148 }, dive: -1 },
];
const FLY = 0.32;
const goalLights: LitLight[] = [
  { kind: "cone", x: 67, y: -50, r: 280, i: 1.5, angle: Math.PI / 2, spread: 0.55, color: "#FFE2B0" },
  { kind: "point", x: 67, y: 140, r: 70, i: 0.55, color: "#CFE0FF" },
  bounce("#FFE2B0", 0.34),
];
const FinalScene: React.FC<{ t: number }> = ({ t }) => {
  const set = GOAL_SET();
  const spr = SPR();
  const sh = shakeAll(t, SHOTS.map((s) => s.at() + FLY), 14);
  const cam = camAt(t, [{ t: CUT.B2, x: 0, y: 150, z: 40 }, { t: CUT.C1, x: 20, y: 120, z: 200, e: ease.cameraSoft }], 7);
  const curI = Math.max(0, SHOTS.map((s) => t >= s.at() - 0.3).lastIndexOf(true));
  const cur = SHOTS[curI];
  const kick = t >= cur.at() - 0.12 && t < cur.at() + 0.12;
  const diveK = seg(t, cur.at(), cur.at() + FLY);
  return (
    <SetView cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, aperture: 5 }} set={set} lights={goalLights} ambient={0.22} back={<div style={{ ...pixLabel, position: "absolute", left: 6 * PX, top: 26 * PX, fontSize: 40, fontWeight: 700, color: C.gold }}>FINAL · AUDIRA</div>}>
      <Glow x={67} y={140} r={40} color="#FFE2B0" intensity={0.25} squash={0.6} />
      {t >= SHOTS[0].at() ? (
        <Lit s={spr.dive} pal={TEAM.KEEP} x={67 + cur.dive * 22 * diveK} y={GOAL.BOT - 4 - Math.sin(diveK * Math.PI) * 8} lights={goalLights} ambient={0.25} flip={cur.dive < 0} scale={1.3 * PX} />
      ) : (
        <Lit s={spr.stand} pal={TEAM.KEEP} x={67} y={GOAL.BOT} lights={goalLights} ambient={0.25} scale={1.3 * PX} />
      )}
      {SHOTS.map((s, i) => {
        const a = s.at();
        if (t < a) return i === curI ? <Lit key={i} s={spr.ball} pal={TEAM.FRA} x={70} y={GOAL.SPOT.y - 2} lights={goalLights} ambient={0.3} scale={1.6 * PX} /> : null;
        const k = clamp((t - a) / FLY);
        const settle = seg(t, a + FLY, a + FLY + 0.35);
        const x = lerp(70, s.to.x, k);
        const y = k < 1 ? lerp(GOAL.SPOT.y - 2, s.to.y, k) - Math.sin(k * Math.PI) * 14 : lerp(s.to.y, GOAL.BOT - 8, settle);
        return <Lit key={i} s={spr.ball} pal={TEAM.FRA} x={x} y={y} lights={goalLights} ambient={0.3} scale={lerp(1.6, 1.0, k) * PX} />;
      })}
      {SHOTS.map((s, i) => (
        <Glow key={`g${i}`} x={s.to.x} y={s.to.y} r={16} color="#FFFFFF" intensity={0.5 * win(t, s.at() + FLY, s.at() + FLY + 0.3, 0.02, 0.25)} />
      ))}
      <Lit s={spr[kick ? "kick" : "stand"]} pal={TEAM.FRA} x={56} y={GOAL.SPOT.y + 4} lights={goalLights} ambient={0.3} scale={1.7 * PX} />
    </SetView>
  );
};
const FinalHud: React.FC<{ t: number }> = ({ t }) => {
  const n = SHOTS.filter((s) => t >= s.at() + FLY).length;
  return (
    <>
      <Pop t={t} a={T.empat} b={CUT.C1} top={260}>
        <StatBlock value={Math.max(1, n)} label="GOL DI LAGA FINAL" sub="PIALA DUNIA" />
      </Pop>
      <Stamp t={t} a={T.rekor2} text="REKOR" top={560} color={C.gold} rot={0} />
    </>
  );
};

// ================================================================= C1 SEPATU EMAS (gala stage)
const BOOTS = [
  { x: 55, at: () => T.sepatu, year: "2022" },
  { x: 80, at: () => T.kedua, year: "2026" },
];
const stageLights = (t: number): LitLight[] => [
  { kind: "cone", x: 67, y: -60, r: 240, i: 1.7, angle: Math.PI / 2, spread: 0.32, color: "#FFE9C4" },
  { kind: "point", x: 190, y: 110, r: 80, i: 0.5 + 0.4 * seg(t, T.kedua, T.kedua + 0.6), color: "#BFD0FF" },
  bounce("#FFB070", 0.32),
];
const SepatuScene: React.FC<{ t: number }> = ({ t }) => {
  const set = STAGE_SET();
  const spr = SPR();
  const lights = stageLights(t);
  const cam = camAt(t, [
    { t: CUT.C1, x: camX(50), y: -40, z: 40 },
    { t: T.sepatu + 0.3, x: camX(55), y: -60, z: 190, e: ease.cameraSoft },
    { t: T.kedua + 0.3, x: camX(80), y: -60, z: 200, e: ease.cameraSoft },
    { t: T.duaKali, x: camX(68), y: -70, z: 150, e: ease.cameraSoft },
    { t: CUT.C2, x: camX(68), y: -70, z: 190 },
  ], 13);
  const sh = shakeAll(t, [T.sepatu + 0.25, T.kedua + 0.25], 12);
  const P = STAGE.PODIUM;
  return (
    <SetView cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, aperture: 6 }} set={set} lights={lights} ambient={0.16} back={<div style={{ ...pixLabel, position: "absolute", left: 18 * PX, top: -28 * PX, fontSize: 42, fontWeight: 700, color: C.gold, textShadow: `0 0 14px ${rgba(C.amber, 0.6)}` }}>AUDIRA · SEPATU EMAS</div>}>
      <LightShaft id="sepatu" x={67} y={-60} angle={Math.PI / 2} length={210} spread={0.16} color="#FFE9C4" intensity={0.2} />
      {BOOTS.map((b, i) => {
        const a = b.at();
        if (t < a) return null;
        const k = seg(t, a, a + 0.25);
        return (
          <React.Fragment key={i}>
            <Glow x={b.x} y={P.y - P.h - 5} r={18} color={C.gold} intensity={0.45 + 0.4 * win(t, a + 0.2, a + 0.9, 0.05, 0.5)} />
            <Lit s={spr.boot} pal={TEAM.FRA} x={b.x} y={lerp(P.y - P.h - 40, P.y - P.h, k)} lights={lights} ambient={0.25} scale={1.5 * PX} flip={i === 0} />
            <div style={{ ...pixLabel, position: "absolute", left: (b.x - 9) * PX, top: (P.y - P.h + 5) * PX, width: 18 * PX, textAlign: "center", fontSize: 44, fontWeight: 700, color: C.ink, opacity: k }}>{b.year}</div>
          </React.Fragment>
        );
      })}
    </SetView>
  );
};
const SepatuHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.sepuluh} b={T.kedua - 0.05} top={260}>
      <StatBlock value={count(t, T.sepuluh, 0.6, 10)} label="GOL DI PIALA DUNIA 2026" />
    </Pop>
    <Pop t={t} a={T.kedua} b={T.duaKali - 0.05} top={260}>
      <Chip text="SEPATU EMAS KE-2" color={C.gold} border={C.gold} size={60} />
    </Pop>
    <Stamp t={t} a={T.duaKali} text="PERTAMA 2×" sub="DALAM SEJARAH" top={260} color={C.gold} rot={0} />
  </>
);

// ================================================================= C2 REMAJA (afternoon pitch)
const pitchLights: LitLight[] = [
  { kind: "point", x: 108, y: -40, r: 300, i: 1.45, color: "#FFE2B0" },
  { kind: "point", x: -40, y: 60, r: 140, i: 0.25, color: "#CFE0FF" },
  bounce("#FFE2B0", 0.3),
];
const CYC = 2.3;
/** Dribble loop to the right goal and a shot; continuous at every seam. */
const dribble = (t: number, t0: number) => {
  const k = Math.max(0, t - t0) % CYC;
  if (k < 1.8) {
    const bx = lerp(20, 128, k / 1.8);
    return { ball: { x: bx, y: 172 - Math.abs(Math.sin(k * 7)) * 3 }, kid: bx - 7, kick: false, run: true };
  }
  if (k < 2.05) {
    const e = (k - 1.8) / 0.25;
    return { ball: { x: lerp(128, PITCH.GOAL_R - 4, e), y: lerp(172, 160, e) - Math.sin(e * Math.PI) * 8 }, kid: 121, kick: true, run: false };
  }
  const e = (k - 2.05) / 0.25;
  return { ball: { x: lerp(PITCH.GOAL_R - 4, 20, e), y: 172 }, kid: lerp(121, 13, e), kick: false, run: true };
};
const RemajaScene: React.FC<{ t: number }> = ({ t }) => {
  const set = PITCH_SET();
  const spr = SPR();
  const t0 = CUT.C2;
  const d = dribble(t, t0);
  const lag = dribble(t - 0.2, t0).ball;
  const nGoal = Math.floor((t - t0 - 2.0) / CYC);
  const sh = nGoal >= 0 ? shake(t, t0 + 2.0 + nGoal * CYC, 12) : { x: 0, y: 0 };
  const cam = camAt(t, [{ t: t0, z: 60 }, { t: T.gol10, z: 110, e: ease.cameraSoft }, { t: CUT.C3, z: 160 }], 11);
  const cx = clamp((lag.x - 67) * PX * 0.8, -520, 560);
  const pose: Pose = d.kick ? "kick" : d.run ? runPose(t) : "stand";
  return (
    <SetView cam={{ ...cam, x: cam.x + cx + sh.x, y: cam.y + 80 + sh.y, aperture: 5 }} set={set} lights={pitchLights} ambient={0.3} exposure={1.05}>
      <div style={{ ...pixLabel, position: "absolute", left: 30 * PX, top: PITCH.BOARD_Y * PX + 6, fontSize: 40, color: C.ivory }}>LIGA CHAMPIONS · AUDIRA</div>
      <Lit s={spr[runPose(t, 1)]} pal={TEAM.NED} x={92 + Math.sin(t * 1.4) * 10} y={176} lights={pitchLights} ambient={0.3} scale={1.4 * PX} flip />
      <Lit s={spr[pose]} pal={TEAM.YOUTH} x={d.kid} y={174} lights={pitchLights} ambient={0.3} scale={1.4 * PX} />
      <Lit s={spr.ball} pal={TEAM.YOUTH} x={d.ball.x} y={d.ball.y} lights={pitchLights} ambient={0.3} scale={1.4 * PX} />
    </SetView>
  );
};
const RemajaHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={CUT.C2 + 0.05} b={T.umur18 - 0.05} top={260}>
      <Chip text="LEVEL 1 · REMAJA" color={GREEN} border={GREEN} size={56} />
    </Pop>
    <Pop t={t} a={T.umur18} b={T.gol10 - 0.05} top={260}>
      <StatBlock value="18" label="TAHUN 350 HARI" color={C.ivory} border={GREEN} />
    </Pop>
    <Pop t={t} a={T.gol10} b={CUT.C3} top={260}>
      <StatBlock value={count(t, T.gol10, 0.7, 10)} label="GOL LIGA CHAMPIONS" sub="UMUR 18 TAHUN 350 HARI" />
    </Pop>
    <Stamp t={t} a={T.termuda} text="TERMUDA" top={600} color={GREEN} rot={0} />
  </>
);

// ================================================================= C3 MADRID (white stadium, late afternoon)
const MadridMG: React.FC<{ t: number }> = ({ t }) => {
  const spr = SPR();
  const lights: LitLight[] = [{ kind: "point", x: 67, y: 150, r: 80, i: 1.0, color: "#FFD49A" }];
  const x = lerp(10, 125, ((t - CUT.C3) % 3.6) / 3.6);
  if (t < T.musim)
    return (
      <>
        <Lit s={spr[runPose(t)]} pal={TEAM.MAD} x={x} y={176} lights={lights} ambient={0.32} scale={1.5 * PX} />
        <Lit s={spr.ball} pal={TEAM.MAD} x={x + 8} y={176} lights={lights} ambient={0.32} scale={1.5 * PX} />
      </>
    );
  return (
    <>
      <Glow x={67} y={150} r={24} color={C.gold} intensity={0.55 + 0.3 * win(t, T.pichichi, T.pichichi + 0.8, 0.05, 0.6)} />
      <Lit s={spr.trophy} pal={TEAM.MAD} x={67} y={lerp(140, 172, seg(t, T.musim, T.musim + 0.3))} lights={lights} ambient={0.35} scale={2.2 * PX} />
    </>
  );
};
const MadridScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.C3, x: 0, y: -560, z: -60 }, { t: T.g100, x: 0, y: -60, z: 0, e: ease.cameraSoft }, { t: T.musim, x: 0, y: -40, z: 90, e: ease.cameraSoft }, { t: CUT.D1, x: 10, y: 20, z: 170 }], 19, COVER_CAM);
  const goals = count(t, T.g100, T.l116 - T.g100 + 0.3, 100);
  const board = t < T.g100 ? { value: "AUDIRA", label: "LEVEL 3 · MADRID" } : t < T.musim ? { value: String(goals), label: t >= T.l116 ? "GOL · 116 LAGA" : "GOL" } : { value: "25", label: "GOL · 31 LAGA" };
  const sh = shake(t, T.pichichi, 12);
  return <StadiumShot cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y }} crowd="mad" hero={false} boost={1.15} board={{ ...board, flash: t >= T.l116 && t < T.l116 + 0.4 ? 1 : 0 }} mg={<MadridMG t={t} />} />;
};
const MadridHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.real} b={T.g100 - 0.05} top={1150}>
      <Chip text="LEVEL 3 · REAL MADRID" color={C.ivory} border={C.gold} size={52} />
    </Pop>
    <Pop t={t} a={T.l116} b={T.musim - 0.05} top={1150}>
      <Chip text="100 GOL · 116 LAGA (PER 25 OKT 2026)" color={C.gold} border={C.gold} size={44} />
    </Pop>
    <Pop t={t} a={T.pichichi} b={CUT.D1} top={1150}>
      <Chip text="PICHICHI 2025/26 · 25 GOL / 31 LAGA" color={C.gold} border={C.gold} size={44} />
    </Pop>
  </>
);

// ================================================================= D1 KALENDER (room at night)
const MONTHS = ["JAN", "FEB", "MAR", "APR", "MEI", "JUN", "JUL", "AGU", "SEP", "OKT", "NOV", "DES"];
const roomLights = (t: number): LitLight[] => {
  const S = ROOM.SCREEN;
  const flick = 1.1 + 0.06 * Math.sin(t * 23) + 0.04 * Math.sin(t * 7.3);
  return [
    { kind: "point", x: S.x + S.w / 2, y: S.y + S.h / 2 + 6, r: 80, i: flick, color: "#BFD0FF" },
    { kind: "point", x: ROOM.LAMP.x, y: ROOM.LAMP.y - 4, r: 62, i: 0.8, color: "#FFC27A" },
    { kind: "point", x: ROOM.CAL.x + 12, y: ROOM.CAL.y + 10, r: 44, i: 0.6, color: "#FFE2B0" },
    bounce("#FFC27A", 0.28),
  ];
};
const Calendar: React.FC<{ t: number }> = ({ t }) => {
  const c = ROOM.CAL;
  const fill = Math.floor(12 * seg(t, T.tahun + 0.3, T.g59 - 0.2) + 0.001);
  return (
    <div style={{ position: "absolute", left: c.x * PX, top: c.y * PX, width: c.w * PX, height: c.h * PX }}>
      <div style={{ ...pixLabel, position: "absolute", left: 0, right: 0, top: 6, textAlign: "center", fontSize: 40, fontWeight: 700, color: C.ivory }}>2025</div>
      <div style={{ position: "absolute", left: 8, right: 8, top: 62, bottom: 8, display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 5 }}>
        {MONTHS.map((m, i) => (
          <div key={m} style={{ background: i < fill ? rgba(C.gold, 0.9) : rgba(C.ink, 0.12), display: "flex", alignItems: "center", justifyContent: "center" }}>
            {i < fill ? <div style={{ width: 18, height: 18, borderRadius: 9, background: C.ivory, boxShadow: `inset -4px -4px 0 ${C.ink}` }} /> : null}
          </div>
        ))}
      </div>
    </div>
  );
};
const TvScreen: React.FC<{ t: number }> = ({ t }) => {
  const S = ROOM.SCREEN;
  return (
    <div style={{ position: "absolute", left: S.x * PX, top: S.y * PX, width: S.w * PX, height: S.h * PX, background: "#0A0D1C", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
      {t < T.menyamai ? (
        <>
          <div style={{ fontFamily: FONT.display, fontSize: 170, color: C.gold, lineHeight: 0.88 }}>{t >= T.g59 ? count(t, T.g59, 0.8, 59) : "—"}</div>
          <div style={{ ...pixLabel, fontSize: 40, fontWeight: 700, color: C.ivory, marginTop: 10 }}>GOL · 1 TAHUN</div>
        </>
      ) : (
        <div style={{ display: "flex", alignItems: "center", gap: 18 }}>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: FONT.display, fontSize: 120, color: C.gold, lineHeight: 0.9 }}>59</div>
            <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, marginTop: 6 }}>MBAPPÉ</div>
          </div>
          <div style={{ fontFamily: FONT.display, fontSize: 100, color: GREEN }}>=</div>
          <div style={{ textAlign: "center" }}>
            <div style={{ fontFamily: FONT.display, fontSize: 120, color: C.ivory, lineHeight: 0.9 }}>59</div>
            <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, marginTop: 6 }}>RONALDO</div>
          </div>
        </div>
      )}
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
    </div>
  );
};
const KalenderScene: React.FC<{ t: number }> = ({ t }) => {
  const set = ROOM_SET();
  const spr = SPR();
  const lights = roomLights(t);
  const toTv = T.g59 - 0.35;
  const cam =
    t < toTv
      ? camAt(t, [{ t: CUT.D1, x: 470, y: -800, z: 250 }, { t: toTv, x: 480, y: -810, z: 400, e: ease.cameraSoft }], 7)
      : camAt(t, [{ t: toTv, x: 480, y: -810, z: 400 }, { t: toTv + 0.8, x: 40, y: 20, z: 200, e: ease.cameraSoft }, { t: CUT.D2, x: 30, y: 30, z: 280 }], 7);
  const sh = shake(t, T.menyamai, 12);
  const k = seg(t, T.menyamai, T.menyamai + 0.4);
  return (
    <SetView cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, aperture: 6 }} set={set} lights={lights} ambient={0.14} back={<Calendar t={t} />}>
      <TvScreen t={t} />
      <Glow x={ROOM.SCREEN.x + ROOM.SCREEN.w / 2} y={ROOM.SCREEN.y + ROOM.SCREEN.h / 2} r={46} color="#9FB8FF" intensity={0.26} squash={0.9} />
      {t >= T.menyamai ? (
        <>
          <Lit s={spr.stand} pal={TEAM.MAD} x={lerp(20, 30, k)} y={182} lights={lights} ambient={0.3} scale={1.5 * PX} />
          <Lit s={spr.stand} pal={TEAM.MAD} x={lerp(116, 106, k)} y={182} lights={lights} ambient={0.3} scale={1.5 * PX} flip />
        </>
      ) : null}
    </SetView>
  );
};
const KalenderHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.tahun} b={T.g59 - 0.05} top={1150}>
      <Chip text="TAHUN KALENDER 2025" color={C.ivory} border={C.gold} size={50} />
    </Pop>
    <Pop t={t} a={T.ronaldo} b={CUT.D2} top={260}>
      <NameCard name="CRISTIANO RONALDO" role="REKOR 59 GOL SETAHUN · KLUB SAMA" accent={C.gold} />
    </Pop>
  </>
);

// ================================================================= D2 EROPA (tactics table, pixel map)
const MAP = [
  "..........................##..",
  "....##...............#########",
  "...###..............##########",
  "...####............###########",
  "....###...........############",
  "....####.....#################",
  ".....###...###################",
  "..........####################",
  ".........#####################",
  ".........#####################",
  "..........####################",
  "...........###########.#######",
  "..#########.#########...######",
  ".##########.......###....#####",
  ".##########........##.....####",
  ".#########..........##....##..",
  "..#######............##.......",
  "...####...............#.......",
];
const inFrance = (c: number, r: number) => r >= 7 && r <= 12 && c >= 9 && c <= 19;
const MAP_BOX = { x: 22, y: 96, w: 90, h: 54 };
const PINS = [
  { name: "MADRID", c: 5, r: 14, at: () => T.uclE },
  { name: "PARIS", c: 14, r: 7, at: () => T.paris },
];
const cafeLights: LitLight[] = [
  { kind: "point", x: CAFE.LAMP.x, y: CAFE.LAMP.y + 6, r: 120, i: 1.4, color: "#FFC27A" },
  { kind: "point", x: CAFE.WIN.x + 17, y: CAFE.WIN.y + 22, r: 56, i: 0.35, color: "#9FC4FF" },
  bounce("#FFB070", 0.32),
];
const EuropeMap: React.FC<{ t: number }> = ({ t }) => {
  const B = MAP_BOX;
  const cw = (B.w * PX) / 30;
  const chh = (B.h * PX) / 18;
  const fr = seg(t, T.prancis, T.prancis + 0.4);
  return (
    <div style={{ position: "absolute", left: B.x * PX, top: B.y * PX, width: B.w * PX, height: B.h * PX, background: "#2D5C7A", boxShadow: `0 0 0 10px #7A5A3A, 0 18px 0 10px ${rgba(C.ink, 0.5)}` }}>
      {MAP.flatMap((row, r) =>
        row.split("").map((ch, c) =>
          ch === "#" ? (
            <div key={`${r}-${c}`} style={{ position: "absolute", left: c * cw, top: r * chh, width: cw + 0.5, height: chh + 0.5, background: inFrance(c, r) && fr > 0 ? `rgba(61,99,214,${0.35 + 0.65 * fr})` : (r + c) % 2 ? "#C9B98E" : "#BCAB80" }} />
          ) : null,
        ),
      )}
      {PINS.map((p) => {
        const a = p.at();
        if (t < a) return null;
        const k = seg(t, a, a + 0.2);
        return (
          <div key={p.name} style={{ position: "absolute", left: p.c * cw - 6, top: p.r * chh - 60 * (1 - k), opacity: k }}>
            <div style={{ width: 34, height: 34, borderRadius: 17, background: RED, border: `6px solid ${C.ivory}`, boxShadow: `0 0 18px ${rgba(RED, 0.8)}` }} />
            <div style={{ ...pixLabel, fontSize: 40, fontWeight: 700, color: C.ink, background: C.ivory, padding: "6px 10px", marginTop: 6, marginLeft: -20 }}>{p.name}</div>
          </div>
        );
      })}
    </div>
  );
};
const EropaScene: React.FC<{ t: number }> = ({ t }) => {
  const set = CAFE_SET();
  const cam = camAt(t, [{ t: CUT.D2, x: camX(67), y: -60, z: 0 }, { t: T.uclE + 0.4, x: camX(58), y: 40, z: 200, e: ease.cameraSoft }, { t: T.paris, x: camX(74), y: 20, z: 230, e: ease.cameraSoft }, { t: CUT.E, x: camX(67), y: 30, z: 170 }], 21);
  const sh = shakeAll(t, [T.raul, T.g256 + 0.1, T.g67 + 0.1], 10);
  return (
    <SetView cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, aperture: 6 }} set={set} lights={cafeLights} ambient={0.16} back={<Glow x={CAFE.LAMP.x} y={CAFE.LAMP.y + 4} r={28} color="#FFC27A" intensity={0.7} squash={0.8} />}>
      <EuropeMap t={t} />
      <Glow x={67} y={124} r={50} color="#FFE2B0" intensity={0.22} squash={0.6} />
      <div style={{ ...pixLabel, position: "absolute", left: 24 * PX, top: 156 * PX, fontSize: 40, fontWeight: 700, color: C.gold }}>PAPAN TAKTIK · AUDIRA</div>
    </SetView>
  );
};
const EropaHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.uclE} b={T.paris - 0.05} top={260}>
      <StatBlock value={count(t, T.g71 - 0.1, 0.6, 71)} label="GOL LIGA CHAMPIONS" sub={t >= T.raul ? "= RAÚL · SEJAJAR" : undefined} />
    </Pop>
    <Pop t={t} a={T.paris} b={T.prancis - 0.05} top={260}>
      <StatBlock value={count(t, T.g256 - 0.1, 0.7, 256)} label="GOL UNTUK PSG" border={NAVY} />
    </Pop>
    <Pop t={t} a={T.prancis} b={T.duaduanya - 0.05} top={260}>
      <StatBlock value={count(t, T.g67 - 0.1, 0.6, 67)} label="GOL UNTUK PRANCIS" border={NAVY} />
    </Pop>
    <Stamp t={t} a={T.duaduanya} text="TERBANYAK" sub="PSG & PRANCIS · PER NOV 2026" top={260} color={C.gold} rot={0} />
  </>
);

// ================================================================= E PAYOFF (record board)
const RECORDS = [
  { label: "PIALA DUNIA", v: "22" },
  { label: "GOL DI FINAL", v: "4" },
  { label: "SEPATU EMAS", v: "2×" },
  { label: "GOL PSG", v: "256" },
  { label: "GOL PRANCIS", v: "67" },
];
const RecordScreen: React.FC<{ t: number }> = ({ t }) => {
  const slide = seg(t, T.bergeser, T.bergeser + 0.4);
  return (
    <Arcade t={t} title="PAPAN REKOR · NO. 1">
      {RECORDS.map((r, i) => {
        const a = T.papan + i * 0.36;
        const on = t >= a;
        const blink = on && t < a + 0.25 && Math.floor((t - a) * 14) % 2 === 0;
        return (
          <div key={r.label} style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginTop: 10, padding: "6px 16px", border: `4px solid ${on ? C.gold : rgba(C.ivory, 0.15)}`, background: on ? rgba(C.gold, blink ? 0.4 : 0.1) : "transparent", opacity: on ? 1 : 0.2 }}>
            <div>
              <div style={{ ...pixLabel, fontSize: 40, color: C.ivory }}>{r.label}</div>
              <div style={{ fontFamily: FONT.display, fontSize: 52, color: C.gold, lineHeight: 1, marginTop: 4 }}>MBAPPÉ</div>
            </div>
            <div style={{ fontFamily: FONT.display, fontSize: 96, color: C.gold, lineHeight: 0.9 }}>{r.v}</div>
          </div>
        );
      })}
      {t >= T.tapi ? (
        <div style={{ marginTop: 14 + slide * 40, padding: "8px 16px", border: `4px solid ${rgba(C.ivory, 0.4)}`, opacity: 1 - slide * 0.55, display: "flex", justifyContent: "space-between", alignItems: "center" }}>
          <div style={{ ...pixLabel, fontSize: 40, color: C.ivoryDim }}>MESSI · RONALDO · RAÚL</div>
          <div style={{ fontFamily: FONT.display, fontSize: 60, color: RED, lineHeight: 0.9 }}>{slide > 0 ? "▼" : ""}</div>
        </div>
      ) : null}
    </Arcade>
  );
};
const PayoffScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.E, x: 0, y: -300, z: -80 }, { t: T.satuNama, x: 0, y: -340, z: 60, e: ease.cameraSoft }, { t: T.tapi, x: -10, y: -300, z: 120 }, { t: CUT.F, x: -10, y: -280, z: 200, e: ease.cameraSoft }], 25, COVER_CAM);
  const sh = shake(t, T.bergeser, 20, 0.2);
  return <StadiumShot cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y }} hero={false} board={null} boost={0.95 + 0.3 * win(t, T.bergeser, T.bergeser + 0.8, 0.05, 0.6)} mg={<RecordScreen t={t} />} />;
};
const PayoffHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.umur30} b={T.soal - 0.05} top={262}>
      <Chip text="UMUR BELUM 30" color={GREEN} border={GREEN} size={56} />
    </Pop>
    <Pop t={t} a={T.soal} b={T.tapi - 0.05} top={262}>
      <Chip text="TERHEBAT? DEBAT LAIN" color={C.ivory} border={RED} size={48} />
    </Pop>
    <Pop t={t} a={T.bergeser} b={CUT.F} top={262}>
      <Chip text="LEGENDA BERGESER" color={C.gold} border={C.gold} size={52} />
    </Pop>
  </>
);

// ================================================================= F OUTRO (low angle, crane up to the "22")
const OutroScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.F, x: -40, y: 260, z: 150 }, { t: T.dua22b, x: 0, y: -60, z: 60, e: ease.cameraSoft }, { t: 90, x: 0, y: -90, z: 90 }], 17, COVER_CAM);
  const fl = t >= T.dua22b && t < T.dua22b + 0.5 && Math.floor((t - T.dua22b) * 12) % 2 === 0 ? 1 : 0;
  return <StadiumShot cam={cam} heroFlip={t >= T.satuAngka} boost={1.05 + 0.25 * win(t, T.dua22b, T.dua22b + 0.8, 0.05, 0.6)} board={{ value: "22", label: "GOL PIALA DUNIA", flash: fl }} />;
};
const OutroHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.audira} b={T.dua22b - 0.05} top={260}>
      <Chip text="AUDIRA · SPORT FACTS" color={GREEN} border={GREEN} size={52} />
    </Pop>
    <Pop t={t} a={T.dua22b} b={CUT.OUT} top={260}>
      <Chip text="SEMUA BERAWAL DARI 22" color={C.gold} border={C.gold} size={56} />
    </Pop>
  </>
);

// ================================================================= film
export const Film: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const k = width / SCREEN.w;
  const sc = sceneAt(t);
  const flash =
    0.22 * win(t, T.rekor, T.rekor + 0.22, 0.02, 0.18) +
    0.16 * win(t, T.menggeser + 0.45, T.menggeser + 0.65, 0.02, 0.15) +
    0.2 * win(t, T.rekor2, T.rekor2 + 0.22, 0.02, 0.18) +
    0.18 * win(t, T.duaKali, T.duaKali + 0.22, 0.02, 0.18) +
    0.16 * win(t, T.termuda, T.termuda + 0.22, 0.02, 0.18) +
    0.14 * win(t, T.menyamai, T.menyamai + 0.2, 0.02, 0.15) +
    0.18 * win(t, T.duaduanya, T.duaduanya + 0.22, 0.02, 0.18) +
    0.26 * win(t, T.bergeser, T.bergeser + 0.25, 0.02, 0.2) +
    0.18 * win(t, T.dua22b, T.dua22b + 0.25, 0.02, 0.2);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0A0D16 0%, #0D0F18 55%, #0D0809 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.h, transform: `scale(${k})`, transformOrigin: "0 0", filter: "brightness(0.96)" }}>
        {sc === "A" && <HookScene t={t} />}
        {sc === "B1" && <RankScene t={t} />}
        {sc === "B2" && <FinalScene t={t} />}
        {sc === "C1" && <SepatuScene t={t} />}
        {sc === "C2" && <RemajaScene t={t} />}
        {sc === "C3" && <MadridScene t={t} />}
        {sc === "D1" && <KalenderScene t={t} />}
        {sc === "D2" && <EropaScene t={t} />}
        {sc === "E" && <PayoffScene t={t} />}
        {(sc === "F" || sc === "OUT") && <OutroScene t={t} />}
        <Grade />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 34% 24% at 50% 47%, rgba(255,226,176,0.2) 0%, rgba(255,226,176,0.07) 55%, rgba(255,226,176,0) 100%)", mixBlendMode: "screen", pointerEvents: "none" }} />
        <Vignette strength={0.8} cy="47%" />
        <Grain frame={Math.floor(t * 60)} />
        <Exposure color="#FFF4DC" amount={flash} blend="screen" />
        {sc === "A" && <HookHud t={t} />}
        {sc === "B1" && <RankHud t={t} />}
        {sc === "B2" && <FinalHud t={t} />}
        {sc === "C1" && <SepatuHud t={t} />}
        {sc === "C2" && <RemajaHud t={t} />}
        {sc === "C3" && <MadridHud t={t} />}
        {sc === "D1" && <KalenderHud t={t} />}
        {sc === "D2" && <EropaHud t={t} />}
        {sc === "E" && <PayoffHud t={t} />}
        {sc === "F" && <OutroHud t={t} />}
        <Wipe t={t} />
        <Captions t={t} />
      </div>
    </AbsoluteFill>
  );
};
