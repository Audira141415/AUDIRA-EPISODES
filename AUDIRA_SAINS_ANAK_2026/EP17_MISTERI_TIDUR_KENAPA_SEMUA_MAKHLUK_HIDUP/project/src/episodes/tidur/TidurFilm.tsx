// EP17 "Misteri Tidur" — PLUSHFORGE night bedroom, VO-locked (94.8 s) + 3.2 s outro.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { Subtitle } from "../../core/hud/Subtitle.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { PLUSH_GRADE, PLUSH_PALETTE as P } from "../../kits/plushforge/lib/palette.ts";
import words from "../../../public/audio/vo-words.json";
import { NightLights } from "./parts.tsx";
import { OUTRO_START, SCENES as SPANS, clamp01, sceneAt, type SceneId } from "./timeline.ts";
import { SCENES, cameraAt } from "./scenes.tsx";

const OUTRO_SECONDS = 3.2;

// Subtitle display: brand word in caps.
const SUB_WORDS = (words as { text: string; start: number; end: number }[]).map((w) => ({
  ...w,
  text: w.text.replace(/^Audira/, "AUDIRA"),
}));

const CHAPTER: Record<SceneId, string> = {
  hook: "MISTERI TIDUR",
  intro: "SEMUA MAKHLUK TIDUR",
  ubur: "TANPA OTAK, TETAP TIDUR",
  tikus: "KALAU TIDAK TIDUR?",
  burung: "TIDUR SEPARUH OTAK",
  otak: "OTAK BERSIH-BERSIH",
  ingatan: "TIDUR & INGATAN",
  payoff: "JAWABANNYA?",
  outro: "",
};

// ───────────────────────────────── felt HUD cards (12 fps pop, every number, year and name)
type Card = { from: number; to: number; title: string; sub?: string; count?: { to: number; dur?: number; prefix?: string; suffix?: string } };
const CARDS: Card[] = [
  { from: 4.6, to: 6.6, title: "KENAPA?", sub: "sains belum tahu pasti" },
  { from: 8.3, to: 10.4, title: "HALO, INI AUDIRA" },
  { from: 10.9, to: 11.7, title: "TIDAK MAKAN" },
  { from: 11.7, to: 13.3, title: "TIDAK BERMAIN" },
  { from: 13.3, to: 15.6, title: "SULIT LIHAT BAHAYA" },
  { from: 17.5, to: 20.4, title: "TAHUN", count: { to: 2017, dur: 0.5 } },
  { from: 20.5, to: 22.0, title: "CASSIOPEA", sub: "ubur-ubur terbalik" },
  { from: 22.1, to: 24.8, title: "MALAM = DENYUT PELAN" },
  { from: 25.0, to: 27.9, title: "LAMBAT MEMBALAS SENTUHAN" },
  { from: 28.0, to: 29.0, title: "SIANGNYA LESU" },
  { from: 29.05, to: 33.3, title: "HYDRA", sub: "tanpa otak, tetap mirip tidur" },
  { from: 33.6, to: 37.0, title: "PERCOBAAN TAHUN", count: { to: 1989, dur: 0.5 } },
  { from: 39.1, to: 41.8, title: "SAKIT PARAH DALAM", sub: "11–32 HARI" },
  { from: 41.9, to: 43.9, title: "MAKAN LEBIH BANYAK ↑" },
  { from: 44.0, to: 46.0, title: "TUBUH TETAP MENYUSUT ↓" },
  { from: 47.6, to: 49.2, title: "SATU MATA TERBUKA" },
  { from: 49.25, to: 51.0, title: "SETENGAH OTAK TERJAGA" },
  { from: 51.1, to: 54.4, title: "BAHAYA ↑ = SEPARUH OTAK ↑" },
  { from: 54.7, to: 58.9, title: "PETUNJUK TAHUN", count: { to: 2013, dur: 0.5 } },
  { from: 59.0, to: 62.0, title: "RUANG ANTAR SEL MELEBAR", count: { to: 60, dur: 0.4, prefix: "± ", suffix: "%" } },
  { from: 63.4, to: 64.7, title: "LIMBAH DIBUANG" },
  { from: 64.7, to: 65.8, title: "BETA-AMILOID" },
  { from: 67.3, to: 70.2, title: "TIDUR MEMBANTU INGATAN" },
  { from: 70.3, to: 72.6, title: "PUTAR ULANG HARI INI" },
  { from: 72.7, to: 75.6, title: "SIMPAN JANGKA PANJANG" },
  { from: 76.0, to: 78.6, title: "BELUM ADA TEORI LENGKAP" },
  { from: 78.7, to: 80.4, title: "TAHUN", count: { to: 2008, dur: 0.4 } },
  { from: 80.5, to: 85.9, title: "CIRELLI & TONONI", sub: "belum ada hipotesis yang cukup" },
  { from: 86.1, to: 90.9, title: "BELUM ADA JAWABAN LENGKAP", sub: "dan itu seru!" },
  { from: 91.1, to: 93.1, title: "TIDUR ANAK SEKOLAH", sub: "9–11 JAM" },
  { from: 93.2, to: 94.4, title: "OTAK BERSIH-BERSIH" },
  { from: 94.4, to: 95.3, title: "MISTERI TIDUR" },
];

const easeOutBack = (x: number) => {
  const c1 = 1.70158, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};

const CREAM = "rgba(250,241,226,0.94)";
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
    big = `${c.count.prefix ?? ""}${Math.round(v)}${c.count.suffix ?? ""}`;
  }
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 372 * k,
          left: "50%",
          width: "max-content",
          transform: `translateX(-50%) scale(${s * k})`,
          transformOrigin: "top center",
          opacity: Math.min(inA * 2, out),
          background: CREAM,
          border: `6px dashed ${P.embroideryShade}`,
          outline: `10px solid ${CREAM}`,
          borderRadius: 26,
          padding: "22px 44px",
          maxWidth: 940,
          textAlign: "center",
          color: P.hud,
          fontFamily: FONT,
          boxShadow: "0 12px 0 rgba(10,6,16,0.35)",
        }}
      >
        {big ? <div style={{ fontSize: 132, fontWeight: 900, lineHeight: 1, color: P.accent }}>{big}</div> : null}
        <div style={{ fontSize: Math.min(big ? 52 : 68, Math.floor(1200 / Math.max(1, c.title.length))), fontWeight: 900, lineHeight: 1.08, letterSpacing: 1, whiteSpace: "nowrap" }}>{c.title}</div>
        {c.sub ? <div style={{ fontSize: 44, fontWeight: 700, marginTop: 8, opacity: 0.85, color: c.sub.match(/\d/) ? P.accent : P.hud }}>{c.sub}</div> : null}
      </div>
    </AbsoluteFill>
  );
};

/** Chapter chip under the top safe zone for the first 2.2 s of each scene. */
const Chapter: React.FC<{ t: number; id: SceneId; start: number }> = ({ t, id, start }) => {
  const k = useFormat().scale;
  const label = CHAPTER[id];
  const tt = Math.floor(t * 12) / 12 - start;
  if (!label || tt < 0 || tt > 2.2) return null;
  const a = Math.min(clamp01(tt / 0.25), clamp01((2.2 - tt) / 0.3));
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div
        style={{
          position: "absolute",
          top: 262 * k,
          left: "50%",
          transform: `translateX(-50%) translateY(${(1 - a) * -12 * k}px) scale(${k})`,
          transformOrigin: "top center",
          opacity: a,
          background: P.hud,
          color: "#FFF6E6",
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: 40,
          letterSpacing: 3,
          padding: "8px 26px",
          borderRadius: 999,
          border: `3px dashed ${P.embroidery}`,
          whiteSpace: "nowrap",
        }}
      >
        {label}
      </div>
    </AbsoluteFill>
  );
};

export const TidurFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sc = sceneAt(t);
  const id = sc.id;
  const cam = cameraAt(t, id);
  const Scene = SCENES[id];
  // Short plum dip on every cut (not into the outro, which continues the payoff world).
  const cuts = SPANS.filter((s) => s.start > 0.01 && s.id !== "outro").map((s) => s.start);
  const edge = cuts.reduce((m, c) => Math.min(m, Math.abs(t - c)), 99);
  const dip = edge < 0.1 ? 1 - edge / 0.1 : 0;

  return (
    <AbsoluteFill style={{ background: P.bg }}>
      <FilmScene
        frame={frame}
        shot={{ pos: cam.pos, target: cam.target, fov: cam.fov }}
        background={P.bg}
        profile={PLUSH_GRADE}
        hdri="warmStudio"
        exposure={0.85}
        envIntensity={0.35}
        ao
        near={0.02}
        far={40}
        focus={cam.focus}
        aperture={0.0018}
        maxBlur={0.006}
      >
        <color attach="background" args={[P.bg]} />
        <fog attach="fog" args={[P.bg, 3, 9]} />
        <NightLights />
        <Scene t={t} />
      </FilmScene>
      {dip > 0 ? <AbsoluteFill style={{ background: P.bg, opacity: dip * 0.85 }} /> : null}
      <Chapter t={t} id={id} start={sc.start} />
      {CARDS.map((c, i) => (
        <HudCard key={i} t={t} c={c} />
      ))}
      <Subtitle words={SUB_WORDS} frame={frame} fps={fps} offset={0} maxWords={3} size={56} position={1290} plate="rgba(42,30,50,0.78)" activeColor={P.embroidery} baseColor="#FFF6E6" futureOpacity={0.62} />
      <Voiceover src="audio/vo.wav" offset={0} />
      {t >= OUTRO_START ? <AudiraOutro seconds={OUTRO_SECONDS} code="SAINS" /> : null}
      <AudiraSignature seed="sains-anak-EP17" code="SAINS" handle="@AudiraSains" outroSeconds={OUTRO_SECONDS} />
    </AbsoluteFill>
  );
};
