// EP57 Djokovic — TOYDIORAMA kinetic HUD: dark ink chips with a coral left border and honey labels, keyed to VO word times
// (public/audio/vo-words.json). Max 2 chips at once, numbers >= 140 px, all inside y 280–800 (1080x1920 space),
// so the caption band (y 1290–1540) keeps the empty plinth face. Karaoke plate at y 1300.
import React, { useMemo } from "react";
import { AbsoluteFill, spring } from "remotion";
import { useFormat } from "../../core/film/format.ts";
import { DISPLAY, displayFontsReady } from "../../core/type/displayFonts.ts";
import { TOYDIORAMA_PALETTE as P } from "../../kits/toydiorama/lib/palette.ts";
import rawWords from "../../../public/audio/vo-words.json";
import { DJOKOVIC_SECONDS, OUTRO_SECONDS, lerp, ramp } from "./timeline.ts";

displayFontsReady();

const TEXT = "#ECEFF4";
const ACCENT = "#FF7A3D";
const CHIP_TEXT = "#FAF6EE";

type Chip = { at: number; until: number; label: string; big: (t: number) => string; slot: 0 | 1; size?: number };
const n = (t: number, to: number, a: number, b: number) => String(Math.round(lerp(0, to, ramp(t, a, b))));
const s = (x: string) => () => x;

/** slot 0: left, y 300 · slot 1: right, y 560. Never more than one chip per slot at a time. */
const CHIPS: Chip[] = [
  { at: 0.3, until: 7.8, slot: 0, label: "GELAR GRAND SLAM", big: (t) => n(t, 24, 0.3, 1.1) },
  { at: 8.4, until: 10.1, slot: 0, label: "NAMA", big: s("NOVAK DJOKOVIC"), size: 88 },
  { at: 10.2, until: 14.1, slot: 0, label: "ANGKA", big: s("TERBAIK"), size: 150 },
  { at: 15.1, until: 17.5, slot: 0, label: "KOTA KELAHIRAN", big: s("BEOGRAD"), size: 140 },
  { at: 16.8, until: 20.2, slot: 1, label: "SERANGAN UDARA", big: s("NATO"), size: 140 },
  { at: 17.6, until: 22.7, slot: 0, label: "TAHUN", big: s("1999"), size: 170 },
  { at: 24.55, until: 27.2, slot: 0, label: "SUDAH JADI IDOLA", big: s("FEDERER · NADAL"), size: 128 },
  { at: 27.3, until: 30.1, slot: 0, label: "DJOKOVIC DIANGGAP", big: s("PENGGANGGU"), size: 128 },
  { at: 30.3, until: 34.0, slot: 0, label: "FINAL WIMBLEDON", big: s("2019"), size: 170 },
  { at: 34.1, until: 36.2, slot: 1, label: "PENONTON", big: s("“ROGER!”"), size: 130 },
  { at: 36.3, until: 40.8, slot: 0, label: "MATCH POINT LAWAN", big: (t) => (t < 38.2 ? "2" : "2 × SELAMAT"), size: 150 },
  { at: 40.9, until: 43.2, slot: 0, label: "FINAL TERPANJANG", big: s("13–12 SET 5"), size: 128 },
  { at: 45.85, until: 49.7, slot: 0, label: "TAHUN", big: s("2020"), size: 170 },
  { at: 52.5, until: 54.1, slot: 0, label: "DUA TAHUN KEMUDIAN", big: s("2022"), size: 170 },
  { at: 54.2, until: 56.8, slot: 0, label: "AUSTRALIA 2022", big: s("DIDEPORTASI"), size: 128 },
  { at: 58.55, until: 62.4, slot: 0, label: "MINGGU No.1 DUNIA", big: (t) => n(t, 428, 58.6, 60.2), size: 180 },
  { at: 62.5, until: 65.9, slot: 0, label: "No.1 AKHIR TAHUN", big: s("8×"), size: 180 },
  { at: 66.15, until: 69.0, slot: 0, label: "vs FEDERER", big: s("27–23"), size: 150 },
  { at: 66.8, until: 69.0, slot: 1, label: "vs NADAL", big: s("31–29"), size: 150 },
  { at: 69.1, until: 73.0, slot: 0, label: "NADAL PUN MENGAKUI", big: s("TERBAIK"), size: 150 },
  { at: 73.2, until: 76.9, slot: 0, label: "OLIMPIADE PARIS", big: s("2024"), size: 170 },
  { at: 74.9, until: 76.9, slot: 1, label: "UMUR", big: (t) => n(t, 37, 74.9, 75.4), size: 170 },
  { at: 77.0, until: 80.5, slot: 0, label: "PARIS 2024 · UMUR 37", big: s("EMAS"), size: 170 },
  { at: 78.1, until: 80.5, slot: 1, label: "KOLEKSI", big: s("LENGKAP"), size: 128 },
  { at: 80.6, until: 83.0, slot: 0, label: "SEJARAH SUDAH MEMILIH", big: s("DJOKOVIC"), size: 140 },
];

const ChipView: React.FC<{ c: Chip; t: number; fps: number; sc: number }> = ({ c, t, fps, sc }) => {
  const k = spring({ frame: (t - c.at) * fps, fps, config: { damping: 13, stiffness: 190, mass: 0.8 } });
  const out = 1 - ramp(t, c.until - 0.25, c.until);
  const left = c.slot === 0;
  return (
    <div
      style={{
        position: "absolute",
        top: (c.slot === 0 ? 300 : 560) * sc,
        left: left ? 60 * sc : undefined,
        right: left ? undefined : 60 * sc,
        maxWidth: 960 * sc,
        opacity: Math.min(1, k) * out,
        transform: `translateX(${(left ? -1 : 1) * (1 - Math.min(1, k)) * 60 * sc}px) scale(${0.9 + 0.1 * k})`,
        transformOrigin: left ? "left top" : "right top",
        background: "rgba(14,20,29,0.94)",
        borderLeft: `${6 * sc}px solid ${P.propRibbon}`,
        padding: `${14 * sc}px ${30 * sc}px ${8 * sc}px`,
        textAlign: left ? "left" : "right",
      }}
    >
      <div style={{ fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 38 * sc, letterSpacing: 3 * sc, color: P.propPrimary, whiteSpace: "nowrap" }}>{c.label}</div>
      <div style={{ fontFamily: DISPLAY.condensed, fontSize: (c.size ?? 160) * sc, lineHeight: 1.04, color: CHIP_TEXT, whiteSpace: "nowrap", textShadow: `0 ${4 * sc}px ${18 * sc}px rgba(0,0,0,0.55)` }}>
        {c.big(t)}
      </div>
    </div>
  );
};

export const Hud: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const sc = useFormat().scale;
  const live = CHIPS.filter((c) => t >= c.at && t < c.until).slice(0, 2);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {live.map((c) => (
        <ChipView key={c.at} c={c} t={t} fps={fps} sc={sc} />
      ))}
    </AbsoluteFill>
  );
};

// ───────────────────────────── karaoke
type W = { text: string; start: number; end: number };
const NUMS: [string, string][] = [
  ["empat ratus dua puluh delapan", "428"],
  ["dua ribu dua puluh empat", "2024"],
  ["dua ribu sembilan belas", "2019"],
  ["dua ribu dua puluh", "2020"],
  ["sembilan puluh sembilan", "99"],
  ["dua puluh empat", "24"],
  ["tiga puluh tujuh", "37"],
];
const bare = (x: string) => x.toLowerCase().replace(/[.,!?;:]+$/, "");
const merge = (ws: W[]): W[] => {
  const out: W[] = [];
  for (let i = 0; i < ws.length; ) {
    const hit = NUMS.find(([pat]) => {
      const tk = pat.split(" ");
      return i + tk.length <= ws.length && tk.every((x, j) => bare(ws[i + j].text) === x);
    });
    if (hit) {
      const len = hit[0].split(" ").length;
      const last = ws[i + len - 1];
      out.push({ text: hit[1] + (last.text.match(/[.,!?;:]+$/)?.[0] ?? ""), start: ws[i].start, end: last.end });
      i += len;
    } else out.push(ws[i++]);
  }
  return out;
};
const WORDS = merge((rawWords as W[]).map((w) => ({ text: w.text.replace(/Audira/g, "AUDIRA"), start: w.start, end: w.end })));

export const Karaoke: React.FC<{ t: number }> = ({ t }) => {
  const sc = useFormat().scale;
  const phrases = useMemo(() => {
    const out: W[][] = [];
    let cur: W[] = [];
    WORDS.forEach((w, i) => {
      const chars = cur.reduce((a, x) => a + x.text.length + 1, 0) + w.text.length;
      const prev = WORDS[i - 1];
      if (cur.length && (w.start - prev.end > 0.35 || cur.length >= 4 || chars > 20 || /[.,!?;:]$/.test(prev.text))) {
        out.push(cur);
        cur = [];
      }
      cur.push(w);
    });
    if (cur.length) out.push(cur);
    return out;
  }, []);
  if (t >= DJOKOVIC_SECONDS - OUTRO_SECONDS) return null;
  const ph = phrases.find((p) => t >= p[0].start - 0.05 && t < p[p.length - 1].end + 0.3);
  if (!ph) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 70 * sc, right: 70 * sc, top: 1300 * sc, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.38em", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 56 * sc, lineHeight: 1.2, background: "rgba(14,15,18,0.78)", padding: `${12 * sc}px ${26 * sc}px`, borderRadius: 10 * sc }}>
          {ph.map((w, i) => {
            const active = t >= w.start && t < w.end + 0.05;
            const past = t >= w.end + 0.05;
            return (
              <span key={i} style={{ color: active ? ACCENT : past ? TEXT : "rgba(236,239,244,0.8)" }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
