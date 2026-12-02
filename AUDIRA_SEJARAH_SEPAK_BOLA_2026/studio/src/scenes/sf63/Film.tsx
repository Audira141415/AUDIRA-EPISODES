// EP63 film "Kenapa Timnas Indonesia Tidak Pernah Lolos Piala Dunia" (HISTORYMAP hybrid: 2D paper map + 3D GLB stadium).
// Shots: map.tsx (2D) and world.tsx (3D), HUD in hud.tsx. Audio is muxed separately (no <Audio>); outro + signature from Root signed().
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { C, IS3D, Karaoke, OUTRO_AT, shotAt } from "./lib.tsx";
import { chronicleFontsReady } from "./fonts.ts";
import { World } from "./world.tsx";
import { MapLayer } from "./map.tsx";
import { Hud } from "./hud.tsx";

/** Global handheld sway (HISTORYMAP lesson): X +-30 px, Y 0..-16 px, scale 1.06 around 540,1500. */
export const sway = (t: number) => ({ x: Math.sin(t * 0.37) * 22 + Math.sin(t * 0.91 + 1.3) * 8, y: -8 + Math.sin(t * 0.53 + 0.7) * 8 });

export const Stage: React.FC<{ t: number; width: number; height: number }> = ({ t, width, height }) => {
  const s = width / 1080, w = sway(t);
  return (
    <div style={{ position: "absolute", inset: 0, transform: `translate(${w.x * s}px, ${w.y * s}px) scale(1.06)`, transformOrigin: `${540 * s}px ${1500 * s}px` }}>
      <World t={t} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${s})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <MapLayer t={t} />
      </div>
    </div>
  );
};

export const Film: React.FC = () => {
  chronicleFontsReady();
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const hud = t < OUTRO_AT;
  return (
    <AbsoluteFill style={{ background: C.night, overflow: "hidden" }}>
      <Stage t={t} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden", pointerEvents: "none" }}>
        {/* round 2: darker vignette on the 3D shots (gold EP01 dark-gold look), soft one on the paper maps */}
        <div style={{ position: "absolute", inset: 0, background: IS3D[shotAt(t)] ? "radial-gradient(ellipse at 50% 48%, rgba(0,0,0,0) 42%, rgba(8,5,3,0.72) 100%)" : "radial-gradient(ellipse at 50% 45%, rgba(0,0,0,0) 55%, rgba(30,20,10,0.42) 100%)" }} />
        {hud && <Hud t={t} />}
        {hud && <Karaoke t={t} />}
      </div>
    </AbsoluteFill>
  );
};
