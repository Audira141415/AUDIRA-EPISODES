// NEKAT crowd layout — where hundreds of creatures go without passing through each other or the set. Pure TypeScript.
//   scatter(): one layer on a floor (oriented-rectangle footprints, separating-axis test, exclusion zones)
//   Pile:      a height-map "drop": each creature lands on the highest thing under its footprint (ground, set pieces,
//              other creatures, a lying person) and stamps its own top surface in — stacks never interpenetrate.
//   row():     along a ledge (fence top, bench); slope(): on a tilted plane (a roof).
// Footprints and top surfaces come from the species data (species.ts › shapeOf). Everything is seeded: the same layout
// on every frame and in every render tab.
import { hash, rng, type V3 } from "./math.ts";
import { SPECIES, shapeOf } from "./species.ts";

export type Inst = {
  p: V3;
  yaw: number;
  pose: number;
  s?: number;
  pitch?: number;
  roll?: number;
  squash?: number;
  eye?: number;
  seed: number;
  wag?: number;
};

type Rect = { c: [number, number]; ax: [number, number]; az: [number, number]; hx: number; hz: number };
export const rectOf = (sp: string, pose: number, x: number, z: number, yaw: number, s = 1, pad = 0.012): Rect => {
  const f = shapeOf(sp, pose).foot;
  const c = Math.cos(yaw), sn = Math.sin(yaw);
  const ax: [number, number] = [c, -sn], az: [number, number] = [sn, c];
  return { c: [x + (ax[0] * f.cx + az[0] * f.cz) * s, z + (ax[1] * f.cx + az[1] * f.cz) * s], ax, az, hx: f.hx * s + pad, hz: f.hz * s + pad };
};
const overlap = (a: Rect, b: Rect) => {
  const d: [number, number] = [b.c[0] - a.c[0], b.c[1] - a.c[1]];
  for (const axis of [a.ax, a.az, b.ax, b.az]) {
    const proj = (r: Rect) => r.hx * Math.abs(r.ax[0] * axis[0] + r.ax[1] * axis[1]) + r.hz * Math.abs(r.az[0] * axis[0] + r.az[1] * axis[1]);
    if (Math.abs(d[0] * axis[0] + d[1] * axis[1]) > proj(a) + proj(b)) return false;
  }
  return true;
};

export type Zone = { kind: "circle"; c: [number, number]; r: number } | { kind: "rect"; x0: number; x1: number; z0: number; z1: number };
const inZone = (r: Rect, zones: Zone[]) =>
  zones.some((z) => {
    if (z.kind === "circle") return Math.hypot(r.c[0] - z.c[0], r.c[1] - z.c[1]) < z.r + Math.max(r.hx, r.hz) * 0.85;
    const ex = Math.abs(r.ax[0]) * r.hx + Math.abs(r.az[0]) * r.hz;
    const ez = Math.abs(r.ax[1]) * r.hx + Math.abs(r.az[1]) * r.hz;
    return r.c[0] + ex > z.x0 && r.c[0] - ex < z.x1 && r.c[1] + ez > z.z0 && r.c[1] - ez < z.z1;
  });
export const pointInZones = (x: number, z: number, zones: Zone[], pad = 0) =>
  zones.some((q) => (q.kind === "circle" ? Math.hypot(x - q.c[0], z - q.c[1]) < q.r + pad : x > q.x0 - pad && x < q.x1 + pad && z > q.z0 - pad && z < q.z1 + pad));

export type ScatterOpts = {
  sp: string;
  x0: number; x1: number; z0: number; z1: number; n: number; seed: number; y?: number;
  avoid?: Zone[]; facing?: number; yawJitter?: number; altShare?: number; s?: number; tries?: number;
  /** already-placed creatures to keep clear of */
  existing?: Inst[];
  /** sort candidates nearest this point first (fills outward from it) */
  near?: [number, number];
};
/** One non-overlapping layer in a rectangle. Returns as many as fit (≤ n). */
export const scatter = (o: ScatterOpts): Inst[] => {
  const r = rng(o.seed);
  const out: Inst[] = [];
  const rects: Rect[] = (o.existing ?? []).map((c) => rectOf(o.sp, c.pose, c.p[0], c.p[2], c.yaw, c.s ?? 1));
  const tries = o.tries ?? o.n * 40;
  const alt = o.altShare ?? SPECIES[o.sp].altShare;
  const cand: [number, number][] = [];
  for (let k = 0; k < tries; k++) cand.push([o.x0 + r() * (o.x1 - o.x0), o.z0 + r() * (o.z1 - o.z0)]);
  if (o.near) cand.sort((a, b) => Math.hypot(a[0] - o.near![0], a[1] - o.near![1]) - Math.hypot(b[0] - o.near![0], b[1] - o.near![1]));
  for (const [x, z] of cand) {
    if (out.length >= o.n) break;
    const yaw = (o.facing ?? 0) + (r() * 2 - 1) * (o.yawJitter ?? 0.55);
    const pose = r() < alt ? 1 : 0;
    const s = (o.s ?? 1) * (0.92 + 0.12 * r());
    const rc = rectOf(o.sp, pose, x, z, yaw, s);
    if (o.avoid && inZone(rc, o.avoid)) continue;
    if (rects.some((q) => overlap(q, rc))) continue;
    rects.push(rc);
    out.push({ p: [x, o.y ?? 0, z], yaw, pose, s, seed: o.seed * 1000 + out.length, eye: r() < 0.45 ? 0.5 : 1 });
  }
  return out;
};

// ------------------------------------------------------------------ height-map pile
export type BoxTop = [number, number, number, number, number];
export class Pile {
  x0: number; z0: number; res: number; nx: number; nz: number; h: Float32Array; sp: string;
  constructor(sp: string, x0: number, x1: number, z0: number, z1: number, res = 0.035) {
    this.sp = sp;
    this.x0 = x0;
    this.z0 = z0;
    this.res = res;
    this.nx = Math.ceil((x1 - x0) / res) + 1;
    this.nz = Math.ceil((z1 - z0) / res) + 1;
    this.h = new Float32Array(this.nx * this.nz);
  }
  private cells(rc: Rect, fn: (i: number, x: number, z: number) => void) {
    const ex = Math.abs(rc.ax[0]) * rc.hx + Math.abs(rc.az[0]) * rc.hz;
    const ez = Math.abs(rc.ax[1]) * rc.hx + Math.abs(rc.az[1]) * rc.hz;
    const i0 = Math.max(0, Math.floor((rc.c[0] - ex - this.x0) / this.res)), i1 = Math.min(this.nx - 1, Math.ceil((rc.c[0] + ex - this.x0) / this.res));
    const j0 = Math.max(0, Math.floor((rc.c[1] - ez - this.z0) / this.res)), j1 = Math.min(this.nz - 1, Math.ceil((rc.c[1] + ez - this.z0) / this.res));
    for (let j = j0; j <= j1; j++)
      for (let i = i0; i <= i1; i++) {
        const x = this.x0 + i * this.res, z = this.z0 + j * this.res;
        const dx = x - rc.c[0], dz = z - rc.c[1];
        if (Math.abs(dx * rc.ax[0] + dz * rc.ax[1]) <= rc.hx && Math.abs(dx * rc.az[0] + dz * rc.az[1]) <= rc.hz) fn(j * this.nx + i, x, z);
      }
  }
  maxIn(x0: number, x1: number, z0: number, z1: number) {
    let m = 0;
    this.cells({ c: [(x0 + x1) / 2, (z0 + z1) / 2], ax: [1, 0], az: [0, 1], hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }, (i) => (m = Math.max(m, this.h[i])));
    return m;
  }
  /** Raise an axis-aligned box region to `top` (set pieces, a lying body). */
  box(x0: number, x1: number, z0: number, z1: number, top: number) {
    this.cells({ c: [(x0 + x1) / 2, (z0 + z1) / 2], ax: [1, 0], az: [0, 1], hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }, (i) => (this.h[i] = Math.max(this.h[i], top)));
  }
  boxes(list: BoxTop[]) { for (const b of list) this.box(b[0], b[1], b[2], b[3], b[4]); return this; }
  /** Drop one creature at (x, z): returns its resting height and stamps it in. */
  place(pose: number, x: number, z: number, yaw: number, s = 1) {
    const rc = rectOf(this.sp, pose, x, z, yaw, s, 0.005);
    let y = 0;
    this.cells(rc, (i) => (y = Math.max(y, this.h[i])));
    const c = Math.cos(yaw), sn = Math.sin(yaw), top = shapeOf(this.sp, pose).top;
    this.cells(rc, (i, wx, wz) => {
      const dx = wx - x, dz = wz - z;
      const lx = (dx * c - dz * sn) / s, lz = (dx * sn + dz * c) / s;
      const tp = top(lx, lz);
      if (tp >= 0) this.h[i] = Math.max(this.h[i], y + tp * s);
    });
    return y;
  }
  /** Drop n creatures around a centre (elliptic, centre-weighted, or uniform in a rect). Order = landing order. */
  drop(o: { cx: number; cz: number; rx: number; rz: number; n: number; seed: number; facing?: number; yawJitter?: number; altShare?: number; best?: number; avoid?: Zone[]; power?: number; rect?: boolean; s?: number; cap?: (x: number, z: number) => number; minY?: number }): Inst[] {
    const r = rng(o.seed);
    const out: Inst[] = [];
    let guard = 0, miss = 0;
    const alt = o.altShare ?? SPECIES[this.sp].altShare * 0.35;
    while (out.length < o.n && guard++ < o.n * 60 && miss < 250) {
      let bestC: { x: number; z: number; y: number; yaw: number; pose: number; s: number } | null = null;
      for (let k = 0; k < (o.best ?? 4); k++) {
        const a = r() * Math.PI * 2, d = Math.pow(r(), o.power ?? 0.6);
        const ux = r() * 2 - 1, uz = r() * 2 - 1;
        const x = o.rect ? o.cx + ux * o.rx : o.cx + Math.cos(a) * d * o.rx, z = o.rect ? o.cz + uz * o.rz : o.cz + Math.sin(a) * d * o.rz;
        const yaw = (o.facing ?? 0) + (r() * 2 - 1) * (o.yawJitter ?? 0.6);
        const pose = r() < alt ? 1 : 0;
        const s = (o.s ?? 1) * (0.92 + 0.12 * r());
        if (o.avoid && inZone(rectOf(this.sp, pose, x, z, yaw, s), o.avoid)) continue;
        const rc = rectOf(this.sp, pose, x, z, yaw, s, 0.005);
        let y = 0;
        this.cells(rc, (i) => (y = Math.max(y, this.h[i])));
        if (o.cap && y > o.cap(x, z)) continue;
        if (o.minY !== undefined && y < o.minY) continue;
        if (!bestC || y < bestC.y) bestC = { x, z, y, yaw, pose, s };
      }
      if (!bestC) { miss++; continue; }
      miss = 0;
      const y = this.place(bestC.pose, bestC.x, bestC.z, bestC.yaw, bestC.s);
      out.push({ p: [bestC.x, y, bestC.z], yaw: bestC.yaw, pose: bestC.pose, s: bestC.s, seed: o.seed * 1000 + out.length, eye: hash(o.seed + out.length) < 0.5 ? 0.5 : 1 });
    }
    return out;
  }
}

/** Creatures in a row along a ledge from a to b (top surface height y), gaps between. */
export const row = (sp: string, a: [number, number], b: [number, number], y: number, n: number, seed: number, facing = 0): Inst[] => {
  const r = rng(seed);
  const out: Inst[] = [];
  for (let i = 0; i < n; i++) {
    const u = n === 1 ? 0.5 : i / (n - 1);
    out.push({ p: [a[0] + (b[0] - a[0]) * u, y, a[1] + (b[1] - a[1]) * u], yaw: facing + (r() * 2 - 1) * 0.25, pose: r() < SPECIES[sp].altShare ? 1 : 0, s: 0.9 + 0.1 * r(), seed: seed * 1000 + i, eye: r() < 0.5 ? 0.5 : 1 });
  }
  return out;
};

/** Creatures on a tilted plane: origin o, along-edge unit vector e (xz), down-slope yaw and slope angle; cols × rows. */
export const slope = (o: V3, e: [number, number], downYaw: number, angle: number, cols: number, rows: number, dx: number, dz: number, seed: number, fill = 0.85): Inst[] => {
  const r = rng(seed);
  const out: Inst[] = [];
  const up: [number, number] = [-Math.sin(downYaw), -Math.cos(downYaw)];
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < cols; i++) {
      if (r() > fill) continue;
      const along = (i + (j % 2) * 0.5) * dx, upd = j * dz;
      const hor = upd * Math.cos(angle);
      out.push({ p: [o[0] + e[0] * along + up[0] * hor, o[1] + upd * Math.sin(angle), o[2] + e[1] * along + up[1] * hor], yaw: downYaw + (r() * 2 - 1) * 0.12, pitch: angle, pose: 0, s: 0.9 + 0.1 * r(), seed: seed * 1000 + out.length, eye: r() < 0.5 ? 0.5 : 1 });
    }
  return out;
};
