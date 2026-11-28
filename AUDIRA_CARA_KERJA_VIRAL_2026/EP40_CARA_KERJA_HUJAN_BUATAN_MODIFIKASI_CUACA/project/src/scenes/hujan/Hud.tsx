// EP40 HUD: chapter tag (y 340), one top slot at y 420 (chip or data card, never both), map labels
// for the three missions, karaoke at y 1300. Top 236 px and bottom 380 px stay clear.
// Rule 15: institutions as text only (BPPT, BRIN, NRC), no logos, no faces, no percentages.
import React from "react";
import { CheckCircle2, CloudRain, Droplets, FlaskConical, MapPin, Plane, Sun, XCircle, type LucideIcon } from "../../core/icons/index.ts";
import { FONT } from "../../core/type/fonts.ts";
import WORDS from "../../../public/audio/vo-words.json";
import { CUE } from "./cues.ts";
import { project, type Pose } from "./rig.ts";
import { GAUGES, PINS } from "./Nano.tsx";
import { CUTS } from "./timing.ts";
import { clamp01, easeOutBack } from "./timing.ts";

const within = (t: number, a: number, b: number) => clamp01((t - a) / 0.35) * clamp01((b - t) / 0.3);
const GOLD = "#E8B84A";
const IVORY = "#F4EBD6";
const RED = "#D8443A";
const PLATE = "rgba(20,24,32,0.9)";

// ---- chapter tag ---------------------------------------------------------------------------------
const CHAPTERS = ["01 · GARAM KE AWAN", "02 · DALAM AWAN", "03 · DUA BAHAN", "04 · CARA KERJA", "05 · DI INDONESIA", "06 · BATASNYA", "07 · DIPERDEBATKAN", "08 · KESIMPULAN"];
const Chapter: React.FC<{ t: number }> = ({ t }) => {
  let i = 0;
  while (i < CUTS.length - 2 && t >= CUTS[i + 1]) i++;
  const k = within(t, CUTS[i] + 0.15, Math.min(CUTS[i + 1], CUE.outro) - 0.1);
  if (k <= 0.01) return null;
  return (
    <div style={{ position: "absolute", left: 70, top: 340, fontFamily: FONT, opacity: k }}>
      <div style={{ display: "inline-block", background: "rgba(20,24,32,0.78)", borderLeft: `6px solid ${GOLD}`, color: GOLD, fontSize: 36, fontWeight: 800, letterSpacing: 4, padding: "8px 18px", borderRadius: 8 }}>{CHAPTERS[i]}</div>
    </div>
  );
};

// ---- top slot: chips and cards (one at a time) ---------------------------------------------------
type Chip = { a: number; b: number; text: string; icon: LucideIcon; red?: boolean; ok?: boolean };
const CHIPS: Chip[] = [
  { a: 0.6, b: 4.6, text: "GARAM DITABUR KE AWAN", icon: Plane },
  { a: CUE.cerah, b: 6.6, text: "DARI LANGIT CERAH?", icon: Sun, red: true },
  { a: 9.0, b: 14.0, text: "BUTIRAN TERLALU KECIL", icon: Droplets },
  { a: 14.0, b: 17.0, text: "INTI PENYEMAIAN", icon: FlaskConical },
  { a: CUE.tetesan, b: 18.45, text: "TETESAN MEMBESAR, JATUH", icon: CloudRain },
  { a: CUE.awanDingin - 0.1, b: CUE.tapiTropis, text: "PERAK IODIDA · AWAN DINGIN", icon: FlaskConical },
  { a: CUE.tapiTropis, b: 27.9, text: "AWAN TROPIS: HANGAT", icon: Sun },
  { a: 28.2, b: 32.4, text: "GARAM DAPUR · NaCl", icon: FlaskConical },
  { a: 33.8, b: 35.3, text: "SERBUK DITABUR", icon: Plane },
  { a: CUE.butiran2, b: 39.8, text: "MENGGUMPAL, LALU JATUH", icon: CloudRain },
  { a: CUE.prinsip, b: 41.5, text: "PRINSIPNYA SAMA", icon: Droplets },
  { a: CUE.tigaMisi, b: CUE.mengurangi, text: "3 MISI DI INDONESIA", icon: MapPin },
  { a: CUE.mengurangi, b: CUE.mengisi, text: "MISI 1: ASAP KEBAKARAN", icon: MapPin },
  { a: CUE.mengisi, b: CUE.dan, text: "MISI 2: ISI WADUK", icon: Droplets },
  { a: CUE.dan, b: 57.4, text: "MISI 3: GESER HUJAN", icon: CloudRain },
  { a: 61.9, b: 64.8, text: "ADA BATASNYA", icon: XCircle },
  { a: CUE.tidakBisa, b: 68.1, text: "LANGIT CERAH: TIDAK BISA", icon: XCircle, red: true },
  { a: CUE.awannya, b: 71.4, text: "AWAN & KELEMBAPAN WAJIB", icon: CheckCircle2, ok: true },
  { a: 72.0, b: 75.7, text: "HASILNYA DIPERDEBATKAN", icon: FlaskConical },
  { a: 82.6, b: 87.2, text: "MEMPERCEPAT, BUKAN SULAP", icon: CloudRain },
  { a: CUE.sebutir, b: 90.2, text: "1 BUTIR → JUTAAN TETES", icon: Droplets },
];
type Card = { a: number; b: number; title: string; sub: string; big?: boolean };
const CARDS: Card[] = [
  { a: CUE.y1946, b: 44.4, title: "1946", sub: "Vincent Schaefer · penyemaian awan", big: true },
  { a: CUE.bppt, b: 61.6, title: "BPPT 1985 → BRIN", sub: "Program dimulai BPPT, kini di BRIN" },
  { a: CUE.lembaga, b: 82.3, title: "NRC 2003", sub: "Efeknya belum bisa dipastikan" },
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
        <div style={{ color: c.red ? "#FFD9D2" : IVORY, fontSize: 52, fontWeight: 800, letterSpacing: 1.5, lineHeight: 1.08, whiteSpace: "nowrap" }}>{c.text}</div>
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
      <div style={{ background: PLATE, borderLeft: `12px solid ${GOLD}`, borderRadius: 14, padding: c.big ? "22px 44px 24px" : "20px 38px 22px", maxWidth: 940, boxShadow: "0 16px 40px rgba(0,0,0,0.45)", transform: `translateY(${(1 - pop) * -20}px) scale(${0.94 + 0.06 * pop})` }}>
        <div style={{ color: IVORY, fontSize: c.big ? 110 : 68, fontWeight: 800, letterSpacing: 2, lineHeight: 1.04, fontVariantNumeric: "tabular-nums" }}>{c.title}</div>
        <div style={{ color: GOLD, fontSize: 40, fontWeight: 700, letterSpacing: 1.5, lineHeight: 1.18, marginTop: 12 }}>{c.sub}</div>
      </div>
    </div>
  );
};

// ---- map labels (c04) ----------------------------------------------------------------------------
type Label = { text: string; at: [number, number, number]; color: string; span: [number, number]; side: 1 | -1 };
const LABELS: Label[] = [
  { text: "RIAU", at: PINS.riau, color: "#ff8a3d", span: [CUE.asap + 0.3, 53.0], side: -1 },
  { text: "BATAM", at: PINS.batam, color: "#4fc3ff", span: [CUE.mengisi + 0.2, 53.6], side: 1 },
  { text: "JAKARTA", at: PINS.jakarta, color: "#ffd24a", span: [CUE.jakarta - 1.2, 61], side: 1 },
  { text: "DISEMAI", at: GAUGES.seeded, color: "#f59e0b", span: [72.6, 82.3], side: -1 },
  { text: "TANPA SEMAI", at: GAUGES.unseeded, color: "#38bdf8", span: [72.6, 82.3], side: 1 },
];
// Label box sits up and to the side of its pin; a leader line joins them so the pin never covers it.
type Placed = { text: string; color: string; x: number; y: number; px: number; py: number; side: 1 | -1; k: number };
const W = (s: string) => s.length * 30 + 70;
const placeLabels = (t: number, pose: Pose): Placed[] => {
  const out: Placed[] = [];
  for (const l of LABELS) {
    const k = within(t, l.span[0], l.span[1]);
    if (k <= 0.01) continue;
    const p = project(pose, [l.at[0], l.at[1] + 0.42, l.at[2]]);
    if (!p) continue;
    const w = W(l.text);
    let x = p.x + l.side * (70 + w / 2);
    if (x + w / 2 > 1020 || x - w / 2 < 60) x = p.x - l.side * (70 + w / 2);
    out.push({ text: l.text, color: l.color, x: Math.min(1020 - w / 2, Math.max(60 + w / 2, x)), y: Math.min(1180, Math.max(680, p.y - 110)), px: p.x, py: p.y, side: l.side, k });
  }
  for (let i = 1; i < out.length; i++) {
    for (let j = 0; j < i; j++) {
      const A = out[j], B = out[i];
      if (Math.abs(A.x - B.x) < (W(A.text) + W(B.text)) / 2 + 12 && Math.abs(A.y - B.y) < 90) B.y = A.y - 96 < 680 ? A.y + 96 : A.y - 96;
    }
  }
  return out;
};
const MapLabels: React.FC<{ ls: Placed[] }> = ({ ls }) => (
  <>
    <svg width={1080} height={1920} style={{ position: "absolute", left: 0, top: 0 }}>
      {ls.map((l) => (
        <g key={l.text} opacity={l.k}>
          <line x1={l.px} y1={l.py} x2={l.x} y2={l.y} stroke={l.color} strokeWidth={5} />
          <circle cx={l.px} cy={l.py} r={9} fill={l.color} stroke="#2a1d12" strokeWidth={3} />
        </g>
      ))}
    </svg>
    {ls.map((l) => (
      <div key={l.text} style={{ position: "absolute", left: l.x, top: l.y, transform: "translate(-50%, -50%)", fontFamily: FONT, opacity: l.k }}>
        <div style={{ background: "rgba(244,235,214,0.96)", color: "#2a1d12", fontSize: 44, fontWeight: 800, letterSpacing: 4, padding: "8px 22px", borderRadius: 10, border: `4px solid ${l.color}`, whiteSpace: "nowrap", boxShadow: "0 8px 20px rgba(0,0,0,0.35)" }}>{l.text}</div>
      </div>
    ))}
  </>
);

// ---- clear-sky verdict: big red X beside the "TIDAK BISA" chip ----------------------------------
const RedX: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUE.tidakBisa + 0.1, 68.1);
  if (k <= 0.01) return null;
  const pop = easeOutBack(clamp01((t - CUE.tidakBisa - 0.1) / 0.35));
  return (
    <svg width={240} height={240} viewBox="0 0 240 240" style={{ position: "absolute", left: 770, top: 600, opacity: k, transform: `scale(${0.6 + 0.4 * pop})`, filter: "drop-shadow(0 10px 24px rgba(0,0,0,0.5))" }}>
      <circle cx={120} cy={120} r={104} fill="rgba(20,24,32,0.82)" stroke={RED} strokeWidth={14} />
      <path d="M72 72 L168 168 M168 72 L72 168" stroke={RED} strokeWidth={26} strokeLinecap="round" />
    </svg>
  );
};

// ---- karaoke ---------------------------------------------------------------------------------
type Wd = { w: string; s: number; e: number };
const RAW = (WORDS as { text: string; start: number; end: number }[]).map((x) => ({ w: x.text, s: x.start, e: x.end }));
const MERGE: [string[], string][] = [[["Audira."], "AUDIRA."]];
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
      <div style={{ background: "rgba(18,22,30,0.88)", borderRadius: 18, padding: "14px 30px", maxWidth: 940, textAlign: "center", textWrap: "balance", boxShadow: "0 12px 30px rgba(0,0,0,0.4)", transform: `translateY(${(1 - k) * 6}px)` }}>
        {c.words.map((w, i) => {
          const active = t >= w.s - 0.04 && t < w.e + 0.06;
          const said = t >= w.e;
          const bounce = active ? 1 + 0.04 * Math.sin(clamp01((t - w.s) / 0.18) * Math.PI) : 1;
          return (
            <span key={i} style={{ display: "inline-block", fontSize: 56, fontWeight: 700, lineHeight: 1.22, margin: "0 0.21em", color: active ? GOLD : said ? IVORY : "rgba(244,235,214,0.66)", transform: `scale(${bounce})` }}>
              {w.w}
            </span>
          );
        })}
      </div>
    </div>
  );
};

export const Hud: React.FC<{ t: number; pose: Pose; cover?: boolean }> = ({ t, pose, cover }) => {
  if (cover) {
    return (
      <div style={{ position: "absolute", left: 70, right: 70, top: 372, fontFamily: FONT }}>
        <div style={{ color: GOLD, fontSize: 44, fontWeight: 800, letterSpacing: 6 }}>AUDIRA EXPLAINED · HUJAN BUATAN</div>
        <div style={{ color: IVORY, fontSize: 112, fontWeight: 800, lineHeight: 1.0, marginTop: 12, textShadow: "0 6px 24px rgba(0,0,0,0.6)" }}>GARAM DITABUR, HUJAN TURUN?</div>
      </div>
    );
  }
  if (t >= CUE.outro) return null;
  const card = CARDS.find((c) => t >= c.a && t < c.b);
  const chip = card ? undefined : CHIPS.find((c) => t >= c.a && t < c.b);
  return (
    <>
      <Chapter t={t} />
      <MapLabels ls={placeLabels(t, pose)} />
      <RedX t={t} />
      {card ? <CardView c={card} t={t} /> : chip ? <ChipView c={chip} t={t} /> : null}
      <Captions t={t} />
    </>
  );
};
