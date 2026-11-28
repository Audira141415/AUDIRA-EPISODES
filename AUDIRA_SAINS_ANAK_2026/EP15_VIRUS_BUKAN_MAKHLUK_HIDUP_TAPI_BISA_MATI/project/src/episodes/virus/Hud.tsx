// EP15 Virus — kinetic callout cards keyed to VO word times (public/audio/vo-words.json, see draft/SESSION_B_PLAN.md).
// Every count-up lands >= 0.3 s before its spoken word.
import React from "react";
import { AbsoluteFill } from "remotion";
import { SafeLabel } from "../../core/hud/SafeLabel.tsx";
import { useFormat } from "../../core/film/format.ts";
import { FONT } from "../../core/type/fonts.ts";
import { NANO_PALETTE as P } from "../../kits/nanoforge/lib/palette";
import { ramp } from "./timeline.ts";

const ACC = P.adenineGold;
const COOL = P.thymineCyan;
const RED = "#FF4D5E";
const MAG = "#FF3EC8";

type CardProps = {
  t: number;
  at: number;
  until: number;
  x?: number;
  y: number;
  size?: number;
  color?: string;
  align?: "left" | "center" | "right";
  maxWidth?: number;
  shake?: number;
  blink?: boolean;
  children: React.ReactNode;
};

/** Pops in (overshoot) at `at`, fades out before `until`. at < 0 = already visible at frame 0. */
const Card: React.FC<CardProps> = ({ t, at, until, x = 540, y, size = 56, color = "#FFFFFF", align = "center", maxWidth, shake = 0, blink = false, children }) => {
  if (t < at || t > until) return null;
  const k = at < 0 ? 1 : ramp(t, at, at + 0.16);
  const out = 1 - ramp(t, until - 0.15, until);
  const s = 0.82 + 0.18 * k + Math.sin(k * Math.PI) * 0.08;
  const dx = shake * Math.sin(t * 90) * 10;
  const bl = blink ? 0.75 + 0.25 * Math.sign(Math.sin(t * 12)) : 1;
  return (
    <SafeLabel
      x={x + dx}
      y={y + (1 - k) * 24}
      size={size}
      color={color}
      align={align}
      weight={800}
      opacity={k * out * bl}
      maxWidth={maxWidth}
      style={{ transform: `scale(${s})`, transformOrigin: align === "left" ? "left center" : align === "right" ? "right center" : "center" }}
    >
      {children}
    </SafeLabel>
  );
};

/** Life-sign checklist: MAKAN / BERNAPAS / ENERGI, each crossed out red on its spoken word. */
const LifeSigns: React.FC<{ t: number; until: number }> = ({ t, until }) => {
  const s = useFormat().scale;
  const items: [string, number][] = [["MAKAN", 20.4], ["BERNAPAS", 21.1], ["ENERGI", 22.9]];
  if (t < items[0][1] || t > until) return null;
  const out = 1 - ramp(t, until - 0.25, until);
  return (
    <div style={{ position: "absolute", left: 90 * s, right: 90 * s, top: 420 * s, display: "flex", justifyContent: "center", gap: 22 * s, opacity: out }}>
      {items.map(([label, at]) => {
        const k = ramp(t, at, at + 0.25);
        if (k <= 0) return <div key={label} style={{ width: 270 * s }} />;
        const x = ramp(t, at + 0.15, at + 0.4);
        return (
          <div key={label} style={{ width: 270 * s, padding: `${16 * s}px 0`, background: "rgba(6,10,24,0.92)", borderRadius: 20 * s, border: `${3 * s}px solid ${x > 0.5 ? RED : COOL}`, opacity: k, transform: `scale(${0.85 + 0.15 * k})`, textAlign: "center" }}>
            <svg width={70 * s} height={70 * s} viewBox="0 0 70 70">
              <circle cx={35} cy={35} r={30} fill="none" stroke={COOL} strokeWidth={5} />
              <path d={`M 18 18 L ${18 + 34 * x} ${18 + 34 * x} M 52 18 L ${52 - 34 * x} ${18 + 34 * x}`} stroke={RED} strokeWidth={8} strokeLinecap="round" />
            </svg>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40 * s, color: "#FFFFFF", marginTop: 6 * s }}>{label}</div>
          </div>
        );
      })}
    </div>
  );
};

/** Stacked cause chain LANGKAH 1–4 (left column). */
const Steps: React.FC<{ t: number; until: number }> = ({ t, until }) => {
  const s = useFormat().scale;
  const steps: [string, number][] = [["MENEMPEL", 28.08], ["MENYUNTIK RESEP", 29.15], ["MENYALIN", 31.3], ["SEL PECAH", 33.99]];
  if (t < steps[0][1] || t > until) return null;
  const out = 1 - ramp(t, until - 0.25, until);
  return (
    <div style={{ position: "absolute", left: 70 * s, top: 250 * s, display: "flex", flexDirection: "column", gap: 12 * s, opacity: out }}>
      {steps.map(([label, at], i) => {
        const k = ramp(t, at, at + 0.25);
        if (k <= 0) return null;
        const cur = t >= at && (i === steps.length - 1 || t < steps[i + 1][1]);
        return (
          <div key={label} style={{ display: "flex", alignItems: "center", gap: 14 * s, padding: `${10 * s}px ${20 * s}px`, background: "rgba(6,10,24,0.92)", borderRadius: 16 * s, border: `${3 * s}px solid ${cur ? ACC : "rgba(255,255,255,0.25)"}`, opacity: k, transform: `translateX(${(1 - k) * -40 * s}px)` }}>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 40 * s, color: "#02050f", background: cur ? ACC : COOL, borderRadius: 10 * s, padding: `${2 * s}px ${12 * s}px` }}>{i + 1}</div>
            <div style={{ fontFamily: FONT, fontWeight: 900, fontSize: 44 * s, color: cur ? "#FFFFFF" : "#cbd5e1" }}>{label}</div>
          </div>
        );
      })}
    </div>
  );
};

const thousands = (v: number) => Math.round(v).toString().replace(/\B(?=(\d{3})+(?!\d))/g, ".");

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const copies = 1000 * ramp(t, 31.3, 31.7);
  const dead = 50 * ramp(t, 66.3, 67.3);
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* hook */}
      <Card t={t} at={-1} until={2.3} y={290} size={96} color={COOL}>TIDAK HIDUP…</Card>
      <Card t={t} at={2.3} until={5.0} y={290} size={96} color={RED} shake={ramp(t, 2.3, 2.5) * (1 - ramp(t, 2.6, 2.8))}>TAPI BISA MATI?</Card>
      <Card t={t} at={3.9} until={5.0} y={430} size={56} color={ACC}>KOK BISA?</Card>
      {/* soap */}
      <Card t={t} at={6.2} until={8.6} y={280} size={64} color={ACC}>TIDAK BENAR-BENAR MATI</Card>
      <Card t={t} at={8.75} until={10.4} y={280} size={80} color={ACC}>SELAPUT LEMAK</Card>
      <Card t={t} at={10.5} until={12.4} y={280} size={80} color={MAG}>ISI TUMPAH</Card>
      <Card t={t} at={12.5} until={14.5} y={280} size={68} color={RED}>TIDAK MENULAR LAGI</Card>
      <Card t={t} at={14.6} until={17.7} y={270} size={120} color={COOL}>INAKTIF</Card>
      <Card t={t} at={15.5} until={17.7} y={420} size={46}>AUDIRA SAINS · PARADOKS</Card>
      {/* inert */}
      <Card t={t} at={18.2} until={24.1} y={270} size={90} color={ACC}>TIDAK HIDUP?</Card>
      <LifeSigns t={t} until={24.1} />
      <Card t={t} at={24.3} until={27.0} y={280} size={76} color="#cbd5e1">DIAM SEPERTI DEBU</Card>
      {/* hijack */}
      <Steps t={t} until={35.6} />
      <Card t={t} at={31.3} until={34.0} x={760} y={640} size={84} color={ACC}>{`${thousands(copies)}+`}</Card>
      <Card t={t} at={31.4} until={34.0} x={760} y={760} size={40}>salinan baru</Card>
      {/* lab */}
      <Card t={t} at={36.1} until={38.0} y={280} size={64} color={COOL}>SEJAK DULU…</Card>
      <Card t={t} at={38.2} until={42.6} y={260} size={110} color={ACC}>1892</Card>
      <Card t={t} at={40.2} until={42.6} y={400} size={50}>IVANOVSKY · daun tembakau</Card>
      <Card t={t} at={42.8} until={44.7} y={270} size={58} color={COOL}>SARINGAN PENAHAN BAKTERI</Card>
      <Card t={t} at={44.75} until={46.0} y={270} size={96} color={RED}>TETAP MENULAR</Card>
      <Card t={t} at={46.0} until={48.6} y={260} size={110} color={ACC}>1935</Card>
      <Card t={t} at={47.5} until={48.6} y={400} size={50}>STANLEY</Card>
      <Card t={t} at={48.8} until={50.3} y={270} size={64} color={COOL}>KRISTAL · SEPERTI GARAM</Card>
      <Card t={t} at={50.4} until={52.4} y={270} size={64} color={RED}>KRISTAL MASIH MENULAR</Card>
      {/* giant */}
      <Card t={t} at={53.2} until={55.35} y={270} size={92} color={ACC}>VIRUS RAKSASA</Card>
      <Card t={t} at={54.5} until={55.3} y={400} size={46}>ditemukan di dalam amuba</Card>
      <Card t={t} at={55.45} until={57.6} y={260} size={66} color={ACC}>PITHOVIRUS</Card>
      <Card t={t} at={56.3} until={57.6} y={380} size={96} color={COOL}>1,5 µm</Card>
      <Card t={t} at={57.7} until={59.6} y={270} size={84} color={ACC}>≈ BAKTERI</Card>
      <Card t={t} at={61.3} until={63.1} y={260} size={120} color={ACC} blink>HIDUP?</Card>
      <Card t={t} at={62.0} until={63.1} y={410} size={52} color={COOL}>…HANYA DI DALAM SEL</Card>
      {/* history */}
      <Card t={t} at={64.3} until={65.3} y={270} size={64} color={COOL}>MENGUBAH SEJARAH</Card>
      <Card t={t} at={65.4} until={70.5} y={260} size={100} color={RED}>1918 · FLU</Card>
      <Card t={t} at={66.3} until={70.5} y={390} size={84} color="#FFFFFF">{`±${Math.round(dead)} JUTA JIWA`}</Card>
      <Card t={t} at={70.7} until={72.1} y={270} size={100} color={COOL}>VAKSIN</Card>
      <Card t={t} at={72.3} until={75.6} y={260} size={110} color={ACC}>1980</Card>
      <Card t={t} at={74.3} until={75.6} y={400} size={60} color={COOL}>WHO: CACAR HILANG</Card>
      {/* outro */}
      <Card t={t} at={76.1} until={79.3} y={260} size={90} color={ACC}>KECIL</Card>
      <Card t={t} at={76.8} until={79.3} y={380} size={70} color="#cbd5e1">TIDAK HIDUP</Card>
      <Card t={t} at={78.0} until={79.3} y={490} size={90} color={RED}>TAPI KUAT</Card>
      <Card t={t} at={79.4} until={82.5} y={280} size={58} color={COOL}>SENJATA PALING SEDERHANA</Card>
      <Card t={t} at={82.6} until={83.6} y={280} size={140} color={ACC}>SABUN</Card>
    </AbsoluteFill>
  );
};
