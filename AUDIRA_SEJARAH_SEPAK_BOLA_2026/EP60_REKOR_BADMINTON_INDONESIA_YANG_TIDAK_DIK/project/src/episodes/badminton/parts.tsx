// EP60 Rekor Badminton Indonesia — MARBLEMUSEUM scene parts (Remotion + R3F).
// G21 rebuild after BATIKFORGE (jury 3.42). One marble museum environment per story beat: hall (hook, intro,
// payoff), trophy hall (14 Piala Thomas on plinths), records gallery (1994 → 2002), gallery wing (Rudy Hartono
// stele), banner room (Barcelona 1992 flag + medal vitrine) and vitrine room (shuttle macro + hourglass).
// Every environment has a slab floor, an oxblood wall with marble dado and fluted columns (never a flat
// empty background), a warm key spot + cool rim spot, and one hero object. Eight scene sets stay mounted and
// swap with `visible` (a SceneText that mounts mid-render never syncs its font, EP57 frame-37 timeout).
// Real people are grey-stone steles with engraved brass name plates (no face, no likeness, no logo).
import React, { useMemo } from "react";
import * as THREE from "three";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { SceneText } from "../../core/polish/Drei.tsx";
import { Racket, Shuttlecock } from "../../core/sport/Equipment.tsx";
import { MARBLE_PALETTE as MP } from "../../kits/marblemuseum/lib/palette.ts";
import { makeFloorTexture, makeGiltMaterial, makeMarbleMaterial } from "../../kits/marblemuseum/lib/materials.ts";
import { clamp01, lerp, pop, ramp, rnd, sceneAt, type SceneId, type V3 } from "./timeline.ts";

// ───────────────────────────── environments
export type Env = "hall" | "trophy" | "records" | "wing" | "banner" | "vitrine";
export const ENV_OF: Record<SceneId, Env> = {
  c00: "hall",
  c01: "hall",
  c02: "trophy",
  c03: "records",
  c04: "wing",
  c05: "banner",
  c06: "vitrine",
  c07: "hall",
};
/** Background, fog colour and fog density per environment (warm museum dark, never flat black). */
export const ENV_LOOK: Record<Env, { bg: string; fog: string; density: number }> = {
  hall: { bg: "#140F0C", fog: "#1A130F", density: 0.03 },
  trophy: { bg: "#120D0A", fog: "#18110D", density: 0.034 },
  records: { bg: "#110E0C", fog: "#17120F", density: 0.03 },
  wing: { bg: "#0F0A09", fog: "#150D0B", density: 0.036 },
  banner: { bg: "#130B0A", fog: "#1A0E0C", density: 0.034 },
  vitrine: { bg: "#0D0B0C", fog: "#121012", density: 0.04 },
};

export const GOLD = "#E5B85C";
const GOLD_DIM = "#5A4630";
const ENGRAVE = "#2A1D0C";
const RED = "#C8102E";
const WHITE = "#F2EDE3";
const BRONZE = "#5E4C37";
const WARM = "#FFD9A8";
const COOL = "#8FB4FF";

// ───────────────────────────── GLB ids (public/models/polyfork)
const GLB = {
  goblet: "prop/goblet-87c3ba",
  ewer: "prop/golden-ewer-2fcdec",
  cabinet: "prop/trophy-cabinet-e963ac",
  rulebook: "prop/core-rulebook-4aedc7",
  coin: "prop/gold-coin-29afc1",
  hourglass: "prop/an-hourglass-with-sand-ec9f11",
  stanchion: "prop/velvet-rope-stanchion-0b761a",
  chandelier: "prop/crystal-chandelier-55d279",
  urn: "prop/gilded-urn-palm-435c00",
} as const;

// ───────────────────────────── shared materials (built once, lazily: the floor texture needs a canvas)
const flutedShaft = (r: number, h: number) => {
  const geo = new THREE.CylinderGeometry(r * 0.92, r, h, 96, 1, true);
  const pos = geo.attributes.position as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const k = 1 - 0.05 * Math.pow(Math.abs(Math.cos(Math.atan2(z, x) * 10)), 0.6);
    pos.setX(i, x * k);
    pos.setZ(i, z * k);
  }
  geo.computeVertexNormals();
  return geo;
};

type Mats = {
  marble: THREE.Material;
  plinth: THREE.Material;
  stone: THREE.Material;
  gilt: THREE.Material;
  floor: THREE.Material;
  wall: THREE.Material;
  glass: THREE.Material;
  bronze: THREE.Material;
  velvet: THREE.Material;
  shaft: THREE.BufferGeometry;
};
let cache: Mats | null = null;
const mats = (): Mats => {
  if (cache) return cache;
  const tex = makeFloorTexture();
  tex.repeat.set(14, 14);
  cache = {
    marble: makeMarbleMaterial({ color: "#CFC6B4", roughness: 0.3 }),
    plinth: makeMarbleMaterial({ color: MP.plinth, roughness: 0.26, scale: 3.4, strength: 0.8 }),
    stone: makeMarbleMaterial({ color: "#8A8782", roughness: 0.55, scale: 1.8, strength: 0.4 }),
    gilt: makeGiltMaterial(),
    floor: new THREE.MeshPhysicalMaterial({ map: tex, roughness: 0.2, clearcoat: 0.6, clearcoatRoughness: 0.12 }),
    wall: new THREE.MeshPhysicalMaterial({ color: MP.wallOxblood, roughness: 0.85, sheen: 0.3, sheenColor: new THREE.Color("#C07A60") }),
    glass: new THREE.MeshPhysicalMaterial({ color: "#E8F0F4", roughness: 0.04, transparent: true, opacity: 0.13, clearcoat: 1, depthWrite: false, side: THREE.DoubleSide }),
    bronze: new THREE.MeshPhysicalMaterial({ color: BRONZE, metalness: 0.85, roughness: 0.45 }),
    velvet: new THREE.MeshPhysicalMaterial({ color: MP.wallOxblood, roughness: 0.9, sheen: 1, sheenColor: new THREE.Color("#C0605A") }),
    shaft: flutedShaft(0.3, 6),
  };
  // EP04 gold recipe: light clearcoat, no milky haze
  for (const m of [cache.marble, cache.plinth, cache.stone]) (m as THREE.MeshPhysicalMaterial).clearcoat = 0.1;
  return cache;
};

// ───────────────────────────── building blocks
const Box: React.FC<{ a: V3; at?: V3; m: THREE.Material; rot?: V3; r?: number }> = ({ a, at = [0, 0, 0], m, rot, r = 0.03 }) => (
  <mesh position={at} rotation={rot} material={m} castShadow receiveShadow>
    <RoundedBoxGeo args={a} radius={Math.min(r, Math.min(...a) * 0.45)} />
  </mesh>
);

/** Marble plinth: base, veined shaft, thin gilt band, cap. Top at y = h. `s` grows it from the floor. */
const Plinth: React.FC<{ at: V3; h?: number; w?: number; s?: number }> = ({ at, h = 0.9, w = 0.46, s = 1 }) => {
  const k = mats();
  return (
    <group position={at} scale={[1, s || 0.0001, 1]} visible={s > 0.001}>
      <Box a={[w + 0.1, 0.08, w + 0.1]} at={[0, 0.04, 0]} m={k.plinth} />
      <Box a={[w, h - 0.16, w]} at={[0, 0.08 + (h - 0.16) / 2, 0]} m={k.plinth} />
      <Box a={[w + 0.03, 0.025, w + 0.03]} at={[0, h - 0.09, 0]} m={k.gilt} r={0.006} />
      <Box a={[w + 0.08, 0.08, w + 0.08]} at={[0, h - 0.04, 0]} m={k.plinth} />
    </group>
  );
};

/** Engraved brass plaque: gilt plate, dark inset line, charcoal lettering. */
type Line = { text: string; size: number; y: number; font?: string };
const Plaque: React.FC<{ at: V3; w: number; h: number; lines: Line[]; rot?: V3; s?: number }> = ({ at, w, h, lines, rot, s = 1 }) => {
  const k = mats();
  return (
    <group position={at} rotation={rot} scale={s || 0.0001} visible={s > 0.001}>
      <Box a={[w, h, 0.018]} m={k.gilt} r={0.006} />
      <mesh position={[0, 0, 0.0095]}>
        <planeGeometry args={[w - 0.022, h - 0.022]} />
        <meshStandardMaterial color={MP.giltDeep} metalness={0.9} roughness={0.4} />
      </mesh>
      <mesh position={[0, 0, 0.0098]}>
        <planeGeometry args={[w - 0.034, h - 0.034]} />
        <meshStandardMaterial color={MP.gilt} metalness={1} roughness={0.32} />
      </mesh>
      {/* inset bevel: a bright edge just below-right of each engraved line */}
      {lines.map((l, i) => (
        <SceneText key={`b${i}`} position={[l.size * 0.03, l.y - l.size * 0.03, 0.0102]} fontSize={l.size} color="#F6DC98" anchorX="center" anchorY="middle" letterSpacing={0.06} font={l.font ?? "serif"}>
          {l.text}
        </SceneText>
      ))}
      {lines.map((l, i) => (
        <SceneText key={i} position={[0, l.y, 0.0105]} fontSize={l.size} color={ENGRAVE} anchorX="center" anchorY="middle" letterSpacing={0.06} font={l.font ?? "serif"}>
          {l.text}
        </SceneText>
      ))}
    </group>
  );
};

const Column: React.FC<{ at: V3 }> = ({ at }) => {
  const k = mats();
  return (
    <group position={at}>
      <Box a={[0.95, 0.24, 0.95]} at={[0, 0.12, 0]} m={k.marble} />
      <mesh material={k.marble} position={[0, 0.3, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.36, 0.07, 12, 48]} />
      </mesh>
      <mesh geometry={k.shaft} material={k.marble} position={[0, 3.3, 0]} castShadow receiveShadow />
      <mesh material={k.marble} position={[0, 6.4, 0]}>
        <cylinderGeometry args={[0.48, 0.34, 0.24, 48]} />
      </mesh>
      <Box a={[1.0, 0.16, 1.0]} at={[0, 6.6, 0]} m={k.marble} />
    </group>
  );
};

/** Gilt moulding frame on the wall (four thin bars). */
const Moulding: React.FC<{ at: V3; w: number; h: number }> = ({ at, w, h }) => {
  const k = mats();
  const b = 0.035;
  return (
    <group position={at}>
      <Box a={[w, b, b]} at={[0, h / 2, 0]} m={k.gilt} r={0.008} />
      <Box a={[w, b, b]} at={[0, -h / 2, 0]} m={k.gilt} r={0.008} />
      <Box a={[b, h, b]} at={[-w / 2, 0, 0]} m={k.gilt} r={0.008} />
      <Box a={[b, h, b]} at={[w / 2, 0, 0]} m={k.gilt} r={0.008} />
    </group>
  );
};

/** Gallery shell: polished slab floor, oxblood back wall with marble dado + gilt rail, mouldings, fluted columns. */
const Shell: React.FC<{ z: number; cols: V3[]; panels?: number[] }> = ({ z, cols, panels = [] }) => {
  const k = mats();
  return (
    <>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} material={k.floor} receiveShadow>
        <planeGeometry args={[30, 30]} />
      </mesh>
      <mesh position={[0, 4, z]} material={k.wall} receiveShadow>
        <planeGeometry args={[16, 8]} />
      </mesh>
      <Box a={[16, 1.0, 0.14]} at={[0, 0.5, z + 0.07]} m={k.marble} />
      <Box a={[16, 0.05, 0.18]} at={[0, 1.02, z + 0.09]} m={k.gilt} r={0.01} />
      <Box a={[16, 0.22, 0.2]} at={[0, 6.9, z + 0.1]} m={k.marble} />
      {panels.map((x) => (
        <Moulding key={x} at={[x, 2.75, z + 0.02]} w={1.1} h={2.1} />
      ))}
      {cols.map((c) => (
        <Column key={`${c[0]}:${c[2]}`} at={c} />
      ))}
    </>
  );
};

// ───────────────────────────── lights: spot with its own target (warm key / cool rim / wall wash)
const Spot: React.FC<{ from: V3; to: V3; color: string; i: number; angle?: number; pen?: number; shadow?: boolean }> = ({ from, to, color, i, angle = 0.32, pen = 0.7, shadow }) => {
  const target = useMemo(() => new THREE.Object3D(), []);
  target.position.set(to[0], to[1], to[2]);
  return (
    <>
      <primitive object={target} />
      <spotLight
        position={from}
        target={target}
        color={color}
        intensity={i}
        angle={angle}
        penumbra={pen}
        decay={1.5}
        distance={24}
        castShadow={shadow}
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.03}
      />
    </>
  );
};

/** Faint additive light cone (museum spot beam in the haze). */
const Beam: React.FC<{ at: V3; h: number; r: number; o?: number }> = ({ at, h, r, o = 0.045 }) => (
  <mesh position={[at[0], at[1] - h / 2, at[2]]}>
    <coneGeometry args={[r, h, 40, 1, true]} />
    <meshBasicMaterial color="#FFE2BC" transparent opacity={o} depthWrite={false} blending={THREE.AdditiveBlending} side={THREE.DoubleSide} toneMapped={false} />
  </mesh>
);

/** Warm key (shadows) + cool rim + low warm wash grazing the back wall. */
const Rig: React.FC<{ key0: V3; to: V3; rim: V3; wallZ: number; ki?: number; ri?: number; ka?: number; washD?: number }> = ({ key0, to, rim, wallZ, ki = 42, ri = 24, ka = 0.32, washD = 2.5 }) => (
  <>
    {/* museum spots 30% dimmer and narrower than r1 (EP04 gold recipe) */}
    <Spot from={key0} to={to} color={WARM} i={ki * 0.7} angle={ka * 0.85} shadow />
    <Spot from={rim} to={to} color={COOL} i={ri * 0.7} angle={0.34} />
    <Spot from={[0, 0.25, wallZ + washD]} to={[0, 3.2, wallZ]} color={MP.rimWarm} i={11} angle={0.85} pen={1} />
  </>
);

/** Tight hero key: one per plinth/stele (angle 0.35, penumbra 0.6). */
const HeroKey: React.FC<{ from: V3; to: V3; i?: number }> = ({ from, to, i = 18 }) => <Spot from={from} to={to} color={WARM} i={i} angle={0.35} pen={0.6} />;

// ───────────────────────────── gold objects
/** Polished gold goblet (GLB, metalness 1, roughness 0.2). `lit` false = dim bronze; `glow` boosts the climax. */
/** Gold PBR for every cup: #d4a63a, metalness 1, roughness 0.22, envMapIntensity 1.4 (set on the loaded GLB materials). */
const CUP = "#d4a63a";
const EnvBoost: React.FC<{ v?: number; children: React.ReactNode }> = ({ v = 1.4, children }) => {
  const ref = React.useRef<THREE.Group>(null);
  React.useLayoutEffect(() => {
    ref.current?.traverse((o) => {
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | THREE.MeshStandardMaterial[] | undefined;
      if (!m) return;
      for (const x of Array.isArray(m) ? m : [m]) if ("envMapIntensity" in x) x.envMapIntensity = v;
    });
  });
  return <group ref={ref}>{children}</group>;
};

export const Goblet: React.FC<{ at: V3; size?: number; s?: number; lit?: boolean; rotY?: number; glow?: number; tint?: string; rough?: number }> = ({ at, size = 0.34, s = 1, lit = true, rotY = 0, glow = 0, tint = CUP, rough = 0.22 }) => (
  <group position={at} rotation={[0, rotY, 0]} scale={s || 0.0001} visible={s > 0.001}>
    <EnvBoost v={lit ? 1.4 : 0.6}>
      <AssetModel
        id={GLB.goblet}
        size={size}
        ground
        tint={lit ? tint : GOLD_DIM}
        metalness={1}
        roughness={lit ? rough : 0.5}
        emissive={lit ? "#6b4a10" : undefined}
        emissiveIntensity={0.25 + glow}
      />
    </EnvBoost>
  </group>
);

const Gold: React.FC<{ id: string; at: V3; size: number; s?: number; rot?: V3; glow?: number }> = ({ id, at, size, s = 1, rot, glow = 0 }) => (
  <group position={at} rotation={rot} scale={s || 0.0001} visible={s > 0.001}>
    <EnvBoost>
      <AssetModel id={id} size={size} ground tint={CUP} metalness={1} roughness={0.22} emissive="#6b4a10" emissiveIntensity={0.25 + glow} />
    </EnvBoost>
  </group>
);

/** Velvet cushion on a plinth top. */
const Cushion: React.FC<{ at: V3; w?: number }> = ({ at, w = 0.42 }) => <Box a={[w, 0.06, w]} at={at} m={mats().velvet} r={0.025} />;

/** Glass vitrine with gilt base and top edges. */
const Vitrine: React.FC<{ at: V3; w: number; h: number }> = ({ at, w, h }) => {
  const k = mats();
  return (
    <group position={at}>
      <mesh position={[0, h / 2, 0]} material={k.glass}>
        <boxGeometry args={[w, h, w]} />
      </mesh>
      <Box a={[w + 0.02, 0.02, w + 0.02]} at={[0, 0.01, 0]} m={k.gilt} r={0.005} />
      <Box a={[w + 0.02, 0.016, w + 0.02]} at={[0, h, 0]} m={k.gilt} r={0.005} />
    </group>
  );
};

/** Grey-stone stele for a real athlete: rounded top, bronze relief, engraved brass name plate (faceless). */
const Stele: React.FC<{ at: V3; h: number; w: number; name: string; sub: string; s?: number; rotY?: number }> = ({ at, h, w, name, sub, s = 1, rotY = 0 }) => {
  const k = mats();
  const body = h - 0.12 - w / 2;
  return (
    <group position={at} rotation={[0, rotY, 0]} scale={s || 0.0001} visible={s > 0.001}>
      <Box a={[w + 0.2, 0.12, 0.36]} at={[0, 0.06, 0]} m={k.marble} />
      <Box a={[w, body, 0.16]} at={[0, 0.12 + body / 2, 0]} m={k.stone} r={0.02} />
      <mesh position={[0, 0.12 + body, 0]} rotation={[-Math.PI / 2, 0, 0]} material={k.stone} castShadow>
        <cylinderGeometry args={[w / 2, w / 2, 0.16, 48, 1, false, -Math.PI / 2, Math.PI]} />
      </mesh>
      {/* bronze relief: crossed racket + shuttle */}
      <group position={[0, 0.12 + body * 0.86, 0.085]} rotation={[0, 0, -0.5]} scale={0.62 * (w / 0.6)}>
        <Racket kind="badminton" color={BRONZE} />
      </group>
      <Plaque at={[0, 0.12 + body * 0.6, 0.09]} w={w * 0.82} h={0.2 * (w / 0.6)} lines={[{ text: name, size: 0.062 * (w / 0.6), y: 0.025 * (w / 0.6) }, { text: sub, size: 0.036 * (w / 0.6), y: -0.05 * (w / 0.6) }]} />
    </group>
  );
};

// ───────────────────────────── environments
const HallEnv: React.FC = () => (
  <>
    <Shell z={-3.2} cols={[[-1.55, 0, -2.4], [1.55, 0, -2.4], [-3.0, 0, -2.4], [3.0, 0, -2.4]]} panels={[0, -2.3, 2.3]} />
    <Rig key0={[1.2, 4.2, 2.5]} to={[0, 0.9, 0]} rim={[-1.6, 3.6, -2.2]} wallZ={-3.2} />
  </>
);

const TrophyEnv: React.FC = () => (
  <>
    <Shell z={-9.6} cols={[0.6, -1.7, -4.0, -6.3].flatMap((z) => [[-1.7, 0, z] as V3, [1.7, 0, z] as V3])} panels={[-1.6, 1.6]} />
    <AssetModel id={GLB.cabinet} size={2.4} ground position={[0, 0, -9.0]} />
    <Rig key0={[0.8, 4.5, 2.5]} to={[0, 1.2, -2.7]} rim={[0, 4.0, -7.5]} wallZ={-9.6} ki={40} ka={0.42} />
  </>
);

const RecordsEnv: React.FC = () => {
  const k = mats();
  return (
    <>
      <Shell z={-2.8} cols={[[-1.6, 0, -2.1], [1.6, 0, -2.1]]} panels={[0]} />
      {/* inlaid floor medallion under the records */}
      <mesh position={[0, 0.004, -0.05]} rotation={[-Math.PI / 2, 0, 0]} material={k.plinth} receiveShadow>
        <circleGeometry args={[1.25, 96]} />
      </mesh>
      <mesh position={[0, 0.006, -0.05]} rotation={[-Math.PI / 2, 0, 0]} material={k.gilt}>
        <ringGeometry args={[1.25, 1.31, 96]} />
      </mesh>
      <Rig key0={[1.6, 4.0, 2.5]} to={[0, 0.7, 0]} rim={[-1.8, 3.2, -2.0]} wallZ={-2.8} ki={40} ka={0.4} />
    </>
  );
};

const WingEnv: React.FC = () => {
  const k = mats();
  return (
    <>
      <Shell z={-2.4} cols={[[-1.7, 0, -1.8], [2.3, 0, -1.8]]} panels={[-0.3]} />
      {/* marble wall pier carrying the All England calendar */}
      <Box a={[1.5, 2.4, 0.2]} at={[0.95, 1.2, -1.12]} m={k.marble} rot={[0, -0.22, 0]} />
      <Rig key0={[-1.2, 4.2, 2.5]} to={[-0.25, 1.1, 0]} rim={[1.4, 3.4, -2.2]} wallZ={-2.4} ki={44} ka={0.3} washD={1.0} />
      <Spot from={[1.9, 3.5, 1.6]} to={[0.95, 1.2, -1.0]} color={WARM} i={14} angle={0.3} />
    </>
  );
};

const BannerEnv: React.FC = () => (
  <>
    <Shell z={-2.2} cols={[[-2.15, 0, -1.6], [2.15, 0, -1.6]]} />
    <Rig key0={[0.9, 4.0, 2.5]} to={[0, 1.0, -0.5]} rim={[-1.6, 3.4, -1.6]} wallZ={-2.2} ki={40} ka={0.36} />
    {/* the banner's own soft spot (flag hangs left of centre) */}
    <Spot from={[-1.0, 3.8, 0.6]} to={[-1.05, 1.75, -2.1]} color="#FFE6C8" i={18} angle={0.3} pen={0.9} />
  </>
);

const VitrineEnv: React.FC = () => (
  <>
    <Shell z={-2.4} cols={[[-1.3, 0, -1.8], [1.6, 0, -1.8]]} panels={[0.1]} />
    <Rig key0={[0.9, 3.6, 2.4]} to={[0, 1.0, 0]} rim={[-1.0, 2.8, -1.6]} wallZ={-2.4} ki={34} ri={26} ka={0.26} />
    <Spot from={[1.4, 3.2, 1.2]} to={[0.8, 0.8, -0.55]} color={WARM} i={18} angle={0.3} />
  </>
);

const ENVS: { env: Env; C: React.FC }[] = [
  { env: "hall", C: HallEnv },
  { env: "trophy", C: TrophyEnv },
  { env: "records", C: RecordsEnv },
  { env: "wing", C: WingEnv },
  { env: "banner", C: BannerEnv },
  { env: "vitrine", C: VitrineEnv },
];

export const Hall: React.FC<{ t: number }> = ({ t }) => {
  const env = ENV_OF[sceneAt(t).id];
  return (
    <>
      {/* low warm fill only: each environment adds a warm key, a cool rim and a wall wash */}
      <hemisphereLight args={["#FFE9CF", "#1A120C", 0.11]} />
      {ENVS.map(({ env: e, C }) => (
        <group key={e} visible={e === env}>
          <C />
        </group>
      ))}
    </>
  );
};

// ───────────────────────────── c00 hook: shuttles rain down onto the marble hall, one settles on the velvet plinth
const C00: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Plinth at={[0, 0, 0]} h={0.95} w={0.5} />
    <Cushion at={[0, 0.98, 0]} />
    {Array.from({ length: 7 }, (_, i) => {
      const t0 = 0.05 + i * 0.3;
      const k = clamp01((t - t0) / 0.95);
      const hero = i === 3;
      const land: V3 = hero ? [0, 1.01, 0] : [-1.0 + i * 0.33 + (rnd(i) - 0.5) * 0.1, 0.02, 0.35 + rnd(i + 9) * 0.6];
      const y = lerp(3.6, land[1], k * k);
      const settled = k >= 1;
      const tip = hero ? 0 : settled ? 1.35 : 0.2 * Math.sin(t * 6 + i);
      return <Shuttlecock key={i} position={[land[0], y + (settled && !hero ? 0.03 : 0), land[2]]} rotation={[tip, i, settled && !hero ? 0.4 : 0]} scale={hero ? 5 : 4} />;
    })}
    <Beam at={[0, 3.6, 0]} h={3.4} r={0.6} />
    <HeroKey from={[0.4, 3.6, 1.6]} to={[0, 1.0, 0]} />
  </>
);

// ───────────────────────────── c01: AUDIRA plaque on the wall, the Piala Thomas replaces the shuttle on the plinth
const C01: React.FC<{ t: number }> = ({ t }) => {
  const swap = ramp(t, 7.0, 7.5);
  return (
    <>
      <Plinth at={[0, 0, 0]} h={0.95} w={0.5} />
      <Cushion at={[0, 0.98, 0]} />
      <Shuttlecock position={[0, 1.01, 0]} rotation={[0, 0.6, 0]} scale={5 * (1 - swap) || 0.0001} />
      <Goblet at={[0, 1.01, 0]} size={0.6} s={pop(t, 7.2)} glow={0.1} />
      <Plaque at={[0, 2.35, -3.08]} w={1.2} h={0.38} s={pop(t, 5.0)} lines={[{ text: "AUDIRA", size: 0.16, y: 0.04, font: "display" }, { text: "GALERI REKOR BULU TANGKIS", size: 0.045, y: -0.11 }]} />
      <Beam at={[0, 3.6, 0]} h={3.4} r={0.6} />
      <HeroKey from={[0.4, 3.6, 1.6]} to={[0, 1.0, 0]} />
    </>
  );
};

// ───────────────────────────── c02 trophy wall: 14 Piala Thomas on four marble shelves (4·4·3·3), lit one by one
const WALL_Z = -2.75;
const SHELF_Y = [0.42, 0.9, 1.38, 1.86];
const SHELF_N = [4, 4, 3, 3];
const CUPS: V3[] = SHELF_Y.flatMap((y, r) => Array.from({ length: SHELF_N[r] }, (_, c) => [(c - (SHELF_N[r] - 1) / 2) * 0.36, y + 0.03, WALL_Z + 0.2] as V3));
const C02: React.FC<{ t: number }> = ({ t }) => {
  const k = mats();
  const glow = 0.15 + (t > 22.2 ? 0.25 * ramp(t, 22.2, 23.3) : 0);
  return (
    <>
      {/* marble niche: veined back board, oxblood velvet panel, gilt-edged shelves */}
      <Box a={[1.72, 2.5, 0.14]} at={[0, 1.25, WALL_Z]} m={k.marble} />
      <Box a={[1.5, 2.06, 0.02]} at={[0, 1.18, WALL_Z + 0.075]} m={k.velvet} r={0.008} />
      <Box a={[1.86, 0.16, 0.42]} at={[0, 0.08, WALL_Z + 0.14]} m={k.plinth} />
      {SHELF_Y.map((y) => (
        <group key={y}>
          <Box a={[1.56, 0.05, 0.34]} at={[0, y, WALL_Z + 0.2]} m={k.plinth} r={0.01} />
          <Box a={[1.57, 0.014, 0.01]} at={[0, y - 0.012, WALL_Z + 0.372]} m={k.gilt} r={0.004} />
        </group>
      ))}
      {CUPS.map((at, i) => (
        <Goblet key={i} at={[at[0], at[1], at[2]]} size={0.27} lit={t > 12.6 + i * 0.2} s={pop(t, 10.4 + i * 0.05)} rotY={0.3 * (i % 2 ? 1 : -1)} glow={glow} />
      ))}
      <HeroKey from={[0, 4.0, 0.9]} to={[0, 1.2, WALL_Z]} i={26} />
      {/* grazing shelf lights from both sides + low front fill so the 14 cups read gold, not bronze */}
      <Spot from={[-1.3, 2.3, WALL_Z + 1.0]} to={[0, 1.15, WALL_Z + 0.2]} color={WARM} i={16} angle={0.55} pen={0.8} />
      <Spot from={[1.3, 2.3, WALL_Z + 1.0]} to={[0, 1.15, WALL_Z + 0.2]} color={WARM} i={16} angle={0.55} pen={0.8} />
      <Spot from={[0, 1.1, WALL_Z + 2.6]} to={[0, 1.15, WALL_Z + 0.2]} color="#FFE6C8" i={10} angle={0.4} pen={0.9} />
      <Beam at={[0, 3.6, WALL_Z + 0.6]} h={2.6} r={0.8} o={t > 12.6 ? 0.035 : 0} />
    </>
  );
};

// ───────────────────────────── c03 records gallery: five rising plinths 1994 → 2002, a cup on each, brass year plates
const YEARS = ["1994", "1996", "1998", "2000", "2002"];
const C03: React.FC<{ t: number }> = ({ t }) => (
  <>
    {YEARS.map((yr, i) => {
      const x = -0.6 + i * 0.3;
      const z = 0.45 - i * 0.4;
      const h = 0.4 + i * 0.16;
      const sp = pop(t, 25.4 + i * 0.7);
      return (
        <group key={yr}>
          <Plinth at={[x, 0, z]} h={h} w={0.28} s={sp} />
          <Plaque at={[x, h * 0.55, z + 0.15]} w={0.24} h={0.09} s={sp} lines={[{ text: yr, size: 0.055, y: 0, font: "display" }]} />
          <Goblet at={[x, h, z]} size={0.26} s={pop(t, 29.0 + i * 0.5)} glow={t > 31.4 ? 0.3 * ramp(t, 31.4, 32.2) : 0} />
        </group>
      );
    })}
    <HeroKey from={[0.3, 3.8, 1.8]} to={[0, 0.7, -0.35]} i={16} />
  </>
);

// ───────────────────────────── c04 gallery wing: Rudy Hartono stele, All England calendar 68 → 74, the record book
const C04: React.FC<{ t: number }> = ({ t }) => {
  const k = mats();
  const open = ramp(t, 51.3, 52.4);
  return (
    <>
      <Stele at={[-0.25, 0, 0]} h={2.0} w={0.62} name="RUDY HARTONO" sub="ALL ENGLAND · 8 GELAR" s={pop(t, 38.0)} rotY={0.12} />
      <HeroKey from={[-0.5, 3.8, 2.0]} to={[-0.25, 1.3, 0]} i={12} />
      {/* calendar plate on the marble pier */}
      <group position={[0.95, 1.25, -1.0]} rotation={[0, -0.22, 0]} scale={pop(t, 44.2) || 0.001} visible={t > 44.2}>
        <Box a={[1.24, 0.66, 0.02]} m={k.gilt} r={0.008} />
        <mesh position={[0, 0, 0.0105]}>
          <planeGeometry args={[1.2, 0.62]} />
          <meshStandardMaterial color={MP.giltDeep} metalness={0.9} roughness={0.42} />
        </mesh>
        <mesh position={[0, 0, 0.011]}>
          <planeGeometry args={[1.18, 0.6]} />
          <meshStandardMaterial color={MP.gilt} metalness={1} roughness={0.32} />
        </mesh>
        <SceneText position={[0, 0.2, 0.013]} fontSize={0.09} color={ENGRAVE} anchorX="center" anchorY="middle" letterSpacing={0.1} font="serif">
          ALL ENGLAND
        </SceneText>
        {Array.from({ length: 7 }, (_, i) => {
          const x = -0.48 + i * 0.16;
          const tick = t > 44.6 + i * 0.45;
          return (
            <group key={i} position={[x, -0.04, 0.013]}>
              <SceneText position={[0, 0.05, 0]} fontSize={0.07} color={ENGRAVE} anchorX="center" anchorY="middle" font="display">
                {`'${68 + i}`}
              </SceneText>
              <group visible={tick} position={[0, -0.1, 0.002]}>
                <mesh position={[-0.022, -0.01, 0]} rotation={[0, 0, 0.8]}>
                  <planeGeometry args={[0.055, 0.016]} />
                  <meshBasicMaterial color={ENGRAVE} />
                </mesh>
                <mesh position={[0.018, 0.018, 0]} rotation={[0, 0, -0.95]}>
                  <planeGeometry args={[0.1, 0.016]} />
                  <meshBasicMaterial color={ENGRAVE} />
                </mesh>
              </group>
            </group>
          );
        })}
      </group>
      {/* record book on a marble pedestal; the oxblood cover opens on "Guinness" */}
      <Plinth at={[0.7, 0, 0.6]} h={0.85} w={0.5} s={pop(t, 49.2)} />
      {/* book key on only once the plinth stands, so the glossy floor never flares bottom-right */}
      {t > 49.2 && <Spot from={[1.2, 3.2, 2.2]} to={[0.7, 0.9, 0.6]} color={WARM} i={5} angle={0.2} />}
      <group position={[0.7, 0.85, 0.6]} rotation={[0, -0.35, 0]} scale={pop(t, 49.4) || 0.001} visible={t > 49.4}>
        <AssetModel id={GLB.rulebook} size={0.46} ground />
        <group position={[-0.23, 0.05, 0]} rotation={[0, 0, open * 2.5]}>
          <Box a={[0.46, 0.012, 0.44]} at={[0.23, 0.006, 0]} m={k.velvet} r={0.004} />
        </group>
        <group visible={open > 0.3} position={[0, 0.052, 0]} rotation={[-Math.PI / 2, 0, 0]}>
          <mesh>
            <planeGeometry args={[0.42, 0.4]} />
            <meshStandardMaterial color="#F1E8D6" roughness={0.9} />
          </mesh>
          <SceneText position={[0, 0.07, 0.003]} fontSize={0.055} color="#3B2414" anchorX="center" anchorY="middle" font="serif">
            REKOR DUNIA
          </SceneText>
          <SceneText position={[0, -0.06, 0.003]} fontSize={0.13} color={MP.giltDeep} anchorX="center" anchorY="middle">
            8×
          </SceneText>
        </group>
      </group>
    </>
  );
};

// ───────────────────────────── c05 banner room: Merah Putih in a gilt frame, Susi & Alan steles, the gold-medal vitrine
const FLAG_W = 1.2;
const FLAG_H = 0.8;
const FlagHalf: React.FC<{ t: number; red: boolean }> = ({ t, red }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(FLAG_W, FLAG_H / 2, 30, 4);
    const pos = g.attributes.position as THREE.BufferAttribute;
    for (let i = 0; i < pos.count; i++) {
      const x = pos.getX(i) + FLAG_W / 2;
      pos.setZ(i, 0.02 * (x / FLAG_W) * Math.sin(x * 6 - t * 3));
    }
    g.computeVertexNormals();
    return g;
  }, [t]);
  return (
    <mesh geometry={geo} position={[0, red ? FLAG_H / 4 : -FLAG_H / 4, 0]}>
      <meshPhysicalMaterial color={red ? RED : WHITE} roughness={0.8} sheen={0.6} sheenColor={red ? "#ff9a9a" : "#ffffff"} emissive={red ? RED : "#000000"} emissiveIntensity={red ? 0.12 : 0} side={THREE.DoubleSide} />
    </mesh>
  );
};

const Medal: React.FC<{ t: number; at: V3; s: number; glow: number }> = ({ t, at, s, glow }) => (
  <group position={at} scale={s || 0.0001} visible={s > 0.001} rotation={[0, 0.45 * Math.sin(t * 0.9), 0]}>
    {[-1, 1].map((k) => (
      <group key={k} position={[k * 0.045, 0.15, -0.01]} rotation={[0, 0, k * 0.28]}>
        <mesh>
          <boxGeometry args={[0.04, 0.24, 0.004]} />
          <meshPhysicalMaterial color={RED} roughness={0.75} sheen={0.6} />
        </mesh>
        <mesh position={[0, 0, 0.003]}>
          <boxGeometry args={[0.016, 0.24, 0.004]} />
          <meshPhysicalMaterial color={WHITE} roughness={0.75} sheen={0.6} />
        </mesh>
      </group>
    ))}
    <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
      <cylinderGeometry args={[0.11, 0.11, 0.02, 64]} />
      <meshPhysicalMaterial color={CUP} metalness={1} roughness={0.22} envMapIntensity={1.4} emissive="#5A3A0E" emissiveIntensity={0.12 + glow} clearcoat={0.6} />
    </mesh>
    <mesh position={[0, 0, 0.0115]}>
      <ringGeometry args={[0.072, 0.088, 64]} />
      <meshPhysicalMaterial color="#F5D58A" metalness={1} roughness={0.15} />
    </mesh>
  </group>
);

const C05: React.FC<{ t: number }> = ({ t }) => {
  const k = mats();
  const rise = pop(t, 53.8, 0.6);
  return (
    <>
      {/* framed flag (left of centre, clear of the Susi stele): gilt frame, dark gap, cream mat, dark gap, flag */}
      <group position={[-1.05, 1.78, -2.08]} scale={0.75 * rise || 0.0001} visible={rise > 0.001}>
        <Box a={[1.62, 1.2, 0.06]} m={k.gilt} r={0.012} />
        <mesh position={[0, 0, 0.031]}>
          <planeGeometry args={[1.5, 1.08]} />
          <meshStandardMaterial color="#140C0A" roughness={0.9} />
        </mesh>
        <mesh position={[0, 0, 0.032]}>
          <planeGeometry args={[1.44, 1.02]} />
          <meshStandardMaterial color="#EFE6D2" roughness={0.85} />
        </mesh>
        <mesh position={[0, 0, 0.033]}>
          <planeGeometry args={[1.26, 0.86]} />
          <meshStandardMaterial color="#140C0A" roughness={0.9} />
        </mesh>
        <group position={[0, 0, 0.06]}>
          <FlagHalf t={t} red />
          <FlagHalf t={t} red={false} />
        </group>
      </group>
      <Plaque at={[-1.05, 0.62, -1.99]} w={0.9} h={0.22} s={rise} lines={[{ text: "BARCELONA 1992", size: 0.07, y: 0.025, font: "display" }, { text: "EMAS OLIMPIADE PERTAMA", size: 0.035, y: -0.055 }]} />
      {/* Susi: centred hero stele, fully opaque stone, nothing in front of it */}
      <Stele at={[0, 0, -0.5]} h={1.7} w={0.52} name="SUSI SUSANTI" sub="TUNGGAL PUTRI" s={pop(t, 59.1)} />
      <HeroKey from={[0.2, 3.8, 1.8]} to={[0, 1.0, -0.5]} i={16} />
      <Stele at={[1.05, 0, -0.95]} h={1.45} w={0.44} name="ALAN BUDIKUSUMA" sub="TUNGGAL PUTRA" s={pop(t, 61.1)} rotY={-0.3} />
      <HeroKey from={[1.3, 3.6, 1.4]} to={[1.05, 0.9, -0.95]} i={12} />
      {/* gold medal on an open velvet plinth (no glass) */}
      <Plinth at={[0.95, 0, 0.6]} h={0.85} w={0.46} />
      <Cushion at={[0.95, 0.88, 0.6]} w={0.34} />
      <Medal t={t} at={[0.95, 1.05, 0.6]} s={pop(t, 63.8)} glow={0.35 * ramp(t, 64.5, 65.3)} />
      <HeroKey from={[1.2, 3.4, 2.2]} to={[0.95, 1.0, 0.6]} i={12} />
    </>
  );
};

// ───────────────────────────── c06 vitrine room: the shuttle under glass (macro), the hourglass turns (19-year wait)
const C06: React.FC<{ t: number }> = ({ t }) => {
  const flip = ramp(t, 77.5, 78.6);
  return (
    <>
      <Plinth at={[0, 0, 0]} h={0.9} w={0.5} />
      <Cushion at={[0, 0.93, 0]} w={0.36} />
      <Shuttlecock position={[0, 0.98, 0]} rotation={[1.25, 0.5, 0.2]} scale={3.4} />
      <Vitrine at={[0, 0.9, 0]} w={0.46} h={0.4} />
      <HeroKey from={[-0.3, 3.4, 1.6]} to={[0, 0.95, 0]} i={12} />
      <Plinth at={[0.8, 0, -0.55]} h={0.72} w={0.42} s={pop(t, 74.8)} />
      <group position={[0.8, 0.72, -0.55]} scale={pop(t, 75.1) || 0.0001} visible={t > 75.1}>
        <group position={[0, 0.2, 0]} rotation={[0, 0, flip * Math.PI]}>
          <group position={[0, -0.2, 0]}>
            <AssetModel id={GLB.hourglass} size={0.4} ground />
          </group>
        </group>
      </group>
      <Plaque at={[0.8, 0.4, -0.33]} w={0.36} h={0.13} s={pop(t, 79.3)} lines={[{ text: "AARHUS 2021", size: 0.045, y: 0.016, font: "display" }, { text: "PIALA THOMAS · 3–0", size: 0.022, y: -0.035 }]} />
    </>
  );
};

// ───────────────────────────── c07 payoff: the whole collection under the chandelier, AUDIRA plaque on the wall
const RING = [-62, -38, -14, 14, 38, 62];
const C07: React.FC<{ t: number }> = ({ t }) => {
  const glow = t > 90.6 ? 0.3 * ramp(t, 90.6, 91.6) : 0;
  // key + rim ride the camera orbit (az 40 -> -30 over 85.7 -> 91): key 35 deg camera-left, rim behind
  const az = ((40 - 70 * ramp(t, 85.7, 91.0)) * Math.PI) / 180;
  const orbit = (off: number, r: number, y: number): V3 => [r * Math.sin(az + off), y, r * Math.cos(az + off)];
  return (
    <>
      <Plinth at={[0, 0, 0]} h={1.1} w={0.56} />
      <Goblet at={[0, 1.1, 0]} size={0.62} s={pop(t, 85.8)} glow={0.55 + glow} tint="#e2b54a" rough={0.36} />
      {RING.map((deg, i) => {
        const a = (deg * Math.PI) / 180;
        const at: V3 = [1.05 * Math.sin(a), 0, -0.35 - 0.85 * Math.cos(a)];
        const s = pop(t, i < 2 ? 86.0 + i * 0.15 : i < 4 ? 86.97 + (i - 2) * 0.15 : 88.38 + (i - 4) * 0.15);
        const h = 0.75 + (i % 3) * 0.08;
        return (
          <group key={deg}>
            <Plinth at={at} h={h} w={0.34} s={s} />
            {i % 3 === 0 && <Goblet at={[at[0], h, at[2]]} size={0.32} s={s} glow={glow} />}
            {i % 3 === 1 && <Gold id={GLB.ewer} at={[at[0], h, at[2]]} size={0.34} s={s} glow={glow} />}
            {i % 3 === 2 && <Gold id={GLB.coin} at={[at[0], h + 0.05, at[2]]} size={0.2} s={s} rot={[Math.PI / 2 - 0.3, 0, 0]} glow={glow} />}
          </group>
        );
      })}
      <group position={[0, 3.55, -0.9]}>
        <AssetModel id={GLB.chandelier} size={0.9} />
      </group>
      <Plaque at={[0, 2.35, -3.08]} w={1.5} h={0.42} s={pop(t, 88.4)} lines={[{ text: "AUDIRA SPORTFACTS", size: 0.13, y: 0.05, font: "display" }, { text: "REKOR BULU TANGKIS INDONESIA", size: 0.045, y: -0.11 }]} />
      <Beam at={[0, 3.6, 0]} h={3.4} r={0.7} />
      <HeroKey from={[0, 4.0, 1.6]} to={[0, 1.2, 0]} />
      <Spot from={orbit(0.6, 2.2, 2.7)} to={[0, 1.35, 0]} color={WARM} i={22} angle={0.3} pen={0.6} />
      <Spot from={orbit(Math.PI - 0.5, 1.8, 2.4)} to={[0, 1.35, 0]} color={COOL} i={18} angle={0.3} pen={0.7} />
    </>
  );
};

const SETS: { id: SceneId; C: React.FC<{ t: number }> }[] = [
  { id: "c00", C: C00 },
  { id: "c01", C: C01 },
  { id: "c02", C: C02 },
  { id: "c03", C: C03 },
  { id: "c04", C: C04 },
  { id: "c05", C: C05 },
  { id: "c06", C: C06 },
  { id: "c07", C: C07 },
];
export const Sets: React.FC<{ t: number }> = ({ t }) => {
  const cur = sceneAt(t).id;
  return (
    <>
      {SETS.map(({ id, C }) => (
        <group key={id} visible={id === cur}>
          <C t={t} />
        </group>
      ))}
    </>
  );
};

// ───────────────────────────── camera-locked foreground, close to the lens (out of focus), one per scene, in a corner
type Fg = { kind: "stanchion" | "goblet" | "column" | "shuttle"; at: V3; rot?: V3; s: number };
const FG: Record<SceneId, Fg[]> = {
  c00: [{ kind: "stanchion", at: [-0.36, -0.95, -1.8], s: 0.9 }],
  c01: [{ kind: "stanchion", at: [0.36, -0.95, -1.8], s: 0.9 }],
  c02: [{ kind: "goblet", at: [-0.36, -0.95, -1.9], s: 0.62 }],
  c03: [{ kind: "column", at: [0.44, 0, -1.6], s: 0.09 }],
  // c04–c06: a soft marble column edge / rope post close to the lens for depth
  c04: [{ kind: "column", at: [-0.27, 0, -1.2], s: 0.11 }],
  c05: [{ kind: "column", at: [-0.28, 0, -1.2], s: 0.1 }],
  c06: [{ kind: "stanchion", at: [-0.17, -0.72, -1.2], s: 0.8 }],
  c07: [{ kind: "goblet", at: [0.36, -0.95, -1.9], s: 0.62 }],
};

export const LensForeground: React.FC<{ t: number; pos: readonly number[]; target: readonly number[] }> = ({ t, pos, target }) => {
  const q = useMemo(() => {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...target), new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [pos[0], pos[1], pos[2], target[0], target[1], target[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const cur = sceneAt(t).id;
  const k = mats();
  return (
    <group position={pos as V3} quaternion={q}>
      {(Object.keys(FG) as SceneId[]).map((id) => (
        <group key={id} visible={id === cur}>
          {FG[id].map((f, i) => {
            if (f.kind === "shuttle") return <Shuttlecock key={i} position={f.at} rotation={f.rot} scale={f.s} />;
            if (f.kind === "goblet") return <Goblet key={i} at={f.at} size={f.s} />;
            if (f.kind === "stanchion")
              return (
                <group key={i} position={f.at}>
                  <AssetModel id={GLB.stanchion} size={f.s} ground tint={MP.gilt} metalness={1} roughness={0.3} />
                </group>
              );
            return (
              <mesh key={i} position={f.at} material={k.marble}>
                <cylinderGeometry args={[f.s, f.s, 2.6, 48]} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};
