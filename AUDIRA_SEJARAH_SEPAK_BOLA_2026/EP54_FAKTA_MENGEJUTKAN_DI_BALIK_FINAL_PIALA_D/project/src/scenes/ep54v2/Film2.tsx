// EP54 v2 film (RISOFORGE 2D, G21 from BROADCASTFORGE): risograph zine pages on the v1 VO clock.
// The 1080x1920 layout stage is scaled to the composition width, so preview and final share px.
import React from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { FONT } from "../../core/type/fonts.ts";
import { Captions } from "../ep54/Hud.tsx";
import { CUTS, FILM_SECONDS, OUTRO_SECONDS } from "../ep54/timing.ts";
import { FloorBand, Grain, INK, PAPER, PINK, YELLOW } from "./riso.tsx";
import { S0, S1, S2, S3, S4, S5, S6, S7 } from "./Scenes.tsx";

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7];
const COVER_T = 6.2;

// 0.12 s ink wipe at every cut so pages turn instead of popping
const Wipe: React.FC<{ t: number }> = ({ t }) => {
  const c = CUTS.slice(1, -1).find((x) => t >= x - 0.06 && t < x + 0.12);
  if (c === undefined) return null;
  const k = (t - (c - 0.06)) / 0.18;
  return <div style={{ position: "absolute", top: 0, bottom: 0, left: `${-40 + k * 140}%`, width: "40%", background: `linear-gradient(90deg, transparent, ${PINK} 30%, ${YELLOW} 70%, transparent)`, mixBlendMode: "multiply", transform: "skewX(-12deg)" }} />;
};

export const EP54Film2: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = cover ? COVER_T : frame / fps;
  const i = Math.max(0, CUTS.findIndex((c, j) => t >= c && t < CUTS[j + 1]));
  const Scene = SCENES[Math.min(i, SCENES.length - 1)];
  const scale = width / 1080;
  return (
    <AbsoluteFill style={{ backgroundColor: PAPER, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${scale})`, transformOrigin: "0 0", overflow: "hidden" }}>
        {t < FILM_SECONDS || cover ? <Scene t={Math.min(t, FILM_SECONDS - 0.01)} /> : <S7 t={FILM_SECONDS - 0.01} />}
        <FloorBand t={t} />
        {cover ? (
          <div style={{ position: "absolute", left: 70, right: 70, top: 1280, fontFamily: FONT }}>
            <div style={{ display: "inline-block", background: INK, color: YELLOW, fontSize: 44, fontWeight: 600, padding: "6px 18px", letterSpacing: 4 }}>AUDIRA SPORTFACTS · FINAL 2022</div>
          </div>
        ) : (
          <>
            <Wipe t={t} />
            {t < FILM_SECONDS ? <Captions t={t} /> : null}
          </>
        )}
        <Grain t={t} />
      </div>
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
