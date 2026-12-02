// EP63 cover: hook map (Indonesia in red on folded paper) + the episode title. Title sits at y 300..900, clear of the signature.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { C } from "./lib.tsx";
import { F_LABEL, F_STAMP, chronicleFontsReady } from "./fonts.ts";
import { Stage } from "./Film.tsx";

export const Cover: React.FC = () => {
  chronicleFontsReady();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.night, overflow: "hidden" }}>
      <Stage t={1.2} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: 290, textAlign: "center" }}>
          <div style={{ display: "inline-block", background: "rgba(14,26,43,0.86)", border: `5px solid ${C.gold}`, borderRadius: 28, padding: "20px 40px 28px", boxShadow: "0 12px 0 rgba(7,14,24,0.6)" }}>
            <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 54, letterSpacing: 8, color: C.goldHi }}>KENAPA INDONESIA</div>
            <div style={{ fontFamily: F_STAMP, fontSize: 132, lineHeight: 1.02, color: C.bone }}>TIDAK PERNAH LOLOS</div>
            <div style={{ display: "inline-block", marginTop: 14, fontFamily: F_STAMP, fontSize: 96, letterSpacing: 2, color: C.bone, background: C.red, padding: "4px 30px 0", borderRadius: 14 }}>PIALA DUNIA?</div>
          </div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
