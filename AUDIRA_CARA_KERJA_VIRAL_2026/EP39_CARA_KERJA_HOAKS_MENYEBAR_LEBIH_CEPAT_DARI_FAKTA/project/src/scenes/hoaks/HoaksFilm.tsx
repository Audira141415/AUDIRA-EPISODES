// EP39 Kenapa hoaks menyebar lebih cepat dari fakta (BROADCASTFORGE) — one virtual news studio, one
// continuous camera visiting six set pieces: share tree, riset wall, kebaruan, emosi, bot & algoritma,
// UU ITE desk. No real faces, no platform or station logos. Every event reads CUE (VO words).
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
import { BotStation, EmotionStation, LawWall, LightRig, NoveltyStation, RisetWall, ShareTree, Studio } from "./World.tsx";

const BG = "#0B1220";

export const HoaksFilm: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = cover ? 6.2 : frame / fps;
  const f = cover ? Math.round(6.2 * fps) : frame;
  const pose = poseAt(t);
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <FilmScene
        frame={f}
        shot={{ pos: pose.pos, target: pose.target, fov: pose.fov }}
        background={BG}
        profile={COLOR_PROFILES.CINEMA_TEAL_ORANGE}
        hdri="studio"
        envIntensity={0.5}
        exposure={1}
        ao={false}
        near={0.05}
        far={90}
        overlay={() => <Hud t={t} pose={pose} cover={cover} />}
      >
        <LightRig pose={pose} t={t} bg={BG} />
        <Studio f={f} />
        <ShareTree t={t} />
        <RisetWall t={t} />
        <NoveltyStation t={t} />
        <EmotionStation t={t} />
        <BotStation t={t} />
        <LawWall t={t} />
      </FilmScene>
      {cover ? null : (
        <>
          <Voiceover src="audio/vo.wav" offset={0} />
          <AudiraOutro seconds={OUTRO_SECONDS} code="EXPLAINED" />
          <Sequence from={7 * fps} layout="none">
            <AudiraSignature seed="hoaks-ep39" code="EXPLAINED" outroSeconds={OUTRO_SECONDS} />
          </Sequence>
        </>
      )}
    </AbsoluteFill>
  );
};
