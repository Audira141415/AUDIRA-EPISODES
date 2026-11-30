// EP18 "Cara kerja antibiotik & kenapa bakteri bisa kebal" — BEDAH cutaway science sets, VO-locked (93.57 s) + 3 s outro.
import React from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { Subtitle } from "../../core/hud/Subtitle.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { useFormat } from "../../core/film/format.ts";
import { ShotCanvas } from "../../kits/bedah/ShotCanvas.tsx";
import { Frame, Pin } from "../../kits/bedah/Overlay.tsx";
import { project } from "../../kits/bedah/cam.ts";
import { F_CAPTION, fontsReady } from "../../kits/bedah/fonts.ts";
import words from "../../../public/audio/vo-words.json";
import { ANTI_SECONDS, OUTRO_SECONDS, SCENES as SPANS, clamp01, sceneAt } from "./timeline.ts";
import { LOOKS, PINS, SCENES, cameraAt } from "./scenes.tsx";
import { PaperSkin } from "./paper.tsx";

fontsReady();

// Subtitle display: brand word in caps.
const SUB_WORDS = (words as { text: string; start: number; end: number }[]).map((w) => ({
  ...w,
  text: w.text.replace(/^Audira/, "AUDIRA"),
}));

// BEDAH plate: dark glass, white type, amber accent (contrast > 12:1).
const PLATE = "rgba(12,18,26,0.88)";
const AMBER = "#FFB23E";
const WHITE = "#FFFFFF";
const TEAL = "#2BB5A8";

const out3 = (x: number) => 1 - Math.pow(1 - clamp01(x), 3);
const fade = (t: number, a: number, b: number) => clamp01((t - a) / 0.22) * (1 - clamp01((t - (b - 0.18)) / 0.18));

type Card = { from: number; to: number; title: string; big?: string; sub?: string; vs?: [string, string, string, string] };
// Every number, year and name the narrator says gets a card (timed to vo-words.json).
const CARDS: Card[] = [
  { from: -0.3, to: 2.6, title: "TAHUN", big: "2019", sub: "kuman kebal obat" },
  { from: 2.7, to: 5.0, title: "KORBAN JIWA", big: "1,27 JUTA" },
  { from: 5.1, to: 8.3, title: "OBAT ADA, KUMAN SELAMAT" },
  { from: 8.4, to: 10.9, title: "PERANG TAK TERLIHAT" },
  { from: 11.2, to: 14.4, title: "ANTIBIOTIK", sub: "obat khusus bakteri" },
  { from: 14.5, to: 17.6, title: "BUKAN UNTUK VIRUS", sub: "flu tidak sembuh karenanya" },
  { from: 17.7, to: 20.4, title: "BUNUH / HENTIKAN", sub: "bakteri berkembang" },
  { from: 20.5, to: 23.0, title: "TAHUN", big: "1928" },
  { from: 23.1, to: 24.7, title: "ALEXANDER FLEMING" },
  { from: 24.8, to: 27.8, title: "JAMUR PENICILLIUM" },
  { from: 27.9, to: 31.0, title: "PENISILIN", sub: "antibiotik pertama" },
  { from: 31.1, to: 34.2, title: "NOBEL 1945", big: "+17 TAHUN" },
  { from: 34.3, to: 35.6, title: "CARA KERJANYA" },
  { from: 35.7, to: 38.9, title: "DINDING SEL", sub: "disusun seperti bata" },
  { from: 39.1, to: 42.7, title: "PENISILIN MENGHALANGI" },
  { from: 42.8, to: 45.9, title: "DINDING BOLONG", sub: "bakteri rapuh & mati" },
  { from: 46.0, to: 48.3, title: "JUTAAN BAKTERI" },
  { from: 48.4, to: 51.8, title: "MUTASI", sub: "kebetulan tahan obat" },
  { from: 51.9, to: 53.4, title: "YANG LEMAH MATI" },
  { from: 55.3, to: 55.95, title: "SELEKSI ALAM" },
  { from: 55.97, to: 59.8, title: "TUKAR GEN KEBAL" },
  { from: 59.9, to: 62.7, title: "PLASMID", sub: "lingkaran DNA kecil" },
  { from: 62.8, to: 65.0, title: "ENZIM PEMOTONG OBAT" },
  { from: 68.3, to: 76.1, title: "DATA WHO 2023", big: "1 DARI 6", sub: "infeksi bakteri sudah kebal" },
  { from: 76.2, to: 78.2, title: "PEMAKAIAN SALAH", sub: "mempercepat kebal" },
  { from: 78.3, to: 81.4, title: "FLEMING", big: "1945", sub: "sudah memperingatkan" },
  { from: 83.7, to: 86.15, title: "YANG KEBAL: BAKTERINYA" },
  { from: 86.22, to: 88.4, title: "OBAT BARU MASIH SEDIKIT", vs: ["BANYAK", "obat lama", "1–2", "obat baru"] },
  { from: 88.5, to: 90.4, title: "HANYA DENGAN RESEP DOKTER" },
  { from: 90.5, to: 91.8, title: "CUCI TANGAN" },
  { from: 91.9, to: 93.0, title: "IKUTI AUDIRA", sub: "untuk sains berikutnya" },
];

// Running "BAKTERI KEBAL ×N" counter: doubles as the resistant strain multiplies.
const COUNT_KEYS: [number, number][] = [
  [0, 1],
  [53.9, 2],
  [54.4, 4],
  [54.9, 8],
  [66.4, 16],
  [67.0, 64],
  [82.4, 128],
];
// One HUD element per beat: the counter replaces the card in these windows (never stacked with a card).
const COUNTER_ON: [number, number, string][] = [
  [53.5, 55.3, "YANG TAHAN BERANAK PINAK"],
  [65.1, 68.2, "MENULAR KE BAKTERI LAIN"],
  [81.5, 83.6, "DOSIS KURANG = MELATIH"],
];
const counterAlpha = (t: number) => COUNTER_ON.reduce((m, [a, b]) => Math.max(m, fade(t, a, b)), 0);

const HudCard: React.FC<{ t: number; c: Card; top: number }> = ({ t, c, top }) => {
  const k = useFormat().scale;
  if (t < c.from || t > c.to) return null;
  const a = fade(t, c.from, c.to);
  const rise = (1 - out3((t - c.from) / 0.35)) * 18;
  const size = Math.min(c.big ? 46 : 58, Math.floor(1150 / c.title.length));
  return (
    <div style={{ position: "absolute", left: "50%", top: top * k, transform: `translate(-50%, ${rise * k}px) scale(${k})`, transformOrigin: "50% 0", opacity: a }}>
      <div style={{ background: PLATE, borderRadius: 18, borderTop: `6px solid ${AMBER}`, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", padding: "20px 40px 18px", textAlign: "center", minWidth: 420 }}>
        <div style={{ fontFamily: F_CAPTION, fontWeight: 800, fontSize: size, color: WHITE, whiteSpace: "nowrap", letterSpacing: 0.5 }}>{c.title}</div>
        {c.big ? <div style={{ fontFamily: F_CAPTION, fontWeight: 800, fontSize: 120, lineHeight: 1.04, color: AMBER, whiteSpace: "nowrap", letterSpacing: -2 }}>{c.big}</div> : null}
        {c.sub ? <div style={{ fontFamily: F_CAPTION, fontWeight: 700, fontSize: 40, color: "#E6EDF2", whiteSpace: "nowrap", marginTop: 4 }}>{c.sub}</div> : null}
        {c.vs ? (
          <div style={{ display: "flex", gap: 24, justifyContent: "center", alignItems: "stretch", marginTop: 12 }}>
            {[0, 2].map((j) => (
              <div key={j} style={{ background: j ? TEAL : "#3A2A1A", border: `3px solid ${j ? "#7FE3D8" : AMBER}`, borderRadius: 16, padding: "8px 26px 6px", minWidth: 240 }}>
                <div style={{ fontFamily: F_CAPTION, fontWeight: 800, fontSize: 60, lineHeight: 1.05, color: j ? "#0B1E1C" : AMBER, whiteSpace: "nowrap" }}>{c.vs![j]}</div>
                <div style={{ fontFamily: F_CAPTION, fontWeight: 700, fontSize: 38, color: j ? "#0B1E1C" : WHITE, whiteSpace: "nowrap" }}>{c.vs![j + 1]}</div>
              </div>
            ))}
          </div>
        ) : null}
      </div>
    </div>
  );
};

const BacteriaCounter: React.FC<{ t: number }> = ({ t }) => {
  const k = useFormat().scale;
  const a = counterAlpha(t);
  if (a <= 0.001) return null;
  let i = 0;
  while (i + 1 < COUNT_KEYS.length && COUNT_KEYS[i + 1][0] <= t) i++;
  const [t0, n] = COUNT_KEYS[i];
  const prev = i > 0 ? COUNT_KEYS[i - 1][1] : n;
  const slide = i > 0 ? clamp01((t - t0) / 0.28) : 1;
  const bump = i > 0 ? Math.sin(Math.PI * clamp01((t - t0) / 0.36)) * 0.08 : 0;
  const shown = Math.round(prev + (n - prev) * slide);
  const label = COUNTER_ON.find(([a0, b0]) => t >= a0 - 0.01 && t <= b0)?.[2] ?? "BAKTERI KEBAL";
  return (
    <div style={{ position: "absolute", left: "50%", top: 250 * k, transform: `translateX(-50%) scale(${k})`, transformOrigin: "50% 0", opacity: a }}>
      <div style={{ width: 640, height: 176, background: PLATE, borderRadius: 18, borderTop: `6px solid ${AMBER}`, boxShadow: "0 10px 30px rgba(0,0,0,0.35)", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: F_CAPTION, fontWeight: 700, fontSize: Math.min(38, Math.floor(1000 / label.length)), color: WHITE, letterSpacing: 1.5, whiteSpace: "nowrap" }}>{label}</div>
        <div style={{ fontFamily: F_CAPTION, fontWeight: 800, fontSize: 96, lineHeight: 1, color: AMBER, transform: `scale(${1 + bump})` }}>×{shown}</div>
      </div>
    </div>
  );
};

export const AntibiotikFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const id = sceneAt(t).id;
  const cam = cameraAt(t, id);
  const Scene = SCENES[id];
  // Short dark dip on every cut (outro continues the payoff world).
  const cuts = [...SPANS.filter((s) => s.start > 0.01 && s.id !== "outro").map((s) => s.start), 88.46];
  const edge = cuts.reduce((m, c) => Math.min(m, Math.abs(t - c)), 99);
  const dip = edge < 0.08 ? 1 - edge / 0.08 : 0;

  return (
    <AbsoluteFill style={{ background: "#e9dcc6" }}>
      <ShotCanvas shot={cam} look={LOOKS[id]} frame={frame} t={t}>
        <Scene t={t} />
        <PaperSkin />
      </ShotCanvas>
      {dip > 0 ? <AbsoluteFill style={{ background: "#0A0F14", opacity: dip * 0.4 }} /> : null}
      <Frame scale={width / 1080}>
        {PINS.filter((p) => p.scene === id && t >= p.t0 && t <= p.t1).map((p, i) => {
          const at = project(cam, width / height, p.p);
          if (!at.vis) return null;
          return <Pin key={i} s={t} t0={p.t0} t1={p.t1} at={at} text={p.text} dx={p.dx} dy={p.dy} band={[620, 1200]} />;
        })}
      </Frame>
      <BacteriaCounter t={t} />
      {CARDS.map((c, i) => (
        <HudCard key={i} t={t} c={c} top={250} />
      ))}
      <Subtitle words={SUB_WORDS} frame={frame} fps={fps} offset={0} maxWords={4} size={56} position={1290} plate="#101820" activeColor={AMBER} baseColor={WHITE} futureOpacity={0.62} />
      <Voiceover src="audio/vo.wav" offset={0} />
      {t >= ANTI_SECONDS - OUTRO_SECONDS ? <AudiraOutro seconds={OUTRO_SECONDS} /> : null}
      <AudiraSignature seed="EP18_CARA_KERJA_ANTIBIOTIK_DAN_KENAPA_BAKTERI" outroSeconds={OUTRO_SECONDS} />
    </AbsoluteFill>
  );
};
