// NEKAT materials: matte "toy clay" — high roughness, a faint thumbed-clay bump, flat real colours (no gradients,
// no emissive glow). Everything is cached by colour/options so a thousand props share a handful of materials.
import {
  CanvasTexture, DoubleSide, FrontSide, LinearFilter, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace, type Texture,
} from "three";
import { rng } from "../math.ts";

let noise: CanvasTexture | null = null;
/** Soft lumpy value noise (clay surface) used as a bump map. */
export const clayNoise = (): CanvasTexture => {
  if (noise) return noise;
  const N = 256;
  const cv = document.createElement("canvas");
  cv.width = N;
  cv.height = N;
  const g = cv.getContext("2d")!;
  const img = g.createImageData(N, N);
  const r = rng(7);
  const G = 16;
  const grid: number[] = [];
  for (let i = 0; i < G * G; i++) grid.push(r());
  const at = (x: number, y: number) => grid[((y % G) + G) % G * G + (((x % G) + G) % G)];
  const vn = (x: number, y: number) => {
    const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi;
    const u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
    return (at(xi, yi) * (1 - u) + at(xi + 1, yi) * u) * (1 - v) + (at(xi, yi + 1) * (1 - u) + at(xi + 1, yi + 1) * u) * v;
  };
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * G, fy = (y / N) * G;
      const n = 0.6 * vn(fx, fy) + 0.3 * vn(fx * 2, fy * 2) + 0.1 * vn(fx * 4, fy * 4);
      const c = Math.round(n * 255);
      const o = (y * N + x) * 4;
      img.data[o] = img.data[o + 1] = img.data[o + 2] = c;
      img.data[o + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  noise = new CanvasTexture(cv);
  noise.wrapS = noise.wrapT = RepeatWrapping;
  noise.repeat.set(2, 2);
  return noise;
};

export type ClayOpts = { rough?: number; bump?: number; map?: Texture; double?: boolean; flatShade?: boolean };
const cache = new Map<string, MeshStandardMaterial>();
export const clay = (color: string, o: ClayOpts = {}): MeshStandardMaterial => {
  const key = `${color}|${o.rough ?? ""}|${o.bump ?? ""}|${o.map?.uuid ?? ""}|${o.double ? 1 : 0}|${o.flatShade ? 1 : 0}`;
  let m = cache.get(key);
  if (m) return m;
  m = new MeshStandardMaterial({
    color,
    roughness: o.rough ?? 0.8,
    metalness: 0,
    map: o.map ?? null,
    bumpMap: o.bump === 0 ? null : clayNoise(),
    bumpScale: o.bump ?? 0.35,
    side: o.double ? DoubleSide : FrontSide,
    flatShading: o.flatShade ?? false,
  });
  cache.set(key, m);
  return m;
};

// ------------------------------------------------------------------ flat pattern textures (canvas, crisp, no gradients)
const texCache = new Map<string, CanvasTexture>();
const canvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, repeat: [number, number] = [1, 1]) => {
  const hit = texCache.get(key);
  if (hit) return hit;
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new CanvasTexture(cv);
  t.colorSpace = SRGBColorSpace;
  t.wrapS = t.wrapT = RepeatWrapping;
  t.repeat.set(repeat[0], repeat[1]);
  t.anisotropy = 8;
  t.minFilter = LinearFilter;
  t.generateMipmaps = false;
  texCache.set(key, t);
  return t;
};

/** Sarung plaid (kotak-kotak): base + two line colours. */
export const plaid = (base: string, a: string, b: string, repeat: [number, number] = [4, 3]) =>
  canvasTex(`plaid|${base}|${a}|${b}|${repeat}`, 256, 256, (g) => {
    g.fillStyle = base;
    g.fillRect(0, 0, 256, 256);
    g.globalAlpha = 0.85;
    g.fillStyle = a;
    g.fillRect(0, 40, 256, 34);
    g.fillRect(40, 0, 34, 256);
    g.fillStyle = b;
    g.fillRect(0, 150, 256, 10);
    g.fillRect(150, 0, 10, 256);
    g.fillRect(0, 196, 256, 6);
    g.fillRect(196, 0, 6, 256);
    g.globalAlpha = 1;
  }, repeat);

/** Stripes (towel, awning, clothes). */
export const stripes = (a: string, b: string, n = 6, vertical = false) =>
  canvasTex(`stripes|${a}|${b}|${n}|${vertical}`, 128, 128, (g) => {
    g.fillStyle = a;
    g.fillRect(0, 0, 128, 128);
    g.fillStyle = b;
    for (let i = 0; i < n; i++) {
      const p = (i * 128) / n;
      if (vertical) g.fillRect(p, 0, 64 / n, 128);
      else g.fillRect(0, p, 128, 64 / n);
    }
  });

/** Paving blocks / tiles with grout lines. */
export const tiles = (fill: string, line: string, cols: number, rows: number, repeat: [number, number], offsetRows = false, lineW = 3) =>
  canvasTex(`tiles|${fill}|${line}|${cols}|${rows}|${repeat}|${offsetRows}|${lineW}`, 256, 256, (g) => {
    g.fillStyle = fill;
    g.fillRect(0, 0, 256, 256);
    g.fillStyle = line;
    const cw = 256 / cols, rh = 256 / rows;
    for (let r = 0; r < rows; r++) {
      g.fillRect(0, r * rh, 256, lineW);
      const off = offsetRows && r % 2 ? cw / 2 : 0;
      for (let c = 0; c <= cols; c++) g.fillRect(c * cw + off - lineW / 2, r * rh, lineW, rh);
    }
  }, repeat);

/** Clay roof tiles (genteng): rows of rounded scallops. */
export const genteng = (fill: string, line: string, repeat: [number, number]) =>
  canvasTex(`genteng|${fill}|${line}|${repeat}`, 256, 256, (g) => {
    g.fillStyle = fill;
    g.fillRect(0, 0, 256, 256);
    g.strokeStyle = line;
    g.lineWidth = 5;
    for (let r = 0; r < 4; r++) {
      const y = r * 64;
      g.beginPath();
      g.moveTo(0, y + 2);
      g.lineTo(256, y + 2);
      g.stroke();
      for (let c = 0; c < 4; c++) {
        const x = c * 64 + (r % 2 ? 32 : 0);
        g.beginPath();
        g.moveTo(x, y);
        g.lineTo(x, y + 64);
        g.stroke();
      }
    }
  }, repeat);
