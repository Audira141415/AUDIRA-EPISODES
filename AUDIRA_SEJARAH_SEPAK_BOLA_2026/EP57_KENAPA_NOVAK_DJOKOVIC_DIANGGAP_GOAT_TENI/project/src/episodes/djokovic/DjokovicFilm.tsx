// EP57 "Kenapa Novak Djokovic Dianggap GOAT Tenis" — AUDIRA Sport Facts, DATAPHYSICAL finish (APPLE_STUDIO_CLEAN),
// Remotion + R3F. Audio master clock: public/audio/vo.wav (84.70 s) at offset 0; film 87.7 s incl. 3 s outro card.
// One walnut plinth in an aluminium-column studio; seven dioramas rise out of it on the VO beats (timeline.ts).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene, type FilmShot } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { DISPLAY } from "../../core/type/displayFonts.ts";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Hud, Karaoke } from "./Hud.tsx";
import { Beograd, Cases, Data, Duopoly, Hook, LensForeground, Lights, Payoff, Plinth, Rise, Studio, Wimbledon } from "./parts.tsx";
import { DJOKOVIC_SECONDS, OUTRO_SECONDS, SCENES, glide, lerp, ramp } from "./timeline.ts";

export { DJOKOVIC_SECONDS };

const BG = "#232428";

// Orbit keys: az (deg), distance, elevation above target, target y, fov. Continuous, never parked.
type Key = { t: number; az: number; d: number; el: number; ty?: number; fov?: number; tx?: number };
const KEYS: Key[] = [
  { t: 0, az: -18, d: 8.2, el: 1.9 },
  { t: 3.5, az: -8, d: 7.2, el: 1.5 },
  { t: 7.96, az: 4, d: 7.0, el: 1.7, tx: -0.35 },
  { t: 11, az: 12, d: 6.8, el: 2.0, tx: -0.35 },
  { t: 14.3, az: 20, d: 7.3, el: 2.4 },
  { t: 18, az: 10, d: 7.0, el: 2.6 },
  { t: 22.99, az: -6, d: 6.6, el: 3.0 },
  { t: 26.5, az: -14, d: 7.4, el: 1.4, ty: 1.15 },
  { t: 30.28, az: -22, d: 7.0, el: 1.2, ty: 1.15 },
  { t: 34, az: -10, d: 7.0, el: 2.0 },
  { t: 38.2, az: 2, d: 6.4, el: 1.8 },
  { t: 43.33, az: 14, d: 6.8, el: 2.2, ty: 0.6 },
  { t: 47, az: 10, d: 5.4, el: 1.6, ty: 0.62 },
  { t: 52.5, az: 2, d: 5.2, el: 1.5, ty: 0.62 },
  { t: 56.88, az: -4, d: 7.2, el: 2.6 },
  { t: 60, az: -14, d: 7.6, el: 1.8 },
  { t: 66, az: -4, d: 7.0, el: 1.6 },
  { t: 73.11, az: 10, d: 7.4, el: 2.0 },
  { t: 77, az: 18, d: 6.6, el: 1.7 },
  { t: 82, az: 6, d: 6.2, el: 1.9 },
  { t: DJOKOVIC_SECONDS, az: -2, d: 7.6, el: 2.3 },
];

export const shotAt = (t: number): FilmShot & { focus: number } => {
  let i = KEYS.findIndex((k) => k.t > t) - 1;
  if (i < 0) i = t < KEYS[0].t ? 0 : KEYS.length - 2;
  const a = KEYS[i];
  const b = KEYS[i + 1];
  const k = glide((t - a.t) / (b.t - a.t));
  const az = (lerp(a.az, b.az, k) * Math.PI) / 180;
  const d = lerp(a.d, b.d, k);
  const el = lerp(a.el, b.el, k);
  const ty = lerp(a.ty ?? 0.75, b.ty ?? 0.75, k);
  const fov = lerp(a.fov ?? 32, b.fov ?? 32, k);
  // tx: lateral truck (target and camera together) to clear the left HUD chips
  const tx = lerp(a.tx ?? 0, b.tx ?? 0, k);
  const target = [tx, ty, 0] as const;
  // focus on the target height: the cases file now stands upright at ty, so the stamp stays sharp
  const fy = ty;
  return { pos: [tx + d * Math.sin(az), ty + el, d * Math.cos(az)], target, fov, focus: Math.hypot(d, el + ty - fy) };
};

const CUTS = SCENES.slice(2).map((s) => s.start);

export const DjokovicStage: React.FC<{ t: number; frame: number; withText?: boolean }> = ({ t, frame }) => {
  const shot = shotAt(t);
  const golden = ramp(t, 73.1, 74.2);
  const fade = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(t - c) / 0.18));
  return (
    <FilmScene
      frame={frame}
      shot={shot}
      background={BG}
      profile={COLOR_PROFILES.APPLE_STUDIO_CLEAN}
      hdri="studio"
      exposure={1}
      envIntensity={0.55}
      ao
      focus={shot.focus}
      aperture={0.004}
      maxBlur={0.02}
      near={0.05}
      far={120}
      fade={fade * 0.75}
      fadeColor={BG}
    >
      <fogExp2 attach="fog" args={[BG, 0.018]} />
      <Lights golden={golden} />
      <Studio golden={golden} />
      <Plinth />
      <Rise d="hook" t={t}>
        <Hook t={t} />
      </Rise>
      <Rise d="beograd" t={t}>
        <Beograd t={t} />
      </Rise>
      <Rise d="duopoly" t={t}>
        <Duopoly t={t} />
      </Rise>
      <Rise d="wimbledon" t={t}>
        <Wimbledon t={t} />
      </Rise>
      <Rise d="cases" t={t}>
        <Cases t={t} />
      </Rise>
      <Rise d="data" t={t}>
        <Data t={t} />
      </Rise>
      <Rise d="payoff" t={t}>
        <Payoff t={t} />
      </Rise>
      <LensForeground pos={shot.pos} target={shot.target} fov={shot.fov ?? 32} />
    </FilmScene>
  );
};

export const DjokovicFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Voiceover src="audio/vo.wav" offset={0} />
      <DjokovicStage t={t} frame={frame} />
      {/* radial vignette: pulls the eye to the set, darkens the column forest at the edges */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 75% 60% at 50% 45%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.45) 100%)", pointerEvents: "none" }} />
      <Hud t={t} fps={fps} />
      <Karaoke t={t} />
      <AudiraSignature seed="sportfacts-EP57" outroSeconds={OUTRO_SECONDS} code="SPORTFACTS" />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
    </AbsoluteFill>
  );
};

/** Cover still: the 24 column breaking the acrylic plate (hook at 2.2 s) + title. No faces, no logos. */
export const DjokovicCover: React.FC = () => {
  const sc = useFormat().scale;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <DjokovicStage t={2.2} frame={132} />
      <div style={{ position: "absolute", left: 60 * sc, right: 60 * sc, top: 280 * sc, display: "flex", flexDirection: "column", gap: 14 * sc }}>
        <div style={{ alignSelf: "flex-start", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 44 * sc, letterSpacing: 4 * sc, color: "#D2B07A", background: "rgba(14,15,18,0.82)", borderLeft: `${6 * sc}px solid #D4521C`, padding: `${8 * sc}px ${22 * sc}px` }}>
          AUDIRA SPORT FACTS
        </div>
        <div style={{ fontFamily: DISPLAY.condensed, fontSize: 150 * sc, lineHeight: 1.0, color: "#ECEFF4", textShadow: `0 ${6 * sc}px ${24 * sc}px rgba(0,0,0,0.6)` }}>
          24 GELAR,
          <br />
          <span style={{ color: "#FF7A3D" }}>TAPI DIBENCI?</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
