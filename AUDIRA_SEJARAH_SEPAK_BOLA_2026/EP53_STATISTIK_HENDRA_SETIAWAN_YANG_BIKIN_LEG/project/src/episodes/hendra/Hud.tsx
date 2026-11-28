// EP53 Statistik Hendra Setiawan — FELTCRAFT kinetic callouts: cream felt patches with a dashed stitch border,
// keyed to VO word times (public/audio/vo-words.json). Counters land <= 1.5 s before the spoken number.
// Cards live between y 236 and ~520 (1080x1920 space), above the diorama subject.
import React from "react";
import { AbsoluteFill } from "remotion";
import { useFormat } from "../../core/film/format.ts";
import { FONT } from "../../core/type/fonts.ts";
import { lerp, ramp } from "./timeline.ts";

const CARD = "#FFF7E8";
const INK = "#4A2E1E";
const RED = "#D8433A";
const TEAL = "#2F7F79";
const GOLD = "#C98A12";

type CardProps = { t: number; at: number; until: number; y: number; x?: number; size?: number; color?: string; pill?: boolean; children: React.ReactNode };

/** Felt patch: pops in with a small overshoot and tilt, fades before `until`. x shifts the centre (px). */
const Card: React.FC<CardProps> = ({ t, at, until, y, x = 0, size = 64, color = INK, pill = false, children }) => {
  const s = useFormat().scale;
  if (t < at || t > until) return null;
  const k = ramp(t, at, at + 0.3);
  const out = 1 - ramp(t, until - 0.25, until);
  const sc = 0.8 + 0.2 * k + Math.sin(k * Math.PI) * 0.08;
  const tilt = (1 - k) * -6 + (pill ? -3 : 0);
  return (
    <div style={{ position: "absolute", left: x * 2 * s, right: 0, top: (y + (1 - k) * 28) * s, display: "flex", justifyContent: "center", opacity: k * out }}>
      <div
        style={{
          transform: `translateY(-50%) scale(${sc}) rotate(${tilt}deg)`,
          background: pill ? color : CARD,
          color: pill ? CARD : color,
          fontFamily: FONT,
          fontWeight: 900,
          fontSize: size * s,
          lineHeight: 1.05,
          textAlign: "center",
          maxWidth: 900 * s,
          padding: `${16 * s}px ${34 * s}px`,
          borderRadius: (pill ? 60 : 26) * s,
          border: `${4 * s}px dashed ${pill ? "rgba(255,247,232,0.75)" : "rgba(74,46,30,0.45)"}`,
          outline: `${8 * s}px solid ${pill ? color : CARD}`,
          boxShadow: `0 ${10 * s}px ${24 * s}px rgba(40,24,14,0.35)`,
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
};

const n = (t: number, from: number, to: number, a: number, b: number) => Math.round(lerp(from, to, ramp(t, a, b)));
const Small: React.FC<{ children: React.ReactNode }> = ({ children }) => <span style={{ fontSize: "0.55em", marginLeft: "0.3em" }}>{children}</span>;

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <AbsoluteFill style={{ pointerEvents: "none" }}>
    {/* soft warm vignette */}
    <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 40% at 50% 47%, rgba(255,222,176,0.10) 0%, rgba(0,0,0,0) 55%, rgba(46,24,14,0.38) 85%, rgba(46,24,14,0.62) 110%)" }} />
    {/* c00 hook */}
    <Card t={t} at={0.9} until={4.9} y={300} size={72} color={RED}>JUARA DUNIA · 35 TAHUN</Card>
    <Card t={t} at={5.0} until={7.9} y={300} size={70} pill color={RED}>HENDRA SETIAWAN</Card>
    {/* c01 intro */}
    <Card t={t} at={9.3} until={12.9} y={300} size={66}>PEMALANG · 1984</Card>
    <Card t={t} at={13.1} until={15.0} y={300} size={70} color={RED}>20+ TAHUN KARIER</Card>
    <Card t={t} at={15.4} until={20.9} y={290} size={78} color={GOLD}>{n(t, 0, 631, 15.4, 16.4)}<Small>MENANG</Small></Card>
    <Card t={t} at={18.0} until={20.9} y={430} size={66} color={RED}>{n(t, 0, 240, 18.0, 18.9)}<Small>KALAH</Small></Card>
    {/* c02 kido */}
    <Card t={t} at={21.4} until={23.9} y={300} size={70} pill color={RED}>MARKIS KIDO</Card>
    <Card t={t} at={24.0} until={30.8} y={300} size={70} color={GOLD}>2007 · #1 DUNIA</Card>
    <Card t={t} at={31.0} until={33.6} y={300} size={64} color={RED}>BEIJING 2008 · EMAS</Card>
    <Card t={t} at={33.8} until={36.0} y={300} size={52}>vs CAI YUN / FU HAIFENG</Card>
    <Card t={t} at={36.2} until={37.4} y={300} size={68} pill color={RED}>17 AGUSTUS</Card>
    {/* c03 ahsan */}
    <Card t={t} at={39.9} until={42.5} y={300} size={66} pill color={TEAL}>MOHAMMAD AHSAN</Card>
    <Card t={t} at={42.6} until={44.1} y={300} size={70} color={GOLD}>#1 DUNIA · 2013</Card>
    <Card t={t} at={44.2} until={47.0} y={300} size={62} color={RED}>JUARA DUNIA 2013{t > 45.3 ? " & 2015" : ""}</Card>
    <Card t={t} at={47.1} until={49.4} y={300} size={58} color={GOLD}>ASIAN GAMES 2014 · EMAS</Card>
    {/* c04 daddies */}
    <Card t={t} at={49.6} until={52.0} y={300} size={60}>“SUDAH HABIS?”</Card>
    <Card t={t} at={52.1} until={54.3} y={300} size={74} color={GOLD}>2019 · {n(t, 0, 11, 52.3, 53.6)} FINAL</Card>
    <Card t={t} at={54.4} until={55.9} y={300} size={62} color={RED}>ALL ENGLAND 2019</Card>
    <Card t={t} at={56.0} until={57.2} y={300} size={62} color={TEAL}>JUARA DUNIA · BASEL</Card>
    <Card t={t} at={57.3} until={58.3} y={300} size={70} pill color={RED}>THE DADDIES</Card>
    {/* c05 thomas */}
    <Card t={t} at={58.6} until={63.3} y={300} size={62} color={RED}>2021 · PIALA THOMAS</Card>
    <Card t={t} at={63.4} until={65.4} y={300} size={72} color={GOLD}>{n(t, 0, 19, 63.4, 64.6)} TAHUN<Small>PENANTIAN</Small></Card>
    {/* c06 rare */}
    <Card t={t} at={65.6} until={72.0} y={280} size={50}>4 GELAR TERBESAR</Card>
    <Card t={t} at={66.6} until={67.7} y={400} size={62} color={GOLD}>OLIMPIADE</Card>
    <Card t={t} at={67.7} until={68.9} y={400} size={62} color={RED}>JUARA DUNIA</Card>
    <Card t={t} at={68.9} until={70.5} y={400} size={62} color={GOLD}>ASIAN GAMES</Card>
    <Card t={t} at={70.5} until={72.0} y={400} size={62} color={RED}>ALL ENGLAND</Card>
    <Card t={t} at={76.6} until={78.0} y={300} size={66} color={GOLD}>#1 DUNIA ×2</Card>
    <Card t={t} at={78.0} until={78.95} y={300} size={66} color={RED}>2 PASANGAN</Card>
    {/* c07 payoff */}
    <Card t={t} at={79.2} until={80.9} y={300} size={56} color={RED}>JANUARI 2025 · LAGA TERAKHIR</Card>
    <Card t={t} at={81.0} until={83.5} y={300} size={64} pill color={RED}>ISTORA SENAYAN</Card>
    <Card t={t} at={83.9} until={87.2} y={300} size={54} color={GOLD}>SEPT 2025 · JUARA DUNIA SENIOR</Card>
    <Card t={t} at={87.3} until={91.3} y={300} size={74} color={GOLD}>{n(t, 0, 2, 87.3, 87.6)} GELAR</Card>
    <Card t={t} at={91.4} until={93.9} y={300} size={58} pill color={RED}>IKUTI AUDIRA SPORT FACTS</Card>
  </AbsoluteFill>
);
