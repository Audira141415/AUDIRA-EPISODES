// EP63 HUD: HISTORYMAP kinetic callouts for every number, year and name (VO seconds, timeline words).
// One card per frame inside y 280..620 (top 236 px and karaoke at 1300 stay clear). Names are text plates only.
import React from "react";
import { C, clamp, outBack, win } from "./lib.tsx";
import { F_LABEL, F_STAMP } from "./fonts.ts";

const pop = (t: number, a: number) => outBack(clamp((t - a) / 0.38));
const INK_SHADOW = `0 6px 0 ${C.nightDeep}, 0 0 26px rgba(7,14,24,0.7)`;

type BigP = { t: number; a: number; b: number; text: string; kicker?: string; label?: string; y?: number; size?: number; color?: string };
/** Big Anton stat on a dark backing card: kicker above, numeral, gold label below. */
const Big: React.FC<BigP> = ({ t, a, b, text, kicker, label, y = 290, size = 210, color = C.bone }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = pop(t, a);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${(1 - k) * 50}px) scale(${0.75 + 0.25 * k})`, transformOrigin: "50% 0" }}>
      <div style={{ maxWidth: 960, textAlign: "center", background: "rgba(14,26,43,0.82)", border: `4px solid ${C.gold}`, borderRadius: 26, padding: "16px 40px 22px", boxShadow: `0 10px 0 rgba(7,14,24,0.6)` }}>
        {kicker && <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 46, letterSpacing: 8, color: C.goldHi }}>{kicker}</div>}
        <div style={{ fontFamily: F_STAMP, fontSize: size, lineHeight: 1.02, color, textShadow: INK_SHADOW, whiteSpace: "nowrap" }}>{text}</div>
        {label && <div style={{ display: "inline-block", marginTop: 8, fontFamily: F_LABEL, fontWeight: 800, fontSize: 46, letterSpacing: 4, color: C.ink, background: C.goldHi, padding: "4px 24px 2px", borderRadius: 10 }}>{label}</div>}
      </div>
    </div>
  );
};

type ChipP = { t: number; a: number; b: number; text: string; y?: number; tone?: "ink" | "red" | "gold" };
/** Ink chip, slides in from the left. */
const Chip: React.FC<ChipP> = ({ t, a, b, text, y = 300, tone = "ink" }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.3);
  const bg = tone === "red" ? C.red : tone === "gold" ? C.goldHi : "rgba(14,26,43,0.86)";
  const fg = tone === "gold" ? C.ink : C.bone;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateX(${(1 - k) * -80}px)` }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 62, letterSpacing: 4, color: fg, background: bg, border: `4px solid ${C.gold}`, borderRadius: 16, padding: "8px 36px 4px", boxShadow: `0 8px 0 rgba(7,14,24,0.6)`, whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

/** Rubber stamp on a dark backing, slams in rotated. */
const Stamp: React.FC<{ t: number; a: number; b: number; text: string; sub?: string; y?: number; size?: number }> = ({ t, a, b, text, sub, y = 300, size = 120 }) => {
  const o = win(t, a, b, 0.08);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.22);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ background: "rgba(14,26,43,0.86)", borderRadius: 22, padding: "22px 36px", boxShadow: `0 10px 0 rgba(7,14,24,0.6)`, textAlign: "center" }}>
        <div style={{ transform: `rotate(-5deg) scale(${1.7 - 0.7 * k})`, border: `9px solid ${C.red}`, borderRadius: 12, padding: "6px 30px 0", fontFamily: F_STAMP, fontSize: size, letterSpacing: 4, color: C.red, lineHeight: 1.08 }}>{text}</div>
        {sub && <div style={{ marginTop: 16, fontFamily: F_LABEL, fontWeight: 800, fontSize: 42, letterSpacing: 3, color: C.bone }}>{sub}</div>}
      </div>
    </div>
  );
};

/** Name plate (text only, no faces, no logos). */
const Plate: React.FC<{ t: number; a: number; b: number; kicker: string; name: string; y?: number }> = ({ t, a, b, kicker, name, y = 300 }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.35);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, opacity: o, transform: `scaleX(${0.6 + 0.4 * k})` }}>
      <div style={{ background: C.bone, borderRadius: 18, border: `5px solid ${C.ink}`, borderLeft: `18px solid ${C.red}`, boxShadow: `0 10px 0 rgba(7,14,24,0.6)`, padding: "14px 30px 10px", textAlign: "center" }}>
        <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 40, letterSpacing: 5, color: C.inkSoft }}>{kicker}</div>
        <div style={{ fontFamily: F_STAMP, fontSize: 96, lineHeight: 1.05, color: C.ink }}>{name}</div>
      </div>
    </div>
  );
};

/** Score board: wood (1938) or dark LED (2024-25). */
const Score: React.FC<{ t: number; a: number; b: number; l: string; r: string; sl: number; sr: number; kicker?: string; led?: boolean; y?: number; win_?: "l" | "r" }> = ({ t, a, b, l, r, sl, sr, kicker, led, y = 290, win_ }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = pop(t, a);
  const bg = led ? "linear-gradient(180deg,#0B1320,#05090F)" : "linear-gradient(180deg,#6B4A2B,#4A321C)";
  const num = (v: number, hi: boolean) => (
    <div style={{ width: 150, height: 170, borderRadius: 14, background: led ? "#02050A" : C.bone, display: "flex", alignItems: "center", justifyContent: "center", fontFamily: F_STAMP, fontSize: 150, color: led ? (hi ? C.goldHi : "#7A8AA0") : C.ink, textShadow: led && hi ? "0 0 22px rgba(232,199,102,0.8)" : "none" }}>{v}</div>
  );
  const team = (s: string) => <div style={{ flex: 1, fontFamily: F_LABEL, fontWeight: 800, fontSize: s.length > 10 ? 40 : 48, letterSpacing: 2, color: led ? C.bone : "#F5E6C8", textAlign: "center", lineHeight: 1.05 }}>{s}</div>;
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: y, opacity: o, transform: `scale(${0.8 + 0.2 * k})`, transformOrigin: "50% 0" }}>
      <div style={{ background: bg, border: `5px solid ${C.gold}`, borderRadius: 24, padding: "14px 22px 20px", boxShadow: `0 10px 0 rgba(7,14,24,0.6)` }}>
        {kicker && <div style={{ textAlign: "center", fontFamily: F_LABEL, fontWeight: 800, fontSize: 40, letterSpacing: 6, color: C.goldHi, marginBottom: 8 }}>{kicker}</div>}
        <div style={{ display: "flex", alignItems: "center", gap: 14 }}>
          {team(l)}
          {num(sl, win_ === "l")}
          <div style={{ fontFamily: F_STAMP, fontSize: 80, color: C.goldHi }}>–</div>
          {num(sr, win_ === "r")}
          {team(r)}
        </div>
      </div>
    </div>
  );
};

/** ISL / IPL split labels over the two pitch halves (S4). */
const Split: React.FC<{ t: number }> = ({ t }) => {
  const o = win(t, 31.5, 34.8);
  if (o <= 0) return null;
  const tag = (x: number, s: string) => (
    <div style={{ position: "absolute", left: x - 140, width: 280, top: 880, textAlign: "center", opacity: o }}>
      <div style={{ display: "inline-block", fontFamily: F_STAMP, fontSize: 84, color: C.bone, background: "rgba(14,26,43,0.85)", border: `4px solid ${C.gold}`, borderRadius: 16, padding: "2px 30px 0" }}>{s}</div>
    </div>
  );
  return <>{tag(270, "ISL")}{tag(810, "IPL")}</>;
};

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* S1 hook: content from frame 0 */}
    <Big t={t} a={-1} b={2.9} kicker="PIALA DUNIA" text="1938" label="PERNAH MAIN" />
    <Big t={t} a={2.9} b={4.74} kicker="TAPI BUKAN SEBAGAI" text="INDONESIA" size={150} color={C.goldHi} />
    {/* S2 Reims */}
    <Big t={t} a={5.0} b={6.5} kicker="DEBUT" text="5 JUNI 1938" size={150} />
    <Big t={t} a={6.55} b={10.1} kicker="HINDIA BELANDA" text="TIM ASIA PERTAMA" size={110} color={C.goldHi} />
    <Chip t={t} a={10.2} b={12.2} text="REIMS, PRANCIS" tone="gold" />
    <Score t={t} a={12.28} b={13.9} l="HINDIA BELANDA" r="HUNGARIA" sl={0} sr={6} kicker="PIALA DUNIA 1938" win_="r" />
    <Big t={t} a={13.97} b={17.0} kicker="SEJAK MERDEKA" text="0 KALI" label="LOLOS PIALA DUNIA" />
    <Chip t={t} a={17.16} b={17.97} text="KENAPA?" tone="red" />
    {/* S3 1958 */}
    <Big t={t} a={18.26} b={22.5} kicker="KUALIFIKASI" text="1958" label="PELUANG PERTAMA" />
    <Stamp t={t} a={23.4} b={25.9} text="MENOLAK BERTANDING" sub="VS ISRAEL" y={270} size={96} />
    <Chip t={t} a={25.97} b={26.7} text="ALASAN POLITIK" />
    <Big t={t} a={26.78} b={28.4} text="TIKET LEPAS" label="TANPA SATU TENDANGAN" size={130} color={C.goldHi} />
    {/* S4 luka */}
    <Chip t={t} a={29.1} b={30.9} text="LUKA BUATAN SENDIRI" tone="red" />
    <Big t={t} a={31.07} b={34.8} text="2012" label="LIGA TERBELAH DUA" />
    <Split t={t} />
    <Big t={t} a={34.88} b={36.5} text="30 MEI 2015" size={150} />
    <Stamp t={t} a={36.6} b={40.5} text="DIBEKUKAN" sub="FIFA · CAMPUR TANGAN PEMERINTAH" />
    <Chip t={t} a={40.6} b={43.6} text="TERHENTI · TAK BISA LANJUT" />
    <Big t={t} a={43.65} b={44.82} text="2018" label="KUALIFIKASI PIALA DUNIA" />
    {/* S5 angin */}
    <Chip t={t} a={45.15} b={46.7} text="ANGIN BERBALIK" tone="gold" />
    <Big t={t} a={46.78} b={50.4} text="2024" label="PUTARAN 3 · PERTAMA KALI" />
    <Score t={t} a={50.55} b={53.1} l="INDONESIA" r="ARAB SAUDI" sl={2} sr={0} kicker="19 NOV 2024" led win_="l" />
    <Score t={t} a={53.2} b={55.3} l="INDONESIA" r="CINA" sl={1} sr={0} kicker="5 JUNI 2025" led win_="l" />
    <Big t={t} a={55.3} b={56.84} text="PUTARAN 4" size={150} color={C.goldHi} />
    {/* S6 round 4 */}
    <Big t={t} a={56.84} b={59.2} kicker="PUTARAN 4" text="OKTOBER 2025" size={130} />
    <Score t={t} a={59.25} b={62.6} l="INDONESIA" r="ARAB SAUDI" sl={2} sr={3} kicker="8 OKT 2025" led win_="r" />
    <Score t={t} a={62.67} b={65.2} l="IRAK" r="INDONESIA" sl={1} sr={0} kicker="11 OKT 2025" led win_="l" />
    <Big t={t} a={65.32} b={67.2} text="0 POIN" color={C.red} />
    <Chip t={t} a={67.31} b={67.98} text="LANGKAH TERAKHIR" />
    {/* S7 pola */}
    <Chip t={t} a={68.45} b={70.9} text="BUKAN SATU PELATIH" />
    <Big t={t} a={70.98} b={73.8} text="HAMPIR 7 DEKADE" size={120} color={C.goldHi} />
    <Chip t={t} a={73.86} b={78.4} text="POLANYA SAMA" tone="red" />
    <Chip t={t} a={78.59} b={80.1} text="PELATIH DATANG & PERGI" />
    <Plate t={t} a={80.16} b={83.5} kicker="PELATIH · DILEPAS 16 OKT 2025" name="PATRICK KLUIVERT" />
    {/* S8 pintu */}
    <Chip t={t} a={84.4} b={87.8} text="DI DEPAN PINTU" tone="gold" />
    <Plate t={t} a={87.91} b={92.0} kicker="JANUARI 2026 · PELATIH BARU" name="JOHN HERDMAN" />
    <Big t={t} a={92.13} b={95.2} text="DOBRAK ATAU KETUK?" size={100} color={C.goldHi} />
    <Big t={t} a={95.26} b={97.9} text="4 TAHUN LAGI?" label="ATAU KETUK LAGI" size={130} />
  </>
);
