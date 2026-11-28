// EP51 film "Rekor Jordan" (PIXELSTORY). A 16-bit basketball game told in nine sets, every cut on a VO word:
//   A    HOOK     cover arena: the #23 hero flies to the rim, "6 KALI JUARA", stamp 6–0
//   B1   SHELF    trophy corridor: the hero runs past six niches, trophies 1991·1992·1993 drop in
//   B2   DIAMOND  baseball diamond at dusk: the same player swings a bat (retired to play baseball)
//   B3   SHELF    back in the corridor: 1996·1997·1998, counter JUARA FINAL 6/6, pull-back
//   C    STAGE    black stage under one gold spot: six Finals-MVP cups light up, bars JORDAN 6 vs LEBRON 4
//   D    ARCADE   game cabinet screen: 10 scoring-title pillars (7 in a row), career 30,1 and playoff 33,4
//   E1   BOARD    daytime scoreboard: 1995-96 BULLS 72–10, then 2015-16 WARRIORS 73–9, stamp REKOR PECAH
//   E2   RINGS    glass case: 6 red rings (Jordan) vs 11 blue rings (Russell)
//   F    VAULT    red vault: door number 0, three locks (JUARA, MVP FINAL, TANPA KALAH); one loss breaks it
//   G    PAYOFF   cover arena turned gold: trophies + cups in an arc behind the hero, stamp 0 KALAH
//   OUT  OUTRO    crane back down to the cover frame (loops to frame 0), then the AUDIRA card (Root)
// Facts on screen only from research/SOURCE_REGISTER.md. Players are generic sprites: no faces, no team marks.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, rgba } from "../../kits/pixelstory/core/palette.ts";
import { hash } from "../../kits/pixelstory/core/noise.ts";
import { ease } from "../../kits/pixelstory/core/motion.ts";
import { CinematicCamera, Layer, SCREEN, type CameraState } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { cameraAt, drift } from "../../kits/pixelstory/camera/path.ts";
import { AlbedoView, PX, SpriteView } from "../../kits/pixelstory/pixel/views.tsx";
import type { Palette, Sprite } from "../../kits/pixelstory/pixel/sprite.ts";
import { Exposure, Glow, Grade, Grain, Vignette } from "../../kits/pixelstory/lighting/overlays.tsx";
import { spriteGainAt, spriteLightsAt } from "../../kits/pixelstory/lighting/spriteLight.ts";
import { FONT, useFonts } from "../../kits/pixelstory/typography/fonts.ts";
import { ArenaShot, COVER_CAM, CoverText, arenaLights, type LitLight } from "./ArenaShot.tsx";
import { ballFill, HERO_PAL, mvpFill, PAL, playerFill, trophyFill, type Pose } from "./sprites.ts";
import { ARCADE, BOARD, CASE, DIAMOND, SHELF, STAGE, VAULT, arcade, dayBoard, diamond, ringCase, shelf, stage, vault } from "./sets.ts";
import { Captions, Chip, GREEN, NameCard, Pop, RED, Stamp, Wipe } from "./hud.tsx";
import { CUT, T, clamp, lerp, sceneAt, seg, win } from "./timing.ts";

// ---------------------------------------------------------------- caches (built once per tab)
const once = <X,>(make: () => X) => {
  let v: X | undefined;
  return () => (v ??= make());
};
const SHELF_SET = once(shelf);
const DIAMOND_SET = once(diamond);
const STAGE_SET = once(stage);
const ARCADE_SET = once(arcade);
const BOARD_SET = once(dayBoard);
const CASE_SET = once(ringCase);
const VAULT_SET = once(vault);
const SPR = once(() => ({
  run0: playerFill("run0"),
  run1: playerFill("run1"),
  stand: playerFill("stand"),
  swing: playerFill("swing"),
  ball: ballFill(),
  trophy: trophyFill(),
  mvp: mvpFill(),
}));
type SetLayers = ReturnType<typeof shelf>;

// ---------------------------------------------------------------- helpers
type Key = { t: number; e?: (k: number) => number } & Partial<CameraState>;
const camAt = (t: number, ks: Key[], seed = 1, base: CameraState = { ...COVER_CAM, aperture: 6 }): CameraState => {
  const c = cameraAt(t * 60, ks.map((k) => ({ ...k, f: k.t * 60 })), base);
  const d = drift(t * 60, seed);
  return { ...c, x: c.x + d.x, y: c.y + d.y, roll: c.roll + d.roll };
};
/** Camera pose that puts art point (ax, ay) at screen (sx, sy) with the mid layer (z 1000) at camera depth z. */
const aimCam = (ax: number, ay: number, z: number, sx = 540, sy = 900) => {
  const s = 1000 / (1000 - z);
  return { x: (540 + s * (ax * PX - 540) - sx) / s, y: (960 + s * (ay * PX - 960) - sy) / s, z };
};
/** Short shake after `at` (deterministic). */
const shake = (t: number, at: number, amp = 18, dur = 0.12) => {
  const k = t - at;
  if (k < 0 || k > dur) return { x: 0, y: 0 };
  const i = Math.floor((k * 60) / 2);
  const fall = 1 - k / dur;
  return { x: (hash(i * 3 + Math.floor(at * 10)) - 0.5) * 2 * amp * fall, y: (hash(i * 5 + 1) - 0.5) * 2 * amp * fall };
};
const addShake = (cam: CameraState, ...sh: { x: number; y: number }[]): CameraState => ({
  ...cam,
  x: cam.x + sh.reduce((a, s) => a + s.x, 0),
  y: cam.y + sh.reduce((a, s) => a + s.y, 0),
});
const runPose = (t: number, phase = 0): Pose => (Math.floor((t * 60) / 8 + phase) % 2 === 0 ? "run0" : "run1");
/** Piecewise-linear value through [t, v] points (constant speed between keys: no stop-and-go). */
const pwLin = (t: number, pts: [number, number][]) => {
  if (t <= pts[0][0]) return pts[0][1];
  for (let i = 0; i < pts.length - 1; i++) if (t < pts[i + 1][0]) return lerp(pts[i][1], pts[i + 1][1], (t - pts[i][0]) / (pts[i + 1][0] - pts[i][0]));
  return pts[pts.length - 1][1];
};
const pixLabel: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
const fmt1 = (v: number) => v.toFixed(1).replace(".", ",");
/** Warm bounce from below: keeps the near layer from reading as a black band. */
const bounce = (color = "#FFC27A", i = 0.3): LitLight => ({ kind: "point", x: 67, y: 206, r: 150, i, color });
const pt = (x: number, y: number, r: number, i: number, color: string): LitLight => ({ kind: "point", x, y, r, i, color });

/** Sprite lit by the set's lights (single rim from the lights only: no second cyan rim, PIXELSTORY mustApply). */
const Lit: React.FC<{ s: Sprite; pal: Palette; x: number; y: number; lights: LitLight[]; ambient: number; flip?: boolean; scale?: number; anchor?: { x: number; y: number } }> = ({
  s, pal, x, y, lights, ambient, flip, scale, anchor,
}) => (
  <SpriteView
    sprite={s}
    pal={pal}
    anchor={anchor ?? { x: Math.floor(s.w / 2), y: s.h - 1 }}
    x={x}
    y={y}
    flip={flip}
    scale={scale}
    lights={spriteLightsAt(lights, x, y - 12, { rim: 1, core: 0.3, width: 1 })}
    gain={spriteGainAt(lights, x, y - 12, ambient)}
  />
);

/** A painted three-layer set; `children` go in the midground, `back` over the back layer. */
const SetShot: React.FC<{ cam: CameraState; set: SetLayers; lights: LitLight[]; ambient: number; exposure?: number; nearAmbient?: number; back?: React.ReactNode; children?: React.ReactNode }> = ({
  cam, set, lights, ambient, exposure = 1.1, nearAmbient = 0.3, back, children,
}) => {
  const opts = { ambient, exposure, dither: 0.4 };
  return (
    <CinematicCamera cam={{ ...cam, focus: 1000, aperture: 6 }}>
      <Layer z={1500} maxBlur={5}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        {back}
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.mid} lights={lights} opts={opts} />
        {children}
      </Layer>
      <Layer z={640} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: nearAmbient, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};

/** Number "23" on a running player's shirt (text, not a team mark). */
const Shirt23: React.FC<{ x: number; feet: number; sc: number; size?: number }> = ({ x, feet, sc, size = 48 }) => (
  <div style={{ position: "absolute", left: (x - 8) * PX, top: (feet - 16 * sc) * PX, width: 16 * PX, textAlign: "center", fontFamily: FONT.display, fontSize: size, lineHeight: 1, color: "#FFF4DC", textShadow: `0 3px 0 ${rgba(C.ink, 0.7)}` }}>23</div>
);

// ================================================================= A HOOK
const HookScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: 0, x: 0, y: 0, z: 0 }, { t: CUT.B1, z: 120, y: 40, e: ease.cameraSoft }], 3, COVER_CAM);
  const k = seg(t, 0.4, CUT.B1);
  return <ArenaShot cam={addShake(cam, shake(t, T.kalah, 20))} heroDx={lerp(0, 6, k)} heroDy={lerp(0, -5, k)} boost={1 + 0.2 * win(t, 0.45, 0.9, 0.03, 0.4)} />;
};
const HookHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <CoverText o={1 - seg(t, T.enam2 - 0.4, T.enam2)} />
    <Pop t={t} a={T.enam2} b={T.nol - 0.05} top={260}>
      <Chip text="6 KALI JUARA" color={C.gold} border={C.gold} size={64} />
    </Pop>
    <Stamp t={t} a={T.nol} text="6–0" sub="SERI FINAL NBA" top={260} rot={0} />
  </>
);

// ================================================================= B1 / B3 SHELF
const TROPHY_AT = [T.y91, T.y92, T.y93, T.y96, T.y97, T.y98];
const YEARS = [1991, 1992, 1993, 1996, 1997, 1998];
const RUN: [number, number][] = [
  [CUT.B1, -2], [T.y91, 18], [T.y92, 52], [T.y93, 86], [CUT.B2, 96],
  [CUT.B3, 104], [T.y96, 120], [T.y97, 154], [T.y98, 186], [T.y98 + 0.4, 188],
];
const RUN_END = T.y98 + 0.4;
const HERO_SC = 2.0;
const HERO_FEET = 192;
const shelfCam = (t: number): CameraState => {
  const k = seg(t, RUN_END, CUT.C - 0.1);
  const cx = t < RUN_END ? pwLin(t, RUN) : lerp(188, 102, k);
  const a = aimCam(cx, 140, lerp(60, -190, k));
  const d = drift(t * 60, 21);
  return { ...COVER_CAM, ...a, x: a.x + d.x, y: a.y + d.y, roll: d.roll };
};
const ShelfScene: React.FC<{ t: number }> = ({ t }) => {
  const set = SHELF_SET();
  const spr = SPR();
  const cx = Math.min(pwLin(t, RUN), 188);
  const lights: LitLight[] = [
    ...TROPHY_AT.map((a, i) => pt(SHELF.slot(i), 118, 40, 1.15 * seg(t, a - 0.1, a + 0.25), "#FFD58A")),
    pt(cx, 60, 120, 0.4, "#FFE2B0"),
    bounce("#FFC27A", 0.3),
  ];
  const heroX = cx - 18;
  const pose: Pose = t < RUN_END ? runPose(t) : "stand";
  return (
    <SetShot cam={shelfCam(t)} set={set} lights={lights} ambient={0.12} exposure={1.12}>
      {TROPHY_AT.map((a, i) => {
        if (t < a) return null;
        const k = clamp((t - a) / 0.25);
        const drop = Math.round((1 - k) * (1 - k) * -18);
        const x = SHELF.slot(i);
        return (
          <React.Fragment key={i}>
            <Glow x={x} y={SHELF.Y - 18} r={22} color={C.gold} intensity={0.45 + 0.4 * win(t, a, a + 0.6, 0.05, 0.5)} />
            <Lit s={spr.trophy} pal={PAL.HERO} x={x} y={SHELF.Y + drop} lights={lights} ambient={0.18} scale={2.1 * PX} />
          </React.Fragment>
        );
      })}
      {YEARS.map((y, i) => (
        <div key={y} style={{ ...pixLabel, position: "absolute", left: (SHELF.slot(i) - 12) * PX, top: SHELF.PLAQUE_Y * PX + 6, width: 24 * PX, textAlign: "center", fontSize: 40, color: t >= TROPHY_AT[i] ? C.ink : rgba(C.ink, 0.35) }}>
          {y}
        </div>
      ))}
      <Lit s={spr[pose]} pal={PAL.HERO} x={heroX} y={HERO_FEET} lights={lights} ambient={0.2} scale={HERO_SC * PX} />
      <Shirt23 x={heroX} feet={HERO_FEET} sc={HERO_SC} />
    </SetShot>
  );
};
const TitleCounter: React.FC<{ t: number }> = ({ t }) => {
  const n = TROPHY_AT.filter((a) => t >= a).length;
  const blink = t >= T.y98 && t < T.y98 + 0.6 && Math.floor((t - T.y98) * 10) % 2 === 0;
  return (
    <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${C.gold}`, padding: "14px 24px", display: "flex", alignItems: "center", gap: 20 }}>
      <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, fontWeight: 700 }}>{`JUARA FINAL ${n}/6`}</div>
      <div style={{ display: "flex", gap: 8 }}>
        {Array.from({ length: 6 }, (_, i) => (
          <div key={i} style={{ width: 34, height: 44, background: i < n ? (blink ? "#FFF4DC" : C.gold) : rgba(C.ivory, 0.15), boxShadow: i < n ? `inset -6px -6px 0 ${rgba(C.amber, 0.9)}` : undefined }} />
        ))}
      </div>
    </div>
  );
};
const ShelfHud: React.FC<{ t: number; b3: boolean }> = ({ t, b3 }) => (
  <>
    {!b3 ? (
      <Pop t={t} a={T.michael} b={T.juaraJ - 0.05} top={260}>
        <NameCard name="MICHAEL JORDAN" role="CHICAGO BULLS · #23" />
      </Pop>
    ) : null}
    <Pop t={t} a={b3 ? CUT.B3 - 0.3 : T.juaraJ} b={b3 ? CUT.C : CUT.B2} top={260}>
      <TitleCounter t={t} />
    </Pop>
  </>
);

// ================================================================= B2 DIAMOND
const DiamondScene: React.FC<{ t: number }> = ({ t }) => {
  const set = DIAMOND_SET();
  const spr = SPR();
  const lights: LitLight[] = [pt(30, 70, 220, 1.3, "#FFB060"), pt(140, 20, 160, 0.3, "#9FB8FF"), bounce("#FFB060", 0.3)];
  const a = aimCam(54, 165, lerp(100, 130, seg(t, CUT.B2, CUT.B3)));
  const d = drift(t * 60, 13);
  const whip = 500 * (1 - seg(t, CUT.B2, CUT.B2 + 0.35));
  const cam: CameraState = { ...COVER_CAM, ...a, x: a.x + d.x + whip, y: a.y + d.y, roll: d.roll };
  const B = DIAMOND.BAT;
  const swung = t >= T.bisbol;
  const sc = 2.4;
  // bat: resting over the shoulder, then a fast sweep through the zone
  const ang = swung ? lerp(-130, 160, clamp((t - T.bisbol) / 0.15)) : -130 + 4 * Math.sin(t * 3);
  const hands = { x: B.x + 2, y: B.y - 15 * sc };
  // ball: pitched in from the right, then hit to the upper right
  const pitch = clamp((t - (T.bisbol - 0.5)) / 0.5);
  const hit = clamp((t - T.bisbol - 0.05) / 1.2);
  const ball = swung ? { x: lerp(hands.x + 6, 175, hit), y: lerp(hands.y, 40, hit) - Math.sin(hit * Math.PI) * 30 } : { x: lerp(115, hands.x + 6, pitch), y: lerp(150, hands.y, pitch) };
  return (
    <SetShot cam={cam} set={set} lights={lights} ambient={0.26} exposure={1.08} back={<Glow x={30} y={70} r={30} color="#FFB060" intensity={0.7} />}>
      <Glow x={B.x} y={B.y - 30} r={30} color="#FFB060" intensity={0.25} squash={0.6} />
      <Lit s={swung ? spr.swing : spr.stand} pal={PAL.BAT} x={B.x} y={B.y} lights={lights} ambient={0.26} scale={sc * PX} />
      <div style={{ position: "absolute", left: hands.x * PX, top: hands.y * PX - 8, width: 22 * PX, height: 16, background: "#B07A44", boxShadow: `inset 0 -5px 0 #6E4422`, transformOrigin: "0 50%", transform: `rotate(${ang}deg)` }} />
      {pitch > 0 && hit < 1 ? <Lit s={spr.ball} pal={{ ...HERO_PAL, a: "#F3E6CC", A: "#C8202E", e: "#FFFFFF" }} x={ball.x} y={ball.y} lights={lights} ambient={0.4} scale={sc * PX} /> : null}
    </SetShot>
  );
};
const DiamondHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.pensiun} b={T.kembali - 0.05} top={260}>
      <Chip text="PENSIUN · MAIN BISBOL" color={C.gold} border={C.amber} size={52} />
    </Pop>
    <Pop t={t} a={T.kembali} b={CUT.B3} top={260}>
      <Chip text="KEMBALI KE NBA" color={GREEN} border={GREEN} size={56} />
    </Pop>
  </>
);

// ================================================================= C STAGE (Finals MVP)
const CUP_AT = (i: number) => T.enamMvp + i * 0.5;
const Bar: React.FC<{ t: number; a: number; x: number; h: number; color: string; n: string; name: string; dim?: boolean }> = ({ t, a, x, h, color, n, name, dim }) => {
  if (t < a) return null;
  const k = seg(t, a, a + 0.6);
  const top = STAGE.FLOOR_Y - h * k;
  return (
    <>
      <div style={{ position: "absolute", left: (x - 10) * PX, top: top * PX, width: 20 * PX, height: h * k * PX, background: color, opacity: dim ? 0.7 : 1, boxShadow: `inset -14px 0 0 ${rgba(C.ink, 0.3)}, inset 10px 0 0 ${rgba("#FFFFFF", 0.25)}${dim ? "" : `, 0 0 40px ${rgba(color, 0.6)}`}` }} />
      <div style={{ position: "absolute", left: (x - 14) * PX, top: (top - 13) * PX, width: 28 * PX, textAlign: "center", fontFamily: FONT.display, fontSize: 84, lineHeight: 1, color: dim ? C.ivoryDim : C.ivory, opacity: k }}>{n}</div>
      <div style={{ ...pixLabel, position: "absolute", left: (x - 15) * PX, top: (STAGE.FLOOR_Y + 3) * PX, width: 30 * PX, textAlign: "center", fontSize: 40, color: dim ? C.ivoryDim : C.ivory, opacity: k }}>{name}</div>
    </>
  );
};
const StageScene: React.FC<{ t: number }> = ({ t }) => {
  const set = STAGE_SET();
  const spr = SPR();
  const cupY = STAGE.FLOOR_Y - 14;
  const lights: LitLight[] = [
    { kind: "cone", x: 67, y: -60, r: 230, i: 1.4, angle: Math.PI / 2, spread: 0.42, color: "#FFD58A" },
    ...Array.from({ length: 6 }, (_, i) => pt(STAGE.slot(i), cupY - 10, 22, 0.9 * seg(t, CUP_AT(i), CUP_AT(i) + 0.3), "#FFE2B0")),
    pt(199, 110, 60, 0.6 * seg(t, T.lebron, T.lebron + 0.4), "#FF8A7A"),
    bounce("#FFC27A", 0.24),
  ];
  const cam = camAt(t, [
    { t: CUT.C, ...aimCam(67, 80, -100) },
    { t: T.enamMvp, ...aimCam(67, 128, 100), e: ease.cameraSoft },
    { t: T.lebron - 0.3, ...aimCam(72, 128, 140), e: ease.cameraSoft },
    { t: T.lebron + 0.4, ...aimCam(199, 130, 40), e: ease.cameraSoft },
    { t: CUT.D, ...aimCam(199, 128, 80) },
  ], 31);
  return (
    <SetShot cam={cam} set={set} lights={lights} ambient={0.1} exposure={1.12} nearAmbient={0.24}>
      {Array.from({ length: 6 }, (_, i) => {
        const on = seg(t, CUP_AT(i), CUP_AT(i) + 0.3);
        return (
          <React.Fragment key={i}>
            {on > 0 ? <Glow x={STAGE.slot(i)} y={cupY - 10} r={16} color={C.gold} intensity={0.5 * on + 0.3 * win(t, CUP_AT(i), CUP_AT(i) + 0.5, 0.05, 0.4)} /> : null}
            <Lit s={spr.mvp} pal={PAL.HERO} x={STAGE.slot(i)} y={cupY} lights={lights} ambient={0.08} scale={1.6 * PX} />
          </React.Fragment>
        );
      })}
      <Bar t={t} a={T.lebron} x={STAGE.BARS[0]} h={72} color={RED} n="6" name="JORDAN" />
      <Bar t={t} a={T.lebron + 0.7} x={STAGE.BARS[1]} h={48} color="#7E8FB0" n="4" name="LEBRON" dim />
      {t >= T.lebron ? <div style={{ ...pixLabel, position: "absolute", left: 169 * PX, top: (STAGE.FLOOR_Y + 10) * PX, width: 60 * PX, textAlign: "center", fontSize: 40, color: C.ivoryDim, opacity: seg(t, T.lebron, T.lebron + 0.4) }}>PER NOV 2026</div> : null}
    </SetShot>
  );
};
const StageHud: React.FC<{ t: number }> = ({ t }) => {
  const n = Array.from({ length: 6 }, (_, i) => CUP_AT(i)).filter((a) => t >= a).length;
  return (
    <>
      <Pop t={t} a={T.pemain} b={T.enamMvp - 0.05} top={260}>
        <Chip text="PEMAIN TERBAIK FINAL = MVP FINAL" size={46} border={C.gold} />
      </Pop>
      <Pop t={t} a={T.enamMvp} b={T.lebron - 0.05} top={260}>
        <div style={{ background: rgba(C.ink, 0.86), border: `6px solid ${C.gold}`, padding: "10px 28px", display: "flex", alignItems: "baseline", gap: 18 }}>
          <div style={{ ...pixLabel, fontSize: 44, color: C.ivory, fontWeight: 700 }}>MVP FINAL</div>
          <div style={{ fontFamily: FONT.display, fontSize: 110, color: C.gold, lineHeight: 0.9 }}>{`×${n}`}</div>
        </div>
      </Pop>
      <Pop t={t} a={T.rekor} b={T.lebron - 0.05} top={430}>
        <Chip text="REKOR NBA" color={C.gold} border={C.gold} size={56} />
      </Pop>
    </>
  );
};

// ================================================================= D ARCADE (scoring)
const ArcadeScreen: React.FC<{ t: number }> = ({ t }) => {
  const S = ARCADE.SCREEN;
  const phase = t < T.rata ? 1 : t < T.playoff ? 2 : 3;
  const center: React.CSSProperties = { display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" };
  return (
    <div style={{ position: "absolute", left: S.x * PX, top: S.y * PX, width: S.w * PX, height: S.h * PX, overflow: "hidden", background: "radial-gradient(ellipse at 50% 40%, #12303A 0%, #08141A 70%)", boxShadow: `inset 0 0 60px ${rgba("#7FE0FF", 0.25)}` }}>
      <div style={{ position: "absolute", inset: "40px 30px", ...center }}>
        {phase === 1 ? (
          <>
            <div style={{ ...pixLabel, fontSize: 52, color: C.gold, fontWeight: 700 }}>TOP SKOR NBA</div>
            <div style={{ fontFamily: FONT.display, fontSize: 150, color: t >= T.sepuluh ? C.ivory : rgba(C.ivory, 0.2), lineHeight: 1, marginTop: 16 }}>
              {`${Array.from({ length: 10 }, (_, i) => T.sepuluh + i * 0.12).filter((a) => t >= a).length}×`}
            </div>
            <div style={{ position: "relative", width: 680, height: 380, marginTop: 20 }}>
              {Array.from({ length: 10 }, (_, i) => {
                const k = seg(t, T.sepuluh + i * 0.12, T.sepuluh + i * 0.12 + 0.35);
                const h = (300 + (i % 3) * 25) * k;
                return <div key={i} style={{ position: "absolute", left: i * 68 + 8, bottom: 0, width: 52, height: h, background: C.gold, boxShadow: `inset -10px 0 0 ${rgba(C.amber, 0.9)}, inset 6px 0 0 ${rgba("#FFFFFF", 0.4)}` }} />;
              })}
              {t >= T.beruntun ? (
                <div style={{ ...pixLabel, position: "absolute", left: 0, width: 7 * 68, top: 10, padding: "10px 0", textAlign: "center", fontSize: 40, fontWeight: 700, color: C.ivory, background: RED, transform: `scaleX(${seg(t, T.beruntun, T.beruntun + 0.3)})`, transformOrigin: "0 50%" }}>7 BERUNTUN</div>
              ) : null}
            </div>
          </>
        ) : phase === 2 ? (
          <>
            <div style={{ ...pixLabel, fontSize: 48, color: C.gold, fontWeight: 700, marginTop: 40 }}>RATA-RATA KARIER</div>
            <div style={{ fontFamily: FONT.display, fontSize: 230, color: C.ivory, lineHeight: 1, marginTop: 30 }}>{fmt1(30.1 * seg(t, T.p301, T.p301 + 1.1))}</div>
            <div style={{ ...pixLabel, fontSize: 44, color: C.ivory, marginTop: 10 }}>POIN PER LAGA</div>
            {t >= T.tertinggi ? (
              <div style={{ ...pixLabel, fontSize: 40, color: C.ink, background: GREEN, padding: "14px 18px", marginTop: 50, whiteSpace: "normal", lineHeight: 1.2, transform: `scale(${seg(t, T.tertinggi, T.tertinggi + 0.2)})` }}>TERTINGGI SEPANJANG SEJARAH</div>
            ) : null}
          </>
        ) : (
          <>
            <div style={{ ...pixLabel, fontSize: 64, color: RED, fontWeight: 700, marginTop: 40 }}>PLAYOFF</div>
            <div style={{ fontFamily: FONT.display, fontSize: 230, color: C.gold, lineHeight: 1, marginTop: 30 }}>{fmt1(33.4 * seg(t, T.playoff + 0.1, T.p334))}</div>
            <div style={{ ...pixLabel, fontSize: 44, color: C.ivory, marginTop: 10 }}>POIN PER LAGA</div>
          </>
        )}
      </div>
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.3) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
      <div style={{ position: "absolute", left: 0, right: 0, height: 80, top: ((t * 70) % 900) - 80, background: "rgba(200,240,255,0.05)" }} />
    </div>
  );
};
const ArcadeScene: React.FC<{ t: number }> = ({ t }) => {
  const set = ARCADE_SET();
  const lights: LitLight[] = [pt(67, 82, 100, 1.0, "#7FE0FF"), pt(67, 12, 50, 0.6, "#FF6A5A"), bounce("#7FE0FF", 0.22)];
  const cam = camAt(t, [
    { t: CUT.D, ...aimCam(67, 82, -150) },
    { t: T.sepuluh, ...aimCam(67, 82, 100, 540, 860), e: ease.cameraSoft },
    { t: CUT.E1, ...aimCam(67, 82, 140, 540, 860) },
  ], 41);
  return (
    <SetShot cam={addShake(cam, shake(t, T.p334, 18))} set={set} lights={lights} ambient={0.12} exposure={1.1}>
      <Glow x={67} y={82} r={70} color="#7FE0FF" intensity={0.22} squash={0.9} />
      <ArcadeScreen t={t} />
      <div style={{ ...pixLabel, position: "absolute", left: (ARCADE.SCREEN.x - 12) * PX, top: (ARCADE.SCREEN.y - 20) * PX, width: (ARCADE.SCREEN.w + 24) * PX, textAlign: "center", fontSize: 48, fontWeight: 700, color: C.gold, textShadow: `0 0 18px ${rgba(C.amber, 0.8)}` }}>AUDIRA ARCADE</div>
    </SetShot>
  );
};

// ================================================================= E1 DAY BOARD (72–10 vs 73–9)
const count = (t: number, a: number, v: number, dur = 0.9) => Math.round(v * seg(t, a, a + dur));
const Board: React.FC<{ t: number }> = ({ t }) => {
  const B = BOARD;
  const slide = 1 - seg(t, T.golden, T.golden + 0.4);
  const center: React.CSSProperties = { position: "absolute", left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", textAlign: "center" };
  const blink = t < T.musim && Math.floor((t - T.tapi) * 4) % 2 === 1;
  return (
    <div style={{ position: "absolute", left: B.x * PX, top: B.y * PX, width: B.w * PX, height: B.h * PX, overflow: "hidden", background: "#0B0E16" }}>
      <div style={{ ...center, top: 50 }}>
        <div style={{ ...pixLabel, fontSize: 60, fontWeight: 700, color: t < T.musim ? C.gold : C.ivoryDim, opacity: blink ? 0.35 : 1 }}>REKOR ABADI?</div>
        {t >= T.musim ? <div style={{ fontFamily: FONT.display, fontSize: 130, color: C.ivory, lineHeight: 1, marginTop: 40 }}>1995-96</div> : null}
        {t >= T.bulls ? <div style={{ ...pixLabel, fontSize: 72, fontWeight: 700, color: RED, marginTop: 24 }}>BULLS</div> : null}
        {t >= T.w72 ? <div style={{ fontFamily: FONT.display, fontSize: 220, color: C.gold, lineHeight: 1, marginTop: 20 }}>{`${count(t, T.w72, 72)}–${count(t, T.w72, 10)}`}</div> : null}
        {t >= T.duaPuluh ? <div style={{ ...pixLabel, fontSize: 40, color: C.ivory, marginTop: 20 }}>+20 TAHUN</div> : null}
      </div>
      {t >= T.golden ? (
        <div style={{ position: "absolute", inset: 0, background: "#13306A", transform: `translateX(${slide * 100}%)`, borderLeft: `14px solid #6FA8FF` }}>
          <div style={{ ...center, top: 120 }}>
            <div style={{ fontFamily: FONT.display, fontSize: 130, color: C.ivory, lineHeight: 1 }}>2015-16</div>
            <div style={{ ...pixLabel, fontSize: 64, fontWeight: 700, color: "#9FC4FF", marginTop: 24 }}>WARRIORS</div>
            {t >= T.w73 - 0.3 ? <div style={{ fontFamily: FONT.display, fontSize: 240, color: "#FFF4DC", lineHeight: 1, marginTop: 30, textShadow: `0 0 30px ${rgba(C.gold, 0.7)}` }}>{`${count(t, T.w73 - 0.3, 73, 0.45)}–${count(t, T.w73 - 0.3, 9, 0.45)}`}</div> : null}
          </div>
        </div>
      ) : null}
      <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.25) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
    </div>
  );
};
const BoardScene: React.FC<{ t: number }> = ({ t }) => {
  const set = BOARD_SET();
  const lights: LitLight[] = [pt(150, -40, 300, 1.4, "#FFF4DC"), pt(67, 90, 80, 0.5, "#9FD0FF"), bounce("#FFE2B0", 0.3)];
  const cam = camAt(t, [
    { t: CUT.E1, ...aimCam(60, 92, 60) },
    { t: T.golden + 0.5, ...aimCam(76, 92, 90), e: ease.cameraSoft },
    { t: CUT.E2, ...aimCam(76, 92, 110) },
  ], 51);
  return (
    <SetShot cam={addShake(cam, shake(t, T.w73 + 0.35, 20))} set={set} lights={lights} ambient={0.35} exposure={1.05} nearAmbient={0.4} back={<Glow x={150} y={-30} r={40} color="#FFF4DC" intensity={0.6} />}>
      <Board t={t} />
    </SetShot>
  );
};
const BoardHud: React.FC<{ t: number }> = ({ t }) => <Stamp t={t} a={T.w73 + 0.35} text="REKOR PECAH" top={260} color={RED} rot={0} />;

// ================================================================= E2 RING CASE (6 vs 11)
const Ring: React.FC<{ t: number; a: number; x: number; y: number; color: string }> = ({ t, a, x, y, color }) => {
  if (t < a) return null;
  const k = clamp((t - a) / 0.2);
  const s = k < 0.6 ? (k / 0.6) * 1.15 : 1.15 - ((k - 0.6) / 0.4) * 0.15;
  return <div style={{ position: "absolute", left: x * PX, top: y * PX, width: 7 * PX, height: 7 * PX, boxSizing: "border-box", borderRadius: "50%", border: `14px solid ${color}`, boxShadow: `0 0 24px ${rgba(color, 0.7)}, inset 0 0 0 3px ${rgba("#FFFFFF", 0.35)}`, transform: `scale(${s})` }} />;
};
const RingScene: React.FC<{ t: number }> = ({ t }) => {
  const set = CASE_SET();
  const lights: LitLight[] = [pt(67, 60, 140, 1.1, "#FFF0D0"), pt(40, CASE.ROW1 - 8, 50, 0.5 * seg(t, T.danR, T.danR + 0.5), "#FF8A7A"), pt(67, CASE.ROW2 - 8, 70, 0.5 * seg(t, T.bill, T.bill + 0.8), "#8AB8FF"), bounce("#FFC27A", 0.26)];
  const cam = camAt(t, [{ t: CUT.E2, ...aimCam(66, 122, 15) }, { t: CUT.F, ...aimCam(67, 124, 40) }], 61);
  return (
    <SetShot cam={cam} set={set} lights={lights} ambient={0.16} exposure={1.1}>
      <div style={{ ...pixLabel, position: "absolute", left: 8 * PX, top: 86 * PX, fontSize: 40, fontWeight: 700, color: "#FF6A6A" }}>JORDAN · 6</div>
      <div style={{ ...pixLabel, position: "absolute", left: 8 * PX, top: 132 * PX, fontSize: 40, fontWeight: 700, color: "#8AB8FF", opacity: seg(t, T.bill, T.bill + 0.3) }}>RUSSELL · 11</div>
      {Array.from({ length: 6 }, (_, i) => <Ring key={`j${i}`} t={t} a={T.danR + i * 0.09} x={8 + i * 11} y={CASE.ROW1 - 7} color={RED} />)}
      {Array.from({ length: 11 }, (_, i) => <Ring key={`r${i}`} t={t} a={T.bill + i * 0.07} x={8 + i * 11} y={CASE.ROW2 - 7} color="#3D6FE0" />)}
    </SetShot>
  );
};
const RingHud: React.FC<{ t: number }> = ({ t }) => (
  <Pop t={t} a={T.sebelas} b={CUT.F} top={260}>
    <Chip text="11 CINCIN > 6 CINCIN" color="#8AB8FF" border="#3D6FE0" size={52} />
  </Pop>
);

// ================================================================= F VAULT (the combination)
const LOCKS = [
  { label: "JUARA", at: () => T.juaraK },
  { label: "MVP\nFINAL", at: () => T.terbaik },
  { label: "TANPA\nKALAH", at: () => CUT.G - 0.3 },
];
const lost = (t: number) => t >= T.kalahK && t < CUT.G - 0.3;
const Lock: React.FC<{ t: number; i: number }> = ({ t, i }) => {
  const L = LOCKS[i];
  const x = VAULT.LOCKS[i];
  const secured = t >= L.at();
  const broken = i === 2 && lost(t);
  const shiver = i === 2 && t >= T.sekali && t < T.kalahK ? Math.sin(t * 70) * 6 : 0;
  const lift = broken ? 7 : secured ? 4 * (1 - seg(t, L.at(), L.at() + 0.2)) : 4;
  const color = broken ? RED : secured ? C.gold : "#8A8F99";
  return (
    <div style={{ position: "absolute", left: 0, top: 0, transform: `translateX(${shiver}px)` }}>
      <div style={{ position: "absolute", left: (x - 7) * PX, top: (VAULT.LOCK_Y - 26 - 14 - lift) * PX, width: 14 * PX, height: 18 * PX, boxSizing: "border-box", border: `14px solid ${color}`, borderBottom: "none", borderRadius: "56px 56px 0 0", transformOrigin: "100% 100%", transform: broken ? "rotate(28deg)" : undefined, boxShadow: secured && !broken ? `0 0 26px ${rgba(GREEN, 0.55)}` : undefined }} />
      <div style={{ ...pixLabel, position: "absolute", left: (x - 13) * PX, top: (VAULT.LOCK_Y - 20) * PX, width: 26 * PX, textAlign: "center", fontSize: 40, lineHeight: 1.1, letterSpacing: "0.02em", fontWeight: 700, color: broken ? RED : secured ? C.gold : C.ivoryDim }}>{L.label}</div>
    </div>
  );
};
const VaultScene: React.FC<{ t: number }> = ({ t }) => {
  const set = VAULT_SET();
  const D = VAULT.DOOR;
  const lights: LitLight[] = [
    pt(D.x, D.y, 160, 0.6, "#FF5A4A"),
    pt(67, 120, 90, 0.9, "#FFE2B0"),
    ...VAULT.LOCKS.map((x, i) => pt(x, VAULT.LOCK_Y - 20, 26, i === 2 && lost(t) ? 1.0 : t >= LOCKS[i].at() ? 0.9 : 0.2, i === 2 && lost(t) ? "#FF3A3A" : "#FFE08A")),
    bounce("#FF7A5A", 0.2),
  ];
  const cam = camAt(t, [
    { t: CUT.F, ...aimCam(67, 110, 0) },
    { t: T.enamK3, ...aimCam(67, 118, 60), e: ease.cameraSoft },
    { t: T.sekali, ...aimCam(100, 150, 160), roll: 1.5, e: ease.cameraSoft },
    { t: CUT.G, ...aimCam(96, 146, 180), roll: 1.5 },
  ], 71);
  const num = lost(t) ? "1" : "0";
  const s = t >= T.enamK1 ? Math.min(1, clamp((t - T.enamK1) / 0.25) * 1.08) : 0;
  return (
    <SetShot cam={addShake(cam, shake(t, T.kalahK, 22))} set={set} lights={lights} ambient={0.1} exposure={1.12} nearAmbient={0.2}>
      {s > 0 ? (
        <div style={{ position: "absolute", left: (D.x - 30) * PX, top: (D.y - 20) * PX, width: 60 * PX, textAlign: "center", fontFamily: FONT.display, fontSize: 260, lineHeight: 1, color: lost(t) ? RED : C.ivory, textShadow: `0 0 40px ${rgba(lost(t) ? RED : C.gold, 0.6)}, 0 8px 0 ${C.ink}`, transform: `scale(${s})` }}>{num}</div>
      ) : null}
      {lost(t) ? (
        <svg style={{ position: "absolute", left: (D.x - 40) * PX, top: (D.y - 40) * PX }} width={80 * PX} height={80 * PX} viewBox="0 0 80 80">
          <polyline points="6,12 22,26 18,34 34,40 30,50 48,56 44,64 70,74" fill="none" stroke={RED} strokeWidth={1.6} />
        </svg>
      ) : null}
      {[0, 1, 2].map((i) => <Lock key={i} t={t} i={i} />)}
    </SetShot>
  );
};
const VaultHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.enamK1} b={T.enamK2 - 0.02} top={260}>
      <Chip text="6 FINAL" size={56} border={C.gold} />
    </Pop>
    <Pop t={t} a={T.enamK2} b={T.enamK3 - 0.02} top={260}>
      <Chip text="6 FINAL + 6 JUARA" size={52} border={C.gold} />
    </Pop>
    <Pop t={t} a={T.enamK3} b={T.kalahK - 0.02} top={260}>
      <Chip text="6 FINAL + 6 JUARA + 6 MVP" size={48} color={C.gold} border={C.gold} />
    </Pop>
    <Pop t={t} a={T.kalahK} b={CUT.G} top={260}>
      <Chip text="6 FINAL + 6 JUARA + 6 MVP + 0 KALAH" size={44} color={C.gold} border={RED} />
    </Pop>
  </>
);

// ================================================================= G PAYOFF + OUT (cover arena)
const arc = (i: number, rx: number, ry: number, cy: number) => {
  const a = (Math.PI * (i + 0.5)) / 6;
  return { x: 67 - Math.cos(a) * rx, y: cy - Math.sin(a) * ry };
};
const PayoffBehind: React.FC<{ t: number; gold: number }> = ({ t, gold }) => {
  const spr = SPR();
  const lights = arenaLights(1, gold);
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const a = T.sampai + 0.4 + 0.15 * i;
        if (t < a) return null;
        const p = arc(i, 55, 10, 160);
        const drop = Math.round((1 - clamp((t - a) / 0.25)) ** 2 * -14);
        return (
          <React.Fragment key={`t${i}`}>
            <Glow x={p.x} y={p.y - 14} r={16} color={C.gold} intensity={0.4} />
            <Lit s={spr.trophy} pal={PAL.HERO} x={p.x} y={p.y + drop} lights={lights} ambient={0.25} scale={1.6 * PX} />
          </React.Fragment>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => {
        const a = T.enamP + 0.12 * i;
        if (t < a) return null;
        const p = arc(i, 40, 6, 168);
        const drop = Math.round((1 - clamp((t - a) / 0.25)) ** 2 * -12);
        return <Lit key={`m${i}`} s={spr.mvp} pal={PAL.HERO} x={p.x} y={p.y + drop} lights={lights} ambient={0.25} scale={1.4 * PX} />;
      })}
    </>
  );
};
const PayoffScene: React.FC<{ t: number }> = ({ t }) => {
  const gold = seg(t, CUT.G, CUT.G + 1);
  const cam = camAt(t, [{ t: CUT.G, z: 80, y: 60 }, { t: CUT.OUT, z: -200, y: -40, e: ease.cameraSoft }], 81, COVER_CAM);
  return <ArenaShot cam={addShake(cam, shake(t, T.kalahP, 20))} gold={gold} confettiT={t - CUT.G} boost={1.1 + 0.25 * win(t, T.kalahP, T.kalahP + 0.8, 0.05, 0.7)} behind={<PayoffBehind t={t} gold={gold} />} />;
};
const PayoffHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.enamP} top={260}>
      <Chip text="6 FINAL · 6 JUARA · 6 MVP FINAL" color={C.gold} border={C.gold} size={46} />
    </Pop>
    <Stamp t={t} a={T.kalahP} text="0 KALAH" top={470} color={RED} rot={0} />
  </>
);
const OutScene: React.FC<{ t: number }> = ({ t }) => {
  const cam = camAt(t, [{ t: CUT.OUT, z: -200, y: -40 }, { t: T.ingat, x: 0, y: 0, z: 0, e: ease.cameraSoft }], 81, COVER_CAM);
  const gold = 1 - seg(t, CUT.OUT, T.ingat);
  return <ArenaShot cam={cam} gold={gold} confettiT={(t - CUT.OUT) * 0.5 + (CUT.OUT - CUT.G)} behind={gold > 0.02 ? <PayoffBehind t={t} gold={gold} /> : null} />;
};
const OutHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Pop t={t} a={T.ikuti} b={T.danO - 0.05} top={260}>
      <Chip text="IKUTI AUDIRA · SPORT FACTS" color={GREEN} border={GREEN} size={46} />
    </Pop>
    <CoverText o={seg(t, T.ingat, T.ingat + 0.6)} />
  </>
);

// ================================================================= film
const flashAt = (t: number, at: number, amt: number) => amt * win(t, at, at + 0.22, 0.02, 0.18);
export const Film: React.FC = () => {
  useFonts();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const k = width / SCREEN.w;
  const sc = sceneAt(t);
  const flash =
    0.3 * win(t, 0.45, 0.75, 0.03, 0.25) +
    flashAt(t, T.nol, 0.22) +
    flashAt(t, T.kalah, 0.18) +
    flashAt(t, T.y98, 0.18) +
    flashAt(t, T.rekor, 0.16) +
    flashAt(t, T.p334, 0.2) +
    flashAt(t, T.w73, 0.2) +
    flashAt(t, T.kalahK, 0.22) +
    flashAt(t, T.kalahP, 0.24);
  return (
    <AbsoluteFill style={{ background: "linear-gradient(180deg, #0A0D12 0%, #120D12 55%, #0D0809 100%)", overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: SCREEN.w, height: SCREEN.h, transform: `scale(${k})`, transformOrigin: "0 0", filter: "brightness(0.96)" }}>
        {sc === "A" && <HookScene t={t} />}
        {(sc === "B1" || sc === "B3") && <ShelfScene t={t} />}
        {sc === "B2" && <DiamondScene t={t} />}
        {sc === "C" && <StageScene t={t} />}
        {sc === "D" && <ArcadeScene t={t} />}
        {sc === "E1" && <BoardScene t={t} />}
        {sc === "E2" && <RingScene t={t} />}
        {sc === "F" && <VaultScene t={t} />}
        {sc === "G" && <PayoffScene t={t} />}
        {sc === "OUT" && <OutScene t={t} />}
        <Grade />
        <Vignette strength={0.88} cy="47%" />
        <Grain frame={Math.floor(t * 60)} />
        <Exposure color="#FFF4DC" amount={flash} blend="screen" />
        {sc === "A" && <HookHud t={t} />}
        {(sc === "B1" || sc === "B3") && <ShelfHud t={t} b3={sc === "B3"} />}
        {sc === "B2" && <DiamondHud t={t} />}
        {sc === "C" && <StageHud t={t} />}
        {sc === "E1" && <BoardHud t={t} />}
        {sc === "E2" && <RingHud t={t} />}
        {sc === "F" && <VaultHud t={t} />}
        {sc === "G" && <PayoffHud t={t} />}
        {sc === "OUT" && <OutHud t={t} />}
        <Wipe t={t} />
        <Captions t={t} />
      </div>
    </AbsoluteFill>
  );
};
