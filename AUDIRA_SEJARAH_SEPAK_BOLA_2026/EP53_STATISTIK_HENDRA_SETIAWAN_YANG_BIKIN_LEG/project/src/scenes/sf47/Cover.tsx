// EP47 cover: frame A2 (faceless defender kneeling before the goal) + the episode title.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { C, F_LABEL, F_STAMP, Finish, Shot } from "./lib.tsx";
import { chronicleFontsReady } from "./fonts.ts";
import { A2Pic, CUT } from "./sets.tsx";

export const Cover: React.FC = () => {
  chronicleFontsReady();
  const { width } = useVideoConfig();
  const t = CUT.A2 + 1.6;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <Shot t={t} a={0} b={999} from={{ x: 0, y: 0, z: 1.06 }} to={{ x: 0, y: 0, z: 1.06 }}>
          <A2Pic t={t} still />
        </Shot>
        <Finish frame={0} />
        <div style={{ position: "absolute", left: 70, right: 70, top: 230, textAlign: "center" }}>
          <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 54, letterSpacing: 10, color: C.bone, textShadow: "0 2px 16px #000" }}>5 TRAGEDI STADION</div>
          <div style={{ fontFamily: F_STAMP, fontSize: 150, lineHeight: 1.02, color: C.bone, textShadow: "0 8px 34px rgba(0,0,0,0.85)" }}>MOMEN PALING TRAGIS</div>
          <div style={{ display: "inline-block", marginTop: 26, fontFamily: F_LABEL, fontWeight: 800, fontSize: 52, letterSpacing: 4, color: C.ink, background: C.bone, padding: "6px 28px 4px" }}>DALAM SEJARAH SEPAK BOLA</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
