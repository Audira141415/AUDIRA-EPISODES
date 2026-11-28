// EP54 world: BROADCASTFORGE virtual studio (s0, s7) and a night final at a generic stadium (s1-s6).
// Players are generic AssetCharacter GLBs on team-colour rings (light blue = Argentina, red = France);
// names exist only as HUD text. No real faces, no real logos. Every beat reads CUE / SHOT (VO words).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AssetCharacter, type AssetCharacterProps } from "../../core/assets/AssetCharacter.tsx";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { SceneText } from "../../core/polish/Drei.tsx";
import { Ball, Goal, goalPlacement } from "../../core/sport/Equipment.tsx";
import { SportField } from "../../core/sport/Field.tsx";
import { Stadium } from "../../core/sport/Stadium.tsx";
import { M, type Team } from "../../core/sport/specs.ts";
import { BroadcastCurvedScreen3D } from "../../kits/broadcastforge/scene/BroadcastCurvedScreen3D.tsx";
import { VirtualNewsStudio3D } from "../../kits/broadcastforge/scene/VirtualNewsStudio3D.tsx";
import { CUE, SHOT } from "./cues.ts";
import { camDist, type Pose } from "./rig.ts";
import { clamp01, easeOutBack, lin, sceneAt, ss } from "./timing.ts";

type V3 = [number, number, number];
type Clip = NonNullable<AssetCharacterProps["clip"]>;
const PI = Math.PI;
export const ARG = "#7CC4FF";
export const FRA = "#FF4D5E";
const GOLD = "#FFC83D";
const IVORY = "#F4EBD6";
const NAVY = "#0B2545";
const OUT = "outfield-player-2b742a";
const GK = "goalkeeper-10017a";
const REF = "referee-9e9e73";
const PL = 1.2; // pitch player height (units, ~2 m)
const BS = 2; // ball readability scale
const BR = 0.11 * M * BS;
const pop = (t: number, at: number, d = 0.35) => easeOutBack(clamp01((t - at) / d));

const TEAM_A: Team = { name: "BIRU MUDA", top: "#75AADB", bottom: "#f4f1ea", socks: "#75AADB", shoes: "#1b1d22", keeper: "#2a2a2a" };
const TEAM_B: Team = { name: "BIRU TUA", top: "#1F3A93", bottom: "#f4f1ea", socks: "#d7263d", shoes: "#f4f1ea", keeper: "#ffd23f" };

// ---- keyframed actors ------------------------------------------------------------------------
type AK = { t: number; p: [number, number]; ry?: number; rz?: number; y?: number };
type Actor = { id: string; ring: string; a: number; b: number; keys: AK[]; clips: [number, Clip][]; size?: number; offset?: number };
const sample = (keys: AK[], t: number) => {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0;
  const m = (x: number, y: number) => x + (y - x) * k;
  return { x: m(a.p[0], b.p[0]), z: m(a.p[1], b.p[1]), ry: m(a.ry ?? 0, b.ry ?? a.ry ?? 0), rz: m(a.rz ?? 0, b.rz ?? 0), y: m(a.y ?? 0, b.y ?? 0) };
};
const clipAt = (clips: [number, Clip][], t: number) => {
  let c: Clip = clips[0][1];
  let at = clips[0][0];
  for (const [ct, cl] of clips) if (t >= ct) { c = cl; at = ct; }
  return { c, at };
};
const Ring: React.FC<{ x: number; z: number; color: string; r?: number }> = ({ x, z, color, r = 0.36 }) => (
  <mesh position={[x, 0.025, z]} rotation={[-PI / 2, 0, 0]}>
    <ringGeometry args={[r * 0.72, r, 40]} />
    <meshBasicMaterial color={color} transparent opacity={0.9} toneMapped={false} />
  </mesh>
);
const ActorView: React.FC<{ a: Actor; t: number }> = ({ a, t }) => {
  if (t < a.a || t >= a.b) return null;
  const s = sample(a.keys, t);
  const { c, at } = clipAt(a.clips, t);
  return (
    <>
      <Ring x={s.x} z={s.z} color={a.ring} r={(a.size ?? PL) * 0.3} />
      <group position={[s.x, s.y, s.z]} rotation={[0, 0, s.rz]}>
        <AssetCharacter id={a.id} clip={c} offset={(a.offset ?? 0) - at} size={a.size ?? PL} ground castShadow rotation={[0, s.ry, 0]} />
      </group>
    </>
  );
};

// ---- balls -----------------------------------------------------------------------------------
type BK = { t: number; p: V3 };
type BallTrack = { a: number; b: number; keys: BK[] };
const ballAt = (keys: BK[], t: number): V3 => {
  let i = 0;
  while (i < keys.length - 1 && keys[i + 1].t <= t) i++;
  const a = keys[i], b = keys[Math.min(i + 1, keys.length - 1)];
  const k = b.t > a.t ? clamp01((t - a.t) / (b.t - a.t)) : 0;
  return [a.p[0] + (b.p[0] - a.p[0]) * k, a.p[1] + (b.p[1] - a.p[1]) * k, a.p[2] + (b.p[2] - a.p[2]) * k];
};
const BallView: React.FC<{ tr: BallTrack; t: number }> = ({ tr, t }) => {
  if (t < tr.a || t >= tr.b) return null;
  const p = ballAt(tr.keys, t);
  return <Ball kind="football" position={p} spin={[t * 9, t * 4, 0]} scale={BS} />;
};

// ---- the match, in core/sport units (goal lines z = +-31.5, penalty spots z = +-24.9) ---------
const SPOT = 24.9;
const KL = 31.0; // keeper line
const dive = (t0: number, x: number, z: number, dir: 1 | -1, ry: number): AK[] => [
  { t: t0, p: [0, z], ry },
  { t: t0 + 0.35, p: [x * dir, z], ry, rz: -1.2 * dir, y: 0.2 },
];
const ACTORS: Actor[] = [
  // s1 walkout: four light-blue and four red players walk out side by side
  ...[-3, -1, 1, 3].flatMap((z, i): Actor[] => [
    { id: OUT, ring: ARG, a: 24, b: 29.45, offset: i * 0.3, keys: [{ t: 24.5, p: [-1.4, z - 7] }, { t: 28, p: [-1.4, z] }, { t: 29.45, p: [-1.4, z], ry: -0.5 }], clips: [[24, "Walk"], [28, "Idle"]] },
    { id: OUT, ring: FRA, a: 24, b: 29.45, offset: i * 0.3 + 0.15, keys: [{ t: 24.5, p: [1.4, z - 7] }, { t: 28, p: [1.4, z] }, { t: 29.45, p: [1.4, z], ry: 0.5 }], clips: [[24, "Walk"], [28, "Idle"]] },
  ]),
  // s2 Messi penalty 23'
  { id: OUT, ring: ARG, a: 29.45, b: 36, keys: [{ t: 29.45, p: [-1.4, 22.4] }, { t: 32.45, p: [-1.4, 22.4] }, { t: SHOT.messiPen, p: [-0.15, 24.6] }, { t: 34.2, p: [1.5, 26.5], ry: PI }], clips: [[29.45, "Idle"], [32.45, "Run"], [SHOT.messiPen + 0.05, "Cheer"]] },
  { id: GK, ring: FRA, a: 29.45, b: 38.5, keys: [{ t: 29.45, p: [0, KL], ry: PI }, ...dive(SHOT.messiPen - 0.05, 1.0, KL, -1, PI), { t: 34.3, p: [0, KL], ry: PI }, ...dive(SHOT.diMaria, 1.0, KL, 1, PI)], clips: [[29.45, "Idle"]] },
  // s2 Di Maria 36' with a red defender chasing
  { id: OUT, ring: ARG, a: 34.28, b: 38.5, keys: [{ t: 34.28, p: [-9, 14.5], ry: 0.62 }, { t: SHOT.diMaria, p: [-2.6, 23.4], ry: 0.62 }, { t: 36.4, p: [-3.6, 25.5], ry: PI - 0.6 }], clips: [[34.28, "Run"], [36.0, "Cheer"]] },
  { id: OUT, ring: FRA, a: 34.28, b: 38.5, offset: 0.4, keys: [{ t: 34.28, p: [-10.5, 13.0], ry: 0.62 }, { t: SHOT.diMaria, p: [-4.0, 22.0], ry: 0.62 }, { t: 36.2, p: [-4.4, 22.6], ry: 0.62 }], clips: [[34.28, "Run"], [36.2, "Idle"]] },
  // s2 France walking with heads down, no shot on goal
  ...[[-1, 4.2], [1.2, 5.6], [0.2, 7.2]].map(([x, z], i): Actor => ({ id: OUT, ring: FRA, a: 38.55, b: 43.05, offset: i * 0.4, keys: [{ t: 38.55, p: [x, z], ry: PI }, { t: 43.05, p: [x, z - 2.6], ry: PI }], clips: [[38.55, "Walk"]] })),
  // s3 Mbappe penalty 80', the run back, the volley
  { id: OUT, ring: FRA, a: 43.05, b: 55.9, keys: [
    { t: 43.05, p: [1.3, -22.4], ry: PI }, { t: 45.5, p: [1.3, -22.4], ry: PI }, { t: SHOT.mbappePen, p: [0.15, -24.6], ry: PI },
    { t: 46.5, p: [0.5, -25.6], ry: 0 }, { t: 47.55, p: [0.6, -24.9], ry: 0 },
    // "97 detik kemudian": time skip, Mbappe already driving at goal with the ball, one-two with Thuram, the volley
    { t: 47.6, p: [3.5, -12.0], ry: PI }, { t: 50.7, p: [2.0, -19.0], ry: PI }, { t: 52.25, p: [0.8, -22.2], ry: PI }, { t: 53.5, p: [0.4, -24.5], ry: 0.3 },
  ], clips: [[43.05, "Idle"], [45.5, "Run"], [46.1, "Cheer"], [47.6, "Run"], [52.55, "Cheer"]] },
  { id: GK, ring: ARG, a: 43.05, b: 55.9, keys: [{ t: 43.05, p: [0, -KL], ry: 0 }, ...dive(SHOT.mbappePen - 0.05, 1.0, -KL, 1, 0), { t: 47.3, p: [0, -KL], ry: 0 }, ...dive(SHOT.volley, 1.0, -KL, -1, 0)], clips: [[43.05, "Idle"]] },
  { id: OUT, ring: FRA, a: 47.4, b: 55.9, offset: 0.7, keys: [{ t: 47.4, p: [8.5, -16], ry: -2.03 }, { t: CUE.thuram, p: [6.5, -19.5], ry: -2.03 }], clips: [[47.4, "Run"], [CUE.thuram, "Point"]] },
  { id: OUT, ring: ARG, a: 47.4, b: 55.9, offset: 0.2, keys: [{ t: 47.4, p: [-1.5, -16], ry: PI }, { t: SHOT.volley, p: [-0.6, -21.6], ry: PI }], clips: [[47.4, "Run"], [SHOT.volley, "Idle"]] },
  // s4 Messi 3-2 at the +z end
  { id: OUT, ring: ARG, a: 55.9, b: 61.3, offset: 0.5, keys: [{ t: 55.9, p: [-2.5, 22.5], ry: 0.35 }, { t: 57.7, p: [-1.0, 26.0], ry: 0.35 }], clips: [[55.9, "Run"], [57.75, "Idle"]] },
  { id: GK, ring: FRA, a: 55.9, b: 61.3, keys: [{ t: 55.9, p: [0, KL], ry: PI }, { t: 57.6, p: [0, KL], ry: PI }, { t: 57.95, p: [1.6, 30.6], ry: PI, rz: 1.3, y: 0.2 }], clips: [[55.9, "Idle"]] },
  { id: OUT, ring: ARG, a: 55.9, b: 61.3, keys: [{ t: 55.9, p: [1.5, 25.2], ry: 0.2 }, { t: SHOT.messiEt - 0.2, p: [0.5, 29.6], ry: 0.1 }, { t: 58.6, p: [1.2, 28.5], ry: PI + 0.4 }], clips: [[55.9, "Run"], [SHOT.messiEt + 0.25, "Cheer"]] },
  { id: OUT, ring: FRA, a: 55.9, b: 61.3, offset: 0.3, keys: [{ t: 55.9, p: [0.9, 31.2], ry: PI }, { t: 58.3, p: [0.6, 31.4], ry: PI }], clips: [[55.9, "Idle"], [57.9, "Run"], [58.5, "Idle"]] },
  // s4 Mbappe shot, Montiel's arm, the referee, penalty 118', hat-trick
  { id: OUT, ring: FRA, a: 61.3, b: 75.45, keys: [
    { t: 61.3, p: [0.8, -14.5], ry: PI }, { t: 64.0, p: [0.6, -18.4], ry: PI }, { t: 66.6, p: [0.9, -19.6], ry: PI },
    { t: 67.4, p: [1.2, -22.6], ry: PI }, { t: SHOT.mbappePen2, p: [0.15, -24.6], ry: PI }, { t: 68.4, p: [0.3, -25.5], ry: 0.2 },
  ], clips: [[61.3, "Run"], [64.05, "Idle"], [67.6, "Run"], [68.25, "Cheer"]] },
  { id: OUT, ring: ARG, a: 61.3, b: 66.8, keys: [{ t: 61.3, p: [0.3, -22.6], ry: 0 }], clips: [[61.3, "Idle"], [64.2, "Point"]] },
  { id: REF, ring: "#F4EBD6", a: 61.3, b: 67.3, keys: [{ t: 61.3, p: [5, -16], ry: -2.48 }, { t: CUE.menit118, p: [3.4, -20.5], ry: -2.48 }], clips: [[61.3, "Run"], [CUE.menit118, "Point"]] },
  { id: GK, ring: ARG, a: 61.3, b: 75.45, keys: [{ t: 61.3, p: [0, -KL], ry: 0 }, ...dive(SHOT.mbappePen2 - 0.05, 1.0, -KL, -1, 0), { t: 69.5, p: [0, -KL], ry: 0 }], clips: [[61.3, "Idle"]] },
  // s5 shootout: line-up at the centre circle, Martinez, Coman, Tchouameni, Montiel
  ...[-3.5, -2.5, -1.5, -0.5, 0.5, 1.5, 2.5, 3.5].map((x, i): Actor => ({ id: OUT, ring: x < 0 ? ARG : FRA, a: 75.45, b: 89.8, offset: i * 0.37, keys: [{ t: 75.45, p: [x, -4], ry: PI }], clips: [[75.45, "Idle"]] })),
  { id: GK, ring: ARG, a: 75.45, b: 81.3, keys: [{ t: 75.45, p: [0, -KL], ry: 0 }, { t: 79.15, p: [0, -KL], ry: 0 }, ...dive(SHOT.coman, 1.0, -KL, -1, 0).map((k) => ({ ...k, t: k.t })), { t: 80.3, p: [0, -KL], ry: 0 }, { t: 80.85, p: [0, -KL], ry: 0 }, { t: 81.2, p: [-0.9, -KL], ry: 0, rz: 1.2, y: 0.2 }], clips: [[75.45, "Idle"], [CUE.kiper, "Wave"], [78.3, "Idle"]] },
  { id: OUT, ring: FRA, a: 78.0, b: 80.3, keys: [{ t: 78.0, p: [1.2, -22.6], ry: PI }, { t: 78.7, p: [1.2, -22.6], ry: PI }, { t: SHOT.coman, p: [0.15, -24.6], ry: PI }], clips: [[78.0, "Idle"], [78.7, "Run"], [SHOT.coman + 0.05, "Idle"]] },
  { id: OUT, ring: FRA, a: 80.3, b: 81.3, offset: 0.5, keys: [{ t: 80.3, p: [1.2, -22.6], ry: PI }, { t: SHOT.tchouameni, p: [0.15, -24.6], ry: PI }], clips: [[80.3, "Run"], [SHOT.tchouameni + 0.05, "Idle"]] },
  { id: GK, ring: FRA, a: 81.3, b: 83.4, keys: [{ t: 81.3, p: [0, -KL], ry: 0 }, ...dive(SHOT.montiel - 0.05, 1.0, -KL, -1, 0)], clips: [[81.3, "Idle"]] },
  { id: OUT, ring: ARG, a: 81.3, b: 85.4, keys: [{ t: 81.3, p: [1.2, -22.6], ry: PI }, { t: SHOT.montiel, p: [0.15, -24.6], ry: PI }, { t: 82.8, p: [-0.2, -23.4], ry: 0.2 }], clips: [[81.3, "Run"], [82.3, "Cheer"]] },
  ...[[-1.6, -22.4], [1.6, -22.0], [-0.9, -21.4], [0.9, -21.0]].map(([x, z], i): Actor => ({ id: OUT, ring: ARG, a: 82.3, b: 85.4, offset: i * 0.3, keys: [{ t: 82.3, p: [x * 2, -12], ry: PI }, { t: 83.6, p: [x, z], ry: PI }, { t: 83.8, p: [x, z], ry: x < 0 ? 0.6 : -0.6 }], clips: [[82.3, "Run"], [83.6, "Cheer"]] })),
  // s6 a generic champion behind the trophy
  { id: OUT, ring: ARG, a: 89.8, b: 100.2, size: 1.8, keys: [{ t: 89.8, p: [0, -0.9], ry: 0 }], clips: [[89.8, "Idle"], [CUE.goldenBall, "Cheer"]] },
];

const BALLS: BallTrack[] = [
  { a: 29.45, b: 34.3, keys: [{ t: 29.45, p: [0, BR, SPOT] }, { t: SHOT.messiPen, p: [0, BR, SPOT] }, { t: 33.45, p: [1.5, 0.9, 31.6] }, { t: 33.6, p: [1.6, 0.7, 32.3] }, { t: 34.2, p: [1.6, BR, 32.2] }] },
  { a: 34.3, b: 38.5, keys: [{ t: 34.3, p: [-8.6, BR, 15.2] }, { t: SHOT.diMaria, p: [-2.3, BR, 23.8] }, { t: 36.0, p: [-1.4, 0.35, 31.6] }, { t: 36.2, p: [-1.4, 0.3, 32.3] }, { t: 37, p: [-1.4, BR, 32.2] }] },
  { a: 43.05, b: 47.3, keys: [{ t: 43.05, p: [0, BR, -SPOT] }, { t: SHOT.mbappePen, p: [0, BR, -SPOT] }, { t: 46.4, p: [-1.5, 0.5, -31.6] }, { t: 46.55, p: [-1.5, 0.4, -32.3] }, { t: 47.3, p: [-1.5, BR, -32.2] }] },
  { a: 47.6, b: 55.9, keys: [{ t: 47.6, p: [3.35, BR, -12.6] }, { t: 50.0, p: [2.25, BR, -17.9] }, { t: CUE.thuram, p: [6.2, BR, -19.6] }, { t: 51.8, p: [3.5, 1.6, -21.8] }, { t: SHOT.volley, p: [0.9, 0.55, -22.45] }, { t: 52.6, p: [1.7, 1.0, -31.6] }, { t: 52.75, p: [1.7, 0.9, -32.3] }, { t: 53.5, p: [1.7, BR, -32.2] }] },
  { a: 55.9, b: 61.3, keys: [{ t: 55.9, p: [-2.3, BR, 22.9] }, { t: 57.7, p: [-1.0, BR, 26.2] }, { t: 57.95, p: [1.3, 0.4, 30.4] }, { t: SHOT.messiEt, p: [0.5, BR, 29.8] }, { t: 58.45, p: [0.4, 0.3, 32.3] }, { t: 59, p: [0.4, BR, 32.3] }] },
  { a: 61.3, b: 66.6, keys: [{ t: 61.3, p: [0.9, BR, -14.0] }, { t: 64.0, p: [0.6, BR, -18.0] }, { t: SHOT.handball, p: [0.55, 0.85, -22.35] }, { t: 64.9, p: [1.4, BR, -21.0] }] },
  { a: 66.6, b: 75.45, keys: [{ t: 66.6, p: [0, BR, -SPOT] }, { t: SHOT.mbappePen2, p: [0, BR, -SPOT] }, { t: 68.3, p: [1.6, 0.6, -31.6] }, { t: 68.45, p: [1.7, 0.5, -32.3] }, { t: 69.2, p: [1.7, BR, -32.2] }] },
  { a: 78.0, b: 80.25, keys: [{ t: 78.0, p: [0, BR, -SPOT] }, { t: SHOT.coman, p: [0, BR, -SPOT] }, { t: 79.5, p: [-1.6, 0.5, -30.9] }, { t: 80.0, p: [-2.6, BR, -27.6] }] },
  { a: 80.3, b: 81.3, keys: [{ t: 80.3, p: [0, BR, -SPOT] }, { t: SHOT.tchouameni, p: [0, BR, -SPOT] }, { t: 81.25, p: [4.7, 0.6, -33.1] }] },
  { a: 81.3, b: 85.4, keys: [{ t: 81.3, p: [0, BR, -SPOT] }, { t: SHOT.montiel, p: [0, BR, -SPOT] }, { t: 82.3, p: [1.7, 0.3, -31.6] }, { t: 82.45, p: [1.7, 0.3, -32.4] }, { t: 83.2, p: [1.7, BR, -32.3] }] },
];

// net bulges: [from, to, worldX, height(units), end]
const BULGES: [number, number, number, number, 1 | -1][] = [
  [33.45, 34.6, 1.5, 0.9, 1], [36.0, 37.2, -1.4, 0.35, 1], [58.45, 59.6, 0.4, 0.3, 1],
  [46.4, 47.6, -1.5, 0.5, -1], [52.6, 54.0, 1.7, 1.0, -1], [68.3, 69.5, 1.6, 0.6, -1], [82.3, 83.4, 1.7, 0.3, -1],
];
const bulgeFor = (end: 1 | -1, t: number) => {
  const b = BULGES.find(([a, z, , , e]) => e === end && t >= a && t < z);
  if (!b) return undefined;
  const k = Math.sin(clamp01((t - b[0]) / (b[1] - b[0])) * PI);
  return { x: (end === 1 ? -b[2] : b[2]) / M, y: b[3] / M, amount: 0.7 * k };
};

const Star: React.FC<{ p: V3; k: number; pulse: number; label: string }> = ({ p, k, pulse, label }) => {
  const geo = useMemo(() => {
    const s = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.17 : 0.4;
      const a = (i / 10) * PI * 2 + PI / 2;
      if (i === 0) s.moveTo(Math.cos(a) * r, Math.sin(a) * r);
      else s.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.1, bevelEnabled: true, bevelSize: 0.03, bevelThickness: 0.03, bevelSegments: 2 });
    g.center();
    return g;
  }, []);
  if (k <= 0.01) return null;
  return (
    <group position={p} scale={k * (1 + 0.18 * pulse)}>
      <mesh geometry={geo} rotation={[0, Math.sin(k * PI) * 0.6, 0]} castShadow>
        <meshStandardMaterial color={GOLD} metalness={1} roughness={0.22} emissive={GOLD} emissiveIntensity={0.25 + 0.6 * pulse} />
      </mesh>
      <SceneText position={[0, -0.62, 0]} fontSize={0.3} color={IVORY} anchorX="center" anchorY="middle" outlineWidth={0.012} outlineColor="#000">{label}</SceneText>
    </group>
  );
};

const Cup: React.FC<{ y: number }> = ({ y }) => {
  const geo = useMemo(() => {
    const pts = [[0, 0], [0.16, 0], [0.16, 0.04], [0.08, 0.08], [0.06, 0.22], [0.1, 0.32], [0.16, 0.42], [0.17, 0.5], [0.12, 0.56], [0, 0.58]].map(([x, yy]) => new THREE.Vector2(x, yy));
    return new THREE.LatheGeometry(pts, 48);
  }, []);
  return (
    <mesh geometry={geo} position={[0, y, 0]} castShadow>
      <meshStandardMaterial color={GOLD} metalness={1} roughness={0.18} />
    </mesh>
  );
};

const Pitch: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const near = placementGoals;
  const s = sceneAt(t);
  const wide = s === 1 || (s === 4 && t > 74) || (s === 5 && t < 77);
  return (
    <>
      <SportField sport="football" />
      <Stadium f={f} sport="football" teams={[TEAM_A, TEAM_B]} boardText="AUDIRA SPORTFACTS" boardSub="FINAL 2022" accent={GOLD} shell={wide || s === 1} wave={0.6} />
      <Goal position={near[0].position} rotation={near[0].rotation} bulge={bulgeFor(1, t)} />
      <Goal position={near[1].position} rotation={near[1].rotation} bulge={bulgeFor(-1, t)} />
      {ACTORS.map((a, i) => <ActorView key={i} a={a} t={t} />)}
      {BALLS.map((b, i) => <BallView key={i} tr={b} t={t} />)}
      {/* Montiel's arm: red ring around the contact point */}
      {t >= SHOT.handball && t < 66.6 ? (
        <mesh position={[0.55, 0.85, -22.35]} rotation={[0, 0.6, 0]} scale={0.6 + 0.4 * pop(t, SHOT.handball, 0.3)}>
          <torusGeometry args={[0.32, 0.035, 12, 48]} />
          <meshBasicMaterial color="#FF3B3B" toneMapped={false} transparent opacity={0.6 + 0.4 * Math.abs(Math.sin(t * 6))} />
        </mesh>
      ) : null}
      {/* hat-trick: three gold balls pop above Mbappe */}
      {t >= 70.3 && t < 75.45
        ? [CUE.hattrick, CUE.hattrick + 0.25, CUE.hattrick + 0.5].map((at, i) => {
            const k = pop(t, at);
            return k > 0.01 ? (
              <group key={i} position={[0.3 + (i - 1) * 0.42, 1.75 + 0.04 * Math.sin(t * 3 + i), -25.5]} scale={k}>
                <AssetModel id="match-ball-0e675d" assetType="prop" size={0.3} tint={GOLD} metalness={1} roughness={0.25} />
              </group>
            ) : null;
          })
        : null}
      {/* three stars over the -z goal */}
      {t >= 85.3 && t < 89.8 ? (
        <>
          <Star p={[-1.1, 2.6, -31.5]} k={pop(t, 85.5, 0.45)} pulse={0} label="1978" />
          <Star p={[0, 2.6, -31.5]} k={pop(t, 86.3, 0.45)} pulse={ss(CUE.y1986 - 0.2, CUE.y1986 + 0.2, t) * (1 - ss(CUE.y1986 + 0.8, CUE.y1986 + 1.6, t))} label="1986" />
          <Star p={[1.1, 2.6, -31.5]} k={pop(t, 87.1, 0.45)} pulse={0.3 * ss(87.1, 87.6, t)} label="2022" />
        </>
      ) : null}
      {/* s6 trophy plinth, cup and two Golden Balls at the centre spot */}
      {s === 6 ? (
        <>
          <AssetModel id="natural-20-trophy-plinth-c31c9c" assetType="prop" size={1.0} ground castShadow />
          <Cup y={1.0} />
          {[["2014", -0.85], ["2022", 0.85]].map(([lab, x], i) => {
            const k = pop(t, CUE.goldenBall + i * 0.3, 0.4);
            const glow = ss(CUE.belumAda, CUE.belumAda + 0.4, t);
            return k > 0.01 ? (
              <group key={i} position={[x as number, 1.3 + 0.05 * Math.sin(t * 2 + i), 0.1]} scale={k}>
                <AssetModel id="match-ball-0e675d" assetType="prop" size={0.32} tint={GOLD} metalness={1} roughness={0.2} emissive={GOLD} emissiveIntensity={0.1 + 0.35 * glow} />
                <SceneText position={[0, -0.36, 0]} fontSize={0.2} color={IVORY} anchorX="center" anchorY="middle" outlineWidth={0.01} outlineColor="#000">{lab as string}</SceneText>
              </group>
            ) : null;
          })}
        </>
      ) : null}
    </>
  );
};
const placementGoals = [goalPlacement("football", 1), goalPlacement("football", -1)];

// ---- studio (s0, s7) -------------------------------------------------------------------------
const StudioSet: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const close = t >= 100;
  const fraPulse = !close ? ss(CUE.tigaGol - 0.1, CUE.tigaGol + 0.2, t) * (1 - ss(CUE.kalah, CUE.kalah + 0.4, t)) : 0;
  const pen = !close ? ss(CUE.kalah - 0.1, CUE.kalah + 0.3, t) : 0;
  const follow = close ? ss(CUE.ikuti - 0.1, CUE.ikuti + 0.3, t) : 0;
  return (
    <>
      <VirtualNewsStudio3D f={f} />
      <BroadcastCurvedScreen3D f={f} />
      {/* floating scorebug panel */}
      <group position={[0, 1.95, 0.3]}>
        <mesh castShadow>
          <boxGeometry args={[2.4, 0.95, 0.06]} />
          <meshStandardMaterial color={NAVY} metalness={0.3} roughness={0.4} />
        </mesh>
        <mesh position={[-1.02, 0.36, 0.04]}>
          <planeGeometry args={[0.36, 0.16]} />
          <meshBasicMaterial color="#D32F2F" toneMapped={false} />
        </mesh>
        <SceneText position={[-1.02, 0.36, 0.05]} fontSize={0.1} color="#fff" anchorX="center" anchorY="middle">LIVE</SceneText>
        {!close ? (
          <>
            <SceneText position={[-0.62, 0.02, 0.05]} fontSize={0.3} color={ARG} anchorX="center" anchorY="middle">ARG 3</SceneText>
            <SceneText position={[0, 0.02, 0.05]} fontSize={0.3} color={IVORY} anchorX="center" anchorY="middle">–</SceneText>
            <SceneText position={[0.62, 0.02, 0.05]} fontSize={0.3 * (1 + 0.15 * fraPulse)} color={fraPulse > 0.3 ? "#FF3B3B" : FRA} anchorX="center" anchorY="middle">3 FRA</SceneText>
            <SceneText position={[0, -0.32, 0.05]} fontSize={0.22} color={GOLD} anchorX="center" anchorY="middle" fillOpacity={pen}>PEN 4–2</SceneText>
          </>
        ) : (
          <>
            <SceneText position={[0, 0.06, 0.05]} fontSize={0.32} color="#FF6A5A" anchorX="center" anchorY="middle" fillOpacity={1 - follow}>3 GOL ≠ JUARA</SceneText>
            <SceneText position={[0, 0.06, 0.05]} fontSize={0.3} color={GOLD} anchorX="center" anchorY="middle" fillOpacity={follow}>IKUTI AUDIRA</SceneText>
            <SceneText position={[0, -0.3, 0.05]} fontSize={0.16} color={IVORY} anchorX="center" anchorY="middle">SPORTFACTS</SceneText>
          </>
        )}
      </group>
      {/* two generic players on team rings */}
      <Ring x={-1.25} z={1.3} color={ARG} r={0.5} />
      <Ring x={1.25} z={1.3} color={FRA} r={0.5} />
      <AssetCharacter id={OUT} clip={!close && t > CUE.kalah ? "Cheer" : close ? "Idle" : "Idle"} offset={-(CUE.kalah)} size={1.75} ground castShadow position={[-1.25, 0, 1.3]} rotation={[0, 0.25, 0]} />
      <AssetCharacter id={OUT} clip="Idle" offset={0.6} size={1.75} ground castShadow position={[1.25, 0, 1.3]} rotation={[0, -0.25, 0]} />
      <group position={[0, 0.115, 1.7]} rotation={[t * 0.4, t * 0.6, 0]}>
        <AssetModel id="match-ball-0e675d" assetType="prop" size={0.23} />
      </group>
    </>
  );
};

// ---- lights ----------------------------------------------------------------------------------
export const LightRig: React.FC<{ pose: Pose; t: number }> = ({ pose, t }) => {
  const s = sceneAt(t);
  const studio = s === 0 || s === 7;
  const d = camDist(pose);
  const tg = pose.target;
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(tg[0], 0, tg[2]);
  target.updateMatrixWorld();
  const kp: V3 = studio ? [tg[0] + 4, 9, tg[2] + 6] : [tg[0] + 18, 40, tg[2] + 22];
  const ext = Math.max(2.5, d * 0.75);
  const shadows = d < 30; // wide aerials: a 2048 map over 60+ units only streaks (shadow acne), so no shadow
  const sy = tg[1];
  return (
    <>
      <primitive object={target} />
      <directionalLight position={kp} target={target} color="#FFE8C8" intensity={studio ? 2.2 : 2.6} castShadow={shadows} shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02} shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext} shadow-camera-near={1} shadow-camera-far={120} />
      <hemisphereLight args={["#cfe0ff", "#3a2e22", studio ? 0.55 : (shadows ? 0.75 : 1.25)]} />
      {/* side rims at subject height, never from behind */}
      {shadows && <pointLight position={[tg[0] - 2.5, sy + 2.4, tg[2] + 0.8]} color="#00E5FF" intensity={14} distance={12} decay={1.6} />}
      {shadows && <pointLight position={[tg[0] + 2.5, sy + 2.4, tg[2] + 0.8]} color="#FF6A3D" intensity={14} distance={12} decay={1.6} />}
      {!studio ? <fog attach="fog" args={["#0d1626", d * 1.6 + 25, d * 3 + 160]} /> : null}
    </>
  );
};

export const World: React.FC<{ f: number; t: number }> = ({ f, t }) => {
  const s = sceneAt(t);
  return s === 0 || s === 7 ? <StudioSet f={f} t={t} /> : <Pitch f={f} t={t} />;
};
export const isStudio = (t: number) => {
  const s = sceneAt(t);
  return s === 0 || s === 7;
};
export const sceneLabel = (t: number) => lin(0, 1, t);
