// EP50 cover — CHRONICLE. Tyson (amber) under one spot, belt raised: "juara kelas berat termuda".
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ShotCanvas } from "./chronicle/ShotCanvas.tsx";
import { chronicleFontsReady, F_LABEL, F_STAMP } from "./chronicle/fonts.ts";
import { Frame, IVORY, CRIMSON, AMBER } from "./chronicle/Overlay.tsx";
import { camAt } from "./chronicle/cam.ts";
import { HookSet, HOOK_KEYS, hookLook } from "./hook.tsx";

export const Title: React.FC<{ kicker?: string; chip: string; chipColor?: string; o?: number }> = ({ kicker = "SPORTFACTS · TINJU", chip, chipColor = AMBER, o = 1 }) => (
  <div style={{ position: "absolute", inset: 0, opacity: o }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 236, textAlign: "center" }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 10, color: IVORY, opacity: 0.9 }}>{kicker}</div>
      <div style={{ fontFamily: F_STAMP, fontSize: 124, lineHeight: 0.98, color: IVORY, letterSpacing: 1, textShadow: "0 8px 34px rgba(0,0,0,0.6)", marginTop: 8 }}>
        JUARA KELAS BERAT
        <br />
        TERMUDA
      </div>
      <div style={{ margin: "18px auto 0", width: 240, height: 8, background: CRIMSON }} />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 600, textAlign: "center" }}>
      <span style={{ display: "inline-block", fontFamily: F_LABEL, fontWeight: 800, fontSize: 56, letterSpacing: 5, color: "#120d0b", background: chipColor, padding: "10px 30px 8px", boxShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>{chip}</span>
    </div>
  </div>
);

export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = 2 + frame / fps;
  const [h] = useState(() => delayRender("sf50 fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => { chronicleFontsReady().then(() => { setOk(true); continueRender(h); }); }, [h]);
  return (
    <AbsoluteFill style={{ background: "#060a1a" }}>
      {ok && (
        <>
          <ShotCanvas shot={camAt(HOOK_KEYS(7), t)} look={hookLook(0)} frame={frame}>
            <HookSet t={t} brk={0} cheer={1} />
          </ShotCanvas>
          <Frame width={width} height={height}>
            <Title chip="20 TH 4 BLN" />
          </Frame>
        </>
      )}
    </AbsoluteFill>
  );
};
