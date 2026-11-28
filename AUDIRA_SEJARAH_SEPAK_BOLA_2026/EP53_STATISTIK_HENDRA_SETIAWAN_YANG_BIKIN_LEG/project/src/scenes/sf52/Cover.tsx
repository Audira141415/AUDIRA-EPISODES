// EP52 cover: hook frame (gold medal on the archive folder, cracked stamp "DICURI?") + the episode title.
import React from "react";
import { AbsoluteFill, useVideoConfig } from "remotion";
import { C, F_LABEL, F_STAMP, Finish, Shot } from "./lib.tsx";
import { chronicleFontsReady } from "./fonts.ts";
import { HPic } from "./sets.tsx";

export const Cover: React.FC = () => {
  chronicleFontsReady();
  const { width } = useVideoConfig();
  const t = 4.6;
  return (
    <AbsoluteFill style={{ background: C.ink, overflow: "hidden" }}>
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080, height: 1920, transform: `scale(${width / 1080})`, transformOrigin: "0 0", overflow: "hidden" }}>
        <Shot t={t} a={0} b={999} from={{ x: 0, y: 60, z: 1.12 }} to={{ x: 0, y: 60, z: 1.12 }}>
          <HPic t={t} />
        </Shot>
        <Finish frame={0} />
        <div style={{ position: "absolute", left: 60, right: 60, top: 240, textAlign: "center" }}>
          <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 54, letterSpacing: 10, color: C.bone, textShadow: "0 2px 16px #000" }}>MEDALI OLIMPIADE INDONESIA</div>
          <div style={{ fontFamily: F_STAMP, fontSize: 158, lineHeight: 1.02, color: C.bone, textShadow: "0 8px 34px rgba(0,0,0,0.85)" }}>BUKAN DICURI</div>
          <div style={{ display: "inline-block", marginTop: 26, fontFamily: F_STAMP, fontSize: 92, letterSpacing: 3, color: C.ink, background: C.gold, padding: "6px 30px 2px" }}>TERTAHAN 10 TAHUN</div>
        </div>
      </div>
    </AbsoluteFill>
  );
};
