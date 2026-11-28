// EP40 world: a long planked lab table under a dusk-blue sky dome, round textured plinths (one per
// station), towering-cloud GLB with haze cards and a fresnel rim, instanced rain / salt grains,
// the seeding plane (GLB, no livery), camera-relative foreground wisps and the light rig.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { mergeVertices } from "three/examples/jsm/utils/BufferGeometryUtils.js";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { useSurface } from "../../core/materials/Surface.tsx";
import { surfaceProps, type SurfaceKind } from "../../core/materials/surfaces.ts";
import { PY } from "./cues.ts";
import { camDist, type Pose } from "./rig.ts";
import { clamp01 } from "./timing.ts";

export type V3 = [number, number, number];
export const rnd = (i: number, k = 0) => {
  const x = Math.sin(i * 12.9898 + k * 78.233) * 43758.5453;
  return x - Math.floor(x);
};

// ---- GLB geometry loader (first mesh's geometry, cached; holds the frame until drawn) ----------
const geoCache = new Map<string, Promise<THREE.BufferGeometry>>();
const loadGeo = (url: string) => {
  let p = geoCache.get(url);
  if (!p) {
    p = new Promise<THREE.BufferGeometry>((res, rej) =>
      new GLTFLoader().load(
        url,
        (g) => {
          let geo: THREE.BufferGeometry | null = null;
          g.scene.updateMatrixWorld(true);
          g.scene.traverse((o) => {
            if (!geo && o instanceof THREE.Mesh) geo = (o.geometry as THREE.BufferGeometry).clone().applyMatrix4(o.matrixWorld);
          });
          if (!geo) return rej(new Error("no mesh"));
          // smooth: drop normals/uvs, weld, recompute; centre xz, bottom at 0, unit max size
          const g2 = (geo as THREE.BufferGeometry).clone();
          g2.deleteAttribute("normal");
          g2.deleteAttribute("uv");
          const m = mergeVertices(g2, 1e-3);
          m.computeVertexNormals();
          m.computeBoundingBox();
          const b = m.boundingBox!;
          const c = b.getCenter(new THREE.Vector3());
          const s = b.getSize(new THREE.Vector3());
          m.translate(-c.x, -b.min.y, -c.z);
          m.scale(1 / Math.max(s.x, s.y, s.z), 1 / Math.max(s.x, s.y, s.z), 1 / Math.max(s.x, s.y, s.z));
          m.computeBoundingBox();
          res(m);
        },
        undefined,
        rej,
      ),
    );
    geoCache.set(url, p);
  }
  return p;
};
export const useGlbGeometry = (rel: string) => {
  const advance = useThree((s) => s.advance);
  const [geo, setGeo] = useState<THREE.BufferGeometry | null>(null);
  const hold = useRef<number | null>(null);
  const release = () => {
    if (hold.current !== null) continueRender(hold.current);
    hold.current = null;
  };
  useLayoutEffect(() => {
    let live = true;
    hold.current = delayRender(`Loading ${rel}`, { timeoutInMilliseconds: 60000 });
    loadGeo(staticFile(rel)).then(
      (g) => live && setGeo(g),
      (e) => {
        console.error(e);
        release();
      },
    );
    return () => {
      live = false;
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rel]);
  useLayoutEffect(() => {
    if (!geo) return;
    advance(performance.now()); // det-ok: redraw timestamp only; nothing animates from the R3F clock
    requestAnimationFrame(release);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [geo]);
  return geo;
};

// ---- haze texture (soft radial puff, canvas) -------------------------------------------------
let HAZE: THREE.CanvasTexture | null = null;
export const hazeTexture = () => {
  if (HAZE) return HAZE;
  const c = document.createElement("canvas");
  c.width = c.height = 256;
  const g = c.getContext("2d")!;
  for (let k = 0; k < 7; k++) {
    const x = 128 + (rnd(k, 1) - 0.5) * 90, y = 128 + (rnd(k, 2) - 0.5) * 60, r = 60 + rnd(k, 3) * 60;
    const gr = g.createRadialGradient(x, y, 0, x, y, r);
    gr.addColorStop(0, "rgba(255,255,255,0.55)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 256, 256);
  }
  HAZE = new THREE.CanvasTexture(c);
  HAZE.colorSpace = THREE.SRGBColorSpace;
  return HAZE;
};
const faceQuat = (p: V3, cam: V3) => {
  const o = new THREE.Object3D();
  o.position.set(...p);
  o.lookAt(cam[0], cam[1], cam[2]);
  return o.quaternion.clone();
};

/** Billboard haze card facing the camera. */
export const Haze: React.FC<{ at: V3; size: number; cam: V3; opacity: number; color?: string; fog?: boolean; order?: number }> = ({ at, size, cam, opacity, color = "#ffffff", fog = true, order = 0 }) => {
  const tex = useMemo(() => hazeTexture(), []);
  if (opacity <= 0.005) return null;
  return (
    <mesh position={at} quaternion={faceQuat(at, cam)} renderOrder={order}>
      <planeGeometry args={[size, size]} />
      <meshBasicMaterial map={tex} color={color} transparent opacity={opacity} depthWrite={false} fog={fog} toneMapped={false} />
    </mesh>
  );
};

// ---- cloud ------------------------------------------------------------------------------------
// Volumetric look without raymarching: a dimmed core mesh wrapped in three fbm-noise alpha shells
// (FrontSide, normal blending) that thin out toward the silhouette, a soft fresnel rim (normal
// blending, not additive) and edge wisp cards that break the outline.
const SHELL_VS = `varying vec3 vN; varying vec3 vV; varying vec3 vP;
void main(){ vP = position; vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const SHELL_FS = `uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uRim; uniform float uOp; uniform float uFreq; uniform float uCut; uniform float uSeed; uniform float uRimI;
varying vec3 vN; varying vec3 vV; varying vec3 vP;
float h(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
 return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x),mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x),mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for(int i=0;i<5;i++){ s += a*n3(p); p = p*2.03+vec3(1.7,9.2,3.1); a *= 0.5; } return s; }
void main(){
 vec3 N = normalize(vN); float ndv = clamp(dot(N, normalize(vV)),0.0,1.0);
 float fr = pow(1.0-ndv, 2.2);
 float n = fbm(vP*uFreq + vec3(uSeed*3.1, uSeed*1.7, 0.0));
 float a = smoothstep(uCut, uCut+0.34, n) * pow(ndv, 1.6) + fr*0.12*ndv;
 float sun = clamp(dot(N, normalize(vec3(0.45,0.85,0.4)))*0.5+0.5, 0.0, 1.0);
 vec3 c = mix(uShade, uLit, sun*(0.55+0.45*n));
 c = mix(c, uRim, fr*uRimI);
 gl_FragColor = vec4(c, clamp(a,0.0,1.0)*uOp);
}`;
const RIM_VS = `varying vec3 vN; varying vec3 vV;
void main(){ vec4 mv = modelViewMatrix * vec4(position,1.0); vN = normalize(normalMatrix*normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix*mv; }`;
const RIM_FS = `uniform vec3 uColor; uniform float uI; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1.0 - clamp(dot(normalize(vN), normalize(vV)),0.0,1.0), 3.0); gl_FragColor = vec4(uColor, f*uI); }`;
const SHELLS = [
  { s: 1.0, freq: 1.6, cut: 0.38, op: 0.85 },
  { s: 1.07, freq: 2.6, cut: 0.46, op: 0.6 },
  { s: 1.15, freq: 4.2, cut: 0.52, op: 0.42 },
];
const makeShell = (freq: number, cut: number, seed: number) =>
  new THREE.ShaderMaterial({
    vertexShader: SHELL_VS, fragmentShader: SHELL_FS, transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.NormalBlending,
    uniforms: {
      uLit: { value: new THREE.Color("#ffffff") }, uShade: { value: new THREE.Color("#8a9bb0") }, uRim: { value: new THREE.Color("#ffe2b8") },
      uOp: { value: 1 }, uFreq: { value: freq }, uCut: { value: cut }, uSeed: { value: seed }, uRimI: { value: 0.7 },
    },
  });

/** Towering cloud (GLB): dimmed core, fbm alpha shells, soft rim, haze + wisp cards. at = bottom centre. */
export const Cloud: React.FC<{ at: V3; size: number; cam: V3; dark?: number; tint?: string; opacity?: number; squash?: number; seed?: number; shadow?: boolean }> = ({
  at, size, cam, dark = 0, tint = "#ffffff", opacity = 1, squash = 0.8, seed = 1, shadow = true,
}) => {
  const geo = useGlbGeometry("models/cloud.glb");
  const mat = useMemo(() => new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 1, metalness: 0, emissive: new THREE.Color("#9fb4c8"), emissiveIntensity: 0.18, transparent: true }), []);
  const shells = useMemo(() => SHELLS.map((s, i) => makeShell(s.freq, s.cut, seed * 1.3 + i * 2.1)), [seed]);
  const rim = useMemo(
    () => new THREE.ShaderMaterial({ vertexShader: RIM_VS, fragmentShader: RIM_FS, uniforms: { uColor: { value: new THREE.Color("#ffe7c2") }, uI: { value: 1 } }, transparent: true, depthWrite: false, side: THREE.FrontSide, blending: THREE.NormalBlending }),
    [],
  );
  const base = new THREE.Color(tint).lerp(new THREE.Color("#58626e"), dark * 0.85);
  // core sits inside the shells, slightly darker so the noisy shells carry the surface
  mat.color.copy(base).multiplyScalar(0.82);
  mat.emissive.set(dark > 0.5 ? "#4a5866" : "#9fb4c8");
  mat.emissiveIntensity = 0.14 * (1 - dark * 0.6);
  mat.opacity = opacity;
  mat.depthWrite = opacity > 0.95;
  const lit = new THREE.Color(tint).lerp(new THREE.Color("#7d8794"), dark * 0.8);
  const shade = new THREE.Color(dark > 0.5 ? "#3c4652" : "#8193aa").lerp(new THREE.Color(tint), 0.15);
  shells.forEach((m, i) => {
    m.uniforms.uLit.value.copy(lit);
    m.uniforms.uShade.value.copy(shade);
    m.uniforms.uOp.value = SHELLS[i].op * opacity;
    m.uniforms.uRimI.value = 0.75 - dark * 0.45;
  });
  rim.uniforms.uI.value = (0.75 - dark * 0.4) * opacity;
  if (!geo || opacity <= 0.01) return null;
  const h = size * squash;
  const H = 0.95; // geometry height share after unit scale
  const hc = dark > 0.5 ? "#aab4c0" : tint;
  const wisps = [0, 1, 2, 3, 4, 5].map((i) => {
    const a = (i / 6) * Math.PI * 2 + rnd(seed, i) * 0.6;
    const yy = 0.15 + rnd(seed, i + 7) * 0.7;
    const rr = size * (0.5 - Math.abs(yy - 0.45) * 0.25);
    return <Haze key={i} at={[at[0] + Math.cos(a) * rr, at[1] + h * H * yy, at[2] + Math.sin(a) * rr * 0.7]} size={size * (0.38 + rnd(seed, i + 3) * 0.22)} cam={cam} opacity={0.3 * opacity * (1 - dark * 0.4)} color={hc} />;
  });
  return (
    <>
      <group position={at}>
        <mesh geometry={geo} material={mat} scale={[size * 0.96, h * 0.96, size * 0.96]} castShadow={shadow} receiveShadow />
        {SHELLS.map((s, i) => (
          <mesh key={i} geometry={geo} material={shells[i]} scale={[size * s.s, h * (1 + (s.s - 1) * 0.8), size * s.s]} position={[0, -0.02 * h * i, 0]} renderOrder={2 + i} />
        ))}
        <mesh geometry={geo} material={rim} scale={[size * 1.17, h * 1.13, size * 1.17]} position={[0, -0.03 * h, 0]} renderOrder={6} />
      </group>
      <Haze at={[at[0] - size * 0.32, at[1] + h * H * 0.42, at[2] + size * 0.32]} size={size * 0.95} cam={cam} opacity={0.26 * opacity * (1 - dark * 0.5)} color={hc} />
      <Haze at={[at[0] + (rnd(seed) - 0.5) * size * 0.3, at[1] + h * 0.05, at[2] + size * 0.38]} size={size * 1.1} cam={cam} opacity={(0.2 + dark * 0.25) * opacity} color={dark > 0.5 ? "#8994a2" : "#f3f6fa"} />
      {wisps}
    </>
  );
};

// ---- rain -----------------------------------------------------------------------------------
/** Instanced rain streaks in a box (centre xz, w x d), falling from top to bottom. */
export const Rain: React.FC<{ c: V3; w: number; d: number; top: number; bottom: number; t: number; amount: number; n?: number; speed?: number; len?: number; color?: string; seed?: number }> = ({
  c, w, d, top, bottom, t, amount, n = 260, speed = 7, len = 0.3, color = "#d6e8ff", seed = 3,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const H = top - bottom;
    const on = Math.floor(n * clamp01(amount));
    for (let i = 0; i < n; i++) {
      const x = c[0] + (rnd(i, seed) - 0.5) * w, z = c[2] + (rnd(i, seed + 1) - 0.5) * d;
      const sp = speed * (0.8 + 0.4 * rnd(i, seed + 2));
      const y = top - ((t * sp + rnd(i, seed + 3) * H) % H);
      o.position.set(x, y, z);
      o.scale.setScalar(i < on ? 1 : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [t, amount, c, w, d, top, bottom, n, speed, seed, o]);
  if (amount <= 0.01) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <boxGeometry args={[0.014, len, 0.014]} />
      <meshBasicMaterial color={color} transparent opacity={0.75} depthWrite={false} toneMapped={false} />
    </instancedMesh>
  );
};

// ---- salt grains dropped from the plane -------------------------------------------------------
/** Grains released along path(te) between a and b, falling until endY. */
export const SaltTrail: React.FC<{ path: (t: number) => V3; a: number; b: number; t: number; endY: number; n?: number; fall?: number; seed?: number; size?: number }> = ({
  path, a, b, t, endY, n = 120, fall = 1.6, seed = 7, size = 0.045,
}) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  const show = t >= a && t < b + 4;
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < n; i++) {
      const te = a + ((b - a) * i) / n;
      const age = t - te;
      const p = path(te);
      const y = p[1] - 0.15 - fall * age - 0.4 * age * age * 0.5;
      const alive = age >= 0 && y > endY;
      const spread = 0.08 + 0.22 * Math.min(1, age);
      o.position.set(p[0] - 0.35 + (rnd(i, seed) - 0.5) * spread, y, p[2] + (rnd(i, seed + 1) - 0.5) * spread);
      o.rotation.set(rnd(i, 4) * 6 + t * 2, rnd(i, 5) * 6 + t, 0);
      const fade = clamp01((y - endY) / 0.4);
      o.scale.setScalar(alive ? size * (0.7 + 0.6 * rnd(i, 6)) * fade : 0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  }, [t, a, b, n, fall, endY, seed, size, path, o]);
  if (!show) return null;
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false}>
      <boxGeometry args={[1, 1, 1]} />
      <meshStandardMaterial color="#fbfbf6" emissive="#fff6e0" emissiveIntensity={0.55} roughness={0.35} />
    </instancedMesh>
  );
};

// ---- plane ------------------------------------------------------------------------------------
/** Light aircraft heading +x (yaw from the GLB's +z nose). */
export const Plane: React.FC<{ at: V3; bank?: number; size?: number }> = ({ at, bank = 0, size = 1.5 }) => (
  <group position={at} rotation={[0, Math.PI / 2, 0]}>
    <group rotation={[0, 0, bank]}>
      <AssetModel src={staticFile("models/plane.glb")} size={size} polish="toyPlastic" tint="#e6e9ed" flat castShadow />
    </group>
  </group>
);

// ---- table, plinths, sky -----------------------------------------------------------------------
const useSurf = (kind: SurfaceKind, repeat: number | [number, number]) => {
  const s = useSurface(kind);
  return useMemo(() => (s ? surfaceProps(s, repeat, 1) : null), [s, repeat]);
};
// Ground changes per station (swapped while the camera is in transit) so no two scenes share a floor.
export type Ground = "city" | "lab" | "ocean" | "sea" | "island" | "slate";
export const groundAt = (t: number): Ground =>
  t < 8 ? "city" : t < 20.6 ? "slate" : t < 32.2 ? "ocean" : t < 35.4 ? "city" : t < 44.6 ? "lab" : t < 61.4 ? "sea" : t < 71.8 ? "island" : t < 82.4 ? "slate" : "city";
const WATER: Record<string, { color: string; emissive: string; rough: number }> = {
  ocean: { color: "#1d6f94", emissive: "#0d3a52", rough: 0.12 },
  sea: { color: "#123f66", emissive: "#081f36", rough: 0.22 },
  island: { color: "#2a8fb8", emissive: "#0f4a66", rough: 0.1 },
};
export const Floor: React.FC<{ t: number }> = ({ t }) => {
  const g = groundAt(t);
  const planks = useSurf("planks", 34);
  const asphalt = useSurf("asphalt", 40);
  const conc = useSurf("concrete", 30);
  const w = WATER[g];
  const surf = g === "lab" ? planks : g === "city" ? asphalt : g === "slate" ? conc : null;
  const color = g === "lab" ? "#c7a888" : g === "city" ? "#6b6f75" : g === "slate" ? "#9aa6b2" : w.color;
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -6]} receiveShadow>
      <planeGeometry args={[140, 140]} />
      {w ? (
        <meshPhysicalMaterial key={g} color={w.color} emissive={w.emissive} emissiveIntensity={0.5} roughness={w.rough} metalness={0.05} clearcoat={1} clearcoatRoughness={0.08} />
      ) : (
        <meshStandardMaterial key={g + (surf ? "r" : "w")} color={color} {...(surf ?? { roughness: 0.8 })} />
      )}
    </mesh>
  );
};
export const Plinth: React.FC<{ at: [number, number]; kind: SurfaceKind; r?: number; tint?: string; half?: "l" | "r" }> = ({ at, kind, r = 4.5, tint = "#ffffff", half }) => {
  const p = useSurf(kind, 3);
  const th0 = half === "r" ? 0 : half === "l" ? Math.PI : 0;
  const thL = half ? Math.PI : Math.PI * 2;
  return (
    <group position={[at[0], 0, at[1]]}>
      <mesh position={[0, PY / 2, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[r, r * 1.02, PY, 72, 1, false, th0, thL]} />
        <meshStandardMaterial key={p ? "r" : "w"} color={tint} {...(p ?? { roughness: 0.85 })} />
      </mesh>
      {half ? null : (
        <mesh position={[0, PY, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r, 0.045, 10, 96]} />
          <meshStandardMaterial color="#c9a04a" metalness={0.85} roughness={0.3} />
        </mesh>
      )}
    </group>
  );
};

const SKY_VS = `varying vec3 vW; void main(){ vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`;
const SKY_FS = `uniform vec3 uTop; uniform vec3 uHor; uniform vec3 uGlow; varying vec3 vW;
void main(){ vec3 d = normalize(vW - cameraPosition); float h = clamp(d.y*1.6+0.1,0.0,1.0);
 vec3 c = mix(uHor, uTop, pow(h,0.8)); float g = pow(max(dot(d, normalize(vec3(0.55,0.25,-0.8))),0.0), 6.0);
 gl_FragColor = vec4(c + uGlow*g*0.6, 1.0); }`;
export const SkyDome: React.FC<{ cam: V3; top?: string; hor?: string }> = ({ cam, top = "#1d2c3e", hor = "#6a8299" }) => {
  const mat = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: SKY_VS, fragmentShader: SKY_FS, side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { uTop: { value: new THREE.Color("#1d2c3e") }, uHor: { value: new THREE.Color("#6a8299") }, uGlow: { value: new THREE.Color("#ffb46a") } },
      }),
    [],
  );
  mat.uniforms.uTop.value.set(top);
  mat.uniforms.uHor.value.set(hor);
  return (
    <mesh position={cam} material={mat} renderOrder={-10}>
      <sphereGeometry args={[150, 32, 16]} />
    </mesh>
  );
};

// ---- light rig ----------------------------------------------------------------------------------
export const LightRig: React.FC<{ pose: Pose; fog: string }> = ({ pose, fog }) => {
  const d = camDist(pose);
  const tg = pose.target;
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(tg[0], 0, tg[2]);
  target.updateMatrixWorld();
  const dir = [0.55, 0.85, 0.5];
  const L = Math.hypot(dir[0], dir[1], dir[2]);
  const far = 30;
  const kp: V3 = [tg[0] + (dir[0] / L) * far, (dir[1] / L) * far, tg[2] + (dir[2] / L) * far];
  const ext = Math.max(4, d * 0.85);
  return (
    <>
      <primitive object={target} />
      <directionalLight
        position={kp} target={target} color="#ffe0b6" intensity={2.6} castShadow
        shadow-mapSize={[2048, 2048]} shadow-bias={-0.0004} shadow-normalBias={0.02}
        shadow-camera-left={-ext} shadow-camera-right={ext} shadow-camera-top={ext} shadow-camera-bottom={-ext}
        shadow-camera-near={1} shadow-camera-far={80}
      />
      <hemisphereLight args={["#c4d8ee", "#4a3a2a", 1.0]} />
      <directionalLight position={[tg[0] - 8, 6, tg[2] - 10]} color="#8fb4e0" intensity={1.3} />
      <fog attach="fog" args={[fog, d * 1.3 + 6, d * 3.2 + 26]} />
    </>
  );
};

// ---- foreground wisps (camera space, every scene) -------------------------------------------------
export const Foreground: React.FC<{ pose: Pose; t: number; amount?: number }> = ({ pose, t, amount = 1 }) => {
  const P = pose.pos, T = pose.target;
  const f = [T[0] - P[0], T[1] - P[1], T[2] - P[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  let r = [-f[2], 0, f[0]];
  const rl = Math.hypot(r[0], r[2]) || 1;
  r = [r[0] / rl, 0, r[2] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const D = 1.4;
  const th = Math.tan(((pose.fov * Math.PI) / 180) / 2) * D;
  const at = (sx: number, sy: number): V3 => [P[0] + f[0] * D + r[0] * sx * th * 0.5625 + u[0] * sy * th, P[1] + f[1] * D + r[1] * sx * th * 0.5625 + u[1] * sy * th, P[2] + f[2] * D + r[2] * sx * th * 0.5625 + u[2] * sy * th];
  const dx = Math.sin(t * 0.21) * 0.12;
  return (
    <>
      <Haze at={at(-1.05 + dx, 0.62)} size={th * 1.25} cam={P} opacity={0.3 * amount} fog={false} order={20} />
      <Haze at={at(1.0 - dx, -0.5)} size={th * 1.4} cam={P} opacity={0.26 * amount} fog={false} order={20} />
    </>
  );
};
