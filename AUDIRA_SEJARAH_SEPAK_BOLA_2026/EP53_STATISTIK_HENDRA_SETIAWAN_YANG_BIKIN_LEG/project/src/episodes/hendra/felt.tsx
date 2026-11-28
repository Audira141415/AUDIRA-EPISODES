// EP53 Hendra Setiawan — FELTCRAFT shared parts (copied from EP12 mimpi/felt.tsx): wool backdrop + table,
// 3-ply yarn, stitch frames, felt text patches, GLB models re-dressed in felt, Kopi the wool fox (posable: sleeping cap,
// closed eyes, big ears, yawn, body colour), sewing notions, studio lights. Everything is needle-felt / wool / thread.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { FELTCRAFT_PALETTE as P } from "../../kits/feltcraft/lib/palette";
import { beadMaterial, feltMaterial, fuzzShellMaterial } from "../../kits/feltcraft/lib/materials";
import { mulberry32 } from "../../kits/feltcraft/core/motion";
import { CONE, CYL, Fuzzy, SPHERE } from "../../kits/feltcraft/scene/Fuzzy";
import { FONT } from "../../core/type/fonts.ts";
import type { V3 } from "./timeline.ts";

export { P };
export const BACKDROP = "#C9704A";
export const OAT = "#C8B48A";
export const RED = "#D8433A";
export const TEAL = "#3E9C95";
export const GOLD = "#F2B53B";
export const PINK = "#E79AA8";
export const CREAM = P.stitchCream;
export const RUST = P.stitchRust;

const cache = <T,>(m: Map<string, T>, k: string, make: () => T) => {
  let v = m.get(k);
  if (v === undefined) {
    v = make();
    m.set(k, v);
  }
  return v;
};

// ───────────────────────────── materials
const feltCache = new Map<string, THREE.MeshPhysicalMaterial>();
// Kit felt + heavier fibre bump and a brighter sheen rim (r2: jury material 3, gold reference uses bump ~2.2).
export const felt = (color: string, repeat = 2) =>
  cache(feltCache, `${color}-${repeat}`, () => {
    const m = feltMaterial(color, repeat);
    m.roughness = 1;
    m.bumpScale = 2.4;
    m.sheen = 1;
    m.sheenRoughness = 0.5;
    m.sheenColor = new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.6);
    return m;
  });

let woolTex: THREE.CanvasTexture | null = null;
/** Large-scale wool: soft radial blotches + coarse 1–3 px fibres (grey, multiplied by colour). */
export const woolBackdropTexture = () => {
  if (woolTex) return woolTex;
  const c = document.createElement("canvas");
  c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  g.fillStyle = "#c8c8c8";
  g.fillRect(0, 0, 1024, 1024);
  const rnd = mulberry32(1414);
  for (let i = 0; i < 260; i++) {
    const x = rnd() * 1024, y = rnd() * 1024, r = 40 + rnd() * 120;
    const v = Math.floor(150 + rnd() * 105);
    const grd = g.createRadialGradient(x, y, 0, x, y, r);
    grd.addColorStop(0, `rgba(${v},${v},${v},${0.12 + rnd() * 0.1})`);
    grd.addColorStop(1, `rgba(${v},${v},${v},0)`);
    g.fillStyle = grd;
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  for (let i = 0; i < 9000; i++) {
    const x = rnd() * 1024, y = rnd() * 1024, a = rnd() * Math.PI * 2, l = 6 + rnd() * 22;
    const v = Math.floor(140 + rnd() * 115);
    g.strokeStyle = `rgba(${v},${v},${v},${0.3 + rnd() * 0.4})`;
    g.lineWidth = 1 + rnd() * 2;
    g.beginPath();
    g.moveTo(x, y);
    g.quadraticCurveTo(x + Math.cos(a + 0.7) * l * 0.5, y + Math.sin(a + 0.7) * l * 0.5, x + Math.cos(a) * l, y + Math.sin(a) * l);
    g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  woolTex = t;
  return t;
};
const woolCache = new Map<string, THREE.MeshPhysicalMaterial>();
export const wool = (color: string, rx = 3, ry = 3) =>
  cache(woolCache, `${color}-${rx}-${ry}`, () => {
    const map = woolBackdropTexture().clone();
    map.repeat.set(rx, ry);
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      color, map, bumpMap: map, bumpScale: 2.5, roughness: 1, metalness: 0,
      sheen: 0.8, sheenRoughness: 0.8, sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.4),
    });
  });

let plyTex: THREE.CanvasTexture | null = null;
/** 3-ply twist: three diagonal strands per repeat (grey). */
const plyTexture = () => {
  if (plyTex) return plyTex;
  const c = document.createElement("canvas");
  c.width = 64;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = "#9a9a9a";
  g.fillRect(0, 0, 64, 256);
  for (let s = 0; s < 3; s++) {
    for (let k = -2; k < 6; k++) {
      const y0 = k * 64 + s * 21;
      const grd = g.createLinearGradient(0, y0, 64, y0 + 40);
      grd.addColorStop(0, "#c4c4c4");
      grd.addColorStop(0.5, "#f2f2f2");
      grd.addColorStop(1, "#b0b0b0");
      g.fillStyle = grd;
      g.beginPath();
      g.moveTo(0, y0);
      g.lineTo(64, y0 + 40);
      g.lineTo(64, y0 + 58);
      g.lineTo(0, y0 + 18);
      g.closePath();
      g.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  plyTex = t;
  return t;
};
const plyCache = new Map<string, THREE.MeshPhysicalMaterial>();
const plyMat = (color: string, rep: number, emissive = 0) =>
  cache(plyCache, `${color}-${Math.round(rep)}-${emissive}`, () => {
    const map = plyTexture().clone();
    map.repeat.set(Math.max(1, Math.round(rep)), 1);
    map.needsUpdate = true;
    return new THREE.MeshPhysicalMaterial({
      color, map, bumpMap: map, bumpScale: 2.2, roughness: 0.95, sheen: 1, sheenRoughness: 0.6,
      sheenColor: new THREE.Color(color).lerp(new THREE.Color("#ffffff"), 0.5),
      emissive: emissive ? new THREE.Color(color) : new THREE.Color("#000000"), emissiveIntensity: emissive,
    });
  });
const shellCache = new Map<string, THREE.Material>();

/** 3-ply yarn along a smooth curve (+ fuzz shell). */
export const Ply: React.FC<{ points: V3[]; r?: number; color?: string; closed?: boolean; emissive?: number; segments?: number }> = ({
  points, r = 0.035, color = RUST, closed = false, emissive = 0, segments,
}) => {
  const key = points.map((p) => p.map((v) => v.toFixed(3)).join(",")).join(";");
  const { geo, shell, len } = useMemo(() => {
    const curve = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)), closed);
    const l = curve.getLength();
    const seg = segments ?? Math.max(16, Math.round(l * 40));
    return { geo: new THREE.TubeGeometry(curve, seg, r, 10, closed), shell: new THREE.TubeGeometry(curve, seg, r * 1.18, 10, closed), len: l };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, r, closed, segments]);
  useEffect(() => () => {
    geo.dispose();
    shell.dispose();
  }, [geo, shell]);
  const m = plyMat(color, len / (r * 9), emissive);
  const sm = cache(shellCache, color, () => fuzzShellMaterial(color, 0));
  return (
    <group>
      <mesh geometry={geo} material={m} castShadow />
      <mesh geometry={shell} material={sm} />
    </group>
  );
};

/** Running stitch around a w × h rectangle in the local XY plane (z = 0). */
export const StitchFrame: React.FC<{ w: number; h: number; color?: string; step?: number; r?: number; inset?: number }> = ({
  w, h, color = CREAM, step = 0.09, r = 0.012, inset = 0.06,
}) => {
  const mat = felt(color, 1);
  const items = useMemo(() => {
    const out: { p: V3; rot: number }[] = [];
    const W = w / 2 - inset, H = h / 2 - inset;
    const run = (ax: number, ay: number, bx: number, by: number) => {
      const L = Math.hypot(bx - ax, by - ay);
      const n = Math.max(1, Math.floor(L / step));
      const rot = Math.atan2(by - ay, bx - ax);
      for (let i = 0; i < n; i += 2) {
        const k = (i + 0.5) / n;
        out.push({ p: [ax + (bx - ax) * k, ay + (by - ay) * k, 0], rot });
      }
    };
    run(-W, H, W, H);
    run(W, H, W, -H);
    run(W, -H, -W, -H);
    run(-W, -H, -W, H);
    return out;
  }, [w, h, step, inset]);
  return (
    <group>
      {items.map((it, i) => (
        <mesh key={i} position={it.p} rotation={[0, 0, it.rot + Math.PI / 2]} material={mat}>
          <capsuleGeometry args={[r, step * 0.6, 3, 6]} />
        </mesh>
      ))}
    </group>
  );
};

// ───────────────────────────── text on felt
type TexOpts = { w?: number; h?: number; bg?: string; ink?: string; size?: number; border?: string; round?: boolean; weight?: number };
const texCache = new Map<string, THREE.CanvasTexture>();
/** Felt swatch with fibres, centred text lines and a dashed running-stitch border. */
export const textTex = (lines: string[], o: TexOpts = {}) => {
  const { w = 512, h = 256, bg = P.hudPaper, ink = P.hudInk, size = 96, border = ink, round = false, weight = 800 } = o;
  const key = JSON.stringify([lines, w, h, bg, ink, size, border, round, weight]);
  return cache(texCache, key, () => {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const g = c.getContext("2d")!;
    g.fillStyle = bg;
    if (round) {
      g.beginPath();
      g.arc(w / 2, h / 2, Math.min(w, h) / 2, 0, Math.PI * 2);
      g.fill();
    } else g.fillRect(0, 0, w, h);
    const rnd = mulberry32(lines.join("").length * 97 + 7);
    for (let i = 0; i < (w * h) / 90; i++) {
      const x = rnd() * w, y = rnd() * h, a = rnd() * Math.PI * 2, l = 3 + rnd() * 10;
      const v = rnd() > 0.5 ? 255 : 0;
      g.strokeStyle = `rgba(${v},${v},${v},${0.05 + rnd() * 0.08})`;
      g.lineWidth = 0.8 + rnd();
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l);
      g.stroke();
    }
    g.strokeStyle = border;
    g.lineWidth = Math.max(4, Math.min(w, h) * 0.022);
    g.setLineDash([Math.min(w, h) * 0.07, Math.min(w, h) * 0.05]);
    const m = Math.min(w, h) * 0.07;
    if (round) {
      g.beginPath();
      g.arc(w / 2, h / 2, Math.min(w, h) / 2 - m, 0, Math.PI * 2);
      g.stroke();
    } else g.strokeRect(m, m, w - 2 * m, h - 2 * m);
    g.setLineDash([]);
    g.fillStyle = ink;
    g.textAlign = "center";
    g.textBaseline = "middle";
    let fs = size;
    g.font = `${weight} ${fs}px ${FONT}`;
    const maxW = (round ? Math.min(w, h) * 0.74 : w - 4 * m) * 1;
    const widest = () => Math.max(...lines.map((l) => g.measureText(l).width));
    while (widest() > maxW && fs > 12) {
      fs -= 4;
      g.font = `${weight} ${fs}px ${FONT}`;
    }
    const lh = fs * 1.08;
    lines.forEach((l, i) => g.fillText(l, w / 2, h / 2 + (i - (lines.length - 1) / 2) * lh + fs * 0.04));
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    t.anisotropy = 8;
    return t;
  });
};

const patchMatCache = new Map<string, THREE.MeshPhysicalMaterial>();
/** Thick felt patch (box) with a text face on +z. */
export const TextPatch: React.FC<{
  lines: string[];
  w: number;
  h: number;
  d?: number;
  bg?: string;
  ink?: string;
  size?: number;
  border?: string;
  emissive?: number;
  position?: V3;
  rotation?: V3;
  scale?: number | V3;
  back?: string[];
}> = ({ lines, w, h, d = 0.05, bg = P.hudPaper, ink = P.hudInk, size = 96, border, emissive = 0, position, rotation, scale, back }) => {
  const px = 512;
  const ph = Math.round((px * h) / w);
  const face = (ls: string[]) =>
    cache(patchMatCache, JSON.stringify([ls, w, h, bg, ink, size, border, emissive]), () => {
      const map = textTex(ls, { w: px, h: ph, bg, ink, size, border });
      return new THREE.MeshPhysicalMaterial({
        map, roughness: 1, sheen: 0.6, sheenRoughness: 0.8, sheenColor: new THREE.Color("#ffffff"),
        emissive: new THREE.Color(emissive ? "#ffffff" : "#000000"), emissiveMap: emissive ? map : null, emissiveIntensity: emissive,
      });
    });
  const side = felt(bg, 1);
  const mats = [side, side, side, side, face(lines), back ? face(back) : side];
  return (
    <mesh position={position} rotation={rotation} scale={scale} material={mats} castShadow receiveShadow>
      <boxGeometry args={[w, h, d]} />
    </mesh>
  );
};

/** Round felt badge (button) with text, facing +z. */
export const Badge: React.FC<{ text: string[]; r: number; bg: string; ink?: string; position?: V3; scale?: number; emissive?: number }> = ({
  text, r, bg, ink = CREAM, position, scale = 1, emissive = 0,
}) => {
  const mat = cache(patchMatCache, JSON.stringify(["badge", text, bg, ink, emissive]), () => {
    const map = textTex(text, { w: 512, h: 512, bg, ink, size: 120, border: ink, round: true });
    return new THREE.MeshPhysicalMaterial({
      map, transparent: false, roughness: 1, sheen: 0.6, sheenColor: new THREE.Color("#ffffff"),
      emissive: new THREE.Color(emissive ? "#ffffff" : "#000000"), emissiveMap: emissive ? map : null, emissiveIntensity: emissive,
    });
  });
  const side = felt(bg, 1);
  return (
    <group position={position} scale={scale}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={side} castShadow>
        <cylinderGeometry args={[r, r, 0.07, 40]} />
      </mesh>
      {/* text on a front-facing disc: circle UVs stay upright (cylinder cap UVs turned the text 90°) */}
      <mesh position={[0, 0, 0.037]} material={mat}>
        <circleGeometry args={[r, 40]} />
      </mesh>
      <mesh position={[0, 0, 0.04]} material={felt(ink, 1)}>
        <torusGeometry args={[r * 0.98, 0.018, 8, 48]} />
      </mesh>
    </group>
  );
};

// ───────────────────────────── set pieces
export const Backdrop: React.FC<{ color?: string; z?: number; w?: number; h?: number; y?: number; x?: number; rotY?: number }> = ({
  color = BACKDROP, z = -6, w = 40, h = 22, y = 8, x = 0, rotY = 0,
}) => (
  <mesh position={[x, y, z]} rotation={[0, rotY, 0]} material={wool(color, 5, 3)} receiveShadow>
    <planeGeometry args={[w, h]} />
  </mesh>
);

/** Oatmeal felt table, top at y = 0. */
export const Table: React.FC<{ w?: number; d?: number; color?: string; x?: number; z?: number }> = ({ w = 40, d = 26, color = OAT, x = 0, z = 0 }) => (
  <mesh position={[x, -0.2, z]} material={wool(color, 7, 5)} receiveShadow>
    <boxGeometry args={[w, 0.4, d]} />
  </mesh>
);

/** Rust yarn carrier laid across the table (same in every scene). */
export const Carrier: React.FC<{ z?: number; x0?: number; x1?: number; color?: string }> = ({ z = 1.6, x0 = -8, x1 = 8, color = RUST }) => {
  const pts = useMemo(() => {
    const out: V3[] = [];
    for (let i = 0; i <= 10; i++) {
      const k = i / 10;
      out.push([x0 + (x1 - x0) * k, 0.035, z + Math.sin(k * 7.3) * 0.35]);
    }
    return out;
  }, [z, x0, x1]);
  return <Ply points={pts} r={0.035} color={color} />;
};

// ───────────────────────────── GLB in felt
const glbCache = new Map<string, Promise<THREE.Group>>();
const loadGlb = (url: string) =>
  cache(glbCache, url, () => new Promise<THREE.Group>((res, rej) => new GLTFLoader().load(url, (g) => res(g.scene), undefined, rej)));

/** Polyfork GLB with every material swapped for felt (own colour pulled toward `tint`). */
export const FeltModel: React.FC<{ id: string; size: number; tint?: string; mix?: number; position?: V3; rotation?: V3; scale?: number }> = ({
  id, size, tint, mix = 0.5, position, rotation, scale,
}) => {
  const url = staticFile(`models/ep53/${id}.glb`);
  const [scene, setScene] = useState<THREE.Group | null>(null);
  const hold = useRef<number | null>(null);
  const advance = useThree((s) => s.advance);
  useLayoutEffect(() => {
    let alive = true;
    hold.current = delayRender(`felt model ${id}`, { timeoutInMilliseconds: 60000 });
    const done = () => {
      if (hold.current !== null) {
        continueRender(hold.current);
        hold.current = null;
      }
    };
    loadGlb(url).then((s) => alive && setScene(s), () => done());
    return () => {
      alive = false;
      done();
    };
  }, [url, id]);
  const object = useMemo(() => {
    if (!scene) return null;
    const c = scene.clone(true);
    c.traverse((ch) => {
      if (!(ch instanceof THREE.Mesh)) return;
      ch.castShadow = true;
      ch.receiveShadow = true;
      const swap = (m: THREE.Material) => {
        const col = ((m as THREE.MeshStandardMaterial).color ?? new THREE.Color("#cccccc")).clone();
        if (tint) col.lerp(new THREE.Color(tint), mix);
        return felt(`#${col.getHexString()}`, 1.5);
      };
      ch.material = Array.isArray(ch.material) ? ch.material.map(swap) : swap(ch.material);
    });
    const box = new THREE.Box3().setFromObject(c);
    const dim = box.getSize(new THREE.Vector3());
    const k = size / Math.max(dim.x, dim.y, dim.z, 1e-6);
    const centre = box.getCenter(new THREE.Vector3());
    c.scale.multiplyScalar(k);
    c.position.set(-centre.x * k, -box.min.y * k, -centre.z * k);
    const wrap = new THREE.Group();
    wrap.add(c);
    return wrap;
  }, [scene, tint, mix, size]);
  useLayoutEffect(() => {
    if (!object) return;
    advance(performance.now()); // det-ok: redraw only
    requestAnimationFrame(() => {
      if (hold.current !== null) {
        continueRender(hold.current);
        hold.current = null;
      }
    });
  }, [object, advance]);
  return <group position={position} rotation={rotation} scale={scale}>{object ? <primitive object={object} /> : null}</group>;
};

// ───────────────────────────── Kopi the wool fox (posable: sleeping cap, closed eyes, big ears, yawn, coat colour)
export type FoxPose = { x: number; y?: number; z: number; yaw?: number; squash?: number; armLift?: number; headYaw?: number; headTilt?: number; sit?: number; s?: number;
  /** Sleeping cap, closed eyes, ear scale, yawn 0–1, coat colour (second fox = cream-brown). */
  cap?: boolean; closed?: boolean; ear?: number; yawn?: number; coat?: string };
export const Fox: React.FC<FoxPose & { t: number; children?: React.ReactNode }> = ({
  x, y = 0, z, yaw = 0, squash = 0, armLift = 0, headYaw = 0, headTilt = 0, sit = 0, s = 1, t, children, cap = false, closed = false, ear = 1, yawn = 0, coat = P.foxOrange,
}) => {
  const bead = useMemo(beadMaterial, []);
  const scarfMat = felt(P.scarf, 3);
  const cheekMat = felt(P.cheek, 1);
  const tq = Math.floor(t * 12) / 12;
  const jit = mulberry32(Math.floor(tq * 12) + 7);
  const j = [(jit() - 0.5) * 0.012, (jit() - 0.5) * 0.008, (jit() - 0.5) * 0.01];
  const sq = squash;
  const arm = armLift;
  return (
    <group position={[x + j[0], y + j[1], z]} rotation={[0, yaw + j[2] * 2, 0]} scale={s}>
      <group scale={[1 + sq * 0.5, 1 - sq, 1 + sq * 0.5]}>
        <Fuzzy geometry={SPHERE} color={coat} position={[0, 0.42 - sit * 0.08, 0]} scale={[0.36, 0.4 - sit * 0.05, 0.33]} spacing={0.035} />
        <Fuzzy geometry={SPHERE} color={P.foxCream} position={[0, 0.38 - sit * 0.08, 0.17]} scale={[0.24, 0.29, 0.18]} shells={3} spacing={0.04} />
        {[-1, 1].map((sd) => (
          <Fuzzy key={sd} geometry={SPHERE} color={P.foxDark} position={[sd * 0.16, 0.07 + sit * 0.06, 0.08 + sit * 0.2]} scale={[0.1, 0.07, 0.13]} shells={2} spacing={0.05} />
        ))}
        {[-1, 1].map((sd) => (
          <group key={`a${sd}`} position={[sd * 0.27, 0.55, 0.06]} rotation={[-arm * (sd > 0 ? 2.0 : 0.6), 0, sd * (0.35 + arm * 0.2)]}>
            <Fuzzy geometry={SPHERE} color={P.foxDark} position={[0, -0.13, 0]} scale={[0.075, 0.16, 0.075]} shells={2} spacing={0.05} />
          </group>
        ))}
        <group position={[-0.22, 0.32, -0.28]} rotation={[0.5, 0.4, 0.9 + Math.sin(tq * 3) * 0.08]}>
          <Fuzzy geometry={SPHERE} color={coat} position={[0, 0.18, 0]} scale={[0.18, 0.34, 0.18]} spacing={0.045} />
          <Fuzzy geometry={SPHERE} color={P.foxCream} position={[0, 0.48, 0]} scale={[0.13, 0.14, 0.13]} shells={3} spacing={0.05} />
        </group>
        <mesh position={[0, 0.7, 0.02]} rotation={[Math.PI / 2 + 0.1, 0, 0]} material={scarfMat} castShadow>
          <torusGeometry args={[0.24, 0.06, 14, 40]} />
        </mesh>
        <mesh position={[0.14, 0.58, 0.24]} rotation={[0.2, 0, -0.3]} material={scarfMat} castShadow>
          <boxGeometry args={[0.1, 0.22, 0.04]} />
        </mesh>
        <group position={[0, 0.98, 0.02]} rotation={[0.05 + headTilt, headYaw, Math.sin(tq * 1.8) * 0.05]}>
          <Fuzzy geometry={SPHERE} color={coat} scale={[0.33, 0.29, 0.29]} spacing={0.035} />
          <Fuzzy geometry={SPHERE} color={P.foxCream} position={[0, -0.07, 0.2]} scale={[0.17, 0.12, 0.14]} shells={3} spacing={0.05} />
          <mesh geometry={SPHERE} material={bead} position={[0, -0.03, 0.335]} scale={[0.04, 0.032, 0.03]} />
          {[-1, 1].map((sd) => (
            <group key={`e${sd}`}>
              {closed ? (
                <mesh position={[sd * 0.12, 0.05, 0.27]} rotation={[0, sd * 0.25, Math.PI]} material={bead}>
                  <torusGeometry args={[0.04, 0.011, 6, 16, Math.PI]} />
                </mesh>
              ) : (
                <>
                  <mesh geometry={SPHERE} material={bead} position={[sd * 0.12, 0.05, 0.25]} scale={0.042} />
                  <mesh position={[sd * 0.12 + 0.012, 0.065, 0.288]} scale={0.011}>
                    <sphereGeometry args={[1, 10, 8]} />
                    <meshBasicMaterial color="#FFFFFF" />
                  </mesh>
                </>
              )}
              <mesh material={cheekMat} position={[sd * 0.2, -0.06, 0.2]} rotation={[0, sd * 0.6, 0]} scale={[0.05, 0.035, 0.01]} geometry={SPHERE} />
            </group>
          ))}
          {[-1, 1].map((sd) => (
            <group key={`r${sd}`} position={[sd * 0.17, 0.25, -0.02]} rotation={[0, 0, sd * -0.35]} scale={ear}>
              <Fuzzy geometry={CONE} color={coat} scale={[0.1, 0.24, 0.06]} position={[0, 0.06, 0]} shells={2} spacing={0.05} />
              <Fuzzy geometry={CONE} color={P.foxDark} scale={[0.05, 0.09, 0.04]} position={[0, 0.16, 0.005]} shells={1} spacing={0.06} />
            </group>
          ))}
          {yawn > 0.02 && <mesh geometry={SPHERE} material={bead} position={[0, -0.15, 0.27]} scale={[0.06, 0.055 * yawn, 0.03]} />}
          {cap && (
            <group position={[0.04, 0.24, -0.02]} rotation={[-0.25, 0, -0.45]}>
              <mesh position={[0, -0.02, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt(CREAM, 1)} castShadow>
                <torusGeometry args={[0.24, 0.055, 10, 32]} />
              </mesh>
              <Fuzzy geometry={CONE} color="#4B4FA8" position={[0, 0.24, 0]} scale={[0.25, 0.5, 0.25]} shells={2} spacing={0.04} />
              <Fuzzy geometry={SPHERE} color={CREAM} position={[0.0, 0.52, 0]} scale={0.075} shells={3} spacing={0.05} />
            </group>
          )}
        </group>
        <group position={[0.3, 0.45 + arm * 0.3, 0.35]}>{children}</group>
      </group>
      <mesh geometry={CYL} position={[0, 0.012 - y, 0]} scale={[0.36, 0.002, 0.3]}>
        <meshBasicMaterial color="#3B2A1A" transparent opacity={0.25} depthWrite={false} />
      </mesh>
    </group>
  );
};

// ───────────────────────────── button audience
export const ButtonPerson: React.FC<{ color: string; position: V3; rotY?: number; s?: number; bob?: number }> = ({ color, position, rotY = 0, s = 1, bob = 0 }) => {
  const bead = useMemo(beadMaterial, []);
  const body = felt(color, 1);
  const rim = felt(new THREE.Color(color).multiplyScalar(0.75).getStyle(), 1);
  return (
    <group position={[position[0], position[1] + bob, position[2]]} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.34, 0]} rotation={[Math.PI / 2, 0, 0]} material={body} castShadow>
        <cylinderGeometry args={[0.3, 0.3, 0.09, 36]} />
      </mesh>
      <mesh position={[0, 0.34, 0]} material={rim}>
        <torusGeometry args={[0.29, 0.035, 10, 40]} />
      </mesh>
      {[[-0.08, 0.28], [0.08, 0.28], [-0.08, 0.16], [0.08, 0.16]].map(([hx, hy], i) => (
        <mesh key={i} position={[hx, hy + 0.06, 0.047]} rotation={[Math.PI / 2, 0, 0]}>
          <cylinderGeometry args={[0.03, 0.03, 0.01, 12]} />
          <meshStandardMaterial color="#2E1C12" roughness={1} />
        </mesh>
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={sd} geometry={SPHERE} material={bead} position={[sd * 0.1, 0.47, 0.055]} scale={0.035} />
      ))}
    </group>
  );
};

// ───────────────────────────── notions (foreground dressing)
export const Spool: React.FC<{ position: V3; color?: string; s?: number }> = ({ position, color = TEAL, s = 1 }) => (
  <group position={position} scale={s}>
    {[0.03, 0.47].map((y) => (
      <mesh key={y} position={[0, y, 0]} material={felt(P.spool, 1)} castShadow>
        <cylinderGeometry args={[0.26, 0.26, 0.06, 28]} />
      </mesh>
    ))}
    <Fuzzy geometry={CYL} color={color} position={[0, 0.25, 0]} scale={[0.2, 0.38, 0.2]} shells={2} spacing={0.03} />
  </group>
);
export const Pompom: React.FC<{ position: V3; color: string; r?: number }> = ({ position, color, r = 0.16 }) => (
  <Fuzzy geometry={SPHERE} color={color} position={[position[0], position[1] + r, position[2]]} scale={r} shells={4} spacing={0.06} />
);
export const Pin: React.FC<{ position: V3; color?: string; tilt?: number }> = ({ position, color = RED, tilt = 0.3 }) => (
  <group position={position} rotation={[tilt, 0, tilt * 0.6]}>
    <mesh position={[0, 0.18, 0]}>
      <cylinderGeometry args={[0.008, 0.008, 0.36, 8]} />
      <meshStandardMaterial color="#C9CED6" metalness={0.9} roughness={0.25} />
    </mesh>
    <mesh position={[0, 0.37, 0]} material={felt(color, 1)} castShadow>
      <sphereGeometry args={[0.045, 16, 12]} />
    </mesh>
  </group>
);

/** Studio rig: hemisphere fill, warm raking key with soft shadows, warm rim from behind. */
// `keyI` is the key intensity: React swallows a prop named `key`, so callers must use keyI.
export const Lights: React.FC<{ keyPos?: V3; target?: V3; keyI?: number; rim?: number; hemi?: number; span?: number }> = ({
  keyPos = [-6, 7, 6], target = [0, 0, 0], keyI: key = 2.4, rim = 1.2, hemi = 0.45, span = 9,
}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  tgt.position.set(...target);
  return (
    <group>
      <hemisphereLight args={[P.skyFill, P.groundBounce, hemi]} />
      <primitive object={tgt} />
      <directionalLight
        position={[target[0] + keyPos[0], target[1] + keyPos[1], target[2] + keyPos[2]]}
        target={tgt}
        intensity={key}
        color="#FFDCA8"
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-camera-left={-span}
        shadow-camera-right={span}
        shadow-camera-top={span}
        shadow-camera-bottom={-span}
        shadow-camera-near={0.5}
        shadow-camera-far={40}
        shadow-bias={-0.0004}
        shadow-radius={4}
      />
      <directionalLight position={[target[0] + 3, target[1] + 4, target[2] - 7]} intensity={rim} color="#FFC48A" />
    </group>
  );
};

/** Solve target Y so that `feet` projects at `px` (of 1920) for a 9:16 camera at `cam` looking toward (tx, ?, tz). */
export const solveTargetY = (cam: V3, feet: V3, tx: number, tz: number, fov: number, px = 1235) => {
  const c = new THREE.PerspectiveCamera(fov, 9 / 16, 0.05, 200);
  c.position.set(...cam);
  const v = new THREE.Vector3();
  const proj = (ty: number) => {
    c.lookAt(tx, ty, tz);
    c.updateMatrixWorld();
    v.set(...feet).project(c);
    return (1 - v.y) * 960;
  };
  let lo = feet[1] - 6, hi = feet[1] + 6;
  for (let i = 0; i < 40; i++) {
    const mid = (lo + hi) / 2;
    // raising the target moves the feet down the frame (larger px)
    if (proj(mid) < px) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
};
