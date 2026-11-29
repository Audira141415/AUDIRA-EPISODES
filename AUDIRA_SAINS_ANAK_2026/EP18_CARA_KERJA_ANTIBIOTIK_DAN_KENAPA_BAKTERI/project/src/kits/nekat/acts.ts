// NEKAT choreography runtime (pure TypeScript): plan + film time → everything on screen as data — the hero and the
// partner (position, pose, face), every creature, dust puffs, the tools (world-space descriptors drawn by Film.tsx)
// and effects. Node uses it too (the camera solver frames what this returns), so picture and camera always agree.
//   hook   the hero glares at the named creature on its perch
//   level  setup → attempt (tool choreography in "tool time") → backfire → the counter flips → arrivals
//   peak   close on the hero while the crowd keeps growing; one lands on his head
//   ending nap | adopt | run | cliffhanger | menyerah
import { rideFit, riderPos, type Ride } from "./ride.ts";
import { add, clamp, easeIn, easeOut, hash, lin, mix, mix3, norm, smooth, sub, type V3 } from "./math.ts";
import { AKIMBO, BD, CROSSED, EXPR, blinkAt, defaultPose, faceAt, headTop, poseTrack, toWorld, track, type Expr, type Face, type Pose } from "./rig.ts";
import { Pile, scatter, type Inst, type Zone } from "./crowd.ts";
import { SPECIES, shapeOf } from "./species.ts";
import { SETS } from "./sets/index.ts";
import { withDressing } from "./dressing.ts";
import { drawnFor, homes, laneOf, stageCentre, stageOf } from "./population.ts";
import { TOOLS, type ToolDef } from "./tools.ts";
import type { Plan, Seg, SetMeta } from "./types.ts";

export type Puff = { p: V3; t0: number; r?: number };
export type ToolDesc =
  | { kind: "broom"; top: V3; dir: V3 }
  | { kind: "hose"; pts: V3[]; nozzle: V3; dir: V3; reel: V3 }
  | { kind: "water"; from: V3; vel: V3; on: number; n?: number; r?: number; seed?: number }
  | { kind: "vacuum"; can: V3; yaw: number; handle: V3; dir: V3; swell: number; lid: number }
  | { kind: "truck"; p: V3; yaw: number; spin: number; aim: number; cyaw: number; ride: Ride }
  | { kind: "fan"; p: V3; yaw: number; spin: number; on: number }
  | { kind: "net"; grip: V3; dir: V3; bag: number }
  | { kind: "bowl"; p: V3 }
  | { kind: "toa"; p: V3; dir: V3; horn?: boolean }
  | { kind: "rings"; p: V3; dir: V3; t0: number; t1: number; color: string }
  | { kind: "umbrella"; grip: V3; dir: V3; open: number }
  | { kind: "drone"; p: V3; yaw: number; tilt: number }
  | { kind: "remote"; p: V3; yaw: number }
  | { kind: "box"; p: V3; yaw: number; tilt: number }
  | { kind: "bucket"; p: V3; dir: V3; tilt: number }
  | { kind: "wind"; p: V3; dir: V3; on: number }
  | { kind: "drips"; p: V3; t0: number }
  | { kind: "chair"; p: V3; yaw: number; s: number }
  | { kind: "flag"; grip: V3; wave: number }
  | { kind: "stick"; p: V3; lean: number; hand: V3 };
export type Actor = { pos: V3; yaw: number; pose: Pose; face: Face; blink: number; seated?: "hidden" | "chair"; rot?: V3 };
export type Scene = {
  hero: Actor | null;
  partner: Actor | null;
  crowd: Inst[];
  puffs: Puff[];
  tools: ToolDesc[];
  zzz?: { at: V3; show: number };
  giant?: { p: V3; yaw: number; scale: number };
};

// ------------------------------------------------------------------ small helpers
const memo = new Map<string, unknown>();
const once = <T,>(key: string, make: () => T): T => {
  if (!memo.has(key)) memo.set(key, make());
  return memo.get(key) as T;
};
const breathe = (t: number) => 0.012 * Math.sin(t * 2.3);
/** 0 → 1 pop with a small overshoot (0 before t0). */
export const popScale = (t: number, t0: number, dur = 0.3) => {
  if (t < t0) return 0;
  if (t >= t0 + dur) return 1;
  const x = (t - t0) / dur - 1, k = 1.6;
  return Math.max(0, 1 + (k + 1) * x * x * x + k * x * x);
};
/** Hop with anticipation squash, stretch in the air, landing squash. */
export const hop = (p0: V3, p1: V3, t: number, t0: number, dur: number, h: number): { p: V3; squash: number; u: number } => {
  const t1 = t0 + dur, u = clamp((t - t0) / dur), e = smooth(u);
  const p: V3 = [mix(p0[0], p1[0], e), mix(p0[1], p1[1], e) + 4 * h * u * (1 - u), mix(p0[2], p1[2], e)];
  let sq = 0;
  if (t < t0 - 0.12) sq = 0;
  else if (t < t0) sq = 0.45 * smooth(lin(t, t0 - 0.12, t0));
  else if (t < t0 + 0.08) sq = mix(0.45, -0.3, smooth(lin(t, t0, t0 + 0.08)));
  else if (t < t1) sq = mix(-0.3, 0, smooth(lin(t, t0 + 0.08, t1)));
  else if (t < t1 + 0.06) sq = 0.45 * smooth(lin(t, t1, t1 + 0.06));
  else sq = 0.45 * (1 - smooth(lin(t, t1 + 0.06, t1 + 0.26)));
  return { p, squash: sq, u };
};
const yawTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const wrap = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));
/** Tool time: before the flip the choreography holds its first pose (long lines) or compresses (short ones). */
export const tauOf = (t: number, F: number, Ft: number) => (F >= Ft ? Math.max(0, t - (F - Ft)) : t < F ? (t * Ft) / F : Ft + (t - F));
/** Mouth flap while a cast member speaks one of the segment lines. */
const talk = (seg: Seg, who: string, t: number) => {
  for (const l of seg.lines) {
    if (l.by !== who || t < l.t0 || t > l.t1) continue;
    const env = smooth(lin(t, l.t0, l.t0 + 0.08)) * (1 - smooth(lin(t, l.t1 - 0.12, l.t1)));
    if (l.words.length && l.spoken) {
      const w = l.words.find((x) => t >= x.t0 && t < x.t1);
      if (!w) return 0;
      const k = clamp((t - w.t0) / Math.max(0.08, w.t1 - w.t0));
      return env * (0.35 + 0.65 * Math.sin(Math.PI * k));
    }
    return env * (0.55 + 0.45 * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI * 4.2)));
  }
  return 0;
};
const withTalk = (f: Face, m: number): Face => (m > 0 ? { ...f, mouthOpen: Math.max(f.mouthOpen, m * 0.75), mouthW: Math.max(0.8, f.mouthW) } : f);

// ------------------------------------------------------------------ context
export type Ctx = { plan: Plan; S: SetMeta; sp: string; s: number; partner: boolean };
export const ctxOf = (plan: Plan): Ctx => ({ plan, S: withDressing(SETS[plan.set], plan.dressing), sp: plan.pest.look.species, s: plan.hero.look.build?.s ?? 1, partner: !!plan.partner });
/** Drawn creatures for a counter value in this plan. */
export const vis = (c: Ctx, n: number) => Math.min(drawnFor(n, c.plan.drawn?.end ?? n, c.plan.drawn?.cap ?? 1e9), homes(c.S, c.sp, c.partner).length);
const segAt = (plan: Plan, t: number) => {
  let i = 0;
  for (let k = 0; k < plan.segs.length; k++) if (t >= plan.segs[k].t0 - 1e-6) i = k;
  return i;
};
const idleCrowd = (c: Ctx, n: number, skip?: Set<number>): Inst[] => {
  const H = homes(c.S, c.sp, c.partner);
  const out: Inst[] = [];
  for (let i = 0; i < Math.min(n, H.length); i++) if (!skip?.has(i)) out.push(H[i]);
  return out;
};

// ------------------------------------------------------------------ partner (the second human of the duo)
type Mate = "crossed" | "laugh" | "shock" | "point";
const MATE: Record<Mate, Partial<Pose> & { handL: V3; handR: V3 }> = {
  crossed: { ...CROSSED, lean: -0.03 },
  laugh: { handL: [0.16, 0.68, 0.24], handR: [-0.16, 0.68, 0.24], poleL: [1, -0.5, 0], poleR: [-1, -0.5, 0], lean: 0.08, nod: -0.15 },
  shock: { handL: [0.12, 1.3, 0.17], handR: [-0.12, 1.3, 0.17], poleL: [1, -0.3, -0.2], poleR: [-1, -0.3, -0.2], lean: -0.08 },
  point: { handL: [0.3, 0.66, 0.05], handR: [-0.2, 1.05, 0.48], poleL: [1, -0.3, -0.5], poleR: [-0.8, -0.6, 0], lean: 0.02 },
};
const MATE_EXPR: Record<Mate, Expr> = { crossed: "smug", laugh: "grin", shock: "shock", point: "smug" };
const partnerActor = (c: Ctx, seg: Seg, t: number): Actor | null => {
  const pl = c.plan.partner;
  if (!pl) return null;
  const W = c.S.watch;
  const flip = seg.level?.flip ?? seg.peak?.flip ?? 1e9;
  // mode at the segment start, and after the flip (blended over 0.3 s: never a one-frame switch)
  let m0: Mate = "crossed", m1: Mate = "crossed";
  if (seg.kind === "level") m1 = seg.level!.n % 2 ? "laugh" : "point";
  else if (seg.kind === "peak") { m0 = "crossed"; m1 = "shock"; }
  else if (seg.kind === "ending") m0 = m1 = "laugh";
  const sw = seg.kind === "peak" ? seg.t0 + 0.05 : flip + 0.1;
  const k = smooth(lin(t, sw, sw + 0.3));
  const pose = poseTrack([{ t: 0, p: MATE[m0] }, { t: 1, p: MATE[m1], ease: (x) => x }], k);
  const laughK = (m1 === "laugh" ? k : 0) + (m0 === "laugh" ? 1 - k : 0);
  const bob = laughK * (0.5 - 0.5 * Math.cos(t * 2 * Math.PI * 2.2));
  pose.lean = (pose.lean ?? 0) + 0.05 * bob + breathe(t + 1);
  pose.hip = add(pose.hip ?? [0, 0, 0], [0, -0.01 * bob, 0]);
  const face = withTalk(faceAt([{ t: -1, e: MATE_EXPR[m0] }, { t: sw, e: MATE_EXPR[m1] }], t, 0.25), talk(seg, pl.id, t));
  return { pos: W.p, yaw: W.yaw, pose, face, blink: blinkAt(t, 2.2) };
};

// ------------------------------------------------------------------ HOOK
const hookScene = (c: Ctx, seg: Seg, t: number): Scene => {
  const u = t - seg.t0;
  const P = c.S.hero;
  const perch = c.S.perch.p;
  const look = yawTo(P, perch);
  const turn = clamp(wrap(look) * 0.55, -1.0, 1.0);
  const pose = poseTrack([
    { t: 0, p: { ...AKIMBO, lean: -0.04, turn: turn * 0.8, nod: 0.02, twist: turn * 0.25 } },
    { t: 1.0, p: { ...AKIMBO, lean: 0.06, turn, nod: 0.06, hip: [0, -0.015, 0.02], twist: turn * 0.3 } },
    { t: 2.3, p: { ...AKIMBO, lean: 0.02, turn: turn * 0.95, nod: 0.04, twist: turn * 0.3 } },
  ], u);
  pose.lean = (pose.lean ?? 0) + breathe(t);
  const face = withTalk({ ...faceAt([{ t: 0, e: "angry" }], u), lookX: clamp(turn * 1.4, -0.9, 0.9) }, talk(seg, c.plan.hero.id, t));
  const n = vis(c, seg.count);
  const crowd = idleCrowd(c, n, new Set([0]));
  crowd.push({ p: perch, yaw: c.S.perch.yaw, pose: 0, seed: 11, eye: 0.42, wag: 1.3 });
  return { hero: { pos: P, yaw: 0, pose, face, blink: blinkAt(t, 1.2) }, partner: partnerActor(c, seg, t), crowd, puffs: [], tools: [] };
};

// ------------------------------------------------------------------ LEVEL: targets
type Target = { i: number; pre: V3; home: Inst; yaw: number };
const targetsOf = (c: Ctx, seg: Seg, T: ToolDef): Target[] => {
  const L = seg.level!;
  return once(`tg|${c.plan.id}|${seg.i}|${c.S.id}|${c.sp}|${L.from}|${L.tool}`, () => {
    const H = homes(c.S, c.sp, c.partner);
    const nFrom = vis(c, L.from);
    const sc = stageCentre(c.S);
    const k = Math.min(T.targets, nFrom);
    const idx = Array.from({ length: nFrom }, (_, i) => i).sort((a, b) => Math.hypot(H[a].p[0] - sc[0], H[a].p[2] - sc[2]) - Math.hypot(H[b].p[0] - sc[0], H[b].p[2] - sc[2])).slice(0, k);
    const P = c.S.hero, z = T.zone;
    const avoid: Zone[] = [{ kind: "circle", c: [P[0], P[2]], r: 0.55 }];
    if (T.act === "vacuum") avoid.push({ kind: "circle", c: [P[0] + 0.82 * c.s, P[2] - 0.12 * c.s], r: 0.5 });
    if (T.act === "kipas") avoid.push({ kind: "circle", c: [P[0] + 0.75, P[2] + 0.3], r: 0.6 });
    if (T.act === "umpan") avoid.push({ kind: "circle", c: [P[0], P[2] + 1.85], r: 0.75 }, { kind: "rect", x0: P[0] - 0.3, x1: P[0] + 0.3, z0: P[2], z1: P[2] + 1.9 });
    const others = Array.from({ length: nFrom }, (_, i) => i).filter((i) => !idx.includes(i)).map((i) => H[i]);
    let pre: Inst[];
    if (T.act === "kardus") pre = [{ p: [P[0], 0, P[2] + 1.05 * c.s], yaw: Math.PI / 2 + 0.2, pose: 0, seed: 0 }];
    else pre = scatter({ sp: c.sp, x0: P[0] + z[0], x1: P[0] + z[1], z0: P[2] + z[2], z1: P[2] + z[3], n: k, seed: 900 + seg.i * 7, avoid, existing: others, facing: Math.PI, yawJitter: 0.7, tries: 600 });
    return idx.slice(0, pre.length).map((hi, j) => {
      const first = L.n === 1 && hi === 0;
      return { i: hi, pre: first ? c.S.perch.p : pre[j].p, yaw: first ? c.S.perch.yaw : pre[j].yaw + (hash(hi) - 0.5) * 0.6, home: H[hi] };
    });
  });
};

// ------------------------------------------------------------------ LEVEL: tool choreographies (hero-local, tool time τ)
type ToolCtx = { tau: number; t: number; F: number; c: Ctx; seg: Seg; T: ToolDef; P: V3; tg: Target[]; stuck: boolean };
type ToolOut = {
  pose: Pose;
  faceKeys: { t: number; e: Expr }[];
  tools: ToolDesc[];
  /** impact point (world) and the burst / pop source */
  point: V3;
  src?: V3;
  hero?: Partial<Actor>;
  /** targets vanish into the tool (vacuum, net, box) between these tool times (per target i offset) */
  swallow?: (i: number) => [number, number, V3] | null;
};
const W = (x: ToolCtx, l: V3): V3 => toWorld(x.P, 0, x.c.s, l);
/** Small effortful tug when the tool jams ("stuck" backfire): hip + lean wobble after the impact. */
const tug = (x: ToolCtx, pose: Pose) => {
  if (!x.stuck || x.tau < x.T.impact) return pose;
  const k = Math.sin((x.tau - x.T.impact) * 2 * Math.PI * 1.6) * smooth(lin(x.tau, x.T.impact, x.T.impact + 0.15));
  return { ...pose, lean: (pose.lean ?? 0) - 0.09 * Math.max(0, k), hip: add(pose.hip ?? [0, 0, 0], [0, -0.012 * Math.abs(k), -0.04 * Math.max(0, k)]) };
};

const ACTS: Record<string, (x: ToolCtx) => ToolOut> = {
  sapu: (x) => {
    const τ = x.tau;
    const k = track([
      { t: 0.0, v: [-0.3, 0.95, 0.2, 0.0, 1.0, 0.25] },
      { t: 0.3, v: [-0.33, 1.18, -0.02, -0.1, 0.5, -0.86] },
      { t: 0.64, v: [-0.2, 0.9, 0.36, 0.08, -0.77, 0.63], ease: smooth },
      { t: 1.0, v: [-0.2, 0.9, 0.36, 0.08, -0.77, 0.63] },
      { t: 1.35, v: [-0.26, 1.0, 0.32, 0.1, 0.2, 1.0] },
      { t: 1.75, v: [-0.3, 0.9, 0.22, 0.05, 0.9, 0.35] },
    ], x.stuck && τ > 0.64 ? 0.64 : τ);
    const H: V3 = [k[0], k[1], k[2]], D = norm([k[3], k[4], k[5]]);
    const top = add(H, [-D[0] * 0.12, -D[1] * 0.12, -D[2] * 0.12]);
    const pose = poseTrack([
      { t: 0, p: { handL: [0.3, 0.72, 0.08], handR: H, lean: 0.02, poleL: [1, 0, -0.4], poleR: [-1, -0.2, -0.3] } },
      { t: 0.3, p: { handL: [0.32, 1.2, 0.18], handR: H, lean: -0.1, twist: -0.25, poleL: [1, -0.4, 0], poleR: [-1, 0.2, -0.3], footL: [0.1, 0, 0.1] } },
      { t: 0.64, p: { handL: add(H, [0.22, -0.26, 0.2]), handR: H, lean: 0.22, twist: 0.22, hip: [0, -0.03, 0.06], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.2], footL: [0.1, 0, 0.2] } },
      { t: 1.3, p: { handL: add(H, [0.22, -0.26, 0.2]), handR: H, lean: 0.16, twist: 0.12, hip: [0, -0.02, 0.05], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.2], footL: [0.1, 0, 0.2] } },
      { t: 1.75, p: { handL: [0.33, 0.95, 0.16], handR: H, lean: -0.06, turn: 0.35, footL: [0.1, 0, 0.12], poleL: [1, -0.2, -0.3], poleR: [-1, -0.2, -0.3] } },
    ], τ);
    pose.handR = H;
    const tip = W(x, add(top, [D[0] * 1.3, D[1] * 1.3, D[2] * 1.3]));
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "angry" }, { t: 0.25, e: "yell" }, { t: 1.0, e: "angry" }],
      tools: [{ kind: "broom", top: W(x, top), dir: D }], point: [tip[0], 0, tip[2]],
    };
  },
  selang: (x) => {
    const τ = x.tau;
    const sway = Math.sin(τ * 7) * 0.03 * clamp((τ - 0.25) / 0.2) * (1 - clamp((τ - 1.3) / 0.2));
    const Hr: V3 = [-0.12 + sway, 1.0, 0.4], Hl: V3 = [0.14, 0.86, 0.2];
    const nd = norm([sway * 2, 0.18, 1]);
    const pose = poseTrack([
      { t: 0, p: { handL: Hl, handR: Hr, lean: 0.06, nod: 0.12, poleL: [1, -0.4, -0.3], poleR: [-1, -0.5, -0.2], footL: [0.1, 0, 0.14] } },
      { t: 1.35, p: { handL: Hl, handR: Hr, lean: 0.1, nod: 0.12, poleL: [1, -0.4, -0.3], poleR: [-1, -0.5, -0.2], footL: [0.1, 0, 0.14] } },
      { t: 1.7, p: { handL: [0.16, 0.9, 0.24], handR: [-0.1, 1.04, 0.36], lean: -0.08, nod: -0.05, poleL: [1, -0.4, -0.3], poleR: [-1, -0.5, -0.2], footL: [0.1, 0, 0.14] } },
    ], τ);
    const nozzle = W(x, add(pose.handR, [nd[0] * 0.02, nd[1] * 0.02, nd[2] * 0.02]));
    const tip = W(x, add(pose.handR, [nd[0] * 0.17, nd[1] * 0.17, nd[2] * 0.17]));
    const vel: V3 = [nd[0] * 3.0, nd[1] * 3.0 + 1.0, nd[2] * 3.0];
    const on = x.stuck ? smooth(lin(τ, 0.25, 0.35)) * (1 - smooth(lin(τ, 0.42, 0.5))) : smooth(lin(τ, 0.25, 0.4)) * (1 - smooth(lin(τ, 1.3, 1.45)));
    const reel = W(x, [0.55, 0, -0.45]), hl = W(x, pose.handL);
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "angry" }, { t: 0.3, e: "grin" }],
      tools: [
        { kind: "hose", reel, pts: [add(reel, [0, 0.2, 0.05]), W(x, [0.6, 0.03, -0.1]), W(x, [0.5, 0.03, 0.15]), add(hl, [0.06 * x.c.s, -0.45 * x.c.s, -0.05 * x.c.s]), hl, nozzle], nozzle, dir: nd },
        { kind: "water", from: tip, vel, on },
      ],
      point: landing(tip, vel),
    };
  },
  ember: (x) => {
    const τ = x.tau;
    const k = track([
      { t: 0, v: [-0.04, 0.8, 0.44, 0] },
      { t: 0.35, v: [-0.04, 0.72, 0.42, -0.35] },
      { t: 0.6, v: [-0.04, 0.98, 0.48, 1.1], ease: smooth },
      { t: 1.2, v: [-0.04, 0.96, 0.48, 1.15] },
      { t: 1.7, v: [-0.04, 0.84, 0.44, 0.5] },
    ], τ);
    const hb: V3 = [k[0], k[1], k[2]], tilt = k[3];
    const side = (sx: number): V3 => [hb[0] + sx * 0.215, hb[1], hb[2]];
    const pose = poseTrack([
      { t: 0, p: { handL: side(1), handR: side(-1), lean: 0.12, poleL: [1, -0.5, -0.1], poleR: [-1, -0.5, -0.1] } },
      { t: 0.35, p: { handL: side(1), handR: side(-1), lean: 0.08, hip: [0, -0.03, 0], poleL: [1, -0.5, -0.1], poleR: [-1, -0.5, -0.1] } },
      { t: 0.6, p: { handL: side(1), handR: side(-1), lean: 0.16, footL: [0.1, 0, 0.16], poleL: [1, -0.5, -0.1], poleR: [-1, -0.5, -0.1] } },
      { t: 1.7, p: { handL: side(1), handR: side(-1), lean: 0.1, footL: [0.1, 0, 0.16], poleL: [1, -0.5, -0.1], poleR: [-1, -0.5, -0.1] } },
    ], τ);
    pose.handL = side(1); pose.handR = side(-1);
    const mouth = W(x, add(hb, [0, 0.13 * Math.cos(tilt), 0.13 * Math.sin(tilt)]));
    const vel: V3 = [0, 1.6, 3.1];
    const on = x.stuck ? 0 : smooth(lin(τ, 0.5, 0.58)) * (1 - smooth(lin(τ, 0.72, 0.85)));
    return {
      pose, faceKeys: [{ t: 0, e: "angry" }, { t: 0.4, e: "yell" }, { t: 0.9, e: "grin" }],
      tools: [{ kind: "bucket", p: W(x, hb), dir: [0, 0, 1], tilt }, { kind: "water", from: mouth, vel, on, n: 70, r: 0.05, seed: 3 }],
      point: landing(mouth, vel),
    };
  },
  vacuum: (x) => {
    const τ = x.tau;
    const wobble = Math.sin(τ * 9) * 0.01 * clamp(τ / 0.3) * (1 - clamp((τ - 1.0) / 0.2));
    const handle: V3 = [0.02, 0.98 + wobble, 0.15], dir = norm([0, -0.6, 0.8]);
    const gr = { r: handle, l: add(handle, [dir[0] * 0.22, dir[1] * 0.22, dir[2] * 0.22]) };
    const pose = poseTrack([
      { t: 0, p: { handL: gr.l, handR: gr.r, lean: 0.12, poleL: [1, -0.3, -0.2], poleR: [-1, -0.3, -0.3] } },
      { t: 1.5, p: { handL: gr.l, handR: gr.r, lean: 0.08, poleL: [1, -0.3, -0.2], poleR: [-1, -0.3, -0.3] } },
      { t: 1.75, p: { handL: gr.l, handR: gr.r, lean: -0.1, turn: 0.5, nod: -0.1, poleL: [1, -0.3, -0.2], poleR: [-1, -0.3, -0.3] } },
    ], τ);
    const can = W(x, [0.82, 0, -0.12]);
    const mouth = W(x, add(handle, [dir[0] * 1.06, dir[1] * 1.06, dir[2] * 1.06]));
    const swell = x.stuck ? 0 : smooth(lin(τ, 1.0, 1.45)) * (1 + 0.15 * Math.sin((τ - 1.0) * 30) * clamp((τ - 1.0) / 0.45)) * (1 - smooth(lin(τ, 1.5, 1.7)));
    const lid = x.stuck ? 0 : smooth(lin(τ, 1.46, 1.7));
    const n = x.tg.length, gap = Math.min(0.2, 0.75 / Math.max(1, n));
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "grin" }, { t: 1.0, e: "worried" }],
      tools: [{ kind: "vacuum", can, yaw: 0.15, handle: W(x, handle), dir, swell, lid }],
      point: mouth, src: [can[0], 0.62 * x.c.s, can[2]],
      swallow: x.stuck ? undefined : (i) => [0.2 + i * gap, 0.2 + i * gap + 0.34, mouth],
    };
  },
  damkar: (x) => {
    const τ = x.tau, ln = laneOf(x.c.S);
    const R = rideOf(x.c);
    const tx = mix(x.c.S.laneFrom, ln.stopX, easeOut(clamp(τ / 1.05)));
    const tp: V3 = [tx, 0, ln.z];
    const spin = (tx - x.c.S.laneFrom) / (0.255 * R.k);
    const sc = stageCentre(x.c.S);
    const cyaw = clamp(wrap(yawTo(tp, sc) - Math.PI / 2), -0.6, 0.6);
    // leans stay inside RIDE_LEAN (the wheel fit is checked for that range); the drive-in bump lifts, never sinks
    const H = wheelPose(R);
    const pose = poseTrack([
      { t: 0, p: { ...H, lean: 0.08, hip: [0, 0.012 * Math.abs(Math.sin(τ * 10)) * (1 - clamp(τ / 1.05)), 0] } },
      { t: 1.0, p: { ...H, lean: 0.07 } },
      { t: 1.2, p: { ...H, lean: 0.0, nod: -0.05 } },
      { t: 1.8, p: { ...H, lean: -0.03, nod: -0.1, turn: 0.15 } },
    ], τ);
    const m = cannonMuzzle(tp, 0, 0.32, cyaw, R.k);
    const on = x.stuck ? 0 : smooth(lin(τ, 1.05, 1.2)) * (1 - smooth(lin(τ, 1.85, 2.0)));
    const vel: V3 = [m.dir[0] * 5.4, m.dir[1] * 5.4, m.dir[2] * 5.4];
    return {
      pose, faceKeys: [{ t: 0, e: "yell" }, { t: 1.05, e: "grin" }],
      tools: [{ kind: "truck", p: tp, yaw: 0, spin, aim: 0.32, cyaw, ride: R }, { kind: "water", from: m.at, vel, on, n: 90, r: 0.045 }],
      point: landing(m.at, vel), hero: { pos: riderPos(tp, R), yaw: Math.PI / 2, seated: "chair" },
    };
  },
  kipas: (x) => {
    const τ = x.tau;
    const fanAt = W(x, [0.75, 0, 0.3]);
    const pose = poseTrack([
      { t: 0, p: { ...AKIMBO, lean: 0.0 } },
      { t: 0.3, p: { handL: [0.52, 1.18, 0.28], handR: [-0.31, 0.7, 0.0], poleL: [1, -0.2, -0.3], poleR: [-1, 0.25, -0.5], lean: 0.04, side: 0.12, turn: 0.4 } },
      { t: 0.5, p: { handL: [0.52, 1.18, 0.28], handR: [-0.31, 0.7, 0.0], poleL: [1, -0.2, -0.3], poleR: [-1, 0.25, -0.5], lean: 0.04, side: 0.12, turn: 0.35 } },
      { t: 0.8, p: { ...AKIMBO, lean: -0.04, turn: 0.1 } },
      { t: 1.6, p: { ...AKIMBO, lean: -0.02, turn: -0.1 } },
    ], τ);
    const on = x.stuck ? smooth(lin(τ, 0.4, 0.5)) * (1 - smooth(lin(τ, 0.55, 0.7))) : smooth(lin(τ, 0.4, 0.75));
    const spinT = Math.max(0, τ - 0.4);
    const spin = x.stuck ? Math.min(spinT, 0.3) * 4 : spinT * spinT * 3 * (spinT < 0.6 ? 1 : 0) + (spinT >= 0.6 ? 1.08 + (spinT - 0.6) * 6.3 : 0);
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "smug" }, { t: 0.8, e: "grin" }],
      tools: [{ kind: "fan", p: fanAt, yaw: -0.2, spin, on }, { kind: "wind", p: add(fanAt, [0, 1.05, 0.25]), dir: norm([-0.2, 0, 1]), on: x.stuck ? 0 : on }],
      point: add(fanAt, [-0.25, 0, 1.4]),
    };
  },
  jaring: (x) => {
    const τ = x.tau;
    const k = track([
      { t: 0, v: [-0.2, 0.9, 0.15, 0.1, 0.9, 0.3] },
      { t: 0.32, v: [-0.15, 1.15, 0.05, 0.05, 0.85, -0.5] },
      { t: 0.66, v: [-0.1, 0.85, 0.35, 0.05, -0.55, 0.83], ease: smooth },
      { t: 0.9, v: [-0.1, 0.85, 0.35, 0.05, -0.55, 0.83] },
      { t: 1.3, v: [-0.15, 1.05, 0.3, 0.05, 0.6, 0.8], ease: smooth },
      { t: 1.75, v: [-0.2, 0.95, 0.25, 0.05, 0.85, 0.5] },
    ], x.stuck && τ > 0.66 ? 0.66 + 0.02 * Math.sin(τ * 10) : τ);
    const G: V3 = [k[0], k[1], k[2]], D = norm([k[3], k[4], k[5]]);
    const gl = add(G, [D[0] * 0.3, D[1] * 0.3, D[2] * 0.3]);
    const pose = poseTrack([
      { t: 0, p: { handL: gl, handR: G, lean: 0.02, poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3] } },
      { t: 0.32, p: { handL: gl, handR: G, lean: -0.08, poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3] } },
      { t: 0.66, p: { handL: gl, handR: G, lean: 0.2, hip: [0, -0.03, 0.05], footL: [0.1, 0, 0.18], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3] } },
      { t: 1.3, p: { handL: gl, handR: G, lean: -0.02, footL: [0.1, 0, 0.12], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3] } },
    ], τ);
    pose.handR = G;
    pose.handL = add(G, [D[0] * 0.3, D[1] * 0.3, D[2] * 0.3]);
    const hoop = W(x, add(G, [D[0] * 1.6, D[1] * 1.6, D[2] * 1.6]));
    const bag = x.stuck ? 0 : smooth(lin(τ, 0.68, 0.95)) * (1 + 0.1 * (0.5 - 0.5 * Math.cos((τ - 1.0) * 18)) * smooth(lin(τ, 1.0, 1.3))) * (1 - smooth(lin(τ, 1.38, 1.56)));
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "angry" }, { t: 0.4, e: "yell" }, { t: 0.95, e: "smug" }],
      tools: [{ kind: "net", grip: W(x, G), dir: D, bag }], point: [hoop[0], 0, hoop[2]], src: hoop,
      swallow: x.stuck ? undefined : (i) => [0.66 + i * 0.03, 0.9 + i * 0.03, [hoop[0], Math.max(0.15, hoop[1]), hoop[2]]],
    };
  },
  umpan: (x) => {
    const τ = x.tau;
    const pose = poseTrack([
      { t: 0, p: { handL: [0.215, 0.8, 0.4], handR: [-0.215, 0.8, 0.4], lean: 0.12, poleL: [1, -0.5, 0], poleR: [-1, -0.5, 0] } },
      { t: 0.35, p: { handL: [0.215, 0.44, 0.52], handR: [-0.215, 0.44, 0.52], lean: 0.55, hip: [0, -0.08, -0.04], nod: -0.2, poleL: [1, -0.3, 0], poleR: [-1, -0.3, 0], footL: [0.1, 0, 0.16] } },
      { t: 0.55, p: { handL: [0.215, 0.42, 0.58], handR: [-0.215, 0.42, 0.58], lean: 0.5, hip: [0, -0.08, -0.04], nod: -0.2, poleL: [1, -0.3, 0], poleR: [-1, -0.3, 0], footL: [0.1, 0, 0.16] } },
      { t: 0.9, p: { ...AKIMBO, lean: -0.04, footL: [0.1, 0, 0.1] } },
      { t: 1.6, p: { ...AKIMBO, lean: -0.02, footL: [0.1, 0, 0.1] } },
    ], τ);
    // toy arms cannot reach the ground: the bowl leaves his hands, drops in a short arc and slides out
    const drop = lin(τ, 0.5, 0.64), slide = easeOut(lin(τ, 0.64, 0.95));
    const bowlL: V3 = τ < 0.5 ? [0, Math.max(0.0, mix(0.74, 0.36, smooth(lin(τ, 0, 0.35))) - 0.02), mix(0.4, 0.58, smooth(lin(τ, 0, 0.5)))]
      : τ < 0.64 ? [0, 0.34 * (1 - drop * drop), mix(0.58, 0.86, drop)] : [0, 0, mix(0.86, 1.85, slide)];
    return {
      pose, faceKeys: [{ t: 0, e: "smug" }, { t: 0.6, e: "grin" }],
      tools: [{ kind: "bowl", p: W(x, bowlL) }], point: W(x, [0, 0, 1.85]),
    };
  },
  toa: (x) => toaAct(x, false),
  terompet: (x) => toaAct(x, true),
  payung: (x) => {
    const τ = x.tau;
    const k = track([
      { t: 0, v: [-0.15, 0.85, 0.3, 0.0, 0.5, 0.86, 0] },
      { t: 0.3, v: [-0.12, 0.95, 0.35, 0.0, 0.1, 1.0, 0] },
      { t: 0.55, v: [-0.12, 0.95, 0.38, 0.0, 0.1, 1.0, 1] },
      { t: 0.9, v: [-0.1, 0.95, 0.5, 0.0, 0.05, 1.0, 1] },
      { t: 1.05, v: [-0.1, 0.95, 0.5, 0.0, 0.05, 1.0, 1] },
      { t: 1.35, v: [-0.06, 1.25, 0.12, 0.0, 1.0, 0.15, 1] },
    ], τ);
    const G: V3 = [k[0], k[1], k[2]], D = norm([k[3], k[4], k[5]]);
    const open = x.stuck ? Math.min(k[6], 0.25 + 0.05 * Math.sin(τ * 12)) : k[6];
    const pose = poseTrack([
      { t: 0, p: { handL: add(G, [0.1, 0.12, 0.1]), handR: G, lean: 0.02, poleL: [1, -0.4, -0.2], poleR: [-1, -0.4, -0.2] } },
      { t: 0.9, p: { handL: add(G, [0.1, 0.05, 0.18]), handR: G, lean: 0.14, hip: [0, -0.02, 0.12], footL: [0.1, 0, 0.25], poleL: [1, -0.4, -0.2], poleR: [-1, -0.4, -0.2] } },
      { t: 1.35, p: { handL: add([-0.06, 1.25, 0.12], [0.06, 0.18, 0.02]), handR: [-0.06, 1.25, 0.12], lean: -0.05, hip: [0, 0, 0.1], footL: [0.1, 0, 0.2], poleL: [1, -0.6, 0], poleR: [-1, -0.6, 0] } },
    ], τ);
    pose.handR = G;
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "angry" }, { t: 0.5, e: "smug" }],
      tools: [{ kind: "umbrella", grip: W(x, G), dir: D, open }], point: W(x, [0, 0, 1.5]),
    };
  },
  drone: (x) => {
    const τ = x.tau, sc = targetsCentre(x);
    const home = W(x, [0.35, 0, 0.6]);
    let p: V3;
    if (τ < 0.15) p = home;
    else if (τ < 0.45) p = add(home, [0, mix(0, 1.1, smooth(lin(τ, 0.15, 0.45))), 0]);
    else if (τ < 0.95) { const u = smooth(lin(τ, 0.45, 0.95)); p = [mix(home[0], sc[0], u) + 0.25 * Math.sin(u * 9) * u, mix(1.1, 0.95, u), mix(home[2], sc[2], u)]; }
    else if (τ < x.T.flip) p = [sc[0] + 0.2 * Math.sin(τ * 9), 0.95 + 0.08 * Math.sin(τ * 6), sc[2]];
    else { const u = smooth(lin(τ, x.T.flip, x.T.flip + 0.5)), h0: V3 = [sc[0] + 0.2 * Math.sin(x.T.flip * 9), 0.95 + 0.08 * Math.sin(x.T.flip * 6), sc[2]]; p = [mix(h0[0], x.P[0] - 0.2, u), mix(h0[1], 1.95, u), mix(h0[2], x.P[2] + 0.35, u)]; }
    if (x.stuck && τ > 0.7) p = [p[0], Math.max(0.12, p[1] - (τ - 0.7) * 2), p[2]];
    const pose = poseTrack([{ t: 0, p: { handL: [0.1, 0.85, 0.32], handR: [-0.1, 0.85, 0.32], lean: 0.04, nod: 0.15, poleL: [1, -0.5, 0], poleR: [-1, -0.5, 0] } }], 0);
    pose.nod = τ > x.T.flip ? mix(0.15, -0.5, smooth(lin(τ, x.T.flip, x.T.flip + 0.4))) : 0.1;
    return {
      pose: tug(x, pose), faceKeys: [{ t: 0, e: "grin" }, { t: 0.6, e: "smug" }],
      tools: [{ kind: "drone", p, yaw: τ * 0.6, tilt: τ > 0.45 && τ < 0.95 ? 0.15 : 0 }, { kind: "remote", p: W(x, [0, 0.86, 0.36]), yaw: 0 }],
      point: [sc[0], 0, sc[2]],
    };
  },
  kardus: (x) => {
    const τ = x.tau;
    // a box propped on a stick over the target; he yanks the string → it drops; then tips the near edge up: they pour out
    const k = track([
      { t: 0, v: [0.55] },
      { t: 0.55, v: [0.55] },
      { t: 0.76, v: [0], ease: smooth },
      { t: 1.0, v: [0] },
      { t: 1.18, v: [0.5] },
      { t: 1.6, v: [0.92] },
    ], x.stuck ? Math.min(τ, 1.0) : τ);
    const tilt = k[0];
    const bp: V3 = [0, 0, 1.05];
    const nearZ = bp[2] + 0.45 - 0.9 * Math.cos(tilt), nearY = 0.9 * Math.sin(tilt);
    const step = smooth(lin(τ, 0.72, 1.0));
    const grip: V3 = [0, Math.max(0.12, nearY + 0.02), nearZ - 0.08];
    const pose = poseTrack([
      { t: 0, p: { handL: [0.31, 0.7, 0.0], handR: [-0.2, 0.82, 0.3], poleL: [1, 0.25, -0.5], poleR: [-1, -0.4, -0.2], lean: 0.04 } },
      { t: 0.4, p: { handL: [0.31, 0.7, 0.0], handR: [-0.2, 0.86, 0.32], poleL: [1, 0.25, -0.5], poleR: [-1, -0.4, -0.2], lean: 0.06 } },
      { t: 0.58, p: { handL: [0.31, 0.7, 0.0], handR: [-0.24, 0.8, 0.1], poleL: [1, 0.25, -0.5], poleR: [-1, -0.4, -0.2], lean: -0.06 } },
      { t: 0.72, p: { handL: [0.31, 0.7, 0.0], handR: [-0.24, 0.8, 0.1], poleL: [1, 0.25, -0.5], poleR: [-1, -0.4, -0.2], lean: -0.03 } },
      { t: 1.0, p: { handL: [0.24, grip[1], grip[2]], handR: [-0.24, grip[1], grip[2]], poleL: [1, -0.2, -0.3], poleR: [-1, -0.2, -0.3], lean: 0.42, hip: [0, -0.07, 0.3], footL: [0.1, 0, 0.3], footR: [-0.1, 0, 0.26] }, ease: smooth },
    ], τ);
    if (τ >= 1.0) { pose.handL = [0.24, grip[1], grip[2]]; pose.handR = [-0.24, grip[1], grip[2]]; pose.lean = 0.42 - 0.12 * smooth(lin(τ, 1.0, 1.6)); }
    else if (τ > 0.72) { const g0: V3 = [0.24, 0.12, bp[2] - 0.53]; pose.handL = mix3(pose.handL, g0, step); pose.handR = mix3(pose.handR, [-0.24, 0.12, bp[2] - 0.53], step); }
    void step;
    const wp = W(x, bp);
    const tools: ToolDesc[] = [{ kind: "box", p: wp, yaw: 0, tilt }];
    if (τ < 0.66) {
      // the prop stick under the near edge and the string to his hand
      const fall = smooth(lin(τ, 0.5, 0.66));
      tools.push({ kind: "stick", p: W(x, [0, 0, bp[2] - 0.42]), lean: fall * 1.3, hand: W(x, pose.handR) });
    }
    return {
      pose, faceKeys: [{ t: 0, e: "smug" }, { t: 0.55, e: "grin" }, { t: 1.0, e: "smug" }],
      tools, point: [wp[0], 0, wp[2]], src: W(x, [0, 0.3, bp[2] - 0.25]),
      swallow: (i) => (i === 0 ? [0.72, 0.78, add(wp, [0, 0.05, 0])] : null),
    };
  },
};
/** The hero's fit in the ride-on truck (seat, cab and wheel built around their build). */
const rideOf = (c: Ctx): Ride => rideFit(c.plan.hero.look);
/** Seated driving pose: hands on the rim, feet in the foot well. */
const wheelPose = (R: Ride) => ({ handL: R.handL, handR: R.handR, poleL: R.poleL, poleR: R.poleR, footL: R.footL, footR: R.footR });
const targetsCentre = (x: ToolCtx): V3 => {
  if (!x.tg.length) return W(x, [0, 0, 1.8]);
  const s = x.tg.reduce((a, g) => add(a, g.pre), [0, 0, 0] as V3);
  return [s[0] / x.tg.length, 0, s[2] / x.tg.length];
};
const toaAct = (x: ToolCtx, horn: boolean): ToolOut => {
  const τ = x.tau;
  const mouthL: V3 = [-0.06, 1.2, 0.3];
  const pose = poseTrack([
    { t: 0, p: { ...AKIMBO, lean: 0.0 } },
    { t: 0.3, p: { handL: horn ? add(mouthL, [0.1, -0.05, 0.08]) : [0.31, 0.7, 0.0], handR: mouthL, poleL: horn ? [1, -0.5, -0.2] : [1, 0.25, -0.5], poleR: [-1, -0.4, -0.3], lean: 0.02 } },
    { t: 0.45, p: { handL: horn ? add(mouthL, [0.1, -0.05, 0.08]) : [0.31, 0.7, 0.0], handR: mouthL, poleL: horn ? [1, -0.5, -0.2] : [1, 0.25, -0.5], poleR: [-1, -0.4, -0.3], lean: 0.12, hip: [0, -0.01, 0.04], footL: [0.1, 0, 0.16] } },
    { t: 1.2, p: { handL: horn ? add(mouthL, [0.1, -0.05, 0.08]) : [0.31, 0.7, 0.0], handR: mouthL, poleL: horn ? [1, -0.5, -0.2] : [1, 0.25, -0.5], poleR: [-1, -0.4, -0.3], lean: 0.14, hip: [0, -0.01, 0.04], footL: [0.1, 0, 0.16] } },
    { t: 1.45, p: { ...AKIMBO, lean: -0.06, footL: [0.1, 0, 0.12] } },
  ], τ);
  const lower = smooth(lin(τ, 1.25, 1.45));
  const hp = W(x, mix3(mouthL, [-0.31, 0.7, 0.0], lower));
  const dir = norm([0, 0.05 - lower * 0.6, 1 - lower * 0.5]);
  const tools: ToolDesc[] = [{ kind: "toa", p: hp, dir, horn }];
  if (!x.stuck) tools.push({ kind: "rings", p: add(hp, [0, 0, 0.3 * x.c.s]), dir: [0, 0, 1], t0: 0.45, t1: 1.2, color: horn ? "#ffd86b" : "#fff8ec" });
  return { pose: tug(x, pose), faceKeys: [{ t: 0, e: "angry" }, { t: 0.4, e: "yell" }], tools, point: W(x, [0, 0, 1.8]) };
};

// ------------------------------------------------------------------ prop geometry helpers (shared with the picture)
export const TRUCK = { cannon: [0.72, 1.02, 0] as V3 };
export const cannonMuzzle = (p: V3, yaw: number, aim: number, cyaw = 0, k = 1): { at: V3; dir: V3 } => {
  const r = 0.31;
  const lx = k * (TRUCK.cannon[0] + Math.cos(aim) * Math.cos(cyaw) * r), ly = k * (TRUCK.cannon[1] + Math.sin(aim) * r), lz = -k * Math.cos(aim) * Math.sin(cyaw) * r;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const at: V3 = [p[0] + lx * c + lz * s, p[1] + ly, p[2] - lx * s + lz * c];
  const dl: V3 = [Math.cos(aim) * Math.cos(cyaw), Math.sin(aim), -Math.cos(aim) * Math.sin(cyaw)];
  return { at, dir: [dl[0] * c + dl[2] * s, dl[1], -dl[0] * s + dl[2] * c] };
};
export const landing = (from: V3, vel: V3, floor = 0): V3 => {
  const a = -4.9, b = vel[1], cc = from[1] - floor;
  const T = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * cc))) / (2 * a);
  return [from[0] + vel[0] * T, floor, from[2] + vel[2] * T];
};

// ------------------------------------------------------------------ LEVEL scene
const ARRIVE_DUR = 0.9;
const levelScene = (c: Ctx, seg: Seg, t: number): Scene => {
  const L = seg.level!, T = TOOLS[L.tool];
  const u = t - seg.t0, F = L.flip - seg.t0;
  const tau = tauOf(u, F, T.flip);
  const P = c.S.hero;
  const tg = targetsOf(c, seg, T);
  const stuck = L.backfire === "stuck";
  const x: ToolCtx = { tau, t: u, F, c, seg, T, P, tg, stuck };
  const out = ACTS[T.act](x);
  // map tool-time events to film time
  const real = (τ: number) => seg.t0 + (F >= T.flip ? τ + (F - T.flip) : τ < T.flip ? (τ * F) / T.flip : F + (τ - T.flip));
  const flipT = L.flip;
  const H = homes(c.S, c.sp, c.partner);
  const nFrom = vis(c, L.from), nTo = vis(c, L.to);
  const crowd: Inst[] = [];
  const puffs: Puff[] = [];
  const tset = new Set(tg.map((g) => g.i));
  for (let i = 0; i < nFrom; i++) if (!tset.has(i)) crowd.push(H[i]);
  const src = out.src ?? out.point;
  // targets react
  const dodge = L.backfire === "dodge";
  tg.forEach((g, j) => {
    const home = g.home;
    const hit = real(T.impact) + (T.effect === "spray" ? 0.12 + j * 0.08 : j * 0.06);
    const sw = out.swallow?.(j);
    let inst: Inst = { ...home, p: g.pre, yaw: g.yaw, s: home.s, eye: 0.5 };
    if (stuck) {
      // the tool jams: they just watch, then go home with the arrivals
      const h = hop(g.pre, home.p, t, flipT + 0.1 + j * 0.05, 0.4, 0.3);
      inst = { ...home, p: h.p, yaw: mix(g.yaw, home.yaw, smooth(h.u)), squash: h.squash, eye: t < flipT ? 0.42 : 1.05 };
    } else if (sw) {
      const a = real(sw[0]), b = real(sw[1]);
      if (t < a) inst = { ...inst, eye: 0.5 };
      else if (t < b) {
        const e = easeIn(lin(t, a, b));
        inst = { ...home, p: mix3(g.pre, sw[2], e), yaw: g.yaw + e * 2.5, s: (home.s ?? 1) * (1 - e), squash: -0.4 * Math.sin(e * Math.PI), eye: 1.1 };
      } else {
        // re-emitted with the burst
        const t0 = flipT + 0.02 * j;
        if (t < t0) return;
        const h = hop(src, home.p, t, t0, 0.62, 2.0);
        inst = { ...home, p: h.p, s: (home.s ?? 1) * smooth(lin(t, t0, t0 + 0.4)), squash: h.squash, yaw: home.yaw + (1 - smooth(h.u)) * 3, eye: h.u < 1 ? 1.1 : home.eye };
        if (h.u >= 1 && t < t0 + 0.62 + 0.35) puffs.push({ p: home.p, t0: t0 + 0.62, r: 0.2 });
      }
    } else if (T.effect === "lure") {
      const bowl = out.point;
      const a = (j / Math.max(1, tg.length)) * Math.PI * 2 + 0.4;
      const ring: V3 = [bowl[0] + Math.sin(a) * 0.46, 0, bowl[2] + Math.cos(a) * 0.46];
      const t0 = real(T.impact) + j * 0.1;
      const h = hop(g.pre, ring, t, t0, 0.45, 0.25);
      inst = { ...home, p: h.p, yaw: t > t0 ? yawTo(ring, bowl) : g.yaw, squash: h.squash, eye: t > t0 + 0.45 ? 0.42 : 1 };
    } else if (T.effect === "scare" || T.effect === "fly") {
      const t0 = real(T.impact) + j * (T.effect === "fly" ? 0.08 : 0.05);
      const up = hop(g.pre, g.pre, t, t0, T.effect === "fly" ? 0.42 : 0.36, T.effect === "fly" ? 0.55 : 0.4);
      const go = hop(g.pre, home.p, t, flipT + 0.08 + j * 0.05, 0.42, 0.35);
      inst = t < flipT + 0.08 + j * 0.05 ? { ...home, p: up.p, yaw: g.yaw, squash: up.squash, eye: t > t0 ? 1.15 : 0.6 } : { ...home, p: go.p, yaw: mix(g.yaw, home.yaw, smooth(go.u)), squash: go.squash, eye: 1.05 };
    } else if (T.effect === "blow") {
      const t0 = real(T.impact) + j * 0.06;
      const pushed: V3 = add(g.pre, [-0.15, 0, 0.75]);
      const e = smooth(lin(t, t0, t0 + 0.5));
      const go = hop(pushed, home.p, t, flipT + 0.1 + j * 0.05, 0.45, 0.4);
      inst = t < flipT + 0.1 + j * 0.05 ? { ...home, p: mix3(g.pre, pushed, e), yaw: g.yaw, roll: Math.sin(e * Math.PI * 2) * 0.35 * (1 - e * 0.5), eye: t > t0 ? 0.3 : 0.6 } : { ...home, p: go.p, yaw: mix(g.yaw, home.yaw, smooth(go.u)), squash: go.squash, eye: 1 };
    } else if (T.effect === "cover") {
      const t0 = real(T.impact) + j * 0.06;
      const back: V3 = add(g.pre, [0, 0, 0.45]);
      const h1 = hop(g.pre, back, t, t0, 0.32, 0.25);
      const h2 = hop(back, home.p, t, flipT + 0.15 + j * 0.05, 0.42, 0.35);
      inst = t < flipT + 0.15 + j * 0.05 ? { ...home, p: h1.p, yaw: g.yaw, squash: h1.squash, eye: t > t0 ? 1.1 : 0.5 } : { ...home, p: h2.p, yaw: mix(g.yaw, home.yaw, smooth(h2.u)), squash: h2.squash, eye: 1 };
    } else {
      // hit / spray: hop away to their home (dodge = a beat earlier)
      const t0 = dodge ? Math.max(seg.t0 + 0.05, real(Math.max(0.05, T.impact - 0.36)) + j * 0.05) : hit;
      const h = hop(g.pre, home.p, t, t0, 0.42, 0.42);
      inst = { ...home, p: h.p, yaw: mix(g.yaw, home.yaw, smooth(h.u)), squash: h.squash, eye: h.u > 0 && h.u < 1 ? 1.1 : t > t0 ? home.eye : 0.45 };
      if (dodge && j < 3) {
        // the copy left behind
        const ct = t0 + 0.12;
        if (t > ct && j + nFrom < nTo) puffs.push({ p: g.pre, t0: ct, r: 0.22 });
      }
    }
    crowd.push(inst);
  });
  // impact puff
  if (!stuck && (T.effect === "hit" || T.effect === "catch" || T.effect === "trap")) puffs.push({ p: out.point, t0: real(T.impact), r: 0.3 });
  // arrivals
  const style = L.arrive;
  const arr = H.slice(nFrom, nTo);
  const sp = SPECIES[c.sp];
  const d0 = arr.map((a) => Math.hypot(a.p[0] - src[0], a.p[2] - src[2]));
  const dmax = Math.max(1, ...d0);
  const order = once(`ord|${c.plan.id}|${seg.i}|${style}`, () => {
    if (style !== "burst") return arr.map((_, i) => i);
    const ang = arr.map((a, i) => ({ i, a: Math.atan2(a.p[2] - src[2], a.p[0] - src[0]) })).sort((p, q) => p.a - q.a).map((v) => v.i);
    const per = 4, vol = Math.ceil(ang.length / per);
    const o = new Array(ang.length);
    ang.forEach((_, k) => { o[k] = ang[(k % per) * vol + Math.floor(k / per)]; });
    return o.filter((v) => v !== undefined) as number[];
  });
  const rank = new Map<number, number>();
  order.forEach((ai, k) => rank.set(ai, k));
  arr.forEach((a, i) => {
    const stacked = a.p[1] > 0.05 && a.p[1] < 0.6 && style !== "rain";
    const k = rank.get(i) ?? i;
    let t0: number;
    if (style === "burst") t0 = flipT + Math.floor(k / 4) * Math.min(0.12, 0.9 / Math.max(1, arr.length / 4)) + (k % 4) * 0.02;
    else if (style === "rain") t0 = flipT + hash(a.seed * 1.7) * Math.min(ARRIVE_DUR, 0.25 + arr.length * 0.02);
    else t0 = flipT - 0.08 + Math.min(ARRIVE_DUR, (d0[i] / dmax) * Math.min(ARRIVE_DUR, 0.2 + arr.length * 0.03)) + hash(a.seed) * 0.08 + (stacked ? 0.25 : 0);
    if (t < t0) return;
    if (style === "burst") {
      const dur = 0.66 + hash(i) * 0.06;
      const h = hop(src, a.p, t, t0, dur, 2.4 + hash(i * 3) * 0.4);
      crowd.push({ ...a, p: h.p, yaw: a.yaw + (1 - smooth(h.u)) * 3, s: (a.s ?? 1) * smooth(lin(t, t0, t0 + dur * 0.55)), squash: h.squash, eye: h.u < 1 ? 1.1 : a.eye });
      if (t > t0 + dur && t < t0 + dur + 0.35) puffs.push({ p: a.p, t0: t0 + dur, r: 0.22 });
    } else if (style === "rain") {
      const dur = 0.55, fall = clamp((t - t0) / dur), h = 5.0 * (1 - fall * fall);
      const landed = fall >= 1;
      const sq = landed ? 0.45 * (1 - smooth(lin(t, t0 + dur, t0 + dur + 0.22))) : -0.25 * fall;
      crowd.push({ ...a, p: [a.p[0], a.p[1] + h, a.p[2]], squash: sq, eye: landed ? a.eye : 1.15, roll: landed ? 0 : 0.3 * Math.sin(i) * (1 - fall), pitch: landed ? a.pitch : 0, s: (a.s ?? 1) * smooth(lin(t, t0, t0 + 0.14)) });
      if (landed && t < t0 + dur + 0.35 && hash(a.seed * 1.3) < 0.5) puffs.push({ p: a.p, t0: t0 + dur, r: 0.2 });
    } else if (style === "march") {
      const out2 = norm([a.p[0] - P[0], 0, a.p[2] - P[2] + 0.001]);
      const from: V3 = [a.p[0] + out2[0] * 3.2, a.p[1], a.p[2] + out2[2] * 3.2];
      const h = hop(from, a.p, t, t0, 0.65, 0.6);
      crowd.push({ ...a, p: h.p, yaw: h.u < 1 ? yawTo(from, a.p) : a.yaw, squash: h.squash, eye: h.u < 1 ? 1.05 : a.eye, s: (a.s ?? 1) * smooth(lin(t, t0, t0 + 0.16)) });
    } else if (style === "climb" && a.p[1] > 0.3) {
      const from: V3 = [a.p[0], 0, a.p[2] + 0.5];
      const h = hop(from, a.p, t, t0, 0.42, 0.45);
      crowd.push({ ...a, p: h.p, squash: h.squash, eye: h.u < 1 ? 1.05 : a.eye, s: (a.s ?? 1) * smooth(lin(t, t0, t0 + 0.12)) });
    } else {
      crowd.push({ ...a, s: popScale(t, t0) * (a.s ?? 1) });
      if (hash(a.seed * 1.3) < (arr.length > 60 ? 0.35 : 0.8)) puffs.push({ p: a.p, t0, r: arr.length > 60 ? 0.17 : 0.24 });
    }
  });
  // chase: the crowd turns on the hero
  if (L.backfire === "chase" && t > flipT + 0.3) {
    const k = smooth(lin(t, flipT + 0.3, flipT + 0.7));
    for (let i = 0; i < crowd.length; i++) {
      const cI = crowd[i];
      if (Math.hypot(cI.p[0] - P[0], cI.p[2] - P[2]) > 4.5 || cI.p[1] > 0.6) continue;
      const bob = 0.03 * (1 - Math.cos((t - flipT) * 9 + cI.seed)) * k;
      crowd[i] = { ...cI, yaw: cI.yaw + wrap(yawTo(cI.p, P) - cI.yaw) * k, p: [cI.p[0], cI.p[1] + bob, cI.p[2]], eye: 1.1 };
    }
  }
  // hero
  const heroBase = out.hero ?? {};
  let pose = out.pose;
  pose.lean = (pose.lean ?? 0) + breathe(t);
  let faceKeys = out.faceKeys.map((k) => ({ t: real(k.t), e: k.e }));
  if (stuck) faceKeys = [...faceKeys.filter((k) => k.t < real(T.impact)), { t: real(T.impact) + 0.1, e: "angry" as Expr }, { t: real(T.impact) + 0.5, e: "worried" as Expr }];
  const react: Expr = L.backfire === "splash" ? "defeated" : L.backfire === "chase" ? "worried" : "shock";
  faceKeys.push({ t: flipT - 0.1, e: L.backfire === "splash" ? "shock" : react }, ...(L.backfire === "splash" ? [{ t: flipT + 0.55, e: "defeated" as Expr }] : []));
  faceKeys.sort((a, b) => a.t - b.t);
  if (L.backfire === "chase" && !T.vehicle) {
    const k = smooth(lin(t, flipT + 0.25, flipT + 0.75));
    pose = { ...pose, hip: add(pose.hip ?? [0, 0, 0], [0, 0, -0.45 * k]), footL: add(pose.footL ?? [0.1, 0, 0.02], [0, 0, -0.42 * k]), footR: add(pose.footR ?? [-0.1, 0, 0.02], [0, 0, -0.48 * k]), lean: (pose.lean ?? 0) - 0.12 * k };
    if (k > 0) { pose.handL = mix3(pose.handL, [0.24, 1.32, 0.18], k); pose.handR = mix3(pose.handR, [-0.24, 1.32, 0.18], k); pose.poleL = [1, -0.4, -0.2]; pose.poleR = [-1, -0.4, -0.2]; }
  }
  if (L.backfire === "splash") {
    const k = smooth(lin(t, flipT, flipT + 0.25));
    pose = { ...pose, lean: (pose.lean ?? 0) - 0.1 * k };
  }
  let face = faceAt(faceKeys, t);
  face = withTalk(face, talk(seg, c.plan.hero.id, t));
  const tools = out.tools.slice();
  const heroPos = heroBase.pos ?? P;
  if (L.backfire === "splash" && t > flipT) {
    const head = toWorld(heroPos, heroBase.yaw ?? 0, c.s, headTop(pose, c.plan.hero.look));
    if (T.effect === "spray" || T.act === "kipas") tools.push({ kind: "drips", p: head, t0: flipT + 0.15 });
    puffs.push({ p: add(head, [0, -0.35, 0]), t0: flipT, r: 0.45 });
    if (T.effect === "spray") tools.push({ kind: "water", from: add(head, [0.2, 1.4, 0.9]), vel: [-0.3, -1.0, -1.4], on: smooth(lin(t, flipT - 0.05, flipT + 0.05)) * (1 - smooth(lin(t, flipT + 0.25, flipT + 0.4))), n: 40, r: 0.05, seed: 9 });
  }
  if (L.backfire === "chase" && t > flipT + 0.25 && !["lure", "suck", "catch", "trap"].includes(T.effect)) {
    for (const g of tg.slice(0, 3)) {
      const i = crowd.findIndex((q) => q.seed === g.home.seed);
      if (i < 0) continue;
      const near: V3 = add(P, [(hash(g.i) - 0.5) * 0.9, 0, 0.75 + hash(g.i * 3) * 0.3]);
      const h = hop(g.home.p, near, t, flipT + 0.35 + g.i * 0.01, 0.45, 0.35);
      crowd[i] = { ...crowd[i], p: h.p, squash: h.squash, yaw: yawTo(near, P), eye: 1.1 };
    }
  }
  void sp;
  return {
    hero: { pos: heroPos, yaw: heroBase.yaw ?? 0, pose, face, blink: blinkAt(t, 0.4 + seg.i), seated: heroBase.seated },
    partner: partnerActor(c, seg, t), crowd, puffs, tools,
  };
};

// ------------------------------------------------------------------ PEAK: close on the hero, the crowd keeps growing
const peakScene = (c: Ctx, seg: Seg, t: number): Scene => {
  const pk = seg.peak!;
  const u = t - seg.t0;
  const veh = pk.vehicle;
  const ln = laneOf(c.S);
  const tp: V3 = [ln.stopX, 0, ln.z];
  const R = veh ? rideOf(c) : null;
  const pos = R ? riderPos(tp, R) : c.S.hero;
  const yaw = veh ? Math.PI / 2 : 0;
  const base = R ? wheelPose(R) : { handL: [0.3, 0.6, 0.06] as V3, handR: [-0.3, 0.6, 0.06] as V3, poleL: [0.7, -0.4, -0.5] as V3, poleR: [-0.7, -0.4, -0.5] as V3 };
  // in the truck the leans stay inside RIDE_LEAN (the wheel fit holds for that range)
  const lk = R ? 0.45 : 1;
  const pose = poseTrack([
    { t: 0, p: { ...base, lean: -0.07 * lk, nod: -0.1, turn: 0.15 } },
    { t: 0.8, p: { ...base, lean: -0.06 * lk, nod: -0.06 } },
    { t: 1.05, p: { ...base, lean: -0.04 * lk } },
    { t: 1.75, p: { ...base, lean: R ? 0.08 : 0.1, nod: 0.12 } },
  ], u);
  const face0 = faceAt([{ t: 0, e: "shock" }, { t: 1.08, e: "worried" }, { t: 1.55, e: "defeated" }], u);
  const face = withTalk({ ...face0, lookY: u > 1.0 && u < 1.55 ? 0.7 : face0.lookY }, talk(seg, c.plan.hero.id, t));
  const H = homes(c.S, c.sp, c.partner);
  const nFrom = vis(c, pk.from), nTo = vis(c, pk.to);
  const crowd: Inst[] = H.slice(0, nFrom);
  const puffs: Puff[] = [];
  const arr = H.slice(nFrom, nTo);
  arr.forEach((a, i) => {
    const t0 = pk.flip - 0.05 + (i / Math.max(1, arr.length)) * 0.9 + (a.p[1] > 0.05 ? 0.15 : 0);
    if (t < t0) return;
    crowd.push({ ...a, s: popScale(t, t0) * (a.s ?? 1) });
    if (i % 3 === 0) puffs.push({ p: a.p, t0, r: 0.18 });
  });
  const tools: ToolDesc[] = R ? [{ kind: "truck", p: tp, yaw: 0, spin: 0, aim: 0.32, cyaw: 0.3, ride: R }] : [];
  return { hero: { pos, yaw, pose, face, blink: u > 1.55 ? 0 : blinkAt(t, 0.2), seated: R ? "chair" : undefined }, partner: partnerActor(c, seg, t), crowd, puffs, tools };
};

// ------------------------------------------------------------------ ENDINGS
const napSpot = (S: SetMeta) => ({ x: S.hero[0] + 0.4, z: S.hero[2] + 0.9 });
/** The sleeping hero lies on his back along z: feet toward the cameras (+z), head away, face to the sky with a small
 *  nod toward his chest — so every camera in front sees the sleeping face upright, never rotated 90°. */
export const NAP_NOD = 0.42;
export const napBody = (c: Ctx, N: { x: number; z: number }, bed: number) => {
  const s = c.s, belly = c.plan.hero.look.build?.belly ?? 1;
  const rootZ = N.z + 0.72 * s, backY = bed + BD.torsoR[2] * belly * 0.98 * s;
  const headLocalY = BD.waistY + BD.headC;
  const head: V3 = [N.x, backY + 0.02 * s, rootZ - headLocalY * s];
  return { rootZ, backY, head, s, belly };
};
export const napLayout = (c: Ctx, total: number) =>
  once(`nap|${c.plan.id}|${c.S.id}|${c.sp}|${total}`, () => {
    const S = c.S, sp = c.sp, N = napSpot(S);
    const H = homes(S, sp, c.partner);
    const def = SPECIES[sp];
    const n = vis(c, total);
    const moundN = Math.min(70, Math.max(6, Math.round(n * 0.12)));
    const keep0 = H.slice(0, Math.max(0, n - moundN - 1)).filter((h) => Math.hypot((h.p[0] - N.x) / 2.6, (h.p[2] - N.z) / 1.4) > 1 || h.p[1] > 0.6);
    const P = new Pile(sp, S.bounds.x0 - 4, S.bounds.x1 + 4, -14, 16, 0.035).boxes(S.tops);
    for (const h of keep0) P.place(h.pose, h.p[0], h.p[2], h.yaw, h.s ?? 1);
    const capH = def.mound * Math.min(1, 0.35 + n / 900);
    const cap = (x: number, z: number) => { const d = Math.hypot((x - N.x) / 2.4, (z - N.z) / 1.3); return capH * Math.max(0, 1 - d * d); };
    const avoid: Zone[] = c.partner ? [{ kind: "circle", c: [S.watch.p[0], S.watch.p[2]], r: 0.6 }] : [];
    const mound = P.drop({ cx: N.x, cz: N.z, rx: 2.4, rz: 1.3, n: moundN, seed: 102, facing: 0.4, yawJitter: 0.9, best: 2, power: 0.5, s: 0.9, cap, avoid });
    const s = c.s;
    // his body lies along z, the bed is the highest creature under it
    const bed = P.maxIn(N.x - 0.27 * s, N.x + 0.27 * s, N.z - 0.82 * s, N.z + 0.78 * s);
    const B = napBody(c, N, bed);
    // keep his head and face clear: nothing beside the head may rise above the bed (no tails or bodies over the face)
    const topOf = (q: Inst) => q.p[1] + shapeOf(sp, q.pose).height * (q.s ?? 1);
    const clear = (q: Inst) => Math.hypot(q.p[0] - B.head[0], q.p[2] - B.head[2]) > 0.62 * s + 0.15 || topOf(q) < bed + 0.04;
    const crowd = [...keep0, ...mound].filter(clear);
    // Si Oren lies ACROSS his legs (facing +x): its tail curls toward his feet, away from the face
    const thighZ = B.rootZ - 0.36 * s;
    const pest: Inst = { p: [N.x + 0.04 * s, B.backY + 0.235 * B.belly * s - 0.01, thighZ], yaw: Math.PI / 2, pose: 0, seed: 11, eye: 0.42, wag: 1.0, s: Math.min(1, s * 1.05) };
    return { crowd, pest, bed, N, B };
  });
const endingScene = (c: Ctx, seg: Seg, t: number): Scene => {
  const e = seg.ending!;
  const u = t - seg.t0;
  const S = c.S, P = S.hero;
  const n = vis(c, e.count);
  const H = homes(S, c.sp, c.partner);
  const partner = partnerActor(c, seg, t);
  const heroTalk = talk(seg, c.plan.hero.id, t);
  if (e.kind === "nap") {
    const Lay = napLayout(c, e.count);
    const breath = Math.sin(t * 2.0);
    // on his back, hands folded behind the head like a pillow, head nodded toward his chest (face toward the camera)
    const pose: Pose = { lean: 0.01 * breath, nod: NAP_NOD, turn: 0, tilt: 0, handL: [0.2, 1.3, -0.1], handR: [-0.2, 1.3, -0.1], poleL: [1, 0.3, -0.4], poleR: [-1, 0.3, -0.4], footL: [0.12, 0, 0], footR: [-0.12, 0, 0] };
    const B = Lay.B;
    const zzzAt: V3 = [B.head[0] + 0.18 * B.s, B.head[1] + 0.32 * B.s, B.head[2] - 0.12 * B.s];
    const pest = { ...Lay.pest, p: [Lay.pest.p[0], Lay.pest.p[1] + 0.008 * breath, Lay.pest.p[2]] as V3 };
    return {
      hero: { pos: [Lay.N.x, B.backY, B.rootZ], yaw: 0, rot: [-Math.PI / 2, 0, 0], pose, face: faceAt([{ t: 0, e: "sleep" }], u), blink: 0 },
      partner, crowd: [...Lay.crowd, pest], puffs: [], tools: [], zzz: { at: zzzAt, show: 1 - smooth(lin(u, 1.0, 1.7)) },
    };
  }
  if (e.kind === "adopt") {
    const seatY = 0.32;
    const hipY = seatY + 0.21 - BD.waistY;
    const stroke = 0.5 - 0.5 * Math.cos(u * 2 * Math.PI * 0.9);
    const lapY = BD.waistY + hipY - 0.14 + 0.07;
    const pose: Pose = { hip: [0, hipY, 0], lean: -0.04 + breathe(t), nod: 0.18, handL: [0.12, lapY + 0.24, 0.12 + 0.14 * stroke], handR: [-0.2, lapY + 0.16, 0.32], poleL: [1, -0.2, -0.3], poleR: [-1, -0.4, 0], footL: [0.11, 0, 0.42], footR: [-0.11, 0, 0.42] };
    const face = withTalk(faceAt([{ t: 0, e: "defeated" }, { t: 0.9, e: "grin" }], u), heroTalk);
    const pest: Inst = { p: toWorld(P, 0, c.s, [0, lapY, 0.24]), yaw: 0.25, pose: 0, seed: 11, eye: 0.42, wag: 1.4, s: Math.min(0.9, c.s * 0.95) };
    const crowd = H.slice(1, n);
    const belly = c.plan.hero.look.build?.belly ?? 1;
    return { hero: { pos: P, yaw: 0, pose, face, blink: blinkAt(t, 0.7), seated: "chair" }, partner, crowd: [...crowd, pest], puffs: [], tools: [{ kind: "chair", p: toWorld(P, 0, c.s, [0, 0, -0.12 - 0.2 * (belly - 1)]), yaw: 0, s: 0.7 * c.s }] };
  }
  if (e.kind === "run") {
    const t0 = 0.35, dur = 1.15;
    const k = clamp((u - t0) / dur);
    const path = (q: number): V3 => [P[0] + 1.0 * q * q * 1.6, 0, P[2] + 3.2 * q];
    const pos = u < t0 ? P : path(k);
    const yaw = u < t0 ? mix(0, 0.5, smooth(u / t0)) : 0.32;
    const cyc = (u - t0) * 2 * Math.PI * 2.6;
    const run = smooth(lin(u, t0, t0 + 0.15));
    const sw = Math.sin(cyc) * run;
    const pose: Pose = {
      hip: [0, -0.02 + 0.03 * Math.abs(Math.cos(cyc)) * run, 0], lean: 0.22 * run, nod: -0.1 * run,
      handL: [0.26, 1.28 - 0.25 * sw, 0.15 + 0.1 * sw], handR: [-0.26, 1.28 + 0.25 * sw, 0.15 - 0.1 * sw], poleL: [1, -0.3, -0.3], poleR: [-1, -0.3, -0.3],
      footL: [0.1, 0.12 * Math.max(0, sw), 0.12 * sw], footR: [-0.1, 0.12 * Math.max(0, -sw), -0.12 * sw],
    };
    const face = withTalk(faceAt([{ t: 0, e: "shock" }, { t: t0, e: "yell" }], u), heroTalk);
    // chasers: the nearest crowd hops into the free stage after him
    const st = stageOf(S);
    const chasers = once(`chase|${c.plan.id}|${S.id}|${c.sp}`, () => scatter({ sp: c.sp, x0: st.x0, x1: st.x1, z0: st.z0, z1: st.z1 + 0.6, n: 10, seed: 77, facing: 0.3, yawJitter: 0.3, avoid: [{ kind: "circle", c: [P[0], P[2]], r: 0.5 }] }));
    const near = H.slice(0, n).map((h, i) => ({ h, i, d: Math.hypot(h.p[0] - P[0], h.p[2] - P[2] - 1.3) })).sort((a, b) => a.d - b.d).slice(0, chasers.length);
    const used = new Set(near.map((q) => q.i));
    const crowd: Inst[] = H.slice(0, n).filter((_, i) => !used.has(i));
    near.forEach((q, j) => {
      const tt = t0 + 0.45 + j * 0.06;
      const h = hop(q.h.p, chasers[j].p, t, seg.t0 + tt, 0.5, 0.45);
      crowd.push({ ...q.h, p: h.p, yaw: t > seg.t0 + tt ? 0.3 + (hash(j) - 0.5) * 0.4 : q.h.yaw, squash: h.squash, eye: t > seg.t0 + tt ? 1.1 : q.h.eye });
    });
    return { hero: u > t0 + dur + 0.2 ? null : { pos, yaw, pose, face, blink: 0 }, partner, crowd, puffs: [], tools: [] };
  }
  if (e.kind === "cliffhanger") {
    const pose = poseTrack([
      { t: 0, p: { handL: [0.3, 0.6, 0.06], handR: [-0.12, 1.42, 0.2], poleL: [0.7, -0.4, -0.5], poleR: [-1, 0.2, -0.2], lean: -0.04, nod: -0.1 } },
      { t: 0.7, p: { handL: [0.3, 0.6, 0.06], handR: [-0.3, 0.6, 0.06], poleL: [0.7, -0.4, -0.5], poleR: [-0.7, -0.4, -0.5], lean: 0.0 } },
      { t: 1.55, p: { handL: [0.3, 0.6, 0.06], handR: [-0.3, 0.6, 0.06], poleL: [0.7, -0.4, -0.5], poleR: [-0.7, -0.4, -0.5], lean: 0.0 } },
      { t: 1.95, p: { handL: [0.26, 1.25, 0.12], handR: [-0.26, 1.25, 0.12], poleL: [1, -0.3, -0.2], poleR: [-1, -0.3, -0.2], lean: -0.12, turn: 1.0, twist: 0.4, hip: [0, -0.02, 0] } },
    ], u);
    const face = withTalk(faceAt([{ t: 0, e: "smug" }, { t: 0.6, e: "grin" }, { t: 1.7, e: "shock" }], u), heroTalk);
    const rise = easeOut(lin(u, 1.0, 1.9));
    const G = S.giant;
    const giant = { p: [G.p[0], G.p[1] - (1 - rise) * shapeOf(c.sp, 1).height * G.scale * 1.05, G.p[2]] as V3, yaw: 0.15, scale: G.scale };
    return { hero: { pos: P, yaw: 0, pose, face, blink: blinkAt(t, 0.3) }, partner, crowd: H.slice(0, n), puffs: [], tools: [], giant };
  }
  // menyerah: he sits down, they pile round him, a white flag goes up
  const lay = once(`pile|${c.plan.id}|${S.id}|${c.sp}|${n}`, () => {
    const Pl = new Pile(c.sp, P[0] - 4, P[0] + 4, P[2] - 3, P[2] + 5, 0.035).boxes(S.tops);
    const keep = H.slice(0, n);
    for (const h of keep) Pl.place(h.pose, h.p[0], h.p[2], h.yaw, h.s ?? 1);
    Pl.box(P[0] - 0.36 * c.s, P[0] + 0.36 * c.s, P[2] - 0.32 * c.s, P[2] + 0.62 * c.s, 9);
    const cap = (x: number, z: number) => 0.95 * c.s * Math.max(0, 1 - (Math.hypot((x - P[0]) / 1.6, (z - P[2] - 0.3) / 1.4)) ** 2) + 0.05;
    const pile = Pl.drop({ cx: P[0], cz: P[2] + 0.3, rx: 1.6, rz: 1.4, n: Math.min(60, Math.max(8, Math.round(n * 0.08))), seed: 55, best: 3, power: 0.7, cap, facing: Math.PI, yawJitter: 1.2 });
    return { keep: keep.slice(0, Math.max(0, n - pile.length)), pile };
  });
  const sitY = 0.08, hipY = sitY + 0.21 - BD.waistY;
  const flag = smooth(lin(u, 1.55, 1.9));
  const pose = poseTrack([
    { t: 0, p: { hip: [0, hipY, 0], handL: [0.26, 0.5, 0.18], handR: [-0.26, 0.5, 0.18], lean: -0.04, nod: -0.05, footL: [0.11, 0, 0.42], footR: [-0.11, 0, 0.42], poleL: [1, -0.4, -0.2], poleR: [-1, -0.4, -0.2] } },
    { t: 0.4, p: { hip: [0, hipY, 0], handL: [0.28, 0.4, 0.2], handR: [-0.28, 0.4, 0.2], lean: 0.1, nod: 0.2, footL: [0.11, 0, 0.42], footR: [-0.11, 0, 0.42], poleL: [1, -0.4, -0.2], poleR: [-1, -0.4, -0.2] } },
    { t: 1.55, p: { hip: [0, hipY, 0], handL: [0.28, 0.4, 0.2], handR: [-0.28, 0.4, 0.2], lean: 0.12, nod: 0.25, footL: [0.11, 0, 0.42], footR: [-0.11, 0, 0.42], poleL: [1, -0.4, -0.2], poleR: [-1, -0.4, -0.2] } },
    { t: 1.9, p: { hip: [0, hipY, 0], handL: [0.28, 0.4, 0.2], handR: [-0.22, 1.32, 0.12], lean: 0.02, nod: 0.05, footL: [0.11, 0, 0.42], footR: [-0.11, 0, 0.42], poleL: [1, -0.4, -0.2], poleR: [-1, -0.2, -0.3] } },
  ], u);
  const face = withTalk(faceAt([{ t: 0, e: "worried" }, { t: 0.5, e: "defeated" }, { t: 1.6, e: "sleep" }], u), heroTalk);
  const crowd: Inst[] = [...lay.keep];
  const puffs: Puff[] = [];
  lay.pile.forEach((q, i) => {
    const t0 = seg.t0 + 0.45 + (i / lay.pile.length) * 1.0;
    if (t < t0) return;
    const h = hop([q.p[0], q.p[1] + 1.2, q.p[2]], q.p, t, t0, 0.34, 0.2);
    crowd.push({ ...q, p: h.p, squash: h.squash, s: (q.s ?? 1) * smooth(lin(t, t0, t0 + 0.14)) });
    if (i % 4 === 0) puffs.push({ p: q.p, t0: t0 + 0.3, r: 0.18 });
  });
  const tools: ToolDesc[] = [];
  if (flag > 0) tools.push({ kind: "flag", grip: toWorld(P, 0, c.s, pose.handR), wave: Math.sin(u * 5) * 0.15 * flag });
  return { hero: { pos: P, yaw: 0, pose, face, blink: blinkAt(t, 0.9), seated: "chair" }, partner, crowd, puffs, tools };
};

// ------------------------------------------------------------------ what a level shot must show (camera solver)
export const levelSubjects = (plan: Plan, segI: number): { targets: V3[]; arrivals: V3[]; arriveAt: number } => {
  const c = ctxOf(plan), seg = plan.segs[segI], L = seg.level!;
  const T = TOOLS[L.tool];
  const tg = targetsOf(c, seg, T);
  const H = homes(c.S, c.sp, c.partner);
  const sc = stageCentre(c.S);
  const dist = (a: Inst) => Math.hypot(a.p[0] - sc[0], a.p[2] - sc[2]);
  const arr = H.slice(vis(c, L.from), vis(c, L.to)).filter((a) => dist(a) < 4 && a.p[1] < 1.6).sort((a, b) => dist(a) - dist(b)).slice(0, 10);
  const F = L.flip - seg.t0;
  const arriveAt = seg.t0 + (F >= T.flip ? 1.05 + (F - T.flip) : (1.05 * F) / T.flip);
  return { targets: tg.flatMap((g) => [g.pre, g.home.p]), arrivals: arr.map((a) => a.p), arriveAt };
};

// ------------------------------------------------------------------ the film at time t
export const sceneAt = (plan: Plan, t: number): Scene => {
  const c = ctxOf(plan);
  const seg = plan.segs[segAt(plan, t)];
  if (seg.kind === "hook") return hookScene(c, seg, t);
  if (seg.kind === "level") return levelScene(c, seg, t);
  if (seg.kind === "peak") return peakScene(c, seg, t);
  return endingScene(c, seg, t);
};
export const segIndexAt = segAt;
void defaultPose; void EXPR; void sub; void easeIn;
