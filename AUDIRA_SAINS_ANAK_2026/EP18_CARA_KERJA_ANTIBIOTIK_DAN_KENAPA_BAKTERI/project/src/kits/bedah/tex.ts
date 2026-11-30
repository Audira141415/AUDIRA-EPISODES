// Procedural PBR textures for BEDAH — no image assets, fully deterministic.
// Every generator fills an albedo + height field per pixel; the normal map is derived from the height field.
// Texture row 0 is v = 0 (DataTexture is not flipped), so "y up" in the generators is "v up" on the mesh.

import { ClampToEdgeWrapping, DataTexture, LinearFilter, LinearMipmapLinearFilter, NoColorSpace, RepeatWrapping, RGBAFormat, SRGBColorSpace, type Texture } from "three";

export type Maps = { map: Texture; normalMap: Texture };
type Rgb = [number, number, number];

export const hex = (h: string): Rgb => [parseInt(h.slice(1, 3), 16), parseInt(h.slice(3, 5), 16), parseInt(h.slice(5, 7), 16)];
export const prng = (seed: number) => {
  let s = seed % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
};

// ------------------------------------------------------------------ noise (tileable)
export const hash2 = (x: number, y: number, seed = 0) => {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(seed | 0, 1442695041);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967295;
};
const wrap = (i: number, p: number) => ((i % p) + p) % p;
/** Value noise, periodic with integer periods (px, py) in lattice units. */
export const vnoise = (x: number, y: number, px: number, py: number, seed = 0) => {
  const xi = Math.floor(x), yi = Math.floor(y);
  const fx = x - xi, fy = y - yi;
  const ux = fx * fx * (3 - 2 * fx), uy = fy * fy * (3 - 2 * fy);
  const x0 = wrap(xi, px), x1 = wrap(xi + 1, px), y0 = wrap(yi, py), y1 = wrap(yi + 1, py);
  const a = hash2(x0, y0, seed), b = hash2(x1, y0, seed), c = hash2(x0, y1, seed), d = hash2(x1, y1, seed);
  return a + (b - a) * ux + (c - a) * uy + (a - b - c + d) * ux * uy;
};
/** Fractal noise 0..1; (u, v) in 0..1, `f` = base lattice cells across (integer → tileable). */
export const fbm = (u: number, v: number, f: number, oct: number, seed = 0, fy = f) => {
  let a = 0.5, s = 0, n = 0, px = f, py = fy;
  for (let i = 0; i < oct; i++) {
    s += a * vnoise(u * px, v * py, px, py, seed + i * 31);
    n += a;
    a *= 0.5;
    px *= 2;
    py *= 2;
  }
  return s / n;
};

const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const ss = (a: number, b: number, x: number) => {
  const t = c01((x - a) / (b - a));
  return t * t * (3 - 2 * t);
};
const lerp3 = (out: Float32Array, a: Rgb, b: Rgb, t: number) => {
  out[0] = a[0] + (b[0] - a[0]) * t;
  out[1] = a[1] + (b[1] - a[1]) * t;
  out[2] = a[2] + (b[2] - a[2]) * t;
};

// ------------------------------------------------------------------ builder
/** px[0..2] = colour 0..255, px[3] = height (arbitrary units), px[4] = alpha 0..1 */
type Fill = (u: number, v: number, px: Float32Array) => void;

const finish = (t: DataTexture, srgb: boolean, repeat: boolean) => {
  t.colorSpace = srgb ? SRGBColorSpace : NoColorSpace;
  t.generateMipmaps = true;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.wrapS = RepeatWrapping;
  t.wrapT = repeat ? RepeatWrapping : ClampToEdgeWrapping;
  t.anisotropy = 16;
  t.needsUpdate = true;
  return t;
};

/**
 * Build albedo (+alpha) and a normal map. `bump` scales the height gradient (height units × pixels);
 * `tileV` false keeps the texture clamped vertically (a section that is drawn once).
 */
export const build = (w: number, h: number, fill: Fill, bump = 1, tileV = true): Maps => {
  const col = new Uint8Array(w * h * 4);
  const H = new Float32Array(w * h);
  const px = new Float32Array(5);
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      px[3] = 0;
      px[4] = 1;
      fill((x + 0.5) / w, (y + 0.5) / h, px);
      const k = (y * w + x) * 4;
      col[k] = px[0] < 0 ? 0 : px[0] > 255 ? 255 : px[0];
      col[k + 1] = px[1] < 0 ? 0 : px[1] > 255 ? 255 : px[1];
      col[k + 2] = px[2] < 0 ? 0 : px[2] > 255 ? 255 : px[2];
      col[k + 3] = c01(px[4]) * 255;
      H[y * w + x] = px[3];
    }
  const nrm = new Uint8Array(w * h * 4);
  for (let y = 0; y < h; y++) {
    const yu = tileV ? (y + 1) % h : Math.min(h - 1, y + 1), yd = tileV ? (y + h - 1) % h : Math.max(0, y - 1);
    for (let x = 0; x < w; x++) {
      const xr = (x + 1) % w, xl = (x + w - 1) % w;
      const dx = (H[y * w + xr] - H[y * w + xl]) * bump, dy = (H[yu * w + x] - H[yd * w + x]) * bump;
      const il = 1 / Math.hypot(dx, dy, 1);
      const k = (y * w + x) * 4;
      nrm[k] = (-dx * il * 0.5 + 0.5) * 255;
      nrm[k + 1] = (-dy * il * 0.5 + 0.5) * 255;
      nrm[k + 2] = (il * 0.5 + 0.5) * 255;
      nrm[k + 3] = 255;
    }
  }
  return { map: finish(new DataTexture(col, w, h, RGBAFormat), true, tileV), normalMap: finish(new DataTexture(nrm, w, h, RGBAFormat), false, tileV) };
};

const cache = new Map<string, Maps>();
const memo = (key: string, make: () => Maps) => {
  let m = cache.get(key);
  if (!m) cache.set(key, (m = make()));
  return m;
};

// ------------------------------------------------------------------ brick (running bond)
/** One repeat = `across` bricks × `courses` courses. Height: brick faces proud of recessed mortar. */
export const brick = (o: { across?: number; courses?: number; seed?: number; base?: string; dark?: string; light?: string; mortar?: string } = {}) =>
  memo("brick" + JSON.stringify(o), () => {
    const { across = 6, courses = 24, seed = 3 } = o;
    const B = hex(o.base ?? "#b4522e"), D = hex(o.dark ?? "#6b2d20"), L = hex(o.light ?? "#cc7648"), M = hex(o.mortar ?? "#b3aa9b");
    const jx = 0.045, jy = 0.17; // joint width as a fraction of a brick cell (≈ 10 mm)
    return build(1024, 1024, (u, v, px) => {
      const row = Math.floor(v * courses);
      const fy = v * courses - row;
      const xo = u * across + (row % 2) * 0.5;
      const bi = wrap(Math.floor(xo), across);
      const fx = xo - Math.floor(xo);
      const r = hash2(bi, row, seed), r2 = hash2(bi, row, seed + 7), r3 = hash2(bi, row, seed + 13);
      // rounded-rectangle mask with slightly ragged arrises
      const rag = (fbm(u, v, 96, 2, seed + 40) - 0.5) * 0.03;
      const ex = Math.min(fx, 1 - fx) - jx / 2 + rag * 0.6, ey = Math.min(fy, 1 - fy) - jy / 2 + rag * 2;
      const face = ss(0, 0.012, ex) * ss(0, 0.045, ey);
      const grain = fbm(u, v, 128, 4, seed + 3) - 0.5, blot = fbm(u, v, 24, 3, seed + 5) - 0.5;
      // most bricks orange-red, a fifth burnt dark, a few pale
      const t = r < 0.2 ? 0.75 + r2 * 0.25 : r2 * 0.28;
      lerp3(px, B, D, t);
      if (r > 0.9) lerp3(px, [px[0], px[1], px[2]], L, 0.6);
      const sh = 1 + grain * 0.22 + blot * 0.18 + (r3 - 0.5) * 0.14;
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      const mo = 1 + (fbm(u, v, 160, 3, seed + 9) - 0.5) * 0.3;
      px[0] = M[0] * mo + (px[0] - M[0] * mo) * face;
      px[1] = M[1] * mo + (px[1] - M[1] * mo) * face;
      px[2] = M[2] * mo + (px[2] - M[2] * mo) * face;
      px[3] = face * (1 + grain * 0.35) + (1 - face) * 0.25 * mo;
    }, 5);
  });

// ------------------------------------------------------------------ woven bamboo (gedek, 2/2 twill herringbone)
export const weave = (o: { strips?: number; seed?: number; a?: string; b?: string } = {}) =>
  memo("weave" + JSON.stringify(o), () => {
    const { strips = 32, seed = 5 } = o;
    const A = hex(o.a ?? "#cdb47c"), Bc = hex(o.b ?? "#b99d64");
    const band = 8; // twill direction flips every `band` strips → zigzag
    return build(1024, 1024, (u, v, px) => {
      const x = u * strips, y = v * strips;
      const i = Math.floor(x), j = Math.floor(y);
      const fx = x - i, fy = y - j;
      const dir = Math.floor(i / band) % 2 ? 1 : -1;
      const over = wrap(i + dir * j, 4) < 2; // true → the vertical strip is on top
      const along = over ? fy : fx, across = over ? fx : fy;
      const id = over ? i : j;
      const tone = hash2(id, over ? 1 : 2, seed), fib = fbm(over ? u : v, over ? v : u, 256, 2, seed + (over ? 3 : 4), 8);
      lerp3(px, over ? A : Bc, over ? Bc : A, tone * 0.3);
      // strip arches across its width and dips where it passes under its neighbours
      const arch = Math.sin(Math.PI * across), dip = 0.55 + 0.45 * Math.sin(Math.PI * along);
      const edge = ss(0, 0.1, across) * ss(0, 0.1, 1 - across);
      const sh = (0.85 + 0.15 * arch * dip) * (0.94 + fib * 0.12) * (0.9 + 0.1 * edge);
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = arch * dip * 0.9 + edge * 0.2;
    }, 5);
  });

// ------------------------------------------------------------------ thatch (rumbia / welit strips) with alpha fringe
/** One strip of folded palm leaves: blades hang from the top edge (v = 1) and end raggedly near v = 0. */
export const thatch = (o: { blades?: number; seed?: number } = {}) =>
  memo("thatch" + JSON.stringify(o), () => {
    const { blades = 90, seed = 7 } = o;
    const C1 = hex("#c2a465"), C2 = hex("#8f7440"), C3 = hex("#6f6248"), C4 = hex("#d8c088");
    return build(1024, 512, (u, v, px) => {
      // two interleaved blade layers; the nearer one wins where it exists
      let best = -1, bh = 0;
      for (let layer = 0; layer < 2; layer++) {
        const x = u * blades * (layer ? 0.83 : 1) + layer * 0.37 + (fbm(u, v, 6, 2, seed + layer) - 0.5) * 0.9 * (1 - v);
        const i = Math.floor(x), f = x - i;
        const n = Math.round(blades * (layer ? 0.83 : 1));
        const id = wrap(i, n);
        const len = 0.72 + hash2(id, layer, seed) * 0.28; // blade length (fraction of strip height)
        const wdt = 0.55 + hash2(id, layer + 5, seed) * 0.4;
        const tip = c01((v - (1 - len)) / 0.22); // taper toward the tip
        const half = (wdt * (0.25 + 0.75 * Math.sqrt(tip))) / 2;
        const d = Math.abs(f - 0.5);
        if (v > 1 - len && d < half) {
          const hgt = (1 - d / half) * 0.6 + layer * 0.5 + 0.2;
          if (hgt > bh) { bh = hgt; best = id * 2 + layer; }
        }
      }
      if (best < 0) { px[0] = 60; px[1] = 48; px[2] = 30; px[4] = 0; return; }
      const r = hash2(best, 11, seed), r2 = hash2(best, 12, seed);
      lerp3(px, C1, C2, r);
      if (r2 > 0.82) lerp3(px, [px[0], px[1], px[2]], C3, 0.7);
      else if (r2 < 0.12) lerp3(px, [px[0], px[1], px[2]], C4, 0.7);
      const streak = fbm(u, v, 512, 2, seed + 20, 6);
      const sh = (0.72 + 0.28 * c01(bh)) * (0.86 + streak * 0.28) * (0.8 + 0.2 * v);
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = bh;
      px[4] = 1;
    }, 3, false);
  });

// ------------------------------------------------------------------ wood (grain along u)
export const wood = (o: { seed?: number; base?: string; dark?: string; rings?: number } = {}) =>
  memo("wood" + JSON.stringify(o), () => {
    const { seed = 9, rings = 14 } = o;
    const B = hex(o.base ?? "#a9743f"), D = hex(o.dark ?? "#6d4424");
    return build(1024, 512, (u, v, px) => {
      const warp = fbm(u, v, 3, 3, seed, 4) * 2.2;
      const g = Math.sin((v * rings + warp) * Math.PI * 2) * 0.5 + 0.5;
      const fine = fbm(u, v, 12, 3, seed + 2, 256);
      const t = c01(g * 0.6 + fine * 0.55 - 0.1);
      lerp3(px, B, D, t);
      const sh = 0.9 + fbm(u, v, 8, 2, seed + 5) * 0.2;
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = 1 - t * 0.7 + fine * 0.3;
    }, 2.2);
  });

// ------------------------------------------------------------------ bamboo culm (u around, v along; nodes drawn by geometry)
export const bamboo = (o: { seed?: number; base?: string; dark?: string } = {}) =>
  memo("bamboo" + JSON.stringify(o), () => {
    const { seed = 13 } = o;
    const B = hex(o.base ?? "#c8ad6a"), D = hex(o.dark ?? "#927840");
    return build(256, 1024, (u, v, px) => {
      const fib = fbm(u, v, 64, 3, seed, 4), blot = fbm(u, v, 4, 3, seed + 3, 10);
      lerp3(px, B, D, c01(fib * 0.5 + blot * 0.7 - 0.2));
      // a darker ring every node (4 nodes per repeat)
      const n = Math.abs(((v * 4) % 1) - 0.5) * 2;
      const ring = 1 - ss(0.94, 1, n) * 0.45;
      px[0] *= ring; px[1] *= ring; px[2] *= ring;
      px[3] = fib * 0.5;
    }, 1.5);
  });

// ------------------------------------------------------------------ fired clay (roof tiles, pots)
export const clay = (o: { seed?: number } = {}) =>
  memo("clay" + JSON.stringify(o), () => {
    const { seed = 17 } = o;
    return build(512, 512, (u, v, px) => {
      const a = fbm(u, v, 6, 4, seed), b = fbm(u, v, 96, 3, seed + 4);
      const sh = 205 + (a - 0.5) * 70 + (b - 0.5) * 50;
      px[0] = sh; px[1] = sh; px[2] = sh; // neutral: the colour comes from the material / instance colour
      px[3] = a * 0.6 + b * 0.6;
    }, 2.5);
  });

// ------------------------------------------------------------------ plaster / concrete (neutral, tinted by material colour)
export const plaster = (o: { seed?: number; rough?: number } = {}) =>
  memo("plaster" + JSON.stringify(o), () => {
    const { seed = 21, rough = 1 } = o;
    return build(1024, 1024, (u, v, px) => {
      const a = fbm(u, v, 5, 5, seed), b = fbm(u, v, 160, 3, seed + 4), s = fbm(u, v, 3, 3, seed + 8, 40);
      const sh = 222 + (a - 0.5) * 46 * rough + (b - 0.5) * 30 * rough + (s - 0.5) * 16;
      px[0] = sh; px[1] = sh; px[2] = sh;
      px[3] = b * 0.7 + a * 0.3;
    }, 1.6 * rough);
  });

// ------------------------------------------------------------------ packed earth yard
export const dirt = (o: { seed?: number; base?: string; dark?: string } = {}) =>
  memo("dirt" + JSON.stringify(o), () => {
    const { seed = 23 } = o;
    const B = hex(o.base ?? "#cf9f74"), D = hex(o.dark ?? "#a97a52"), P = hex("#e6c7a0");
    return build(1024, 1024, (u, v, px) => {
      const big = fbm(u, v, 4, 4, seed), mid = fbm(u, v, 24, 4, seed + 3), fine = fbm(u, v, 200, 2, seed + 6);
      lerp3(px, B, D, c01(big * 0.9 + mid * 0.5 - 0.35));
      // pale pebbles and dark specks
      const peb = ss(0.74, 0.8, fbm(u, v, 90, 2, seed + 9));
      lerp3(px, [px[0], px[1], px[2]], P, peb * 0.32);
      const sh = 0.93 + fine * 0.14;
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = mid * 0.5 + fine * 0.3 + peb * 0.5;
    }, 2.0);
  });

// ------------------------------------------------------------------ grass
export const grass = (o: { seed?: number } = {}) =>
  memo("grass" + JSON.stringify(o), () => {
    const { seed = 27 } = o;
    const A = hex("#73904a"), B = hex("#58773a"), Y = hex("#a3ab62");
    return build(1024, 1024, (u, v, px) => {
      const big = fbm(u, v, 5, 4, seed), blade = fbm(u, v, 220, 2, seed + 3, 70), mid = fbm(u, v, 40, 3, seed + 5);
      lerp3(px, A, B, c01(big * 0.8 + mid * 0.6 - 0.3));
      lerp3(px, [px[0], px[1], px[2]], Y, ss(0.55, 0.8, blade) * 0.5);
      const sh = 0.8 + blade * 0.4;
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = blade + mid * 0.5;
    }, 2.6);
  });

// ------------------------------------------------------------------ soil section (the cut face of the ground slab)
/**
 * Drawn once top-to-bottom (v = 1 is the ground surface), tiling sideways. Bands, as fractions of the face height:
 * a thin fill/yard layer, dark topsoil with roots and stones, subsoil, then cracked rock.
 */
export const soilSection = (o: { seed?: number; top?: string } = {}) =>
  memo("soil" + JSON.stringify(o), () => {
    const { seed = 31 } = o;
    const FILL = hex(o.top ?? "#c58c5c"), TOP = hex("#4a3320"), SUB = hex("#7a4f2e"), ROCK = hex("#77726a"), ROCKD = hex("#4f4b45"), STONE = hex("#8f867a");
    return build(2048, 1024, (u, v, px) => {
      const d = 1 - v; // depth 0 (surface) … 1 (bottom)
      const wob = (fbm(u, 0.5, 6, 3, seed, 1) - 0.5) * 0.05;
      const big = fbm(u, v, 8, 5, seed + 2, 4), mid = fbm(u, v, 48, 4, seed + 4, 24), fine = fbm(u, v, 320, 2, seed + 6, 160);
      const t1 = ss(0.035 + wob * 0.2, 0.05 + wob * 0.2, d); // fill → topsoil
      const t2 = ss(0.3 + wob, 0.42 + wob, d + (big - 0.5) * 0.12); // topsoil → subsoil
      const t3 = ss(0.58 + wob, 0.66 + wob, d + (big - 0.5) * 0.1); // subsoil → rock
      lerp3(px, FILL, TOP, t1);
      lerp3(px, [px[0], px[1], px[2]], SUB, t2);
      lerp3(px, [px[0], px[1], px[2]], ROCK, t3);
      // mottling: dark clods in the soil, pale stones, cracks in the rock
      const clod = ss(0.5, 0.72, mid) * (1 - t3) * t1;
      lerp3(px, [px[0], px[1], px[2]], TOP, clod * 0.55 * (0.3 + t2));
      const st = ss(0.72, 0.75, fbm(u, v, 110, 2, seed + 9, 55)) * t1 * (1 - t3 * 0.5);
      lerp3(px, [px[0], px[1], px[2]], STONE, st * 0.55);
      const crack = 1 - ss(0.0, 0.035, Math.abs(fbm(u, v, 10, 4, seed + 12, 5) - 0.5));
      lerp3(px, [px[0], px[1], px[2]], ROCKD, crack * t3 * 0.85);
      const sh = (0.8 + mid * 0.3 + fine * 0.1) * (1 - 0.1 * d);
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = mid * 0.7 + fine * 0.5 + st * 1.2 - crack * t3 * 1.5 + big * 0.4;
    }, 3, false);
  });

// ------------------------------------------------------------------ rubble stone masonry (batu kali)
/** River stones packed in mortar: jittered cells, each a stone with its own tone, pale recessed joints. */
export const rubble = (o: { seed?: number; cells?: number } = {}) =>
  memo("rubble" + JSON.stringify(o), () => {
    const { seed = 43, cells = 7 } = o;
    const S1 = hex("#8f8b84"), S2 = hex("#5f5c58"), S3 = hex("#a79f90"), M = hex("#b8b1a4");
    return build(512, 512, (u, v, px) => {
      const x = u * cells, y = v * cells;
      const xi = Math.floor(x), yi = Math.floor(y);
      let d1 = 9, d2 = 9, id = 0;
      for (let dy = -1; dy <= 1; dy++)
        for (let dx = -1; dx <= 1; dx++) {
          const cx = wrap(xi + dx, cells), cy = wrap(yi + dy, cells);
          const fx = xi + dx + 0.5 + (hash2(cx, cy, seed) - 0.5) * 0.8, fy = yi + dy + 0.5 + (hash2(cx, cy, seed + 1) - 0.5) * 0.8;
          const dd = Math.hypot(x - fx, y - fy);
          if (dd < d1) { d2 = d1; d1 = dd; id = cx * 31 + cy; } else if (dd < d2) d2 = dd;
        }
      const edge = d2 - d1; // 0 on the joint between two stones
      const stone = ss(0.05, 0.14, edge);
      const r = hash2(id, 3, seed), r2 = hash2(id, 5, seed);
      lerp3(px, S1, S2, r * 0.8);
      if (r2 > 0.75) lerp3(px, [px[0], px[1], px[2]], S3, 0.6);
      const grain = fbm(u, v, 90, 3, seed + 7);
      const sh = (0.82 + grain * 0.3) * (0.78 + 0.22 * ss(0.05, 0.4, edge));
      px[0] = M[0] + (px[0] * sh - M[0]) * stone;
      px[1] = M[1] + (px[1] * sh - M[1]) * stone;
      px[2] = M[2] + (px[2] * sh - M[2]) * stone;
      px[3] = stone * (0.7 + 0.5 * ss(0.05, 0.5, edge)) + grain * 0.2;
    }, 4);
  });

// ------------------------------------------------------------------ roof-tile sheet (distant houses: rows of pan tiles in one texture)
export const tileSheet = (o: { seed?: number; cols?: number; rows?: number } = {}) =>
  memo("tileSheet" + JSON.stringify(o), () => {
    const { seed = 37, cols = 12, rows = 10 } = o;
    const A = hex("#c2582e"), B = hex("#8e3c22"), L = hex("#d98050");
    return build(1024, 1024, (u, v, px) => {
      const c = Math.floor(u * cols), r = Math.floor(v * rows);
      const fx = u * cols - c, fy = v * rows - r;
      const t = hash2(c, r, seed), t2 = hash2(c, r, seed + 3);
      lerp3(px, A, B, t * 0.42);
      if (t2 > 0.86) lerp3(px, [px[0], px[1], px[2]], L, 0.35);
      // pan with a raised side roll; each course steps down over the one below it
      const roll = Math.exp(-Math.pow((fx - 0.86) / 0.1, 2));
      const pan = Math.sin(Math.PI * Math.min(1, fx / 0.74)) * -0.35;
      const lap = fy; // 0 at the bottom edge of the visible course
      const hgt = roll * 0.9 + pan + lap * 0.7;
      const edge = ss(0, 0.06, fy);
      const sh = (0.86 + 0.14 * edge) * (0.92 + 0.12 * roll + 0.08 * fbm(u, v, 128, 2, seed + 6));
      px[0] *= sh; px[1] *= sh; px[2] *= sh;
      px[3] = hgt;
    }, 6);
  });

// ------------------------------------------------------------------ leaf card (palm / banana / tree foliage) with alpha
export const leafCard = (kind: "frond" | "banana" | "canopy", seed = 41) =>
  memo("leaf" + kind + seed, () => {
    const G1 = hex("#4f8a2c"), G2 = hex("#2f5f1e"), G3 = hex("#86b244");
    const rnd = prng(seed * 31 + 7);
    const leaves = Array.from({ length: 64 }, (_, i) => {
      const a = rnd() * Math.PI * 2, r = Math.sqrt(rnd()) * 0.4;
      return { x: 0.5 + Math.cos(a) * r, y: 0.5 + Math.sin(a) * r, c: Math.cos(i * 2.4), s: Math.sin(i * 2.4), l: 0.075 + rnd() * 0.05, w: 0.032 + rnd() * 0.018, tone: rnd() };
    });
    return build(512, 512, (u, v, px) => {
      const x = u - 0.5;
      let a = 0, hgt = 0, tone = 0.4;
      if (kind === "frond") {
        // one solid blade with a saw-toothed edge; the leaflets are drawn as tone, not as see-through gaps
        // (a comb of alpha stripes shimmered against the sky whenever the camera moved)
        const n = 20, s = v * n + Math.abs(x) * 6;
        const f = s - Math.floor(s);
        const reach = 0.47 * Math.sin(Math.PI * Math.pow(v, 0.8)) + 0.02;
        a = Math.abs(x) < reach * (0.8 + 0.2 * (1 - Math.abs(f - 0.5) * 2)) ? 1 : 0;
        const rachis = Math.abs(x) < 0.012;
        hgt = 1 - Math.abs(f - 0.5) * 2;
        tone = 0.25 + (1 - hgt) * 0.5 + hash2(Math.floor(s), x > 0 ? 1 : 2, seed) * 0.25 + (rachis ? 0.3 : 0);
      } else if (kind === "banana") {
        const half = 0.4 * Math.pow(Math.sin(Math.PI * Math.pow(c01(v), 0.75)), 0.7);
        const tear = fbm(u, v, 40, 2, seed, 90);
        a = Math.abs(x) < half * (tear > 0.74 && Math.abs(x) > half * 0.35 ? 0 : 1) ? 1 : 0;
        const vein = Math.abs(((v * 46 + Math.abs(x) * 30) % 1) - 0.5);
        hgt = vein + (Math.abs(x) < 0.02 ? 1.5 : 0);
        tone = 0.25 + vein * 0.5 + (Math.abs(x) < 0.018 ? -0.6 : 0);
      } else {
        // a spray of small leaves (later leaves overlap earlier ones)
        for (const L of leaves) {
          const dx = u - L.x, dy = v - L.y;
          const lx = (dx * L.c + dy * L.s) / L.l, ly = (-dx * L.s + dy * L.c) / L.w;
          const q = lx * lx + ly * ly;
          if (q < 1) { a = 1; hgt = 1.6 - Math.abs(ly) * 1.2; tone = L.tone * 0.9 + Math.abs(ly) * 0.15; }
        }
      }
      lerp3(px, G1, G2, c01(tone));
      lerp3(px, [px[0], px[1], px[2]], G3, c01(hgt * 0.35 - 0.1));
      px[3] = hgt;
      px[4] = a;
    }, 1.5, false);
  });

// ------------------------------------------------------------------ single-channel fbm (shader lookups: rot, damp, stains)
let _noise: Texture | null = null;
export const noiseTex = () => {
  if (_noise) return _noise;
  const N = 512;
  const data = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const u = (x + 0.5) / N, v = (y + 0.5) / N;
      const k = (y * N + x) * 4;
      data[k] = fbm(u, v, 6, 5, 51) * 255;
      data[k + 1] = fbm(u, v, 24, 4, 53) * 255;
      data[k + 2] = fbm(u, v, 96, 3, 55) * 255;
      data[k + 3] = 255;
    }
  const t = new DataTexture(data, N, N, RGBAFormat);
  t.colorSpace = NoColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.minFilter = LinearMipmapLinearFilter;
  t.magFilter = LinearFilter;
  t.generateMipmaps = true;
  t.needsUpdate = true;
  return (_noise = t);
};
