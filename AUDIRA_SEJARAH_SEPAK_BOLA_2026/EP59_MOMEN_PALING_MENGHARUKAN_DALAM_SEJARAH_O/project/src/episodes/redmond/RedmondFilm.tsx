// EP59 "Derek Redmond, Barcelona 1992" — AUDIRA Sport Facts, TIMEFORGE bronze time museum (DOCUMENTARY_WARM),
// Remotion + R3F. Audio master clock: public/audio/vo.wav (95.79 s) at offset 0; film 98.8 s incl. 3 s outro card.
// Ten bronze sets on a granite plinth, one per beat (timeline.ts); every set stays mounted and only the active one is visible.
// Camera: fov 32, distance 6–9.5, one keyframed move per set, a short dip at each cut; S9 cranes up over the monument.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { FilmScene, type FilmShot } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { DISPLAY } from "../../core/type/displayFonts.ts";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Hud, Karaoke } from "./Hud.tsx";
import { Board, C, Clinic, Father, Finish, Floor, Hook, Injury, Memoriam, Monument, Sprint, Torch } from "./parts.tsx";
import { OUTRO_SECONDS, REDMOND_SECONDS, SETS, keys, setAt, type SetId } from "./timeline.ts";

export { REDMOND_SECONDS };

const BG = C.bg;

// [time, px, py, pz, tx, ty, tz] per set, smoothstep between keys.
type K = [number, ...number[]][];
const CAM: Record<SetId, K> = {
  hook: [
    [0, -0.5, 0.8, 5.6, -0.3, 0.6, 0],
    [3.3, -0.1, 1.0, 7.6, 0.0, 0.85, 0],
    [8.43, 0.5, 1.5, 8.6, 0.25, 0.95, -0.2],
  ],
  board: [
    [8.43, -0.6, 1.6, 9.4, 0, 1.3, -0.3],
    [18.43, 0.4, 1.45, 8.2, 0, 1.25, -0.3],
  ],
  clinic: [
    [18.43, -0.5, 1.5, 7.8, 0.2, 1.3, 0],
    [26.0, 0.2, 1.35, 7.0, 0.3, 1.3, 0],
    [27.81, 0.4, 1.4, 7.4, 0.2, 1.2, -0.4],
  ],
  sprint: [
    [27.81, -0.4, 0.95, 7.0, 0.2, 0.95, -0.4],
    [37.82, 0.4, 1.15, 6.4, 0.3, 0.95, -0.4],
  ],
  injury: [
    [37.82, 0.5, 1.2, 7.2, -0.2, 0.9, -0.2],
    [42.6, -0.1, 1.0, 6.6, -0.3, 0.75, -0.2],
    [46.4, -0.3, 1.3, 7.4, 0.0, 0.7, -0.4],
    [50.04, 0.3, 1.25, 6.8, 0.0, 0.85, -0.2],
  ],
  father: [
    [50.04, 0.6, 1.9, 9.6, 0.3, 1.7, -1.0],
    [55.4, 0.4, 1.5, 8.4, 0.2, 1.15, -0.5],
    [62.03, 0.0, 1.4, 7.0, 0.0, 1.0, 0],
  ],
  finish: [
    [62.03, -0.5, 1.3, 8.4, 0, 1.0, -0.6],
    [67.6, 0.3, 1.35, 7.6, 0, 1.0, 0.3],
    [69.5, 0.5, 4.3, 7.6, 0, 0.9, -1.3],
    [76.9, 0.3, 4.1, 7.0, 0, 0.9, -1.3],
  ],
  torch: [
    [76.9, -0.4, 1.4, 7.4, 0.1, 1.25, 0],
    [80.0, 0.0, 1.6, 6.6, 0.0, 1.45, 0],
    [84.15, 0.4, 1.7, 6.2, 0.0, 1.5, 0],
  ],
  memoriam: [
    [84.15, 0.3, 1.3, 7.2, 0, 1.6, 0],
    [87.93, -0.1, 1.5, 6.2, 0, 1.65, 0],
  ],
  monument: [
    [87.93, 0.0, 1.2, 10.2, 0, 1.75, 0],
    [95.8, 0.9, 4.0, 9.6, 0, 1.9, 0],
    [98.8, 1.0, 4.2, 9.4, 0, 1.9, 0],
  ],
};

export const shotAt = (t: number): FilmShot & { focus: number } => {
  const s = setAt(t);
  const [px, py, pz, tx, ty, tz] = keys(t, CAM[s.id]);
  return { pos: [px, py, pz], target: [tx, ty, tz], fov: 32, focus: Math.hypot(px - tx, py - ty, pz - tz) };
};

const CUTS = SETS.slice(1).map((s) => s.start);

const Rig: React.FC = () => {
  const aim = React.useMemo(() => {
    const o = new THREE.Object3D();
    o.position.set(0, 1, 0);
    return o;
  }, []);
  return (
    <>
      <ambientLight intensity={0.25} />
      <primitive object={aim} />
      <spotLight
        position={[3.5, 7, 5]}
        target={aim}
        angle={0.5}
        penumbra={0.6}
        intensity={140}
        decay={1.6}
        color="#FFE6C4"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
      />
      <pointLight position={[-3, 3, -3]} color="#FFB46A" intensity={28} distance={14} decay={1.5} />
      <pointLight position={[2.5, 1.2, 4]} color="#9FB4D8" intensity={4} distance={10} decay={1.5} />
    </>
  );
};

export const RedmondStage: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const shot = shotAt(t);
  const id = setAt(t).id;
  const fade = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(t - c) / 0.2));
  const show = (s: SetId) => id === s;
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
      <Rig />
      <Floor />
      <group visible={show("hook")}>
        <Hook t={t} />
      </group>
      <group visible={show("board")}>
        <Board t={t} />
      </group>
      <group visible={show("clinic")}>
        <Clinic t={t} />
      </group>
      <group visible={show("sprint")}>
        <Sprint t={t} />
      </group>
      <group visible={show("injury")}>
        <Injury t={t} />
      </group>
      <group visible={show("father")}>
        <Father t={t} />
      </group>
      <group visible={show("finish")}>
        <Finish t={t} />
      </group>
      <group visible={show("torch")}>
        <Torch t={t} />
      </group>
      <group visible={show("memoriam")}>
        <Memoriam t={t} />
      </group>
      <group visible={show("monument")}>
        <Monument t={t} />
      </group>
    </FilmScene>
  );
};

export const RedmondFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Voiceover src="audio/vo.wav" offset={0} />
      <RedmondStage t={t} frame={frame} />
      {/* museum vignette: keeps the eye on the lit bronze */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 62% at 50% 50%, rgba(0,0,0,0) 58%, rgba(6,9,16,0.55) 100%)", pointerEvents: "none" }} />
      <Hud t={t} fps={fps} />
      <Karaoke t={t} />
      <AudiraSignature seed="sportfacts-EP59" outroSeconds={OUTRO_SECONDS} code="SPORTFACTS" />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
    </AbsoluteFill>
  );
};

/** Cover still: the bronze runner down on the red track (hook at 1.2 s) + title. No faces, no logos. */
export const RedmondCover: React.FC = () => {
  const sc = useFormat().scale;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <RedmondStage t={1.2} frame={72} />
      <div style={{ position: "absolute", left: 60 * sc, right: 60 * sc, top: 280 * sc, display: "flex", flexDirection: "column", gap: 14 * sc }}>
        <div style={{ alignSelf: "flex-start", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 36 * sc, letterSpacing: 3 * sc, color: "#FFD36A", background: "rgba(10,12,18,0.88)", borderLeft: `${6 * sc}px solid #FFD36A`, padding: `${8 * sc}px ${22 * sc}px` }}>
          AUDIRA SPORT FACTS · BARCELONA 1992
        </div>
        <div style={{ fontFamily: DISPLAY.condensed, fontSize: 150 * sc, lineHeight: 1.0, color: "#F3EDE2", textShadow: `0 ${6 * sc}px ${24 * sc}px rgba(0,0,0,0.7)` }}>
          IA JATUH,
          <br />
          <span style={{ color: "#FFD36A" }}>AYAHNYA DATANG</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
