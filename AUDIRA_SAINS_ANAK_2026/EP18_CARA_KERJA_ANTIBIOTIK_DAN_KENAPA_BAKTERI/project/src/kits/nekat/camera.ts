// NEKAT camera solver — an automatic camera per shot. For the points a shot must show (the hero's head and feet, the
// tool, the targets, the nearest arrivals) it tries a fan of directions around the set's camera side (+z) and
// elevations, finds for each the closest distance at which every point sits inside the picture's safe box (clear of
// the counter / level chip at the top and the platform UI at the bottom), and keeps the best one: lines of sight to
// the hero and the targets clear of walls / houses, the camera inside the set bounds and outside every solid, a
// different angle from the previous shot. Pure TypeScript (no three).
import type { Box, Cam, SetMeta } from "./types.ts";
import type { V3 } from "./math.ts";

const D = Math.PI / 180;
const add = (a: V3, b: V3, k = 1): V3 => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
const sub = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const dot = (a: V3, b: V3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const nrm = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const wrapA = (a: number) => Math.atan2(Math.sin(a), Math.cos(a));

const rayBox = (o: V3, d: V3, b: Box) => {
  let t0 = 0, t1 = 1;
  for (let i = 0; i < 3; i++) {
    if (Math.abs(d[i]) < 1e-9) { if (o[i] < b.min[i] || o[i] > b.max[i]) return Infinity; continue; }
    let a = (b.min[i] - o[i]) / d[i], c = (b.max[i] - o[i]) / d[i];
    if (a > c) [a, c] = [c, a];
    t0 = Math.max(t0, a); t1 = Math.min(t1, c);
    if (t0 > t1) return Infinity;
  }
  return t0;
};
const inside = (p: V3, b: Box, pad = 0) => p[0] > b.min[0] - pad && p[0] < b.max[0] + pad && p[1] > b.min[1] - pad && p[1] < b.max[1] + pad && p[2] > b.min[2] - pad && p[2] < b.max[2] + pad;
/** Is the segment a → b clear of the blockers (blockers holding b itself are ignored)? */
export const clearLine = (a: V3, b: V3, blockers: Box[]) => {
  const d = sub(b, a);
  for (const bx of blockers) { if (inside(b, bx, 0.02)) continue; if (rayBox(a, d, bx) < 0.985) return false; }
  return true;
};

/** Safe box in NDC [x0, x1, y0, y1]: portrait keeps the top ~25 % for the counter + level chip and the bottom 16 %
 *  for the platform UI; landscape keeps a strip at the top. */
export const safeBox = (aspect: number, role: string): [number, number, number, number] => {
  if (aspect > 1) return role === "hook" ? [-0.86, 0.86, -0.7, 0.1] : [-0.86, 0.86, -0.66, 0.5];
  return role === "hook" ? [-0.84, 0.84, -0.66, 0.08] : [-0.84, 0.84, -0.64, 0.4];
};

export type FitOpts = {
  aspect: number;
  S: SetMeta;
  fov: number;
  /** azimuths (deg) of the camera around the subject; 0 = on the +z side */
  azs: number[];
  /** elevations (deg) */
  els: number[];
  box: [number, number, number, number];
  /** points that need a clear line of sight */
  see: V3[];
  prevAz?: number;
  minD?: number;
  maxD?: number;
  /** prefer this azimuth (deg) */
  prefer?: number;
  /** ignore blockers north of this z (pieces the picture hides when the camera stands there) */
  hideZ?: number;
};
export type Fit = { cam: Cam; az: number; el: number; vis: number; visFirst: number; d: number; ok: boolean };

const project = (q: V3, pos: V3, target: V3, fov: number, aspect: number) => {
  const f = nrm(sub(target, pos)), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f);
  const v = sub(q, pos), depth = dot(v, f);
  const tv = Math.tan((fov * D) / 2), th = tv * aspect;
  return { x: dot(v, r) / (depth * th), y: dot(v, u) / (depth * tv), depth };
};

export const projectPt = (q: V3, pos: V3, target: V3, fov: number, aspect: number) => project(q, pos, target, fov, aspect);
/** Best camera that shows every point of `pts` inside the safe box. */
export const fitShot = (pts: V3[], o: FitOpts): Fit => {
  let lo: V3 = [1e9, 1e9, 1e9], hi: V3 = [-1e9, -1e9, -1e9];
  for (const p of pts) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], p[i]); hi[i] = Math.max(hi[i], p[i]); }
  const aim: V3 = [(lo[0] + hi[0]) / 2, (lo[1] + hi[1]) / 2, (lo[2] + hi[2]) / 2];
  const [bx0, bx1, by0, by1] = o.box;
  const S = o.S;
  let best: (Fit & { score: number }) | null = null;
  for (const el of o.els)
    for (const azd of o.azs) {
      const az = azd * D;
      const dir: V3 = [Math.cos(el * D) * Math.sin(az), Math.sin(el * D), Math.cos(el * D) * Math.cos(az)];
      let target = aim;
      let d = 0;
      for (let it = 0; it < 3; it++) {
        const fits = (dd: number) => {
          const pos = add(target, dir, dd);
          for (const p of pts) {
            const q = project(p, pos, target, o.fov, o.aspect);
            if (q.depth < 0.3 || q.x < bx0 || q.x > bx1 || q.y < by0 || q.y > by1) return false;
          }
          return true;
        };
        let a = o.minD ?? 0.8, b = o.maxD ?? 40;
        if (!fits(b)) { d = b; break; }
        for (let k = 0; k < 28; k++) { const m = (a + b) / 2; if (fits(m)) b = m; else a = m; }
        d = b;
        // re-centre the content vertically / horizontally in the box
        const pos = add(target, dir, d);
        let yl = 9, yh = -9, xl = 9, xh = -9, dep = 0;
        for (const p of pts) { const q = project(p, pos, target, o.fov, o.aspect); yl = Math.min(yl, q.y); yh = Math.max(yh, q.y); xl = Math.min(xl, q.x); xh = Math.max(xh, q.x); dep += q.depth; }
        dep /= pts.length;
        const f = nrm(sub(target, pos)), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f);
        const tv = Math.tan((o.fov * D) / 2), th = tv * o.aspect;
        const dy = ((yl + yh) / 2 - (by0 + by1) / 2) * dep * tv, dx = ((xl + xh) / 2 - (bx0 + bx1) / 2) * dep * th;
        target = add(add(target, u, dy), r, dx);
      }
      {
        // vertical slack: sit the content low in the box (backdrop above, not empty floor below)
        const pos0 = add(target, dir, d);
        let yl = 9, yh = -9, dep = 0;
        for (const p of pts) { const q = project(p, pos0, target, o.fov, o.aspect); yl = Math.min(yl, q.y); yh = Math.max(yh, q.y); dep += q.depth; }
        dep /= pts.length;
        const slack = by1 - by0 - (yh - yl);
        if (slack > 0.06) {
          const f = nrm(sub(target, pos0)), r = nrm(cross(f, [0, 1, 0])), u = cross(r, f);
          const tgt2 = add(target, u, (yl - (by0 + 0.04)) * dep * Math.tan((o.fov * D) / 2));
          const pos2 = add(tgt2, dir, d);
          if (pts.every((p) => { const q = project(p, pos2, tgt2, o.fov, o.aspect); return q.depth > 0.3 && q.y >= by0 - 0.01 && q.y <= by1 && q.x >= bx0 && q.x <= bx1; })) target = tgt2;
        }
      }
      const pos = add(target, dir, d);
      // validity
      const dbg = (w: string) => { if (typeof process !== "undefined" && process.env?.CAMDBG) console.log(w, azd, el, d.toFixed(1), pos.map((v) => v.toFixed(1)).join()); };
      if (pos[1] < 0.35 || pos[1] > S.bounds.y1) { dbg("y"); continue; }
      if (pos[0] < S.bounds.x0 || pos[0] > S.bounds.x1 || pos[2] < S.bounds.z0 || pos[2] > S.bounds.z1) { dbg("xz"); continue; }
      const hiding = o.hideZ !== undefined && pos[2] > o.hideZ && pos[1] < 4;
      const blockers = hiding ? S.blockers.filter((b) => b.min[2] < o.hideZ!) : S.blockers;
      if (blockers.some((b) => inside(pos, b, 0.25))) { dbg("in"); continue; }
      let vis = 0;
      for (const p of o.see) if (clearLine(pos, p, blockers)) vis++;
      vis /= Math.max(1, o.see.length);
      const visFirst = o.see.length && clearLine(pos, o.see[0], blockers) ? 1 : 0;
      let score = 4 * vis - 0.12 * d - 0.01 * Math.abs(el - o.els[0]);
      if (o.prefer !== undefined) score -= 0.012 * Math.abs(azd - o.prefer);
      if (o.prevAz !== undefined && Math.abs(wrapA(az - o.prevAz)) < 14 * D) score -= 0.7;
      if (!best || score > best.score) best = { cam: { pos, target, fov: o.fov }, az, el, vis, visFirst, d, ok: true, score };
    }
  if (!best) {
    const pos = add(aim, [0, 1.6, 5]);
    return { cam: { pos, target: aim, fov: o.fov }, az: 0, el: 15, vis: 0, visFirst: 0, d: 5, ok: false };
  }
  return best;
};

/** End key of a slow push-in (or pull-out with k < 0). */
export const pushed = (a: Cam, k = 0.07): Cam => ({ pos: add(a.pos, sub(a.target, a.pos), k), target: a.target, fov: a.fov - (k > 0 ? 1 : -1) });
