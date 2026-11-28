// EP52 film "Medali yang Tertahan 10 Tahun" (CHRONICLE 2D). Twelve shots (sets.tsx), cut on VO words.
// Audio is muxed separately (no <Audio>), like sf47. The AUDIRA outro card and signature come from Root.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, Finish, Karaoke, OUTRO_AT } from "./lib.tsx";
import { chronicleFontsReady } from "./fonts.ts";
import { SHOTS } from "./sets.tsx";

export const Film: React.FC = () => {
  chronicleFontsReady();
  const frame = useCurrentFrame();
  const { fps, width } = useVideoConfig();
  const t = frame / fps;
  const k = width / 1080;
  const hud = t < OUTRO_AT;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${k})`, transformOrigin: "0 0", overflow: "hidden" }}>
        {SHOTS.map(({ id, Pic }) => <Pic key={id} t={t} />)}
        <Finish frame={Math.round(t * 60)} />
        {hud && SHOTS.filter((s) => t >= s.a && t < s.b).map(({ id, Hud }) => <Hud key={id} t={t} />)}
        {hud && <Karaoke t={t} />}
      </div>
    </AbsoluteFill>
  );
};
