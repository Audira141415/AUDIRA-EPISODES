// EP50 Mike Tyson — shared hook set: Tyson (amber) under a single spot, holding a procedural championship belt.
// Used by Film (H0 + outro loop) and Cover (frame of the hook).
import React from "react";
import { Figure, idle } from "./chronicle/Figure.tsx";
import { INK } from "./chronicle/looks.ts";
import { mixLook, type Look } from "./chronicle/Stage.tsx";
import { Shafts } from "./chronicle/fxextra.tsx";
import type { CamKey, V3 } from "./chronicle/cam.ts";
import { FLOOR as F, PREDAWN, Ring, Stadium } from "./RingSet.tsx";
import { BOX2, BOXER_LOOK, LightPool, mixPose } from "./sets.tsx";
import { smooth } from "./timing.ts";

export const K = (t: number, pos: V3, target: V3, fov = 44, hold = false): CamKey => ({ t, pos, target, fov, hold });

/** Warm ring look (gold EP05 KO look), base for every ring scene. */
export const KO: Look = {
  ...PREDAWN,
  exposure: 1.35,
  key: { ...PREDAWN.key, color: "#ffd9a0", intensity: 4.4 },
  hemi: { sky: "#a07a5a", ground: "#2a1a12", intensity: 0.85 },
  fog: { color: "#54443e", density: 0.016 },
  sky: { ...PREDAWN.sky, zenith: "#2a1c22", horizon: "#b07a52", stars: 0, glow: 0.9 },
  bloom: { strength: 0.45, radius: 0.6, threshold: 0.7 },
  grade: { ...PREDAWN.grade, shadow: "#2a1410", high: "#ffcf8a", amount: 0.2, contrast: 0.3 },
  outline: { width: 1, halo: 0.45, gain: 2.2 },
};

/** Dark arena, one hard white spot from straight above the ring. */
export const HOOK_SPOT: Look = {
  ...KO,
  exposure: 1.12,
  key: { ...KO.key, pos: [0, 22, 2], color: "#fff1dc", intensity: 3.0 },
  bloom: { strength: 0.32, radius: 0.55, threshold: 0.78 },
  outline: { width: 1, halo: 0.28, gain: 1.7 },
  hemi: { sky: "#6a5a5a", ground: "#140c0a", intensity: 0.6 },
  fog: { color: "#1c1416", density: 0.02 },
  sky: { ...KO.sky, zenith: "#07070c", horizon: "#3a2a2c", glow: 0.45, stars: 0 },
  grade: { ...KO.grade, shadow: "#1a0c0c", high: "#ffe2b0", vignette: 0.56 },
};
const HOOK_DIM: Look = {
  ...HOOK_SPOT,
  exposure: 1.0,
  key: { ...HOOK_SPOT.key, color: "#ff9a7a", intensity: 2.2 },
  grade: { ...HOOK_SPOT.grade, shadow: "#2a0808", high: "#ff8a6a", amount: 0.3, vignette: 0.62 },
};

const GOLD = { color: "#e2b048", metalness: 0.9, roughness: 0.3, emissive: "#4a3008" };

/** Procedural championship belt. `k` 0 = intact, 1 = broken in two halves lying on the canvas. */
export const Belt: React.FC<{ pos: V3; k: number }> = ({ pos, k }) => {
  const s = smooth(k);
  return (
    <group position={pos} scale={1.3}>
      {[-1, 1].map((side) => {
        const y = -(pos[1] - F - 0.05) * s + 0.4 * Math.sin(Math.PI * Math.min(1, k * 1.4));
        return (
          <group key={side} position={[side * (0.01 + 0.85 * s), y, 0.25 * s]} rotation={[1.3 * s, side * 0.6 * s, side * 2.4 * s]}>
            <mesh position={[side * 0.24, 0, 0]} castShadow>
              <boxGeometry args={[0.46, 0.14, 0.03]} />
              <meshStandardMaterial color="#141012" roughness={0.55} metalness={0.2} />
            </mesh>
            {[0.1, 0.22, 0.34].map((x) => (
              <mesh key={x} position={[side * x, 0, 0.022]}>
                <cylinderGeometry args={[0.035, 0.035, 0.02, 16]} />
                <meshStandardMaterial {...GOLD} />
              </mesh>
            ))}
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.03]} castShadow>
              <cylinderGeometry args={[0.19, 0.19, 0.035, 40, 1, false, side > 0 ? 0 : Math.PI, Math.PI]} />
              <meshStandardMaterial {...GOLD} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0, 0.05]}>
              <cylinderGeometry args={[0.11, 0.11, 0.02, 40, 1, false, side > 0 ? 0 : Math.PI, Math.PI]} />
              <meshStandardMaterial color="#b0262a" metalness={0.5} roughness={0.35} emissive="#300808" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

export const TYSON_HOOK: V3 = [0.2, F, -2.5];

/** The hook set. `brk` 0..1 = belt breaking + spot dying; `cheer` crowd energy. */
export const HookSet: React.FC<{ t: number; brk: number; cheer?: number }> = ({ t, brk, cheer = 0.8 }) => {
  const drop = smooth((brk - 0.15) / 0.6);
  const pose = mixPose(idle(BOX2.victory(), t, 1, 0.8), idle(BOX2.wobble(), t, 1, 0.6), drop);
  const [x, y, z] = TYSON_HOOK;
  return (
    <group>
      <Stadium t={t} cheer={cheer * (1 - drop)} />
      <Ring banner="AUDIRA  ·  SPORT FACTS" />
      <group position={[x, y, z]}>
        <LightPool r={1.7} strength={0.28 * (1 - 0.6 * drop)} />
      </group>
      <Shafts from={[x, y + 10, z + 0.4]} tilt={0.06} len={10} width={1.7} count={4} color="#fff1dc" opacity={0.11 * (1 - 0.5 * drop)} t={t} />
      <Figure id={1} outline={INK.hero} pos={[x, y, z]} rotY={0} pose={pose} look={BOXER_LOOK} t={t} />
      <Belt pos={[x, y + 2.2, z + 0.22]} k={brk} />
      <pointLight position={[x - 2.2, y + 2.6, z - 1.6]} color="#ffb547" intensity={22} distance={9} decay={1.6} />
      <pointLight position={[x + 2.4, y + 2.2, z - 1.4]} color="#d8432f" intensity={14 * (1 + drop)} distance={9} decay={1.6} />
    </group>
  );
};

export const hookLook = (brk: number) => mixLook(HOOK_SPOT, HOOK_DIM, smooth(brk));

/** Hook camera keys (also the cover pose at t≈2). */
export const HOOK_KEYS = (end: number): CamKey[] => [
  K(0, [0.2, F + 1.35, 3.1], [0.2, F + 1.35, -2.5], 70),
  K(end, [-0.6, F + 1.3, 2.4], [0.3, F + 1.32, -2.5], 64),
];
