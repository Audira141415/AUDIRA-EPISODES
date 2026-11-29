// NEKAT per-story set dressing (stories/<id>/props.json): extra objects placed in a set without engine edits — a
// gerobak bakso in the gang, a scarecrow in the kebun, a sign-less stand at the school. Each piece is built from simple
// clay parts, keeps the crowd off its footprint, blocks the camera, and (with "stand": true) lets creatures sit on top.
// Pure TypeScript (node + browser).
import type { V3 } from "./math.ts";
import type { SetMeta } from "./types.ts";
import type { Zone } from "./crowd.ts";

export type DressPart = { shape: "box" | "cyl" | "ball" | "cone"; size?: V3; r?: number; h?: number; pos?: V3; rot?: V3; color: string };
export type Dress = { name: string; about?: string; at: [number, number]; yaw?: number; footprint: [number, number]; height: number; stand?: boolean; parts: DressPart[] };

const HEX = /^#[0-9a-fA-F]{6}$/;
export const dressProblems = (d: Dress, S: SetMeta): string[] => {
  const p: string[] = [];
  const w = `props.json "${d.name}"`;
  if (!Array.isArray(d.at) || d.at.length !== 2) p.push(`${w}: "at" must be [x, z] in metres`);
  if (!Array.isArray(d.footprint) || d.footprint.length !== 2) p.push(`${w}: "footprint" must be [width, depth] in metres`);
  if (typeof d.height !== "number" || d.height <= 0 || d.height > 6) p.push(`${w}: "height" must be 0–6 m`);
  if (!Array.isArray(d.parts) || !d.parts.length) p.push(`${w}: "parts" must list at least one part`);
  for (const [i, q] of (d.parts ?? []).entries()) {
    if (!["box", "cyl", "ball", "cone"].includes(q.shape)) p.push(`${w} part ${i + 1}: shape "${q.shape}" unknown (have: box, cyl, ball, cone)`);
    if (!HEX.test(String(q.color))) p.push(`${w} part ${i + 1}: color must be like "#e2574c"`);
    if (q.shape === "box" && (!Array.isArray(q.size) || q.size.length !== 3)) p.push(`${w} part ${i + 1}: a box needs "size": [w, h, d]`);
    if (q.shape !== "box" && typeof q.r !== "number") p.push(`${w} part ${i + 1}: a ${q.shape} needs "r"`);
  }
  if (p.length) return p;
  const [x, z] = d.at, hw = Math.max(...d.footprint) / 2;
  const H = S.hero;
  if (x + hw > H[0] - 1.1 && x - hw < H[0] + 1.1 && z + hw > H[2] - 0.6 && z - hw < H[2] + 2.7) p.push(`${w} stands on the hero's spot or the stage in front of him (x ${(H[0] - 1.1).toFixed(1)}…${(H[0] + 1.1).toFixed(1)}, z ${(H[2] - 0.6).toFixed(1)}…${(H[2] + 2.7).toFixed(1)}) — move it`);
  if (x < S.bounds.x0 || x > S.bounds.x1 || z < -12 || z > S.bounds.z1) p.push(`${w} is outside the set (x ${S.bounds.x0}…${S.bounds.x1})`);
  const lz = H[2] + 0.75;
  if (x - hw < H[0] - 1.75 && z + hw > lz - 0.6 && z - hw < lz + 0.6) p.push(`${w} blocks the vehicle lane (z ${(lz - 0.6).toFixed(1)}…${(lz + 0.6).toFixed(1)} left of x ${(H[0] - 1.75).toFixed(1)}) — move it`);
  return p;
};
/** Axis-aligned footprint of a (rotated) piece. */
const aabb = (d: Dress) => {
  const a = ((d.yaw ?? 0) * Math.PI) / 180, c = Math.abs(Math.cos(a)), s = Math.abs(Math.sin(a));
  const hx = (d.footprint[0] * c + d.footprint[1] * s) / 2, hz = (d.footprint[0] * s + d.footprint[1] * c) / 2;
  return { x0: d.at[0] - hx, x1: d.at[0] + hx, z0: d.at[1] - hz, z1: d.at[1] + hz };
};
const cache = new Map<string, SetMeta>();
/** The set with a story's dressing merged in (crowd avoids it, cameras see past it, creatures may stand on it). */
export const withDressing = (S: SetMeta, dress?: Dress[]): SetMeta => {
  if (!dress?.length) return S;
  const key = `${S.id}|${JSON.stringify(dress)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  let h = 0;
  for (const ch of key) h = (h * 31 + ch.charCodeAt(0)) | 0;
  const avoid: Zone[] = [], blockers: SetMeta["blockers"] = [], tops: SetMeta["tops"] = [];
  for (const d of dress) {
    const b = aabb(d);
    if (d.stand) tops.push([b.x0, b.x1, b.z0, b.z1, d.height]);
    else avoid.push({ kind: "rect", x0: b.x0 - 0.05, x1: b.x1 + 0.05, z0: b.z0 - 0.05, z1: b.z1 + 0.05 });
    blockers.push({ min: [b.x0, 0, b.z0], max: [b.x1, d.height, b.z1] });
  }
  const out: SetMeta = { ...S, id: `${S.id}~${(h >>> 0).toString(36)}`, avoid: [...S.avoid, ...avoid], blockers: [...S.blockers, ...blockers], tops: [...S.tops, ...tops], ledges: [...S.ledges, ...dress.filter((d) => d.stand).map((d) => ({ cx: d.at[0], cz: d.at[1], rx: d.footprint[0] / 2 - 0.15, rz: d.footprint[1] / 2 - 0.15, facing: 0.2 }))] };
  cache.set(key, out);
  return out;
};
