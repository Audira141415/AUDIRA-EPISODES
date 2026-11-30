// EP60 Rekor Badminton — MARBLEMUSEUM kinetic HUD: museum labels (dark charcoal card, gilt hairline frame,
// gilt caption, cream figure), keyed to VO word times (public/audio/vo-words.json). One label at a time, always in
// one column (left, y 290 in 1080x1920 space), clear of the hero (y ~760–1280) and the caption band. Karaoke at y 1300.
import React, { useMemo } from "react";
import { AbsoluteFill, spring } from "remotion";
import { useFormat } from "../../core/film/format.ts";
import { DISPLAY, displayFontsReady } from "../../core/type/displayFonts.ts";
import rawWords from "../../../public/audio/vo-words.json";
import { BADMINTON_SECONDS, OUTRO_SECONDS, lerp, ramp } from "./timeline.ts";

displayFontsReady();

const TEXT = "#F6EFE2";
const ACCENT = "#E2C27A";
const CHIP_BG = "rgba(29,26,23,0.9)";

type Chip = { at: number; until: number; label: string; big: (t: number) => string; slot: 0 | 1; size?: number };
const n = (t: number, to: number, a: number, b: number) => String(Math.round(lerp(0, to, ramp(t, a, b))));
const s = (x: string) => () => x;

const CHIPS: Chip[] = [
  // one chip on screen at a time (round 2): each chip ends before the next VO number starts
  // c00 hook
  { at: 0.0, until: 1.15, slot: 0, label: "ALL ENGLAND · SATU ORANG", big: s("7× BERUNTUN"), size: 140 },
  { at: 1.2, until: 3.7, slot: 0, label: "ALL ENGLAND", big: s("1968–1974"), size: 120 },
  // c01 canting
  { at: 3.95, until: 7.1, slot: 0, label: "BULU TANGKIS", big: s("INDONESIA"), size: 120 },
  { at: 7.3, until: 9.95, slot: 0, label: "KEJUARAAN DUNIA", big: s("PIALA THOMAS · BEREGU PUTRA"), size: 76 },
  // c02 museum
  { at: 10.15, until: 12.75, slot: 0, label: "DATA", big: s("PER 2026"), size: 140 },
  { at: 12.9, until: 14.05, slot: 0, label: "GELAR PIALA THOMAS", big: (t) => `${n(t, 14, 12.9, 13.5)} GELAR`, size: 150 },
  { at: 14.1, until: 16.25, slot: 1, label: "TAHUN 70-AN", big: s("4× BERUNTUN"), size: 110 },
  { at: 16.4, until: 19.6, slot: 0, label: "JUARA BERUNTUN", big: s("1970 → 1979"), size: 120 },
  { at: 20.0, until: 22.1, slot: 0, label: "TIGA EDISI TERAKHIR", big: s("3 EDISI"), size: 140 },
  { at: 22.2, until: 24.7, slot: 0, label: "PARTAI DIMENANGKAN", big: (t) => (t < 23.3 ? n(t, 51, 22.2, 22.7) : "51 / 54 PARTAI"), size: 130 },
  // c03 court
  { at: 29.0, until: 30.5, slot: 0, label: "ERA KEDUA", big: s("5× BERTURUT"), size: 140 },
  { at: 30.6, until: 34.4, slot: 0, label: "PIALA THOMAS", big: (t) => (t < 31.4 ? "1994" : "1994 → 2002"), size: 150 },
  { at: 34.6, until: 37.6, slot: 0, label: "PIALA THOMAS", big: s("REKOR BERUNTUN TERPANJANG"), size: 74 },
  // c04 Rudy
  { at: 38.5, until: 39.95, slot: 0, label: "ALL ENGLAND", big: s("7×"), size: 160 },
  { at: 40.1, until: 41.8, slot: 0, label: "NAMA", big: s("RUDY HARTONO"), size: 110 },
  { at: 41.9, until: 44.4, slot: 1, label: "USIA", big: s("18"), size: 160 },
  { at: 44.6, until: 49.4, slot: 0, label: "ALL ENGLAND", big: (t) => (t < 47.3 ? "1968" : "1968 → 1974"), size: 120 },
  { at: 49.6, until: 51.55, slot: 0, label: "GELAR ALL ENGLAND", big: (t) => `${n(t, 8, 49.6, 50.1)} GELAR`, size: 150 },
  { at: 51.7, until: 52.9, slot: 0, label: "TERCATAT DI", big: s("GUINNESS BOOK OF RECORDS"), size: 70 },
  // c05 podium
  { at: 53.8, until: 55.1, slot: 0, label: "TAHUN", big: s("1992"), size: 160 },
  { at: 55.2, until: 57.6, slot: 1, label: "KOTA", big: s("BARCELONA"), size: 110 },
  { at: 57.8, until: 58.95, slot: 0, label: "BULU TANGKIS RESMI MASUK", big: s("OLIMPIADE"), size: 120 },
  { at: 59.1, until: 61.0, slot: 0, label: "TUNGGAL PUTRI", big: s("SUSI SUSANTI"), size: 104 },
  { at: 61.1, until: 64.3, slot: 1, label: "TUNGGAL PUTRA", big: s("ALAN BUDIKUSUMA"), size: 90 },
  { at: 64.5, until: 66.6, slot: 0, label: "MEDALI", big: s("EMAS"), size: 160 },
  { at: 66.8, until: 68.8, slot: 0, label: "INDONESIA", big: s("EMAS OLIMPIADE PERTAMA"), size: 80 },
  { at: 68.9, until: 71.2, slot: 1, label: "SEBELUMNYA", big: (t) => `${n(t, 40, 68.9, 69.4)} TAHUN TANPA EMAS`, size: 72 },
  // c06 macro
  { at: 75.1, until: 77.35, slot: 0, label: "TERAKHIR JUARA", big: s("2002"), size: 160 },
  { at: 77.5, until: 79.2, slot: 0, label: "PIALA THOMAS KEMBALI", big: s("OKT 2021"), size: 140 },
  { at: 79.3, until: 81.5, slot: 1, label: "KOTA", big: (t) => (t < 80.3 ? "AARHUS" : "AARHUS, DENMARK"), size: 90 },
  { at: 81.7, until: 84.4, slot: 0, label: "FINAL", big: s("INDONESIA 3–0 TIONGKOK"), size: 84 },
  { at: 84.6, until: 85.6, slot: 0, label: "PENANTIAN", big: (t) => `${n(t, 19, 84.6, 85.0)} TAHUN`, size: 150 },
  // c07 payoff
  { at: 85.7, until: 86.95, slot: 0, label: "PIALA THOMAS", big: (t) => n(t, 14, 85.7, 86.2), size: 150 },
  { at: 86.97, until: 88.1, slot: 1, label: "ALL ENGLAND", big: (t) => n(t, 8, 86.97, 87.4), size: 150 },
  { at: 88.12, until: 92.9, slot: 0, label: "2 EMAS PERTAMA · BARCELONA", big: s("EMAS OLIMPIADE 1992"), size: 76 },
];

const ChipView: React.FC<{ c: Chip; t: number; fps: number; sc: number }> = ({ c, t, fps, sc }) => {
  const k = spring({ frame: (t - c.at) * fps, fps, config: { damping: 13, stiffness: 190, mass: 0.8 } });
  const out = 1 - ramp(t, c.until - 0.25, c.until);
  const left = true; // single column (MARBLEMUSEUM): slot kept only for the data table
  const edge = `${6 * sc}px solid ${ACCENT}`;
  return (
    <div
      style={{
        position: "absolute",
        top: 290 * sc,
        left: left ? 60 * sc : undefined,
        right: left ? undefined : 60 * sc,
        maxWidth: 960 * sc,
        opacity: Math.min(1, k) * out,
        transform: `translateX(${(left ? -1 : 1) * (1 - Math.min(1, k)) * 60 * sc}px) scale(${0.9 + 0.1 * k})`,
        transformOrigin: left ? "left top" : "right top",
        background: CHIP_BG,
        borderLeft: left ? edge : undefined,
        borderRight: left ? undefined : edge,
        padding: `${14 * sc}px ${30 * sc}px ${8 * sc}px`,
        textAlign: left ? "left" : "right",
        outline: `${1.5 * sc}px solid rgba(226,194,122,0.55)`,
        outlineOffset: -8 * sc,
        boxShadow: `0 ${8 * sc}px ${30 * sc}px rgba(0,0,0,0.45)`,
      }}
    >
      <div style={{ fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 36 * sc, letterSpacing: 3 * sc, color: ACCENT, whiteSpace: "nowrap" }}>{c.label}</div>
      <div style={{ fontFamily: DISPLAY.condensed, fontSize: (c.size ?? 150) * sc, lineHeight: 1.04, marginTop: 18 * sc, color: TEXT, whiteSpace: "nowrap", textShadow: `0 ${4 * sc}px ${18 * sc}px rgba(0,0,0,0.55)` }}>
        {c.big(t)}
      </div>
    </div>
  );
};

export const Hud: React.FC<{ t: number; fps: number }> = ({ t, fps }) => {
  const sc = useFormat().scale;
  const cur = CHIPS.filter((c) => t >= c.at && t < c.until).pop();
  const live = cur ? [cur] : [];
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {live.map((c) => (
        <ChipView key={`${c.slot}-${c.at}`} c={c} t={t} fps={fps} sc={sc} />
      ))}
    </AbsoluteFill>
  );
};

// ───────────────────────────── karaoke
type W = { text: string; start: number; end: number };
const NUMS: [string, string][] = [
  ["tujuh puluhan", "70-an"],
  ["empat belas", "14"],
  ["sembilan belas", "19"],
  ["empat puluh", "40"],
  ["tiga kosong", "3–0"],
  ["tujuh", "7"],
  ["lima", "5"],
  ["delapan", "8"],
  ["empat", "4"],
  ["tiga", "3"],
  ["dua", "2"],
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
  if (t >= BADMINTON_SECONDS - OUTRO_SECONDS) return null;
  const ph = phrases.find((p) => t >= p[0].start - 0.05 && t < p[p.length - 1].end + 0.3);
  if (!ph) return null;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      <div style={{ position: "absolute", left: 70 * sc, right: 70 * sc, top: 1300 * sc, display: "flex", justifyContent: "center" }}>
        <div style={{ display: "flex", flexWrap: "wrap", justifyContent: "center", columnGap: "0.38em", fontFamily: DISPLAY.grotesk, fontWeight: 700, fontSize: 56 * sc, lineHeight: 1.2, background: "rgba(14,10,8,0.92)", boxShadow: `0 ${6 * sc}px ${24 * sc}px rgba(0,0,0,0.55)`, padding: `${12 * sc}px ${26 * sc}px`, borderRadius: 10 * sc }}>
          {ph.map((w, i) => {
            const active = t >= w.start && t < w.end + 0.05;
            const past = t >= w.end + 0.05;
            return (
              <span key={i} style={{ color: active ? ACCENT : past ? TEXT : "rgba(255,243,224,0.78)" }}>
                {w.text}
              </span>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
