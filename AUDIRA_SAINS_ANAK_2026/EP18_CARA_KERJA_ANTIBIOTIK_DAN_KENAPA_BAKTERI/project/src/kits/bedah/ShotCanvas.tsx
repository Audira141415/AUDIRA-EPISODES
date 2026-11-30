import React from "react";
import { useVideoConfig } from "remotion";
import { ThreeCanvas } from "@remotion/three";
import { QaProbe } from "../../core/qa/scene-qa.tsx";
import { PCFShadowMap } from "three";
import { Stage, type Look } from "./Stage.tsx";
import type { Shot } from "./cam.ts";

/** One BEDAH shot: a Remotion-synchronised canvas with the BEDAH Stage (sun, sky, post chain) around the set. */
export const ShotCanvas: React.FC<{ shot: Shot; look: Look; frame: number; t: number; children: React.ReactNode }> = ({ shot, look, frame, t, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: PCFShadowMap }}
      dpr={1}
      gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ fov: shot.fov, position: shot.pos, near: 0.08, far: 1500 }}
    >
      <Stage shot={shot} look={look} frame={frame} t={t}>
        {children}
      </Stage>
      <QaProbe />
    </ThreeCanvas>
  );
};
