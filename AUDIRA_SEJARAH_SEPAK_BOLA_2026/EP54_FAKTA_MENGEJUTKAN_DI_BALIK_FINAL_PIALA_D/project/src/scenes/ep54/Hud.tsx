// EP54 HUD (1080x1920 layout px): BROADCASTFORGE top bar + ticker (kit overlay, clipped to two bands),
// one kinetic data card per number / year / name under the top bar, a shootout board, cut flashes and
// karaoke captions at y 1270. Player names are HUD text only. No real faces, no real logos.
import React from "react";
import { FONT } from "../../core/type/fonts.ts";
import { EP54Bars } from "./Bars.tsx";
import WORDS from "../../../public/audio/vo-words.json";
import { CUE } from "./cues.ts";
import type { Pose } from "./rig.ts";
import { CUTS, FILM_SECONDS, clamp01, easeOutBack, sceneAt, ss, within } from "./timing.ts";

const AMBER = "#FFA000";
const IVORY = "#F4EBD6";
const RED = "#FF3B3B";
const SKY = "#7CC4FF";
const PLATE = "#0C1018";

type Card = { a: number; b?: number; title: string; sub?: string; big?: boolean; red?: boolean; sky?: boolean; count?: { from: number; to: number; end: number; suffix: string } };
const CARDS: Card[] = [
  // s0 hook
  { a: 0.1, title: "PRANCIS: 3 GOL", sub: "DI FINAL PIALA DUNIA", big: true },
  { a: CUE.kalah - 0.06, title: "TETAP KALAH", sub: "BELUM PERNAH TERJADI DI FINAL", big: true, red: true },
  { a: CUE.qatar - 0.06, b: 11.25, title: "QATAR 2022", sub: "AUDIRA SPORTFACTS" },
  // s1 Lusail
  { a: CUE.tanggal - 0.1, title: "MINGGU, 18 DESEMBER 2022", sub: "FINAL PIALA DUNIA" },
  { a: CUE.lusail - 0.45, title: "STADION LUSAIL", sub: "QATAR" },
  { a: CUE.penonton - 0.07, b: CUE.fifa - 0.1, title: "88.966 PENONTON", big: true, count: { from: 0, to: 88966, end: CUE.penonton + 2.1, suffix: " PENONTON" } },
  { a: CUE.fifa - 0.04, title: "±1,5 MILIAR", sub: "PENONTON GLOBAL · DATA FIFA", big: true },
  { a: CUE.argentina - 0.06, b: 29.4, title: "ARGENTINA vs PRANCIS", sub: "PRANCIS = JUARA BERTAHAN", sky: true },
  // s2 2-0
  { a: 29.5, title: "BABAK PERTAMA", sub: "ARGENTINA MENGUASAI", sky: true },
  { a: CUE.penalti1 - 0.05, title: "MESSI · PENALTI 23'", sub: "ARG 1–0 FRA", sky: true },
  { a: CUE.diMaria - 0.03, title: "DI MARIA · 36'", sub: "ARG 2–0 FRA", sky: true },
  { a: CUE.duaKosong - 0.04, title: "2–0", sub: "ARGENTINA MEMIMPIN", big: true, sky: true },
  { a: CUE.belum - 0.05, b: 43.0, title: "0 PERCOBAAN KE GAWANG", sub: "PRANCIS, HINGGA MENIT 80", red: true },
  // s3 comeback
  { a: CUE.lalu, title: "MBAPPE", sub: "MENGUBAH SEGALANYA", big: true },
  { a: CUE.penalti2 - 0.06, title: "MBAPPE · PENALTI 80'", sub: "ARG 2–1 FRA" },
  { a: CUE.detik97 - 0.05, title: "97 DETIK", big: true, count: { from: 0, to: 97, end: CUE.detik97 + 0.9, suffix: " DETIK" } },
  { a: CUE.thuram - 0.03, title: "MBAPPE · VOLI", sub: "UMPAN THURAM" },
  { a: CUE.duaSama - 0.04, title: "2–2", sub: "SKOR SAMA", big: true },
  { a: CUE.perpanjangan - 0.04, b: 55.85, title: "PERPANJANGAN WAKTU" },
  // s4 extra time
  { a: CUE.tambahan - 0.03, title: "BABAK TAMBAHAN", sub: "2 × 15 MENIT" },
  { a: CUE.gol3 - 0.07, title: "MESSI · GOL", sub: "ARG 3–2 FRA", sky: true },
  { a: CUE.mbappe2 - 0.07, title: "TEMBAKAN MBAPPE", sub: "MENIT 116" },
  { a: CUE.tangan - 0.02, title: "TANGAN MONTIEL", sub: "PENALTI", red: true },
  { a: CUE.menit118 - 0.01, title: "MENIT 118", sub: "PENALTI KEDUA", big: true },
  { a: CUE.mbappe3 - 0.01, title: "MBAPPE · GOL", sub: "ARG 3–3 FRA" },
  { a: CUE.hattrick - 0.05, title: "HAT-TRICK", sub: "3 GOL DI FINAL", big: true },
  { a: CUE.hurst - 0.03, b: 75.4, title: "GEOFF HURST · 1966", sub: "HAT-TRICK FINAL SEBELUMNYA" },
  // s5 shootout (board from CUE.menahan)
  { a: CUE.aduPenalti - 0.05, title: "ADU PENALTI", big: true },
  { a: CUE.kiper - 0.05, b: CUE.menahan - 0.1, title: "EMILIANO MARTINEZ", sub: "KIPER ARGENTINA", sky: true },
  { a: CUE.ketiga - 0.01, title: "JUARA DUNIA KE-3", sub: "ARGENTINA", big: true, sky: true },
  { a: CUE.y1986 - 0.04, b: 89.75, title: "1978 · 1986 · 2022", sub: "PERTAMA SEJAK 1986", sky: true },
  // s6 trophy
  { a: CUE.messi3 - 0.03, title: "MESSI", sub: "PEMAIN TERBAIK TURNAMEN", big: true, sky: true },
  { a: CUE.goldenBall - 0.03, title: "GOLDEN BALL ×2", sub: "2014 · 2022", big: true },
  { a: CUE.belumAda - 0.02, title: "BELUM ADA PEMAIN LAIN", sub: "YANG MERAIHNYA DUA KALI" },
  { a: CUE.media - 0.01, b: 100.15, title: "“FINAL TERHEBAT”", sub: "KATA BANYAK MEDIA" },
  // s7 close
  { a: CUE.tigaGolSaja - 0.01, title: "3 GOL ≠ JUARA", sub: "FINAL 2022", big: true, red: true },
  { a: CUE.ikuti - 0.06, b: FILM_SECONDS, title: "IKUTI AUDIRA", sub: "SPORTFACTS", big: true },
];
const BOARD_A = CUE.menahan - 0.05;
const BOARD_B = CUE.ketiga - 0.05;
const cardEnd = (i: number) => CARDS[i].b ?? (CARDS[i + 1] ? CARDS[i + 1].a - 0.05 : CARDS[i].a + 2);

const CardView: React.FC<{ c: Card; t: number; end: number }> = ({ c, t, end }) => {
  const kin = clamp01((t - c.a) / 0.28);
  const kout = clamp01((end - t) / 0.2);
  const k = Math.min(kin, kout);
  const pop = easeOutBack(kin);
  const accent = c.red ? RED : c.sky ? SKY : AMBER;
  let title = c.title;
  if (c.count) {
    const n = Math.round(c.count.from + (c.count.to - c.count.from) * ss(c.a, c.count.end, t));
    title = `${n.toLocaleString("id-ID")}${c.count.suffix}`;
  }
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 405, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{
        background: PLATE, borderLeft: `12px solid ${accent}`, borderRadius: 14, padding: c.big ? "20px 44px 22px" : "18px 38px 20px",
        maxWidth: 940, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", transform: `translateY(${(1 - pop) * -20}px) scale(${0.94 + 0.06 * pop})`,
        textAlign: "left",
      }}>
        <div style={{ color: c.red ? "#FFD9D2" : IVORY, fontSize: c.big ? 92 : 60, fontWeight: 800, letterSpacing: c.big ? 2 : 1.5, lineHeight: 1.04, fontVariantNumeric: "tabular-nums", textShadow: "0 2px 6px rgba(0,0,0,0.6)" }}>{title}</div>
        {c.sub ? <div style={{ color: accent, fontSize: 42, fontWeight: 700, letterSpacing: 2, lineHeight: 1.18, marginTop: 12 }}>{c.sub}</div> : null}
      </div>
    </div>
  );
};

// ---- shootout board ------------------------------------------------------------------------------
// France: Mbappe scores, Coman saved, Tchouameni wide, Kolo Muani scores. Argentina: four scored.
const KICKS: { team: "FRA" | "ARG"; ok: boolean; at: number }[] = [
  { team: "FRA", ok: true, at: CUE.menahan - 0.05 },
  { team: "ARG", ok: true, at: CUE.menahan + 0.1 },
  { team: "FRA", ok: false, at: CUE.coman },
  { team: "ARG", ok: true, at: CUE.coman + 0.5 },
  { team: "FRA", ok: false, at: CUE.melenceng },
  { team: "ARG", ok: true, at: CUE.melenceng + 0.5 },
  { team: "FRA", ok: true, at: CUE.montiel - 0.4 },
  { team: "ARG", ok: true, at: CUE.montiel },
];
const Board: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, BOARD_A, BOARD_B);
  if (k <= 0.01) return null;
  const done = ss(CUE.empatDua - 0.1, CUE.empatDua + 0.2, t);
  const row = (team: "FRA" | "ARG", color: string) => (
    <div style={{ display: "flex", alignItems: "center", gap: 16 }}>
      <div style={{ width: 120, color, fontSize: 52, fontWeight: 800, letterSpacing: 2 }}>{team}</div>
      {KICKS.filter((x) => x.team === team).map((x, i) => {
        const on = clamp01((t - x.at) / 0.18);
        const p = easeOutBack(on);
        return (
          <div key={i} style={{ width: 82, height: 82, borderRadius: 41, border: "4px solid rgba(244,235,214,0.35)", display: "flex", alignItems: "center", justifyContent: "center", background: on > 0.01 ? (x.ok ? "#1E9E5A" : "#C62828") : "transparent", transform: `scale(${on > 0.01 ? 0.8 + 0.2 * p : 1})` }}>
            <span style={{ color: "#fff", fontSize: 50, fontWeight: 900, opacity: on }}>{x.ok ? "✓" : "✕"}</span>
          </div>
        );
      })}
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 405, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{ background: PLATE, borderLeft: `12px solid ${AMBER}`, borderRadius: 16, padding: "18px 34px 20px", boxShadow: "0 16px 40px rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ color: AMBER, fontSize: 38, fontWeight: 800, letterSpacing: 4 }}>ADU PENALTI</div>
        {row("FRA", "#FF7A85")}
        {row("ARG", SKY)}
        <div style={{ color: IVORY, fontSize: 64, fontWeight: 800, letterSpacing: 2, opacity: done, transform: `scale(${0.9 + 0.1 * easeOutBack(done)})`, transformOrigin: "left center" }}>ARG 4–2 FRA</div>
      </div>
    </div>
  );
};

// ---- kit overlay: top bar and ticker only (lower third clipped out) -------------------------------
const HEAD = ["QATAR 2022 · FINAL", "LUSAIL · 18 DES 2022", "ARGENTINA UNGGUL 2–0", "COMEBACK MBAPPE", "BABAK TAMBAHAN · 3–3", "ADU PENALTI", "JUARA DUNIA KE-3", "AUDIRA SPORTFACTS"];
const CLOCK = ["18 DES 2022", "18 DES 2022", "36'", "80'", "ET", "PEN", "FT", "FT"];
const TICKER = [
  "FINAL PIALA DUNIA 2022 · ARGENTINA 3–3 PRANCIS · ADU PENALTI 4–2",
  "MBAPPE HAT-TRICK DI FINAL · PERTAMA SEJAK GEOFF HURST 1966",
  "MESSI · GOLDEN BALL 2014 & 2022",
  "AUDIRA SPORTFACTS · CREATED BY AGUS DWI R.",
];
const Broadcast: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const s = sceneAt(t);
  const clock = s === 4 && t >= CUE.menit118 - 0.05 ? "118'" : s === 2 && t < CUE.diMaria ? "23'" : CLOCK[s];
  const props = {
    f, channelName: "AUDIRA SPORTFACTS", category: "SPORTFACTS", headline: HEAD[s], location: "LUSAIL // FINAL PIALA DUNIA 2022",
    clock, tickerItems: TICKER, marketIndices: [], showPipCorrespondent: false,
  };
  return (
    <EP54Bars {...props} />
  );
};

// ---- karaoke ---------------------------------------------------------------------------------
type Wd = { w: string; s: number; e: number };
const RAW = (WORDS as { text: string; start: number; end: number }[]).map((x) => ({ w: x.text, s: x.start, e: x.end }));
const MERGE: [string[], string][] = [
  [["delapan", "puluh", "delapan", "ribu", "sembilan", "ratus", "enam", "puluh", "enam"], "88.966"],
  [["seribu", "sembilan", "ratus", "enam", "puluh", "enam."], "1966."],
  [["seribu", "sembilan", "ratus", "delapan", "puluh", "enam."], "1986."],
  [["dua", "ribu", "dua", "puluh", "dua."], "2022."],
  [["dua", "ribu", "dua", "puluh", "dua,"], "2022,"],
  [["dua", "ribu", "dua", "puluh", "dua"], "2022"],
  [["satu", "setengah", "miliar"], "1,5 miliar"],
  [["seratus", "delapan", "belas,"], "118,"],
  [["seratus", "delapan", "belas"], "118"],
  [["sembilan", "puluh", "tujuh"], "97"],
  [["dua", "puluh", "tiga,"], "23,"],
  [["tiga", "puluh", "enam."], "36."],
  [["delapan", "puluh."], "80."],
  [["delapan", "belas"], "18"],
  [["tiga", "dua."], "3–2."],
  [["empat", "dua,"], "4–2,"],
  [["Audira."], "AUDIRA."],
  [["Audira"], "AUDIRA"],
];
const WORDS_D: Wd[] = (() => {
  const out: Wd[] = [];
  for (let i = 0; i < RAW.length; i++) {
    const m = MERGE.find(([seq]) => seq.every((s, j) => RAW[i + j] && RAW[i + j].w.toLowerCase() === s.toLowerCase()));
    if (m) {
      out.push({ w: m[1], s: RAW[i].s, e: RAW[i + m[0].length - 1].e });
      i += m[0].length - 1;
    } else out.push(RAW[i]);
  }
  return out;
})();
const chars = (g: Wd[]) => g.map((x) => x.w).join(" ").length;
const JOIN = new Set(["dan", "yang", "ke", "di", "dari", "dengan", "untuk", "sebelum", "tapi", "lalu", "jadi"]);
const splitLong = (g: Wd[]): Wd[][] => {
  if (g.length <= 6 && chars(g) <= 34) return [g];
  let best = Math.ceil(g.length / 2), bs = Infinity;
  for (let i = 2; i <= g.length - 2; i++) {
    const sc = Math.abs(chars(g.slice(0, i)) - chars(g.slice(i))) - (JOIN.has(g[i].w.toLowerCase()) ? 6 : 0);
    if (sc < bs) { bs = sc; best = i; }
  }
  return [...splitLong(g.slice(0, best)), ...splitLong(g.slice(best))];
};
type Chunk = { words: Wd[]; a: number; b: number };
const CHUNKS: Chunk[] = (() => {
  const phrases: Wd[][] = [];
  let cur: Wd[] = [];
  for (const w of WORDS_D) {
    cur.push(w);
    if (/[.,?!:]$/.test(w.w)) { phrases.push(cur); cur = []; }
  }
  if (cur.length) phrases.push(cur);
  for (let i = 0; i < phrases.length; i++) {
    if (phrases[i].length !== 1) continue;
    const nx = phrases[i + 1], pv = phrases[i - 1];
    if (nx && chars([...phrases[i], ...nx]) <= 34 && nx.length < 6) { phrases[i + 1] = [...phrases[i], ...nx]; phrases.splice(i, 1); i = -1; }
    else if (pv && chars([...pv, ...phrases[i]]) <= 34 && pv.length < 6) { phrases[i - 1] = [...pv, ...phrases[i]]; phrases.splice(i, 1); i = -1; }
  }
  const groups = phrases.flatMap(splitLong);
  return groups.map((g, i) => {
    const nx = groups[i + 1];
    const last = g[g.length - 1].e;
    return { words: g, a: g[0].s - 0.1, b: nx ? Math.min(nx[0].s - 0.1, last + 0.9) : last + 0.5 };
  });
})();

export const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  const k = clamp01((t - c.a) / 0.1);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1270, display: "flex", justifyContent: "center", fontFamily: FONT }}>
      <div style={{ background: "rgba(18,22,30,0.88)", borderRadius: 18, padding: "12px 30px", maxWidth: 940, textAlign: "center", textWrap: "balance", boxShadow: "0 12px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - k) * 6}px)` }}>
        {c.words.map((w, i) => {
          const active = t >= w.s - 0.04 && t < w.e + 0.06;
          const said = t >= w.e;
          const bounce = active ? 1 + 0.04 * Math.sin(clamp01((t - w.s) / 0.18) * Math.PI) : 1;
          return (
            <span key={i} style={{ display: "inline-block", fontSize: 56, fontWeight: 700, lineHeight: 1.22, margin: "0 0.21em", color: active ? AMBER : said ? IVORY : "rgba(244,235,214,0.66)", transform: `scale(${bounce})` }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

const Flash: React.FC<{ t: number }> = ({ t }) => {
  const c = CUTS.slice(1, -1).find((x) => t >= x && t < x + 0.18);
  if (c === undefined) return null;
  return <div style={{ position: "absolute", inset: 0, background: "#fff", opacity: 0.55 * (1 - (t - c) / 0.18) }} />;
};

export const Hud: React.FC<{ t: number; f: number; pose: Pose; cover?: boolean }> = ({ t, f, cover }) => {
  if (cover) {
    return (
      <div style={{ position: "absolute", left: 70, right: 70, top: 300, fontFamily: FONT }}>
        <div style={{ color: AMBER, fontSize: 44, fontWeight: 800, letterSpacing: 6 }}>AUDIRA SPORTFACTS · FINAL 2022</div>
        <div style={{ color: IVORY, fontSize: 116, fontWeight: 800, lineHeight: 1.0, marginTop: 12, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>
          PRANCIS <span style={{ color: RED }}>3 GOL</span>, TETAP KALAH
        </div>
      </div>
    );
  }
  if (t >= FILM_SECONDS) return null;
  const i = CARDS.findIndex((c, j) => t >= c.a && t < cardEnd(j));
  const boardOn = t >= BOARD_A && t < BOARD_B;
  return (
    <>
      {/* platform-UI band: calm the crowd behind the top 236 px and lead into the card */}
      <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 380, background: "linear-gradient(180deg, rgba(6,9,14,0.88) 0%, rgba(6,9,14,0.7) 55%, rgba(6,9,14,0) 100%)" }} />
      <Broadcast f={f} t={t} />
      {i >= 0 && !boardOn ? <CardView c={CARDS[i]} t={t} end={cardEnd(i)} /> : null}
      <Board t={t} />
      <Captions t={t} />
      <Flash t={t} />
    </>
  );
};
