// EP59 Redmond — TIMEFORGE museum HUD: dark plates with a gold border, gold labels (>= 40 px), ivory Anton numerals,
// keyed to VO word times (public/audio/vo-words.json). Cards live in y 420–1230 (1080x1920 space): top 236 px stays clean,
// the year plaque sits bottom-right above y 1250, karaoke plate at y 1300, bottom 380 px clean.
import React, { useMemo } from "react";
import { AbsoluteFill, spring } from "remotion";
import { useFormat } from "../../core/film/format.ts";
import { DISPLAY, displayFontsReady } from "../../core/type/displayFonts.ts";
import rawWords from "../../../public/audio/vo-words.json";
import { OUTRO_SECONDS, REDMOND_SECONDS, ramp } from "./timeline.ts";

displayFontsReady();

const GOLD = "#FFD36A";
const IVORY = "#F3EDE2";
const RED = "#E0453A";
const UNSPOKEN = "#8A8F99";
const PLATE = "rgba(10,12,18,0.88)";

type Chip = { at: number; until: number; label: string; big: string; slot: 0 | 1; size?: number; red?: boolean; led?: boolean };

/** slot 0: left, y 420 · slot 1: right, y 660. Never more than one chip per slot at a time. */
const CHIPS: Chip[] = [
  { at: 0.3, until: 4.0, slot: 0, label: "BARCELONA", big: "1992", size: 170 },
  { at: 1.7, until: 8.3, slot: 1, label: "OLIMPIADE", big: "SEMIFINAL 400 M", size: 110 },
  { at: 4.1, until: 8.3, slot: 0, label: "MENEROBOS KEAMANAN", big: "AYAHNYA", size: 140 },
  { at: 8.9, until: 13.0, slot: 0, label: "TANGGAL", big: "3 AGUSTUS 1992", size: 120 },
  { at: 13.1, until: 18.3, slot: 0, label: "SEMIFINAL", big: "400 M PUTRA", size: 140 },
  { at: 16.0, until: 18.3, slot: 1, label: "SAMPAI SEKARANG", big: "BIKIN MENANGIS", size: 100 },
  { at: 18.8, until: 21.8, slot: 0, label: "INGGRIS", big: "DEREK REDMOND", size: 120 },
  { at: 21.9, until: 23.3, slot: 0, label: "CEDERA", big: "8 OPERASI", size: 150 },
  { at: 23.4, until: 27.6, slot: 0, label: "SEOUL 1988 · SEBELUM START", big: "MUNDUR 90 DTK", size: 120, red: true, led: true },
  { at: 28.6, until: 32.0, slot: 0, label: "SEDANG BAGUS-BAGUSNYA", big: "BARCELONA 1992", size: 120 },
  { at: 33.0, until: 37.7, slot: 0, label: "TERCEPAT BABAK 1", big: "45,03 DTK", size: 170 },
  { at: 36.3, until: 37.7, slot: 1, label: "PEREMPAT FINAL", big: "MENANG", size: 140 },
  { at: 41.1, until: 45.9, slot: 0, label: "CEDERA", big: "HAMSTRING ROBEK", size: 110, red: true },
  { at: 44.0, until: 46.3, slot: 1, label: "PETUGAS MEDIS", big: "TANDU", size: 140 },
  { at: 46.4, until: 49.9, slot: 0, label: "TANDU DITOLAK", big: "SENDIRIAN", size: 140 },
  { at: 51.5, until: 57.0, slot: 0, label: "AYAH", big: "JIM REDMOND", size: 130 },
  { at: 55.1, until: 57.9, slot: 1, label: "MENEROBOS", big: "PENJAGAAN", size: 120 },
  { at: 62.5, until: 65.5, slot: 0, label: "BERSANDAR SAMPAI", big: "GARIS FINIS", size: 130 },
  { at: 65.7, until: 69.8, slot: 0, label: "PENONTON BERDIRI", big: "65.000", size: 180 },
  { at: 70.0, until: 76.8, slot: 0, label: "HASIL RESMI · DIBANTU ORANG LAIN", big: "DISKUALIFIKASI", size: 110, red: true },
  { at: 80.0, until: 84.0, slot: 0, label: "PEMBAWA OBOR", big: "LONDON 2012", size: 140 },
  { at: 80.6, until: 84.0, slot: 1, label: "KEMUDIAN", big: "20 TAHUN", size: 130 },
  { at: 88.2, until: 90.9, slot: 0, label: "YANG DIINGAT", big: "BUKAN JUARANYA", size: 110 },
  { at: 91.0, until: 95.5, slot: 0, label: "AYAH & ANAK", big: "FINIS BERSAMA", size: 120 },
];

/** Centred cards (quote, ledger line, memoriam) at y 420. */
type Card = { at: number; until: number; label: string; lines: string[]; size: number; font: "serif" | "condensed" };
const CARDS: Card[] = [
  { at: 58.2, until: 61.9, label: "KATA JIM KEPADA DEREK", lines: ["“KITA MULAI BERSAMA,", "KITA SELESAIKAN BERSAMA.”"], size: 68, font: "serif" },
  { at: 77.5, until: 79.5, label: "CATATAN RESMI", lines: ["Tak ada medali.", "Tak ada waktu tercatat."], size: 64, font: "serif" },
  { at: 84.3, until: 87.8, label: "IN MEMORIAM", lines: ["JIM REDMOND", "2022 · 81 TAHUN"], size: 110, font: "condensed" },
];

const enter = (t: number, at: number, fps: number) => Math.min(1, spring({ frame: (t - at) * fps, fps, config: { damping: 13, stiffness: 190, mass: 0.8 } }));

const ChipView: React.FC<{ c: Chip; t: number; fps: number; sc: number }> = ({ c, t, fps, sc }) => {
  const k = enter(t, c.at, fps);
  const out = 1 - ramp(t, c.until - 0.25, c.until);
  const left = c.slot === 0;
  const edge = c.red ? RED : GOLD;
  return (
    <div
      style={{
        position: "absolute",
        top: (c.slot === 0 ? 420 : 660) * sc,
        left: left ? 60 * sc : undefined,
        right: left ? undefined : 60 * sc,
        maxWidth: 960 * sc,
        opacity: k * out,
        transform: `translateX(${(left ? -1 : 1) * (1 - k) * 60 * sc}px) scale(${0.9 + 0.1 * k})`,
        transformOrigin: left ? "left top" : "right top",
        background: c.led ? "rgba(6,8,12,0.94)" : PLATE,
        border: `${2 * sc}px solid ${edge}55`,
        borderLeft: left ? `${7 * sc}px solid ${edge}` : undefined,
        borderRight: left ? undefined : `${7 * sc}px solid ${edge}`,
        padding: `${14 * sc}px ${30 * sc}px ${8 * sc}px`,
        textAlign: left ? "left" : "right",
      }}
    >
      <div style={{ fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 40 * sc, letterSpacing: 3 * sc, color: c.red ? RED : GOLD, whiteSpace: "nowrap" }}>{c.label}</div>
      <div
        style={{
          fontFamily: c.led ? DISPLAY.pixel : DISPLAY.condensed,
          fontSize: (c.size ?? 150) * (c.led ? 0.8 : 1) * sc,
          lineHeight: 1.06,
          color: c.led ? RED : IVORY,
          whiteSpace: "nowrap",
          textShadow: c.led ? `0 0 ${16 * sc}px rgba(224,69,58,0.7)` : `0 ${4 * sc}px ${18 * sc}px rgba(0,0,0,0.55)`,
        }}
      >
        {c.big}
      </div>
    </div>
  );
};

const CardView: React.FC<{ c: Card; t: number; fps: number; sc: number }> = ({ c, t, fps, sc }) => {
  const k = enter(t, c.at, fps);
  const out = 1 - ramp(t, c.until - 0.25, c.until);
  return (
    <div style={{ position: "absolute", top: 420 * sc, left: 60 * sc, right: 60 * sc, display: "flex", justifyContent: "center", opacity: k * out, transform: `translateY(${(1 - k) * 30 * sc}px)` }}>
      <div style={{ background: PLATE, border: `${2 * sc}px solid ${GOLD}`, padding: `${18 * sc}px ${40 * sc}px ${22 * sc}px`, textAlign: "center" }}>
        <div style={{ fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 40 * sc, letterSpacing: 4 * sc, color: GOLD, marginBottom: 8 * sc }}>{c.label}</div>
        {c.lines.map((l, i) => (
          <div key={i} style={{ fontFamily: c.font === "serif" ? DISPLAY.serif : DISPLAY.condensed, fontSize: c.size * sc, lineHeight: 1.15, color: i === 1 && c.font === "condensed" ? GOLD : IVORY, whiteSpace: "nowrap" }}>
            {l}
          </div>
        ))}
      </div>
    </div>
  );
};

/** Museum year plaque, bottom-right, bottom edge above y 1250. */
const yearAt = (t: number) => (t >= 23.4 && t < 27.6 ? "1988" : t >= 80 && t < 84.15 ? "2012" : t >= 84.15 && t < 87.93 ? "2022" : "1992");

const Plaque: React.FC<{ t: number; sc: number }> = ({ t, sc }) => {
  if (t >= REDMOND_SECONDS - OUTRO_SECONDS) return null;
  const y = yearAt(t);
  return (
    <div style={{ position: "absolute", right: 60 * sc, top: 1110 * sc, background: "linear-gradient(180deg,#B8873F,#7A5424)", padding: `${8 * sc}px ${22 * sc}px`, borderRadius: 6 * sc, boxShadow: `0 ${4 * sc}px ${14 * sc}px rgba(0,0,0,0.5)` }}>
      <div style={{ fontFamily: DISPLAY.serif, fontSize: 72 * sc, lineHeight: 1.05, color: "#1E1408", letterSpacing: 4 * sc }}>{y}</div>
    </div>
  );
};

export const Hud: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const sc = useFormat().scale;
  const live = CHIPS.filter((c) => t >= c.at && t < c.until).slice(0, 2);
  const card = CARDS.find((c) => t >= c.at && t < c.until);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {live.map((c) => (
        <ChipView key={c.at} c={c} t={t} fps={fps} sc={sc} />
      ))}
      {card && <CardView c={card} t={t} fps={fps} sc={sc} />}
      <Plaque t={t} sc={sc} />
    </AbsoluteFill>
  );
};

// ───────────────────────────── karaoke
type W = { text: string; start: number; end: number };
const NUMS: [string, string][] = [
  ["empat puluh lima koma nol tiga", "45,03"],
  ["enam puluh lima ribu", "65.000"],
  ["delapan puluh satu", "81"],
  ["sembilan puluh", "90"],
  ["dua puluh", "20"],
  ["delapan", "8"],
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
  if (t >= REDMOND_SECONDS - OUTRO_SECONDS) return null;
  const ph = phrases.find((p) => t >= p[0].start - 0.05 && t < p[p.length - 1].end + 0.3);
  if (!ph) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 70 * sc, right: 70 * sc, top: 1300 * sc, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.38em", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 56 * sc, lineHeight: 1.2, background: "rgba(10,12,18,0.72)", padding: `${12 * sc}px ${26 * sc}px`, borderRadius: 10 * sc }}>
          {ph.map((w, i) => {
            const active = t >= w.start && t < w.end + 0.05;
            const past = t >= w.end + 0.05;
            return (
              <span key={i} style={{ color: active ? GOLD : past ? IVORY : UNSPOKEN }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
