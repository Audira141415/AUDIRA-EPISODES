// EP23 — Kenapa Ada Orang yang Tidak Bisa Merasakan Sakit? (CIPA / Nav1.7)
// Style CIRCUITFORGE #18. One continuous PCB world, one continuous camera (C1 shotPlan).
// Metaphor: nerve = copper trace, Nav1.7 = MOSFET gate, pain = amber pulse to the OTAK chip,
// CIPA = locked red gate (pulse dies), cyan pulse = touch/heat/cold (bypass, still arrives),
// green capacitor = natural opioid, naloxone drains it.
import React, { useLayoutEffect, useMemo } from "react";
import { AbsoluteFill, Audio, staticFile, useCurrentFrame, useVideoConfig } from "remotion";
import { useThree } from "@react-three/fiber";
import * as THREE from "three";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { KeyLight } from "../../core/scene/KeyLight.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { shotPlan, cameraAt, hold, settle, pushIn, orbit, lookAt, frame as frameTo, framingFrom } from "../../core/camera/moves.ts";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { Subtitle, type WordTiming } from "../../core/hud/Subtitle.tsx";
import { SafeLabel } from "../../core/hud/SafeLabel.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { CIRCUIT_PALETTE as P } from "../../kits/circuitforge/lib/palette";
import { CircuitAtmosphere } from "../../kits/circuitforge/world/Atmosphere";
import { MicrochipBga } from "../../kits/circuitforge/pcb/MicrochipBga";
import { createSolderMaskMaterial } from "../../kits/circuitforge/lib/materials";
import { clamp, lerp, seg, ease } from "../../kits/circuitforge/core/motion";
import rawWords from "../../../public/audio/vo-whisper.json";

export const EP23_VO_SECONDS = 94.85;
export const EP23_OUTRO_SECONDS = 2.9;
export const EP23_SECONDS = 97.8;

type XZ = [number, number];

// ───────────────────────── subtitles (whisper timing, corrected text)
const FIX: Record<string, string> = {
  nav17: "Nav1.7", "nav17.": "Nav1.7.", audira: "Audira", naloksone: "naloxone", nyiri: "nyeri",
  kedengerannya: "kedengarannya", tetep: "tetap", ketidapikan: "ketidakpekaan", nyeribawan: "nyeri bawaan",
  "nyeribawan,": "nyeri bawaan,", "nyeribawan.": "nyeri bawaan.",
};
const WORDS: WordTiming[] = (() => {
  const src = rawWords as { t: string; s: number; e: number }[];
  const out: WordTiming[] = [];
  for (let i = 0; i < src.length; i++) {
    const w = src[i];
    if (w.t === "SC" && src[i + 1]?.t.startsWith("N9A")) {
      out.push({ text: "SCN9A" + src[i + 1].t.slice(3), start: w.s, end: src[i + 1].e });
      i++;
      continue;
    }
    const key = w.t.toLowerCase();
    out.push({ text: FIX[key] ?? FIX[key.replace(/[.,!?]$/, "")]?.concat(key.match(/[.,!?]$/)?.[0] ?? "") ?? w.t, start: w.s, end: w.e });
  }
  return out;
})();

// ───────────────────────── world layout
const NERVE: XZ[] = [[-5.6, 3.6], [-3.4, 3.6], [-2.2, 2.4], [-1.3, 1.5]];
const GATE_U = 0.62; // fraction of NERVE where the Nav1.7 gate sits
const GATE_POS: XZ = [-2.35, 2.55];
const BYPASS: XZ[] = [[-5.6, 4.3], [0.5, 4.3], [0.5, 1.7]];
const DECOR: XZ[][] = [
  [[1.7, 0.6], [4.2, 0.6], [5.2, -0.4], [7.5, -0.4]],
  [[1.7, -0.6], [2.6, -1.5], [2.6, -2.2]],
  [[-1.7, -0.6], [-3.0, -1.9], [-3.6, -1.9]],
  [[-1.7, 0.4], [-4.5, 0.4], [-5.5, -0.6], [-7.5, -0.6]],
  [[0.6, -1.7], [0.6, -4.2], [1.6, -5.2], [4.4, -5.2]],
  [[-0.6, -1.7], [-0.6, -3.0], [-2.2, -4.6], [-2.2, -6.5]],
  [[1.7, 1.2], [2.8, 2.3], [3.0, 2.3]],
  [[-6.5, 6.5], [-2.0, 6.5], [-1.0, 5.5], [5.0, 5.5]],
  [[7.5, 2.0], [5.8, 2.0], [5.0, 2.8]],
];

const len = (a: XZ, b: XZ) => Math.hypot(b[0] - a[0], b[1] - a[1]);
const pathLen = (p: XZ[]) => p.slice(1).reduce((s, b, i) => s + len(p[i], b), 0);
function pointAt(p: XZ[], u: number): XZ {
  let d = clamp(u, 0, 1) * pathLen(p);
  for (let i = 1; i < p.length; i++) {
    const l = len(p[i - 1], p[i]);
    if (d <= l) return [lerp(p[i - 1][0], p[i][0], d / l), lerp(p[i - 1][1], p[i][1], d / l)];
    d -= l;
  }
  return p[p.length - 1];
}
const mix = (a: string, b: string, t: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp(t, 0, 1)).getHexString();

// ───────────────────────── gate state over time (s)
// 0 = locked, 1 = fully open. Colour tells the story: red locked (CIPA), grey idle, green open, amber half.
const gateOpen = (t: number) =>
  t < 37.3 ? 0 : t < 43.4 ? seg(t, 37.3, 37.8) : t < 78.6 ? 1 - seg(t, 43.4, 43.9) : t < 87 ? 0.5 * seg(t, 78.6, 79.4) : lerp(0.5, 1, seg(t, 87, 88));
const gateColor = (t: number) =>
  t < 29.3 ? P.alertRed : t < 37.3 ? "#64748b" : t < 43.4 ? P.powerGreen : t < 78.6 ? P.alertRed : t < 87 ? P.electronAmber : P.enigGold;

const goldAll = (t: number) => seg(t, 87.2, 89);

// ───────────────────────── pieces
const Trace: React.FC<{ path: XZ[]; w?: number; glow?: string; glowI?: number }> = ({ path, w = 0.13, glow = "#000000", glowI = 0 }) => (
  <group>
    {path.slice(1).map((b, i) => {
      const a = path[i];
      const l = len(a, b);
      return (
        <mesh key={i} position={[(a[0] + b[0]) / 2, 0.025, (a[1] + b[1]) / 2]} rotation={[0, -Math.atan2(b[1] - a[1], b[0] - a[0]), 0]} receiveShadow>
          <boxGeometry args={[l + w, 0.05, w]} />
          <meshStandardMaterial color="#b87333" metalness={0.85} roughness={0.32} emissive={glow} emissiveIntensity={glowI} />
        </mesh>
      );
    })}
    {path.map((p, i) => (
      <mesh key={"v" + i} position={[p[0], 0.03, p[1]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[w * 0.9, 20]} />
        <meshStandardMaterial color={P.enigGold} metalness={0.9} roughness={0.25} emissive={glow} emissiveIntensity={glowI * 0.8} />
      </mesh>
    ))}
  </group>
);

const Bead: React.FC<{ p: XZ; color: string; o: number; r?: number }> = ({ p, color, o, r = 0.13 }) =>
  o <= 0.01 ? null : (
    <group position={[p[0], 0.14, p[1]]}>
      <mesh>
        <sphereGeometry args={[r, 16, 12]} />
        <meshBasicMaterial color={color} transparent opacity={o} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[r * 2.2, 16, 12]} />
        <meshBasicMaterial color={color} transparent opacity={o * 0.22} toneMapped={false} depthWrite={false} />
      </mesh>
    </group>
  );

type Stream = { path: XZ[]; from: number; to: number; period: number; dur: number; color: string; gate?: boolean; r?: number; strength?: number };
/** Pulses launched every `period` s; if `gate`, a pulse that meets a closed gate dies there. Returns arrival flash 0..1. */
function streamBeads(t: number, s: Stream): { beads: React.ReactNode[]; arrive: number } {
  const beads: React.ReactNode[] = [];
  let arrive = 0;
  const k0 = Math.floor((t - s.from - s.dur - 1) / s.period);
  for (let k = Math.max(0, k0); ; k++) {
    const t0 = s.from + k * s.period;
    if (t0 > t || t0 > s.to) break;
    const u = (t - t0) / s.dur;
    const strength = s.strength ?? 1;
    if (s.gate) {
      const atGate = t0 + GATE_U * s.dur;
      const open = gateOpen(atGate);
      if (open < 0.25 && u > GATE_U) {
        const die = 1 - clamp((u - GATE_U) / 0.12, 0, 1);
        beads.push(<Bead key={k} p={pointAt(s.path, GATE_U)} color={P.alertRed} o={die} r={(s.r ?? 0.13) * (1 + (1 - die) * 0.8)} />);
        continue;
      }
      const weak = open < 0.75 ? 0.35 : 1;
      if (u <= 1) beads.push(<Bead key={k} p={pointAt(s.path, u)} color={s.color} o={(u > GATE_U ? weak : 1) * strength} r={(s.r ?? 0.13) * (u > GATE_U ? Math.sqrt(weak) : 1)} />);
      else arrive = Math.max(arrive, weak * strength * (1 - clamp((u - 1) * s.dur / 0.5, 0, 1)));
    } else {
      if (u <= 1) beads.push(<Bead key={k} p={pointAt(s.path, u)} color={s.color} o={strength} r={s.r} />);
      else arrive = Math.max(arrive, strength * (1 - clamp((u - 1) * s.dur / 0.5, 0, 1)));
    }
  }
  return { beads, arrive };
}

/** Prop that rises out of the board and sinks back (no cuts). */
const Riser: React.FC<{ t: number; tin: number; tout?: number; depth?: number; children: React.ReactNode; at: [number, number, number] }> = ({ t, tin, tout = 999, depth = 2.4, children, at }) => {
  const up = seg(t, tin, tin + 0.9, ease.smooth) * (1 - seg(t, tout, tout + 0.9, ease.smooth));
  if (up <= 0.001) return null;
  return <group position={[at[0], at[1] - depth * (1 - up), at[2]]}>{children}</group>;
};

const Gate: React.FC<{ t: number }> = ({ t }) => {
  const o = gateOpen(t);
  const c = gateColor(t);
  const flash = t >= 43.4 && t < 46.7 ? 0.5 + 0.5 * Math.sin(t * 14) : 1;
  return (
    <group position={[GATE_POS[0], 0, GATE_POS[1]]} rotation={[0, Math.PI / 4, 0]}>
      <mesh position={[0, 0.16, 0]} castShadow>
        <boxGeometry args={[0.95, 0.3, 0.7]} />
        <meshStandardMaterial color={P.siliconDie} metalness={0.4} roughness={0.35} />
      </mesh>
      {[-0.3, 0, 0.3].map((x) => (
        <mesh key={x} position={[x, 0.06, 0.48]}>
          <boxGeometry args={[0.1, 0.06, 0.3]} />
          <meshStandardMaterial color={P.tinSolder} metalness={0.9} roughness={0.25} />
        </mesh>
      ))}
      {/* the gate bar: lifts when open */}
      <mesh position={[0, 0.36 + o * 0.42, 0]} rotation={[0, 0, (1 - o) * 0 + o * 0.0]}>
        <boxGeometry args={[1.15, 0.1, 0.18]} />
        <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1.6 * flash} toneMapped={false} />
      </mesh>
      <pointLight position={[0, 0.8, 0]} color={c} intensity={1.6 * flash} distance={3} decay={2} />
    </group>
  );
};

const Fog: React.FC = () => {
  const { scene } = useThree();
  useLayoutEffect(() => {
    scene.fog = new THREE.FogExp2("#040e08", 0.018);
    return () => {
      scene.fog = null;
    };
  }, [scene]);
  return null;
};

const Dust: React.FC<{ t: number }> = ({ t }) => (
  <>
    {Array.from({ length: 12 }, (_, i) => {
      const a = i * 2.399;
      const r = 2.5 + (i % 5) * 1.3;
      const y = 0.8 + ((i * 0.37 + t * 0.05) % 2.4);
      return (
        <mesh key={i} position={[Math.cos(a + t * 0.02) * r, y, Math.sin(a + t * 0.02) * r]}>
          <sphereGeometry args={[0.03, 8, 6]} />
          <meshStandardMaterial color={P.electronAmber} emissive={P.electronAmber} emissiveIntensity={0.45} />
        </mesh>
      );
    })}
  </>
);

const Pad: React.FC<{ at: XZ; size?: number; color?: string; glow?: number }> = ({ at, size = 0.7, color = P.enigGold, glow = 0 }) => (
  <mesh position={[at[0], 0.02, at[1]]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[size, size]} />
    <meshStandardMaterial color={color} metalness={0.7} roughness={0.42} emissive={color} emissiveIntensity={glow} />
  </mesh>
);

/** Red crack across a pad (tongue / bone damage). */
const Crack: React.FC<{ at: XZ; t: number; t0: number }> = ({ at, t, t0 }) => {
  const g = seg(t, t0, t0 + 0.4);
  if (g <= 0) return null;
  const segs: [number, number, number, number][] = [[-0.45, -0.2, 0, 0.05], [0, 0.05, 0.2, -0.25], [0.2, -0.25, 0.5, 0.1], [0, 0.05, -0.1, 0.4]];
  return (
    <group position={[at[0], 0.06, at[1]]}>
      {segs.map(([x1, z1, x2, z2], i) => (
        <mesh key={i} position={[(x1 + x2) / 2, 0, (z1 + z2) / 2]} rotation={[0, -Math.atan2(z2 - z1, x2 - x1), 0]} scale={[g, 1, 1]}>
          <boxGeometry args={[Math.hypot(x2 - x1, z2 - z1), 0.04, 0.06]} />
          <meshBasicMaterial color={P.alertRed} toneMapped={false} />
        </mesh>
      ))}
      <pointLight position={[0, 0.5, 0]} color={P.alertRed} intensity={1.2 * g} distance={2.5} />
    </group>
  );
};

// ───────────────────────── HUD callouts (seconds, layout px 1080×1920)
type Call = { at: number; to: number; text: string; y: number; color: string; size?: number; sub?: string };
const CALLS: Call[] = [
  { at: 2.6, to: 8.9, text: "ALARM SAKIT: MATI", y: 430, color: P.alertRed, size: 64 },
  { at: 9.5, to: 11.3, text: "AUDIRA", y: 400, color: P.enigGold, size: 120, sub: "SAINS" },
  { at: 11.5, to: 16.0, text: "KETIDAKPEKAAN NYERI BAWAAN", y: 420, color: P.electronAmber, size: 54 },
  { at: 16.3, to: 17.5, text: "2006", y: 420, color: P.clockCyan, size: 150 },
  { at: 18.0, to: 23.6, text: "CAMBRIDGE", y: 360, color: P.clockCyan, size: 72 },
  { at: 19.8, to: 24.6, text: "3 KELUARGA · PAKISTAN UTARA", y: 480, color: P.silkscreenWhite, size: 46 },
  { at: 24.8, to: 27.0, text: "GEN RUSAK", y: 420, color: P.alertRed, size: 80 },
  { at: 27.2, to: 32.0, text: "SCN9A", y: 400, color: P.clockCyan, size: 130, sub: "GEN PEMBUAT PINTU NYERI" },
  { at: 32.2, to: 37.2, text: "NAV1.7", y: 380, color: P.powerGreen, size: 130, sub: "PINTU KECIL DI UJUNG SARAF" },
  { at: 37.5, to: 39.6, text: "PINTU TERBUKA", y: 420, color: P.powerGreen, size: 72 },
  { at: 39.8, to: 43.3, text: "OTAK: SAKIT!", y: 420, color: P.electronAmber, size: 100 },
  { at: 43.5, to: 46.7, text: "TANPA PINTU = KABAR HILANG", y: 420, color: P.alertRed, size: 54 },
  { at: 49.5, to: 52.6, text: "SAKIT = ALARM", y: 400, color: P.electronAmber, size: 90 },
  { at: 52.8, to: 54.2, text: "LIDAH TERGIGIT", y: 420, color: P.alertRed, size: 66 },
  { at: 54.3, to: 56.1, text: "TULANG PATAH", y: 420, color: P.alertRed, size: 66 },
  { at: 56.2, to: 57.6, text: "TANPA ALARM = BAHAYA", y: 420, color: P.alertRed, size: 60 },
  { at: 57.9, to: 63.8, text: "SENTUH · PANAS · DINGIN", y: 400, color: P.clockCyan, size: 58, sub: "MASIH TERASA" },
  { at: 64.3, to: 66.1, text: "2015", y: 400, color: P.clockCyan, size: 150 },
  { at: 66.2, to: 67.8, text: "LONDON", y: 400, color: P.silkscreenWhite, size: 90 },
  { at: 67.9, to: 70.8, text: "OPIOID ALAMI BERLIMPAH", y: 400, color: P.powerGreen, size: 58, sub: "SARAF TANPA NAV1.7" },
  { at: 71.0, to: 75.0, text: "NALOXONE", y: 300, color: "#c084fc", size: 100, sub: "KEBAL BERKURANG" },
  { at: 76.4, to: 78.6, text: "IDE OBAT BARU", y: 400, color: P.enigGold, size: 76 },
  { at: 78.9, to: 80.4, text: "TUTUP NAV1.7", y: 400, color: P.electronAmber, size: 76 },
  { at: 81.0, to: 83.6, text: "HASIL MASIH LEMAH", y: 400, color: P.alertRed, size: 66 },
  { at: 83.9, to: 87.0, text: "+ PEREDA NYERI ALAMI EKSTRA", y: 400, color: P.powerGreen, size: 50 },
  { at: 88.1, to: 91.0, text: "RASA SAKIT = PENJAGA", y: 400, color: P.enigGold, size: 76 },
  { at: 91.1, to: 94.8, text: "Ikuti AUDIRA", y: 400, color: P.enigGold, size: 84, sub: "SAINS YANG BIKIN PENASARAN" },
];

const Callout: React.FC<{ c: Call; t: number }> = ({ c, t }) => {
  const inn = seg(t, c.at, c.at + 0.28, ease.smooth);
  const out = 1 - seg(t, c.to - 0.25, c.to, ease.smooth);
  const o = Math.min(inn, out);
  if (o <= 0.01) return null;
  const s = lerp(0.72, 1, ease.smooth(inn)) * (1 + 0.04 * Math.exp(-((t - c.at - 0.3) ** 2) * 40));
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: `50% ${(c.y / 1920) * 100}%` }}>
      <SafeLabel x={540} y={c.y} align="center" size={c.size ?? 60} color={c.color} weight={900} plate="rgba(2,12,7,0.86)" opacity={o} letterSpacing={2} maxWidth={940}>
        {c.text}
      </SafeLabel>
      {c.sub ? (
        <SafeLabel x={540} y={c.y + (c.size ?? 60) * 1.15 + 46} align="center" size={38} color={P.silkscreenWhite} weight={700} plate="rgba(2,12,7,0.86)" opacity={o} letterSpacing={3}>
          {c.sub}
        </SafeLabel>
      ) : null}
    </AbsoluteFill>
  );
};

// small pinned board labels (silkscreen style), placed in screen space per act
type Tag = { at: number; to: number; text: string; x: number; y: number; color?: string };
const TAGS: Tag[] = [
  { at: 0.6, to: 8.9, text: "SENSOR JARI", x: 300, y: 760 },
  { at: 4.8, to: 8.9, text: "OTAK", x: 790, y: 1040, color: P.clockCyan },
  { at: 33.0, to: 46.5, text: "OTAK", x: 760, y: 1080, color: P.clockCyan },
  { at: 48.8, to: 57.5, text: "BEL ALARM", x: 300, y: 720 },
  { at: 58.0, to: 63.8, text: "JALUR SENTUH", x: 760, y: 760, color: P.clockCyan },
  { at: 11.5, to: 16.8, text: "API: TAK TERASA", x: 300, y: 760, color: P.electronAmber },
  { at: 27.4, to: 31.8, text: "GEN SCN9A RUSAK", x: 540, y: 1120, color: P.alertRed },
  { at: 84.0, to: 87.0, text: "OBAT BARU", x: 760, y: 1120, color: P.enigGold },
];

// ───────────────────────── camera (C1 shotPlan, seconds)
const START = { target: [-5.0, 0.3, 3.6] as [number, number, number], az: -30, el: 38, dist: 8, fov: 38 };

export const Ep23Cipa: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = frame / fps;
  const rig = useMemo(
    () =>
      shotPlan(fps, START, [
        { at: 0, move: hold() },
        { at: 7.5, move: pushIn(0.85) },
        { at: 11, move: lookAt([-2.6, 0.3, 2.2], { az: -35, el: 38, dist: 11, fov: 40 }) },
        { at: 16, move: orbit(10) },
        { at: 19.5, move: lookAt([3.5, 0.5, -3], { az: 20, el: 32, dist: 10, fov: 38 }) },
        { at: 27, move: pushIn(0.9) },
        { at: 31.5, move: lookAt([-1.9, 0.2, 2.1], { az: -20, el: 34, dist: 10, fov: 38 }) },
        { at: 40, move: frameTo(framingFrom([0, 13.5, 6], [-1.2, 0, 1.2], 40)) },
        { at: 48.5, move: lookAt([-3.6, 0.3, -2.4], { az: -60, el: 28, dist: 10, fov: 38 }) },
        { at: 54.5, move: orbit(15) },
        { at: 57.4, move: lookAt([-4.0, 0.3, 4.2], { az: 10, el: 40, dist: 10, fov: 40 }) },
        { at: 63.5, move: lookAt([4.0, 1.1, 3.4], { az: 38, el: 36, dist: 9, fov: 40 }) },
        { at: 77, move: lookAt([4.2, 0.6, 2.4], { az: 20, el: 34, dist: 10, fov: 38 }) },
        { at: 82, move: pushIn(0.9) },
        { at: 89.5, move: lookAt([0, 0.3, 0.8], { az: -30, el: 40, dist: 13, fov: 40 }) },
        { at: 94, move: settle() },
      ]),
    [fps],
  );
  const shot = cameraAt(rig, frame, fps, { lens: { aperture: 0, maxBlur: 0, exposure: 1 }, alive: true });
  const solder = useMemo(() => createSolderMaskMaterial(), []);

  // streams
  const pain: Stream[] = [
    { path: NERVE, from: 0.4, to: 8.4, period: 1.4, dur: 2.0, color: P.electronAmber, gate: true },
    { path: NERVE, from: 37.6, to: 46.0, period: 0.9, dur: 2.0, color: P.electronAmber, gate: true },
    { path: NERVE, from: 78.4, to: 86.4, period: 1.0, dur: 2.0, color: P.electronAmber, gate: true },
    { path: NERVE, from: 87.0, to: 93.5, period: 0.8, dur: 1.8, color: P.enigGold, gate: true },
  ];
  const touch: Stream[] = [{ path: BYPASS, from: 57.8, to: 66.5, period: 0.7, dur: 2.2, color: P.clockCyan, r: 0.11 }, { path: BYPASS, from: 87.0, to: 93.5, period: 1.1, dur: 2.2, color: P.clockCyan, r: 0.1 }];
  const ps = pain.map((s) => streamBeads(t, s));
  const ts = touch.map((s) => streamBeads(t, s));
  const ledPain = Math.max(...ps.map((p) => p.arrive));
  const gold = goldAll(t);

  // opioid capacitor fill
  const fill = clamp(0.15 + 0.8 * seg(t, 67.8, 69.8) - 0.45 * seg(t, 71, 73.5) + 0.45 * seg(t, 83.9, 85.6), 0, 1);
  const fireI = t < 18 ? 2.2 + 0.6 * Math.sin(t * 17) + 0.3 * Math.sin(t * 7.3) : 0;
  const bellLit = seg(t, 88.2, 88.8);
  const labLit = (i: number) => seg(t, 19.0 + i * 0.4, 19.2 + i * 0.4);

  const traceGlow = mix("#000000", P.enigGold, gold);

  return (
    <>
      <Audio src={staticFile("audio/vo.wav")} />
      <FilmScene
        frame={frame}
        shot={shot}
        background={P.solderMaskDark}
        profile={COLOR_PROFILES.CINEMA_TEAL_ORANGE}
        hdri="studio"
        exposure={1}
        envIntensity={0.55}
        ao
        near={0.1}
        far={200}
      >
        <Fog />
        <CircuitAtmosphere />
        <KeyLight extent={9} keyPos={[-4, 9, 6]} keyIntensity={4.2} fill={0.85} rim="#00ff88" rimIntensity={0.15} />
        <ambientLight intensity={0.22} />

        {/* board */}
        <mesh position={[0, -0.15, 0]} receiveShadow material={solder}>
          <boxGeometry args={[22, 0.3, 22]} />
        </mesh>
        {/* silkscreen grid */}
        {Array.from({ length: 11 }, (_, i) => (
          <group key={"s" + i}>
            <mesh position={[-10 + i * 2, 0.003, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[0.02, 22]} />
              <meshBasicMaterial color="#1f5c3d" transparent opacity={0.5} />
            </mesh>
            <mesh position={[0, 0.003, -10 + i * 2]} rotation={[-Math.PI / 2, 0, 0]}>
              <planeGeometry args={[22, 0.02]} />
              <meshBasicMaterial color="#1f5c3d" transparent opacity={0.5} />
            </mesh>
          </group>
        ))}
        {DECOR.map((p, i) => (
          <Trace key={"d" + i} path={p} w={0.09} glow={traceGlow} glowI={gold * 0.9} />
        ))}

        {/* OTAK chip + LED */}
        <MicrochipBga />
        <mesh position={[0.95, 0.55, 0.95]}>
          <sphereGeometry args={[0.16, 18, 12]} />
          <meshStandardMaterial color="#331a00" emissive={P.electronAmber} emissiveIntensity={Math.max(ledPain, gold) * 4} toneMapped={false} />
        </mesh>
        <pointLight position={[0.95, 1.2, 0.95]} color={P.electronAmber} intensity={Math.max(ledPain, gold) * 6} distance={5} decay={2} />

        {/* nerve + gate + sensor */}
        <Trace path={NERVE} glow={mix(P.electronAmber, P.enigGold, gold)} glowI={0.25 + gold * 0.9} />
        <Trace path={BYPASS} w={0.1} glow={P.clockCyan} glowI={t > 57.6 && t < 67 ? 0.6 : 0.15 + gold * 0.4} />
        <Pad at={[-5.9, 3.6]} size={0.9} color={P.copperTraceBevel} glow={0.1} />
        <Pad at={[-5.9, 4.3]} size={0.5} color={P.clockCyan} glow={0.12} />
        <Gate t={t} />
        {ps.map((p) => p.beads)}
        {ts.map((p) => p.beads)}

        {/* c00–c01: fire near the finger sensor */}
        <Riser t={t} tin={-1} tout={17} at={[-6.6, 0, 2.4]}>
          <AssetModel id="stone-fire-pit-4136b0" assetType="prop" size={1.4} ground />
          <pointLight position={[0, 0.9, 0]} color="#ff7a1a" intensity={fireI} distance={6} decay={2} />
          <mesh position={[0, 0.55, 0]}>
            <coneGeometry args={[0.32, 0.9 + 0.12 * Math.sin(t * 13), 12]} />
            <meshBasicMaterial color="#ff8a1f" transparent opacity={0.85} toneMapped={false} />
          </mesh>
        </Riser>

        {/* c02: Cambridge lab — shelf, 3 family pins, broken gene chip */}
        <Riser t={t} tin={17.5} tout={30} at={[4.3, 0, -4.4]}>
          <AssetModel id="reagent-bottle-shelf-8fd723" assetType="prop" size={2.2} ground rotation={[0, -0.4, 0]} tint="#9fb8b0" roughness={0.75} metalness={0.1} />
        </Riser>
        {[[2.3, -2.2], [3.4, -1.9], [4.5, -2.2]].map(([x, z], i) => (
          <Riser key={"pin" + i} t={t} tin={18.6 + i * 0.4} tout={30} depth={1} at={[x, 0, z]}>
            <mesh position={[0, 0.25, 0]}>
              <cylinderGeometry args={[0.12, 0.12, 0.5, 16]} />
              <meshStandardMaterial color={P.tinSolder} metalness={0.9} roughness={0.25} />
            </mesh>
            <mesh position={[0, 0.6, 0]}>
              <sphereGeometry args={[0.17, 16, 12]} />
              <meshStandardMaterial color="#331a00" emissive={P.clockCyan} emissiveIntensity={labLit(i) * 3} toneMapped={false} />
            </mesh>
          </Riser>
        ))}
        {(() => {
          const d = seg(t, 25, 27, ease.smooth);
          const sink = seg(t, 31.6, 32.4);
          if (t < 25 || sink >= 1) return null;
          return (
            <group position={[3.4, lerp(3.2, 0.12, d) - sink * 1, -3.1]}>
              <mesh castShadow>
                <boxGeometry args={[2.0, 0.22, 1.2]} />
                <meshStandardMaterial color={P.siliconDie} metalness={0.6} roughness={0.22} emissive={P.clockCyan} emissiveIntensity={0.35} />
              </mesh>
              {/* the tiny door this gene builds, shown broken (red, tilted) */}
              <mesh position={[0.55, 0.32, 0]} rotation={[0, 0, 0.5 * seg(t, 27.4, 28.2)]}>
                <boxGeometry args={[0.6, 0.08, 0.16]} />
                <meshStandardMaterial color={P.alertRed} emissive={P.alertRed} emissiveIntensity={1.4} toneMapped={false} />
              </mesh>
              <pointLight position={[0, 0.9, 0.4]} color={P.clockCyan} intensity={2.2} distance={4} />
              <mesh position={[0, 0.1, 0]} rotation={[-Math.PI / 2, 0, 0]}>
                <ringGeometry args={[0.42, 0.54, 32]} />
                <meshBasicMaterial color={P.alertRed} toneMapped={false} transparent opacity={seg(t, 25.2, 25.6)} />
              </mesh>
            </group>
          );
        })()}

        {/* c04: tongue + bone pads crack, alarm bell stays silent */}
        <Pad at={[-3.8, -2.0]} size={0.9} color={P.tinSolder} />
        <Pad at={[-2.2, -3.2]} size={0.9} color={P.tinSolder} />
        <Crack at={[-3.8, -2.0]} t={t} t0={52.8} />
        <Crack at={[-2.2, -3.2]} t={t} t0={54.3} />
        <Riser t={t} tin={47.2} at={[-5.0, 0, -3.4]}>
          <AssetModel id="brass-service-bell-5677fb" assetType="prop" size={1.1} ground emissive={P.enigGold} emissiveIntensity={bellLit * 0.9} />
          <pointLight position={[0, 1, 0]} color={P.enigGold} intensity={bellLit * 4} distance={4} />
        </Riser>

        {/* c05: heat source on the touch line, opioid capacitor, naloxone vial */}
        <Riser t={t} tin={58} tout={67} at={[-6.6, 0, 5.2]}>
          <AssetModel id="table-candle-lantern-a7b5af" assetType="prop" size={1.0} ground />
          <pointLight position={[0, 0.8, 0]} color="#ffb060" intensity={1.6} distance={4} />
        </Riser>
        <Riser t={t} tin={62.5} at={[3.4, 0, 3.0]} depth={2}>
          <mesh position={[0, 0.7, 0]} castShadow>
            <cylinderGeometry args={[0.55, 0.55, 1.4, 32, 1, true]} />
            <meshPhysicalMaterial color="#b6f5cf" transparent opacity={0.28} roughness={0.1} transmission={0.4} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.05 + 0.65 * fill, 0]}>
            <cylinderGeometry args={[0.5, 0.5, 1.3 * fill + 0.01, 32]} />
            <meshStandardMaterial color={P.powerGreen} emissive={P.powerGreen} emissiveIntensity={1.1} toneMapped={false} />
          </mesh>
          <mesh position={[0, 1.45, 0]}>
            <cylinderGeometry args={[0.58, 0.58, 0.1, 32]} />
            <meshStandardMaterial color={P.tinSolder} metalness={0.9} roughness={0.2} />
          </mesh>
          <pointLight position={[0, 1.2, 0.8]} color={P.powerGreen} intensity={1.5 * fill} distance={4} />
        </Riser>
        <Riser t={t} tin={70.6} tout={77} at={[4.7, 0, 3.9]} depth={1.6}>
          <mesh position={[0, 0.45, 0]}>
            <cylinderGeometry args={[0.2, 0.2, 0.9, 20]} />
            <meshStandardMaterial color="#c084fc" emissive="#a855f7" emissiveIntensity={0.9} toneMapped={false} />
          </mesh>
        </Riser>

        {/* c06: new drug idea */}
        <Riser t={t} tin={75.3} tout={89} at={[5.6, 0, 1.4]}>
          <AssetModel id="medicine-cabinet-a9f13d" assetType="prop" size={1.8} ground rotation={[0, -0.9, 0]} />
        </Riser>

        <Dust t={t} />
      </FilmScene>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
            {CALLS.map((c, i) => (
              <Callout key={i} c={c} t={t} />
            ))}
            {TAGS.map((g, i) => {
              const o = Math.min(seg(t, g.at, g.at + 0.3), 1 - seg(t, g.to - 0.3, g.to));
              return o > 0.01 ? (
                <SafeLabel key={"g" + i} x={g.x} y={g.y} align="center" size={38} color={g.color ?? P.silkscreenWhite} weight={800} plate="rgba(2,12,7,0.8)" opacity={o} letterSpacing={2}>
                  {g.text}
                </SafeLabel>
              ) : null;
            })}
            <Subtitle words={WORDS} frame={frame} fps={fps} maxWords={4} size={52} activeColor={P.electronAmber} baseColor="#ffffff" plate="rgba(0,0,0,0.94)" position={1300} />
            <AudiraSignature seed="EP23-CIPA" outroSeconds={EP23_OUTRO_SECONDS} />
            <AudiraOutro seconds={EP23_OUTRO_SECONDS} />
      </AbsoluteFill>
    </>
  );
};
