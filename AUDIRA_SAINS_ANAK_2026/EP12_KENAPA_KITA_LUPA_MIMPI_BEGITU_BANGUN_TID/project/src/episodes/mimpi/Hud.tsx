// EP12 Kenapa Kita Lupa Mimpi — FELTCRAFT kinetic callouts: cream felt patches with a dashed stitch border,
// keyed to VO word times (public/audio/vo-words.json). Counters land >= 0.3 s before the spoken number.
// Cards live between y 236 and ~500 (1080x1920 space), above Kopi's head.
import React from "react";
import { AbsoluteFill } from "remotion";
import { useFormat } from "../../core/film/format.ts";
import { FONT } from "../../core/type/fonts.ts";
import { ramp } from "./timeline.ts";

const CARD = "#FFF7E8";
const INK = "#4A2E1E";
const RED = "#D8433A";
const TEAL = "#3E9C95";
const GOLD = "#C98A12";
const LAV = "#6B5FB8";

type CardProps = {
  t: number;
  at: number;
  until: number;
  y: number;
  x?: number;
  size?: number;
  color?: string;
  pill?: boolean;
  children: React.ReactNode;
};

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
          maxWidth: 880 * s,
          padding: `${16 * s}px ${34 * s}px`,
          borderRadius: (pill ? 60 : 26) * s,
          border: `${4 * s}px dashed ${pill ? "rgba(255,247,232,0.75)" : "rgba(74,46,30,0.45)"}`,
          outline: `${8 * s}px solid ${pill ? color : CARD}`,
          boxShadow: `0 ${10 * s}px ${24 * s}px rgba(40,24,14,0.35)`,
          display: "flex",
          alignItems: "center",
          gap: 14 * s,
          whiteSpace: "nowrap",
        }}
      >
        {children}
      </div>
    </div>
  );
};

const Icon: React.FC<{ kind: "clock" | "moon" | "ear"; color: string; size: number }> = ({ kind, color, size }) => (
  <svg width={size} height={size} viewBox="0 0 48 48" style={{ flexShrink: 0 }}>
    {kind === "clock" && (
      <g fill="none" stroke={color} strokeWidth={5} strokeLinecap="round">
        <circle cx={24} cy={24} r={18} />
        <path d="M24 13 V24 L32 29" />
      </g>
    )}
    {kind === "moon" && <path d="M30 6 A18 18 0 1 0 42 32 A14 14 0 1 1 30 6 Z" fill={color} />}
    {kind === "ear" && (
      <g fill="none" stroke={color} strokeWidth={5} strokeLinecap="round">
        <path d="M14 20 A11 11 0 1 1 34 26 C30 31 28 33 28 38 A6 6 0 0 1 17 39" />
        <path d="M21 21 A4 4 0 1 1 28 23" />
      </g>
    )}
  </svg>
);

const count = (t: number, from: number, to: number, a: number, b: number) => Math.round(from + (to - from) * ramp(t, a, b));

export const Hud: React.FC<{ t: number }> = ({ t }) => {
  const s = useFormat().scale;
  const ic = 58 * s;
  return (
    <AbsoluteFill style={{ pointerEvents: "none" }}>
      {/* soft felt vignette: darkens the frame edges so the centre subject separates */}
      <AbsoluteFill style={{ background: "radial-gradient(ellipse 62% 42% at 50% 47%, rgba(0,0,0,0) 50%, rgba(28,16,36,0.6) 100%)" }} />
      {/* hook */}
      <Card t={t} at={0.15} until={4.1} y={300} size={66}>KE MANA MIMPIMU?</Card>
      <Card t={t} at={4.2} until={6.6} y={310} size={92} color={RED} pill>HILANG!</Card>

      {/* brain */}
      <Card t={t} at={7.4} until={9.3} y={300} size={62}>TIDAK DIHAPUS</Card>
      <Card t={t} at={9.4} until={12.9} y={300} size={58} color={RED}>TIDAK SEMPAT DISIMPAN</Card>
      <Card t={t} at={13.1} until={17.4} y={300} size={84} color={TEAL}>
        <Icon kind="clock" color={TEAL} size={ic * 1.2} />±{count(t, 0, 2, 13.1, 14.0)} MENIT
      </Card>

      {/* many */}
      <Card t={t} at={18.8} until={22.7} y={300} size={62} color={LAV}>MIMPI LEBIH BANYAK</Card>
      <Card t={t} at={22.9} until={25.2} y={300} x={-190} size={64} color={TEAL} pill>
        <Icon kind="moon" color={CARD} size={ic} />REM
      </Card>
      <Card t={t} at={24.5} until={25.2} y={300} x={190} size={64} color={GOLD} pill>NREM</Card>

      {/* inertia */}
      <Card t={t} at={29.6} until={34.4} y={290} size={70} color={TEAL}>SLEEP INERTIA</Card>
      <Card t={t} at={29.75} until={34.4} y={430} size={46} color={INK} pill>otak masih mengantuk</Card>

      {/* twins */}
      <Card t={t} at={37.3} until={40.8} y={300} size={80} color={RED}>
        {count(t, 0, 18, 37.3, 38.3)} vs {count(t, 0, 18, 37.3, 38.3)}
      </Card>
      <Card t={t} at={41.0} until={42.6} y={300} size={60} color={TEAL}>
        <Icon kind="ear" color={TEAL} size={ic} />LEBIH PEKA SUARA
      </Card>
      <Card t={t} at={42.7} until={44.4} y={300} size={60} color={GOLD}>BANGUN LEBIH LAMA</Card>

      {/* mouse */}
      <Card t={t} at={46.3} until={49.9} y={300} size={88} color={TEAL}>{count(t, 1990, 2019, 46.3, 47.2)}</Card>
      <Card t={t} at={50.3} until={56.0} y={300} size={56}>TIKUS · HIPOTALAMUS</Card>
      <Card t={t} at={56.2} until={57.4} y={300} size={50} color={RED}>BELUM TERBUKTI PADA MANUSIA</Card>

      {/* hoop */}
      <Card t={t} at={57.7} until={60.8} y={300} size={88} color={GOLD}>{count(t, 1950, 1983, 57.7, 58.5)}</Card>
      <Card t={t} at={60.9} until={62.3} y={300} size={58}>CRICK &amp; MITCHISON</Card>
      <Card t={t} at={62.4} until={65.2} y={300} size={72} color={RED} pill>DUGAAN</Card>

      {/* book */}
      <Card t={t} at={68.7} until={73.0} y={290} x={-270} size={50} color={TEAL} pill>1 DIAM</Card>
      <Card t={t} at={69.6} until={73.0} y={290} size={50} color={LAV} pill>2 PEJAM</Card>
      <Card t={t} at={71.2} until={73.0} y={290} x={270} size={50} color={RED} pill>3 TULIS</Card>

      {/* outro */}
      <Card t={t} at={73.4} until={78.6} y={300} size={56} color={TEAL}>CERITAKAN DI KOMENTAR</Card>
    </AbsoluteFill>
  );
};
