// EP55 cover: hook frame (white car passing the chrome trophy on the turntable) + the episode title.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { C } from "./lib.tsx";
import { F_LABEL, F_STAMP, chronicleFontsReady } from "./fonts.ts";
import { World } from "./world.tsx";

export const Cover: React.FC = () => {
  chronicleFontsReady();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.navyDeep, overflow: "hidden" }}>
      <World t={6.1} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: 240, textAlign: "center" }}>
          <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 54, letterSpacing: 10, color: C.cyan, textShadow: `0 3px 0 ${C.navyDeep}, 0 0 18px rgba(6,15,51,0.9)` }}>REKOR FORMULA 1</div>
          <div style={{ fontFamily: F_STAMP, fontSize: 150, lineHeight: 1.02, color: "#FFFFFF", textShadow: `0 8px 0 ${C.navyDeep}, 0 0 34px rgba(6,15,51,0.85)` }}>7 GELAR · 91 MENANG</div>
          <div style={{ display: "inline-block", marginTop: 26, fontFamily: F_STAMP, fontSize: 80, letterSpacing: 3, color: C.navyDeep, background: C.lime, padding: "6px 30px 2px", borderRadius: 14 }}>SIAPA YANG MENYAMAI?</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
