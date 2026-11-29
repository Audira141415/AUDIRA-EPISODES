// NEKAT creature geometry: the species blobs (species.ts) merged into ONE geometry per pose and part, so a thousand
// creatures are three draw calls per pose (body, eyes, moving part). Colours are vertex colours from the creature look;
// tabby stripes / spots are drawn crisp in the fragment shader from part-local coordinates (aLocal) and a mode (aStripe).
import {
  BufferAttribute, BufferGeometry, CatmullRomCurve3, Color, ConeGeometry, Euler, Matrix4, MeshStandardMaterial,
  SphereGeometry, TubeGeometry, Vector3,
} from "three";
import { mergeGeometries } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { clayNoise } from "./clay.ts";
import { SPECIES, type Part, type Role } from "../species.ts";
import type { CreatureLook } from "../cast.ts";
import type { V3 } from "../math.ts";

const FIXED: Partial<Record<Role, string>> = { shine: "#ffffff", mouth: "#5a3a33", comb: "#e0483f", horn: "#d8cbb0", hoof: "#4a3b33" };
const mixHex = (a: string, b: string, t: number) => new Color(a).lerp(new Color(b), t).getStyle();
export const roleColor = (role: Role, l: CreatureLook): string => {
  if (FIXED[role]) return FIXED[role]!;
  if (role === "body") return l.body;
  if (role === "accent") return l.accent;
  if (role === "belly") return l.belly;
  if (role === "nose" || role === "beak") return l.nose;
  if (role === "ear") return mixHex(l.nose, l.belly, 0.45);
  if (role === "eye") return l.eye ?? "#231c18";
  return l.body;
};

const build = (p: Part, l: CreatureLook, shift: V3): BufferGeometry => {
  let g: BufferGeometry;
  const pat = l.pattern ?? "stripes";
  let st = p.k === "cone" ? 0 : p.st ?? 0;
  if (pat === "plain") st = 0;
  else if (pat === "spots") st = st === 1 || st === 3 ? 4 : 0;
  if (p.k === "ell") {
    g = new SphereGeometry(1, p.seg?.[0] ?? 28, p.seg?.[1] ?? 18);
    g.setAttribute("aLocal", (g.getAttribute("position") as BufferAttribute).clone());
    g.scale(p.r[0], p.r[1], p.r[2]);
    g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...(p.rot ?? [0, 0, 0]), "YXZ")));
    g.translate(p.c[0], p.c[1], p.c[2]);
    if (p.floor !== undefined) {
      const pos = g.getAttribute("position") as BufferAttribute;
      for (let i = 0; i < pos.count; i++) {
        const y = pos.getY(i);
        if (y < p.floor + 0.03) pos.setY(i, p.floor + 0.03 - (p.floor + 0.03 - y) * 0.12);
      }
      g.computeVertexNormals();
    }
  } else if (p.k === "cone") {
    g = new ConeGeometry(p.r, p.h, 16, 1);
    g.setAttribute("aLocal", (g.getAttribute("position") as BufferAttribute).clone());
    g.scale(1, 1, p.flat ?? 0.6);
    g.applyMatrix4(new Matrix4().makeRotationFromEuler(new Euler(...p.rot, "XYZ")));
    g.translate(p.c[0], p.c[1], p.c[2]);
  } else {
    const curve = new CatmullRomCurve3(p.pts.map((q) => new Vector3(...q)));
    g = new TubeGeometry(curve, 28, p.r, 10, false);
    const uv = g.getAttribute("uv") as BufferAttribute;
    const loc = new Float32Array(uv.count * 3);
    for (let i = 0; i < uv.count; i++) loc[i * 3] = uv.getX(i);
    g.setAttribute("aLocal", new BufferAttribute(loc, 3));
    if (p.taper) {
      const pos = g.getAttribute("position") as BufferAttribute;
      const segs = 28, rad = 10;
      for (let s = 0; s <= segs; s++) {
        const u = s / segs, c = curve.getPointAt(u), k = 1 - p.taper * u * u;
        for (let j = 0; j <= rad; j++) {
          const i = s * (rad + 1) + j;
          pos.setXYZ(i, c.x + (pos.getX(i) - c.x) * k, c.y + (pos.getY(i) - c.y) * k, c.z + (pos.getZ(i) - c.z) * k);
        }
      }
      g.computeVertexNormals();
    }
  }
  g.translate(-shift[0], -shift[1], -shift[2]);
  const n = g.getAttribute("position").count;
  const col = new Float32Array(n * 3), sa = new Float32Array(n);
  const c = new Color(roleColor(p.col, l));
  for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; sa[i] = st; }
  g.setAttribute("color", new BufferAttribute(col, 3));
  g.setAttribute("aStripe", new BufferAttribute(sa, 1));
  for (const k of Object.keys(g.attributes)) if (!["position", "normal", "uv", "color", "aStripe", "aLocal"].includes(k)) g.deleteAttribute(k);
  return g;
};
const merge = (ps: Part[], l: CreatureLook, shift: V3 = [0, 0, 0]) => {
  const gs = ps.map((p) => build(p, l, shift));
  const m = mergeGeometries(gs, false);
  if (!m) throw new Error("creature merge failed");
  m.computeBoundingSphere();
  return m;
};

export type PoseGeo = { body: BufferGeometry; eyes?: BufferGeometry; eyeAt: V3; part?: BufferGeometry; partAt: V3 };
const cache = new Map<string, PoseGeo>();
export const creatureGeo = (l: CreatureLook, pose: number): PoseGeo => {
  const key = `${pose}|${JSON.stringify(l)}`;
  const hit = cache.get(key);
  if (hit) return hit;
  const P = SPECIES[l.species].poses[pose];
  const out: PoseGeo = {
    body: merge(P.parts, l),
    eyes: P.eyes ? merge(P.eyes.parts, l) : undefined,
    eyeAt: P.eyes?.at ?? [0, 0, 0],
    part: P.move ? merge(P.move.parts, l, P.move.at) : undefined,
    partAt: P.move?.at ?? [0, 0, 0],
  };
  cache.set(key, out);
  return out;
};

// ------------------------------------------------------------------ material (vertex colours × instance tint, crisp pattern)
const matCache = new Map<string, MeshStandardMaterial>();
export const creatureMat = (l: CreatureLook, part: "body" | "eyes" | "part") => {
  const key = `${part}|${l.body}|${l.accent}`;
  const hit = matCache.get(key);
  if (hit) return hit;
  const m = new MeshStandardMaterial({ vertexColors: true, roughness: part === "eyes" ? 0.3 : 0.82, metalness: 0, bumpMap: part === "eyes" ? null : clayNoise(), bumpScale: 0.25 });
  if (part !== "eyes") {
    const f = new Color(l.body), st = new Color(l.accent);
    const mulc = new Color(st.r / Math.max(0.02, f.r), st.g / Math.max(0.02, f.g), st.b / Math.max(0.02, f.b));
    m.onBeforeCompile = (sh) => {
      sh.uniforms.uStripeMul = { value: mulc };
      sh.vertexShader = sh.vertexShader
        .replace("#include <common>", "#include <common>\nattribute vec3 aLocal; attribute float aStripe; varying vec3 vLocal; varying float vStripe;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvLocal = aLocal; vStripe = aStripe;");
      sh.fragmentShader = sh.fragmentShader
        .replace("#include <common>", "#include <common>\nvarying vec3 vLocal; varying float vStripe; uniform vec3 uStripeMul;")
        .replace(
          "#include <color_fragment>",
          `#include <color_fragment>
          if (vStripe > 0.5) {
            float band = 0.0;
            if (vStripe < 1.5) {
              float s = sin(vLocal.z * 10.0 + 1.2);
              float aa = fwidth(s) * 1.2;
              band = smoothstep(0.42 - aa, 0.42 + aa, s) * smoothstep(-0.05, 0.25, vLocal.y) * smoothstep(0.92, 0.6, vLocal.z);
            } else if (vStripe < 2.5) {
              float ax = abs(vLocal.x);
              float d = min(ax, abs(ax - 0.3));
              float w = 0.075 * smoothstep(0.95, 0.45, vLocal.y);
              float aa = fwidth(d) * 1.2;
              band = (1.0 - smoothstep(w - aa, w + aa, d)) * smoothstep(0.42, 0.5, vLocal.y) * step(-0.1, vLocal.z);
            } else if (vStripe < 3.5) {
              float s = sin(vLocal.x * 34.0);
              float aa = fwidth(s) * 1.2;
              band = smoothstep(0.2 - aa, 0.2 + aa, s) * step(0.12, vLocal.x);
            } else {
              float s = sin(vLocal.x * 5.3 + 0.7) * sin(vLocal.z * 4.1 + 1.9) + 0.6 * sin(vLocal.y * 6.7 + vLocal.x * 2.3);
              float aa = fwidth(s) * 1.2;
              band = smoothstep(0.55 - aa, 0.55 + aa, s);
            }
            diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb * uStripeMul, band);
          }`,
        );
    };
    m.customProgramCacheKey = () => "nekat-creature";
  }
  matCache.set(key, m);
  return m;
};
