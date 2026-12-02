// EP63 3D world (HISTORYMAP, DOCUMENTARY_WARM): GLB pitch, stadium, padlocked goal, empty desk and players tunnel.
// Five 3D shots share one canvas; each is mounted once and toggled by `visible`, so models load once.
// Camera, prop motion and lights are pure functions of t (seconds).
import React, { useLayoutEffect, useMemo } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { Model } from "./Model.tsx";
import { C, CUTS, IS3D, ShotId, clamp, ease, lerp, outBack, seg, shotAt } from "./lib.tsx";

type V3 = [number, number, number];

// ---- materials and tints (module level: stable references for Model memo)
const GROUND = new THREE.MeshStandardMaterial({ color: "#2B2117", roughness: 0.95 });
const LINE = new THREE.MeshStandardMaterial({ color: "#F4F1E8", roughness: 0.6, emissive: "#3A3A30" });
const FROST = new THREE.MeshStandardMaterial({ color: "#B9C8D8", roughness: 0.4, transparent: true, opacity: 0, depthWrite: false });
const WALL = new THREE.MeshStandardMaterial({ color: "#4E3C2C", roughness: 0.95 });
const FLOOR = new THREE.MeshStandardMaterial({ color: "#3A2818", roughness: 0.62, metalness: 0.05 });
const GOLD = new THREE.MeshStandardMaterial({ color: C.gold, metalness: 0.8, roughness: 0.3, emissive: "#3A2A06" });
// round 2: darker, matte turf (was 1.05 / env 0.6: grass read overexposed)
const turf = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 0.35; m.roughness = 1; m.color.multiplyScalar(0.68); };
const wood = (m: THREE.MeshStandardMaterial) => { m.metalness = 0; m.roughness = 0.78; m.envMapIntensity = 0.3; m.color.multiplyScalar(0.55); };
const clockT = (m: THREE.MeshStandardMaterial) => { m.metalness = 0.15; m.roughness = 0.55; m.envMapIntensity = 0.6; };
const kitT = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 0.5; m.roughness = Math.max(m.roughness, 0.7); };
const rivalT = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 0.4; m.roughness = Math.max(m.roughness, 0.7); m.color.multiplyScalar(0.55); };
const keep = (m: THREE.MeshStandardMaterial) => { m.envMapIntensity = 0.9; };
const steel = (m: THREE.MeshStandardMaterial) => { m.metalness = Math.max(m.metalness, 0.6); m.roughness = Math.min(m.roughness, 0.4); m.envMapIntensity = 1.2; };

// ---- warm documentary environment (exposure 1, env 0.55)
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
const SKY: [number, string][] = [[-1, "#120C08"], [-0.05, "#2A1A10"], [0.02, "#7A4A22"], [0.12, "#3A2A2A"], [0.4, "#14203A"], [1, C.nightDeep]];
const ENV_SKY: [number, string][] = [[-1, "#3A2A1C"], [-0.05, "#8A6A48"], [0.03, "#F2C98A"], [0.25, "#9AA6B8"], [1, "#3A4A66"]];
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
    panel(12, 4, "#FFE2B0", [0, 14, 6], 2.2);
    panel(2.4, 12, "#FFD49A", [-13, 4, 6], 1.6);
    panel(2.2, 12, "#BFD0FF", [12, 3, -6], 1.2);
    const pm = new THREE.PMREMGenerator(gl);
    const tex = pm.fromScene(es, 0.03).texture;
    scene.environment = tex;
    scene.environmentIntensity = 0.55;
    gl.toneMapping = THREE.ACESFilmicToneMapping;
    gl.toneMappingExposure = 1;
    return () => { tex.dispose(); pm.dispose(); };
  }, [gl, scene]);
  return null;
};
const SkyDome: React.FC = () => {
  const geo = useMemo(() => gradientSphere(400, SKY), []);
  return <mesh geometry={geo}><meshBasicMaterial vertexColors side={THREE.BackSide} fog={false} depthWrite={false} /></mesh>;
};

// ---- per-shot fog (near, far, color)
const FOG: Record<ShotId, [number, number, string]> = {
  hook: [30, 120, "#1A140E"], reims: [30, 120, "#1A140E"], t1958: [30, 120, "#1A140E"],
  luka: [18, 70, "#1E1914"], angin: [12, 62, "#1A1610"], jeddah: [30, 120, "#121A28"],
  fog: [1.5, 13, "#3E4652"], pola: [1.5, 13, "#3E4652"], desk: [6, 22, "#1A120B"], pintu: [9, 50, "#221C18"],
};
const FogCtl: React.FC<{ t: number }> = ({ t }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    const id = shotAt(t);
    let [n, f, c] = FOG[id];
    if (id === "luka") { const k = seg(t, 36.9, 40); n = lerp(n, 6, k); f = lerp(f, 34, k); c = k > 0.5 ? "#2A3038" : c; }
    if (!(scene.fog instanceof THREE.Fog)) scene.fog = new THREE.Fog(c, n, f);
    const fg = scene.fog as THREE.Fog;
    fg.near = n; fg.far = f; fg.color.set(c);
  });
  return null;
};

// ---- camera: keyframes per shot, eased between keys; small push-in on top
type Key = { t: number; p: V3; l: V3; fov?: number };
const CAM: Record<ShotId, Key[]> = {
  hook: [{ t: 0, p: [0, 20, 6], l: [0, 0, 0] }, { t: 5, p: [0, 20, 6], l: [0, 0, 0] }],
  reims: [{ t: 0, p: [0, 20, 6], l: [0, 0, 0] }, { t: 5, p: [0, 20, 6], l: [0, 0, 0] }],
  t1958: [{ t: 0, p: [0, 20, 6], l: [0, 0, 0] }, { t: 5, p: [0, 20, 6], l: [0, 0, 0] }],
  luka: [
    { t: 29.1, p: [0, 27, 2.5], l: [0, 0, -0.5], fov: 50 },
    { t: 33.4, p: [0, 22, 9], l: [0, 0, -1.5], fov: 50 },
    { t: 34.9, p: [3.2, 3.4, -1.5], l: [0, 1.0, -11], fov: 46 },
    { t: 38.5, p: [1.8, 2.3, -4.6], l: [0, 1.0, -11.6], fov: 46 },
    { t: 44.8, p: [-1.2, 1.9, -5.4], l: [0, 1.0, -11.6], fov: 46 },
  ],
  // round 2: stadium reveal, then a hard cut (equal t) to the beaten keeper and the ball in the net
  angin: [
    { t: 44.82, p: [0, 1.6, 22], l: [0, 2.6, 4], fov: 50 },
    { t: 50.6, p: [-5.5, 5.5, 15], l: [0, 1.6, -2], fov: 50 },
    { t: 50.6, p: [2.6, 1.45, -5.2], l: [-0.1, 1.0, -11.4], fov: 46 },
    { t: 56.84, p: [1.5, 1.25, -6.6], l: [0, 1.0, -11.6], fov: 46 },
  ],
  jeddah: [{ t: 0, p: [0, 20, 6], l: [0, 0, 0] }, { t: 5, p: [0, 20, 6], l: [0, 0, 0] }],
  fog: [{ t: 65.9, p: [0.6, 1.5, 3.2], l: [0, 1.2, -1], fov: 46 }, { t: 67.98, p: [0.2, 2.4, 13], l: [0, 1.2, -1], fov: 46 }],
  pola: [{ t: 67.98, p: [0.2, 2.4, 13], l: [0, 1.2, -1], fov: 46 }, { t: 70, p: [0.2, 2.4, 13], l: [0, 1.2, -1], fov: 46 }],
  desk: [{ t: 78.45, p: [2.2, 1.9, 4.2], l: [0, 0.9, -0.6], fov: 44 }, { t: 83.55, p: [1.0, 1.55, 3.0], l: [0, 1.0, -0.6], fov: 44 }],
  // round 2: three shots (hard cuts): tunnel + ball, coach on the touchline, low ball on the centre spot
  pintu: [
    { t: 83.55, p: [0, 1.55, 21.5], l: [0, 1.6, 0], fov: 52 },
    { t: 88.4, p: [0, 1.5, 18.6], l: [0, 1.4, 0], fov: 52 },
    { t: 88.4, p: [-3.9, 1.35, 4.4], l: [-6.9, 1.15, 0.9], fov: 46 },
    { t: 93.4, p: [-4.4, 1.3, 3.6], l: [-6.9, 1.15, 0.9], fov: 46 },
    { t: 93.4, p: [0.5, 0.42, 2.6], l: [0, 0.55, -6], fov: 50 },
    { t: 101.8, p: [0.2, 0.9, 4.4], l: [0, 1.0, -7], fov: 50 },
  ],
};
export const camAt = (t: number) => {
  const id = shotAt(t);
  const ks = CAM[id];
  let i = 0;
  while (i < ks.length - 2 && t > ks[i + 1].t) i++;
  const a = ks[i], b = ks[Math.min(i + 1, ks.length - 1)];
  const k = b.t > a.t ? ease((t - a.t) / (b.t - a.t)) : 0;
  const mix = (u: V3, v: V3): V3 => [lerp(u[0], v[0], k), lerp(u[1], v[1], k), lerp(u[2], v[2], k)];
  return { p: mix(a.p, b.p), l: mix(a.l, b.l), fov: lerp(a.fov ?? 46, b.fov ?? 46, k) };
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

// ---- shared pieces
const useShadowTex = () => useMemo(() => {
  const cv = document.createElement("canvas");
  cv.width = cv.height = 128;
  const g = cv.getContext("2d")!;
  const r = g.createRadialGradient(64, 64, 0, 64, 64, 64);
  r.addColorStop(0, "rgba(10,7,4,0.8)");
  r.addColorStop(0.5, "rgba(10,7,4,0.4)");
  r.addColorStop(1, "rgba(10,7,4,0)");
  g.fillStyle = r;
  g.fillRect(0, 0, 128, 128);
  return new THREE.CanvasTexture(cv);
}, []);
const Contact: React.FC<{ at?: V3; r: number; o?: number }> = ({ at = [0, 0, 0], r, o = 1 }) => {
  const tex = useShadowTex();
  return (
    <mesh position={[at[0], at[1] + 0.012, at[2]]} rotation={[-Math.PI / 2, 0, 0]} renderOrder={1}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={tex} transparent opacity={o} depthWrite={false} />
    </mesh>
  );
};
const Line: React.FC<{ at: V3; w: number; d: number }> = ({ at, w, d }) => (
  <mesh position={[at[0], 0.07, at[2]]} rotation={[-Math.PI / 2, 0, 0]} material={LINE}><planeGeometry args={[w, d]} /></mesh>
);
/** Pitch half: turf tiles (4 m) on one side of x = 0, with its white lines. side -1 = left, +1 = right. */
const Half: React.FC<{ side: 1 | -1 }> = ({ side }) => (
  <group>
    {[0, 1].map((c) => [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5].map((r) => (
      <Model key={`${c}${r}`} id="turf-pitch-tile-aca1ef" size={4} fit="w" position={[side * (2 + c * 4), 0, r * 4]} tint={turf} />
    )))}
    <Line at={[side * 7.9, 0, 0]} w={0.12} d={24} />
    {[-11.9, 11.9].map((z) => <Line key={z} at={[side * 4, 0, z]} w={8} d={0.12} />)}
    <Line at={[side * 0.06, 0, 0]} w={0.12} d={24} />
    {[-1, 1].map((e) => (
      <group key={e}>
        <Line at={[side * 2.2, 0, e * 9.6]} w={0.12} d={4.6} />
        <Line at={[side * 1.1, 0, e * 7.3]} w={2.2} d={0.12} />
      </group>
    ))}
    <mesh position={[0, 0.07, 0]} rotation={[-Math.PI / 2, 0, side > 0 ? 0 : Math.PI]} material={LINE}><ringGeometry args={[2.6, 2.72, 64, 1, -Math.PI / 2, Math.PI]} /></mesh>
  </group>
);
const Ground: React.FC = () => <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} receiveShadow material={GROUND}><planeGeometry args={[400, 400]} /></mesh>;

/** Stadium bowl around a 16 x 24 pitch: stands + roofs on both long sides, hoardings, floodlights, goals. */
const Stadium: React.FC<{ glow: number }> = ({ glow }) => (
  <group>
    <Half side={-1} />
    <Half side={1} />
    {[-1, 1].map((s) => (
      <group key={s}>
        {Array.from({ length: 16 }, (_, i) => {
          const z = -11.25 + i * 1.5;
          return (
            <group key={i}>
              <Model id="bleacher-stand-run-1627c2" size={4.5} position={[s * 12.2, 0, z]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} tint={keep} />
              <Model id="stand-roof-run-cfd457" size={11.3} position={[s * 13.4, 0, z]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} tint={steel} />
            </group>
          );
        })}
        {Array.from({ length: 18 }, (_, i) => (
          <Model key={i} id="advertising-hoarding-run-efe4bc" size={1.0} position={[s * 8.7, 0, -10.2 + i * 1.2]} rotation={[0, s > 0 ? -Math.PI / 2 : Math.PI / 2, 0]} tint={keep} />
        ))}
        {[-1, 1].map((e) => <Model key={e} id="floodlight-mast-4482be" size={22} position={[s * 15, 0, e * 15]} rotation={[0, Math.atan2(-s, -e), 0]} tint={steel} />)}
        <Model id="match-goal-a98b60" size={2.56} position={[0, 0, s * 12]} rotation={[0, s > 0 ? Math.PI : 0, 0]} tint={keep} />
      </group>
    ))}
    {[-1, 1].map((s) => [-1, 1].map((e) => (
      <spotLight key={`${s}${e}`} position={[s * 14, 21, e * 14]} target-position={[0, 0, 0]} angle={0.55} penumbra={0.6} intensity={glow * 900} distance={70} decay={1.4} color="#FFF1D6" />
    )))}
  </group>
);

// ---- shots
const Luka: React.FC<{ t: number }> = ({ t }) => {
  const sp = ease(seg(t, 31.1, 33.3));
  const lock = outBack(clamp((t - 36.9) / 0.55));
  FROST.opacity = 0.55 * seg(t, 36.9, 39.5);
  return (
    <group>
      <Ground />
      <group position={[-sp * 1.8, 0, 0]} rotation={[0, 0, sp * 0.02]}><Half side={-1} /></group>
      <group position={[sp * 1.8, 0, 0]} rotation={[0, 0, -sp * 0.02]}><Half side={1} /></group>
      <mesh position={[0, 0.09, 0]} rotation={[-Math.PI / 2, 0, 0]} material={FROST}><planeGeometry args={[22, 26]} /></mesh>
      <group position={[0, 0, -11.9]}>
        <Model id="football-goal-78fee1" size={2.2} position={[0, 0, 0]} tint={keep} />
        <Contact r={3} o={0.6} />
        <group visible={t > 36.85}>
          <group position={[0, 1.0 + (1 - lock) * 2.5, 0.35]} rotation={[0, 0, 0.08]}>
            <Model id="anchor-chain-run-d58343" size={2.6} fit="w" rotation={[0, 0, Math.PI / 2]} tint={steel} />
          </group>
          <group position={[0, 0.62 + (1 - lock) * 3, 0.5]} scale={Math.max(0.001, lock)}>
            <Model id="chest-padlock-7dc32e" size={0.9} tint={steel} />
          </group>
        </group>
      </group>
    </group>
  );
};
const Figure: React.FC<{ id: string; at: V3; h?: number; H?: number; clip?: string; t: number; tint?: (m: THREE.MeshStandardMaterial) => void }> = ({ id, at, h = 0, H = 1.78, clip = "Idle", t, tint = kitT }) => (
  <group position={at} rotation={[0, h, 0]}>
    <Model id={id} size={H} clip={clip} time={t} tint={tint} />
    <Contact r={0.45} o={0.75} />
  </group>
);
const MBall: React.FC<{ at: V3; spin?: number }> = ({ at, spin = 0 }) => (
  <group position={at} rotation={[spin, 0.4, 0]}><Model id="match-ball-0e675d" size={0.22} position={[0, -0.11, 0]} tint={kitT} /></group>
);
const Angin: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Stadium glow={0.12 + 0.88 * seg(t, 45.4, 46.6)} />
    {/* after the cut: the keeper turns to the net, the ball lies in it; a rival celebrates further back */}
    <group visible={t >= 50.6}>
      <Figure id="goalkeeper-10017a" at={[0.35, 0, -10.7]} h={Math.PI + 0.25} t={t} />
      <MBall at={[0.75, 0.11, -12.55]} />
      <Contact at={[0.75, 0, -12.55]} r={0.25} o={0.8} />
      <Figure id="outfield-player-2b742a" at={[-3.4, 0, -8.2]} h={0.9} clip="Cheer" t={t} tint={rivalT} />
    </group>
  </group>
);
const FogGoal: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Ground />
    <Half side={-1} />
    <Half side={1} />
    <Model id="match-goal-a98b60" size={2.56} position={[0, 0, -1.2]} tint={keep} />
    <Contact at={[0, 0, -1.2]} r={4} o={0.5} />
    {/* round 2 subject: one player, back to camera, before the goal in the fog; the ball rests at his feet */}
    <Figure id="outfield-player-2b742a" at={[0.85, 0, 0.35]} h={Math.PI - 0.15} t={t} />
    <MBall at={[0.2, 0.11, 0.75]} />
    <Contact at={[0.2, 0, 0.75]} r={0.22} o={0.8} />
  </group>
);
const Desk: React.FC<{ t: number }> = ({ t }) => {
  const k = seg(t, 79.2, 82.5);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow material={FLOOR}><planeGeometry args={[30, 30]} /></mesh>
      <mesh position={[0, 4, -2.2]} receiveShadow material={WALL}><planeGeometry args={[30, 8]} /></mesh>
      <Model id="office-desk-021eb3" size={0.78} position={[0, 0, -0.9]} tint={wood} />
      <Contact at={[0, 0, -0.9]} r={1.3} o={0.7} />
      <group position={[0.55 + k * 0.35, 0, 0.15 + k * 0.45]} rotation={[0, Math.PI + 0.35 + k * 0.6, 0]}>
        <Model id="office-chair-7c9874" size={1.0} tint={wood} />
      </group>
      <Contact at={[0.7, 0, 0.4]} r={0.6} o={0.6} />
      <Model id="wall-clock-05f8ff" size={1.1} position={[-1.15, 0.95, -2.15]} tint={clockT} />
      <mesh position={[0.45, 0.8, -0.75]} rotation={[0, 0.4, 0]} material={GOLD}><boxGeometry args={[0.38, 0.06, 0.12]} /></mesh>
      <pointLight position={[0.6, 2.1, 0.4]} intensity={9} distance={7} color="#FFC27A" castShadow />
      <spotLight position={[-2.5, 2.4, -1.2]} target-position={[0, 0.8, -0.9]} angle={0.5} penumbra={0.8} intensity={14} distance={8} color="#FFB06A" />
    </group>
  );
};
const Pintu: React.FC<{ t: number }> = ({ t }) => {
  const roll = clamp((t - 85.2) / 3.2);
  const z = lerp(13.4, 8.6, ease(roll));
  const walk = seg(t, 93.6, 101.8);
  return (
    <group>
      <Ground />
      <Stadium glow={1} />
      <Model id="players-tunnel-4a210b" size={3.6} position={[0, 0, 15.2]} rotation={[0, Math.PI, 0]} tint={keep} />
      {/* shot A (to 88.4): the ball rolls out of the tunnel */}
      <group visible={t < 88.4}>
        <MBall at={[0.6, 0.11, z]} spin={-z / 0.11} />
        <Contact at={[0.6, 0, z]} r={0.3} o={0.7} />
      </group>
      {/* shot B (88.4 to 93.4): the new coach on the touchline by the dugout (stylised catalog figure, no real face) */}
      <group visible={t >= 88.4 && t < 93.4}>
        <Figure id="touchline-manager-13a94b" at={[-6.9, 0, 0.9]} h={Math.PI / 2 + 0.5} clip={t < 90.6 ? "Idle" : "Point"} t={t} />
        <Model id="team-dugout-ddb70c" size={3.2} fit="w" position={[-8.0, 0, -2.6]} rotation={[0, Math.PI / 2, 0]} tint={keep} />
      </group>
      {/* shot C (93.4 on): ball on the centre spot, one player walks towards the far goal */}
      <group visible={t >= 93.4}>
        <MBall at={[0, 0.11, 0]} />
        <Contact r={0.24} o={0.85} />
        <Figure id="outfield-player-2b742a" at={[0.9, 0, -2.4 - walk * 4.2]} h={Math.PI} clip="Walk" t={t} />
      </group>
    </group>
  );
};

const SHOTS: Partial<Record<ShotId, React.FC<{ t: number }>>> = { luka: Luka, angin: Angin, fog: FogGoal, desk: Desk, pintu: Pintu };

export const World: React.FC<{ t: number; width: number; height: number }> = ({ t, width, height }) => {
  let id = shotAt(t);
  if (id === "pola" && t < CUTS.pola[0] + 0.45) id = "fog"; // S6 -> S7 crossfade: fog goal stays under the fading-in map
  const on = IS3D[id];
  return (
    <div style={{ position: "absolute", inset: 0, visibility: on ? "visible" : "hidden" }}>
      <ThreeCanvas
        width={width}
        height={height}
        shadows={{ type: THREE.PCFShadowMap }}
        dpr={1}
        gl={{ antialias: true, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
        camera={{ fov: 46, position: [0, 1.6, 7], near: 0.05, far: 900 }}
      >
        <Env />
        <Rig t={id === "fog" ? Math.min(t, CUTS.fog[1]) : t} />
        <FogCtl t={t} />
        <SkyDome />
        <hemisphereLight args={["#FFE6C2", "#2A1E14", id === "desk" ? 0.22 : 0.38]} />
        {/* round 2 (gold EP01 look): warm key from front-right, warm rim from behind, weak cool fill */}
        <directionalLight position={[6, 14, 8]} intensity={id === "angin" || id === "pintu" ? 1.5 : 2.0} color="#FFC98A" castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-camera-left={-16} shadow-camera-right={16} shadow-camera-top={16} shadow-camera-bottom={-16} shadow-camera-near={1} shadow-camera-far={60} />
        <directionalLight position={[-6, 4, -8]} intensity={0.3} color="#9FB4E0" />
        <directionalLight position={[-3, 5, -16]} intensity={id === "desk" ? 0.8 : 2.4} color="#FFAA5C" />
        {(Object.keys(SHOTS) as ShotId[]).map((k) => {
          const S = SHOTS[k]!;
          const tt = clamp(t, CUTS[k][0], Math.min(CUTS[k][1], 120));
          return <group key={k} visible={k === id}><S t={tt} /></group>;
        })}
      </ThreeCanvas>
    </div>
  );
};
