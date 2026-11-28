// EP46 film "8 Balon Emas" (PIXELSTORY). A 16-bit football game told in nine sets, every cut on a VO word:
//   A    HOOK     cover stadium, then an afternoon pitch: a small boy between two tall boys, "USIA 10", life bar red
//   B    KONTEKS  the boy dribbles and scores again and again; a doctor stands beside him (diagnosis); ~500 goals
//   C1   TERAPI   bedroom at night: wall calendar UMUR 11→14 with a syringe, the TV's height bar fills green
//   C2   SERBET   Barcelona café: the paper napkin under a hanging lamp, the contract scribbled, stamp 14.12.2000
//   D    TROFI    dark trophy wall, eight slots: gold balls arrive one by one (2009…2021), slot 8 still empty
//   E1   LUSAIL   final stadium crane-down, ARG vs FRA, shoot-out stamp 4–2
//   E2   PARIS    gala stage: podium + gold ball, then three vote bars 462 / 357 / 270
//   F    REKOR    giant arcade screen in the stadium: record table, then three club blocks
//   OUT  OUTRO    cover stadium, the boy walks in beside the hero, then the AUDIRA card (Root)
// Facts on screen only from research/SOURCE_REGISTER.md. Players are generic sprites: no faces, no crests.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, rgba } from "../../kits/pixelstory/core/palette.ts";
import { hash } from "../../kits/pixelstory/core/noise.ts";
import { ease } from "../../kits/pixelstory/core/motion.ts";
import { CinematicCamera, Layer, SCREEN, type CameraState } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { cameraAt, drift } from "../../kits/pixelstory/camera/path.ts";
import { AlbedoView, PX, SpriteView } from "../../kits/pixelstory/pixel/views.tsx";
import type { Palette, Sprite } from "../../kits/pixelstory/pixel/sprite.ts";
import { Exposure, Glow, Grade, Grain, LightShaft, Vignette } from "../../kits/pixelstory/lighting/overlays.tsx";
import { spriteGainAt, spriteLightsAt } from "../../kits/pixelstory/lighting/spriteLight.ts";
import { FONT, useFonts } from "../../kits/pixelstory/typography/fonts.ts";
import { COVER_CAM, CoverText, StadiumShot, type LitLight } from "./StadiumShot.tsx";
import { ballFill, finishPlayer, goldBallFill, HERO_PAL, playerFill, TEAM, teamPal, type Pose } from "./sprites.ts";
import { CAFE, PITCH, ROOM, SHELF, STAGE, cafe, pitch, room, stage, trophyShelf } from "./sets.ts";
import { Captions, Chip, GREEN, LifeBar, NameCard, Pop, RED, Stamp, Wipe } from "./hud.tsx";
import { CUT, T, clamp, lerp, sceneAt, seg, win } from "./timing.ts";

// ---------------------------------------------------------------- caches (built once per tab)
const once = <X,>(make: () => X) => {
  let v: X | undefined;
  return () => (v ??= make());
};
const ROOM_SET = once(room);
const PITCH_SET = once(pitch);
const CAFE_SET = once(cafe);
const SHELF_SET = once(trophyShelf);
const STAGE_SET = once(stage);
const SPR = once(() => ({
  run0: finishPlayer(playerFill("run0")),
  run1: finishPlayer(playerFill("run1")),
  stand: finishPlayer(playerFill("stand")),
  kick: finishPlayer(playerFill("kick")),
  ball: finishPlayer(ballFill()),
  gold: goldBallFill(),
}));
const DOCTOR = teamPal("#EDE6DA", "#2B2A33");
const KIDS = 1.4 * PX;

// ---------------------------------------------------------------- helpers
type Key = { t: number; e?: (k: number) => number } & Partial<CameraState>;
const camAt = (t: number, ks: Key[], seed = 1, base: CameraState = { ...COVER_CAM, aperture: 6 }): CameraState => {
  const c = cameraAt(t * 60, ks.map((k) => ({ ...k, f: k.t * 60 })), base);
  const d = drift(t * 60, seed);
  return { ...c, x: c.x + d.x, y: c.y + d.y, roll: c.roll + d.roll };
};
/** Short shake after `at` (deterministic). */
const shake = (t: number, at: number, amp = 18, dur = 0.12) => {
  const k = t - at;
  if (k < 0 || k > dur) return { x: 0, y: 0 };
  const i = Math.floor((k * 60) / 2);
  const fall = 1 - k / dur;
  return { x: (hash(i * 3 + Math.floor(at * 10)) - 0.5) * 2 * amp * fall, y: (hash(i * 5 + 1) - 0.5) * 2 * amp * fall };
};
const runPose = (t: number, phase = 0): Pose => (Math.floor((t * 60) / 8 + phase) % 2 === 0 ? "run0" : "run1");
const pixLabel: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
/** Art x the camera should centre → camera x. */
const camX = (artX: number) => (artX - 67.5) * PX;
/** Warm bounce from below: keeps the near layer from reading as a black band. */
const bounce = (color = "#FFC27A", i = 0.3): LitLight => ({ kind: "point", x: 67, y: 206, r: 150, i, color });

const Lit: React.FC<{ s: Sprite; pal: Palette; x: number; y: number; lights: LitLight[]; ambient: number; flip?: boolean; scale?: number; anchor?: { x: number; y: number }; rim?: boolean }> = ({
  s, pal, x, y, lights, ambient, flip, scale, anchor, rim = true,
}) => (
  <SpriteView
    sprite={s}
    pal={pal}
    anchor={anchor ?? { x: Math.floor(s.w / 2), y: s.h - 1 }}
    x={x}
    y={y}
    flip={flip}
    scale={scale}
    lights={[...spriteLightsAt(lights, x, y - 12, { rim: 1, core: 0.3, width: 1 }), ...(rim ? [{ dir: [1, -0.6] as [number, number], color: "#CFE0FF", rim: 0.5, core: 0, width: 1 }] : [])]}
    gain={spriteGainAt(lights, x, y - 12, ambient)}
  />
);

/** Pitch set with three layers; `children` go in the midground. */
const pitchLights: LitLight[] = [
  { kind: "point", x: 108, y: -40, r: 300, i: 1.45, color: "#FFE2B0" },
  { kind: "point", x: -40, y: 60, r: 140, i: 0.25, color: "#CFE0FF" },
  bounce("#FFE2B0", 0.26),
];
const PitchSet: React.FC<{ cam: CameraState; children: React.ReactNode; board: string }> = ({ cam, children, board }) => {
  const set = PITCH_SET();
  const opts = { ambient: 0.3, exposure: 1.05, dither: 0.4 };
  return (
    <CinematicCamera cam={cam}>
      <Layer z={1500} maxBlur={4}>
        <AlbedoView albedo={set.back} lights={pitchLights} opts={opts} />
        <Glow x={108} y={0} r={26} color="#FFD08A" intensity={0.7} />
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={pitchLights} opts={opts} />
        <div style={{ ...pixLabel, position: "absolute", left: 30 * PX, top: PITCH.BOARD_Y * PX + 6, fontSize: 30, color: C.ivory }}>{board}</div>
        {children}
      </Layer>
      <Layer z={640} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={pitchLights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};

// ================================================================= A HOOK
const HookScene: React.FC<{ t: number }> = ({ t }) => {
  if (t < 0.5) return <StadiumShot cam={COVER_CAM} confettiT={t} boost={1.2} />;
  const spr = SPR();
  const cam = camAt(t, [{ t: 0.5, z: 0, y: 90 }, { t: CUT.B, z: 150, y: 110, e: ease.cameraSoft }], 3);
  const bob = (ph: number) => Math.round(Math.sin(t * 3 + ph));
  const ppl = [
    { s: spr.stand, pal: TEAM.BAR, x: 40, y: 160 + bob(0), sc: 2.1 * PX, flip: false },
    { s: spr.stand, pal: TEAM.FRA, x: 95, y: 160 + bob(1), sc: 2.1 * PX, flip: true },
    { s: spr.stand, pal: TEAM.KID, x: 67, y: 166, sc: KIDS, flip: false },
  ];
  return (
    <PitchSet cam={{ ...cam, aperture: 5 }} board="ROSARIO · ARGENTINA">
      <Glow x={67} y={150} r={22} color="#FFE2B0" intensity={0.3} squash={0.6} />
      {ppl.map((p, i) => (
        <Lit key={i} s={p.s} pal={p.pal} x={p.x} y={p.y} lights={pitchLights} ambient={0.3} scale={p.sc} flip={p.flip} />
      ))}
      <Lit s={spr.ball} pal={TEAM.KID} x={74} y={166} lights={pitchLights} ambient={0.3} scale={KIDS} rim={false} />
    </PitchSet>
  );
};
const HookHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <CoverText o={t < 0.5 ? 1 : 0} />
    <Pop t={t} a={0.5} b={T.masa} top={260}>
      <Chip text="USIA 10 TAHUN" color={C.gold} border={C.gold} size={52} />
    </Pop>
    <Pop t={t} a={T.masa} b={CUT.B} top={260}>
      <Chip text="MASA DEPAN TERANCAM" color={C.ivory} border={RED} size={50} />
    </Pop>
    {t >= T.badan ? <LifeBar t={t} v={0.3} top={400} /> : null}
  </>
);

// ================================================================= B KONTEKS (dribble, doctor)
const CYC = 3.4;
/** The boy's dribble loop: right to the right goal, back to the left goal; continuous at every seam. */
const dribble = (t: number, t0: number) => {
  const u = Math.max(0, t - t0);
  const n = Math.floor(u / CYC);
  const k = u - n * CYC;
  const right = n % 2 === 0;
  const s = right ? 1 : -1;
  const x0 = right ? -6 : 150;
  const x1 = right ? 140 : 0;
  const gx = right ? PITCH.GOAL_R : PITCH.GOAL_L;
  const nx0 = right ? 150 : -6; // next cycle's start
  if (k < 2.8) {
    const e = k / 2.8;
    const bx = lerp(x0, x1, e);
    return { ball: { x: bx, y: 170 - Math.abs(Math.sin(k * 6)) * 3 }, kid: bx - 7 * s, dir: s, kick: false, run: true };
  }
  if (k < 3.1) {
    const e = (k - 2.8) / 0.3;
    return { ball: { x: lerp(x1, gx, e), y: lerp(170, 160, e) - Math.sin(e * Math.PI) * 8 }, kid: x1 - 7 * s, dir: s, kick: true, run: false };
  }
  const e = (k - 3.1) / 0.3;
  return { ball: { x: lerp(gx, nx0, e), y: 172 }, kid: lerp(x1 - 7 * s, nx0 + 7 * s, e), dir: -s, kick: false, run: true };
};
const goalAt = (t: number, t0: number) => {
  const u = t - t0;
  if (u < 0) return -9;
  return t0 + Math.floor(u / CYC) * CYC + 3.05;
};
const KonteksScene: React.FC<{ t: number }> = ({ t }) => {
  const spr = SPR();
  const doc = t >= T.dokter - 0.1 && t < T.padahal - 0.05;
  if (doc) {
    const cam = camAt(t, [{ t: T.dokter - 0.1, x: camX(70), y: 60, z: 120 }, { t: T.padahal, x: camX(72), y: 70, z: 300, e: ease.cameraSoft }], 9);
    return (
      <PitchSet cam={{ ...cam, aperture: 5 }} board="NEWELL'S OLD BOYS">
        <Glow x={70} y={140} r={26} color="#EAF4FF" intensity={0.35} squash={0.7} />
        {/* height chart pole + doctor's clipboard: reads as a medical check without the caption */}
        <div style={{ position: "absolute", left: 48 * PX, top: 118 * PX, width: 7 * PX, height: 54 * PX, background: "#EDE6DA", boxShadow: `inset -10px 0 0 ${rgba(C.ink, 0.25)}, 0 0 0 5px ${C.ink}` }}>
          {Array.from({ length: 10 }, (_, i) => (
            <div key={i} style={{ position: "absolute", left: 0, top: (i * 5.4 + 2) * PX, width: (i % 2 ? 3 : 5) * PX, height: 5, background: C.ink }} />
          ))}
          <div style={{ position: "absolute", left: -2 * PX, top: 30 * PX, width: 11 * PX, height: 8, background: RED }} />
        </div>
        <div style={{ position: "absolute", left: 74 * PX, top: 146 * PX, width: 6 * PX, height: 8 * PX, background: "#F4EFE4", border: `5px solid #7A5A3A`, boxSizing: "border-box" }} />
        <Lit s={spr.stand} pal={DOCTOR} x={84} y={170} lights={pitchLights} ambient={0.3} scale={1.9 * PX} flip />
        <Lit s={spr.stand} pal={TEAM.KID} x={62} y={172} lights={pitchLights} ambient={0.3} scale={KIDS} />
        <Lit s={spr.ball} pal={TEAM.KID} x={68} y={172} lights={pitchLights} ambient={0.3} scale={KIDS} rim={false} />
      </PitchSet>
    );
  }
  const t0 = t < T.dokter ? CUT.B : T.padahal - 0.05;
  const d = dribble(t, t0);
  const lag = dribble(t - 0.25, t0).ball;
  const g = goalAt(t, t0);
  const sh = shake(t, g, 14).x;
  const cam = camAt(t, [{ t: t0, z: 70 }, { t: t0 + 3, z: 100 }], 11);
  const cx = clamp((lag.x - 67) * PX * 0.85, -560, 560);
  const cs: CameraState = { ...cam, x: cam.x + cx + sh, y: cam.y + 80, aperture: 5 };
  const pose: Pose = d.kick ? "kick" : d.run ? runPose(t) : "stand";
  const rivals = [
    { pal: TEAM.NED, x: 46 + Math.sin(t * 1.3) * 8, y: 162, ph: 1 },
    { pal: TEAM.FRA, x: 100 + Math.sin(t * 1.1 + 2) * 8, y: 176, ph: 0 },
  ];
  return (
    <PitchSet cam={cs} board="NEWELL'S OLD BOYS">
      {rivals.map((p, i) => (
        <Lit key={i} s={spr[runPose(t, p.ph)]} pal={p.pal} x={p.x} y={p.y} lights={pitchLights} ambient={0.3} scale={KIDS} flip={d.ball.x < p.x} rim={false} />
      ))}
      <Lit s={spr[pose]} pal={TEAM.KID} x={d.kid} y={172} lights={pitchLights} ambient={0.3} scale={KIDS} flip={d.dir < 0} />
      <Lit s={spr.ball} pal={TEAM.KID} x={d.ball.x} y={d.ball.y} lights={pitchLights} ambient={0.3} scale={KIDS} rim={false} />
    </PitchSet>
  );
};
const GoalCounter: React.FC<{ t: number }> = ({ t }) => {
  const v = Math.round(500 * seg(t, T.lima500, T.lima500 + 1.0));
  return (
    <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${C.gold}`, padding: "12px 26px", display: "flex", alignItems: "baseline", gap: 18 }}>
      <div style={{ ...pixLabel, fontSize: 36, color: C.ivory }}>HAMPIR</div>
      <div style={{ fontFamily: FONT.display, fontSize: 110, color: C.gold, lineHeight: 0.9 }}>{v}</div>
      <div style={{ ...pixLabel, fontSize: 44, color: C.ivory }}>GOL</div>
    </div>
  );
};
const KonteksHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.anak} b={T.messi - 0.05} top={260}>
      <Chip text="LEVEL 1 · ROSARIO" color={GREEN} border={GREEN} size={50} />
    </Pop>
    <Pop t={t} a={T.messi} b={T.dokter - 0.1} top={260}>
      <NameCard name="LIONEL MESSI" role="ROSARIO · ARGENTINA" accent="#6FB2E0" />
    </Pop>
    <Pop t={t} a={T.dokter} b={T.padahal - 0.05} top={260}>
      <div style={{ background: rgba(C.ink, 0.88), border: `6px solid ${RED}`, padding: "16px 28px", textAlign: "center" }}>
        <div style={{ ...pixLabel, fontSize: 34, color: RED, fontWeight: 700 }}>DIAGNOSIS</div>
        <div style={{ fontFamily: FONT.display, fontSize: 74, color: C.ivory, lineHeight: 1, marginTop: 10 }}>KURANG HORMON TUMBUH</div>
      </div>
    </Pop>
    <Pop t={t} a={T.newells} b={T.lima500 - 0.05} top={260}>
      <Chip text="NEWELL'S OLD BOYS" size={50} border={RED} />
    </Pop>
    <Pop t={t} a={T.lima500} b={CUT.C1} top={260}>
      <GoalCounter t={t} />
    </Pop>
    <Pop t={t} a={T.enam} b={CUT.C1} top={430}>
      <Chip text="6 TAHUN · NEWELL'S OLD BOYS" size={40} />
    </Pop>
  </>
);

// ================================================================= C1 TERAPI (room)
const roomLights = (t: number): LitLight[] => {
  const S = ROOM.SCREEN;
  const flick = 1.15 + 0.07 * Math.sin(t * 23) + 0.05 * Math.sin(t * 7.3);
  return [
    { kind: "point", x: S.x + S.w / 2, y: S.y + S.h / 2 + 6, r: 78, i: flick, color: "#BFF0CF" },
    { kind: "point", x: ROOM.LAMP.x, y: ROOM.LAMP.y - 4, r: 62, i: 0.75, color: "#FFC27A" },
    { kind: "point", x: ROOM.CAL.x + 12, y: ROOM.CAL.y + 10, r: 40, i: 0.5, color: "#FFE2B0" },
    bounce("#FFC27A", 0.22),
  ];
};
const Syringe: React.FC = () => (
  <div style={{ position: "relative", width: 150, height: 36, transform: "rotate(-18deg)" }}>
    <div style={{ position: "absolute", left: 0, top: 14, width: 18, height: 8, background: C.ivoryDim }} />
    <div style={{ position: "absolute", left: 16, top: 6, width: 90, height: 24, background: rgba("#BFE8FF", 0.85), border: `4px solid ${C.ink}` }} />
    <div style={{ position: "absolute", left: 22, top: 12, width: 50, height: 12, background: GREEN }} />
    <div style={{ position: "absolute", left: 110, top: 16, width: 36, height: 4, background: C.ivory }} />
  </div>
);
const Calendar: React.FC<{ t: number }> = ({ t }) => {
  const c = ROOM.CAL;
  const n = t < T.selesai ? 11 : t < T.empatbelas ? 11 + Math.min(2, Math.floor(seg(t, T.selesai, T.empatbelas) * 3)) : 14;
  const flip = t >= T.selesai ? Math.max(0, 1 - ((t - T.selesai) % 0.33) / 0.12) : 0;
  return (
    <div style={{ position: "absolute", left: c.x * PX, top: c.y * PX, width: c.w * PX, height: c.h * PX, display: "flex", flexDirection: "column", alignItems: "center" }}>
      <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, marginTop: 10 }}>UMUR</div>
      <div style={{ fontFamily: FONT.display, fontSize: 124, color: "#2A1A16", lineHeight: 1, marginTop: 18, transform: `scaleY(${1 - 0.3 * (t < T.empatbelas ? flip : 0)})` }}>{n}</div>
      <div style={{ marginTop: -6 }}>
        <Syringe />
      </div>
    </div>
  );
};
const TvHeight: React.FC<{ t: number }> = ({ t }) => {
  const S = ROOM.SCREEN;
  const v = lerp(0.3, 0.8, seg(t, T.sebelas, CUT.C2 - 0.4));
  const n = Math.round(v * 8);
  return (
    <div style={{ position: "absolute", left: S.x * PX, top: S.y * PX, width: S.w * PX, height: S.h * PX, overflow: "hidden", padding: "20px 22px", boxSizing: "border-box" }}>
      <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(120,255,170,0.22), rgba(8,20,14,0.88))" }} />
      <div style={{ position: "relative", ...pixLabel, fontSize: 26, color: GREEN }}>TINGGI BADAN</div>
      <div style={{ position: "relative", display: "flex", gap: 6, marginTop: 18 }}>
        {Array.from({ length: 8 }, (_, i) => (
          <div key={i} style={{ width: 38, height: 120, background: i < n ? GREEN : rgba(C.ivory, 0.12), transform: `scaleY(${0.5 + i * 0.07})`, transformOrigin: "50% 100%" }} />
        ))}
      </div>
      <div style={{ position: "relative", ...pixLabel, fontSize: 30, color: C.ivory, marginTop: 18 }}>{`${Math.round(v * 100)}%`}</div>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
    </div>
  );
};
const TerapiScene: React.FC<{ t: number }> = ({ t }) => {
  const set = ROOM_SET();
  const toTv = T.empatbelas + 0.3;
  const cam =
    t < toTv
      ? camAt(t, [{ t: CUT.C1, x: 470, y: -800, z: 270 }, { t: toTv, x: 480, y: -810, z: 400, e: ease.cameraSoft }], 7)
      : camAt(t, [{ t: toTv, x: 480, y: -810, z: 400 }, { t: toTv + 0.9, x: 60, y: 0, z: 240, e: ease.cameraSoft }, { t: CUT.C2, x: 50, y: -10, z: 290 }], 7);
  const lights = roomLights(t);
  const opts = { ambient: 0.12, exposure: 1.1, dither: 0.45 };
  const S = ROOM.SCREEN;
  return (
    <CinematicCamera cam={{ ...cam, focus: 1000, aperture: 6 }}>
      <Layer z={1500} maxBlur={5}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        <Glow x={ROOM.LAMP.x} y={ROOM.LAMP.y - 5} r={18} color="#FFC27A" intensity={0.55} squash={0.8} />
        <Calendar t={t} />
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={lights} opts={opts} />
        <TvHeight t={t} />
        <Glow x={S.x + S.w / 2} y={S.y + S.h / 2} r={46} color="#9FFFC4" intensity={0.26} squash={0.9} />
      </Layer>
      <Layer z={620} maxBlur={12}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};
const TerapiHud: React.FC<{ t: number }> = ({ t }) => (
  <Pop t={t} a={T.terapi + 0.05} b={CUT.C2} top={260}>
    <Chip text="TERAPI HORMON · UMUR 11–14" color={GREEN} border={GREEN} size={46} />
  </Pop>
);

// ================================================================= C2 SERBET (café)
const cafeLights: LitLight[] = [
  { kind: "point", x: CAFE.LAMP.x, y: CAFE.LAMP.y + 6, r: 110, i: 1.35, color: "#FFC27A" },
  { kind: "point", x: CAFE.WIN.x + 17, y: CAFE.WIN.y + 22, r: 56, i: 0.35, color: "#9FC4FF" },
  bounce("#FFB070", 0.3),
];
/** Hand scribbles on the napkin, drawn stroke by stroke from `serbet`; the date lands at `tanggal`. */
const Scribble: React.FC<{ t: number }> = ({ t }) => {
  const N = CAFE.NAPKIN;
  const lines = [
    "M30 70 C 80 40, 120 100, 170 60 S 260 50, 300 74 S 400 70, 440 56",
    "M30 140 C 70 120, 110 170, 160 136 S 240 120, 290 150 S 380 130, 430 142",
    "M30 210 C 90 190, 130 230, 190 204 S 270 196, 330 214",
  ];
  const k = seg(t, T.serbet - 0.1, T.tanggal);
  return (
    <div style={{ position: "absolute", left: N.x * PX, top: N.y * PX, width: N.w * PX, height: N.h * PX }}>
      <svg width={N.w * PX} height={N.h * PX} viewBox={`0 0 ${N.w * PX} ${N.h * PX}`} style={{ position: "absolute", inset: 0 }}>
        {lines.map((d, i) => {
          const part = clamp(k * 3 - i);
          return <path key={i} d={d} fill="none" stroke="#1E2A5A" strokeWidth={7} strokeLinecap="square" pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - part} />;
        })}
        {/* signature loop */}
        <path d="M320 300 c 20 -40, 60 -40, 50 0 s -40 30, 10 10 s 40 -30, 70 -10" fill="none" stroke="#1E2A5A" strokeWidth={7} pathLength={1} strokeDasharray="1 1" strokeDashoffset={1 - seg(t, T.tanggal - 0.6, T.tanggal)} />
      </svg>
      {t >= T.tanggal ? <div style={{ position: "absolute", left: 30, top: 270, ...pixLabel, fontSize: 34, color: "#1E2A5A" }}>14.12.2000</div> : null}
    </div>
  );
};
const SerbetScene: React.FC<{ t: number }> = ({ t }) => {
  const set = CAFE_SET();
  const N = CAFE.NAPKIN;
  const cam = camAt(t, [{ t: CUT.C2, x: camX(67), y: -40, z: 0 }, { t: T.serbet, x: camX(64), y: 40, z: 240, e: ease.cameraSoft }, { t: CUT.D, x: camX(66), y: 70, z: 380 }], 13);
  const sh = shake(t, T.tanggal + 0.05, 14);
  const opts = { ambient: 0.14, exposure: 1.1, dither: 0.4 };
  return (
    <CinematicCamera cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, focus: 1000, aperture: 6 }}>
      <Layer z={1500} maxBlur={6}>
        <AlbedoView albedo={set.back} lights={cafeLights} opts={opts} />
        <Glow x={CAFE.LAMP.x} y={CAFE.LAMP.y + 4} r={28} color="#FFC27A" intensity={0.7} squash={0.8} />
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={cafeLights} opts={opts} />
        <Glow x={N.x + N.w / 2} y={N.y + N.h / 2} r={44} color="#FFE2B0" intensity={0.28} squash={0.7} />
        <Scribble t={t} />
      </Layer>
      <Layer z={640} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={cafeLights} opts={{ ambient: 0.42, exposure: 1.08, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};
const SerbetHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.barcelona} b={T.tigabelas - 0.05} top={260}>
      <Chip text="BARCELONA" color={C.gold} border={C.gold} size={56} />
    </Pop>
    <Pop t={t} a={T.tigabelas} b={T.direktur - 0.05} top={260}>
      <Chip text="UJI COBA · UMUR 13" size={50} />
    </Pop>
    <Pop t={t} a={T.direktur} b={T.serbet - 0.05} top={260} left={60} origin="0% 50%">
      <NameCard name="CARLES REXACH" role="DIREKTUR BARCELONA" accent={C.gold} />
    </Pop>
    <Pop t={t} a={T.serbet} b={T.tanggal - 0.05} top={260}>
      <Chip text="KONTRAK DI SERBET KERTAS" size={48} />
    </Pop>
    <Stamp t={t} a={T.tanggal} text="14.12.2000" top={260} color={C.gold} rot={0} />
  </>
);

// ================================================================= D TROFI (shelf)
const YEARS = [2009, 2010, 2011, 2012, 2015, 2019, 2021];
const ballAt = (i: number) => [T.y2009, T.y2009 + 0.6, T.y2009 + 1.2, Math.min(T.y2009 + 1.8, T.empatMenang + 0.6), T.kelima, T.keenam, T.ketujuh][i];
const shelfLights = (t: number): LitLight[] => [
  ...YEARS.map((_, i) => ({ kind: "point" as const, x: SHELF.slot(i), y: 118, r: 40, i: 1.15 * seg(t, ballAt(i) - 0.1, ballAt(i) + 0.25), color: "#FFD58A" })),
  { kind: "point", x: SHELF.slot(7), y: 118, r: 34, i: 0.35 + 0.25 * Math.sin(t * 5), color: "#CFE0FF" },
  { kind: "point", x: camXInv(t), y: 60, r: 120, i: 0.35, color: "#FFE2B0" },
  bounce("#FFC27A", 0.28),
];
const shelfCam = (t: number) =>
  camAt(t, [
    { t: CUT.D, x: -160, y: 380, z: 60 },
    { t: T.balon + 0.5, x: -100, y: 380, z: 80 },
    { t: T.empatMenang, x: 200, y: 380, z: 90, e: ease.cameraSoft },
    { t: T.kelima, x: 700, y: 380, z: 100, e: ease.cameraSoft },
    { t: T.keenam, x: 950, y: 380, z: 110, e: ease.cameraSoft },
    { t: T.ketujuh, x: 1200, y: 380, z: 120, e: ease.cameraSoft },
    { t: T.ketujuh + 0.9, x: camX(133), y: 260, z: -1080, e: ease.cameraSoft },
    { t: CUT.E1, x: camX(136), y: 260, z: -1040 },
  ], 21);
/** Art x the shelf camera is centred on (for the travelling key light). */
function camXInv(t: number) {
  return shelfCam(t).x / PX + 67.5;
}
const TrofiScene: React.FC<{ t: number }> = ({ t }) => {
  const set = SHELF_SET();
  const spr = SPR();
  const cam = shelfCam(t);
  const lights = shelfLights(t);
  const opts = { ambient: 0.12, exposure: 1.12, dither: 0.4 };
  return (
    <CinematicCamera cam={{ ...cam, focus: 1000, aperture: 6 }}>
      <Layer z={1500} maxBlur={5}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={lights} opts={opts} />
        {YEARS.map((y, i) => {
          const a = ballAt(i);
          if (t < a) return null;
          const k = clamp((t - a) / 0.25);
          const drop = Math.round((1 - k) * (1 - k) * -18);
          const x = SHELF.slot(i);
          return (
            <React.Fragment key={y}>
              <Glow x={x} y={SHELF.Y - 18} r={22} color={C.gold} intensity={0.45 + 0.4 * win(t, a, a + 0.6, 0.05, 0.5)} />
              <Lit s={spr.gold} pal={HERO_PAL} x={x} y={SHELF.Y + drop} lights={lights} ambient={0.18} scale={2.1 * PX} />
            </React.Fragment>
          );
        })}
        {/* slot 8: empty, pulsing */}
        <Glow x={SHELF.slot(7)} y={SHELF.Y - 14} r={18} color="#CFE0FF" intensity={0.2 + 0.18 * (0.5 + 0.5 * Math.sin(t * 5))} />
        <div style={{ position: "absolute", left: (SHELF.slot(7) - 8) * PX, top: (SHELF.Y - 30) * PX, width: 16 * PX, textAlign: "center", fontFamily: FONT.display, fontSize: 120, color: rgba(C.ivory, 0.55 + 0.3 * Math.sin(t * 5)) }}>?</div>
        {[...YEARS, 2023].map((y, i) => (
          <div key={y} style={{ position: "absolute", left: (SHELF.slot(i) - 11) * PX, top: SHELF.PLAQUE_Y * PX + 6, width: 22 * PX, textAlign: "center", ...pixLabel, fontSize: 38, color: i < 7 && t >= ballAt(i) ? C.ink : rgba(C.ink, 0.35) }}>
            {i < 7 ? String(y) : "—"}
          </div>
        ))}
      </Layer>
      <Layer z={640} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};
const TrofiHud: React.FC<{ t: number }> = ({ t }) => {
  const n = YEARS.filter((_, i) => t >= ballAt(i)).length;
  const last = n > 0 ? ballAt(n - 1) : -9;
  const f = t >= last && t < last + 0.4 && Math.floor((t - last) * 12) % 2 === 0;
  return (
    <>
      {t >= T.y2009 ? (
        <div style={{ position: "absolute", top: 260, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
          <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${C.gold}`, padding: "12px 28px", display: "flex", alignItems: "baseline", gap: 20 }}>
            <div style={{ ...pixLabel, fontSize: 38, color: C.ivory }}>BALLON D'OR</div>
            <div style={{ fontFamily: FONT.display, fontSize: 110, color: f ? C.ivory : C.gold, lineHeight: 0.9 }}>{`×${n}`}</div>
          </div>
        </div>
      ) : (
        <Pop t={t} a={T.balon} top={260}>
          <Chip text="BALON EMAS PERTAMA" color={C.gold} border={C.gold} size={50} />
        </Pop>
      )}
      <Pop t={t} a={T.empatMenang} b={T.kelima - 0.05} top={430}>
        <Chip text="2009–2012 · 4 BERUNTUN" size={44} border={C.gold} />
      </Pop>
    </>
  );
};

// ================================================================= E1 LUSAIL (final stadium)
const FinalPlayers: React.FC<{ t: number }> = ({ t }) => {
  const spr = SPR();
  const lights: LitLight[] = [{ kind: "point", x: 67, y: 160, r: 60, i: 1.0, color: "#FFE2B0" }];
  const ps = [
    { pal: TEAM.ARG, x0: 30, y: 156, sp: 9, ph: 0 },
    { pal: TEAM.FRA, x0: 52, y: 162, sp: 8, ph: 1 },
    { pal: TEAM.ARG, x0: 88, y: 167, sp: -7, ph: 1 },
    { pal: TEAM.FRA, x0: 108, y: 159, sp: -9, ph: 0 },
  ];
  const u = t - CUT.E1;
  return (
    <>
      <div style={{ position: "absolute", left: 0, right: 0, top: 70 * PX, height: 70 * PX, background: "linear-gradient(180deg, rgba(255,226,176,0) 0%, rgba(255,226,176,0.16) 55%, rgba(255,226,176,0.05) 100%)" }} />
      <Glow x={67} y={150} r={40} color="#FFE2B0" intensity={0.35} squash={0.5} />
      {ps.map((p, i) => {
        const x = p.x0 + Math.sin(u * 0.5 + i) * 10 + p.sp * Math.sin(u * 0.3);
        return <Lit key={i} s={spr[runPose(t, p.ph)]} pal={p.pal} x={x} y={p.y} lights={lights} ambient={0.2} scale={KIDS} flip={Math.cos(u * 0.5 + i) < 0} />;
      })}
      <Lit s={spr.ball} pal={TEAM.ARG} x={67 + Math.sin(u * 0.5 + 0.5) * 10} y={164} lights={lights} ambient={0.2} scale={KIDS} rim={false} />
    </>
  );
};
const LusailScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.E1, y: -820, z: -80 }, { t: T.lusail + 0.4, y: 40, z: -10, e: ease.cameraSoft }, { t: CUT.E2, y: 90, z: 90 }], 15, COVER_CAM);
  const sh = shake(t, T.empatDua, 22);
  return <StadiumShot cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y }} hero={false} confettiT={t >= T.empatDua ? t - T.empatDua : -1} mg={<FinalPlayers t={t} />} boost={1.05 + 0.3 * win(t, T.empatDua, T.empatDua + 0.8, 0.05, 0.6)} />;
};
const LusailHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.desember} b={T.lusail - 0.05} top={260}>
      <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${C.gold}`, padding: "16px 34px", textAlign: "center" }}>
        <div style={{ fontFamily: FONT.display, fontSize: 104, color: C.gold, lineHeight: 0.95 }}>FINAL PIALA DUNIA</div>
        <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, marginTop: 8 }}>DESEMBER 2022</div>
      </div>
    </Pop>
    <Pop t={t} a={T.lusail} b={T.argentina - 0.05} top={260}>
      <Chip text="LUSAIL · QATAR" size={52} />
    </Pop>
    <Pop t={t} a={T.argentina} b={T.adu - 0.05} top={260}>
      <Chip text="ARGENTINA JUARA PIALA DUNIA" color={C.gold} border={C.gold} size={46} />
    </Pop>
    <Pop t={t} a={T.adu} b={T.empatDua - 0.05} top={260}>
      <Chip text="ADU PENALTI" size={56} />
    </Pop>
    <Stamp t={t} a={T.empatDua} text="4–2" sub="ADU PENALTI" top={260} color={C.gold} rot={0} />
  </>
);

// ================================================================= E2 PARIS (stage + vote bars)
const VOTES = [
  { name: "MESSI", v: 462, at: () => T.p462, color: "#6FB2E0", x: STAGE.BARS[0] },
  { name: "HAALAND", v: 357, at: () => T.p357, color: C.ivory, x: STAGE.BARS[1] },
  { name: "MBAPPÉ", v: 270, at: () => T.p270, color: "#2A4BB0", x: STAGE.BARS[2] },
];
const stageLights = (t: number): LitLight[] => [
  { kind: "cone", x: 67, y: -60, r: 240, i: 1.7, angle: Math.PI / 2, spread: 0.3, color: "#FFE9C4" },
  { kind: "point", x: 190, y: 110, r: 80, i: 0.6 + 0.4 * seg(t, T.poin, T.poin + 0.6), color: "#CFE0FF" },
  bounce("#FFB070", 0.3),
];
const ParisScene: React.FC<{ t: number }> = ({ t }) => {
  const set = STAGE_SET();
  const spr = SPR();
  const lights = stageLights(t);
  const cam = camAt(t, [
    { t: CUT.E2, x: camX(67), y: -60, z: -40 },
    { t: T.kedelapan, x: camX(67), y: -80, z: 170, e: ease.cameraSoft },
    { t: T.poin, x: camX(70), y: -80, z: 190 },
    { t: T.p462 + 0.5, x: 980, y: -110, z: 60, e: ease.cameraSoft },
    { t: CUT.F, x: 1000, y: -120, z: 110 },
  ], 23);
  const sh = shake(t, T.kedelapan, 16);
  const opts = { ambient: 0.14, exposure: 1.1, dither: 0.4 };
  const P = STAGE.PODIUM;
  return (
    <CinematicCamera cam={{ ...cam, x: cam.x + sh.x, y: cam.y + sh.y, focus: 1000, aperture: 6 }}>
      <Layer z={1500} maxBlur={6}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        <div style={{ position: "absolute", left: 20 * PX, top: -30 * PX, ...pixLabel, fontSize: 40, color: C.gold, textShadow: `0 0 14px ${rgba(C.amber, 0.6)}` }}>AUDIRA · PARIS GALA</div>
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={lights} opts={opts} />
        <LightShaft id="paris" x={67} y={-60} angle={Math.PI / 2} length={210} spread={0.16} color="#FFE9C4" intensity={0.22} />
        <Glow x={67} y={P.y - P.h - 16} r={26} color={C.gold} intensity={0.55 + 0.35 * win(t, T.kedelapan, T.kedelapan + 0.8, 0.05, 0.6)} />
        <Lit s={spr.gold} pal={HERO_PAL} x={67} y={P.y - P.h} lights={lights} ambient={0.2} scale={2.4 * PX} />
        {VOTES.map((b, i) => {
          const h = Math.round((b.v / 462) * 70 * seg(t, b.at() - 0.05, b.at() + 0.6));
          if (t < b.at() - 0.05) return null;
          return (
            <div key={i}>
              <div style={{ position: "absolute", left: (b.x - 10) * PX, top: (STAGE.FLOOR_Y - h) * PX, width: 20 * PX, height: h * PX, background: b.color, boxShadow: `inset -16px 0 0 ${rgba(C.ink, 0.3)}, inset 0 8px 0 ${rgba("#FFFFFF", 0.35)}` }} />
              <div style={{ position: "absolute", left: (b.x - 16) * PX, top: (STAGE.FLOOR_Y - h - 22) * PX, width: 32 * PX, textAlign: "center" }}>
                <div style={{ fontFamily: FONT.display, fontSize: 84, color: i === 0 ? C.gold : C.ivory, lineHeight: 0.9 }}>{b.v}</div>
                <div style={{ ...pixLabel, fontSize: 30, color: C.ivory, marginTop: 6 }}>{b.name}</div>
              </div>
            </div>
          );
        })}
      </Layer>
      <Layer z={640} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};
const ParisHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.oktober} b={T.kedelapan - 0.05} top={260}>
      <Chip text="30 OKT 2023 · PARIS" color={C.gold} border={C.gold} size={52} />
    </Pop>
    {t < T.poin ? <Stamp t={t} a={T.kedelapan} text="KE-8" sub="BALLON D'OR" top={260} color={C.gold} rot={0} /> : null}
    <Pop t={t} a={T.poin} b={CUT.F} top={260}>
      <Chip text="POIN VOTING BALLON D'OR" size={44} />
    </Pop>
  </>
);

// ================================================================= F REKOR (arcade screen in the stadium)
const RECORD = [
  { n: "MESSI", v: 8, at: () => T.rekor, hi: true },
  { n: "RONALDO", v: 5, at: () => T.lima5, hi: false },
  { n: "CRUYFF", v: 3, at: () => T.cruyff, hi: false },
  { n: "PLATINI", v: 3, at: () => T.platini, hi: false },
  { n: "VAN BASTEN", v: 3, at: () => T.vanBasten, hi: false },
];
const CLUBS = ["BARCELONA", "PSG", "INTER MIAMI"];
const ArcadeScreen: React.FC<{ t: number }> = ({ t }) => {
  const x = 15, y = 22, w = 105, h = 96;
  const clubs = t >= T.messi2;
  return (
    <>
      <Glow x={x + w / 2} y={y + h / 2} r={70} color="#7FB8FF" intensity={0.3} squash={0.9} />
      <div style={{ position: "absolute", left: x * PX, top: y * PX, width: w * PX, height: h * PX, background: "#0B0E1A", border: `16px solid #2B2A33`, boxShadow: `0 0 0 6px ${C.ink}`, boxSizing: "border-box", padding: "26px 34px", overflow: "hidden" }}>
        <div style={{ ...pixLabel, fontSize: 40, color: C.gold, textAlign: "center" }}>{clubs ? "JUARA BERSAMA" : "REKOR BALLON D'OR"}</div>
        <div style={{ height: 4, background: rgba(C.gold, 0.5), margin: "18px 0" }} />
        {!clubs
          ? RECORD.map((r, i) => {
              const on = t >= r.at();
              return (
                <div key={i} style={{ display: "flex", justifyContent: "space-between", alignItems: "baseline", marginTop: 14, opacity: on ? 1 : 0.12 }}>
                  <div>
                    <div style={{ ...pixLabel, fontSize: r.hi ? 52 : 42, color: r.hi ? C.gold : C.ivory }}>{`${i + 1}. ${r.n}`}</div>
                    <div style={{ display: "flex", gap: 8, marginTop: 8 }}>
                      {Array.from({ length: r.v }, (_, k) => (
                        <div key={k} style={{ width: r.hi ? 34 : 26, height: r.hi ? 34 : 26, borderRadius: 4, background: C.gold, boxShadow: `inset -6px -6px 0 ${rgba(C.amber, 0.9)}, inset 5px 5px 0 ${rgba("#FFFFFF", 0.45)}` }} />
                      ))}
                    </div>
                  </div>
                  <div style={{ fontFamily: FONT.display, fontSize: r.hi ? 96 : 72, color: r.hi ? C.gold : C.ivory, lineHeight: 0.9 }}>{r.v}</div>
                </div>
              );
            })
          : CLUBS.map((c, i) => {
              const a = T.messi2 + 0.5 + i * 0.7;
              const on = t >= a;
              const blink = on && t < a + 0.3 && Math.floor((t - a) * 14) % 2 === 0;
              return (
                <div key={c} style={{ marginTop: 22, padding: "20px 0", textAlign: "center", border: `6px solid ${on ? GREEN : rgba(C.ivory, 0.2)}`, background: on ? rgba(GREEN, blink ? 0.45 : 0.18) : "transparent", ...pixLabel, fontSize: 54, color: on ? C.ivory : rgba(C.ivory, 0.25) }}>
                  {c}
                </div>
              );
            })}
        <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
        <div style={{ position: "absolute", left: 0, right: 0, height: 80, top: ((t * 70) % 860) - 80, background: "rgba(200,220,255,0.05)" }} />
      </div>
    </>
  );
};
const RekorScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.F, x: 0, y: -380, z: -60 }, { t: T.messi2, x: -20, y: -400, z: 110, e: ease.cameraSoft }, { t: CUT.OUT, x: -30, y: -410, z: 190 }], 25, COVER_CAM);
  return <StadiumShot cam={cam} hero={false} confettiT={-1} mg={<ArcadeScreen t={t} />} boost={0.95} />;
};
const RekorHud: React.FC<{ t: number }> = ({ t }) => (
  <Pop t={t} a={T.tigaKlub} b={CUT.OUT} top={260}>
    <Chip text="SATU-SATUNYA · 3 KLUB BERBEDA" color={GREEN} border={GREEN} size={44} />
  </Pop>
);

// ================================================================= OUT
const OutroKid: React.FC<{ t: number }> = ({ t }) => {
  const spr = SPR();
  const k = seg(t, CUT.OUT, T.lahir);
  const walking = k < 0.999;
  const lights: LitLight[] = [{ kind: "point", x: 50, y: 170, r: 60, i: 0.9, color: "#FFE2B0" }];
  return <Lit s={spr[walking ? runPose(t) : "stand"]} pal={TEAM.KID} x={lerp(-12, 26, k)} y={184} lights={lights} ambient={0.22} scale={1.3 * PX} />;
};
const OutScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.OUT, z: 120, y: 170 }, { t: T.lahir, z: 20, y: 190, e: ease.cameraSoft }, { t: 90, z: -60, y: 200 }], 17, COVER_CAM);
  return <StadiumShot cam={cam} confettiT={t >= T.lahir ? t - T.lahir : -1} boost={1.1 + 0.25 * win(t, T.lahir, T.lahir + 0.8, 0.05, 0.7)} mg={<OutroKid t={t} />} />;
};
const OutHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.meter} b={T.lahir - 0.05} top={260}>
      <Chip text="TINGGI 1,70 M" size={56} />
    </Pop>
    <Pop t={t} a={T.lahir} b={T.ikuti - 0.05} top={260}>
      <Chip text="8 BALON EMAS" color={C.gold} border={C.gold} size={64} />
    </Pop>
    <Pop t={t} a={T.ikuti} top={260}>
      <Chip text="IKUTI AUDIRA · FAKTA OLAHRAGA" color={GREEN} border={GREEN} size={44} />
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
    0.34 * win(t, 0.45, 0.75, 0.03, 0.25) +
    0.12 * win(t, T.dokter - 0.1, T.dokter + 0.1, 0.02, 0.15) +
    0.12 * win(t, T.padahal - 0.05, T.padahal + 0.15, 0.02, 0.15) +
    0.2 * win(t, T.tanggal, T.tanggal + 0.22, 0.02, 0.18) +
    0.24 * win(t, T.empatDua, T.empatDua + 0.22, 0.02, 0.18) +
    0.2 * win(t, T.kedelapan, T.kedelapan + 0.22, 0.02, 0.18) +
    0.16 * win(t, T.lahir, T.lahir + 0.25, 0.02, 0.2);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0A0D12 0%, #120D12 55%, #0D0809 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.h, transform: `scale(${k})`, transformOrigin: "0 0" }}>
        {sc === "A" && <HookScene t={t} />}
        {sc === "B" && <KonteksScene t={t} />}
        {sc === "C1" && <TerapiScene t={t} />}
        {sc === "C2" && <SerbetScene t={t} />}
        {sc === "D" && <TrofiScene t={t} />}
        {sc === "E1" && <LusailScene t={t} />}
        {sc === "E2" && <ParisScene t={t} />}
        {sc === "F" && <RekorScene t={t} />}
        {sc === "OUT" && <OutScene t={t} />}
        <Grade />
        <AbsoluteFill style={{ background: "radial-gradient(ellipse 34% 24% at 50% 47%, rgba(255,226,176,0.22) 0%, rgba(255,226,176,0.08) 55%, rgba(255,226,176,0) 100%)", mixBlendMode: "screen", pointerEvents: "none" }} />
        <Vignette strength={0.88} cy="47%" />
        <Grain frame={Math.floor(t * 60)} />
        <Exposure color="#FFF4DC" amount={flash} blend="screen" />
        {sc === "A" && <HookHud t={t} />}
        {sc === "B" && <KonteksHud t={t} />}
        {sc === "C1" && <TerapiHud t={t} />}
        {sc === "C2" && <SerbetHud t={t} />}
        {sc === "D" && <TrofiHud t={t} />}
        {sc === "E1" && <LusailHud t={t} />}
        {sc === "E2" && <ParisHud t={t} />}
        {sc === "F" && <RekorHud t={t} />}
        {sc === "OUT" && <OutHud t={t} />}
        <Wipe t={t} />
        <Captions t={t} />
      </div>
    </AbsoluteFill>
  );
};
