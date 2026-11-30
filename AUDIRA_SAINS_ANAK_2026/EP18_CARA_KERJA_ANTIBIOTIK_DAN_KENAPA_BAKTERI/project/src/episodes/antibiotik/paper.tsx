// EP18 Antibiotik — PAPERWORLD skin (ported from EP77). Sets, camera and timing stay; this layer turns every
// surface into cut cardstock and relights each scene as a paper diorama: low warm key with long shadows + one
// cool fill per scene (mint / cobalt / blue-grey).
// r2 (jury r1 material 2 "clay/plastic"): smooth primitives are re-cut as low-poly folded card (flat-shaded
// facets = fold lines), the grain is scaled to each object's size (it was ~invisible), roughness follows the
// fibres, and every closed object gets a pale cut-edge rim plus a thin darker backing card (inverted hulls).
import React from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BackSide, BufferGeometry, CapsuleGeometry, Color, CylinderGeometry, FrontSide, InstancedMesh, Mesh, MeshBasicMaterial,
  MeshStandardMaterial, PointLight, SkinnedMesh, SphereGeometry, SpotLight, Vector3, type Material, type Object3D, type Texture,
} from "three";
import { grainMaps, paperFace } from "../../kits/paperworld/material/paper.ts";
import { PALETTE } from "../../kits/paperworld/tokens.ts";
import type { Look } from "../../kits/bedah/Stage.tsx";

type PName = keyof typeof PALETTE;
const NAMES = Object.keys(PALETTE) as PName[];
const LIN = NAMES.map((n) => new Color(PALETTE[n]));
const BRIGHT: PName[] = ["ivory", "coralLight", "goldLight", "mintLight", "cobaltLight", "ivoryShade"];

const nearest = (c: Color): PName => {
  let best: PName = "ivory", d = Infinity;
  LIN.forEach((p, i) => {
    const dd = (p.r - c.r) ** 2 + (p.g - c.g) ** 2 * 1.3 + (p.b - c.b) ** 2;
    if (dd < d) { d = dd; best = NAMES[i]; }
  });
  return best;
};
const hashStr = (s: string) => {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return (h >>> 0) / 4294967296;
};
const resolve = (c: string) => (c in PALETTE ? PALETTE[c as PName] : c);

const MADE = new WeakSet<Material>();
/** Register an episode-made paper material so PaperSkin leaves it alone. */
export const keepPaper = <T extends Material>(m: T): T => { MADE.add(m); return m; };

// ── grain scaled per object ────────────────────────────────────────────────
const REPEATS = [1, 2, 3, 5, 8, 12];
const texCache = new Map<number, { map: Texture; bump: Texture }>();
const grainAt = (rep: number) => {
  let t = texCache.get(rep);
  if (!t) {
    const g = grainMaps();
    const map = g.albedo.clone(), bump = g.bump.clone();
    map.repeat.set(rep, rep); bump.repeat.set(rep, rep);
    map.needsUpdate = bump.needsUpdate = true;
    texCache.set(rep, (t = { map, bump }));
  }
  return t;
};
const CORE = new Color("#fff9ee");
const faceCache = new Map<string, MeshStandardMaterial>();
/** Paper face: grain at `rep`, fibre-driven roughness, flat-shaded facets (fold lines). */
const face = (color: string, rep: number, rough: number) => {
  const k = `${color}|${rep}|${rough}`;
  let m = faceCache.get(k);
  if (!m) {
    const base = paperFace(color);
    const { map, bump } = grainAt(rep);
    m = new MeshStandardMaterial({
      color: new Color(resolve(color)),
      map, bumpMap: bump, bumpScale: 2.6, roughnessMap: bump, roughness: rough, metalness: 0, flatShading: false,
    });
    m.onBeforeCompile = base.onBeforeCompile;
    m.customProgramCacheKey = base.customProgramCacheKey;
    MADE.add(m);
    faceCache.set(k, m);
  }
  return m;
};

// ── cut edge + backing card (inverted hulls) ───────────────────────────────
const hullCache = new Map<string, MeshStandardMaterial>();
const hull = (color: string, thick: number, kind: "edge" | "back") => {
  const k = `${color}|${thick}|${kind}`;
  let m = hullCache.get(k);
  if (!m) {
    const c = new Color(resolve(color));
    if (kind === "edge") c.lerp(CORE, 0.6);
    else c.multiplyScalar(0.42);
    const { map } = grainAt(3);
    m = new MeshStandardMaterial({ color: c, map, roughness: 0.95, metalness: 0, side: BackSide });
    m.onBeforeCompile = (sh) => {
      sh.vertexShader = sh.vertexShader.replace(
        "#include <begin_vertex>",
        `#include <begin_vertex>\n  transformed += normalize( objectNormal ) * ${thick.toFixed(4)};`,
      );
    };
    m.customProgramCacheKey = () => `paper-hull-${thick.toFixed(4)}`;
    MADE.add(m);
    hullCache.set(k, m);
  }
  return m;
};

// ── low-poly re-cut of smooth primitives ───────────────────────────────────
const geoCache = new Map<string, BufferGeometry>();
const recut = (g: BufferGeometry): BufferGeometry | null => {
  const p = (g as unknown as { parameters?: Record<string, number> }).parameters;
  if (!p) return null;
  let k = "", make: (() => BufferGeometry) | null = null;
  if (g instanceof CapsuleGeometry) {
    const len = p.height ?? p.length;
    k = `cap|${p.radius}|${len}`;
    make = () => new CapsuleGeometry(p.radius, len, 3, 11);
  } else if (g instanceof SphereGeometry && p.widthSegments > 14 && p.phiLength >= 6.28 && p.thetaLength >= 3.14) {
    k = `sph|${p.radius}`;
    make = () => new SphereGeometry(p.radius, 13, 9);
  } else if (g instanceof CylinderGeometry && p.radialSegments > 16) {
    k = `cyl|${p.radiusTop}|${p.radiusBottom}|${p.height}|${p.openEnded}`;
    make = () => new CylinderGeometry(p.radiusTop, p.radiusBottom, p.height, 16, 1, !!p.openEnded);
  }
  if (!make) return null;
  let r = geoCache.get(k);
  if (!r) geoCache.set(k, (r = make()));
  return r;
};

const WS = new Vector3();
const worldRadius = (mesh: Mesh) => {
  const g = mesh.geometry;
  if (!g.boundingSphere) g.computeBoundingSphere();
  mesh.updateWorldMatrix(true, false);
  WS.setFromMatrixScale(mesh.matrixWorld);
  const s = Math.max(WS.x, WS.y, WS.z) || 1;
  return { r: (g.boundingSphere?.radius ?? 1) * s, s };
};

const colourFor = (mesh: Mesh, m: Material): string | null => {
  if (MADE.has(m) || m.customProgramCacheKey?.() === "paper-safe-bump") return null;
  if (mesh.userData?.keepMat) return null;
  if (m instanceof MeshBasicMaterial) return m.toneMapped === false ? null : "brownDeep";
  if (!(m instanceof MeshStandardMaterial)) return null;
  if (m.emissiveMap || (m.emissive && m.emissive.getHex() !== 0 && m.emissiveIntensity > 0.3)) return null; // lamps
  const c = m.color.clone().convertLinearToSRGB();
  const lum = 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
  if (lum < 0.05) return "#2a1f1a";
  if (m.map && lum > 0.85) return BRIGHT[Math.floor(hashStr(mesh.name + (mesh.parent?.name ?? "")) * BRIGHT.length)];
  return nearest(c);
};

const ROUGH = [0.8, 0.88, 0.95];

const skinMesh = (mesh: Mesh, add: [Object3D, Mesh][]) => {
  const src = mesh.material;
  const single = Array.isArray(src) ? null : src;
  const { r, s } = worldRadius(mesh);
  const rep = REPEATS.reduce((b, v) => (Math.abs(v - r * 2.2) < Math.abs(b - r * 2.2) ? v : b), REPEATS[0]);
  const rough = ROUGH[Math.floor(hashStr(mesh.uuid) * ROUGH.length)];
  let col: string | null = null;
  if (Array.isArray(src)) mesh.material = src.map((m) => { const c = colourFor(mesh, m); return c ? face(c, rep, rough) : m; });
  else if ((col = colourFor(mesh, src))) mesh.material = face(col, rep, rough);
  if (!col || !single) return;
  const lowPoly = recut(mesh.geometry);
  if (lowPoly) mesh.geometry = lowPoly;
  // hulls only on closed, opaque, mid-size props (not rooms, grounds, instanced swarms or skinned rigs)
  const plain = !(mesh instanceof InstancedMesh) && !(mesh instanceof SkinnedMesh);
  if (!plain || single.side !== FrontSide || single.transparent || mesh.userData.noHull || r > 2.6 || r < 0.02) return;
  const t = Math.min(0.06, Math.max(0.008, r * 0.05));
  const q = (x: number) => Math.round((x / s) * 2000) / 2000;
  for (const [kind, k] of [["edge", 1], ["back", 1.9]] as const) {
    const h = new Mesh(mesh.geometry, hull(col, q(t * k), kind));
    h.userData.papered = true;
    h.userData.keepMat = true;
    h.castShadow = false;
    h.receiveShadow = kind === "edge";
    h.renderOrder = mesh.renderOrder;
    add.push([mesh, h]);
  }
};

const LAMP_GAIN = 0.32;
const WHITE = new Color("#fff4e2");

/** Replaces every mesh material with paper (GLBs included, as they load) and dims kit lamps for ivory card. */
export const PaperSkin: React.FC = () => {
  const scene = useThree((s) => s.scene);
  useFrame(() => {
    const add: [Object3D, Mesh][] = [];
    scene.traverse((o) => {
      const pl = o as PointLight | SpotLight;
      if ((pl as PointLight).isPointLight || (pl as SpotLight).isSpotLight) {
        if (pl.userData.keepLight) return;
        if (pl.userData.paperI !== pl.intensity) {
          pl.intensity *= LAMP_GAIN;
          pl.userData.origColor ??= pl.color.clone();
          pl.color.copy(pl.userData.origColor).lerp(WHITE, 0.45);
          pl.userData.paperI = pl.intensity;
        }
        return;
      }
      const mesh = o as Mesh;
      if (!mesh.isMesh || mesh.userData.papered) return;
      mesh.userData.papered = true;
      skinMesh(mesh, add);
    });
    for (const [parent, h] of add) parent.add(h);
  }, 0);
  return null;
};

/**
 * BEDAH look → paper-diorama look (DOCUMENTARY_WARM grade, exposure 0.82, AO on).
 * Low warm sun for long directional shadows; `fill` is the scene's cool counter-colour; `haze` is the pastel
 * band between background and midground.
 */
export const paperLook = (L: Look, o: { fill: string; haze: string; zenith: string; dir?: [number, number, number]; sun?: number }): Look => ({
  ...L,
  sun: { dir: o.dir ?? [-0.82, 0.27, 0.46], color: "#ffd9a6", intensity: o.sun ?? 4.4 },
  hemi: { sky: o.fill, ground: "#5a4436", intensity: L.hemi.intensity * 0.45 },
  fog: { color: o.haze, density: L.fog.density * 0.45 },
  sky: { zenith: o.zenith, horizon: o.haze, cover: 0, cloud: "#ffffff", shade: o.haze, drift: 0 },
  exposure: 0.82,
  bloom: 0.05,
  ao: 1,
  grade: { contrast: 0.3, sat: 1.04, vignette: 0.26, grain: 0.014, tint: "#fff0dc" },
});
