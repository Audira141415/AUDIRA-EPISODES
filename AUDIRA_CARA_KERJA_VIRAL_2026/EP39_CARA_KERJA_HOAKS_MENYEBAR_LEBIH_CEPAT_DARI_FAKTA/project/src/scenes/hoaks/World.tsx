// EP39 world: BROADCASTFORGE virtual news studio (kit) plus episode set pieces placed around it —
// the share tree of smartphones (red hoaks vs blue fakta), the riset wall, the kebaruan station (left),
// the emosi station with the giant phone and share button (right), the bot / human / algoritma station
// (front), and the UU ITE desk props. No real faces, no platform or station logos. Every event reads CUE.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AssetCharacter } from "../../core/assets/AssetCharacter.tsx";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { SceneText } from "../../core/polish/Drei.tsx";
import { BroadcastCurvedScreen3D } from "../../kits/broadcastforge/scene/BroadcastCurvedScreen3D.tsx";
import { VirtualNewsStudio3D } from "../../kits/broadcastforge/scene/VirtualNewsStudio3D.tsx";
import { CUE } from "./cues.ts";
import { camDist, type Pose } from "./rig.ts";
import { CUTS, clamp01, easeOutBack, mix, ss, within } from "./timing.ts";

export const HOAX = "#FF3B3B";
export const FACT = "#29B6FF";
export const AMBER = "#FFA000";
const IVORY = "#F4EBD6";
const NAVY = "#0B2545";

type V3 = [number, number, number];
const pop = (t: number, at: number, d = 0.35) => easeOutBack(clamp01((t - at) / d));

// ---- studio (kit) -----------------------------------------------------------------------------
export const Studio: React.FC<{ f: number }> = ({ f }) => (
  <>
    <VirtualNewsStudio3D f={f} />
    <BroadcastCurvedScreen3D f={f} />
  </>
);

// round set podium under each station
const Podium: React.FC<{ p: V3; r?: number; glow?: string }> = ({ p, r = 1.25, glow = "#00E5FF" }) => (
  <group position={p}>
    <mesh position={[0, 0.04, 0]} receiveShadow castShadow>
      <cylinderGeometry args={[r, r * 1.04, 0.08, 64]} />
      <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.5} />
    </mesh>
    <mesh position={[0, 0.085, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <ringGeometry args={[r - 0.06, r - 0.02, 96]} />
      <meshBasicMaterial color={glow} toneMapped={false} />
    </mesh>
  </group>
);

// thin link between two points, grown by k
const Link: React.FC<{ a: V3; b: V3; k: number; color: string }> = ({ a, b, k, color }) => {
  const { mid, len, quat } = useMemo(() => {
    const va = new THREE.Vector3(...a), vb = new THREE.Vector3(...b);
    const dir = vb.clone().sub(va);
    const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.clone().normalize());
    return { mid: va, len: dir.length(), quat: q };
  }, [a, b]);
  if (k <= 0.001) return null;
  const l = len * k;
  const dir = new THREE.Vector3(0, 1, 0).applyQuaternion(quat);
  const c = mid.clone().add(dir.multiplyScalar(l / 2));
  return (
    <mesh position={[c.x, c.y, c.z]} quaternion={quat}>
      <cylinderGeometry args={[0.012, 0.012, l, 8]} />
      <meshBasicMaterial color={color} toneMapped={false} />
    </mesh>
  );
};

// ---- share tree: 1 -> 3 -> 9 phones per side ---------------------------------------------------
type Node = { p: V3; parent: number; g: number; main: boolean };
const buildTree = (x: number): Node[] => {
  const nodes: Node[] = [{ p: [x, 0.42, 3.6], parent: -1, g: 0, main: true }];
  for (let i = 0; i < 3; i++) {
    const a = -Math.PI / 2 + (i - 1) * 1.25;
    nodes.push({ p: [x + Math.cos(a) * 0.45 * (i === 1 ? 0 : 1), 1.05, 3.6 + Math.sin(a + Math.PI) * 0.35 * (i === 1 ? 0 : 0.6)], parent: 0, g: 1, main: i === 1 });
  }
  for (let i = 0; i < 3; i++) {
    const par = 1 + i;
    const pp = nodes[par].p;
    for (let j = 0; j < 3; j++) {
      const ox = (i - 1) * 0.62 + (j - 1) * 0.21;
      const oz = (j - 1) * 0.28;
      nodes.push({ p: [x + ox, 1.7 + (j === 1 ? 0.12 : 0), pp[2] + oz], parent: par, g: 2, main: i === 1 && j === 1 });
    }
  }
  return nodes;
};
const RED_TREE = buildTree(-1.0);
const BLUE_TREE = buildTree(1.0);

// reveal time per node; Infinity = hidden
const redAt = (n: Node, i: number) => (n.g === 0 ? 0.3 : n.g === 1 ? CUE.tujuhPuluh + 0.12 * i : 1.9 + 0.11 * i);
const blueAtOpen = (n: Node) => (!n.main ? Infinity : n.g === 0 ? 0.3 : n.g === 1 ? CUE.fakta : 5.0);
const blueAtClose = (n: Node, i: number) => (n.main && n.g < 2 ? 0 : CUE.menang - 0.3 + 0.08 * i);

const Phone: React.FC<{ p: V3; k: number; color: string; dim: number }> = ({ p, k, color, dim }) => {
  if (k <= 0.01) return null;
  const glow = mix(1.4, 0.05, dim);
  return (
    <group position={p} scale={Math.max(0.001, k)}>
      <AssetModel id="smartphone-5f05e5" assetType="ultra" size={0.36} ground={false} tint={dim > 0.5 ? "#5a6070" : "#20242c"} emissive={color} emissiveIntensity={glow * 0.35} roughness={0.35} metalness={0.4} />
      <mesh position={[0, 0, 0.012]}>
        <planeGeometry args={[0.14, 0.3]} />
        <meshBasicMaterial color={dim > 0.5 ? "#3a3f4a" : color} toneMapped={false} transparent opacity={mix(0.9, 0.5, dim)} />
      </mesh>
    </group>
  );
};

export const ShareTree: React.FC<{ t: number }> = ({ t }) => {
  const open = within(t, -1, 7.7);
  const close = within(t, 72.3, 99);
  if (open <= 0.01 && close <= 0.01) return null;
  const closing = close > 0.01;
  const vis = closing ? close : open;
  // closing: red tree greys out on "tahan", blue tree blooms on "menang"
  const redDim = closing ? ss(CUE.tahan, CUE.tahan + 0.8, t) : 0;
  const red = RED_TREE.map((n, i) => ({ n, k: closing ? 1 : pop(t, redAt(n, i)) }));
  const blue = BLUE_TREE.map((n, i) => {
    const at = closing ? blueAtClose(n, i) : blueAtOpen(n);
    return { n, k: Number.isFinite(at) ? pop(t, at) : 0 };
  });
  return (
    <group scale={[1, Math.max(0.001, vis), 1]}>
      <Podium p={[-1.0, 0, 3.6]} r={1.0} glow={HOAX} />
      <Podium p={[1.0, 0, 3.6]} r={1.0} glow={FACT} />
      {red.map(({ n, k }, i) => (
        <React.Fragment key={`r${i}`}>
          {n.parent >= 0 ? <Link a={RED_TREE[n.parent].p} b={n.p} k={k} color={redDim > 0.5 ? "#555b66" : HOAX} /> : null}
          <Phone p={n.p} k={k} color={HOAX} dim={redDim} />
        </React.Fragment>
      ))}
      {blue.map(({ n, k }, i) => (
        <React.Fragment key={`b${i}`}>
          {n.parent >= 0 ? <Link a={BLUE_TREE[n.parent].p} b={n.p} k={k} color={FACT} /> : null}
          <Phone p={n.p} k={k} color={FACT} dim={0} />
        </React.Fragment>
      ))}
    </group>
  );
};

// ---- wall boards (riset s1, UU ITE s5) ---------------------------------------------------------
const WALL_Z = -1.92;
const Board: React.FC<{ k: number; children: React.ReactNode }> = ({ k, children }) => {
  if (k <= 0.01) return null;
  return (
    <group position={[0, 2.22, WALL_Z]} scale={[1, Math.max(0.001, k), 1]}>
      <mesh position={[0, 0, -0.02]}>
        <planeGeometry args={[3.5, 1.45]} />
        <meshBasicMaterial color="#060b14" transparent opacity={0.92} />
      </mesh>
      <mesh position={[0, -0.73, -0.01]}>
        <planeGeometry args={[3.5, 0.03]} />
        <meshBasicMaterial color="#00E5FF" toneMapped={false} />
      </mesh>
      {children}
    </group>
  );
};

const BARS: { label: string; at: number }[] = [
  { label: "JAUH", at: CUE.jauh },
  { label: "CEPAT", at: CUE.cepat },
  { label: "LUAS", at: CUE.banyak },
];

export const RisetWall: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUE.jawaban, CUTS[2] + 0.2);
  const intro = ss(CUE.jawaban, CUE.jawaban + 0.5, t) * (1 - ss(CUE.hasil - 0.3, CUE.hasil, t));
  const bars = ss(CUE.hasil - 0.2, CUE.hasil + 0.3, t);
  const count = Math.round(126000 * ss(CUE.angka, CUE.angka + 1.1, t));
  return (
    <>
      <Board k={k}>
        <group visible={intro > 0.02}>
          <SceneText position={[0, 0.42, 0]} fontSize={0.2} color={AMBER} anchorX="center" anchorY="middle" fillOpacity={intro}>RISET BESAR</SceneText>
          <SceneText position={[0, 0.05, 0]} fontSize={0.38} color={IVORY} anchorX="center" anchorY="middle" fillOpacity={intro * ss(CUE.angka - 0.1, CUE.angka + 0.2, t)}>
            {`${count.toLocaleString("id-ID")} KABAR`}
          </SceneText>
          <SceneText position={[0, -0.4, 0]} fontSize={0.24} color={FACT} anchorX="center" anchorY="middle" fillOpacity={intro * ss(CUE.sebelas - 0.1, CUE.sebelas + 0.3, t)}>11 TAHUN · 2006–2017</SceneText>
        </group>
        <group visible={bars > 0.02}>
          {BARS.map((b, i) => {
            const y = 0.42 - i * 0.42;
            const kr = ss(b.at - 0.2, b.at + 0.6, t);
            const kb = ss(b.at - 0.2, b.at + 0.9, t);
            return (
              <group key={b.label} position={[0, y, 0]}>
                <SceneText position={[-1.6, 0, 0.01]} fontSize={0.15} color={IVORY} anchorX="left" anchorY="middle" fillOpacity={bars}>{b.label}</SceneText>
                <mesh position={[-0.75 + 1.1 * kr, 0.07, 0.01]} scale={[Math.max(0.001, kr), 1, 1]}>
                  <planeGeometry args={[2.2, 0.12]} />
                  <meshBasicMaterial color={HOAX} toneMapped={false} />
                </mesh>
                <mesh position={[-0.75 + 0.55 * kb, -0.08, 0.01]} scale={[Math.max(0.001, kb), 1, 1]}>
                  <planeGeometry args={[1.1, 0.12]} />
                  <meshBasicMaterial color={FACT} toneMapped={false} />
                </mesh>
              </group>
            );
          })}
        </group>
      </Board>
      {/* desk monitor while the riset runs */}
      {k > 0.01 ? (
        <group position={[0.75, 1.26, 0.62]} rotation={[0, -0.35, 0]} scale={Math.max(0.001, pop(t, CUE.riset))}>
          <AssetModel id="desk-monitor-32cfce" size={0.62} ground roughness={0.4} />
        </group>
      ) : null}
    </>
  );
};

export const LawWall: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUE.indonesia - 0.1, CUTS[6] + 0.3);
  if (k <= 0.01) return null;
  const a = ss(CUE.indonesia, CUE.indonesia + 0.4, t);
  const b = ss(CUE.pasal - 0.1, CUE.pasal + 0.3, t);
  const c = ss(CUE.diperbarui - 0.1, CUE.diperbarui + 0.3, t);
  return (
    <>
      <Board k={k}>
        <SceneText position={[0, 0.42, 0]} fontSize={0.2} color={AMBER} anchorX="center" anchorY="middle" fillOpacity={a}>DI INDONESIA</SceneText>
        <SceneText position={[0, 0.05, 0]} fontSize={0.27} maxWidth={3.2} color={IVORY} anchorX="center" anchorY="middle" fillOpacity={b}>PASAL 28 UU ITE</SceneText>
        <SceneText position={[0, -0.4, 0]} fontSize={0.17} maxWidth={3.2} color={FACT} anchorX="center" anchorY="middle" fillOpacity={c}>DIPERBARUI · UU NO. 1/2024</SceneText>
      </Board>
      {/* desk props: rulebook, balance scale, shield */}
      <group position={[-0.62, 1.26, 0.6]} rotation={[0, 0.3, 0]} scale={Math.max(0.001, pop(t, CUE.menyebarkan))}>
        <AssetModel id="core-rulebook-4aedc7" assetType="prop" size={0.36} ground />
      </group>
      <group position={[0, 1.26, 0.55]} scale={Math.max(0.001, pop(t, CUE.pasal))}>
        <AssetModel id="gold-balance-scale-66497b" assetType="prop" size={0.5} ground />
      </group>
      <group position={[0.62, 1.26, 0.6]} rotation={[0, -0.3, 0]} scale={Math.max(0.001, pop(t, CUE.ite))}>
        <AssetModel id="kite-shield-343e62" assetType="prop" size={0.42} ground tint={FACT} metalness={0.5} roughness={0.35} />
      </group>
    </>
  );
};

// ---- s2 kebaruan station (left) ---------------------------------------------------------------
const Bubble: React.FC<{ p: V3; k: number; size: number; color: string; glow: number; label: string; fs: number; rot?: number }> = ({ p, k, size, color, glow, label, fs, rot = 0 }) => {
  if (k <= 0.01) return null;
  return (
    <group position={p} rotation={[0, rot, 0]} scale={Math.max(0.001, k)}>
      <AssetModel id="speech-bubble-c51606" assetType="prop" size={size} ground={false} tint={color} emissive={color} emissiveIntensity={glow} roughness={0.4} />
      <SceneText position={[0, size * 0.08, 0.06]} fontSize={fs} color="#0a0d12" anchorX="center" anchorY="middle">{label}</SceneText>
    </group>
  );
};

export const NoveltyStation: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUTS[2] - 0.6, CUTS[3] + 0.4);
  if (k <= 0.01) return null;
  const old = pop(t, CUE.kebaruan) * (1 - 0.35 * ss(CUE.baru, CUE.baru + 0.5, t));
  const neu = pop(t, CUE.baru - 0.05, 0.4);
  const pulse = 1 + 0.06 * Math.sin(t * 7) * ss(CUE.baru, CUE.baru + 0.5, t);
  const brain = pop(t, CUE.otak, 0.5);
  const val = ss(CUE.berharga - 0.1, CUE.berharga + 0.4, t);
  return (
    <group position={[-4.5, 0, 2.5]} scale={[1, Math.max(0.001, k), 1]}>
      <Podium p={[0, 0, 0]} r={1.35} />
      <AssetCharacter id="salaryman-commuter-4170c1" clip={t > CUE.baru ? "Point" : "Idle"} size={1.75} ground position={[0, 0.08, 0]} rotation={[0, 0.25, 0]} />
      <Bubble p={[-1.0, 2.05, 0.1]} k={old} size={0.75} color="#7d8593" glow={0.05} label="LAMA" fs={0.13} rot={0.2} />
      <Bubble p={[1.0, 2.25, 0.2]} k={neu * pulse} size={1.0} color={HOAX} glow={0.9} label="BARU!" fs={0.17} rot={-0.2} />
      {brain > 0.01 ? (
        <group position={[0, 2.25, 0.1]} scale={Math.max(0.001, brain)}>
          <AssetModel id="brain-coral-head-7db21a" assetType="prop" size={0.55} ground={false} tint="#f29bb0" emissive="#ff6f91" emissiveIntensity={0.25 + 0.6 * val} roughness={0.6} />
          <SceneText position={[0, 0.48, 0]} fontSize={0.14} color={AMBER} anchorX="center" anchorY="middle" fillOpacity={val}>INFO BARU = BERHARGA</SceneText>
        </group>
      ) : null}
    </group>
  );
};

// ---- s3 emosi station (right) -----------------------------------------------------------------
const EMO: { label: string; at: number; p: V3 }[] = [
  { label: "TAKUT", at: CUE.takut, p: [-0.95, 1.85, 0.35] },
  { label: "JIJIK", at: CUE.jijik, p: [0.95, 1.6, 0.35] },
  { label: "TERKEJUT", at: CUE.terkejut, p: [0.95, 0.85, 0.45] },
];

export const EmotionStation: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUTS[3] - 0.6, CUTS[4] + 0.4);
  if (k <= 0.01) return null;
  const phone = pop(t, CUE.emosi - 0.4, 0.5);
  const press = ss(CUE.bagikan - 0.08, CUE.bagikan, t) * (1 - ss(CUE.bagikan + 0.25, CUE.bagikan + 0.5, t));
  const wave = clamp01((t - CUE.bagikan) / 1.2);
  const btn = pop(t, CUE.jari - 0.3, 0.45);
  const shake = t > CUE.balasan ? 0.02 * Math.sin(t * 30) * (1 - ss(CUE.emosi2, CUE.emosi2 + 1, t)) : 0;
  return (
    <group position={[4.5, 0, 2.5]} scale={[1, Math.max(0.001, k), 1]}>
      <Podium p={[0, 0, 0.3]} r={1.45} glow={HOAX} />
      <group position={[shake, 0.08, -0.15]} scale={Math.max(0.001, phone)}>
        <AssetModel id="smartphone-5f05e5" assetType="ultra" size={1.8} ground tint="#1d2129" roughness={0.3} metalness={0.5} />
        <mesh position={[0, 0.9, 0.05]}>
          <planeGeometry args={[0.72, 1.5]} />
          <meshBasicMaterial color="#1a0608" toneMapped={false} />
        </mesh>
        <SceneText position={[0, 1.35, 0.06]} fontSize={0.11} color={HOAX} anchorX="center" anchorY="middle">KABAR VIRAL</SceneText>
        <SceneText position={[0, 1.05, 0.06]} fontSize={0.075} color={IVORY} anchorX="center" anchorY="middle" maxWidth={0.62} textAlign="center">BALASAN PENUH EMOSI</SceneText>
      </group>
      {EMO.map((e) => {
        const ke = pop(t, e.at, 0.4);
        if (ke <= 0.01) return null;
        return (
          <group key={e.label} position={[e.p[0], e.p[1] + 0.03 * Math.sin(t * 3 + e.at), e.p[2]]} scale={Math.max(0.001, ke)}>
            <AssetModel id="emoji-reaction-bubble-3e0321" assetType="prop" size={0.42} ground={false} roughness={0.45} />
            <SceneText position={[0, -0.32, 0.05]} fontSize={0.12} color={AMBER} anchorX="center" anchorY="middle">{e.label}</SceneText>
          </group>
        );
      })}
      {/* share button on a pedestal */}
      {btn > 0.01 ? (
        <group position={[0, 0, 1.0]} scale={Math.max(0.001, btn)}>
          <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
            <cylinderGeometry args={[0.18, 0.22, 0.9, 32]} />
            <meshStandardMaterial color={NAVY} roughness={0.35} metalness={0.5} />
          </mesh>
          <group position={[0, 0.9 - 0.03 * press, 0]}>
            <AssetModel id="push-button-979dc6" assetType="prop" size={0.42} ground tint={HOAX} emissive={HOAX} emissiveIntensity={0.4 + 1.2 * press} />
          </group>
          <SceneText position={[0, 1.18, 0]} fontSize={0.1} color={IVORY} anchorX="center" anchorY="middle">BAGIKAN</SceneText>
          {wave > 0 && wave < 1 ? (
            <mesh position={[0, 0.94, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.3 + 2.6 * wave}>
              <torusGeometry args={[0.5, 0.025, 8, 64]} />
              <meshBasicMaterial color={HOAX} toneMapped={false} transparent opacity={1 - wave} />
            </mesh>
          ) : null}
        </group>
      ) : null}
    </group>
  );
};

// ---- s4 bot vs humans + algoritma (front) -----------------------------------------------------
const Rise: React.FC<{ x: number; z: number; t: number; t0: number; color: string; period: number }> = ({ x, z, t, t0, color, period }) => {
  if (t < t0) return null;
  const u = ((t - t0) % period) / period;
  return (
    <group position={[x, 1.9 + u * 1.1, z]} scale={0.6 + 0.4 * Math.sin(u * Math.PI)}>
      <AssetModel id="speech-bubble-c51606" assetType="prop" size={0.3} ground={false} tint={color} emissive={color} emissiveIntensity={0.9 * (1 - u)} />
    </group>
  );
};

const STUDENTS: { id: string; x: number; clip: "Idle" | "Wave" | "Cheer"; ry: number }[] = [
  { id: "graduate-student-945ef0", x: 0.55, clip: "Wave", ry: 0.1 },
  { id: "student-in-a-hoodie-7c8223", x: 1.3, clip: "Idle", ry: -0.15 },
  { id: "student-with-backpack-65d2b4", x: 2.05, clip: "Cheer", ry: -0.35 },
];

export const BotStation: React.FC<{ t: number }> = ({ t }) => {
  const k = within(t, CUTS[4] - 0.4, CUTS[5] + 0.35);
  if (k <= 0.01) return null;
  const robot = pop(t, CUE.bot - 0.5, 0.5);
  const humans = pop(t, CUE.ternyata - 0.2, 0.5);
  const ring = ss(CUE.algoritma - 0.1, CUE.algoritma + 0.8, t);
  const bubble = ss(CUE.menyodorkan - 0.2, CUE.menyodorkan + 0.8, t);
  const botLabel = ss(CUE.ternyata, CUE.ternyata + 0.4, t) * (1 - ss(CUE.hoaksMenang - 0.3, CUE.hoaksMenang, t));
  return (
    <group position={[0, 0, 6.5]} scale={[1, Math.max(0.001, k), 1]}>
      <Podium p={[-1.25, 0, 0]} r={0.85} glow="#00E5FF" />
      <Podium p={[1.3, 0, 0]} r={1.35} glow={HOAX} />
      <group scale={Math.max(0.001, robot)} position={[-1.25, 0.08, 0]}>
        <AssetCharacter id="service-robot-93f82e" clip="Idle" size={1.45} ground rotation={[0, 0.35, 0]} />
      </group>
      {/* bot: red and blue rise at the same pace */}
      {t > CUE.ternyata && t < CUE.hoaksMenang + 0.5 ? (
        <>
          <Rise x={-1.55} z={0} t={t} t0={CUE.ternyata} color={HOAX} period={1.3} />
          <Rise x={-0.95} z={0} t={t} t0={CUE.ternyata} color={FACT} period={1.3} />
        </>
      ) : null}
      <SceneText position={[-1.25, 2.95, 0]} fontSize={0.15} color={IVORY} anchorX="center" anchorY="middle" fillOpacity={botLabel}>BOT: SAMA CEPAT</SceneText>
      {STUDENTS.map((s, i) => (
        <group key={s.id} scale={Math.max(0.001, humans)} position={[s.x, 0.08, 0.05 * i]}>
          <AssetCharacter id={s.id} clip={s.clip} size={1.62} ground offset={i * 0.4} rotation={[0, s.ry, 0]} />
        </group>
      ))}
      {/* humans push hoaks: red bubbles rise faster after "hoaks menang" */}
      {STUDENTS.map((s, i) => (
        <Rise key={`r${i}`} x={s.x} z={0.05 * i} t={t} t0={CUE.hoaksMenang + 0.15 * i} color={HOAX} period={0.85 + 0.1 * i} />
      ))}
      {/* algoritma ring orbits the human group */}
      {ring > 0.01 ? (
        <group position={[1.3, 0.3 + 1.6 * ring, 0]} rotation={[Math.PI / 2 - 0.25, 0, t * 0.8]}>
          <mesh scale={Math.max(0.001, ring)}>
            <torusGeometry args={[1.25, 0.035, 12, 96]} />
            <meshBasicMaterial color={AMBER} toneMapped={false} />
          </mesh>
        </group>
      ) : null}
      {bubble > 0.01 ? (
        <>
          <mesh position={[1.3, 0.95, 0]} scale={0.3 + 0.75 * bubble}>
            <sphereGeometry args={[1.5, 48, 32]} />
            <meshPhysicalMaterial color={FACT} transparent opacity={0.16 * bubble} roughness={0.1} metalness={0} transmission={0} depthWrite={false} />
          </mesh>
          <SceneText position={[1.3, 2.2, 0.6]} fontSize={0.14} color={FACT} anchorX="center" anchorY="middle" fillOpacity={bubble}>GELEMBUNG FILTER</SceneText>
        </>
      ) : null}
    </group>
  );
};

// ---- light rig: key follows the camera target, mood per scene blended across cuts -------------
type Mood = { key: string; keyI: number; dir: [number, number, number]; fill: number; fillColor: string; spot: number; spotColor: string; rim: number };
const MOODS: Mood[] = [
  { key: "#e8f0ff", keyI: 2.3, dir: [-0.5, 0.85, 0.35], fill: 0.55, fillColor: "#bcd0ec", spot: 12, spotColor: "#ffd2d2", rim: 0.9 },
  { key: "#dfeaff", keyI: 2.1, dir: [0.3, 0.9, 0.5], fill: 0.6, fillColor: "#c6d6ee", spot: 8, spotColor: "#cfe6ff", rim: 0.7 },
  { key: "#fff0e0", keyI: 2.4, dir: [-0.6, 0.8, 0.4], fill: 0.5, fillColor: "#c9d3e4", spot: 14, spotColor: "#ffd9b0", rim: 0.8 },
  { key: "#ffe2e2", keyI: 2.2, dir: [0.6, 0.8, 0.4], fill: 0.45, fillColor: "#d6c4cc", spot: 15, spotColor: "#ff9a9a", rim: 1.0 },
  { key: "#e4eeff", keyI: 2.3, dir: [-0.4, 0.85, 0.45], fill: 0.55, fillColor: "#c2d2ea", spot: 13, spotColor: "#ffe0a0", rim: 0.9 },
  { key: "#eaf2ff", keyI: 2.2, dir: [0.35, 0.9, 0.5], fill: 0.6, fillColor: "#c8d8f0", spot: 10, spotColor: "#d6ecff", rim: 0.7 },
  { key: "#eef6ff", keyI: 2.4, dir: [-0.3, 0.9, 0.45], fill: 0.6, fillColor: "#c6dcf4", spot: 13, spotColor: "#bfe6ff", rim: 0.9 },
];
const blendMood = (t: number): Mood => {
  let m = MOODS[0];
  for (let i = 1; i < MOODS.length; i++) {
    const k = ss(CUTS[i] - 0.9, CUTS[i] + 0.9, t);
    if (k <= 0) break;
    const n = MOODS[i];
    const c = (a: string, b: string) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), k).getHexString();
    m = {
      key: c(m.key, n.key), keyI: mix(m.keyI, n.keyI, k),
      dir: [mix(m.dir[0], n.dir[0], k), mix(m.dir[1], n.dir[1], k), mix(m.dir[2], n.dir[2], k)],
      fill: mix(m.fill, n.fill, k), fillColor: c(m.fillColor, n.fillColor),
      spot: mix(m.spot, n.spot, k), spotColor: c(m.spotColor, n.spotColor), rim: mix(m.rim, n.rim, k),
    };
  }
  return m;
};

export const LightRig: React.FC<{ pose: Pose; t: number; bg: string }> = ({ pose, t, bg }) => {
  const m = blendMood(t);
  const d = camDist(pose);
  const tg = pose.target;
  const target = useMemo(() => new THREE.Object3D(), []);
  const spotTarget = useMemo(() => new THREE.Object3D(), []);
  target.position.set(tg[0], 0, tg[2]);
  target.updateMatrixWorld();
  spotTarget.position.set(tg[0], 0, tg[2]);
  spotTarget.updateMatrixWorld();
  const L = Math.hypot(...m.dir);
  const far = 30;
  const kp: V3 = [tg[0] + (m.dir[0] / L) * far, (m.dir[1] / L) * far, tg[2] + (m.dir[2] / L) * far];
  const ext = Math.max(2.5, d * 0.75);
  return (
    <>
      <primitive object={target} />
      <primitive object={spotTarget} />
      <directionalLight position={kp} target={target} color={m.key} intensity={m.keyI} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext} shadow-camera-near={1} shadow-camera-far={70} />
      <hemisphereLight args={[m.fillColor, "#1a2030", m.fill]} />
      {/* broadcast rims: cyan from behind-left, red from behind-right */}
      <directionalLight position={[tg[0] - 6, 5, tg[2] - 9]} color="#00E5FF" intensity={m.rim} />
      <directionalLight position={[tg[0] + 7, 3, tg[2] - 6]} color="#ff4a4a" intensity={m.rim * 0.55} />
      {m.spot > 0.5 ? <spotLight position={[tg[0], 7, tg[2] + 1.5]} target={spotTarget} angle={0.3 + Math.min(0.25, d * 0.012)} penumbra={0.85} intensity={m.spot} decay={1.6} distance={34} color={m.spotColor} /> : null}
      <fog attach="fog" args={[bg, d * 0.9 + 2, d * 2.3 + 10]} />
    </>
  );
};
