// EP12 "Kenapa Kita Lupa Mimpi Begitu Bangun Tidur" — AUDIRA Sains Anak, FELTCRAFT, Remotion + R3F.
// Audio master clock: public/audio/vo.wav (78,72 s) at offset 0; film 81,6 s incl. 2,9 s AUDIRA outro card.
// Multi-scene director: 9 scenes from timeline.ts (hook · brain · many · inertia · twins · mouse · hoop · book · outro).
import React, { useMemo } from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { BlenderPlate } from "../../core/assets/BlenderPlate.tsx";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { type WordTiming } from "../../core/hud/Subtitle.tsx";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Hud } from "./Hud.tsx";
import { SCENE_FN } from "./scenes.tsx";
import { MIMPI_SECONDS, OUTRO_SECONDS, SCENES, sceneAt } from "./timeline.ts";
import rawWords from "../../../public/audio/vo-words.json";

export { MIMPI_SECONDS };

/** Spelled-out numbers in the TTS text → digits on screen (longest pattern first). */
const NUMS: [string, string][] = [
  ["seribu sembilan ratus delapan puluh tiga", "1983"],
  ["dua ribu sembilan belas", "2019"],
  ["delapan belas", "18"],
  ["dua menit", "2 menit"],
].map(([a, b]) => [a.toLowerCase(), b]) as [string, string][];

const bare = (s: string) => s.toLowerCase().replace(/[.,!?;:]+$/, "");

export const mergeNumbers = (ws: WordTiming[]): WordTiming[] => {
  const out: WordTiming[] = [];
  for (let i = 0; i < ws.length; ) {
    let hit = false;
    for (const [pat, digits] of NUMS) {
      const toks = pat.split(" ");
      if (i + toks.length > ws.length) continue;
      if (toks.every((tk, j) => bare(ws[i + j].text) === tk)) {
        const last = ws[i + toks.length - 1];
        const punct = last.text.match(/[.,!?;:]+$/)?.[0] ?? "";
        out.push({ text: digits + punct, start: ws[i].start, end: last.end });
        i += toks.length;
        hit = true;
        break;
      }
    }
    if (!hit) out.push(ws[i++]);
  }
  return out;
};

const WORDS: WordTiming[] = mergeNumbers((rawWords as WordTiming[]).map((w) => ({ text: w.text, start: w.start, end: w.end })));
const CUTS = SCENES.slice(1).map((s) => s.start);

/** Karaoke: max 4 words/phrase, 0.4em gaps, dark plate at y 1300, unsaid words >= 0.78 alpha. */
const Karaoke: React.FC<{ t: number }> = ({ t }) => {
  const s = useFormat().scale;
  const phrases = useMemo(() => {
    const out: WordTiming[][] = [];
    let cur: WordTiming[] = [];
    WORDS.forEach((w, i) => {
      if (cur.length && (w.start - WORDS[i - 1].end > 0.3 || cur.length >= 4)) {
        out.push(cur);
        cur = [];
      }
      cur.push(w);
    });
    if (cur.length) out.push(cur);
    return out;
  }, []);
  const ph = phrases.find((p) => t >= p[0].start - 0.05 && t < p[p.length - 1].end + 0.35);
  if (!ph) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 70 * s, right: 70 * s, top: 1300 * s, display: "flex", justifyContent: "center" }}>
        <div
          style={{
            display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.4em", rowGap: 0,
            fontFamily: FONT, fontWeight: 800, fontSize: 54 * s, lineHeight: 1.22,
            background: "rgba(40,24,16,0.78)", padding: `${14 * s}px ${26 * s}px`, borderRadius: 16 * s,
          }}
        >
          {ph.map((w, i) => {
            const active = t >= w.start && t < w.end + 0.05;
            const past = t >= w.end + 0.05;
            return (
              <span key={i} style={{ display: "inline-block", color: active ? "#F2B53B" : past ? "#FFF7E8" : "rgba(255,247,232,0.8)", transform: `scale(${active ? 1.04 : 1})` }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const MimpiFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const sc = SCENE_FN[sceneAt(t).id](t);
  const fade = Math.max(0, ...CUTS.map((c) => 1 - Math.abs(t - c) / 0.16));

  return (
    <AbsoluteFill style={{ backgroundColor: sc.bg }}>
      <Voiceover src="audio/vo.wav" offset={0} />
      <FilmScene
        frame={frame}
        shot={sc.shot}
        background={sc.bg}
        profile={COLOR_PROFILES.DOCUMENTARY_WARM}
        exposure={0.82}
        envIntensity={0.25}
        ao
        near={0.05}
        far={200}
        fade={fade * 0.85}
        fadeColor="#2E1C12"
      >
        <fog attach="fog" args={sc.fog} />
        {sc.node}
      </FilmScene>
      {/* S8 book: opaque Blender journal plate 65.3–68.6 s, Kopi R3F returns at 68.6 */}
      <Sequence from={Math.round(65.3 * fps)} durationInFrames={Math.round((68.6 - 65.3) * fps)} layout="none">
        <AbsoluteFill>
          <BlenderPlate id="journal" preview="blender/journal-preview.png" />
        </AbsoluteFill>
      </Sequence>
      <Hud t={t} />
      {t < MIMPI_SECONDS - OUTRO_SECONDS && <Karaoke t={t} />}
      <AudiraSignature seed="sains-anak-EP12" outroSeconds={OUTRO_SECONDS} />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SAINS" />
    </AbsoluteFill>
  );
};
