// EP18 Antibiotik — BEDAH style scenes. Cutaway science sets lit like a product shoot: textured tissue/agar worlds,
// a sun key with contact shadows, a cool rim light from behind, out-of-focus foreground debris, every part pinned in
// Indonesian. Two worlds: MICRO (bacteria on living tissue, metres = micrometres) and LAB (real scale bench, dishes,
// shelf, sink). Everything is a pure function of the film time t (seconds).

import React, { useMemo } from "react";
import { staticFile } from "remotion";
import {
  BackSide, BufferGeometry, CapsuleGeometry, CatmullRomCurve3, CircleGeometry, CylinderGeometry, Euler, IcosahedronGeometry, LatheGeometry,
  PlaneGeometry, Quaternion, RingGeometry, Shape, ShapeGeometry, SphereGeometry, TorusGeometry, TubeGeometry, Vector2, Vector3,
} from "three";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { camAt, handheld, mix, sm, type CamKey, type Shot } from "../../kits/bedah/cam.ts";
import { boxUV, planeUV, Rod } from "../../kits/bedah/geo.tsx";
import { flat, mat } from "../../kits/bedah/mats.ts";
import type { Look } from "../../kits/bedah/Stage.tsx";
import { brick, hex, plaster, wood } from "../../kits/bedah/tex.ts";
import { agar, foil, gel, mesh, paper, skin, tissue } from "../../kits/bedah/micro.ts";
import { clamp01, span, type SceneId, type V3 } from "./timeline.ts";
import { paperLook } from "./paper.tsx";

/** Seeded generator (Park-Miller), 0..1. */
const rng = (seed: number) => {
  let s = (Math.floor(Math.abs(seed)) % 2147483646) + 1;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};
// ------------------------------------------------------------------ small helpers
/** Arrival 0..1 starting at a, over d seconds. */
const e = (t: number, a: number, d = 0.5) => sm((t - a) / d);
/** Window: rises at a, falls at b. */
const win = (t: number, a: number, b: number, d = 0.35) => e(t, a, d) * (1 - e(t, b - d, d));
const hexMix = (a: string, b: string, k: number) => {
  const q = Math.round(clamp01(k) * 8) / 8;
  const A = hex(a), B = hex(b);
  return "#" + [0, 1, 2].map((i) => Math.round(A[i] + (B[i] - A[i]) * q).toString(16).padStart(2, "0")).join("");
};
const G = new Map<string, BufferGeometry>();
const geo = <T extends BufferGeometry>(k: string, make: () => T): T => {
  let g = G.get(k) as T | undefined;
  if (!g) G.set(k, (g = make()));
  return g;
};
const cap = (r: number, len: number) => geo(`cap${r}|${len}`, () => new CapsuleGeometry(r, Math.max(0.01, len - 2 * r), 10, 28));
const ball = (r: number, w = 20) => geo(`ball${r}|${w}`, () => new SphereGeometry(r, w, Math.max(8, w * 0.6)));

// palette
const BLUE = "#3E8FC4";
const ORANGE = "#F08A2C";
const DEAD = "#8C7F78";
const RED = "#D8452F";
const CREAM = "#F2ECE2";
const TEAL = "#2BB5A8";

// ------------------------------------------------------------------ materials
const M = {
  tissue: (s = 1) => mat("tissue", tissue({ seed: 11 }), { repeat: [0.22 * s, 0.22 * s], roughness: 0.48, bump: 1.6 }),
  tissueFar: () => mat("tissueFar", tissue({ seed: 19 }), { repeat: [3, 2], roughness: 0.6, bump: 1.2, side: BackSide }),
  skin: (c: string, r = 0.42) => mat("skin", skin(), { color: c, roughness: r, bump: 1.4, repeat: [3, 2] }),
  shell: (c: string) => mat("shell", mesh({ cells: 10 }), { color: c, roughness: 0.5, bump: 2.2, repeat: [3, 3] }),
  wall: (c: string) => mat("wall", mesh({ cells: 8 }), { color: c, roughness: 0.5, bump: 2.0, repeat: [3, 3] }),
  brick: (c: string) => mat("brick", mesh({ cells: 8 }), { color: c, roughness: 0.46, bump: 2.4, repeat: [4, 4] }),
  gel: (c: string) => mat("gel", gel(), { color: c, roughness: 0.38, bump: 1.2, repeat: [2, 2] }),
  agar: (seed = 3) => mat("agar", agar({ seed }), { repeat: [8, 8], roughness: 0.3, bump: 0.8 }),
  plaster: (c: string) => mat("plaster", plaster({ seed: 23, rough: 1.2 }), { color: c, repeat: [0.4, 0.4], roughness: 0.92, bump: 1.6 }),
  wood: () => mat("wood", wood({ seed: 4, base: "#9a6a3f", dark: "#5e3b1e", rings: 9 }), { repeat: [0.8, 0.8], roughness: 0.62, bump: 0.8 }),
  slate: () => mat("slate", plaster({ seed: 41, rough: 2 }), { color: "#4a5560", repeat: [1.2, 1.2], roughness: 0.55, bump: 0.6 }),
  floor: () => mat("floor", brick({ across: 4, courses: 8, seed: 9, base: "#c9d0d2", dark: "#aab2b5", light: "#e2e7e8", mortar: "#8b9497" }), { repeat: [0.5, 0.5], roughness: 0.4, bump: 0.6 }),
  tile: () => mat("tile", brick({ across: 6, courses: 12, seed: 12, base: "#e9f0ee", dark: "#d2dcd9", light: "#f6faf9", mortar: "#9fb0ac" }), { repeat: [0.5, 0.5], roughness: 0.28, bump: 0.5 }),
  paper: () => mat("paper", paper(), { roughness: 0.9, bump: 0.4 }),
  foil: () => mat("foil", foil(), { roughness: 0.3, metalness: 0.85, bump: 0.8, repeat: [6, 6] }),
};

// ------------------------------------------------------------------ shared micro pieces
/** Living tissue world: textured floor, distant tissue folds and a closed dome so no sky shows. */
const TissueWorld: React.FC<{ seed?: number }> = ({ seed = 1 }) => {
  const folds = useMemo(() => {
    const r = rng(seed * 31 + 7);
    return Array.from({ length: 14 }, (_, i) => {
      const a = (i / 14) * Math.PI * 2 + r() * 0.3;
      const d = 7 + r() * 6;
      return { p: [Math.cos(a) * d, -0.6, Math.sin(a) * d - 2] as V3, s: [1.6 + r() * 2.2, 1.1 + r() * 1.8, 1.6 + r() * 2] as V3 };
    });
  }, [seed]);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={geo("tfloor", () => planeUV(60, 60, 0, 0, 1, 1))} material={M.tissue()} receiveShadow />
      <mesh geometry={ball(17, 48)} material={M.tissueFar()} />
      {folds.map((f, i) => (
        <mesh key={i} position={f.p} scale={f.s} geometry={ball(1, 28)} material={M.tissue(0.6)} receiveShadow />
      ))}
    </group>
  );
};

/** One bacterium (rod). Lies along X, sits on the floor (y = r). `dead` shrivels and greys it, `mutant` adds a thick lattice wall. */
const Microbe: React.FC<{ t: number; p: V3; rot?: number; len?: number; r?: number; color?: string; grow?: number; dead?: number; mutant?: number; seed?: number; glow?: number }> = ({ t, p, rot = 0, len = 1.6, r = 0.36, color = BLUE, grow = 1, dead = 0, mutant = 0, seed = 1, glow = 0 }) => {
  if (grow <= 0.002) return null;
  const col = hexMix(color, DEAD, dead);
  const squash = 1 - dead * 0.5;
  const wob = Math.sin(t * 1.1 + seed * 1.7) * 0.025 * (1 - dead);
  const breathe = 1 + Math.sin(t * 1.9 + seed) * 0.012 * (1 - dead);
  const th = 0.09 * mutant;
  return (
    <group position={[p[0], p[1] - dead * r * 0.45, p[2]]} rotation={[0, rot, 0]} scale={grow}>
      <group rotation={[0, 0, Math.PI / 2 + wob]} scale={[squash, breathe * (1 - dead * 0.12), 1 - dead * 0.08]}>
        <mesh geometry={cap(r, len)} material={glow > 0 ? mat("skinGlow", skin(), { color: col, roughness: 0.4, bump: 1.4, repeat: [3, 2], emissive: col, emissiveIntensity: Math.round(glow * 4) / 10 }) : M.skin(col)} castShadow receiveShadow />
        {mutant > 0.01 ? (
          <mesh geometry={cap(r + th, len + th * 2)} material={M.shell(hexMix(ORANGE, DEAD, dead))} castShadow receiveShadow scale={[1, 1, 1]} />
        ) : null}
        {/* flagellum: a slow corkscrew tail off one pole */}
        <group position={[0, -len / 2 - 0.02, 0]} rotation={[0, t * 3 + seed, 0]}>
          <mesh geometry={flagellum(r)} material={flat(hexMix("#5b4a44", DEAD, dead), 0.5)} castShadow />
        </group>
      </group>
    </group>
  );
};
const flagellum = (r: number) =>
  geo(`flag${r}`, () => {
    const pts: Vector3[] = [];
    for (let i = 0; i <= 24; i++) {
      const k = i / 24;
      pts.push(new Vector3(Math.sin(k * Math.PI * 4) * r * 0.35 * k, -k * r * 3.2, Math.cos(k * Math.PI * 4) * r * 0.35 * k));
    }
    return new TubeGeometry(new CatmullRomCurve3(pts), 48, r * 0.045, 6, false);
  });

/** Penicillin molecule: square beta-lactam ring fused to a five-ring, with a side chain. Pale and slightly lit. */
const Pen: React.FC<{ p: V3; s?: number; rot?: V3; split?: number; vis?: number }> = ({ p, s = 1, rot = [0, 0, 0], split = 0, vis = 1 }) => {
  if (vis <= 0.01) return null;
  const m = mat("pen", null, { color: "#EAF6F3", roughness: 0.3, emissive: "#7fe0d0", emissiveIntensity: 0.25 });
  const m2 = mat("pen2", null, { color: "#F6D24A", roughness: 0.35 });
  return (
    <group position={p} rotation={rot} scale={s * vis}>
      <group position={[-split * 0.22, 0, 0]} rotation={[0, 0, split * 0.8]}>
        <mesh geometry={geo("pen4", () => new TorusGeometry(0.1, 0.028, 8, 4))} material={m} rotation={[0, 0, Math.PI / 4]} castShadow />
        <Rod a={[-0.1, 0, 0]} b={[-0.3, 0.08, 0]} r={0.022} material={m} />
        <mesh position={[-0.33, 0.09, 0]} geometry={ball(0.045, 12)} material={m2} castShadow />
      </group>
      <group position={[0.17 + split * 0.22, 0, 0]} rotation={[0, 0, -split * 0.8]}>
        <mesh geometry={geo("pen5", () => new TorusGeometry(0.11, 0.028, 8, 5))} material={m} castShadow />
        <mesh position={[0.13, 0.06, 0]} geometry={ball(0.04, 12)} material={m2} castShadow />
      </group>
    </group>
  );
};

/** Virus: faceted capsid with spike tips. */
const ICO = (() => {
  const g = new IcosahedronGeometry(1, 0);
  const a = g.getAttribute("position");
  const seen = new Map<string, Vector3>();
  for (let i = 0; i < a.count; i++) {
    const v = new Vector3(a.getX(i), a.getY(i), a.getZ(i));
    seen.set(v.toArray().map((x) => x.toFixed(3)).join(","), v);
  }
  return [...seen.values()];
})();
const Virus: React.FC<{ p: V3; t: number; s?: number }> = ({ p, t, s = 1 }) => {
  const body = mat("virus", gel(), { color: "#8E5BC8", roughness: 0.38, bump: 1.4, repeat: [2, 2] });
  const tip = mat("vtip", null, { color: "#F4C542", roughness: 0.4 });
  return (
    <group position={p} rotation={[t * 0.3, t * 0.4, 0]} scale={s}>
      <mesh geometry={geo("vico", () => new IcosahedronGeometry(0.28, 1))} material={body} castShadow receiveShadow />
      {ICO.map((v, i) => (
        <group key={i}>
          <Rod a={[v.x * 0.26, v.y * 0.26, v.z * 0.26]} b={[v.x * 0.42, v.y * 0.42, v.z * 0.42]} r={0.02} material={body} />
          <mesh position={[v.x * 0.44, v.y * 0.44, v.z * 0.44]} geometry={ball(0.045, 10)} material={tip} castShadow />
        </group>
      ))}
    </group>
  );
};

/** Capsule pill (two halves). `open` pulls the halves apart. */
const Pill: React.FC<{ p: V3; rot?: V3; r?: number; len?: number; open?: number }> = ({ p, rot = [0, 0, 0], r = 0.5, len = 1.8, open = 0 }) => {
  const half = geo(`pillHalf${r}|${len}`, () => {
    const pts: Vector2[] = [];
    const L = len / 2 - r;
    for (let i = 0; i <= 12; i++) {
      const a = (i / 12) * (Math.PI / 2);
      pts.push(new Vector2(Math.sin(a) * r + 1e-3, L + Math.cos(a) * r));
    }
    pts.reverse();
    pts.push(new Vector2(r, 0.0));
    return new LatheGeometry(pts.reverse(), 36);
  });
  return (
    <group position={p} rotation={rot}>
      <mesh geometry={half} position={[0, open * 0.5, 0]} rotation={[open * 0.4, 0, 0]} material={mat("pillR", null, { color: RED, roughness: 0.28 })} castShadow receiveShadow />
      <mesh geometry={half} position={[0, -open * 0.5, 0]} rotation={[Math.PI - open * 0.3, 0, 0]} material={mat("pillW", null, { color: CREAM, roughness: 0.3 })} castShadow receiveShadow />
    </group>
  );
};

/** Antibiotic granules: drop from `from` along a slight arc into a heap around `to`. */
const Granules: React.FC<{ t: number; t0: number; n: number; from: V3; to: V3; spread: number; seed: number; size?: number }> = ({ t, t0, n, from, to, spread, seed, size = 0.05 }) => {
  const items = useMemo(() => {
    const r = rng(seed);
    return Array.from({ length: n }, () => ({ d: r() * 1.4, a: r() * Math.PI * 2, rr: Math.sqrt(r()) * spread, c: r() > 0.55 ? RED : CREAM, s: 0.6 + r() * 0.8 }));
  }, [n, spread, seed]);
  return (
    <group>
      {items.map((g, i) => {
        const k = clamp01((t - t0 - g.d) / 1.1);
        if (k <= 0) return null;
        const land: V3 = [to[0] + Math.cos(g.a) * g.rr, to[1], to[2] + Math.sin(g.a) * g.rr];
        const x = mix(from[0], land[0], k), z = mix(from[2], land[2], k);
        const y = mix(from[1], land[1], k * k) + Math.sin(k * Math.PI) * 0.4;
        return <mesh key={i} position={[x, y, z]} geometry={ball(size * g.s, 10)} material={mat("gran", null, { color: g.c, roughness: 0.35, emissive: g.c, emissiveIntensity: 0.08 })} castShadow />;
      })}
    </group>
  );
};

/** Foreground debris: soft lit vesicles hanging near the lens (they fall far outside the focus plane). */
const Motes: React.FC<{ t: number; pts: V3[]; color?: string }> = ({ t, pts, color = "#F7C9BC" }) => (
  <group>
    {pts.map((p, i) => (
      <mesh key={i} position={[p[0] + Math.sin(t * 0.4 + i) * 0.04, p[1] + Math.sin(t * 0.33 + i * 2) * 0.05, p[2]]} geometry={ball(0.05 + (i % 3) * 0.035, 16)} material={mat("mote", skin(), { color, roughness: 0.35, emissive: color, emissiveIntensity: 0.18, repeat: [1, 1] })} />
    ))}
  </group>
);

/** Cool rim light from behind the subject, plus a soft warm fill from the camera side. */
const Rim: React.FC<{ at: V3; from: V3; color?: string; i?: number; fill?: number }> = ({ at, from, color = "#bfe3ff", i = 2.2, fill = 0.35 }) => {
  const tgt = useMemo(() => {
    const o = new (class extends Object {})() as unknown as { position: Vector3 };
    return o;
  }, []);
  void tgt;
  return (
    <group>
      <directionalLight position={[at[0] + from[0], at[1] + from[1], at[2] + from[2]]} intensity={i} color={color} />
      <pointLight position={[at[0] - from[0] * 0.4, at[1] + 1.2, at[2] - from[2] * 0.6]} intensity={fill} distance={0} decay={0} color="#ffe6cc" />
    </group>
  );
};

// ------------------------------------------------------------------ shared lab pieces
/** Enclosed lab room (no sky): plaster walls, tiled splashback band, tiled floor, a window glow on the back wall. */
const LabRoom: React.FC<{ wall?: string }> = ({ wall = "#CFE2DC" }) => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={geo("labFloor", () => planeUV(14, 14))} material={M.floor()} receiveShadow />
    {/* walls: back (z=-2.4), left (x=-3.5), right (x=4.5), front (z=4); ceiling 3.2 */}
    <mesh position={[0.5, 1.6, -2.4]} geometry={geo("wallB", () => planeUV(8, 3.2))} material={M.plaster(wall)} receiveShadow />
    <mesh position={[0.5, 1.15, -2.38]} geometry={geo("splash", () => planeUV(8, 0.5))} material={M.tile()} receiveShadow />
    <mesh position={[-3.5, 1.6, 0.8]} rotation={[0, Math.PI / 2, 0]} geometry={geo("wallL", () => planeUV(6.4, 3.2))} material={M.plaster(wall)} receiveShadow />
    <mesh position={[4.5, 1.6, 0.8]} rotation={[0, -Math.PI / 2, 0]} geometry={geo("wallL", () => planeUV(6.4, 3.2))} material={M.plaster(wall)} receiveShadow />
    <mesh position={[0.5, 1.6, 4]} rotation={[0, Math.PI, 0]} geometry={geo("wallB", () => planeUV(8, 3.2))} material={M.plaster(wall)} />
    <mesh position={[0.5, 3.2, 0.8]} rotation={[Math.PI / 2, 0, 0]} geometry={geo("ceil", () => planeUV(8, 6.4))} material={M.plaster("#e9eeee")} />
  </group>
);

/** Bench: wooden carcass with a slate worktop at y = 0.9. */
const Bench: React.FC<{ p: V3; w?: number; d?: number }> = ({ p, w = 2.4, d = 0.8 }) => (
  <group position={p}>
    <mesh position={[0, 0.88, 0]} geometry={geo(`benchTop${w}${d}`, () => boxUV(w, 0.04, d))} material={M.wood()} castShadow receiveShadow />
    <mesh position={[0, 0.43, 0.02]} geometry={geo(`benchBox${w}${d}`, () => boxUV(w - 0.08, 0.86, d - 0.1, 0.3, 0.1))} material={M.wood()} castShadow receiveShadow />
    {[-0.6, 0, 0.6].map((x, i) => (
      <mesh key={i} position={[x * (w / 2.4), 0.62, d / 2 - 0.02]} geometry={geo("handle", () => boxUV(0.18, 0.025, 0.03))} material={mat("steel", null, { color: "#cfd4d8", roughness: 0.25, metalness: 0.9 })} castShadow />
    ))}
  </group>
);

/** Petri dish with agar, colonies and an optional antibiotic disc + clear zone. Real scale (r = 6 cm). */
const Dish: React.FC<{ p: V3; t: number; seed: number; zone: number; colony: string; grow?: number; disc?: boolean; mould?: number; r?: number }> = ({ p, t, seed, zone, colony, grow = 1, disc = true, mould = 0, r = 0.06 }) => {
  const cols = useMemo(() => {
    const q = rng(seed);
    return Array.from({ length: 70 }, () => {
      const a = q() * Math.PI * 2, d = Math.sqrt(q());
      return { a, d, s: 0.0025 + q() * 0.003 };
    });
  }, [seed]);
  void t;
  const glass = mat("glass", null, { color: "#dff3f6", roughness: 0.08, metalness: 0.1 });
  return (
    <group position={p}>
      <mesh position={[0, 0.002, 0]} geometry={geo(`dishBase${r}`, () => new CylinderGeometry(r + 0.004, r + 0.004, 0.003, 48))} material={glass} receiveShadow />
      <mesh position={[0, 0.0065, 0]} geometry={geo(`agar${r}`, () => new CylinderGeometry(r, r, 0.007, 48))} material={M.agar(seed % 5)} receiveShadow castShadow />
      {/* rim: thin open cylinder */}
      <mesh position={[0, 0.007, 0]} geometry={geo(`rim${r}`, () => new CylinderGeometry(r + 0.004, r + 0.004, 0.014, 48, 1, true))} material={mat("rimGlass", null, { color: "#e8f8fb", roughness: 0.05, metalness: 0.2, double: true })} castShadow />
      {cols.map((c, i) => {
        const d = c.d * (r - 0.005);
        if (d < zone) return null;
        return <mesh key={i} position={[Math.cos(c.a) * d, 0.0102, Math.sin(c.a) * d]} scale={[grow, grow * 0.45, grow]} geometry={ball(c.s, 10)} material={mat("colony", null, { color: colony, roughness: 0.32 })} castShadow />;
      })}
      {disc ? <mesh position={[0, 0.0105, 0]} geometry={geo("disc", () => new CylinderGeometry(0.0065, 0.0065, 0.0012, 24))} material={M.paper()} castShadow /> : null}
      {mould > 0 ? (
        <group position={[0, 0.0101, 0]} scale={mould}>
          <mesh scale={[1, 0.38, 1]} geometry={ball(0.016, 28)} material={mat("mould", gel(), { color: "#5F9E86", roughness: 0.85, bump: 3, repeat: [3, 3] })} castShadow />
          <mesh position={[0, -0.001, 0]} scale={[1, 0.2, 1]} geometry={ball(0.021, 28)} material={mat("mouldEdge", gel(), { color: "#EEF1E6", roughness: 0.9, bump: 2.5, repeat: [3, 3] })} castShadow />
        </group>
      ) : null}
    </group>
  );
};

/** Amber medicine bottle (GLB) with an optional tint. */
const BOTTLE = staticFile("models/bottle-ca0f79.glb");
const Bottle: React.FC<{ p: V3; tint?: string; s?: number; rot?: number; emissive?: string; ei?: number }> = ({ p, tint = "#9B5A1E", s = 0.2, rot = 0, emissive, ei }) => (
  <group position={p} rotation={[0, rot, 0]}>
    <AssetModel src={BOTTLE} size={s} ground tint={tint} roughness={0.32} metalness={0.05} emissive={emissive} emissiveIntensity={ei} fallback={<mesh position={[0, s / 2, 0]} geometry={geo("botFb", () => new CylinderGeometry(0.04, 0.04, 0.2, 20))} material={flat(tint, 0.3)} />} />
  </group>
);

// ------------------------------------------------------------------ cameras
const D = (a: V3, b: V3) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2]);
type Rig = { keys: CamKey[]; blur: number; box: number; drift?: number; cut?: { at: number; keys: CamKey[] } };
const RIGS: Record<SceneId, Rig> = {
  hook: {
    blur: 3, box: 9,
    keys: [
      { t: 0, pos: [0.7, 2.6, 6.4], target: [0.1, 0.4, 0], fov: 34 },
      { t: 5.0, pos: [1.0, 2.35, 5.6], target: [0.15, 0.42, 0.05], fov: 34 },
      { t: 8.3, pos: [0.8, 2.3, 5.1], target: [0.1, 0.4, 0], fov: 34 },
      { t: 11.2, pos: [0.5, 2.7, 5.8], target: [0, 0.35, -0.3], fov: 34 },
    ],
  },
  obat: {
    blur: 4, box: 6,
    keys: [
      { t: 11.2, pos: [-0.3, 1.45, 3.7], target: [-0.15, 0.45, 0], fov: 34 },
      { t: 14.5, pos: [0.05, 1.35, 3.45], target: [0.05, 0.42, 0.2], fov: 34 },
      { t: 17.7, pos: [0.55, 1.25, 3.0], target: [0.75, 0.42, 0.05], fov: 34 },
      { t: 20.5, pos: [0.75, 1.2, 2.7], target: [0.95, 0.4, 0], fov: 34 },
    ],
  },
  petri: {
    blur: 9, box: 3.2,
    keys: [
      { t: 20.5, pos: [0.32, 1.52, 1.85], target: [0.3, 0.98, -0.06], fov: 36 },
      { t: 24.0, pos: [0.27, 1.44, 1.55], target: [0.26, 0.96, -0.03], fov: 36 },
      { t: 26.2, pos: [0.22, 1.3, 0.95], target: [0.17, 0.93, 0.02], fov: 34 },
      { t: 28.6, pos: [0.2, 1.21, 0.5], target: [0.15, 0.915, 0.04], fov: 32 },
      { t: 31.0, pos: [0.19, 1.17, 0.43], target: [0.16, 0.912, 0.04], fov: 32 },
      { t: 34.3, pos: [0.25, 1.2, 0.56], target: [0.18, 0.915, 0.05], fov: 32 },
    ],
  },
  dinding: {
    blur: 2, box: 10,
    keys: [
      { t: 34.3, pos: [1.2, 4.3, 6.6], target: [0, 0.1, 0.1], fov: 36 },
      { t: 38.9, pos: [0.95, 3.9, 5.7], target: [0, 0.25, 0], fov: 36 },
      { t: 42.7, pos: [0.8, 3.7, 5.2], target: [0, 0.35, -0.05], fov: 36 },
      { t: 46.0, pos: [1.0, 4.0, 5.9], target: [0, 0.25, 0], fov: 36 },
    ],
  },
  mutan: {
    blur: 4, box: 7,
    keys: [
      { t: 46.0, pos: [0.2, 1.85, 4.6], target: [0, 0.4, 0], fov: 34 },
      { t: 50.0, pos: [0.45, 1.5, 3.5], target: [0.2, 0.42, 0.35], fov: 34 },
      { t: 53.4, pos: [0.5, 1.55, 3.6], target: [0.25, 0.42, 0.35], fov: 34 },
      { t: 56.2, pos: [0.45, 1.95, 4.3], target: [0.3, 0.4, 0.35], fov: 34 },
    ],
  },
  plasmid: {
    blur: 4, box: 7,
    keys: [
      { t: 56.2, pos: [0.0, 2.1, 5.2], target: [0, 0.4, 0], fov: 34 },
      { t: 59.9, pos: [0.06, 1.95, 4.95], target: [0.05, 0.5, -0.05], fov: 34 },
      { t: 62.8, pos: [0.32, 1.95, 4.95], target: [0.3, 0.5, -0.1], fov: 34 },
      { t: 68.3, pos: [0.2, 2.0, 5.0], target: [0.15, 0.45, -0.05], fov: 34 },
    ],
  },
  data: {
    blur: 14, box: 1.6,
    keys: [
      { t: 68.3, pos: [0.02, 1.62, 0.78], target: [0, 0.9, 0.02], fov: 34 },
      { t: 76.1, pos: [0.0, 1.56, 0.74], target: [0, 0.9, 0.06], fov: 34 },
      { t: 81.4, pos: [0.06, 1.42, 0.62], target: [0.04, 0.9, 0.0], fov: 34 },
      { t: 83.7, pos: [0.08, 1.3, 0.48], target: [0.08, 0.905, -0.05], fov: 34 },
    ],
  },
  payoff: {
    blur: 10, box: 3.2,
    keys: [
      { t: 83.7, pos: [-0.12, 1.36, 2.0], target: [-0.05, 1.12, -0.8], fov: 34 },
      { t: 86.2, pos: [0, 1.45, 2.55], target: [0, 1.28, -0.95], fov: 34 },
      { t: 88.45, pos: [0.06, 1.44, 2.45], target: [0.05, 1.28, -0.95], fov: 34 },
    ],
    cut: {
      at: 88.46,
      keys: [
        { t: 88.46, pos: [3.92, 1.55, 0.45], target: [3.08, 1.0, -0.42], fov: 34 },
        { t: 93.0, pos: [3.98, 1.6, 0.6], target: [3.08, 1.01, -0.42], fov: 34 },
      ],
    },
  },
  outro: {
    blur: 10, box: 3.2,
    keys: [
      { t: 93.0, pos: [3.98, 1.6, 0.6], target: [3.08, 1.01, -0.42], fov: 34 },
      { t: 96.0, pos: [4.05, 1.68, 0.85], target: [3.08, 1.02, -0.42], fov: 34 },
    ],
  },
};

/** Camera for film time t inside scene `id` (pos/target/fov + DOF focus, blur and the shadow box). */
export const cameraAt = (t: number, id: SceneId): Shot => {
  const rig = RIGS[id];
  const base = rig.cut && t >= rig.cut.at ? camAt(rig.cut.keys, t) : camAt(rig.keys, t);
  const shot = handheld(base, t, { drift: rig.drift ?? 0.003, seed: id.length * 7 });
  return { ...shot, focus: D(shot.pos, shot.target), blur: rig.blur, shadowAt: shot.target, shadowBox: rig.box };
};

// ------------------------------------------------------------------ looks
const TISSUE: Look = {
  sun: { dir: [-0.45, 0.8, 0.55], color: "#fff1e2", intensity: 2.7 },
  hemi: { sky: "#ffe2da", ground: "#7a3a3a", intensity: 1.15 },
  fog: { color: "#d89488", density: 0.026 },
  sky: { zenith: "#c97a72", horizon: "#e8a59a", cover: 0, cloud: "#ffffff", shade: "#d0a0a0", drift: 0 },
  exposure: 1.0,
  bloom: 0.12,
  ao: 1,
  grade: { contrast: 0.22, sat: 1.06, vignette: 0.16, grain: 0.006, tint: "#fff8f4" },
};
const LAB: Look = {
  sun: { dir: [-0.55, 0.72, 0.42], color: "#fff0dc", intensity: 2.6 },
  hemi: { sky: "#e6f0f2", ground: "#9a8e80", intensity: 1.35 },
  fog: { color: "#c9d8d6", density: 0.02 },
  sky: { zenith: "#9fb8c0", horizon: "#d6e2e2", cover: 0, cloud: "#ffffff", shade: "#c0c8cc", drift: 0 },
  exposure: 1.0,
  bloom: 0.1,
  ao: 1,
  grade: { contrast: 0.22, sat: 1.04, vignette: 0.14, grain: 0.005, tint: "#ffffff" },
};
const GOLD: Look = {
  ...LAB,
  sun: { dir: [-0.6, 0.6, 0.5], color: "#ffe2b8", intensity: 2.7 },
  hemi: { sky: "#f4e6d2", ground: "#8a7460", intensity: 1.3 },
  fog: { color: "#e2d2bc", density: 0.02 },
  grade: { contrast: 0.24, sat: 1.08, vignette: 0.16, grain: 0.005, tint: "#fff6ea" },
};
// r2: paper-diorama relight (low warm key, long shadows, one cool fill per scene)
const P_TISSUE = paperLook(TISSUE, { fill: "#b9d8cf", haze: "#e9c2b4", zenith: "#c98f86" });
const P_TISSUE_C = paperLook(TISSUE, { fill: "#a9c0dc", haze: "#e4c3bd", zenith: "#b98f98", dir: [0.78, 0.36, 0.5] });
const P_LAB = paperLook(LAB, { fill: "#a9c4d8", haze: "#e6dccb", zenith: "#a9bcc4" });
const P_GOLD = paperLook(GOLD, { fill: "#b3c7cf", haze: "#efdcc0", zenith: "#d9b98f", sun: 3.3 });
export const LOOKS: Record<SceneId, Look> = {
  hook: P_TISSUE, obat: P_TISSUE, petri: P_LAB, dinding: P_TISSUE_C, mutan: P_TISSUE, plasmid: P_TISSUE_C, data: P_LAB, payoff: P_GOLD, outro: P_GOLD,
};

// ------------------------------------------------------------------ pins (overlay labels anchored to world points)
export type PinDef = { scene: SceneId; t0: number; t1: number; p: V3; text: string; dx?: number; dy?: number };
export const PINS: PinDef[] = [
  { scene: "hook", t0: 5.0, t1: 6.5, p: [-0.2, 0.8, -1.3], text: "OBAT", dx: 120, dy: 190 },
  { scene: "hook", t0: 6.7, t1: 10.9, p: [0.35, 0.95, 0.45], text: "KUMAN KEBAL", dx: 70, dy: -170 },
  { scene: "obat", t0: 11.6, t1: 14.3, p: [-0.75, 0.75, 0], text: "KAPSUL OBAT", dx: -40, dy: -170 },
  { scene: "obat", t0: 14.7, t1: 17.5, p: [-0.15, 0.85, 0.75], text: "VIRUS", dx: -90, dy: -150 },
  { scene: "obat", t0: 17.9, t1: 20.4, p: [1.0, 0.75, 0.0], text: "BAKTERI", dx: 40, dy: -170 },
  { scene: "petri", t0: 21.0, t1: 24.6, p: [0.5, 1.15, -0.2], text: "MIKROSKOP", dx: -80, dy: -120 },
  { scene: "petri", t0: 25.6, t1: 30.9, p: [0.15, 0.925, 0.04], text: "JAMUR", dx: -150, dy: -160 },
  { scene: "petri", t0: 28.4, t1: 31.0, p: [0.19, 0.918, 0.075], text: "ZONA BERSIH", dx: 30, dy: 150 },
  { scene: "dinding", t0: 34.4, t1: 38.8, p: [0.0, 0.86, -0.25], text: "DINDING SEL", dx: -130, dy: -170 },
  { scene: "dinding", t0: 35.0, t1: 38.8, p: [0.9, 0.06, 0.55], text: "MEMBRAN", dx: 60, dy: 150 },
  { scene: "dinding", t0: 35.6, t1: 42.6, p: [-0.4, 0.12, 0.35], text: "DNA", dx: -120, dy: 170 },
  { scene: "dinding", t0: 39.3, t1: 42.6, p: [0.05, 0.92, -0.2], text: "PENISILIN", dx: 80, dy: -170 },
  { scene: "mutan", t0: 48.5, t1: 53.4, p: [0.3, 0.95, 0.45], text: "MUTAN KEBAL", dx: -100, dy: -190 },
  { scene: "plasmid", t0: 59.9, t1: 62.7, p: [0.0, 0.45, 0], text: "PLASMID", dx: 60, dy: -170 },
  { scene: "plasmid", t0: 62.9, t1: 65.0, p: [0.95, 0.7, 0.35], text: "ENZIM", dx: 40, dy: -160 },
  { scene: "plasmid", t0: 65.3, t1: 68.2, p: [0.5, 0.9, -0.2], text: "IKUT KEBAL", dx: -40, dy: -170 },
  { scene: "data", t0: 69.0, t1: 76.0, p: [0.08, 0.92, -0.15], text: "KEBAL", dx: 70, dy: -150 },
  { scene: "data", t0: 76.4, t1: 78.2, p: [-0.02, 0.92, 0.2], text: "OBAT SISA", dx: -200, dy: 140 },
  { scene: "payoff", t0: 86.4, t1: 88.4, p: [0.12, 1.62, -0.9], text: "OBAT BARU", dx: 30, dy: -160 },
  { scene: "payoff", t0: 88.7, t1: 90.4, p: [2.65, 0.915, -0.62], text: "RESEP DOKTER", dx: 60, dy: -200 },
  { scene: "payoff", t0: 90.5, t1: 92.0, p: [3.12, 1.0, -0.36], text: "SABUN + AIR", dx: 40, dy: -170 },
];

// ------------------------------------------------------------------ scenes
/** A colony layout: n cells scattered around c within radius R, deterministic. */
const colony = (n: number, seed: number, R: number, c: V3 = [0, 0, 0], r = 0.36) => {
  const q = rng(seed);
  const out: { p: V3; rot: number; s: number; d: number }[] = [];
  let guard = 0;
  while (out.length < n && guard++ < 2000) {
    const a = q() * Math.PI * 2, d = Math.sqrt(q()) * R;
    const p: V3 = [c[0] + Math.cos(a) * d, r, c[2] + Math.sin(a) * d];
    if (out.some((o) => Math.hypot(o.p[0] - p[0], o.p[2] - p[2]) < 0.95)) continue;
    out.push({ p, rot: q() * Math.PI, s: 0.9 + q() * 0.2, d: q() });
  }
  return out;
};

// ---- 1. HOOK: colony on tissue, a giant pill dissolves over it; blue cells die, the orange one survives.
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const near = useMemo(() => colony(8, 3, 1.8, [0, 0, -0.2]).filter((c) => Math.hypot(c.p[0] - 0.3, c.p[2] - 0.4) > 0.9), []);
  const far = useMemo(() => colony(26, 8, 5.5, [0, 0, -4.5]), []);
  const open = e(t, 5.1, 0.8);
  return (
    <group>
      <TissueWorld seed={1} />
      <Rim at={[0, 0.4, 0]} from={[1.5, 2.5, -5]} />
      <Pill p={[-0.2, 0.8, -1.3]} rot={[0.2, 0.5, Math.PI / 2 - 0.15]} r={0.26} len={1.05} open={open * 0.35} />
      <Granules t={t} t0={5.15} n={46} from={[-0.2, 0.8, -1.3]} to={[0.1, 0.05, -0.2]} spread={1.5} seed={4} />
      {near.map((c, i) => (
        <Microbe key={i} t={t} p={c.p} rot={c.rot} seed={i} grow={e(t, -0.4 + c.d * 0.3, 0.5) * c.s} dead={e(t, 5.7 + i * 0.3, 0.7)} />
      ))}
      <Microbe t={t} p={[0.3, 0.4, 0.4]} rot={0.4} seed={9} mutant={1} color={ORANGE} glow={win(t, 6.0, 11.2, 0.6) * 0.6} />
      {far.map((c, i) => (
        <Microbe key={"f" + i} t={t} p={c.p} rot={c.rot} seed={i + 20} grow={e(t, 2.6 + c.d * 2.2, 0.6) * c.s} dead={e(t, 7 + c.d * 3, 0.8) * (i % 5 === 0 ? 0 : 1)} color={i % 5 === 0 ? ORANGE : BLUE} mutant={i % 5 === 0 ? 1 : 0} />
      ))}
      <Motes t={t} pts={[[1.45, 1.75, 2.35], [-0.85, 1.3, 2.6], [-1.05, 2.0, 1.9], [1.2, 1.05, 2.9]]} />
    </group>
  );
};

// ---- 2. OBAT: a capsule opens; granules reach a bacterium (it stops dividing) but drift past a virus.
const Obat: React.FC<{ t: number }> = ({ t }) => {
  const open = e(t, 11.4, 1.2);
  const hit = e(t, 17.9, 1.4);
  const split = clamp01((t - 11.2) / 6.3) * (1 - hit) * 0.35 + 0.05;
  return (
    <group>
      <TissueWorld seed={2} />
      <Rim at={[0.2, 0.4, 0]} from={[-1.2, 2.6, -5]} />
      <Pill p={[-0.85, 0.5, -0.05]} rot={[0, 0.2, Math.PI / 2 + 0.1]} r={0.36} len={1.4} open={open} />
      <Granules t={t} t0={11.8} n={34} from={[-0.85, 0.75, -0.05]} to={[0.55, 0.04, 0.0]} spread={0.9} seed={7} size={0.04} />
      <Virus p={[-0.15, 0.55 + Math.sin(t * 0.9) * 0.05, 0.75]} t={t} s={e(t, 14.4, 0.6)} />
      {/* dividing bacterium: two daughters pinching apart, frozen and shrivelled once the drug hits */}
      <group position={[1.0, 0, 0]} rotation={[0, -0.3, 0]}>
        <Microbe t={t} p={[-0.62 - split, 0.36, 0]} seed={1} len={1.3} dead={hit * 0.75} />
        <Microbe t={t} p={[0.62 + split, 0.36, 0]} seed={2} len={1.3} dead={hit * 0.75} />
      </group>
      {colony(5, 12, 3.2, [0.5, 0, -3.2]).map((c, i) => (
        <Microbe key={i} t={t} p={c.p} rot={c.rot} seed={i + 4} dead={e(t, 18 + i * 0.3, 0.8)} />
      ))}
      <Motes t={t} pts={[[1.25, 1.7, 2.1], [-1.0, 1.35, 2.4], [0.95, 0.85, 2.5]]} />
    </group>
  );
};

// ---- 3. PETRI: 1928 lab desk; a generic scientist; the dish with mould and its clear zone; a Nobel medal.
/** Stack of closed spare petri dishes (glass shell + agar fill), slightly offset so the edges catch the key light. */
const DishStack: React.FC<{ p: V3; n: number }> = ({ p, n }) => (
  <group position={p}>
    {Array.from({ length: n }, (_, k) => (
      <group key={k} position={[((k * 7) % 3 - 1) * 0.006, 0.008 + k * 0.016, ((k * 5) % 3 - 1) * 0.005]} rotation={[0, k * 0.4, 0]}>
        <mesh geometry={geo("stackShell", () => new CylinderGeometry(0.062, 0.062, 0.015, 36))} material={mat("stackGlass", null, { color: "#dff3f6", roughness: 0.1, metalness: 0.1 })} castShadow receiveShadow />
        <mesh position={[0, -0.002, 0]} geometry={geo("stackAgar", () => new CylinderGeometry(0.056, 0.056, 0.008, 36))} material={mat("stackAgarM", null, { color: k % 2 ? "#EBC98A" : "#E2B86A", roughness: 0.4 })} />
      </group>
    ))}
  </group>
);

/** Erlenmeyer flask with coloured liquid. */
const Flask: React.FC<{ p: V3; s?: number; liquid: string }> = ({ p, s = 1, liquid }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.06, 0]} geometry={geo("erlBody", () => new CylinderGeometry(0.022, 0.07, 0.12, 24))} material={mat("erlGlass", null, { color: "#d8eef0", roughness: 0.08, metalness: 0.3 })} castShadow receiveShadow />
    <mesh position={[0, 0.027, 0]} geometry={geo("erlLiq", () => new CylinderGeometry(0.048, 0.067, 0.05, 24))} material={mat("erlLiqM", null, { color: liquid, roughness: 0.25 })} castShadow />
    <mesh position={[0, 0.15, 0]} geometry={geo("erlNeck", () => new CylinderGeometry(0.02, 0.022, 0.06, 18))} material={mat("erlGlass", null, { color: "#d8eef0", roughness: 0.08, metalness: 0.3 })} castShadow />
  </group>
);

/** Lidded specimen jar. */
const Jar: React.FC<{ p: V3; h?: number; lid: string; fill: string }> = ({ p, h = 0.12, lid, fill }) => (
  <group position={p}>
    <mesh position={[0, h / 2, 0]} geometry={geo(`jar${h}`, () => new CylinderGeometry(0.045, 0.045, h, 24))} material={mat("jarGlass", null, { color: "#dcecee", roughness: 0.1, metalness: 0.25 })} castShadow receiveShadow />
    <mesh position={[0, h * 0.32, 0]} geometry={geo(`jarFill${h}`, () => new CylinderGeometry(0.04, 0.04, h * 0.6, 24))} material={mat("jarFillM", null, { color: fill, roughness: 0.4 })} castShadow />
    <mesh position={[0, h + 0.01, 0]} geometry={geo("jarLid", () => new CylinderGeometry(0.048, 0.048, 0.022, 24))} material={mat("jarLidM", null, { color: lid, roughness: 0.5 })} castShadow />
  </group>
);

/** Layered back half of the lab: wall shelf of jars and flasks, cork board with pinned notes, and a busy back bench
 * (lamp, test-tube rack, flasks, dish stack, carton). Everything sits at a different depth so the low key light
 * throws shadows onto the wall. */
const TUBE_C = [ORANGE, TEAL, "#E85A7A", BLUE, "#F2C94C", TEAL];
const NOTES: { p: V3; c: string; rz: number; w: number; h: number }[] = [
  { p: [0.62, 1.2, -2.368], c: "#F6E7A8", rz: 0.08, w: 0.11, h: 0.13 },
  { p: [0.78, 1.08, -2.367], c: "#F4C6C0", rz: -0.12, w: 0.12, h: 0.1 },
  { p: [0.93, 1.19, -2.368], c: "#CDE8F2", rz: 0.05, w: 0.1, h: 0.12 },
  { p: [0.99, 1.04, -2.366], c: "#FFFFFF", rz: 0.15, w: 0.09, h: 0.09 },
  { p: [-0.3, 1.2, -2.372], c: "#F6E7A8", rz: -0.07, w: 0.12, h: 0.14 },
];
const LabDiorama: React.FC = () => {
  const steel = mat("steel", null, { color: "#cfd4d8", roughness: 0.25, metalness: 0.9 });
  const tubeGlass = mat("tubeGlass", null, { color: "#e4f4f6", roughness: 0.08, metalness: 0.25 });
  const rackM = mat("rackM", null, { color: "#E9E2D2", roughness: 0.6 });
  return (
    <group>
      {/* BG: lower wall shelf with brackets, jars, flask and bottles */}
      <mesh position={[0.4, 1.38, -2.27]} geometry={geo("wshelf", () => boxUV(2.1, 0.03, 0.26))} material={M.wood()} castShadow receiveShadow />
      {[-0.5, 1.3].map((x, i) => (
        <mesh key={i} position={[x, 1.32, -2.32]} geometry={geo("wbracket", () => boxUV(0.025, 0.1, 0.16))} material={M.wood()} castShadow />
      ))}
      <Jar p={[-0.36, 1.395, -2.27]} lid="#D8452F" fill="#F2C94C" />
      <Jar p={[-0.2, 1.395, -2.22]} h={0.09} lid="#2BB5A8" fill="#E85A7A" />
      <Flask p={[0.08, 1.395, -2.25]} liquid={TEAL} />
      <Bottle p={[0.36, 1.395, -2.28]} s={0.17} tint="#A8682A" rot={0.6} />
      <Bottle p={[0.52, 1.395, -2.22]} s={0.13} tint="#8F531C" rot={1.9} />
      <Jar p={[1.0, 1.395, -2.25]} h={0.14} lid="#3E8FC4" fill="#EBC98A" />
      <Jar p={[1.18, 1.395, -2.2]} h={0.08} lid="#F08A2C" fill="#BFE3D6" />
      {/* BG: cork board + pinned paper notes (no writing) */}
      <mesh position={[0.8, 1.13, -2.385]} geometry={geo("cork", () => boxUV(0.52, 0.34, 0.02))} material={mat("cork", null, { color: "#B9875A", roughness: 0.95 })} castShadow receiveShadow />
      {NOTES.map((n, i) => (
        <group key={i} position={n.p} rotation={[0, 0, n.rz]}>
          <mesh geometry={geo(`noteP${n.w}|${n.h}`, () => planeUV(n.w, n.h))} material={mat("noteM", null, { color: n.c, roughness: 0.9 })} castShadow receiveShadow />
          <mesh position={[0, n.h / 2 - 0.015, 0.006]} geometry={ball(0.009, 12)} material={mat("pinM", null, { color: i % 2 ? "#2B6FB3" : RED, roughness: 0.3 })} castShadow />
        </group>
      ))}
      {/* MG-back: desk lamp on the back bench */}
      <group position={[-0.28, 0.9, -1.95]} rotation={[0, 0.5, 0]}>
        <mesh position={[0, 0.01, 0]} geometry={geo("lampBase", () => new CylinderGeometry(0.055, 0.065, 0.02, 24))} material={mat("lampM", null, { color: "#E36B3B", roughness: 0.45 })} castShadow receiveShadow />
        <Rod a={[0, 0.02, 0]} b={[0.04, 0.3, 0]} r={0.008} material={steel} />
        <Rod a={[0.04, 0.3, 0]} b={[0.2, 0.34, 0]} r={0.008} material={steel} />
        <mesh position={[0.23, 0.31, 0]} rotation={[0, 0, -0.55]} geometry={geo("lampShade", () => new CylinderGeometry(0.02, 0.065, 0.09, 24))} material={mat("lampM", null, { color: "#E36B3B", roughness: 0.45 })} castShadow />
        <mesh position={[0.25, 0.27, 0]} geometry={ball(0.018, 12)} material={mat("bulb", null, { color: "#fff3c8", roughness: 0.2, emissive: "#ffd27a", emissiveIntensity: 1 })} />
      </group>
      {/* MG-back: test-tube rack with six coloured tubes */}
      <group position={[0.08, 0.9, -1.88]} rotation={[0, -0.15, 0]}>
        <mesh position={[0, 0.0075, 0]} geometry={geo("rackBase", () => boxUV(0.3, 0.015, 0.09))} material={rackM} castShadow receiveShadow />
        <mesh position={[0, 0.085, 0]} geometry={geo("rackTop", () => boxUV(0.3, 0.012, 0.09))} material={rackM} castShadow receiveShadow />
        {[-0.144, 0.144].map((x, i) => (
          <mesh key={i} position={[x, 0.045, 0]} geometry={geo("rackPost", () => boxUV(0.012, 0.08, 0.09))} material={rackM} castShadow />
        ))}
        {TUBE_C.map((c, k) => {
          const lq = 0.04 + ((k * 3) % 4) * 0.015;
          return (
            <group key={k} position={[-0.12 + k * 0.048, 0, 0]}>
              <mesh position={[0, 0.085, 0]} geometry={geo("ttube", () => new CylinderGeometry(0.011, 0.011, 0.15, 14))} material={tubeGlass} castShadow />
              <mesh position={[0, 0.015 + lq / 2, 0]} geometry={geo(`tliq${lq}`, () => new CylinderGeometry(0.0095, 0.0095, lq, 14))} material={mat("tliqM", null, { color: c, roughness: 0.3 })} castShadow />
            </group>
          );
        })}
      </group>
      <Flask p={[0.45, 0.9, -1.84]} liquid={ORANGE} />
      <Flask p={[0.63, 0.9, -2.06]} s={1.35} liquid="#7FB8E0" />
      <DishStack p={[0.88, 0.9, -1.84]} n={5} />
      <mesh position={[1.08, 1.0, -2.15]} rotation={[0, -0.3, 0]} geometry={geo("carton", () => boxUV(0.14, 0.2, 0.1))} material={mat("cartonM", null, { color: "#E8DCC4", roughness: 0.85 })} castShadow receiveShadow />
      <mesh position={[-0.05, 0.98, -2.12]} geometry={geo("beaker", () => new CylinderGeometry(0.05, 0.045, 0.16, 24))} material={tubeGlass} castShadow receiveShadow />
      {[0, 1, 2].map((k) => (
        <Rod key={k} a={[-0.05 + (k - 1) * 0.015, 0.95, -2.12]} b={[-0.05 + (k - 1) * 0.04, 1.12, -2.12 + (k - 1) * 0.02]} r={0.004} material={mat("swab", null, { color: "#f4efe4", roughness: 0.7 })} />
      ))}
    </group>
  );
};

const Petri: React.FC<{ t: number }> = ({ t }) => {
  const mould = 0.6 + 0.4 * e(t, 24.8, 2.5);
  const zone = 0.012 + 0.024 * e(t, 25.2, 3.5);
  const medal = e(t, 31.1, 0.8);
  return (
    <group>
      <LabRoom wall="#D3E3DA" />
      <Rim at={[0, 1.0, 0]} from={[2.0, 2.2, -4]} i={2.6} fill={0.25} />
      <pointLight position={[0.0, 1.5, 0.7]} intensity={1.2} distance={2.2} decay={0} color="#ffcf9a" />
      <Bench p={[0, 0, 0]} />
      <Bench p={[0.5, 0, -2.0]} w={4} d={0.7} />
      {/* back shelf with bottles */}
      <mesh position={[0.4, 1.75, -2.2]} geometry={geo("shelf1", () => boxUV(2.6, 0.03, 0.3))} material={M.wood()} castShadow receiveShadow />
      {[-0.6, -0.35, -0.1, 0.2, 0.5, 0.85, 1.15].map((x, i) => (
        <Bottle key={i} p={[x, 1.765, -2.2]} s={0.2 + (i % 3) * 0.03} tint={i % 2 ? "#8F531C" : "#A8682A"} rot={i} />
      ))}
      <LabDiorama />
      {/* microscope (procedural): box base, curved arm, stage, angled body tube, eyepiece, objective, focus knob */}
      <group position={[0.5, 0.9, -0.2]} rotation={[0, -0.5, 0]}>
        <mesh position={[0, 0.0125, 0]} geometry={geo("msBaseB", () => boxUV(0.14, 0.025, 0.19))} material={mat("msBody", null, { color: "#2c4a6b", roughness: 0.45 })} castShadow receiveShadow />
        <mesh position={[0, 0.035, 0.03]} geometry={geo("msLamp", () => new CylinderGeometry(0.022, 0.026, 0.02, 20))} material={mat("msLampM", null, { color: "#f6e7b0", roughness: 0.3, emissive: "#ffd27a", emissiveIntensity: 0.4 })} castShadow />
        <Rod a={[0, 0.025, -0.07]} b={[0, 0.17, -0.07]} r={0.02} material={mat("msBody", null, { color: "#2c4a6b", roughness: 0.45 })} />
        <Rod a={[0, 0.17, -0.07]} b={[0, 0.27, -0.045]} r={0.021} material={mat("msBody", null, { color: "#2c4a6b", roughness: 0.45 })} />
        <Rod a={[0, 0.27, -0.045]} b={[0, 0.31, 0.0]} r={0.02} material={mat("msBody", null, { color: "#2c4a6b", roughness: 0.45 })} />
        <mesh position={[0, 0.15, -0.07]} rotation={[0, 0, Math.PI / 2]} geometry={geo("msKnob", () => new CylinderGeometry(0.022, 0.022, 0.09, 20))} material={mat("msBlack", null, { color: "#22282c", roughness: 0.35, metalness: 0.6 })} castShadow />
        <mesh position={[0, 0.11, 0.02]} geometry={geo("msStageB", () => boxUV(0.13, 0.012, 0.11))} material={mat("msBlack", null, { color: "#22282c", roughness: 0.35, metalness: 0.6 })} castShadow receiveShadow />
        <mesh position={[0, 0.119, 0.025]} rotation={[-Math.PI / 2, 0, 0]} geometry={geo("msSlide", () => planeUV(0.075, 0.025))} material={mat("msSlideM", null, { color: "#e9f6f8", roughness: 0.15 })} />
        <Rod a={[0, 0.2, 0.035]} b={[0, 0.34, -0.025]} r={0.022} material={mat("msWhite", null, { color: "#eef0ec", roughness: 0.4 })} />
        <Rod a={[0, 0.34, -0.025]} b={[0, 0.385, -0.045]} r={0.014} material={mat("msBlack", null, { color: "#22282c", roughness: 0.35, metalness: 0.6 })} />
        <Rod a={[0, 0.2, 0.035]} b={[0, 0.15, 0.04]} r={0.01} material={mat("steel", null, { color: "#cfd4d8", roughness: 0.25, metalness: 0.9 })} />
      </group>
      {/* MG: stack of spare dishes on the front bench */}
      <DishStack p={[0.6, 0.9, 0.17]} n={3} />
      {/* notebook */}
      <mesh position={[-0.25, 0.903, 0.12]} rotation={[-Math.PI / 2, 0, 0.25]} geometry={geo("note", () => planeUV(0.21, 0.28))} material={M.paper()} receiveShadow />
      <Dish p={[0.15, 0.9, 0.04]} t={t} seed={5} zone={zone} colony="#EFE2B8" disc={false} mould={mould} />
      <Dish p={[0.36, 0.9, 0.2]} t={t} seed={6} zone={0} colony="#EFE2B8" disc={false} />
      {/* Nobel-style medal on a ribbon (generic, no inscription) */}
      <group position={[0.27, 0.9 + 0.012 * medal, 0.1]} rotation={[-Math.PI / 2 + 0.25, 0, 0]} scale={medal}>
        <mesh geometry={geo("medal", () => new CylinderGeometry(0.022, 0.022, 0.004, 40))} rotation={[Math.PI / 2, 0, 0]} material={mat("gold", null, { color: "#E3B341", roughness: 0.22, metalness: 1 })} castShadow />
        <mesh position={[0, 0.034, -0.001]} geometry={geo("ribbon", () => planeUV(0.02, 0.05))} material={mat("ribbon", null, { color: "#1F4E9A", roughness: 0.7, double: true })} />
      </group>
      {/* FG: out-of-focus round flask on a retort stand, lower-left of frame (DOF blurs it) */}
      <group position={[0.15, 1.08, 0.85]} scale={0.65}>
        <mesh geometry={ball(0.07, 28)} material={mat("flaskGlass", null, { color: "#d8eef0", roughness: 0.05, metalness: 0.35 })} />
        <mesh position={[0, -0.012, 0]} scale={[0.93, 0.6, 0.93]} geometry={ball(0.07, 28)} material={mat("flaskLiq", null, { color: "#E8A24A", roughness: 0.2, emissive: "#E8A24A", emissiveIntensity: 0.15 })} />
        <mesh position={[0, 0.1, 0]} geometry={geo("flaskNeck", () => new CylinderGeometry(0.018, 0.02, 0.09, 18, 1, true))} material={mat("flaskGlassD", null, { color: "#d8eef0", roughness: 0.05, metalness: 0.35, double: true })} />
        <Rod a={[0.0, 0.11, 0]} b={[0.1, 0.11, 0]} r={0.008} material={mat("steel", null, { color: "#cfd4d8", roughness: 0.25, metalness: 0.9 })} />
        <Rod a={[0.1, 0.2, 0]} b={[0.1, -1.62, 0]} r={0.011} material={mat("steel", null, { color: "#cfd4d8", roughness: 0.25, metalness: 0.9 })} />
      </group>
    </group>
  );
};

// ---- 4. DINDING: cutaway bacterium (quarter removed). Wall bricks laid in the growing seam; penicillin jams it;
// the seam cracks, the membrane bulges through and the cell bursts.
const CR = 0.85, CL = 3.2; // wall radius, cell length
const STR = CL - 2 * CR; // straight part
const capProfile = (r: number) => {
  const pts: Vector2[] = [];
  for (let i = 0; i <= 14; i++) {
    const a = -Math.PI / 2 + (i / 14) * (Math.PI / 2);
    pts.push(new Vector2(Math.max(1e-3, Math.cos(a) * r), -STR / 2 + Math.sin(a) * r));
  }
  for (let i = 0; i <= 14; i++) {
    const a = (i / 14) * (Math.PI / 2);
    pts.push(new Vector2(Math.max(1e-3, Math.cos(a) * r), STR / 2 + Math.sin(a) * r));
  }
  return pts;
};
/** 3/4 lathe shell: the quadrant facing +y,+z (after the group turns the axis to X) is removed. */
const shell34 = (r: number) => geo(`shell34${r}`, () => new LatheGeometry(capProfile(r), 64, Math.PI / 2, Math.PI * 1.5));
/** Half-stadium (cut face). sign +1: upper half (y>0), -1: lower half. */
const halfStadium = (r: number, sign: number) =>
  geo(`hst${r}|${sign}`, () => {
    const s = new Shape();
    const a = STR / 2 + r;
    s.moveTo(-a, 0);
    s.lineTo(a, 0);
    for (let i = 0; i <= 16; i++) {
      const th = (i / 16) * (Math.PI / 2);
      s.lineTo(STR / 2 + Math.cos(th) * r, sign * Math.sin(th) * r);
    }
    for (let i = 0; i <= 16; i++) {
      const th = Math.PI / 2 + (i / 16) * (Math.PI / 2);
      s.lineTo(-STR / 2 + Math.cos(th) * r, sign * Math.sin(th) * r);
    }
    const g = new ShapeGeometry(s, 4);
    const uv = g.getAttribute("uv");
    const pos = g.getAttribute("position");
    for (let i = 0; i < uv.count; i++) uv.setXY(i, pos.getX(i), pos.getY(i));
    return g;
  });
const BR_ROWS = 4, BR_COLS = 7;
const BRICKS = (() => {
  const out: { x: number; phi: number; col: number; row: number; seam: boolean; order: number }[] = [];
  let seamN = 0;
  for (let row = 0; row < BR_ROWS; row++)
    for (let col = 0; col < BR_COLS; col++) {
      const x = (col - (BR_COLS - 1) / 2) * 0.235 + (row % 2) * 0.06;
      const phi = Math.PI / 2 + 0.07 + row * 0.2;
      const seam = col === 3;
      out.push({ x, phi, col, row, seam, order: seam ? seamN++ : -1 });
    }
  return out;
})();
const DNA_CURVE = (() => {
  const q = rng(77);
  const pts: Vector3[] = [];
  for (let i = 0; i < 22; i++) {
    const k = i / 21;
    pts.push(new Vector3(-1.3 + k * 2.6 + (q() - 0.5) * 0.25, 0.09 + q() * 0.12, 0.18 + 0.5 * (0.5 + 0.5 * Math.sin(k * 11 + q())) * 0.9));
  }
  return new CatmullRomCurve3(pts);
})();
const RIBOS = (() => {
  const q = rng(91);
  return Array.from({ length: 34 }, () => [-1.6 + q() * 3.2, 0.075, 0.08 + q() * 0.62] as V3).filter((p) => Math.abs(p[0]) < STR / 2 + 0.55 - (p[2] > 0.5 ? 0.25 : 0));
})();

/** Holes punched in the brick band once penicillin jams the builders: each opens at t0 and grows to radius r. */
const HOLES: { x: number; ph: number; t0: number; r: number }[] = [
  { x: 0.03, ph: Math.PI / 2 + 0.37, t0: 40.3, r: 0.27 },
  { x: -0.48, ph: Math.PI / 2 + 0.55, t0: 41.0, r: 0.19 },
  { x: 0.52, ph: Math.PI / 2 + 0.2, t0: 41.6, r: 0.18 },
  { x: 0.3, ph: Math.PI / 2 + 0.85, t0: 42.1, r: 0.15 },
];
/** Bend a flat XY disc/ring onto the cylinder of radius R (axis X): local +Y is the outward normal. */
const conform = <G extends BufferGeometry>(g: G, R: number): G => {
  const p = g.getAttribute("position");
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i), v = p.getY(i);
    p.setXYZ(i, u, R * (Math.cos(v / R) - 1), -R * Math.sin(v / R));
  }
  g.computeVertexNormals();
  return g;
};

const Dinding: React.FC<{ t: number }> = ({ t }) => {
  const crack = e(t, 42.75, 1.6);
  const burst = e(t, 44.45, 0.9);
  const deflate = e(t, 44.6, 1.2);
  const bulge = e(t, 42.95, 1.4) * (1 - e(t, 44.4, 0.25));
  const deadK = e(t, 44.8, 1.0);
  const wallC = hexMix("#3A82B3", DEAD, deadK);
  const brickC = hexMix("#6AB0DC", DEAD, deadK);
  const sq = 1 - deflate * 0.28;
  return (
    <group>
      <TissueWorld seed={4} />
      <Rim at={[0, 0.4, 0]} from={[-2, 2.8, -5]} i={2.4} />
      <group position={[0, -CR * (1 - sq) * 0.9, 0]} rotation={[0, -0.62, 0]}>
        <group scale={[1, sq, 1 - deflate * 0.12]}>
          {/* outer wall shell (3/4), axis along X */}
          <group rotation={[0, 0, Math.PI / 2]}>
            <mesh geometry={shell34(CR)} material={M.wall(wallC)} castShadow receiveShadow />
          </group>
          {/* cut faces: floor (y=0, z>0) and back face (z=0, y>0), each layered wall / membrane / cytoplasm */}
          <group rotation={[-Math.PI / 2, 0, 0]}>
            <mesh geometry={halfStadium(CR, -1)} material={mat("cutWall", mesh({ cells: 8 }), { color: hexMix("#2C6A94", DEAD, deadK), roughness: 0.55, bump: 1.5, repeat: [4, 4] })} receiveShadow />
            <mesh position={[0, 0, 0.02]} geometry={halfStadium(CR - 0.07, -1)} material={mat("memb", null, { color: "#F2C94C", roughness: 0.35 })} receiveShadow />
            <mesh position={[0, 0, 0.04]} geometry={halfStadium(CR - 0.12, -1)} material={M.gel(hexMix("#BFE3D6", "#9c938c", deadK))} receiveShadow />
          </group>
          <group>
            <mesh geometry={halfStadium(CR, 1)} material={mat("cutWall", mesh({ cells: 8 }), { color: hexMix("#2C6A94", DEAD, deadK), roughness: 0.55, bump: 1.5, repeat: [4, 4] })} receiveShadow />
            <mesh position={[0, 0, 0.02]} geometry={halfStadium(CR - 0.07, 1)} material={mat("memb", null, { color: "#F2C94C", roughness: 0.35 })} receiveShadow />
            <mesh position={[0, 0, 0.04]} geometry={halfStadium(CR - 0.12, 1)} material={M.gel(hexMix("#BFE3D6", "#9c938c", deadK))} receiveShadow />
          </group>
          {/* contents resting on the cut floor */}
          <mesh geometry={geo("dna", () => new TubeGeometry(DNA_CURVE, 160, 0.045, 8, false))} material={mat("dnaM", null, { color: "#7B4FD0", roughness: 0.32, emissive: "#3a1f80", emissiveIntensity: 0.2 })} castShadow />
          {RIBOS.map((p, i) => (
            <mesh key={i} position={p} geometry={ball(0.035, 10)} material={mat("ribo", null, { color: "#C8487A", roughness: 0.4 })} castShadow />
          ))}
          <mesh position={[1.25, 0.1, 0.4]} rotation={[Math.PI / 2, 0, 0]} geometry={geo("plas", () => new TorusGeometry(0.14, 0.03, 10, 40))} material={mat("plasM", null, { color: "#E8483A", roughness: 0.3, emissive: "#E8483A", emissiveIntensity: 0.2 })} castShadow />
          {/* wall bricks on the visible top band; the middle column is the growing seam */}
          {BRICKS.map((b, i) => {
            let lay = 1;
            if (b.seam) lay = b.order < 3 ? e(t, 35.9 + b.order * 0.9, 0.6) : 0; // last seam slot stays open, penicillin takes it
            if (lay <= 0.001) return null;
            // bricks inside a growing hole pop loose: lift, tip and drop, then vanish so the hole reads as open
            let pop = 0;
            for (const h of HOLES) {
              const s = e(t, h.t0, 2.0);
              if (s < 0.01) continue;
              pop = Math.max(pop, clamp01((h.r * s + 0.06 - Math.hypot(b.x - h.x, (b.phi - h.ph) * CR)) / 0.1));
            }
            if (pop >= 0.999) return null;
            const side = Math.sign(b.col - 3) || 0;
            const pside = side || (i % 2 ? 1 : -1);
            const gap = crack * (0.06 + 0.1 * Math.exp(-Math.abs(b.col - 3) * 0.8)) * side;
            // burst: bricks slide off sideways and drop, never rising above y ~ 1.1 (keeps the top of frame clean)
            const fly = burst * (0.4 + ((i * 37) % 11) / 20);
            const r = CR + 0.04 + (1 - lay) * 0.6 + fly * 0.2 + pop * 0.3;
            const ph = b.phi;
            const y = Math.sin(ph) * r - fly * 0.35 - pop * pop * 0.4, z = Math.cos(ph) * r + fly * 0.25;
            return (
              <mesh key={i} position={[b.x + gap + fly * pside * 0.9 + pop * 0.15 * pside, y, z]} rotation={[ph - Math.PI / 2 + crack * side * 0.08 + fly * 1.3 + pop * 1.1, fly * 0.7 + pop * 0.6 * pside, crack * side * 0.1 + pop * 0.8 * pside]} geometry={geo("brick", () => boxUV(0.21, 0.07, 0.15))} material={M.brick(brickC)} castShadow receiveShadow scale={(1 - burst * 0.3) * (1 - 0.4 * pop)} />
            );
          })}
          {/* the holes: dark cut-out with a pale rim, growing over time, plus brick fragments tumbling out */}
          {HOLES.map((h, k) => {
            const s = e(t, h.t0, 2.0) * (1 - burst);
            if (s < 0.01) return null;
            const R0 = CR + 0.03;
            return (
              <group key={k} position={[h.x, Math.sin(h.ph) * R0, Math.cos(h.ph) * R0]} rotation={[Math.PI / 2 - h.ph, 0, 0]}>
                <mesh scale={[s, 1, s]} geometry={geo(`holeP${h.r}`, () => conform(new CircleGeometry(h.r, 40), R0))} material={mat("holeM", null, { color: "#16212b", roughness: 0.95 })} userData={{ noHull: true }} />
                <mesh position={[0, 0.006, 0]} scale={[s, 1, s]} geometry={geo(`holeR${h.r}`, () => conform(new RingGeometry(h.r * 0.92, h.r * 1.18, 40), R0 + 0.006))} material={mat("holeRim", null, { color: CREAM, roughness: 0.7 })} userData={{ noHull: true }} />
                {[0, 1, 2].map((j) => {
                  const appear = e(t, h.t0 + 0.3, 0.3) * (1 - e(t, h.t0 + 2.2 + j * 0.3, 0.5));
                  if (appear < 0.01) return null;
                  const fall = e(t, h.t0 + 0.4 + j * 0.3, 1.4);
                  const ang = j * 2.1 + k;
                  return (
                    <mesh key={j} position={[Math.cos(ang) * h.r * 1.25, 0.04 + 0.12 * fall, Math.sin(ang) * h.r * 1.25 - 0.45 * fall]} rotation={[0.5 + fall * 2.2, ang, 0.4 + fall * 1.5]} scale={appear} geometry={geo("brickFrag", () => boxUV(0.07, 0.045, 0.06))} material={M.brick(brickC)} castShadow />
                  );
                })}
              </group>
            );
          })}
          {/* penicillin molecules dropping into the open seam slot and onto the seam */}
          {[0, 1, 2].map((k) => {
            const a = e(t, 39.15 + k * 0.45, 1.1);
            const b = BRICKS.find((q) => q.seam && q.order === 2 + (k === 2 ? 1 : 0)) ?? BRICKS[3];
            const ph = b.phi + (k === 1 ? 0.2 : 0);
            const r0 = CR + 0.12 + (1 - a) * 1.2 + burst * 0.15;
            return <Pen key={k} p={[b.x + (k - 1) * 0.06, Math.sin(ph) * r0 + (1 - a) * 0.6, Math.cos(ph) * r0]} rot={[ph, 0.4 * k, 0.3]} s={0.85} vis={a} />;
          })}
          {/* membrane bulging through the cracked seam */}
          {bulge > 0.01 ? <mesh position={[0, Math.sin(Math.PI / 2 + 0.35) * (CR + 0.05), Math.cos(Math.PI / 2 + 0.35) * (CR + 0.05)]} scale={bulge * 0.42} geometry={ball(1, 32)} material={mat("membB", gel(), { color: "#F2C94C", roughness: 0.3, bump: 1, repeat: [2, 2] })} castShadow /> : null}
          {/* burst blebs */}
          {burst > 0.01
            ? Array.from({ length: 9 }, (_, k) => {
                const a = (k / 9) * Math.PI * 2;
                const d = 0.3 + burst * 0.8;
                return <mesh key={k} position={[Math.cos(a) * d * 0.9, CR * 0.8 + Math.sin(a) * d * 0.22, -0.1 + Math.sin(a * 2) * 0.3]} scale={(1 - burst * 0.6) * 0.09} geometry={ball(1, 14)} material={mat("bleb", gel(), { color: "#BFE3D6", roughness: 0.35, repeat: [1, 1] })} castShadow />;
              })
            : null}
        </group>
      </group>
      <Motes t={t} pts={[[1.6, 2.2, 2.6], [-1.3, 1.7, 2.9], [1.1, 1.2, 3.2]]} />
    </group>
  );
};

// ---- 5. MUTAN: penicillin reaches a colony; blue cells die one by one; the thick-walled orange cell survives and divides.
const KIDS: V3[] = [[0.3, 0, 0.45], [1.35, 0, 0.75], [-0.6, 0, 1.25], [0.55, 0, 1.6], [1.6, 0, 1.75], [-0.75, 0, 0.1], [0.05, 0, 2.55], [1.2, 0, 2.7]];
const Mutan: React.FC<{ t: number }> = ({ t }) => {
  const blues = useMemo(() => colony(12, 21, 2.4, [0.1, 0, 0.6]).filter((c) => !KIDS.slice(0, 1).some((k) => Math.hypot(k[0] - c.p[0], k[2] - c.p[2]) < 0.95)), []);
  const gen = t < 53.9 ? 1 : t < 54.4 ? 2 : t < 54.9 ? 4 : 8;
  const genT = [0, 53.9, 54.4, 54.9];
  const pens = useMemo(() => {
    const q = rng(55);
    return Array.from({ length: 12 }, () => ({ p: [-1.6 + q() * 3.6, 0.9 + q() * 0.9, -0.8 + q() * 2.8] as V3, r: q() * 6, d: q() }));
  }, []);
  return (
    <group>
      <TissueWorld seed={5} />
      <Rim at={[0.3, 0.4, 0.4]} from={[1.8, 2.6, -5]} />
      {blues.map((c, i) => {
        const ki = KIDS.slice(1, gen).some((k) => Math.hypot(k[0] - c.p[0], k[2] - c.p[2]) < 0.8);
        const dead = e(t, 51.9 + (i % 6) * 0.25 + Math.floor(i / 6) * 0.12, 0.5);
        return ki && dead > 0.95 ? null : <Microbe key={i} t={t} p={c.p} rot={c.rot} seed={i} dead={dead} grow={c.s * (ki ? 1 - e(t, 53.8, 0.3) : 1)} />;
      })}
      {KIDS.slice(0, gen).map((k, i) => {
        const born = i === 0 ? 1 : e(t, genT[Math.ceil(Math.log2(i + 1))] ?? 54.9, 0.45);
        const parent = KIDS[i === 0 ? 0 : i - (i >= 4 ? 4 : i >= 2 ? 2 : 1)];
        const p: V3 = [mix(parent[0], k[0], born), 0.43, mix(parent[2], k[2], born)];
        return <Microbe key={"k" + i} t={t} p={p} rot={0.4 + i * 0.7} seed={30 + i} color={ORANGE} mutant={1} grow={0.55 + 0.45 * born} glow={win(t, 48.4, 51.8, 0.5) * (i === 0 ? 0.7 : 0)} />;
      })}
      {pens.map((m, i) => {
        const a = e(t, 46.2 + m.d * 2.5, 1.5);
        const drift = (t - 46) * 0.05;
        return <Pen key={i} p={[m.p[0], m.p[1] - a * 0.25 - drift * 0.4, m.p[2]]} rot={[m.r + t * 0.3, m.r, t * 0.2]} s={1.1} vis={a * (1 - e(t, 55.6, 0.5))} />;
      })}
      <Motes t={t} pts={[[1.35, 1.75, 3.0], [-1.1, 1.3, 3.2], [-0.9, 2.0, 2.6]]} />
    </group>
  );
};

// ---- 6. PLASMID: an orange donor passes a red DNA ring along a bridge to a blue cell; enzymes cut penicillin;
// the receiver turns orange with a thick wall.
/** Arched pilus bridge from the donor's flank (x -0.5 cell, r 0.3) over the gap into the receiver's flank. */
const PILUS = new CatmullRomCurve3([
  new Vector3(-0.24, 0.42, 0.04),
  new Vector3(-0.14, 0.56, 0.02),
  new Vector3(0, 0.62, -0.02),
  new Vector3(0.14, 0.56, -0.06),
  new Vector3(0.24, 0.42, -0.08),
]);
const Plasmid: React.FC<{ t: number }> = ({ t }) => {
  // Two cells side by side (long axes running into depth) so both fit the 9:16 frame; a glowing pilus bridges the gap
  // from the first frame and the red plasmid ring slides along it, threaded on the tube, into the blue cell.
  const donor: V3 = [-0.5, 0.3, 0.05], recv: V3 = [0.5, 0.3, -0.1];
  const travel = clamp01((t - 55.9) / 5.0);
  const turn = e(t, 65.1, 1.6);
  const tint = Math.max(e(t, 61.5, 1.2) * 0.5, turn);
  const into = e(t, 61.2, 0.6); // ring disappears into the receiver
  // ring rides the arched pilus: position from the curve, torus axis (local Z) aligned with the tangent
  const u = sm(travel);
  const ringP = PILUS.getPointAt(u);
  const ringR = new Euler().setFromQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0, 0, 1), PILUS.getTangentAt(u).normalize()));
  return (
    <group>
      <TissueWorld seed={6} />
      <Rim at={[0, 0.5, 0]} from={[-1.4, 2.6, -5]} i={2.6} />
      <pointLight position={[-0.9, 1.6, 1.6]} intensity={0.9} distance={4} decay={0} color="#ffd9b0" />
      <Microbe t={t} p={donor} rot={Math.PI / 2 + 0.12} len={1.5} r={0.3} color={ORANGE} mutant={1} seed={3} />
      <Microbe t={t} p={recv} rot={Math.PI / 2 - 0.1} len={1.5} r={0.3} color={hexMix(BLUE, ORANGE, tint)} mutant={turn} seed={4} glow={Math.max(win(t, 65.1, 68.3, 0.6) * 0.5, win(t, 61.3, 63.0, 0.4) * 0.35)} />
      {/* pilus bridge: translucent glowing tube between the cells */}
      <mesh geometry={geo("pilusTube", () => new TubeGeometry(PILUS, 64, 0.035, 10, false))} material={mat("pilusG", skin(), { color: "#F4C064", roughness: 0.3, repeat: [1, 1], emissive: "#F0A030", emissiveIntensity: 0.5 })} castShadow userData={{ noHull: true }} />
      {/* anchor collars where the bridge plugs into each cell */}
      {[0, 1].map((k) => (
        <mesh key={k} position={PILUS.getPointAt(k)} geometry={ball(0.06, 16)} material={mat("pilusG", skin(), { color: "#F4C064", roughness: 0.3, repeat: [1, 1], emissive: "#F0A030", emissiveIntensity: 0.5 })} castShadow />
      ))}
      {into < 0.99 ? (
        <group position={ringP} rotation={ringR} scale={1 - into}>
          <mesh geometry={geo("plasRingG", () => new TorusGeometry(0.11, 0.038, 14, 44))} rotation={[0, 0, t * 2]} material={mat("plasGold", null, { color: "#FFC23A", roughness: 0.25, metalness: 0.2, emissive: "#FFB020", emissiveIntensity: 0.9 })} castShadow />
          <pointLight intensity={0.8} distance={0.9} decay={0} color="#ffc060" />
        </group>
      ) : null}
      {/* enzymes (green "cutters") meet penicillin molecules near the receiver and split them */}
      {[0, 1, 2].map((k) => {
        const on = e(t, 62.85 + k * 0.5, 0.5) * (1 - e(t, 67.6, 0.5));
        const cut = e(t, 63.4 + k * 0.5, 0.5);
        const base: V3 = [0.7 + k * 0.2, 0.95 + (k % 2) * 0.25, 0.45 - k * 0.15];
        return (
          <group key={k}>
            <Pen p={[base[0] + 0.32, base[1] + 0.05, base[2]]} rot={[0.3, k, 0.2]} split={cut} vis={on} s={0.9} />
            {on > 0.01 ? (
              <mesh position={[base[0] + 0.05 - cut * 0.05, base[1], base[2]]} rotation={[0, 0, Math.sin(t * 8 + k) * 0.15]} scale={on} geometry={geo("enz", () => new SphereGeometry(0.13, 24, 16, 0.5, Math.PI * 2 - 1.0))} material={mat("enzM", gel(), { color: "#59C36A", roughness: 0.35, double: true, repeat: [1, 1] })} castShadow />
            ) : null}
          </group>
        );
      })}
      {colony(5, 33, 3.2, [0, 0, -3.6]).map((c, i) => (
        <Microbe key={i} t={t} p={c.p} rot={c.rot} seed={i + 9} color={i === 2 ? ORANGE : BLUE} mutant={i === 2 ? 1 : 0} />
      ))}
      <Motes t={t} pts={[[1.3, 1.7, 2.9], [-1.25, 1.2, 2.8], [-0.7, 2.0, 2.3]]} />
    </group>
  );
};

// ---- 7. DATA: disc-diffusion test, six dishes; five show a clear zone round the drug disc, one is resistant (orange,
// no zone) and spreads. A blister pack with pills left in it slides in.
const DISHES: { p: V3; res: boolean }[] = [
  { p: [-0.08, 0.9, -0.17], res: false }, { p: [0.08, 0.9, -0.17], res: true },
  { p: [-0.08, 0.9, -0.02], res: false }, { p: [0.08, 0.9, -0.02], res: false },
  { p: [-0.08, 0.9, 0.13], res: false }, { p: [0.08, 0.9, 0.13], res: false },
];
const Data: React.FC<{ t: number }> = ({ t }) => {
  const blister = e(t, 76.2, 0.9);
  const spread = e(t, 78.3, 3.0);
  return (
    <group>
      <LabRoom wall="#D3E3DA" />
      <Rim at={[0, 0.9, 0]} from={[1.2, 1.6, -3]} i={1.5} fill={0.2} />
      <Bench p={[0, 0, -0.05]} w={2.0} d={0.8} />
      {DISHES.map((d, i) => (
        <Dish key={i} p={d.p} t={t} seed={10 + i} zone={d.res ? 0 : 0.022 + (i % 3) * 0.004} colony={d.res ? ORANGE : "#EADDB0"} grow={d.res ? 1 + spread * 0.5 : 1} />
      ))}
      {/* blister pack: 10 pockets, 3 still full */}
      <group position={[mix(-0.35, -0.02, blister), 0.902, 0.27]} rotation={[0, 0.2, 0]}>
        <mesh rotation={[-Math.PI / 2, 0, 0]} geometry={geo("blister", () => planeUV(0.13, 0.06))} material={M.foil()} receiveShadow castShadow />
        {Array.from({ length: 10 }, (_, k) => {
          const x = -0.05 + (k % 5) * 0.025, z = -0.012 + Math.floor(k / 5) * 0.024;
          const full = k === 3 || k === 4 || k === 9;
          return (
            <group key={k} position={[x, 0, z]}>
              <mesh scale={[1, full ? 0.6 : 0.25, 1]} geometry={ball(0.0095, 14)} material={mat("bubble", null, { color: full ? "#f4f1ec" : "#c9ced2", roughness: 0.15, metalness: full ? 0 : 0.5 })} castShadow />
              {full ? <mesh scale={[1.35, 0.5, 0.75]} position={[0, 0.002, 0]} geometry={ball(0.007, 12)} material={mat("tab", null, { color: RED, roughness: 0.3 })} /> : null}
            </group>
          );
        })}
      </group>
      {/* gloved-hand stand-in: a pipette resting by the dishes */}
      <Rod a={[0.2, 0.905, -0.25]} b={[0.31, 0.92, 0.05]} r={0.006} material={mat("pip", null, { color: "#e9eef0", roughness: 0.2 })} />
      {/* FG: blurred flask at the edge */}
      <mesh position={[-0.25, 1.08, 0.48]} geometry={geo("flask", () => new CylinderGeometry(0.03, 0.06, 0.16, 24))} material={mat("flaskM", null, { color: "#9fd8cf", roughness: 0.1, metalness: 0.1 })} />
    </group>
  );
};

// ---- 8. PAYOFF + OUTRO: pharmacy shelf (many old bottles, two new teal ones), then the sink corner with soap,
// running water and a prescription.
const SINK = staticFile("models/scrub-sink-station-3cefec.glb");
/** Stylized procedural hand: fingers along local +Y, palm normal local +Z, forearm toward local -Y. */
const Hand: React.FC<{ p: V3; rot: V3; thumbX: number; wash: number; t: number }> = ({ p, rot, thumbX, wash, t }) => {
  const sk = mat("handSkin", skin(), { color: "#E0A07A", roughness: 0.5, bump: 0.6, repeat: [2, 2] });
  const lens = [0.062, 0.068, 0.064, 0.05];
  return (
    <group position={p} rotation={rot}>
      {/* palm: flattened ellipsoid */}
      <mesh scale={[0.044, 0.054, 0.02]} geometry={ball(1, 24)} material={sk} castShadow />
      {/* four two-segment fingers, curled toward the palm (+X rotation tips them to +Z) */}
      {lens.map((L, i) => {
        const pl = L * 0.55, dl = L * 0.45;
        return (
          <group key={i} position={[thumbX * (0.027 - i * 0.018), 0.048, 0]} rotation={[0.2, 0, thumbX * (i - 1.5) * -0.05]}>
            <mesh position={[0, pl / 2, 0]} geometry={geo(`fingP${pl}`, () => new CapsuleGeometry(0.0095, pl, 4, 10))} material={sk} castShadow />
            <group position={[0, pl, 0]} rotation={[0.45, 0, 0]}>
              <mesh position={[0, dl / 2, 0]} geometry={geo(`fingD${dl}`, () => new CapsuleGeometry(0.0088, dl, 4, 10))} material={sk} castShadow />
            </group>
          </group>
        );
      })}
      {/* thumb: two segments from the heel of the palm */}
      <group position={[thumbX * 0.038, -0.01, 0.008]} rotation={[0.3, 0, -thumbX * 0.7]}>
        <mesh position={[0, 0.018, 0]} geometry={geo("thumbP", () => new CapsuleGeometry(0.012, 0.03, 4, 10))} material={sk} castShadow />
        <group position={[0, 0.036, 0]} rotation={[0.35, 0, 0]}>
          <mesh position={[0, 0.014, 0]} geometry={geo("thumbD", () => new CapsuleGeometry(0.0105, 0.024, 4, 10))} material={sk} castShadow />
        </group>
      </group>
      {/* wrist, forearm and sleeve with a cuff */}
      <mesh position={[0, -0.1, 0]} geometry={geo("wrist", () => new CapsuleGeometry(0.027, 0.08, 4, 14))} material={sk} castShadow />
      <mesh position={[0, -0.22, 0]} geometry={geo("sleeve14", () => new CylinderGeometry(0.04, 0.042, 0.14, 20))} material={mat("sleeve", null, { color: "#3a6ea5", roughness: 0.8 })} castShadow />
      <mesh position={[0, -0.15, 0]} geometry={geo("cuff", () => new CylinderGeometry(0.043, 0.043, 0.02, 20))} material={mat("cuffM", null, { color: "#F2ECE2", roughness: 0.7 })} castShadow />
      {Array.from({ length: 7 }, (_, k) => (
        <mesh key={k} position={[thumbX * (0.03 - (k % 4) * 0.02), 0.02 + ((k * 3) % 5) * 0.02, 0.016 + (k % 2) * 0.004]} scale={wash * (0.008 + (k % 3) * 0.004) * (1 + 0.15 * Math.sin(t * 6 + k))} geometry={ball(1, 12)} material={mat("foam", null, { color: "#ffffff", roughness: 0.25, emissive: "#ffffff", emissiveIntensity: 0.1 })} />
      ))}
    </group>
  );
};

const AMBERS = ["#8F531C", "#A36424", "#7E4A1A"];
/** Shelf-local bottle slots: back and front rows on the two lower boards, staggered in X and Z. */
const SHELF_BOTTLES: { p: V3; s: number }[] = [
  ...[-0.44, -0.22, 0.02, 0.24, 0.45].map((x, i) => ({ p: [x, 1.1025, -0.12] as V3, s: [0.2, 0.22, 0.18, 0.21, 0.19][i] })),
  ...[-0.34, -0.1, 0.13, 0.36].map((x, i) => ({ p: [x, 1.1025, 0.08 + (i % 2) * 0.03] as V3, s: [0.16, 0.18, 0.15, 0.17][i] })),
  ...[-0.43, -0.2, 0.38].map((x, i) => ({ p: [x, 1.4425, -0.12 + (i % 2) * 0.02] as V3, s: [0.21, 0.19, 0.2][i] })),
  ...[-0.32, -0.08, 0.42].map((x, i) => ({ p: [x, 1.4425, 0.07 + (i % 2) * 0.03] as V3, s: [0.17, 0.15, 0.16][i] })),
];
const ShelfAndSink: React.FC<{ t: number }> = ({ t }) => {
  const wash = win(t, 90.4, 96.5, 0.4);
  const newGlow = win(t, 86.2, 88.6, 0.5);
  const C: V3 = [3.12, 0.99, -0.36];
  const rub = 0.012 * Math.sin(t * 10) * wash;
  const dir: V3 = [0, -0.35, -0.936]; // world direction the fingers point
  const chrome = mat("chrome", null, { color: "#e8ecf0", roughness: 0.12, metalness: 1 });
  const waterM = mat("water", null, { color: "#d8f2fb", roughness: 0.05, metalness: 0.3, emissive: "#9fd8f0", emissiveIntensity: 0.35 });
  return (
    <group>
      <LabRoom wall="#E7DCC8" />
      <Rim at={[0, 1.3, -0.95]} from={[1.6, 1.8, -3]} color="#ffe8c8" i={2.4} fill={0.2} />
      <pointLight position={[-0.45, 1.9, 0.5]} intensity={1.1} distance={2.6} decay={0} color="#ffd6a0" />
      <Bench p={[0, 0, -0.75]} w={2.2} d={0.6} />
      {/* deep shelf unit turned toward the camera: thick boards, side uprights, back panel, staggered bottle rows */}
      <group position={[0, 0, -0.95]} rotation={[0, 0.32, 0]}>
        {[1.08, 1.42, 1.72].map((y, i) => (
          <mesh key={i} position={[0, y, 0]} geometry={geo("board42", () => boxUV(1.16, 0.045, 0.42))} material={M.wood()} castShadow receiveShadow />
        ))}
        {[-0.6, 0.6].map((x, i) => (
          <mesh key={i} position={[x, 1.4, 0]} geometry={geo("upright42", () => boxUV(0.045, 0.71, 0.42))} material={M.wood()} castShadow receiveShadow />
        ))}
        <mesh position={[0, 1.4, -0.2]} geometry={geo("shelfBack", () => boxUV(1.16, 0.69, 0.02))} material={M.plaster("#D8C8A8")} castShadow receiveShadow />
        {SHELF_BOTTLES.map((q, k) => (
          <Bottle key={k} p={q.p} s={q.s} tint={AMBERS[k % 3]} rot={k * 0.9} />
        ))}
        <Bottle p={[0.098, 1.4425, 0.085]} s={0.2} tint={TEAL} emissive={TEAL} ei={0.1 + 0.3 * newGlow} />
        {/* top board: cartons and one tall bottle */}
        <mesh position={[-0.36, 1.8025, -0.05]} rotation={[0, 0.2, 0]} geometry={geo("shCarton", () => boxUV(0.16, 0.13, 0.12))} material={mat("cartonM", null, { color: "#E8DCC4", roughness: 0.85 })} castShadow receiveShadow />
        <mesh position={[-0.17, 1.7825, 0.02]} rotation={[0, -0.25, 0]} geometry={geo("shCarton2", () => boxUV(0.12, 0.09, 0.1))} material={mat("cartonB", null, { color: "#CDE8F2", roughness: 0.85 })} castShadow receiveShadow />
        <Bottle p={[0.3, 1.7425, -0.06]} s={0.2} tint="#7E4A1A" rot={2.2} />
      </group>
      {newGlow > 0.01 ? <pointLight position={[0.12, 1.55, -0.75]} intensity={0.7 * newGlow} distance={0.8} decay={0} color="#6fe8d6" /> : null}
      {/* resistant dish on the counter in front of the shelf */}
      <Dish p={[-0.1, 0.9, -0.55]} t={t} seed={13} zone={0} colony={ORANGE} grow={1.3} />
      {/* sink corner (x ~ 3): tiled splashback, brushed counter, ceramic basin, chrome faucet */}
      <mesh position={[3.15, 1.5, -1.38]} geometry={geo("sinkTile", () => planeUV(1.6, 1.2))} material={M.tile()} receiveShadow />
      <group position={[3.15, 0, -0.75]}>
        <AssetModel src={SINK} size={1.3} ground roughness={0.3} tint="#e8ecee" metalness={0.5} />
      </group>
      <mesh position={[2.6, 0.88, -0.45]} geometry={geo("counter", () => boxUV(0.9, 0.04, 0.7))} material={mat("brushed", plaster({ seed: 61, rough: 0.6 }), { color: "#c9ced2", repeat: [6, 0.3], roughness: 0.32, metalness: 0.85, bump: 0.3 })} castShadow receiveShadow />
      <mesh position={[2.6, 0.43, -0.45]} geometry={geo("counterBox", () => boxUV(0.86, 0.86, 0.62, 0.2))} material={M.wood()} castShadow receiveShadow />
      <mesh position={[2.65, 0.912, -0.62]} rotation={[-Math.PI / 2, 0, 0.3]} geometry={geo("rx", () => planeUV(0.15, 0.2))} material={M.paper()} receiveShadow />
      <Bottle p={[2.45, 0.9, -0.45]} s={0.15} tint="#A36424" rot={0.3} />
      <Rod a={[3.12, 0.9, -0.62]} b={[3.12, 1.17, -0.62]} r={0.016} material={chrome} />
      <Rod a={[3.12, 1.17, -0.62]} b={[3.12, 1.15, -0.42]} r={0.013} material={chrome} />
      <Rod a={[3.12, 1.155, -0.42]} b={[3.12, 1.13, -0.42]} r={0.015} material={chrome} />
      {/* soap on a chrome dish beside the hands, with foam on top */}
      <Rod a={[3.245, 0.75, -0.34]} b={[3.245, 0.905, -0.34]} r={0.008} material={chrome} />
      <mesh position={[3.245, 0.91, -0.34]} geometry={geo("soapDish", () => new CylinderGeometry(0.055, 0.05, 0.01, 24))} material={chrome} castShadow receiveShadow />
      <group position={[3.245, 0.932, -0.34]} rotation={[0, 0.4, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} scale={[0.55, 1, 1.4]} geometry={geo("soapBar", () => new CapsuleGeometry(0.03, 0.04, 6, 16))} material={mat("soap", gel(), { color: "#BFE8E0", roughness: 0.3, repeat: [1, 1] })} castShadow receiveShadow />
        {Array.from({ length: 5 }, (_, k) => (
          <mesh key={k} position={[-0.03 + k * 0.015, 0.018 + (k % 2) * 0.004, ((k * 3) % 5 - 2) * 0.008]} scale={0.007 + (k % 3) * 0.003} geometry={ball(1, 12)} material={mat("foam", null, { color: "#ffffff", roughness: 0.25, emissive: "#ffffff", emissiveIntensity: 0.1 })} />
        ))}
      </group>
      {/* two hands lathering under the stream */}
      <Hand p={[C[0] - 0.022, C[1] + dir[1] * rub, C[2] + dir[2] * rub]} rot={[-1.93, Math.PI / 2, 0]} thumbX={-1} wash={wash} t={t} />
      <Hand p={[C[0] + 0.022, C[1] - dir[1] * rub, C[2] - dir[2] * rub]} rot={[-1.93, -Math.PI / 2, 0]} thumbX={1} wash={wash} t={t + 1.3} />
      {wash > 0.01 ? (
        <group>
          <mesh position={[3.12, 1.075, -0.42]} scale={[1, wash, 1]} geometry={geo("streamA", () => new CylinderGeometry(0.008, 0.011, 0.11, 12))} material={waterM} />
          <mesh position={[3.12, 0.92, -0.43]} scale={[1, wash, 1]} geometry={geo("streamB", () => new CylinderGeometry(0.009, 0.006, 0.1, 12))} material={waterM} />
          {Array.from({ length: 6 }, (_, k) => {
            const ph = (t * 1.6 + k / 6) % 1;
            return <mesh key={k} position={[3.12 + Math.sin(k * 2) * 0.035, 0.96 - ph * 0.12, -0.42 + Math.cos(k * 3) * 0.025]} scale={wash * 0.006} geometry={ball(1, 10)} material={waterM} />;
          })}
        </group>
      ) : null}
      <pointLight position={[3.6, 1.7, 0.4]} intensity={1.2} distance={2.4} decay={0} color="#ffd8a8" />
      <Rim at={C} from={[-1.4, 1.6, -2.2]} i={2.2} />
    </group>
  );
};

export const SCENES: Record<SceneId, React.FC<{ t: number }>> = {
  hook: Hook,
  obat: Obat,
  petri: Petri,
  dinding: Dinding,
  mutan: Mutan,
  plasmid: Plasmid,
  data: Data,
  payoff: ShelfAndSink,
  outro: ShelfAndSink,
};

/** Scene start helper (kept for overlay timing). */
export const sceneStart = (id: SceneId) => span(id).start;
// PlaneGeometry import keeps tree-shaking honest for consumers that extend these sets.
void PlaneGeometry;
