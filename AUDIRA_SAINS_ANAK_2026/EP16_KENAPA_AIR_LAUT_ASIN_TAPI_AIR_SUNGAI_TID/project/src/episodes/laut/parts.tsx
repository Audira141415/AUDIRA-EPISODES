// EP16 Laut Asin — FELTCRAFT props built from the kit (felt, fuzz shells, yarn, beads) for every scene.
// Salt ions are white glass beads (the carrier element), the river is 5 strands of 3-ply yarn.
import React, { useMemo } from "react";
import * as THREE from "three";
import { feltMaterial } from "../../kits/feltcraft/lib/materials";
import { FELTCRAFT_PALETTE as P } from "../../kits/feltcraft/lib/palette";
import { CONE, CYL, Fuzzy, SPHERE } from "../../kits/feltcraft/scene/Fuzzy";
import { WoolFox3D } from "../../kits/feltcraft/scene/WoolFox3D";
import { computeFoxPose } from "../../kits/feltcraft/core/motion";
import { clamp01, lerp, rnd, smooth, type V3 } from "./timeline.ts";

export const C = {
  sea: "#2F8F9B",
  seaDeep: "#256F7C",
  river: ["#5DA9D6", "#4E97C8", "#7BBDE3", "#5DA9D6", "#4A8FBF"],
  rock: "#8D8A86",
  snow: "#F4F1EA",
  salt: "#F6F3EC",
  rust: "#B5532F",
  magma: "#FF6A2B",
  deepFelt: "#4A5296",
  sand: P.ground,
  cream: P.stitchCream,
  wood: P.spool,
};

// ───────────────────────────────── materials (module cache)
const cache = new Map<string, THREE.Material>();
const mat = <M extends THREE.Material>(key: string, make: () => M): M => {
  let m = cache.get(key);
  if (!m) {
    m = make();
    cache.set(key, m);
  }
  return m as M;
};
export const felt = (color: string, repeat = 2) => mat(`felt-${color}-${repeat}`, () => feltMaterial(color, repeat));

let plyTex: THREE.CanvasTexture | null = null;
/** 3-ply twisted yarn: diagonal strand bands + fibre noise (grey, multiplied by colour). */
const plyTexture = () => {
  if (plyTex) return plyTex;
  const W = 256, H = 64;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const g = c.getContext("2d")!;
  const img = g.createImageData(W, H);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const ph = (x / 42 + y / H) * Math.PI * 2;
      const band = Math.pow(Math.abs(Math.sin(ph * 1.5)), 0.5);
      const v = 120 + 110 * band + (rnd(x * 7.3 + y * 131.1) - 0.5) * 40;
      const i = (y * W + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
      img.data[i + 3] = 255;
    }
  g.putImageData(img, 0, 0);
  plyTex = new THREE.CanvasTexture(c);
  plyTex.colorSpace = THREE.SRGBColorSpace;
  plyTex.wrapS = plyTex.wrapT = THREE.RepeatWrapping;
  return plyTex;
};
export const plyMaterial = (color: string, repeatX: number) =>
  mat(`ply-${color}-${repeatX}`, () => {
    const map = plyTexture().clone();
    map.repeat.set(repeatX, 1);
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      color, map, bumpMap: map, bumpScale: 2.2, roughness: 0.92, sheen: 1, sheenRoughness: 0.55,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.5),
    });
  });

let woolTex: THREE.CanvasTexture | null = null;
/** Large-scale wool backdrop: soft radial blotches + coarse fibres (memory fix: no flat dark void). */
const woolTexture = () => {
  if (woolTex) return woolTex;
  const c = document.createElement("canvas");
  c.width = c.height = 512;
  const g = c.getContext("2d")!;
  g.fillStyle = "#d4d4d4";
  g.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 70; i++) {
    const x = rnd(i * 3.1) * 512, y = rnd(i * 5.7 + 2) * 512, r = 30 + rnd(i * 9.9) * 90;
    const v = rnd(i * 1.3) > 0.5 ? 255 : 150;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, `rgba(${v},${v},${v},0.22)`);
    gr.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = gr;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 4200; i++) {
    const x = rnd(i * 0.71 + 9) * 512, y = rnd(i * 0.37 + 4) * 512, a = rnd(i * 0.53) * Math.PI * 2, l = 5 + rnd(i * 0.29) * 16;
    const v = Math.floor(150 + rnd(i * 0.13) * 105);
    g.strokeStyle = `rgba(${v},${v},${v},0.5)`;
    g.lineWidth = 1 + rnd(i * 0.19) * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.7) * l * 0.5, y + Math.sin(a + 0.7) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  woolTex = new THREE.CanvasTexture(c);
  woolTex.colorSpace = THREE.SRGBColorSpace;
  woolTex.wrapS = woolTex.wrapT = THREE.RepeatWrapping;
  return woolTex;
};
export const woolMaterial = (color: string, repeat = 3) =>
  mat(`wool-${color}-${repeat}`, () => {
    const map = woolTexture().clone();
    map.repeat.set(repeat, repeat);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color, map, bumpMap: map, bumpScale: 2.5, roughness: 1 });
  });

export const saltMat = () => mat("salt", () => new THREE.MeshPhysicalMaterial({ color: C.salt, roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, sheen: 0.4 }));
export const glowSaltMat = () =>
  mat("salt-glow", () => new THREE.MeshPhysicalMaterial({ color: "#FFF4D6", emissive: "#FFD98A", emissiveIntensity: 1.4, roughness: 0.2, clearcoat: 1 }));
export const glassMat = () =>
  mat("glass", () => new THREE.MeshPhysicalMaterial({ color: "#E8F6FF", transmission: 1, ior: 1.45, thickness: 0.05, roughness: 0.04, side: THREE.DoubleSide, emissive: "#BFE3F5", emissiveIntensity: 0.06 }));
export const dropMat = () =>
  mat("drop", () => new THREE.MeshPhysicalMaterial({ color: "#CDEBFF", transmission: 1, ior: 1.333, thickness: 0.12, roughness: 0.03, emissive: "#9FD2F2", emissiveIntensity: 0.12 }));
export const waterMat = (color = "#7CC3D6") =>
  mat(`water-${color}`, () => new THREE.MeshPhysicalMaterial({ color, roughness: 0.15, transparent: true, opacity: 0.62, clearcoat: 1 }));
const magmaMat = () => mat("magma", () => new THREE.MeshStandardMaterial({ color: C.magma, emissive: "#FF5A1F", emissiveIntensity: 2.2, roughness: 0.8 }));
const yarnTube = (color: string) => mat(`yt-${color}`, () => feltMaterial(color, 1));

const BEAD = new THREE.SphereGeometry(1, 18, 14);

// ───────────────────────────────── small pieces
export const Bead: React.FC<{ p: V3; r?: number; glow?: boolean; s?: number }> = ({ p, r = 0.035, glow, s = 1 }) =>
  s <= 0.001 ? null : <mesh geometry={BEAD} material={glow ? glowSaltMat() : saltMat()} position={p} scale={r * s} castShadow />;

/** Kopi the wool fox, placed in world space. `f` picks a kit pose (120 = standing, 560–612 = arms up). */
export const Kopi: React.FC<{ pos: V3; rotY?: number; f?: number; scale?: number }> = ({ pos, rotY = 0, f = 120, scale = 1 }) => {
  const p = computeFoxPose(f);
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={scale}>
      <group position={[-p.x, -p.y, -p.z]}>
        <WoolFox3D f={f} />
      </group>
    </group>
  );
};

/** Wool backdrop wall. */
// Sky felt stays light: wool map on an emissive base so far lighting can't turn it grey.
const skyMaterial = (color: string) =>
  mat(`sky-${color}`, () => {
    const map = woolTexture().clone();
    map.repeat.set(3, 2);
    map.needsUpdate = true;
    return new THREE.MeshStandardMaterial({ color, map, emissive: color, emissiveMap: map, emissiveIntensity: 0.7, roughness: 1, fog: false });
  });
export const Backdrop: React.FC<{ color: string; z?: number; w?: number; h?: number; y?: number }> = ({ color, z = -10, w = 34, h = 18, y = 4 }) => (
  <mesh position={[0, y, z]} material={skyMaterial(color)}>
    <planeGeometry args={[w, h]} />
  </mesh>
);

/** Felt diorama base (top at y 0) with a blanket-stitch rim. */
export const FeltBase: React.FC<{ r?: number; color?: string; stitches?: number }> = ({ r = 9, color = C.sand, stitches = 90 }) => (
  <group>
    <mesh position={[0, -0.15, 0]} material={felt(color, 8)} receiveShadow>
      <cylinderGeometry args={[r, r, 0.3, 96]} />
    </mesh>
    {Array.from({ length: stitches }, (_, i) => {
      const a = (i / stitches) * Math.PI * 2;
      return <mesh key={i} geometry={CYL} material={felt(C.cream, 1)} position={[Math.cos(a) * (r + 0.01), -0.12, Math.sin(a) * (r + 0.01)]} scale={[0.02, 0.2, 0.02]} />;
    })}
  </group>
);

/** Pompom cloud (5 fuzzy balls). */
export const Cloud: React.FC<{ p: V3; s?: number; color?: string }> = ({ p, s = 1, color = "#FFFFFF" }) =>
  s <= 0.01 ? null : (
    <group position={p} scale={s}>
      <Fuzzy geometry={SPHERE} color={color} position={[0, 0, 0]} scale={[0.55, 0.45, 0.45]} />
      <Fuzzy geometry={SPHERE} color={color} position={[-0.5, -0.1, 0.05]} scale={[0.4, 0.33, 0.36]} />
      <Fuzzy geometry={SPHERE} color={color} position={[0.52, -0.08, 0]} scale={[0.42, 0.34, 0.36]} />
      <Fuzzy geometry={SPHERE} color={color} position={[0.22, 0.25, -0.1]} scale={[0.36, 0.32, 0.32]} />
      <Fuzzy geometry={SPHERE} color={color} position={[-0.25, 0.2, 0.1]} scale={[0.3, 0.28, 0.3]} />
    </group>
  );

/** Falling glass rain drops under a cloud footprint. */
export const Rain: React.FC<{ t: number; center: V3; w?: number; d?: number; fall?: number; n?: number; on: number; seed?: number }> = ({ t, center, w = 1.4, d = 0.8, fall = 2.2, n = 26, on, seed = 1 }) => {
  const geo = useMemo(() => new THREE.SphereGeometry(1, 14, 10), []);
  if (on <= 0.01) return null;
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        if (rnd(i + seed * 50) > on) return null;
        const ph = rnd(i * 3.3 + seed);
        const y = fall * (1 - ((t * 1.1 + ph) % 1));
        return (
          <mesh key={i} geometry={geo} material={dropMat()} position={[center[0] + (rnd(i * 7.1 + seed) - 0.5) * w, center[1] - fall + y, center[2] + (rnd(i * 1.9 + seed) - 0.5) * d]} scale={[0.04, 0.065, 0.04]} />
        );
      })}
    </group>
  );
};

/** Button sun: felt disc, 4 thread holes, stitched rim. */
export const ButtonSun: React.FC<{ p: V3; r?: number; glow?: number; rotZ?: number }> = ({ p, r = 0.6, glow = 0.5, rotZ = 0 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: P.buttonSun, emissive: "#F2A43B", emissiveIntensity: glow, roughness: 0.6 }), [glow]);
  return (
    <group position={p} rotation={[Math.PI / 2, 0, rotZ]}>
      <mesh material={m} scale={[r, 0.12, r]} geometry={CYL} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.07, 0]} material={felt("#D99A2B", 1)}>
        <torusGeometry args={[r * 0.82, r * 0.05, 8, 48]} />
      </mesh>
      {[[-1, -1], [1, -1], [-1, 1], [1, 1]].map(([a, b], i) => (
        <mesh key={i} geometry={CYL} material={felt("#7A4E2E", 1)} position={[a * r * 0.2, 0.07, b * r * 0.2]} scale={[r * 0.08, 0.02, r * 0.08]} />
      ))}
    </group>
  );
};

// ───────────────────────────────── yarn river
type Pts = V3[];
const strandCurves = (pts: Pts, width: number) =>
  [-2, -1, 0, 1, 2].map((k) => {
    const off = pts.map((p, i) => {
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
      const dx = b[0] - a[0], dz = b[2] - a[2];
      const L = Math.hypot(dx, dz) || 1;
      return new THREE.Vector3(p[0] + (-dz / L) * k * width, p[1] + (k % 2 ? 0.012 : 0), p[2] + (dx / L) * k * width);
    });
    return new THREE.CatmullRomCurve3(off);
  });

export const riverPoint = (pts: Pts, u: number): V3 => {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const v = c.getPointAt(clamp01(u));
  return [v.x, v.y, v.z];
};

/** 5 strands of ply yarn; texture scrolls with the flow. */
export const YarnRiver: React.FC<{ t: number; pts: Pts; width?: number; r?: number; len?: number }> = ({ t, pts, width = 0.085, r = 0.048, len = 12 }) => {
  const geos = useMemo(() => strandCurves(pts, width).map((c) => new THREE.TubeGeometry(c, 160, r, 10, false)), [pts, width, r]);
  return (
    <group>
      {geos.map((g, i) => {
        const m = plyMaterial(C.river[i], Math.round(len * 9));
        if (m.map) m.map.offset.x = -t * 0.35 - i * 0.13;
        return <mesh key={i} geometry={g} material={m} castShadow receiveShadow />;
      })}
    </group>
  );
};

// ───────────────────────────────── felt sea (heightfield, updated on twos)
export const FeltSea: React.FC<{ t: number; w?: number; d?: number; pos?: V3; amp?: number; color?: string }> = ({ t, w = 7, d = 7, pos = [4.4, 0.02, -0.6], amp = 1, color = C.sea }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(w, d, 56, 56);
    g.rotateX(-Math.PI / 2);
    return g;
  }, [w, d]);
  const ts = Math.floor(t * 12) / 12;
  useMemo(() => {
    const a = geo.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < a.count; i++) {
      const x = a.getX(i), z = a.getZ(i);
      a.setY(i, amp * (0.045 * Math.sin(x * 2.1 + ts * 1.6) + 0.035 * Math.sin(z * 2.9 - ts * 1.2) + 0.02 * Math.sin((x + z) * 4.3 + ts * 2.3)));
    }
    a.needsUpdate = true;
    geo.computeVertexNormals();
  }, [geo, ts, amp]);
  return <mesh geometry={geo} material={felt(color, 5)} position={pos} receiveShadow />;
};

/** Glass tumbler with felt water and n salt beads inside. */
export const Glass: React.FC<{ p: V3; n: number; s?: number; seed?: number }> = ({ p, n, s = 1, seed = 3 }) => (
  <group position={p} scale={s}>
    <mesh material={glassMat()} position={[0, 0.19, 0]}>
      <cylinderGeometry args={[0.17, 0.15, 0.38, 32, 1, true]} />
    </mesh>
    <mesh material={glassMat()} position={[0, 0.005, 0]} scale={[0.15, 0.01, 0.15]} geometry={CYL} />
    <mesh material={waterMat()} position={[0, 0.135, 0]}>
      <cylinderGeometry args={[0.158, 0.145, 0.26, 32]} />
    </mesh>
    {Array.from({ length: n }, (_, i) => {
      const a = rnd(i * 2.7 + seed) * Math.PI * 2, rr = 0.03 + rnd(i * 4.1 + seed) * 0.09;
      return <Bead key={i} p={[Math.cos(a) * rr, 0.035 + rnd(i * 9.3 + seed) * 0.2, Math.sin(a) * rr]} r={0.026} />;
    })}
  </group>
);

/** Mound of salt beads (count grows with k). */
export const BeadPile: React.FC<{ p: V3; k: number; max?: number; radius?: number; r?: number; glow?: boolean }> = ({ p, k, max = 140, radius = 0.55, r = 0.035, glow }) => {
  const n = Math.floor(max * clamp01(k));
  return (
    <group position={p}>
      {Array.from({ length: n }, (_, i) => {
        const u = i / max;
        const rr = radius * Math.sqrt(rnd(i * 1.7)) * (1 - u * 0.55);
        const a = rnd(i * 3.9) * Math.PI * 2;
        const h = (1 - rr / radius) * radius * 0.55 * (0.4 + u);
        return <Bead key={i} p={[Math.cos(a) * rr, r + h, Math.sin(a) * rr]} r={r} glow={glow} />;
      })}
    </group>
  );
};

/** Grey felt mountain with a snow cap. */
export const Mountain: React.FC<{ p: V3; h: number; r: number }> = ({ p, h, r }) => (
  <group position={p}>
    <Fuzzy geometry={CONE} color={C.rock} position={[0, h / 2, 0]} scale={[r, h, r]} shells={3} spacing={0.012} />
    <Fuzzy geometry={CONE} color={C.snow} position={[0, h * 0.86, 0]} scale={[r * 0.3, h * 0.3, r * 0.3]} shells={3} spacing={0.03} />
  </group>
);

/** Lumpy rock (displaced icosphere) for the weathering scene. */
export const ROCK = (() => {
  const g = new THREE.IcosahedronGeometry(1, 3);
  const a = g.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < a.count; i++) {
    const v = new THREE.Vector3(a.getX(i), a.getY(i), a.getZ(i));
    const n = 1 + 0.08 * Math.sin(v.x * 5.1 + v.y * 3.3) + 0.06 * Math.sin(v.z * 6.7 - v.x * 2.2);
    v.multiplyScalar(n);
    a.setXYZ(i, v.x, v.y, v.z);
  }
  g.computeVertexNormals();
  return g;
})();

/** Yarn crack that grows along a curve (drawRange on the tube index). */
export const GrowTube: React.FC<{ pts: V3[]; k: number; color: string; r?: number; glow?: boolean }> = ({ pts, k, color, r = 0.025, glow }) => {
  const geo = useMemo(() => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, "catmullrom", 0.1), 120, r, 8, false), [pts, r]);
  const kk = clamp01(k);
  if (kk <= 0.001) return null;
  geo.setDrawRange(0, Math.floor(120 * kk) * 8 * 6);
  return <mesh geometry={geo} material={glow ? magmaMat() : yarnTube(color)} />;
};

export const MagmaBlob: React.FC<{ p: V3; s: V3; heat: number }> = ({ p, s, heat }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ color: C.magma, emissive: "#FF4A12", emissiveIntensity: 0.8 + 2.2 * heat, roughness: 0.9 }), [heat]);
  return <mesh geometry={SPHERE} material={m} position={p} scale={s} />;
};

/** Felt signboard with embroidered text (canvas texture). */
const signTexture = (lines: string[]) => {
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 384;
  const g = c.getContext("2d")!;
  g.fillStyle = "#FFF7E8";
  g.fillRect(0, 0, 1024, 384);
  g.setLineDash([22, 14]);
  g.lineWidth = 10;
  g.strokeStyle = "#C9563A";
  g.strokeRect(26, 26, 972, 332);
  g.fillStyle = "#4A2E1E";
  g.textAlign = "center";
  g.font = "900 150px Manrope, Arial, sans-serif";
  g.fillText(lines[0], 512, 200);
  g.font = "800 70px Manrope, Arial, sans-serif";
  g.fillStyle = "#2F8F9B";
  g.fillText(lines[1] ?? "", 512, 305);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  return t;
};
export const Signboard: React.FC<{ p: V3; rotY?: number; w?: number }> = ({ p, rotY = 0, w = 1.1 }) => {
  const m = useMemo(() => new THREE.MeshStandardMaterial({ map: signTexture(["AUDIRA", "SAINS"]), roughness: 1 }), []);
  const h = w * 0.375;
  return (
    <group position={p} rotation={[0, rotY, 0]}>
      {[-1, 1].map((s) => (
        <mesh key={s} geometry={CYL} material={felt(P.yarnBrown, 1)} position={[s * w * 0.4, 0.35, -0.02]} scale={[0.035, 0.7, 0.035]} castShadow />
      ))}
      <mesh material={felt(P.yarnBrown, 1)} position={[0, 0.62, -0.025]} castShadow>
        <boxGeometry args={[w + 0.06, h + 0.06, 0.03]} />
      </mesh>
      <mesh material={m} position={[0, 0.62, -0.005]}>
        <planeGeometry args={[w, h]} />
      </mesh>
    </group>
  );
};

/** Green felt hill (flattened fuzzy ball) with a cream blanket stitch near the base. */
export const Hill: React.FC<{ p: V3; s: V3; color?: string }> = ({ p, s, color = P.hillMid }) => (
  <group position={p}>
    <Fuzzy geometry={SPHERE} color={color} scale={s} shells={3} spacing={0.012} />
    {Array.from({ length: 18 }, (_, i) => {
      const a = (i / 18) * Math.PI * 2;
      return <mesh key={i} geometry={CYL} material={felt(C.cream, 1)} position={[Math.cos(a) * s[0] * 0.93, s[1] * 0.3, Math.sin(a) * s[2] * 0.93]} scale={[0.012, 0.1, 0.012]} />;
    })}
  </group>
);

/** Cotton steam puff rising from (x,z) on the sea; life 0…1. */
export const SteamPuff: React.FC<{ from: V3; to: V3; life: number }> = ({ from, to, life }) => {
  if (life <= 0 || life >= 1) return null;
  const k = smooth(life);
  const p: V3 = [lerp(from[0], to[0], k), lerp(from[1], to[1], k) + Math.sin(life * 6) * 0.05, lerp(from[2], to[2], k)];
  const s = 0.07 + 0.12 * Math.sin(Math.min(1, life * 1.3) * Math.PI * 0.5) * (1 - Math.max(0, life - 0.85) * 5);
  return <Fuzzy geometry={SPHERE} color="#FFFFFF" position={p} scale={Math.max(0.01, s)} shells={3} spacing={0.06} />;
};

/** Lights shared by daylight diorama scenes. */
export const DayLights: React.FC<{ key2?: string; keyI?: number; hemi?: number; keyPos?: V3; sky?: string; ground?: string }> = ({ key2 = P.keyWarm, keyI = 2.3, hemi = 0.5, keyPos = [-4, 6.5, 5], sky = P.skyFill, ground = P.groundBounce }) => (
  <group>
    <hemisphereLight args={[sky, ground, hemi]} />
    <directionalLight
      position={keyPos}
      intensity={keyI}
      color={key2}
      castShadow
      shadow-mapSize-width={2048}
      shadow-mapSize-height={2048}
      shadow-camera-left={-9}
      shadow-camera-right={9}
      shadow-camera-top={9}
      shadow-camera-bottom={-9}
      shadow-bias={-0.0004}
    />
    <directionalLight position={[5, 3, -4]} intensity={0.6} color="#CFE3FF" />
  </group>
);
