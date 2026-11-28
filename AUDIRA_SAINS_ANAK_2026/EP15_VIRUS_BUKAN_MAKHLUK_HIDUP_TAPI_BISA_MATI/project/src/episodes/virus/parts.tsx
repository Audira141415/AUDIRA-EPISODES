// EP15 Virus Bukan Makhluk Hidup, Tapi Bisa Mati — procedural cast (NANOFORGE recipe: glossy glass-like particles, rim-lit, dark field).
// The GLB catalog has no virus, cell, bacterium, soap molecule, tobacco leaf or globe (checked 2026-11-25 and 2026-11-27):
// micro subjects are meshPhysical meshes built here, never Points/boxes. Human-scale props are GLB (microscope, flask, sink).
import React, { useMemo } from "react";
import * as THREE from "three";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { NANO_PALETTE as P } from "../../kits/nanoforge/lib/palette";
import { brownianDrift, membranePulse } from "../../kits/nanoforge/core/motion";
import { hash } from "../../kits/nanoforge/core/noise";
import { FONT } from "../../core/type/fonts.ts";
import type { V3 } from "./timeline.ts";

// ---------------------------------------------------------------- geometry helpers
const noise3 = (x: number, y: number, z: number, s: number) =>
  Math.sin(x + s) * Math.sin(y * 1.31 + s * 2.1) * Math.sin(z * 0.87 + s * 3.3) +
  0.5 * Math.sin(x * 2.3 + s * 5.1) * Math.sin(y * 2.1 + s * 1.7) * Math.sin(z * 2.6 + s * 0.3) +
  0.25 * Math.sin(x * 5.1 + y * 4.3 + s) * Math.sin(z * 4.7 - s);

const cache = new Map<string, unknown>();
export const cached = <T,>(key: string, make: () => T): T => {
  let g = cache.get(key) as T | undefined;
  if (!g) {
    g = make();
    cache.set(key, g);
  }
  return g;
};

/** Unit sphere with seeded bumps so membranes never read as smooth plastic. */
export const bumpyGeo = (seed: number, amp = 0.06, freq = 5, detail = 5) =>
  cached(`b${seed}|${amp}|${freq}|${detail}`, () => {
    let g: THREE.BufferGeometry = new THREE.IcosahedronGeometry(1, detail);
    g.deleteAttribute("normal");
    g.deleteAttribute("uv");
    g = mergeVertices(g);
    const p = g.attributes.position as THREE.BufferAttribute;
    const v = new THREE.Vector3();
    for (let i = 0; i < p.count; i++) {
      v.fromBufferAttribute(p, i).normalize();
      v.multiplyScalar(1 + amp * noise3(v.x * freq, v.y * freq, v.z * freq, seed));
      p.setXYZ(i, v.x, v.y, v.z);
    }
    g.computeVertexNormals();
    return g;
  });

const UP = new THREE.Vector3(0, 1, 0);
export const quatTo = (d: readonly number[]) => new THREE.Quaternion().setFromUnitVectors(UP, new THREE.Vector3(d[0], d[1], d[2]).normalize());
export const drift = (f: number, seed: number, a = 0.1): V3 => [brownianDrift(f, 0.02, a, seed), brownianDrift(f, 0.025, a, seed + 1.7), brownianDrift(f, 0.018, a * 0.6, seed + 3.1)];

/** n directions spread evenly over a sphere (Fibonacci), rotated by seed. */
export const fib = (n: number, seed = 0): V3[] =>
  cached(`fib${n}|${seed}`, () =>
    Array.from({ length: n }, (_, i) => {
      const y = 1 - ((i + 0.5) / n) * 2;
      const r = Math.sqrt(1 - y * y);
      const a = i * 2.39996 + seed * 1.3;
      return [Math.cos(a) * r, y, Math.sin(a) * r] as V3;
    }),
  );

const UNIT_CYL = cached("ucyl", () => new THREE.CylinderGeometry(1, 1, 1, 12, 1));
const UNIT_SPH = cached("usph", () => new THREE.SphereGeometry(1, 28, 20));
const ICO = cached("ico1", () => new THREE.IcosahedronGeometry(1, 1));
const ICO0 = cached("ico0", () => new THREE.IcosahedronGeometry(1, 0));

/** Stick from a to b (radius r). */
export const Stick: React.FC<{ a: V3; b: V3; r: number; mat: THREE.Material }> = ({ a, b, r, mat }) => {
  const d: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]];
  const len = Math.hypot(d[0], d[1], d[2]);
  if (len < 1e-4) return null;
  return <mesh geometry={UNIT_CYL} material={mat} position={[(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2]} quaternion={quatTo(d)} scale={[r, len, r]} />;
};

// ---------------------------------------------------------------- materials (roughness <= 0.16, clearcoatRoughness <= 0.06, transmission ~0.4)
export const glass = (color: string, emissive = color, ei = 0.18, transmission = 0.4) =>
  new THREE.MeshPhysicalMaterial({
    color, roughness: 0.12, metalness: 0, transmission, thickness: 0.8, ior: 1.42, clearcoat: 1, clearcoatRoughness: 0.05,
    iridescence: 0.35, iridescenceIOR: 1.3, envMapIntensity: 1.4, emissive: new THREE.Color(emissive), emissiveIntensity: ei,
  });
const glow = (color: string, ei = 1.6) =>
  new THREE.MeshPhysicalMaterial({ color, emissive: new THREE.Color(color), emissiveIntensity: ei, roughness: 0.1, clearcoat: 1, clearcoatRoughness: 0.04 });

const MAT = cached("mats", () => ({
  soapHead: glass(P.thymineCyan, P.thymineCyan, 0.55, 0.2),
  soapTail: glass(P.lipidAmber, P.adenineGold, 0.35, 0.1),
  bubble: new THREE.MeshPhysicalMaterial({
    color: "#ffffff", roughness: 0.02, transmission: 1, thickness: 0.05, ior: 1.33, iridescence: 1, iridescenceIOR: 1.35,
    iridescenceThicknessRange: [200, 600], clearcoat: 1, clearcoatRoughness: 0.02, envMapIntensity: 2, transparent: true, opacity: 0.9,
  }),
  mini: new THREE.MeshPhysicalMaterial({ color: P.adenineGold, emissive: new THREE.Color("#ff9f1c"), emissiveIntensity: 0.7, roughness: 0.12, metalness: 0.2, clearcoat: 1, clearcoatRoughness: 0.04, flatShading: true }),
  miniKnob: glow("#ff3ec8", 1.8),
  rna: glow("#ff3ec8", 2.2),
  bact: glass("#34d399", "#10b981", 0.3),
  bactRed: glass("#ff4d5e", "#ff1a2a", 0.5, 0.2),
  flag: glow("#a7f3d0", 0.6),
  mito: glow("#ff8a3d", 1.4),
  nucleus: glass(P.cytosineViolet, P.cytosineViolet, 0.55, 0.2),
  ceramic: new THREE.MeshPhysicalMaterial({ color: "#f1f5f9", roughness: 0.28, clearcoat: 1, clearcoatRoughness: 0.06, sheen: 0.4, sheenColor: new THREE.Color("#e0f2fe") }),
  beaker: new THREE.MeshPhysicalMaterial({ color: "#e0f7ff", roughness: 0.04, transmission: 0.95, thickness: 0.1, ior: 1.5, clearcoat: 1, clearcoatRoughness: 0.02, side: THREE.DoubleSide, envMapIntensity: 1.6 }),
  sap: glass("#65a30d", "#84cc16", 0.35, 0.3),
  drop: glow(P.thymineCyan, 2.0),
  crystal: new THREE.MeshPhysicalMaterial({ color: "#d9fbff", roughness: 0.04, transmission: 0.9, thickness: 0.5, ior: 1.55, iridescence: 0.6, clearcoat: 1, clearcoatRoughness: 0.02, emissive: new THREE.Color(P.thymineCyan), emissiveIntensity: 0.25, envMapIntensity: 2 }),
  table: new THREE.MeshPhysicalMaterial({ color: "#0b1426", roughness: 0.32, metalness: 0.15, clearcoat: 0.6, clearcoatRoughness: 0.2 }),
  metal: new THREE.MeshPhysicalMaterial({ color: "#cbd5e1", roughness: 0.18, metalness: 0.9, clearcoat: 1, clearcoatRoughness: 0.05 }),
  pitho: glass("#c08a3e", "#f59e0b", 0.3),
  cork: glow(P.thymineCyan, 1.4),
  mimi: glass(P.cytosineViolet, P.cytosineViolet, 0.4),
  mimiFiber: glow("#f0abfc", 0.8),
  redDot: glow("#ff2d3d", 3.0),
  tealDot: glow(P.thymineCyan, 2.4),
  ring: new THREE.MeshBasicMaterial({ color: P.thymineCyan, transparent: true, opacity: 0.85, toneMapped: false }),
}));

// ---------------------------------------------------------------- shell pieces (envelope / membrane that tears apart)
const ROWS = 3;
const COLS = 4;
const shellGeo = (i: number, j: number) => cached(`sh${i}|${j}`, () => new THREE.SphereGeometry(1, 18, 12, (j * Math.PI * 2) / COLS, (Math.PI * 2) / COLS, (i * Math.PI) / ROWS, Math.PI / ROWS));
const pieceDir = (i: number, j: number): V3 => {
  const th = ((i + 0.5) * Math.PI) / ROWS;
  const ph = ((j + 0.5) * Math.PI * 2) / COLS;
  return [-Math.cos(ph) * Math.sin(th), Math.cos(th), Math.sin(ph) * Math.sin(th)];
};
const pieceOf = (d: V3) => {
  const th = Math.acos(Math.max(-1, Math.min(1, d[1])));
  let ph = Math.atan2(d[2], -d[0]);
  if (ph < 0) ph += Math.PI * 2;
  return Math.min(ROWS - 1, Math.floor(th / (Math.PI / ROWS))) * COLS + (Math.min(COLS - 1, Math.floor(ph / ((Math.PI * 2) / COLS))));
};
const PIECES = Array.from({ length: ROWS * COLS }, (_, k) => ({ i: Math.floor(k / COLS), j: k % COLS, d: pieceDir(Math.floor(k / COLS), k % COLS) }));

/** Offset/rotation of one shell piece for open 0..1 (flies out along its normal, tumbling). */
const pieceXf = (k: number, open: number, seed: number, dist = 2.6) => {
  const d = PIECES[k].d;
  const e = open * open * (3 - 2 * open);
  return {
    position: [d[0] * dist * e, d[1] * dist * e, d[2] * dist * e] as V3,
    rotation: [(hash(seed * 7 + k) - 0.5) * 2.2 * e, (hash(seed * 11 + k) - 0.5) * 2.2 * e, (hash(seed * 13 + k) - 0.5) * 1.6 * e] as V3,
  };
};

// ---------------------------------------------------------------- RNA strand (spills out)
const rnaGeo = (seed: number, len: number, k: number) =>
  cached(`rna${seed}|${len}|${k}`, () => {
    const pts: THREE.Vector3[] = [];
    const n = 24;
    const dir = new THREE.Vector3(hash(seed) - 0.5, hash(seed + 1) - 0.8, hash(seed + 2) + 0.4).normalize();
    for (let i = 0; i <= n; i++) {
      const u = i / n;
      const r = u * len * k;
      pts.push(
        new THREE.Vector3(
          dir.x * r + Math.sin(u * 9 + seed) * 0.35 * u,
          dir.y * r + Math.cos(u * 7 + seed * 2) * 0.3 * u,
          dir.z * r + Math.sin(u * 11 + seed * 3) * 0.3 * u,
        ),
      );
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 80, 0.045, 8, false);
  });

export const RnaStrand: React.FC<{ seed?: number; len?: number; k: number; pos?: V3; rot?: V3 }> = ({ seed = 1, len = 3, k, pos = [0, 0, 0], rot = [0, 0, 0] }) => {
  if (k <= 0.01) return null;
  return <mesh geometry={rnaGeo(seed, len, Math.round(k * 40) / 40)} material={MAT.rna} position={pos} rotation={rot} />;
};

// ---------------------------------------------------------------- Virion (enveloped virus: capsid + lipid envelope + spikes)
const GREY = new THREE.Color("#5b6474");
export type VirionProps = {
  pos?: V3;
  s?: number;
  /** 0..1 envelope tears into 12 pieces that fly away (soap) */
  open?: number;
  /** 0..1 RNA strand spills out */
  spill?: number;
  /** 0..1 colour drains to grey (inert "dust" / inactivated) */
  dust?: number;
  seed?: number;
  rot?: V3;
  t?: number;
};

export const Virion: React.FC<VirionProps> = ({ pos = [0, 0, 0], s = 1, open = 0, spill = 0, dust = 0, seed = 1, rot = [0, 0, 0], t = 0 }) => {
  const m = useMemo(
    () => ({
      lipid: new THREE.MeshPhysicalMaterial({
        color: P.lipidAmber, roughness: 0.1, transmission: 0.4, thickness: 0.5, ior: 1.4, clearcoat: 1, clearcoatRoughness: 0.04,
        iridescence: 0.7, iridescenceIOR: 1.3, envMapIntensity: 1.5, emissive: new THREE.Color("#ff9f1c"), emissiveIntensity: 0.16,
        transparent: true, side: THREE.DoubleSide,
      }),
      spike: glass(P.membraneGlow, P.membraneGlow, 0.5, 0.2),
      knob: glow("#ff3ec8", 1.6),
      capsid: new THREE.MeshPhysicalMaterial({ color: P.adenineGold, emissive: new THREE.Color(P.thymineCyan), emissiveIntensity: 0.35, roughness: 0.1, metalness: 0.25, clearcoat: 1, clearcoatRoughness: 0.04, flatShading: true }),
    }),
    [],
  );
  const live = 1 - dust;
  m.lipid.color.set(P.lipidAmber).lerp(GREY, dust);
  m.lipid.emissiveIntensity = 0.16 * live;
  m.lipid.opacity = 1 - open * 0.85;
  m.spike.color.set(P.membraneGlow).lerp(GREY, dust);
  m.spike.emissiveIntensity = 0.5 * live;
  m.knob.color.set("#ff3ec8").lerp(GREY, dust);
  m.knob.emissive.set("#ff3ec8").lerp(GREY, dust);
  m.knob.emissiveIntensity = 0.2 + 1.4 * live;
  m.capsid.emissiveIntensity = 0.05 + 0.3 * live;
  m.capsid.color.set(P.adenineGold).lerp(GREY, dust * 0.8);
  m.knob.opacity = m.spike.opacity = 1 - open * 0.85;
  m.knob.transparent = m.spike.transparent = open > 0;

  const spikes = fib(40, seed);
  const R = 0.9;
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={ICO} material={m.capsid} scale={0.52} rotation={[t * 0.2, t * 0.3, 0]} />
      <RnaStrand seed={seed} len={3.2} k={spill} />
      {PIECES.map((pc, k) => {
        const xf = pieceXf(k, open, seed);
        return (
          <group key={k} position={xf.position} rotation={xf.rotation}>
            <mesh geometry={shellGeo(pc.i, pc.j)} material={m.lipid} scale={R} />
            {spikes.map((d, n) =>
              pieceOf(d) === k ? (
                <group key={n}>
                  <Stick a={[d[0] * R, d[1] * R, d[2] * R]} b={[d[0] * 1.2, d[1] * 1.2, d[2] * 1.2]} r={0.035} mat={m.spike} />
                  <mesh geometry={UNIT_SPH} material={m.knob} position={[d[0] * 1.24, d[1] * 1.24, d[2] * 1.24]} scale={0.085} />
                </group>
              ) : null,
            )}
          </group>
        );
      })}
    </group>
  );
};

/** Small new virus copy (capsid + knobs), shared materials. */
export const MiniVirion: React.FC<{ pos: V3; s?: number; spin?: number }> = ({ pos, s = 0.18, spin = 0 }) => (
  <group position={pos} scale={s} rotation={[spin, spin * 0.7, 0]}>
    <mesh geometry={ICO0} material={MAT.mini} />
    {fib(10, 2).map((d, i) => (
      <mesh key={i} geometry={UNIT_SPH} material={MAT.miniKnob} position={[d[0] * 1.3, d[1] * 1.3, d[2] * 1.3]} scale={0.22} />
    ))}
  </group>
);

// ---------------------------------------------------------------- soap molecules (hydrophilic head + fatty tail)
/** count molecules on a shell of radius r around center, tails pointing inward. */
export const SoapSwarm: React.FC<{ r: number; count?: number; seed?: number; spin?: number; center?: V3; jitter?: number; q?: number; size?: number }> = ({
  r, count = 60, seed = 3, spin = 0, center = [0, 0, 0], jitter = 0.25, q = 1, size = 1,
}) => {
  if (q <= 0.01) return null;
  const dirs = fib(count, seed);
  return (
    <group position={center} rotation={[spin * 0.4, spin, 0]}>
      {dirs.slice(0, Math.ceil(count * q)).map((d, i) => {
        const ri = r * (1 + jitter * (hash(seed * 17 + i) - 0.5));
        const head: V3 = [d[0] * ri, d[1] * ri, d[2] * ri];
        const tl = 0.34 * size;
        const tail: V3 = [d[0] * (ri - tl), d[1] * (ri - tl), d[2] * (ri - tl)];
        return (
          <group key={i}>
            <mesh geometry={UNIT_SPH} material={MAT.soapHead} position={head} scale={0.075 * size} />
            <Stick a={head} b={tail} r={0.022 * size} mat={MAT.soapTail} />
          </group>
        );
      })}
    </group>
  );
};

/** Soap bubble (iridescent thin film). */
export const Bubble: React.FC<{ pos: V3; r: number }> = ({ pos, r }) => <mesh geometry={UNIT_SPH} material={MAT.bubble} position={pos} scale={r} />;

// ---------------------------------------------------------------- cells
/** Host cell: translucent membrane (tears like the envelope when burst), violet nucleus, organelles. */
export const HostCell: React.FC<{ pos?: V3; r?: number; burst?: number; seed?: number; f?: number; color?: string; nucleus?: number }> = ({
  pos = [0, 0, 0], r = 2.4, burst = 0, seed = 4, f = 0, color = "#f472b6", nucleus = 1,
}) => {
  const mat = useMemo(
    () =>
      new THREE.MeshPhysicalMaterial({
        color, roughness: 0.14, transmission: 0.45, thickness: 1.2, ior: 1.38, clearcoat: 1, clearcoatRoughness: 0.05,
        iridescence: 0.35, envMapIntensity: 1.3, emissive: new THREE.Color(color), emissiveIntensity: 0.12, transparent: true, side: THREE.DoubleSide,
      }),
    [color],
  );
  mat.opacity = 1 - burst * 0.9;
  const pulse = membranePulse(f + seed * 40, 0.03, 0.025);
  return (
    <group position={pos} scale={r * pulse}>
      {PIECES.map((pc, k) => {
        const xf = pieceXf(k, burst, seed, 1.6);
        return <mesh key={k} geometry={shellGeo(pc.i, pc.j)} material={mat} position={xf.position} rotation={xf.rotation} />;
      })}
      {nucleus > 0.01 && <mesh geometry={bumpyGeo(seed, 0.08, 4, 4)} material={MAT.nucleus} position={[0.15, -0.2, -0.1]} scale={0.34 * nucleus * (1 - burst)} />}
    </group>
  );
};

/** Living cell: bumpy pulsing membrane, nucleus and glowing mitochondria ("energy factories"). */
export const LiveCell: React.FC<{ pos: V3; r?: number; f: number; seed?: number }> = ({ pos, r = 1, f, seed = 7 }) => {
  const mat = cached("liveMat", () => glass(P.membraneGlow, P.membraneGlow, 0.22, 0.45));
  const pulse = membranePulse(f, 0.05, 0.04);
  return (
    <group position={pos} scale={r * pulse}>
      <mesh geometry={bumpyGeo(seed, 0.07, 3.5, 5)} material={mat} />
      <mesh geometry={bumpyGeo(seed + 1, 0.1, 4, 4)} material={MAT.nucleus} scale={0.36} position={[-0.1, 0.1, 0]} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = i * 1.26 + f * 0.01;
        return (
          <mesh key={i} position={[Math.cos(a) * 0.6, Math.sin(a * 1.3) * 0.4, Math.sin(a) * 0.5]} rotation={[a, a * 0.5, 0]} scale={[0.09, 0.2, 0.09]} material={MAT.mito}>
            <capsuleGeometry args={[1, 1.2, 6, 12]} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Rod bacterium with two waving flagella (chains of beads). */
export const Bacterium: React.FC<{ pos: V3; len?: number; r?: number; rot?: V3; t: number; red?: boolean; seed?: number; flagella?: boolean }> = ({
  pos, len = 2, r = 0.35, rot = [0, 0, 0], t, red = false, seed = 1, flagella = true,
}) => (
  <group position={pos} rotation={rot}>
    <mesh rotation={[0, 0, Math.PI / 2]} material={red ? MAT.bactRed : MAT.bact}>
      <capsuleGeometry args={[r, Math.max(0.01, len - 2 * r), 8, 20]} />
    </mesh>
    {flagella &&
      [0, 1].map((k) => (
        <group key={k} position={[-len / 2, (k - 0.5) * r * 0.8, 0]}>
          {Array.from({ length: 12 }, (_, i) => (
            <mesh key={i} geometry={UNIT_SPH} material={MAT.flag} position={[-i * 0.11 * len * 0.5, Math.sin(t * 8 - i * 0.7 + k + seed) * 0.08 * i * 0.3, Math.cos(t * 7 - i * 0.6 + k) * 0.04 * i * 0.3]} scale={0.03} />
          ))}
        </group>
      ))}
  </group>
);

// ---------------------------------------------------------------- lab props
const leafTex = (kind: "leaf" | "mottle", seed: number) =>
  cached(`leaf${kind}${seed}`, () => {
    const c = document.createElement("canvas");
    c.width = 256;
    c.height = 384;
    const g = c.getContext("2d")!;
    const shape = () => {
      g.beginPath();
      g.moveTo(128, 8);
      g.bezierCurveTo(250, 90, 240, 300, 128, 376);
      g.bezierCurveTo(16, 300, 6, 90, 128, 8);
      g.closePath();
    };
    shape();
    g.save();
    g.clip();
    if (kind === "leaf") {
      const gr = g.createLinearGradient(0, 0, 256, 384);
      gr.addColorStop(0, "#4ade80");
      gr.addColorStop(1, "#166534");
      g.fillStyle = gr;
      g.fillRect(0, 0, 256, 384);
      g.strokeStyle = "rgba(220,252,231,0.75)";
      g.lineWidth = 5;
      g.beginPath();
      g.moveTo(128, 20);
      g.lineTo(128, 372);
      g.stroke();
      g.lineWidth = 2.5;
      for (let i = 0; i < 8; i++) {
        const y = 60 + i * 38;
        g.beginPath();
        g.moveTo(128, y);
        g.quadraticCurveTo(170, y - 10, 225, y - 30 + i * 2);
        g.moveTo(128, y);
        g.quadraticCurveTo(86, y - 10, 31, y - 30 + i * 2);
        g.stroke();
      }
    } else {
      for (let i = 0; i < 26; i++) {
        g.fillStyle = hash(seed + i) > 0.5 ? "rgba(250,204,21,0.9)" : "rgba(180,120,20,0.85)";
        g.beginPath();
        g.ellipse(30 + hash(seed * 3 + i) * 196, 40 + hash(seed * 5 + i) * 300, 10 + hash(i) * 22, 8 + hash(i + 9) * 16, hash(i + 4) * 3, 0, Math.PI * 2);
        g.fill();
      }
    }
    g.restore();
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  });

const leafGeo = cached("leafGeo", () => {
  const g = new THREE.PlaneGeometry(1, 1.5, 24, 24);
  const p = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    p.setZ(i, 0.35 * x * x + 0.04 * Math.sin(y * 5));
  }
  g.computeVertexNormals();
  return g;
});

/** Tobacco leaf; mottle 0..1 shows the yellow mosaic disease patches. */
export const Leaf: React.FC<{ pos: V3; rot?: V3; s?: number; mottle?: number; seed?: number }> = ({ pos, rot = [-0.6, 0, 0], s = 1, mottle = 0, seed = 1 }) => {
  const mats = useMemo(
    () => ({
      leaf: new THREE.MeshPhysicalMaterial({ map: leafTex("leaf", 1), alphaTest: 0.5, transparent: true, roughness: 0.35, clearcoat: 0.6, clearcoatRoughness: 0.12, sheen: 0.5, sheenColor: new THREE.Color("#bbf7d0"), side: THREE.DoubleSide, emissive: new THREE.Color("#14532d"), emissiveIntensity: 0.25 }),
      mottle: new THREE.MeshBasicMaterial({ map: leafTex("mottle", seed), transparent: true, depthWrite: false, side: THREE.DoubleSide, toneMapped: false }),
    }),
    [seed],
  );
  mats.mottle.opacity = mottle;
  return (
    <group position={pos} rotation={rot} scale={s}>
      <mesh geometry={leafGeo} material={mats.leaf} />
      {mottle > 0.01 && <mesh geometry={leafGeo} material={mats.mottle} position={[0, 0, 0.006]} />}
    </group>
  );
};

/** Chamberland porcelain filter: reservoir with sap + trapped red bacteria, white candle, beaker below with cyan drops. */
export const Filter: React.FC<{ pos: V3; t: number; drip?: number }> = ({ pos, t, drip = 0 }) => (
  <group position={pos}>
    {/* beaker */}
    <mesh position={[0, 0.4, 0]} material={MAT.beaker}>
      <cylinderGeometry args={[0.42, 0.38, 0.8, 32, 1, true]} />
    </mesh>
    <mesh position={[0, 0.02, 0]} material={MAT.beaker}>
      <cylinderGeometry args={[0.38, 0.38, 0.04, 32]} />
    </mesh>
    <mesh position={[0, 0.04 + 0.14 * drip, 0]} material={MAT.drop} scale={[1, Math.max(0.02, drip), 1]}>
      <cylinderGeometry args={[0.36, 0.36, 0.28, 32]} />
    </mesh>
    {/* candle */}
    <mesh position={[0, 1.25, 0]} material={MAT.ceramic}>
      <cylinderGeometry args={[0.17, 0.2, 0.9, 28]} />
    </mesh>
    <mesh position={[0, 0.8, 0]} material={MAT.ceramic} scale={[0.17, 0.12, 0.17]} geometry={UNIT_SPH} />
    {/* reservoir */}
    <mesh position={[0, 1.95, 0]} material={MAT.beaker}>
      <cylinderGeometry args={[0.42, 0.36, 0.55, 32, 1, true]} />
    </mesh>
    <mesh position={[0, 1.86, 0]} material={MAT.sap}>
      <cylinderGeometry args={[0.37, 0.34, 0.34, 32]} />
    </mesh>
    {[0, 1, 2, 3, 4, 5].map((i) => (
      <Bacterium key={i} pos={[Math.cos(i * 1.1) * 0.22, 1.9 + Math.sin(t * 2 + i) * 0.03, Math.sin(i * 1.1) * 0.22]} len={0.16} r={0.04} rot={[0, i, 0.3 * i]} t={t} red flagella={false} />
    ))}
    {/* drops falling through */}
    {drip > 0 &&
      [0, 1, 2].map((i) => {
        const u = (t * 0.9 + i / 3) % 1;
        return <mesh key={i} geometry={UNIT_SPH} material={MAT.drop} position={[0, 0.72 - u * 0.5, 0]} scale={0.045} />;
      })}
  </group>
);

/** Dish of hexagonal needle crystals (Stanley 1935); grow 0..1. */
export const CrystalDish: React.FC<{ pos: V3; grow: number }> = ({ pos, grow }) => (
  <group position={pos}>
    <mesh position={[0, 0.03, 0]} material={MAT.beaker}>
      <cylinderGeometry args={[0.6, 0.6, 0.06, 40]} />
    </mesh>
    {Array.from({ length: 16 }, (_, i) => {
      const a = hash(i * 5 + 1) * Math.PI * 2;
      const rr = hash(i * 5 + 2) * 0.42;
      const len = (0.25 + hash(i * 5 + 3) * 0.45) * grow;
      if (len < 0.01) return null;
      return (
        <mesh key={i} material={MAT.crystal} position={[Math.cos(a) * rr, 0.06 + len / 2, Math.sin(a) * rr]} rotation={[(hash(i) - 0.5) * 0.9, a, (hash(i + 3) - 0.5) * 0.9]}>
          <cylinderGeometry args={[0.045, 0.045, len, 6]} />
        </mesh>
      );
    })}
  </group>
);

/** Dark lab table. */
export const Table: React.FC<{ y?: number }> = ({ y = 0 }) => (
  <mesh position={[0, y, 0]} rotation={[-Math.PI / 2, 0, 0]} material={MAT.table} receiveShadow>
    <planeGeometry args={[30, 14]} />
  </mesh>
);

// ---------------------------------------------------------------- size line-up
const rulerTex = cached("ruler", () => {
  const c = document.createElement("canvas");
  c.width = 2048;
  c.height = 160;
  const g = c.getContext("2d")!;
  g.fillStyle = "rgba(6,14,32,0.92)";
  g.fillRect(0, 0, 2048, 160);
  g.strokeStyle = P.thymineCyan;
  g.fillStyle = "#ffffff";
  g.font = `800 44px ${FONT}, sans-serif`;
  g.textAlign = "center";
  // 0 .. 2.5 µm across 2048 px (1 unit = 1 µm, ruler spans 5.6 units starting at x = -3)
  const px = 2048 / 5.6;
  for (let i = 0; i <= 56; i++) {
    const x = i * (px / 10);
    const major = i % 5 === 0;
    g.lineWidth = major ? 6 : 3;
    g.beginPath();
    g.moveTo(x, 0);
    g.lineTo(x, major ? 70 : 36);
    g.stroke();
    if (major && i > 0 && i < 56) g.fillText(`${(i / 10).toFixed(1).replace(".", ",")}`, x, 130);
  }
  g.textAlign = "left";
  g.fillStyle = P.thymineCyan;
  g.fillText("µm", 14, 130);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
});
export const Ruler: React.FC<{ pos: V3 }> = ({ pos }) => (
  <mesh position={pos} rotation={[-0.35, 0, 0]}>
    <planeGeometry args={[5.6, 0.44]} />
    <meshBasicMaterial map={rulerTex} transparent toneMapped={false} />
  </mesh>
);

/** Mimivirus: big capsid covered in fibres. */
export const Mimivirus: React.FC<{ pos: V3; r?: number; t: number }> = ({ pos, r = 0.35, t }) => (
  <group position={pos} rotation={[t * 0.2, t * 0.3, 0]}>
    <mesh geometry={ICO} material={MAT.mimi} scale={r} />
    {fib(48, 5).map((d, i) => (
      <Stick key={i} a={[d[0] * r, d[1] * r, d[2] * r]} b={[d[0] * r * 1.35, d[1] * r * 1.35, d[2] * r * 1.35]} r={0.012} mat={MAT.mimiFiber} />
    ))}
  </group>
);

const pithoGeo = cached("pitho", () => {
  const prof = [
    [0.001, -0.75], [0.16, -0.73], [0.28, -0.6], [0.33, -0.35], [0.34, 0], [0.31, 0.35], [0.24, 0.58], [0.17, 0.7], [0.16, 0.75], [0.001, 0.75],
  ].map(([x, y]) => new THREE.Vector2(x, y));
  return new THREE.LatheGeometry(prof, 40);
});
/** Pithovirus sibericum: amphora-shaped giant virus 1.5 units long with a glowing cork. */
export const Pithovirus: React.FC<{ pos: V3; rot?: V3 }> = ({ pos, rot = [0, 0, Math.PI / 2] }) => (
  <group position={pos} rotation={rot}>
    <mesh geometry={pithoGeo} material={MAT.pitho} />
    <mesh position={[0, 0.76, 0]} material={MAT.cork}>
      <cylinderGeometry args={[0.15, 0.15, 0.05, 24]} />
    </mesh>
  </group>
);

// ---------------------------------------------------------------- globe (pandemic spread + vaccine sweep)
const globeTex = cached("globe", () => {
  const W = 1024;
  const H = 512;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++) {
    const lat = (y / H - 0.5) * Math.PI;
    for (let x = 0; x < W; x++) {
      const lon = (x / W) * Math.PI * 2;
      const vx = Math.cos(lat) * Math.cos(lon);
      const vy = Math.sin(lat);
      const vz = Math.cos(lat) * Math.sin(lon);
      const n = noise3(vx * 2.2, vy * 2.2, vz * 2.2, 3.7) + 0.35 * noise3(vx * 6, vy * 6, vz * 6, 1.1);
      const i = (y * W + x) * 4;
      if (n > 0.12) {
        const coast = n < 0.2 ? 1 : 0;
        img.data[i] = coast ? 40 : 18;
        img.data[i + 1] = coast ? 190 : 92;
        img.data[i + 2] = coast ? 190 : 104;
      } else {
        img.data[i] = 4;
        img.data[i + 1] = 18;
        img.data[i + 2] = 44;
      }
      img.data[i + 3] = 255;
    }
  }
  g.putImageData(img, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
});

export const DOTS = cached("dots", () =>
  Array.from({ length: 64 }, (_, i) => {
    const lat = (hash(i * 3 + 1) - 0.5) * 2.2;
    const lon = hash(i * 3 + 2) * Math.PI * 2;
    // angular distance from the outbreak seed (lat 0.6, lon 1.0) sets when it lights up
    const d = Math.acos(Math.sin(lat) * Math.sin(0.6) + Math.cos(lat) * Math.cos(0.6) * Math.cos(lon - 1.0)) / Math.PI;
    return { lat, lon, d };
  }),
);

/** Globe radius r: spread 0..1 lights red dots outward from one point, sweep 0..1 drives a teal vaccine ring that turns them off. */
export const Globe: React.FC<{ r?: number; spin: number; spread: number; sweep: number; t: number }> = ({ r = 1.6, spin, spread, sweep, t }) => {
  const mat = cached("globeMat", () => new THREE.MeshPhysicalMaterial({ map: globeTex, roughness: 0.3, clearcoat: 1, clearcoatRoughness: 0.08, emissive: new THREE.Color("#0a3a4a"), emissiveIntensity: 0.35, emissiveMap: globeTex }));
  const ringLon = sweep * Math.PI * 2 + 0.4;
  return (
    <group rotation={[0.25, spin, 0]}>
      <mesh geometry={UNIT_SPH} material={mat} scale={r} />
      {DOTS.map((p, i) => {
        if (spread < p.d * 1.05) return null;
        let dl = (ringLon - 0.4 - p.lon) % (Math.PI * 2);
        if (dl < 0) dl += Math.PI * 2;
        const cured = sweep > 0 && dl < sweep * Math.PI * 2;
        const rr = r * 1.01;
        // match SphereGeometry UV: lon measured like the texture (x = -cos, z = sin)
        const pos: V3 = [-Math.cos(p.lat) * Math.cos(p.lon) * rr, Math.sin(p.lat) * rr, Math.cos(p.lat) * Math.sin(p.lon) * rr];
        const pulse = 1 + 0.3 * Math.sin(t * 8 + i);
        return <mesh key={i} geometry={UNIT_SPH} material={cured ? MAT.tealDot : MAT.redDot} position={pos} scale={(cured ? 0.04 : 0.065 * pulse) * r} />;
      })}
      {sweep > 0 && sweep < 1 && (
        <mesh material={MAT.ring} rotation={[0, -ringLon + Math.PI / 2, 0]} scale={r * 1.06}>
          <torusGeometry args={[1, 0.018, 8, 96]} />
        </mesh>
      )}
    </group>
  );
};

/** Stand under the globe. */
export const Stand: React.FC<{ pos: V3 }> = ({ pos }) => (
  <group position={pos}>
    <mesh material={MAT.metal} position={[0, 0.5, 0]}>
      <cylinderGeometry args={[0.08, 0.12, 1, 20]} />
    </mesh>
    <mesh material={MAT.metal}>
      <cylinderGeometry args={[0.9, 1.0, 0.12, 40]} />
    </mesh>
  </group>
);

// ---------------------------------------------------------------- shared scenery (from EP11)
export const Medium: React.FC<{ f: number; tint?: string[]; spread?: number; center?: V3 }> = ({ f, tint = [P.thymineCyan, P.membraneGlow, P.cytosineViolet], spread = 1, center = [0, 0, 0] }) => {
  const parts = useMemo(
    () =>
      Array.from({ length: 70 }, (_, i) => ({
        x: (hash(i * 3 + 1) - 0.5) * 26,
        y: (hash(i * 3 + 2) - 0.5) * 22,
        z: -8 + (hash(i * 3 + 3) - 0.5) * 16,
        s: 0.04 + hash(i) * 0.09,
        v: 0.004 + hash(i + 50) * 0.01,
      })),
    [],
  );
  return (
    <group position={center} scale={spread}>
      {parts.map((p, i) => {
        const c = tint[i % tint.length];
        return (
          <mesh key={i} geometry={UNIT_SPH} scale={p.s} position={[p.x + Math.sin(f * 0.02 + i) * 0.25, ((p.y + f * p.v + 11) % 22) - 11, p.z]}>
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={1} transparent opacity={0.7} />
          </mesh>
        );
      })}
      {Array.from({ length: 6 }, (_, i) => {
        const c = tint[i % tint.length];
        return (
          <mesh key={`v${i}`} geometry={UNIT_SPH} position={[(hash(i * 7 + 1) - 0.5) * 18 + brownianDrift(f, 0.01, 0.4, i), (hash(i * 7 + 2) - 0.5) * 16, -10 - hash(i * 7 + 3) * 8]} scale={(0.9 + hash(i * 5) * 1.5) * membranePulse(f + i * 50, 0.03, 0.05)}>
            <meshStandardMaterial color={c} emissive={c} emissiveIntensity={0.22} transparent opacity={0.28} roughness={0.3} />
          </mesh>
        );
      })}
    </group>
  );
};

/** Camera-following rim lights: cyan back, magenta left, gold right. */
export const Rims: React.FC<{ cam: readonly number[]; target: readonly number[]; k?: number; dist?: number }> = ({ cam, target, k = 1, dist = 4 }) => {
  const d = new THREE.Vector3(target[0] - cam[0], target[1] - cam[1], target[2] - cam[2]).normalize();
  const side = new THREE.Vector3().crossVectors(d, UP).normalize();
  const tg = new THREE.Vector3(target[0], target[1], target[2]);
  const back = tg.clone().addScaledVector(d, dist).add(new THREE.Vector3(0, dist * 0.5, 0));
  const left = tg.clone().addScaledVector(side, -dist).addScaledVector(d, dist * 0.3);
  const right = tg.clone().addScaledVector(side, dist).addScaledVector(d, dist * 0.3).add(new THREE.Vector3(0, dist * 0.3, 0));
  return (
    <group>
      <pointLight position={back.toArray()} intensity={60 * k} distance={dist * 4} color={P.thymineCyan} />
      <pointLight position={left.toArray()} intensity={40 * k} distance={dist * 3.5} color="#ff3ec8" />
      <pointLight position={right.toArray()} intensity={40 * k} distance={dist * 3.5} color={P.adenineGold} />
    </group>
  );
};

/** In-world label plate (canvas texture). Width <= 3.1 so it never clips the 9:16 frame. */
export const LabelPlate: React.FC<{ text: string; sub?: string; width?: number; color?: string; bg?: string; position?: V3; rotation?: V3; opacity?: number; border?: string }> = ({
  text, sub, width = 3, color = "#ffffff", bg = "rgba(6,14,32,0.9)", position = [0, 0, 0], rotation = [0, 0, 0], opacity = 1, border = P.adenineGold,
}) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 384;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    g.beginPath();
    g.roundRect(8, 8, 1008, 368, 48);
    g.fill();
    g.strokeStyle = border;
    g.lineWidth = 12;
    g.stroke();
    g.fillStyle = color;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let px = sub ? 150 : 180;
    g.font = `900 ${px}px ${FONT}, sans-serif`;
    while (px > 60 && g.measureText(text).width > 900) {
      px -= 6;
      g.font = `900 ${px}px ${FONT}, sans-serif`;
    }
    g.fillText(text, 512, sub ? 150 : 192);
    if (sub) {
      g.fillStyle = P.thymineCyan;
      let sp = 84;
      g.font = `800 ${sp}px ${FONT}, sans-serif`;
      while (sp > 40 && g.measureText(sub).width > 900) {
        sp -= 4;
        g.font = `800 ${sp}px ${FONT}, sans-serif`;
      }
      g.fillText(sub, 512, 290);
    }
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  }, [text, sub, color, bg, border]);
  if (opacity <= 0.01) return null;
  return (
    <mesh position={position} rotation={rotation} renderOrder={10}>
      <planeGeometry args={[width, width * 0.375]} />
      <meshBasicMaterial map={tex} transparent opacity={opacity} toneMapped={false} />
    </mesh>
  );
};
