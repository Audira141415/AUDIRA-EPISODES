// EP53 "Statistik Hendra Setiawan yang Bikin Legenda Dunia Angkat Topi" — AUDIRA Sport Facts, FELTCRAFT, Remotion + R3F.
// Audio master clock: public/audio/vo.wav (93,96 s) at offset 0; film 96,9 s incl. 2,9 s AUDIRA outro card.
// Multi-scene director: 8 scenes from timeline.ts (hook · intro · kido · ahsan · daddies · thomas · rare · payoff).
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { FONT } from "../../core/type/fonts.ts";
import { useFormat } from "../../core/film/format.ts";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { Hud } from "./Hud.tsx";
import { SCENE_FN } from "./scenes.tsx";
import { EP53_SECONDS, OUTRO_SECONDS, SCENES, sceneAt } from "./timeline.ts";
import rawWords from "../../../public/audio/vo-words.json";

export { EP53_SECONDS };

type WordTiming = { text: string; start: number; end: number };

/** Spelled-out numbers in the TTS text → digits on screen (longest pattern first). */
const NUMS: [string, string][] = [
  ["seribu sembilan ratus delapan puluh empat", "1984"],
  ["enam ratus tiga puluh satu", "631"],
  ["dua ratus empat puluh", "240"],
  ["dua ribu dua puluh satu", "2021"],
  ["dua ribu dua puluh lima", "2025"],
  ["dua ribu sembilan belas", "2019"],
  ["dua ribu empat belas", "2014"],
  ["dua ribu lima belas", "2015"],
  ["dua ribu tiga belas", "2013"],
  ["dua ribu delapan", "2008"],
  ["dua ribu tujuh", "2007"],
  ["tiga puluh lima", "35"],
  ["dua puluh tahun", "20 tahun"],
  ["tujuh belas", "17"],
  ["sembilan belas", "19"],
  ["sebelas", "11"],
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

export const Ep53Film: React.FC = () => {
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
      <Hud t={t} />
      {t < EP53_SECONDS - OUTRO_SECONDS && <Karaoke t={t} />}
      <AudiraSignature seed="sportfacts-EP53-34" outroSeconds={OUTRO_SECONDS} />
      <AudiraOutro seconds={OUTRO_SECONDS} code="SPORTFACTS" />
    </AbsoluteFill>
  );
};
