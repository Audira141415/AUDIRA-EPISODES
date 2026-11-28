// EP54 Fakta mengejutkan di balik final Piala Dunia 2022 (BROADCASTFORGE, SPORTFACTS) — a virtual
// studio opens and closes the film; between them one continuous camera follows the final at a generic
// night stadium: Lusail walkout, 2-0, Mbappe's 97 seconds, extra time 3-3, shootout, two Golden Balls.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { Hud } from "./Hud.tsx";
import { poseAt } from "./rig.ts";
import { OUTRO_SECONDS } from "./timing.ts";
import { LightRig, World, isStudio } from "./World.tsx";

const BG = "#0B1220";
const COVER_T = 70.9;

export const EP54Film: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = cover ? COVER_T : frame / fps;
  const f = cover ? Math.round(COVER_T * fps) : frame;
  const pose = poseAt(t);
  const studio = isStudio(t);
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <FilmScene
        frame={f}
        shot={{ pos: pose.pos, target: pose.target, fov: pose.fov }}
        background={BG}
        profile={COLOR_PROFILES.DOCUMENTARY_WARM}
        hdri="studio"
        envIntensity={0.55}
        exposure={1}
        ao={false}
        near={0.05}
        far={studio ? 90 : 700}
        overlay={() => <Hud t={t} f={f} pose={pose} cover={cover} />}
      >
        <LightRig pose={pose} t={t} />
        <World f={f} t={t} />
      </FilmScene>
      {cover ? null : (
        <>
          <Voiceover src="audio/vo.wav" offset={0} />
          <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
          <Sequence from={7 * fps} layout="none">
            <AudiraSignature seed="EP54_FAKTA_MENGEJUTKAN_DI_BALIK_FINAL_PIALA_D" code="SPORTFACTS" outroSeconds={OUTRO_SECONDS} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};
