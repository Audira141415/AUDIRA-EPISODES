// EP61 world: TOYDIORAMA. Twelve miniature toy dioramas on a walnut table (painted wood, felt, parquet,
// sand), each lit by one warm subject spot plus a short rim light, filmed with a low tilt-shift camera
// (height 1.85, distance 8.2-8.8, fov 32, shallow focus). ToyPerson figures, real catalog GLBs as props,
// one procedural stitched-leather boot (no boot GLB exists). Every motion is a pure function of t.
import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { continueRender, delayRender } from "remotion";
import { Finish } from "../../core/render/Finish.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { POLISH, RoundedBoxGeo, surfaceGrain } from "../../core/polish/Polish.tsx";
import { ToyPerson, poseAt, type Look, type Pose, type PoseName } from "../../core/polish/Person.tsx";
import { Model } from "./Model.tsx";
import { C, CUTS, SHOT_IDS, ShotId, T, clamp, ease, lerp, outBack, seg, shotAt, smooth } from "./lib.tsx";
import { F_STAMP, chronicleFontsReady } from "./fonts.ts";

type V3 = [number, number, number];
const D2R = Math.PI / 180;

// ---------------------------------------------------------------- camera (low tilt-shift dolly + truck)
// Key: target x/z, horizontal distance d, azimuth (deg), target height ty, camera height h.
type Key = { t: number; tx: number; tz: number; d: number; az: number; ty: number; h: number };
const K = (t: number, tx: number, tz: number, d: number, az: number, ty = 0.75, h = 1.85): Key => ({ t, tx, tz, d, az, ty, h });
const CAM: Record<ShotId, Key[]> = {
  hook: [K(0, -0.55, 0.45, 8.6, -14, 0.7), K(2.9, -0.3, 0.3, 8.4, -8, 0.72), K(4.7, 0.05, 0.05, 8.5, 0, 0.8), K(7.8, 0.15, 0.0, 8.6, 6, 0.8)],
  tv: [K(7.8, 0.05, 0.0, 8.8, 12, 0.85), K(10.3, 0.05, -0.1, 8.5, 4, 0.85), K(13.75, 0.1, -0.2, 8.3, -6, 0.85)],
  map: [K(13.75, -0.12, -0.2, 9.0, -6, 0.85), K(16.1, 0.0, -0.3, 8.85, 0, 0.85), K(17.75, 0.06, -0.3, 8.8, 3, 0.85)],
  house: [K(17.75, -0.35, -0.2, 9.0, 16, 0.95), K(22.6, -0.15, -0.1, 8.7, 6, 0.95), K(27.7, 0.05, 0.1, 8.5, -2, 0.9), K(30.6, 0.3, 0.3, 8.4, -10, 0.85)],
  dusk: [K(30.6, 0.55, 0.45, 8.2, -22, 0.55, 1.35), K(33.8, 0.65, 0.45, 7.8, -28, 0.55, 1.3), K(37.05, 0.75, 0.45, 7.5, -33, 0.55, 1.25)],
  touch: [K(37.05, 0.0, 0.2, 8.8, 10, 0.7), K(41.8, 0.1, 0.3, 8.3, 2, 0.7), K(44.5, 0.15, 0.35, 8.2, -4, 0.7), K(47.15, 0.1, 0.3, 8.4, -8, 0.7)],
  beach: [K(47.15, -0.75, 0.1, 8.6, -6, 0.72), K(49.4, -0.15, 0.05, 8.5, -1, 0.72), K(51.6, 0.6, 0.0, 8.4, 4, 0.72), K(53.6, 0.75, -0.1, 8.3, 8, 0.72), K(55.95, 0.8, -0.2, 8.25, 10, 0.72)],
  history: [K(55.95, -1.05, -0.3, 7.6, 4, 0.88), K(60.3, -1.0, -0.35, 7.3, 1, 0.88), K(63.4, 0.0, -0.25, 8.1, -2, 0.82), K(65.8, 0.95, -0.25, 8.3, -4, 0.8), K(68.4, 1.15, 0.15, 8.4, -8, 0.78), K(69.95, 1.2, 0.25, 8.35, -9, 0.78)],
  elastico: [K(69.95, 0.1, 0.15, 8.5, 18, 0.62, 2.3), K(73.2, 0.12, 0.15, 8.1, 24, 0.62, 2.3), K(75.3, 0.0, 0.2, 7.9, 28, 0.62, 2.2), K(77.35, -0.05, 0.2, 8.05, 30, 0.62, 2.15)],
  africa: [K(77.35, 0.05, -0.2, 8.6, -5, 0.85), K(80.25, 0.2, -0.1, 8.3, 3, 0.85)],
  stadium: [K(80.25, 0.45, 0.0, 8.8, 14, 0.7), K(83.3, 0.1, 0.0, 8.5, 4, 0.7), K(86, -0.2, -0.1, 8.4, -4, 0.7), K(88.2, -0.3, -0.1, 8.35, -8, 0.7)],
  payoff: [K(88.2, 0.2, 0.1, 8.8, 18, 0.8), K(91.6, 0.05, 0.0, 8.4, 8, 0.8), K(95, -0.3, 0.3, 8.3, -6, 0.75), K(120, -0.5, 0.5, 8.6, -12, 0.72)],
};
const cr = (p0: number, p1: number, p2: number, p3: number, u: number) =>
  0.5 * (2 * p1 + (-p0 + p2) * u + (2 * p0 - 5 * p1 + 4 * p2 - p3) * u * u + (-p0 + 3 * p1 - 3 * p2 + p3) * u * u * u);
export const camAt = (t: number) => {
  const ks = CAM[shotAt(t)];
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[i + 1], k0 = ks[Math.max(0, i - 1)], k3 = ks[Math.min(ks.length - 1, i + 2)];
  const kk = clamp((t - a.t) / (b.t - a.t));
  const u = 0.35 * kk + 0.65 * smooth(kk);
  const f = (g: (k: Key) => number) => cr(g(k0), g(a), g(b), g(k3), u);
  const tx = f((k) => k.tx), tz = f((k) => k.tz), d = f((k) => k.d), az = f((k) => k.az) * D2R, ty = f((k) => k.ty), h = f((k) => k.h);
  const tg: V3 = [tx, ty, tz];
  const p: V3 = [tx + d * Math.sin(az), h, tz + d * Math.cos(az)];
  return { p, tg, d: Math.hypot(d, h - ty), az };
};
const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const { p, tg } = camAt(t);
    cam.position.set(...p);
    cam.fov = 32;
    cam.near = 0.05;
    cam.far = 60;
    cam.updateProjectionMatrix();
    cam.lookAt(...tg);
  });
  return null;
};

// ---------------------------------------------------------------- per-shot light + void colour
type Lit = { bg: string; amb: string; col: string; pow: number; off: V3; rimCol: string; rimPow: number; rimOff: V3 };
const WARM: Lit = { bg: "#141017", amb: "#F5E8D3", col: "#FFE2B8", pow: 95, off: [1.5, 4.4, 3.1], rimCol: "#FFD9A0", rimPow: 30, rimOff: [-0.9, 1.4, -1.2] };
const LIT: Record<ShotId, Lit> = {
  hook: WARM,
  tv: { ...WARM, bg: "#17110E", col: "#FFD7A6", rimCol: "#9CC4FF", rimPow: 34 },
  map: { ...WARM, bg: "#0E1416", col: "#FFE6C4", rimCol: "#FFC97A" },
  house: { ...WARM, bg: "#10151C", col: "#FFE9CC", pow: 100 },
  dusk: { bg: "#120E1C", amb: "#8C7AB8", col: "#FFAE6A", pow: 80, off: [-2.4, 2.6, 2.2], rimCol: "#8C9CFF", rimPow: 34, rimOff: [0.9, 1.0, -1.0] },
  touch: { ...WARM, col: "#FFDDB0" },
  beach: { ...WARM, bg: "#121519", col: "#FFF0D6", pow: 100 },
  history: { ...WARM, bg: "#0C120E", col: "#FFE0B0", pow: 105, off: [0.9, 4.6, 2.6] },
  elastico: { ...WARM, col: "#FFE6C0", off: [1.2, 4.6, 2.8] },
  africa: { ...WARM, bg: "#170F0A", col: "#FFD8A0" },
  stadium: { bg: "#070A12", amb: "#AFC3E8", col: "#F2F6FF", pow: 110, off: [-1.4, 4.8, 2.6], rimCol: "#FFC97A", rimPow: 36, rimOff: [0.9, 1.4, -1.2] },
  payoff: { ...WARM, col: "#FFD69A", pow: 100, rimCol: C.gold, rimPow: 40 },
};
const Lights: React.FC<{ t: number; id: ShotId }> = ({ t, id }) => {
  const L = LIT[id];
  const tgt = useMemo(() => new THREE.Object3D(), []);
  const { tg } = camAt(t);
  const aim: V3 = [tg[0], 0.45, tg[2]];
  return (
    <>
      <ambientLight intensity={0.2} color={L.amb} />
      <hemisphereLight args={[L.amb, "#2A1C12", 0.35]} />
      <primitive object={tgt} position={aim} />
      <spotLight position={[aim[0] + L.off[0], L.off[1], aim[2] + L.off[2]]} target={tgt} angle={0.3} penumbra={0.55} color={L.col} intensity={L.pow} decay={1.3} distance={18} castShadow shadow-mapSize-width={2048} shadow-mapSize-height={2048} shadow-bias={-0.0004} shadow-normalBias={0.02} />
      <pointLight position={[aim[0] + L.rimOff[0], L.rimOff[1], aim[2] + L.rimOff[2]]} color={L.rimCol} intensity={L.rimPow} distance={3.6} decay={2} />
    </>
  );
};
const Atmos: React.FC<{ bg: string }> = ({ bg }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    scene.background = new THREE.Color(bg);
    scene.fog = new THREE.FogExp2(bg, 0.028);
  }, [scene, bg]);
  return null;
};

// ---------------------------------------------------------------- canvas textures
let fontsLoaded = false;
const useFontsOk = () => {
  const [ok, setOk] = useState(fontsLoaded);
  const advance = useThree((s) => s.advance);
  const hold = useRef<number | null>(null);
  useLayoutEffect(() => {
    if (ok) return;
    hold.current = delayRender("ep61 canvas fonts");
    chronicleFontsReady().then(() => { fontsLoaded = true; setOk(true); });
    return () => { if (hold.current !== null) continueRender(hold.current); hold.current = null; };
  }, [ok]);
  useEffect(() => {
    if (!ok) return;
    advance(performance.now()); // det-ok: redraw timestamp only
    const h = hold.current;
    hold.current = null;
    if (h !== null) requestAnimationFrame(() => continueRender(h));
  }, [ok, advance]);
  return ok;
};
const rng = (seed: number) => () => { seed = (seed * 1664525 + 1013904223) % 4294967296; return seed / 4294967296; };
const noise = (g: CanvasRenderingContext2D, w: number, h: number, seed: number, alpha = 0.06) => {
  const r = rng(seed);
  for (let i = 0; i < (w * h) / 40; i++) {
    g.fillStyle = r() > 0.5 ? `rgba(255,255,255,${alpha})` : `rgba(0,0,0,${alpha})`;
    g.fillRect(r() * w, r() * h, 1 + r() * 2.5, 1 + r() * 2.5);
  }
};
const makeTex = (w: number, h: number, draw: (g: CanvasRenderingContext2D) => void, rep: [number, number] = [1, 1]) => {
  const cv = document.createElement("canvas");
  cv.width = w;
  cv.height = h;
  draw(cv.getContext("2d")!);
  const tx = new THREE.CanvasTexture(cv);
  tx.colorSpace = THREE.SRGBColorSpace;
  tx.anisotropy = 8;
  tx.wrapS = tx.wrapT = THREE.RepeatWrapping;
  tx.repeat.set(rep[0], rep[1]);
  return tx;
};
const lazy = <X,>(make: () => X) => { let v: X | null = null; return () => (v ??= make()); };
const grain = (g: CanvasRenderingContext2D, w: number, h: number, seed: number, base: string, dark: string, light: string, lines = 70) => {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  const r = rng(seed);
  for (let i = 0; i < lines; i++) {
    const y0 = r() * h;
    g.strokeStyle = r() > 0.5 ? dark : light;
    g.lineWidth = 1 + r() * 3;
    g.beginPath();
    for (let x = 0; x <= w; x += 16) {
      const y = y0 + Math.sin(x * 0.01 + i) * 6 + Math.sin(x * 0.033 + i * 2) * 3;
      if (x) g.lineTo(x, y); else g.moveTo(x, y);
    }
    g.stroke();
  }
  noise(g, w, h, seed + 1, 0.05);
};
const felt = (g: CanvasRenderingContext2D, w: number, h: number, seed: number, base: string) => {
  g.fillStyle = base;
  g.fillRect(0, 0, w, h);
  noise(g, w, h, seed, 0.07);
  const r = rng(seed + 9);
  g.globalAlpha = 0.08;
  for (let i = 0; i < 900; i++) {
    g.strokeStyle = r() > 0.5 ? "#FFFFFF" : "#000000";
    const x = r() * w, y = r() * h, a = r() * Math.PI;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x + Math.cos(a) * 9, y + Math.sin(a) * 9);
    g.stroke();
  }
  g.globalAlpha = 1;
};

// ---------------------------------------------------------------- materials (lazy, module level)
const M = lazy(() => {
  const walnut = makeTex(512, 512, (g) => grain(g, 512, 512, 3, "#5A3820", "rgba(28,14,6,0.4)", "rgba(150,96,54,0.25)"), [2, 1]);
  const table = makeTex(512, 512, (g) => grain(g, 512, 512, 5, "#3E2716", "rgba(18,9,4,0.45)", "rgba(120,78,44,0.2)", 90), [5, 4]);
  const lawn = makeTex(1024, 1024, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#5B9444" : "#669F4C"; g.fillRect(0, i * 128, 1024, 128); }
    felt(g, 0, 0, 1, "#000"); noise(g, 1024, 1024, 11, 0.08);
  });
  const parquet = makeTex(1024, 1024, (g) => {
    const r = rng(21);
    for (let y = 0; y < 1024; y += 64) for (let x = (y / 64) % 2 ? -90 : 0; x < 1024; x += 180) {
      const v = 0.8 + r() * 0.35;
      g.fillStyle = `rgb(${Math.round(176 * v)},${Math.round(118 * v)},${Math.round(70 * v)})`;
      g.fillRect(x + 2, y + 2, 176, 60);
    }
    noise(g, 1024, 1024, 22, 0.06);
  });
  const sand = makeTex(1024, 1024, (g) => {
    g.fillStyle = "#E3CC98"; g.fillRect(0, 0, 1024, 1024); noise(g, 1024, 1024, 31, 0.1);
    g.strokeStyle = "rgba(150,110,60,0.18)"; g.lineWidth = 3;
    for (let i = 0; i < 26; i++) { g.beginPath(); for (let x = 0; x <= 1024; x += 16) { const y = i * 40 + Math.sin(x * 0.02 + i) * 7; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
  });
  const feltG = makeTex(1024, 1024, (g) => felt(g, 1024, 1024, 41, "#3E7A45"));
  const feltNight = makeTex(1024, 1024, (g) => {
    for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#245C2E" : "#2B6835"; g.fillRect(0, i * 128, 1024, 128); }
    noise(g, 1024, 1024, 51, 0.07);
  });
  const feltBlue = makeTex(1024, 1024, (g) => {
    felt(g, 1024, 1024, 61, "#1D4A6A");
    g.strokeStyle = "rgba(220,235,255,0.14)"; g.lineWidth = 2;
    for (let i = 1; i < 8; i++) { g.beginPath(); g.moveTo(0, i * 128); g.lineTo(1024, i * 128); g.moveTo(i * 128, 0); g.lineTo(i * 128, 1024); g.stroke(); }
  });
  const walnutDark = makeTex(512, 512, (g) => grain(g, 512, 512, 71, "#3A2414", "rgba(12,6,2,0.45)", "rgba(110,70,40,0.25)"), [2, 2]);
  const std = (map: THREE.Texture, rough = 0.85, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => new THREE.MeshStandardMaterial({ map, roughness: rough, ...extra });
  // Flocked felt / static grass: velvet sheen plus a fine fibre bump (plinth planes carry UVs).
  const flock = (map: THREE.Texture, sheen: string, seed: number) => new THREE.MeshPhysicalMaterial({ map, roughness: 0.93, sheen: 1, sheenRoughness: 0.45, sheenColor: new THREE.Color(sheen), bumpMap: surfaceGrain(seed, 256, 0.45, 18), bumpScale: 0.6 });
  return {
    walnut: new THREE.MeshPhysicalMaterial({ map: walnut, roughness: 0.48, clearcoat: 0.35, clearcoatRoughness: 0.35 }),
    walnutDark: new THREE.MeshPhysicalMaterial({ map: walnutDark, roughness: 0.5, clearcoat: 0.4, clearcoatRoughness: 0.3 }),
    table: std(table, 0.6),
    lawn: flock(lawn, "#D8F2B8", 3),
    parquet: new THREE.MeshPhysicalMaterial({ map: parquet, roughness: 0.45, clearcoat: 0.3 }),
    sand: std(sand, 0.97, { bumpMap: surfaceGrain(31, 256, 0.5, 14), bumpScale: 0.8 }),
    felt: flock(feltG, "#C8EFC8", 5),
    feltNight: flock(feltNight, "#9FD8A8", 7),
    feltBlue: flock(feltBlue, "#BBD8F2", 9),
  };
});
const TILE = new THREE.MeshPhysicalMaterial({ color: "#EDEBE4", roughness: 0.35, clearcoat: 0.6 });
const GOLD = new THREE.MeshPhysicalMaterial({ color: C.gold, metalness: 0.9, roughness: 0.22, clearcoat: 0.6 });
const BRASS = new THREE.MeshPhysicalMaterial({ color: "#C8A15A", metalness: 0.85, roughness: 0.3 });
const CORAL = new THREE.MeshPhysicalMaterial({ color: C.home, ...POLISH.brickABS });
const LANE = new THREE.MeshPhysicalMaterial({ color: C.lane, ...POLISH.brickABS });
const PAINT_GREEN = new THREE.MeshPhysicalMaterial({ color: "#5FAE4E", roughness: 0.6, clearcoat: 0.25 });
const PAINT_TAN = new THREE.MeshPhysicalMaterial({ color: "#D9A866", roughness: 0.6, clearcoat: 0.25 });
const PAINT_NIG = new THREE.MeshPhysicalMaterial({ color: "#2E9A52", roughness: 0.5, clearcoat: 0.3, emissive: "#2E9A52", emissiveIntensity: 0 });
const POOL = new THREE.MeshPhysicalMaterial({ color: "#4FB3D6", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.5 });
const POOL_DUSK = new THREE.MeshPhysicalMaterial({ color: "#2D4572", roughness: 0.12, clearcoat: 1, clearcoatRoughness: 0.05, envMapIntensity: 0.35 });
const RING = new THREE.MeshBasicMaterial({ color: C.gold, transparent: true, opacity: 0.9, depthWrite: false });
const SCREEN_BALL = new THREE.MeshBasicMaterial({ color: "#FFFFFF" });
const DARK = new THREE.MeshStandardMaterial({ color: "#2A1D14", roughness: 0.9 });
const HAT = new THREE.MeshPhysicalMaterial({ color: "#3B2A1C", ...POLISH.fabric });
const keepTint = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 0.9; };
const duskTint = (m: THREE.MeshStandardMaterial) => { m.color.multiplyScalar(0.7); m.envMapIntensity = 0.5; };
const glossTint = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 1.4; m.roughness = Math.min(m.roughness, 0.25); };
// Catalog GLBs carry no UVs, so wood grain and seat variation are shaded from world position.
const GLSL_NOISE = `varying vec3 vWP;
float h31(vec3 p) { p = fract(p * 0.1031); p += dot(p, p.zyx + 31.32); return fract((p.x + p.y) * p.z); }
float vn(vec3 p) { vec3 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(h31(i), h31(i + vec3(1, 0, 0)), f.x), mix(h31(i + vec3(0, 1, 0)), h31(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(h31(i + vec3(0, 0, 1)), h31(i + vec3(1, 0, 1)), f.x), mix(h31(i + vec3(0, 1, 1)), h31(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
`;
const shade = (key: string, frag: string, base?: (m: THREE.MeshStandardMaterial) => void) => (m: THREE.MeshStandardMaterial) => {
  m.envMapIntensity = 0.9;
  base?.(m);
  m.onBeforeCompile = (sh) => {
    sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nvarying vec3 vWP;").replace("#include <project_vertex>", "#include <project_vertex>\nvWP = (modelMatrix * vec4(transformed, 1.0)).xyz;");
    sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\n" + GLSL_NOISE).replace("#include <color_fragment>", "#include <color_fragment>\n" + frag);
  };
  m.customProgramCacheKey = () => key;
};
const WOOD_FRAG = `{ float g = vn(vec3(vWP.x * 70.0, vWP.y * 5.0, vWP.z * 70.0)) * 0.65 + vn(vec3(vWP.x * 190.0, vWP.y * 12.0, vWP.z * 190.0)) * 0.35;
  float ring = 0.5 + 0.5 * sin((vWP.x + vWP.z) * 95.0 + g * 7.0);
  diffuseColor.rgb *= mix(0.7, 1.06, g) * mix(0.86, 1.0, ring) * vec3(1.0, 0.95, 0.87); }`;
const woodTint = shade("ep61-wood", WOOD_FRAG, (m) => { m.roughness = 0.62; });
const woodDuskTint = shade("ep61-wood-dusk", WOOD_FRAG, (m) => { m.roughness = 0.62; m.color.multiplyScalar(0.7); m.envMapIntensity = 0.5; });
const seatTint = shade("ep61-seats", `{ float r = h31(floor(vWP * 14.0) + 7.0);
  vec3 pal = r < 0.3 ? vec3(1.0) : r < 0.48 ? vec3(1.0, 0.78, 0.32) : r < 0.64 ? vec3(0.45, 0.62, 1.0) : r < 0.78 ? vec3(1.0, 0.5, 0.45) : vec3(0.85, 0.82, 0.76);
  diffuseColor.rgb *= pal * (0.86 + 0.22 * vn(vWP * 40.0)); }`, (m) => { m.roughness = 0.55; });

// ---------------------------------------------------------------- painted backdrops (flat, unlit, fog off)
type Paint = "sky" | "room" | "study" | "shipyard" | "dusk" | "beach" | "museum" | "training" | "savanna" | "night";
const BW = 1536, BH = 900;
const grad = (g: CanvasRenderingContext2D, stops: [number, string][], y0 = 0, y1 = BH) => {
  const gr = g.createLinearGradient(0, y0, 0, y1);
  stops.forEach(([o, c]) => gr.addColorStop(o, c));
  g.fillStyle = gr;
  g.fillRect(0, y0, BW, y1 - y0);
};
const blob = (g: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, c: string) => { g.fillStyle = c; g.beginPath(); g.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); g.fill(); };
const houses = (g: CanvasRenderingContext2D, y: number, seed: number, cols: string[], roof: string) => {
  const r = rng(seed);
  for (let x = -20; x < BW; x += 110 + r() * 60) {
    const w = 80 + r() * 50, h = 60 + r() * 50;
    g.fillStyle = cols[Math.floor(r() * cols.length)];
    g.fillRect(x, y - h, w, h);
    g.fillStyle = roof;
    g.beginPath(); g.moveTo(x - 8, y - h); g.lineTo(x + w / 2, y - h - 36); g.lineTo(x + w + 8, y - h); g.fill();
    g.fillStyle = "rgba(255,240,200,0.5)";
    g.fillRect(x + w * 0.3, y - h * 0.6, 14, 16);
  }
};
const trees = (g: CanvasRenderingContext2D, y: number, seed: number, c: string, n = 14) => {
  const r = rng(seed);
  for (let i = 0; i < n; i++) { const x = r() * BW, s = 30 + r() * 40; blob(g, x, y - s, s, s * 1.1, c); }
};
const paint = (g: CanvasRenderingContext2D, kind: Paint) => {
  switch (kind) {
    case "sky":
    case "shipyard": {
      grad(g, [[0, "#86B8E0"], [0.6, "#CFE2EC"], [0.78, "#F2E2C0"]]);
      blob(g, 1240, 170, 90, 90, "rgba(255,244,214,0.75)");
      [[260, 160], [620, 110], [980, 200], [1350, 120]].forEach(([x, y]) => { blob(g, x, y, 110, 34, "rgba(255,255,255,0.85)"); blob(g, x + 60, y - 18, 70, 30, "rgba(255,255,255,0.9)"); });
      if (kind === "shipyard") {
        g.fillStyle = "#4E86A8"; g.fillRect(0, 600, BW, 70);
        g.strokeStyle = "#3C4A58"; g.lineWidth = 10;
        [[1000, 360], [1180, 320], [1340, 380]].forEach(([x, y]) => { g.beginPath(); g.moveTo(x, 610); g.lineTo(x, y); g.lineTo(x + 170, y); g.moveTo(x, y + 40); g.lineTo(x + 120, y); g.stroke(); });
        g.fillStyle = "#6A4A3A"; g.fillRect(1050, 570, 240, 40);
      }
      g.fillStyle = "#7FA866"; g.beginPath(); g.moveTo(0, 640); for (let x = 0; x <= BW; x += 32) g.lineTo(x, 610 + Math.sin(x * 0.006) * 30); g.lineTo(BW, BH); g.lineTo(0, BH); g.fill();
      houses(g, 720, kind === "sky" ? 3 : 4, ["#E8C9A0", "#D98F6A", "#F0E3C8", "#C9D6C0"], "#A4523A");
      trees(g, 760, 5, "#5C8C46");
      grad(g, [[0, "#5D8C45"], [1, "#3F6A30"]], 760, BH);
      break;
    }
    case "room": {
      grad(g, [[0, "#C98E5E"], [1, "#A9703F"]]);
      for (let x = 0; x < BW; x += 64) { g.fillStyle = "rgba(255,230,190,0.08)"; g.fillRect(x, 0, 30, BH); }
      g.fillStyle = "#5A3820"; g.fillRect(140, 150, 420, 330);
      grad(g, [[0, "#9CCBEA"], [1, "#E8F2F0"]], 170, 460); g.fillStyle = "#C98E5E"; g.fillRect(0, 0, 0, 0);
      g.fillStyle = "#5A3820"; g.fillRect(140, 150, 420, 22); g.fillRect(140, 458, 420, 22); g.fillRect(140, 150, 22, 330); g.fillRect(538, 150, 22, 330); g.fillRect(340, 150, 18, 330);
      g.fillStyle = "#C98E5E"; g.fillRect(0, 170, 140, 290); g.fillRect(560, 170, 980, 290);
      for (let x = 560; x < BW; x += 64) { g.fillStyle = "rgba(255,230,190,0.08)"; g.fillRect(x, 170, 30, 290); }
      g.fillStyle = "#4A2E1A"; g.fillRect(1060, 210, 300, 210); grad(g, [[0, "#E7B76E"], [1, "#7FA866"]], 230, 400); g.fillStyle = "#C98E5E"; g.fillRect(0, 230, 1080, 170); g.fillRect(1340, 230, 196, 170);
      for (let x = 0; x < 1080; x += 64) { g.fillStyle = "rgba(255,230,190,0.08)"; g.fillRect(x, 230, 30, 170); }
      g.fillStyle = "#3A2414"; g.fillRect(0, 820, BW, 80);
      break;
    }
    case "study": {
      grad(g, [[0, "#1C3438"], [1, "#2A4A4C"]]);
      const r = rng(81);
      for (const x0 of [0, 1180]) for (let row = 0; row < 5; row++) {
        g.fillStyle = "#3A2414"; g.fillRect(x0, 120 + row * 150, 356, 14);
        for (let x = x0 + 10; x < x0 + 340; x += 22 + r() * 10) { g.fillStyle = ["#A4523A", "#C8A15A", "#4E7A9A", "#6A8A5A", "#E8D6B0"][Math.floor(r() * 5)]; const h = 80 + r() * 50; g.fillRect(x, 120 + row * 150 - h, 18, h); }
      }
      blob(g, 768, 160, 260, 120, "rgba(255,214,150,0.12)");
      break;
    }
    case "dusk": {
      grad(g, [[0, "#241D3E"], [0.42, "#6E4472"], [0.66, "#E9874C"], [0.72, "#F6B266"], [0.8, "#3A2A40"]]);
      blob(g, 330, 640, 110, 110, "rgba(255,190,110,0.9)");
      const r = rng(91);
      for (let i = 0; i < 60; i++) { g.fillStyle = `rgba(255,255,240,${0.3 + r() * 0.5})`; g.fillRect(r() * BW, r() * 300, 2, 2); }
      houses(g, 720, 9, ["#2C223A", "#251E33", "#2F2440"], "#1E1828");
      grad(g, [[0, "#2A2036"], [1, "#16121F"]], 720, BH);
      break;
    }
    case "beach": {
      grad(g, [[0, "#7CC6EC"], [0.6, "#DDF1F7"]]);
      blob(g, 1250, 160, 80, 80, "rgba(255,248,220,0.85)");
      [[300, 170], [800, 120]].forEach(([x, y]) => blob(g, x, y, 120, 30, "rgba(255,255,255,0.85)"));
      grad(g, [[0, "#2C86B8"], [1, "#5FC0DC"]], 540, 720);
      g.strokeStyle = "rgba(255,255,255,0.5)"; g.lineWidth = 4;
      for (let i = 0; i < 6; i++) { g.beginPath(); for (let x = 0; x <= BW; x += 20) { const y = 570 + i * 26 + Math.sin(x * 0.02 + i) * 4; if (x) g.lineTo(x, y); else g.moveTo(x, y); } g.stroke(); }
      grad(g, [[0, "#EAD6A2"], [1, "#D7BE84"]], 720, BH);
      break;
    }
    case "museum": {
      grad(g, [[0, "#173326"], [1, "#22442F"]]);
      grain(g, 0, 0, 1, "#000", "#000", "#000", 0);
      g.save(); g.translate(0, 600); grain(g, BW, 300, 7, "#4A2E1A", "rgba(20,10,4,0.4)", "rgba(130,84,48,0.25)", 40); g.restore();
      g.fillStyle = "#C8A15A"; g.fillRect(0, 596, BW, 10);
      [[230, "#E8D6B0", "#2F6FD0"], [768, "#F4C430", "#2E9A52"], [1306, "#F2F0E6", "#A4523A"]].forEach(([x, a, b]) => {
        const cx = x as number;
        blob(g, cx, 480, 200, 150, "rgba(255,220,160,0.10)");
        g.fillStyle = "#C8A15A"; g.fillRect(cx - 120, 392, 240, 176);
        g.fillStyle = a as string; g.fillRect(cx - 106, 406, 212, 148);
        g.fillStyle = b as string; g.fillRect(cx - 106, 462, 212, 34);
      });
      break;
    }
    case "training": {
      grad(g, [[0, "#E2A866"], [0.55, "#F6DEB2"], [0.75, "#F3D7A4"]]);
      blob(g, 1150, 520, 120, 120, "rgba(255,236,190,0.85)");
      trees(g, 690, 13, "#7A6A3C", 18);
      g.strokeStyle = "#8A6A40"; g.lineWidth = 6;
      for (let x = 0; x < BW; x += 70) { g.beginPath(); g.moveTo(x, 700); g.lineTo(x, 610); g.stroke(); }
      g.beginPath(); g.moveTo(0, 630); g.lineTo(BW, 630); g.moveTo(0, 670); g.lineTo(BW, 670); g.stroke();
      grad(g, [[0, "#6E8E44"], [1, "#4C6A30"]], 700, BH);
      break;
    }
    case "savanna": {
      grad(g, [[0, "#C86A34"], [0.5, "#EDA25A"], [0.74, "#F7D79A"]]);
      blob(g, 1120, 560, 150, 150, "rgba(255,226,160,0.8)");
      g.fillStyle = "#4A2E1C";
      [[260, 640], [1300, 660], [760, 690]].forEach(([x, y]) => {
        g.fillRect(x - 6, y - 110, 12, 110);
        blob(g, x, y - 120, 110, 26, "#4A2E1C");
      });
      grad(g, [[0, "#B7864A"], [1, "#8A5E30"]], 700, BH);
      break;
    }
    case "night": {
      grad(g, [[0, "#050812"], [0.5, "#12203C"], [0.62, "#1C2E52"]]);
      blob(g, 150, 120, 220, 160, "rgba(220,235,255,0.22)");
      blob(g, 1390, 120, 220, 160, "rgba(220,235,255,0.22)");
      const r = rng(101);
      for (let row = 0; row < 9; row++) for (let x = 0; x < BW; x += 12) {
        g.fillStyle = ["#F2F0E6", "#E8E2D0", "#C9C3B4", "#FFFFFF", "#D6D0C0"][Math.floor(r() * 5)];
        g.globalAlpha = 0.35 + r() * 0.35;
        g.fillRect(x + r() * 4, 470 + row * 30 + r() * 6, 6, 8);
      }
      g.globalAlpha = 1;
      grad(g, [[0, "#141C2A"], [1, "#0A0F18"]], 750, BH);
      break;
    }
  }
  const rg = g.createRadialGradient(BW / 2, BH * 0.55, BH * 0.3, BW / 2, BH * 0.55, BW * 0.62);
  rg.addColorStop(0, "rgba(20,10,10,0)");
  rg.addColorStop(1, "rgba(20,10,10,0.42)");
  g.fillStyle = rg;
  g.fillRect(0, 0, BW, BH);
  noise(g, BW, BH, 7, 0.035);
};
const backdropCache = new Map<Paint, THREE.MeshBasicMaterial>();
const backdropMat = (k: Paint) => {
  let m = backdropCache.get(k);
  if (!m) { m = new THREE.MeshBasicMaterial({ map: makeTex(BW, BH, (g) => paint(g, k)), fog: false, toneMapped: true }); backdropCache.set(k, m); }
  return m;
};
const Backdrop: React.FC<{ kind: Paint }> = ({ kind }) => (
  <mesh position={[0, 1.95, -2.1]} material={backdropMat(kind)}>
    <planeGeometry args={[7.6, 4.45]} />
  </mesh>
);

// ---------------------------------------------------------------- diorama base (walnut plinth on a walnut table)
type Top = "lawn" | "parquet" | "sand" | "felt" | "feltNight" | "feltBlue" | "walnutDark";
const Plinth: React.FC<{ top: Top; split?: Top }> = ({ top, split }) => {
  const m = M();
  return (
    <group>
      <mesh position={[0, -0.25, 0.5]} rotation={[-Math.PI / 2, 0, 0]} material={m.table} receiveShadow>
        <planeGeometry args={[11, 9]} />
      </mesh>
      <mesh position={[0, -0.125, -0.1]} material={m.walnut} castShadow receiveShadow>
        <RoundedBoxGeo args={[3.6, 0.25, 3.0]} radius={0.04} />
      </mesh>
      {split ? (
        <>
          <mesh position={[-0.9, 0.003, -0.1]} rotation={[-Math.PI / 2, 0, 0]} material={m[top]} receiveShadow><planeGeometry args={[1.74, 2.88]} /></mesh>
          <mesh position={[0.9, 0.003, -0.1]} rotation={[-Math.PI / 2, 0, 0]} material={m[split]} receiveShadow><planeGeometry args={[1.74, 2.88]} /></mesh>
        </>
      ) : (
        <mesh position={[0, 0.003, -0.1]} rotation={[-Math.PI / 2, 0, 0]} material={m[top]} receiveShadow><planeGeometry args={[3.48, 2.88]} /></mesh>
      )}
      <mesh position={[0, 0.006, 1.4]} material={BRASS}><boxGeometry args={[3.5, 0.012, 0.012]} /></mesh>
    </group>
  );
};

/** Blurred lower-third toy props, fixed in world space from the shot's first camera key. */
type Fg = { id: string; side: -1 | 1; size: number; fwd?: number; lat?: number; fit?: "h" | "w"; rot?: number };
const FG: Record<ShotId, Fg[]> = {
  hook: [{ id: "grass-tuft", side: -1, size: 0.42 }, { id: "traffic-cone", side: 1, size: 0.5 }, { id: "match-ball", side: 1, size: 0.17, lat: 0.5, fwd: 5.9 }],
  tv: [{ id: "lounge-armchair", side: -1, size: 0.42, rot: 0.6, fwd: 6.9, lat: 0.62 }, { id: "kit-bag", side: 1, size: 0.6, fit: "w", rot: -0.4 }],
  map: [{ id: "wooden-crate", side: -1, size: 0.62, fit: "w", rot: 0.3 }, { id: "traffic-cone", side: 1, size: 0.45 }],
  house: [{ id: "bush", side: -1, size: 0.5 }, { id: "grass-tuft", side: 1, size: 0.4 }],
  dusk: [{ id: "bush", side: -1, size: 0.5 }, { id: "tree-stump", side: 1, size: 0.36 }],
  touch: [{ id: "traffic-cone", side: -1, size: 0.48 }, { id: "match-ball", side: 1, size: 0.2 }, { id: "grass-tuft", side: 1, size: 0.34, lat: 0.95, fwd: 6.4 }],
  beach: [{ id: "beach-ball", side: -1, size: 0.34 }, { id: "beach-grass-tuft", side: 1, size: 0.48 }],
  history: [{ id: "kit-bag", side: -1, size: 0.6, fit: "w", rot: 0.5 }, { id: "match-ball", side: 1, size: 0.2 }],
  elastico: [{ id: "traffic-cone", side: -1, size: 0.46 }, { id: "match-ball", side: 1, size: 0.19 }],
  africa: [{ id: "wooden-crate", side: -1, size: 0.6, fit: "w", rot: -0.3 }, { id: "grass-tuft", side: 1, size: 0.4 }],
  stadium: [{ id: "corner-flag", side: -1, size: 0.62 }, { id: "ball-bin", side: 1, size: 0.5 }],
  payoff: [{ id: "grass-tuft", side: -1, size: 0.42 }, { id: "traffic-cone", side: 1, size: 0.5 }],
};
const Foreground: React.FC<{ id: ShotId }> = ({ id }) => {
  const c = camAt(CUTS[id][0] + 0.01);
  const fx = -Math.sin(c.az), fz = -Math.cos(c.az), rx = Math.cos(c.az), rz = -Math.sin(c.az);
  return (
    <>
      {FG[id].map((p, i) => {
        const f = p.fwd ?? 6.2, l = (p.lat ?? 0.78) * p.side;
        return <Model key={i} id={p.id} size={p.size} fit={p.fit} position={[c.p[0] + fx * f + rx * l, -0.25, c.p[2] + fz * f + rz * l]} rotation={[0, p.rot ?? 0, 0]} tint={keepTint} />;
      })}
    </>
  );
};

// ---------------------------------------------------------------- figures
const mv = (a: V3, b: V3, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k), lerp(a[2], b[2], k)];
const mixPose = (a: Pose, b: Pose, k: number): Pose => ({
  body: mv(a.body, b.body, k), lift: lerp(a.lift, b.lift, k), spine: mv(a.spine, b.spine, k), head: mv(a.head, b.head, k),
  ls: mv(a.ls, b.ls, k), le: lerp(a.le, b.le, k), rs: mv(a.rs, b.rs, k), re: lerp(a.re, b.re, k),
  lh: mv(a.lh, b.lh, k), lk: lerp(a.lk, b.lk, k), rh: mv(a.rh, b.rh, k), rk: lerp(a.rk, b.rk, k),
});
/** Pose change on a beat: mixPose(a, b, ease(seg(t, beat - 0.15, beat + 0.25))), chained. */
const chain = (t: number, p0: Pose, steps: [number, Pose][]) => steps.reduce((acc, [b, p]) => mixPose(acc, p, ease(seg(t, b - 0.15, b + 0.25))), p0);
const ed = (p: Pose, e: Partial<Pose>): Pose => ({ ...p, ...e });
const st = (t: number, seed = 1) => poseAt("stand", t * 60, seed);
const PZ = {
  wind: (t: number) => ed(st(t), { rh: [0.7, 0, -0.03], rk: 1.1, ls: [0, 0, 0.5], rs: [0, 0, -0.5], spine: [0.1, 0, 0] }),
  strike: (t: number) => ed(st(t), { rh: [-1.15, 0, -0.03], rk: 0.1, ls: [0, 0, 0.65], rs: [0, 0, -0.65], spine: [-0.12, 0, 0] }),
  trap: (t: number) => ed(st(t), { rh: [-0.75, 0, -0.03], rk: 0.95, ls: [0, 0, 0.45], rs: [0, 0, -0.45] }),
  juggle: (t: number) => { const j = Math.pow(1 - Math.abs(Math.sin(t * Math.PI * 1.6)), 3); return ed(st(t), { rh: [-0.5 * j, 0, -0.03], rk: 0.7 * j, ls: [0, 0, 0.35], rs: [0, 0, -0.35] }); },
  sad: (t: number) => ed(st(t), { head: [0.6, 0, 0], spine: [0.32, 0, 0], ls: [0.12, 0, 0.06], rs: [0.12, 0, -0.06], le: -0.05, re: -0.05 }),
  clap: (t: number, seed = 1) => { const c = 0.5 + 0.5 * Math.sin(t * Math.PI * 2 * 2.4 + seed); return ed(st(t, seed), { ls: [-1.3, 0, 0.02 + 0.28 * c], le: -0.7, rs: [-1.3, 0, -0.02 - 0.28 * c], re: -0.7 }); },
  point: (t: number) => ed(st(t), { rs: [-1.45, 0, -0.35], re: -0.05, head: [0, -0.3, 0] }),
  nod: (t: number) => ed(st(t), { head: [0.18 * Math.max(0, Math.sin(t * 7)), 0, 0], ls: [0, 0, 0.2], rs: [0, 0, -0.2] }),
  ready: (t: number) => ed(st(t), { lk: 0.35, rk: 0.35, lh: [-0.25, 0, 0.12], rh: [-0.25, 0, -0.12], spine: [0.25, 0, 0], ls: [0, 0, 0.45], rs: [0, 0, -0.45] }),
};
const LK = {
  hero: { skin: "#91603f", hair: "#1b1411", top: "#F2F0E6", bottom: "#2C4A8A", outfit: "casual", hairStyle: 1, build: 1, height: 1 } as Partial<Look>,
  heroKit: { skin: "#91603f", hair: "#1b1411", top: "#F4C430", bottom: "#2C5FB0", outfit: "casual", hairStyle: 1, build: 1, height: 1 } as Partial<Look>,
  kid: { skin: "#91603f", hair: "#1b1411", top: "#F4C430", bottom: "#2C5FB0", outfit: "casual", hairStyle: 0, build: 0.95, height: 0.66 } as Partial<Look>,
  kid13: { skin: "#91603f", hair: "#1b1411", top: "#F4C430", bottom: "#2C5FB0", outfit: "casual", hairStyle: 0, build: 0.97, height: 0.8 } as Partial<Look>,
  dad: { skin: "#7a5034", hair: "#1b1411", top: "#3A5A78", bottom: "#2B3440", outfit: "casual", hairStyle: 0, build: 1.08, height: 1.02 } as Partial<Look>,
  bro: { skin: "#91603f", hair: "#1b1411", top: "#2F6FD0", bottom: "#F2F2F2", outfit: "casual", hairStyle: 0, build: 1, height: 0.88 } as Partial<Look>,
  sil: { skin: "#6a4a36", hair: "#1b1411", top: "#4A5560", bottom: "#30353D", outfit: "casual", hairStyle: 0, build: 1.08, height: 1.02 } as Partial<Look>,
  def: { skin: "#d09a6c", hair: "#432a1b", top: "#F4F4F0", bottom: "#F4F4F0", outfit: "casual", hairStyle: 0, build: 1.05, height: 1 } as Partial<Look>,
  rivelino: { skin: "#b47a52", hair: "#1b1411", top: "#F4C430", bottom: "#2C5FB0", outfit: "casual", hairStyle: 0, build: 1.02, height: 1 } as Partial<Look>,
  echigo: { skin: "#e6b28c", hair: "#1b1411", top: "#E8E2D0", bottom: "#2B3440", outfit: "casual", hairStyle: 0, build: 1, height: 1 } as Partial<Look>,
};
const KIDS: Partial<Look>[] = ["#D9534F", "#4E7A9A", "#F2F0E6", "#6A8A5A", "#E89A4C", "#9A6AB0"].map((top, i) => ({
  skin: ["#d09a6c", "#91603f", "#b47a52", "#6e4730", "#e6b28c", "#91603f"][i], hair: "#2a1c14", top, bottom: ["#2B3440", "#F2F2F2", "#2C4A8A"][i % 3],
  outfit: "casual", hairStyle: (i % 3 === 1 ? 1 : 0) as 0 | 1, build: 0.95, height: 0.62 + (i % 3) * 0.04,
}));
const FANS: Partial<Look>[] = Array.from({ length: 14 }, (_, i) => ({
  skin: ["#f3cfb3", "#e6b28c", "#d09a6c", "#b47a52"][i % 4], hair: ["#1b1411", "#432a1b", "#6e4426"][i % 3], top: ["#F4F4F0", "#EDE3C8", "#F4C430", "#F4F4F0", "#2F6FD0", "#E8E2D0", "#D9534F"][i % 7], bottom: ["#E8E8E2", "#2B3440", "#2C4A8A", "#6A5A48"][i % 4],
  outfit: "casual", hairStyle: (i % 4 === 2 ? 1 : 0) as 0 | 1, build: 1, height: 0.95 + (i % 3) * 0.04,
}));
/** Twill weave bump for figure cloth (grey = flat, light = raised thread). */
const WEAVE = lazy(() => makeTex(128, 128, (g) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 16; y++) for (let x = 0; x < 16; x++) {
    const over = (x + y) % 2 === 0;
    const gr = over ? g.createLinearGradient(x * 8, 0, x * 8 + 8, 0) : g.createLinearGradient(0, y * 8, 0, y * 8 + 8);
    gr.addColorStop(0, "#4A4A4A"); gr.addColorStop(0.5, "#E0E0E0"); gr.addColorStop(1, "#4A4A4A");
    g.fillStyle = gr; g.fillRect(x * 8 + 0.5, y * 8 + 0.5, 7, 7);
  }
}, [7, 7]));
/** ToyPerson materials (POLISH recipes) swapped for cached clones: weave on cloth, semi-gloss grained skin, wet eye beads. */
const UPGRADED = new WeakMap<THREE.Material, THREE.Material>();
const upgrade = (m: THREE.Material) => {
  const hit = UPGRADED.get(m);
  if (hit) return hit;
  let u: THREE.Material = m;
  if (m instanceof THREE.MeshPhysicalMaterial) {
    const c = m.clone();
    if (m.sheen > 0.5 && m.roughness > 0.8) { c.bumpMap = WEAVE(); c.bumpScale = 0.4; c.roughness = 0.82; }
    else if (m.roughness < 0.1) { c.clearcoat = 1; c.clearcoatRoughness = 0.02; c.envMapIntensity = 1.8; }
    else if (m.sheen > 0.1) { c.bumpMap = surfaceGrain(9, 256, 0.25, 4); c.bumpScale = 0.15; c.roughness = 0.42; c.clearcoat = 0.4; c.clearcoatRoughness = 0.3; }
    else { c.bumpMap = surfaceGrain(13, 256, 0.25, 4); c.bumpScale = 0.2; }
    u = c;
  }
  UPGRADED.set(m, u);
  UPGRADED.set(u, u);
  return u;
};
const Fig: React.FC<{ t: number; at: V3; look: Partial<Look>; h?: number; pose?: Pose; name?: PoseName; seed?: number; s?: number; inAt?: number; outAt?: number }> = ({ t, at, look, h = 0, pose, name = "stand", seed = 1, s = 1.05, inAt, outAt }) => {
  const ref = useRef<THREE.Group>(null);
  useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const mesh = o as THREE.Mesh;
      if (mesh.isMesh) mesh.material = Array.isArray(mesh.material) ? mesh.material.map(upgrade) : upgrade(mesh.material);
    });
  });
  const k = (inAt === undefined ? 1 : outBack(clamp((t - inAt) / 0.5))) * (outAt === undefined ? 1 : 1 - smooth((t - outAt) / 0.3));
  if (k <= 0.001) return null;
  return <group ref={ref}><ToyPerson f={t * 60} seed={seed} look={look} pose={name} poseOverride={pose} position={at} heading={h} scale={s * k} /></group>;
};
const headTo = (from: V3, to: V3) => Math.atan2(to[0] - from[0], to[2] - from[2]);
const arc = (a: V3, b: V3, hh: number, k: number): V3 => [lerp(a[0], b[0], k), lerp(a[1], b[1], k) + 4 * hh * k * (1 - k), lerp(a[2], b[2], k)];
const Ball: React.FC<{ at: V3; r?: number }> = ({ at, r = 0.1 }) => <Model id="match-ball" size={r} position={[at[0], at[1] - r / 2, at[2]]} tint={glossTint} />;
const pop = (t: number, a: number, d = 0.5) => (t < a ? 0 : outBack(clamp((t - a) / d)));

// ---------------------------------------------------------------- procedural stitched-leather boot
const BOOT_UPPER = (() => {
  const s = new THREE.Shape();
  s.moveTo(0.1, 0);
  s.lineTo(0, 0.05);
  s.splineThru([[0.02, 0.2], [0.05, 0.36], [0.12, 0.42], [0.26, 0.4], [0.34, 0.33], [0.4, 0.36], [0.46, 0.32], [0.62, 0.22], [0.82, 0.15], [0.95, 0.11], [1.0, 0.07]].map(([x, y]) => new THREE.Vector2(x, y)));
  s.lineTo(0.98, 0.03);
  s.lineTo(0.9, 0);
  s.lineTo(0.1, 0);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.06, bevelSize: 0.05, bevelSegments: 5, curveSegments: 24 });
  g.translate(0, 0, -0.11);
  g.computeVertexNormals();
  return g;
})();
const BOOT_SOLE = (() => {
  const s = new THREE.Shape();
  [[-0.06, -0.1], [1.0, -0.1], [1.08, -0.05], [1.06, 0.02], [-0.06, 0.02], [-0.09, -0.04]].forEach(([x, y], i) => (i ? s.lineTo(x, y) : s.moveTo(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.32, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
  g.translate(0, 0, -0.16);
  return g;
})();
/** Cap UVs are shape xy; with repeat (1, 2) canvas x = u * 1024, canvas y = 512 - 1024 * y. */
// Height map for the boot: pebbled grain, sunken panel seams, raised thread dashes.
const LEATHER_BUMP_DRAW = (stitches: (g: CanvasRenderingContext2D, dashed: boolean) => void) => (g: CanvasRenderingContext2D) => {
  g.fillStyle = "#808080"; g.fillRect(0, 0, 1024, 512);
  const r = rng(29);
  for (let i = 0; i < 9000; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.22)" : "rgba(0,0,0,0.2)"; g.beginPath(); g.arc(r() * 1024, r() * 512, 1.5 + r() * 2.5, 0, Math.PI * 2); g.fill(); }
  g.strokeStyle = "#202020"; g.lineWidth = 9; stitches(g, false);
  g.strokeStyle = "#FFFFFF"; g.lineWidth = 4; stitches(g, true);
};
const leatherMat = lazy(() => {
  const X = (x: number) => x * 1024, Y = (y: number) => 512 - 1024 * y;
  const stitches = (g: CanvasRenderingContext2D, dashed: boolean) => {
    g.setLineDash(dashed ? [11, 8] : []);
    g.beginPath(); g.moveTo(X(0.735), 512); g.bezierCurveTo(X(0.755), Y(0.12), X(0.85), Y(0.13), X(1.0), Y(0.105)); g.stroke();
    g.beginPath(); g.moveTo(0, Y(0.31)); g.bezierCurveTo(X(0.1), Y(0.28), X(0.18), Y(0.19), X(0.215), 512); g.stroke();
    g.beginPath(); g.moveTo(X(0.22), Y(0.13)); g.lineTo(X(0.78), Y(0.13)); g.moveTo(X(0.22), Y(0.09)); g.lineTo(X(0.78), Y(0.09)); g.stroke();
    g.beginPath(); g.moveTo(X(0.03), Y(0.03)); g.lineTo(X(0.97), Y(0.03)); g.stroke();
    g.beginPath(); g.moveTo(X(0.06), Y(0.38)); g.quadraticCurveTo(X(0.18), Y(0.43), X(0.32), Y(0.33)); g.stroke();
    g.setLineDash([]);
  };
  const bump = () => makeTex(1024, 512, LEATHER_BUMP_DRAW(stitches), [1, 2]);
  const tex = makeTex(1024, 512, (g) => {
    g.fillStyle = "#EEE4CE"; g.fillRect(0, 0, 1024, 512);
    const r = rng(17);
    for (let i = 0; i < 2600; i++) { g.fillStyle = r() > 0.5 ? "rgba(255,255,255,0.10)" : "rgba(90,60,30,0.09)"; const s = 1 + r() * 3; g.beginPath(); g.arc(r() * 1024, r() * 512, s, 0, Math.PI * 2); g.fill(); }
    // toe cap (soft cream-tan), heel counter (gold tan), mudguard piping
    g.fillStyle = "#E1CDA2";
    g.beginPath(); g.moveTo(X(0.76), 512); g.bezierCurveTo(X(0.78), Y(0.14), X(0.86), Y(0.16), X(1.0), Y(0.13)); g.lineTo(1024, 512); g.fill();
    g.fillStyle = "#C9A15A";
    g.beginPath(); g.moveTo(0, Y(0.34)); g.bezierCurveTo(X(0.12), Y(0.3), X(0.2), Y(0.2), X(0.24), 512); g.lineTo(0, 512); g.fill();
    g.fillStyle = "#C9A15A"; g.fillRect(X(0.22), Y(0.115), X(0.56), 1024 * 0.022);
    g.strokeStyle = "rgba(120,90,50,0.25)"; g.lineWidth = 2;
    for (let i = 0; i < 6; i++) { g.beginPath(); g.moveTo(X(0.5 + i * 0.03), Y(0.3 - i * 0.02)); g.quadraticCurveTo(X(0.53 + i * 0.03), Y(0.2), X(0.52 + i * 0.03), Y(0.12)); g.stroke(); }
    // stitching: dashed thread just inside every panel edge
    g.strokeStyle = "#8A6A3A"; g.lineWidth = 4; g.setLineDash([11, 8]);
    g.beginPath(); g.moveTo(X(0.735), 512); g.bezierCurveTo(X(0.755), Y(0.12), X(0.85), Y(0.13), X(1.0), Y(0.105)); g.stroke();
    g.beginPath(); g.moveTo(0, Y(0.31)); g.bezierCurveTo(X(0.1), Y(0.28), X(0.18), Y(0.19), X(0.215), 512); g.stroke();
    g.beginPath(); g.moveTo(X(0.22), Y(0.13)); g.lineTo(X(0.78), Y(0.13)); g.moveTo(X(0.22), Y(0.09)); g.lineTo(X(0.78), Y(0.09)); g.stroke();
    g.beginPath(); g.moveTo(X(0.03), Y(0.03)); g.lineTo(X(0.97), Y(0.03)); g.stroke();
    g.beginPath(); g.moveTo(X(0.06), Y(0.38)); g.quadraticCurveTo(X(0.18), Y(0.43), X(0.32), Y(0.33)); g.stroke();
    g.setLineDash([]);
  }, [1, 2]);
  return new THREE.MeshPhysicalMaterial({ map: tex, bumpMap: bump(), bumpScale: 1.6, roughness: 0.55, clearcoat: 0.3, clearcoatRoughness: 0.45, sheen: 0.35, sheenRoughness: 0.5, sheenColor: new THREE.Color("#FFF1D6") });
});
const SOLE = new THREE.MeshPhysicalMaterial({ color: "#2A2118", roughness: 0.6, clearcoat: 0.2 });
const LACE = new THREE.MeshPhysicalMaterial({ color: "#FAF7EE", ...POLISH.fabric });
const STUDS: [number, number][] = [[0.08, 0.08], [0.08, -0.08], [0.22, 0], [0.55, 0.09], [0.55, -0.09], [0.72, 0.09], [0.72, -0.09], [0.9, 0]];
const Boot: React.FC<{ glow?: number }> = ({ glow = 0 }) => {
  const lm = leatherMat();
  const slope = Math.atan(-0.625);
  return (
    <group position={[-0.5, 0.1, 0]}>
      <mesh geometry={BOOT_UPPER} material={lm} castShadow receiveShadow />
      <mesh geometry={BOOT_SOLE} material={SOLE} castShadow />
      {STUDS.map(([x, z], i) => (
        <mesh key={i} position={[x, -0.135, z]} material={GOLD} castShadow><cylinderGeometry args={[0.024, 0.03, 0.05, 12]} /></mesh>
      ))}
      {[0.48, 0.535, 0.59].map((x, i) => (
        <mesh key={i} position={[x, 0.32 - 0.625 * (x - 0.46) + 0.055, 0]} rotation={[0, 0, slope]} material={LACE} castShadow><boxGeometry args={[0.024, 0.02, 0.24]} /></mesh>
      ))}
      <mesh position={[0.19, 0.466, 0]} scale={[0.085, 1, 0.13]} material={DARK}><cylinderGeometry args={[1, 1, 0.012, 24]} /></mesh>
      {glow > 0 && <pointLight position={[0.5, 0.6, 0.5]} color={C.gold} intensity={6 * glow} distance={1.6} decay={2} />}
    </group>
  );
};
/** Boot on a walnut display stand with a brass edge. Boot length 0.8 at scale 0.72. */
const BootStand: React.FC<{ at: V3; rot?: number; glow?: number }> = ({ at, rot = -0.5, glow }) => {
  const m = M();
  return (
    <group position={at} rotation={[0, rot, 0]}>
      <mesh position={[0, 0.08, 0]} material={m.walnut} castShadow receiveShadow><RoundedBoxGeo args={[1.2, 0.16, 0.5]} radius={0.03} /></mesh>
      <mesh position={[0, 0.162, 0.252]} material={BRASS}><boxGeometry args={[1.14, 0.012, 0.01]} /></mesh>
      <group position={[0, 0.16, 0]} scale={0.95}><Boot glow={glow} /></group>
    </group>
  );
};

// ---------------------------------------------------------------- shared set pieces
const Pool: React.FC<{ at: V3; dusk?: boolean }> = ({ at, dusk }) => (
  <group position={at}>
    <mesh position={[0, 0.035, 0]} material={TILE} castShadow receiveShadow><RoundedBoxGeo args={[1.2, 0.07, 0.82]} radius={0.02} /></mesh>
    <mesh position={[0, 0.072, 0]} rotation={[-Math.PI / 2, 0, 0]} material={dusk ? POOL_DUSK : POOL}><planeGeometry args={[1.04, 0.66]} /></mesh>
  </group>
);
const Hoard: React.FC<{ at: V3; w: number; alt?: boolean }> = ({ at, w, alt }) => {
  const ok = useFontsOk();
  const mat = useMemo(() => {
    const tex = makeTex(1024, 128, (g) => {
      g.fillStyle = "#121722"; g.fillRect(0, 0, 1024, 128);
      g.fillStyle = C.gold; g.fillRect(0, 0, 1024, 6); g.fillRect(0, 122, 1024, 6);
      if (ok) { g.font = `400 84px "${F_STAMP}"`; g.textAlign = "center"; g.textBaseline = "middle"; g.fillStyle = C.gold; g.fillText(alt ? "AUDIRA · SPORT FACTS" : "AUDIRA", 512, 68); }
    });
    return new THREE.MeshStandardMaterial({ map: tex, roughness: 0.5, emissive: "#ffffff", emissiveMap: tex, emissiveIntensity: 0.35 });
  }, [ok, alt]);
  useEffect(() => () => { mat.map?.dispose(); mat.dispose(); }, [mat]);
  return <mesh position={at} material={mat} castShadow><boxGeometry args={[w, 0.13, 0.03]} /></mesh>;
};
const poly = (pts: [number, number][], cx: number, cy: number, s: number) => {
  const sh = new THREE.Shape();
  pts.forEach(([x, y], i) => (i ? sh.lineTo((x - cx) * s, (y - cy) * s) : sh.moveTo((x - cx) * s, (y - cy) * s)));
  return sh;
};
const BRAZIL: [number, number][] = [[-60, 5], [-52, 4], [-50, 2], [-48, -1], [-44, -2], [-40, -3], [-35, -5], [-35, -9], [-39, -13], [-39, -18], [-41, -22], [-45, -23.5], [-48, -26], [-49, -29], [-53, -33.7], [-57, -30], [-54, -26], [-55, -24], [-58, -20], [-58, -16], [-60, -14], [-65, -11], [-70, -11], [-74, -8], [-73, -4], [-70, -2], [-70, 1], [-67, 2], [-64, 4]];
const AFRICA: [number, number][] = [[-17, 15], [-17, 21], [-13, 27], [-10, 30], [-6, 35.8], [10, 37], [11, 33], [20, 31], [25, 31.5], [32, 31], [34, 28], [37, 22], [39, 16], [43, 12], [51, 12], [51, 10], [48, 5], [42, -1], [40, -5], [40, -10], [40, -15], [35, -22], [33, -26], [28, -33], [20, -35], [18, -32], [15, -27], [12, -18], [13, -12], [12, -6], [9, -1], [9, 4], [5, 5], [-2, 5], [-8, 4.5], [-12, 7.5], [-15, 11]];
const NIGERIA: [number, number][] = [[3, 6.4], [3, 12], [4, 13.8], [13, 13.5], [14.6, 12], [13, 7.5], [9, 4.4], [5, 4.4]];
const BR_S = 0.04, BR_C: [number, number] = [-54.5, -14.5];
const AF_S = 0.02, AF_C: [number, number] = [17, 1];
const BRAZIL_GEO = new THREE.ExtrudeGeometry(poly(BRAZIL, BR_C[0], BR_C[1], BR_S), { depth: 0.05, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
const AFRICA_GEO = new THREE.ExtrudeGeometry(poly(AFRICA, AF_C[0], AF_C[1], AF_S), { depth: 0.06, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
const NIGERIA_GEO = new THREE.ExtrudeGeometry(poly(NIGERIA, AF_C[0], AF_C[1], AF_S), { depth: 0.1, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 2 });
const ARROW_GEO = (() => {
  const g = new THREE.ExtrudeGeometry(poly([[0, -0.05], [0.3, -0.05], [0.3, -0.11], [0.46, 0], [0.3, 0.11], [0.3, 0.05], [0, 0.05]], 0, 0, 1), { depth: 0.025, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
  g.rotateX(-Math.PI / 2);
  return g;
})();
const CUP_GEO = new THREE.LatheGeometry([[0, 0], [0.12, 0], [0.12, 0.03], [0.05, 0.05], [0.035, 0.16], [0.05, 0.2], [0.13, 0.27], [0.15, 0.4], [0.13, 0.42], [0.11, 0.3], [0.04, 0.22], [0, 0.22]].map(([x, y]) => new THREE.Vector2(x, y)), 40);
const Pin: React.FC<{ at: V3; k: number }> = ({ at, k }) => k <= 0.001 ? null : (
  <group position={at} scale={k}>
    <mesh position={[0, 0.12, 0]} material={BRASS}><cylinderGeometry args={[0.008, 0.008, 0.24, 8]} /></mesh>
    <mesh position={[0, 0.25, 0]} material={CORAL} castShadow><sphereGeometry args={[0.04, 20, 14]} /></mesh>
    <mesh position={[0.07, 0.2, 0]} material={CORAL}><boxGeometry args={[0.12, 0.07, 0.006]} /></mesh>
  </group>
);

// ---------------------------------------------------------------- shots
type ShotFC = React.FC<{ t: number }>;
const GOAL_AT: V3 = [0.1, 0, -1.1];
const HERO_AT: V3 = [0.45, 0, 0.35];
const HERO_H = headTo(HERO_AT, GOAL_AT);
const FOOT: V3 = [HERO_AT[0] + Math.sin(HERO_H) * 0.14, 0.07, HERO_AT[2] + Math.cos(HERO_H) * 0.14];
const BAR: V3 = [0.25, 1.08, -0.95];
/** Juggle, strike to the crossbar, ball returns to the foot, juggle again. */
const Backyard: React.FC<{ t: number; kick: number; hit: number; back: number; gold?: number; wave?: number }> = ({ t, kick, hit, back, gold = 0, wave }) => {
  const ball: V3 = t < kick ? [FOOT[0], FOOT[1] + 0.22 * Math.abs(Math.sin((t - kick) * Math.PI * 1.6)), FOOT[2]]
    : t < hit ? arc(FOOT, BAR, 0.25, (t - kick) / (hit - kick))
    : t < back ? arc(BAR, FOOT, 0.55, (t - hit) / (back - hit))
    : [FOOT[0], FOOT[1] + 0.22 * Math.abs(Math.sin((t - back) * Math.PI * 1.6)), FOOT[2]];
  let pose = chain(t, PZ.juggle(t), [[kick - 0.3, PZ.wind(t)], [kick, PZ.strike(t)], [kick + 0.55, st(t)], [back - 0.25, PZ.trap(t)], [back + 0.25, PZ.juggle(t)]]);
  if (wave !== undefined) pose = mixPose(pose, poseAt("cheer", t * 60, 2), ease(seg(t, wave - 0.15, wave + 0.25)));
  return (
    <>
      <Backdrop kind="sky" />
      <Plinth top="lawn" />
      <Model id="picket-fence-run" size={3.4} fit="w" position={[0, 0, -1.55]} tint={woodTint} />
      <Model id="apple-tree" size={1.7} position={[-1.35, 0, -1.25]} tint={keepTint} />
      <Model id="bush" size={0.38} position={[1.4, 0, -1.2]} tint={keepTint} />
      <Model id="football-goal" size={1.1} position={GOAL_AT} tint={woodTint} />
      <BootStand at={[-0.85, 0, 0.8]} rot={-0.3} glow={gold} />
      <Fig t={t} at={HERO_AT} h={HERO_H} look={LK.hero} pose={pose} />
      <Ball at={ball} />
      {wave === undefined && <Model id="traffic-cone" size={0.18} position={[1.2, 0, 0.5]} tint={keepTint} />}
    </>
  );
};
const Hook: ShotFC = ({ t }) => <Backyard t={t} kick={3.95} hit={T.mistar} back={T.kembali} />;
const Payoff: ShotFC = ({ t }) => <Backyard t={t} kick={90.4} hit={91.25} back={92.6} gold={smooth((t - T.triknya) / 0.6)} wave={T.audira} />;

const SCREEN_TEX = lazy(() => makeTex(512, 288, (g) => {
  g.fillStyle = "#2F7A3A"; g.fillRect(0, 0, 512, 288);
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? "#2A7034" : "#348540"; g.fillRect(i * 64, 0, 64, 240); }
  g.strokeStyle = "#F4F6EE"; g.lineWidth = 7; g.strokeRect(300, 70, 170, 120);
  g.setLineDash([10, 10]); g.lineWidth = 4; g.beginPath(); g.moveTo(90, 210); g.quadraticCurveTo(250, -20, 385, 75); g.stroke(); g.setLineDash([]);
  g.fillStyle = "#111"; g.fillRect(0, 240, 512, 48); g.fillStyle = C.home; g.fillRect(20, 258, 300, 12); g.fillStyle = "#555"; g.fillRect(320, 258, 170, 12);
}));
const TV: ShotFC = ({ t }) => {
  const scr = useMemo(() => new THREE.MeshBasicMaterial({ map: SCREEN_TEX(), toneMapped: false }), []);
  const u = ((t - 7.8) % 2.4) / 2.4;
  const bx = lerp(-0.37, 0.15, u), by = lerp(-0.12, 0.0, u) + 0.35 * Math.sin(u * Math.PI) * 0.8;
  const cheer = (s: number) => mixPose(st(t, s), poseAt("cheer", t * 60, s), ease(seg(t, T.ronaldinho - 0.15, T.ronaldinho + 0.25)));
  const TVP: V3 = [0.15, 0.78, -1.05];
  return (
    <>
      <Backdrop kind="room" />
      <Plinth top="parquet" />
      <Model id="sideboard" size={1.4} fit="w" position={[0.15, 0, -1.05]} tint={keepTint} />
      <Model id="flat-screen-television" size={1.25} fit="w" position={TVP} tint={keepTint} />
      <mesh position={[TVP[0], TVP[1] + 0.5, TVP[2] + 0.16]} material={scr}><planeGeometry args={[1.08, 0.6]} /></mesh>
      <mesh position={[TVP[0] + bx, TVP[1] + 0.5 + by, TVP[2] + 0.165]} material={SCREEN_BALL}><circleGeometry args={[0.018, 16]} /></mesh>
      <Model id="sofa" size={1.3} fit="w" position={[-1.25, 0, -0.35]} rotation={[0, 0.9, 0]} tint={keepTint} />
      <Model id="side-table" size={0.36} position={[1.35, 0, -0.75]} tint={keepTint} />
      <Model id="table-lamp" size={0.36} position={[1.35, 0.36, -0.75]} tint={keepTint} />
      <Fig t={t} at={[-0.3, 0, 0.0]} h={Math.PI + 0.35} look={KIDS[0]} pose={cheer(3)} s={1.15} />
      <Fig t={t} at={[0.3, 0, 0.2]} h={Math.PI - 0.1} look={LK.kid} pose={cheer(4)} s={1.15} />
      <Fig t={t} at={[0.85, 0, 0.0]} h={Math.PI - 0.45} look={KIDS[1]} pose={cheer(5)} s={1.15} />
      <Fig t={t} at={[-0.75, 0, 0.55]} h={Math.PI + 0.5} look={KIDS[2]} pose={cheer(6)} s={1.15} inAt={T.sejuta} />
      <Fig t={t} at={[1.15, 0, 0.5]} h={Math.PI - 0.6} look={KIDS[3]} pose={cheer(7)} s={1.15} inAt={T.sejuta + 0.25} />
    </>
  );
};

/** Aerial-perspective card between the set and the painted wall: dense at the table line, clear above. */
const HAZE_TEX = lazy(() => makeTex(4, 256, (g) => {
  const gr = g.createLinearGradient(0, 0, 0, 256);
  gr.addColorStop(0, "rgba(255,255,255,0)"); gr.addColorStop(0.55, "rgba(255,255,255,0.5)"); gr.addColorStop(1, "rgba(255,255,255,0.95)");
  g.fillStyle = gr; g.fillRect(0, 0, 4, 256);
}));
const Haze: React.FC<{ color: string; z?: number; o?: number; h?: number }> = ({ color, z = -1.85, o = 0.4, h = 1.9 }) => {
  const mat = useMemo(() => new THREE.MeshBasicMaterial({ color, map: HAZE_TEX(), transparent: true, opacity: o, depthWrite: false, fog: false }), [color, o]);
  return <mesh position={[0, h / 2 - 0.05, z]} material={mat} renderOrder={2}><planeGeometry args={[7.2, h]} /></mesh>;
};
const ROPE = lazy(() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i < 4; i++) for (let j = i === 0 ? 0 : 1; j <= 8; j++) { const x = -1.7 + i * 0.7 + (j / 8) * 0.7; pts.push(new THREE.Vector3(x, 0.5 - 0.07 * Math.sin((j / 8) * Math.PI), 0)); }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.014, 8, false);
});
const ROPE_MAT = new THREE.MeshPhysicalMaterial({ color: "#8E2A2A", ...POLISH.fabric });
/** Brass stanchions and a sagging velvet rope: a midground layer between pedestals and the wall. */
const Stanchions: React.FC<{ z: number }> = ({ z }) => (
  <group position={[0, 0, z]}>
    {Array.from({ length: 5 }, (_, i) => (
      <group key={i} position={[-1.7 + i * 0.7, 0, 0]}>
        <mesh position={[0, 0.26, 0]} material={BRASS} castShadow><cylinderGeometry args={[0.018, 0.018, 0.52, 12]} /></mesh>
        <mesh position={[0, 0.53, 0]} material={BRASS} castShadow><sphereGeometry args={[0.032, 16, 12]} /></mesh>
        <mesh position={[0, 0.01, 0]} material={BRASS} castShadow><cylinderGeometry args={[0.07, 0.08, 0.02, 20]} /></mesh>
      </group>
    ))}
    <mesh geometry={ROPE()} material={ROPE_MAT} castShadow />
  </group>
);

const PORTO: [number, number] = [-51.2, -30];
const NIG_PIN: [number, number] = [8, 9.5];
const MapShot: ShotFC = ({ t }) => {
  const m = M();
  const k = pop(t, T.porto - 0.1);
  const pin: V3 = [(PORTO[0] - BR_C[0]) * BR_S, (PORTO[1] - BR_C[1]) * BR_S, 0.06];
  return (
    <>
      <Backdrop kind="study" />
      <Plinth top="felt" />
      <Haze color="#E8D2B0" />
      <Model id="wooden-crate" size={0.36} fit="w" position={[-1.55, 0, -1.3]} rotation={[0, 0.4, 0]} tint={woodTint} />
      <Model id="wooden-barrel" size={0.42} position={[1.5, 0, -1.3]} tint={woodTint} />
      <group position={[0.0, 0.12, -0.55]} rotation={[-0.5, 0, 0]} scale={0.84}>
        <group position={[0, 0.85, 0]}>
          <mesh position={[0, 0, -0.04]} material={m.walnut} castShadow receiveShadow><RoundedBoxGeo args={[2.0, 1.8, 0.08]} radius={0.03} /></mesh>
          <mesh position={[0, 0, 0.002]} material={m.feltBlue}><planeGeometry args={[1.86, 1.66]} /></mesh>
          <mesh geometry={BRAZIL_GEO} material={PAINT_GREEN} castShadow receiveShadow />
          <Pin at={pin} k={k} />
        </group>
      </group>
      <mesh position={[0.0, 0.06, -0.3]} material={m.walnut} castShadow><RoundedBoxGeo args={[1.8, 0.12, 0.3]} radius={0.02} /></mesh>
      <Fig t={t} at={[-1.0, 0, 0.3]} h={0.9} look={LK.kid} pose={chain(t, st(t), [[T.porto, PZ.point(t)]])} s={1.15} />
      <Model id="kit-bag" size={0.5} fit="w" position={[1.3, 0, 0.45]} rotation={[0, -0.5, 0]} tint={keepTint} />
    </>
  );
};

const HouseSet: React.FC<{ t: number; dusk?: boolean }> = ({ t, dusk }) => {
  const tint = dusk ? duskTint : keepTint;
  return (
    <>
      <Backdrop kind={dusk ? "dusk" : "shipyard"} />
      <Plinth top="lawn" />
      <Model id="two-story-house" size={1.6} position={[-0.6, 0, -0.8]} tint={tint} />
      <Model id="picket-fence-run" size={1.2} fit="w" position={[1.05, 0, -1.5]} tint={dusk ? woodDuskTint : woodTint} />
      <Model id="palm-tree" size={1.3} position={[1.45, 0, -1.15]} tint={tint} />
      <Pool at={[0.75, 0, 0.45]} dusk={dusk} />
      {!dusk && <Model id="small-fishing-boat" size={0.9} fit="w" position={[1.3, 0, -0.45]} rotation={[0, 1.2, 0]} tint={tint} />}
      {!dusk && <Model id="wooden-crate" size={0.3} fit="w" position={[1.45, 0, 0.1]} tint={tint} />}
      {dusk && <Model id="lounge-armchair" size={0.42} position={[1.5, 0, 0.35]} rotation={[0, -1.9, 0]} tint={tint} />}
      {!dusk && <Model id="street-lamp" size={1.0} position={[-1.55, 0, 0.2]} tint={tint} />}
    </>
  );
};
const House: ShotFC = ({ t }) => (
  <>
    <HouseSet t={t} />
    <Fig t={t} at={[-0.15, 0, 0.45]} h={0.3} look={LK.kid} s={1.15} inAt={T.y1980 - 0.3} pose={chain(t, st(t), [[T.gremio + 0.3, poseAt("wave", t * 60, 2)], [T.rumah, st(t)]])} />
    <Fig t={t} at={[0.35, 0, -0.05]} h={-0.4} look={LK.dad} pose={chain(t, st(t), [[T.galangan, PZ.point(t)], [T.gremio, st(t)]])} inAt={T.ayah} />
    <Fig t={t} at={[-0.5, 0, 0.75]} h={0.5} look={LK.bro} name="cheer" seed={8} inAt={T.gremio} />
  </>
);
const Dusk: ShotFC = ({ t }) => (
  <>
    <HouseSet t={t} dusk />
    <Fig t={t} at={[0.45, 0.075, 0.82]} h={Math.PI - 0.5} look={LK.kid} name="sit" s={1.15} pose={chain(t, poseAt("sit", t * 60, 3), [[T.delapan, ed(poseAt("sit", t * 60, 3), { head: [0.45, 0, 0], spine: [0.25, 0, 0] })]])} />
  </>
);

const Touch: ShotFC = ({ t }) => {
  const kid: V3 = [0.1, 0, 0.35];
  const tap = (b: number) => Math.max(0, 1 - Math.abs(t - b) / 0.35);
  const bx = t < T.dua ? 0.06 * Math.sin(t * 5) : t < T.menangis ? lerp(0.0, 0.12, smooth((t - T.dua) / 0.8)) : 0.12;
  const ball: V3 = [kid[0] + 0.12 + bx, 0.05 + 0.06 * (tap(T.dua) + tap(T.dua + 0.9)), kid[2] + 0.16];
  const pose = chain(t, st(t), [[T.dua, PZ.trap(t)], [T.dua + 0.5, st(t)], [T.dua + 0.9, PZ.trap(t)], [T.dua + 1.4, st(t)], [T.menangis, PZ.sad(t)], [T.paham, PZ.nod(t)]]);
  const dad = chain(t, st(t), [[T.melarang, ed(st(t), { rs: [-1.4, 0, -0.15], re: -0.1 })], [T.dua + 1.8, st(t)], [T.paham + 0.2, ed(st(t), { ls: [0, 0, 0.3], rs: [-0.3, 0, -0.9], re: -1.6 })]]);
  return (
    <>
      <Backdrop kind="sky" />
      <Plinth top="lawn" />
      <Model id="picket-fence-run" size={3.4} fit="w" position={[0, 0, -1.55]} tint={woodTint} />
      <Model id="apple-tree" size={1.6} position={[1.3, 0, -1.25]} tint={keepTint} />
      <Model id="traffic-cone" size={0.18} position={[-0.6, 0, 0.6]} tint={keepTint} />
      <Model id="traffic-cone" size={0.18} position={[0.85, 0, 0.6]} tint={keepTint} />
      <Fig t={t} at={[-0.55, 0, -0.55]} h={0.6} look={LK.sil} pose={dad} />
      <pointLight position={[-0.15, 1.2, 0.2]} color="#FFD9A8" intensity={2.5} distance={2.0} decay={2} />
      <pointLight position={[-0.95, 1.25, -1.15]} color="#BFD6FF" intensity={6} distance={1.6} decay={2} />
      <Fig t={t} at={kid} h={0.25} look={LK.kid} pose={pose} s={1.15} />
      <Ball at={ball} r={0.085} />
      {[T.dua, T.dua + 0.9].map((b, i) => {
        const k = clamp((t - b) / 0.7);
        return k > 0 && k < 1 ? <mesh key={i} position={[ball[0], 0.02, ball[2]]} rotation={[-Math.PI / 2, 0, 0]} scale={0.6 + k * 1.6} material={RING}><ringGeometry args={[0.06, 0.08, 32]} /></mesh> : null;
      })}
    </>
  );
};

const Beach: ShotFC = ({ t }) => {
  const tight = smooth((t - T.sempit) / 1.0);
  const grow = smooth((t - T.tigabelas) / 0.6);
  const spots: V3[] = [[0.35, 0, 0.45], [1.05, 0, 0.35], [0.55, 0, -0.15], [1.25, 0, -0.1], [0.75, 0, 0.75]];
  const c: V3 = [0.75, 0, 0.25];
  const balls = Math.floor(clamp((t - T.skor) / 0.9) * 12);
  return (
    <>
      <Backdrop kind="beach" />
      <Plinth top="parquet" split="sand" />
      <Model id="training-goal" size={1.2} fit="w" position={[0.85, 0, -0.95]} tint={woodTint} />
      <Model id="palm-tree" size={1.6} position={[1.55, 0, -1.25]} tint={keepTint} />
      <Model id="beach-hut" size={0.9} position={[0.05, 0, -1.25]} rotation={[0, 0.3, 0]} tint={keepTint} />
      <Model id="beach-flag-pole" size={1.1} position={[1.65, 0, 0.35]} tint={keepTint} />
      <Model id="training-goal" size={0.8} fit="w" position={[-0.9, 0, -1.0]} tint={woodTint} />
      <Fig t={t} at={[-1.0, 0, 0.3]} h={0.6} look={LK.kid} name="walk" s={1.15} outAt={T.pantai + 0.6} />
      <Fig t={t} at={[-0.55, 0, -0.1]} h={-0.8} look={KIDS[4]} name="walk" seed={5} s={1.15} outAt={T.pantai + 0.6} />
      <Fig t={t} at={[0.75 + 0.1 * Math.sin(t * 3), 0, 0.3]} h={0.4} look={grow > 0.5 ? LK.kid13 : LK.kid} s={1.15} inAt={T.pantai - 0.1} pose={chain(t, PZ.juggle(t), [[T.skor, poseAt("cheer", t * 60, 4)]])} />
      {spots.map((p, i) => {
        const q: V3 = [lerp(p[0], c[0] + (p[0] - c[0]) * 0.45, tight), 0, lerp(p[2], c[2] + (p[2] - c[2]) * 0.45, tight)];
        return <Fig key={i} t={t} at={q} h={headTo(q, c)} look={KIDS[i]} name={t > T.skor ? "stand" : "walk"} seed={10 + i} s={1.1} inAt={T.pantai + 0.15 * i} />;
      })}
      <Ball at={[0.82 + 0.1 * Math.sin(t * 3), 0.06 + 0.12 * Math.abs(Math.sin(t * Math.PI * 1.6)), 0.42]} r={0.085} />
      {Array.from({ length: balls }, (_, i) => (
        <Ball key={i} at={[0.6 + (i % 4) * 0.11, 0.045 + Math.floor(i / 4) * 0.075, -0.95 + ((i * 7) % 3) * 0.06]} r={0.085} />
      ))}
    </>
  );
};

const Pedestal: React.FC<{ x: number; on: number }> = ({ x, on }) => {
  const m = M();
  return (
    <group position={[x, 0, -0.55]}>
      <mesh position={[0, 0.15, 0]} material={m.walnut} castShadow receiveShadow><cylinderGeometry args={[0.32, 0.35, 0.3, 32]} /></mesh>
      <mesh position={[0, 0.3, 0]} rotation={[-Math.PI / 2, 0, 0]} material={BRASS}><torusGeometry args={[0.32, 0.012, 8, 40]} /></mesh>
      {on > 0 && <pointLight position={[0, 1.85, 0.5]} color="#FFE0B0" intensity={2.2 * on} distance={2.2} decay={2} />}
    </group>
  );
};
const History: ShotFC = ({ t }) => {
  const el = (t * 1.2) % 1;
  const echBall: V3 = [-1.1 + 0.12 + (el < 0.5 ? -0.14 * Math.sin(el * 2 * Math.PI) : 0.14 * Math.sin((el - 0.5) * 2 * Math.PI)), 0.345, -0.4];
  const elPose = ed(st(t), { rh: [-0.3, 0, -0.03 + (el < 0.5 ? -0.4 : 0.3) * Math.sin((el % 0.5) * 2 * Math.PI)], rk: 0.35, ls: [0, 0, 0.45], rs: [0, 0, -0.45] });
  const cup = pop(t, T.piala, 0.6);
  return (
    <>
      <Backdrop kind="museum" />
      <Plinth top="walnutDark" />
      <Haze color="#C8DCC4" o={0.36} />
      <Stanchions z={-1.2} />
      <Pedestal x={-1.1} on={1} />
      <Pedestal x={0} on={smooth((t - T.rivelino) / 0.4)} />
      <Pedestal x={1.1} on={smooth((t - T.piala) / 0.4)} />
      <Fig t={t} at={[-1.1, 0.3, -0.55]} h={0.3} look={LK.echigo} pose={elPose} s={1.2} />
      <Ball at={echBall} r={0.075} />
      <Fig t={t} at={[0, 0.3, -0.55]} h={-0.2} look={LK.rivelino} pose={chain(t, st(t), [[T.y1964 + 0.3, poseAt("cheer", t * 60, 6)]])} s={0.95} inAt={T.rivelino} />
      {cup > 0.001 && <mesh geometry={CUP_GEO} material={GOLD} position={[1.1, 0.3, -0.55]} scale={1.5 * cup} castShadow />}
      <Model id="trophy-cabinet" size={1.3} position={[1.75, 0, -1.3]} rotation={[0, -0.3, 0]} tint={glossTint} />
      <Model id="class-tv-trolley" size={1.0} position={[1.65, 0, 0.55]} rotation={[0, -0.9, 0]} tint={keepTint} />
      <Fig t={t} at={[1.05, 0, 0.8]} h={headTo([1.05, 0, 0.8], [1.65, 0, 0.55])} look={LK.kid} s={1.15} inAt={T.meniru - 0.2} pose={PZ.ready(t)} />
    </>
  );
};

const Elastico: ShotFC = ({ t }) => {
  const at: V3 = [-0.05 + 0.55 * smooth((t - T.bek - 0.2) / 1.2), 0, -0.25 + 0.35 * smooth((t - T.bek - 0.2) / 1.2)];
  const defX = 0.05 - 0.38 * ease(seg(t, T.bek - 0.15, T.bek + 0.35));
  const b0: V3 = [at[0] + 0.03, 0.045, at[2] + 0.18];
  const ball: V3 = t < T.dorong ? b0
    : t < T.memutar ? [b0[0] - 0.3 * smooth((t - T.dorong) / 0.5), 0.045, b0[2]]
    : [b0[0] - 0.3 + 0.62 * smooth((t - T.memutar) / 0.6), 0.045, b0[2] + 0.08 * smooth((t - T.memutar) / 0.6)];
  const pose = chain(t, PZ.ready(t), [
    [T.dorong, ed(PZ.ready(t), { rh: [-0.25, 0, -0.55], rk: 0.4 })], [T.dorong + 0.8, PZ.ready(t)],
    [T.memutar, ed(PZ.ready(t), { rh: [-0.35, 0, 0.35], rk: 0.35 })], [T.bek + 0.2, poseAt("walk", t * 60, 2)],
  ]);
  const dpose = chain(t, PZ.ready(t), [[T.bek, ed(PZ.ready(t), { spine: [0.2, 0, 0.35], lh: [-0.2, 0, 0.55], lk: 0.5, ls: [0, 0, 0.9] })]]);
  const a1 = pop(t, T.dorong), a2 = pop(t, T.memutar);
  return (
    <>
      <Backdrop kind="training" />
      <Plinth top="felt" />
      <Model id="training-goal" size={1.3} fit="w" position={[0, 0, -1.2]} tint={woodTint} />
      <Model id="marker-cone-set" size={0.14} position={[-1.3, 0, -0.2]} rotation={[0, 0, 0]} tint={keepTint} />
      <Model id="corner-flag" size={0.5} position={[1.55, 0, -1.3]} tint={keepTint} />
      <Fig t={t} at={at} h={0.15} look={LK.heroKit} pose={pose} />
      <Fig t={t} at={[defX, 0, 0.55]} h={Math.PI + 0.1} look={LK.def} pose={dpose} seed={4} />
      <Ball at={ball} r={0.085} />
      {a1 > 0.001 && <mesh geometry={ARROW_GEO} material={CORAL} position={[b0[0] - 0.05, 0.005, b0[2] + 0.35]} rotation={[0, Math.PI, 0]} scale={a1 * 0.9} castShadow />}
      {a2 > 0.001 && <mesh geometry={ARROW_GEO} material={LANE} position={[b0[0] - 0.25, 0.005, b0[2] + 0.55]} scale={a2 * 1.2} castShadow />}
    </>
  );
};

const Africa: ShotFC = ({ t }) => {
  const m = M();
  const n = smooth((t - T.nigeria) / 0.5);
  PAINT_NIG.emissiveIntensity = 0.35 * n * (0.75 + 0.25 * Math.sin(t * 6));
  const pin: V3 = [(NIG_PIN[0] - AF_C[0]) * AF_S, (NIG_PIN[1] - AF_C[1]) * AF_S, 0.1];
  const hat = pop(t, T.gaucho - 0.05, 0.5);
  const fig: V3 = [0.95, 0, 0.35];
  const H = 1.05 * 0.66 * 1.15;
  return (
    <>
      <Backdrop kind="savanna" />
      <Plinth top="felt" />
      <Haze color="#F2CC98" o={0.42} />
      <Model id="bush" size={0.42} position={[-1.55, 0, -1.3]} tint={keepTint} />
      <Model id="bush" size={0.34} position={[1.55, 0, -1.35]} tint={keepTint} />
      <Model id="grass-tuft" size={0.3} position={[0.85, 0, -1.25]} tint={keepTint} />
      <group position={[-0.15, 0.95, -0.7]}>
        <mesh position={[0, 0, -0.05]} material={m.walnut} castShadow receiveShadow><RoundedBoxGeo args={[1.8, 1.75, 0.08]} radius={0.03} /></mesh>
        <mesh geometry={AFRICA_GEO} material={PAINT_TAN} castShadow receiveShadow />
        <mesh geometry={NIGERIA_GEO} material={PAINT_NIG} position={[0, 0, n * 0.03]} castShadow />
        <Pin at={pin} k={pop(t, T.nigeria + 0.1)} />
      </group>
      <mesh position={[-0.15, 0.04, -0.62]} material={m.walnut} castShadow><RoundedBoxGeo args={[1.0, 0.08, 0.3]} radius={0.02} /></mesh>
      <Fig t={t} at={fig} h={-0.35} look={LK.kid} name="wave" s={1.15} seed={2} />
      {hat > 0.001 && (
        <group position={[fig[0], H * 0.97 + 0.02, fig[2]]} scale={hat}>
          <mesh material={HAT} castShadow><cylinderGeometry args={[0.13, 0.13, 0.01, 28]} /></mesh>
          <mesh position={[0, 0.04, 0]} material={HAT} castShadow><cylinderGeometry args={[0.06, 0.07, 0.07, 20]} /></mesh>
        </group>
      )}
      <Model id="tree-stump" size={0.25} position={[1.3, 0, -0.6]} tint={keepTint} />
    </>
  );
};

const Stadium: ShotFC = ({ t }) => {
  const m = M();
  const run = smooth((t - 80.6) / 6.5);
  const at: V3 = [lerp(1.0, -0.55, run), 0, lerp(0.55, 0.2, run)];
  const fan = (i: number) => {
    const base = PZ.clap(t, i);
    return t < T.real ? mixPose(st(t, i), base, 0.15) : t < T.bernabeu ? mixPose(st(t, i), base, ease(seg(t, T.real - 0.15 + 0.04 * i, T.real + 0.25 + 0.04 * i))) : mixPose(base, poseAt("cheer", t * 60, i), ease(seg(t, T.bernabeu - 0.15, T.bernabeu + 0.25)));
  };
  return (
    <>
      <Backdrop kind="night" />
      <Plinth top="feltNight" />
      <Model id="grandstand-seating-run" size={3.4} fit="w" position={[0, 0, -1.75]} rotation={[0, Math.PI / 2, 0]} tint={seatTint} />
      <mesh position={[0, 0.11, -1.2]} material={m.walnutDark} castShadow receiveShadow><RoundedBoxGeo args={[3.3, 0.22, 0.3]} radius={0.02} /></mesh>
      {FANS.map((lk, i) => {
        const row = i < 7 ? 0 : 1;
        const x = -1.35 + (i % 7) * 0.45 + row * 0.2;
        return <Fig key={i} t={t} at={[x, row ? 0.22 : 0, row ? -1.2 : -0.95]} look={lk} pose={fan(i)} s={0.72} seed={20 + i} />;
      })}
      <Hoard at={[-1.12, 0.065, -0.72]} w={1.08} />
      <Hoard at={[0, 0.065, -0.72]} w={1.08} alt />
      <Hoard at={[1.12, 0.065, -0.72]} w={1.08} />
      <Model id="floodlight-mast" size={2.8} position={[-1.95, 0, -1.6]} tint={keepTint} />
      <Model id="floodlight-mast" size={2.8} position={[1.95, 0, -1.6]} tint={keepTint} />
      <Model id="match-goal" size={1.4} fit="w" position={[-1.45, 0, 0.2]} rotation={[0, Math.PI / 2, 0]} tint={woodTint} />
      <Fig t={t} at={at} h={-Math.PI / 2 - 0.3} look={LK.heroKit} name="walk" seed={3} />
      <Ball at={[at[0] - 0.16, 0.045 + 0.02 * Math.abs(Math.sin(t * 6)), at[2] - 0.04]} r={0.085} />
      <Fig t={t} at={[lerp(0.2, -0.3, run), 0, 0.0]} h={Math.PI / 2 + 0.4} look={LK.def} name="walk" seed={7} />
    </>
  );
};

const SHOTS: Record<ShotId, ShotFC> = { hook: Hook, tv: TV, map: MapShot, house: House, dusk: Dusk, touch: Touch, beach: Beach, history: History, elastico: Elastico, africa: Africa, stadium: Stadium, payoff: Payoff };
const TOPS: ShotId[] = SHOT_IDS;

export const World: React.FC<{ t: number; width: number; height: number }> = ({ t, width, height }) => {
  const id = shotAt(t);
  const { d } = camAt(t);
  const cuts = TOPS.map((k) => CUTS[k][0]).filter((c) => c > 0.1);
  const dip = Math.max(0, ...cuts.map((c) => 1 - Math.abs(t - c) / 0.16)) * 0.85;
  return (
    <>
      <ThreeCanvas width={width} height={height} shadows={{ type: THREE.PCFShadowMap }} dpr={1} gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }} camera={{ fov: 32, position: [0, 1.85, 8.5], near: 0.05, far: 60 }}>
        <Rig t={t} />
        <Atmos bg={LIT[id].bg} />
        <Lights t={t} id={id} />
        {SHOT_IDS.map((k) => {
          const S = SHOTS[k];
          const tt = clamp(t, CUTS[k][0], Math.min(CUTS[k][1], 120));
          return (
            <group key={k} visible={k === id}>
              <S t={tt} />
              <Foreground id={k} />
            </group>
          );
        })}
        <Finish frame={Math.round(t * 60)} profile={COLOR_PROFILES.DOCUMENTARY_WARM} exposure={1} envIntensity={0.55} hdri="warmStudio" ao aoRadius={0.5} focus={d} aperture={0.006} maxBlur={0.025} />
      </ThreeCanvas>
      {dip > 0 && <div style={{ position: "absolute", inset: 0, background: "#0A0806", opacity: dip }} />}
    </>
  );
};
