// NEKAT set "kebun": a farm yard — packed-earth yard, a wooden kandang (chicken coop), hay bales, a farmhouse with a
// teras, a well, a hand cart, a bamboo saung, banana trees and coconut palms, rice terraces stepping up behind, hills.
// Pure data (node + browser): the picture is Kebun.tsx.
import type { Zone } from "../crowd.ts";
import type { HouseSpec } from "./parts.tsx";
import type { SetMeta } from "../types.ts";

export const KEBUN_HOUSE: HouseSpec = {
  x: 4.4, z: -1.4, face: 1, w: 6.2, h: 2.8, d: 6.0, wall: "#e2b47c", plint: "#b07a4a", trim: "#fbf2e2",
  roof: { kind: "gable", color: "#c9663f", line: "#a94f2f", rise: 1.5, front: 1.3 },
  door: { x: -1.2, color: "#7a5233" }, windows: [{ x: 1.4, w: 1.4, curtain: "#f2d36b" }], columns: "#d8b07a",
};
export const KANDANG = { x0: -4.6, x1: -1.6, z0: -2.9, z1: -1.0 };
export const BALE = { p: [-1.6, 0, 0.75] as [number, number, number], s: [1.0, 0.62, 0.7] as [number, number, number] };
export const WELL: [number, number, number] = [5.8, 0, 2.7];
export const CART = { p: [6.7, 0, 0.5] as [number, number, number], yaw: -0.4 };
export const SAUNG = { p: [-8.6, 0, -2.6] as [number, number, number], yaw: 0.3 };
const ang = Math.atan(1.5 / 3.0), up = 0.38;
export const KEBUN: SetMeta = {
  id: "kebun",
  about: "kebun/sawah + kandang: farm yard, chicken coop, hay bales, farmhouse, well, cart, saung, banana + coconut trees, rice terraces behind",
  hero: [0.4, 0, 1.0],
  watch: { p: [-3.1, 0, -0.25], yaw: 0.45 },
  perch: { p: [-1.6, 0.62, 0.75], yaw: 1.15 },
  ground: [
    { x0: -6.5, x1: 6.5, z0: -0.5, z1: 4.3 },
    { x0: -13, x1: 13, z0: -0.5, z1: 6.5 },
  ],
  tops: [
    [-2.1, -1.1, 0.4, 1.1, 0.62],
    [-6.15, -5.05, -0.7, 0.1, 0.62], [-5.95, -5.25, -0.55, -0.05, 1.24],
    [5.2, 6.4, 2.1, 3.3, 0.72],
    [6.05, 7.35, 0.1, 0.9, 0.8],
    [-9.9, -7.3, -3.8, -1.4, 0.6],
  ],
  ledges: [
    { cx: -1.6, cz: 0.75, rx: 0.42, rz: 0.25, facing: 1.0 },
    { cx: -5.6, cz: -0.3, rx: 0.42, rz: 0.3, facing: 0.6 },
    { cx: 6.7, cz: 0.5, rx: 0.55, rz: 0.3, facing: -0.5 },
    { cx: -8.6, cz: -2.6, rx: 1.0, rz: 0.9, facing: 0.4 },
  ],
  roofs: [{ o: [1.6, 2.28 + up * Math.sin(ang), -0.1 - up * Math.cos(ang)], e: [1, 0], downYaw: 0, angle: ang, cols: 10, rows: 7, dx: 0.6, dz: 0.72, fill: 0.85 }],
  flats: [],
  avoid: [
    { kind: "circle", c: [WELL[0], WELL[2]], r: 0.75 },
    { kind: "circle", c: [1.9, -0.3], r: 0.38 },
    { kind: "rect", x0: 5.9, x1: 7.5, z0: 0.0, z1: 1.1 },
    { kind: "rect", x0: -3.5, x1: -2.5, z0: -1.0, z1: 0.05 },
    { kind: "rect", x0: -4.8, x1: -1.4, z0: -3.1, z1: -0.9 },
    { kind: "rect", x0: 1.0, x1: 7.8, z0: -7.5, z1: -0.1 },
    { kind: "circle", c: [-6.8, -1.6], r: 0.35 },
    { kind: "circle", c: [8.8, -1.4], r: 0.35 },
    { kind: "circle", c: [-9.5, 1.5], r: 0.35 },
  ],
  blockers: [
    { min: [1.0, 0, -7.6], max: [7.8, 4.3, -0.05] },
    { min: [-4.8, 0, -3.1], max: [-1.4, 2.3, -0.9] },
    { min: [-10.0, 0, -3.9], max: [-7.2, 3.6, -1.3] },
    { min: [5.1, 0, 2.0], max: [6.5, 2.4, 3.4] },
    { min: [5.9, 0, 0.0], max: [7.5, 1.0, 1.1] },
    { min: [-2.1, 0, 0.4], max: [-1.1, 0.62, 1.1] },
    { min: [-6.2, 0, -0.75], max: [-5.0, 1.25, 0.15] },
    { min: [-7.0, 0, -1.8], max: [-6.6, 2.2, -1.4] },
    { min: [8.6, 0, -1.6], max: [9.0, 2.2, -1.2] },
  ],
  laneFrom: -11,
  giant: { p: [4.0, 0, -8.8], scale: 11, over: [4.0, 4.4, -4.4] },
  bounds: { x0: -14, x1: 14, z0: -0.4, z1: 12, y1: 10 },
  wide: { pos: [4.2, 6.6, 10.5], target: [0, 2.0, -0.6], fov: 44 },
  top: { pos: [2.0, 10.5, 12.0], target: [0, 1.4, 0.4], fov: 46 },
  light: "siang",
};
void ({} as Zone);
