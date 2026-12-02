// EP24 — Plankton: Makhluk Tak Kasat Mata yang Menghasilkan Setengah Oksigen (GLASSCRAFT · Remotion + R3F, AUDIRA Sains).
// Clock = locked Cartesia VO (offset 0). VO 0.76–96.89 s; film 99.5 s; outro card 97.0–99.5 s.
// 8 stations on one camera spline (x = 0, 50 … 350), each inside a teal backplate dome:
// c00 pantai · c01 laut terbuka · c02 alas kaca fitoplankton · c03 galeri diatom/kokolitofor ·
// c04 Prochlorococcus · c05 rantai makanan + paus kaca · c06 globe + timbangan · c07 naik ke permukaan.
import React, { useMemo } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";
import { FilmFromConfig, type FilmConfig, type BeatContent, type BeatProps } from "../../templates";
import { frame as frameTo, shotPlan, type Framing, type Move } from "../../core/camera/moves.ts";
import { sample } from "../../core/motion/track.ts";
import { useVideoConfig } from "remotion";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { Subtitle } from "../../core/hud/Subtitle.tsx";
import { DISPLAY } from "../../core/type/displayFonts.ts";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import WORDS from "../../../public/audio/vo-words.json";

export const PLANKTON_SECONDS = 99.5;
const OUTRO_SECONDS = 2.5;
const VO_END = 96.9;

type V3 = [number, number, number];
const clamp = (x: number, a = 0, b = 1) => Math.min(b, Math.max(a, x));
const sm = (x: number) => {
  const c = clamp(x);
  return c * c * (3 - 2 * c);
};
const win = (t: number, a: number, b: number, fi = 0.4, fo = 0.4) => Math.min(sm((t - a) / fi), 1 - sm((t - (b - fo)) / fo));
const rnd = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
const add = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];
const M = (id: string) => staticFile(`models/${id}.glb`);

// ---------- chapters (snapped VO cuts) ----------
const CUT = [0, 7.33, 15.02, 30.18, 41.4, 54.08, 69.95, 85.13, PLANKTON_SECONDS];
const ST: V3[] = CUT.slice(0, 8).map((_, i) => [i * 50, 0, 0]);

const BEATS: FilmConfig["beats"] = {
  hook: { start: 0, end: CUT[1] },
  context: { start: CUT[1], end: CUT[3] },
  main: { start: CUT[3], end: CUT[5] },
  explanation: { start: CUT[5], end: CUT[6] },
  payoff: { start: CUT[6], end: 97.0 },
  outro: { start: 97.0, end: PLANKTON_SECONDS },
};

// ---------- materials ----------
const Glass: React.FC<{ tint?: string; att?: string; attD?: number; thick?: number; rough?: number; opacity?: number }> = ({
  tint = "#eafcff", att = "#9ff3ff", attD = 2.5, thick = 0.9, rough = 0.05, opacity = 1,
}) => (
  <meshPhysicalMaterial
    color={tint}
    transmission={0.95}
    ior={1.5}
    thickness={thick}
    roughness={rough}
    metalness={0}
    clearcoat={1}
    clearcoatRoughness={Math.max(0.04, rough)}
    specularIntensity={1}
    specularColor="#ffffff"
    attenuationColor={att}
    attenuationDistance={attD}
    envMapIntensity={1.5}
    transparent={opacity < 1}
    opacity={opacity}
  />
);
const Glow: React.FC<{ color: string; k?: number; opacity?: number }> = ({ color, k = 1, opacity = 1 }) => (
  <meshStandardMaterial color={color} emissive={color} emissiveIntensity={k} roughness={0.3} transparent={opacity < 1} opacity={opacity} />
);

// ---------- canvas textures ----------
const useCanvasTex = (key: string, w: number, h: number, draw: (g: CanvasRenderingContext2D, W: number, H: number) => void) =>
  useMemo(() => {
    const cv = document.createElement("canvas");
    cv.width = w;
    cv.height = h;
    draw(cv.getContext("2d")!, w, h);
    const tex = new THREE.CanvasTexture(cv);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 8;
    return tex;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key]);

/** Teal backplate dome around a station (never a black void). */
const Dome: React.FC<{ top: string; mid: string; bottom: string; r?: number; y?: number }> = ({ top, mid, bottom, r = 22, y = 3 }) => {
  const tex = useCanvasTex(`dome${top}${mid}${bottom}`, 8, 512, (g, W, H) => {
    const gr = g.createLinearGradient(0, 0, 0, H);
    gr.addColorStop(0, top);
    gr.addColorStop(0.5, mid);
    gr.addColorStop(1, bottom);
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  });
  return (
    <mesh position={[0, y, 0]}>
      <sphereGeometry args={[r, 48, 32]} />
      <meshBasicMaterial map={tex} side={THREE.BackSide} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Soft radial halo behind the hero so it separates from the plate. */
const Halo: React.FC<{ position: V3; r: number; color?: string; k?: number }> = ({ position, r, color = "#5ff3ff", k = 0.55 }) => {
  const tex = useCanvasTex(`halo${color}`, 256, 256, (g, W, H) => {
    const gr = g.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W / 2);
    gr.addColorStop(0, color);
    gr.addColorStop(1, "rgba(0,0,0,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, W, H);
  });
  return (
    <mesh position={position}>
      <planeGeometry args={[r * 2, r * 2]} />
      <meshBasicMaterial map={tex} transparent opacity={k} blending={THREE.AdditiveBlending} depthWrite={false} toneMapped={false} />
    </mesh>
  );
};

/** Text plate (canvas). bg "none" = engraved letters only. */
const Board: React.FC<{ text: string; w: number; h: number; bg?: string; fg?: string; border?: string; position?: V3; rotation?: V3; glow?: number; opacity?: number }> = ({
  text, w, h, bg = "#0b3440", fg = "#ffffff", border = "#00f2fe", position, rotation, glow = 0.4, opacity = 1,
}) => {
  const W = 1024;
  const H = Math.max(64, Math.round((W * h) / w));
  const tex = useCanvasTex(`b${text}${w}${h}${bg}${fg}${border}`, W, H, (g) => {
    if (bg !== "none") {
      g.fillStyle = bg;
      g.fillRect(0, 0, W, H);
      g.strokeStyle = border;
      g.lineWidth = Math.max(8, H * 0.05);
      g.strokeRect(g.lineWidth, g.lineWidth, W - 2 * g.lineWidth, H - 2 * g.lineWidth);
    }
    let size = H * 0.62;
    g.font = `800 ${size}px "Manrope", "Arial Black", sans-serif`;
    const m = g.measureText(text).width;
    if (m > W * 0.86) size *= (W * 0.86) / m;
    g.font = `800 ${size}px "Manrope", "Arial Black", sans-serif`;
    g.textAlign = "center";
    g.textBaseline = "middle";
    if (bg === "none") {
      g.fillStyle = "rgba(0,40,50,0.55)";
      g.fillText(text, W / 2 + 4, H / 2 + 5);
    }
    g.fillStyle = fg;
    g.fillText(text, W / 2, H / 2);
  });
  return (
    <mesh position={position} rotation={rotation}>
      <planeGeometry args={[w, h]} />
      <meshStandardMaterial map={tex} emissive="#ffffff" emissiveMap={tex} emissiveIntensity={glow} roughness={0.4} transparent depthWrite={bg !== "none"} opacity={opacity} side={THREE.DoubleSide} />
    </mesh>
  );
};

const GodRays: React.FC<{ k?: number; spread?: number; top?: number }> = ({ k = 1, spread = 5, top = 12 }) => (
  <group>
    {[0, 1, 2, 3].map((i) => (
      <mesh key={i} position={[(i - 1.5) * spread * 0.55, top - 6, -2 - i * 0.8]} rotation={[0, 0, (i - 1.5) * 0.12]}>
        <coneGeometry args={[1.4 + i * 0.3, 14, 24, 1, true]} />
        <meshBasicMaterial color="#c8fbff" transparent opacity={0.06 * k} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
    ))}
  </group>
);

/** Glass pedestal with a glowing specular rim. */
const Pedestal: React.FC<{ position: V3; w?: number; h?: number; d?: number }> = ({ position, w = 2, h = 1.4, d = 2 }) => (
  <group position={position}>
    <mesh position={[0, h / 2, 0]}>
      <RoundedBoxGeo args={[w, h, d]} radius={0.12} />
      <Glass thick={1.6} att="#7fe9f2" attD={3} rough={0.32} />
    </mesh>
    <mesh position={[0, h + 0.01, 0]} rotation={[-Math.PI / 2, 0, 0]}>
      <planeGeometry args={[w * 0.92, d * 0.92]} />
      <meshBasicMaterial color="#9ff8ff" transparent opacity={0.08} blending={THREE.AdditiveBlending} depthWrite={false} />
    </mesh>
    <mesh position={[0, 0.03, 0]}>
      <boxGeometry args={[w + 0.24, 0.06, d + 0.24]} />
      <Glow color="#00f2fe" k={0.9} />
    </mesh>
  </group>
);

const SeaFloor: React.FC<{ color?: string; r?: number }> = ({ color = "#0c4a55", r = 18 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.01, 0]}>
    <circleGeometry args={[r, 64]} />
    <meshStandardMaterial color={color} roughness={0.9} />
  </mesh>
);

/** Phytoplankton cell: glass capsule + glowing chloroplasts. */
const PhytoCell: React.FC<{ position?: V3; rotation?: V3; scale?: number; glow?: number }> = ({ position, rotation, scale = 1, glow = 0.8 }) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.55, 1.0, 12, 24]} />
      <Glass thick={1.2} att="#b8ffd8" attD={2} />
    </mesh>
    {[0, 1, 2, 3, 4, 5, 6].map((i) => (
      <mesh key={i} position={[-0.6 + i * 0.2, Math.sin(i * 2.1) * 0.2, Math.cos(i * 1.7) * 0.2]} scale={[1.4, 0.8, 0.8]}>
        <sphereGeometry args={[0.13, 16, 12]} />
        <Glow color="#43e97b" k={glow} />
      </mesh>
    ))}
  </group>
);

const O2Bubble: React.FC<{ position: V3; r?: number }> = ({ position, r = 0.16 }) => (
  <mesh position={position}>
    <sphereGeometry args={[r, 20, 14]} />
    <meshPhysicalMaterial color="#dffcff" transmission={0.95} ior={1.33} thickness={0.3} roughness={0.02} clearcoat={1} emissive="#00f2fe" emissiveIntensity={0.25} />
  </mesh>
);

const Arrow: React.FC<{ position: V3; rotation?: V3; len?: number; color?: string; k?: number }> = ({ position, rotation, len = 1.4, color = "#00f2fe", k = 1 }) => (
  <group position={position} rotation={rotation} scale={k}>
    <mesh rotation={[0, 0, -Math.PI / 2]}>
      <cylinderGeometry args={[0.06, 0.06, len, 12]} />
      <Glow color={color} k={1.2} />
    </mesh>
    <mesh position={[len / 2 + 0.15, 0, 0]} rotation={[0, 0, -Math.PI / 2]}>
      <coneGeometry args={[0.16, 0.32, 16]} />
      <Glow color={color} k={1.2} />
    </mesh>
  </group>
);

// ---------- c00 Pantai ----------
const Beach: React.FC<{ t: number }> = ({ t }) => {
  const fall = sm((t - 5.6) / 1.3);
  const dropY = 3.3 - 3.3 * fall * fall + Math.sin(t * 2) * 0.06 * (1 - fall);
  const splash = clamp((t - 6.9) / 0.6);
  return (
    <group>
      <Dome top="#7fdcea" mid="#bff3f6" bottom="#1f8fa3" r={30} y={2} />
      {/* sea */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, -14]}>
        <planeGeometry args={[60, 30]} />
        <meshStandardMaterial color="#19b3c9" roughness={0.14} metalness={0.1} envMapIntensity={1.4} />
      </mesh>
      {/* sun */}
      <mesh position={[-7, 9, -26]}>
        <circleGeometry args={[2.2, 48]} />
        <meshBasicMaterial color="#fff6d8" toneMapped={false} />
      </mesh>
      <AssetModel src={M("dry-soft-sand-tile-4a1df7")} size={14} ground position={[0, -0.25, 5]} />
      <AssetModel polish="frostedGlass" src={M("beach-parasol-fd4530")} size={2.8} ground position={[-1.15, 0, 1.6]} rotation={[0, 0.5, 0]} />
      <AssetModel polish="frostedGlass" src={M("driftwood-log-89a68f")} size={2.2} ground position={[1.2, 0, 2.0]} rotation={[0, -0.6, 0]} />
      {/* breath vapour drifting over the sea */}
      {[0, 1, 2, 3, 4, 5].map((i) => {
        const u = (t * 0.25 + i / 6) % 1;
        return (
          <mesh key={i} position={[-3 + u * 4, 1.6 + u * 1.8 + i * 0.1, 0.5 - u * 2]} scale={0.3 + u * 0.6}>
            <sphereGeometry args={[0.5, 16, 12]} />
            <meshStandardMaterial color="#ffffff" transparent opacity={0.22 * (1 - u) * (1 - fall)} depthWrite={false} />
          </mesh>
        );
      })}
      {/* the glass drop holding tiny plankton */}
      <group position={[0, dropY + 0.95, -1]} scale={[1 - 0.08 * Math.sin(t * 3), 1 + 0.06 * Math.sin(t * 3), 1]}>
        <mesh>
          <sphereGeometry args={[0.95, 48, 32]} />
          <Glass thick={1.8} att="#8ff6ff" attD={2.2} />
        </mesh>
        <mesh position={[0, 0.95, 0]} rotation={[0, 0, 0]}>
          <coneGeometry args={[0.45, 0.9, 32]} />
          <Glass thick={0.8} att="#8ff6ff" />
        </mesh>
        {[0, 1, 2, 3, 4].map((i) => (
          <PhytoCell key={i} position={[Math.cos(i * 1.3 + t) * 0.42, Math.sin(i * 2.2) * 0.35, Math.sin(i * 1.3 + t) * 0.3]} rotation={[0, i, i * 0.7]} scale={0.18} glow={1.2} />
        ))}
      </group>
      <Halo position={[0, 4.2, -3.5]} r={3.2} color="#fffbe0" k={0.35} />
      {splash > 0 &&
        [0, 1, 2].map((i) => (
          <mesh key={i} rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.06, -1]}>
            <torusGeometry args={[0.3 + (splash + i * 0.2) * 2.2, 0.04, 8, 48]} />
            <meshBasicMaterial color="#e6ffff" transparent opacity={(1 - splash) * 0.9} />
          </mesh>
        ))}
    </group>
  );
};

// ---------- c01 Laut terbuka ----------
const OpenSea: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Dome top="#4fd3e0" mid="#167f90" bottom="#06303d" />
    <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 6.2, 0]}>
      <planeGeometry args={[60, 60]} />
      <meshBasicMaterial color="#9ff2f7" transparent opacity={0.55} side={THREE.DoubleSide} toneMapped={false} />
    </mesh>
    <GodRays k={1.2} />
    <AssetModel polish="frostedGlass" src={M("dive-marker-buoy-21beb7")} size={2.4} position={[1.8, 5.0 + Math.sin(t * 1.4) * 0.12, -2.5]} />
    <group position={[0.4, 2.7 + Math.sin(t * 1.1) * 0.25, -1.2]} rotation={[0, t * 0.2, 0]}>
      <AssetModel polish="frostedGlass" src={M("moon-jellyfish-0fa43c")} size={3.4} emissive="#7ff4ff" emissiveIntensity={0.25} />
    </group>
    <Halo position={[0.4, 2.7, -6]} r={7} k={0.75} />
    <PhytoCell position={[0.4, 2.2 + Math.sin(t * 0.9) * 0.15, 0.6]} rotation={[0.3, t * 0.4, 0.2]} scale={0.95} glow={0.6} />
    {Array.from({ length: 30 }, (_, i) => {
      const x = ((rnd(i) * 12 + t * (0.5 + rnd(i + 9) * 0.4)) % 12) - 6 + 3;
      const y = 0.4 + rnd(i + 3) * 4.6 + Math.sin(t * 1.3 + i) * 0.12;
      const z = -3 + rnd(i + 5) * 4.5;
      return <PhytoCell key={i} position={[x, y, z]} rotation={[rnd(i) * 3, t * 0.6 + i, rnd(i + 1) * 3]} scale={0.18 + rnd(i + 7) * 0.2} glow={0.9} />;
    })}
    {[0, 1, 2].map((i) => {
      const x = ((t * 0.9 + i * 2.5) % 7.5) - 3 + 1.2;
      return <Arrow key={i} position={[x, 0.8 + i * 1.5, 0.6]} len={1.3} k={0.9} color="#7ff8ff" />;
    })}
  </group>
);

// ---------- c02 Pabrik oksigen ----------
const Factory: React.FC<{ t: number }> = ({ t }) => {
  const sun = sm((t - 22.6) / 1.0);
  const co2 = clamp((t - 24.0) / 2.0);
  const o2 = t > 26.0;
  const tree = sm((t - 27.8) / 0.8);
  return (
    <group>
      <Dome top="#46cbd9" mid="#11707f" bottom="#052a35" />
      <SeaFloor />
      <GodRays k={0.5 + sun * 0.7} spread={3} />
      <Halo position={[0, 2.8, -4]} r={4.5} color="#5ff3ff" k={0.6 + sun * 0.15} />
      <Pedestal position={[0, 0, 0]} w={2.2} h={1.5} d={2.2} />
      <PhytoCell position={[0, 2.9 + Math.sin(t * 1.2) * 0.1, 0]} rotation={[0.2, t * 0.35, 0.25]} scale={1.25} glow={0.45 + sun * 0.5} />
      <AssetModel polish="frostedGlass" src={M("broad-algae-frond-88a644")} size={3.4} ground position={[-2.6, 0, -1.2]} />
      <AssetModel polish="frostedGlass" src={M("seagrass-tuft-862cc5")} size={1.8} ground position={[2.3, 0, -0.8]} />
      <AssetModel polish="frostedGlass" src={M("seagrass-tuft-862cc5")} size={1.3} ground position={[1.7, 0, 1.4]} rotation={[0, 1.2, 0]} />
      {/* sunlight shaft onto the cell */}
      {sun > 0.01 && (
        <mesh position={[-1.2, 6.5, 0]} rotation={[0, 0, -0.32]}>
          <cylinderGeometry args={[0.35, 0.9, 7, 24, 1, true]} />
          <meshBasicMaterial color="#fff3b8" transparent opacity={0.09 * sun} blending={THREE.AdditiveBlending} depthWrite={false} side={THREE.DoubleSide} toneMapped={false} />
        </mesh>
      )}
      {/* CO2 molecules drifting in from the right */}
      {co2 > 0 &&
        co2 < 1 &&
        [0, 1, 2].map((i) => {
          const u = clamp(co2 * 1.3 - i * 0.15);
          return (
            <group key={i} position={[3.4 - u * 3.2, 2.2 + i * 0.5, 0.4 - i * 0.3]} scale={1 - u * 0.6}>
              <mesh>
                <sphereGeometry args={[0.16, 16, 12]} />
                <meshStandardMaterial color="#2b2f36" roughness={0.4} />
              </mesh>
              {[-1, 1].map((s) => (
                <mesh key={s} position={[s * 0.25, 0, 0]}>
                  <sphereGeometry args={[0.13, 16, 12]} />
                  <meshStandardMaterial color="#e0574a" roughness={0.4} />
                </mesh>
              ))}
            </group>
          );
        })}
      {/* O2 bubbles rising out */}
      {o2 &&
        Array.from({ length: 12 }, (_, i) => {
          const u = ((t - 26.0) * 0.45 + i / 12) % 1;
          return <O2Bubble key={i} position={[Math.sin(i * 2.3) * 0.8, 3.4 + u * 4.5, Math.cos(i * 1.9) * 0.6]} r={0.1 + rnd(i) * 0.12} />;
        })}
      {tree > 0.01 && (
        <group position={[2.9, 0, 0.6]} scale={tree}>
          <AssetModel polish="frostedGlass" src={M("tall-pine-tree-ab4108")} size={3} ground />
        </group>
      )}
    </group>
  );
};

// ---------- c03 Galeri bentuk ajaib ----------
const Diatom: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0.9, t * 0.5, 0.15]}>
    <mesh>
      <cylinderGeometry args={[0.95, 0.95, 0.36, 64]} />
      <Glass thick={0.8} att="#bdf7ff" attD={1.6} />
    </mesh>
    {[0.35, 0.6, 0.85].map((r) => (
      <mesh key={r} position={[0, 0.19, 0]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[r, 0.025, 8, 64]} />
        <Glow color="#bffcff" k={0.8} />
      </mesh>
    ))}
    {Array.from({ length: 24 }, (_, i) => (
      <mesh key={i} position={[Math.cos((i / 24) * Math.PI * 2) * 0.55, 0.19, Math.sin((i / 24) * Math.PI * 2) * 0.55]} rotation={[0, -(i / 24) * Math.PI * 2, 0]}>
        <boxGeometry args={[0.8, 0.03, 0.03]} />
        <Glow color="#7ff8ff" k={0.9} />
      </mesh>
    ))}
  </group>
);

const PLATES: V3[] = Array.from({ length: 16 }, (_, i) => {
  const y = 1 - ((i + 0.5) / 16) * 2;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.39996;
  return [Math.cos(a) * r, y, Math.sin(a) * r];
});
const Coccolith: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0.3, -t * 0.4, 0]}>
    <mesh>
      <sphereGeometry args={[0.55, 32, 24]} />
      <meshStandardMaterial color="#d8f4ef" roughness={0.5} />
    </mesh>
    {PLATES.map((n, i) => {
      const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(...n));
      return (
        <group key={i} position={[n[0] * 0.66, n[1] * 0.66, n[2] * 0.66]} quaternion={q}>
          <mesh>
            <cylinderGeometry args={[0.34, 0.3, 0.07, 32]} />
            <meshPhysicalMaterial color="#ffffff" roughness={0.35} clearcoat={1} sheen={0.5} />
          </mesh>
          <mesh position={[0, 0.04, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <torusGeometry args={[0.2, 0.02, 8, 32]} />
            <meshStandardMaterial color="#9fe9e0" roughness={0.4} />
          </mesh>
        </group>
      );
    })}
  </group>
);

const Gallery: React.FC<{ t: number }> = ({ t }) => {
  const lens = win(t, 31.8, 36.4, 0.5, 0.5);
  return (
    <group>
      <Dome top="#3fc4d3" mid="#0f6878" bottom="#05252f" />
      <SeaFloor color="#0b3f49" />
      <GodRays k={1} spread={4} />
      <Halo position={[-1.7, 2.7, -3.5]} r={3} k={0.5} />
      <Halo position={[1.7, 2.7, -4]} r={3} color="#f5c6ff" k={0.35} />
      <Pedestal position={[-1.7, 0, 0]} w={1.9} h={1.4} d={1.9} />
      <Pedestal position={[1.7, 0, -0.5]} w={1.9} h={1.4} d={1.9} />
      <Board text="AUDIRA" w={1.6} h={0.42} bg="none" fg="#d9fdff" position={[1.7, 0.75, 0.47]} glow={0.7} />
      <group position={[-1.7, 2.6 + Math.sin(t * 1.2) * 0.08, 0]}>
        <Diatom t={t} />
      </group>
      <group position={[1.7, 2.6 + Math.sin(t * 1.2 + 1) * 0.08, -0.5]}>
        <Coccolith t={t} />
      </group>
      {/* microscope lens ring sweeping over the jewels */}
      {lens > 0.01 && (
        <group position={[-3.4 + 6.8 * clamp((t - 31.8) / 4.6), 2.6, 1.6]} scale={lens * 0.7}>
          <mesh>
            <torusGeometry args={[0.9, 0.08, 16, 64]} />
            <meshStandardMaterial color="#c9d6e0" metalness={0.9} roughness={0.2} />
          </mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.18, 1]}>
            <sphereGeometry args={[0.88, 48, 24]} />
            <Glass thick={0.6} />
          </mesh>
        </group>
      )}
      <AssetModel polish="frostedGlass" src={M("small-reef-rock-99062d")} size={1.6} ground position={[-3.6, 0, -2]} />
    </group>
  );
};

// ---------- c04 Prochlorococcus ----------
const Proch: React.FC<{ t: number }> = ({ t }) => {
  const grow = 0.12 + 0.88 * sm((t - 41.6) / 2.6);
  const pie = sm((t - 48.6) / 2.4);
  const ruler = win(t, 41.6, 48.2, 0.5, 0.5);
  const um = t > 44.4;
  return (
    <group>
      <Dome top="#3bc0cf" mid="#0e6474" bottom="#05232c" />
      <SeaFloor color="#0c4550" />
      <GodRays k={0.9} spread={3} />
      <Halo position={[0, 2.3, -3]} r={3.2} color="#7dffb0" k={0.45} />
      <Pedestal position={[0, 0, 0]} w={1.6} h={1.0} d={1.6} />
      <AssetModel polish="frostedGlass" src={M("small-reef-rock-99062d")} size={2.2} ground position={[-2.3, 0, -1.2]} />
      <AssetModel polish="frostedGlass" src={M("starfish-772749")} size={1.1} ground position={[1.7, 0, 0.9]} rotation={[0, 0.7, 0]} />
      <group position={[0, 2.3, 0]} scale={grow} rotation={[0.3, t * 0.4, 0]}>
        <mesh>
          <sphereGeometry args={[0.72, 48, 32]} />
          <Glass thick={1.4} att="#b5ffd0" attD={1.8} />
        </mesh>
        {[0.32, 0.45, 0.56].map((r, i) => (
          <mesh key={r} rotation={[Math.PI / 2 + i * 0.3, 0, 0]}>
            <torusGeometry args={[r, 0.035, 8, 48]} />
            <Glow color="#43e97b" k={1.3} />
          </mesh>
        ))}
      </group>
      {/* a crowd of siblings */}
      {Array.from({ length: 40 }, (_, i) => {
        const a = i * 2.4 + t * 0.15;
        const r = 1.15 + rnd(i) * 0.9;
        return (
          <mesh key={i} position={[Math.cos(a) * r, 2.3 + (rnd(i + 4) - 0.5) * 1.6, Math.sin(a) * r * 0.6]}>
            <sphereGeometry args={[0.05 + rnd(i + 2) * 0.04, 12, 8]} />
            <Glow color="#6bff9e" k={1} />
          </mesh>
        );
      })}
      {/* 20 % ring */}
      {pie > 0.01 && (
        <group position={[0, 2.3, 0]}>
          <mesh>
            <torusGeometry args={[1.05, 0.03, 8, 96]} />
            <meshBasicMaterial color="#9fdfe6" transparent opacity={0.35} />
          </mesh>
          <mesh rotation={[0, 0, Math.PI / 2]}>
            <torusGeometry args={[1.05, 0.09, 12, 96, Math.PI * 2 * 0.2 * pie]} />
            <Glow color="#00f2fe" k={1.6} />
          </mesh>
        </group>
      )}
      {/* scale ruler mm -> µm */}
      {ruler > 0.01 && (
        <group position={[0, 2.25, 1.15]}>
          <mesh>
            <boxGeometry args={[2.6, 0.12, 0.08]} />
            <Glass thick={0.3} />
          </mesh>
          {Array.from({ length: 11 }, (_, i) => (
            <mesh key={i} position={[-1.25 + i * 0.25, 0.1, 0.05]}>
              <boxGeometry args={[0.03, i % 5 === 0 ? 0.22 : 0.12, 0.02]} />
              <Glow color="#ffffff" k={0.8} />
            </mesh>
          ))}
          <Board text={um ? "0,6 µm" : "1 mm"} w={1.1} h={0.34} position={[0, -0.3, 0.06]} opacity={ruler} />
        </group>
      )}
    </group>
  );
};

// ---------- c05 Rantai makanan ----------
const Krill: React.FC<{ position: V3; rotation?: V3; s?: number }> = ({ position, rotation, s = 1 }) => (
  <group position={position} rotation={rotation} scale={s}>
    <mesh rotation={[0, 0, Math.PI / 2]}>
      <capsuleGeometry args={[0.09, 0.42, 8, 16]} />
      <Glass tint="#ffe1d2" att="#ff8a5c" attD={0.5} thick={0.4} />
    </mesh>
    <mesh position={[-0.33, 0, 0]} rotation={[0, 0, Math.PI / 2]}>
      <coneGeometry args={[0.07, 0.2, 10]} />
      <Glass tint="#ffe1d2" att="#ff8a5c" attD={0.5} thick={0.3} />
    </mesh>
    <mesh position={[0.24, 0.05, 0.06]}>
      <sphereGeometry args={[0.03, 8, 6]} />
      <meshStandardMaterial color="#111" />
    </mesh>
    {[0, 1, 2, 3, 4].map((i) => (
      <mesh key={i} position={[0.12 - i * 0.07, -0.11, 0]} rotation={[0, 0, 0.3]}>
        <cylinderGeometry args={[0.01, 0.01, 0.12, 6]} />
        <meshStandardMaterial color="#ffb08a" emissive="#ff8a5c" emissiveIntensity={0.4} />
      </mesh>
    ))}
  </group>
);

const Whale: React.FC<{ t: number }> = ({ t }) => {
  const sw = Math.sin(t * 1.4);
  return (
    <group rotation={[0, 0, sw * 0.03]}>
      <mesh scale={[3.4, 0.85, 0.95]}>
        <sphereGeometry args={[1, 64, 32]} />
        <Glass tint="#eefaff" att="#a8e4ff" attD={14} thick={1.2} />
      </mesh>
      <mesh position={[2.6, -0.15, 0]} scale={[1.2, 0.7, 0.85]}>
        <sphereGeometry args={[1, 48, 24]} />
        <Glass tint="#eefaff" att="#a8e4ff" attD={14} thick={1} />
      </mesh>
      {/* belly grooves */}
      {[0, 1, 2, 3].map((i) => (
        <mesh key={i} position={[1.6, -0.62 - i * 0.03, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1.6, 0.42 + i * 0.05, 1]}>
          <torusGeometry args={[1, 0.012, 6, 48, Math.PI]} />
          <Glow color="#bff3ff" k={0.6} />
        </mesh>
      ))}
      <group position={[-3.4, 0.05, 0]} rotation={[0, 0, 0.15 + sw * 0.15]}>
        <mesh position={[-0.4, 0, 0]} scale={[0.9, 0.25, 0.35]}>
          <sphereGeometry args={[1, 32, 16]} />
          <Glass tint="#e6f7ff" att="#4fb6ff" attD={3} thick={1} />
        </mesh>
        {[-1, 1].map((s) => (
          <mesh key={s} position={[-1.2, 0, s * 0.6]} rotation={[0, s * 0.6, 0]} scale={[0.6, 0.06, 0.5]}>
            <sphereGeometry args={[1, 24, 12]} />
            <Glass tint="#e6f7ff" att="#4fb6ff" attD={2} thick={0.3} />
          </mesh>
        ))}
      </group>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[1.2, -0.5, s * 0.95]} rotation={[0.3 * s, s * 0.5, -0.5]} scale={[0.9, 0.06, 0.25]}>
          <sphereGeometry args={[1, 24, 12]} />
          <Glass tint="#e6f7ff" att="#4fb6ff" attD={2} thick={0.3} />
        </mesh>
      ))}
      <mesh position={[3.15, 0.15, 0.5]}>
        <sphereGeometry args={[0.07, 12, 8]} />
        <meshStandardMaterial color="#0b1a22" />
      </mesh>
    </group>
  );
};

const FoodChain: React.FC<{ t: number }> = ({ t }) => {
  const krillIn = sm((t - 56.8) / 0.8);
  const whaleIn = sm((t - 59.6) / 1.4);
  const eat = sm((t - 62.0) / 4.0);
  return (
    <group>
      <Dome top="#36b7c7" mid="#0c5a69" bottom="#041f28" r={26} />
      <SeaFloor color="#0d4a52" r={26} />
      <AssetModel src={M("coral-rubble-seabed-tile-772a1f")} size={7} ground position={[-1, -0.15, -2]} />
      <AssetModel polish="frostedGlass" src={M("table-coral-193fa6")} size={3.6} ground position={[-3.4, 0, -3.2]} />
      <AssetModel polish="frostedGlass" src={M("table-coral-193fa6")} size={2.8} ground position={[4.4, 0, -4.2]} rotation={[0, 1.4, 0]} />
      <AssetModel polish="frostedGlass" src={M("seagrass-tuft-862cc5")} size={1.5} ground position={[-1.2, 0, 1.4]} />
      <GodRays k={1} spread={7} top={14} />
      <Halo position={[1.5, 4, -7]} r={8} color="#4fd8ff" k={0.4} />
      {/* step 1: phytoplankton */}
      <group position={[-4, 2.1, 0]}>
        {[0, 1, 2, 3].map((i) => (
          <PhytoCell key={i} position={[Math.cos(i * 1.6) * 0.5, Math.sin(i * 2.1) * 0.45, 0]} rotation={[0, t * 0.5 + i, i]} scale={0.32} glow={1.2} />
        ))}
      </group>
      <Arrow position={[-3.0, 2.1, 0]} len={0.9} k={krillIn} />
      {/* step 2: krill swarm, drifting towards the whale's mouth */}
      {krillIn > 0.01 &&
        Array.from({ length: 12 }, (_, i) => {
          const base: V3 = [-0.1 + (rnd(i) - 0.5) * 1.1, 2.2 + (rnd(i + 2) - 0.5) * 1.2, (rnd(i + 4) - 0.5) * 1.2];
          const p: V3 = [base[0] + eat * (3.2 + rnd(i) * 1.5), base[1] + eat * 1.0, base[2] - eat * 1.2];
          return <Krill key={i} position={[p[0] + Math.sin(t * 3 + i) * 0.05, p[1], p[2]]} rotation={[0, 0, Math.sin(t * 4 + i) * 0.2]} s={1.7 * krillIn * (1 - eat * 0.7)} />;
        })}
      <Arrow position={[0.1, 2.9, 0]} rotation={[0, 0, 0.35]} len={0.9} k={whaleIn} />
      {/* step 3: the glass blue whale */}
      {whaleIn > 0.01 && (
        <group position={[1.8 + (1 - whaleIn) * 6, 4.6 + Math.sin(t * 0.7) * 0.15, -2.6]} rotation={[0, Math.PI, 0]} scale={whaleIn * 0.72}>
          <group rotation={[0, Math.PI, 0]}>
            <Whale t={t} />
          </group>
        </group>
      )}
    </group>
  );
};

// ---------- c06 Globe + timbangan ----------
const Globe: React.FC<{ t: number; glow: number }> = ({ t, glow }) => {
  const tex = useCanvasTex("earth", 1024, 512, (g, W, H) => {
    g.fillStyle = "#1c8fc0";
    g.fillRect(0, 0, W, H);
    g.fillStyle = "#4aa04f";
    const blobs: [number, number, number, number][] = [
      [180, 170, 120, 90], [230, 330, 60, 110], [520, 150, 150, 80], [540, 300, 80, 100], [760, 180, 170, 90], [820, 360, 70, 45], [600, 470, 250, 30],
    ];
    blobs.forEach(([x, y, rx, ry]) => {
      g.beginPath();
      g.ellipse(x, y, rx, ry, 0.3, 0, Math.PI * 2);
      g.fill();
    });
  });
  return (
    <group rotation={[0.25, t * 0.25, 0]}>
      <mesh>
        <sphereGeometry args={[1.3, 64, 48]} />
        <meshStandardMaterial map={tex} roughness={0.35} emissive="#2fd0ff" emissiveIntensity={0.55 + glow * 0.6} emissiveMap={tex} toneMapped={false} />
      </mesh>
      <mesh>
        <sphereGeometry args={[1.85, 64, 48]} />
        <Glass thick={1.2} att="#9ff0ff" attD={4} rough={0.12} />
      </mesh>
    </group>
  );
};

const Balance: React.FC<{ t: number }> = ({ t }) => {
  const tilt = 0.28 * (1 - sm((t - 75.4) / 1.6));
  return (
    <group position={[0, 0, 1.6]}>
      <mesh position={[0, 1.15, 0]}>
        <cylinderGeometry args={[0.1, 0.18, 2.3, 24]} />
        <Glass thick={0.4} />
      </mesh>
      <mesh position={[0, 0.06, 0]}>
        <cylinderGeometry args={[0.7, 0.8, 0.12, 48]} />
        <Glow color="#00f2fe" k={0.7} />
      </mesh>
      <group position={[0, 2.35, 0]} rotation={[0, 0, tilt]}>
        <mesh>
          <boxGeometry args={[4.0, 0.1, 0.12]} />
          <Glass thick={0.3} />
        </mesh>
        {[-1, 1].map((s) => (
          <group key={s} position={[s * 1.9, 0, 0]} rotation={[0, 0, -tilt]}>
            <mesh position={[0, -0.45, 0]}>
              <cylinderGeometry args={[0.012, 0.012, 0.9, 6]} />
              <meshStandardMaterial color="#cfefff" metalness={0.8} roughness={0.2} />
            </mesh>
            <mesh position={[0, -0.92, 0]}>
              <cylinderGeometry args={[0.75, 0.6, 0.08, 48]} />
              <Glass thick={0.3} />
            </mesh>
            {s < 0 ? (
              <group position={[0, -0.88, 0]}>
                <AssetModel polish="frostedGlass" src={M("tall-pine-tree-ab4108")} size={1.1} ground position={[-0.25, 0, 0]} />
                <AssetModel polish="frostedGlass" src={M("maple-tree-65fa12")} size={0.95} ground position={[0.3, 0, 0.1]} />
              </group>
            ) : (
              <group position={[0, -0.55, 0]}>
                <mesh scale={[1, 1.1, 1]}>
                  <sphereGeometry args={[0.32, 32, 24]} />
                  <Glass att="#4fd3ff" attD={0.8} thick={0.8} />
                </mesh>
                <PhytoCell position={[0.42, -0.18, 0.2]} scale={0.16} />
                <PhytoCell position={[-0.4, -0.2, -0.1]} rotation={[0, 1, 0.4]} scale={0.16} />
              </group>
            )}
          </group>
        ))}
      </group>
    </group>
  );
};

const GlobeSet: React.FC<{ t: number }> = ({ t }) => {
  const glow = sm((t - 70.8) / 1.5);
  const loop = t > 80.6;
  return (
    <group>
      <Dome top="#3ec5d4" mid="#0e6676" bottom="#05242e" />
      <SeaFloor color="#0b4651" />
      <Halo position={[0, 4.6, -4.5]} r={4.5} color="#5fe6ff" k={0.5} />
      <AssetModel polish="frostedGlass" src={M("tall-pine-tree-ab4108")} size={4.2} ground position={[-3.8, 0, -2.6]} />
      <AssetModel polish="frostedGlass" src={M("maple-tree-65fa12")} size={3.6} ground position={[3.9, 0, -2.8]} />
      <group position={[0, 4.6, -1]}>
        <Globe t={t} glow={glow} />
        {loop &&
          Array.from({ length: 10 }, (_, i) => {
            const a = (t - 80.6) * 1.1 + (i / 10) * Math.PI * 2;
            return <O2Bubble key={i} position={[Math.cos(a) * 2.3, Math.sin(a) * 2.3 * 0.8, Math.sin(a) * 0.6]} r={0.13} />;
          })}
        {loop && (
          <mesh rotation={[0, 0, (t - 80.6) * 1.1]}>
            <torusGeometry args={[2.3, 0.025, 8, 96, Math.PI * 1.6]} />
            <Glow color="#00f2fe" k={1} opacity={0.8} />
          </mesh>
        )}
      </group>
      <Balance t={t} />
    </group>
  );
};

// ---------- c07 Naik ke permukaan ----------
const Surface: React.FC<{ t: number }> = ({ t }) => {
  const icons = [85.5, 86.3, 87.1, 87.9].map((a) => sm((t - a) / 0.5));
  const drop = sm((t - 88.9) / 0.8);
  return (
    <group>
      <Dome top="#8cf0f5" mid="#1b8fa0" bottom="#05303b" r={24} />
      <SeaFloor color="#0e5560" r={22} />
      <AssetModel polish="frostedGlass" src={M("small-reef-rock-99062d")} size={2} ground position={[-2.6, 0, -2.5]} />
      <AssetModel polish="frostedGlass" src={M("seagrass-tuft-862cc5")} size={1.6} ground position={[2.4, 0, -1.5]} />
      <AssetModel polish="frostedGlass" src={M("sunken-fishing-boat-061c70")} size={5.5} ground position={[0.4, 0, -5.5]} rotation={[0.08, 0.9, 0.12]} />
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 10, 0]}>
        <planeGeometry args={[60, 60]} />
        <meshBasicMaterial color="#d6fdff" transparent opacity={0.7} side={THREE.DoubleSide} toneMapped={false} />
      </mesh>
      <GodRays k={1.8} spread={5} top={16} />
      <Halo position={[0, 5, -5]} r={6} color="#bffcff" k={0.45} />
      {/* recap: cell · diatom · krill · globe */}
      <group position={[0, 4.4, 0]}>
        <group position={[-1.45, 0, 0]} scale={icons[0] * 0.75}>
          <PhytoCell rotation={[0, t * 0.6, 0.3]} scale={0.45} glow={1.2} />
        </group>
        <group position={[-0.48, 0, 0]} scale={icons[1] * 0.36}>
          <Diatom t={t} />
        </group>
        <group position={[0.48, 0, 0]} scale={icons[2] * 1.1}>
          <Krill position={[0, 0, 0]} rotation={[0, t * 0.6, 0]} />
        </group>
        <group position={[1.45, 0, 0]} scale={icons[3] * 0.22}>
          <Globe t={t} glow={1} />
        </group>
      </group>
      {drop > 0.01 && (
        <group position={[0, 6.0, 0]} scale={drop * 0.75}>
          <mesh>
            <sphereGeometry args={[0.95, 48, 32]} />
            <Glass thick={1.8} att="#8ff6ff" attD={2.2} />
          </mesh>
          <mesh position={[0, 0.95, 0]}>
            <coneGeometry args={[0.45, 0.9, 32]} />
            <Glass thick={0.8} att="#8ff6ff" />
          </mesh>
        </group>
      )}
    </group>
  );
};

// ---------- director: one world, stations mounted around their chapter ----------
const STATIONS: React.FC<{ t: number }>[] = [Beach, OpenSea, Factory, Gallery, Proch, FoodChain, GlobeSet, Surface];

// Carrier heroes + foreground glass bubbles riding the camera's own target, so the
// station-1 -> station-2 flight (and c01-c02 overall) is never an empty frame.
const Carrier: React.FC<{ t: number }> = ({ t }) => {
  const { fps } = useVideoConfig();
  const D = Math.PI / 180;
  const rig = useMemo(() => shotPlan(fps, START, ALL_SHOTS), [fps]);
  const [tx, ty, tz, az, el] = sample(rig, t * fps);
  const fwd = new THREE.Vector3(Math.cos(el * D) * Math.sin(az * D), Math.sin(el * D), Math.cos(el * D) * Math.cos(az * D));
  const right = new THREE.Vector3(fwd.z, 0, -fwd.x).normalize();
  const at = (k: number, x: number, y: number): V3 => [tx + fwd.x * k + right.x * x, ty + fwd.y * k + y, tz + fwd.z * k + right.z * x];
  const hero = win(t, 14.25, 15.75, 0.3, 0.3);
  const fg = win(t, 7.6, 30.0, 0.6, 0.6);
  return (
    <group>
      {hero > 0.01 &&
        [
          [0, 0, 0.15, 1.15],
          [2.2, -0.9, 0.95, 0.55],
          [3.2, 1.25, -0.6, 0.45],
        ].map(([k, x, y, sc], i) => (
          <PhytoCell key={i} position={at(k, x, y)} rotation={[0.3 + i, t * 0.5 + i, 0.2]} scale={sc * hero} glow={0.6} />
        ))}
      {fg > 0.01 &&
        Array.from({ length: 9 }, (_, i) => {
          const u = (t * (0.05 + rnd(i) * 0.04) + rnd(i + 3)) % 1;
          return (
            <mesh key={i} position={at(4.6 + rnd(i + 9) * 2.2, (rnd(i + 5) - 0.5) * 3.4, -2.2 + u * 4.4)} scale={fg}>
              <sphereGeometry args={[0.07 + rnd(i + 11) * 0.12, 20, 14]} />
              <Glass thick={0.3} att="#dffcff" attD={3} rough={0.05} />
            </mesh>
          );
        })}
    </group>
  );
};

const Director: BeatContent = ({ t }) => (
  <group>
    <Carrier t={t} />
    <ambientLight intensity={0.55} color="#8fc8d4" />
    <fog attach="fog" args={["#0b4a5c", 16, 58]} />
    <directionalLight position={[8, 14, 10]} intensity={3.4} color="#fff4e6" />
    <directionalLight position={[-10, 6, -14]} intensity={3.0} color="#7fefff" />
    <directionalLight position={[12, 2, -10]} intensity={0.7} color="#f093fb" />
    {STATIONS.map((S, i) =>
      t > CUT[i] - 1.2 && t < CUT[i + 1] + 1.2 ? (
        <group key={i} position={ST[i]}>
          <S t={t} />
        </group>
      ) : null,
    )}
  </group>
);

// ---------- camera: one continuous spline ----------
const F = (st: number, target: V3, az: number, el: number, dist: number, fov = 40): Framing => ({ target: add(ST[st], target), az, el, dist, fov });
const START = F(0, [0, 2.4, -0.6], 10, 10, 11.5, 40);
const KEYS: [number, Framing][] = [
  [0, START],
  [3.2, F(0, [0, 3.6, -0.8], 5, 6, 9.0)],
  [5.6, F(0, [0, 3.9, -1], 1, 4, 6.4)],
  [6.9, F(0, [0, 1.4, -1], 0, 6, 4.4)],
  [7.15, F(0, [0, 0.2, -1], 0, -2, 3.8)],
  [7.95, F(1, [-1, 2.6, 0], -8, 4, 10.5)],
  [11.5, F(1, [0.4, 2.6, 0], 0, 3, 9.8)],
  [14.7, F(1, [0.4, 2.7, -1.2], 6, 3, 9.2)],
  [15.6, F(2, [0, 4.0, 0], 22, 28, 13)],
  [20.0, F(2, [0, 2.8, 0], 4, 10, 9.2)],
  [26.6, F(2, [0, 3.0, 0], -38, 8, 8.8)],
  [29.85, F(2, [0.4, 2.8, 0], -56, 7, 9.6)],
  [30.75, F(3, [0, 2.0, 0], 0, 9, 16)],
  [35.8, F(3, [0, 2.1, 0], -4, 8, 14.5)],
  [37.0, F(3, [-1.7, 2.4, 0], -10, 10, 6.6)],
  [38.9, F(3, [1.7, 2.2, -0.5], 10, 8, 6.6)],
  [41.05, F(3, [1.7, 2.2, -0.5], 18, 6, 7.4)],
  [41.95, F(4, [0, 1.8, 0], 0, 14, 13)],
  [44.6, F(4, [0, 2.0, 0], 6, 8, 6.6)],
  [48.2, F(4, [0, 2.0, 0], -14, 8, 6.9)],
  [53.75, F(4, [0, 2.1, 0], -30, 8, 7.2)],
  [54.65, F(5, [-4, 2.1, 0], -10, 6, 5.6)],
  [57.4, F(5, [-0.2, 2.4, 0], 0, 6, 10.2)],
  [60.6, F(5, [0.4, 3.0, -1], 6, 8, 17)],
  [66.0, F(5, [0.8, 3.3, -1], -6, 10, 23)],
  [69.6, F(5, [0.6, 3.3, -1], -10, 12, 24.5, 42)],
  [70.5, F(6, [0, 4.0, -1], -40, 8, 15.5)],
  [74.8, F(6, [0, 3.8, -1], 45, 6, 15.5)],
  [76.6, F(6, [0, 3.2, 0], 18, 10, 15.5)],
  [80.6, F(6, [0, 3.3, 0], 0, 8, 16)],
  [84.8, F(6, [0, 3.6, -0.5], -14, 6, 15)],
  [85.7, F(7, [0, 2.2, -0.5], 0, 14, 13)],
  [89.0, F(7, [0, 4.6, 0], 0, 4, 11.5)],
  [93.0, F(7, [0, 4.6, 0], 4, 3, 11.0)],
  [97.0, F(7, [0, 5.6, 0], 0, -6, 10.4)],
  [99.5, F(7, [0, 6.2, 0], 0, -10, 10.8)],
];
const ALL_SHOTS: { at: number; move: Move }[] = KEYS.map(([at, f]) => ({ at, move: frameTo(f) }));

// ---------- HUD callouts (frosted glass cards) ----------
type Card = { a: number; b: number; title: string; sub?: string };
const CARDS: Card[] = [
  { a: 1.2, b: 7.2, title: "½ oksigen?" },
  { a: 9.4, b: 15.3, title: "planktos = pengembara", sub: "bahasa Yunani" },
  { a: 18.4, b: 20.9, title: "FITOPLANKTON", sub: "mirip tumbuhan" },
  { a: 21.1, b: 30.3, title: "klorofil + cahaya → O₂" },
  { a: 36.8, b: 38.75, title: "Diatom · silika" },
  { a: 39.2, b: 41.3, title: "Kokolitofor · kapur" },
  { a: 42.3, b: 48.0, title: "Prochlorococcus · 1986", sub: "fotosintesis terkecil di Bumi" },
  { a: 48.3, b: 53.95, title: "s.d. 20% O₂ (NOAA)" },
  { a: 58.6, b: 62.9, title: "PAUS BIRU", sub: "hewan terbesar yang pernah hidup" },
  { a: 64.9, b: 69.8, title: "6 ton krill / hari" },
  { a: 74.0, b: 80.8, title: "±50% O₂ dari laut", sub: "sebagian besar dari plankton" },
  { a: 80.9, b: 84.9, title: "dipakai lagi", sub: "untuk bernapas makhluk laut" },
  { a: 92.2, b: 96.9, title: "Ikuti AUDIRA", sub: "rahasia sains berikutnya" },
];

const CardView: React.FC<{ c: Card; t: number }> = ({ c, t }) => {
  const k = win(t, c.a, c.b, 0.3, 0.25);
  if (k <= 0.001) return null;
  const size = Math.min(120, Math.floor(1680 / Math.max(8, c.title.length)));
  const pop = 1 + 0.06 * Math.max(0, 1 - (t - c.a) / 0.25) * (t > c.a ? 1 : 0);
  return (
    <div style={{ position: "absolute", left: 60, right: 60, top: 262, display: "flex", justifyContent: "center", opacity: k, transform: `translateY(${(1 - k) * -30}px) scale(${(0.94 + 0.06 * k) * pop})` }}>
      <div
        style={{
          background: "linear-gradient(160deg, rgba(220,252,255,0.30) 0%, rgba(14,70,84,0.72) 45%, rgba(6,40,50,0.82) 100%)",
          border: "3px solid rgba(170,250,255,0.9)",
          borderRadius: 30,
          padding: "22px 46px 26px",
          textAlign: "center",
          boxShadow: "0 18px 44px rgba(0,20,30,0.45), inset 0 2px 0 rgba(255,255,255,0.7), inset 0 -2px 0 rgba(0,242,254,0.35)",
          backdropFilter: "blur(14px)",
          maxWidth: 960,
        }}
      >
        <div style={{ fontFamily: DISPLAY.body, fontWeight: 800, fontSize: size, lineHeight: 1.05, color: "#ffffff", letterSpacing: 0.5, textShadow: "0 2px 12px rgba(0,242,254,0.45)" }}>{c.title}</div>
        {c.sub && <div style={{ marginTop: 8, fontFamily: DISPLAY.body, fontWeight: 700, fontSize: 44, lineHeight: 1.18, color: "#c9fbff" }}>{c.sub}</div>}
      </div>
    </div>
  );
};

const Overlay: React.FC<{ p: BeatProps; scale: number }> = ({ p, scale }) => {
  const { t, frame, fps } = p;
  return (
    <div style={{ position: "absolute", inset: 0, width: 1080, height: 1920, pointerEvents: "none" }}>
      {CARDS.map((c, i) => (t > c.a - 0.1 && t < c.b + 0.1 ? <CardView key={i} c={c} t={t} /> : null))}
      <div style={{ position: "absolute", left: 0, top: 0, width: 1080 * scale, height: 1920 * scale, transform: `scale(${1 / scale})`, transformOrigin: "0 0" }}>
        {t < VO_END + 0.3 && (
          <Subtitle words={WORDS} frame={frame} fps={fps} offset={0} maxWords={3} size={58} activeColor="#00f2fe" baseColor="#ffffff" plate="rgba(2,12,18,0.86)" position={1300} />
        )}
        <AudiraSignature seed="EP24_PLANKTON_MAKHLUK_TAK_KASAT_MATA_YANG_MEN" outroSeconds={OUTRO_SECONDS} />
        <AudiraOutro code="SAINS" seconds={OUTRO_SECONDS} />
      </div>
    </div>
  );
};

const config: FilmConfig = {
  beats: BEATS,
  startFraming: START,
  shots: { hook: ALL_SHOTS, context: [], main: [], explanation: [], payoff: [], outro: [] },
  scenes: { hook: Director, context: Director, main: Director, explanation: Director, payoff: Director, outro: Director },
  background: "#0a3a4a",
  hdri: "studio",
  envIntensity: 0.55,
  exposure: 1,
  profile: COLOR_PROFILES.APPLE_STUDIO_CLEAN,
  ao: true,
  overlay: (scale, _beat, props) => <Overlay p={props} scale={scale} />,
  fade: { in: 0.25, out: 0.4, color: "#04161f" },
  alive: { deg: 1.0, breath: 0.01, seed: 24 },
  lens: { aperture: 2.0, maxBlur: 0.003 },
};

export const PlanktonFilm: React.FC = () => <FilmFromConfig config={config} />;
