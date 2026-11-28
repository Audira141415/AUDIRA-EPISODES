// EP51 night arena shot (the cover's set), parameterised for the film: camera, gold payoff mood, confetti,
// hero offset and extra midground content. With the defaults it renders exactly the cover.
// Lives in 1080 × 1920 design px; the caller scales it.
import React, { useMemo } from "react";
import { C, mixHex, rgba } from "../../kits/pixelstory/core/palette.ts";
import { hash2, rng } from "../../kits/pixelstory/core/noise.ts";
import { CinematicCamera, Layer, type CameraState } from "../../kits/pixelstory/camera/CinematicCamera.tsx";
import { AlbedoView, PX, SpriteView } from "../../kits/pixelstory/pixel/views.tsx";
import { Glow, LightShaft } from "../../kits/pixelstory/lighting/overlays.tsx";
import { spriteGainAt, spriteLightsAt } from "../../kits/pixelstory/lighting/spriteLight.ts";
import type { Light } from "../../kits/pixelstory/lighting/relight.ts";
import { FONT } from "../../kits/pixelstory/typography/fonts.ts";
import { buildArena, HERO, LED_Y, RIM, SPOT } from "./arena.ts";
import { dunkFill, HERO_PAL } from "./sprites.ts";

export const COVER_CAM: CameraState = { x: 0, y: 0, z: 0, roll: 0, focus: 1000, aperture: 7 };
export type LitLight = Light & { color?: string };
export const RED = "#C8202E";

const once = <X,>(make: () => X) => {
  let v: X | undefined;
  return () => (v ??= make());
};
const ARENA = once(buildArena);
const DUNK = once(dunkFill);

/** Hero chest (art px) for a given offset: the cone aims here. */
const heroMid = (dx: number, dy: number) => ({ x: HERO.x + dx, y: HERO.y - 32 + dy });

/** The cover's lights; `boost` scales the spot, `gold` (0..1) warms everything for the payoff. */
export const arenaLights = (boost = 1, gold = 0, dx = 0, dy = 0): LitLight[] => {
  const m = heroMid(dx, dy);
  const warm = mixHex("#FFE9C4", "#FFC45A", gold);
  return [
    { kind: "cone", x: SPOT.x, y: SPOT.y, r: 190, i: (1.55 + 0.35 * gold) * boost, angle: Math.atan2(m.y - SPOT.y, m.x - SPOT.x), spread: 0.34, color: warm },
    { kind: "point", x: m.x, y: m.y, r: 30, i: 0.9 * boost, color: warm },
    { kind: "point", x: RIM.x, y: RIM.y, r: 60, i: 0.5, color: "#CFE0FF" },
    { kind: "point", x: 67, y: 206, r: 150, i: 0.28 + 0.2 * gold, color: mixHex("#FFC27A", "#FFB040", gold) },
    ...(gold > 0 ? [{ kind: "point" as const, x: 67, y: 70, r: 160, i: 0.9 * gold, color: "#FFD27A" }] : []),
  ];
};

const useConfetti = () =>
  useMemo(() => {
    const r = rng(1998);
    const cols = [RED, "#F3E6CC", "#E9B347", "#E9B347"];
    return Array.from({ length: 54 }, (_, i) => ({
      x: Math.floor(r() * 135),
      y: 40 + Math.floor(r() * 150),
      c: cols[i % 4],
      s: r() < 0.25 ? 2 : 1,
      a: 0.55 + hash2(i, 7) * 0.4,
      i,
    }));
  }, []);

export const ArenaShot: React.FC<{
  cam?: CameraState;
  boost?: number;
  gold?: number;
  hero?: boolean;
  heroDx?: number;
  heroDy?: number;
  /** Seconds of confetti fall; negative hides it. */
  confettiT?: number;
  /** Midground content drawn behind the hero (set coordinates, PX scale). */
  behind?: React.ReactNode;
  /** Midground content drawn in front of the hero. */
  mg?: React.ReactNode;
}> = ({ cam = COVER_CAM, boost = 1, gold = 0, hero: showHero = true, heroDx = 0, heroDy = 0, confettiT = -1, behind, mg }) => {
  const set = ARENA();
  const hero = DUNK();
  const lights = arenaLights(boost, gold, heroDx, heroDy);
  const angle = lights[0].kind === "cone" ? lights[0].angle : 0;
  const ambient = 0.12 + 0.06 * gold;
  const opts = { ambient, exposure: 1.12 + 0.08 * gold, dither: 0.45 };
  const m = heroMid(heroDx, heroDy);
  const confetti = useConfetti();
  const label: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
  const hx = HERO.x + heroDx;
  const hy = HERO.y + heroDy;

  return (
    <CinematicCamera cam={cam}>
      <Layer z={1500} maxBlur={4}>
        <AlbedoView albedo={set.back} lights={lights} opts={opts} />
        <Glow x={SPOT.x} y={SPOT.y + 4} r={30} color="#FFE9C4" intensity={0.7 * boost} squash={0.7} />
        <Glow x={67} y={15} r={34} color="#7FB8FF" intensity={0.18} squash={0.6} />
      </Layer>
      <Layer z={1000}>
        <AlbedoView albedo={set.floor} lights={lights} opts={opts} />
        {/* courtside LED brand: part of the arena */}
        <div style={{ ...label, position: "absolute", left: 6 * PX, top: LED_Y * PX + 10, fontSize: 44, fontWeight: 700, color: C.gold, textShadow: `0 0 14px ${rgba(C.amber, 0.7)}` }}>AUDIRA</div>
        <div style={{ ...label, position: "absolute", left: 72 * PX, top: LED_Y * PX + 14, fontSize: 40, color: rgba(C.ivory, 0.8) }}>SPORT FACTS</div>
        <AlbedoView albedo={set.rim} lights={lights} opts={opts} />
        <LightShaft id="arena" x={SPOT.x} y={SPOT.y} angle={angle} length={190} spread={0.18} color="#FFE9C4" intensity={0.18 + 0.1 * gold} />
        <Glow x={RIM.x} y={RIM.y} r={14} color="#FFD08A" intensity={0.4} squash={0.6} />
        {behind}
        {showHero ? (
          <>
            <Glow x={m.x} y={m.y} r={30} color={gold > 0 ? C.gold : "#FFE9C4"} intensity={0.32 + 0.3 * gold} />
            <SpriteView
              sprite={hero}
              pal={HERO_PAL}
              anchor={{ x: 18, y: hero.h - 1 }}
              x={hx}
              y={hy}
              lights={spriteLightsAt(lights, m.x, m.y, { rim: 1.1, core: 0.35, width: 2 })}
              gain={spriteGainAt(lights, m.x, m.y, ambient)}
            />
            {/* #23 on the shirt: text, not a team mark */}
            <div style={{ position: "absolute", left: (hx - 7) * PX, top: (hy - 33) * PX, width: 14 * PX, textAlign: "center", fontFamily: FONT.display, fontSize: 64, lineHeight: 1, color: "#FFF4DC", textShadow: `0 4px 0 ${rgba(C.ink, 0.7)}` }}>23</div>
          </>
        ) : null}
        {mg}
        {confettiT >= 0 ? (
          <div style={{ position: "absolute", inset: 0 }}>
            {confetti.map((c) => {
              const fall = confettiT * (5 + hash2(c.i, 3) * 4);
              const y = 40 + ((c.y - 40 + fall) % 150);
              const x = c.x + Math.sin(confettiT * 1.3 + c.i) * 1.5;
              return <div key={c.i} style={{ position: "absolute", left: Math.round(x) * PX, top: Math.round(y) * PX, width: c.s * PX, height: c.s * PX, background: rgba(c.c, c.a) }} />;
            })}
          </div>
        ) : null}
      </Layer>
      <Layer z={620} maxBlur={10}>
        <AlbedoView albedo={set.near} lights={lights} opts={{ ambient: 0.3, exposure: 1, dither: 0.4 }} />
      </Layer>
    </CinematicCamera>
  );
};

/** The cover's headline block (kicker, two-line title, fact chip). `o` fades it. */
export const CoverText: React.FC<{ o?: number }> = ({ o = 1 }) => {
  const label: React.CSSProperties = { fontFamily: FONT.pixel, letterSpacing: "0.08em", lineHeight: 1, whiteSpace: "pre" };
  if (o <= 0.001) return null;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o === 1 ? undefined : o }}>
      <div style={{ ...label, position: "absolute", top: 250, left: 0, right: 0, textAlign: "center", fontSize: 40, color: C.gold, textShadow: `0 4px 0 ${C.ink}` }}>SPORT FACTS · REKOR NBA</div>
      <div style={{ position: "absolute", top: 312, left: 0, right: 0, display: "flex", flexDirection: "column", alignItems: "center", fontFamily: FONT.display, lineHeight: 0.92, textShadow: `0 8px 0 ${C.ink}, 0 0 40px ${rgba(C.ink, 0.8)}` }}>
        <div style={{ fontSize: 170, color: C.ivory }}>6 FINAL</div>
        <div style={{ fontSize: 170, color: RED, WebkitTextStroke: `4px ${C.ink}` }}>0 KALAH?</div>
      </div>
      <div style={{ position: "absolute", top: 650, left: 0, right: 0, display: "flex", justifyContent: "center" }}>
        <div style={{ ...label, fontSize: 40, color: C.ivory, padding: "12px 22px", background: rgba(C.ink, 0.78), border: `5px solid ${RED}` }}>MICHAEL JORDAN · 1991–1998</div>
      </div>
    </div>
  );
};
