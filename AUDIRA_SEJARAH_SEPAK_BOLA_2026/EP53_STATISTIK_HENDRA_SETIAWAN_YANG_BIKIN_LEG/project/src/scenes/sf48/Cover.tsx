// EP48 cover — CHRONICLE. Kevin (amber contour) in a jump smash at the net, arena roof banks behind,
// "TAK TERKALAHKAN?" + chip "#1 · 215 MINGGU". The film's frame 0 (hook) starts from this shot.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ShotCanvas } from "./chronicle/ShotCanvas.tsx";
import { chronicleFontsReady, F_LABEL, F_STAMP } from "./chronicle/fonts.ts";
import { Frame, IVORY, AMBER, CRIMSON } from "./chronicle/Overlay.tsx";
import type { Shot } from "./chronicle/cam.ts";
import { INK } from "./chronicle/looks.ts";
import { ARENA, BAD, Court, Hall, Players, Shuttle } from "./ArenaSet.tsx";

export const COVER_SHOT: Shot = { pos: [2.4, 1.15, 10.4], target: [-0.35, 2.05, 0.2], fov: 41 };

/** Hook set: Kevin airborne at the net (jump = 0…1 height), Marcus behind, shuttle above the racket. */
export const HookSet: React.FC<{ t: number; jump?: number; hit?: number }> = ({ t, jump = 1, hit = 0 }) => {
  const y = 0.55 * jump;
  return (
    <group>
      <Hall t={t} cheer={0.6} />
      <Court />
      <Players t={t} list={[
        { id: 1, ink: INK.hero, pose: hit > 0.5 ? BAD.hit() : BAD.smash(), pos: [0.35, y, 1.7], rotY: Math.PI - 0.95 },
        { id: 2, ink: INK.ally, pose: BAD.ready(), pos: [-1.4, 0, 4.6], rotY: Math.PI - 0.3 },
        { id: 3, ink: INK.foe, pose: BAD.ready(), pos: [-2.0, 0, -2.3], rotY: 0.35 },
        { id: 4, ink: INK.foe, pose: BAD.ready(), pos: [2.1, 0, -4.6], rotY: -0.3 },
      ]} />
      <Shuttle pos={hit > 0.5 ? [0.05, 1.55 - hit * 0.6, -0.9 - hit * 1.2] : [0.15, 2.95 + y, 1.25]} dir={[0, -0.6, -1]} trail={hit > 0.5 ? [[0.1, 1.9, -0.2], [0.15, 2.2, 0.4], [0.18, 2.5, 0.9]] : []} scale={2.6} />
    </group>
  );
};

export const Title: React.FC<{ chip?: string; o?: number }> = ({ chip = "#1 DUNIA · 215 MINGGU", o = 1 }) => (
  <div style={{ opacity: o }}>
    <div style={{ position: "absolute", left: 0, right: 0, top: 236, textAlign: "center" }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 10, color: IVORY, opacity: 0.9 }}>KEVIN SANJAYA</div>
      <div style={{ fontFamily: F_STAMP, fontSize: 138, lineHeight: 0.98, color: IVORY, letterSpacing: 1, textShadow: "0 8px 34px rgba(0,0,0,0.6)", marginTop: 8 }}>
        TAK
        <br />
        TERKALAHKAN?
      </div>
      <div style={{ margin: "18px auto 0", width: 240, height: 8, background: CRIMSON }} />
    </div>
    <div style={{ position: "absolute", left: 0, right: 0, top: 640, textAlign: "center" }}>
      <span style={{ display: "inline-block", fontFamily: F_LABEL, fontWeight: 800, fontSize: 56, letterSpacing: 4, color: "#120d0b", background: AMBER, padding: "10px 30px 8px", boxShadow: "0 8px 30px rgba(0,0,0,0.5)" }}>{chip}</span>
    </div>
  </div>
);

export const Cover: React.FC = () => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = 2;
  const [h] = useState(() => delayRender("sf48 fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => { chronicleFontsReady().then(() => { setOk(true); continueRender(h); }); }, [h]);
  return (
    <AbsoluteFill style={{ background: "#05070f" }}>
      {ok && (
        <>
          <ShotCanvas shot={COVER_SHOT} look={ARENA} frame={frame}>
            <HookSet t={t} />
          </ShotCanvas>
          <Frame width={width} height={height}>
            <Title />
          </Frame>
        </>
      )}
    </AbsoluteFill>
  );
};
