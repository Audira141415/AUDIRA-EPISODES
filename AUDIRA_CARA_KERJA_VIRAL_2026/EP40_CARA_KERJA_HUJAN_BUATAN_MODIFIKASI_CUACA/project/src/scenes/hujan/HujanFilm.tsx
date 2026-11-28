// EP40 "Hujan Buatan" — NANOFORGE: dark microscopy void, one space per shot, hard cuts (Remotion + R3F).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { Hud } from "./Hud.tsx";
import { NanoWorld } from "./Nano.tsx";
import { poseAt } from "./rig.ts";
import { OUTRO_SECONDS } from "./timing.ts";

export { FILM_SECONDS } from "./timing.ts";

const BG = "#02050f";

export const HujanFilm: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = cover ? 2.6 : frame / fps;
  const base = poseAt(t);
  // cover: lift the camera 0.7 so the plane and cloud sit below the title block (y 372-640)
  const pose = cover ? { ...base, pos: [base.pos[0], base.pos[1] + 0.7, base.pos[2]] as typeof base.pos, target: [base.target[0], base.target[1] + 0.7, base.target[2]] as typeof base.target } : base;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <FilmScene
        frame={frame}
        shot={{ pos: pose.pos, target: pose.target, fov: pose.fov }}
        background={BG}
        profile={COLOR_PROFILES.CINEMA_TEAL_ORANGE}
        hdri="studio"
        envIntensity={0.3}
        exposure={1}
        near={0.05}
        far={260}
        overlay={() => <Hud t={t} pose={pose} cover={cover} />}
      >
        <NanoWorld t={t} pose={pose} cover={cover} />
      </FilmScene>
      {cover ? null : (
        <>
          <Voiceover src="audio/vo.wav" offset={0} />
          <AudiraOutro seconds={OUTRO_SECONDS} code="EXPLAINED" />
          <Sequence from={7 * fps} layout="none">
            <AudiraSignature seed="hujan-ep40" code="EXPLAINED" handle="" outroSeconds={OUTRO_SECONDS} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};
