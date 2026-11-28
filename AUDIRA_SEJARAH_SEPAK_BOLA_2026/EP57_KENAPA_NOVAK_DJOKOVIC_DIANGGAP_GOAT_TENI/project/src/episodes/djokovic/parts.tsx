// EP57 Djokovic GOAT — DATAPHYSICAL studio parts: walnut plinth, aluminium columns, silhouettes,
// GLB dioramas (E:/ASET/ASSET-AUDIRA/downloads/glb → public/models/polyfork). Rule 15: no faces,
// no official logos — silhouettes and engraved name plates only.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import * as THREE from "three";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { SceneText, WetFloor } from "../../core/polish/Drei.tsx";
import { KeyLight } from "../../core/scene/KeyLight.tsx";
import { prng } from "../../core/materials/textures.ts";
import { ALUMINIUM, ANODISED, BRASS, WALNUT } from "../../kits/dataphysical/lib/materials.ts";
import { DATAPHYSICAL_PALETTE as P } from "../../kits/dataphysical/lib/palette.ts";
import { type Diorama, type V3, clamp01, dioramaSpan, lerp, pop, ramp, rnd } from "./timeline.ts";

export const C = {
  ...P,
  copper: "#C8622E",
  ink: "#15161A",
  cream: "#ECE6DA",
  dimBlock: "#34373E",
  lit: "#E07A3E",
  manila: "#A89272",
  navy: "#3A4150",
  clay: "#9E5A3C",
  line: "#D9D4C8",
  turfTint: "#5E8A52",
  slate: "#3A4150",
  paper: "#B9BDC4",
  red: "#D23A2A",
};

// ───────────────────────────── procedural grain: value noise (0.62–1) for map / roughnessMap / bumpMap,
// so felt, paper, clay and turf break up the light instead of reading as plastic
const noiseTex = (seed: number, { lo = 0.62, stripes = 0, repeat = 1 } = {}) => {
  const N = 256;
  const G = 16;
  const r = prng(seed);
  const g = Array.from({ length: G * G }, () => r());
  const at = (x: number, y: number) => g[(((y % G) + G) % G) * G + (((x % G) + G) % G)];
  const sm = (q: number) => q * q * (3 - 2 * q);
  const d = new Uint8Array(N * N * 4);
  for (let y = 0; y < N; y++)
    for (let x = 0; x < N; x++) {
      const fx = (x / N) * G;
      const fy = (y / N) * G;
      const ix = Math.floor(fx);
      const iy = Math.floor(fy);
      const u = sm(fx - ix);
      const v = sm(fy - iy);
      const coarse = lerp(lerp(at(ix, iy), at(ix + 1, iy), u), lerp(at(ix, iy + 1), at(ix + 1, iy + 1), u), v);
      let val = lo + (1 - lo) * (0.7 * coarse + 0.3 * r());
      if (stripes) val *= Math.floor((x / N) * stripes) % 2 ? 0.8 : 1;
      const c = Math.round(255 * val);
      d.set([c, c, c, 255], (y * N + x) * 4);
    }
  const t = new THREE.DataTexture(d, N, N, THREE.RGBAFormat);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(repeat, repeat);
  t.generateMipmaps = true;
  t.minFilter = THREE.LinearMipmapLinearFilter;
  t.magFilter = THREE.LinearFilter;
  t.needsUpdate = true;
  return t;
};
const FELT = noiseTex(7, { repeat: 3 });
const PAPER = noiseTex(19, { lo: 0.8, repeat: 2 });
const CLAY = noiseTex(31, { repeat: 4 });
const TURF = noiseTex(43, { lo: 0.72, stripes: 12 });
/** Textured matte surface: tone, roughness and bump all vary with the same grain. */
const Grain: React.FC<{ color: string; tex: THREE.Texture; bump?: number }> = ({ color, tex, bump = 0.5 }) => (
  <meshStandardMaterial color={color} map={tex} roughnessMap={tex} roughness={1} bumpMap={tex} bumpScale={bump} />
);

const PLINTH_W = 2.8;
const PLINTH_D = 2.1;
const PLINTH_H = 0.5;
export const FLOOR_Y = -PLINTH_H;

// ───────────────────────────── studio
/** BG aluminium columns, each at its own distance behind the plinth (1.4–4.6), heights 5–9. */
const BG_COLS: { x: number; dz: number; h: number }[] = [
  { x: -2.3, dz: 1.4, h: 6.2 },
  { x: 2.5, dz: 1.9, h: 7.4 },
  { x: -3.4, dz: 2.6, h: 8.6 },
  { x: 3.6, dz: 3.1, h: 5.4 },
  { x: -1.2, dz: 3.8, h: 9.0 },
  { x: 1.4, dz: 4.6, h: 6.8 },
  { x: -4.6, dz: 4.2, h: 7.9 },
  { x: 4.8, dz: 2.2, h: 5.8 },
];

export const Studio: React.FC<{ golden?: number }> = ({ golden = 0 }) => {
  const back = new THREE.Color("#18191C").lerp(new THREE.Color("#4A3426"), golden * 0.6);
  return (
    <group>
      <WetFloor y={FLOOR_Y} size={60} color="#141519" mirror={0.5} roughness={0.6} />
      {/* cyclorama: curved wall behind the set */}
      <mesh position={[0, 6, -2]} rotation={[0, 0, 0]}>
        <cylinderGeometry args={[11, 11, 16, 64, 1, true, Math.PI * 0.62, Math.PI * 0.76]} />
        <meshStandardMaterial color={back} roughness={0.92} side={THREE.BackSide} />
      </mesh>
      {BG_COLS.map((c, i) => (
        <group key={i} position={[c.x, FLOOR_Y, -PLINTH_D / 2 - c.dz]}>
          <mesh position={[0, c.h / 2, 0]} castShadow receiveShadow>
            <RoundedBoxGeo args={[0.42, c.h, 0.42]} radius={0.03} />
            {/* dark anodised so the lit diorama separates from the background ring */}
            <meshPhysicalMaterial color="#2E3036" {...ANODISED} envMapIntensity={0.35} />
          </mesh>
          <mesh position={[0, c.h + 0.03, 0]}>
            <RoundedBoxGeo args={[0.46, 0.06, 0.46]} radius={0.015} />
            <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

export const Lights: React.FC<{ golden?: number }> = ({ golden = 0 }) => {
  const key = new THREE.Color("#FFF4E2").lerp(new THREE.Color("#FFC07A"), golden);
  return (
    <>
      <KeyLight extent={3} keyPos={[-3, 6, 4.5]} keyColor={`#${key.getHexString()}`} keyIntensity={2 + 0.4 * golden} fill={0.22} rim="#9FC9FF" rimIntensity={2.3 - 0.8 * golden} />
      <spotLight position={[0.5, 7, 2.5]} angle={0.42} penumbra={0.7} intensity={110} distance={20} decay={1.3} castShadow color={key} />
      {/* back rim: edges the dioramas against the dark studio */}
      <spotLight position={[0.4, 3.2, -3.4]} angle={0.5} penumbra={0.8} intensity={45 - 20 * golden} distance={10} decay={1.2} color="#BFD8FF" />
      {/* haze between the set (MG) and the column forest (BG) */}
      <mesh position={[0, 4.5, -1.6]}>
        <planeGeometry args={[16, 10]} />
        <meshBasicMaterial color="#232428" transparent opacity={0.42} depthWrite={false} />
      </mesh>
    </>
  );
};

/** Walnut plinth (top face at y 0) with a brass rail and tick marks: its front face fills the caption band. */
export const Plinth: React.FC = () => (
  <group>
    <mesh position={[0, -PLINTH_H / 2, 0]} castShadow receiveShadow>
      <RoundedBoxGeo args={[PLINTH_W, PLINTH_H, PLINTH_D]} radius={0.04} />
      <meshPhysicalMaterial color={C.walnutBase} {...WALNUT} />
    </mesh>
    <mesh position={[0, -0.035, PLINTH_D / 2 + 0.006]}>
      <boxGeometry args={[PLINTH_W - 0.12, 0.022, 0.012]} />
      <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
    </mesh>
    {Array.from({ length: 13 }, (_, i) => (
      <mesh key={i} position={[-1.2 + i * 0.2, -0.075, PLINTH_D / 2 + 0.006]}>
        <boxGeometry args={[0.008, i % 3 === 0 ? 0.05 : 0.025, 0.006]} />
        <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
      </mesh>
    ))}
  </group>
);

// ───────────────────────────── shared pieces
/** Aluminium / anodised column with a brass cap; hero = copper, metalness 0.18 + emissive. */
export const Column: React.FC<{ pos: V3; h: number; hero?: boolean; w?: number; d?: number; color?: string; glow?: number }> = ({ pos, h, hero, w = 0.3, d = 0.36, color, glow = 1 }) => {
  if (h < 0.005) return null;
  return (
    <group position={pos}>
      <mesh position={[0, h / 2, 0]} castShadow receiveShadow>
        <RoundedBoxGeo args={[w, h, d]} radius={0.025} />
        {hero ? (
          <meshPhysicalMaterial color={color ?? C.copper} {...ANODISED} metalness={0.18} emissive={color ?? C.copper} emissiveIntensity={0.4 * glow} />
        ) : (
          <meshPhysicalMaterial color={color ?? C.machinedAluminum} {...ALUMINIUM} />
        )}
      </mesh>
      <mesh position={[0, h + 0.022, 0]} castShadow>
        <RoundedBoxGeo args={[w + 0.02, 0.044, d + 0.02]} radius={0.012} />
        <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
      </mesh>
    </group>
  );
};

/** Engraved brass plate with text (attached to the set, not floating). */
export const Plate: React.FC<{ pos: V3; w: number; h: number; text: string; size?: number; rot?: V3; color?: string; ink?: string }> = ({ pos, w, h, text, size = 0.07, rot = [0, 0, 0], color = C.brassGold, ink = C.ink }) => (
  <group position={pos} rotation={rot}>
    <mesh castShadow>
      <RoundedBoxGeo args={[w, h, 0.02]} radius={0.006} />
      <meshPhysicalMaterial color={color} {...BRASS} />
    </mesh>
    <SceneText font="sans" position={[0, 0, 0.012]} fontSize={size} color={ink} anchorX="center" anchorY="middle" letterSpacing={0.06} fontWeight={700}>
      {text}
    </SceneText>
  </group>
);

const SIL = new THREE.MeshStandardMaterial({ color: C.ink, roughness: 0.72, metalness: 0.05 });
const Capsule: React.FC<{ a: V3; b: V3; r: number }> = ({ a, b, r }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  const dir = vb.clone().sub(va);
  const len = dir.length();
  const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
  return (
    <mesh position={mid} quaternion={q} material={SIL} castShadow>
      <capsuleGeometry args={[r, Math.max(0.001, len), 6, 12]} />
    </mesh>
  );
};

/** Faceless player silhouette (1 unit tall before `s`), racket in the right hand. swing 0…1. */
export const Silhouette: React.FC<{ pos: V3; s?: number; rotY?: number; swing?: number; racket?: boolean; arm?: number }> = ({ pos, s = 0.78, rotY = 0, swing = 0, racket = true, arm = 0 }) => {
  const a = -0.6 + 1.8 * swing;
  const hand: V3 = [0.13 + 0.22 * Math.cos(a), 0.74 + 0.22 * Math.sin(a) + 0.1 * arm, 0.05 + 0.1 * Math.sin(a)];
  return (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <Capsule a={[-0.06, 0.04, 0]} b={[-0.07, 0.44, 0]} r={0.045} />
      <Capsule a={[0.07, 0.04, 0.03]} b={[0.07, 0.44, 0]} r={0.045} />
      <Capsule a={[0, 0.52, 0]} b={[0, 0.72, 0]} r={0.1} />
      <mesh position={[0, 0.9, 0]} material={SIL} castShadow>
        <sphereGeometry args={[0.072, 20, 16]} />
      </mesh>
      <Capsule a={[-0.12, 0.75, 0]} b={[-0.22, 0.55 + 0.35 * arm, 0.04]} r={0.032} />
      <Capsule a={[0.12, 0.75, 0]} b={hand} r={0.032} />
      {racket && (
        <group position={hand} rotation={[0, 0, a - Math.PI / 2]}>
          <mesh position={[0, 0.09, 0]} material={SIL}>
            <cylinderGeometry args={[0.012, 0.012, 0.16, 8]} />
          </mesh>
          <mesh position={[0, 0.25, 0]} material={SIL}>
            <torusGeometry args={[0.075, 0.01, 8, 28]} />
          </mesh>
        </group>
      )}
    </group>
  );
};

/** Hoarding board with an engraved word (no logos). */
const Board: React.FC<{ pos: V3; text: string; w?: number }> = ({ pos, text, w = 0.62 }) => (
  <group position={pos}>
    <mesh position={[0, 0.13, 0]} castShadow>
      <RoundedBoxGeo args={[w, 0.26, 0.04]} radius={0.01} />
      <meshPhysicalMaterial color="#24262B" {...ANODISED} />
    </mesh>
    <SceneText font="sans" position={[0, 0.13, 0.022]} fontSize={0.1} color="#9AA0A8" anchorX="center" anchorY="middle" letterSpacing={0.18} fontWeight={700}>
      {text}
    </SceneText>
  </group>
);

/** Sink/rise wrapper: the diorama rises out of the plinth and sinks back at its cut. */
export const Rise: React.FC<{ d: Diorama; t: number; children: React.ReactNode }> = ({ d, t, children }) => {
  const s = dioramaSpan(d);
  const up = s.start === 0 ? 1 : ramp(t, s.start, s.start + 0.8);
  const k = up * (1 - ramp(t, s.end - 0.5, s.end));
  if (k < 0.01) return null;
  return (
    <group position={[0, -1.4 * (1 - k), 0]} scale={[1, 0.55 + 0.45 * k, 1]}>
      {children}
    </group>
  );
};

// ───────────────────────────── 1 · hook: 24 punches through the acrylic plate
export const Hook: React.FC<{ t: number }> = ({ t }) => {
  const grow = clamp01(pop(t, 0.15, 1.0));
  const h = 2.16 * grow;
  const crack = ramp(t, 0.55, 1.2);
  const sil = pop(t, 8.1, 0.5);
  const meter = pop(t, 12.9, 0.5);
  const sympathy = lerp(0.3, 0.07, ramp(t, 13.1, 14.0));
  return (
    <group>
      {/* BG: trophy cabinet + hoardings that read ROGER */}
      <AssetModel id="trophy-cabinet-e963ac" size={1.5} ground position={[-0.88, 0, -0.55]} rotation={[0, 0.25, 0]} />
      <Board pos={[-0.3, 0, -0.9]} text="ROGER" w={0.46} />
      <Board pos={[0.48, 0, -0.9]} text="ROGER" w={0.42} />
      {/* acrylic plate, split by the column */}
      {[-1, 1].map((sgn) => (
        <mesh key={sgn} position={[0.12 + sgn * (0.33 + 0.12 * crack), 1.2 - 0.25 * crack, 0.1]} rotation={[0.2 * crack, 0, sgn * 0.45 * crack]}>
          <boxGeometry args={[0.62, 0.025, 0.7]} />
          <meshPhysicalMaterial color={C.acrylicTeal} transparent opacity={0.42 * (1 - 0.7 * ramp(t, 3, 6))} clearcoat={1} roughness={0.08} transmission={0.2} />
        </mesh>
      ))}
      <Column pos={[0.12, 0, 0.1]} h={h} hero />
      {h > 0.5 && (
        <SceneText position={[0.12, Math.max(0.3, h - 0.32), 0.29]} fontSize={0.26} color={C.cream} anchorX="center" anchorY="middle">
          24
        </SceneText>
      )}
      {/* c01: player on the baseline + SIMPATI meter nearly empty */}
      <mesh position={[0, 0.004, 0.62]} receiveShadow>
        <boxGeometry args={[1.9, 0.006, 0.02]} />
        <meshStandardMaterial color={C.line} roughness={0.6} />
      </mesh>
      {sil > 0 && <Silhouette pos={[0.5, 0, 0.6]} s={0.8 * sil} rotY={-0.5} swing={0.3 + 0.4 * ramp(t, 9, 11)} />}
      {meter > 0 && (
        <group position={[-0.5, 0, 0.72]} scale={meter}>
          <mesh position={[0, 0.05, 0]} castShadow>
            <RoundedBoxGeo args={[0.82, 0.1, 0.16]} radius={0.02} />
            <meshPhysicalMaterial color={C.machinedAluminum} {...ALUMINIUM} />
          </mesh>
          <mesh position={[-0.39 + 0.39 * sympathy, 0.101, 0]}>
            <boxGeometry args={[0.78 * sympathy, 0.012, 0.1]} />
            <meshStandardMaterial color={C.focalOrange} emissive={C.focalOrange} emissiveIntensity={0.5} />
          </mesh>
          <SceneText font="sans" position={[0, 0.006, 0.15]} rotation={[-Math.PI / 2, 0, 0]} fontSize={0.07} color={C.brassGold} anchorX="center" anchorY="middle" letterSpacing={0.2} fontWeight={700}>
            SIMPATI
          </SceneText>
        </group>
      )}
    </group>
  );
};

// ───────────────────────────── 2 · Beograd 1999: empty pool, net, child, distant flashes
export const Beograd: React.FC<{ t: number }> = ({ t }) => {
  const flash = (i: number) => {
    const slot = Math.floor(t * 3 + i * 7);
    return t > 16.6 && t < 21.5 && rnd(slot * 13 + i) > 0.72 ? 1 - ((t * 3) % 1) : 0;
  };
  return (
    <group>
      <AssetModel id="pool-deck-paver-tile-074d8f" size={2.5} ground position={[0, 0, 0]} />
      <AssetModel id="above-ground-pool-95b23e" size={1.55} ground position={[0, 0.03, -0.2]} />
      {/* a net strung across the empty pool */}
      {[-0.74, 0.74].map((x) => (
        <mesh key={x} position={[x, 0.36, -0.2]} castShadow>
          <cylinderGeometry args={[0.015, 0.015, 0.72, 10]} />
          <meshPhysicalMaterial color={C.machinedAluminum} {...ALUMINIUM} />
        </mesh>
      ))}
      <mesh position={[0, 0.56, -0.2]}>
        <planeGeometry args={[1.48, 0.28, 36, 7]} />
        <meshBasicMaterial color={C.line} wireframe transparent opacity={0.55} />
      </mesh>
      <mesh position={[0, 0.7, -0.2]}>
        <boxGeometry args={[1.48, 0.02, 0.01]} />
        <meshStandardMaterial color={C.line} />
      </mesh>
      <Silhouette pos={[0.5, 0, 0.62]} s={0.52} rotY={-0.7} swing={0.2 + 0.6 * ramp(t, 19.5, 21.5)} />
      {/* distant flashes on the horizon (muted amber, no fire effects near the child) */}
      {[0, 1, 2, 3].map((i) => {
        const f = flash(i);
        const pos: V3 = [-3.2 + i * 2.1, 1.0 + 0.5 * rnd(i), -6.5];
        return (
          <group key={i} position={pos}>
            <mesh>
              <sphereGeometry args={[0.35, 16, 12]} />
              <meshBasicMaterial color="#E39A5C" transparent opacity={0.65 * f} toneMapped={false} />
            </mesh>
            <pointLight color="#E39A5C" intensity={18 * f} distance={9} />
          </group>
        );
      })}
    </group>
  );
};

// ───────────────────────────── 3 · duopoly: 20 and 22 lit, 24 rises without a spotlight
const Beam: React.FC<{ x: number; on: number; top: number }> = ({ x, on, top }) =>
  on > 0 ? (
    <group>
      <mesh position={[x, top + 0.9, 0]}>
        <coneGeometry args={[0.32, 1.8, 32, 1, true]} />
        <meshBasicMaterial color="#FFF1D6" transparent opacity={0.035 * on} depthWrite={false} side={THREE.DoubleSide} />
      </mesh>
      <spotLight position={[x, 3.4, 0.6]} angle={0.22} penumbra={0.6} intensity={14 * on} distance={8} decay={1.2} color="#FFF1D6" />
    </group>
  ) : null;

export const Duopoly: React.FC<{ t: number }> = ({ t }) => {
  const U = 0.075;
  const ped = 0.42;
  const fed = pop(t, 24.6, 0.6);
  const nad = pop(t, 25.33, 0.6);
  const djo = ramp(t, 26.0, 28.6);
  const cols = [
    { x: -0.58, h: 20 * U * fed, n: "20", name: "FEDERER", hero: false, on: fed },
    { x: 0, h: 22 * U * nad, n: "22", name: "NADAL", hero: false, on: nad },
    { x: 0.58, h: 24 * U * djo, n: "24", name: "DJOKOVIC", hero: true, on: 0 },
  ];
  return (
    <group>
      {cols.map((c) => (
        <group key={c.name}>
          <AssetModel id="natural-20-trophy-plinth-c31c9c" size={ped} ground position={[c.x, 0, 0]} tint={C.walnutBase} />
          <Column pos={[c.x, ped, 0]} h={c.h} hero={c.hero} />
          {c.h > 0.4 && (
            <SceneText position={[c.x, ped + c.h - 0.2, 0.19]} fontSize={0.2} color={c.hero ? C.cream : C.ink} anchorX="center" anchorY="middle">
              {c.n}
            </SceneText>
          )}
          <Plate pos={[c.x, 0.08, 0.4]} w={0.44} h={0.1} text={c.name} size={0.055} rot={[-0.3, 0, 0]} />
          <Beam x={c.x} on={c.on * (1 - 0.35 * djo)} top={ped + c.h} />
        </group>
      ))}
    </group>
  );
};

// ───────────────────────────── 4 · Wimbledon 2019: grass court, 12–12 → 13–12, two match-point lamps out
export const Wimbledon: React.FC<{ t: number }> = ({ t }) => {
  const lampA = 1 - ramp(t, 37.0, 37.25);
  const lampB = 1 - ramp(t, 38.2, 38.45);
  const score = t < 40.9 ? "12–12" : "13–12";
  const flip = pop(t, 40.9, 0.4);
  const lines: { p: V3; s: V3 }[] = [
    { p: [0, 0.035, 0.78], s: [1.9, 0.008, 0.02] },
    { p: [0, 0.035, -0.78], s: [1.9, 0.008, 0.02] },
    { p: [-0.95, 0.035, 0], s: [0.02, 0.008, 1.56] },
    { p: [0.95, 0.035, 0], s: [0.02, 0.008, 1.56] },
    { p: [-0.75, 0.035, 0], s: [0.016, 0.008, 1.56] },
    { p: [0.75, 0.035, 0], s: [0.016, 0.008, 1.56] },
    { p: [0, 0.035, 0.4], s: [1.5, 0.008, 0.016] },
    { p: [0, 0.035, -0.4], s: [1.5, 0.008, 0.016] },
    { p: [0, 0.035, 0], s: [0.016, 0.008, 0.8] },
  ];
  return (
    <group>
      <AssetModel id="turf-pitch-tile-aca1ef" size={2.3} ground position={[0, 0, 0]} tint={C.turfTint} roughness={0.95} />
      {/* mowing stripes with grain */}
      <mesh position={[0, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[2.1, 1.75]} />
        <Grain color={C.turfTint} tex={TURF} bump={0.8} />
      </mesh>
      {lines.map((l, i) => (
        <mesh key={i} position={l.p}>
          <boxGeometry args={l.s} />
          <meshStandardMaterial color={C.line} roughness={0.7} />
        </mesh>
      ))}
      {/* net */}
      <mesh position={[0, 0.16, 0]}>
        <planeGeometry args={[1.95, 0.22, 48, 6]} />
        <meshBasicMaterial color={C.line} wireframe transparent opacity={0.45} />
      </mesh>
      <mesh position={[0, 0.27, 0]} rotation={[0, Math.PI / 2, 0]}>
        <boxGeometry args={[0.012, 0.016, 1.95]} />
        <meshStandardMaterial color={C.line} />
      </mesh>
      {/* hoardings: the crowd chants for the other man */}
      <Board pos={[-0.22, 0, -0.98]} text="ROGER" w={0.52} />
      <Board pos={[0.5, 0, -0.98]} text="ROGER" w={0.56} />
      {/* scoreboard with two MATCH POINT lamps */}
      <group position={[0.5, 0, -0.85]}>
        {[-0.38, 0.38].map((x) => (
          <mesh key={x} position={[x, 0.55, 0]} castShadow>
            <cylinderGeometry args={[0.018, 0.018, 1.1, 10]} />
            <meshPhysicalMaterial color={C.machinedAluminum} {...ALUMINIUM} />
          </mesh>
        ))}
        <mesh position={[0, 1.22, 0]} castShadow>
          <RoundedBoxGeo args={[0.92, 0.42, 0.06]} radius={0.015} />
          <meshPhysicalMaterial color="#1C1E23" {...ANODISED} />
        </mesh>
        <group position={[0, 1.2, 0.035]} scale={1 + 0.12 * (flip > 0 && flip < 1 ? 1 - flip : 0)}>
          <SceneText position={[0, 0, 0]} fontSize={0.24} color={t < 40.9 ? C.cream : C.focalOrange} anchorX="center" anchorY="middle">
            {score}
          </SceneText>
        </group>
        {[
          { x: -0.22, on: lampA },
          { x: 0.22, on: lampB },
        ].map((l) => (
          <group key={l.x} position={[l.x, 1.53, 0]}>
            <mesh>
              <sphereGeometry args={[0.06, 20, 14]} />
              <meshStandardMaterial color={l.on > 0.1 ? C.focalOrange : "#2A2C31"} emissive={C.focalOrange} emissiveIntensity={1.6 * l.on} />
            </mesh>
            <pointLight color={C.focalOrange} intensity={1.5 * l.on} distance={1.2} />
          </group>
        ))}
      </group>
      <Silhouette pos={[-0.6, 0.03, 0.5]} s={0.74} rotY={0.4} swing={0.5 + 0.5 * Math.sin(Math.PI * ramp(t, 31, 43))} />
    </group>
  );
};

// ───────────────────────────── 5 · case file: US OPEN 2020 disqualified, passport cancelled, jet leaves
/** Stamper that travels in along +z and leaves a red stamp on a vertical sheet (local plane z = 0). */
const Stamp: React.FC<{ pos: V3; at: number; t: number; text: string; w: number; size: number; tilt?: number }> = ({ pos, at, t, text, w, size, tilt = -0.1 }) => {
  const hit = ramp(t, at - 0.35, at);
  const lift = ramp(t, at + 0.15, at + 0.6);
  const out = 0.9 * (1 - hit) + 0.7 * lift;
  const ink = pop(t, at, 0.3);
  const h = size * 1.45;
  return (
    <group position={pos}>
      {t > at - 1.2 && t < at + 1.2 && (
        <group position={[0, 0, 0.05 + out]}>
          <mesh castShadow position={[0, 0, 0.04]}>
            <RoundedBoxGeo args={[w * 0.8, h * 0.9, 0.08]} radius={0.012} />
            <meshPhysicalMaterial color={C.walnutBase} {...WALNUT} />
          </mesh>
          <mesh castShadow position={[0, 0, 0.2]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.05, 0.065, 0.26, 16]} />
            <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
          </mesh>
        </group>
      )}
      {ink > 0 && (
        <group position={[0, 0, 0.004]} rotation={[0, 0, tilt]} scale={1 + 0.35 * (1 - Math.min(1, ink))}>
          {[
            [0, h / 2, w, 0.02],
            [0, -h / 2, w, 0.02],
            [-w / 2, 0, 0.02, h],
            [w / 2, 0, 0.02, h],
          ].map(([x, y, bw, bh], i) => (
            <mesh key={i} position={[x, y, 0]}>
              <planeGeometry args={[bw, bh]} />
              <meshBasicMaterial color={C.red} toneMapped={false} />
            </mesh>
          ))}
          <SceneText position={[0, 0, 0.002]} fontSize={size} color={C.red} anchorX="center" anchorY="middle" letterSpacing={0.02}>
            {text}
          </SceneText>
        </group>
      )}
    </group>
  );
};

export const Cases: React.FC<{ t: number }> = ({ t }) => {
  const passport = pop(t, 52.5, 0.5);
  const fly = ramp(t, 53.6, 56.8);
  return (
    <group>
      {/* cool charcoal felt mat with grain */}
      <mesh position={[0, 0.006, 0.1]} receiveShadow>
        <RoundedBoxGeo args={[2.3, 0.012, 1.6]} radius={0.004} />
        <Grain color="#33363C" tex={FELT} bump={0.7} />
      </mesh>
      {/* aluminium easel */}
      {[-0.62, 0.62].map((x) => (
        <mesh key={x} position={[x, 0.62, -0.2]} rotation={[-0.22, 0, 0]} castShadow>
          <boxGeometry args={[0.04, 1.3, 0.04]} />
          <meshPhysicalMaterial color={C.machinedAluminum} {...ALUMINIUM} />
        </mesh>
      ))}
      <mesh position={[0, 0.1, 0.02]} castShadow>
        <RoundedBoxGeo args={[1.7, 0.05, 0.12]} radius={0.01} />
        <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
      </mesh>
      {/* the case file: slate folder standing on the easel, facing the lens */}
      <group position={[0, 0.12, -0.02]} rotation={[-0.2, 0, 0]}>
        <mesh position={[0, 0.53, -0.02]} castShadow receiveShadow>
          <RoundedBoxGeo args={[1.56, 1.06, 0.03]} radius={0.012} />
          <meshStandardMaterial color={C.slate} roughness={0.75} />
        </mesh>
        <mesh position={[-0.52, 1.1, -0.02]} castShadow>
          <RoundedBoxGeo args={[0.42, 0.12, 0.03]} radius={0.01} />
          <meshStandardMaterial color={C.slate} roughness={0.75} />
        </mesh>
        <mesh position={[0, 0.52, 0.0]} receiveShadow>
          <planeGeometry args={[1.44, 0.94]} />
          <Grain color={C.paper} tex={PAPER} bump={0.3} />
        </mesh>
        <SceneText font="sans" position={[0, 0.85, 0.004]} fontSize={0.14} color={C.ink} anchorX="center" anchorY="middle" fontWeight={800} letterSpacing={0.04}>
          US OPEN 2020
        </SceneText>
        {[0.7, 0.64, 0.58].map((y, i) => (
          <mesh key={y} position={[-0.1 * i, y, 0.003]}>
            <planeGeometry args={[1.1 - 0.2 * i, 0.022]} />
            <meshBasicMaterial color="#6B7078" />
          </mesh>
        ))}
        <Stamp pos={[0, 0.34, 0.006]} at={49.81} t={t} text="DISKUALIFIKASI" w={1.34} size={0.21} />
      </group>
      {/* passport card, in front and to the right */}
      {passport > 0 && (
        <group position={[0.5, 0.06, 0.5]} rotation={[-0.35, -0.18, 0]} scale={passport}>
          <mesh position={[0, 0.27, 0]} castShadow>
            <RoundedBoxGeo args={[0.46, 0.58, 0.04]} radius={0.014} />
            <meshStandardMaterial color={C.navy} roughness={0.6} />
          </mesh>
          <SceneText font="sans" position={[0, 0.46, 0.022]} fontSize={0.07} color={C.brassGold} anchorX="center" anchorY="middle" letterSpacing={0.2} fontWeight={700}>
            PASPOR
          </SceneText>
          <Stamp pos={[0, 0.24, 0.022]} at={56.17} t={t} text="DIBATALKAN" w={0.44} size={0.09} />
        </group>
      )}
      {/* the jet leaves: right to left, climbing behind the case file */}
      {fly > 0 && fly < 1 && (
        <group position={[lerp(2.0, -2.2, fly), lerp(1.4, 1.95, fly), -1.2]} rotation={[0.12 * fly, -Math.PI / 2, 0.1]}>
          <AssetModel id="business-jet-684611" size={1.2} tint="#C9CDD3" />
        </group>
      )}
    </group>
  );
};

// ───────────────────────────── 6 · data: 428 week blocks, 8 crowns, H2H boards
const N_WEEKS = 428;
const COLS = 31;
const BLOCK = 0.048;
const blockGeo = new THREE.BoxGeometry(BLOCK * 0.86, BLOCK * 0.86, 0.03);
const blockMat = new THREE.MeshStandardMaterial({ color: "#ffffff", roughness: 0.4, metalness: 0.3 });
const LIT = new THREE.Color(C.lit);
const DIM = new THREE.Color(C.dimBlock);

const WeekWall: React.FC<{ lit: number }> = ({ lit }) => {
  const ref = useRef<THREE.InstancedMesh>(null);
  const m = useMemo(() => new THREE.Matrix4(), []);
  useLayoutEffect(() => {
    const im = ref.current;
    if (!im) return;
    const rows = Math.ceil(N_WEEKS / COLS);
    for (let i = 0; i < N_WEEKS; i++) {
      const c = i % COLS;
      const r = Math.floor(i / COLS);
      m.makeTranslation((c - (COLS - 1) / 2) * BLOCK, (rows - 1 - r) * BLOCK, 0);
      im.setMatrixAt(i, m);
      im.setColorAt(i, i < lit * N_WEEKS ? LIT : DIM);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
  }, [lit, m]);
  return <instancedMesh ref={ref} args={[blockGeo, blockMat, N_WEEKS]} castShadow />;
};

const H2H: React.FC<{ pos: V3; s: number; score: string; vs: string; rotY: number }> = ({ pos, s, score, vs, rotY }) =>
  s > 0 ? (
    <group position={pos} rotation={[0, rotY, 0]} scale={s}>
      <mesh position={[0, 0.2, 0]} castShadow>
        <RoundedBoxGeo args={[0.62, 0.4, 0.04]} radius={0.012} />
        <meshPhysicalMaterial color="#1C1E23" {...ANODISED} />
      </mesh>
      <SceneText position={[0, 0.25, 0.022]} fontSize={0.17} color={C.cream} anchorX="center" anchorY="middle">
        {score}
      </SceneText>
      <SceneText font="sans" position={[0, 0.08, 0.022]} fontSize={0.05} color={C.brassGold} anchorX="center" anchorY="middle" letterSpacing={0.15} fontWeight={700}>
        {vs}
      </SceneText>
    </group>
  ) : null;

export const Data: React.FC<{ t: number }> = ({ t }) => {
  const lit = ramp(t, 58.6, 61.4);
  // the week wall folds away as the 8 year-end crowns arrive on their shelf
  const wall = 1 - ramp(t, 62.0, 62.5);
  const shelf = ramp(t, 62.1, 62.6);
  return (
    <group>
      {/* walnut riser + wall of weeks */}
      <mesh position={[0, 0.06, -0.62]} castShadow receiveShadow>
        <RoundedBoxGeo args={[1.66, 0.12, 0.2]} radius={0.02} />
        <meshPhysicalMaterial color={C.walnutBase} {...WALNUT} />
      </mesh>
      {wall > 0.01 && (
        <group position={[0, 0.16 + 0.6, -0.62]} scale={wall}>
          <WeekWall lit={lit} />
        </group>
      )}
      <Plate pos={[0, 0.06, -0.5]} w={0.7} h={0.08} text="MINGGU No.1" size={0.045} />
      {/* 8 year-end No.1 crowns (GLB) on a two-tier walnut shelf */}
      {shelf > 0.01 && (
        <group position={[0, 0, -0.15]} scale={[1, shelf, 1]}>
          {[0.32, 0.82].map((y) => (
            <mesh key={y} position={[0, y, 0]} castShadow receiveShadow>
              <RoundedBoxGeo args={[1.62, 0.05, 0.34]} radius={0.01} />
              <meshPhysicalMaterial color={C.walnutBase} {...WALNUT} />
            </mesh>
          ))}
          {[-0.79, 0.79].map((x) => (
            <mesh key={x} position={[x, 0.43, 0]} castShadow>
              <boxGeometry args={[0.04, 0.86, 0.34]} />
              <meshPhysicalMaterial color={C.walnutBase} {...WALNUT} />
            </mesh>
          ))}
        </group>
      )}
      {Array.from({ length: 8 }, (_, i) => {
        const s = pop(t, 62.55 + i * 0.16, 0.35);
        if (s <= 0) return null;
        const x = -0.57 + (i % 4) * 0.38;
        const y = i < 4 ? 0.845 : 0.345;
        return (
          <group key={i} position={[x, y, -0.15]} scale={s} rotation={[0, 0.3 * Math.sin(i * 1.7), 0]}>
            <AssetModel id="crown-a294ce" size={0.3} ground tint={C.brassGold} metalness={0.75} roughness={0.3} emissive={C.brassGold} emissiveIntensity={0.08} />
          </group>
        );
      })}
      <H2H pos={[-0.44, 0, 0.48]} s={pop(t, 66.18, 0.45)} score="27–23" vs="vs FEDERER" rotY={0.18} />
      <H2H pos={[0.44, 0, 0.48]} s={pop(t, 66.84, 0.45)} score="31–29" vs="vs NADAL" rotY={-0.18} />
      {/* gold coin stacks as near foreground props (blurred by the lens) */}
      {[
        [-1.18, 0, 0.88],
        [1.2, 0, 0.82],
        [-1.05, FLOOR_Y, 1.9],
        [1.05, FLOOR_Y, 2.3],
      ].map((p, i) => (
        <AssetModel key={i} id="gold-coin-stack-a9ef52" size={i < 2 ? 0.26 : 0.42} ground position={p as V3} rotation={[0, i, 0]} />
      ))}
    </group>
  );
};

// ───────────────────────────── 7 · payoff: Paris clay at golden hour, gold medal drops into the cabinet
const medalMat = () =>
  new THREE.ShaderMaterial({
    uniforms: { uTime: { value: 0 } },
    vertexShader: /* glsl */ `
      varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){ vUv = uv; vec4 mv = modelViewMatrix * vec4(position,1.0);
        vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }`,
    fragmentShader: /* glsl */ `
      uniform float uTime; varying vec2 vUv; varying vec3 vN; varying vec3 vV;
      void main(){
        vec2 p = vUv - 0.5; float r = length(p); float a = atan(p.y, p.x);
        // laurel ridges around the rim (radial leaves, no ring emblem)
        float leaf = smoothstep(0.34, 0.42, r) * (0.5 + 0.5 * sin(a * 28.0));
        float dome = 1.0 - smoothstep(0.0, 0.3, r);
        vec3 gold = mix(vec3(0.62,0.45,0.18), vec3(0.95,0.78,0.42), 0.35 + 0.35*dome + 0.3*leaf);
        float fres = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 2.0);
        float sweep = smoothstep(0.08, 0.0, abs(p.x + p.y - (fract(uTime * 0.35) * 2.0 - 1.0)));
        vec3 col = gold * (0.55 + 0.6 * max(dot(normalize(vN), normalize(vec3(-0.4,0.6,0.7))), 0.0)) + fres * vec3(1.0,0.85,0.55) * 0.6 + sweep * 0.35;
        gl_FragColor = vec4(col, 1.0);
      }`,
  });

export const Medal: React.FC<{ pos: V3; t: number; s?: number }> = ({ pos, t, s = 1 }) => {
  const mat = useMemo(medalMat, []);
  mat.uniforms.uTime.value = t;
  return (
    <group position={pos} scale={s}>
      <mesh rotation={[Math.PI / 2, 0, 0]} material={mat} castShadow>
        <cylinderGeometry args={[0.13, 0.13, 0.026, 48]} />
      </mesh>
      {[-1, 1].map((sg) => (
        <mesh key={sg} position={[sg * 0.06, 0.2, -0.005]} rotation={[0, 0, sg * 0.32]}>
          <boxGeometry args={[0.06, 0.28, 0.006]} />
          <meshStandardMaterial color={sg < 0 ? C.navy : C.cream} roughness={0.8} />
        </mesh>
      ))}
    </group>
  );
};

export const Payoff: React.FC<{ t: number }> = ({ t }) => {
  const drop = ramp(t, 76.3, 77.05);
  const land = pop(t, 77.05, 0.35);
  const lines: { p: V3; s: V3 }[] = [
    { p: [0, 0.024, 0.8], s: [2.1, 0.006, 0.022] },
    { p: [-1.02, 0.024, 0.2], s: [0.022, 0.006, 1.2] },
    { p: [1.02, 0.024, 0.2], s: [0.022, 0.006, 1.2] },
    { p: [0, 0.024, 0.36], s: [1.6, 0.006, 0.018] },
    { p: [0, 0.024, 0.58], s: [0.018, 0.006, 0.44] },
  ];
  return (
    <group>
      <mesh position={[0, 0.01, 0.05]} receiveShadow>
        <boxGeometry args={[2.6, 0.02, 1.95]} />
        <Grain color={C.clay} tex={CLAY} bump={0.9} />
      </mesh>
      {lines.map((l, i) => (
        <mesh key={i} position={l.p}>
          <boxGeometry args={l.s} />
          <meshStandardMaterial color={C.line} roughness={0.8} />
        </mesh>
      ))}
      <AssetModel id="trophy-cabinet-e963ac" size={1.75} ground position={[0, 0.02, -0.5]} />
      <Plate pos={[0, 0.16, -0.32]} w={0.5} h={0.12} text="AUDIRA" size={0.075} />
      <Medal pos={[0, lerp(2.9, 1.05, drop) + 0.03 * (land > 0 && land < 1 ? 1 - land : 0), -0.3]} t={t} s={1 + 0.15 * ramp(t, 77.0, 78.2)} />
      <Silhouette pos={[0.62, 0.02, 0.5]} s={0.74} rotY={-0.55} swing={0.15} arm={ramp(t, 77.0, 78.0)} />
    </group>
  );
};

// ───────────────────────────── foreground: camera-locked blurred aluminium edge + brass stanchion
export const LensForeground: React.FC<{ pos: readonly number[]; target: readonly number[]; fov: number }> = ({ pos, target, fov }) => {
  const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...target), new THREE.Vector3(0, 1, 0));
  const q = new THREE.Quaternion().setFromRotationMatrix(m);
  const d = 1.3;
  const hh = d * Math.tan(((fov / 2) * Math.PI) / 180);
  const hw = hh * (9 / 16);
  return (
    <group position={pos as V3} quaternion={q}>
      <mesh position={[-hw * 1.02, hh * 0.25, -d]}>
        <boxGeometry args={[hw * 0.22, hh * 1.3, 0.08]} />
        <meshPhysicalMaterial color="#1C1D21" {...ANODISED} envMapIntensity={0.3} />
      </mesh>
      <mesh position={[hw * 1.05, -hh * 0.05, -d * 0.9]}>
        <cylinderGeometry args={[hw * 0.05, hw * 0.05, hh * 1.2, 16]} />
        <meshPhysicalMaterial color={C.brassGold} {...BRASS} />
      </mesh>
    </group>
  );
};
