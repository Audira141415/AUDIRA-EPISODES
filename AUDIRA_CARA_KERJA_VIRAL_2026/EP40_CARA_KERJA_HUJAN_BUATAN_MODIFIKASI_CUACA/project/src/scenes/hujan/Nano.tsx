// EP40 NANOFORGE world: dark microscopy void, glowing droplets, salt and silver-iodide lattices,
// rim-lit clouds. One space per shot (100 units apart on x); only the active shot is mounted.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { staticFile } from "remotion";
import * as THREE from "three";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { WetFloor } from "../../core/polish/Drei.tsx";
import { NANO_PALETTE as NP } from "../../kits/nanoforge/lib/palette.ts";
import { CUE } from "./cues.ts";
import { camDist, shotAt, type Pose } from "./rig.ts";
import { clamp01, easeInCubic, easeOutCubic, ss } from "./timing.ts";
import { Haze, rnd, type V3 } from "./World.tsx";

const glow = (hex: string, k: number) => new THREE.Color(hex).multiplyScalar(k);
const lerp3 = (a: V3, b: V3, k: number): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ---- map anchors (S4) and gauge anchors (S6), shared with the HUD -------------------------------
const MX = 400, MS = 0.5;
export const mapXZ = (lon: number, lat: number): V3 => [MX + (lon - 105) * MS, 0.15, -(lat + 1.5) * MS];
export const PINS = {
  riau: mapXZ(101.4, 0.5),
  batam: mapXZ(104.0, 1.1),
  jakarta: mapXZ(106.8, -6.2),
};
export const GAUGES = { seeded: [599.1, 1.15, 0] as V3, unseeded: [600.9, 1.15, 0] as V3 };

// ---- instancing helper ----------------------------------------------------------------------------
/** Instanced mesh; place(i, o) poses instance i on a reset Object3D and returns false to hide it. */
const Swarm: React.FC<{ n: number; place: (i: number, o: THREE.Object3D) => boolean; children: React.ReactNode; order?: number }> = ({ n, place, children, order = 0 }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const o = useMemo(() => new THREE.Object3D(), []);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    for (let i = 0; i < n; i++) {
      o.position.set(0, 0, 0);
      o.rotation.set(0, 0, 0);
      o.scale.set(1, 1, 1);
      if (!place(i, o)) o.scale.setScalar(0);
      o.updateMatrix();
      m.setMatrixAt(i, o.matrix);
    }
    m.instanceMatrix.needsUpdate = true;
  });
  return (
    <instancedMesh ref={ref} args={[undefined, undefined, n]} frustumCulled={false} renderOrder={order}>
      {children}
    </instancedMesh>
  );
};

// ---- fresnel rim (additive, works instanced or not) ----------------------------------------------
const RIM_VS = `varying vec3 vN; varying vec3 vV;
void main(){
#ifdef USE_INSTANCING
 mat4 mm = modelMatrix * instanceMatrix;
#else
 mat4 mm = modelMatrix;
#endif
 vec4 wp = mm * vec4(position,1.0);
 vN = normalize(mat3(mm) * normal);
 vV = normalize(cameraPosition - wp.xyz);
 gl_Position = projectionMatrix * viewMatrix * wp;
}`;
const RIM_FS = `uniform vec3 uColor; uniform float uPow; uniform float uOp; varying vec3 vN; varying vec3 vV;
void main(){ float f = pow(1.0 - abs(dot(normalize(vN), normalize(vV))), uPow); gl_FragColor = vec4(uColor * f * uOp, 1.0); }`;
const useRim = (color: string, k: number, op = 1, pw = 2.6) => {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: RIM_VS, fragmentShader: RIM_FS, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
        uniforms: { uColor: { value: new THREE.Color() }, uPow: { value: pw }, uOp: { value: 1 } },
      }),
    [pw],
  );
  m.uniforms.uColor.value.copy(glow(color, k));
  m.uniforms.uOp.value = op;
  return m;
};

// ---- backdrop + lights -----------------------------------------------------------------------------
const BACK_VS = `varying vec3 vD; void main(){ vD = normalize(position); gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const NOISE_GLSL = `float h3(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
 return mix(mix(mix(h3(i),h3(i+vec3(1,0,0)),f.x),mix(h3(i+vec3(0,1,0)),h3(i+vec3(1,1,0)),f.x),f.y),
            mix(mix(h3(i+vec3(0,0,1)),h3(i+vec3(1,0,1)),f.x),mix(h3(i+vec3(0,1,1)),h3(i+vec3(1,1,1)),f.x),f.y),f.z); }
float fbm(vec3 p){ float a = 0.5, s = 0.0; for(int i=0;i<4;i++){ s += a*n3(p); p = p*2.03+vec3(1.7,9.2,3.1); a *= 0.5; } return s; }`;
const BACK_FS = `uniform vec3 uTop; uniform vec3 uBot; uniform vec3 uGlow; uniform vec3 uDir; uniform vec3 uCloud; varying vec3 vD;
${NOISE_GLSL}
void main(){ vec3 d = normalize(vD); float h = clamp(d.y*0.5+0.5,0.0,1.0); vec3 c = mix(uBot,uTop,smoothstep(0.25,0.95,h));
 float g = pow(max(dot(d, uDir),0.0), 5.0); c += uGlow*g;
 float n = fbm(d*2.4)*0.65 + fbm(d*6.0+3.0)*0.35;
 c += uCloud * smoothstep(0.38,0.8,n) * (0.35+0.65*pow(max(dot(d,uDir),0.0),1.5)) * (0.5+0.5*h);
 gl_FragColor = vec4(c,1.0); }`;
/** Gradient void sphere around the camera with a soft glow behind the subject; cloud > 0 adds a
 *  hazy fbm cloud interior (opaque, so transmissive droplets refract it). */
const Backdrop: React.FC<{ pose: Pose; glowColor?: string; k?: number; cloud?: number; cloudColor?: string }> = ({ pose, glowColor = NP.thymineCyan, k = 0.07, cloud = 0, cloudColor = "#7fa8d4" }) => {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: BACK_VS, fragmentShader: BACK_FS, side: THREE.BackSide, depthWrite: false, fog: false,
        uniforms: { uTop: { value: new THREE.Color(NP.cytoplasmDeep) }, uBot: { value: new THREE.Color(NP.microscopyVoid) }, uGlow: { value: new THREE.Color() }, uDir: { value: new THREE.Vector3() }, uCloud: { value: new THREE.Color() } },
      }),
    [],
  );
  m.uniforms.uGlow.value.copy(glow(glowColor, k));
  m.uniforms.uCloud.value.copy(glow(cloudColor, cloud));
  m.uniforms.uDir.value.set(pose.target[0] - pose.pos[0], pose.target[1] - pose.pos[1], pose.target[2] - pose.pos[2]).normalize();
  return (
    <mesh position={pose.pos} material={m} renderOrder={-10}>
      <sphereGeometry args={[90, 32, 16]} />
    </mesh>
  );
};

/** Key + two camera-relative rim lights behind the subject. */
const NanoLights: React.FC<{ pose: Pose; a?: string; b?: string; k?: number }> = ({ pose, a = NP.thymineCyan, b = NP.cytosineViolet, k = 3 }) => {
  const [px, , pz] = pose.pos, [tx, ty, tz] = pose.target;
  let fx = tx - px, fz = tz - pz;
  const fl = Math.hypot(fx, fz) || 1;
  fx /= fl;
  fz /= fl;
  const rx = -fz, rz = fx;
  const back = camDist(pose) * 0.3 + 1.2;
  return (
    <>
      <ambientLight intensity={0.12} color="#2a4a6e" />
      <directionalLight position={[3, 8, 5]} intensity={1.7} color="#e8f0ff" />
      <pointLight position={[tx + fx * back + rx * back * 0.9, ty + back * 0.55, tz + fz * back + rz * back * 0.9]} color={a} intensity={k} decay={0} />
      <pointLight position={[tx + fx * back - rx * back * 0.9, ty + back * 0.15, tz + fz * back - rz * back * 0.9]} color={b} intensity={k * 0.8} decay={0} />
    </>
  );
};

// ---- soft volumetric cloud -------------------------------------------------------------------------
// Overlapping fbm-displaced puffs, alpha fading to the silhouette (no rim line), lit from the key
// direction with a darker underside and a white-blue inner glow.
const PUFFS: [number, number, number, number][] = [
  [-0.5, 0.22, 0, 0.24], [-0.18, 0.2, 0.12, 0.28], [0.18, 0.22, -0.08, 0.27], [0.5, 0.2, 0.04, 0.22], [0, 0.18, -0.25, 0.25], [0, 0.28, 0.28, 0.22],
  [-0.28, 0.5, 0.05, 0.25], [0.06, 0.55, 0.08, 0.28], [0.32, 0.48, -0.06, 0.22],
  [-0.08, 0.8, 0, 0.22], [0.15, 0.85, 0.04, 0.18], [-0.36, 0.72, -0.08, 0.15],
];
const CLOUD_VS = `uniform float uAmp; uniform float uFreq; uniform float uSeed; varying vec3 vN; varying vec3 vW; varying vec3 vV;
${NOISE_GLSL}
void main(){ vec4 w0 = modelMatrix*vec4(position,1.0); vec3 n = normalize(mat3(modelMatrix)*normal);
 vec3 wp = w0.xyz + n*(fbm(w0.xyz*uFreq + uSeed) - 0.5)*uAmp;
 vN = n; vW = wp; vV = normalize(cameraPosition - wp); gl_Position = projectionMatrix*viewMatrix*vec4(wp,1.0); }`;
const CLOUD_FS = `uniform vec3 uLit; uniform vec3 uShade; uniform vec3 uGlow; uniform vec3 uKey; uniform float uBot; uniform float uH; uniform float uOp; uniform float uSeed; uniform float uFreq;
varying vec3 vN; varying vec3 vW; varying vec3 vV;
${NOISE_GLSL}
void main(){ vec3 n = normalize(vN); float ndv = max(dot(n, normalize(vV)), 0.0);
 float lit = clamp(dot(n, uKey)*0.5+0.5, 0.0, 1.0);
 float hy = clamp((vW.y - uBot)/uH, 0.0, 1.0);
 float f = fbm(vW*uFreq*2.3 + uSeed*1.7);
 vec3 c = mix(uShade, uLit, lit*(0.35+0.65*hy));
 c += uGlow*pow(ndv, 1.5)*(0.55+0.45*f);
 float a = smoothstep(0.0, 0.6, ndv)*(0.5+0.5*f)*uOp;
 gl_FragColor = vec4(c, a); }`;
const KEY = new THREE.Vector3(3, 8, 5).normalize();
const SoftCloud: React.FC<{ at: V3; size: number; cam: V3; tint?: string; opacity?: number; squash?: number; seed?: number; glowK?: number; bright?: number }> = ({
  at, size, cam, tint = "#8fb0d8", opacity = 1, squash = 1, seed = 1, glowK = 0.35, bright = 1,
}) => {
  const m = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: CLOUD_VS, fragmentShader: CLOUD_FS, transparent: true, depthWrite: false,
        uniforms: {
          uLit: { value: new THREE.Color() }, uShade: { value: new THREE.Color() }, uGlow: { value: new THREE.Color() }, uKey: { value: KEY },
          uBot: { value: 0 }, uH: { value: 1 }, uOp: { value: 1 }, uSeed: { value: seed * 3.1 }, uFreq: { value: 1 }, uAmp: { value: 0.1 },
        },
      }),
    [seed],
  );
  const tc = new THREE.Color(tint);
  m.uniforms.uLit.value.set("#ffffff").lerp(tc, 0.25).multiplyScalar(1.05 * bright);
  m.uniforms.uShade.value.copy(tc).multiplyScalar(0.32 * bright);
  m.uniforms.uGlow.value.copy(glow("#d6ecff", glowK));
  m.uniforms.uBot.value = at[1];
  m.uniforms.uH.value = size * squash;
  m.uniforms.uOp.value = opacity;
  m.uniforms.uFreq.value = 2.2 / size;
  m.uniforms.uAmp.value = 0.16 * size;
  if (opacity <= 0.01) return null;
  return (
    <>
      {PUFFS.map(([x, y, z, r], i) => (
        <mesh key={i} material={m} position={[at[0] + (x + (rnd(i, seed) - 0.5) * 0.08) * size * 1.6, at[1] + y * size * squash, at[2] + (z + (rnd(i, seed + 1) - 0.5) * 0.08) * size]} scale={r * size * (0.95 + 0.15 * rnd(i, seed + 2))}>
          <sphereGeometry args={[1, 32, 24]} />
        </mesh>
      ))}
      <Haze at={[at[0], at[1] + 0.5 * size * squash, at[2] + 0.3 * size]} size={size * 1.3} cam={cam} opacity={0.22 * opacity} color="#bfe0ff" />
      <Haze at={[at[0] - 0.75 * size, at[1] + 0.3 * size * squash, at[2]]} size={size * 0.9} cam={cam} opacity={0.14 * opacity} color={tint} />
      <Haze at={[at[0] + 0.8 * size, at[1] + 0.25 * size * squash, at[2] - 0.1 * size]} size={size * 0.8} cam={cam} opacity={0.12 * opacity} color={tint} />
    </>
  );
};

/** Hazy cloud interior: soft fog cards at several depths behind (and a few in front of) c. */
const CloudInterior: React.FC<{ c: V3; cam: V3; n?: number; seed?: number; k?: number }> = ({ c, cam, n = 9, seed = 3, k = 1 }) => (
  <>
    {Array.from({ length: n }, (_, i) => {
      const front = i % 4 === 3;
      const at: V3 = [c[0] + (rnd(i, seed) - 0.5) * 8, c[1] + (rnd(i, seed + 1) - 0.5) * 4, c[2] + (front ? 1.2 + rnd(i, seed + 2) : -1 - 5 * rnd(i, seed + 2))];
      return <Haze key={i} at={at} size={4 + 4 * rnd(i, seed + 3)} cam={cam} opacity={(front ? 0.06 : 0.1 + 0.06 * rnd(i, seed + 4)) * k} color={i % 2 ? "#e6f2ff" : "#9cc8ee"} />;
    })}
  </>
);

const Fog: React.FC<{ near: number; far: number }> = ({ near, far }) => <fog attach="fog" args={[NP.microscopyVoid, near, far]} />;

const Floor: React.FC<{ at: V3; size?: number }> = ({ at, size = 40 }) => (
  <group position={at}>
    <WetFloor size={size} color="#030a18" mirror={0.75} blur={220} roughness={0.55} resolution={512} />
  </group>
);

// ---- particles -------------------------------------------------------------------------------------
/** Brownian glow specks in a box. */
const Motes: React.FC<{ c: V3; r: V3; t: number; n?: number; color?: string; k?: number; size?: number; seed?: number; amount?: number }> = ({
  c, r, t, n = 220, color = NP.thymineCyan, k = 3, size = 0.018, seed = 11, amount = 1,
}) => {
  const on = Math.floor(n * clamp01(amount));
  return (
    <Swarm
      n={n}
      place={(i, o) => {
        o.position.set(
          c[0] + (rnd(i, seed) - 0.5) * r[0] + 0.12 * Math.sin(t * 0.5 + i * 1.7),
          c[1] + (rnd(i, seed + 1) - 0.5) * r[1] + 0.1 * Math.sin(t * 0.4 + i * 2.3),
          c[2] + (rnd(i, seed + 2) - 0.5) * r[2] + 0.12 * Math.cos(t * 0.45 + i),
        );
        o.scale.setScalar(size * (0.4 + 1.2 * rnd(i, seed + 3)) * (0.7 + 0.3 * Math.sin(t * 3 + i)));
        return i < on;
      }}
    >
      <sphereGeometry args={[1, 8, 6]} />
      <meshBasicMaterial color={glow(color, k)} toneMapped={false} transparent opacity={0.85} depthWrite={false} />
    </Swarm>
  );
};

type Drop = { p: V3; r: number } | null;
/** Water droplets: glassy body + cyan fresnel rim. */
const Droplets: React.FC<{ n: number; at: (i: number) => Drop; rim?: string; k?: number; vary?: boolean }> = ({ n, at, rim = NP.membraneGlow, k = 1.4, vary = true }) => {
  const rimMat = useRim(rim, k, 1, 4);
  const place = (s: number) => (i: number, o: THREE.Object3D) => {
    const d = at(i);
    if (!d || d.r < 0.002) return false;
    o.position.set(...d.p);
    o.scale.setScalar(d.r * (vary ? 0.55 + 1.3 * rnd(i, 97) ** 2 : 1) * s);
    return true;
  };
  return (
    <>
      <Swarm n={n} place={place(1)}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshPhysicalMaterial color="#cfeaff" emissive="#0a3a5c" emissiveIntensity={0.3} transmission={1} ior={1.33} thickness={1.5} attenuationColor="#4fa8e0" attenuationDistance={0.8} roughness={0.02} metalness={0} clearcoat={1} clearcoatRoughness={0.02} specularIntensity={1} envMapIntensity={3} />
      </Swarm>
      <Swarm n={n} place={place(1.03)} order={3}>
        <sphereGeometry args={[1, 24, 16]} />
        <primitive object={rimMat} attach="material" />
      </Swarm>
    </>
  );
};

/** One big water drop (shell) with optional nucleus inside. */
const BigDrop: React.FC<{ at: V3; r: number; stretch?: number }> = ({ at, r, stretch = 1 }) => {
  const rimMat = useRim(NP.membraneGlow, 1.8, 1, 4);
  if (r < 0.01) return null;
  return (
    <group position={at} scale={[r, r * stretch, r]}>
      <mesh renderOrder={2}>
        <sphereGeometry args={[1, 48, 32]} />
        <meshPhysicalMaterial color="#d8f0ff" emissive="#0a3a5c" emissiveIntensity={0.2} transmission={1} ior={1.33} thickness={0.6} attenuationColor="#5fb4ea" attenuationDistance={1.6} roughness={0.01} clearcoat={1} clearcoatRoughness={0.01} specularIntensity={1} envMapIntensity={3} />
      </mesh>
      <mesh material={rimMat} scale={1.02} renderOrder={4}>
        <sphereGeometry args={[1, 48, 32]} />
      </mesh>
    </group>
  );
};

/** Camera-relative foreground drops in the lower third (fills the bottom of the frame). */
const FgDroplets: React.FC<{ pose: Pose; t: number; n?: number; seed?: number }> = ({ pose, t, n = 9, seed = 5 }) => {
  const f = [pose.target[0] - pose.pos[0], pose.target[1] - pose.pos[1], pose.target[2] - pose.pos[2]];
  const fl = Math.hypot(f[0], f[1], f[2]);
  f[0] /= fl; f[1] /= fl; f[2] /= fl;
  const rl = Math.hypot(f[2], f[0]) || 1;
  const r = [-f[2] / rl, 0, f[0] / rl];
  const u = [r[1] * f[2] - r[2] * f[1], r[2] * f[0] - r[0] * f[2], r[0] * f[1] - r[1] * f[0]];
  const th = Math.tan(((pose.fov * Math.PI) / 180) / 2);
  const at = (d: number, x: number, y: number): V3 => [pose.pos[0] + f[0] * d + r[0] * x + u[0] * y, pose.pos[1] + f[1] * d + r[1] * x + u[1] * y, pose.pos[2] + f[2] * d + r[2] * x + u[2] * y];
  return (
    <>
      {Array.from({ length: 6 }, (_, i) => {
        const d = 0.9 + 0.7 * rnd(i, seed + 40);
        const x = (rnd(i, seed + 41) - 0.5) * 1.8 * d * th * 0.5625;
        const y = -(0.35 + 0.55 * rnd(i, seed + 42)) * d * th + 0.02 * Math.sin(t * 0.5 + i);
        return <Haze key={i} at={at(d, x, y)} size={d * (0.12 + 0.16 * rnd(i, seed + 43))} cam={pose.pos} opacity={0.22} color="#bfe6ff" fog={false} order={6} />;
      })}
    <Droplets
      n={n}
      k={1.6}
      at={(i) => {
        const d = 1.3 + rnd(i, seed) * 1.1;
        const x = (rnd(i, seed + 1) - 0.5) * 1.6 * d * th * 0.5625;
        const y = -(0.45 + 0.45 * rnd(i, seed + 2)) * d * th + 0.03 * Math.sin(t * 0.6 + i);
        return { p: at(d, x, y), r: 0.018 + 0.03 * rnd(i, seed + 3) };
      }}
    />
    </>
  );
};

/** Glowing rain streaks in a box. */
const NanoRain: React.FC<{ c: V3; w: number; d: number; top: number; bottom: number; t: number; amount: number; n?: number; speed?: number; len?: number; k?: number; seed?: number }> = ({
  c, w, d, top, bottom, t, amount, n = 360, speed = 7, len = 0.32, k = 1.7, seed = 3,
}) => {
  if (amount <= 0.01) return null;
  const on = Math.floor(n * clamp01(amount));
  const H = top - bottom;
  return (
    <Swarm
      n={n}
      place={(i, o) => {
        const sp = speed * (0.8 + 0.4 * rnd(i, seed + 2));
        o.position.set(c[0] + (rnd(i, seed) - 0.5) * w, top - ((t * sp + rnd(i, seed + 3) * H) % H), c[2] + (rnd(i, seed + 1) - 0.5) * d);
        return i < on;
      }}
    >
      <boxGeometry args={[0.011, len, 0.011]} />
      <meshBasicMaterial color={glow(NP.membraneGlow, k)} toneMapped={false} transparent opacity={0.6} depthWrite={false} blending={THREE.AdditiveBlending} />
    </Swarm>
  );
};

/** Gold seeding grains (octahedra) released from src(te) between a and b. */
const Grains: React.FC<{ src: (te: number) => V3; a: number; b: number; t: number; endY: number; n?: number; fall?: number; size?: number; seed?: number }> = ({
  src, a, b, t, endY, n = 90, fall = 1.4, size = 0.05, seed = 7,
}) => {
  if (t < a || t > b + 6) return null;
  return (
    <Swarm
      n={n}
      place={(i, o) => {
        const te = a + ((b - a) * i) / n;
        const age = t - te;
        if (age < 0) return false;
        const p = src(te);
        const y = p[1] - fall * age - 0.25 * age * age;
        if (y < endY) return false;
        const spread = 0.05 + 0.25 * Math.min(1, age);
        o.position.set(p[0] + (rnd(i, seed) - 0.5) * spread, y, p[2] + (rnd(i, seed + 1) - 0.5) * spread);
        o.rotation.set(rnd(i, 4) * 6 + t * 2, rnd(i, 5) * 6 + t * 1.3, 0);
        o.scale.setScalar(size * (0.6 + 0.7 * rnd(i, 6)) * clamp01((y - endY) / 0.35));
        return true;
      }}
    >
      <octahedronGeometry args={[1, 0]} />
      <meshStandardMaterial color={NP.adenineGold} emissive={NP.adenineGold} emissiveIntensity={4.2} roughness={0.3} metalness={0.4} />
    </Swarm>
  );
};

// ---- crystals --------------------------------------------------------------------------------------
const LAT = (() => {
  const s = 0.42;
  const na: V3[] = [], cl: V3[] = [], bonds: { p: V3; ax: 0 | 1 | 2 }[] = [];
  for (let i = -1; i <= 1; i++)
    for (let j = -1; j <= 1; j++)
      for (let k = -1; k <= 1; k++) {
        ((i + j + k + 3) % 2 === 0 ? na : cl).push([i * s, j * s, k * s]);
        if (i < 1) bonds.push({ p: [(i + 0.5) * s, j * s, k * s], ax: 0 });
        if (j < 1) bonds.push({ p: [i * s, (j + 0.5) * s, k * s], ax: 1 });
        if (k < 1) bonds.push({ p: [i * s, j * s, (k + 0.5) * s], ax: 2 });
      }
  return { s, na, cl, bonds };
})();
/** NaCl lattice: violet Na+, cyan Cl-, chrome bonds. */
const NaClCrystal: React.FC<{ at: V3; t: number; scale?: number }> = ({ at, t, scale = 1 }) => {
  if (scale < 0.01) return null;
  return (
    <group position={at} rotation={[0.45 + t * 0.21, t * 0.33, 0.2]} scale={scale}>
      <Swarm n={LAT.na.length} place={(i, o) => (o.position.set(...LAT.na[i]), o.scale.setScalar(0.15), true)}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={NP.cytosineViolet} emissive={NP.cytosineViolet} emissiveIntensity={2.8} roughness={0.25} metalness={0.1} />
      </Swarm>
      <Swarm n={LAT.cl.length} place={(i, o) => (o.position.set(...LAT.cl[i]), o.scale.setScalar(0.21), true)}>
        <sphereGeometry args={[1, 24, 16]} />
        <meshStandardMaterial color={NP.thymineCyan} emissive={NP.thymineCyan} emissiveIntensity={1.5} roughness={0.2} metalness={0.15} />
      </Swarm>
      <Swarm
        n={LAT.bonds.length}
        place={(i, o) => {
          const b = LAT.bonds[i];
          o.position.set(...b.p);
          if (b.ax === 0) o.rotation.set(0, 0, Math.PI / 2);
          if (b.ax === 2) o.rotation.set(Math.PI / 2, 0, 0);
          o.scale.set(1, LAT.s, 1);
          return true;
        }}
      >
        <cylinderGeometry args={[0.028, 0.028, 1, 8]} />
        <meshStandardMaterial color={NP.nanobotChrome} metalness={1} roughness={0.15} />
      </Swarm>
    </group>
  );
};

const AGI = [
  { p: [0, 0, 0] as V3, r: [0, 0, 0] as V3, h: 1.0, w: 0.2 },
  { p: [0.18, 0.12, 0.1] as V3, r: [0.2, 0, -0.7] as V3, h: 0.8, w: 0.15 },
  { p: [-0.2, 0.05, -0.05] as V3, r: [-0.1, 0.4, 0.8] as V3, h: 0.75, w: 0.14 },
  { p: [0.05, -0.15, 0.2] as V3, r: [1.1, 0.2, 0.3] as V3, h: 0.6, w: 0.12 },
  { p: [-0.05, 0.2, -0.22] as V3, r: [-0.9, 0.5, -0.2] as V3, h: 0.55, w: 0.11 },
  { p: [0.25, -0.1, -0.15] as V3, r: [0.5, -0.6, 1.3] as V3, h: 0.5, w: 0.1 },
  { p: [-0.22, -0.18, 0.12] as V3, r: [-0.4, 0.9, -1.2] as V3, h: 0.45, w: 0.1 },
];
/** Silver-iodide cluster: iridescent hexagonal prisms. */
const AgICrystal: React.FC<{ at: V3; t: number; scale?: number }> = ({ at, t, scale = 1 }) => {
  const rimMat = useRim("#bfe9ff", 2.6);
  return (
    <group position={at} rotation={[0.2, t * 0.25, 0.1]} scale={scale}>
      {AGI.map((g, i) => (
        <group key={i} position={g.p} rotation={g.r}>
          <mesh>
            <cylinderGeometry args={[g.w, g.w, g.h, 6]} />
            <meshPhysicalMaterial color="#bfe9ff" emissive={NP.membraneGlow} emissiveIntensity={0.9} roughness={0.08} metalness={0.25} clearcoat={1} iridescence={1} iridescenceIOR={1.35} transparent opacity={0.9} />
          </mesh>
          <mesh material={rimMat} scale={1.04}>
            <cylinderGeometry args={[g.w, g.w, g.h, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

/** Hexagonal ice plates flying out from `at` after a. */
const IceBurst: React.FC<{ at: V3; a: number; t: number; R?: number; n?: number; seed?: number }> = ({ at, a, t, R = 1.4, n = 56, seed = 21 }) => {
  const age = t - a;
  if (age < 0) return null;
  const k = easeOutCubic(clamp01(age / 1.6));
  return (
    <Swarm
      n={n}
      place={(i, o) => {
        const th = rnd(i, seed) * Math.PI * 2, ph = Math.acos(2 * rnd(i, seed + 1) - 1);
        const d = R * k * (0.35 + 0.65 * rnd(i, seed + 2));
        o.position.set(at[0] + d * Math.sin(ph) * Math.cos(th), at[1] + d * Math.cos(ph) * 0.8, at[2] + d * Math.sin(ph) * Math.sin(th));
        o.rotation.set(rnd(i, 3) * 6 + age * 1.2, rnd(i, 4) * 6 + age, rnd(i, 5) * 6);
        const s = (0.06 + 0.08 * rnd(i, 6)) * clamp01(age / 0.4);
        o.scale.set(s, s * 0.18, s);
        return true;
      }}
    >
      <cylinderGeometry args={[1, 1, 1, 6]} />
      <meshStandardMaterial color="#e6f7ff" emissive="#9eeaff" emissiveIntensity={3.2 - 1.6 * k} metalness={0.3} roughness={0.12} />
    </Swarm>
  );
};

/** Expanding glow ring on a floor. */
const Splash: React.FC<{ at: V3; age: number; R?: number }> = ({ at, age, R = 0.5 }) => {
  if (age < 0 || age > 0.9) return null;
  const k = age / 0.9;
  return (
    <mesh position={at} rotation={[-Math.PI / 2, 0, 0]} scale={0.05 + R * easeOutCubic(k)}>
      <ringGeometry args={[0.82, 1, 48]} />
      <meshBasicMaterial color={glow(NP.membraneGlow, 2.6)} toneMapped={false} transparent opacity={1 - k} depthWrite={false} blending={THREE.AdditiveBlending} />
    </mesh>
  );
};

/** Light aircraft in brushed chrome, heading +x. */
const NanoPlane: React.FC<{ at: V3; bank?: number; size?: number }> = ({ at, bank = 0, size = 1.5 }) => (
  <group position={at} rotation={[0, Math.PI / 2, 0]}>
    <group rotation={[0, 0, bank]}>
      <AssetModel src={staticFile("models/plane.glb")} size={size} tint="#cfd8e3" flat metalness={0.8} roughness={0.25} />
    </group>
    <mesh position={[0, -0.12, -0.15]}>
      <sphereGeometry args={[0.045, 12, 8]} />
      <meshBasicMaterial color={glow(NP.adenineGold, 4)} toneMapped={false} />
    </mesh>
  </group>
);

/** Thin chrome-ringed glass tube (rain gauge / chamber). */
const GlassTube: React.FC<{ at: V3; r: number; h: number; rim?: string }> = ({ at, r, h, rim = NP.membraneGlow }) => {
  const rimMat = useRim(rim, 1.8, 1, 3);
  return (
    <group position={at}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[r, r, h, 48, 1, true]} />
        <meshPhysicalMaterial color="#7fb8e0" roughness={0.05} metalness={0} clearcoat={1} transparent opacity={0.14} depthWrite={false} side={THREE.DoubleSide} envMapIntensity={2} />
      </mesh>
      <mesh position={[0, h / 2, 0]} material={rimMat} renderOrder={4}>
        <cylinderGeometry args={[r * 1.01, r * 1.01, h, 48, 1, true]} />
      </mesh>
      {[0.02, h].map((y, i) => (
        <mesh key={i} position={[0, y, 0]} rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[r * 1.02, Math.max(0.012, r * 0.045), 12, 64]} />
          <meshStandardMaterial color={NP.nanobotChrome} metalness={1} roughness={0.15} />
        </mesh>
      ))}
    </group>
  );
};

// =====================================================================================================
// Scenes
// =====================================================================================================
type SP = { t: number; pose: Pose; cover?: boolean };

/** S0 hook: chrome plane seeds a dark cloud, rain falls onto a wet mirror floor. */
const S0: React.FC<SP> = ({ t, pose, cover }) => {
  const cam = pose.pos;
  const planeAt = (tt: number): V3 => [-1.5 + 0.8 * tt, 5.0 + 0.06 * Math.sin(tt * 1.3), 0.3];
  const rain = cover ? 1 : ss(CUE.hujan, CUE.hujan + 0.7, t);
  return (
    <>
      <Fog near={8} far={34} />
      <NanoLights pose={pose} a={NP.thymineCyan} b={NP.adenineGold} k={3.2} />
      <Floor at={[0, -1.6, 0]} />
      <SoftCloud at={[0.3, 0.9, 0]} size={2.8} cam={cam} squash={0.85} seed={2} glowK={0.4} />
      <Haze at={[0.3, 3.1, 0.5]} size={2.6} cam={cam} opacity={0.4 * ss(1.0, 2.2, t)} color="#f5b04a" />
      <SoftCloud at={[-7.5, 1.2, -9]} size={3.2} cam={cam} tint="#3d5d86" opacity={0.7} seed={4} glowK={0.12} bright={0.6} />
      <SoftCloud at={[8.5, 0.8, -11]} size={3.8} cam={cam} tint="#3d5d86" opacity={0.65} seed={6} glowK={0.12} bright={0.6} />
      <NanoPlane at={planeAt(t)} bank={-0.08} size={2} />
      <Grains src={(te) => add3(planeAt(te), [-0.3, -0.2, 0])} a={CUE.garam - 0.6} b={6.5} t={t} endY={3.0} fall={1.2} />
      <NanoRain c={[0.3, 0, 0]} w={3.2} d={2} top={0.9} bottom={-1.6} t={t} amount={rain} n={420} />
      <Motes c={[0, 2.5, -1]} r={[16, 9, 9]} t={t} n={200} />
    </>
  );
};

/** S1 micro: droplets inside the cloud, a salt nucleus arrives, droplets merge, the drop falls. */
const S1: React.FC<SP> = ({ t, pose }) => {
  const C: V3 = [100, 2.1, 0];
  const nuc = ss(CUE.penyemaian, CUE.penyemaian + 1.4, t);
  const fall = easeInCubic(ss(17.3, CUE.bahan, t));
  const N: V3 = add3(lerp3([98.4, 3.7, -0.6], [100, 2.05, 0], easeOutCubic(nuc)), [0, -3.0 * fall, 0]);
  const R = 0.62 * easeOutCubic(ss(15.4, 17.2, t));
  return (
    <>
      <Fog near={3} far={14} />
      <Backdrop pose={pose} k={0.09} cloud={0.3} />
      <NanoLights pose={pose} k={3} />
      <Droplets
        n={140}
        at={(i) => {
          const th = rnd(i, 1) * Math.PI * 2, rr = 0.5 + 2.0 * Math.sqrt(rnd(i, 2));
          const base: V3 = [C[0] + Math.cos(th) * rr, C[1] + (rnd(i, 3) - 0.5) * 2.4, C[2] + Math.sin(th) * rr * 0.7];
          const p: V3 = [base[0] + 0.1 * Math.sin(t * 0.7 + i), base[1] + 0.08 * Math.sin(t * 0.9 + i * 1.3), base[2] + 0.1 * Math.cos(t * 0.6 + i)];
          let r = 0.04 + 0.08 * rnd(i, 4);
          if (i % 4 === 0) {
            const k = ss(CUE.inti + rnd(i, 5) * 0.6, 16.6 + rnd(i, 5) * 0.6, t);
            r *= 1 - k;
            return { p: lerp3(p, N, easeInCubic(k)), r };
          }
          return { p, r };
        }}
      />
      <NaClCrystal at={N} t={t} scale={0.55 * ss(CUE.penyemaian - 0.1, CUE.penyemaian + 0.4, t)} />
      <BigDrop at={N} r={R} stretch={1 + 0.15 * fall} />
      <CloudInterior c={C} cam={pose.pos} />
      <Motes c={C} r={[7, 5, 5]} t={t} n={240} />
      <FgDroplets pose={pose} t={t} />
    </>
  );
};

/** S2 materials: silver iodide (cold, left) vs table salt (warm tropics, right). */
const S2: React.FC<SP> = ({ t, pose }) => {
  const A: V3 = [199, 2.0, 0], B: V3 = [201, 2.0, 0];
  const salt = ss(CUE.tapiTropis - 0.2, CUE.tapiTropis + 0.6, t);
  const absorb = ss(CUE.menyerap, CUE.menyerap + 1.6, t);
  const freeze = ss(CUE.kristal, CUE.kristal + 0.7, t);
  return (
    <>
      <Fog near={3} far={16} />
      <Backdrop pose={pose} glowColor={NP.membraneGlow} k={0.08} cloud={0.22} />
      <CloudInterior c={[200, 2.2, 0]} cam={pose.pos} n={6} seed={23} k={0.8} />
      <NanoLights pose={pose} a={NP.membraneGlow} b={NP.lipidAmber} k={3} />
      <pointLight position={[201.2, 2.8, 1.2]} color={NP.lipidAmber} intensity={1.6 * salt} decay={0} />
      <Floor at={[200, 0.4, 0]} />
      <AgICrystal at={A} t={t} scale={0.85} />
      <IceBurst at={A} a={CUE.kristal} t={t} R={0.9} n={40} />
      <Haze at={[198.7, 2.2, -0.6]} size={2.6} cam={pose.pos} opacity={0.14} color="#9fdcff" />
      <Droplets
        n={36}
        at={(i) => {
          const th = rnd(i, 31) * Math.PI * 2, rr = 0.7 + 0.7 * rnd(i, 32);
          return { p: [A[0] + Math.cos(th) * rr * 0.8, A[1] + (rnd(i, 33) - 0.5) * 1.6 + 0.05 * Math.sin(t + i), A[2] + Math.sin(th) * rr * 0.6], r: (0.035 + 0.05 * rnd(i, 34)) * (1 - freeze) };
        }}
      />
      <Haze at={[198.4, 2.2, -2.4]} size={4.2} cam={pose.pos} opacity={0.16} color="#6fb8ff" />
      <Haze at={[201.6, 2.2, -2.4]} size={4.2} cam={pose.pos} opacity={0.04 + 0.14 * salt} color="#ffb347" />
      <NaClCrystal at={B} t={t} scale={0.7 * salt} />
      <BigDrop at={B} r={0.62 * easeOutCubic(absorb)} />
      <Droplets
        n={48}
        at={(i) => {
          const th = rnd(i, 41) * Math.PI * 2, rr = 0.75 + 0.8 * rnd(i, 42);
          const p: V3 = [B[0] + Math.cos(th) * rr * 0.8, B[1] + (rnd(i, 43) - 0.5) * 1.6 + 0.05 * Math.sin(t * 0.8 + i), B[2] + Math.sin(th) * rr * 0.6];
          const k = ss(CUE.menyerap + rnd(i, 44) * 0.8, CUE.menyerap + 0.9 + rnd(i, 44) * 0.8, t);
          return { p: lerp3(p, B, easeInCubic(k)), r: (0.035 + 0.05 * rnd(i, 45)) * (1 - k) * salt };
        }}
      />
      <Motes c={[200, 2.2, -0.5]} r={[7, 4, 4]} t={t} n={200} />
      <Motes c={[201, 2.2, -0.5]} r={[3, 3, 3]} t={t} n={60} color={NP.lipidAmber} amount={salt} seed={17} />
      <FgDroplets pose={pose} t={t} seed={9} />
    </>
  );
};

/** S3a seeding column: plane drops grains into droplets, drops clump, grow and fall. */
const S3a: React.FC<SP> = ({ t, pose }) => {
  const planeAt = (tt: number): V3 => [296.5 + 1.5 * (tt - CUE.terbang), 5.5, 0];
  const C: V3 = [300, 2.2, 0];
  const merge = (i: number) => ss(CUE.menggumpal + rnd(i, 9) * 0.4, 38.2 + rnd(i, 9) * 0.3, t);
  const ck = (k: number): V3 => [C[0] + (k - 2.5) * 0.6, C[1] + (rnd(k, 3) - 0.5) * 0.5, (rnd(k, 4) - 0.5) * 1.0];
  const dropT = (k: number) => CUE.jatuh2 + k * 0.09;
  const dropAt = (k: number): V3 => {
    const a = Math.max(0, t - dropT(k));
    const c = ck(k);
    return [c[0], c[1] - 3.2 * a * a, c[2]];
  };
  const impact = (k: number) => dropT(k) + Math.sqrt((ck(k)[1] - 0.05) / 3.2);
  return (
    <>
      <Fog near={3} far={18} />
      <Backdrop pose={pose} k={0.08} cloud={0.25} />
      <NanoLights pose={pose} a={NP.thymineCyan} b={NP.adenineGold} k={3} />
      <CloudInterior c={C} cam={pose.pos} n={7} seed={31} />
      <Floor at={[300, 0, 0]} />
      {t < 37 ? <NanoPlane at={planeAt(t)} bank={-0.06} /> : null}
      <Grains src={(te) => add3(planeAt(te), [-0.25, -0.15, 0])} a={CUE.serbuk} b={35.8} t={t} endY={2.3} fall={1.3} n={70} />
      <Droplets
        n={120}
        at={(i) => {
          const p: V3 = [C[0] + (rnd(i, 1) - 0.5) * 3.6 + 0.08 * Math.sin(t * 0.7 + i), C[1] + (rnd(i, 2) - 0.5) * 1.6 + 0.06 * Math.sin(t + i), C[2] + (rnd(i, 3) - 0.5) * 2.4];
          const m = merge(i);
          return { p: lerp3(p, ck(i % 6), easeInCubic(m)), r: (0.035 + 0.06 * rnd(i, 4)) * (1 - 0.85 * m) };
        }}
      />
      {[0, 1, 2, 3, 4, 5].map((k) => {
        const p = dropAt(k);
        const grow = easeOutCubic(ss(37.5, 38.6, t));
        return (
          <React.Fragment key={k}>
            {p[1] > 0.05 ? <BigDrop at={p} r={0.2 * grow} stretch={1 + 0.25 * clamp01(t - dropT(k))} /> : null}
            <Splash at={[p[0], 0.02, p[2]]} age={t - impact(k)} />
          </React.Fragment>
        );
      })}
      <Motes c={[300, 3, -0.5]} r={[8, 7, 5]} t={t} n={220} />
      <FgDroplets pose={pose} t={t} seed={11} />
    </>
  );
};

/** S3b 1946 freezer: one grain falls into supercooled mist and ice spreads. */
const S3b: React.FC<SP> = ({ t, pose }) => {
  const C: V3 = [320, 1.6, 0];
  const gk = easeInCubic(ss(40.9, CUE.y1946, t));
  const grain: V3 = [320, 3.4 - 1.8 * gk, 0];
  const front = Math.max(0, t - CUE.y1946) * 1.1;
  const pos = (i: number): V3 => {
    const th = rnd(i, 51) * Math.PI * 2, rr = 0.85 * Math.sqrt(rnd(i, 52));
    return [320 + Math.cos(th) * rr + 0.04 * Math.sin(t + i), 0.45 + 2.0 * rnd(i, 53) + 0.05 * Math.sin(t * 0.8 + i), Math.sin(th) * rr];
  };
  const frozen = (i: number) => {
    const p = pos(i);
    return Math.hypot(p[0] - C[0], p[1] - C[1], p[2] - C[2]) < front;
  };
  return (
    <>
      <Fog near={3} far={16} />
      <Backdrop pose={pose} glowColor={NP.membraneGlow} k={0.1} cloud={0.18} />
      <NanoLights pose={pose} a={NP.membraneGlow} b={NP.cytosineViolet} k={3} />
      <Floor at={[320, 0, 0]} />
      <mesh position={[320, 0.06, 0]}>
        <cylinderGeometry args={[1.3, 1.35, 0.12, 64]} />
        <meshStandardMaterial color="#0b1626" metalness={0.9} roughness={0.25} />
      </mesh>
      <mesh position={[320, 0.13, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[1.2, 0.018, 8, 96]} />
        <meshBasicMaterial color={glow(NP.membraneGlow, 3)} toneMapped={false} />
      </mesh>
      <GlassTube at={[320, 0.12, 0]} r={1.1} h={2.6} />
      <Haze at={[320, 1.4, 0.2]} size={2.2} cam={pose.pos} opacity={0.16} color="#9fdcff" />
      <Droplets n={70} at={(i) => (frozen(i) ? null : { p: pos(i), r: 0.03 + 0.04 * rnd(i, 54) })} />
      <Swarm
        n={70}
        place={(i, o) => {
          if (!frozen(i)) return false;
          o.position.set(...pos(i));
          o.rotation.set(rnd(i, 55) * 6 + t * 0.6, rnd(i, 56) * 6, 0);
          const s = 0.07 + 0.05 * rnd(i, 57);
          o.scale.set(s, s * 0.2, s);
          return true;
        }}
      >
        <cylinderGeometry args={[1, 1, 1, 6]} />
        <meshStandardMaterial color="#e6f7ff" emissive="#9eeaff" emissiveIntensity={2.6} metalness={0.3} roughness={0.12} />
      </Swarm>
      {t < CUE.y1946 + 0.2 && t > 40.6 ? (
        <mesh position={grain} rotation={[t * 2, t * 1.4, 0]} scale={0.07}>
          <octahedronGeometry args={[1, 0]} />
          <meshStandardMaterial color={NP.adenineGold} emissive={NP.adenineGold} emissiveIntensity={4.5} />
        </mesh>
      ) : null}
      <IceBurst at={C} a={CUE.y1946} t={t} R={0.8} n={30} />
      <Motes c={[320, 2, -1.5]} r={[8, 5, 4]} t={t} n={160} />
      <FgDroplets pose={pose} t={t} seed={13} />
    </>
  );
};

// ---- S4 holographic map ----------------------------------------------------------------------------
const OCEAN_VS = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix*modelViewMatrix*vec4(position,1.0); }`;
const OCEAN_FS = `uniform vec3 uBase; uniform vec3 uLine; uniform vec2 uSize; uniform float uT; varying vec2 vUv;
void main(){ vec2 p = vUv*uSize; vec2 f = abs(fract(p*2.0)-0.5); float line = smoothstep(0.46,0.5,max(f.x,f.y));
 float v = 1.0 - smoothstep(0.25,0.72,length(vUv-0.5)); float w = 0.5+0.5*sin(p.y*3.0 - uT*1.5);
 gl_FragColor = vec4((uBase*(1.0+0.25*w) + uLine*line)*(0.3+0.7*v), 1.0); }`;
const Arc: React.FC<{ a: V3; b: V3; h: number; p: number; color: string; op?: number }> = ({ a, b, h, p, color, op = 1 }) => {
  const geo = useMemo(
    () =>
      new THREE.TubeGeometry(
        new THREE.QuadraticBezierCurve3(new THREE.Vector3(...a), new THREE.Vector3((a[0] + b[0]) / 2, a[1] + h, (a[2] + b[2]) / 2), new THREE.Vector3(...b)),
        64, 0.008, 6, false,
      ),
    [a, b, h],
  );
  if (p <= 0.01 || op <= 0.01) return null;
  geo.setDrawRange(0, Math.floor(64 * clamp01(p)) * 36);
  return (
    <mesh geometry={geo}>
      <meshBasicMaterial color={glow(color, 1.6)} toneMapped={false} transparent opacity={0.7 * op} depthWrite={false} />
    </mesh>
  );
};
const Pin: React.FC<{ at: V3; color: string; p: number; t: number }> = ({ at, color, p, t }) => {
  if (p <= 0.01) return null;
  const h = 0.55 * easeOutCubic(p);
  const pulse = (t * 0.8) % 1;
  return (
    <group position={at}>
      <mesh position={[0, h / 2, 0]}>
        <cylinderGeometry args={[0.012, 0.012, h, 8]} />
        <meshBasicMaterial color={glow(color, 2.6)} toneMapped={false} />
      </mesh>
      <mesh position={[0, h, 0]} scale={0.07 * p}>
        <sphereGeometry args={[1, 20, 14]} />
        <meshBasicMaterial color={glow(color, 3.4)} toneMapped={false} />
      </mesh>
      <mesh position={[0, 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]} scale={0.08 + 0.35 * pulse}>
        <ringGeometry args={[0.8, 1, 40]} />
        <meshBasicMaterial color={glow(color, 2.2)} toneMapped={false} transparent opacity={(1 - pulse) * p} depthWrite={false} />
      </mesh>
    </group>
  );
};
const S4: React.FC<SP> = ({ t, pose }) => {
  const cam = pose.pos;
  const { geos, edges } = useMemo(() => {
    const ISL = ISLANDS_REF;
    const gs = Object.values(ISL).map((pts) => {
      const sh = new THREE.Shape();
      pts.forEach(([lon, lat], i) => {
        const x = (Math.min(115, Math.max(95, lon)) - 105) * MS, y = (Math.min(7.4, Math.max(-7.6, lat)) + 1.5) * MS;
        if (i === 0) sh.moveTo(x, y);
        else sh.lineTo(x, y);
      });
      return new THREE.ExtrudeGeometry(sh, { depth: 0.12, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    });
    return { geos: gs, edges: gs.map((g) => new THREE.EdgesGeometry(g, 35)) };
  }, []);
  const ocean = useMemo(
    () =>
      new THREE.ShaderMaterial({
        vertexShader: OCEAN_VS, fragmentShader: OCEAN_FS,
        uniforms: { uBase: { value: new THREE.Color(NP.cytoplasmDeep) }, uLine: { value: glow(NP.thymineCyan, 0.35) }, uSize: { value: new THREE.Vector2(12, 9) }, uT: { value: 0 } },
      }),
    [],
  );
  ocean.uniforms.uT.value = t;
  const R = PINS.riau, B = PINS.batam, J = PINS.jakarta;
  const pR = ss(CUE.asap, CUE.asap + 0.7, t), pB = ss(CUE.mengisi - 0.3, CUE.mengisi + 0.4, t), pJ = ss(CUE.jakarta - 1.9, CUE.jakarta - 1.2, t);
  const smoke = ss(47.6, 48.3, t) * (1 - ss(49.2, 50.0, t));
  const riauRain = ss(48.2, 48.7, t) * (1 - ss(49.6, 50.1, t));
  const bRain = ss(49.8, 50.3, t) * (1 - ss(52.6, 53.2, t));
  const water = ss(CUE.waduk, 52.4, t);
  const shift = easeInCubic(ss(CUE.menggeser, 54.0, t));
  const jkCloud: V3 = lerp3([J[0] + 0.1, 0.62, J[2] + 0.25], [J[0] + 0.1, 0.62, J[2] - 1.0], shift);
  const jkOn = ss(52.0, 52.7, t);
  const seaRain = ss(CUE.laut, CUE.laut + 0.5, t);
  return (
    <>
      <Fog near={6} far={30} />
      <Backdrop pose={pose} k={0.06} />
      <NanoLights pose={pose} k={2.4} />
      <mesh position={[MX, 0, -0.7]} rotation={[-Math.PI / 2, 0, 0]} material={ocean}>
        <planeGeometry args={[12, 9]} />
      </mesh>
      <group position={[MX, 0, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        {geos.map((g, i) => (
          <mesh key={i} geometry={g}>
            <meshStandardMaterial color="#0e3242" emissive="#0f6f78" emissiveIntensity={0.55} roughness={0.6} metalness={0.2} />
          </mesh>
        ))}
        {edges.map((g, i) => (
          <lineSegments key={i} geometry={g}>
            <lineBasicMaterial color={glow(NP.thymineCyan, 2.4)} toneMapped={false} transparent opacity={0.8} />
          </lineSegments>
        ))}
      </group>
      <Pin at={R} color="#ff8a3d" p={pR} t={t} />
      <Pin at={B} color="#4fc3ff" p={pB} t={t} />
      <Pin at={J} color="#ffd24a" p={pJ} t={t} />
      <Arc a={J} b={R} h={0.8} p={ss(46.4, 47.6, t)} color={NP.adenineGold} op={1 - ss(49.3, 49.9, t)} />
      <Arc a={J} b={B} h={0.6} p={ss(49.3, 50.2, t)} color={NP.adenineGold} op={1 - ss(52.5, 53.1, t)} />
      {[0, 1, 2, 3].map((i) => (
        <Haze key={i} at={[R[0] + (rnd(i, 61) - 0.5) * 0.7, 0.35 + 0.2 * i + 0.1 * Math.sin(t + i), R[2] + (rnd(i, 62) - 0.5) * 0.6]} size={0.9} cam={cam} opacity={0.55 * smoke} color="#8a7560" />
      ))}
      <SoftCloud at={[R[0], 0.62, R[2]]} size={0.6} cam={cam} opacity={riauRain} seed={8} squash={0.7} />
      <NanoRain c={[R[0], 0, R[2]]} w={0.7} d={0.6} top={0.7} bottom={0.15} t={t} amount={riauRain} n={140} speed={4} len={0.16} />
      <SoftCloud at={[B[0], 0.62, B[2]]} size={0.55} cam={cam} opacity={bRain} seed={9} squash={0.7} />
      <NanoRain c={[B[0], 0, B[2]]} w={0.6} d={0.5} top={0.7} bottom={0.15} t={t} amount={bRain} n={120} speed={4} len={0.16} seed={5} />
      <group position={[B[0] + 0.32, 0.15, B[2] + 0.1]}>
        <mesh rotation={[Math.PI / 2, 0, 0]}>
          <torusGeometry args={[0.2, 0.018, 10, 48]} />
          <meshStandardMaterial color={NP.nanobotChrome} metalness={1} roughness={0.2} />
        </mesh>
        <mesh position={[0, 0.06 * water, 0]} scale={[1, Math.max(0.01, water), 1]}>
          <cylinderGeometry args={[0.19, 0.19, 0.12, 40]} />
          <meshStandardMaterial color={NP.membraneGlow} emissive={NP.membraneGlow} emissiveIntensity={2.4} transparent opacity={0.85} />
        </mesh>
      </group>
      <SoftCloud at={jkCloud} size={0.6} cam={cam} opacity={jkOn} seed={10} squash={0.7} />
      <NanoRain c={[jkCloud[0], 0, jkCloud[2]]} w={0.7} d={0.5} top={0.7} bottom={0.02} t={t} amount={seaRain} n={150} speed={4} len={0.16} seed={8} />
      <Motes c={[400, 1.5, 0]} r={[12, 3, 9]} t={t} n={160} size={0.014} />
    </>
  );
};
import { ISLANDS as ISLANDS_REF } from "./islands.ts";

/** S5 limits: seeding clear dry sky does nothing; only humid air + cloud gives rain. */
const S5: React.FC<SP> = ({ t, pose }) => {
  const planeAt = (tt: number): V3 => [497 + 1.6 * (tt - CUE.batas), 4.6, 0.2];
  const hum = ss(CUE.awannya, CUE.kelembapan, t);
  const cloud = ss(69.0, 70.6, t);
  const rain = ss(70.2, 70.9, t);
  const C: V3 = [500.6, 2.4, 0];
  return (
    <>
      <Fog near={4} far={22} />
      <Backdrop pose={pose} k={0.05 + 0.05 * hum} />
      <NanoLights pose={pose} a={NP.thymineCyan} b={NP.guanineRuby} k={2.8} />
      <Floor at={[500, -0.6, 0]} />
      {t < 68 ? <NanoPlane at={planeAt(t)} bank={-0.05} /> : null}
      <Grains src={(te) => add3(planeAt(te), [-0.25, -0.15, 0])} a={62.4} b={66.6} t={t} endY={0.6} fall={1.4} n={80} />
      <Motes c={[500, 2.5, -1]} r={[12, 7, 7]} t={t} n={260} amount={0.25 + 0.75 * hum} />
      <Droplets
        n={110}
        at={(i) => {
          const k = ss(CUE.awannya + rnd(i, 71) * 1.2, CUE.kelembapan + rnd(i, 71) * 1.2, t);
          return { p: [C[0] + (rnd(i, 72) - 0.5) * 4 + 0.08 * Math.sin(t + i), C[1] + (rnd(i, 73) - 0.5) * 2 + 0.06 * Math.sin(t * 0.8 + i), C[2] + (rnd(i, 74) - 0.5) * 2.4], r: (0.03 + 0.05 * rnd(i, 75)) * k * (1 - 0.6 * cloud) };
        }}
      />
      <SoftCloud at={[C[0], 1.6, 0]} size={2.6} cam={pose.pos} tint="#8fb3d9" opacity={cloud} seed={12} squash={0.8} />
      <CloudInterior c={C} cam={pose.pos} n={6} seed={41} k={0.3 + 0.7 * hum} />
      <NanoRain c={[C[0], 0, 0]} w={2.4} d={1.6} top={1.8} bottom={-0.6} t={t} amount={rain} n={320} seed={12} />
      <FgDroplets pose={pose} t={t} seed={17} />
    </>
  );
};

/** S6 NRC 2003: seeded vs unseeded cloud fill two gauges to similar, wavering levels. */
const S6: React.FC<SP> = ({ t, pose }) => {
  const cam = pose.pos;
  const fill = ss(72.4, 80, t);
  const lv = [fill * (0.62 + 0.05 * Math.sin(t * 2.1)), fill * (0.6 + 0.06 * Math.sin(t * 1.7 + 1.3))];
  const rain = ss(72.3, 72.9, t);
  return (
    <>
      <Fog near={4} far={24} />
      <Backdrop pose={pose} k={0.06} />
      <NanoLights pose={pose} a={NP.thymineCyan} b={NP.adenineGold} k={2.8} />
      <Floor at={[600, 0, 0]} />
      <Haze at={[599.1, 2, -2.4]} size={3.6} cam={pose.pos} opacity={0.12} color="#9cc8ee" />
      <Haze at={[600.9, 2, -2.4]} size={3.6} cam={pose.pos} opacity={0.12} color="#ffc27a" />
      {[GAUGES.seeded, GAUGES.unseeded].map((g, i) => (
        <React.Fragment key={i}>
          <SoftCloud at={[g[0], 2.35, 0]} size={1.2} cam={cam} seed={14 + i} squash={0.75} />
          <NanoRain c={[g[0], 0, 0]} w={0.5} d={0.4} top={2.7} bottom={1.0} t={t} amount={rain} n={120} speed={5} seed={20 + i} />
          <GlassTube at={[g[0], 0, 0]} r={0.24} h={1.0} />
          <mesh position={[g[0], (lv[i] * 0.95) / 2 + 0.02, 0]} scale={[1, Math.max(0.01, lv[i] * 0.95), 1]}>
            <cylinderGeometry args={[0.21, 0.21, 1, 40]} />
            <meshStandardMaterial color={NP.membraneGlow} emissive={NP.membraneGlow} emissiveIntensity={1.6} transparent opacity={0.8} />
          </mesh>
          {[0.25, 0.5, 0.75].map((y) => (
            <mesh key={y} position={[g[0], y, 0]} rotation={[Math.PI / 2, 0, 0]}>
              <torusGeometry args={[0.245, 0.006, 6, 48]} />
              <meshStandardMaterial color={NP.nanobotChrome} metalness={1} roughness={0.2} />
            </mesh>
          ))}
        </React.Fragment>
      ))}
      <Grains src={(te) => [599.1 + (te - 72) * 0.25 - 0.25, 4.4, 0]} a={72.0} b={74.2} t={t} endY={3.3} fall={1.1} n={50} />
      <Motes c={[600, 2.2, -1]} r={[9, 6, 5]} t={t} n={200} />
    </>
  );
};

// ---- S7a conclusion landscape -------------------------------------------------------------------
const riverZ = (x: number) => 0.9 * Math.sin(x * 0.45) + 0.3;
const hgt = (x: number, z: number) => 0.5 * Math.sin(x * 0.6 + 1) * Math.cos(z * 0.5) + 0.22 * Math.sin(x * 1.7 + z * 1.2) + 0.5 * (z / 8) ** 2 - 0.8 * Math.exp(-((z - riverZ(x)) ** 2) / 0.5);
const Terrain: React.FC = () => {
  const { geo, river } = useMemo(() => {
    const g = new THREE.PlaneGeometry(18, 16, 120, 110);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) p.setY(i, hgt(p.getX(i), p.getZ(i)));
    g.computeVertexNormals();
    const pts: THREE.Vector3[] = [];
    for (let x = -9; x <= 9; x += 0.5) pts.push(new THREE.Vector3(x, hgt(x, riverZ(x)) + 0.05, riverZ(x)));
    return { geo: g, river: new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 160, 0.05, 6, false) };
  }, []);
  return (
    <group position={[700, 0, 0]}>
      <mesh geometry={geo}>
        <meshStandardMaterial color="#0a1c2e" emissive="#04121e" roughness={0.85} metalness={0.1} />
      </mesh>
      <mesh geometry={river}>
        <meshBasicMaterial color={glow(NP.thymineCyan, 2.4)} toneMapped={false} />
      </mesh>
      {([[-2.5, 1.8], [-1.6, 2.6], [2.2, 1.7], [3.1, -1.4], [-3.6, -1.6], [0.8, 2.9]] as [number, number][]).map(([x, z], i) => (
        <group key={i} position={[x, hgt(x, z), z]} rotation={[0, i * 1.3, 0]}>
          <AssetModel src={staticFile("models/palm.glb")} size={0.9 + 0.2 * (i % 2)} ground tint="#1d3a3c" flat roughness={0.7} />
        </group>
      ))}
      {([[-4.6, -3.6], [0.4, -4.2], [4.8, -3.2]] as [number, number][]).map(([x, z], i) => (
        <group key={i} position={[x, hgt(x, z), z]}>
          <AssetModel src={staticFile("models/apt.glb")} size={1.5} ground tint="#22303e" flat emissive={NP.lipidAmber} emissiveIntensity={0.25} />
        </group>
      ))}
    </group>
  );
};
const S7a: React.FC<SP> = ({ t, pose }) => (
  <>
    <Fog near={8} far={32} />
    <Backdrop pose={pose} k={0.07} />
    <NanoLights pose={pose} a={NP.thymineCyan} b={NP.adenineGold} k={3} />
    <Terrain />
    <SoftCloud at={[700, 3.4, 0]} size={2.6} cam={pose.pos} seed={16} squash={0.8} />
    <NanoRain c={[700, 0, 0]} w={4} d={3} top={3.7} bottom={-0.6} t={t} amount={1} n={520} seed={16} />
    <NanoPlane at={[696 + 1.6 * (t - CUE.jadi), 5.3, -1]} bank={-0.05} />
    <Motes c={[700, 3, -1]} r={[16, 7, 10]} t={t} n={200} />
  </>
);

/** S7b one grain, millions of drops: macro NaCl, droplets multiply, rain fills the frame. */
const S7b: React.FC<SP> = ({ t, pose }) => {
  const C: V3 = [720, 2, 0];
  const mult = ss(CUE.jutaan, CUE.jutaan + 2.4, t);
  const shell = ss(CUE.sebutir, CUE.sebutir + 1.1, t);
  return (
    <>
      <Fog near={3} far={20} />
      <Backdrop pose={pose} k={0.09} cloud={0.28} />
      <NanoLights pose={pose} a={NP.thymineCyan} b={NP.cytosineViolet} k={3.2} />
      <CloudInterior c={C} cam={pose.pos} n={8} seed={51} />
      <Floor at={[720, -0.4, 0]} />
      <NaClCrystal at={C} t={t} scale={0.9 * ss(86.7, 87.3, t)} />
      <BigDrop at={C} r={0.95 * easeOutCubic(shell)} />
      <Droplets
        n={280}
        at={(i) => {
          if (i > 280 * mult) return null;
          const th = rnd(i, 81) * Math.PI * 2, ph = Math.acos(2 * rnd(i, 82) - 1);
          const d = 1.3 + (0.5 + 3.5 * mult) * rnd(i, 83);
          return { p: [C[0] + d * Math.sin(ph) * Math.cos(th), C[1] + d * Math.cos(ph) * 0.7 + 0.05 * Math.sin(t + i), C[2] + d * Math.sin(ph) * Math.sin(th) * 0.8], r: 0.03 + 0.06 * rnd(i, 84) };
        }}
      />
      <NanoRain c={[720, 0, 0]} w={10} d={8} top={7} bottom={-0.4} t={t} amount={mult} n={900} seed={18} />
      <Motes c={C} r={[10, 6, 8]} t={t} n={240} />
      <FgDroplets pose={pose} t={t} seed={19} />
    </>
  );
};

const SCENES: React.FC<SP>[] = [S0, S1, S2, S3a, S3b, S4, S5, S6, S7a, S7b];

/** The active shot's space only (cover = S0 hook pose with rain on). */
export const NanoWorld: React.FC<SP> = ({ t, pose, cover }) => {
  const Scene = SCENES[cover ? 0 : shotAt(t)] ?? S0;
  return <Scene t={t} pose={pose} cover={cover} />;
};
