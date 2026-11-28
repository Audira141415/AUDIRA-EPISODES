// EP39 HUD (1080x1920 layout px): one data card at a time under the top safe zone, icon strips for
// the three emotions and the closing pattern / antidote, a CEK FAKTA chip (≥128 px, rule 15), and
// karaoke captions. No real faces, platform or station logos; numbers only from the source register.
import React from "react";
import { AlertTriangle, CheckCircle2, Clock, Flame, Search, Users, XCircle, Zap, type LucideIcon } from "../../core/icons/index.ts";
import { FONT } from "../../core/type/fonts.ts";
import WORDS from "../../../public/audio/vo-words.json";
import { CUE } from "./cues.ts";
import type { Pose } from "./rig.ts";
import { clamp01, easeOutBack, ss, within } from "./timing.ts";

const AMBER = "#FFA000";
const IVORY = "#F4EBD6";
const RED = "#FF3B3B";
const BLUE = "#29B6FF";
const PLATE = "rgba(20,24,32,0.9)";

type Card = { a: number; b?: number; title: string; sub?: string; big?: boolean; red?: boolean; blue?: boolean; count?: { from: number; to: number; end: number; suffix: string } };
const CARDS: Card[] = [
  { a: 0.1, b: 4.4, title: "HOAKS +70%", sub: "LEBIH SERING DIBAGIKAN DARIPADA FAKTA", big: true, red: true },
  { a: 4.45, b: 7.1, title: "AUDIRA EXPLAINED", sub: "CEK FAKTA" },
  { a: CUE.jawaban, b: CUE.angka - 0.15, title: "RISET BESAR", sub: "MELACAK KABAR DI SATU PLATFORM" },
  { a: CUE.angka - 0.1, title: "126.000 KABAR", big: true, count: { from: 0, to: 126000, end: CUE.angka + 1.1, suffix: " KABAR" } },
  { a: CUE.sebelas - 0.1, title: "11 TAHUN", sub: "2006–2017" },
  { a: CUE.hasil - 0.1, b: CUE.rahasia1 - 0.05, title: "HOAKS MENANG", sub: "LEBIH JAUH · LEBIH CEPAT · LEBIH LUAS", red: true },
  { a: CUE.rahasia1, title: "RAHASIA #1", sub: "KEBARUAN", big: true },
  { a: CUE.baru - 0.1, title: "TERASA BARU & MENGEJUTKAN", red: true },
  { a: CUE.otak - 0.1, title: "OTAK: INFO BARU = BERHARGA" },
  { a: CUE.pertama - 0.1, b: CUE.rahasia2 - 0.05, title: "INGIN JADI YANG PERTAMA", sub: "MEMBAGIKANNYA" },
  { a: CUE.rahasia2, b: CUE.balasan - 0.15, title: "RAHASIA #2", sub: "EMOSI", big: true },
  // CUE.balasan .. CUE.emosi2: EmotionStrip
  { a: CUE.emosi2, b: CUE.lalu - 0.05, title: "BAGIKAN DULU, PIKIR BELAKANGAN", red: true },
  { a: CUE.lalu, title: "BAGAIMANA DENGAN BOT?" },
  { a: CUE.ternyata - 0.1, title: "BOT: SAMA CEPAT", sub: "UNTUK KABAR BENAR & BOHONG" },
  { a: CUE.hoaksMenang - 0.1, title: "PENDORONG HOAKS: MANUSIA", big: true, red: true },
  { a: CUE.algoritma - 0.1, b: CUE.indonesia - 0.05, title: "ALGORITMA MEMPERBESAR", sub: "MAKIN DIKLIK, MAKIN DISODORKAN" },
  { a: CUE.menyebarkan - 0.1, b: CUE.pasal - 0.15, title: "BERITA BOHONG & KEBENCIAN SARA", sub: "DIATUR UNDANG-UNDANG" },
  { a: CUE.jadi, b: CUE.polanya - 0.05, title: "PIKIR DULU", sub: "SEBELUM MEMBAGIKAN", big: true },
  // CUE.polanya .. CUE.lawannya: PatternStrip · CUE.lawannya .. CUE.faktaLambat: AntidoteStrip
  { a: CUE.faktaLambat, b: CUE.ikuti - 0.05, title: "FAKTA LEBIH LAMBAT", sub: "BANTU FAKTA MENANG", blue: true },
  { a: CUE.ikuti, b: CUE.outro - 0.1, title: "IKUTI AUDIRA", big: true },
];
const cardEnd = (i: number) => CARDS[i].b ?? (CARDS[i + 1] ? CARDS[i + 1].a - 0.05 : CARDS[i].a + 2);

const CardView: React.FC<{ c: Card; t: number; end: number }> = ({ c, t, end }) => {
  const kin = clamp01((t - c.a) / 0.28);
  const kout = clamp01((end - t) / 0.2);
  const k = Math.min(kin, kout);
  const pop = easeOutBack(kin);
  const accent = c.red ? RED : c.blue ? BLUE : AMBER;
  let title = c.title;
  if (c.count) {
    const n = Math.round(c.count.from + (c.count.to - c.count.from) * ss(c.a, c.count.end, t));
    title = `${n.toLocaleString("id-ID")}${c.count.suffix}`;
  }
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 250, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{
        background: PLATE, borderLeft: `12px solid ${accent}`, borderRadius: 14, padding: c.big ? "22px 44px 24px" : "20px 38px 22px",
        maxWidth: 940, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", transform: `translateY(${(1 - pop) * -20}px) scale(${0.94 + 0.06 * pop})`,
        textAlign: "left",
      }}>
        <div style={{ color: c.red ? "#FFD9D2" : IVORY, fontSize: c.big ? 96 : 60, fontWeight: 800, letterSpacing: c.big ? 2 : 1.5, lineHeight: 1.04, fontVariantNumeric: "tabular-nums" }}>{title}</div>
        {c.sub ? <div style={{ color: accent, fontSize: 42, fontWeight: 700, letterSpacing: 2, lineHeight: 1.18, marginTop: 12 }}>{c.sub}</div> : null}
      </div>
    </div>
  );
};

// ---- icon strips -------------------------------------------------------------------------------
type Row = { icon: LucideIcon; name: string; at: number };
const Strip: React.FC<{ t: number; a: number; b: number; rows: Row[]; accent: string; head?: string }> = ({ t, a, b, rows, accent, head }) => {
  const k = within(t, a - 0.1, b);
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: 250, display: "flex", justifyContent: "center", fontFamily: FONT, opacity: k }}>
      <div style={{ background: PLATE, borderRadius: 16, padding: "18px 30px", width: 940, borderLeft: `12px solid ${accent}`, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", display: "flex", flexDirection: "column", gap: 8 }}>
        {head ? <div style={{ color: accent, fontSize: 36, fontWeight: 800, letterSpacing: 4 }}>{head}</div> : null}
        {rows.map((d, i) => {
          const on = clamp01((t - d.at + 0.15) / 0.12);
          const pop = easeOutBack(on);
          const Icon = d.icon;
          return (
            <div key={i} style={{ display: "flex", alignItems: "center", gap: 18, opacity: on, transform: `translateX(${(1 - pop) * -24}px)` }}>
              <Icon size={60} strokeWidth={2.2} color={accent} />
              <div style={{ color: IVORY, fontSize: 46, fontWeight: 800, whiteSpace: "nowrap" }}>{d.name}</div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
const EMOTIONS: Row[] = [
  { icon: AlertTriangle, name: "TAKUT", at: CUE.takut },
  { icon: XCircle, name: "JIJIK", at: CUE.jijik },
  { icon: Zap, name: "TERKEJUT", at: CUE.terkejut },
];
const PATTERN: Row[] = [
  { icon: Zap, name: "TERASA BARU", at: CUE.pBaru },
  { icon: Flame, name: "MEMANCING EMOSI", at: CUE.pEmosi },
  { icon: Users, name: "MANUSIA MENEKAN BAGIKAN", at: CUE.pManusia },
];
const ANTIDOTE: Row[] = [
  { icon: Clock, name: "TAHAN JARIMU", at: CUE.tahan },
  { icon: Search, name: "CEK SUMBERNYA", at: CUE.cek },
  { icon: CheckCircle2, name: "BARU PUTUSKAN", at: CUE.putuskan },
];

// ---- CEK FAKTA chip (generic, not a real station bug) ------------------------------------------
const CekFakta: React.FC<{ t: number }> = ({ t }) => {
  const k = ss(7.0, 7.4, t);
  if (k <= 0.01) return null;
  const blink = 0.55 + 0.45 * Math.abs(Math.sin(t * 2.2));
  return (
    <div style={{ position: "absolute", left: 70, top: 1440, fontFamily: FONT, opacity: k, display: "flex", alignItems: "center", gap: 10, background: "rgba(10,14,22,0.88)", border: `3px solid ${BLUE}`, borderRadius: 10, padding: "8px 18px", minWidth: 200 }}>
      <div style={{ width: 16, height: 16, borderRadius: 8, background: RED, opacity: blink }} />
      <div style={{ color: IVORY, fontSize: 38, fontWeight: 800, letterSpacing: 3, whiteSpace: "nowrap" }}>CEK FAKTA</div>
    </div>
  );
};

// ---- karaoke ---------------------------------------------------------------------------------
type Wd = { w: string; s: number; e: number };
const RAW = (WORDS as { text: string; start: number; end: number }[]).map((x) => ({ w: x.text, s: x.start, e: x.end }));
const MERGE: [string[], string][] = [
  [["seratus", "dua", "puluh", "enam", "ribu"], "126.000"],
  [["dua", "ribu", "dua", "puluh", "empat."], "2024."],
  [["tujuh", "puluh", "persen"], "70%"],
  [["dua", "puluh", "delapan"], "28"],
  [["sebelas"], "11"],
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

const Captions: React.FC<{ t: number }> = ({ t }) => {
  const c = CHUNKS.find((x) => t >= x.a && t < x.b);
  if (!c) return null;
  const k = clamp01((t - c.a) / 0.1);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 1270, display: "flex", justifyContent: "center", fontFamily: FONT }}>
      <div style={{ background: "rgba(18,22,30,0.88)", borderRadius: 18, padding: "14px 30px", maxWidth: 940, textAlign: "center", textWrap: "balance", boxShadow: "0 12px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - k) * 6}px)` }}>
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

export const Hud: React.FC<{ t: number; pose: Pose; cover?: boolean }> = ({ t, cover }) => {
  if (cover) {
    return (
      <div style={{ position: "absolute", left: 70, right: 70, top: 260, fontFamily: FONT }}>
        <div style={{ color: AMBER, fontSize: 44, fontWeight: 800, letterSpacing: 6 }}>AUDIRA EXPLAINED · CEK FAKTA</div>
        <div style={{ color: IVORY, fontSize: 112, fontWeight: 800, lineHeight: 1.0, marginTop: 12, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>
          KENAPA <span style={{ color: RED }}>HOAKS</span> MENYEBAR LEBIH CEPAT
        </div>
      </div>
    );
  }
  if (t >= CUE.outro) return null;
  const i = CARDS.findIndex((c, j) => t >= c.a && t < cardEnd(j));
  return (
    <>
      {i >= 0 ? <CardView c={CARDS[i]} t={t} end={cardEnd(i)} /> : null}
      <Strip t={t} a={CUE.balasan} b={CUE.emosi2 - 0.05} rows={EMOTIONS} accent={RED} head="BALASAN KABAR BOHONG" />
      <Strip t={t} a={CUE.polanya} b={CUE.lawannya - 0.05} rows={PATTERN} accent={RED} head="POLA HOAKS" />
      <Strip t={t} a={CUE.lawannya} b={CUE.faktaLambat - 0.05} rows={ANTIDOTE} accent={BLUE} head="LAWANNYA" />
      <CekFakta t={t} />
      <Captions t={t} />
    </>
  );
};
