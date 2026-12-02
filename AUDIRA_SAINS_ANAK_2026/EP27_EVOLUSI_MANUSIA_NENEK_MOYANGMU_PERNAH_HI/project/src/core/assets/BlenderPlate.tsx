/**
 * Blender hero-shot plate: plays a PNG sequence rendered headless by
 * F:/AUDIRA-ALL-SKILL/blender-mcp/scripts/render_sequence.py (npm run blender:render).
 *
 *   <Sequence from={s.from} durationInFrames={s.dur}>
 *     <BlenderPlate id="payoff" />
 *   </Sequence>
 *
 * Frames live in public/blender/<id>/0001.png … (frame 1 = the first frame of the Sequence).
 * The plate is mapped by time, not by frame index, so a 30 fps plate plays at the right speed in a
 * 60 fps final. The last frame holds if the Sequence runs longer than the plate.
 * With no PNGs yet (draft before the stage 9 render), a labelled placeholder shows instead, or the
 * still from `preview` (public path) when given; render:final refuses a shot still missing its plate (G26).
 */

import React from "react";
import { AbsoluteFill, Img, getStaticFiles, staticFile, useCurrentFrame, useVideoConfig } from "remotion";

export interface BlenderPlateProps {
  /** Shot id = folder name under public/blender/. */
  id: string;
  /** Frame rate the plate was rendered at (render_sequence.py --fps). */
  plateFps?: number;
  /** Public path of a preview still (e.g. "blender/payoff-preview.png") shown while the sequence is missing. */
  preview?: string;
  /** CSS object-fit for the plate. */
  fit?: "cover" | "contain";
  style?: React.CSSProperties;
}

const pad = (n: number) => String(n).padStart(4, "0");

export const BlenderPlate: React.FC<BlenderPlateProps> = ({ id, plateFps = 30, preview, fit = "cover", style }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const prefix = `blender/${id}/`;
  const count = getStaticFiles().filter((f) => f.name.startsWith(prefix) && f.name.endsWith(".png")).length;
  const imgStyle: React.CSSProperties = { width: "100%", height: "100%", objectFit: fit, ...style };

  if (count === 0) {
    if (preview) return <AbsoluteFill><Img src={staticFile(preview)} style={imgStyle} /></AbsoluteFill>;
    return (
      <AbsoluteFill style={{ alignItems: "center", justifyContent: "center", background: "rgba(40,20,60,0.55)", border: "6px dashed #ff4fd8" }}>
        <div style={{ color: "#fff", font: "700 54px/1.2 sans-serif", textAlign: "center" }}>BLENDER PENDING<br />{id}</div>
      </AbsoluteFill>
    );
  }

  const index = Math.min(count, Math.floor((frame / fps) * plateFps) + 1);
  return (
    <AbsoluteFill>
      <Img src={staticFile(`${prefix}${pad(index)}.png`)} style={imgStyle} />
    </AbsoluteFill>
  );
};
