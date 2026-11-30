// EP61 cover (TOYDIORAMA): toy backyard hook frame (white-gold boot juggling the ball onto the crossbar) + the episode title.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { C } from "./lib.tsx";
import { F_LABEL, F_STAMP, chronicleFontsReady } from "./fonts.ts";
import { World } from "./world.tsx";

export const Cover: React.FC = () => {
  chronicleFontsReady();
  const { width, height } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: C.void, overflow: "hidden" }}>
      <World t={4.0} width={width} height={height} />
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <div style={{ position: "absolute", left: 60, right: 60, top: 240, textAlign: "center", background: "rgba(14,20,29,0.94)", border: "2px solid rgba(232,190,110,0.55)", borderRadius: 30, padding: "22px 30px 28px", boxShadow: "0 16px 40px rgba(0,0,0,0.55)" }}>
          <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 5, color: C.lane }}>IKLAN 2005 · ASLI ATAU EDITAN?</div>
          <div style={{ fontFamily: F_STAMP, fontSize: 140, lineHeight: 1.02, color: C.chalk }}>SEPATU RONALDINHO</div>
          <div style={{ display: "inline-block", marginTop: 26, fontFamily: F_STAMP, fontSize: 80, letterSpacing: 3, color: C.ink, background: C.lane, padding: "6px 30px 2px", borderRadius: 14 }}>TRIK ATAU TIPUAN?</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
