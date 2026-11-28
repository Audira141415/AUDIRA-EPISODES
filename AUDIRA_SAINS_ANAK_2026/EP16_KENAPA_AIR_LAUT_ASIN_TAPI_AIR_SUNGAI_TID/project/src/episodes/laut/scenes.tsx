// EP16 Laut Asin — one felt diorama per scene (docs/SHOTPLAN_B.md). t = film seconds (= VO clock).
// Every scene owns its world at the origin; SHOTS holds its camera keys (Catmull-Rom, glide ease: never parks).
import React, { useMemo } from "react";
import * as THREE from "three";
import { FELTCRAFT_PALETTE as P } from "../../kits/feltcraft/lib/palette";
import { CONE, CYL, Fuzzy, SPHERE } from "../../kits/feltcraft/scene/Fuzzy";
import { glide, lerp, lerp3, pop, prog, ramp, rnd, spline, step12, clamp01, span, type SceneId, type V3 } from "./timeline.ts";
import {
  C, felt, woolMaterial, waterMat, glassMat, saltMat, Bead, Kopi, Backdrop, Cloud, Rain, ButtonSun, YarnRiver, riverPoint, FeltSea,
  Glass, BeadPile, Mountain, ROCK, GrowTube, MagmaBlob, Signboard, Hill, SteamPuff,
} from "./parts.tsx";

type SP = { t: number };

// ───────────────────────────────── camera
type Shot = { pos: V3[]; target: V3[]; fov?: number };
export const SHOTS: Record<SceneId, Shot> = {
  hook: { pos: [[0.6, 4.6, 10.2], [0.4, 4.3, 9.4], [0.1, 3.9, 8.4]], target: [[0.15, 0.35, -1.3], [0.05, 0.3, -1.0], [-0.1, 0.25, -0.7]] },
  // Wide enough that cloud, rain, rock, rolling grains and the run-off stream read together.
  batu: {
    pos: [[0.3, 4.4, 14.6], [0.5, 4.0, 13.9], [0.8, 3.6, 13.2], [1.2, 3.2, 12.6], [1.5, 3.0, 12.2]],
    target: [[0.5, 1.7, 0.4], [0.6, 1.5, 0.6], [0.8, 1.3, 0.8], [1.1, 1.1, 1.0], [1.4, 0.95, 1.2]],
  },
  sungai: {
    pos: [[-4.8, 2.2, 4.6], [-2.0, 2.1, 4.6], [1.0, 2.2, 4.9], [3.6, 2.5, 5.5], [4.5, 2.8, 5.6]],
    target: [[-3.8, 0.4, 0], [-1.0, 0.35, 0], [2.0, 0.35, 0.2], [4.0, 0.35, 0.6], [4.5, 0.3, 0.6]],
  },
  uap: {
    pos: [[0.4, 1.4, 6.4], [0.7, 1.6, 6.0], [0.8, 2.1, 6.0], [0.4, 2.4, 6.2], [-1.0, 2.0, 5.8], [-1.4, 1.5, 5.4]],
    target: [[0, 0.6, -1.0], [0.8, 2.2, -3.5], [0.6, 2.6, -3.2], [-0.6, 2.2, -4.0], [-2.4, 1.4, -5.0], [-1.6, 0.8, -3.0]],
  },
  // High top-down orbit: same world as the hook, read as a map so the stitched loop is legible.
  siklus: { pos: [[-3.2, 10.2, 4.6], [-0.6, 10.8, 4.4], [2.2, 10.4, 4.0], [3.6, 9.8, 3.2]], target: [[0.0, 0, -0.9], [0.3, 0, -0.8], [0.6, 0, -0.7], [0.8, 0, -0.5]], fov: 40 },
  dasar: {
    pos: [[0, 3.9, 7.6], [0.1, 2.0, 7.0], [0.3, 0.6, 6.4], [0.5, 0.5, 6.0], [0.6, 1.2, 6.2]],
    target: [[0, 3.3, 0], [0.1, 1.2, 0.4], [0.3, -0.2, 1.0], [0.4, 0.1, 1.0], [0.4, 0.9, 1.0]],
  },
  // Even key spacing and a flat target height: the old dip at the pie key read as a jerk at ~62.5 s.
  meja: {
    pos: [[-1.6, 1.7, 4.0], [-0.9, 1.72, 3.95], [0.5, 1.72, 3.9], [1.6, 1.7, 3.85], [2.4, 1.66, 3.75], [3.4, 1.58, 3.6], [4.2, 1.5, 3.5]],
    target: [[-1.4, 0.62, 0], [-0.9, 0.64, 0], [0.7, 0.68, 0], [1.7, 0.7, 0], [2.4, 0.68, 0], [3.5, 0.58, 0], [4.3, 0.55, 0]],
  },
  // Low hero angle, longer lens: Kopi and the AUDIRA SAINS board against the golden sky.
  payoff: {
    pos: [[-2.7, 0.62, 4.9], [-2.5, 0.68, 4.75], [-2.3, 0.76, 4.6], [-2.1, 0.84, 4.45]],
    target: [[-0.55, 0.72, -0.35], [-0.6, 0.72, -0.4], [-0.62, 0.7, -0.42], [-0.65, 0.7, -0.45]],
    fov: 36,
  },
  // Continues the payoff move (no cut), rising and pulling back behind the outro card.
  outro: { pos: [[-2.1, 0.84, 4.45], [-1.6, 1.8, 6.2], [-1.0, 2.8, 7.8]], target: [[-0.65, 0.7, -0.45], [-0.5, 0.55, -0.6], [-0.4, 0.4, -0.8]], fov: 36 },
};

export const cameraAt = (t: number, id: SceneId) => {
  const s = SHOTS[id];
  const k = glide(prog(t, id));
  return { pos: spline(s.pos, k), target: spline(s.target, k), fov: s.fov ?? 38 };
};

// ───────────────────────────────── shared pieces
const ground = (color: string, r = 13) => (
  <mesh position={[0, -0.15, 0]} material={felt(color, 10)} receiveShadow>
    <cylinderGeometry args={[r, r, 0.3, 96]} />
  </mesh>
);

/** Felt tree: two stacked fuzzy cones on a wool trunk. */
const FeltTree: React.FC<{ p: V3; s?: number; color?: string }> = ({ p, s = 1, color = P.yarnGreen }) => (
  <group position={p} scale={s}>
    <mesh geometry={CYL} material={felt(P.yarnBrown, 1)} position={[0, 0.18, 0]} scale={[0.06, 0.36, 0.06]} castShadow />
    <Fuzzy geometry={CONE} color={color} position={[0, 0.55, 0]} scale={[0.32, 0.5, 0.32]} shells={3} spacing={0.02} />
    <Fuzzy geometry={CONE} color={color} position={[0, 0.85, 0]} scale={[0.24, 0.4, 0.24]} shells={3} spacing={0.02} />
  </group>
);

/** Kopi idles between kit poses 96–132 (ear twitch, tail sway) on twos. */
const idleF = (t: number) => 96 + ((step12(t) * 60) % 36);
/** Wave: alternates arms-half / arms-up poses. */
const waveF = (t: number) => (Math.floor(step12(t) * 3) % 2 ? 612 : 560);

// Panorama world (A, E, H, I): mountain at the back, yarn river winding toward the lens, teal sea front right.
export const RIVER: V3[] = [
  [-1.1, 0.05, -4.6],
  [-0.2, 0.05, -3.2],
  [-0.6, 0.05, -1.8],
  [0.6, 0.05, -0.8],
  [1.4, 0.05, 0.2],
  [2.0, 0.05, 1.0],
];
const KOPI_POS: V3 = [-0.4, 0, 0.4];
const FG_TUFTS: [number, number, number][] = [[-1.7, 3.6, 0.5], [-2.2, 3.0, 0.38], [-1.2, 4.3, 0.42], [-2.6, 4.0, 0.55], [0.7, 4.6, 0.34]];

const Panorama: React.FC<{ t: number; golden?: boolean; pile?: number; glowLine?: number; ring?: number; sign?: number; wave?: boolean; glass?: boolean }> = ({
  t, golden, pile = 0, glowLine = 0, ring = 0, sign = 0, wave, glass = true,
}) => (
  <group>
    {ground(golden ? "#B9C77A" : "#AFCB74")}
    <mesh position={[-0.1, 0.005, 0.7]} material={felt(C.sand, 4)} receiveShadow rotation={[0, 0.3, 0]} scale={[1.7, 1, 1.2]}>
      <cylinderGeometry args={[1, 1, 0.02, 48]} />
    </mesh>
    <FeltSea t={t} w={6.6} d={8} pos={[4.5, 0.05, 2.2]} />
    <YarnRiver t={t} pts={RIVER} />
    <Mountain p={[-1.3, 0, -6.4]} h={3.3} r={2.0} />
    <Mountain p={[-3.9, 0, -5.4]} h={2.3} r={1.5} />
    <Mountain p={[1.7, 0, -7.0]} h={2.5} r={1.6} />
    <Hill p={[-3.2, 0, -1.6]} s={[1.6, 0.7, 1.2]} />
    <Hill p={[2.4, 0, -3.0]} s={[1.7, 0.75, 1.2]} color={P.hillFar} />
    <Hill p={[-2.8, 0, 1.6]} s={[1.1, 0.45, 0.9]} color={P.hillNear} />
    <FeltTree p={[-2.2, 0, -0.4]} s={0.9} />
    <FeltTree p={[-2.7, 0, -0.9]} s={0.7} />
    <FeltTree p={[0.9, 0, -2.2]} s={0.8} />
    <FeltTree p={[1.4, 0, -1.6]} s={0.6} color={P.hillFar} />
    <Cloud p={[-2.4, 3.9, -5.2]} s={0.9} />
    <Cloud p={[2.0 + Math.sin(step12(t) * 0.2) * 0.3, 4.3, -6.4]} s={1.1} />
    <ButtonSun p={[3.4, golden ? 3.4 : 4.9, -8.2]} r={0.75} glow={golden ? 1.1 : 0.6} rotZ={step12(t) * 0.15} />
    <Backdrop color={golden ? "#F2D2AE" : "#D3E6EE"} z={-10} w={36} h={20} y={4} />
    {/* foreground felt tufts: a near layer in front of the river mouth */}
    {FG_TUFTS.map(([x, z, h], i) => (
      <Fuzzy key={i} geometry={CONE} color={i % 2 ? P.hillNear : P.yarnGreen} position={[x, h / 2, z]} scale={[0.16, h, 0.16]} shells={3} spacing={0.025} />
    ))}
    <Kopi pos={KOPI_POS} rotY={0.35} f={wave ? waveF(t) : idleF(t)} scale={0.9} />
    {glass ? <Glass p={[0.35, 0, 0.7]} n={7} s={1.3} /> : null}
    {sign > 0 ? (
      <group position={[-0.9, 0, -1.1]} scale={sign}>
        <Signboard p={[0, 0, 0]} rotY={0.25} w={1.1} />
      </group>
    ) : null}
    {pile > 0 ? <BeadPile p={[2.9, 0.08, 1.4]} k={pile} max={160} radius={0.7} r={0.045} glow={golden} /> : null}
    {glowLine > 0
      ? Array.from({ length: 22 }, (_, i) => {
          const u = (i / 22 + step12(t) * 0.05) % 1;
          const p = riverPoint(RIVER, u);
          return <Bead key={i} p={[p[0], 0.15, p[2]]} r={0.055} glow s={pop(t, span("payoff").start + 0.5 + i * 0.12) * glowLine} />;
        })
      : null}
    {ring > 0 ? <CycleRing t={t} k={ring} /> : null}
  </group>
);

/** Stitched cycle arrow: rust running stitches on a tilted loop sea → cloud → mountain → river. */
const CycleRing: React.FC<{ t: number; k: number }> = ({ t, k }) => {
  const n = 54;
  const off = step12(t) * 0.06;
  const at = (u: number): V3 => {
    const a = u * Math.PI * 2;
    // Low loop just above the ground: stays below the HUD card and in front of the mountains.
    return [0.4 + Math.cos(a) * 2.8, 0.55 + Math.sin(a) * 0.25, -1.4 + Math.sin(a) * 2.3];
  };
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const u = (i / n + off) % 1;
        if (i / n > k) return null;
        const p = at(u), q = at(u + 0.004);
        const dir = new THREE.Vector3(q[0] - p[0], q[1] - p[1], q[2] - p[2]).normalize();
        const quat = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
        const head = i % 9 === 0;
        return (
          <mesh key={i} geometry={head ? CONE : CYL} material={felt(head ? P.hudAccent : C.rust, 1)} position={p} quaternion={quat} scale={head ? [0.14, 0.26, 0.14] : [0.045, 0.2, 0.045]} castShadow />
        );
      })}
    </group>
  );
};

// ───────────────────────────────── A hook
const SceneHook: React.FC<SP> = ({ t }) => <Panorama t={t} />;

// ───────────────────────────────── B rain weathers the rock, ions roll into a puddle
const CRACK: V3[] = [
  [-0.5, 1.62, 1.02],
  [-0.12, 1.22, 1.3],
  [0.2, 0.92, 1.3],
  [0.52, 0.52, 1.08],
];
const PUDDLE: V3 = [1.6, 0.02, 1.4];
const RUNOFF: V3[] = [[1.9, 0.05, 1.6], [2.6, 0.05, 2.1], [3.0, 0.05, 2.9], [3.8, 0.05, 3.5]];
const SceneBatu: React.FC<SP> = ({ t }) => {
  const rain = ramp(t, 8.2, 8.9);
  return (
    <group>
      {ground("#9DB36B")}
      <Backdrop color="#CADBE2" z={-9} />
      <Hill p={[-3.2, 0, -3.0]} s={[2.2, 1.0, 1.4]} color={P.hillFar} />
      <Hill p={[3.4, 0, -3.4]} s={[2.0, 1.1, 1.4]} />
      <Mountain p={[0.6, 0, -6.5]} h={3.0} r={2.0} />
      <Fuzzy geometry={ROCK} color={C.rock} position={[0, 1.0, 0]} scale={[1.4, 1.1, 1.2]} shells={3} spacing={0.014} />
      <Fuzzy geometry={ROCK} color="#9C9893" position={[-1.6, 0.35, 0.7]} scale={[0.45, 0.35, 0.4]} shells={2} spacing={0.02} />
      <Fuzzy geometry={ROCK} color="#7E7B78" position={[1.5, 0.3, -0.6]} scale={[0.5, 0.32, 0.45]} shells={2} spacing={0.02} />
      {/* weathering: felt rock chips flake off the face and tumble down */}
      {CRACK.map((from, i) => {
        const at = 11.8 + i * 0.4;
        const k = clamp01((step12(t) - at) / 0.9);
        if (t < at) return null;
        const land: V3 = [from[0] + 0.25 + i * 0.12, 0.06, from[2] + 0.35];
        const p = lerp3(from, land, k);
        p[1] += Math.sin(k * Math.PI) * 0.25;
        return <Fuzzy key={i} geometry={ROCK} color="#8E8A86" position={p} scale={0.09 - i * 0.008} rotation={[k * 3, k * 2, 0]} shells={2} spacing={0.02} />;
      })}
      <YarnRiver t={t} pts={RUNOFF} width={0.08} r={0.045} len={5} />
      <Cloud p={[0.2, 3.3, 0.2]} s={pop(t, 6.4, 0.5) * 1.25} color="#F2F4F6" />
      <Rain t={t} center={[0.2, 3.0, 0.4]} w={2.2} d={1.2} fall={2.6} n={44} on={rain * (1 - ramp(t, 17.5, 18.4))} />
      <mesh position={PUDDLE} material={waterMat("#6FB7D2")} rotation={[0, 0.4, 0]} scale={[0.85, 1, 0.6]}>
        <cylinderGeometry args={[1, 1, 0.03, 40]} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const at = 14.85 + i * 0.13;
        const from = CRACK[1 + (i % 3)];
        const land: V3 = [PUDDLE[0] + (rnd(i * 3.1) - 0.5) * 0.9, 0.05, PUDDLE[2] + (rnd(i * 5.3) - 0.5) * 0.6];
        const k = clamp01((step12(t) - at) / 1.0);
        if (t < at) return null;
        const p = lerp3(from, land, k);
        p[1] += Math.sin(k * Math.PI) * 0.5;
        const sink = ramp(t, 16.9, 17.6);
        return <Bead key={i} p={[p[0], p[1] - sink * 0.02, p[2]]} r={0.05 * (1 - sink * 0.25)} s={pop(t, at, 0.3)} />;
      })}
      <Kopi pos={[2.1, 0, 0.3]} rotY={-0.6} f={t > 14.8 ? waveF(t) : idleF(t)} scale={0.62} />
    </group>
  );
};

// ───────────────────────────────── C the river carries the ions; a glass of river water
const STREAM: V3[] = [
  [-8, 0.05, 0.3],
  [-4.5, 0.05, -0.25],
  [-1.2, 0.05, 0.25],
  [2.0, 0.05, -0.15],
  [5.0, 0.05, 0.2],
  [8.0, 0.05, 0.0],
];
const SceneSungai: React.FC<SP> = ({ t }) => (
  <group>
    {ground("#A8C770")}
    <Backdrop color="#D3E6EE" z={-8} />
    {[-6, -2.5, 1.5, 5.5].map((x, i) => (
      <Hill key={i} p={[x, 0, -3.4 - (i % 2) * 0.8]} s={[2.0, 0.9 + (i % 2) * 0.3, 1.2]} color={i % 2 ? P.hillFar : P.hillMid} />
    ))}
    {Array.from({ length: 9 }, (_, i) => (
      <FeltTree key={i} p={[-6 + i * 1.6, 0, -1.4 - rnd(i * 2.2) * 0.8]} s={0.7 + rnd(i) * 0.3} color={i % 3 ? P.yarnGreen : P.hillFar} />
    ))}
    <mesh position={[0, 0.006, 0]} material={felt(C.sand, 6)} receiveShadow>
      <boxGeometry args={[18, 0.012, 0.9]} />
    </mesh>
    <YarnRiver t={t} pts={STREAM} width={0.1} r={0.055} len={16} />
    {Array.from({ length: 8 }, (_, i) => {
      const u = (0.04 + i / 8 + step12(t) * 0.012) % 1;
      const p = riverPoint(STREAM, u);
      return <Bead key={i} p={[p[0], 0.17, p[2] + (rnd(i * 4.7) - 0.5) * 0.25]} r={0.06} s={pop(t, 18.6 + i * 0.1)} />;
    })}
    {Array.from({ length: 6 }, (_, i) => (
      <Fuzzy key={i} geometry={ROCK} color={i % 2 ? "#9C9893" : "#85827E"} position={[-5 + i * 2.1, 0.08, 0.7 + rnd(i * 9) * 0.3]} scale={[0.16, 0.1, 0.14]} shells={2} spacing={0.02} />
    ))}
    <Glass p={[4.15, 0, 0.95]} n={3} s={1.9} seed={8} />
    <Kopi pos={[4.95, 0, 1.25]} rotY={-0.55} f={t > 27.2 ? waveF(t) : idleF(t)} scale={0.62} />
  </group>
);

// ───────────────────────────────── D the sea is the end of the road: sun lifts water, salt stays
const CLOUD_D: V3 = [0.6, 3.4, -3.4];
const MTN_D: V3 = [-3.4, 0, -6.6];
const SceneUap: React.FC<SP> = ({ t }) => {
  const cloudMove = ramp(t, 38.9, 40.4);
  const cp = lerp3(CLOUD_D, [MTN_D[0] + 0.3, 3.6, MTN_D[2] + 0.8], cloudMove);
  const beads = useMemo(() => Array.from({ length: 34 }, (_, i) => [(rnd(i * 2.3) - 0.5) * 4.4, 0.12, -0.4 - rnd(i * 6.1) * 3.2] as V3), []);
  return (
    <group>
      {ground("#B2C97A")}
      <FeltSea t={t} w={12} d={9} pos={[0.6, 0.05, -2.2]} />
      <mesh position={[0, 0.03, 2.5]} material={felt(C.sand, 5)} receiveShadow>
        <boxGeometry args={[14, 0.03, 1.6]} />
      </mesh>
      <Backdrop color="#DCEAEE" z={-10} />
      <Mountain p={MTN_D} h={3.1} r={1.9} />
      <Mountain p={[-5.8, 0, -7.4]} h={2.2} r={1.4} />
      <YarnRiver t={t} pts={[[-3.0, 0.05, -5.0], [-2.3, 0.05, -4.0], [-2.6, 0.05, -2.8], [-1.8, 0.05, -1.8]]} len={6} />
      <ButtonSun p={[1.4, lerp(2.6, 4.4, ramp(t, 32.5, 34.8)), -5.4]} r={0.85} glow={0.5 + ramp(t, 34.6, 35.2) * 0.9} rotZ={step12(t) * 0.2} />
      {beads.map((p, i) => (
        <Bead key={i} p={[p[0], p[1] + Math.sin(step12(t) * 1.5 + i) * 0.015, p[2]]} r={0.05} />
      ))}
      <BeadPile p={[0.3, 0.08, -1.0]} k={ramp(t, 37.4, 39.0)} max={70} radius={0.42} r={0.045} />
      {Array.from({ length: 14 }, (_, i) => {
        const at = 34.9 + i * 0.22;
        const life = (step12(t) - at) / 2.4;
        const from = beads[i * 2];
        return <SteamPuff key={i} from={[from[0], 0.2, from[2]]} to={[CLOUD_D[0] + (rnd(i) - 0.5) * 0.8, CLOUD_D[1] - 0.2, CLOUD_D[2]]} life={life} />;
      })}
      <Cloud p={cp} s={ramp(t, 36.0, 38.6) * 1.3} />
      <Rain t={t} center={[cp[0], cp[1] - 0.3, cp[2]]} w={1.6} d={0.9} fall={2.8} n={36} on={ramp(t, 39.3, 39.9)} seed={4} />
      {Array.from({ length: 5 }, (_, i) => {
        const u = clamp01((step12(t) - 41.2 - i * 0.25) / 1.6);
        if (u <= 0) return null;
        const p = spline([[-3.0, 0.15, -5.0], [-2.3, 0.15, -4.0], [-2.6, 0.15, -2.8], [-1.8, 0.15, -1.8]], u);
        return <Bead key={i} p={p} r={0.06} glow />;
      })}
    </group>
  );
};

// ───────────────────────────────── E the cycle repeats: salt in, water out, pile grows
const SceneSiklus: React.FC<SP> = ({ t }) => <Panorama t={t} ring={ramp(t, 43.0, 44.6)} pile={0.15 + 0.85 * ramp(t, 44.0, 51.0)} glass={false} />;

// ───────────────────────────────── F seabed cross-section: crack, magma, hot chimney
const VENT: V3 = [0.4, 0, 1.0];
const SceneDasar: React.FC<SP> = ({ t }) => {
  const heat = ramp(t, 55.6, 56.8);
  const plume = ramp(t, 57.4, 58.4);
  const crack: V3[] = [
    [0.5, -1.55, 2.05],
    [0.15, -1.05, 2.05],
    [0.6, -0.55, 2.05],
    [0.35, -0.05, 2.05],
  ];
  return (
    <group>
      <mesh position={[0, 1.6, -4]} material={woolMaterial(C.deepFelt, 3)}>
        <planeGeometry args={[30, 18]} />
      </mesh>
      <mesh position={[0, 4.4, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt("#3D98A6", 4)}>
        <planeGeometry args={[30, 12]} />
      </mesh>
      {/* strata: sand floor, brown sediment, dark rock */}
      <mesh position={[0, -0.2, 0]} material={felt("#C8A774", 6)} receiveShadow>
        <boxGeometry args={[14, 0.4, 4]} />
      </mesh>
      <mesh position={[0, -0.9, 0]} material={felt("#8B6A4E", 6)} receiveShadow>
        <boxGeometry args={[14, 1.0, 4]} />
      </mesh>
      <mesh position={[0, -2.1, 0]} material={felt("#5E4B52", 6)} receiveShadow>
        <boxGeometry args={[14, 1.4, 4]} />
      </mesh>
      {Array.from({ length: 40 }, (_, i) => (
        <mesh key={i} geometry={CYL} material={felt(C.cream, 1)} position={[-6.8 + i * 0.35, -0.4, 2.01]} rotation={[Math.PI / 2, 0, 0]} scale={[0.02, 0.02, 0.02]} />
      ))}
      <GrowTube pts={crack} k={ramp(t, 54.9, 56.2)} color={C.rust} r={0.06} glow={heat > 0.3} />
      <MagmaBlob p={[0.5, -2.1, 1.9]} s={[1.5, 0.45, 0.25]} heat={heat} />
      <MagmaBlob p={[-0.6, -2.3, 1.95]} s={[0.7, 0.3, 0.15]} heat={heat * 0.8} />
      {heat > 0.05 ? <pointLight position={[0.4, -1.2, 2.8]} color="#FF7A35" intensity={6 * heat} distance={6} decay={1.6} /> : null}
      {/* chimney: stacked dark felt cones */}
      <Fuzzy geometry={CONE} color="#4E4646" position={[VENT[0], 0.6, VENT[2]]} scale={[0.55, 1.2, 0.55]} shells={3} spacing={0.02} />
      <Fuzzy geometry={CYL} color="#5A5050" position={[VENT[0], 1.25, VENT[2]]} scale={[0.18, 0.3, 0.18]} shells={2} spacing={0.02} />
      <mesh position={[VENT[0], 1.42, VENT[2]]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.15, 24]} />
        <meshStandardMaterial color="#FF6A2B" emissive="#FF5A1F" emissiveIntensity={0.4 + heat * 2} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const life = ((step12(t) - 57.4 - i * 0.2) / 2.2) % 1;
        if (plume <= 0 || step12(t) < 57.4 + i * 0.2) return null;
        return <SteamPuff key={i} from={[VENT[0], 1.45, VENT[2]]} to={[VENT[0] + (rnd(i) - 0.5) * 1.2, 3.4, VENT[2] + (rnd(i * 2) - 0.5) * 0.6]} life={life} />;
      })}
      {Array.from({ length: 10 }, (_, i) => {
        const k = ((step12(t) - 57.6 - i * 0.18) / 1.5) % 1;
        if (step12(t) < 57.6 + i * 0.18) return null;
        return <Bead key={i} p={[VENT[0] + (rnd(i * 3) - 0.5) * 0.9 * k, 1.5 + k * 2.2, VENT[2] + 0.2]} r={0.05} glow />;
      })}
      {/* felt seaweed and pebbles */}
      {[-3.4, -2.6, 2.4, 3.3].map((x, i) => (
        <Fuzzy key={i} geometry={CONE} color={i % 2 ? "#3F8A5A" : "#57A06A"} position={[x, 0.45, 0.4 - i * 0.2]} scale={[0.14, 0.9 + i * 0.1, 0.14]} shells={2} spacing={0.03} />
      ))}
      {Array.from({ length: 7 }, (_, i) => (
        <Fuzzy key={i} geometry={ROCK} color={i % 2 ? "#9C9893" : "#7E7B78"} position={[-3 + i * 1.05, 0.06, 1.3 - rnd(i * 5) * 0.8]} scale={[0.2, 0.12, 0.18]} shells={2} spacing={0.02} />
      ))}
    </group>
  );
};

// ───────────────────────────────── G data table: 35 g scale, 85 % pie, salt shaker
const tagTexture = (text: string, aspect: number) => {
  const W = 128 * aspect;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = 128;
  const g = c.getContext("2d")!;
  g.fillStyle = P.hudPaper;
  g.fillRect(0, 0, W, 128);
  g.setLineDash([12, 8]);
  g.lineWidth = 6;
  g.strokeStyle = P.hudAccent;
  g.strokeRect(10, 10, W - 20, 108);
  g.fillStyle = P.hudInk;
  // shrink the font until the label fits on one line
  let size = 64;
  do {
    g.font = `900 ${size}px Manrope, Arial, sans-serif`;
    size -= 2;
  } while (g.measureText(text).width > W - 48 && size > 24);
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText(text, W / 2, 66);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
};
const Tag: React.FC<{ p: V3; text: string; w: number; aspect?: number }> = ({ p, text, w, aspect = 2 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: tagTexture(text, aspect), roughness: 1 }), [text, aspect]);
  return (
    <mesh position={p} material={m}>
      <planeGeometry args={[w, w / aspect]} />
    </mesh>
  );
};
const PieWedge: React.FC<{ r: number; start: number; len: number; color: string; y: number }> = ({ r, start, len, color, y }) =>
  len <= 0.001 ? null : (
    <mesh position={[0, y, 0]} material={felt(color, 1)} castShadow receiveShadow>
      <cylinderGeometry args={[r, r, 0.14, 64, 1, false, start, len]} />
    </mesh>
  );

const SceneMeja: React.FC<SP> = ({ t }) => {
  const tip = 0.16 * ramp(t, 60.4, 61.4);
  const pie = ramp(t, 62.75, 63.6);
  const pour = clamp01((step12(t) - 66.5) / 1.0);
  return (
    <group>
      <mesh position={[1.4, 1.8, -2.2]} material={woolMaterial("#E6D3B3", 3)}>
        <planeGeometry args={[20, 10]} />
      </mesh>
      <mesh position={[1.4, -0.12, 0]} material={felt(C.wood, 5)} receiveShadow>
        <boxGeometry args={[11, 0.24, 4]} />
      </mesh>
      {Array.from({ length: 44 }, (_, i) => (
        <mesh key={i} geometry={CYL} material={felt(C.cream, 1)} position={[-4 + i * 0.25, -0.05, 2.01]} rotation={[Math.PI / 2, 0, 0]} scale={[0.018, 0.02, 0.018]} />
      ))}
      {/* balance: spool post + yarn beam; jar (1 kg) left, 35 g bead mound right */}
      <group position={[-1.4, 0, 0]}>
        <mesh geometry={CYL} material={felt(P.yarnBrown, 1)} position={[0, 0.06, 0]} scale={[0.45, 0.12, 0.45]} castShadow />
        <mesh geometry={CYL} material={felt(C.wood, 2)} position={[0, 0.6, 0]} scale={[0.07, 1.1, 0.07]} castShadow />
        <group position={[0, 1.15, 0]} rotation={[0, 0, tip]}>
          <mesh material={felt(C.rust, 2)} castShadow>
            <boxGeometry args={[2.0, 0.07, 0.1]} />
          </mesh>
          {[-1, 1].map((s) => (
            <group key={s} position={[s * 0.92, 0, 0]} rotation={[0, 0, -tip]}>
              <mesh geometry={CYL} material={felt(P.yarnBrown, 1)} position={[0, -0.25, 0]} scale={[0.012, 0.5, 0.012]} />
              <mesh geometry={CYL} material={felt(P.stitchCream, 2)} position={[0, -0.5, 0]} scale={[0.36, 0.04, 0.36]} castShadow />
              {s < 0 ? (
                <group position={[0, -0.48, 0]}>
                  <mesh material={glassMat()} position={[0, 0.25, 0]}>
                    <cylinderGeometry args={[0.24, 0.24, 0.5, 32, 1, true]} />
                  </mesh>
                  <mesh material={waterMat()} position={[0, 0.2, 0]}>
                    <cylinderGeometry args={[0.225, 0.225, 0.38, 32]} />
                  </mesh>
                  <mesh geometry={CYL} material={felt(P.scarf, 2)} position={[0, 0.52, 0]} scale={[0.26, 0.05, 0.26]} />
                  <Tag p={[0, 0.25, 0.26]} text="1 kg" w={0.42} />
                </group>
              ) : (
                <group position={[0, -0.48, 0]}>
                  <BeadPile p={[0, 0, 0]} k={ramp(t, 60.2, 61.6)} max={35} radius={0.26} r={0.04} />
                  <Tag p={[0, 0.3, 0.3]} text="35 g" w={0.42} />
                </group>
              )}
            </group>
          ))}
        </group>
      </group>
      {/* pie: 85 % sodium + chloride. Small, raised above the subtitle band, on a felt backing board for depth. */}
      <mesh position={[2.0, 0.95, -0.55]} material={woolMaterial(P.stitchCream, 2)} castShadow receiveShadow>
        <boxGeometry args={[1.5, 1.3, 0.06]} />
      </mesh>
      <mesh geometry={CYL} material={felt(P.yarnBrown, 1)} position={[2.0, 0.42, -0.1]} scale={[0.04, 0.84, 0.04]} castShadow />
      <mesh geometry={CYL} material={felt(P.yarnBrown, 1)} position={[2.0, 0.03, -0.1]} scale={[0.22, 0.06, 0.22]} castShadow />
      <group position={[2.0, 1.02, 0]} rotation={[1.2, 0, 0]}>
        <PieWedge r={0.34} start={0} len={Math.PI * 2 * 0.85 * pie} color={P.hudAccent} y={0} />
        <PieWedge r={0.34} start={Math.PI * 2 * 0.85} len={Math.PI * 2 * 0.15 * pie} color={C.sea} y={0.02} />
        <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.075, 0]} material={felt(P.stitchCream, 1)}>
          <torusGeometry args={[0.35, 0.015, 6, 64]} />
        </mesh>
      </group>
      {pie > 0.4 ? (
        <>
          <Tag p={[2.0, 0.6, 0.05]} text="NATRIUM+KLORIDA 85%" w={0.95} aspect={6} />
          <Tag p={[2.0, 0.42, 0.05]} text="LAINNYA 15%" w={0.62} aspect={4} />
        </>
      ) : null}
      {/* Kopi beside the chart for scale */}
      <Kopi pos={[1.05, 0, 0.35]} rotY={0.5} scale={0.42} f={idleF(t)} />
      {/* salt shaker pours kitchen salt */}
      <group position={[4.4, 0, 0]} rotation={[0, 0, pour > 0 ? -0.9 * Math.sin(Math.min(1, pour * 2) * Math.PI * 0.5) : 0]}>
        <mesh material={glassMat()} position={[0, 0.45, 0]}>
          <cylinderGeometry args={[0.24, 0.27, 0.9, 32, 1, true]} />
        </mesh>
        <BeadPile p={[0, 0.02, 0]} k={1} max={60} radius={0.22} r={0.04} />
        <mesh material={felt("#C0C4C8", 2)} position={[0, 1.0, 0]} castShadow>
          <sphereGeometry args={[0.25, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2]} />
        </mesh>
      </group>
      {Array.from({ length: 10 }, (_, i) => {
        const k = clamp01(pour * 2 - i * 0.12);
        if (k <= 0) return null;
        return <Bead key={i} p={[4.9 + rnd(i) * 0.15, lerp(0.9, 0.04, k), (rnd(i * 2) - 0.5) * 0.2]} r={0.035} />;
      })}
      <BeadPile p={[5.05, 0.0, 0]} k={pour} max={30} radius={0.2} r={0.035} />
    </group>
  );
};

// ───────────────────────────────── H payoff: glowing beads ride the river (couriers), AUDIRA SAINS board
const ScenePayoff: React.FC<SP> = ({ t }) => (
  <Panorama t={t} golden glowLine={ramp(t, 68.0, 69.0)} pile={0.6 + 0.4 * ramp(t, 73.8, 75.0)} sign={pop(t, 70.2, 0.5)} glass={false} />
);

// ───────────────────────────────── I outro: Kopi waves by the river mouth (loops back to the hook)
const SceneOutro: React.FC<SP> = ({ t }) => <Panorama t={t} golden glowLine={1} pile={1} sign={1} wave />;

export const SCENES: Record<SceneId, React.FC<SP>> = {
  hook: SceneHook,
  batu: SceneBatu,
  sungai: SceneSungai,
  uap: SceneUap,
  siklus: SceneSiklus,
  dasar: SceneDasar,
  meja: SceneMeja,
  payoff: ScenePayoff,
  outro: SceneOutro,
};

export { saltMat, SPHERE };
