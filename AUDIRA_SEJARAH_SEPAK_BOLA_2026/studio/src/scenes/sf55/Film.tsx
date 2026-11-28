// EP55 film "Rekor Formula 1 Michael Schumacher" (Y2KCHROME, Remotion + R3F). Nine shots in world.tsx, HUD in hud.tsx.
// Audio is muxed separately (no <Audio>). The AUDIRA outro card and signature come from Root signed().
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, Karaoke, OUTRO_AT } from "./lib.tsx";
import { chronicleFontsReady } from "./fonts.ts";
import { World } from "./world.tsx";
import { Hud } from "./hud.tsx";

export const Film: React.FC = () => {
  chronicleFontsReady();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const hud = t < OUTRO_AT;
  return (
    <AbsoluteFill style={{ background: C.navyDeep, overflow: "hidden" }}>
      <World t={t} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden", pointerEvents: "none" }}>
        <div style={{ position: "absolute", inset: 0, background: "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 62%, rgba(6,15,51,0.32) 100%)" }} />
        {hud && <Hud t={t} />}
        {hud && <Karaoke t={t} />}
      </div>
    </AbsoluteFill>
  );
};
