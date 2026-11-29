// EP17 "Misteri Tidur" — PLUSHFORGE parts: GLB models re-skinned as plush fabric, felt signs with
// stitched icons, a dark glass bowl, the night bedroom set and a quilted blanket.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { FONT } from "../../core/type/fonts.ts";
import { PLUSH_PALETTE as P } from "../../kits/plushforge/lib/palette.ts";
import { feltMaps, plushFinish, plushMaps, quiltMaps, feltFinish } from "../../kits/plushforge/lib/fabric.ts";
import { seamSphere, type Dent } from "../../kits/plushforge/lib/seams.ts";
import { FairyLights, Headboard, Pillow, Quilt, Room } from "../../kits/plushforge/scene/Bedroom3D.tsx";
import type { V3 } from "./timeline.ts";

// ───────────────────────────────── GLB → plush
const gltfCache = new Map<string, Promise<GLTF>>();
const loadGltf = (url: string) => {
  let p = gltfCache.get(url);
  if (!p) {
    p = new Promise<GLTF>((res, rej) => new GLTFLoader().load(url, res, undefined, rej));
    p.catch(() => gltfCache.delete(url));
    gltfCache.set(url, p);
  }
  return p;
};

/** Spherical UVs so the plush pile map can wrap a model that ships with vertex colours only. */
const sphereUv = (g: THREE.BufferGeometry) => {
  if (g.userData.plushUv) return;
  g.computeBoundingBox();
  const c = new THREE.Vector3();
  g.boundingBox!.getCenter(c);
  const pos = g.getAttribute("position");
  const uv = new Float32Array(pos.count * 2);
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) - c.x, y = pos.getY(i) - c.y, z = pos.getZ(i) - c.z;
    const r = Math.hypot(x, y, z) || 1;
    uv[i * 2] = Math.atan2(z, x) / (2 * Math.PI) + 0.5;
    uv[i * 2 + 1] = Math.acos(Math.max(-1, Math.min(1, y / r))) / Math.PI;
  }
  g.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
  g.userData.plushUv = true;
};

const pileMaps = (repeat: number) => {
  const { map, bump } = plushMaps({ fabric: "snow", seed: 23, gores: 0, stitches: false });
  const a = map.clone(), b = bump.clone();
  for (const x of [a, b]) {
    x.wrapS = x.wrapT = THREE.RepeatWrapping;
    x.repeat.set(repeat * 2, repeat);
    x.needsUpdate = true;
  }
  return { map: a, bump: b };
};

export const FabricModel: React.FC<{
  id: string;
  /** Animation clip name (falls back to the first clip). */
  clip?: string;
  /** Clip time in seconds (film-driven, deterministic). */
  time?: number;
  /** Largest side in world units (or height with fit="y"). */
  size: number;
  fit?: "max" | "y";
  tint?: string;
  opacity?: number;
  repeat?: number;
  position?: V3;
  rotation?: V3;
  scale?: number | V3;
}> = ({ id, clip, time = 0, size, fit = "max", tint, opacity = 1, repeat = 3, position, rotation, scale }) => {
  const url = staticFile(`models/polyfork/${id}.glb`);
  const [gltf, setGltf] = useState<GLTF | null>(null);
  const hold = useRef<number | null>(null);
  const advance = useThree((s) => s.advance);
  const release = () => {
    if (hold.current === null) return;
    const h = hold.current;
    hold.current = null;
    continueRender(h);
  };
  useLayoutEffect(() => {
    let alive = true;
    hold.current = delayRender(`Loading model ${id}`, { timeoutInMilliseconds: 60000 });
    loadGltf(url).then(
      (g) => alive && setGltf(g),
      () => alive && release(),
    );
    return () => {
      alive = false;
      release();
    };
  }, [url]);

  const built = useMemo(() => {
    if (!gltf) return null;
    const obj = SkeletonUtils.clone(gltf.scene) as THREE.Object3D;
    const { map, bump } = pileMaps(repeat);
    obj.traverse((ch) => {
      const m = ch as THREE.Mesh;
      if (!m.isMesh) return;
      m.castShadow = true;
      m.receiveShadow = true;
      m.frustumCulled = false;
      // Low-poly GLBs ship split, faceted normals: weld and re-smooth so the plush reads soft, not cut.
      if (!m.geometry.userData.plushSmooth) {
        const g = m.geometry.clone();
        g.deleteAttribute("normal");
        g.deleteAttribute("uv");
        const w = mergeVertices(g, 1e-4);
        w.computeVertexNormals();
        w.userData.plushSmooth = true;
        m.geometry = w;
      }
      sphereUv(m.geometry);
      const swap = (o: THREE.Material) => {
        const src = o as THREE.MeshStandardMaterial;
        return new THREE.MeshPhysicalMaterial({
          ...plushFinish("snow"),
          color: tint ? new THREE.Color(tint) : src.color?.clone() ?? new THREE.Color("#ffffff"),
          vertexColors: !tint && src.vertexColors,
          map,
          bumpMap: bump,
          bumpScale: 1.8,
          flatShading: false,
          transparent: opacity < 1,
          opacity,
          depthWrite: opacity >= 1,
          side: opacity < 1 ? THREE.DoubleSide : THREE.FrontSide,
        });
      };
      m.material = Array.isArray(m.material) ? m.material.map(swap) : swap(m.material);
    });
    const box = new THREE.Box3().setFromObject(obj);
    const dim = new THREE.Vector3(), mid = new THREE.Vector3();
    box.getSize(dim);
    box.getCenter(mid);
    const k = size / Math.max(fit === "y" ? dim.y : Math.max(dim.x, dim.y, dim.z), 1e-6);
    const mixer = new THREE.AnimationMixer(obj);
    const actions = new Map<string, THREE.AnimationAction>();
    for (const c of gltf.animations) actions.set(c.name, mixer.clipAction(c));
    return { obj, k, offset: [-mid.x, -box.min.y, -mid.z] as V3, mixer, actions };
  }, [gltf, tint, opacity, repeat, size, fit]);

  if (built && built.actions.size) {
    const cur = (clip && built.actions.get(clip)) || built.actions.values().next().value!;
    for (const a of built.actions.values()) {
      a.enabled = a === cur;
      if (a === cur) a.play();
    }
    built.mixer.setTime(Math.max(0, time));
  }

  useLayoutEffect(() => {
    if (!built) return;
    advance(performance.now()); // det-ok: redraw timestamp only; nothing animates from the R3F clock
    requestAnimationFrame(release);
  }, [built]);

  if (!built) return null;
  const s = typeof scale === "number" ? [scale, scale, scale] : scale ?? [1, 1, 1];
  return (
    <group position={position} rotation={rotation} scale={s as V3}>
      <group scale={built.k}>
        <primitive object={built.obj} position={built.offset} />
      </group>
    </group>
  );
};

// ───────────────────────────────── stitched felt icons (canvas, cached)
export type Icon =
  | "plate" | "ball" | "danger" | "brainX" | "question" | "sun" | "moon" | "zz"
  | "eyeOpen" | "eyeClosed" | "clock" | "book" | "text";

const texCache = new Map<string, THREE.CanvasTexture>();
const stitchRect = (ctx: CanvasRenderingContext2D, w: number, h: number, inset: number, color: string, round = true) => {
  ctx.save();
  // wide labels: size stitches by the short side so they stay on the rim, clear of the text
  const u = round ? w : Math.min(w, h * 1.4);
  ctx.setLineDash([u * 0.035, u * 0.025]);
  ctx.lineWidth = u * 0.018;
  ctx.strokeStyle = color;
  ctx.beginPath();
  if (round) ctx.ellipse(w / 2, h / 2, w / 2 - inset, h / 2 - inset, 0, 0, Math.PI * 2);
  else ctx.roundRect(inset, inset, w - inset * 2, h - inset * 2, u * 0.06);
  ctx.stroke();
  ctx.restore();
};

const drawIcon = (ctx: CanvasRenderingContext2D, kind: Icon, w: number, h: number, fg: string, text?: string) => {
  const s = Math.min(w, h), cx = w / 2, cy = h / 2;
  ctx.lineCap = ctx.lineJoin = "round";
  ctx.fillStyle = fg;
  ctx.strokeStyle = fg;
  ctx.lineWidth = s * 0.06;
  const circle = (x: number, y: number, r: number, fill = true) => {
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    if (fill) ctx.fill();
    else ctx.stroke();
  };
  switch (kind) {
    case "plate":
      circle(cx, cy, s * 0.28, false);
      circle(cx, cy, s * 0.17, false);
      ctx.fillStyle = "#C9403A";
      circle(cx - s * 0.05, cy - s * 0.02, s * 0.06);
      ctx.fillStyle = "#86A08B";
      circle(cx + s * 0.06, cy + s * 0.04, s * 0.05);
      break;
    case "ball":
      circle(cx, cy, s * 0.28, false);
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.28, cy);
      ctx.quadraticCurveTo(cx, cy - s * 0.14, cx + s * 0.28, cy);
      ctx.moveTo(cx, cy - s * 0.28);
      ctx.quadraticCurveTo(cx + s * 0.14, cy, cx, cy + s * 0.28);
      ctx.stroke();
      break;
    case "danger":
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.3);
      ctx.lineTo(cx + s * 0.3, cy + s * 0.24);
      ctx.lineTo(cx - s * 0.3, cy + s * 0.24);
      ctx.closePath();
      ctx.stroke();
      ctx.font = `900 ${s * 0.32}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText("!", cx, cy + s * 0.04);
      break;
    case "brainX":
      ctx.fillStyle = "#E7A6B8";
      circle(cx - s * 0.1, cy, s * 0.17);
      circle(cx + s * 0.1, cy, s * 0.17);
      ctx.strokeStyle = "#9A5A70";
      ctx.lineWidth = s * 0.025;
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.16);
      ctx.lineTo(cx, cy + s * 0.16);
      ctx.stroke();
      ctx.strokeStyle = "#C9403A";
      ctx.lineWidth = s * 0.07;
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy - s * 0.3);
      ctx.lineTo(cx + s * 0.3, cy + s * 0.3);
      ctx.moveTo(cx + s * 0.3, cy - s * 0.3);
      ctx.lineTo(cx - s * 0.3, cy + s * 0.3);
      ctx.stroke();
      break;
    case "sun":
      circle(cx, cy, s * 0.16);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        ctx.beginPath();
        ctx.moveTo(cx + Math.cos(a) * s * 0.23, cy + Math.sin(a) * s * 0.23);
        ctx.lineTo(cx + Math.cos(a) * s * 0.33, cy + Math.sin(a) * s * 0.33);
        ctx.stroke();
      }
      break;
    case "moon":
      circle(cx, cy, s * 0.27);
      ctx.globalCompositeOperation = "destination-out";
      circle(cx + s * 0.13, cy - s * 0.08, s * 0.24);
      ctx.globalCompositeOperation = "source-over";
      break;
    case "eyeOpen":
    case "eyeClosed":
      ctx.beginPath();
      ctx.moveTo(cx - s * 0.3, cy);
      ctx.quadraticCurveTo(cx, cy - (kind === "eyeOpen" ? s * 0.3 : -s * 0.18), cx + s * 0.3, cy);
      if (kind === "eyeOpen") ctx.quadraticCurveTo(cx, cy + s * 0.3, cx - s * 0.3, cy);
      ctx.stroke();
      if (kind === "eyeOpen") circle(cx, cy, s * 0.1);
      break;
    case "clock":
      circle(cx, cy, s * 0.36, false);
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        circle(cx + Math.cos(a) * s * 0.29, cy + Math.sin(a) * s * 0.29, s * (i % 3 ? 0.012 : 0.026));
      }
      break;
    case "book":
      ctx.beginPath();
      ctx.moveTo(cx, cy - s * 0.18);
      ctx.lineTo(cx - s * 0.3, cy - s * 0.24);
      ctx.lineTo(cx - s * 0.3, cy + s * 0.2);
      ctx.lineTo(cx, cy + s * 0.26);
      ctx.lineTo(cx + s * 0.3, cy + s * 0.2);
      ctx.lineTo(cx + s * 0.3, cy - s * 0.24);
      ctx.closePath();
      ctx.moveTo(cx, cy - s * 0.18);
      ctx.lineTo(cx, cy + s * 0.26);
      ctx.stroke();
      break;
    case "question":
    case "zz":
    case "text": {
      const str = kind === "question" ? "?" : kind === "zz" ? "zZ" : text ?? "";
      const lines = str.split("\n");
      const fs = kind === "question" ? s * 0.62 : kind === "zz" ? s * 0.44 : Math.min(h * 0.56 / lines.length, (w * 1.55) / Math.max(...lines.map((l) => l.length)));
      ctx.font = `900 ${fs}px ${FONT}`;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      lines.forEach((l, i) => ctx.fillText(l, cx, cy + (i - (lines.length - 1) / 2) * fs * 1.08 + fs * 0.04));
      break;
    }
  }
};

export const iconTex = (kind: Icon, bg: string, fg: string, text?: string, aspect = 1, round = true) => {
  const key = `${kind}|${bg}|${fg}|${text}|${aspect}|${round}`;
  const hit = texCache.get(key);
  if (hit) return hit;
  const W = aspect > 2 ? 1024 : 512, H = Math.round(W / aspect);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);
  // felt fibres
  let s = 7;
  const r = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 1400; i++) {
    ctx.strokeStyle = r() > 0.5 ? "rgba(255,255,255,0.05)" : "rgba(0,0,0,0.05)";
    ctx.lineWidth = 1.5;
    const x = r() * W, y = r() * H, a = r() * 6.28;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
    ctx.stroke();
  }
  stitchRect(ctx, W, H, (round ? W : Math.min(W, H * 1.4)) * 0.05, fg, round);
  drawIcon(ctx, kind, W, H, fg, text);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.anisotropy = 8;
  texCache.set(key, tex);
  return tex;
};

/** Round felt badge facing +z: puffy felt rim + stitched icon face. */
export const FeltSign: React.FC<{ icon: Icon; r: number; bg?: string; fg?: string; text?: string; position?: V3; rotation?: V3; scale?: number }> = ({
  icon, r, bg = "#FAF1E2", fg = P.hud, text, position, rotation, scale = 1,
}) => {
  const tex = iconTex(icon, bg, fg, text);
  const { bump } = feltMaps(bg, 9);
  if (scale <= 0.001) return null;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh scale={[1, 1, 0.22]} castShadow>
        <sphereGeometry args={[r, 40, 20]} />
        <meshPhysicalMaterial color={fg} {...feltFinish} sheenColor={fg} />
      </mesh>
      <mesh position={[0, 0, r * 0.225]}>
        <circleGeometry args={[r * 0.9, 48]} />
        <meshPhysicalMaterial map={tex} bumpMap={bump} bumpScale={0.6} {...feltFinish} sheenColor="#ffffff" />
      </mesh>
    </group>
  );
};

/** Rectangular felt plate (card, label, note, screen) facing +z. */
export const FeltCard: React.FC<{ icon: Icon; w: number; h: number; d?: number; bg?: string; fg?: string; rim?: string; text?: string; position?: V3; rotation?: V3; scale?: number }> = ({
  icon, w, h, d = 0.014, bg = "#FAF1E2", fg = P.hud, rim, text, position, rotation, scale = 1,
}) => {
  const tex = iconTex(icon, bg, fg, text, w / h, false);
  const { bump } = feltMaps(bg, 13);
  if (scale <= 0.001) return null;
  return (
    <group position={position} rotation={rotation} scale={scale}>
      <mesh castShadow receiveShadow>
        <boxGeometry args={[w * 1.04, h * 1.06, d]} />
        <meshPhysicalMaterial color={rim ?? fg} {...feltFinish} sheenColor="#ffffff" />
      </mesh>
      <mesh position={[0, 0, d / 2 + 0.0008]}>
        <planeGeometry args={[w, h]} />
        <meshPhysicalMaterial map={tex} bumpMap={bump} bumpScale={0.5} {...feltFinish} sheenColor="#ffffff" />
      </mesh>
    </group>
  );
};

/** Plush material in any colour: snow pile tinted. */
export const TintPlush: React.FC<{ color: string; gores?: number; seed?: number }> = ({ color, gores = 0, seed = 5 }) => {
  const { map, bump } = plushMaps({ fabric: "snow", seed, gores, stitches: gores > 0 });
  return <meshPhysicalMaterial map={map} bumpMap={bump} bumpScale={1.5} color={color} {...plushFinish("snow")} />;
};

/** Stuffed seam ball in any colour. */
export const TintBall: React.FC<{ r: number; color: string; gores?: number; position?: V3; rotation?: V3; scale?: V3 }> = ({ r, color, gores = 6, position, rotation, scale }) => (
  <mesh geometry={seamSphere(r, gores)} position={position} rotation={rotation} scale={scale} castShadow receiveShadow>
    <TintPlush color={color} gores={gores} />
  </mesh>
);

/** Felt panel texture: mottled felt, cross-weave and an inset running stitch (reads as cloth, not a flat plane). */
const panelCache = new Map<string, { map: THREE.CanvasTexture; bump: THREE.CanvasTexture }>();
const tone = (hex: string, k: number) => {
  const n = parseInt(hex.replace("#", ""), 16);
  const ch = (v: number) => Math.max(0, Math.min(255, Math.round(k >= 0 ? v + (255 - v) * k : v * (1 + k))));
  return `rgb(${ch((n >> 16) & 255)},${ch((n >> 8) & 255)},${ch(n & 255)})`;
};
const panelMaps = (color: string, seed: number) => {
  const key = `${color}:${seed}`;
  const hit = panelCache.get(key);
  if (hit) return hit;
  const S = 256;
  const c = document.createElement("canvas");
  const b = document.createElement("canvas");
  c.width = c.height = b.width = b.height = S;
  const x = c.getContext("2d")!, y = b.getContext("2d")!;
  let r = seed * 9301 + 49297;
  const rnd = () => ((r = (r * 9301 + 49297) % 233280) / 233280);
  x.fillStyle = color; x.fillRect(0, 0, S, S);
  y.fillStyle = "#808080"; y.fillRect(0, 0, S, S);
  for (let i = 0; i < 70; i++) {
    const px = rnd() * S, py = rnd() * S, rad = 14 + rnd() * 34, k = (rnd() - 0.5) * 0.22;
    const g = x.createRadialGradient(px, py, 0, px, py, rad);
    g.addColorStop(0, tone(color, k)); g.addColorStop(1, "rgba(0,0,0,0)");
    x.globalAlpha = 0.55; x.fillStyle = g; x.fillRect(px - rad, py - rad, rad * 2, rad * 2);
  }
  x.globalAlpha = 0.16; y.globalAlpha = 0.5;
  for (let i = 0; i < S; i += 4) {
    x.fillStyle = tone(color, i % 8 ? -0.18 : 0.14); x.fillRect(0, i, S, 1); x.fillRect(i, 0, 1, S);
    y.fillStyle = i % 8 ? "#6a6a6a" : "#9a9a9a"; y.fillRect(0, i, S, 1); y.fillRect(i, 0, 1, S);
  }
  for (let i = 0; i < 1800; i++) {
    const px = rnd() * S, py = rnd() * S, a = rnd() * Math.PI, l = 2 + rnd() * 6;
    x.globalAlpha = 0.35; x.strokeStyle = tone(color, (rnd() - 0.5) * 0.4); x.lineWidth = 0.8;
    x.beginPath(); x.moveTo(px, py); x.lineTo(px + Math.cos(a) * l, py + Math.sin(a) * l); x.stroke();
  }
  const m = 20;
  x.globalAlpha = 1; y.globalAlpha = 1;
  x.setLineDash([12, 9]); y.setLineDash([12, 9]);
  x.lineWidth = 5; y.lineWidth = 6;
  x.strokeStyle = tone(color, 0.55); y.strokeStyle = "#e0e0e0";
  x.strokeRect(m, m, S - 2 * m, S - 2 * m); y.strokeRect(m, m, S - 2 * m, S - 2 * m);
  x.setLineDash([]); y.setLineDash([]);
  x.lineWidth = 3; x.strokeStyle = tone(color, -0.3); x.strokeRect(1.5, 1.5, S - 3, S - 3);
  const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
  const bump = new THREE.CanvasTexture(b);
  const out = { map, bump };
  panelCache.set(key, out);
  return out;
};

/** Felt-cloth solid (box) in a colour: stitched felt panels on the large faces. */
export const FeltBox: React.FC<{ args: V3; color: string; position?: V3; rotation?: V3; tile?: number }> = ({ args, color, position, rotation, tile }) => {
  const base = panelMaps(color, 21);
  const { map, bump } = React.useMemo(() => {
    if (!tile) return base;
    const rep = (t: THREE.Texture) => { const c = t.clone(); c.wrapS = c.wrapT = THREE.RepeatWrapping; c.repeat.set(tile, tile); c.needsUpdate = true; return c; };
    return { map: rep(base.map), bump: rep(base.bump) };
  }, [base, tile]);
  const [w, h, d] = args;
  const big = Math.max(w * h, w * d, h * d) > 0.004;
  const fm = feltMaps(color, 21);
  return (
    <mesh position={position} rotation={rotation} castShadow receiveShadow>
      <boxGeometry args={args} />
      {big ? (
        <meshPhysicalMaterial map={map} bumpMap={bump} bumpScale={1.4} {...feltFinish} sheenColor={color} />
      ) : (
        <meshPhysicalMaterial map={fm.map} bumpMap={fm.bump} bumpScale={0.8} {...feltFinish} sheenColor={color} />
      )}
    </mesh>
  );
};

/** Dark glass bowl, open at the top, with dark water inside. */
export const GlassBowl: React.FC<{ r: number; position: V3; glow?: number }> = ({ r, position, glow = 0 }) => (
  <group position={position}>
    <mesh renderOrder={2}>
      <sphereGeometry args={[r, 48, 32, 0, Math.PI * 2, 0.32, Math.PI - 0.32]} />
      <meshPhysicalMaterial color="#8C93C8" roughness={0.05} metalness={0} clearcoat={1} transparent opacity={0.26} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh renderOrder={1} scale={0.95}>
      <sphereGeometry args={[r, 40, 28, 0, Math.PI * 2, 0.62, Math.PI - 0.62]} />
      <meshPhysicalMaterial color="#232650" emissive="#3D4FA0" emissiveIntensity={0.25 + glow} roughness={0.2} transparent opacity={0.42} depthWrite={false} side={THREE.DoubleSide} />
    </mesh>
    <mesh position={[0, -r * 0.92, 0]} receiveShadow>
      <cylinderGeometry args={[r * 0.42, r * 0.46, r * 0.12, 32]} />
      <meshPhysicalMaterial color="#5B5F8A" roughness={0.1} clearcoat={1} transparent opacity={0.6} />
    </mesh>
  </group>
);

/** Quilted half-cylinder blanket along z, `cover` 0..1 = share of `len` laid out from the foot end. */
export const Blanket: React.FC<{ position: V3; len: number; r: number; cover?: number; color?: string }> = ({ position, len, r, cover = 1, color = "#ffffff" }) => {
  const { map, bump } = quiltMaps(3, 4, 19);
  const L = Math.max(0.02, len * cover);
  return (
    <group position={position}>
      <mesh position={[0, 0, -L / 2]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.55]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 1.04, L, 48, 1, true, -Math.PI / 2, Math.PI]} />
        <meshPhysicalMaterial map={map} bumpMap={bump} bumpScale={1.2} color={color} {...plushFinish("snow")} side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0, -L]} rotation={[0, 0, 0]} castShadow>
        <torusGeometry args={[r * 1.0, 0.018, 10, 40, Math.PI]} />
        <meshPhysicalMaterial color={P.embroidery} roughness={0.8} sheen={0.6} sheenColor="#ffffff" />
      </mesh>
    </group>
  );
};

/** The night bedroom: room, headboard, fairy lights, quilt and the three pillows. No toys. */
export const BedroomSet: React.FC<{ t: number; dents?: Dent[]; pillows?: boolean }> = ({ t, dents = [], pillows = true }) => (
  <group>
    <Room />
    <Headboard />
    <FairyLights t={t} />
    <Quilt dents={dents} />
    {pillows ? (
      <>
        <Pillow w={1.05} h={0.56} puff={0.12} position={[-0.62, 0.3, -1.1]} rotation={[-0.4, 0.22, 0.06]} front="#E8DDCB" back="#E8DDCB" piping="#C98A73" />
        <Pillow w={1.05} h={0.56} puff={0.12} position={[0.64, 0.3, -1.12]} rotation={[-0.4, -0.2, -0.05]} front="#7290B4" back="#7290B4" piping="#E8DDCB" />
        <Pillow w={1.2} h={0.62} puff={0.13} position={[0.0, 0.3, -0.9]} rotation={[-0.36, 0, 0]} front="audira" back={P.pillow} piping={P.embroidery} />
      </>
    ) : null}
  </group>
);

/** Night lights from the PLUSHFORGE kit: warm lamp key, cool moon rim, headboard bulbs, bedside lamp. */
export const NightLights: React.FC<{ moon?: number; lamp?: number }> = ({ moon = 1, lamp = 1 }) => (
  <>
    <hemisphereLight args={["#FFE6CC", "#2A2030", 0.42]} />
    <directionalLight
      position={[-2, 2.8, 2.4]}
      intensity={2.3 * lamp}
      color={P.key}
      castShadow
      shadow-mapSize={[2048, 2048]}
      shadow-camera-left={-2.6}
      shadow-camera-right={2.6}
      shadow-camera-top={2.6}
      shadow-camera-bottom={-2.6}
      shadow-bias={-0.0004}
      shadow-normalBias={0.02}
    />
    <directionalLight position={[2.2, 1.9, -2.6]} intensity={1.7 * moon} color={P.rim} />
    <directionalLight position={[2.6, 1, 2]} intensity={0.35} color={P.fill} />
    <pointLight position={[0, 0.85, -1.05]} intensity={1.2} distance={2.6} color={P.bulb} />
    <pointLight position={[-1.75, 0.35, -0.75]} intensity={1.6 * lamp} distance={2.4} color="#FFC98A" />
  </>
);
