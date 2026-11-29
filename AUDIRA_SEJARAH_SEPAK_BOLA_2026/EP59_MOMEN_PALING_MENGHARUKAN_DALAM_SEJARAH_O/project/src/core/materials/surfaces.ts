// Photo PBR surfaces (CC0, ambientCG 1K) for terrain, sets and low-poly GLBs.
//
// Why: jury notes (motion memory, Nov 2026) keep failing material on flat vertex-colour ground,
// plain set pieces and flat-shaded GLBs ("terbaca plastik / diorama mainan"). Procedural grain
// alone fades out at aerial distance. These maps are real scans: albedo, normal, roughness.
//
// Files: public/textures/<kind>/{color,normal,roughness[,metalness]}.jpg (source list and licence in
// public/textures/README.md). Master copy: E:/ASET/ASSET-AUDIRA/textures/.
//
// Two ways to use them:
// · UV meshes (planes, boxes, GLBs with UVs): spread `surfaceProps(maps, repeat)` into
//   <meshStandardMaterial>, or use <SurfaceMaterial> from ./Surface.tsx.
// · Anything else (heightfield terrain, flat-shaded GLBs, instanced rocks): `applySurface(material,
//   maps, opts)`. It patches onBeforeCompile with world-space triplanar sampling at two scales
//   (anti-tiling), so it needs no UVs and chains on top of an existing patch (WORLDFORGE terrain).
//   Default albedo mode "detail" keeps the material's own colour (vertex colour, style palette) and
//   only adds the photo's light/dark detail, so a style's palette survives.

import {
  Color,
  LinearSRGBColorSpace,
  type Material,
  type MeshStandardMaterial,
  type Object3D,
  RepeatWrapping,
  SRGBColorSpace,
  type Texture,
  TextureLoader,
  type WebGLProgramParametersWithUniforms,
} from "three";

export const SURFACE_KINDS = [
  "grass",
  "sand",
  "dirt",
  "rock",
  "snow",
  "wood",
  "planks",
  "bark",
  "concrete",
  "plaster",
  "metal",
  "fabric",
  "asphalt",
  "cloth",
  "denim",
] as const;
export type SurfaceKind = (typeof SURFACE_KINDS)[number];

/** Real-world size of one texture tile in metres (used for triplanar scale and default repeats). */
export const SURFACE_TILE_M: Record<SurfaceKind, number> = {
  grass: 2,
  sand: 2,
  dirt: 2,
  rock: 3,
  snow: 3,
  wood: 1,
  planks: 2,
  bark: 1,
  concrete: 2,
  plaster: 2,
  metal: 1,
  fabric: 0.5,
  asphalt: 3,
  cloth: 0.3,
  denim: 0.3,
};

const HAS_METALNESS: Partial<Record<SurfaceKind, true>> = { metal: true };

export type SurfaceMaps = {
  kind: SurfaceKind;
  map: Texture;
  normalMap: Texture;
  roughnessMap: Texture;
  metalnessMap?: Texture;
  /** Mean albedo in linear RGB (computed once on load); "detail" mode divides by it to keep hue. */
  mean: Color;
  /** Mean raw roughness value 0..1 (for `albedoSource: "roughness"`). */
  roughMean: number;
};

/** Average colour of an image (linear RGB, or raw values for data maps), via a 16×16 canvas downscale. */
const meanColor = (t: Texture, srgb = true) => {
  const img = t.image as CanvasImageSource | undefined;
  const c = new Color(0.5, 0.5, 0.5);
  if (!img || typeof document === "undefined") return c;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 16;
  const ctx = cv.getContext("2d", { willReadFrequently: true });
  if (!ctx) return c;
  ctx.drawImage(img, 0, 0, 16, 16);
  const d = ctx.getImageData(0, 0, 16, 16).data;
  let r = 0, g = 0, b = 0;
  for (let i = 0; i < d.length; i += 4) {
    r += d[i];
    g += d[i + 1];
    b += d[i + 2];
  }
  const n = d.length / 4;
  return c.setRGB(r / n / 255, g / n / 255, b / n / 255, srgb ? SRGBColorSpace : LinearSRGBColorSpace);
};

const cache = new Map<string, Promise<SurfaceMaps>>();
const loader = new TextureLoader();

const prep = (t: Texture, srgb: boolean) => {
  t.wrapS = t.wrapT = RepeatWrapping;
  t.colorSpace = srgb ? SRGBColorSpace : LinearSRGBColorSpace;
  t.anisotropy = 8;
  t.needsUpdate = true;
  return t;
};

/**
 * Loads one surface. `url(file)` maps a public path to a URL: pass Remotion's `staticFile`.
 * Cached per kind; textures are shared, so clone before changing repeat/offset on one mesh
 * (`surfaceProps` does that for you).
 */
export const loadSurface = (kind: SurfaceKind, url: (p: string) => string): Promise<SurfaceMaps> => {
  const hit = cache.get(kind);
  if (hit) return hit;
  const get = (name: string, srgb: boolean) => loader.loadAsync(url(`textures/${kind}/${name}.jpg`)).then((t) => prep(t, srgb));
  const p = Promise.all([
    get("color", true),
    get("normal", false),
    get("roughness", false),
    HAS_METALNESS[kind] ? get("metalness", false) : Promise.resolve(undefined),
  ]).then(([map, normalMap, roughnessMap, metalnessMap]) => ({ kind, map, normalMap, roughnessMap, metalnessMap, mean: meanColor(map), roughMean: meanColor(roughnessMap, false).g }));
  cache.set(kind, p);
  p.catch(() => cache.delete(kind));
  return p;
};

/** Props for <meshStandardMaterial>/<meshPhysicalMaterial> on a UV-mapped mesh. */
export const surfaceProps = (s: SurfaceMaps, repeat: number | [number, number] = 1, normalScale = 1) => {
  const [rx, ry] = typeof repeat === "number" ? [repeat, repeat] : repeat;
  const rep = (t: Texture) => {
    const c = t.clone();
    c.repeat.set(rx, ry);
    c.needsUpdate = true;
    return c;
  };
  return {
    map: rep(s.map),
    normalMap: rep(s.normalMap),
    normalScale: [normalScale, normalScale] as [number, number],
    roughnessMap: rep(s.roughnessMap),
    roughness: 1,
    ...(s.metalnessMap ? { metalnessMap: rep(s.metalnessMap), metalness: 1 } : {}),
  };
};

export type ApplySurfaceOptions = {
  /** Metres per tile; default SURFACE_TILE_M[kind]. */
  tile?: number;
  /** "detail": keep base/vertex colour, add photo detail (style-safe). "replace": base colour × photo. */
  albedo?: "detail" | "replace";
  /** 0..1 strength of the photo albedo detail (detail mode). */
  albedoStrength?: number;
  /** Normal map strength. */
  normalStrength?: number;
  /** Multiplier on the photo roughness (null = leave material roughness alone). */
  roughness?: number | null;
  /** Distance (m) where the large-scale layer takes over, so aerial shots keep texture. */
  farStart?: number;
  farEnd?: number;
  /** Optional tint multiplied over the photo albedo in replace mode. */
  tint?: string;
  /**
   * "world" (default): sample at the world position (static sets, terrain, instanced props).
   * "object": sample at the bind-pose `position`/`normal` attributes, before skinning and morphs,
   * so the texture sticks to an animated skinned mesh instead of swimming. `tile` is then in the
   * mesh's own units, and the far layer is off.
   */
  space?: "world" | "object";
  /**
   * Vertex-colour mask for one-material characters (object space only, needs `vertexColors`).
   * Very dark colours stay plain; dark and blue colours get a coarser, stronger weave. With
   * `skinMask` > 0, skin tones (hue 0–50°, mid saturation) stay smooth too.
   */
  vertexMask?: boolean;
  /**
   * Object space: where the albedo detail comes from. "roughness" uses the roughness scan's fibre
   * grain instead of the photo, for surfaces whose colour map carries a print (fabric is a check).
   */
  albedoSource?: "color" | "roughness";
  /** 0..1: how much skin tones are excluded (vertexMask only). Use 1 on the body mesh, 0 on clothes. */
  skinMask?: number;
  /** 0..1 minimum coarseness (object space), e.g. 1 for trousers. */
  coarse?: number;
};

const GLSL_COMMON = /* glsl */ `
uniform sampler2D sfMap;
uniform sampler2D sfNormal;
uniform sampler2D sfRough;
uniform float sfScale;
uniform float sfAlbedo;
uniform float sfNormalK;
uniform float sfRoughK;
uniform vec2 sfFar;
uniform vec3 sfTint;
uniform vec3 sfMean;
varying vec3 vSfW;
varying vec3 vSfN;
const mat2 SF_ROT = mat2(0.8, -0.6, 0.6, 0.8);
vec3 sfBlend(vec3 n) { vec3 b = pow(abs(n), vec3(4.0)); return b / (b.x + b.y + b.z + 1e-5); }
vec4 sfTri(sampler2D tex, vec3 p, vec3 w) {
  return texture2D(tex, p.zy) * w.x + texture2D(tex, p.xz) * w.y + texture2D(tex, p.xy) * w.z;
}
// near layer at 1x, far layer at 0.23x rotated (kills visible tiling from the air)
vec4 sfSample(sampler2D tex, vec3 w, float farK) {
  vec3 p = vSfW * sfScale;
  vec4 a = sfTri(tex, p, w);
  vec3 q = vSfW * sfScale * 0.23; q.xz = SF_ROT * q.xz;
  vec4 b = sfTri(tex, q, w);
  return mix(a, b, farK);
}
`;

// Object space: bind-pose position/normal (vSfW/vSfN hold them), plus the view-space images of the
// object axes after skinning, so a normal perturbed in bind space follows the posed limb. Fine and
// coarse (0.8x scale, stronger) weaves are both sampled and mixed by sfCo, so no UV smear at colour edges.
const GLSL_OBJECT = /* glsl */ `
uniform float sfSkinMask;
uniform float sfCoarseK;
uniform float sfRoughMean;
varying vec3 vSfAx;
varying vec3 vSfAy;
varying vec3 vSfAz;
vec3 sfHsv(vec3 c) {
  vec4 K = vec4(0.0, -1.0 / 3.0, 2.0 / 3.0, -1.0);
  vec4 p = mix(vec4(c.bg, K.wz), vec4(c.gb, K.xy), step(c.b, c.g));
  vec4 q = mix(vec4(p.xyw, c.r), vec4(c.r, p.yzx), step(p.x, c.r));
  float d = q.x - min(q.w, q.y);
  return vec3(abs(q.z + (q.w - q.y) / (6.0 * d + 1e-10)), d / (q.x + 1e-10), q.x);
}
vec3 sfTriN(vec3 p, vec3 n, vec3 w) {
  vec3 tx = texture2D(sfNormal, p.zy).xyz * 2.0 - 1.0;
  vec3 ty = texture2D(sfNormal, p.xz).xyz * 2.0 - 1.0;
  vec3 tz = texture2D(sfNormal, p.xy).xyz * 2.0 - 1.0;
  tx = vec3(tx.xy + n.zy, abs(tx.z) * n.x);
  ty = vec3(ty.xy + n.xz, abs(ty.z) * n.y);
  tz = vec3(tz.xy + n.xy, abs(tz.z) * n.z);
  return normalize(tx.zyx * w.x + ty.xzy * w.y + tz.xyz * w.z);
}
`;

let uid = 0;

/**
 * Adds a photo surface to an existing standard/physical material via world-space triplanar
 * mapping. Chains onto any onBeforeCompile already on the material. Returns the material.
 */
export const applySurface = <M extends MeshStandardMaterial>(m: M, s: SurfaceMaps, o: ApplySurfaceOptions = {}): M => {
  if (o.space === "object") return applySurfaceObject(m, s, o);
  const tile = o.tile ?? SURFACE_TILE_M[s.kind];
  const replace = (o.albedo ?? "detail") === "replace";
  const uniforms = {
    sfMap: { value: s.map },
    sfNormal: { value: s.normalMap },
    sfRough: { value: s.roughnessMap },
    sfScale: { value: 1 / tile },
    sfAlbedo: { value: o.albedoStrength ?? 0.85 },
    sfNormalK: { value: o.normalStrength ?? 1 },
    sfRoughK: { value: o.roughness ?? 1 },
    sfFar: { value: [o.farStart ?? 25, o.farEnd ?? 140] },
    sfTint: { value: new Color(o.tint ?? "#ffffff") },
    sfMean: { value: s.mean },
  };
  const useRough = o.roughness !== null;
  const prev = m.onBeforeCompile.bind(m);
  const prevKey = m.customProgramCacheKey.bind(m);
  const key = `sf-${s.kind}-${replace ? "r" : "d"}-${useRough ? 1 : 0}-${++uid}`;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSfW;\nvarying vec3 vSfN;")
      .replace(
        "#include <fog_vertex>",
        /* glsl */ `#include <fog_vertex>
        {
          mat4 sfM = modelMatrix;
          #ifdef USE_INSTANCING
          sfM = modelMatrix * instanceMatrix;
          #endif
          vSfW = (sfM * vec4(transformed, 1.0)).xyz;
          vSfN = normalize(mat3(sfM) * objectNormal);
        }`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL_COMMON)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 sfW3 = sfBlend(normalize(vSfN));
        float sfFarK = smoothstep(sfFar.x, sfFar.y, length(vSfW - cameraPosition));
        {
          vec3 sfC = sfSample(sfMap, sfW3, sfFarK).rgb;
          ${
            replace
              ? "diffuseColor.rgb *= sfC * sfTint;"
              : /* glsl */ `// photo detail around its own mean, as luminance, so base colour/hue stays
          float sfL = dot(sfC, vec3(0.2126, 0.7152, 0.0722)) / (dot(sfMean, vec3(0.2126, 0.7152, 0.0722)) + 1e-3);
          vec3 sfD = vec3(clamp(sfL, 0.0, 2.2));
          diffuseColor.rgb *= mix(vec3(1.0), sfD, sfAlbedo);`
          }
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        {
          // whiteout-blended triplanar normal (Golus), then back to view space
          vec3 wN = normalize(vSfN);
          vec3 p = vSfW * sfScale;
          vec3 q = vSfW * sfScale * 0.23; q.xz = SF_ROT * q.xz;
          vec3 tx = mix(texture2D(sfNormal, p.zy).xyz, texture2D(sfNormal, q.zy).xyz, sfFarK) * 2.0 - 1.0;
          vec3 ty = mix(texture2D(sfNormal, p.xz).xyz, texture2D(sfNormal, q.xz).xyz, sfFarK) * 2.0 - 1.0;
          vec3 tz = mix(texture2D(sfNormal, p.xy).xyz, texture2D(sfNormal, q.xy).xyz, sfFarK) * 2.0 - 1.0;
          tx = vec3(tx.xy + wN.zy, abs(tx.z) * wN.x);
          ty = vec3(ty.xy + wN.xz, abs(ty.z) * wN.y);
          tz = vec3(tz.xy + wN.xy, abs(tz.z) * wN.z);
          vec3 sfWN = normalize(tx.zyx * sfW3.x + ty.xzy * sfW3.y + tz.xyz * sfW3.z);
          sfWN = normalize(mix(wN, sfWN, sfNormalK));
          vec3 sfVN = normalize((viewMatrix * vec4(sfWN, 0.0)).xyz);
          vec3 sfVG = normalize((viewMatrix * vec4(wN, 0.0)).xyz);
          // keep any perturbation already applied (normal maps, terrain bump): add our delta
          normal = normalize(normal + (sfVN - sfVG));
        }`,
      );
    if (useRough) {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        roughnessFactor = clamp(mix(roughnessFactor, sfSample(sfRough, sfW3, sfFarK).g, 0.45) * sfRoughK, 0.04, 1.0);`,
      );
    }
  };
  m.customProgramCacheKey = () => `${prevKey()}|${key}`;
  m.needsUpdate = true;
  return m;
};

/**
 * Object-space variant of applySurface (`space: "object"`), for skinned characters: the photo is
 * pinned to the bind pose, so it moves with the limbs. Detail albedo only (palette kept).
 */
const applySurfaceObject = <M extends MeshStandardMaterial>(m: M, s: SurfaceMaps, o: ApplySurfaceOptions): M => {
  const tile = o.tile ?? SURFACE_TILE_M[s.kind];
  const masked = !!o.vertexMask;
  const fromRough = o.albedoSource === "roughness";
  const uniforms = {
    sfMap: { value: s.map },
    sfNormal: { value: s.normalMap },
    sfRough: { value: s.roughnessMap },
    sfScale: { value: 1 / tile },
    sfAlbedo: { value: o.albedoStrength ?? 0.5 },
    sfNormalK: { value: o.normalStrength ?? 0.7 },
    sfRoughK: { value: o.roughness ?? 1 },
    sfFar: { value: [0, 1] },
    sfTint: { value: new Color("#ffffff") },
    sfMean: { value: s.mean },
    sfRoughMean: { value: s.roughMean },
    sfSkinMask: { value: o.skinMask ?? 0 },
    sfCoarseK: { value: o.coarse ?? 0 },
  };
  const useRough = o.roughness !== null;
  const prev = m.onBeforeCompile.bind(m);
  const prevKey = m.customProgramCacheKey.bind(m);
  const key = `sfo-${s.kind}-${masked ? 1 : 0}-${fromRough ? 1 : 0}-${useRough ? 1 : 0}-${++uid}`;
  m.onBeforeCompile = (sh: WebGLProgramParametersWithUniforms, r) => {
    prev(sh, r);
    Object.assign(sh.uniforms, uniforms);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vSfW;\nvarying vec3 vSfN;\nvarying vec3 vSfAx;\nvarying vec3 vSfAy;\nvarying vec3 vSfAz;")
      .replace(
        "#include <fog_vertex>",
        /* glsl */ `#include <fog_vertex>
        {
          vSfW = position;
          vSfN = normalize(normal);
          mat3 sfB = mat3(1.0);
          #ifdef USE_SKINNING
          sfB = mat3(skinMatrix);
          #endif
          #ifdef USE_INSTANCING
          sfB = mat3(instanceMatrix) * sfB;
          #endif
          vSfAx = normalMatrix * (sfB * vec3(1.0, 0.0, 0.0));
          vSfAy = normalMatrix * (sfB * vec3(0.0, 1.0, 0.0));
          vSfAz = normalMatrix * (sfB * vec3(0.0, 0.0, 1.0));
        }`,
      );
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\n" + GLSL_COMMON + GLSL_OBJECT)
      .replace(
        "#include <color_fragment>",
        /* glsl */ `#include <color_fragment>
        vec3 sfW3 = sfBlend(normalize(vSfN));
        float sfK = 1.0;          // 0 = leave this fragment plain
        float sfCo = sfCoarseK;   // 0 = fine weave, 1 = coarse weave
        ${
          masked
            ? /* glsl */ `#if defined(USE_COLOR) || defined(USE_COLOR_ALPHA)
        {
          vec3 sfH = sfHsv(pow(max(vColor.rgb, vec3(0.0)), vec3(1.0 / 2.2)));
          float sfHue = sfH.x < 0.5 ? sfH.x : sfH.x - 1.0;   // reds wrap to just below 0
          float sfSkin = smoothstep(-0.05, -0.02, sfHue) * (1.0 - smoothstep(0.12, 0.15, sfHue))
                       * smoothstep(0.10, 0.16, sfH.y) * (1.0 - smoothstep(0.62, 0.72, sfH.y))
                       * smoothstep(0.24, 0.34, sfH.z);
          sfK = (1.0 - sfSkin * sfSkinMask) * smoothstep(0.07, 0.15, sfH.z);
          float sfBlue = smoothstep(0.50, 0.55, sfH.x) * (1.0 - smoothstep(0.72, 0.77, sfH.x)) * smoothstep(0.15, 0.30, sfH.y);
          sfCo = max(sfCo, max(sfBlue, 1.0 - smoothstep(0.22, 0.42, sfH.z)));
        }
        #endif`
            : ""
        }
        vec3 sfPf = vSfW * sfScale;
        vec3 sfPc = vSfW * sfScale * 0.8;
        {
          ${
            fromRough
              ? /* glsl */ `// fibre grain from the roughness scan, contrast x2 around its mean
          float sfG = mix(sfTri(sfRough, sfPf, sfW3).g, sfTri(sfRough, sfPc, sfW3).g, sfCo);
          float sfL = 1.0 + (sfG / (sfRoughMean + 1e-3) - 1.0) * 2.0;`
              : /* glsl */ `vec3 sfC = mix(sfTri(sfMap, sfPf, sfW3).rgb, sfTri(sfMap, sfPc, sfW3).rgb, sfCo);
          float sfL = dot(sfC, vec3(0.2126, 0.7152, 0.0722)) / (dot(sfMean, vec3(0.2126, 0.7152, 0.0722)) + 1e-3);`
          }
          vec3 sfD = vec3(clamp(sfL, 0.0, 2.2));
          diffuseColor.rgb *= mix(vec3(1.0), sfD, sfAlbedo * sfK * (1.0 + 0.3 * sfCo));
        }`,
      )
      .replace(
        "#include <normal_fragment_maps>",
        /* glsl */ `#include <normal_fragment_maps>
        {
          vec3 oN = normalize(vSfN);
          vec3 sfON = normalize(mix(sfTriN(sfPf, oN, sfW3), sfTriN(sfPc, oN, sfW3), sfCo));
          sfON = normalize(mix(oN, sfON, clamp(sfNormalK * sfK * (1.0 + 0.6 * sfCo), 0.0, 1.0)));
          mat3 sfToView = mat3(vSfAx, vSfAy, vSfAz);
          vec3 sfVN = normalize(sfToView * sfON);
          vec3 sfVG = normalize(sfToView * oN);
          #ifdef DOUBLE_SIDED
          sfVN *= faceDirection; sfVG *= faceDirection;
          #endif
          normal = normalize(normal + (sfVN - sfVG));
        }`,
      );
    if (useRough) {
      sh.fragmentShader = sh.fragmentShader.replace(
        "#include <roughnessmap_fragment>",
        /* glsl */ `#include <roughnessmap_fragment>
        {
          float sfR = mix(sfTri(sfRough, sfPf, sfW3).g, sfTri(sfRough, sfPc, sfW3).g, sfCo);
          roughnessFactor = clamp(mix(roughnessFactor, mix(roughnessFactor, sfR, 0.45) * sfRoughK, sfK), 0.04, 1.0);
        }`,
      );
    }
  };
  m.customProgramCacheKey = () => `${prevKey()}|${key}`;
  m.needsUpdate = true;
  return m;
};

/**
 * Applies a surface to every standard/physical material under `root` (e.g. a loaded GLB).
 * Materials are cloned first so shared GLB materials elsewhere stay untouched.
 * `filter` picks meshes/materials by name (default: all).
 */
export const applySurfaceToObject = (
  root: Object3D,
  s: SurfaceMaps,
  o: ApplySurfaceOptions & { filter?: (meshName: string, materialName: string) => boolean } = {},
) => {
  root.traverse((obj) => {
    const mesh = obj as Object3D & { isMesh?: boolean; material?: Material | Material[] };
    if (!mesh.isMesh || !mesh.material) return;
    const patch = (mat: Material) => {
      const std = mat as MeshStandardMaterial;
      if (!(std as { isMeshStandardMaterial?: boolean }).isMeshStandardMaterial) return mat;
      if (o.filter && !o.filter(obj.name, mat.name)) return mat;
      const c = std.clone();
      c.flatShading = false;
      return applySurface(c, s, o);
    };
    mesh.material = Array.isArray(mesh.material) ? mesh.material.map(patch) : patch(mesh.material);
  });
  return root;
};
