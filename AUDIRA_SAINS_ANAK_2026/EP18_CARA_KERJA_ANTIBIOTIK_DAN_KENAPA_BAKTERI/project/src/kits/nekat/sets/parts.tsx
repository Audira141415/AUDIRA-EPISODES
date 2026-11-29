// NEKAT set pieces (toy-diorama clay): rounded boxes, row houses (genteng or dak roofs, teras columns, teralis windows,
// plint, toren), low painted fences with pillars, an iron gate, a generic matic scooter (no badges), a plastic chair,
// potted plants, jemuran, a power pole with sagging cables, round trees, clay clouds — plus the farm and school pieces
// (bamboo fence, kandang, hay bale, saung, rice terraces, banana tree, school block, flag pole, bench, planter, hills).
// Every set (gang, kebun, sekolah) is built from these.
import React, { useMemo } from "react";
import {
  CatmullRomCurve3, CylinderGeometry, Euler, ExtrudeGeometry, Shape, SphereGeometry, TorusGeometry, TubeGeometry, Vector3,
  type Material,
} from "three";
import { clay, genteng, stripes } from "../kit/clay.ts";
import { rb } from "../kit/Person.tsx";
import type { V3 } from "../math.ts";

const cyl = new CylinderGeometry(1, 1, 1, 20, 1);
const cylLo = new CylinderGeometry(1, 1, 1, 10, 1);
const sph = new SphereGeometry(1, 20, 14);
const tireGeo = new TorusGeometry(0.17, 0.075, 12, 28);
const potGeo = new CylinderGeometry(0.17, 0.12, 0.28, 18);
const poleGeo = new CylinderGeometry(0.1, 0.15, 7, 14);

/** Rounded clay box. */
export const B: React.FC<{ p: V3; s: V3; c?: string; m?: Material; r?: number; rot?: V3; shadow?: boolean }> = ({ p, s, c = "#fff", m, r = 0.03, rot, shadow = true }) => (
  <mesh geometry={rb(s[0], s[1], s[2], r)} material={m ?? clay(c)} position={p} rotation={rot ? new Euler(rot[0], rot[1], rot[2], "YXZ") : undefined} castShadow={shadow} receiveShadow />
);
export const Cyl: React.FC<{ p: V3; r: number; h: number; c?: string; m?: Material; rot?: V3; lo?: boolean; r2?: number }> = ({ p, r, h, c = "#fff", m, rot, lo }) => (
  <mesh geometry={lo ? cylLo : cyl} material={m ?? clay(c)} position={p} rotation={rot} scale={[r, h, r]} castShadow receiveShadow />
);
export const Ball: React.FC<{ p: V3; s: V3 | number; c?: string; m?: Material }> = ({ p, s, c = "#fff", m }) => (
  <mesh geometry={sph} material={m ?? clay(c)} position={p} scale={s} castShadow receiveShadow />
);

// ------------------------------------------------------------------ houses
export type HouseSpec = {
  /** centre x of the lot, facade line z (world), +1 faces +z (south row), −1 faces −z (north row) */
  x: number; z: number; face: 1 | -1;
  w: number; h: number; d: number;
  wall: string; plint: string; trim: string;
  roof: { kind: "gable"; color: string; line: string; rise: number; front: number } | { kind: "flat"; color: string };
  door: { x: number; color: string };
  windows: { x: number; w: number; curtain: string }[];
  columns?: string;
  toren?: string | null;
  /** explicit yaw (street-end houses); overrides face */
  rot?: number;
};

const prism = (w: number, depth: number, rise: number) => {
  // triangle (gable end) in the z–y plane, extruded along x
  const s = new Shape();
  s.moveTo(-depth / 2, 0);
  s.lineTo(depth / 2, 0);
  s.lineTo(0, rise);
  s.closePath();
  const g = new ExtrudeGeometry(s, { depth: w, bevelEnabled: false });
  g.rotateY(Math.PI / 2);
  return g;
};
const prismCache = new Map<string, ExtrudeGeometry>();
const gable = (w: number, d: number, rise: number) => {
  const k = `${w}|${d}|${rise}`;
  let g = prismCache.get(k);
  if (!g) {
    g = prism(w, d, rise);
    prismCache.set(k, g);
  }
  return g;
};

export const House: React.FC<{ s: HouseSpec }> = ({ s }) => {
  const { w, h, d } = s;
  const wallM = clay(s.wall);
  const roof = s.roof;
  let roofEls: React.ReactNode = null;
  let eaveY = h;
  if (roof.kind === "gable") {
    const slope = roof.rise / (d / 2);
    const ang = Math.atan(slope);
    const front = roof.front, back = 0.5;
    const ridgeZ = -d / 2, ridgeY = h + roof.rise;
    const Lf = (d / 2 + front) / Math.cos(ang), Lb = (d / 2 + back) / Math.cos(ang);
    eaveY = ridgeY - slope * (d / 2 + front);
    const tex = genteng(roof.color, roof.line, [Math.round(w * 1.4), Math.round(Lf * 1.6)]);
    const rm = clay("#ffffff", { map: tex, rough: 0.85 });
    const t = 0.12;
    const fz = ridgeZ + (Lf / 2) * Math.cos(ang), fy = ridgeY - (Lf / 2) * Math.sin(ang);
    const bz = ridgeZ - (Lb / 2) * Math.cos(ang), by = ridgeY - (Lb / 2) * Math.sin(ang);
    roofEls = (
      <>
        <mesh geometry={rb(w + 0.6, t, Lf, 0.04)} material={rm} position={[0, fy + t / 2 / Math.cos(ang), fz]} rotation={[ang, 0, 0]} castShadow receiveShadow />
        <mesh geometry={rb(w + 0.6, t, Lb, 0.04)} material={rm} position={[0, by + t / 2 / Math.cos(ang), bz]} rotation={[-ang, 0, 0]} castShadow receiveShadow />
        <B p={[0, ridgeY + 0.1, ridgeZ]} s={[w + 0.7, 0.16, 0.26]} c={roof.line} r={0.06} />
        {/* gable ends */}
        <mesh geometry={gable(w, d, roof.rise)} material={wallM} position={[-w / 2, h, ridgeZ]} castShadow receiveShadow />
        {/* fascia board along the front eave */}
        <B p={[0, eaveY - 0.02, front - 0.02]} s={[w + 0.6, 0.16, 0.06]} c={s.trim} r={0.02} />
      </>
    );
  } else {
    roofEls = (
      <>
        <B p={[0, h + 0.1, -d / 2 + 0.3]} s={[w + 0.3, 0.2, d + 0.9]} c={roof.color} r={0.04} />
        <B p={[0, h + 0.38, 0.62]} s={[w + 0.3, 0.36, 0.14]} c={roof.color} r={0.04} />
      </>
    );
  }
  const porchDepth = roof.kind === "gable" ? roof.front : 0;
  return (
    <group position={[s.x, 0, s.z]} rotation={[0, s.rot ?? (s.face === 1 ? 0 : Math.PI), 0]}>
      {/* walls */}
      <B p={[0, h / 2, -d / 2]} s={[w, h, d]} m={wallM} r={0.04} />
      <B p={[0, 0.3, 0.012]} s={[w + 0.02, 0.6, 0.04]} c={s.plint} r={0.015} />
      {/* teras floor + columns */}
      {porchDepth > 0.4 ? (
        <>
          <B p={[0, 0.08, porchDepth / 2 - 0.05]} s={[w, 0.16, porchDepth - 0.1]} c="#efe4d2" r={0.03} />
          {s.columns ? (
            <>
              <B p={[-w / 2 + 0.45, eaveY / 2, porchDepth - 0.3]} s={[0.24, eaveY, 0.24]} c={s.columns} r={0.04} />
              <B p={[w / 2 - 0.45, eaveY / 2, porchDepth - 0.3]} s={[0.24, eaveY, 0.24]} c={s.columns} r={0.04} />
            </>
          ) : null}
        </>
      ) : null}
      {/* door */}
      <B p={[s.door.x, 1.02, 0.03]} s={[1.0, 2.04, 0.08]} c={s.trim} r={0.02} />
      <B p={[s.door.x, 1.0, 0.07]} s={[0.84, 1.92, 0.06]} c={s.door.color} r={0.02} />
      <B p={[s.door.x, 1.25, 0.1]} s={[0.6, 0.62, 0.04]} c={s.door.color} r={0.015} />
      <Ball p={[s.door.x + 0.3, 1.0, 0.12]} s={0.035} c="#e8d9a8" />
      {/* windows: frame, glass, curtain, teralis */}
      {s.windows.map((wn, i) => (
        <group key={i} position={[wn.x, 1.5, 0]}>
          <B p={[0, 0, 0.03]} s={[wn.w + 0.16, 1.26, 0.07]} c={s.trim} r={0.02} />
          <B p={[0, 0, 0.05]} s={[wn.w, 1.1, 0.04]} c="#9cc7d4" r={0.01} />
          <B p={[-wn.w / 2 + wn.w * 0.17, 0, 0.075]} s={[wn.w * 0.3, 1.04, 0.03]} c={wn.curtain} r={0.01} />
          <B p={[wn.w / 2 - wn.w * 0.17, 0, 0.075]} s={[wn.w * 0.3, 1.04, 0.03]} c={wn.curtain} r={0.01} />
          <B p={[0, -0.68, 0.1]} s={[wn.w + 0.3, 0.07, 0.16]} c={s.trim} r={0.02} />
          {Array.from({ length: Math.round(wn.w / 0.22) + 1 }, (_, k) => {
            const n = Math.round(wn.w / 0.22);
            return <B key={k} p={[-wn.w / 2 + (k * wn.w) / n, 0, 0.13]} s={[0.025, 1.1, 0.025]} c="#ffffff" r={0.01} shadow={false} />;
          })}
          <B p={[0, 0.2, 0.13]} s={[wn.w, 0.025, 0.025]} c="#ffffff" r={0.01} shadow={false} />
          <B p={[0, -0.2, 0.13]} s={[wn.w, 0.025, 0.025]} c="#ffffff" r={0.01} shadow={false} />
          {/* roster vents above */}
          <B p={[0, 0.8, 0.03]} s={[wn.w, 0.16, 0.05]} c={s.plint} r={0.01} />
        </group>
      ))}
      {roofEls}
      {s.toren ? (
        <group position={[w / 2 - 1.0, roof.kind === "flat" ? h + 0.2 : h + 0.9, -d / 2 - 0.6]}>
          <Cyl p={[0, 0.35, 0]} r={0.06} h={0.7} c="#8a8f96" />
          <Cyl p={[0, 1.15, 0]} r={0.48} h={0.95} c={s.toren} />
          <Ball p={[0, 1.65, 0]} s={[0.48, 0.16, 0.48]} c={s.toren} />
        </group>
      ) : null}
    </group>
  );
};

// ------------------------------------------------------------------ fence (low painted wall with pillars), along x at z
export const Fence: React.FC<{ x0: number; x1: number; z: number; gap?: [number, number]; wall: string; cap: string; h?: number }> = ({ x0, x1, z, gap, wall, cap, h = 0.86 }) => {
  const segs: [number, number][] = gap ? [[x0, gap[0]], [gap[1], x1]] : [[x0, x1]];
  const els: React.ReactNode[] = [];
  segs.forEach(([a, b], si) => {
    if (b - a < 0.05) return;
    els.push(<B key={`w${si}`} p={[(a + b) / 2, h / 2, z]} s={[b - a, h, 0.2]} c={wall} r={0.03} />);
    els.push(<B key={`c${si}`} p={[(a + b) / 2, h + 0.04, z]} s={[b - a + 0.04, 0.08, 0.3]} c={cap} r={0.03} />);
    const n = Math.max(1, Math.round((b - a) / 2.4));
    for (let i = 0; i <= n; i++) {
      const x = a + ((b - a) * i) / n;
      els.push(<B key={`p${si}${i}`} p={[x, (h + 0.3) / 2, z]} s={[0.34, h + 0.3, 0.34]} c={wall} r={0.04} />);
      els.push(<B key={`q${si}${i}`} p={[x, h + 0.34, z]} s={[0.42, 0.08, 0.42]} c={cap} r={0.03} />);
    }
  });
  return <>{els}</>;
};

/** Open swing gate (green iron bars), hinged at x, swung into the yard. */
export const Gate: React.FC<{ x: number; z: number; w: number; open: number; color: string; dir?: 1 | -1 }> = ({ x, z, w, open, color, dir = 1 }) => (
  <group position={[x, 0, z - 0.05]} rotation={[0, dir * open, 0]}>
    <B p={[(dir * w) / 2, 0.12, 0]} s={[w, 0.05, 0.05]} c={color} r={0.015} />
    <B p={[(dir * w) / 2, 1.0, 0]} s={[w, 0.05, 0.05]} c={color} r={0.015} />
    {Array.from({ length: Math.round(w / 0.14) + 1 }, (_, i) => (
      <B key={i} p={[dir * (i * 0.14), 0.56, 0]} s={[0.03, 0.92, 0.03]} c={color} r={0.012} />
    ))}
  </group>
);

// ------------------------------------------------------------------ props
/** Generic matic scooter (no badges), facing +x in its local frame, wheels on y = 0. Seat top ≈ 0.78. */
export const Motor: React.FC<{ p: V3; yaw: number; body: string; trim: string }> = ({ p, yaw, body, trim }) => {
  const tire = clay("#2d2a2a", { rough: 0.9 });
  const hub = clay("#b9bcc2", { rough: 0.6 });
  const wheel = (x: number) => (
    <group position={[x, 0.24, 0]}>
      <mesh geometry={tireGeo} material={tire} castShadow receiveShadow />
      <mesh geometry={cyl} material={hub} rotation={[Math.PI / 2, 0, 0]} scale={[0.11, 0.1, 0.11]} castShadow />
    </group>
  );
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      {wheel(0.62)}
      {wheel(-0.6)}
      {/* floorboard */}
      <B p={[0.05, 0.3, 0]} s={[0.62, 0.1, 0.34]} c={trim} r={0.04} />
      {/* rear body */}
      <B p={[-0.45, 0.52, 0]} s={[0.72, 0.36, 0.4]} c={body} r={0.14} />
      {/* seat */}
      <B p={[-0.38, 0.75, 0]} s={[0.66, 0.1, 0.34]} c="#3a302c" r={0.05} />
      {/* front shield + steering column */}
      <B p={[0.5, 0.62, 0]} s={[0.16, 0.72, 0.4]} c={body} r={0.07} rot={[0, 0, -0.2]} />
      <Cyl p={[0.6, 0.98, 0]} r={0.035} h={0.3} c={trim} rot={[0, 0, -0.2]} />
      <B p={[0.64, 1.13, 0]} s={[0.16, 0.12, 0.62]} c={body} r={0.05} />
      <Cyl p={[0.62, 1.13, 0.36]} r={0.03} h={0.12} c="#2d2a2a" rot={[Math.PI / 2, 0, 0]} />
      <Cyl p={[0.62, 1.13, -0.36]} r={0.03} h={0.12} c="#2d2a2a" rot={[Math.PI / 2, 0, 0]} />
      <Ball p={[0.73, 1.12, 0]} s={[0.04, 0.06, 0.09]} c="#f4f1e6" />
      {/* front fender */}
      <B p={[0.64, 0.45, 0]} s={[0.36, 0.08, 0.2]} c={body} r={0.04} rot={[0, 0, -0.25]} />
      {/* side stand */}
      <Cyl p={[0.0, 0.12, 0.2]} r={0.015} h={0.26} c="#555" rot={[0.5, 0, 0]} />
    </group>
  );
};

/** Red monobloc plastic chair facing +z. */
export const Chair: React.FC<{ p: V3; yaw: number; color: string }> = ({ p, yaw, color }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B p={[0, 0.44, 0]} s={[0.46, 0.05, 0.44]} c={color} r={0.02} />
    <B p={[0, 0.72, -0.22]} s={[0.44, 0.5, 0.04]} c={color} r={0.02} rot={[-0.12, 0, 0]} />
    {[[-0.2, -0.18], [0.2, -0.18], [-0.2, 0.18], [0.2, 0.18]].map(([x, z], i) => (
      <Cyl key={i} p={[x, 0.21, z]} r={0.022} h={0.43} c={color} lo />
    ))}
  </group>
);

/** Terracotta pot with a clay plant blob (+ flowers). */
export const Pot: React.FC<{ p: V3; s?: number; leaf?: string; flower?: string | null }> = ({ p, s = 1, leaf = "#6dbb72", flower = "#f39ab0" }) => (
  <group position={p} scale={s}>
    <mesh geometry={potGeo} material={clay("#cf7a52")} position={[0, 0.14, 0]} castShadow receiveShadow />
    <Cyl p={[0, 0.29, 0]} r={0.185} h={0.05} c="#c26c46" />
    <Ball p={[0, 0.43, 0]} s={[0.2, 0.17, 0.2]} c={leaf} />
    <Ball p={[0.1, 0.52, 0.04]} s={[0.12, 0.12, 0.12]} c={leaf} />
    <Ball p={[-0.09, 0.5, -0.05]} s={[0.12, 0.11, 0.12]} c={leaf} />
    {flower ? (
      <>
        <Ball p={[0.06, 0.6, 0.1]} s={0.045} c={flower} />
        <Ball p={[-0.1, 0.57, 0.08]} s={0.04} c={flower} />
        <Ball p={[0.13, 0.5, 0.14]} s={0.04} c={flower} />
      </>
    ) : null}
  </group>
);

/** Jemuran: two posts, a line, hanging clothes (local along x). */
export const Jemuran: React.FC<{ p: V3; len: number; yaw?: number }> = ({ p, len, yaw = 0 }) => {
  const clothes: { x: number; w: number; h: number; m: Material }[] = [
    { x: 0.35, w: 0.5, h: 0.55, m: clay("#f6d36b") },
    { x: 0.95, w: 0.55, h: 0.8, m: clay("#ffffff", { map: stripes("#8a6fb3", "#5c4a85", 5) }) },
    { x: 1.55, w: 0.4, h: 0.5, m: clay("#ffffff", { map: stripes("#f2f2ee", "#e46f6f", 4, true) }) },
    { x: 2.05, w: 0.42, h: 0.6, m: clay("#6fa6d9") },
  ];
  return (
    <group position={p} rotation={[0, yaw, 0]}>
      <Cyl p={[0, 0.9, 0]} r={0.035} h={1.8} c="#8a8f96" />
      <Cyl p={[len, 0.9, 0]} r={0.035} h={1.8} c="#8a8f96" />
      <Cyl p={[len / 2, 1.76, 0]} r={0.01} h={len} c="#555" rot={[0, 0, Math.PI / 2]} />
      {clothes.filter((c) => c.x + c.w / 2 < len).map((c, i) => (
        <mesh key={i} geometry={rb(c.w, c.h, 0.03, 0.012)} material={c.m} position={[c.x, 1.76 - c.h / 2, 0]} castShadow receiveShadow />
      ))}
    </group>
  );
};

/** Concrete power pole with a crossbar; cables sag to the given anchor points. */
export const Pole: React.FC<{ p: V3; anchors: V3[] }> = ({ p, anchors }) => {
  const top: V3 = [p[0], 6.4, p[2]];
  const cables = useMemo(
    () =>
      anchors.map((a) => {
        const mid = new Vector3((top[0] + a[0]) / 2, (top[1] + a[1]) / 2 - 0.45, (top[2] + a[2]) / 2);
        return new TubeGeometry(new CatmullRomCurve3([new Vector3(...top), mid, new Vector3(...a)]), 24, 0.012, 5, false);
      }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [JSON.stringify(anchors), p[0], p[2]],
  );
  return (
    <>
      <mesh geometry={poleGeo} material={clay("#b9b6ae")} position={[p[0], 3.5, p[2]]} castShadow receiveShadow />
      <B p={[p[0], 6.3, p[2]]} s={[0.12, 0.12, 1.4]} c="#8f8c86" r={0.03} />
      {cables.map((g, i) => (
        <mesh key={i} geometry={g} material={clay("#2b2826", { bump: 0 })} />
      ))}
    </>
  );
};

/** Round clay tree. */
export const Tree: React.FC<{ p: V3; s?: number; leaf?: string }> = ({ p, s = 1, leaf = "#79bf6e" }) => (
  <group position={p} scale={s}>
    <Cyl p={[0, 1.2, 0]} r={0.16} h={2.4} c="#9a6b4a" />
    <Ball p={[0, 2.9, 0]} s={[1.3, 1.1, 1.3]} c={leaf} />
    <Ball p={[0.8, 2.5, 0.3]} s={[0.8, 0.7, 0.8]} c={leaf} />
    <Ball p={[-0.75, 2.6, -0.2]} s={[0.85, 0.75, 0.85]} c={leaf} />
    <Ball p={[0.2, 3.6, -0.1]} s={[0.8, 0.7, 0.8]} c={leaf} />
  </group>
);

/** Flat-white clay clouds far away (no fog on them). */
const cloudMat = (() => {
  let m: Material | null = null;
  return () => {
    if (!m) {
      const mm = clay("#ffffff", { rough: 0.95 }).clone();
      mm.fog = false;
      m = mm;
    }
    return m;
  };
})();
export const Cloud: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    {[[0, 0, 0, 2.2], [2.0, -0.4, 0.3, 1.6], [-2.1, -0.5, 0.2, 1.5], [0.9, 0.9, -0.2, 1.4], [-0.9, 0.7, 0.1, 1.3], [3.4, -0.8, 0, 1.0]].map(([x, y, z, r], i) => (
      <mesh key={i} geometry={sph} material={cloudMat()} position={[x, y, z]} scale={[r, r * 0.8, r * 0.7]} />
    ))}
  </group>
);


// ------------------------------------------------------------------ farm pieces (kebun)
/** Bamboo fence along x at z: posts + two horizontal bamboo rails. */
export const BambooFence: React.FC<{ x0: number; x1: number; z: number; color?: string }> = ({ x0, x1, z, color = "#d8c27a" }) => {
  const n = Math.max(1, Math.round((x1 - x0) / 1.5));
  return (
    <>
      {Array.from({ length: n + 1 }, (_, i) => (
        <Cyl key={i} p={[x0 + ((x1 - x0) * i) / n, 0.5, z]} r={0.05} h={1.0} c="#b89a55" />
      ))}
      {[0.42, 0.82].map((y) => (
        <Cyl key={y} p={[(x0 + x1) / 2, y, z]} r={0.035} h={x1 - x0} c={color} rot={[0, 0, Math.PI / 2]} />
      ))}
    </>
  );
};
/** Wooden chicken coop on short stilts: slat walls, a door, a single-slope roof (x0…x1, z0…z1 footprint). */
export const Kandang: React.FC<{ x0: number; x1: number; z0: number; z1: number }> = ({ x0, x1, z0, z1 }) => {
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2, fl = 0.45, hb = 1.35, hf = 1.75;
  const slats = Math.round(w / 0.16);
  return (
    <group>
      {[[x0 + 0.1, z0 + 0.1], [x1 - 0.1, z0 + 0.1], [x0 + 0.1, z1 - 0.1], [x1 - 0.1, z1 - 0.1]].map(([x, z], i) => (
        <B key={i} p={[x, (fl + hf) / 2, z]} s={[0.12, fl + hf, 0.12]} c="#8a5d3b" r={0.02} />
      ))}
      <B p={[cx, fl - 0.04, cz]} s={[w, 0.08, d]} c="#a8774a" r={0.02} />
      <B p={[cx, fl + hb / 2, z0 + 0.04]} s={[w - 0.1, hb, 0.06]} c="#c08a55" r={0.02} />
      <B p={[x0 + 0.04, fl + hb / 2, cz]} s={[0.06, hb, d - 0.1]} c="#c08a55" r={0.02} />
      <B p={[x1 - 0.04, fl + hb / 2, cz]} s={[0.06, hb, d - 0.1]} c="#c08a55" r={0.02} />
      {Array.from({ length: slats }, (_, i) => (
        <B key={i} p={[x0 + 0.08 + (i + 0.5) * ((w - 0.16) / slats), fl + 0.62, z1 - 0.05]} s={[0.085, 1.24, 0.05]} c={i % 2 ? "#cf9a62" : "#c48c56"} r={0.015} />
      ))}
      <B p={[cx - w * 0.22, fl + 0.5, z1 + 0.0]} s={[0.55, 0.9, 0.07]} c="#9b6a42" r={0.02} />
      <B p={[cx - w * 0.22 + 0.2, fl + 0.5, z1 + 0.05]} s={[0.05, 0.05, 0.05]} c="#e8d9a8" r={0.015} />
      {/* ramp */}
      <B p={[cx - w * 0.22, fl / 2 - 0.02, z1 + 0.45]} s={[0.45, 0.04, 0.95]} c="#a8774a" r={0.015} rot={[Math.atan(fl / 0.9), 0, 0]} />
      {/* single-slope roof, high at the front */}
      <B p={[cx, fl + (hb + hf) / 2 + 0.06, cz]} s={[w + 0.5, 0.08, Math.hypot(d + 0.5, hf - hb)]} c="#c9a35c" r={0.03} rot={[-Math.atan((hf - hb) / (d + 0.5)), 0, 0]} />
    </group>
  );
};
export const HayBale: React.FC<{ p: [number, number, number]; s?: [number, number, number]; yaw?: number }> = ({ p, s = [1.0, 0.62, 0.7], yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B p={[0, s[1] / 2, 0]} s={s} c="#e8c86a" r={0.08} />
    <B p={[-s[0] * 0.25, s[1] / 2, 0]} s={[0.04, s[1] + 0.01, s[2] + 0.01]} c="#b98f3c" r={0.01} />
    <B p={[s[0] * 0.25, s[1] / 2, 0]} s={[0.04, s[1] + 0.01, s[2] + 0.01]} c="#b98f3c" r={0.01} />
  </group>
);
/** Bamboo hut on stilts with a thatch pyramid roof. */
export const Saung: React.FC<{ p: [number, number, number]; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    {[[-1.1, -1.0], [1.1, -1.0], [-1.1, 1.0], [1.1, 1.0]].map(([x, z], i) => (
      <Cyl key={i} p={[x, 1.25, z]} r={0.07} h={2.5} c="#b89a55" />
    ))}
    <B p={[0, 0.55, 0]} s={[2.5, 0.1, 2.3]} c="#d8c27a" r={0.03} />
    <B p={[0, 0.4, 0]} s={[2.4, 0.1, 0.1]} c="#a8874a" r={0.02} />
    <mesh geometry={pyramid} material={clay("#c9a35c")} position={[0, 2.5, 0]} scale={[2.2, 1.0, 2.0]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow />
  </group>
);
const pyramid = new CylinderGeometry(0, 1.15, 1, 4, 1);
/** Stepped rice terraces behind the farm (plain greens, dykes between: no fine stripes that could shimmer). */
export const Terraces: React.FC<{ z0: number; rows: number; x0?: number; x1?: number }> = ({ z0, rows, x0 = -40, x1 = 40 }) => (
  <>
    {Array.from({ length: rows }, (_, i) => {
      const z = z0 - i * 3.2, y = i * 0.4;
      return (
        <group key={i}>
          <B p={[(x0 + x1) / 2, y - 0.2, z - 1.6]} s={[x1 - x0, 0.4 + 0.02, 3.2]} c={i % 2 ? "#8cc56b" : "#9ccf72"} r={0.05} shadow={false} />
          <B p={[(x0 + x1) / 2, y + 0.04, z - 0.05]} s={[x1 - x0, 0.12, 0.22]} c="#c9a877" r={0.04} shadow={false} />
        </group>
      );
    })}
  </>
);
/** Banana plant: trunk + big drooping leaves. */
export const Banana: React.FC<{ p: [number, number, number]; s?: number; yaw?: number }> = ({ p, s = 1, yaw = 0 }) => (
  <group position={p} scale={s} rotation={[0, yaw, 0]}>
    <Cyl p={[0, 1.0, 0]} r={0.13} h={2.0} c="#8fae5a" />
    {[0, 1.25, 2.5, 3.75, 5.0].map((a, i) => (
      <mesh key={i} geometry={rb(0.42, 0.04, 1.4, 0.02)} material={clay(i % 2 ? "#6fb35a" : "#7cc064")} position={[Math.sin(a) * 0.55, 2.05 - (i % 2) * 0.15, Math.cos(a) * 0.55]} rotation={[0.55, a, 0]} castShadow receiveShadow />
    ))}
  </group>
);
/** Coconut palm: curved trunk + fronds. */
export const Palm: React.FC<{ p: [number, number, number]; s?: number; lean?: number }> = ({ p, s = 1, lean = 0.12 }) => (
  <group position={p} scale={s}>
    {Array.from({ length: 6 }, (_, i) => (
      <Cyl key={i} p={[Math.sin(lean) * i * 0.75, 0.38 + i * 0.75, 0]} r={0.15 - i * 0.012} h={0.8} c={i % 2 ? "#a88a62" : "#b39470"} rot={[0, 0, -lean]} />
    ))}
    {Array.from({ length: 7 }, (_, i) => {
      const a = (i / 7) * Math.PI * 2;
      return <mesh key={i} geometry={rb(0.36, 0.04, 2.0, 0.02)} material={clay("#5fae5a")} position={[Math.sin(lean) * 4.3 + Math.sin(a) * 0.85, 4.45, Math.cos(a) * 0.85]} rotation={[0.42, a, 0]} castShadow receiveShadow />;
    })}
  </group>
);
/** Village well with a little roof. */
export const Well: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <Cyl p={[0, 0.35, 0]} r={0.55} h={0.7} c="#c9c2b5" />
    <Cyl p={[0, 0.69, 0]} r={0.6} h={0.06} c="#b3ab9d" />
    <Cyl p={[0, 0.6, 0]} r={0.42} h={0.2} c="#5d8fb0" />
    <B p={[-0.6, 1.15, 0]} s={[0.08, 1.0, 0.08]} c="#8a5d3b" r={0.02} />
    <B p={[0.6, 1.15, 0]} s={[0.08, 1.0, 0.08]} c="#8a5d3b" r={0.02} />
    <mesh geometry={pyramid} material={clay("#c9663f")} position={[0, 1.9, 0]} scale={[1.0, 0.45, 0.8]} rotation={[0, Math.PI / 4, 0]} castShadow receiveShadow />
  </group>
);
/** Clay water jar. */
export const Gentong: React.FC<{ p: [number, number, number]; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <Ball p={[0, 0.32, 0]} s={[0.3, 0.32, 0.3]} c="#b5663f" />
    <Cyl p={[0, 0.62, 0]} r={0.2} h={0.08} c="#a35a36" />
  </group>
);
/** Wooden hand cart (gerobak). */
export const Cart: React.FC<{ p: [number, number, number]; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B p={[0, 0.62, 0]} s={[1.3, 0.35, 0.8]} c="#b07a4a" r={0.03} />
    <B p={[1.0, 0.5, 0.25]} s={[0.9, 0.05, 0.05]} c="#8a5d3b" r={0.015} />
    <B p={[1.0, 0.5, -0.25]} s={[0.9, 0.05, 0.05]} c="#8a5d3b" r={0.015} />
    {[0.45, -0.45].map((z) => (
      <mesh key={z} geometry={wheelGeo} material={clay("#7a5233")} position={[-0.15, 0.32, z]} castShadow />
    ))}
  </group>
);
const wheelGeo = new TorusGeometry(0.28, 0.05, 10, 26);
/** Far rolling hills (fogged). */
export const Hills: React.FC<{ z: number; color?: string }> = ({ z, color = "#93c47d" }) => (
  <>
    {[[-60, 14, 26], [-22, 18, 30], [20, 15, 28], [58, 19, 32], [0, 10, 22]].map(([x, h, r], i) => (
      <mesh key={i} geometry={sph} material={clay(i % 2 ? color : "#86bb72")} position={[x, -2, z - (i % 3) * 8]} scale={[r, h, r * 0.6]} receiveShadow />
    ))}
  </>
);

// ------------------------------------------------------------------ school pieces (sekolah)
/** One-storey school block: classrooms along x (front wall at z = front), a raised selasar with columns and a lean-to
 *  roof, the main gable roof behind. Doors and windows repeat per classroom. */
export const School: React.FC<{ x0: number; x1: number; front: number; wall?: string; trim?: string; roof?: string; door?: string }> = ({ x0, x1, front, wall = "#f4e6c4", trim = "#5a9f6a", roof = "#d9774f", door = "#9a6a45" }) => {
  const w = x1 - x0, cx = (x0 + x1) / 2, d = 6, h = 3.0, sel = 2.2, fl = 0.35;
  const rooms = Math.max(1, Math.round(w / 7.2)), rw = w / rooms;
  const tex = genteng(roof, "#bf6140", [Math.round(w * 1.2), 6]);
  const rm = clay("#ffffff", { map: tex, rough: 0.85 });
  const ang = Math.atan(1.8 / 3.3), L = 3.6 / Math.cos(ang);
  return (
    <group>
      <B p={[cx, h / 2, front - d / 2]} s={[w, h, d]} c={wall} r={0.04} />
      <B p={[cx, 0.35, front + 0.012]} s={[w + 0.02, 0.7, 0.04]} c={trim} r={0.015} />
      {/* selasar floor + edge + columns + lean-to roof */}
      <B p={[cx, fl / 2, front + sel / 2]} s={[w + 0.6, fl, sel]} c="#e2dbcf" r={0.03} />
      <B p={[cx, fl - 0.02, front + sel - 0.05]} s={[w + 0.62, 0.06, 0.12]} c="#c9c0b2" r={0.02} />
      {Array.from({ length: rooms * 2 + 1 }, (_, i) => (
        <B key={i} p={[x0 + (i * w) / (rooms * 2), fl + 1.3, front + sel - 0.25]} s={[0.24, 2.6, 0.24]} c="#fbf7ee" r={0.04} />
      ))}
      <B p={[cx, fl + 2.66, front + sel / 2 - 0.1]} s={[w + 0.8, 0.12, sel + 0.6]} c="#c96a48" r={0.03} rot={[0.08, 0, 0]} />
      <B p={[cx, fl + 2.6, front + sel + 0.18]} s={[w + 0.8, 0.14, 0.06]} c={trim} r={0.02} />
      {/* main gable roof (front + back slopes) */}
      <mesh geometry={rb(w + 0.6, 0.12, L + 0.4, 0.04)} material={rm} position={[cx, h + 0.9, front - 1.5]} rotation={[ang, 0, 0]} castShadow receiveShadow />
      <mesh geometry={rb(w + 0.6, 0.12, L + 0.4, 0.04)} material={rm} position={[cx, h + 0.9, front - d + 1.5]} rotation={[-ang, 0, 0]} castShadow receiveShadow />
      <B p={[cx, h + 1.86, front - d / 2]} s={[w + 0.7, 0.16, 0.26]} c="#bf6140" r={0.06} />
      {Array.from({ length: rooms }, (_, k) => {
        const rx = x0 + rw * (k + 0.5);
        return (
          <group key={k}>
            <B p={[rx - rw * 0.3, fl + 1.0, front + 0.03]} s={[0.95, 2.0, 0.08]} c="#fbf7ee" r={0.02} />
            <B p={[rx - rw * 0.3, fl + 0.98, front + 0.07]} s={[0.8, 1.88, 0.06]} c={door} r={0.02} />
            <Ball p={[rx - rw * 0.3 + 0.28, fl + 0.98, front + 0.12]} s={0.035} c="#e8d9a8" />
            {[0.02, 0.27].map((u, j) => (
              <group key={j} position={[rx + rw * u - rw * 0.02, fl + 1.45, front]}>
                <B p={[0, 0, 0.03]} s={[1.5, 1.2, 0.07]} c="#fbf7ee" r={0.02} />
                <B p={[0, 0, 0.05]} s={[1.34, 1.04, 0.04]} c="#9cc7d4" r={0.01} />
                {[-0.34, 0, 0.34].map((x) => <B key={x} p={[x, 0, 0.09]} s={[0.04, 1.04, 0.03]} c="#fbf7ee" r={0.01} shadow={false} />)}
                <B p={[0, 0.0, 0.09]} s={[1.34, 0.04, 0.03]} c="#fbf7ee" r={0.01} shadow={false} />
                <B p={[0, -0.66, 0.1]} s={[1.6, 0.07, 0.16]} c={trim} r={0.02} />
              </group>
            ))}
          </group>
        );
      })}
    </group>
  );
};
/** Flag pole on a stepped base (flag hangs still: no flapping strobe). */
export const FlagPole: React.FC<{ p: [number, number, number] }> = ({ p }) => (
  <group position={p}>
    <B p={[0, 0.15, 0]} s={[1.4, 0.3, 1.4]} c="#d6d0c4" r={0.04} />
    <B p={[0, 0.42, 0]} s={[0.8, 0.26, 0.8]} c="#e2dcd0" r={0.04} />
    <Cyl p={[0, 3.9, 0]} r={0.05} h={7} c="#eeeeea" />
    <Ball p={[0, 7.45, 0]} s={0.09} c="#e6c35a" />
    <B p={[0.6, 6.95, 0]} s={[1.1, 0.34, 0.03]} c="#d93a33" r={0.01} />
    <B p={[0.6, 6.61, 0]} s={[1.1, 0.34, 0.03]} c="#fbfaf6" r={0.01} />
  </group>
);
/** Concrete-and-wood bench along x (seat top ≈ 0.45). */
export const Bench: React.FC<{ p: [number, number, number]; len?: number; yaw?: number; color?: string }> = ({ p, len = 2.0, yaw = 0, color = "#6aa6d8" }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B p={[0, 0.41, 0]} s={[len, 0.08, 0.45]} c={color} r={0.03} />
    <B p={[-len / 2 + 0.2, 0.19, 0]} s={[0.14, 0.38, 0.36]} c="#cfc8bb" r={0.03} />
    <B p={[len / 2 - 0.2, 0.19, 0]} s={[0.14, 0.38, 0.36]} c="#cfc8bb" r={0.03} />
  </group>
);
/** Round tree in a square planter whose rim creatures can sit on. */
export const Planter: React.FC<{ p: [number, number, number]; s?: number; leaf?: string }> = ({ p, s = 1, leaf = "#6fb862" }) => (
  <group position={p}>
    <B p={[0, 0.22, 0]} s={[1.7, 0.44, 1.7]} c="#d9d2c4" r={0.05} />
    <B p={[0, 0.43, 0]} s={[1.4, 0.04, 1.4]} c="#8a6a48" r={0.02} />
    <Tree p={[0, 0.45, 0]} s={s} leaf={leaf} />
  </group>
);
/** Notice board on posts (coloured paper sheets, no text). */
export const Board: React.FC<{ p: [number, number, number]; yaw?: number }> = ({ p, yaw = 0 }) => (
  <group position={p} rotation={[0, yaw, 0]}>
    <B p={[-0.8, 0.9, 0]} s={[0.08, 1.8, 0.08]} c="#8a5d3b" r={0.02} />
    <B p={[0.8, 0.9, 0]} s={[0.08, 1.8, 0.08]} c="#8a5d3b" r={0.02} />
    <B p={[0, 1.35, 0.03]} s={[1.8, 1.0, 0.07]} c="#a8774a" r={0.02} />
    <B p={[0, 1.35, 0.07]} s={[1.6, 0.84, 0.03]} c="#d9b98a" r={0.01} />
    {[[-0.45, 1.5, "#f6d36b"], [0.1, 1.45, "#9fd3e6"], [0.55, 1.55, "#f4a7a3"], [-0.2, 1.15, "#ffffff"], [0.45, 1.12, "#b9e0b0"]].map(([x, y, c], i) => (
      <B key={i} p={[x as number, y as number, 0.09]} s={[0.36, 0.3, 0.01]} c={c as string} r={0.005} shadow={false} />
    ))}
  </group>
);

// ------------------------------------------------------------------ per-story dressing (stories/<id>/props.json)
const coneGeo = new CylinderGeometry(0, 1, 1, 20, 1);
/** A story's own object from simple clay parts (pos = the part's centre above the piece's ground point). */
export const Dressing: React.FC<{ d: import("../dressing.ts").Dress }> = ({ d }) => (
  <group position={[d.at[0], 0, d.at[1]]} rotation={[0, ((d.yaw ?? 0) * Math.PI) / 180, 0]}>
    {d.parts.map((q, i) => {
      const p = q.pos ?? [0, 0, 0];
      const rot = (q.rot ?? [0, 0, 0]).map((v) => (v * Math.PI) / 180) as V3;
      if (q.shape === "box") return <B key={i} p={p} s={q.size!} c={q.color} r={Math.min(0.04, Math.min(...q.size!) / 4)} rot={rot} />;
      if (q.shape === "cyl") return <mesh key={i} geometry={cylGeoD} material={clay(q.color)} position={p} rotation={rot} scale={[q.r!, q.h ?? q.r! * 2, q.r!]} castShadow receiveShadow />;
      if (q.shape === "cone") return <mesh key={i} geometry={coneGeo} material={clay(q.color)} position={p} rotation={rot} scale={[q.r!, q.h ?? q.r! * 2, q.r!]} castShadow receiveShadow />;
      return <mesh key={i} geometry={sph} material={clay(q.color)} position={p} rotation={rot} scale={q.r} castShadow receiveShadow />;
    })}
  </group>
);
const cylGeoD = new CylinderGeometry(1, 1, 1, 20, 1);
