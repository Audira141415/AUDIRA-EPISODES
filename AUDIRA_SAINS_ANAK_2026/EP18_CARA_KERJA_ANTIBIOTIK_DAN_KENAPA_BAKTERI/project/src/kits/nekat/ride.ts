// NEKAT ride fit (pure TypeScript): how a rider of ANY build sits in the mini fire truck (damkar) without anything
// passing through anything. The truck is drawn around its rider: seat height / depth, backrest, foot well, cab length
// and width follow the rider's hips, thighs, knees and feet (seated "chair" lower body: lap + shin drape for a sarung
// or skirt, legs for trousers / shorts), and the steering wheel is placed where the rider's hands reach it (two-bone IK
// within reach, rim clear of belly, lap and chin) for every lean the ride poses use. A rider too wide for the cab makes
// the whole toy a little bigger (k), never the rider smaller.
//
// Units: truck units (the truck group is scaled by k in the world). Rider-local = Person root space before build.s
// (x = rider's left, y up, z forward). Truck-local: x forward (the rider faces +x), y up, z = −rider-x.
import { BD } from "./rig.ts";
import type { PersonLook } from "./cast.ts";
import { ik2, type V3 } from "./math.ts";

export type Ride = {
  /** truck scale (1 = the base toy) */
  k: number;
  /** rider size in truck units (build.s / k) and belly */
  s: number; b: number;
  /** rider root (feet level) in truck units */
  x0: number; floor: number;
  /** cab: rear / front inner faces (x), inner half-width (z), seat top, seat front, backrest front */
  rear: number; front: number; side: number; seatTop: number; seatFront: number; backFront: number; backTop: number;
  /** steering wheel in truck units: centre, half-width / half-height of the (round or oval) rim, tilt (top toward the
   *  rider), and where the column joins the rim (its lowest point) */
  wheel: { c: V3; rx: number; ry: number; tilt: number; join: V3 };
  /** rider-local hand targets on the rim, elbow poles, feet */
  handL: V3; handR: V3; poleL: V3; poleR: V3; footL: V3; footR: V3;
};

/** Leans the ride poses may use (the fit is checked for all of them). */
export const RIDE_LEAN: [number, number] = [-0.03, 0.08];

// rider-local seated body (Person "chair" lower body; see kit/Person.tsx)
const SEAT_Y = 0.405; // under the thighs / lap
const KNEE_Z = 0.44; // front of the knees / skirt drape
const TOE_Z = 0.56; // front of the feet (foot at z 0.40)
const FOOT_Z = 0.4;
const LAP_TOP = 0.6;
/** column joint radius (rider-local) */
export const HUB = 0.032; // top of lap / hip block over the thighs (pants hip block reaches 0.65 at z ≤ 0.15)

const rotX = (p: V3, a: number, pivotY: number): V3 => {
  const y = p[1] - pivotY, z = p[2];
  return [p[0], pivotY + y * Math.cos(a) - z * Math.sin(a), y * Math.sin(a) + z * Math.cos(a)];
};
/** Distance from p to the rider's torso ellipsoid (approximate, negative inside), at lean a. */
const torsoGap = (p: V3, b: number, a: number) => {
  // into the torso's own frame (undo the lean about the waist), then the ellipsoid test
  const q = rotX(p, -a, BD.waistY), c0: V3 = [0, BD.waistY + BD.torsoC, 0];
  const r: V3 = [BD.torsoR[0] * b, BD.torsoR[1], BD.torsoR[2] * b];
  const u = Math.hypot((q[0] - c0[0]) / r[0], (q[1] - c0[1]) / r[1], (q[2] - c0[2]) / r[2]);
  return (u - 1) * Math.min(r[0], r[1], r[2]);
};
const shoulder = (side: 1 | -1, b: number, a: number): V3 => rotX([side * BD.shX * b, BD.waistY + BD.shY, -0.01], a, BD.waistY);
const segGap = (a: V3, c: V3, b: number, lean: number) => {
  let g = Infinity;
  for (let i = 0; i <= 6; i++) { const k = i / 6; g = Math.min(g, torsoGap([a[0] + (c[0] - a[0]) * k, a[1] + (c[1] - a[1]) * k, a[2] + (c[2] - a[2]) * k], b, lean)); }
  return g;
};

type WheelFit = { yc: number; zc: number; rx: number; ry: number; tilt: number; score: number };
const wheelCache = new Map<string, WheelFit>();
/** Steering wheel (rider-local) that every lean in RIDE_LEAN can hold: hands on the rim's side points within 95 %
 *  reach, rim ≥ 3 cm off the belly (2.5 / 2 cm only when nothing else fits), clear of the lap and under the chin, elbows
 *  and forearms outside the body. Wide bellies get a wider (oval, yoke-like) wheel so the arms pass beside the belly. */
const fitWheel = (b: number, head: number): WheelFit => {
  const key = `${b.toFixed(3)}|${head.toFixed(3)}`;
  const hit = wheelCache.get(key);
  if (hit) return hit;
  const chin = BD.waistY + BD.headC + (head - 1) * BD.headR * 0.9 - BD.headR * head * 0.92;
  const reach = (BD.upper + BD.fore) * 0.95;
  const leans = [RIDE_LEAN[0], 0, (RIDE_LEAN[0] + RIDE_LEAN[1]) / 2, RIDE_LEAN[1]];
  const search = (rimGap: number, hubGap: number): WheelFit | null => {
    let best: WheelFit | null = null;
    for (const tilt of [0.9, 0.6, 0.3, 0])
      for (let rx = 0.13; rx <= 0.4001; rx += 0.03)
        for (const ry of [0.13, 0.11, 0.09]) {
          if (ry > rx + 1e-6) continue;
          for (let yc = 0.78; yc <= 1.0001; yc += 0.02) {
            if (yc + ry * Math.cos(tilt) > chin - 0.03) continue;
            for (let zc = 0.22; zc <= 0.62; zc += 0.01) {
              const rim = (ph: number): V3 => [rx * Math.cos(ph), yc + ry * Math.sin(ph) * Math.cos(tilt), zc - ry * Math.sin(ph) * Math.sin(tilt)];
              let ok = true;
              for (let i = 0; i < 32 && ok; i++) { const p = rim((i / 32) * Math.PI * 2); if (p[1] < LAP_TOP + 0.04 && p[2] < KNEE_Z + 0.04) ok = false; }
              // the column joins the rim at its lowest point and runs forward-down to the dash (≈ z 0.62, y 0.55 lowest)
              const A = rim(-Math.PI / 2);
              const col = [0, 0.25, 0.5, 0.75, 1].map((k): V3 => [0, A[1] + (0.55 - A[1]) * k, A[2] + (0.62 - A[2]) * k]);
              if (col.some((p) => p[1] < LAP_TOP + 0.05 && p[2] < KNEE_Z + 0.05)) ok = false;
              for (const a of leans) {
                if (!ok) break;
                if (col.some((p) => torsoGap(p, b, a) < HUB + hubGap)) ok = false;
                for (let i = 0; i < 32 && ok; i++) if (torsoGap(rim((i / 32) * Math.PI * 2), b, a) < rimGap) ok = false;
                for (const side of [1, -1] as const) {
                  if (!ok) break;
                  const sh = shoulder(side, b, a), h: V3 = [side * rx, yc, zc];
                  const L = Math.hypot(h[0] - sh[0], h[1] - sh[1], h[2] - sh[2]);
                  if (L > reach || L < 0.22 || torsoGap(h, b, a) < BD.handR + 0.01) { ok = false; break; }
                  const [el, ha] = ik2(sh, h, BD.upper, BD.fore, [side, -0.5, -0.2]);
                  if (torsoGap(el, b, a) < BD.armR * 0.6 || segGap(el, ha, b, a) < BD.armR + 0.01) ok = false;
                }
              }
              if (!ok) continue;
              const score = Math.abs(yc - 0.86) + 0.6 * zc + 0.6 * (rx - ry) + 0.1 * Math.abs(tilt - 0.9);
              if (!best || score < best.score) best = { yc, zc, rx, ry, tilt, score };
              break; // the nearest zc for this shape and height
            }
          }
        }
    return best;
  };
  const out = search(0.03, 0.025) ?? search(0.025, 0.015) ?? search(0.02, 0.008) ?? { yc: 0.86, zc: 0.36, rx: 0.13, ry: 0.13, tilt: 0.9, score: 99 };
  wheelCache.set(key, out);
  return out;
};
/** True when this build has a wheel fit inside every clearance (false → fallback wheel; the plan warns). */
export const rideOk = (look: PersonLook) => fitWheel(look.build?.belly ?? 1, look.build?.head ?? 1).score < 99;

const rideCache = new Map<string, Ride>();
/** Where this rider sits in the truck and how the truck is built around them. */
export const rideFit = (look: PersonLook): Ride => {
  const S = look.build?.s ?? 1, b = look.build?.belly ?? 1, head = look.build?.head ?? 1;
  const key = `${S}|${b}|${head}`;
  const hit = rideCache.get(key);
  if (hit) return hit;
  // hips are the widest part below the cab rim: lathe radius 0.262·b (seated, the lap block 0.23·b)
  const hipHalf = 0.262 * b * S + 0.03;
  const SIDE = 0.335;
  const k = Math.max(1, hipHalf / SIDE);
  const s = S / k;
  const rear = -0.45;
  const backFront = rear + 0.08;
  const x0 = backFront + (BD.torsoR[2] * b + 0.025) * s;
  const front = x0 + (TOE_Z + 0.03) * s;
  // shoulders above the cab rim (0.86) by ~0.1 → small riders sit on a raised floor; base floor just above the plate
  const floor = Math.max(0.27, 0.96 - (BD.waistY + BD.shY) * s);
  const seatTop = floor + (SEAT_Y - 0.005) * s;
  const seatFront = x0 + 0.3 * s;
  const backTop = seatTop + 0.42 * s;
  const w = fitWheel(b, head);
  const T = (l: V3): V3 => [x0 + s * l[2], floor + s * l[1], -s * l[0]];
  const g: V3 = [w.rx, w.yc, w.zc];
  const out: Ride = {
    k, s, b, x0, floor, rear, front, side: SIDE, seatTop, seatFront, backFront, backTop,
    wheel: { c: T([0, w.yc, w.zc]), rx: w.rx * s, ry: w.ry * s, tilt: w.tilt, join: T([0, w.yc - w.ry * Math.cos(w.tilt), w.zc + w.ry * Math.sin(w.tilt)]) },
    handL: g, handR: [-g[0], g[1], g[2]], poleL: [1, -0.5, -0.2], poleR: [-1, -0.5, -0.2],
    footL: [0.11, 0, FOOT_Z], footR: [-0.11, 0, FOOT_Z],
  };
  rideCache.set(key, out);
  return out;
};
/** World position of the rider's root for a truck at p (yaw 0). */
export const riderPos = (p: V3, R: Ride): V3 => [p[0] + R.k * R.x0, p[1] + R.k * R.floor, p[2]];
/** Truck-local point → world (truck at p, yaw 0). */
export const truckWorld = (p: V3, R: Ride, l: V3): V3 => [p[0] + R.k * l[0], p[1] + R.k * l[1], p[2] + R.k * l[2]];
