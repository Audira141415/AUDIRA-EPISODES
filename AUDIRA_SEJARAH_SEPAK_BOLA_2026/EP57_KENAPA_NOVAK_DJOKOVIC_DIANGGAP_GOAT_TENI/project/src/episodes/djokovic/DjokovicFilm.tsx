// EP57 "Kenapa Novak Djokovic Dianggap GOAT Tenis" — AUDIRA Sport Facts, TOYDIORAMA finish (DOCUMENTARY_WARM),
// Remotion + R3F. Audio master clock: public/audio/vo.wav (84.70 s) at offset 0; film 87.7 s incl. 3 s outro card.
// One walnut toy-theatre stage with footlights; seven scenery sets swap at the VO beats (timeline.ts) behind a short dip.
// Camera: eye level (y 1.85), distance 8.0–9.4, fov 32, one gentle dolly/truck per scene, a new angle at every cut.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene, type FilmShot } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { DISPLAY } from "../../core/type/displayFonts.ts";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { TOYDIORAMA_PALETTE as P } from "../../kits/toydiorama/lib/palette.ts";
import { Hud, Karaoke } from "./Hud.tsx";
import { Beograd, Cases, Data, Duopoly, Hook, LensForeground, Payoff, Stage, Wimbledon } from "./parts.tsx";
import { DJOKOVIC_SECONDS, SCENES, OUTRO_SECONDS, glide, lerp, sceneAt, type SceneId } from "./timeline.ts";

export { DJOKOVIC_SECONDS };

const BG = "#141017";
const CAM_Y = 1.85;

// Per scene: azimuth from/to (deg), distance from/to, target x from/to, target y. Dolly + truck only.
type Move = { az: [number, number]; d: [number, number]; tx: [number, number]; ty: number };
const MOVES: Record<SceneId, Move> = {
  c00: { az: [-18, -8], d: [9.4, 8.2], tx: [0.2, -0.25], ty: 0.75 },
  c01: { az: [15, 5], d: [9.0, 8.0], tx: [0.0, 0.4], ty: 0.85 },
  c02: { az: [-26, -14], d: [9.4, 8.1], tx: [-0.2, 0.3], ty: 0.8 },
  c03: { az: [22, 11], d: [9.2, 8.0], tx: [-0.3, 0.3], ty: 0.9 },
  c04: { az: [-11, 1], d: [9.4, 8.0], tx: [-0.25, 0.25], ty: 0.75 },
  c05: { az: [28, 16], d: [9.2, 8.0], tx: [0.25, -0.25], ty: 0.8 },
  c06: { az: [-22, -6], d: [9.2, 8.1], tx: [-0.4, 0.45], ty: 0.8 },
  c07: { az: [12, 2], d: [9.4, 8.1], tx: [0.2, -0.2], ty: 0.85 },
};

export const shotAt = (t: number): FilmShot & { focus: number } => {
  const sc = sceneAt(t);
  const m = MOVES[sc.id];
  const k = glide((t - sc.start) / (sc.end - sc.start));
  const az = (lerp(m.az[0], m.az[1], k) * Math.PI) / 180;
  const d = lerp(m.d[0], m.d[1], k);
  const tx = lerp(m.tx[0], m.tx[1], k);
  const ty = m.ty;
  return {
    pos: [tx + d * Math.sin(az), CAM_Y, d * Math.cos(az)],
    target: [tx, ty, 0],
    fov: 32,
    focus: Math.hypot(d, CAM_Y - ty),
  };
};

// set changes ride on a short dip at each diorama change (hook c00 to c01 keeps the set, so it is a straight cut)
const CUTS = SCENES.slice(2).map((s) => s.start);

export const DjokovicStage: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const shot = shotAt(t);
  const d = sceneAt(t).d;
  const fade = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(t - c) / 0.2));
  return (
    <FilmScene
      frame={frame}
      shot={shot}
      background={BG}
      profile={COLOR_PROFILES.DOCUMENTARY_WARM}
      hdri="warmStudio"
      exposure={1}
      envIntensity={0.55}
      ao
      focus={shot.focus}
      aperture={0.006}
      maxBlur={0.025}
      near={0.05}
      far={60}
      fade={fade * 0.85}
      fadeColor={BG}
    >
      <fogExp2 attach="fog" args={[BG, 0.028]} />
      <Stage set={d} />
      {d === "hook" && <Hook t={t} />}
      {d === "beograd" && <Beograd t={t} />}
      {d === "duopoly" && <Duopoly t={t} />}
      {d === "wimbledon" && <Wimbledon t={t} />}
      {d === "cases" && <Cases t={t} />}
      {d === "data" && <Data t={t} />}
      {d === "payoff" && <Payoff t={t} />}
      <LensForeground pos={shot.pos} target={shot.target} set={d} />
    </FilmScene>
  );
};

export const DjokovicFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Voiceover src="audio/vo.wav" offset={0} />
      <DjokovicStage t={t} frame={frame} />
      {/* soft theatre vignette: keeps the eye on the lit stage */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 62% at 50% 50%, rgba(0,0,0,0) 58%, rgba(10,6,8,0.5) 100%)", pointerEvents: "none" }} />
      <Hud t={t} fps={fps} />
      <Karaoke t={t} />
      <AudiraSignature seed="sportfacts-EP57" outroSeconds={OUTRO_SECONDS} code="SPORTFACTS" />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
    </AbsoluteFill>
  );
};

/** Cover still: the toy court with the shelf of 24 gold cups (hook at 2.2 s) + title. No faces, no logos. */
export const DjokovicCover: React.FC = () => {
  const sc = useFormat().scale;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <DjokovicStage t={2.2} frame={132} />
      <div style={{ position: "absolute", left: 60 * sc, right: 60 * sc, top: 280 * sc, display: "flex", flexDirection: "column", gap: 14 * sc }}>
        <div style={{ alignSelf: "flex-start", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 44 * sc, letterSpacing: 4 * sc, color: P.propPrimary, background: "rgba(14,20,29,0.94)", borderLeft: `${6 * sc}px solid ${P.propRibbon}`, padding: `${8 * sc}px ${22 * sc}px` }}>
          AUDIRA SPORT FACTS
        </div>
        <div style={{ fontFamily: DISPLAY.condensed, fontSize: 150 * sc, lineHeight: 1.0, color: "#FAF6EE", textShadow: `0 ${6 * sc}px ${24 * sc}px rgba(0,0,0,0.7)` }}>
          24 GELAR,
          <br />
          <span style={{ color: "#FF7A3D" }}>TAPI DIBENCI?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
