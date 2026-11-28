// EP15 Virus — one component + camera pose + fog per scene (multi-scene director, see VirusFilm.tsx).
// Every pose moves through its scene (push, dive, truck, crane, dolly, orbit, pull-back); nothing is parked.
import React from "react";
import type { FilmShot } from "../../core/scene/FilmScene.tsx";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { NANO_PALETTE as P } from "../../kits/nanoforge/lib/palette";
import { hash } from "../../kits/nanoforge/core/noise";
import {
  Bacterium, Bubble, CrystalDish, Filter, Globe, HostCell, Leaf, LiveCell, Medium, MiniVirion, Mimivirus, Pithovirus, Rims, RnaStrand, Ruler,
  SoapSwarm, Stand, Table, Virion, drift, fib,
} from "./parts.tsx";
import { lerp, lerp3, ramp, type SceneId, type V3 } from "./timeline.ts";

export type SceneOut = { node: React.ReactNode; shot: FilmShot; bg: string; fog: [string, number, number] };

const F = (t: number) => t * 60;
const BG = "#02050f";

/** Piecewise smooth keyframes [time, value]. */
const keys = (t: number, kv: [number, number][]) => {
  if (t <= kv[0][0]) return kv[0][1];
  for (let i = 1; i < kv.length; i++) {
    if (t <= kv[i][0]) return lerp(kv[i - 1][1], kv[i][1], ramp(t, kv[i - 1][0], kv[i][0]));
  }
  return kv[kv.length - 1][1];
};

/** Shared lighting rig: low ambient, soft key for GLB bodies, camera-following rims. */
const Lights: React.FC<{ cam: V3; target: V3; dist?: number; key?: number }> = ({ cam, target, dist = 4, key = 1 }) => (
  <group>
    <ambientLight intensity={0.2} color="#9ec5ff" />
    <directionalLight position={[3, 6, 5]} intensity={1.1 * key} color="#e0f2fe" />
    <Rims cam={cam} target={target} dist={dist} />
  </group>
);

/** Few soap bubbles drifting in the foreground/background. */
const Bubbles: React.FC<{ t: number; n?: number; seed?: number; spread?: number; z?: number }> = ({ t, n = 5, seed = 1, spread = 4, z = -1 }) => (
  <group>
    {Array.from({ length: n }, (_, i) => (
      <Bubble
        key={i}
        pos={[(hash(seed * 9 + i) - 0.5) * spread * 1.4, (((hash(seed * 5 + i) * spread * 2 + t * 0.25 * (0.5 + hash(i))) % (spread * 2)) - spread), z - hash(seed + i * 3) * 3]}
        r={0.25 + hash(seed * 7 + i) * 0.45}
      />
    ))}
  </group>
);

// ─────────────────────────────────────────── 1 hook 0–5: virion centre stage, bubble + soap closing in
const hook = (t: number): SceneOut => {
  const k = ramp(t, 0, 5);
  const a = 0.25 * Math.sin(t * 0.5);
  const d = lerp(9, 6.4, k);
  const cam: V3 = [Math.sin(a) * d, lerp(0.3, 0.2, k), Math.cos(a) * d];
  const target: V3 = [0, 0.55, 0];
  return {
    node: (
      <group>
        <Medium f={F(t)} />
        <Virion s={1} seed={1} t={t} rot={[0, t * 0.35, 0.1]} open={0.18 * ramp(t, 3.4, 5)} />
        <Bubble pos={[lerp(-1.2, -0.95, ramp(t, 0, 5)), lerp(1.6, 1.25, k), 1.1]} r={0.55} />
        <SoapSwarm r={lerp(3.0, 1.25, ramp(t, 2.2, 4.6))} count={72} seed={3} spin={t * 0.3} q={ramp(t, 1.8, 2.6)} />
        <Bubbles t={t} n={4} seed={2} />
        <Lights cam={cam} target={target} dist={5} />
      </group>
    ),
    shot: { pos: cam, target, fov: lerp(40, 36, k) },
    bg: BG,
    fog: ["#03141c", 8, 26],
  };
};

// ─────────────────────────────────────────── 2 soap 5–17.9: soap wedges in, envelope tears, RNA spills, inactive
const soap = (t: number): SceneOut => {
  const dive = ramp(t, 5, 10);
  const back = ramp(t, 10.2, 17.9);
  const d = lerp(lerp(7, 3.4, dive), 8, back);
  const a = 0.5 + t * 0.12;
  const cam: V3 = [Math.sin(a) * d, lerp(0.6, 1.2, back), Math.cos(a) * d];
  const target: V3 = [0, 0, 0];
  const open = ramp(t, 8.9, 10.7);
  const spill = ramp(t, 10.5, 12.6);
  const dust = ramp(t, 12.5, 14.6);
  return {
    node: (
      <group>
        <Medium f={F(t)} />
        <Virion s={1} seed={1} t={t} open={open} spill={spill} dust={dust} rot={[0, 0.35 * 5 + (t - 5) * 0.2, 0.1]} />
        <SoapSwarm r={lerp(2.6, 1.05, ramp(t, 5.2, 8.8)) + open * 1.6} count={70} seed={3} spin={t * 0.3} jitter={0.2 + open * 0.6} />
        <Bubbles t={t} n={5} seed={4} spread={5} z={-2} />
        {/* teal "inactive" halo once the virus is dead weight */}
        <mesh scale={1.5 + 0.08 * Math.sin(t * 4)}>
          <torusGeometry args={[1, 0.02, 8, 80]} />
          <meshBasicMaterial color={P.thymineCyan} transparent opacity={0.8 * ramp(t, 14.6, 15.0)} toneMapped={false} />
        </mesh>
        <Lights cam={cam} target={target} dist={4} />
      </group>
    ),
    shot: { pos: cam, target, fov: 38 },
    bg: BG,
    fog: ["#03141c", 7, 24],
  };
};

// ─────────────────────────────────────────── 3 inert 17.9–27.2: virus vs bacterium vs living cell; virus sits like dust
const inert = (t: number): SceneOut => {
  const k = ramp(t, 17.9, 27.2);
  const push = ramp(t, 24.3, 26.8);
  const x = lerp(-1, 1, k);
  const cam: V3 = [lerp(x, 0.1, push), lerp(0.6, 0.3, push), lerp(7.5, 4.6, push)];
  const target: V3 = lerp3([x * 0.3, 0, 0], [0, 0, 1.5], push);
  const dust = ramp(t, 24.3, 25.6);
  return {
    node: (
      <group>
        <Medium f={F(t)} tint={["#94a3b8", P.membraneGlow, P.cytosineViolet]} />
        <Virion pos={[0, 0, 1.5]} s={0.65} seed={6} t={t} dust={dust} rot={[0.2, t * 0.15 * (1 - dust) + 1, 0]} />
        <Bacterium pos={[-1.3 + Math.sin(t * 0.6) * 0.3, 1.5, -2]} len={1.8} r={0.32} rot={[0.2, 0.4, 0.25 + 0.1 * Math.sin(t)]} t={t} />
        <LiveCell pos={[1.25, -1.6, -2.5]} r={1.0} f={F(t)} />
        {/* dust motes settling around the virus */}
        {fib(14, 9).map((dd, i) => (
          <mesh key={i} position={[dd[0] * 1.4, dd[1] * 1.2 - ramp(t, 24.3, 27.2) * 0.3, 1.5 + dd[2] * 1.2]} scale={0.03 * dust}>
            <sphereGeometry args={[1, 8, 6]} />
            <meshStandardMaterial color="#cbd5e1" emissive="#94a3b8" emissiveIntensity={0.8} />
          </mesh>
        ))}
        <Lights cam={cam} target={target} dist={4} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: BG,
    fog: ["#03141c", 6, 22],
  };
};

// ─────────────────────────────────────────── 4 hijack 27.2–35.8: dock, inject, copies, burst
const MINIS = fib(36, 11).map((d, i) => ({ d, r: 0.4 + hash(i * 3) * 0.45, at: 31.1 + (i / 36) * 2.4 }));
const hijack = (t: number): SceneOut => {
  const dock = ramp(t, 27.2, 28.1);
  const crane = ramp(t, 27.2, 29.0);
  const mid = ramp(t, 29.0, 33.6);
  const back = ramp(t, 33.9, 35.8);
  let cam = lerp3([0, 6.2, 4.2], [0, 4.6, 3.6], crane);
  cam = lerp3(cam, [0.4, 3.2, 6.8], mid);
  cam = lerp3(cam, [0.2, 1.0, 9.5], back);
  let target = lerp3([0, 2.9, 0], [0, 2.7, 0], crane);
  target = lerp3(target, [0, 1.2, 0], mid);
  target = lerp3(target, [0, 0.4, 0], back);
  const burst = ramp(t, 33.99, 35.4);
  const fly = ramp(t, 34.0, 35.8);
  const vy = lerp(4.4, 2.95, dock);
  return {
    node: (
      <group>
        <Medium f={F(t)} />
        <HostCell r={2.4} burst={burst} f={F(t)} />
        <Virion pos={[0, vy, 0]} s={0.5} seed={2} t={t} rot={[0, t * 0.3, 0]} open={ramp(t, 31.0, 33.0) * 0.5} dust={ramp(t, 31.0, 33.0) * 0.5} />
        <RnaStrand seed={5} len={2.2} k={ramp(t, 29.15, 30.6) * (1 - burst)} pos={[0, 2.8, 0]} rot={[Math.PI, 0, 0.3]} />
        {MINIS.map((m, i) => {
          const s = ramp(t, m.at, m.at + 0.35);
          if (s <= 0) return null;
          const rr = m.r * 2.4 + fly * (3 + hash(i) * 4);
          const p: V3 = [m.d[0] * rr, m.d[1] * rr * 0.8 + 0.1, m.d[2] * rr + fly * 2.5];
          return <MiniVirion key={i} pos={p} s={0.16 * s} spin={t * 2 + i} />;
        })}
        <pointLight position={[0, 0, 0]} intensity={30 * ramp(t, 31.0, 33.5)} distance={5} color="#ff9f1c" />
        <Lights cam={cam} target={target} dist={5} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: BG,
    fog: ["#03141c", 6, 26],
  };
};

// ─────────────────────────────────────────── 5 lab 35.8–52.5: 1892 filter (Ivanovsky), 1935 crystals (Stanley)
const lab = (t: number): SceneOut => {
  const x = keys(t, [[35.8, -4.6], [38.2, -3.2], [41.5, -1.8], [44.5, -0.6], [46.5, 1.4], [49.0, 2.4], [51.0, 3.4], [52.5, 3.8]]);
  const cam: V3 = [x - 0.3, 2.4, 5.6];
  const target: V3 = [x, 0.85, 0];
  return {
    node: (
      <group>
        <Table />
        <AssetModel id="research-microscope-77ce04" size={2.0} ground position={[-4.6, 0, -0.3]} rotation={[0, 0.5, 0]} />
        <Leaf pos={[-3.2, 0.55, 0.3]} rot={[-0.9, 0.2, 0.15]} s={1.2} mottle={1} seed={2} />
        <Filter pos={[-1.8, 0, 0]} t={t} drip={ramp(t, 42.8, 44.5)} />
        <Leaf pos={[-0.6, 0.55, 0.3]} rot={[-0.9, -0.15, -0.1]} s={1.2} mottle={ramp(t, 44.9, 45.9)} seed={5} />
        <AssetModel id="alchemy-flask-b1b4fb" size={1.2} ground position={[1.3, 0, -0.2]} />
        <CrystalDish pos={[2.4, 0, 0.4]} grow={ramp(t, 48.4, 49.6)} />
        <Leaf pos={[3.5, 0.55, 0.2]} rot={[-0.9, -0.3, 0.1]} s={1.2} mottle={ramp(t, 50.4, 51.6)} seed={8} />
        {/* desk lamp + rims */}
        <pointLight position={[x + 1.2, 3.2, 1.8]} intensity={17} distance={9} color="#ffe4b5" />
        <pointLight position={[x, 1.5, -2]} intensity={25} distance={6} color={P.thymineCyan} />
        <Lights cam={cam} target={target} dist={4} key={1.1} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: "#030815",
    fog: ["#040d1c", 7, 22],
  };
};

// ─────────────────────────────────────────── 6 giant 52.5–63.2: size line-up, then the green cell (alive inside a cell?)
const giant = (t: number): SceneOut => {
  const tr = ramp(t, 52.5, 58.5);
  const go = ramp(t, 58.4, 60.0);
  const push = ramp(t, 60.0, 63.2);
  const x = lerp(lerp(-2.4, 1.4, tr), 5, go);
  const cam: V3 = [x - 0.2, lerp(0.5, 0.3, go), lerp(lerp(5.8, 6.0, tr), 3.8, push)];
  const target: V3 = [x, 0, 0];
  const amoeba = ramp(t, 54.4, 55.2);
  return {
    node: (
      <group>
        <Medium f={F(t)} spread={1.2} />
        {/* amoeba (giant viruses were found inside one) */}
        <mesh position={[-1.5 + 0.3 * Math.sin(t * 0.3), 0.6, -8]} scale={[7, 5, 4]}>
          <icosahedronGeometry args={[1, 5]} />
          <meshPhysicalMaterial color="#5eead4" transmission={0.3} roughness={0.15} clearcoat={1} clearcoatRoughness={0.05} emissive="#0d9488" emissiveIntensity={0.15 + 0.3 * amoeba} transparent opacity={0.45} />
        </mesh>
        <Virion pos={[-2.6, 0.05, 0]} s={0.09} seed={3} t={t} rot={[0, t, 0]} />
        <Mimivirus pos={[-1.7, 0.05, 0]} t={t} />
        <Pithovirus pos={[0, 0.05, 0]} rot={[0.1, 0.3 + t * 0.05, Math.PI / 2]} />
        <Bacterium pos={[2.15, 0.05, 0]} len={2.0} r={0.34} t={t} rot={[0.1, -0.2, 0]} />
        <Ruler pos={[2.05, -0.7, 0.2]} />
        {/* green host cell with viruses replicating inside */}
        <HostCell pos={[5, 0, -0.2]} r={1.3} color="#4ade80" f={F(t)} seed={9} nucleus={0.6} />
        {fib(14, 4).map((d, i) => (
          <MiniVirion key={i} pos={[5 + d[0] * 0.75, d[1] * 0.75, -0.2 + d[2] * 0.75]} s={0.09 * ramp(t, 59.5 + i * 0.1, 60 + i * 0.1)} spin={t * 2 + i} />
        ))}
        <Lights cam={cam} target={target} dist={4} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: BG,
    fog: ["#03141c", 6, 24],
  };
};

/** Glass vaccine syringe (cyan dose), camera-facing, flies in 68.6 s, plunger pressed 70.6–72.2 s, leaves 74.6 s. */
const Syringe: React.FC<{ t: number; a: number }> = ({ t, a }) => {
  const k = ramp(t, 68.6, 69.8) * (1 - ramp(t, 74.3, 75.1));
  if (k <= 0) return null;
  const press = ramp(t, 70.6, 72.2);
  const dist = lerp(4.2, 2.35, ramp(t, 68.6, 70.4));
  return (
    <group rotation={[0, a, 0]}>
      <group position={[0.45 + dist * 0.3, 0.55 + dist * 0.25, 2.0]} rotation={[0, 0, -0.93]} scale={0.8 * k}>
        {/* barrel */}
        <mesh>
          <cylinderGeometry args={[0.22, 0.22, 1.7, 40, 1, true]} />
          <meshPhysicalMaterial color="#e0f7ff" transmission={0.45} thickness={0.2} roughness={0.08} ior={1.5} clearcoat={1} transparent opacity={0.85} side={2} />
        </mesh>
        {/* vaccine dose */}
        <mesh position={[0, -0.85 + (1.5 * (1 - press)) / 2, 0]}>
          <cylinderGeometry args={[0.19, 0.19, 1.5 * (1 - press) + 0.02, 32]} />
          <meshPhysicalMaterial color={P.thymineCyan} emissive={P.thymineCyan} emissiveIntensity={0.9} roughness={0.2} transmission={0.3} />
        </mesh>
        {/* plunger + thumb rest */}
        <mesh position={[0, 0.85 - 1.5 * press + 0.75, 0]}>
          <cylinderGeometry args={[0.05, 0.05, 1.5, 12]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        <mesh position={[0, 0.85 - 1.5 * press + 1.5, 0]}>
          <cylinderGeometry args={[0.3, 0.3, 0.06, 32]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        {/* finger flange, hub, steel needle */}
        <mesh position={[0, 0.82, 0]}>
          <boxGeometry args={[0.8, 0.05, 0.22]} />
          <meshStandardMaterial color="#f1f5f9" roughness={0.35} />
        </mesh>
        <mesh position={[0, -0.95, 0]}>
          <cylinderGeometry args={[0.1, 0.16, 0.2, 24]} />
          <meshStandardMaterial color={P.thymineCyan} roughness={0.3} />
        </mesh>
        <mesh position={[0, -1.45, 0]}>
          <cylinderGeometry args={[0.012, 0.018, 0.8, 8]} />
          <meshStandardMaterial color="#cbd5e1" metalness={1} roughness={0.15} />
        </mesh>
        <pointLight position={[0, -0.4, 0.4]} intensity={4 * k} distance={2.5} color={P.thymineCyan} />
      </group>
    </group>
  );
};

// ─────────────────────────────────────────── 7 history 63.2–75.8: globe, 1918 spread, vaccine sweep, 1980 smallpox gone
const history = (t: number): SceneOut => {
  const k = ramp(t, 63.2, 75.8);
  const a = lerp(-1.2, 1.2, k);
  const d = 9.2;
  const cam: V3 = [Math.sin(a) * d, lerp(0.4, 2.0, k), Math.cos(a) * d];
  const target: V3 = [0, -0.2, 0];
  return {
    node: (
      <group>
        <Medium f={F(t)} spread={1.4} tint={["#ff4d5e", P.membraneGlow, P.cytosineViolet]} />
        <Globe r={1.6} spin={t * 0.15} spread={ramp(t, 65.3, 68.2)} sweep={ramp(t, 71.0, 74.3)} t={t} />
        <Stand pos={[0, -2.75, 0]} />
        {/* "benda setengah hidup ini" — the virion stays in frame beside the globe */}
        <group rotation={[0, a, 0]}>
          <Virion pos={[-0.7, 1.3, 2.6]} s={0.4 * (1 - ramp(t, 66.4, 67.2))} seed={1} t={t} rot={[0, t * 0.5, 0.2]} />
        </group>
        {/* "manusia melawan dengan vaksin" — syringe swings in and injects the globe */}
        <Syringe t={t} a={a} />
        <pointLight position={[0, 0, 4]} intensity={18} distance={8} color="#e0f2fe" />
        <Lights cam={cam} target={target} dist={5} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: BG,
    fog: ["#03141c", 9, 30],
  };
};

// ─────────────────────────────────────────── 8 outro 75.8–86.8: virion + soap callback, then the sink with foam
const outro = (t: number): SceneOut => {
  if (t < 81.5) {
    const k = ramp(t, 75.8, 81.5);
    const d = lerp(5.6, 8.5, k);
    const a = -0.4 + k * 0.8;
    const cam: V3 = [Math.sin(a) * d, lerp(0.2, 0.9, k), Math.cos(a) * d];
    const target: V3 = [0, 0, 0];
    return {
      node: (
        <group>
          <Medium f={F(t)} />
          <Virion s={1} seed={1} t={t} rot={[0, t * 0.3, 0.1]} open={ramp(t, 79.6, 81.3) * 0.6} />
          <SoapSwarm r={lerp(3.0, 1.1, ramp(t, 77.8, 79.6)) + ramp(t, 79.6, 81.3) * 1.2} count={70} seed={3} spin={t * 0.3} q={ramp(t, 76.0, 77.0)} />
          <Bubbles t={t} n={6} seed={7} spread={5} z={-1.5} />
          <Lights cam={cam} target={target} dist={5} key={1.2} />
        </group>
      ),
      shot: { pos: cam, target, fov: 40 },
      bg: BG,
      fog: ["#03141c", 8, 28],
    };
  }
  const k = ramp(t, 81.5, 83.6);
  const cam = lerp3([0.3, 2.3, 3.4], [0.2, 3.0, 5.4], k);
  const target: V3 = [0, 0.95, 0];
  const foam = ramp(t, 83.1, 83.6);
  return {
    node: (
      <group>
        <AssetModel id="kitchen-sink-7ea438" size={3.2} ground position={[0, 0, -0.3]} />
        {Array.from({ length: 14 }, (_, i) => (
          <Bubble key={i} pos={[(hash(i * 3) - 0.5) * 1.6, 1.0 + hash(i * 5) * 0.4 + (t - 81.5) * 0.12 * hash(i), (hash(i * 7) - 0.5) * 0.8]} r={0.08 + hash(i) * 0.12} />
        ))}
        {/* foam rushes the lens */}
        {foam > 0 &&
          Array.from({ length: 10 }, (_, i) => {
            const p = drift(F(t), i, 0.1);
            return <Bubble key={`f${i}`} pos={lerp3([(hash(i + 40) - 0.5) * 2, 1.2, 0], [cam[0] + (hash(i + 50) - 0.5) * 1.6 + p[0], cam[1] + (hash(i + 60) - 0.5) * 2.4, cam[2] - 1.2], foam)} r={0.25 + hash(i + 70) * 0.35} />;
          })}
        <pointLight position={[0, 2.4, 1.2]} intensity={20} distance={6} color="#e0f2fe" />
        <Lights cam={cam} target={target} dist={3} key={1.2} />
      </group>
    ),
    shot: { pos: cam, target, fov: 40 },
    bg: "#030815",
    fog: ["#040d1c", 6, 20],
  };
};

export const SCENE_FN: Record<SceneId, (t: number) => SceneOut> = { hook, soap, inert, hijack, lab, giant, history, outro };
