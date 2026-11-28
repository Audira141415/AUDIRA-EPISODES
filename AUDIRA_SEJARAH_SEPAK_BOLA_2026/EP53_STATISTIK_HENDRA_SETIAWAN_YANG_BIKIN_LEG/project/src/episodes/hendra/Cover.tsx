// EP53 cover still: felt court, cake with a "35" candle pair, pompom shuttle (hook scene frozen at 2.4 s) + title patch.
import React from "react";
import { AbsoluteFill } from "remotion";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { SCENE_FN } from "./scenes.tsx";

export const Ep53Cover: React.FC = () => {
  const s = useFormat().scale;
  const sc = SCENE_FN.hook(2.4);
  return (
    <AbsoluteFill style={{ backgroundColor: sc.bg }}>
      <FilmScene frame={144} shot={sc.shot} background={sc.bg} profile={COLOR_PROFILES.DOCUMENTARY_WARM} exposure={0.82} envIntensity={0.25} ao near={0.05} far={200}>
        <fog attach="fog" args={sc.fog} />
        {sc.node}
      </FilmScene>
      <div style={{ position: "absolute", left: 0, right: 0, top: 300 * s, display: "flex", flexDirection: "column", alignItems: "center", gap: 18 * s, fontFamily: FONT, fontWeight: 900 }}>
        <div style={{ background: "#FFF7E8", color: "#D8433A", fontSize: 96 * s, padding: `${14 * s}px ${36 * s}px`, borderRadius: 26 * s, border: `${4 * s}px dashed rgba(74,46,30,0.45)`, outline: `${8 * s}px solid #FFF7E8`, transform: "rotate(-2deg)" }}>
          JUARA DI UMUR 35
        </div>
        <div style={{ background: "#D8433A", color: "#FFF7E8", fontSize: 60 * s, padding: `${10 * s}px ${32 * s}px`, borderRadius: 60 * s, transform: "rotate(1.5deg)" }}>
          HENDRA SETIAWAN
        </div>
      </div>
    </AbsoluteFill>
  );
};
