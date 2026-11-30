// EP60 Rekor Badminton Indonesia — MARBLEMUSEUM film (Remotion + R3F, G21 rebuild after BATIKFORGE).
// Six marble museum environments (hall, trophy hall, records gallery, gallery wing, banner room, vitrine room), eight sets swapped by visibility,
// a moving camera in every scene, DOF + per-environment fog, a camera-locked blurred foreground per scene. VO is the master clock (public/audio/vo.wav).
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene, type FilmShot } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { DISPLAY } from "../../core/type/displayFonts.ts";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { MARBLE_PALETTE as P } from "../../kits/marblemuseum/lib/palette.ts";
import { Hud, Karaoke } from "./Hud.tsx";
import { ENV_LOOK, ENV_OF, Hall, LensForeground, Sets } from "./parts.tsx";
import { BADMINTON_SECONDS, OUTRO_SECONDS, SCENES, glide, lerp, sceneAt, type SceneId } from "./timeline.ts";

export { BADMINTON_SECONDS };

const BG = "#140F0C";
const CAM_Y = 1.7;
// Aim every shot 0.4 m higher so the subjects sit low in frame (floor line ≈ y 1540, above the bottom UI band).
const TY_LIFT = 0.4;

// Camera keys per scene: the camera glides key → key between beat times (scene start, beats…, scene end).
// Each beat is its own shot in docs/SHOTLIST.md (no single framing holds longer than ~12 s).
type Key = { az: number; d: number; tx: number; ty: number; y?: number; tz?: number };
type Move = { beats: number[]; keys: Key[] };
const MOVES: Record<SceneId, Move> = {
  // hall: dolly in on the shuttles raining onto the velvet plinth
  c00: { beats: [], keys: [{ az: -16, d: 6.4, tx: 0.2, ty: 0.6 }, { az: -6, d: 5.4, tx: 0, ty: 0.6, y: 1.4 }] },
  // crane down from the AUDIRA wall plaque onto the plinth where the Piala Thomas replaces the shuttle
  c01: { beats: [], keys: [{ az: 12, d: 6.6, tx: 0, ty: 0.9, y: 2.8 }, { az: 4, d: 5.8, tx: 0.05, ty: 0.9, y: 1.8 }] },
  // trophy hall: low aisle push between the 14 plinths
  c02: { beats: [19.6], keys: [{ az: -12, d: 7.8, tx: 0, ty: 0.9, y: 0.95, tz: -2.75 }, { az: -3, d: 6.9, tx: 0, ty: 0.9, y: 1.05, tz: -2.75 }, { az: 9, d: 6.0, tx: 0, ty: 0.95, y: 1.2, tz: -2.75 }] },
  // records gallery: arc across the rising plinths 1994 → 2002
  c03: { beats: [31.0], keys: [{ az: 28, d: 5.0, tx: 0, ty: 0.55, y: 1.3 }, { az: 10, d: 4.6, tx: 0, ty: 0.65, y: 1.5 }, { az: -6, d: 4.0, tx: 0.1, ty: 0.7, y: 1.8 }] },
  // gallery wing: the Rudy stele, the All England calendar, then the record book
  c04: { beats: [44.3, 49.3], keys: [{ az: -18, d: 5.2, tx: -0.55, ty: 0.7, y: 1.0 }, { az: -6, d: 4.8, tx: -0.5, ty: 0.75, y: 1.1 }, { az: 8, d: 4.2, tx: 0.85, ty: 0.75, y: 1.4, tz: -0.9 }, { az: 14, d: 3.4, tx: 0.7, ty: 0.5, y: 1.6, tz: 0.6 }] },
  // banner room: up on the framed flag, the two steles, push in on the gold medal vitrine
  c05: { beats: [58.6, 61.0, 63.4, 66.5], keys: [{ az: -4, d: 4.6, tx: -1.0, ty: 1.25, y: 1.2, tz: -1.9 }, { az: 0, d: 4.8, tx: 0, ty: 0.8, y: 1.15, tz: -0.5 }, { az: 5, d: 4.3, tx: 0, ty: 0.8, y: 1.2, tz: -0.5 }, { az: -10, d: 4.0, tx: 1.0, ty: 0.5, y: 1.2, tz: -0.95 }, { az: 8, d: 2.8, tx: 0.95, ty: 0.55, y: 1.3, tz: 0.6 }, { az: -14, d: 2.3, tx: 0.95, ty: 0.55, y: 1.35, tz: 0.6 }] },
  // vitrine room: macro on the shuttle under glass, pull back to the hourglass flip
  c06: { beats: [75.0, 80.0], keys: [{ az: -20, d: 1.3, tx: 0, ty: 0.7, y: 1.2 }, { az: -10, d: 3.6, tx: 0.35, ty: 0.55, y: 1.25 }, { az: 12, d: 3.2, tx: 0.4, ty: 0.5, y: 1.3 }, { az: 18, d: 2.9, tx: 0.4, ty: 0.5, y: 1.35 }] },
  // payoff hall: wide push-in on the collection, crane up to the chandelier and the AUDIRA plaque
  c07: { beats: [91.0], keys: [{ az: 40, d: 3.4, tx: 0, ty: 0.9, y: 1.6 }, { az: -30, d: 3.2, tx: 0, ty: 0.95, y: 1.7 }, { az: -6, d: 6.6, tx: 0, ty: 1.0, y: 4.2 }] },
};

export const shotAt = (t: number): FilmShot & { focus: number } => {
  const sc = sceneAt(t);
  const m = MOVES[sc.id];
  const times = [sc.start, ...m.beats, sc.end];
  let i = 0;
  while (i < times.length - 2 && t >= times[i + 1]) i++;
  const k = glide((t - times[i]) / (times[i + 1] - times[i]));
  const a = m.keys[i];
  const b = m.keys[i + 1];
  const az = (lerp(a.az, b.az, k) * Math.PI) / 180;
  const d = lerp(a.d, b.d, k);
  const tx = lerp(a.tx, b.tx, k);
  const ty = lerp(a.ty, b.ty, k);
  const y = lerp(a.y ?? CAM_Y, b.y ?? CAM_Y, k);
  const tz = lerp(a.tz ?? 0, b.tz ?? 0, k);
  return {
    pos: [tx + d * Math.sin(az), y, tz + d * Math.cos(az)],
    target: [tx, ty + TY_LIFT, tz],
    fov: 32,
    focus: Math.hypot(d, y - ty - TY_LIFT),
  };
};

const CUTS = SCENES.slice(1).map((s) => s.start);

export const BadmintonStage: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const shot = shotAt(t);
  const fade = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(t - c) / 0.2));
  const env = ENV_OF[sceneAt(t).id];
  const look = ENV_LOOK[env];
  return (
    <FilmScene
      frame={frame}
      shot={shot}
      background={look.bg}
      profile={COLOR_PROFILES.APPLE_STUDIO_CLEAN}
      hdri="warmStudio"
      exposure={0.82}
      envIntensity={0.35}
      ao
      focus={shot.focus}
      aperture={0.012}
      maxBlur={0.04}
      near={0.05}
      far={60}
      fade={fade * 0.85}
      fadeColor={look.bg}
    >
      <fogExp2 key={env} attach="fog" args={[look.fog, look.density]} />
      <Hall t={t} />
      <Sets t={t} />
      <LensForeground t={t} pos={shot.pos} target={shot.target} />
    </FilmScene>
  );
};

export const BadmintonFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <Voiceover src="audio/vo.wav" offset={0} />
      <BadmintonStage t={t} frame={frame} />
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 80% 62% at 50% 50%, rgba(0,0,0,0) 58%, rgba(14,9,6,0.5) 100%)", pointerEvents: "none" }} />
      <Hud t={t} fps={fps} />
      <Karaoke t={t} />
      <AudiraSignature seed="sportfacts-EP60" outroSeconds={OUTRO_SECONDS} code="SPORTFACTS" opacity={0.48} />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
    </AbsoluteFill>
  );
};

/** Cover still: the hook frame (shuttles raining onto the velvet plinth in the marble hall) + title. */
export const BadmintonCover: React.FC = () => {
  const sc = useFormat().scale;
  return (
    <AbsoluteFill style={{ backgroundColor: BG }}>
      <BadmintonStage t={2.2} frame={132} />
      <div style={{ position: "absolute", left: 60 * sc, right: 60 * sc, top: 280 * sc, display: "flex", flexDirection: "column", gap: 14 * sc }}>
        <div style={{ alignSelf: "flex-start", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 44 * sc, letterSpacing: 4 * sc, color: P.hudGilt, background: "rgba(29,26,23,0.92)", borderLeft: `${6 * sc}px solid ${P.gilt}`, padding: `${8 * sc}px ${22 * sc}px` }}>
          AUDIRA SPORT FACTS
        </div>
        <div style={{ fontFamily: DISPLAY.condensed, fontSize: 150 * sc, lineHeight: 1.0, color: "#FAF6EE", textShadow: `0 ${6 * sc}px ${24 * sc}px rgba(0,0,0,0.7)` }}>
          REKOR BADMINTON
          <br />
          <span style={{ color: P.hudGilt }}>INDONESIA</span>
        </div>
      </div>
    </AbsoluteFill>
  );
};
