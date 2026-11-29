// NEKAT creatures as pure data: every species is a list of clay blobs (ellipsoids, cones, tubes) per pose. The same
// data builds the three.js geometry in the browser (kit/creatureGeo.ts) and, here in plain TypeScript, the footprint
// and top-surface height map the crowd layout uses to stack hundreds of them without passing through each other.
// Creature-local frame: stands on y = 0, faces +z, its right side is −x. Metres (a chunky cat ≈ 0.62 m long).
// Pose 0 = "rest" (low, stackable: loaf / brooding / lying), pose 1 = "alt" (sitting up / standing).
import type { V3 } from "./math.ts";

export type Role = "body" | "accent" | "belly" | "nose" | "ear" | "eye" | "shine" | "mouth" | "beak" | "comb" | "horn" | "hoof";
/** st: tabby pattern mode painted in the shader: 1 body bands, 2 forehead marks, 3 tail rings (spots: body patches). */
export type Part =
  | { k: "ell"; c: V3; r: V3; rot?: V3; col: Role; st?: number; seg?: [number, number]; floor?: number }
  | { k: "cone"; c: V3; r: number; h: number; rot: V3; col: Role; flat?: number }
  | { k: "tube"; pts: V3[]; r: number; col: Role; st?: number; taper?: number };
/** An animated sub-part: rotates about `at` (tail sway / head nod). */
export type Moving = { at: V3; parts: Part[]; axis: "x" | "y"; amp: number; speed: number; mode: "sway" | "peck" };
export type PoseDef = { parts: Part[]; eyes?: { at: V3; parts: Part[] }; move?: Moving };
export type SpeciesDef = {
  id: string;
  about: string;
  poses: [PoseDef, PoseDef];
  /** share of crowd members in pose 1 (sitting up / standing) */
  altShare: number;
  /** most instances drawn (the counter can go higher; the picture is full long before) */
  cap: number;
  /** pile cap height (m) of the ending mound */
  mound: number;
  /** HUD badge colours: [body, accent, belly, nose] come from the spec */
  badge: "cat" | "chicken" | "duck" | "goat";
};

// ------------------------------------------------------------------ small vector helpers (Euler like three.js)
const rx = (v: V3, a: number): V3 => [v[0], v[1] * Math.cos(a) - v[2] * Math.sin(a), v[1] * Math.sin(a) + v[2] * Math.cos(a)];
const ry = (v: V3, a: number): V3 => [v[0] * Math.cos(a) + v[2] * Math.sin(a), v[1], -v[0] * Math.sin(a) + v[2] * Math.cos(a)];
const rz = (v: V3, a: number): V3 => [v[0] * Math.cos(a) - v[1] * Math.sin(a), v[0] * Math.sin(a) + v[1] * Math.cos(a), v[2]];
/** three.js Euler rotation applied to a vector: "YXZ" = Ry·Rx·Rz, "XYZ" = Rx·Ry·Rz. */
export const rotE = (v: V3, r: V3, order: "YXZ" | "XYZ"): V3 => (order === "YXZ" ? ry(rx(rz(v, r[2]), r[0]), r[1]) : rx(ry(rz(v, r[2]), r[1]), r[0]));
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const shiftParts = (ps: Part[], d: V3): Part[] =>
  ps.map((p) => (p.k === "tube" ? { ...p, pts: p.pts.map((q) => add(q, d)) } : { ...p, c: add(p.c, d) }));

// ------------------------------------------------------------------ the cat (from the approved preview)
const catHead = (H: V3, tiltX: number) => {
  const r = 0.155;
  const at = (lon: number, lat: number, rr: number): V3 => add(H, rx([Math.cos(lat) * Math.sin(lon) * rr, Math.sin(lat) * rr, Math.cos(lat) * Math.cos(lon) * rr], tiltX));
  const parts: Part[] = [
    { k: "ell", c: H, r: [r * 1.1, r * 0.94, r], col: "body", st: 2, rot: [tiltX, 0, 0], seg: [32, 22] },
    { k: "ell", c: at(0.32, -0.38, r * 0.86), r: [0.062, 0.05, 0.05], col: "belly", rot: [tiltX, 0.3, 0] },
    { k: "ell", c: at(-0.32, -0.38, r * 0.86), r: [0.062, 0.05, 0.05], col: "belly", rot: [tiltX, -0.3, 0] },
    { k: "ell", c: at(0, -0.55, r * 0.86), r: [0.045, 0.035, 0.04], col: "belly", rot: [tiltX, 0, 0] },
    { k: "ell", c: at(0, -0.2, r), r: [0.022, 0.015, 0.016], col: "nose", rot: [tiltX, 0, 0], seg: [12, 8] },
    { k: "cone", c: at(0.6, 0.7, r * 0.98), r: 0.068, h: 0.13, col: "body", rot: [tiltX - 0.1, 0, -0.5] },
    { k: "cone", c: at(-0.6, 0.7, r * 0.98), r: 0.068, h: 0.13, col: "body", rot: [tiltX - 0.1, 0, 0.5] },
    { k: "cone", c: at(0.6, 0.66, r * 1.08), r: 0.042, h: 0.085, col: "ear", rot: [tiltX - 0.1, 0, -0.5], flat: 0.3 },
    { k: "cone", c: at(-0.6, 0.66, r * 1.08), r: 0.042, h: 0.085, col: "ear", rot: [tiltX - 0.1, 0, 0.5], flat: 0.3 },
  ];
  const m0 = at(0, -0.36, r * 1.005), mL = at(0.17, -0.42, r * 0.99), mR = at(-0.17, -0.42, r * 0.99);
  parts.push({ k: "tube", pts: [mR, [mR[0] * 0.5 + m0[0] * 0.5, mR[1] - 0.012, (mR[2] + m0[2]) / 2 + 0.004], m0], r: 0.0045, col: "mouth" });
  parts.push({ k: "tube", pts: [m0, [mL[0] * 0.5 + m0[0] * 0.5, mL[1] - 0.012, (mL[2] + m0[2]) / 2 + 0.004], mL], r: 0.0045, col: "mouth" });
  return { parts, eyeL: at(0.4, 0.02, r * 0.97), eyeR: at(-0.4, 0.02, r * 0.97) };
};
/** Bead eyes around their midpoint (blink = squash in y). */
const beadEyes = (eL: V3, eR: V3, tiltX: number, size = 1): { at: V3; parts: Part[] } => {
  const at: V3 = [(eL[0] + eR[0]) / 2, (eL[1] + eR[1]) / 2, (eL[2] + eR[2]) / 2];
  const parts: Part[] = [];
  for (const [p, side] of [[eL, 1], [eR, -1]] as [V3, number][]) {
    const c: V3 = [p[0] - at[0], p[1] - at[1], p[2] - at[2]];
    parts.push({ k: "ell", c, r: [0.024 * size, 0.032 * size, 0.014 * size], col: "eye", rot: [tiltX, side * 0.4, 0], seg: [16, 12] });
    parts.push({ k: "ell", c: [c[0] + 0.008 * size, c[1] + 0.012 * size, c[2] + 0.012 * size], r: [0.0075 * size, 0.0075 * size, 0.005 * size], col: "shine", seg: [8, 6] });
  }
  return { at, parts };
};
const CAT: SpeciesDef = (() => {
  const hl = catHead([0, 0.27, 0.2], 0.05), hs = catHead([0, 0.52, 0.06], -0.05);
  const loaf: PoseDef = {
    parts: [
      { k: "ell", c: [0, 0.165, -0.03], r: [0.21, 0.17, 0.27], col: "body", st: 1, seg: [40, 26], floor: 0 },
      { k: "ell", c: [0, 0.115, 0.13], r: [0.135, 0.1, 0.1], col: "belly", rot: [0.3, 0, 0], seg: [20, 14] },
      { k: "ell", c: [0.08, 0.03, 0.225], r: [0.042, 0.03, 0.05], col: "belly", seg: [14, 10] },
      { k: "ell", c: [-0.08, 0.03, 0.225], r: [0.042, 0.03, 0.05], col: "belly", seg: [14, 10] },
      ...hl.parts,
    ],
    eyes: beadEyes(hl.eyeL, hl.eyeR, 0.05),
    move: { at: [-0.06, 0.07, -0.28], axis: "y", amp: -0.28, speed: 2.1, mode: "sway", parts: [{ k: "tube", pts: [[0, 0, 0], [-0.1, -0.025, -0.05], [-0.22, -0.03, 0.02], [-0.265, -0.03, 0.15], [-0.245, -0.03, 0.28]].map((q) => add(q as V3, [-0.06, 0.07, -0.28])), r: 0.04, col: "body", st: 3, taper: 0.35 }] },
  };
  const sit: PoseDef = {
    parts: [
      { k: "ell", c: [0, 0.22, -0.03], r: [0.185, 0.2, 0.235], col: "body", st: 1, rot: [-1.25, 0, 0], seg: [36, 26], floor: 0 },
      { k: "ell", c: [0, 0.25, 0.1], r: [0.105, 0.15, 0.08], col: "belly", rot: [0.15, 0, 0], seg: [20, 14] },
      { k: "ell", c: [0.13, 0.105, -0.04], r: [0.085, 0.1, 0.13], col: "body", seg: [18, 12], floor: 0 },
      { k: "ell", c: [-0.13, 0.105, -0.04], r: [0.085, 0.1, 0.13], col: "body", seg: [18, 12], floor: 0 },
      { k: "ell", c: [0.065, 0.14, 0.13], r: [0.04, 0.12, 0.042], col: "belly", rot: [0.12, 0, 0], seg: [14, 10] },
      { k: "ell", c: [-0.065, 0.14, 0.13], r: [0.04, 0.12, 0.042], col: "belly", rot: [0.12, 0, 0], seg: [14, 10] },
      { k: "ell", c: [0.068, 0.025, 0.165], r: [0.045, 0.028, 0.055], col: "belly", seg: [12, 8] },
      { k: "ell", c: [-0.068, 0.025, 0.165], r: [0.045, 0.028, 0.055], col: "belly", seg: [12, 8] },
      ...hs.parts,
    ],
    eyes: beadEyes(hs.eyeL, hs.eyeR, -0.05),
    move: { at: [-0.05, 0.05, -0.2], axis: "y", amp: -0.28, speed: 2.1, mode: "sway", parts: [{ k: "tube", pts: [[0, 0, 0], [-0.1, -0.015, -0.03], [-0.2, -0.015, 0.05], [-0.23, -0.015, 0.18], [-0.17, -0.015, 0.3]].map((q) => add(q as V3, [-0.05, 0.05, -0.2])), r: 0.036, col: "body", st: 3, taper: 0.35 }] },
  };
  return { id: "kucing", about: "chubby toy cat (loaf / sitting), tabby stripes, spots or plain", poses: [loaf, sit], altShare: 0.3, cap: 1100, mound: 2.2, badge: "cat" };
})();

// ------------------------------------------------------------------ chicken
const chickenHead = (dy: number): Part[] => shiftParts([
  { k: "ell", c: [0, 0.44, 0.12], r: [0.085, 0.09, 0.085], col: "body", seg: [22, 16] },
  { k: "ell", c: [0, 0.545, 0.125], r: [0.026, 0.03, 0.026], col: "comb", seg: [10, 8] },
  { k: "ell", c: [0, 0.535, 0.075], r: [0.024, 0.026, 0.024], col: "comb", seg: [10, 8] },
  { k: "ell", c: [0, 0.53, 0.17], r: [0.022, 0.024, 0.022], col: "comb", seg: [10, 8] },
  { k: "cone", c: [0, 0.43, 0.222], r: 0.026, h: 0.065, col: "beak", rot: [Math.PI / 2, 0, 0], flat: 0.8 },
  { k: "ell", c: [0, 0.383, 0.18], r: [0.018, 0.03, 0.015], col: "comb", seg: [10, 8] },
  { k: "ell", c: [0.058, 0.462, 0.175], r: [0.014, 0.018, 0.01], col: "eye", seg: [10, 8] },
  { k: "ell", c: [-0.058, 0.462, 0.175], r: [0.014, 0.018, 0.01], col: "eye", seg: [10, 8] },
  { k: "ell", c: [0.062, 0.468, 0.183], r: [0.005, 0.005, 0.004], col: "shine", seg: [6, 4] },
  { k: "ell", c: [-0.054, 0.468, 0.183], r: [0.005, 0.005, 0.004], col: "shine", seg: [6, 4] },
], [0, dy, 0]);
const chickenBody = (dy: number, floor?: number): Part[] => shiftParts([
  { k: "ell", c: [0, 0.24, -0.02], r: [0.16, 0.15, 0.2], col: "body", st: 1, seg: [32, 22], floor },
  { k: "ell", c: [0, 0.23, 0.1], r: [0.12, 0.12, 0.1], col: "belly", seg: [20, 14] },
  { k: "ell", c: [0.145, 0.255, -0.03], r: [0.04, 0.1, 0.15], col: "accent", rot: [-0.2, 0, 0.15], seg: [16, 12] },
  { k: "ell", c: [-0.145, 0.255, -0.03], r: [0.04, 0.1, 0.15], col: "accent", rot: [-0.2, 0, -0.15], seg: [16, 12] },
  { k: "ell", c: [0, 0.37, -0.2], r: [0.045, 0.12, 0.06], col: "accent", rot: [-0.6, 0, 0], seg: [14, 10] },
  { k: "ell", c: [0.05, 0.34, -0.19], r: [0.035, 0.1, 0.05], col: "accent", rot: [-0.5, 0, 0.3], seg: [14, 10] },
  { k: "ell", c: [-0.05, 0.34, -0.19], r: [0.035, 0.1, 0.05], col: "accent", rot: [-0.5, 0, -0.3], seg: [14, 10] },
], [0, dy, 0]);
const CHICKEN: SpeciesDef = {
  id: "ayam", about: "round toy chicken (brooding / standing), red comb", altShare: 0.45, cap: 1000, mound: 2.0, badge: "chicken",
  poses: [
    { parts: chickenBody(-0.085, 0), move: { at: [0, 0.27, 0.1], axis: "x", amp: 0.32, speed: 1.3, mode: "peck", parts: chickenHead(-0.1) } },
    {
      parts: [
        ...chickenBody(0),
        { k: "tube", pts: [[0.06, 0.13, 0], [0.063, 0.06, 0.01], [0.065, 0.012, 0.02]], r: 0.014, col: "beak" },
        { k: "tube", pts: [[-0.06, 0.13, 0], [-0.063, 0.06, 0.01], [-0.065, 0.012, 0.02]], r: 0.014, col: "beak" },
        { k: "ell", c: [0.065, 0.01, 0.05], r: [0.035, 0.01, 0.05], col: "beak", seg: [10, 6] },
        { k: "ell", c: [-0.065, 0.01, 0.05], r: [0.035, 0.01, 0.05], col: "beak", seg: [10, 6] },
      ],
      move: { at: [0, 0.37, 0.1], axis: "x", amp: 0.42, speed: 1.5, mode: "peck", parts: chickenHead(0) },
    },
  ],
};

// ------------------------------------------------------------------ duck
const duckHead = (dy: number): Part[] => shiftParts([
  { k: "ell", c: [0, 0.335, 0.105], r: [0.058, 0.09, 0.058], col: "body", rot: [0.25, 0, 0], seg: [16, 12] },
  { k: "ell", c: [0, 0.43, 0.13], r: [0.08, 0.078, 0.085], col: "body", seg: [22, 16] },
  { k: "ell", c: [0, 0.412, 0.218], r: [0.042, 0.017, 0.058], col: "beak", seg: [14, 8] },
  { k: "ell", c: [0.055, 0.448, 0.172], r: [0.013, 0.017, 0.01], col: "eye", seg: [10, 8] },
  { k: "ell", c: [-0.055, 0.448, 0.172], r: [0.013, 0.017, 0.01], col: "eye", seg: [10, 8] },
  { k: "ell", c: [0.059, 0.454, 0.18], r: [0.005, 0.005, 0.004], col: "shine", seg: [6, 4] },
  { k: "ell", c: [-0.051, 0.454, 0.18], r: [0.005, 0.005, 0.004], col: "shine", seg: [6, 4] },
], [0, dy, 0]);
const duckBody = (dy: number, floor?: number): Part[] => shiftParts([
  { k: "ell", c: [0, 0.22, -0.03], r: [0.15, 0.13, 0.23], col: "body", rot: [0.15, 0, 0], st: 1, seg: [32, 22], floor },
  { k: "cone", c: [0, 0.285, -0.255], r: 0.06, h: 0.13, col: "body", rot: [-2.05, 0, 0], flat: 0.55 },
  { k: "ell", c: [0, 0.22, 0.1], r: [0.11, 0.11, 0.09], col: "belly", seg: [18, 12] },
  { k: "ell", c: [0.128, 0.245, -0.05], r: [0.035, 0.08, 0.15], col: "accent", rot: [-0.1, 0, 0.12], seg: [16, 12] },
  { k: "ell", c: [-0.128, 0.245, -0.05], r: [0.035, 0.08, 0.15], col: "accent", rot: [-0.1, 0, -0.12], seg: [16, 12] },
], [0, dy, 0]);
const DUCK: SpeciesDef = {
  id: "bebek", about: "plump toy duck (sitting / standing), flat bill, paddle feet", altShare: 0.5, cap: 1000, mound: 1.9, badge: "duck",
  poses: [
    { parts: duckBody(-0.08, 0), move: { at: [0, 0.2, 0.1], axis: "x", amp: 0.22, speed: 1.1, mode: "peck", parts: duckHead(-0.08) } },
    {
      parts: [
        ...duckBody(0),
        { k: "tube", pts: [[0.05, 0.11, 0], [0.053, 0.05, 0.01], [0.055, 0.01, 0.02]], r: 0.014, col: "beak" },
        { k: "tube", pts: [[-0.05, 0.11, 0], [-0.053, 0.05, 0.01], [-0.055, 0.01, 0.02]], r: 0.014, col: "beak" },
        { k: "ell", c: [0.056, 0.007, 0.06], r: [0.045, 0.007, 0.055], col: "beak", seg: [10, 6] },
        { k: "ell", c: [-0.056, 0.007, 0.06], r: [0.045, 0.007, 0.055], col: "beak", seg: [10, 6] },
      ],
      move: { at: [0, 0.29, 0.1], axis: "x", amp: 0.26, speed: 1.2, mode: "peck", parts: duckHead(0) },
    },
  ],
};

// ------------------------------------------------------------------ goat
const goatHead = (dy: number): { parts: Part[]; eyes: { at: V3; parts: Part[] } } => {
  const parts = shiftParts([
    { k: "ell", c: [0, 0.585, 0.26], r: [0.1, 0.14, 0.1], col: "body", rot: [0.5, 0, 0], st: 1, seg: [18, 14] },
    { k: "ell", c: [0, 0.72, 0.33], r: [0.13, 0.12, 0.14], col: "body", st: 2, seg: [26, 18] },
    { k: "ell", c: [0, 0.675, 0.44], r: [0.085, 0.07, 0.08], col: "belly", seg: [18, 12] },
    { k: "ell", c: [0, 0.69, 0.515], r: [0.03, 0.02, 0.014], col: "nose", seg: [10, 8] },
    { k: "ell", c: [0.15, 0.735, 0.29], r: [0.075, 0.026, 0.036], col: "body", rot: [0, 0, 0.45], seg: [14, 8] },
    { k: "ell", c: [-0.15, 0.735, 0.29], r: [0.075, 0.026, 0.036], col: "body", rot: [0, 0, -0.45], seg: [14, 8] },
    { k: "ell", c: [0.165, 0.725, 0.305], r: [0.05, 0.012, 0.022], col: "ear", rot: [0, 0, 0.45], seg: [10, 6] },
    { k: "ell", c: [-0.165, 0.725, 0.305], r: [0.05, 0.012, 0.022], col: "ear", rot: [0, 0, -0.45], seg: [10, 6] },
    { k: "cone", c: [0.06, 0.86, 0.27], r: 0.028, h: 0.13, col: "horn", rot: [-0.65, 0, -0.2] },
    { k: "cone", c: [-0.06, 0.86, 0.27], r: 0.028, h: 0.13, col: "horn", rot: [-0.65, 0, 0.2] },
    { k: "cone", c: [0, 0.6, 0.45], r: 0.026, h: 0.085, col: "accent", rot: [Math.PI - 0.25, 0, 0] },
  ], [0, dy, 0]);
  return { parts, eyes: beadEyes([0.088, 0.752 + dy, 0.425], [-0.088, 0.752 + dy, 0.425], 0, 1.05) };
};
const GOAT: SpeciesDef = (() => {
  const hs = goatHead(-0.08), hl = goatHead(-0.26);
  const legs = (top: number, len: number): Part[] => [0.17, -0.25].flatMap((z) => [0.11, -0.11].flatMap((x) => [
    { k: "tube", pts: [[x, top, z], [x, top - len * 0.5, z + 0.005], [x, 0.05, z + 0.01]], r: 0.056, col: "body" } as Part,
    { k: "ell", c: [x, 0.036, z + 0.012], r: [0.06, 0.038, 0.064], col: "hoof", seg: [12, 8] } as Part,
  ]));
  const stand: PoseDef = {
    parts: [
      { k: "ell", c: [0, 0.36, -0.04], r: [0.215, 0.195, 0.32], col: "body", st: 1, seg: [36, 24] },
      { k: "ell", c: [0, 0.27, 0], r: [0.16, 0.1, 0.22], col: "belly", seg: [20, 12] },
      ...legs(0.27, 0.23),
      ...hs.parts,
    ],
    eyes: hs.eyes,
    move: { at: [0, 0.48, -0.33], axis: "x", amp: 0.35, speed: 3.2, mode: "sway", parts: [{ k: "ell", c: [0, 0.53, -0.36], r: [0.04, 0.075, 0.04], col: "body", rot: [-0.6, 0, 0], seg: [10, 8] }] },
  };
  const lie: PoseDef = {
    parts: [
      { k: "ell", c: [0, 0.2, -0.04], r: [0.21, 0.19, 0.33], col: "body", st: 1, seg: [36, 24], floor: 0 },
      ...[0.2, -0.22].flatMap((z) => [0.14, -0.14].flatMap((x) => [
        { k: "ell", c: [x, 0.05, z], r: [0.06, 0.05, 0.11], col: "body", seg: [12, 8], floor: 0 } as Part,
        { k: "ell", c: [x, 0.035, z + 0.1], r: [0.045, 0.032, 0.04], col: "hoof", seg: [10, 6] } as Part,
      ])),
      ...hl.parts,
    ],
    eyes: hl.eyes,
    move: { at: [0, 0.31, -0.34], axis: "x", amp: 0.3, speed: 2.6, mode: "sway", parts: [{ k: "ell", c: [0, 0.36, -0.37], r: [0.04, 0.075, 0.04], col: "body", rot: [-0.6, 0, 0], seg: [10, 8] }] },
  };
  return { id: "kambing", about: "big-headed toy goat (lying / standing), little horns and beard", poses: [lie, stand], altShare: 0.45, cap: 420, mound: 2.0, badge: "goat" };
})();

export const SPECIES: Record<string, SpeciesDef> = { kucing: CAT, ayam: CHICKEN, bebek: DUCK, kambing: GOAT };

// ------------------------------------------------------------------ surface samples (footprint + top height map)
/** Catmull-Rom point (uniform) on a polyline at u ∈ [0, 1]. */
const crAt = (pts: V3[], u: number): V3 => {
  const n = pts.length - 1, f = Math.min(n - 1e-6, Math.max(0, u * n)), i = Math.floor(f), t = f - i;
  const p0 = pts[Math.max(0, i - 1)], p1 = pts[i], p2 = pts[Math.min(n, i + 1)], p3 = pts[Math.min(n, i + 2)];
  const c = (a: number, b: number, cc: number, d: number) => 0.5 * (2 * b + (-a + cc) * t + (2 * a - 5 * b + 4 * cc - d) * t * t + (-a + 3 * b - 3 * cc + d) * t * t * t);
  return [c(p0[0], p1[0], p2[0], p3[0]), c(p0[1], p1[1], p2[1], p3[1]), c(p0[2], p1[2], p2[2], p3[2])];
};
/** Points on the surface of a part (local creature frame). */
export const samplePart = (p: Part, dense = 1): V3[] => {
  const out: V3[] = [];
  if (p.k === "ell") {
    const nt = Math.round(14 * dense), np = Math.round(24 * dense);
    for (let i = 0; i <= nt; i++)
      for (let j = 0; j < np; j++) {
        const th = (i / nt) * Math.PI, ph = (j / np) * Math.PI * 2;
        let v: V3 = [Math.sin(th) * Math.cos(ph) * p.r[0], Math.cos(th) * p.r[1], Math.sin(th) * Math.sin(ph) * p.r[2]];
        v = add(rotE(v, p.rot ?? [0, 0, 0], "YXZ"), p.c);
        if (p.floor !== undefined && v[1] < p.floor + 0.03) v = [v[0], p.floor + 0.03 - (p.floor + 0.03 - v[1]) * 0.12, v[2]];
        out.push(v);
      }
  } else if (p.k === "cone") {
    const f = p.flat ?? 0.6;
    out.push(add(rotE([0, p.h / 2, 0], p.rot, "XYZ"), p.c));
    for (let j = 0; j < 12; j++) {
      const a = (j / 12) * Math.PI * 2;
      out.push(add(rotE([Math.cos(a) * p.r, -p.h / 2, Math.sin(a) * p.r * f], p.rot, "XYZ"), p.c));
    }
  } else {
    for (let i = 0; i <= 16; i++) {
      const c = crAt(p.pts, i / 16), rr = p.r * (1 - (p.taper ?? 0) * (i / 16) ** 2);
      for (let j = 0; j < 6; j++) { const a = (j / 6) * Math.PI * 2; out.push([c[0] + Math.cos(a) * rr, c[1] + Math.sin(a) * rr, c[2]]); }
      out.push([c[0], c[1] + rr, c[2]]);
    }
  }
  return out;
};

export type Shape = { foot: { cx: number; cz: number; hx: number; hz: number }; top: (x: number, z: number) => number; height: number };
const shapeCache = new Map<string, Shape>();
/** Footprint rectangle (incl. tail, ears) and top-surface height function of a species pose, scale 1. */
export const shapeOf = (species: string, pose: number): Shape => {
  const key = `${species}|${pose}`;
  const hit = shapeCache.get(key);
  if (hit) return hit;
  const P = SPECIES[species].poses[pose];
  const parts = [...P.parts, ...(P.move?.parts ?? []), ...(P.eyes ? shiftParts(P.eyes.parts, P.eyes.at) : [])];
  const pts = parts.flatMap((p) => samplePart(p, p.k === "ell" && Math.max(...p.r) > 0.12 ? 2.2 : 1));
  let x0 = 1e9, x1 = -1e9, z0 = 1e9, z1 = -1e9, h = 0;
  for (const q of pts) { x0 = Math.min(x0, q[0]); x1 = Math.max(x1, q[0]); z0 = Math.min(z0, q[2]); z1 = Math.max(z1, q[2]); h = Math.max(h, q[1]); }
  const res = 0.02, nx = Math.ceil((x1 - x0) / res) + 1, nz = Math.ceil((z1 - z0) / res) + 1;
  const g = new Float32Array(nx * nz).fill(-1);
  for (const q of pts) {
    const i = Math.round((q[0] - x0) / res), j = Math.round((q[2] - z0) / res);
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      const ii = i + di, jj = j + dj;
      if (ii < 0 || jj < 0 || ii >= nx || jj >= nz) continue;
      const k = jj * nx + ii;
      if (q[1] > g[k]) g[k] = q[1];
    }
  }
  const top = (x: number, z: number) => {
    const i = Math.round((x - x0) / res), j = Math.round((z - z0) / res);
    if (i < 0 || j < 0 || i >= nx || j >= nz) return -1;
    return g[j * nx + i];
  };
  const s: Shape = { foot: { cx: (x0 + x1) / 2, cz: (z0 + z1) / 2, hx: (x1 - x0) / 2, hz: (z1 - z0) / 2 }, top, height: h };
  shapeCache.set(key, s);
  return s;
};
