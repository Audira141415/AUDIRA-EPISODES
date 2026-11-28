// EP55 3D world (Y2KCHROME): deep sky dome, periwinkle stage, chrome props from the GLB catalog.
// Nine shots share one canvas; every shot is mounted once and toggled by `visible`, so models load
// once. Camera, prop motion and pops are pure functions of t (seconds).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Model } from "./Model.tsx";
import { C, CUTS, ShotId, clamp, ease, lerp, outBack, seg, shotAt } from "./lib.tsx";

type V3 = [number, number, number];

// ---- materials (module level: stable references for Model memo)
const CHROME = new THREE.MeshPhysicalMaterial({ color: "#ffffff", metalness: 1, roughness: 0.07, clearcoat: 1, clearcoatRoughness: 0.05, iridescence: 0.55, iridescenceIOR: 1.6, iridescenceThicknessRange: [200, 620] });
const STAGE = new THREE.MeshStandardMaterial({ color: "#121C52", roughness: 0.3, metalness: 0.55, envMapIntensity: 0.45 }); // glossy dark navy floor
const PLINTH = new THREE.MeshPhysicalMaterial({ color: "#26338F", roughness: 0.32, metalness: 0.3, clearcoat: 0.8 });
const RING = new THREE.MeshBasicMaterial({ color: "#7FE9F5", transparent: true, opacity: 0.35 });
const lum = (c: THREE.Color) => 0.3 * c.r + 0.59 * c.g + 0.11 * c.b;
const carWhite = (m: THREE.MeshStandardMaterial) => { m.roughness = Math.min(m.roughness, 0.3); m.envMapIntensity = 1.4; };
const carRed = (m: THREE.MeshStandardMaterial) => {
  const c = m.color;
  if (lum(c) > 0.42) c.set(C.red);
  else if (c.b > c.r + 0.15) c.set("#141414");
  m.metalness = Math.max(m.metalness, 0.35);
  m.roughness = Math.min(m.roughness, 0.3);
  m.envMapIntensity = 1.4;
};
const keep = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 1.2; };

// ---- sky + reflection environment
const gradientSphere = (radius: number, stops: [number, string][]) => {
  const geo = new THREE.SphereGeometry(radius, 48, 32);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  const cs = stops.map(([k, c]) => [k, new THREE.Color(c)] as const);
  const cols: number[] = [];
  for (let i = 0; i < pos.count; i++) {
    const y = pos.getY(i) / radius;
    let c = cs[0][1].clone();
    for (let s = 0; s < cs.length - 1; s++) {
      const [k0, c0] = cs[s], [k1, c1] = cs[s + 1];
      if (y >= k0 && y <= k1) c = c0.clone().lerp(c1, (y - k0) / (k1 - k0));
    }
    if (y > cs[cs.length - 1][0]) c = cs[cs.length - 1][1].clone();
    cols.push(c.r, c.g, c.b);
  }
  geo.setAttribute("color", new THREE.Float32BufferAttribute(cols, 3));
  return geo;
};
// Visible sky: deep navy at the horizon to violet at the top. Reflection sky (ENV_SKY): bright lower half so chrome reads silver.
const SKY: [number, string][] = [[-1, C.navyDeep], [-0.1, C.navy], [-0.01, "#1A2A80"], [0.03, "#2F5BC9"], [0.16, "#2136A8"], [0.45, "#2A1F8E"], [1, "#160C4A"]];
const ENV_SKY: [number, string][] = [[-1, "#8E97C8"], [-0.12, "#B8C2EC"], [-0.02, "#2A3A8C"], [0.0, "#2A3A8C"], [0.03, "#BFEFFF"], [0.2, "#7FA6F0"], [0.6, "#4B56C8"], [1, "#3B2A9A"]];

const Env: React.FC = () => {
  const { gl, scene } = useThree();
  useLayoutEffect(() => {
    const es = new THREE.Scene();
    es.add(new THREE.Mesh(gradientSphere(20, ENV_SKY), new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide })));
    const panel = (w: number, h: number, color: string, pos: V3, k = 1) => {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(color).multiplyScalar(k), side: THREE.DoubleSide }));
      m.position.set(...pos);
      m.lookAt(0, 0, 0);
      es.add(m);
    };
    panel(12, 4, "#ffffff", [0, 14, 6], 3.4); // overhead softbox
    panel(2.4, 13, "#ffffff", [-13, 4, 6], 3); // tall white strips all round
    panel(2.2, 12, "#ffffff", [12, 3, 6], 2.6);
    panel(2.2, 11, "#ffffff", [4, 4, -13], 2.2);
    panel(2.2, 11, "#ffffff", [-9, 4, -10], 2.2);
    panel(2, 10, "#ffffff", [7, 4, 12], 2.2);
    panel(14, 1.4, "#ffffff", [0, -4, 14], 1.6); // floor bounce card in front
    for (let i = 0; i < 8; i++) { // thin navy line just below the horizon (accent, not dominant)
      const a = (i / 8) * Math.PI * 2;
      panel(9, 0.5, C.navyDeep, [Math.cos(a) * 15, -0.9, Math.sin(a) * 15], 1);
    }
    panel(16, 0.35, C.pink, [0, 1.6, -15], 1.5); // iridescent streaks
    panel(16, 0.3, C.cyan, [15, 2.2, 0], 1.5);
    panel(14, 0.3, C.lime, [-15, 0.8, -2], 1.2);
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(es, 0.02).texture;
    scene.environment = tex;
    scene.environmentIntensity = 0.45;
    CHROME.envMap = tex;
    CHROME.envMapIntensity = 1.15;
    CHROME.needsUpdate = true;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 0.86;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};

// ---- camera: keyframes per shot, eased between keys
type Key = { t: number; p: V3; l: V3; fov?: number };
const CAM: Record<ShotId, Key[]> = {
  hook: [{ t: 0, p: [0.4, 1.9, 7.4], l: [0, 1.55, 0] }, { t: 5, p: [-0.5, 1.45, 6.2], l: [0, 1.45, 0] }, { t: 11.7, p: [0.9, 1.25, 5.3], l: [0, 1.5, 0] }],
  debut: [{ t: 11.7, p: [6.2, 1.1, 7.2], l: [0, 1.0, 0] }, { t: 21.85, p: [3.6, 0.8, 5.6], l: [0, 1.05, 0.3] }],
  benetton: [{ t: 21.85, p: [-1.6, 1.7, 6.4], l: [0, 1.25, 0] }, { t: 28, p: [0.4, 1.5, 5.6], l: [0, 1.25, 0] }, { t: 33.55, p: [1.8, 1.35, 5.0], l: [0, 1.3, 0] }],
  ferrari: [{ t: 33.55, p: [5.0, 2.2, 6.6], l: [0, 0.8, 0] }, { t: 38.3, p: [4.0, 1.6, 6.4], l: [0, 0.85, 0] }, { t: 43.2, p: [2.4, 1.2, 6.2], l: [0, 0.9, 0] }],
  beruntun: [{ t: 43.2, p: [-0.7, 1.3, 4.4], l: [-0.5, 0.85, 0] }, { t: 47.9, p: [0.7, 1.3, 4.4], l: [0.5, 0.85, 0] }],
  puncak: [{ t: 47.9, p: [4.2, 1.5, 6.4], l: [0.4, 0.9, 0] }, { t: 52, p: [3.0, 1.3, 6.4], l: [0.2, 0.95, 0] }, { t: 59.2, p: [-1.4, 1.5, 6.6], l: [0, 1.25, 0] }],
  angka: [{ t: 59.2, p: [0, 3.0, 9.2], l: [0, 1.05, 0] }, { t: 66, p: [-0.9, 2.1, 7.6], l: [0, 1.05, 0] }, { t: 70.75, p: [0.8, 1.8, 7.0], l: [0, 1.1, 0] }],
  hamilton: [{ t: 70.75, p: [-1.2, 1.9, 5.6], l: [0, 1.55, 0] }, { t: 80.2, p: [0.9, 1.65, 3.6], l: [0, 1.65, 0] }, { t: 82, p: [0.6, 1.8, 4.2], l: [0, 1.75, 0] }, { t: 86.7, p: [-0.7, 1.7, 5.2], l: [0, 1.6, 0] }],
  payoff: [{ t: 86.7, p: [0, 2.6, 7.6], l: [0, 1.0, 0] }, { t: 95.5, p: [0.7, 1.8, 6.0], l: [0, 1.0, 0] }, { t: 103.7, p: [-0.4, 2.2, 6.6], l: [0, 1.15, 0] }],
};
/** Per-shot pull-back: 9:16 at fov 38 is only ~22 deg wide, so wide sets need more distance. */
const DOLLY: Record<ShotId, number> = { hook: 1.05, debut: 1.4, benetton: 1.5, ferrari: 1.8, beruntun: 2.2, puncak: 1.75, angka: 1.2, hamilton: 1.25, payoff: 1.85 };
export const camAt = (t: number) => {
  const ks = CAM[shotAt(t)];
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  const k = b.t > a.t ? ease((t - a.t) / (b.t - a.t)) : 0;
  const mix = (u: V3, v: V3): V3 => [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)];
  const l = mix(a.l, b.l), p0 = mix(a.p, b.p), d = DOLLY[shotAt(t)];
  const p: V3 = [l[0] + (p0[0] - l[0]) * d, l[1] + (p0[1] - l[1]) * d, l[2] + (p0[2] - l[2]) * d];
  return { p, l, fov: lerp(a.fov ?? 38, b.fov ?? 38, k) };
};
const Rig: React.FC<{ t: number }> = ({ t }) => {
  const cam = useThree((s) => s.camera) as THREE.PerspectiveCamera;
  useLayoutEffect(() => {
    const { p, l, fov } = camAt(t);
    cam.position.set(...p);
    cam.fov = fov;
    cam.updateProjectionMatrix();
    cam.lookAt(...l);
  });
  return null;
};

// ---- stage pieces
const useShadowTex = () => useMemo(() => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(6,15,51,0.85)");
  r.addColorStop(0.5, "rgba(6,15,51,0.45)");
  r.addColorStop(1, "rgba(6,15,51,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}, []);
/** Navy contact shadow under a prop. */
const Contact: React.FC<{ at?: V3; r: number; o?: number }> = ({ at = [0, 0, 0], r, o = 1 }) => {
  const tex = useShadowTex();
  return (
    <mesh position={[at[0], at[1] + 0.006, at[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} />
    </mesh>
  );
};
const Plinth: React.FC<{ at: V3; r: number; h: number }> = ({ at, r, h }) => (
  <group position={at}>
    <mesh position={[0, h / 2, 0]} castShadow receiveShadow material={PLINTH}><cylinderGeometry args={[r, r * 1.04, h, 48]} /></mesh>
    <mesh position={[0, h, 0]} rotation={[Math.PI / 2, 0, 0]} material={CHROME}><torusGeometry args={[r, 0.025, 12, 64]} /></mesh>
    <Contact r={r * 1.7} />
  </group>
);
const Stage: React.FC = () => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={STAGE}><circleGeometry args={[42, 96]} /></mesh>
    {[3.2, 5.5, 8.5, 13].map((r) => (
      <mesh key={r} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={RING}><ringGeometry args={[r, r + 0.05, 128]} /></mesh>
    ))}
  </group>
);
const SkyDome: React.FC = () => {
  const geo = useMemo(() => gradientSphere(300, SKY), []);
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} depthWrite={false} fog={false} /></mesh>;
};

const TT = (s: number) => (s * 0.25) / 6; // turntable height for fit-w size s
const popK = (t: number, a: number) => (t < a ? 0 : outBack((t - a) / 0.5));

// ---- shots
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const spin = t * 0.35;
  const cx = lerp(-10, 10, clamp((t - 4.8) / 2.9));
  return (
    <group>
      <group rotation={[0, spin, 0]}>
        <Model id="turntable" size={3.2} fit="w" mat={CHROME} smooth />
        <Model id="trophy" size={2.05} mat={CHROME} position={[0, TT(3.2), 0]} />
      </group>
      <Contact r={2.6} />
      <group position={[cx, 0, -3.6]} rotation={[0, Math.PI / 2, 0]}>
        <Model id="car" size={4.6} fit="w" tint={carWhite} />
        <Contact r={2.8} o={0.8} />
      </group>
      <Model id="tyres" size={1.0} position={[-2.4, 0, -1.4]} tint={keep} />
      <Model id="tyres" size={1.0} position={[2.5, 0, -1.8]} rotation={[0, 0.6, 0]} tint={keep} />
      <Contact at={[-2.4, 0, -1.4]} r={0.8} />
      <Contact at={[2.5, 0, -1.8]} r={0.8} />
    </group>
  );
};
const Debut: React.FC<{ t: number }> = ({ t }) => {
  const z = lerp(-1.4, 0.5, ease((t - 11.7) / 10));
  return (
    <group>
      {[-1.6, 1.6].map((x) => (
        <mesh key={x} position={[x * 0.75, 0.008, 1.2]} rotation={[-Math.PI / 2, 0, 0]}><planeGeometry args={[1.0, 0.12]} /><meshBasicMaterial color="#ffffff" /></mesh>
      ))}
      <group position={[0, 0, z]} rotation={[0, 0.25, 0]}>
        <Model id="car" size={4.6} fit="w" tint={carWhite} />
        <Contact r={2.9} />
      </group>
      <Model id="tyres" size={1.05} position={[-2.2, 0, -2.2]} tint={keep} />
      <Model id="tyres" size={1.05} position={[-1.4, 0, -3.0]} rotation={[0, 0.8, 0]} tint={keep} />
      <Model id="tire" size={0.72} position={[2.1, 0, -1.2]} rotation={[0, -0.5, 0]} tint={keep} />
      <Contact at={[-2.2, 0, -2.2]} r={0.8} />
      <Contact at={[-1.4, 0, -3.0]} r={0.8} />
      <Contact at={[2.1, 0, -1.2]} r={0.6} />
    </group>
  );
};
const Benetton: React.FC<{ t: number }> = ({ t }) => {
  const k1 = popK(t, 23.7), k2 = popK(t, 25.35);
  const roll = lerp(-4.5, 4.5, clamp((t - 29.4) / 3.2));
  return (
    <group>
      <Plinth at={[-0.85, 0, 0]} r={0.62} h={0.32} />
      <Plinth at={[0.85, 0, 0]} r={0.62} h={0.5} />
      <group position={[-0.85, 0.32, 0]} scale={Math.max(0.001, k1)} rotation={[0, t * 0.5, 0]}><Model id="trophy" size={1.35} mat={CHROME} smooth /></group>
      <group position={[0.85, 0.5, 0]} scale={Math.max(0.001, k2)} rotation={[0, -t * 0.5, 0]}><Model id="trophy" size={1.35} mat={CHROME} smooth /></group>
      <group position={[roll, 0, 1.4]} rotation={[0, 0, -(roll / 0.36)]}>
        <group position={[0, 0.36, 0]} rotation={[0, 0, 0]}><Model id="tire" size={0.72} position={[0, -0.36, 0]} tint={keep} /></group>
      </group>
      <Model id="tyres" size={1.1} position={[-2.0, 0, -1.6]} tint={keep} />
      <Model id="tyres" size={1.1} position={[2.0, 0, -1.6]} tint={keep} />
      <Contact at={[-2.0, 0, -1.6]} r={0.8} />
      <Contact at={[2.0, 0, -1.6]} r={0.8} />
    </group>
  );
};
const Ferrari: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <group rotation={[0, 0.6 + t * 0.28, 0]}>
      <Model id="turntable" size={4.6} fit="w" mat={CHROME} smooth />
      <Model id="car" size={3.8} fit="w" tint={carRed} position={[0, TT(4.6), 0]} />
    </group>
    <Contact r={3.1} />
  </group>
);
const YEARS_AT = [43.6, 44.3, 45.0, 45.7, 46.4];
export { YEARS_AT };
const Beruntun: React.FC<{ t: number }> = ({ t }) => (
  <group>
    {YEARS_AT.map((a, i) => {
      const x = -1.6 + i * 0.8, k = popK(t, a);
      return (
        <group key={i}>
          <Plinth at={[x, 0, 0]} r={0.3} h={0.18 + i * 0.06} />
          <group position={[x, 0.18 + i * 0.06, 0]} scale={Math.max(0.001, k)} rotation={[0, t * 0.6 + i, 0]}><Model id="trophy" size={1.0} mat={CHROME} smooth /></group>
        </group>
      );
    })}
  </group>
);
const Puncak: React.FC<{ t: number }> = ({ t }) => {
  const x = lerp(4.5, 0.2, ease((t - 47.9) / 5));
  const k = popK(t, 55.9);
  return (
    <group>
      <Model id="flag" size={2.5} position={[1.6, 0, -0.9]} rotation={[0, -0.5 + Math.sin(t * 2.1) * 0.05, 0]} tint={keep} />
      <Contact at={[1.6, 0, -0.9]} r={0.7} />
      <group position={[x, 0, 0.2]} rotation={[0, -Math.PI / 2 + 0.6, 0]}>
        <Model id="car" size={3.9} fit="w" tint={carRed} />
        <Contact r={2.9} />
      </group>
      <Plinth at={[-1.7, 0, -1.1]} r={0.42} h={0.3} />
      <group position={[-1.7, 0.3, -1.1]} scale={Math.max(0.001, k)} rotation={[0, t * 0.6, 0]}><Model id="trophy" size={1.3} mat={CHROME} smooth /></group>
    </group>
  );
};
const Angka: React.FC<{ t: number }> = ({ t }) => {
  const steps: { x: number; n: number; a: number }[] = [{ x: 0, n: 10, a: 59.8 }, { x: -1.25, n: 6, a: 67.1 }, { x: 1.25, n: 4, a: 69.1 }];
  const h = TT(1.3);
  return (
    <group>
      {steps.map((s, i) => (
        <group key={i} position={[s.x, 0, 0]}>
          {Array.from({ length: s.n }, (_, j) => <Model key={j} id="turntable" size={1.3} fit="w" mat={CHROME} position={[0, j * h, 0]} rotation={[0, j * 0.4, 0]} />)}
          <Contact r={1.1} />
          <group position={[0, s.n * h, 0]} scale={Math.max(0.001, popK(t, s.a))} rotation={[0, t * 0.5 + i, 0]}><Model id="trophy" size={i === 0 ? 1.25 : 0.95} mat={CHROME} smooth /></group>
        </group>
      ))}
      <Model id="tyres" size={1.0} position={[-2.6, 0, -1.6]} tint={keep} />
      <Model id="tyres" size={1.0} position={[2.6, 0, -1.6]} tint={keep} />
      <Model id="tire" size={0.7} position={[-0.9, 0, -2.4]} rotation={[0, 0.3, 0]} tint={keep} />
      <Model id="tire" size={0.7} position={[0.9, 0, -2.4]} rotation={[0, -0.3, 0]} tint={keep} />
    </group>
  );
};
const Hamilton: React.FC<{ t: number }> = ({ t }) => {
  const lift = seg(t, 80.1, 81.0) - seg(t, 81.6, 82.4);
  const spin = t * 0.45 + seg(t, 80.1, 81.4) * Math.PI * 2;
  return (
    <group>
      <Plinth at={[0, 0, 0]} r={0.75} h={0.95} />
      <group position={[0, 0.95 + lift * 0.45, 0]} rotation={[0, spin, 0]}><Model id="helmet" size={1.15} mat={CHROME} smooth /></group>
      <Model id="tyres" size={1.1} position={[-1.9, 0, -1.5]} tint={keep} />
      <Model id="tyres" size={1.1} position={[1.9, 0, -1.5]} tint={keep} />
      <Model id="tyres" size={1.1} position={[-1.2, 0, -2.6]} rotation={[0, 0.7, 0]} tint={keep} />
      <Contact at={[-1.9, 0, -1.5]} r={0.8} />
      <Contact at={[1.9, 0, -1.5]} r={0.8} />
      <group position={[0, 0, -4.2]} rotation={[0, Math.PI / 2 + 0.2, 0]} visible={t > 82}>
        <Model id="car" size={4.6} fit="w" tint={carWhite} />
        <Contact r={2.8} />
      </group>
    </group>
  );
};
const Payoff: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <mesh position={[0, 0.25, -1.0]} castShadow receiveShadow material={PLINTH}><boxGeometry args={[4.1, 0.5, 0.9]} /></mesh>
    <mesh position={[0, 0.5, -0.55]} material={CHROME}><boxGeometry args={[4.1, 0.03, 0.03]} /></mesh>
    <Contact at={[0, 0, -1.0]} r={2.8} />
    {Array.from({ length: 7 }, (_, i) => {
      const x = -1.68 + i * 0.56;
      return (
        <group key={i}>
          <group position={[x, 0.5, -1.0]} rotation={[0, t * 0.4 + i, 0]}><Model id="trophy" size={0.75} mat={CHROME} smooth /></group>
          <group position={[x, 0, 0.75]} scale={Math.max(0.001, popK(t, 91.4 + i * 0.07))} rotation={[0, -t * 0.4 - i, 0]}><Model id="trophy" size={0.75} mat={CHROME} smooth /></group>
          <Contact at={[x, 0, 0.75]} r={0.32} />
        </group>
      );
    })}
  </group>
);

const SHOTS: Record<ShotId, React.FC<{ t: number }>> = { hook: Hook, debut: Debut, benetton: Benetton, ferrari: Ferrari, beruntun: Beruntun, puncak: Puncak, angka: Angka, hamilton: Hamilton, payoff: Payoff };

export const World: React.FC<{ t: number; width: number; height: number }> = ({ t, width, height }) => {
  const id = shotAt(t);
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: THREE.PCFShadowMap }}
      dpr={1}
      gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ fov: 38, position: [0, 1.6, 7], near: 0.05, far: 900 }}
    >
      <Env />
      <Rig t={t} />
      <SkyDome />
      <fog attach="fog" args={["#1A2470", 14, 48]} />
      <hemisphereLight args={["#CFEAFF", "#1A2A6E", 0.55]} />
      <directionalLight position={[4, 8, 5]} intensity={3.1} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-7} shadow-camera-right={7} shadow-camera-top={7} shadow-camera-bottom={-7} shadow-camera-near={1} shadow-camera-far={30} />
      <directionalLight position={[-5, 4, -6]} intensity={1.3} color={C.cyan} />
      <directionalLight position={[6, 3, -5]} intensity={1.1} color="#FF4FD8" />
      <pointLight position={[3, 2.5, 3]} intensity={6} distance={12} color={C.pink} />
      <Stage />
      {(Object.keys(SHOTS) as ShotId[]).map((k) => {
        const S = SHOTS[k];
        const tt = clamp(t, CUTS[k][0], Math.min(CUTS[k][1], 120));
        return <group key={k} visible={k === id}><S t={tt} /></group>;
      })}
    </ThreeCanvas>
  );
};
