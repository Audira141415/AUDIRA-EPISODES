// EP57 Djokovic — TOYDIORAMA sets. One walnut toy-theatre stage (floor top at y = 0, apron at z = 1.4,
// footlights, velvet folds) and seven scenery sets that swap behind a dip at each cut (timeline.ts).
// Rule 15: generic toy figures only (no faces of real people, no official logos); names are paper labels.
// Each set brings its own light rig: warm subject spot (target = Object3D), #F5E8D3 ambient, short cool rim.
import React, { useMemo } from "react";
import * as THREE from "three";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { POLISH, RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { SceneText } from "../../core/polish/Drei.tsx";
import { ToyPerson, SKIN_TONES, type Look, type PoseName } from "../../core/polish/Person.tsx";
import { Racket } from "../../core/sport/Equipment.tsx";
import { mixPose, sportPose, type Action } from "../../core/sport/poses.ts";
import { TOYDIORAMA_PALETTE as P } from "../../kits/toydiorama/lib/palette.ts";
import { clamp01, lerp, lerp3, pop, ramp, rnd, type Diorama, type V3 } from "./timeline.ts";

type PK = keyof typeof POLISH;
const Mat: React.FC<{ c: string; p?: PK; e?: string; ei?: number; m?: number; r?: number; side?: THREE.Side; o?: number }> = ({ c, p = "toyPlastic", e, ei = 0, m, r, side, o }) => (
  <meshPhysicalMaterial
    color={c}
    {...POLISH[p]}
    {...(m !== undefined ? { metalness: m } : {})}
    {...(r !== undefined ? { roughness: r } : {})}
    emissive={e ?? "#000000"}
    emissiveIntensity={ei}
    side={side ?? THREE.FrontSide}
    transparent={o !== undefined}
    opacity={o ?? 1}
  />
);

/** Rounded painted block, sitting on its own base when `base` (position y = bottom). */
const Block: React.FC<{ a: [number, number, number]; at?: V3; c: string; p?: PK; r?: number; rot?: V3; base?: boolean; e?: string; ei?: number }> = ({ a, at = [0, 0, 0], c, p = "toyPlastic", r, rot, base, e, ei }) => (
  <mesh position={[at[0], at[1] + (base ? a[1] / 2 : 0), at[2]]} rotation={rot} castShadow receiveShadow>
    <RoundedBoxGeo args={a} radius={r ?? Math.min(0.03, Math.min(...a) * 0.3)} />
    <Mat c={c} p={p} e={e} ei={ei} />
  </mesh>
);

const WOOD = "#8A5A35";
const WOOD_LIGHT = "#B98552";
const GOLD = "#E5A93C";

// ───────────────────────────── light rig (per set)
export const Rig: React.FC<{ spot: V3; aim: V3; rim: V3; amb?: number; power?: number; angle?: number; color?: string; rimPower?: number }> = ({
  spot,
  aim,
  rim,
  amb = 0.26,
  power = 95,
  angle = 0.45,
  color = P.keyLight,
  rimPower = 34,
}) => {
  const tgt = useMemo(() => new THREE.Object3D(), []);
  return (
    <>
      <ambientLight intensity={amb} color="#F5E8D3" />
      <primitive object={tgt} position={aim} />
      <spotLight
        position={spot}
        target={tgt}
        angle={angle}
        penumbra={0.62}
        color={color}
        intensity={power}
        decay={1.3}
        distance={18}
        castShadow
        shadow-mapSize-width={2048}
        shadow-mapSize-height={2048}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      <pointLight position={rim} color={P.rimLight} intensity={rimPower} distance={3.6} decay={2} />
    </>
  );
};

// ───────────────────────────── painted backdrop flats (light values behind the dark figures)
type Flat = { top: string; bottom: string; motif?: (g: CanvasRenderingContext2D, w: number, h: number) => void };
const FLATS: Record<Diorama, Flat> = {
  hook: {
    top: "#8DBBDD",
    bottom: "#DCEBF3",
    motif: (g, w, h) => {
      g.fillStyle = "rgba(255,255,255,0.75)";
      [[0.22, 0.28, 0.13], [0.3, 0.3, 0.09], [0.72, 0.2, 0.12], [0.8, 0.23, 0.08], [0.55, 0.42, 0.07]].forEach(([x, y, r]) => {
        g.beginPath();
        g.ellipse(x * w, y * h, r * w, r * h * 0.32, 0, 0, Math.PI * 2);
        g.fill();
      });
    },
  },
  beograd: {
    top: "#C8664C",
    bottom: "#F4BC80",
    motif: (g, w, h) => {
      g.fillStyle = "rgba(150,82,78,0.85)";
      let x = 0;
      let i = 0;
      while (x < w) {
        const bw = w * (0.05 + rnd(i + 40) * 0.07);
        const bh = h * (0.1 + rnd(i + 70) * 0.16);
        g.fillRect(x, h - bh, bw - 3, bh);
        x += bw;
        i++;
      }
    },
  },
  duopoly: {
    top: "#F1E6CC",
    bottom: "#E0CCA6",
    motif: (g, w, h) => {
      g.fillStyle = "rgba(190,160,110,0.18)";
      for (let x = 0; x < w; x += w / 14) g.fillRect(x, 0, w / 28, h);
    },
  },
  wimbledon: {
    top: "#C7DFEE",
    bottom: "#EEF4F1",
    motif: (g, w, h) => {
      g.fillStyle = "#9FC387";
      g.fillRect(0, h * 0.62, w, h * 0.38);
      g.fillStyle = "rgba(120,165,100,0.6)";
      for (let x = 0; x < w; x += w / 40) {
        g.beginPath();
        g.arc(x, h * 0.63, w / 70, Math.PI, 0);
        g.fill();
      }
    },
  },
  cases: {
    top: "#ECD6AA",
    bottom: "#DCBF8C",
    motif: (g, w, h) => {
      g.strokeStyle = "rgba(160,120,70,0.35)";
      g.lineWidth = 2;
      for (let x = 0; x < w; x += w / 12) {
        g.beginPath();
        g.moveTo(x, 0);
        g.lineTo(x, h);
        g.stroke();
      }
      for (let y = 0; y < h; y += h / 8) {
        g.beginPath();
        g.moveTo(0, y);
        g.lineTo(w, y);
        g.stroke();
      }
      g.fillStyle = "rgba(170,130,80,0.28)";
      [[0.25, 0.35, 0.12, 0.09], [0.6, 0.3, 0.16, 0.11], [0.72, 0.6, 0.08, 0.1]].forEach(([x, y, a, b]) => {
        g.beginPath();
        g.ellipse(x * w, y * h, a * w, b * h, 0.4, 0, Math.PI * 2);
        g.fill();
      });
    },
  },
  data: {
    top: "#6E9A82",
    bottom: "#5A8670",
    motif: (g, w, h) => {
      g.strokeStyle = "rgba(255,255,255,0.32)";
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(w * 0.08, h * 0.7);
      [0.62, 0.66, 0.5, 0.44, 0.3, 0.26].forEach((y, i) => g.lineTo(w * (0.2 + i * 0.13), h * y));
      g.stroke();
      g.fillStyle = "rgba(255,255,255,0.2)";
      for (let i = 0; i < 6; i++) g.fillRect(w * (0.12 + i * 0.14), h * 0.82, w * 0.06, h * 0.012);
    },
  },
  payoff: {
    top: "#EFD28E",
    bottom: "#FAEED2",
    motif: (g, w, h) => {
      const r = g.createRadialGradient(w * 0.5, h * 0.3, 0, w * 0.5, h * 0.3, w * 0.35);
      r.addColorStop(0, "rgba(255,248,225,0.9)");
      r.addColorStop(1, "rgba(255,248,225,0)");
      g.fillStyle = r;
      g.fillRect(0, 0, w, h);
    },
  },
};
const Backdrop: React.FC<{ set: Diorama }> = ({ set }) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = 1024;
    c.height = 640;
    const g = c.getContext("2d")!;
    const f = FLATS[set];
    const lin = g.createLinearGradient(0, 0, 0, c.height);
    lin.addColorStop(0, f.top);
    lin.addColorStop(1, f.bottom);
    g.fillStyle = lin;
    g.fillRect(0, 0, c.width, c.height);
    f.motif?.(g, c.width, c.height);
    // soft painted edge falloff
    const v = g.createRadialGradient(c.width / 2, c.height * 0.55, c.height * 0.4, c.width / 2, c.height * 0.55, c.width * 0.62);
    v.addColorStop(0, "rgba(0,0,0,0)");
    v.addColorStop(1, "rgba(20,10,10,0.35)");
    g.fillStyle = v;
    g.fillRect(0, 0, c.width, c.height);
    const t = new THREE.CanvasTexture(c);
    t.colorSpace = THREE.SRGBColorSpace;
    return t;
  }, [set]);
  return (
    <mesh position={[0, 1.55, -2.02]}>
      <planeGeometry args={[5.2, 3.25]} />
      <meshBasicMaterial map={tex} color="#E2DDD6" fog={false} />
    </mesh>
  );
};

// ───────────────────────────── the stage
const FOOT_X = [-1.8, -1.2, -0.6, 0, 0.6, 1.2, 1.8];
export const Stage: React.FC<{ glow?: number; set: Diorama }> = ({ glow = 1, set }) => {
  const planks = useMemo(() => Array.from({ length: 11 }, (_, i) => ({ z: -2.05 + i * 0.315 + 0.1575, c: i % 2 ? P.stageFloorLight : P.stageFloor, j: rnd(i + 3) })), []);
  const folds = useMemo(() => Array.from({ length: 26 }, (_, i) => -4.2 + i * 0.34), []);
  return (
    <group>
      {/* walnut planks */}
      {planks.map((k, i) => (
        <mesh key={i} position={[0, -0.03, k.z]} receiveShadow castShadow>
          <RoundedBoxGeo args={[5.4, 0.06, 0.305]} radius={0.012} />
          <Mat c={k.c} p="stone" r={0.62 + k.j * 0.12} />
        </mesh>
      ))}
      {/* apron face + beech trim */}
      <Block a={[5.6, 0.44, 0.12]} at={[0, -0.22, 1.42]} c={P.stageTrim} p="stone" />
      <Block a={[5.6, 0.04, 0.16]} at={[0, -0.01, 1.42]} c={P.stageDowel} p="stone" />
      {/* footlights: brass hoods + filament bulbs */}
      {FOOT_X.map((x) => (
        <group key={x} position={[x, 0, 1.56]}>
          <mesh position={[0, 0.02, 0.02]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.22, 16, 1, true, 0, Math.PI]} />
            <Mat c="#7A5A2E" m={0.6} r={0.35} side={THREE.DoubleSide} />
          </mesh>
          <mesh position={[0, 0.0, 0.0]}>
            <sphereGeometry args={[0.045, 16, 12]} />
            <meshStandardMaterial color={P.footlights} emissive={P.footlights} emissiveIntensity={1.8 * glow} toneMapped={false} />
          </mesh>
        </group>
      ))}
      {[-1.2, 0, 1.2].map((x) => (
        <pointLight key={x} position={[x, 0.12, 1.75]} color={P.footlights} intensity={1.1 * glow} distance={2.4} decay={2} />
      ))}
      {/* orchestra pit */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.44, 5]} receiveShadow>
        <planeGeometry args={[30, 8]} />
        <Mat c="#0D1118" p="stone" />
      </mesh>
      <Backdrop set={set} />
      {/* velvet folds (side framing only, darker) + valance */}
      {folds.filter((x) => Math.abs(x) > 2.4).map((x, i) => (
        <mesh key={i} position={[x, 2, -2.25]} castShadow={false} receiveShadow>
          <cylinderGeometry args={[0.2, 0.2, 4.6, 14, 1, true, Math.PI, Math.PI]} />
          <Mat c={i % 2 ? "#2E0B10" : "#24080C"} p="fabric" side={THREE.DoubleSide} />
        </mesh>
      ))}
      <mesh position={[0, 2, -2.4]}>
        <planeGeometry args={[12, 6]} />
        <Mat c="#1A0A0D" p="fabric" />
      </mesh>
      <Block a={[9, 0.5, 0.3]} at={[0, 3.35, -1.95]} c={P.curtainVelvet} p="fabric" r={0.08} />
      <Block a={[9, 0.05, 0.32]} at={[0, 3.08, -1.95]} c={GOLD} p="toyPlastic" />
    </group>
  );
};

// ───────────────────────────── camera-locked foreground (blurred by DOF): plank, balls, a little trophy
export const LensForeground: React.FC<{ pos: readonly number[]; target: readonly number[]; set: Diorama }> = ({ pos, target, set }) => {
  const q = useMemo(() => {
    const m = new THREE.Matrix4().lookAt(new THREE.Vector3(...pos), new THREE.Vector3(...target), new THREE.Vector3(0, 1, 0));
    return new THREE.Quaternion().setFromRotationMatrix(m);
  }, [pos[0], pos[1], pos[2], target[0], target[1], target[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  return (
    <group position={pos as V3} quaternion={q}>
      <Block a={[3.2, 0.14, 1.0]} at={[0, -1.36, -4.5]} c={WOOD} p="stone" />
      <Block a={[3.2, 0.03, 1.02]} at={[0, -1.28, -4.5]} c={P.stageFloorLight} p="stone" />
      <FgProps set={set} />
    </group>
  );
};

/** Lower-third blurred props, one kit per set (procedural). Plank top at y -1.265 in lens space. */
const FgProps: React.FC<{ set: Diorama }> = ({ set }) => {
  const y = -1.265;
  switch (set) {
    case "hook":
      return (
        <>
          <FeltBall at={[-0.52, y + 0.1, -4.3]} r={0.1} />
          <FeltBall at={[-0.3, y + 0.08, -4.05]} r={0.08} />
          <group position={[0.55, y + 0.02, -4.4]} rotation={[-Math.PI / 2, 0, 0.5]} scale={1.3}>
            <Racket kind="tennis" color={P.propRibbon} />
          </group>
        </>
      );
    case "beograd":
      return (
        <>
          {([[-0.6, 0, -4.3, 0.3], [-0.38, 0, -4.15, -0.4], [-0.5, 0.09, -4.25, 0.9], [0.5, 0, -4.4, 0.2], [0.62, 0, -4.15, -0.7]] as const).map(([x, yy, z, r], i) => (
            <Block key={i} a={[0.22, 0.09, 0.11]} at={[x, y + yy, z]} c={i % 2 ? "#A2553E" : "#B8684A"} p="stone" base rot={[0, r, 0.1 * i]} />
          ))}
          {([[0.25, -4.1], [-0.15, -4.5], [0.35, -4.6]] as const).map(([x, z], i) => (
            <mesh key={i} position={[x, y + 0.03, z]} castShadow>
              <dodecahedronGeometry args={[0.04 + 0.02 * i, 0]} />
              <Mat c="#8E8478" p="stone" />
            </mesh>
          ))}
        </>
      );
    case "duopoly":
      return (
        <>
          {([[-0.55, -4.3, P.propRibbon], [-0.32, -4.1, P.propPrimary], [0.55, -4.35, "#6FA3C8"]] as const).map(([x, z, c], i) => (
            <group key={i} position={[x, y + 0.13, z]} rotation={[0, 0, Math.PI / 2]}>
              <mesh position={[0.11, 0, 0]} castShadow>
                <cylinderGeometry args={[0.1, 0.1, 0.2, 24]} />
                <Mat c={c} p="fabric" />
              </mesh>
              {[0, 0.22].map((k) => (
                <mesh key={k} position={[k, 0, 0]}>
                  <cylinderGeometry args={[0.13, 0.13, 0.025, 24]} />
                  <Mat c={WOOD_LIGHT} p="stone" />
                </mesh>
              ))}
            </group>
          ))}
        </>
      );
    case "wimbledon":
      return (
        <>
          <mesh position={[-0.45, y + 0.17, -4.3]} castShadow>
            <sphereGeometry args={[0.17, 28, 14, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2]} />
            <Mat c="#F4F1EA" p="toyPlastic" side={THREE.DoubleSide} />
          </mesh>
          {([[-0.5, -4.28], [-0.4, -4.33], [-0.45, -4.22], [-0.38, -4.24], [-0.52, -4.36]] as const).map(([x, z], i) => (
            <mesh key={i} position={[x, y + 0.17, z]} castShadow>
              <sphereGeometry args={[0.045, 14, 10]} />
              <Mat c="#D3263A" p="toyPlastic" />
            </mesh>
          ))}
          <Block a={[0.5, 0.06, 0.3]} at={[0.5, y, -4.3]} c="#F2F0EA" p="fabric" base rot={[0, 0.3, 0]} />
          <Block a={[0.5, 0.012, 0.06]} at={[0.5, y + 0.062, -4.3]} c="#3F7A4A" p="fabric" base rot={[0, 0.3, 0]} />
        </>
      );
    case "cases":
      return (
        <>
          <Block a={[0.24, 0.035, 0.15]} at={[-0.45, y, -4.25]} c="#E6C27A" p="paper" base rot={[0, 0.4, 0]} />
          <mesh position={[-0.33, y + 0.035, -4.19]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.025, 0.007, 8, 16]} />
            <Mat c="#B88A3A" m={0.6} r={0.3} />
          </mesh>
          <group position={[0.5, y, -4.35]}>
            <mesh position={[0, 0.03, 0]} castShadow>
              <cylinderGeometry args={[0.09, 0.09, 0.06, 24]} />
              <Mat c="#2F3E66" p="toyPlastic" />
            </mesh>
            <mesh position={[0, 0.15, 0]} castShadow>
              <cylinderGeometry args={[0.035, 0.045, 0.18, 16]} />
              <Mat c={WOOD} p="stone" />
            </mesh>
            <mesh position={[0, 0.27, 0]} castShadow>
              <sphereGeometry args={[0.06, 16, 12]} />
              <Mat c={WOOD} p="stone" />
            </mesh>
          </group>
          <Block a={[0.3, 0.012, 0.2]} at={[0.12, y, -4.6]} c="#EFE6D2" p="paper" base rot={[0, -0.3, 0]} />
        </>
      );
    case "data":
      return (
        <>
          <mesh position={[-0.43, y + 0.08, -4.3]} rotation={[0, 0, Math.PI / 2]}>
            <cylinderGeometry args={[0.008, 0.008, 0.8, 8]} />
            <Mat c="#C9B48E" m={0.5} r={0.3} />
          </mesh>
          {[P.propRibbon, P.propPrimary, "#6FA3C8", "#7FBF7A", P.propRibbon, P.propPrimary].map((c, i) => (
            <mesh key={i} position={[-0.68 + i * 0.1, y + 0.08, -4.3]} rotation={[0, 0, Math.PI / 2]} castShadow>
              <cylinderGeometry args={[0.05, 0.05, 0.07, 18]} />
              <Mat c={c} p="toyPlastic" />
            </mesh>
          ))}
          {[0, 1, 2, 3].map((i) => (
            <mesh key={i} position={[0.5 + (i % 2) * 0.012, y + 0.015 + i * 0.026, -4.35]} castShadow>
              <cylinderGeometry args={[0.08, 0.08, 0.024, 28]} />
              <meshPhysicalMaterial color={GOLD} metalness={0.6} roughness={0.3} />
            </mesh>
          ))}
          <mesh position={[0.66, y + 0.012, -4.15]}>
            <cylinderGeometry args={[0.08, 0.08, 0.024, 28]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.6} roughness={0.3} />
          </mesh>
        </>
      );
    case "payoff":
      return (
        <>
          <Block a={[0.08, 0.01, 0.5]} at={[-0.5, y, -4.3]} c={P.propRibbon} p="fabric" base rot={[0, 0.5, 0]} />
          <Block a={[0.08, 0.011, 0.5]} at={[-0.42, y, -4.3]} c={P.propPrimary} p="fabric" base rot={[0, 0.3, 0]} />
          <mesh position={[-0.3, y + 0.012, -4.05]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.018, 28]} />
            <meshPhysicalMaterial color={GOLD} metalness={0.65} roughness={0.25} />
          </mesh>
          {([[0.45, -4.3, "#F08AA0"], [0.58, -4.4, "#F5D36B"], [0.52, -4.15, "#F4F1EA"], [0.66, -4.22, "#F08AA0"]] as const).map(([x, z, c], i) => (
            <group key={i} position={[x, y, z]}>
              <mesh position={[0, 0.1, 0]}>
                <cylinderGeometry args={[0.007, 0.007, 0.2, 6]} />
                <Mat c="#4E8A4A" p="toyPlastic" />
              </mesh>
              <mesh position={[0, 0.21, 0]} castShadow>
                <sphereGeometry args={[0.05, 14, 10]} />
                <Mat c={c} p="fabric" />
              </mesh>
            </group>
          ))}
        </>
      );
  }
};

// ───────────────────────────── small props
const FeltBall: React.FC<{ at: V3; r?: number }> = ({ at, r = 0.07 }) => (
  <mesh position={at} castShadow>
    <sphereGeometry args={[r, 24, 18]} />
    <Mat c="#D6E04B" p="fabric" />
  </mesh>
);

const TROPHY_PTS = [
  [0, 0], [0.055, 0], [0.055, 0.025], [0.03, 0.03], [0.016, 0.045], [0.014, 0.1], [0.03, 0.115], [0.062, 0.15], [0.07, 0.21], [0.064, 0.215], [0.0, 0.17],
].map(([x, y]) => new THREE.Vector2(x, y));
/** Small gold toy cup, ~0.215 tall at scale 1. */
export const Trophy: React.FC<{ c?: string }> = ({ c = GOLD }) => {
  const geo = useMemo(() => new THREE.LatheGeometry(TROPHY_PTS, 28), []);
  return (
    <group>
      <mesh geometry={geo} castShadow receiveShadow>
        <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.28} clearcoat={0.6} side={THREE.DoubleSide} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * 0.07, 0.16, 0]} rotation={[0, 0, s * 0.2]} castShadow>
          <torusGeometry args={[0.025, 0.008, 8, 16]} />
          <meshPhysicalMaterial color={c} metalness={0.55} roughness={0.3} />
        </mesh>
      ))}
    </group>
  );
};

/** Cream paper card on two beech dowels; dark ink, Anton. Bottom of the dowels at the group origin. */
export const PaperTag: React.FC<{ text: string; at: V3; rot?: number; size?: number; s?: number; lift?: number; ink?: string; card?: string }> = ({
  text,
  at,
  rot = 0,
  size = 0.17,
  s = 1,
  lift = 0.26,
  ink = P.paperText,
  card = "#E6DBC4",
}) => {
  const w = text.length * size * 0.47 + 0.24;
  const h = size * 1.55;
  // Kept mounted while hidden: a SceneText that mounts mid-render never syncs its font (frame-37 timeout, EP57 final).
  const on = s > 0.001;
  return (
    <group position={at} rotation={[0, rot, 0]} scale={on ? s : 0.001} visible={on}>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * w * 0.32, lift / 2, -0.02]} castShadow>
          <cylinderGeometry args={[0.014, 0.014, lift + h * 0.6, 10]} />
          <Mat c={P.stageDowel} p="stone" />
        </mesh>
      ))}
      <mesh position={[0, lift + h / 2, 0]} castShadow receiveShadow>
        <RoundedBoxGeo args={[w, h, 0.022]} radius={0.008} />
        <Mat c={card} p="paper" />
      </mesh>
      {[-1, 1].map((k) => (
        <mesh key={k} position={[k * (w / 2 - 0.05), lift + h - 0.01, 0.013]} rotation={[0, 0, k * -0.5]}>
          <planeGeometry args={[0.12, 0.04]} />
          <meshStandardMaterial color="#EBCD78" transparent opacity={0.85} />
        </mesh>
      ))}
      <SceneText position={[0, lift + h / 2 - size * 0.02, 0.013]} fontSize={size} color={ink} anchorX="center" anchorY="middle" letterSpacing={0.02}>
        {text}
      </SceneText>
    </group>
  );
};

// ───────────────────────────── toy figures (generic kits, no faces of real people)
type L = Partial<Look>;
export const LOOK_DJOK: L = { skin: SKIN_TONES[1], hair: "#2a1c14", top: P.characterPants, bottom: P.characterCollar, hairStyle: 0, socks: "#F4EFEA", shoes: P.characterBoots, height: 1 };
export const LOOK_FED: L = { skin: SKIN_TONES[0], hair: "#6e4426", top: "#DCD3C2", bottom: "#DCD3C2", hairStyle: 0, socks: "#DCD3C2", shoes: "#DCD3C2", height: 1 };
export const LOOK_NAD: L = { skin: SKIN_TONES[2], hair: "#1b1411", top: P.propRibbon, bottom: P.characterBoots, hairStyle: 0, socks: "#F4EFEA", shoes: "#F4EFEA", height: 1 };

const Player: React.FC<{
  f: number;
  a?: Action;
  u?: number;
  b?: Action;
  k?: number;
  pose?: PoseName;
  look: L;
  at: V3;
  heading?: number;
  scale?: number;
  racket?: boolean;
  seed?: number;
  torso?: React.ReactNode;
  rightHand?: React.ReactNode;
}> = ({ f, a, u, b, k = 0, pose, look, at, heading = 0, scale = 1, racket, seed = 3, torso, rightHand }) => {
  let override = undefined;
  let off: V3 = [0, 0, 0];
  if (a) {
    const pa = sportPose(a, { f, u, seed });
    if (b && k > 0) {
      const pb = sportPose(b, { f, seed });
      override = mixPose(pa.pose, pb.pose, k);
      off = lerp3(pa.offset, pb.offset, k) as V3;
    } else {
      override = pa.pose;
      off = pa.offset as V3;
    }
  }
  return (
    <group position={at} rotation={[0, heading, 0]} scale={scale}>
      <group position={off}>
        <ToyPerson
          f={f}
          seed={seed}
          outfit="sport"
          look={look}
          pose={pose}
          poseOverride={override}
          expression="happy"
          rightHand={rightHand ?? (racket ? <Racket kind="tennis" color="#2F5061" /> : undefined)}
          torso={torso}
        />
      </group>
    </group>
  );
};

const Medal: React.FC = () => (
  <group position={[0, 0.06, 0.1]}>
    <mesh position={[0, 0.08, -0.01]}>
      <boxGeometry args={[0.03, 0.17, 0.006]} />
      <Mat c={P.propRibbon} p="fabric" />
    </mesh>
    <mesh rotation={[Math.PI / 2, 0, 0]}>
      <cylinderGeometry args={[0.05, 0.05, 0.014, 24]} />
      <meshPhysicalMaterial color={GOLD} metalness={0.7} roughness={0.25} clearcoat={0.7} emissive={GOLD} emissiveIntensity={0.15} />
    </mesh>
  </group>
);

/** Painted court board with white tape lines (lies on the floor). */
const Court: React.FC<{ w: number; d: number; at: V3; c: string; lines?: string; net?: boolean; netZ?: number }> = ({ w, d, at, c, lines = "#F4EFEA", net, netZ = 0 }) => (
  <group position={at}>
    <mesh position={[0, 0.012, 0]} receiveShadow>
      <boxGeometry args={[w, 0.024, d]} />
      <Mat c={c} p="fabric" />
    </mesh>
    {[
      [0, -d / 2 + 0.08, w - 0.16, 0.025],
      [0, d / 2 - 0.08, w - 0.16, 0.025],
      [0, 0, 0.025, d - 0.16],
    ].map(([x, z, lw, ld], i) => (
      <mesh key={i} position={[x, 0.026, z]} receiveShadow>
        <boxGeometry args={[lw, 0.004, ld]} />
        <Mat c={lines} p="paper" />
      </mesh>
    ))}
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * (w / 2 - 0.08), 0.026, 0]} receiveShadow>
        <boxGeometry args={[0.025, 0.004, d - 0.16]} />
        <Mat c={lines} p="paper" />
      </mesh>
    ))}
    {net && <ToyNet w={w - 0.1} z={netZ} />}
  </group>
);

const ToyNet: React.FC<{ w: number; z?: number; h?: number }> = ({ w, z = 0, h = 0.26 }) => (
  <group position={[0, 0, z]}>
    {[-1, 1].map((s) => (
      <mesh key={s} position={[s * w / 2, h / 2 + 0.02, 0]} castShadow>
        <cylinderGeometry args={[0.022, 0.022, h + 0.04, 10]} />
        <Mat c={P.characterBoots} />
      </mesh>
    ))}
    <mesh position={[0, h / 2, 0]} castShadow>
      <boxGeometry args={[w, h - 0.03, 0.01]} />
      <Mat c="#1A2420" p="fabric" o={0.72} />
    </mesh>
    <mesh position={[0, h - 0.005, 0]} castShadow>
      <boxGeometry args={[w, 0.035, 0.02]} />
      <Mat c="#F4EFEA" p="fabric" />
    </mesh>
  </group>
);

// ───────────────────────────── c00 + c01 HOOK: toy court, shelf of 24 gold cups, a toy serving
export const Hook: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const c01 = t >= 7.96;
  // serve cycle 1.0–2.6 s, then ready; in c01 a second serve 8.6–10.0
  const u = c01 ? clamp01((t - 8.6) / 1.4) : clamp01((t - 1.0) / 1.6);
  const k = c01 ? ramp(t, 10.0, 10.5) : ramp(t, 2.8, 3.4);
  const crown = ramp(t, 10.2, 10.75);
  const toss = clamp01((t - (c01 ? 8.6 : 1.0)) / 0.8);
  return (
    <group>
      <Rig spot={[1.6, 4.6, 3.0]} aim={[-0.1, 0.5, -0.2]} rim={[-0.9, 1.4, -1.2]} power={100} angle={0.5} />
      <Court w={3.0} d={1.7} at={[0, 0, 0.45]} c="#2E5E8C" />
      {/* wooden trophy shelf: two boards on beech uprights */}
      <group position={[0.25, 0, -1.05]}>
        {[-1.15, 1.15].map((x) => (
          <Block key={x} a={[0.08, 1.32, 0.36]} at={[x, 0, 0]} c={WOOD} p="stone" base />
        ))}
        {[0.5, 0.9, 1.28].map((y) => (
          <Block key={y} a={[2.42, 0.06, 0.38]} at={[0, y, 0]} c={WOOD_LIGHT} p="stone" />
        ))}
        {Array.from({ length: 24 }, (_, i) => {
          const row = i < 12 ? 0 : 1;
          const x = -1.0 + (i % 12) * 0.182;
          const s = pop(t, 0.3 + i * 0.033, 0.35);
          return s > 0.001 ? (
            <group key={i} position={[x, (row ? 0.93 : 0.53), 0]} scale={s * 0.95}>
              <Trophy />
            </group>
          ) : null;
        })}
        {crown > 0.001 && (
          <AssetModel id="crown-a294ce" size={0.34} ground polish="toyPlastic" tint={GOLD} metalness={0.5} roughness={0.3} position={[0, 1.31 + (1 - crown) * 1.2, 0]} />
        )}
      </group>
      <Player f={f} a="serve" u={u} b="ready" k={k} look={LOOK_DJOK} at={[-0.62, 0.02, 0.55]} heading={0.35} scale={0.95} racket />
      <FeltBall at={[-0.45, 1.05 + Math.sin(toss * Math.PI) * 0.75 * (toss < 1 ? 1 : 0), 0.6]} r={0.05} />
      <AssetModel id="prop/follow-spot-6795ee" size={0.75} ground polish="toyPlastic" position={[1.35, 0.02, 0.75]} rotation={[0, -2.4, 0]} />
      <PaperTag text={c01 ? "DICINTAI?" : "GRAND SLAM"} at={[0.42, 0.02, 0.3]} rot={-0.12} s={pop(t, c01 ? 11.4 : 0.6)} size={0.14} />
    </group>
  );
};

// ───────────────────────────── c02 BEOGRAD 1999: block city, jet, radar mast, empty pool court
export const Beograd: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const jet = clamp01((t - 16.3) / 2.6);
  const hit = clamp01((t - 19.3) / 1.2);
  const k = ramp(t, 20.6, 21.1);
  const ballX = hit < 0.5 ? 0.2 : lerp(0.2, 0.75, (hit - 0.5) * 2);
  return (
    <group>
      <Rig spot={[-1.8, 4.2, 3.2]} aim={[0, 0.3, 0.3]} rim={[1.1, 1.5, -0.8]} power={90} angle={0.48} amb={0.22} />
      <pointLight position={[0.6, 2.4, -1.4]} color="#FF8A3D" intensity={6 * (1 - Math.abs(jet - 0.5) * 2) * (jet > 0 && jet < 1 ? 1 : 0)} distance={4} decay={2} />
      {[
        ["building/apartment-block-6445af", -1.35, -1.55, 1.9],
        ["building/brick-tenement-7d2014", -0.25, -1.75, 1.6],
        ["building/apartment-block-6445af", 0.9, -1.6, 2.1],
        ["building/corner-tenement-92fb62", 1.95, -1.3, 1.4],
      ].map(([id, x, z, s], i) => (
        <AssetModel key={i} id={id as string} size={s as number} ground polish="clay" position={[x as number, 0, z as number]} rotation={[0, i % 2 ? 0.2 : -0.15, 0]} scale={pop(t, 14.4 + i * 0.12) || 0.0001} />
      ))}
      <AssetModel id="radar-aerial-mast-f88914" size={1.5} ground polish="toyPlastic" position={[-1.75, 0, -0.65]} scale={pop(t, 14.9) || 0.0001} />
      {jet > 0 && jet < 1 && <AssetModel id="business-jet-684611" size={0.9} polish="toyPlastic" tint="#5E6B76" position={[lerp(-2.6, 2.6, jet), 2.25, -1.0]} rotation={[0.05, Math.PI / 2, 0]} />}
      {/* empty swimming pool turned tennis court: tiled rim, pale floor, taped lines */}
      <group position={[0.05, 0, 0.5]} scale={pop(t, 18.8, 0.5) || 0.0001}>
        <Block a={[2.0, 0.03, 1.3]} at={[0, 0.0, 0]} c="#BFDDE6" p="stone" base />
        {[
          [0, -0.68, 2.16, 0.06],
          [0, 0.68, 2.16, 0.06],
        ].map(([x, z, w, d], i) => (
          <Block key={i} a={[w, 0.24, d]} at={[x, 0, z]} c="#E9F2F4" p="stone" base />
        ))}
        {[-1.05, 1.05].map((x) => (
          <Block key={x} a={[0.06, 0.24, 1.42]} at={[x, 0, 0]} c="#E9F2F4" p="stone" base />
        ))}
        <Court w={1.8} d={1.1} at={[0, 0.03, 0]} c="#9CCBD8" lines="#FFFFFF" />
        <group rotation={[0, Math.PI / 2, 0]}>
          <ToyNet w={0.9} z={0.05} h={0.16} />
        </group>
        {/* pool ladder */}
        {[-0.08, 0.08].map((x) => (
          <mesh key={x} position={[-0.95 + x, 0.2, -0.62]} rotation={[0.25, 0, 0]}>
            <torusGeometry args={[0.12, 0.012, 8, 20, Math.PI]} />
            <Mat c="#C9CED3" m={0.6} r={0.3} />
          </mesh>
        ))}
        <Player f={f} a="smash" u={hit} b="ready" k={k} look={{ ...LOOK_DJOK, height: 0.65 }} at={[-0.55, 0.03, 0.15]} heading={1.2} racket seed={5} />
        <FeltBall at={[ballX, 0.25 + Math.sin(hit * Math.PI) * 0.35, 0.15]} r={0.04} />
      </group>
      <PaperTag text="KOLAM RENANG" at={[0.55, 0.02, 0.35]} rot={-0.2} s={pop(t, 19.0)} size={0.16} />
    </group>
  );
};

// ───────────────────────────── c03 DUOPOLY: two tall painted pedestals, small newcomer to the side
export const Duopoly: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const step = ramp(t, 27.3, 28.2);
  return (
    <group>
      <Rig spot={[0.4, 4.8, 2.6]} aim={[0, 0.9, -0.4]} rim={[0, 1.9, -1.7]} power={95} angle={0.55} />
      {[
        [-0.68, "#D8CDB6", LOOK_FED, "FEDERER", 0.4],
        [0.62, P.propPrimary, LOOK_NAD, "NADAL", -0.4],
      ].map(([x, c, look, name, h], i) => {
        const s = pop(t, 23.2 + i * 0.25, 0.45);
        return (
          <group key={i} position={[x as number, 0, -0.55]} scale={[1, Math.max(0.0001, s), 1]}>
            <mesh position={[0, 0.36, 0]} castShadow receiveShadow>
              <cylinderGeometry args={[0.3, 0.34, 0.72, 40]} />
              <Mat c={c as string} />
            </mesh>
            <mesh position={[0, 0.735, 0]} castShadow>
              <cylinderGeometry args={[0.36, 0.36, 0.05, 40]} />
              <Mat c={WOOD_LIGHT} p="stone" />
            </mesh>
            <Player f={f} pose={i ? "cheer" : "wave"} look={look as L} at={[0, 0.76, 0]} heading={h as number} scale={0.95} seed={11 + i} />
            <PaperTag text={name as string} at={[0, 0.06, 0.36]} lift={0.04} size={0.15} />
          </group>
        );
      })}
      <AssetModel id="prop/bunting-run-2ac207" size={2.6} polish="fabric" position={[0, 2.25, -1.2]} />
      {/* newcomer: smaller toy, steps forward and lifts a small cup */}
      <Player f={f} pose={step > 0.5 ? "cheer" : "walk"} look={LOOK_DJOK} at={[lerp(1.25, 0.95, step), 0.02, lerp(0.35, 0.7, step)]} heading={-0.45} scale={0.6} seed={7} rightHand={step > 0.4 ? <group rotation={[Math.PI, 0, 0]} scale={1.2}><Trophy /></group> : undefined} />
    </group>
  );
};

// ───────────────────────────── c04 WIMBLEDON 2019: grass court, toy crowd on risers, ROGER! board, two lamps
export const Wimbledon: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const cheer = t >= 32.7;
  const lampA = t < 38.2 ? 1 : 0;
  const lampB = t < 38.8 ? 1 : 0;
  const win = ramp(t, 40.2, 40.7);
  const crowd = useMemo(
    () =>
      Array.from({ length: 14 }, (_, i) => {
        const row = Math.floor(i / 5);
        const n = row === 2 ? 4 : 5;
        const col = i - row * 5;
        return { x: -1.45 + (col + (row === 2 ? 0.5 : 0)) * (2.9 / (n - 1 + (row === 2 ? 1 : 0))), row, seed: 31 + i };
      }),
    [],
  );
  return (
    <group>
      <Rig spot={[1.4, 4.8, 3.2]} aim={[0, 0.35, 0.2]} rim={[0.9, 1.4, -0.6]} power={100} angle={0.52} />
      <Court w={3.2} d={1.7} at={[0, 0, 0.5]} c="#4C8A3E" net netZ={0} />
      {/* painted green risers with a toy crowd */}
      {[0, 1, 2].map((r) => (
        <Block key={r} a={[3.6, 0.2 + r * 0.2, 0.32]} at={[0, 0, -0.85 - r * 0.32]} c={r % 2 ? "#2F5A36" : "#3A6B40"} p="stone" base />
      ))}
      {crowd.map((p, i) => (
        <ToyPerson
          key={i}
          f={f}
          seed={p.seed}
          outfit="casual"
          pose={cheer ? (i % 3 ? "cheer" : "clap") : "stand"}
          position={[p.x, 0.2 + p.row * 0.2, -0.85 - p.row * 0.32]}
          scale={0.5}
        />
      ))}
      {/* in-world board, fully inside frame (width 1.25 < 0.32 x distance) */}
      <group position={[-0.45, 0, -1.25]} scale={pop(t, 34.0, 0.45) || 0.0001}>
        {[-0.45, 0.45].map((x) => (
          <mesh key={x} position={[x, 0.55, -0.03]}>
            <cylinderGeometry args={[0.018, 0.018, 1.1, 10]} />
            <Mat c={P.stageDowel} p="stone" />
          </mesh>
        ))}
        <mesh position={[0, 1.05, 0]} castShadow>
          <RoundedBoxGeo args={[1.25, 0.4, 0.03]} radius={0.01} />
          <Mat c="#D9CDB4" p="paper" />
        </mesh>
        <SceneText position={[0, 1.04, 0.017]} fontSize={0.3} color="#7A1622" anchorX="center" anchorY="middle">
          ROGER!
        </SceneText>
      </group>
      {/* two match-point lamps on a little board: they go dark one by one */}
      <group position={[0.8, 0, 0.45]} rotation={[0, -0.35, 0]}>
        <Block a={[0.42, 0.5, 0.06]} at={[0, 0, 0]} c={WOOD} p="stone" base />
        {[
          [-0.1, lampA],
          [0.1, lampB],
        ].map(([x, on], i) => (
          <mesh key={i} position={[x, 0.36, 0.05]}>
            <sphereGeometry args={[0.065, 18, 14]} />
            <meshStandardMaterial color={on ? "#FF3B2E" : "#3A1A18"} emissive="#FF3B2E" emissiveIntensity={on ? 2.2 : 0} toneMapped={!on} />
          </mesh>
        ))}
        <PaperTag text="MATCH POINT" at={[0.05, 0.0, 0.32]} lift={0.02} size={0.1} />
      </group>
      <Player f={f} a="ready" b="celebrate" k={win} look={LOOK_DJOK} at={[-0.35, 0.03, 0.95]} heading={0.15} scale={0.9} racket seed={4} />
      <Player f={f} a="ready" look={LOOK_FED} at={[0.45, 0.03, -0.2]} heading={Math.PI - 0.2} scale={0.62} racket seed={9} />
    </group>
  );
};

// ───────────────────────────── c05 CASES: desk, briefcase, ball hits the line judge, then card + map + stamp
export const Cases: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const aus = t >= 52.3;
  const fly = clamp01((t - 46.9) / 0.6);
  const knocked = ramp(t, 47.5, 47.9);
  const stamp = ramp(t, 55.2, 55.45);
  const TOP = 0.56;
  return (
    <group>
      <Rig spot={[-1.3, 4.4, 3.0]} aim={[0, 0.7, -0.3]} rim={[1.0, 1.6, -1.2]} power={95} angle={0.46} />
      <pointLight position={[1.0, 1.25, -0.6]} color="#FFC37A" intensity={3} distance={2.2} decay={2} />
      {/* wooden desk */}
      <Block a={[2.6, 0.07, 1.0]} at={[0, TOP - 0.035, -0.45]} c={WOOD_LIGHT} p="stone" />
      {[
        [-1.2, -0.05],
        [1.2, -0.05],
        [-1.2, -0.85],
        [1.2, -0.85],
      ].map(([x, z], i) => (
        <Block key={i} a={[0.08, TOP - 0.07, 0.08]} at={[x, 0, z]} c={WOOD} p="stone" base />
      ))}
      <Block a={[2.3, 0.18, 0.04]} at={[0, TOP - 0.18, 0.02]} c={WOOD} p="stone" base />
      <AssetModel id="arc-floor-lamp-fa0b5f" size={1.7} ground polish="toyPlastic" position={[1.55, 0, -0.7]} rotation={[0, -2.2, 0]} />
      {/* hero: briefcase */}
      <AssetModel id="ultra/briefcase-fbb052" size={0.62} ground polish="toyPlastic" position={[0.15, TOP, -0.6]} rotation={[0, 0.25, 0]} scale={pop(t, 43.6) || 0.0001} />
      {!aus ? (
        <group>
          {/* line judge toy on a stool; the ball flies in at 47 s */}
          <Block a={[0.18, 0.16, 0.18]} at={[-0.78, TOP, -0.3]} c={P.characterPants} base />
          <group position={[-0.78, TOP + 0.16, -0.3]} rotation={[0, 0, knocked * 0.5]}>
            <ToyPerson f={f} seed={21} outfit="formal" pose="stand" look={{ top: "#1B2A32", bottom: "#1B2A32", height: 0.85 }} scale={0.42} />
          </group>
          {fly > 0 && fly < 1 && <FeltBall at={[lerp(0.8, -0.72, fly), TOP + 0.35 + Math.sin(fly * Math.PI) * 0.15, -0.25]} r={0.045} />}
          <PaperTag text="US OPEN" at={[-0.65, TOP, -0.1]} rot={0.1} s={pop(t, 45.0)} size={0.16} lift={0.04} />
        </group>
      ) : (
        <group>
          <AssetModel id="campaign-map-scroll-d4a382" size={0.8} ground polish="paper" position={[-0.75, TOP, -0.55]} rotation={[0, 0.4, 0]} scale={pop(t, 52.35) || 0.0001} />
          {/* passport-like card on a small easel, generic emblem, then a red stamp lands */}
          <group position={[0.85, TOP, -0.15]} rotation={[-0.12, -0.3, 0]} scale={pop(t, 52.4) || 0.0001}>
            <Block a={[0.62, 0.8, 0.03]} at={[0, 0.02, 0]} c="#1E3558" base />
            <mesh position={[0, 0.55, 0.018]}>
              <ringGeometry args={[0.08, 0.1, 32]} />
              <Mat c={GOLD} m={0.5} r={0.3} />
            </mesh>
            <Block a={[0.42, 0.035, 0.012]} at={[0, 0.32, 0.018]} c={GOLD} />
            {stamp > 0 && (
              <group position={[0, 0.25 + (1 - stamp) * 0.4, 0.03]} rotation={[0, 0, 0.12]} scale={lerp(1.5, 1, stamp)}>
                <mesh>
                  <planeGeometry args={[0.74, 0.22]} />
                  <meshStandardMaterial color={P.paperCard} transparent opacity={0.92} />
                </mesh>
                <SceneText position={[0, 0, 0.002]} fontSize={0.105} color="#B3261E" anchorX="center" anchorY="middle">
                  VISA DIBATALKAN
                </SceneText>
              </group>
            )}
          </group>
          <PaperTag text="AUSTRALIA" at={[-0.6, TOP, -0.1]} rot={0.1} s={pop(t, 53.0)} size={0.16} lift={0.04} />
        </group>
      )}
      <AssetModel id="ultra/compass-d16dde" size={0.22} ground polish="toyPlastic" position={[0.55, TOP, 0.0]} />
    </group>
  );
};

// ───────────────────────────── c06 DATA: wooden abacus, No.1 podium, head-to-head bar blocks
const BEAD_C = [P.propPrimary, P.propRibbon, P.characterPants, "#4A7C59", P.paperCard];
export const Data: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const count = ramp(t, 58.6, 60.4);
  const podium = pop(t, 62.6, 0.5);
  const h2h = t >= 66.0;
  return (
    <group>
      <Rig spot={[0.2, 4.8, 3.0]} aim={[0.1, 0.6, -0.2]} rim={[-1.2, 1.6, -1.1]} power={100} angle={0.55} />
      {/* abacus */}
      <group position={[-0.45, 0, -0.7]} scale={pop(t, 57.1, 0.45) || 0.0001}>
        {[-0.85, 0.85].map((x) => (
          <Block key={x} a={[0.1, 1.25, 0.16]} at={[x, 0, 0]} c={WOOD} p="stone" base />
        ))}
        {[0.08, 1.2].map((y) => (
          <Block key={y} a={[1.86, 0.08, 0.18]} at={[0, y, 0]} c={WOOD} p="stone" />
        ))}
        {[0.3, 0.5, 0.7, 0.9, 1.08].map((y, r) => (
          <group key={r}>
            <mesh position={[0, y, 0]} rotation={[0, 0, Math.PI / 2]}>
              <cylinderGeometry args={[0.01, 0.01, 1.7, 8]} />
              <Mat c="#C9CED3" m={0.6} r={0.3} />
            </mesh>
            {Array.from({ length: 8 }, (_, i) => {
              const moved = count * 8 * (1 - r * 0.12) > i;
              const x = moved ? 0.72 - i * 0.105 : -0.72 + i * 0.105 - 0.0;
              return (
                <mesh key={i} position={[moved ? x : x - 0.0, y, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
                  <cylinderGeometry args={[0.055, 0.055, 0.085, 18]} />
                  <Mat c={BEAD_C[r]} />
                </mesh>
              );
            })}
          </group>
        ))}
      </group>
      <AssetModel id="an-hourglass-with-sand-ec9f11" size={0.5} ground polish="toyPlastic" position={[-1.55, 0, 0.15]} />
      {/* No.1 podium with a toy on top */}
      {podium > 0.001 && (
        <group position={[0.95, 0, 0.0]} scale={[1, podium, 1]}>
          <Block a={[0.62, 0.62, 0.55]} at={[0, 0, 0]} c={P.propPrimary} base />
          <mesh position={[0, 0.36, 0.28]}>
            <circleGeometry args={[0.13, 32]} />
            <Mat c={P.paperCard} p="paper" />
          </mesh>
          <Player f={f} pose="cheer" look={LOOK_DJOK} at={[0, 0.62, 0]} heading={-0.3} scale={0.78} seed={6} />
        </group>
      )}
      <AssetModel id="gold-coin-stack-a9ef52" size={0.28} ground polish="toyPlastic" position={[1.5, 0, 0.6]} />
      {/* head-to-head: paired wooden bars (no numerals on the bars, the HUD shows the score) */}
      {h2h &&
        [
          [-1.3, 27, 23],
          [-0.8, 31, 29],
        ].map(([x, a, b], i) => (
          <group key={i} position={[x, 0, 0.55]}>
            <Block a={[0.16, (a / 31) * 0.62 * ramp(t, 66.1 + i * 0.5, 66.8 + i * 0.5) + 0.001, 0.16]} at={[-0.1, 0, 0]} c={P.characterPants} base />
            <Block a={[0.16, (b / 31) * 0.62 * ramp(t, 66.1 + i * 0.5, 66.8 + i * 0.5) + 0.001, 0.16]} at={[0.1, 0, 0]} c={i ? P.propRibbon : P.paperCard} base />
          </group>
        ))}
      <PaperTag text={h2h ? "HEAD TO HEAD" : "RANKING DUNIA"} at={[0.12, 0.02, 0.6]} rot={0.1} s={pop(t, h2h ? 66.2 : 57.4)} size={0.13} />
    </group>
  );
};

// ───────────────────────────── c07 PAYOFF: Paris gold podium, cardboard lattice tower flat, confetti
const Lattice: React.FC = () => {
  const K = "#B98552";
  const bars: { p: V3; a: [number, number, number]; r: number }[] = [];
  // two legs leaning in, cross braces, a slim top
  for (const s of [-1, 1]) bars.push({ p: [s * 0.32, 0.75, 0], a: [0.06, 1.6, 0.03], r: s * 0.2 });
  for (const s of [-1, 1]) bars.push({ p: [s * 0.08, 1.85, 0], a: [0.04, 0.9, 0.03], r: s * 0.06 });
  [0.35, 0.8, 1.25].forEach((y, i) => bars.push({ p: [0, y, 0.01], a: [0.78 - i * 0.18, 0.05, 0.03], r: 0 }));
  return (
    <group>
      {bars.map((b, i) => (
        <mesh key={i} position={b.p} rotation={[0, 0, b.r]} castShadow>
          <boxGeometry args={b.a} />
          <Mat c={K} p="paper" />
        </mesh>
      ))}
      <mesh position={[0, 0.48, 0.02]}>
        <torusGeometry args={[0.22, 0.025, 8, 24, Math.PI]} />
        <Mat c={K} p="paper" />
      </mesh>
      <mesh position={[0, 2.35, 0]}>
        <coneGeometry args={[0.05, 0.25, 8]} />
        <Mat c={K} p="paper" />
      </mesh>
    </group>
  );
};

export const Payoff: React.FC<{ t: number }> = ({ t }) => {
  const f = t * 60;
  const gold = ramp(t, 76.8, 77.4);
  const confetti = useMemo(() => Array.from({ length: 46 }, (_, i) => ({ x: (rnd(i * 3 + 1) - 0.5) * 3.2, z: (rnd(i * 5 + 2) - 0.5) * 1.6 - 0.2, sp: 0.35 + rnd(i * 7) * 0.4, ph: rnd(i * 11) * 3, c: [P.propPrimary, P.propRibbon, P.paperCard, "#4A7C59"][i % 4] })), []);
  return (
    <group>
      <Rig spot={[0.8, 4.8, 3.0]} aim={[0, 0.7, -0.2]} rim={[0, 1.8, -1.2]} power={95 + 30 * gold} angle={0.5} color="#FFE2B0" />
      <group position={[-1.25, 0, -1.45]} scale={pop(t, 73.4, 0.5) || 0.0001}>
        <Lattice />
      </group>
      <AssetModel id="prop/bunting-run-2ac207" size={2.8} polish="fabric" position={[0.3, 2.1, -1.3]} />
      {/* three-tier podium */}
      <group position={[0.1, 0, -0.25]} scale={[1, pop(t, 73.3, 0.5) || 0.0001, 1]}>
        <Block a={[0.62, 0.55, 0.55]} at={[0, 0, 0]} c={P.propPrimary} base />
        <Block a={[0.55, 0.36, 0.5]} at={[-0.62, 0, 0.02]} c="#C9CED3" base />
        <Block a={[0.55, 0.24, 0.5]} at={[0.62, 0, 0.02]} c="#C98A4B" base />
        <SceneText position={[0, 0.3, 0.28]} fontSize={0.3} color={P.paperText} anchorX="center" anchorY="middle">
          1
        </SceneText>
      </group>
      <Player f={f} a="ready" b="celebrate" k={ramp(t, 77.0, 77.6)} look={LOOK_DJOK} at={[0.1, 0.55, -0.25]} scale={0.95} seed={8} torso={gold > 0 ? <group scale={gold}><Medal /></group> : undefined} />
      <ToyPerson f={f} seed={41} outfit="sport" pose="clap" position={[-0.52, 0.36, -0.23]} scale={0.6} />
      <ToyPerson f={f} seed={42} outfit="sport" pose="clap" position={[0.72, 0.24, -0.23]} scale={0.6} />
      {gold > 0 &&
        confetti.map((c, i) => {
          const y = 2.6 - (((t - 77 + c.ph * 0.2) * c.sp) % 2.6);
          return (
            <mesh key={i} position={[c.x, y, c.z]} rotation={[t * 3 + c.ph, t * 2 + i, 0]}>
              <planeGeometry args={[0.06, 0.035]} />
              <meshStandardMaterial color={c.c} side={THREE.DoubleSide} />
            </mesh>
          );
        })}
      <PaperTag text="PARIS" at={[-0.8, 0.02, 0.35]} rot={0.2} s={pop(t, 73.6)} size={0.17} />
    </group>
  );
};
