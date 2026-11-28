// EP16 "Kenapa air laut asin tapi air sungai tidak?" — FELTCRAFT felt diorama, VO-locked (81.69 s) + 3 s outro.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, Sequence, getStaticFiles, useCurrentFrame, useVideoConfig } from "remotion";
import { BlenderPlate } from "../../core/assets/BlenderPlate.tsx";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { Subtitle } from "../../core/hud/Subtitle.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { FELTCRAFT_PALETTE as P } from "../../kits/feltcraft/lib/palette";
import words from "../../../public/audio/vo-words.json";
import { LAUT_SECONDS, OUTRO_SECONDS, SCENES as SPANS, clamp01, sceneAt, type SceneId, type V3 } from "./timeline.ts";
import { SCENES, cameraAt } from "./scenes.tsx";

// Subtitle display: brand word in caps.
const SUB_WORDS = (words as { text: string; start: number; end: number }[]).map((w) => ({
  ...w,
  text: w.text.replace(/^Audira/, "AUDIRA"),
}));

type Look = { bg: string; hemi: [string, string, number]; key: [number, number, number, string]; ki: number; rim: number; fog: [number, number] };
// Lower hemi + stronger warm key and rim: Kopi and the mountains separate from the felt ground; nearer fog layers BG/MG/FG.
const DAY: Look = { bg: "#D6E7EE", hemi: ["#D7E8FF", "#E8C99A", 0.4], key: [-4, 6.5, 5, P.keyWarm], ki: 2.9, rim: 1.6, fog: [9, 30] };
const GOLD: Look = { bg: "#F0C9A0", hemi: ["#FFD8B0", "#B98868", 0.45], key: [-6, 3.2, 3, "#FFB070"], ki: 2.9, rim: 1.9, fog: [8, 26] };
const LOOK: Record<SceneId, Look> = {
  hook: DAY,
  batu: { ...DAY, bg: "#CFDDE3", fog: [15, 36] },
  sungai: { ...DAY, fog: [12, 30] },
  uap: { ...DAY, bg: "#E3EDF0" },
  // top-down view: fog measured from the high camera, so push it back
  siklus: { ...DAY, fog: [12, 32] },
  dasar: { bg: "#4A5296", hemi: ["#8C95D6", "#3A2F4A", 0.55], key: [-3, 6, 5, "#FFB27A"], ki: 1.4, rim: 1.2, fog: [10, 26] },
  meja: { ...DAY, bg: "#EADBC0", key: [-3, 5, 4, P.keyWarm], fog: [10, 26] },
  payoff: GOLD,
  outro: GOLD,
};

// ───────────────────────────────── felt HUD cards (12 fps pop, count-ups land before the spoken word)
type Card = { from: number; to: number; title: string; sub?: string; count?: { to: number; dur?: number; prefix?: string; suffix?: string }; seq?: string[] };
const CARDS: Card[] = [
  { from: -0.3, to: 5.1, title: "KENAPA LAUT ASIN?", sub: "tapi sungai tidak" },
  { from: 8.4, to: 10.4, title: "HUJAN SEDIKIT ASAM" },
  { from: 11.8, to: 14.1, title: "BATU TERKIKIS" },
  { from: 14.3, to: 18.4, title: "ION", sub: "butir garam super kecil" },
  { from: 18.6, to: 20.4, title: "SUNGAI MENGANGKUT ION" },
  { from: 20.5, to: 24.3, title: "AIR SUNGAI JUGA BERGARAM" },
  { from: 24.4, to: 27.2, title: "AIR SUNGAI", sub: "bagian per sejuta", count: { to: 1000, dur: 0.45, prefix: "< " } },
  { from: 27.3, to: 29.3, title: "LIDAH TAK BISA MERASA" },
  { from: 32.4, to: 34.6, title: "LAUT = UJUNG JALAN" },
  { from: 34.8, to: 37.0, title: "AIR MENGUAP" },
  { from: 37.1, to: 39.2, title: "GARAM TERTINGGAL" },
  { from: 39.3, to: 42.9, title: "HUJAN LAGI, GARAM BARU" },
  { from: 43.0, to: 47.0, title: "PUTARAN", sub: "terus-menerus", seq: ["×1", "×2", "×5", "×10", "×100", "×1.000"] },
  { from: 47.0, to: 51.7, title: "GARAM MASUK, AIR PERGI" },
  { from: 51.9, to: 54.0, title: "SUMBER DARI DASAR LAUT" },
  { from: 55.8, to: 57.4, title: "DIPANASKAN MAGMA" },
  { from: 57.5, to: 59.5, title: "CEROBONG PANAS" },
  { from: 61.2, to: 62.65, title: "GARAM / 1 KG AIR LAUT", sub: "± 3,5%", count: { to: 35, suffix: " g" } },
  { from: 62.7, to: 65.7, title: "NATRIUM + KLORIDA", count: { to: 85, suffix: "%" } },
  { from: 65.8, to: 67.6, title: "= GARAM DAPUR" },
  { from: 72.0, to: 74.2, title: "SUNGAI = KURIR" },
  { from: 74.2, to: 75.7, title: "LAUT = GUDANG" },
];

const easeOutBack = (x: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const HudCard: React.FC<{ t: number; c: Card }> = ({ t, c }) => {
  const k = useFormat().scale;
  const tt = Math.floor(t * 12) / 12;
  if (tt < c.from || tt > c.to) return null;
  const inA = clamp01((tt - c.from) / 0.3);
  const out = clamp01((c.to - tt) / 0.2);
  const s = easeOutBack(inA) * (0.85 + 0.15 * out);
  let big: string | null = null;
  if (c.count) {
    const v = c.count.to * clamp01((tt - c.from) / (c.count.dur ?? 0.35));
    big = `${c.count.prefix ?? ""}${Math.round(v).toLocaleString("id-ID")}${c.count.suffix ?? ""}`;
  } else if (c.seq) {
    big = c.seq[Math.min(c.seq.length - 1, Math.floor((tt - c.from) / 0.5))];
  }
  return (
    <AbsoluteFill style={{ alignItems: "center", pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 250 * k,
          left: "50%",
          width: "max-content",
          transform: `translateX(-50%) scale(${s * k})`,
          transformOrigin: "top center",
          opacity: Math.min(inA * 2, out),
          background: P.hudPaper,
          border: `6px dashed ${P.hudAccent}`,
          outline: `10px solid ${P.hudPaper}`,
          borderRadius: 26,
          padding: "22px 44px",
          maxWidth: 940,
          textAlign: "center",
          color: P.hudInk,
          fontFamily: FONT,
          boxShadow: "0 10px 0 rgba(74,46,30,0.18)",
        }}
      >
        {big ? <div style={{ fontSize: 132, fontWeight: 900, lineHeight: 1, color: P.hudAccent }}>{big}</div> : null}
        {/* one line always: shrink long titles instead of wrapping */}
        <div style={{ fontSize: Math.min(big ? 52 : 68, Math.floor(1200 / Math.max(1, c.title.length))), fontWeight: 900, lineHeight: 1.08, letterSpacing: 1, whiteSpace: "nowrap" }}>{c.title}</div>
        {c.sub ? <div style={{ fontSize: 44, fontWeight: 700, marginTop: 8, opacity: 0.85 }}>{c.sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Key light that follows the camera target so every scene keeps a warm side key with soft shadows. */
const Lights: React.FC<{ look: Look; target: V3 }> = ({ look, target }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(target[0], target[1], target[2]);
  const [kx, ky, kz, kc] = look.key;
  return (
    <>
      <hemisphereLight args={[look.hemi[0], look.hemi[1], look.hemi[2]]} />
      <primitive object={tgt} />
      <directionalLight
        position={[target[0] + kx, target[1] + ky, target[2] + kz]}
        color={kc}
        intensity={look.ki}
        target={tgt}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[target[0] + 5, target[1] + 4, target[2] - 6]} color="#FFF1DC" intensity={look.rim} />
      <directionalLight position={[target[0], target[1] + 2, target[2] + 8]} color="#FFFFFF" intensity={0.35} />
    </>
  );
};

// Blender hero shot (blender/shots.json): felt seafloor vents, opens the "dasar" scene.
const VENT = { start: 51.78, seconds: 3.92 };

export const LautFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sc = sceneAt(t);
  const id = sc.id;
  const look = LOOK[id];
  const cam = cameraAt(t, id);
  const Scene = SCENES[id];
  // Short cream dip on every cut (except into the outro, which continues the payoff world).
  const ventHasPlate = getStaticFiles().some((f) => f.name.startsWith("blender/vent/"));
  const cuts = [...SPANS.filter((s) => s.start > 0.01 && s.id !== "outro").map((s) => s.start), VENT.start + VENT.seconds];
  const edge = cuts.reduce((m, c) => Math.min(m, Math.abs(t - c)), 99);
  const dip = edge < 0.1 ? 1 - edge / 0.1 : 0;

  return (
    <AbsoluteFill style={{ background: look.bg }}>
      <FilmScene
        frame={frame}
        shot={{ pos: cam.pos, target: cam.target, fov: cam.fov }}
        background={look.bg}
        profile={COLOR_PROFILES.DOCUMENTARY_WARM}
        hdri="warmStudio"
        exposure={0.82}
        envIntensity={0.25}
        ao
        near={0.05}
        far={80}
      >
        <color attach="background" args={[look.bg]} />
        <fog attach="fog" args={[look.bg, look.fog[0], look.fog[1]]} />
        <Lights look={look} target={cam.target} />
        <Scene t={t} />
      </FilmScene>
      <Sequence from={Math.round(VENT.start * fps)} durationInFrames={Math.round(VENT.seconds * fps)} layout="none">
        {/* Until the PNG sequence exists, push in on the preview still so the draft does not park. */}
        <AbsoluteFill style={ventHasPlate ? undefined : { transform: `scale(${1.04 + 0.1 * clamp01((t - VENT.start) / VENT.seconds)})`, transformOrigin: "50% 40%" }}>
          <BlenderPlate id="vent" preview="blender/vent-preview.png" />
        </AbsoluteFill>
      </Sequence>
      {dip > 0 ? <AbsoluteFill style={{ background: P.hudPaper, opacity: dip * 0.85 }} /> : null}
      {CARDS.map((c, i) => (
        <HudCard key={i} t={t} c={c} />
      ))}
      <Subtitle words={SUB_WORDS} frame={frame} fps={fps} offset={0} maxWords={4} size={56} position={1290} plate={P.hudPaper} activeColor="#A8361A" baseColor="#2B170C" futureOpacity={0.62} />
      <Voiceover src="audio/vo.wav" offset={0} />
      {t >= LAUT_SECONDS - OUTRO_SECONDS ? <AudiraOutro seconds={OUTRO_SECONDS} /> : null}
      <AudiraSignature seed="EP16_KENAPA_AIR_LAUT_ASIN_TAPI_AIR_SUNGAI_TID" outroSeconds={OUTRO_SECONDS} />
    </AbsoluteFill>
  );
};
