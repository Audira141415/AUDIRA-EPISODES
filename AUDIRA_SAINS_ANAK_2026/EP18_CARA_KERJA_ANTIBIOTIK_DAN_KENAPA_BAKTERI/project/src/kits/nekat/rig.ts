// NEKAT rig data (pure TypeScript): body dimensions, pose / face types, the 9 expressions, keyed pose and face tracks
// and helpers that mirror the Person rig (head top, hand world points). Node (compile, camera) and the browser share it.
import { clamp, lin, mix, smoother, type V3 } from "./math.ts";
import { rotE } from "./species.ts";
import type { PersonLook } from "./cast.ts";

export const BD = {
  waistY: 0.62, torsoC: 0.17, torsoR: [0.27, 0.3, 0.235] as V3, shY: 0.31, shX: 0.215, headC: 0.62, headR: 0.215,
  upper: 0.21, fore: 0.2, armR: 0.062, handR: 0.07, hemY: 0.11, footX: 0.1,
};

export type Pose = {
  /** pivot (waist) offset: crouch / bob */
  hip?: V3;
  /** torso: forward lean (+), twist to his left (+), side lean to his left (+) */
  lean?: number;
  twist?: number;
  side?: number;
  /** head: nod down (+), turn to his left (+), tilt */
  nod?: number;
  turn?: number;
  tilt?: number;
  /** hand centres (root-local) */
  handL: V3;
  handR: V3;
  /** elbow hint directions */
  poleL?: V3;
  poleR?: V3;
  footL?: V3;
  footR?: V3;
};

export type Face = {
  browA: number; browY: number; eyeS: number; eyeW: number; lookX: number; lookY: number;
  mouthOpen: number; mouthW: number; smile: number;
};
export type Expr = "neutral" | "angry" | "yell" | "shock" | "smug" | "grin" | "defeated" | "sleep" | "worried";
export const EXPRS: Expr[] = ["neutral", "angry", "yell", "shock", "smug", "grin", "defeated", "sleep", "worried"];
export const EXPR: Record<Expr, Face> = {
  neutral: { browA: 0, browY: 0, eyeS: 1, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 0, mouthW: 1, smile: 0.15 },
  angry: { browA: 0.5, browY: -0.025, eyeS: 0.8, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 0, mouthW: 1.1, smile: -0.7 },
  yell: { browA: 0.55, browY: -0.02, eyeS: 0.85, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 1, mouthW: 1.2, smile: 0 },
  shock: { browA: -0.3, browY: 0.06, eyeS: 1.15, eyeW: 1, lookX: 0, lookY: 0, mouthOpen: 0.85, mouthW: 0.75, smile: 0 },
  smug: { browA: 0.15, browY: 0.01, eyeS: 0.55, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 0, mouthW: 1, smile: 0.8 },
  grin: { browA: -0.15, browY: 0.03, eyeS: 0.9, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 0.45, mouthW: 1.3, smile: 1 },
  defeated: { browA: -0.45, browY: 0.01, eyeS: 0.45, eyeW: 0, lookX: 0, lookY: -0.4, mouthOpen: 0, mouthW: 0.9, smile: -0.6 },
  sleep: { browA: -0.1, browY: 0, eyeS: 0.1, eyeW: 0, lookX: 0, lookY: 0, mouthOpen: 0.3, mouthW: 0.55, smile: 0 },
  worried: { browA: -0.45, browY: 0.04, eyeS: 1, eyeW: 0.6, lookX: 0, lookY: 0, mouthOpen: 0.2, mouthW: 0.8, smile: -0.5 },
};
export const mixFace = (a: Face, b: Face, t: number): Face => {
  const o = {} as Face;
  for (const k of Object.keys(a) as (keyof Face)[]) o[k] = mix(a[k], b[k], t);
  return o;
};
/** Expression keys [{t, e}] → blended face (0.16 s blends, never a one-frame snap). */
export const faceAt = (keys: { t: number; e: Expr }[], t: number, blend = 0.16): Face => {
  let f = EXPR[keys[0].e];
  for (let i = 1; i < keys.length; i++) {
    const k = keys[i];
    if (t <= k.t) break;
    const u = clamp((t - k.t) / blend);
    f = mixFace(f, EXPR[k.e], u * u * (3 - 2 * u));
  }
  return f;
};

export const defaultPose = (): Pose => ({
  handL: [0.3, 0.6, 0.06],
  handR: [-0.3, 0.6, 0.06],
  footL: [BD.footX, 0, 0.02],
  footR: [-BD.footX, 0, 0.02],
});
export const AKIMBO = { handL: [0.31, 0.7, 0.0] as V3, handR: [-0.31, 0.7, 0.0] as V3, poleL: [1, 0.25, -0.5] as V3, poleR: [-1, 0.25, -0.5] as V3 };
export const CROSSED = { handL: [-0.08, 0.86, 0.26] as V3, handR: [0.08, 0.8, 0.27] as V3, poleL: [1, -0.6, 0.2] as V3, poleR: [-1, -0.6, 0.2] as V3 };

export type PoseKey = { t: number; p: Partial<Pose> & { handL: V3; handR: V3 }; ease?: (x: number) => number };
const poseNums = (p: Partial<Pose> & { handL: V3; handR: V3 }) => [
  ...(p.hip ?? [0, 0, 0]), p.lean ?? 0, p.twist ?? 0, p.side ?? 0, p.nod ?? 0, p.turn ?? 0, p.tilt ?? 0,
  ...p.handL, ...p.handR, ...(p.poleL ?? [0.8, -0.3, -0.5]), ...(p.poleR ?? [-0.8, -0.3, -0.5]),
  ...(p.footL ?? [BD.footX, 0, 0.02]), ...(p.footR ?? [-BD.footX, 0, 0.02]),
];
/** Keyed numeric track, smootherstep between keys (or the key's own ease). */
export const track = (keys: { t: number; v: number[]; ease?: (x: number) => number }[], t: number): number[] => {
  if (t <= keys[0].t) return keys[0].v.slice();
  const last = keys[keys.length - 1];
  if (t >= last.t) return last.v.slice();
  let i = 0;
  while (i < keys.length - 2 && t > keys[i + 1].t) i++;
  const a = keys[i], b = keys[i + 1];
  const u = (b.ease ?? smoother)(lin(t, a.t, b.t));
  return a.v.map((x, j) => mix(x, b.v[j], u));
};
export const poseTrack = (keys: PoseKey[], t: number): Pose => {
  const v = track(keys.map((k) => ({ t: k.t, v: poseNums(k.p), ease: k.ease })), t);
  return {
    hip: [v[0], v[1], v[2]], lean: v[3], twist: v[4], side: v[5], nod: v[6], turn: v[7], tilt: v[8],
    handL: [v[9], v[10], v[11]], handR: [v[12], v[13], v[14]], poleL: [v[15], v[16], v[17]], poleR: [v[18], v[19], v[20]],
    footL: [v[21], v[22], v[23]], footR: [v[24], v[25], v[26]],
  };
};
export const mixPose = (a: Pose, b: Pose, u: number): Pose => poseTrack([{ t: 0, p: a as PoseKey["p"] }, { t: 1, p: b as PoseKey["p"], ease: (x) => x }], u);

/** Head centre height for a look (big heads sit a little higher so the chin clears the chest). */
export const headLift = (look: PersonLook) => ((look.build?.head ?? 1) - 1) * BD.headR * 0.9;
/** Root-local top-of-head point for a pose (unit space, before build.s). */
export const headTop = (pose: Pose, look?: PersonLook): V3 => {
  const hip = pose.hip ?? [0, 0, 0];
  const tR: V3 = [pose.lean ?? 0, pose.twist ?? 0, pose.side ?? 0];
  const c = rotE([0, BD.headC + (look ? headLift(look) : 0), 0], tR, "YXZ");
  const top = rotE(rotE([0, (BD.headR - 0.012) * (look?.build?.head ?? 1), 0], [pose.nod ?? 0, pose.turn ?? 0, pose.tilt ?? 0], "YXZ"), tR, "YXZ");
  return [hip[0] + c[0] + top[0], BD.waistY + hip[1] + c[1] + top[1], hip[2] + c[2] + top[2]];
};
/** Head centre (root-local, unit space). */
export const headCentre = (pose: Pose, look?: PersonLook): V3 => {
  const hip = pose.hip ?? [0, 0, 0];
  const c = rotE([0, BD.headC + (look ? headLift(look) : 0), 0], [pose.lean ?? 0, pose.twist ?? 0, pose.side ?? 0], "YXZ");
  return [hip[0] + c[0], BD.waistY + hip[1] + c[1], hip[2] + c[2]];
};
/** Root-local → world for a person at P with yaw and scale. */
export const toWorld = (P: V3, yaw: number, s: number, l: V3): V3 => {
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  return [P[0] + (l[0] * c + l[2] * sn) * s, P[1] + l[1] * s, P[2] + (-l[0] * sn + l[2] * c) * s];
};
export const blinkAt = (t: number, seed = 0) => {
  const P = 3.3, l = (((t + seed) % P) + P) % P;
  return l < 0.18 ? Math.sin((l / 0.18) * Math.PI) : 0;
};
