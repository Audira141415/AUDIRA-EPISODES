// Material helpers: PBR materials from the procedural maps, with per-use repeat (textures are shared, only the
// transform differs) and cached by key so a set never builds the same material twice.

import { Color, DoubleSide, MeshStandardMaterial, Vector2, type Side, type Texture } from "three";
import type { Maps } from "./tex.ts";

const rep = (t: Texture, rx: number, ry: number, ox = 0, oy = 0) => {
  const c = t.clone();
  c.repeat.set(rx, ry);
  c.offset.set(ox, oy);
  c.needsUpdate = true;
  return c;
};

export type MatOpts = {
  /** texture repeats per UV unit (geometry UVs are in metres when built with the geo helpers) */
  repeat?: [number, number];
  offset?: [number, number];
  color?: string;
  roughness?: number;
  metalness?: number;
  bump?: number;
  alphaTest?: number;
  side?: Side;
  double?: boolean;
  emissive?: string;
  emissiveIntensity?: number;
};

const cache = new Map<string, MeshStandardMaterial>();

export const mat = (key: string, maps: Maps | null, o: MatOpts = {}) => {
  const k = key + JSON.stringify(o);
  let mm = cache.get(k);
  if (mm) return mm;
  const [rx, ry] = o.repeat ?? [1, 1];
  const [ox, oy] = o.offset ?? [0, 0];
  mm = new MeshStandardMaterial({
    color: new Color(o.color ?? "#ffffff"),
    roughness: o.roughness ?? 0.9,
    metalness: o.metalness ?? 0,
    map: maps ? rep(maps.map, rx, ry, ox, oy) : null,
    normalMap: maps ? rep(maps.normalMap, rx, ry, ox, oy) : null,
    normalScale: new Vector2(o.bump ?? 1, o.bump ?? 1),
    alphaTest: o.alphaTest ?? 0,
    emissive: new Color(o.emissive ?? "#000000"),
    emissiveIntensity: o.emissiveIntensity ?? 1,
  });
  if (o.alphaTest) mm.alphaToCoverage = true;
  if (o.double) mm.side = DoubleSide;
  else if (o.side !== undefined) mm.side = o.side;
  cache.set(k, mm);
  return mm;
};

/** Plain coloured material (no maps). */
export const flat = (color: string, roughness = 0.85, extra: MatOpts = {}) => mat("flat", null, { color, roughness, ...extra });
