// EP15 "Virus Bukan Makhluk Hidup, Tapi Bisa Mati?" — AUDIRA Sains, style NANOFORGE (Remotion + R3F).
// Audio master clock: public/audio/vo.wav (83,08 s) at offset 0; film 86,8 s incl. 3,2 s AUDIRA outro card.
// Multi-scene director: 8 scenes from timeline.ts (hook · soap · inert · hijack · lab · giant · history · outro).
import React, { useMemo } from "react";
import { AbsoluteFill, Sequence, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { type WordTiming } from "../../core/hud/Subtitle.tsx";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { BlenderPlate } from "../../core/assets/BlenderPlate.tsx";
import { NANO_PALETTE as P } from "../../kits/nanoforge/lib/palette";
import { Hud } from "./Hud.tsx";
import { SCENE_FN } from "./scenes.tsx";
import { VIRUS_SECONDS, OUTRO_SECONDS, SCENES, sceneAt, VO_END } from "./timeline.ts";
import rawWords from "../../../public/audio/vo-words.json";

export { VIRUS_SECONDS };

/** Spelled-out numbers in the TTS text → digits on screen (longest pattern first). */
const NUMS: [string, string][] = [
  ["delapan belas sembilan puluh dua", "1892"],
  ["sembilan belas tiga puluh lima", "1935"],
  ["sembilan belas delapan belas", "1918"],
  ["sembilan belas delapan puluh", "1980"],
  ["lima puluh juta", "50 juta"],
  ["satu koma lima", "1,5"],
  ["we ha o", "WHO"],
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
            fontFamily: FONT, fontWeight: 800, fontSize: 50 * s, lineHeight: 1.22,
            background: "rgba(4,8,20,0.74)", padding: `${14 * s}px ${26 * s}px`, borderRadius: 16 * s,
          }}
        >
          {ph.map((w, i) => {
            const active = t >= w.start && t < w.end + 0.05;
            const past = t >= w.end + 0.05;
            return (
              <span key={i} style={{ display: "inline-block", color: active ? P.thymineCyan : past ? "#FFFFFF" : "rgba(255,255,255,0.78)", transform: `scale(${active ? 1.04 : 1})` }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};

export const VirusFilm: React.FC = () => {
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
        profile={COLOR_PROFILES.CINEMA_TEAL_ORANGE}
        exposure={1}
        envIntensity={0.55}
        ao
        near={0.05}
        far={200}
        fade={fade * 0.85}
        fadeColor="#000000"
      >
        <fog attach="fog" args={sc.fog} />
        {sc.node}
      </FilmScene>
      {/* Blender hero shot "sink" (blender/shots.json): wastafel penuh busa, 81,5–83,6 s, opaque. */}
      <Sequence from={Math.round(81.5 * fps)} durationInFrames={Math.round(2.1 * fps)} layout="none">
        <BlenderPlate id="sink" preview="blender/sink-preview.png" />
      </Sequence>
      <Hud t={t} />
      {t < VO_END + 0.4 && <Karaoke t={t} />}
      <AudiraSignature seed="sains-EP15-virus-paradoks" outroSeconds={OUTRO_SECONDS} />
      <AudiraOutro code="SAINS" seconds={OUTRO_SECONDS} />
    </AbsoluteFill>
  );
};
