// EP56 HUD: chapter tag (y 340), one top slot at y 420 (chip or data card, never both), year rail
// at y 660 for the recognition beat, karaoke at y 1300. Top 236 px and bottom 380 px stay clear.
// No faces, no real people's likeness: names appear as text only.
import React from "react";
import { Award, Clock, Flame, Globe, Landmark, Newspaper, Star, Timer, Trophy, Users, XCircle, type LucideIcon } from "../../core/icons/index.ts";
import { FONT } from "../../core/type/fonts.ts";
import WORDS from "../../../public/audio/vo-words.json";
import { type Pose } from "./rig.ts";
import { CUTS, FILM_SECONDS, OUTRO_SECONDS } from "./timing.ts";
import { clamp01, easeOutBack } from "./timing.ts";

const within = (t: number, a: number, b: number) => clamp01((t - a) / 0.35) * clamp01((b - t) / 0.3);
const GOLD = "#E2A15C";
const IVORY = "#F4E6D2";
const RED = "#D8443A";
const PLATE = "rgba(24,18,14,0.88)";
const OUTRO = FILM_SECONDS - OUTRO_SECONDS;

// ---- chapter tag ---------------------------------------------------------------------------------
const CHAPTERS = ["01 · BENDERA ASING", "02 · BERLIN 1936", "03 · SON KITEI", "04 · KORAN DIBREDEL", "05 · EMPAT EMAS", "06 · LENCANA 1968", "07 · TERLAMBAT", "08 · MEDALI ABADI"];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  while (i < CUTS.length - 2 && t >= CUTS[i + 1]) i++;
  const k = within(t, CUTS[i] + 0.15, Math.min(CUTS[i + 1], OUTRO) - 0.1);
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 70, top: 340, fontFamily: FONT, opacity: k }}>
      <div style={{ display: "inline-block", background: "rgba(24,18,14,0.78)", borderLeft: `6px solid ${GOLD}`, color: GOLD, fontSize: 36, fontWeight: 800, letterSpacing: 4, padding: "8px 18px", borderRadius: 8 }}>{CHAPTERS[i]}</div>
    </div>
  );
};

// ---- top slot: chips and cards (one at a time) ---------------------------------------------------
type Chip = { a: number; b: number; text: string; icon: LucideIcon; red?: boolean; ok?: boolean };
const CHIPS: Chip[] = [
  { a: 0.4, b: 5.3, text: "JUARA, TAPI BUKAN BENDERANYA", icon: Trophy },
  { a: 10.0, b: 14.1, text: "MARATON · SOHN KEE-CHUNG", icon: Timer },
  { a: 19.9, b: 22.4, text: "KOREA DIJAJAH JEPANG", icon: Globe, red: true },
  { a: 26.4, b: 29.7, text: "BENDERA DITUTUPI POHON EK", icon: Award },
  { a: 30.6, b: 34.5, text: "KORAN DONG-A ILBO", icon: Newspaper },
  { a: 39.1, b: 41.1, text: "JESSE OWENS · AMERIKA", icon: Users },
  { a: 44.0, b: 46.3, text: "LEWAT LIFT BARANG", icon: Landmark },
  { a: 46.34, b: 49.3, text: "TAK ADA TELEGRAM", icon: XCircle, red: true },
  { a: 55.6, b: 59.4, text: "LENCANA HAK ASASI", icon: Award },
  { a: 64.6, b: 67.0, text: "PENGAKUAN TERLAMBAT", icon: Clock },
  { a: 80.0, b: 81.9, text: "6 TAHUN SETELAH WAFAT", icon: Clock, red: true },
  { a: 82.1, b: 84.3, text: "MEDALI TAK PERNAH PUDAR", icon: Star, ok: true },
  { a: 84.4, b: 87.0, text: "YANG TELAT: NEGARANYA", icon: Flame },
];
type Card = { a: number; b: number; title: string; sub: string; big?: boolean; red?: boolean };
const CARDS: Card[] = [
  { a: 5.5, b: 10.0, title: "BERLIN 1936", sub: "Olimpiade musim panas", big: true },
  { a: 14.2, b: 17.5, title: "2:29:19", sub: "Rekor Olimpiade maraton", big: true },
  { a: 22.5, b: 26.3, title: "SON KITEI", sub: "Nama Jepang di nomor dadanya" },
  { a: 34.59, b: 37.2, title: "DIBREDEL", sub: "9 bulan · 8 wartawan ditangkap", red: true },
  { a: 41.16, b: 44.0, title: "4 EMAS", sub: "Berlin 1936", big: true },
  { a: 49.9, b: 55.5, title: "1968 · PERAK", sub: "Peter Norman · Australia" },
  { a: 59.5, b: 64.4, title: "MUNICH 1972?", sub: "Tidak masuk tim" },
  { a: 67.1, b: 71.0, title: "1976", sub: "Owens · Medali Kebebasan", big: true },
  { a: 71.1, b: 74.4, title: "1988", sub: "Sohn · pembawa obor Seoul", big: true },
  { a: 74.45, b: 75.9, title: "80.000", sub: "Penonton bersorak", big: true },
  { a: 75.93, b: 79.9, title: "2012", sub: "Parlemen Australia minta maaf", big: true },
];
const ChipView: React.FC<{ c: Chip; t: number }> = ({ c, t }) => {
  const k = within(t, c.a, c.b);
  const pop = easeOutBack(clamp01((t - c.a) / 0.3));
  const accent = c.red ? RED : c.ok ? "#5BC27A" : GOLD;
  const Icon = c.icon;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 420, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{ minHeight: 128, boxSizing: "border-box", display: "flex", alignItems: "center", gap: 24, background: PLATE, border: `3px solid ${accent}`, borderRadius: 20, padding: "18px 32px", maxWidth: 940, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", transform: `scale(${0.9 + 0.1 * pop})` }}>
        <Icon size={64} color={accent} strokeWidth={2.4} />
        <div style={{ color: c.red ? "#FFD9D2" : IVORY, fontSize: Math.min(52, Math.floor((760 / c.text.length - 1.5) / 0.66)), fontWeight: 800, letterSpacing: 1.5, lineHeight: 1.08, whiteSpace: "nowrap" }}>{c.text}</div>
      </div>
    </div>
  );
};
const CardView: React.FC<{ c: Card; t: number }> = ({ c, t }) => {
  const kin = clamp01((t - c.a) / 0.28);
  const k = Math.min(kin, clamp01((c.b - t) / 0.2));
  const pop = easeOutBack(kin);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 420, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{ background: PLATE, borderLeft: `12px solid ${c.red ? RED : GOLD}`, borderRadius: 14, padding: c.big ? "22px 44px 24px" : "20px 38px 22px", maxWidth: 940, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", transform: `translateY(${(1 - pop) * -20}px) scale(${0.94 + 0.06 * pop})` }}>
        <div style={{ color: IVORY, fontSize: c.big ? 110 : 68, fontWeight: 800, letterSpacing: 2, lineHeight: 1.04, fontVariantNumeric: "tabular-nums" }}>{c.title}</div>
        <div style={{ color: GOLD, fontSize: 40, fontWeight: 700, letterSpacing: 1.5, lineHeight: 1.18, marginTop: 12 }}>{c.sub}</div>
      </div>
    </div>
  );
};


// ---- year rail (c06): 1976 · 1988 · 2012 ----------------------------------------------------------
const YEARS: [string, number][] = [["1976", 68.34], ["1988", 72.35], ["2012", 78.64]];
const YearRail: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, 67.0, 81.9);
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 90, right: 90, top: 700, display: "flex", justifyContent: "space-between", alignItems: "center", fontFamily: FONT, opacity: k }}>
      <div style={{ position: "absolute", left: 40, right: 40, top: "50%", height: 6, background: "rgba(226,161,92,0.45)", borderRadius: 3 }} />
      {YEARS.map(([y, at]) => {
        const on = t >= at - 0.2;
        const pop = easeOutBack(clamp01((t - at + 0.2) / 0.3));
        return (
          <div key={y} style={{ position: "relative", background: on ? GOLD : PLATE, color: on ? "#1A120C" : IVORY, border: `3px solid ${GOLD}`, fontSize: 48, fontWeight: 800, letterSpacing: 2, padding: "8px 24px", borderRadius: 12, transform: `scale(${on ? 0.9 + 0.12 * pop : 0.9})` }}>{y}</div>
        );
      })}
    </div>
  );
};

// ---- karaoke ---------------------------------------------------------------------------------
type Wd = { w: string; s: number; e: number };
const RAW = (WORDS as { text: string; start: number; end: number }[]).map((x) => ({ w: x.text, s: x.start, e: x.end }));
const MERGE: [string[], string][] = [[["Audira."], "AUDIRA."], [["Audira"], "AUDIRA"]];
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
const JOIN = new Set(["dan", "yang", "ke", "di", "dari", "dengan", "untuk", "supaya", "jadi", "oleh", "dari"]);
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
const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  const k = clamp01((t - c.a) / 0.1);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1300, display: "flex", justifyContent: "center", fontFamily: FONT }}>
      <div style={{ background: "rgba(24,18,14,0.88)", borderRadius: 18, padding: "14px 30px", maxWidth: 940, textAlign: "center", textWrap: "balance", boxShadow: "0 12px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - k) * 6}px)` }}>
        {c.words.map((w, i) => {
          const active = t >= w.s - 0.04 && t < w.e + 0.06;
          const said = t >= w.e;
          const bounce = active ? 1 + 0.04 * Math.sin(clamp01((t - w.s) / 0.18) * Math.PI) : 1;
          return (
            <span key={i} style={{ display: "inline-block", fontSize: 56, fontWeight: 700, lineHeight: 1.22, margin: "0 0.21em", color: active ? GOLD : said ? IVORY : "rgba(244,230,210,0.66)", transform: `scale(${bounce})` }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};


export const Hud: React.FC<{ t: number; pose: Pose; cover?: boolean }> = ({ t, cover }) => {
  if (cover) {
    return (
      <div style={{ position: "absolute", left: 70, right: 70, top: 372, fontFamily: FONT }}>
        <div style={{ color: GOLD, fontSize: 44, fontWeight: 800, letterSpacing: 6 }}>AUDIRA SPORTFACTS</div>
        <div style={{ color: IVORY, fontSize: 112, fontWeight: 800, lineHeight: 1.0, marginTop: 12, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>MENANG, TAPI TAK DIAKUI</div>
      </div>
    );
  }
  if (t >= OUTRO) return null;
  const card = CARDS.find((c) => t >= c.a && t < c.b);
  const chip = card ? undefined : CHIPS.find((c) => t >= c.a && t < c.b);
  return (
    <>
      <Chapter t={t} />
      <YearRail t={t} />
      {card ? <CardView c={card} t={t} /> : chip ? <ChipView c={chip} t={t} /> : null}
      <Captions t={t} />
    </>
  );
};
