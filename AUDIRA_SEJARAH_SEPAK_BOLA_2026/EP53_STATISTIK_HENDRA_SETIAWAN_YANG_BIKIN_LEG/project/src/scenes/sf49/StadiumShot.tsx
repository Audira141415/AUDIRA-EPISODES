// EP49 stadium shot (the cover's set), parameterised for the film: camera, crowd ("fra" night / "mad" afternoon),
// floodlight boost, the giant scoreboard value, the hook striker on/off and extra midground content.
// With the defaults it renders exactly the cover. Lives in 1080 × 1920 design px; the caller scales it.
import React from "react";
import { C, rgba } from "../../kits/pixelstory/core/palette.ts";
import { CinematicCamera, Layer, type CameraState } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { AlbedoView, PX, SpriteView } from "../../kits/pixelstory/pixel/views.tsx";
import { Glow, LightShaft } from "../../kits/pixelstory/lighting/overlays.tsx";
import { spriteGainAt, spriteLightsAt } from "../../kits/pixelstory/lighting/spriteLight.ts";
import type { Light } from "../../kits/pixelstory/lighting/relight.ts";
import { FONT } from "../../kits/pixelstory/typography/fonts.ts";
import { BOARD, BOARD_Y, buildSet, FLOOD, HERO, PITCH_GREEN, RIM, SPOT_Y, type Crowd } from "./stadium.ts";
import { finishPlayer, playerFill, TEAM, type Pose } from "./sprites.ts";

export const COVER_CAM: CameraState = { x: 0, y: 0, z: 0, roll: 0, focus: 1000, aperture: 7 };
export type LitLight = Light & { color?: string };

/** Three lights: floodlight cone (upper left), a pool on the penalty spot, a cool far tower; `boost` scales the flood. */
export const stadiumLights = (boost = 1, crowd: Crowd = "fra"): LitLight[] => {
  const angle = Math.atan2(SPOT_Y - 40 - FLOOD.y, HERO.x - FLOOD.x);
  const warm = crowd === "mad" ? "#FFD49A" : "#FFE2B0";
  return [
    { kind: "cone", x: FLOOD.x, y: FLOOD.y, r: 170, i: 1.5 * boost, angle, spread: 0.4, color: warm },
    { kind: "point", x: HERO.x, y: SPOT_Y - 6, r: 40, i: 0.95 * boost, color: warm },
    { kind: "point", x: RIM.x, y: RIM.y, r: 70, i: 0.5, color: crowd === "mad" ? "#FFE9C4" : "#CFE0FF" },
    { kind: "point", x: 67, y: 226, r: 150, i: 0.32, color: warm }, // bounce: keeps the bottom third lit
  ];
};

const SETS: Partial<Record<Crowd, ReturnType<typeof buildSet>>> = {};
const setFor = (c: Crowd) => (SETS[c] ??= buildSet(c));
const SPR: Partial<Record<Pose, ReturnType<typeof finishPlayer>>> = {};
const spr = (p: Pose) => (SPR[p] ??= finishPlayer(playerFill(p)));

/** Digits of the giant scoreboard, in back-layer art coordinates. */
const BoardDigits: React.FC<{ value: string; label: string; flash: number }> = ({ value, label, flash }) => (
  <div style={{ position: "absolute", left: BOARD.x * PX, top: BOARD.y * PX, width: BOARD.w * PX, height: BOARD.h * PX, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", overflow: "hidden" }}>
    <div style={{ fontFamily: FONT.display, fontSize: 250, lineHeight: 0.86, color: flash > 0.5 ? C.ivory : C.gold, textShadow: `0 0 26px ${rgba(C.amber, 0.75)}` }}>{value}</div>
    <div style={{ fontFamily: FONT.pixel, letterSpacing: "0.08em", fontSize: 40, fontWeight: 700, color: C.ivory, marginTop: 10 }}>{label}</div>
    <div style={{ position: "absolute", inset: 0, background: "repeating-linear-gradient(0deg, rgba(0,0,0,0.28) 0 4px, rgba(0,0,0,0) 4px 8px)" }} />
  </div>
);

export const StadiumShot: React.FC<{
  cam?: CameraState;
  crowd?: Crowd;
  boost?: number;
  /** Scoreboard value + label; null hides the digits (the screen stays dark). */
  board?: { value: string; label: string; flash?: number } | null;
  /** Hook striker on the penalty spot (navy, seen from behind the spot). */
  hero?: boolean;
  heroPose?: Pose;
  heroFlip?: boolean;
  /** Extra back-layer content (e.g. an arcade screen over the scoreboard), art coordinates. */
  bg?: React.ReactNode;
  /** Extra midground content (art coordinates, PX scale), drawn after the hero. */
  mg?: React.ReactNode;
}> = ({ cam = COVER_CAM, crowd = "fra", boost = 1, board = { value: "22", label: "GOL PIALA DUNIA" }, hero: showHero = true, heroPose = "stand", heroFlip, bg, mg }) => {
  const set = setFor(crowd);
  const lights = stadiumLights(boost, crowd);
  const angle = lights[0].kind === "cone" ? lights[0].angle : 0;
  const day = crowd === "mad";
  const ambient = day ? 0.26 : 0.13;
  const opts = { ambient, exposure: day ? 1.04 : 1.12, dither: 0.45 };
  const s = spr(heroPose);
  const heroAt = { x: HERO.x, y: SPOT_Y - 20 };
  const label: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
  return (
    <CinematicCamera cam={cam}>
      <Layer z={1500} maxBlur={4}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        <Glow x={FLOOD.x} y={FLOOD.y - 2} r={30} color="#FFE2B0" intensity={0.75 * boost} squash={0.7} />
        <Glow x={RIM.x} y={RIM.y - 2} r={16} color="#CFE0FF" intensity={0.45} squash={0.7} />
        {board ? <Glow x={BOARD.x + BOARD.w / 2} y={BOARD.y + BOARD.h / 2} r={56} color={C.gold} intensity={0.32 + 0.3 * (board.flash ?? 0)} squash={0.6} /> : null}
        {board ? <BoardDigits value={board.value} label={board.label} flash={board.flash ?? 0} /> : null}
        {bg}
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.pitch} lights={lights} opts={opts} />
        {/* ad board brand: part of the stadium */}
        <div style={{ ...label, position: "absolute", left: 3 * PX, top: BOARD_Y * PX + 14, fontSize: 40, fontWeight: 700, color: C.gold, textShadow: `0 0 12px ${rgba(C.amber, 0.6)}` }}>AUDIRA</div>
        <div style={{ ...label, position: "absolute", left: 105 * PX, top: BOARD_Y * PX + 14, fontSize: 40, fontWeight: 700, color: PITCH_GREEN }}>SPORT</div>
        <LightShaft id="flood" x={FLOOD.x} y={FLOOD.y} angle={angle} length={190} spread={0.22} color="#FFE2B0" intensity={day ? 0.1 : 0.2} />
        {showHero ? (
          <>
            <Glow x={HERO.x} y={SPOT_Y - 4} r={20} color="#FFE2B0" intensity={0.32} squash={0.45} />
            <SpriteView
              sprite={s}
              pal={TEAM.FRA}
              anchor={{ x: Math.floor(s.w / 2), y: s.h - 1 }}
              x={HERO.x}
              y={SPOT_Y}
              flip={heroFlip}
              scale={1.6 * PX}
              lights={spriteLightsAt(lights, heroAt.x, heroAt.y, { rim: 1.1, core: 0.35, width: 2 })}
              gain={spriteGainAt(lights, heroAt.x, heroAt.y, ambient)}
            />
          </>
        ) : null}
        {mg}
      </Layer>
      <Layer z={620} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};

/** The cover's headline: kicker + question. `o` fades it. */
export const CoverText: React.FC<{ o?: number }> = ({ o = 1 }) => {
  if (o <= 0.001) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o === 1 ? undefined : o }}>
      <div style={{ position: "absolute", top: 246, left: 0, right: 0, textAlign: "center", fontFamily: FONT.pixel, letterSpacing: "0.08em", fontSize: 40, fontWeight: 700, color: PITCH_GREEN, textShadow: `0 4px 0 ${C.ink}` }}>SEJARAH SEPAK BOLA #49</div>
      <div style={{ position: "absolute", top: 304, left: 0, right: 0, textAlign: "center", fontFamily: FONT.display, fontSize: 124, lineHeight: 0.95, whiteSpace: "nowrap", color: C.ivory, textShadow: `0 8px 0 ${C.ink}, 0 0 40px ${rgba(C.ink, 0.85)}` }}>SIAPA PEMILIKNYA?</div>
    </div>
  );
};
