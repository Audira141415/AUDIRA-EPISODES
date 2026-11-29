// NEKAT tool props — the escalation ladder. Each tool is posed from a few numbers (acts.ts computes them) so the hero's
// hands sit exactly on its grips: broom, hose + reel + water arc, bucket, vacuum, mini fire truck, giant fan, net,
// bait bowl, megaphone / party horn + sound rings, umbrella, toy drone + remote, box trap, chair, white flag.
import React, { useEffect, useLayoutEffect, useMemo, useRef } from "react";
import {
  CatmullRomCurve3, CylinderGeometry, InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector3,
} from "three";
import { clay } from "./clay.ts";
import { B, Ball, Cyl } from "../sets/parts.tsx";
import { add, cross, mul, norm, type V3 } from "../math.ts";
import { rb } from "./Person.tsx";
import { TRUCK } from "../acts.ts";
import { HUB, type Ride } from "../ride.ts";
import { Solid } from "../../../core/qa/scene-qa.tsx";
/** QA tag for the working end of a held tool (handles inside the fist are not measured). */
const Head: React.FC<{ children: React.ReactNode; touch?: string[] }> = ({ children, touch = ["hero", "crowd"] }) => <Solid id="tool" kind="prop" touch={touch}>{children}</Solid>;

const cyl = new CylinderGeometry(1, 1, 1, 16, 1);
const UP = new Vector3(0, 1, 0);

/** Orientation whose +y = dir and +x ≈ side. */
export const basis = (dir: V3, side: V3 = [1, 0, 0]): Quaternion => {
  const y = new Vector3(...dir).normalize();
  let x = new Vector3(...side);
  x.sub(y.clone().multiplyScalar(x.dot(y)));
  if (x.lengthSq() < 1e-6) x = new Vector3(0, 0, 1).cross(y);
  x.normalize();
  const z = new Vector3().crossVectors(x, y).normalize();
  return new Quaternion().setFromRotationMatrix(new Matrix4().makeBasis(x, y, z));
};
const Rod: React.FC<{ a: V3; b: V3; r: number; c: string }> = ({ a, b, r, c }) => {
  const va = new Vector3(...a), vb = new Vector3(...b);
  const d = vb.clone().sub(va);
  return <mesh geometry={cyl} material={clay(c)} position={va.clone().add(vb).multiplyScalar(0.5)} quaternion={new Quaternion().setFromUnitVectors(UP, d.clone().normalize())} scale={[r, d.length(), r]} castShadow receiveShadow />;
};

// ------------------------------------------------------------------ broom
export const BROOM_LEN = 1.05;
/** Grips (hand centres) on a broom held at its top end: right hand near the top, left hand lower. */
export const broomGrips = (top: V3, dir: V3): { r: V3; l: V3 } => ({ r: add(top, mul(norm(dir), 0.1)), l: add(top, mul(norm(dir), 0.36)) });
export const Broom: React.FC<{ top: V3; dir: V3; side?: V3; handle?: string; block?: string; fibre?: string }> = ({ top, dir, side = [1, 0, 0], handle = "#5fae7e", block = "#e2574c", fibre = "#3a2f28" }) => {
  const d = norm(dir);
  const head = add(top, mul(d, BROOM_LEN));
  const q = basis(d, side);
  return (
    <>
      <Rod a={top} b={head} r={0.018} c={handle} />
      <Head><group position={head} quaternion={q}>
        <B p={[0, 0.03, 0]} s={[0.34, 0.07, 0.06]} c={block} r={0.02} />
        <B p={[0, 0.17, 0]} s={[0.36, 0.22, 0.045]} c={fibre} r={0.015} />
        <B p={[0, 0.27, 0]} s={[0.4, 0.06, 0.04]} c={fibre} r={0.015} />
      </group></Head>
    </>
  );
};

// ------------------------------------------------------------------ hose
export const Tap: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 0, 0.06]} r={0.025} h={0.12} c="#c9c6bd" rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[0, 0.05, 0.1]} r={0.012} h={0.08} c="#c9c6bd" />
    <B p={[0, 0.09, 0.1]} s={[0.08, 0.02, 0.02]} c="#e2574c" r={0.008} />
  </group>
);
/** Garden hose through points (tap → ground → hand); rebuilt when the points move. */
export const Hose: React.FC<{ pts: V3[]; color?: string; r?: number }> = ({ pts, color = "#58b368", r = 0.022 }) => {
  const key = pts.map((p) => p.map((x) => x.toFixed(3)).join(",")).join("|");
  const g = useMemo(() => new TubeGeometry(new CatmullRomCurve3(pts.map((p) => new Vector3(...p))), Math.max(24, pts.length * 12), r, 8, false), [key, r]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={clay(color)} castShadow receiveShadow />;
};
export const Nozzle: React.FC<{ p: V3; dir: V3 }> = ({ p, dir }) => (
  <group position={p} quaternion={basis(dir)}>
    <Cyl p={[0, 0.05, 0]} r={0.03} h={0.14} c="#f2c14e" />
    <Cyl p={[0, 0.14, 0]} r={0.022} h={0.06} c="#e2574c" />
  </group>
);

// ------------------------------------------------------------------ water arc (instanced droplets, flat light blue)
const dropGeo = new SphereGeometry(1, 12, 8);
const dropMat = new MeshStandardMaterial({ color: "#86cdf2", roughness: 0.35 });
const M4 = new Matrix4(), Qd = new Quaternion(), Sd = new Vector3(), Td = new Vector3();
/** Ballistic jet from `from` with velocity `vel` (m/s); `on` 0..1 ramps the jet in/out (shrinks, never pops). */
export const WaterArc: React.FC<{ from: V3; vel: V3; t: number; on: number; n?: number; r?: number; floor?: number; seed?: number }> = ({ from, vel, t, on, n = 46, r = 0.022, floor = 0, seed = 0 }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const g = -9.8;
    // flight time to the floor
    const a = 0.5 * g, b = vel[1], c = from[1] - floor;
    const T = (-b - Math.sqrt(Math.max(0, b * b - 4 * a * c))) / (2 * a);
    let k = 0;
    if (on > 0.01) {
      for (let i = 0; i < n; i++) {
        const u = ((i / n + t * 2.2 + seed * 0.37) % 1 + 1) % 1;
        const s = u * T;
        const p: V3 = [from[0] + vel[0] * s, from[1] + vel[1] * s + 0.5 * g * s * s, from[2] + vel[2] * s];
        const v = new Vector3(vel[0], vel[1] + g * s, vel[2]).normalize();
        Qd.setFromUnitVectors(UP, v);
        const sz = r * on * (0.7 + 0.6 * ((i * 7) % 5) / 4) * (u > 0.94 ? (1 - u) / 0.06 : 1) * (0.8 + 0.5 * u);
        // a little spread so it reads as spray, not a rope
        const sp = 0.06 * u;
        const jx = Math.sin(i * 12.9898) * sp, jy = Math.sin(i * 78.233) * sp, jz = Math.sin(i * 37.719) * sp;
        M4.compose(Td.set(p[0] + jx, p[1] + jy, p[2] + jz), Qd, Sd.set(sz, sz * 1.8, sz));
        m.setMatrixAt(k++, M4);
      }
    }
    m.count = k;
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[dropGeo, dropMat, n]} frustumCulled={false} castShadow={false} />;
};
// ------------------------------------------------------------------ vacuum cleaner
/** Canister vacuum. `swell` 0..1 puffs the canister up, `lid` 0..1 flips the lid open. Wand from handle along dir. */
export const VACUUM_WAND = 0.95;
export const vacuumGrips = (handle: V3, dir: V3): { r: V3; l: V3 } => ({ r: handle, l: add(handle, mul(norm(dir), 0.22)) });
export const Vacuum: React.FC<{ can: V3; yaw: number; handle: V3; dir: V3; swell?: number; lid?: number; body?: string }> = ({ can, yaw, handle, dir, swell = 0, lid = 0, body = "#f2c14e" }) => {
  const d = norm(dir);
  const tip = add(handle, mul(d, VACUUM_WAND));
  const sw = 1 + swell * 0.28;
  // hose from the canister front to the handle
  const front: V3 = [can[0] + Math.sin(yaw) * 0.3, can[1] + 0.28, can[2] + Math.cos(yaw) * 0.3];
  const mid: V3 = [(front[0] + handle[0]) / 2, Math.min(front[1], handle[1]) - 0.25, (front[2] + handle[2]) / 2];
  const side = norm(cross(d, [0, 1, 0]));
  return (
    <>
      <Head><group position={can} rotation={[0, yaw, 0]}>
        <group scale={[sw, 1 + swell * 0.18, sw]}>
          <B p={[0, 0.27, 0]} s={[0.4, 0.34, 0.58]} c={body} r={0.12} />
          <B p={[0, 0.27, 0.3]} s={[0.24, 0.16, 0.06]} c="#3b3f46" r={0.03} />
        </group>
        {/* lid hinged at the back edge */}
        <group position={[0, 0.44 + swell * 0.06, -0.24 * sw]} rotation={[-lid * 1.9, 0, 0]}>
          <B p={[0, 0.03, 0.24 * sw]} s={[0.34 * sw, 0.06, 0.46 * sw]} c="#3b3f46" r={0.03} />
          <B p={[0, 0.08, 0.3 * sw]} s={[0.14, 0.04, 0.05]} c="#e2574c" r={0.015} />
        </group>
        {[-0.2, 0.2].map((x) => (
          <Cyl key={x} p={[x * sw, 0.08, -0.15]} r={0.08} h={0.05} c="#2d2a2a" rot={[0, 0, Math.PI / 2]} />
        ))}
        <Ball p={[0, 0.03, 0.2]} s={[0.04, 0.03, 0.04]} c="#2d2a2a" />
      </group></Head>
      <Hose pts={[front, mid, handle]} color="#7b8089" r={0.03} />
      <Rod a={handle} b={tip} r={0.022} c="#c4c8ce" />
      <B p={handle} s={[0.06, 0.06, 0.06]} c="#3b3f46" r={0.02} />
      {/* floor/air nozzle: a wide mouth facing along the wand */}
      <Head><group position={tip} quaternion={basis(d, side)}>
        <B p={[0, 0.06, 0]} s={[0.3, 0.12, 0.09]} c="#3b3f46" r={0.03} />
      </group></Head>
    </>
  );
};

// ------------------------------------------------------------------ mini fire truck (ride-on toy scale, no badges)
// The cab is built around its rider (ride.ts): seat, backrest, foot well, cab length, steering wheel and, for a wide
// rider, the whole toy scale (k) — so any build sits in it without passing through anything.
const tireGeo = new TorusGeometry(0.17, 0.085, 12, 28);
const ovalCache = new Map<string, TubeGeometry>();
/** Steering rim in the truck's YZ plane: half-width rz (across), half-height ry, tube radius tr. */
const ovalRim = (rz: number, ry: number, tr: number) => {
  const k = `${rz.toFixed(3)}|${ry.toFixed(3)}|${tr.toFixed(3)}`;
  let g = ovalCache.get(k);
  if (!g) {
    const pts = Array.from({ length: 48 }, (_, i) => { const a = (i / 48) * Math.PI * 2; return new Vector3(0, ry * Math.sin(a), rz * Math.cos(a)); });
    g = new TubeGeometry(new CatmullRomCurve3(pts, true), 96, tr, 8, true);
    ovalCache.set(k, g);
  }
  return g;
};
/** Box from its extents. */
const Bx: React.FC<{ x: [number, number]; y: [number, number]; z: [number, number]; c: string; r?: number }> = ({ x, y, z, c, r = 0.03 }) => (
  <B p={[(x[0] + x[1]) / 2, (y[0] + y[1]) / 2, (z[0] + z[1]) / 2]} s={[x[1] - x[0], y[1] - y[0], z[1] - z[0]]} c={c} r={r} />
);
export const FireTruck: React.FC<{ p: V3; yaw: number; spin: number; aim?: number; cyaw?: number; ride: Ride; children?: React.ReactNode }> = ({ p, yaw, spin, aim = 0.25, cyaw = 0, ride: R, children }) => {
  const red = "#e5463d", white = "#fbf7ee", grey = "#9aa0a8", seat = "#3d4048";
  const tire = clay("#2d2a2a", { rough: 0.9 });
  const wheel = (x: number, z: number) => (
    <group position={[x, 0.255, z]} rotation={[0, 0, -spin]}>
      <mesh geometry={tireGeo} material={tire} castShadow receiveShadow />
      <mesh geometry={cyl} material={clay(white)} rotation={[Math.PI / 2, 0, 0]} scale={[0.1, 0.12, 0.1]} castShadow />
      <B p={[0, 0, Math.sign(z) * 0.065]} s={[0.12, 0.03, 0.02]} c={grey} r={0.01} />
    </group>
  );
  const F = R.front, Rr = R.rear, W = R.side;
  const bar = Math.max(1.2, R.backTop + 0.08);
  const dash: V3 = [F + 0.03, 0.82, 0];
  return (
    <group position={p} rotation={[0, yaw, 0]} scale={R.k}>
      {wheel(0.62, 0.42)}
      {wheel(0.62, -0.42)}
      {wheel(-0.6, 0.42)}
      {wheel(-0.6, -0.42)}
      {/* chassis: nose and tail blocks, a cab tub between them (floor plate + full-height side walls) */}
      <Bx x={[F, 0.95]} y={[0.24, 0.6]} z={[-0.43, 0.43]} c={red} r={0.1} />
      <Bx x={[-0.95, Rr]} y={[0.24, 0.6]} z={[-0.43, 0.43]} c={red} r={0.1} />
      <Bx x={[Rr - 0.05, F + 0.05]} y={[0.2, R.floor]} z={[-0.43, 0.43]} c={red} r={0.02} />
      <Bx x={[Rr - 0.1, F + 0.1]} y={[0.22, 0.86]} z={[W, 0.44]} c={red} r={0.04} />
      <Bx x={[Rr - 0.1, F + 0.1]} y={[0.22, 0.86]} z={[-0.44, -W]} c={red} r={0.04} />
      <B p={[0, 0.42, 0.445]} s={[1.5, 0.08, 0.02]} c={white} r={0.01} />
      <B p={[0, 0.42, -0.445]} s={[1.5, 0.08, 0.02]} c={white} r={0.01} />
      {/* dash + rear wall of the tub */}
      <Bx x={[F, F + 0.1]} y={[0.55, 0.86]} z={[-0.43, 0.43]} c={red} r={0.04} />
      <Bx x={[Rr - 0.1, Rr]} y={[0.55, 0.86]} z={[-0.43, 0.43]} c={red} r={0.04} />
      {/* hood */}
      <Bx x={[F + 0.1, 0.93]} y={[0.57, 0.79]} z={[-0.42, 0.42]} c={red} r={0.1} />
      <B p={[0.96, 0.5, 0]} s={[0.06, 0.2, 0.6]} c={grey} r={0.02} />
      <Ball p={[0.95, 0.66, 0.3]} s={[0.03, 0.07, 0.07]} c="#fff6dc" />
      <Ball p={[0.95, 0.66, -0.3]} s={[0.03, 0.07, 0.07]} c="#fff6dc" />
      <B p={[0.98, 0.3, 0]} s={[0.08, 0.1, 0.9]} c={grey} r={0.03} />
      {/* seat (under the rider's thighs) + backrest (behind the back) */}
      <Bx x={[Rr, R.seatFront]} y={[R.floor, R.seatTop]} z={[-W + 0.005, W - 0.005]} c={seat} r={0.03} />
      <Bx x={[Rr, R.backFront]} y={[R.seatTop - 0.02, R.backTop]} z={[-W + 0.03, W - 0.03]} c={seat} r={0.03} />
      {/* roll bar behind the seat with a static light bar */}
      <B p={[Rr - 0.06, (0.84 + bar) / 2, 0.36]} s={[0.05, bar - 0.84, 0.05]} c={grey} r={0.02} />
      <B p={[Rr - 0.06, (0.84 + bar) / 2, -0.36]} s={[0.05, bar - 0.84, 0.05]} c={grey} r={0.02} />
      <B p={[Rr - 0.06, bar, 0]} s={[0.06, 0.06, 0.78]} c={grey} r={0.02} />
      <B p={[Rr - 0.06, bar + 0.07, 0.17]} s={[0.12, 0.09, 0.24]} c="#e23b33" r={0.035} />
      <B p={[Rr - 0.06, bar + 0.07, -0.17]} s={[0.12, 0.09, 0.24]} c="#3f7fd6" r={0.035} />
      {/* steering: column from the dash, rim where the rider's hands are */}
      <Rod a={dash} b={R.wheel.join} r={0.025 * Math.min(1, R.s)} c={grey} />
      <Ball p={R.wheel.join} s={HUB * R.s} c={grey} />
      <group position={R.wheel.c} rotation={[0, 0, R.wheel.tilt]}>
        <mesh geometry={ovalRim(R.wheel.rx, R.wheel.ry, 0.02 * Math.min(1, R.s))} material={clay("#2d2a2a")} castShadow />
      </group>
      {/* rear deck: hose reel + ladder */}
      <B p={[-0.7, 0.72, 0]} s={[0.46, 0.26, 0.84]} c={red} r={0.08} />
      <Cyl p={[-0.7, 0.98, 0]} r={0.16} h={0.5} c={white} rot={[Math.PI / 2, 0, 0]} />
      {[0.25, -0.25].map((z) => (
        <B key={z} p={[-0.78, 1.18, z]} s={[0.5, 0.04, 0.04]} c={grey} r={0.015} />
      ))}
      {[-0.98, -0.85, -0.72, -0.59].map((x) => (
        <B key={x} p={[x, 1.18, 0]} s={[0.03, 0.03, 0.5]} c={grey} r={0.01} />
      ))}
      <B p={[-0.8, 1.06, 0.25]} s={[0.04, 0.2, 0.04]} c={grey} r={0.01} />
      <B p={[-0.8, 1.06, -0.25]} s={[0.04, 0.2, 0.04]} c={grey} r={0.01} />
      {/* water cannon on the hood */}
      <group position={TRUCK.cannon}>
        <Cyl p={[0, -0.12, 0]} r={0.07} h={0.12} c={grey} />
        <group rotation={[0, cyaw, aim]}>
          <Cyl p={[0.12, 0, 0]} r={0.035} h={0.3} c={white} rot={[0, 0, -Math.PI / 2]} />
          <Cyl p={[0.28, 0, 0]} r={0.045} h={0.06} c="#e2574c" rot={[0, 0, -Math.PI / 2]} />
        </group>
      </group>
      {children}
    </group>
  );
};

// ------------------------------------------------------------------ new tools
/** Hose reel on a little stand (the hose starts here). */
export const Reel: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <B p={[0, 0.06, 0]} s={[0.36, 0.12, 0.3]} c="#3f8f6a" r={0.03} />
    <Cyl p={[0, 0.24, 0]} r={0.16} h={0.12} c="#58b368" rot={[Math.PI / 2, 0, 0]} />
    <Cyl p={[0, 0.24, 0]} r={0.05} h={0.2} c="#e2574c" rot={[Math.PI / 2, 0, 0]} />
  </group>
);
/** Water bucket; `tilt` pitches it forward (pour). */
export const Bucket: React.FC<{ p: V3; tilt: number }> = ({ p, tilt }) => (
  <group position={p} rotation={[tilt, 0, 0]}>
    <Head touch={["hero"]}><mesh geometry={bucketGeo} material={clay("#3f86c9")} castShadow receiveShadow /></Head>
    <Cyl p={[0, 0.11, 0]} r={0.12} h={0.01} c="#86cdf2" />
    <mesh geometry={handleGeo} material={clay("#c9c6bd", { bump: 0 })} position={[0, 0.13, 0]} rotation={[0, Math.PI / 2, 0]} castShadow />
  </group>
);
const bucketGeo = new CylinderGeometry(0.14, 0.11, 0.26, 20, 1);
const handleGeo = new TorusGeometry(0.135, 0.008, 6, 20, Math.PI);
/** Giant standing fan: base, pole, motor, 3 blades behind a ring guard; spin = blade angle (slow, readable). */
export const Fan: React.FC<{ p: V3; yaw: number; spin: number }> = ({ p, yaw, spin }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <Cyl p={[0, 0.04, 0]} r={0.34} h={0.08} c="#3b3f46" />
    <Cyl p={[0, 0.62, 0]} r={0.045} h={1.12} c="#c4c8ce" />
    <B p={[0, 1.22, -0.1]} s={[0.22, 0.22, 0.3]} c="#e8e4dc" r={0.09} />
    <group position={[0, 1.22, 0.12]}>
      <mesh geometry={guardGeo} material={clay("#9fd3e6", { bump: 0 })} castShadow />
      <mesh geometry={guardGeo} material={clay("#9fd3e6", { bump: 0 })} position={[0, 0, 0.12]} castShadow />
      <Ball p={[0, 0, 0.06]} s={[0.08, 0.08, 0.06]} c="#e2574c" />
      <group rotation={[0, 0, spin]} position={[0, 0, 0.06]}>
        {[0, 1, 2].map((k) => (
          <mesh key={k} geometry={rb(0.2, 0.5, 0.02, 0.09)} material={clay("#6aa6d8")} position={[Math.sin((k * Math.PI * 2) / 3) * 0.27, Math.cos((k * Math.PI * 2) / 3) * 0.27, 0]} rotation={[0.35, 0, -(k * Math.PI * 2) / 3]} castShadow />
        ))}
      </group>
    </group>
  </group>
);
const guardGeo = new TorusGeometry(0.58, 0.022, 8, 40);
/** Butterfly net: pole from the grip along dir, hoop at 1.6 m, cloth bag (bag 0…1 = fullness). */
export const Net: React.FC<{ grip: V3; dir: V3; bag: number }> = ({ grip, dir, bag }) => {
  const d = norm(dir);
  const hoop = add(grip, mul(d, 1.6));
  const q = basis(d);
  return (
    <>
      <Rod a={add(grip, mul(d, -0.12))} b={hoop} r={0.02} c="#d8a45a" />
      <group position={hoop} quaternion={q}>
        <Head><mesh geometry={hoopGeo} material={clay("#3b3f46", { bump: 0 })} rotation={[Math.PI / 2, 0, 0]} position={[0, 0.3, 0]} castShadow />
        <mesh geometry={bagGeo} material={clay("#f4f1e8", { rough: 0.95, double: true })} position={[0, 0.3, 0]} scale={[1 + bag * 0.35, 1 + bag * 0.25, 1 + bag * 0.35]} castShadow receiveShadow /></Head>
      </group>
    </>
  );
};
const hoopGeo = new TorusGeometry(0.3, 0.018, 8, 32);
const bagGeo = new SphereGeometry(0.3, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2);
/** Bait bowl with fish. */
export const Bowl: React.FC<{ p: V3 }> = ({ p }) => (
  <group position={p}>
    <mesh geometry={bowlGeo} material={clay("#e2574c")} position={[0, 0.05, 0]} castShadow receiveShadow />
    <Cyl p={[0, 0.08, 0]} r={0.12} h={0.02} c="#f2e3c4" />
    {[[-0.05, 0.03, 0.4], [0.05, -0.04, -0.6], [0.0, 0.05, 1.6]].map(([x, z, a], i) => (
      <Ball key={i} p={[x, 0.11, z]} s={[0.08, 0.025, 0.03]} c={i % 2 ? "#a7b4bf" : "#c9d1d8"} />
    ))}
  </group>
);
const bowlGeo = new CylinderGeometry(0.15, 0.1, 0.09, 22, 1);
/** Megaphone (or a striped paper party horn) held at p, pointing along dir. */
export const Toa: React.FC<{ p: V3; dir: V3; horn?: boolean }> = ({ p, dir, horn }) => (
  <group position={p} quaternion={basis(norm(dir), [1, 0, 0])}>
    {horn ? (
      <>
        <Head touch={["hero"]}><mesh geometry={hornGeo} material={clay("#f6d36b")} position={[0, 0.3, 0]} castShadow /></Head>
        <mesh geometry={hornGeo} material={clay("#e2574c")} position={[0, 0.3, 0]} scale={[1.01, 0.34, 1.01]} castShadow />
      </>
    ) : (
      <>
        <Head touch={["hero"]}><mesh geometry={toaGeo} material={clay("#f2f2ee")} position={[0, 0.27, 0]} castShadow /></Head>
        <Cyl p={[0, 0.43, 0]} r={0.135} h={0.03} c="#e2574c" />
        <Cyl p={[0, 0.08, 0]} r={0.03} h={0.1} c="#3b3f46" />
      </>
    )}
  </group>
);
const toaGeo = new CylinderGeometry(0.13, 0.05, 0.3, 22, 1, true);
const hornGeo = new CylinderGeometry(0.09, 0.02, 0.4, 18, 1);
/** Umbrella: grip at the handle, shaft along dir, canopy open 0…1 (8 panels, two colours). */
export const Umbrella: React.FC<{ grip: V3; dir: V3; open: number }> = ({ grip, dir, open }) => {
  const d = norm(dir);
  const tip = add(grip, mul(d, 0.95));
  const r = 0.12 + 0.5 * open, h = 0.62 - 0.36 * open;
  return (
    <>
      <Rod a={add(grip, mul(d, -0.06))} b={tip} r={0.014} c="#5a4a3f" />
      <Head><group position={add(grip, mul(d, 0.95 - h))} quaternion={basis(d)}>
        {Array.from({ length: 8 }, (_, k) => (
          <mesh key={k} geometry={panelGeo} material={clay(k % 2 ? "#f6f1e6" : "#e2574c", { double: true })} rotation={[0, (k * Math.PI) / 4, 0]} scale={[r, h, r]} castShadow receiveShadow />
        ))}
      </group></Head>
    </>
  );
};
const panelGeo = new CylinderGeometry(0, 1, 1, 2, 1, true, 0, Math.PI / 4);
panelGeo.translate(0, 0.5, 0);
panelGeo.rotateX(Math.PI);
panelGeo.translate(0, 1, 0);
/** Toy quadcopter: body, 4 arms, rotor discs (still discs: no blade strobe). */
export const Drone: React.FC<{ p: V3; yaw: number; tilt: number }> = ({ p, yaw, tilt }) => (
  <group position={p} rotation={[tilt, yaw, 0]}>
    <B p={[0, 0, 0]} s={[0.2, 0.08, 0.2]} c="#f2c14e" r={0.035} />
    <Ball p={[0, -0.02, 0.1]} s={0.025} c="#3b3f46" />
    {[[1, 1], [1, -1], [-1, 1], [-1, -1]].map(([x, z], i) => (
      <group key={i}>
        <B p={[x * 0.12, 0.01, z * 0.12]} s={[0.2, 0.025, 0.03]} c="#3b3f46" r={0.01} rot={[0, (x * z * Math.PI) / 4, 0]} />
        <Cyl p={[x * 0.19, 0.04, z * 0.19]} r={0.1} h={0.008} c="#cfd8df" />
        <Cyl p={[x * 0.19, 0.03, z * 0.19]} r={0.018} h={0.04} c="#3b3f46" />
      </group>
    ))}
  </group>
);
export const Remote: React.FC<{ p: V3; yaw: number }> = ({ p, yaw }) => (
  <group position={p} rotation={[-0.5, yaw, 0]}>
    <B p={[0, 0, 0]} s={[0.24, 0.04, 0.12]} c="#3b3f46" r={0.02} />
    <Cyl p={[0.06, 0.04, 0]} r={0.008} h={0.05} c="#e2574c" />
    <Cyl p={[-0.06, 0.04, 0]} r={0.008} h={0.05} c="#e2574c" />
  </group>
);
/** Cardboard box trap (open bottom), p = bottom centre; tilt > 0 lifts the near edge (it tips about the far edge). */
export const BoxTrap: React.FC<{ p: V3; yaw: number; tilt: number }> = ({ p, yaw, tilt }) => (
  <Head><group position={p} rotation={[0, yaw, 0]}>
    <group rotation={[tilt, 0, 0]} position={[0, 0, 0.45]}>
      <group position={[0, 0, -0.45]}>
        <B p={[0, 0.6, 0]} s={[0.92, 0.04, 0.92]} c="#c89a5e" r={0.015} />
        <B p={[0.44, 0.31, 0]} s={[0.04, 0.6, 0.92]} c="#c08f55" r={0.015} />
        <B p={[-0.44, 0.31, 0]} s={[0.04, 0.6, 0.92]} c="#c08f55" r={0.015} />
        <B p={[0, 0.31, 0.44]} s={[0.92, 0.6, 0.04]} c="#c89a5e" r={0.015} />
        <B p={[0, 0.31, -0.44]} s={[0.92, 0.6, 0.04]} c="#c89a5e" r={0.015} />
        <B p={[0, 0.62, 0]} s={[0.94, 0.012, 0.16]} c="#e9d9a8" r={0.004} shadow={false} />
      </group>
    </group>
  </group></Head>
);
/** White surrender flag on a stick held at the grip. */
export const Flag: React.FC<{ grip: V3; wave: number }> = ({ grip, wave }) => (
  <group position={grip}>
    <Cyl p={[0, 0.5, 0]} r={0.016} h={1.25} c="#a8774a" />
    <group position={[0, 1.08, 0]} rotation={[0, wave, 0]}>
      <Head touch={["hero"]}><B p={[0.3, -0.16, 0]} s={[0.6, 0.4, 0.016]} c="#fbfaf6" r={0.006} /></Head>
    </group>
  </group>
);

/** Prop stick under the near edge of the box trap, with a string to the hero's hand (lean 0 = upright, falls over). */
export const Stick: React.FC<{ p: V3; lean: number; hand: V3 }> = ({ p, lean, hand }) => {
  const top: V3 = [p[0], p[1] + 0.5 * Math.cos(lean), p[2] - 0.5 * Math.sin(lean)];
  const mid: V3 = [(p[0] + hand[0]) / 2, Math.min(p[1], hand[1]) + 0.02, (p[2] + hand[2]) / 2];
  return (
    <>
      <Rod a={p} b={top} r={0.016} c="#a8774a" />
      <Hose pts={[add(p, [0, 0.03, 0]), mid, hand]} color="#e9e2d0" r={0.005} />
    </>
  );
};
