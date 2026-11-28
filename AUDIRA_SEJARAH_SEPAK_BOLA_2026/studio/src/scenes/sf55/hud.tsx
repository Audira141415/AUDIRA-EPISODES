// EP55 HUD: kinetic Y2KCHROME callouts for every number, year and name. All timings in VO seconds (timeline words).
import React from "react";
import { C, clamp, outBack, win } from "./lib.tsx";
import { F_CAPTION, F_LABEL, F_STAMP } from "./fonts.ts";
import { YEARS_AT } from "./world.tsx";

const CHROME_TXT: React.CSSProperties = {
  backgroundImage: "linear-gradient(180deg,#FFFFFF 0%,#DDE9FF 38%,#7F9BD8 52%,#FFFFFF 64%,#BFD4FF 100%)",
  WebkitBackgroundClip: "text",
  backgroundClip: "text",
  color: "transparent",
  filter: `drop-shadow(0 6px 0 ${C.navyDeep}) drop-shadow(0 0 26px rgba(6,15,51,0.75))`,
};

const pop = (t: number, a: number) => outBack(clamp((t - a) / 0.38));

type BigP = { t: number; a: number; b: number; text: string; kicker?: string; label?: string; y: number; size?: number; side?: "l" | "r"; color?: string };
/** Big chrome stat: kicker above, Anton numeral, label chip below. */
const Big: React.FC<BigP> = ({ t, a, b, text, kicker, label, y, size = 230, side, color }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = pop(t, a);
  const left = side === "l" ? 40 : side === "r" ? 540 : 60;
  const right = side === "l" ? 540 : side === "r" ? 40 : 60;
  return (
    <div style={{ position: "absolute", left, right, top: y, textAlign: "center", opacity: o, transform: `translateY(${(1 - k) * 60}px) scale(${0.7 + 0.3 * k})`, transformOrigin: "50% 0" }}>
      {kicker && <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 8, color: C.cyan, textShadow: `0 3px 0 ${C.navyDeep}, 0 0 16px rgba(6,15,51,0.9)` }}>{kicker}</div>}
      <div style={{ fontFamily: F_STAMP, fontSize: size, lineHeight: 1.0, ...(color ? { color, textShadow: `0 6px 0 ${C.navyDeep}, 0 0 26px rgba(6,15,51,0.75)` } : CHROME_TXT) }}>{text}</div>
      {label && (
        <div style={{ display: "inline-block", marginTop: 10, fontFamily: F_LABEL, fontWeight: 800, fontSize: 42, letterSpacing: 4, color: C.navyDeep, background: C.lime, padding: "4px 22px 2px", borderRadius: 10, boxShadow: `0 6px 0 ${C.navyDeep}` }}>{label}</div>
      )}
    </div>
  );
};

type ChipP = { t: number; a: number; b: number; text: string; y: number; tone?: "glass" | "red" | "cyan" };
/** Glass chip line, slides in from the left. */
const Chip: React.FC<ChipP> = ({ t, a, b, text, y, tone = "glass" }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.3);
  const bg = tone === "red" ? C.red : tone === "cyan" ? C.cyan : "rgba(10,26,78,0.72)";
  const fg = tone === "cyan" ? C.navyDeep : "#FFFFFF";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateX(${(1 - k) * -80}px)` }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 50, letterSpacing: 3, color: fg, background: bg, border: "3px solid rgba(255,255,255,0.75)", borderRadius: 40, padding: "8px 34px 4px", boxShadow: `0 8px 0 ${C.navyDeep}, 0 0 30px rgba(106,245,255,0.35)`, whiteSpace: "nowrap" }}>{text}</div>
    </div>
  );
};

/** Name plate (text only, no faces, no logos). */
const Plate: React.FC<{ t: number; a: number; b: number; kicker: string; name: string; y: number }> = ({ t, a, b, kicker, name, y }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.35);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, opacity: o, transform: `scaleX(${0.6 + 0.4 * k})` }}>
      <div style={{ background: "linear-gradient(90deg,rgba(255,255,255,0.92),rgba(220,232,255,0.88))", borderRadius: 22, border: `4px solid ${C.navy}`, boxShadow: `0 10px 0 ${C.navyDeep}`, padding: "12px 30px 10px", textAlign: "center" }}>
        <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 36, letterSpacing: 6, color: C.accent }}>{kicker}</div>
        <div style={{ fontFamily: F_STAMP, fontSize: 84, lineHeight: 1.05, color: C.ink }}>{name}</div>
      </div>
    </div>
  );
};

/** 18 race dots, 13 filled during 51.8..52.6. */
const Dots: React.FC<{ t: number; a: number; b: number; y: number }> = ({ t, a, b, y }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 150, right: 150, top: y, display: "flex", flexWrap: "wrap", justifyContent: "center", gap: 14, opacity: o }}>
      {Array.from({ length: 18 }, (_, i) => {
        const on = i < 13 && t >= 51.8 + i * 0.06;
        return <div key={i} style={{ width: 62, height: 62, borderRadius: 31, background: on ? C.lime : "rgba(10,26,78,0.55)", border: "4px solid #FFFFFF", boxShadow: `0 5px 0 ${C.navyDeep}`, transform: `scale(${on ? 1.08 : 1})` }} />;
      })}
    </div>
  );
};

/** 2000..2004 title row, each year lights at YEARS_AT. */
const YearRow: React.FC<{ t: number; a: number; b: number; y: number }> = ({ t, a, b, y }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: y, display: "flex", justifyContent: "center", gap: 12, opacity: o }}>
      {[2000, 2001, 2002, 2003, 2004].map((yr, i) => {
        const k = pop(t, YEARS_AT[i]);
        const on = t >= YEARS_AT[i];
        return (
          <div key={yr} style={{ width: 190, textAlign: "center", transform: `translateY(${(1 - k) * 40}px)`, opacity: on ? 1 : 0.35 }}>
            <div style={{ fontFamily: F_STAMP, fontSize: 92, lineHeight: 1, ...(on ? CHROME_TXT : { color: "#9FB3E8" }) }}>{yr}</div>
            <div style={{ marginTop: 6, fontFamily: F_LABEL, fontWeight: 800, fontSize: 34, color: C.navyDeep, background: on ? C.lime : "rgba(255,255,255,0.4)", borderRadius: 8 }}>GELAR {i + 3}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Source tag at the top-left under the safe zone (fact attribution). */
const Cite: React.FC<{ t: number; a: number; b: number; text: string }> = ({ t, a, b, text }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 40, top: 1440, fontFamily: F_CAPTION, fontWeight: 700, fontSize: 28, color: "rgba(255,255,255,0.85)", opacity: o, textShadow: `0 2px 8px ${C.navyDeep}` }}>{text}</div>;
};

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* HOOK */}
    <Big t={t} a={0.43} b={5.4} text="7" kicker="GELAR DUNIA" y={290} side="l" />
    <Big t={t} a={2.06} b={5.4} text="91" kicker="KEMENANGAN" y={290} side="r" />
    <Plate t={t} a={5.63} b={10.0} kicker="PEMEGANG REKOR" name="MICHAEL SCHUMACHER" y={300} />
    <Chip t={t} a={8.3} b={10.0} text="BERTAHAN LEBIH DARI 14 TAHUN" y={500} />
    <Big t={t} a={10.03} b={11.7} text="SIAPA?" y={300} size={200} color={C.lime} />
    {/* DEBUT */}
    <Plate t={t} a={11.93} b={15.3} kicker="PEMBALAP JERMAN" name="MICHAEL SCHUMACHER" y={300} />
    <Big t={t} a={15.4} b={21.7} text="1991" kicker="DEBUT F1" y={280} size={200} />
    <Chip t={t} a={17.11} b={21.7} text="JORDAN · GP BELGIA" y={620} />
    <Chip t={t} a={18.94} b={21.7} text="CUMA 1 BALAPAN" y={710} tone="cyan" />
    <Chip t={t} a={20.26} b={21.7} text="BENETTON MEREKRUT" y={800} />
    {/* BENETTON */}
    <Chip t={t} a={22.16} b={23.7} text="BERSAMA BENETTON" y={300} />
    <Big t={t} a={23.83} b={30.7} text="1994" y={290} size={170} side="l" label="GELAR 1" />
    <Big t={t} a={25.46} b={30.7} text="1995" y={290} size={170} side="r" label="GELAR 2" />
    <Chip t={t} a={27.0} b={30.7} text="JUARA DUNIA ×2" y={570} tone="cyan" />
    <Chip t={t} a={28.07} b={30.7} text="DIKUNCI DI BALAPAN TERAKHIR" y={660} />
    <Plate t={t} a={30.89} b={33.5} kicker="TABRAKAN DENGAN" name="DAMON HILL" y={300} />
    {/* FERRARI */}
    <Big t={t} a={34.73} b={38.4} text="FERRARI" kicker="PINDAH KE" y={280} size={180} color={C.red} />
    <Chip t={t} a={35.87} b={38.4} text="TIM BESAR · SEDANG KESULITAN" y={560} />
    <Big t={t} a={38.6} b={43.1} text="2000" kicker="GELAR PEMBALAP PERTAMA FERRARI" y={280} size={200} />
    <Chip t={t} a={41.52} b={43.1} text="DALAM 21 TAHUN" y={620} tone="cyan" />
    {/* BERUNTUN */}
    <YearRow t={t} a={43.4} b={47.85} y={300} />
    <Chip t={t} a={45.42} b={47.85} text="TANPA PUTUS · 5 BERUNTUN" y={520} tone="cyan" />
    {/* PUNCAK */}
    <Big t={t} a={48.43} b={51.6} text="2004" kicker="MUSIM PUNCAK" y={280} size={210} />
    <Big t={t} a={51.8} b={55.9} text="13 / 18" kicker="MENANG DARI" y={260} size={170} />
    <Dots t={t} a={51.8} b={55.9} y={520} />
    <Chip t={t} a={53.54} b={55.9} text="REKOR SEMUSIM SAAT ITU" y={720} tone="cyan" />
    <Big t={t} a={56.15} b={59.1} text="GELAR KE-7" y={280} size={170} />
    <Chip t={t} a={56.83} b={59.1} text="SPA, BELGIA · 29 AGUSTUS 2004" y={500} />
    {/* ANGKA */}
    <Big t={t} a={59.93} b={66.9} text="91" kicker="KEMENANGAN KE-" label="YANG TERAKHIR" y={270} size={220} />
    <Chip t={t} a={62.62} b={66.9} text="SHANGHAI · 1 OKTOBER 2006" y={630} />
    <Chip t={t} a={66.32} b={70.7} text="REKOR AKHIR KARIER" y={300} tone="cyan" />
    <Big t={t} a={67.18} b={70.7} text="68" kicker="POLE POSITION" y={390} size={190} side="l" />
    <Big t={t} a={69.2} b={70.7} text="155" kicker="PODIUM" y={390} size={190} side="r" />
    {/* HAMILTON */}
    <Chip t={t} a={70.99} b={74.8} text="REKOR 91 MENANG" y={300} tone="cyan" />
    <Chip t={t} a={73.03} b={74.8} text="OKTOBER 2020" y={390} />
    <Plate t={t} a={74.92} b={78.3} kicker="PENANTANG" name="LEWIS HAMILTON" y={290} />
    <Big t={t} a={75.95} b={78.3} text="91" kicker="MENYAMAI" y={500} size={150} />
    <Chip t={t} a={76.84} b={78.3} text="NÜRBURGRING, JERMAN · 11 OKT 2020" y={760} />
    <Plate t={t} a={78.45} b={83.6} kicker="PUTRA SCHUMACHER" name="MICK SCHUMACHER" y={290} />
    <Chip t={t} a={80.23} b={83.6} text="MENYERAHKAN HELM AYAHNYA" y={500} tone="cyan" />
    <Big t={t} a={83.79} b={86.6} text="92" kicker="KEMENANGAN" y={270} size={200} />
    <Chip t={t} a={84.84} b={86.6} text="GP PORTUGAL · 25 OKT 2020" y={560} />
    <Chip t={t} a={85.38} b={86.6} text="REKOR PECAH" y={650} tone="red" />
    {/* PAYOFF */}
    <Big t={t} a={87.14} b={89.2} text="15 NOV 2020" y={290} size={150} />
    <Plate t={t} a={89.36} b={91.4} kicker="JUARA DUNIA" name="LEWIS HAMILTON" y={290} />
    <Chip t={t} a={90.19} b={91.4} text="GP TURKI · 15 NOV 2020" y={500} />
    <Big t={t} a={91.51} b={95.4} text="7 = 7" kicker="GELAR DUNIA" label="SCHUMACHER · HAMILTON" y={270} size={200} />
    <Chip t={t} a={92.3} b={95.4} text="16 TAHUN SETELAH SCHUMACHER" y={620} tone="cyan" />
    <Chip t={t} a={95.59} b={97.3} text="PER NOVEMBER 2026" y={300} />
    <Big t={t} a={97.48} b={101.0} text="7 GELAR" kicker="REKOR BERSAMA" label="BERDUA" y={280} size={190} />
    {/* OUTRO line before the Root outro card */}
    <Big t={t} a={101.2} b={103.68} text="AUDIRA" kicker="IKUTI" label="REKOR OLAHRAGA BERIKUTNYA" y={290} size={190} />
    <Cite t={t} a={56.0} b={70.7} text="Sumber: Formula 1 / FIA, catatan statistik resmi" />
  </>
);
