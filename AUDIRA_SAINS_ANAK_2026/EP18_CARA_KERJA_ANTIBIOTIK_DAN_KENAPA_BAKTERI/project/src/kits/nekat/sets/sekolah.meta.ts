// NEKAT set "sekolah": a school yard — a one-storey classroom block with a raised selasar and columns, a tiled
// courtyard, benches, trees in square planters, a flag pole, a notice board, a grass field behind the cameras.
// Pure data (node + browser): the picture is Sekolah.tsx.
import type { Zone } from "../crowd.ts";
import type { SetMeta } from "../types.ts";

export const SCHOOL = { x0: -11.5, x1: 11.5, front: -3.6 };
export const BENCHES: [number, number][] = [[-3.6, -0.95], [3.6, -0.95], [2.55, 0.85]];
export const PLANTERS: [number, number][] = [[-7.0, -0.2], [7.2, -0.2]];
export const FLAG: [number, number, number] = [5.6, 0, 3.4];
export const BOARD = { p: [-9.8, 0, 3.6] as [number, number, number], yaw: 0.9 };
const cols = Array.from({ length: 7 }, (_, i) => SCHOOL.x0 + (i * (SCHOOL.x1 - SCHOOL.x0)) / 6);
const ang = Math.atan(1.8 / 3.3);
export const SEKOLAH: SetMeta = {
  id: "sekolah",
  about: "halaman sekolah: classroom block with selasar + columns, tiled courtyard, benches, trees in planters, flag pole, notice board",
  hero: [0.3, 0, 0.9],
  watch: { p: [-1.9, 0.35, -2.35], yaw: 0.15 },
  perch: { p: [2.25, 0.45, 0.85], yaw: -1.35 },
  ground: [
    { x0: -6.5, x1: 6.5, z0: -0.6, z1: 4.6 },
    { x0: -12.5, x1: 12.5, z0: -0.6, z1: 4.6 },
    { x0: -11.2, x1: 11.2, z0: -3.3, z1: -1.55, y: 0.35 },
    { x0: -13, x1: 13, z0: 4.8, z1: 8 },
  ],
  tops: [
    ...BENCHES.map(([x, z]) => [x - 1.0, x + 1.0, z - 0.23, z + 0.23, 0.45] as [number, number, number, number, number]),
    ...PLANTERS.map(([x, z]) => [x - 0.85, x + 0.85, z - 0.85, z + 0.85, 0.45] as [number, number, number, number, number]),
    [-11.8, 11.8, -3.6, -1.4, 0.35],
    [FLAG[0] - 0.7, FLAG[0] + 0.7, FLAG[2] - 0.7, FLAG[2] + 0.7, 0.55],
  ],
  ledges: [
    ...BENCHES.map(([x, z]) => ({ cx: x, cz: z, rx: 0.8, rz: 0.05, facing: 0.1 })),
    ...PLANTERS.map(([x, z]) => ({ cx: x, cz: z + 0.55, rx: 0.6, rz: 0.15, facing: 0.2 })),
    { cx: 0, cz: -1.95, rx: 10, rz: 0.3, facing: 0.1 },
  ],
  roofs: [
    { o: [-10.8, 3.4, -4.25], e: [1, 0], downYaw: 0, angle: ang, cols: 36, rows: 3, dx: 0.6, dz: 0.72, fill: 0.85 },
    { o: [-10.8, 2.96, -1.4], e: [1, 0], downYaw: 0, angle: 0.08, cols: 36, rows: 3, dx: 0.6, dz: 0.8, fill: 0.8 },
  ],
  flats: [],
  avoid: [
    { kind: "circle", c: [FLAG[0], FLAG[2]], r: 0.85 },
    { kind: "rect", x0: -10.8, x1: -8.8, z0: 2.9, z1: 4.3 },
    ...cols.map((x) => ({ kind: "circle", c: [x, -1.65], r: 0.22 }) as Zone),
    ...PLANTERS.map(([x, z]) => ({ kind: "rect", x0: x - 0.3, x1: x + 0.3, z0: z - 0.3, z1: z + 0.3 }) as Zone),
  ],
  blockers: [
    { min: [-11.8, 0, -9.9], max: [11.8, 4.9, -3.55] },
    ...PLANTERS.map(([x, z]) => ({ min: [x - 0.85, 0, z - 0.85], max: [x + 0.85, 0.5, z + 0.85] }) as { min: [number, number, number]; max: [number, number, number] }),
    ...PLANTERS.map(([x, z]) => ({ min: [x - 0.25, 0, z - 0.25], max: [x + 0.25, 3.0, z + 0.25] }) as { min: [number, number, number]; max: [number, number, number] }),
    { min: [FLAG[0] - 0.7, 0, FLAG[2] - 0.7], max: [FLAG[0] + 0.7, 0.6, FLAG[2] + 0.7] },
    { min: [FLAG[0] - 0.1, 0, FLAG[2] - 0.1], max: [FLAG[0] + 0.1, 7.5, FLAG[2] + 0.1] },
    ...BENCHES.map(([x, z]) => ({ min: [x - 1.0, 0, z - 0.25], max: [x + 1.0, 0.5, z + 0.25] }) as { min: [number, number, number]; max: [number, number, number] }),
  ],
  laneFrom: -11,
  giant: { p: [0.3, 0, -11.2], scale: 12, over: [0.3, 4.9, -6.6] },
  bounds: { x0: -14, x1: 14, z0: -1.1, z1: 14, y1: 10 },
  wide: { pos: [4.5, 7.0, 11.0], target: [0, 2.0, -1.0], fov: 44 },
  top: { pos: [2.0, 11.0, 13.0], target: [0, 1.2, 0], fov: 46 },
  light: "siang",
};
