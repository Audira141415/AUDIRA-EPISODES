// BEDAH micro-world textures for EP18 (antibiotics): agar gel, living tissue, bacterial skin, peptidoglycan mesh,
// cytoplasm, paper and blister foil. Built with the kit's `build` (albedo + normal from a height field), memoized.
// Neutral generators (skin, mesh, gel) are light grey so a material colour tints them.

import { build, fbm, hash2, hex, type Maps } from "./tex.ts";

const cache = new Map<string, Maps>();
const memo = (key: string, make: () => Maps) => {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m;
};
const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const mixc = (px: Float32Array, a: number[], b: number[], t: number) => {
  px[0] = a[0] + (b[0] - a[0]) * t;
  px[1] = a[1] + (b[1] - a[1]) * t;
  px[2] = a[2] + (b[2] - a[2]) * t;
};

/** Amber agar gel: soft lumps, fine speckle, faint streaks of the spreader. */
export const agar = (o: { seed?: number; base?: string; dark?: string } = {}) =>
  memo("agar" + JSON.stringify(o), () => {
    const s = o.seed ?? 3, B = hex(o.base ?? "#E7B866"), D = hex(o.dark ?? "#9C6A2A");
    return build(512, 512, (u, v, px) => {
      const n = fbm(u, v, 6, 5, s);
      const sp = hash2(Math.floor(u * 512), Math.floor(v * 512), s) > 0.985 ? 0.25 : 0;
      const streak = 0.5 + 0.5 * Math.sin((u * 3 + fbm(u, v, 3, 3, s + 9) * 2) * Math.PI * 8);
      mixc(px, B, D, c01(n * 0.9 - 0.15 + sp + streak * 0.08));
      px[3] = n * 2.2 + streak * 0.15;
    }, 1.6);
  });

/** Living tissue: pink folds with dark creases and pale highlights (the micro backdrop and floor). */
export const tissue = (o: { seed?: number } = {}) =>
  memo("tissue" + JSON.stringify(o), () => {
    const s = o.seed ?? 11, A = hex("#E39A8E"), Dk = hex("#7E2F37"), L = hex("#F7C6B6");
    return build(512, 512, (u, v, px) => {
      const r = Math.abs(fbm(u, v, 5, 5, s) - 0.5) * 2; // 0 at creases
      const cell = fbm(u, v, 18, 2, s + 4);
      const crease = 1 - c01(r * 3.2);
      mixc(px, A, Dk, crease * 0.85);
      if (cell > 0.62) mixc(px, [px[0], px[1], px[2]], L, (cell - 0.62) * 1.6);
      px[3] = r * 3 + cell * 0.6;
    }, 2.2);
  });

/** Bacterial skin: fine pebbling with faint lengthwise striations (neutral, tinted by the material). */
export const skin = (o: { seed?: number } = {}) =>
  memo("skin" + JSON.stringify(o), () => {
    const s = o.seed ?? 5;
    return build(256, 256, (u, v, px) => {
      const n = fbm(u, v, 16, 4, s);
      const stri = 0.5 + 0.5 * Math.sin(v * Math.PI * 2 * 22 + fbm(u, v, 4, 2, s + 7) * 4);
      const g = 168 + n * 80 + stri * 18;
      px[0] = g; px[1] = g; px[2] = g;
      px[3] = n * 2.4 + stri * 0.4;
    }, 2.4);
  });

/** Peptidoglycan: a woven lattice of glycan strands (u) cross-linked by short peptide bridges (v). Neutral. */
export const mesh = (o: { seed?: number; cells?: number } = {}) =>
  memo("mesh" + JSON.stringify(o), () => {
    const s = o.seed ?? 7, N = o.cells ?? 8;
    return build(512, 512, (u, v, px) => {
      const fu = (u * N) % 1, fv = (v * N) % 1;
      const strand = Math.max(0, 1 - Math.abs(fv - 0.5) * 7); // glycan strands along u
      const bridge = Math.max(0, 1 - Math.abs(fu - 0.5) * 9) * (hash2(Math.floor(u * N), Math.floor(v * N + 0.5), s) > 0.25 ? 1 : 0);
      const h = Math.max(strand, bridge * 0.8);
      const n = fbm(u, v, 12, 3, s);
      const g = 92 + h * 150 + n * 30;
      px[0] = g; px[1] = g; px[2] = g;
      px[3] = h * 3 + n * 0.5;
    }, 2.6);
  });

/** Cytoplasm: grainy gel with ribosome-like specks (neutral). */
export const gel = (o: { seed?: number } = {}) =>
  memo("gel" + JSON.stringify(o), () => {
    const s = o.seed ?? 13;
    return build(256, 256, (u, v, px) => {
      const n = fbm(u, v, 10, 4, s);
      const dot = fbm(u, v, 40, 1, s + 3) > 0.7 ? 1 : 0;
      const g = 170 + n * 60 - dot * 70;
      px[0] = g; px[1] = g; px[2] = g;
      px[3] = n * 1.8 + dot * 0.8;
    }, 2);
  });

/** Prescription paper: off-white fibre with ruled blue lines and a red margin. */
export const paper = () =>
  memo("paper", () =>
    build(512, 512, (u, v, px) => {
      const n = fbm(u, v, 24, 3, 21);
      const g = 236 + n * 16;
      px[0] = g; px[1] = g - 2; px[2] = g - 8;
      const line = Math.abs(((v * 14) % 1) - 0.5) < 0.035;
      if (line && v < 0.86) { px[0] = 120; px[1] = 150; px[2] = 210; }
      if (Math.abs(u - 0.12) < 0.006) { px[0] = 210; px[1] = 80; px[2] = 80; }
      if (v > 0.88 && u > 0.18 && u < 0.62 && fbm(u, v, 30, 2, 5) > 0.55) { px[0] = 40; px[1] = 60; px[2] = 120; }
      px[3] = n * 0.6;
    }, 1, false),
  );

/** Blister foil: brushed, crinkled aluminium (neutral). */
export const foil = () =>
  memo("foil", () =>
    build(256, 256, (u, v, px) => {
      const n = fbm(u, v, 8, 4, 31), b = fbm(u * 0.05, v, 1, 1, 2) * 0.2 + hash2(Math.floor(u * 256), 0, 3) * 0.1;
      const g = 175 + n * 60 + b * 40;
      px[0] = g; px[1] = g; px[2] = g + 4;
      px[3] = n * 2;
    }, 2.5),
  );
