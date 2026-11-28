// EP56 "Menang tapi Tak Diakui" — BRONZEFORGE: polished bronze on granite, warm studio HDRI,
// one centred subject per set, hard cuts on the VO (Remotion + R3F).
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { BRONZE_GRADE } from "../../kits/bronzeforge/lib/palette.ts";
import { Hud } from "./Hud.tsx";
import { camDist, poseAt } from "./rig.ts";
import { OUTRO_SECONDS } from "./timing.ts";
import { World } from "./World.tsx";

export { FILM_SECONDS } from "./timing.ts";

const BG = "#2C2018"; // dark umber backdrop: not crushed black (draft 1), darker than the bronze for depth (draft 3)

export const EP56Film: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = cover ? 85.9 : frame / fps;
  const base = poseAt(t);
  // cover: lift the camera so the plinth sits below the title block (y 372-640)
  const pose = cover ? { ...base, pos: [base.pos[0], base.pos[1] + 0.5, base.pos[2]] as typeof base.pos, target: [base.target[0], base.target[1] + 0.45, base.target[2]] as typeof base.target } : base;
  return (
    <AbsoluteFill style={{ background: BG }}>
      <FilmScene
        frame={frame}
        shot={{ pos: pose.pos, target: pose.target, fov: pose.fov }}
        background={BG}
        profile={BRONZE_GRADE}
        hdri="warmStudio"
        envIntensity={1.15}
        focus={camDist(pose)}
        aperture={0.004}
        maxBlur={0.008}
        exposure={1.15}
        near={0.05}
        far={260}
        overlay={() => <Hud t={t} pose={pose} cover={cover} />}
      >
        <World t={t} />
      </FilmScene>
      {cover ? null : (
        <>
          <Voiceover src="audio/vo.wav" offset={0} />
          <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
          <Sequence from={7 * fps} layout="none">
            <AudiraSignature seed="ep56" code="SPORTFACTS" outroSeconds={OUTRO_SECONDS} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};
