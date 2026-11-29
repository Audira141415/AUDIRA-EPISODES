// NEKAT population: where the creatures of a count N live in a set. One ordered list of homes per set + species
// (computed once, seeded): the first N are the crowd at count N, so a bigger count only ADDS creatures (homes never
// move). Order: one layer on the ground nearest the action → the ledges (fence caps, benches, bales) → the roofs and
// flat roofs → piles on the ground. The stage in front of the hero, the hero, the partner, the vehicle lane and the
// set's own obstacles stay free, so targets and tools always have room. Pure TypeScript.
import { Pile, scatter, slope, type Inst, type Zone } from "./crowd.ts";
import { SPECIES } from "./species.ts";
import type { SetMeta } from "./types.ts";
import { hash, type V3 } from "./math.ts";

/** Stage rectangle in front of the hero (world, the hero faces +z). */
export const stageOf = (S: SetMeta) => ({ x0: S.hero[0] - 1.05, x1: S.hero[0] + 1.05, z0: S.hero[2] + 0.4, z1: S.hero[2] + 2.65 });
export const stageCentre = (S: SetMeta): V3 => [S.hero[0], 0, S.hero[2] + 1.5];
export const LANE_DZ = 0.75;
/** Where a vehicle stops (its centre) and the lane strip it drives along. */
export const laneOf = (S: SetMeta) => ({ z: S.hero[2] + LANE_DZ, stopX: S.hero[0] - 2.9, x0: S.laneFrom - 2, x1: S.hero[0] - 1.75 });

export const reserved = (S: SetMeta, partner: boolean): Zone[] => {
  const st = stageOf(S), ln = laneOf(S);
  const z: Zone[] = [
    { kind: "rect", ...st },
    { kind: "circle", c: [S.hero[0], S.hero[2]], r: 0.6 },
    { kind: "rect", x0: ln.x0, x1: ln.x1, z0: ln.z - 0.6, z1: ln.z + 0.6 },
    { kind: "circle", c: [S.perch.p[0], S.perch.p[2]], r: 0.55 },
    ...S.avoid,
  ];
  if (partner) z.push({ kind: "circle", c: [S.watch.p[0], S.watch.p[2]], r: 0.65 });
  return z;
};

const memo = new Map<string, Inst[]>();
/** The full ordered home list (up to the species cap). */
export const homes = (S: SetMeta, sp: string, partner: boolean): Inst[] => {
  const key = `${S.id}|${sp}|${partner}`;
  const hit = memo.get(key);
  if (hit) return hit;
  const def = SPECIES[sp];
  const avoid = reserved(S, partner);
  const sc = stageCentre(S);
  const out: Inst[] = [];
  // A: one layer on the ground, nearest the stage first
  S.ground.forEach((g, gi) => {
    const room = Math.max(0, def.cap - out.length);
    if (!room) return;
    const est = Math.round(((g.x1 - g.x0) * (g.z1 - g.z0)) / 0.42);
    const got = scatter({ sp, x0: g.x0, x1: g.x1, z0: g.z0, z1: g.z1, y: g.y ?? 0, n: Math.min(room, est), seed: 300 + gi, avoid, existing: out, near: [sc[0], sc[2]], facing: 0.2, yawJitter: 0.9, tries: est * 30 });
    out.push(...got);
  });
  // B: ledges (creatures climb onto the set's tops), roofs, flat roofs
  const P = new Pile(sp, S.bounds.x0 - 4, S.bounds.x1 + 4, -14, 16, 0.035).boxes(S.tops);
  for (const c of out) P.place(c.pose, c.p[0], c.p[2], c.yaw, c.s ?? 1);
  S.ledges.forEach((l, li) => {
    const n = Math.max(1, Math.round((l.rx * 2) / 0.5) + Math.round((l.rz * 2) / 0.6));
    const got = P.drop({ cx: l.cx, cz: l.cz, rx: l.rx, rz: l.rz, n, seed: 400 + li, facing: l.facing, yawJitter: 0.3, best: 6, avoid, rect: true, altShare: def.altShare }).filter((c) => c.p[1] > 0.25);
    out.push(...got);
  });
  S.roofs.forEach((r, ri) => {
    if (out.length >= def.cap) return;
    out.push(...slope(r.o, r.e, r.downYaw, r.angle, r.cols, r.rows, r.dx * (sp === "kambing" ? 1.5 : 1), r.dz * (sp === "kambing" ? 1.4 : 1), 500 + ri, r.fill ?? 0.85).map((c) => ({ ...c, yaw: c.yaw * 0.4 })));
  });
  S.flats.forEach((f, fi) => {
    if (out.length >= def.cap) return;
    const est = Math.round(((f.x1 - f.x0) * (f.z1 - f.z0)) / 0.55);
    out.push(...scatter({ sp, x0: f.x0, x1: f.x1, z0: f.z0, z1: f.z1, y: f.y, n: Math.min(def.cap - out.length, est), seed: 600 + fi, avoid, facing: 0.3, tries: est * 20 }));
  });
  // C: even layers over every ground area (lowest spot first), never higher than ~4 layers
  const capH = SPECIES[sp].mound * 0.68;
  for (let pass = 0; pass < 3 && out.length < def.cap; pass++) {
    const areas = S.ground.map((g) => ({ g, a: (g.x1 - g.x0) * (g.z1 - g.z0) }));
    const total = areas.reduce((x, y) => x + y.a, 0);
    let got = 0;
    areas.forEach(({ g, a }, gi) => {
      const need = def.cap - out.length;
      if (need <= 0) return;
      const share = Math.max(1, Math.ceil((need * a) / total));
      const add = P.drop({ cx: (g.x0 + g.x1) / 2, cz: (g.z0 + g.z1) / 2, rx: (g.x1 - g.x0) / 2, rz: (g.z1 - g.z0) / 2, n: share, seed: 700 + pass * 10 + gi, best: 6, rect: true, avoid, yawJitter: 0.9, facing: 0.3, cap: () => (g.y ?? 0) + capH });
      got += add.length;
      out.push(...add);
    });
    if (!got) break;
  }
  const list = out.slice(0, def.cap).map((c, i) => ({ ...c, seed: 1000 + i, wag: 0.7 + 0.6 * hash(i * 1.7) }));
  memo.set(key, list);
  return list;
};

/** Creatures drawn for a counter value (the picture is full long before the number stops). */
export const visibleCount = (sp: string, n: number) => Math.min(Math.max(0, Math.round(n)), SPECIES[sp].cap);
/** Drawn creatures for counter n in an episode whose counter ends at `end` in a set holding `cap`: exact up to 40
 *  (people count small numbers), then logarithmic up to the full set — so a series part that starts at a huge
 *  number starts partly full and still visibly grows. */
export const drawnFor = (n: number, end: number, cap: number) => {
  const v = Math.max(0, Math.round(n));
  if (end <= cap) return Math.min(v, cap);
  const k0 = 40;
  if (v <= k0) return v;
  return Math.min(cap, Math.round(k0 + ((cap - k0) * Math.log(v / k0)) / Math.log(Math.max(end, k0 + 1) / k0)));
};
