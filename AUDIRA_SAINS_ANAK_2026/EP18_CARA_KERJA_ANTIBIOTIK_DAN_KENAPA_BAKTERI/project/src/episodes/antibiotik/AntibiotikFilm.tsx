// EP18 "Cara kerja antibiotik & kenapa bakteri bisa kebal" — NEKAT clay toy-lab, VO-locked (93.57 s) + 3 s outro.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { Subtitle } from "../../core/hud/Subtitle.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { useFormat } from "../../core/film/format.ts";
import { CREAM, F_DISPLAY, F_TEXT, INK, ORANGE, nekatFonts } from "../../kits/nekat/kit/Hud.tsx";
import words from "../../../public/audio/vo-words.json";
import { ANTI_SECONDS, OUTRO_SECONDS, SCENES as SPANS, clamp01, sceneAt, type SceneId, type V3 } from "./timeline.ts";
import { SCENES, cameraAt } from "./scenes.tsx";

nekatFonts();

// Subtitle display: brand word in caps.
const SUB_WORDS = (words as { text: string; start: number; end: number }[]).map((w) => ({
  ...w,
  text: w.text.replace(/^Audira/, "AUDIRA"),
}));

type Look = { bg: string; hemi: [string, string, number]; key: [number, number, number, string]; ki: number; rim: number; fog: [number, number] };
const LAB: Look = { bg: "#EAF4EC", hemi: ["#F4FFF6", "#C9B79A", 0.55], key: [-4, 6.5, 5, "#FFF0DC"], ki: 2.6, rim: 1.4, fog: [10, 32] };
const DARK: Look = { bg: "#1E2830", hemi: ["#7FA6C8", "#2A2230", 0.5], key: [-4, 6, 5, "#FFE2C0"], ki: 2.8, rim: 2.2, fog: [8, 26] };
const GOLD: Look = { bg: "#F6E3C4", hemi: ["#FFE6C4", "#B98868", 0.5], key: [-6, 3.6, 3, "#FFB878"], ki: 2.8, rim: 1.8, fog: [9, 28] };
const LOOK: Record<SceneId, Look> = {
  hook: DARK,
  obat: LAB,
  petri: LAB,
  dinding: LAB,
  mutan: LAB,
  plasmid: LAB,
  data: LAB,
  payoff: GOLD,
  outro: GOLD,
};

const easeOutBack = (x: number) => {
  const c1 = 1.70158;
  const c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const fade = (t: number, a: number, b: number) => clamp01((t - a) / 0.22) * (1 - clamp01((t - (b - 0.18)) / 0.18));

type Card = { from: number; to: number; title: string; big?: string; sub?: string };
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
  { from: 55.3, to: 56.1, title: "SELEKSI ALAM" },
  { from: 56.2, to: 59.8, title: "TUKAR GEN KEBAL" },
  { from: 59.9, to: 62.7, title: "PLASMID", sub: "lingkaran DNA kecil" },
  { from: 62.8, to: 65.0, title: "ENZIM PEMOTONG OBAT" },
  { from: 68.3, to: 76.1, title: "DATA WHO 2023", big: "1 DARI 6", sub: "infeksi bakteri sudah kebal" },
  { from: 76.2, to: 78.2, title: "PEMAKAIAN SALAH", sub: "mempercepat kebal" },
  { from: 78.3, to: 81.4, title: "FLEMING", big: "1945", sub: "sudah memperingatkan" },
  { from: 83.7, to: 86.4, title: "YANG KEBAL: BAKTERINYA" },
  { from: 86.5, to: 88.4, title: "OBAT BARU MASIH SEDIKIT" },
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
  const tt = Math.floor(t * 12) / 12; // step-12 clay pose
  const a = fade(tt, c.from, c.to);
  const s = 0.6 + 0.4 * easeOutBack(clamp01((tt - c.from) / 0.3));
  const size = Math.min(c.big ? 52 : 68, Math.floor(1200 / c.title.length));
  return (
    <div style={{ position: "absolute", left: "50%", top: top * k, transform: `translateX(-50%) scale(${s * k})`, transformOrigin: "50% 0", opacity: a }}>
      <div style={{ background: CREAM, border: `8px solid ${INK}`, borderRadius: 40, boxShadow: `0 10px 0 ${INK}`, padding: "22px 44px 18px", textAlign: "center", minWidth: 420 }}>
        <div style={{ fontFamily: F_DISPLAY, fontSize: size, color: INK, whiteSpace: "nowrap", letterSpacing: 1 }}>{c.title}</div>
        {c.big ? <div style={{ fontFamily: F_DISPLAY, fontSize: 132, lineHeight: 1.02, color: ORANGE, WebkitTextStroke: `5px ${INK}`, whiteSpace: "nowrap" }}>{c.big}</div> : null}
        {c.sub ? <div style={{ fontFamily: F_TEXT, fontWeight: 700, fontSize: 44, color: INK, opacity: 0.85, whiteSpace: "nowrap", marginTop: 4 }}>{c.sub}</div> : null}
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
  const bump = i > 0 ? Math.sin(Math.PI * clamp01((t - t0) / 0.36)) * 0.09 : 0;
  const shown = Math.round(prev + (n - prev) * slide);
  const label = COUNTER_ON.find(([a0, b0]) => t >= a0 - 0.01 && t <= b0)?.[2] ?? "BAKTERI KEBAL";
  // Tag contrast ≥ 4.5:1: INK on ORANGE, or CREAM on INK.
  const hotTag = n >= 16;
  return (
    <div style={{ position: "absolute", left: "50%", top: 248 * k, transform: `translateX(-50%) scale(${k})`, transformOrigin: "50% 0", opacity: a }}>
      <div style={{ position: "relative", width: 640, height: 176, background: CREAM, border: `8px solid ${INK}`, borderRadius: 40, boxShadow: `0 12px 0 ${INK}`, display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center" }}>
        <div style={{ fontFamily: F_TEXT, fontWeight: 700, fontSize: Math.min(36, Math.floor(1000 / label.length)), color: INK, letterSpacing: 2, whiteSpace: "nowrap" }}>{label}</div>
        <div style={{ fontFamily: F_DISPLAY, fontSize: 92, lineHeight: 1, color: INK, transform: `scale(${1 + bump})` }}>×{shown}</div>
        <div style={{ position: "absolute", right: -34, top: -30, background: hotTag ? ORANGE : INK, color: hotTag ? INK : CREAM, border: `6px solid ${INK}`, borderRadius: 22, padding: "6px 18px 0", fontFamily: F_DISPLAY, fontSize: 44, transform: "rotate(10deg)" }}>×{n}</div>
      </div>
    </div>
  );
};

const LEVELS: { level: number; tool: string; at: number }[] = [
  { level: 1, tool: "PENISILIN DITEMUKAN", at: 20.5 },
  { level: 2, tool: "DINDING SEL", at: 34.3 },
  { level: 3, tool: "MUTAN TAHAN OBAT", at: 46 },
  { level: 4, tool: "TUKAR PLASMID", at: 56.2 },
];

const Chip: React.FC<{ t: number }> = ({ t }) => {
  const k = useFormat().scale;
  const l = LEVELS.find((x) => t >= x.at && t < x.at + 2.5);
  if (!l) return null;
  const a = fade(t, l.at, l.at + 2.5);
  return (
    <div style={{ position: "absolute", left: "50%", top: 1420 * k, opacity: a, transform: `translateX(calc(-50% + ${(1 - a) * -120 * k}px)) scale(${k})`, transformOrigin: "50% 0" }}>
      <div style={{ display: "flex", width: "max-content", border: `7px solid ${INK}`, borderRadius: 999, overflow: "hidden", boxShadow: `0 9px 0 ${INK}` }}>
        <div style={{ background: ORANGE, color: INK, fontFamily: F_DISPLAY, fontSize: 44, padding: "8px 24px 2px", whiteSpace: "nowrap" }}>LEVEL {l.level}</div>
        <div style={{ background: INK, color: CREAM, fontFamily: F_DISPLAY, fontSize: 44, padding: "8px 28px 2px", whiteSpace: "nowrap" }}>{l.tool}</div>
      </div>
    </div>
  );
};

/** Key light follows the camera target: warm side key, soft shadows, rim to lift clay edges. */
const Lights: React.FC<{ look: Look; target: V3 }> = ({ look, target }) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(target[0], target[1], target[2]);
  const [kx, ky, kz, kc] = look.key;
  return (
    <>
      <hemisphereLight args={[look.hemi[0], look.hemi[1], look.hemi[2]]} />
      <primitive object={tgt} />
      <directionalLight
        position={[target[0] + kx, target[1] + ky, target[2] + kz]}
        color={kc}
        intensity={look.ki}
        target={tgt}
        castShadow
        shadow-mapSize={[2048, 2048]}
        shadow-camera-left={-10}
        shadow-camera-right={10}
        shadow-camera-top={10}
        shadow-camera-bottom={-10}
        shadow-bias={-0.0005}
      />
      <directionalLight position={[target[0] + 5, target[1] + 4, target[2] - 6]} color="#FFF1DC" intensity={look.rim} />
      <directionalLight position={[target[0], target[1] + 2, target[2] + 8]} color="#FFFFFF" intensity={0.35} />
    </>
  );
};

export const AntibiotikFilm: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const id = sceneAt(t).id;
  const look = LOOK[id];
  const cam = cameraAt(t, id);
  const Scene = SCENES[id];
  // Short cream dip on every cut (outro continues the payoff world).
  const cuts = SPANS.filter((s) => s.start > 0.01 && s.id !== "outro").map((s) => s.start);
  const edge = cuts.reduce((m, c) => Math.min(m, Math.abs(t - c)), 99);
  const dip = edge < 0.08 ? 1 - edge / 0.08 : 0;
  const cardTop = 250;

  return (
    <AbsoluteFill style={{ background: look.bg }}>
      <FilmScene
        frame={frame}
        shot={{ pos: cam.pos, target: cam.target, fov: cam.fov }}
        background={look.bg}
        profile={COLOR_PROFILES.DOCUMENTARY_WARM}
        hdri="warmStudio"
        exposure={0.85}
        envIntensity={0.3}
        ao
        near={0.05}
        far={80}
      >
        <color attach="background" args={[look.bg]} />
        <fog attach="fog" args={[look.bg, look.fog[0], look.fog[1]]} />
        <Lights look={look} target={cam.target} />
        <Scene t={t} />
      </FilmScene>
      {dip > 0 ? <AbsoluteFill style={{ background: CREAM, opacity: dip * 0.35 }} /> : null}
      <BacteriaCounter t={t} />
      {CARDS.map((c, i) => (
        <HudCard key={i} t={t} c={c} top={cardTop} />
      ))}
      <Chip t={t} />
      <Subtitle words={SUB_WORDS} frame={frame} fps={fps} offset={0} maxWords={4} size={56} position={1290} plate={CREAM} activeColor="#B4470F" baseColor={INK} futureOpacity={0.62} />
      <Voiceover src="audio/vo.wav" offset={0} />
      {t >= ANTI_SECONDS - OUTRO_SECONDS ? <AudiraOutro seconds={OUTRO_SECONDS} /> : null}
      <AudiraSignature seed="EP18_CARA_KERJA_ANTIBIOTIK_DAN_KENAPA_BAKTERI" outroSeconds={OUTRO_SECONDS} />
    </AbsoluteFill>
  );
};
