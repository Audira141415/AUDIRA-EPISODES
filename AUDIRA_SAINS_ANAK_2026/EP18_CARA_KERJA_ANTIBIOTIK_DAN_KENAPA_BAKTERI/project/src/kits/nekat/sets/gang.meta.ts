// NEKAT set "gang": a pastel Indonesian gang (alley) — the hero's house with a genteng roof and teras behind a low
// painted fence, neighbours on both sides and across, paving-block street, a parked matic scooter, pots, jemuran, a
// power pole. Pure data (node + browser): the picture is Gang.tsx.
import type { BoxTop, Zone } from "../crowd.ts";
import type { Box, SetMeta } from "../types.ts";
import type { HouseSpec } from "./parts.tsx";

export type FenceSpec = { x0: number; x1: number; z: number; gap?: [number, number]; wall: string; cap: string };
export const FENCE_H = 0.86;
export const FENCES: FenceSpec[] = [
  { x0: -3.7, x1: 3.7, z: -0.1, gap: [0.35, 1.95], wall: "#f4efe6", cap: "#7cc4a9" },
  { x0: -11.1, x1: -3.9, z: -0.1, gap: [-6.6, -5.2], wall: "#fbe9e4", cap: "#e8a197" },
  { x0: 3.9, x1: 10.8, z: -0.1, gap: [5.4, 6.8], wall: "#fdf3d6", cap: "#e7c46f" },
  { x0: -18, x1: -11.3, z: -0.1, wall: "#e7eef8", cap: "#9fb9d8" },
  { x0: 11.0, x1: 18, z: -0.1, wall: "#f3e8f7", cap: "#c9a6d8" },
  { x0: -7.4, x1: 0.6, z: 3.8, gap: [-2.8, -1.4], wall: "#fff3e4", cap: "#f0bf8a" },
  { x0: 0.8, x1: 8.2, z: 3.8, gap: [3.8, 5.2], wall: "#eef8f5", cap: "#8cc8bb" },
  { x0: -15, x1: -7.6, z: 3.8, wall: "#fbeef4", cap: "#e2a6c0" },
  { x0: 8.4, x1: 16, z: 3.8, wall: "#f2f8ea", cap: "#b3d394" },
];
export const HOUSES: HouseSpec[] = [
  {
    x: 0, z: -2.3, face: 1, w: 7.2, h: 3.0, d: 6.5, wall: "#a8dcc6", plint: "#78bfa4", trim: "#fbf7ee",
    roof: { kind: "gable", color: "#dc7a56", line: "#c1613f", rise: 1.6, front: 1.4 },
    door: { x: 1.0, color: "#3f8f8a" }, windows: [{ x: -1.8, w: 1.5, curtain: "#f4a7a3" }, { x: 2.6, w: 0.8, curtain: "#f4a7a3" }],
    columns: "#fbf7ee", toren: "#f0a24a",
  },
  {
    x: -7.6, z: -2.2, face: 1, w: 7.0, h: 3.2, d: 6.5, wall: "#f6c7c0", plint: "#e39d94", trim: "#fffaf3",
    roof: { kind: "flat", color: "#efe7dc" },
    door: { x: -1.6, color: "#c2654e" }, windows: [{ x: 0.6, w: 1.6, curtain: "#9fd3e6" }, { x: 2.6, w: 0.8, curtain: "#9fd3e6" }],
    toren: "#6fb7e0",
  },
  {
    x: 7.4, z: -2.1, face: 1, w: 6.8, h: 2.9, d: 6.5, wall: "#f8e1a0", plint: "#e6c26b", trim: "#fffaf0",
    roof: { kind: "gable", color: "#8fa3c2", line: "#6f84a6", rise: 1.4, front: 1.2 },
    door: { x: -1.2, color: "#7a8fc9" }, windows: [{ x: 1.2, w: 1.5, curtain: "#a6d8b8" }],
    columns: "#fffaf0",
  },
  {
    x: -14.6, z: -2.0, face: 1, w: 6.6, h: 3.0, d: 6.5, wall: "#cfe0f4", plint: "#9fb9d8", trim: "#ffffff",
    roof: { kind: "gable", color: "#d98a5f", line: "#bd6e45", rise: 1.5, front: 1.0 },
    door: { x: 1.2, color: "#e09a5a" }, windows: [{ x: -1.3, w: 1.5, curtain: "#f6d18a" }], columns: "#ffffff",
  },
  {
    x: 14.2, z: -2.2, face: 1, w: 6.6, h: 3.3, d: 6.5, wall: "#e6cdf0", plint: "#c9a6d8", trim: "#ffffff",
    roof: { kind: "flat", color: "#f1ebe2" },
    door: { x: 1.4, color: "#8d6fb8" }, windows: [{ x: -1.2, w: 1.6, curtain: "#f5b39a" }],
  },
  // street ends (close the vista)
  {
    x: -19.5, z: 1.85, face: 1, rot: Math.PI / 2, w: 7.0, h: 3.2, d: 6.5, wall: "#f9d9b0", plint: "#e8b778", trim: "#ffffff",
    roof: { kind: "gable", color: "#7f97b9", line: "#647c9f", rise: 1.5, front: 0.6 },
    door: { x: 1.4, color: "#5c9fd0" }, windows: [{ x: -1.3, w: 1.6, curtain: "#f2b5c4" }],
  },
  {
    x: 19.0, z: 1.85, face: 1, rot: -Math.PI / 2, w: 7.0, h: 3.1, d: 6.5, wall: "#d4e9f6", plint: "#a2c8e0", trim: "#ffffff",
    roof: { kind: "gable", color: "#d9825a", line: "#bd6a43", rise: 1.5, front: 0.6 },
    door: { x: -1.4, color: "#e07e6a" }, windows: [{ x: 1.3, w: 1.6, curtain: "#a8dcc6" }],
  },
  // north row (faces −z, across the gang)
  {
    x: -3.2, z: 5.7, face: -1, w: 7.0, h: 3.0, d: 6.5, wall: "#fde3c4", plint: "#f0bf8a", trim: "#ffffff",
    roof: { kind: "gable", color: "#d6704e", line: "#b85636", rise: 1.5, front: 1.2 },
    door: { x: 1.3, color: "#5c9fd0" }, windows: [{ x: -1.4, w: 1.6, curtain: "#a8dcc6" }], columns: "#ffffff",
  },
  {
    x: 4.4, z: 5.9, face: -1, w: 7.4, h: 3.1, d: 6.5, wall: "#bfe3dc", plint: "#8cc8bb", trim: "#ffffff",
    roof: { kind: "flat", color: "#eee6da" },
    door: { x: -1.0, color: "#e07e6a" }, windows: [{ x: 1.5, w: 1.8, curtain: "#f7cf7a" }], toren: "#5fb0dd",
  },
  {
    x: -11.0, z: 5.6, face: -1, w: 7.0, h: 3.1, d: 6.5, wall: "#f4d0e0", plint: "#e2a6c0", trim: "#ffffff",
    roof: { kind: "gable", color: "#7f97b9", line: "#647c9f", rise: 1.5, front: 1.0 },
    door: { x: -1.4, color: "#4f9a86" }, windows: [{ x: 1.3, w: 1.5, curtain: "#b9d8f2" }], columns: "#ffffff",
  },
  {
    x: 12.2, z: 5.7, face: -1, w: 7.0, h: 3.0, d: 6.5, wall: "#d9ecc2", plint: "#b3d394", trim: "#ffffff",
    roof: { kind: "gable", color: "#d9825a", line: "#bd6a43", rise: 1.5, front: 1.0 },
    door: { x: 1.4, color: "#c96f5b" }, windows: [{ x: -1.4, w: 1.5, curtain: "#f2b5c4" }], columns: "#ffffff",
  },
];

export const POTS_AT: [number, number][] = [[-3.3, 0.32], [2.5, 0.32], [3.3, 0.32], [-6.0, 0.32], [6.0, 0.32]];
export const MOTOR = { p: [-1.4, 0, 0.75] as [number, number, number], yaw: Math.PI };
export const POLE_AT: [number, number] = [4.6, 0.25];

/** Things creatures rest ON: fence caps, pillars, street pots, the parked motor. */
const tops = (): BoxTop[] => {
  const out: BoxTop[] = [];
  for (const f of FENCES) {
    const segs: [number, number][] = f.gap ? [[f.x0, f.gap[0]], [f.gap[1], f.x1]] : [[f.x0, f.x1]];
    for (const [a, b] of segs) {
      if (b - a < 0.05) continue;
      out.push([a - 0.02, b + 0.02, f.z - 0.15, f.z + 0.15, FENCE_H + 0.08]);
      const n = Math.max(1, Math.round((b - a) / 2.4));
      for (let i = 0; i <= n; i++) {
        const x = a + ((b - a) * i) / n;
        const potTop = Math.abs(Math.abs(x) - 3.7) < 0.01 && f.z < 0 ? 1.7 : FENCE_H + 0.38;
        out.push([x - 0.21, x + 0.21, f.z - 0.21, f.z + 0.21, potTop]);
      }
    }
  }
  for (const [x, z] of POTS_AT) out.push([x - 0.2, x + 0.2, z - 0.2, z + 0.2, 0.62]);
  out.push([-2.2, -0.62, 0.55, 0.95, 0.8], [-2.15, -1.92, 0.36, 1.14, 1.22], [-2.25, -1.95, 0.6, 0.9, 1.0]);
  return out;
};
const blockers = (): Box[] => {
  const out: Box[] = [];
  for (const h of HOUSES) {
    const rise = h.roof.kind === "gable" ? h.roof.rise : 0.5;
    if (h.rot !== undefined) out.push({ min: [h.x - (h.face === 1 ? h.d : 0) - 0.3, 0, h.z - h.w / 2 - 0.3], max: [h.x + 0.3 + (h.rot < 0 ? h.d : 0), h.h + rise, h.z + h.w / 2 + 0.3] });
    else if (h.face === 1) out.push({ min: [h.x - h.w / 2 - 0.3, 0, h.z - h.d - 0.4], max: [h.x + h.w / 2 + 0.3, h.h + rise, h.z + 0.15] });
    else out.push({ min: [h.x - h.w / 2 - 0.3, 0, h.z - 0.15], max: [h.x + h.w / 2 + 0.3, h.h + rise, h.z + h.d + 0.4] });
  }
  for (const f of FENCES) out.push({ min: [f.x0, 0, f.z - 0.2], max: [f.x1, FENCE_H + 0.1, f.z + 0.2] });
  out.push({ min: [POLE_AT[0] - 0.2, 0, POLE_AT[1] - 0.2], max: [POLE_AT[0] + 0.2, 7, POLE_AT[1] + 0.2] });
  out.push({ min: [-2.3, 0, 0.5], max: [-0.5, 1.2, 1.0] });
  return out;
};
const angA = Math.atan(1.6 / 3.25), angB = Math.atan(1.4 / 3.25), up = 0.38;
export const GANG: SetMeta = {
  id: "gang",
  about: "gang rumah: pastel row houses, the hero's house with teras + fence, paving street, parked motor, pots, jemuran, power pole",
  hero: [0.3, 0, 1.05],
  watch: { p: [-1.15, 0.16, -1.3], yaw: 0.12 },
  perch: { p: [-1.02, 0.8, 0.75], yaw: 0.55 },
  ground: [
    { x0: -6, x1: 6, z0: 0.3, z1: 3.5 },
    { x0: -16, x1: 16, z0: 0.3, z1: 3.5 },
    { x0: -3.5, x1: 3.5, z0: -0.95, z1: -0.32, y: 0.04 },
    { x0: -3.4, x1: 3.4, z0: -2.15, z1: -1.05, y: 0.16 },
  ],
  tops: tops(),
  ledges: [
    { cx: -1.6, cz: -0.1, rx: 2.0, rz: 0.05, facing: 0.15 },
    { cx: 2.9, cz: -0.1, rx: 0.8, rz: 0.05, facing: 0.1 },
    { cx: -7.5, cz: -0.1, rx: 3.4, rz: 0.05, facing: 0.15 },
    { cx: 7.4, cz: -0.1, rx: 3.2, rz: 0.05, facing: 0.1 },
    { cx: -3.4, cz: 3.8, rx: 3.6, rz: 0.05, facing: Math.PI - 0.3 },
    { cx: 2.2, cz: 3.8, rx: 1.4, rz: 0.05, facing: Math.PI - 0.2 },
  ],
  roofs: [
    { o: [-3.45, 2.44 + up * Math.sin(angA), -0.9 - up * Math.cos(angA)], e: [1, 0], downYaw: 0, angle: angA, cols: 12, rows: 7, dx: 0.6, dz: 0.72, fill: 0.85 },
    { o: [4.0, 2.513 + up * Math.sin(angB), -0.9 - up * Math.cos(angB)], e: [1, 0], downYaw: 0, angle: angB, cols: 11, rows: 6, dx: 0.6, dz: 0.72, fill: 0.8 },
  ],
  flats: [
    { x0: -10.8, x1: -4.4, z0: -8.4, z1: -2.0, y: 3.4 },
    { x0: 1.0, x1: 7.8, z0: 5.6, z1: 12.0, y: 3.3 },
  ],
  avoid: [
    { kind: "rect", x0: -2.25, x1: -0.58, z0: 0.35, z1: 1.15 },
    ...POTS_AT.map(([x, z]) => ({ kind: "circle", c: [x, z], r: 0.22 }) as Zone),
    { kind: "circle", c: POLE_AT, r: 0.2 },
    { kind: "circle", c: [-5.1, -6.05], r: 0.55 },
    { kind: "circle", c: [1.7, 9.75], r: 0.55 },
    { kind: "rect", x0: -2.8, x1: -1.3, z0: -2.0, z1: -1.3 },
    { kind: "circle", c: [-3.15, -1.2], r: 0.2 },
    { kind: "circle", c: [3.15, -1.2], r: 0.2 },
    { kind: "rect", x0: 0.3, x1: 2.1, z0: -1.2, z1: 0.0 },
  ],
  blockers: blockers(),
  laneFrom: -10.5,
  giant: { p: [0.4, 0, -8.3], scale: 11, over: [0.4, 4.7, -5.55] },
  bounds: { x0: -14, x1: 14, z0: -0.3, z1: 9.5, y1: 10 },
  wide: { pos: [3.9, 6.9, 9.4], target: [-0.05, 2.55, -0.3], fov: 44 },
  top: { pos: [2.2, 10.5, 11.5], target: [0, 1.6, 0.2], fov: 46 },
  light: "siang",
};
/** Pieces north of this z hide while the camera stands beyond it (the camera's own side of the street). */
export const GANG_HIDE_Z = 3.7;
