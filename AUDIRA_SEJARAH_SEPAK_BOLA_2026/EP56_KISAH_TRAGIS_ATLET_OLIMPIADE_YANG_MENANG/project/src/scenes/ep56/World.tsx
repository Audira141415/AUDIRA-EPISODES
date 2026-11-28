// EP56 BRONZEFORGE world: eight bronze sets, 100 units apart on x, only the active one is mounted.
// Every set: one centred subject, granite + polished bronze (metalness 1), warm key, teal rim.
// No faces, no real people, no real monuments: athletes are anonymous bronze figures (GLB).
import React, { useMemo } from "react";
import * as THREE from "three";
import { staticFile } from "remotion";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { Plinth3D } from "../../kits/bronzeforge/scene/Plinth3D.tsx";
import { TOP_Y } from "../../kits/bronzeforge/core/motion.ts";
import { BRONZE, BRONZE_PALETTE as P } from "../../kits/bronzeforge/lib/palette.ts";
import { floor, granite } from "../../kits/bronzeforge/lib/textures.ts";
import { clamp01, easeOutBack, lin, mix, sceneAt, ss } from "./timing.ts";

type V3 = [number, number, number];
const M = (f: string) => staticFile(`models/ep56/${f}.glb`);
const GOLD = "#E3B25A";
const SILVER = "#C9CDD2";
const BRZ = "#A8714A";
const lerpHex = (a: string, b: string, k: number) => "#" + new THREE.Color(a).lerp(new THREE.Color(b), clamp01(k)).getHexString();

// ---- shared pieces --------------------------------------------------------------------------
/** Directional or spot light whose target lives inside the same group (not the world origin). */
const Aimed: React.FC<{ pos: V3; at?: V3; color: string; intensity: number; shadow?: boolean; spot?: boolean; angle?: number }> = ({ pos, at = [0, 0, 0], color, intensity, shadow, spot, angle = 0.4 }) => {
  const [light, target] = useMemo(() => {
    const l = spot ? new THREE.SpotLight() : new THREE.DirectionalLight();
    const tg = new THREE.Object3D();
    l.target = tg;
    if (shadow) {
      l.castShadow = true;
      l.shadow.mapSize.set(2048, 2048);
      l.shadow.bias = -0.0004;
      l.shadow.normalBias = 0.02;
      if (l instanceof THREE.DirectionalLight) {
        const c = l.shadow.camera;
        c.left = -4; c.right = 4; c.top = 4; c.bottom = -4; c.near = 0.5; c.far = 20;
      }
    }
    return [l, tg];
  }, [spot, shadow]);
  light.color.set(color);
  light.intensity = intensity;
  light.position.set(...pos);
  target.position.set(...at);
  if (light instanceof THREE.SpotLight) { light.angle = angle; light.penumbra = 0.6; light.decay = 0; }
  return (
    <>
      <primitive object={light} />
      <primitive object={target} />
    </>
  );
};
const Lights: React.FC<{ keyK?: number; at?: V3 }> = ({ keyK = 1, at = [0, 0.8, 0] }) => (
  <>
    <hemisphereLight args={["#FFE4C4", "#3A2A1E", 0.6]} />
    <Aimed pos={[at[0] - 2.4, 4.2, at[2] + 2.6]} at={at} color={P.key} intensity={3.2 * keyK} shadow />
    <Aimed pos={[at[0] + 2.4, 3.4, at[2] - 3.0]} at={at} color={P.rim} intensity={4.5} />
    <Aimed pos={[at[0] - 2.2, 3.0, at[2] - 3.2]} at={at} color="#FFC890" intensity={3.0} />
    <Haze at={at} />
  </>
);
const Floor: React.FC<{ r?: number }> = ({ r = 10 }) => {
  const f = floor();
  return (
    <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
      <circleGeometry args={[r, 64]} />
      <meshStandardMaterial map={f.map} color="#a89a8e" roughness={0.85} metalness={0} />
    </mesh>
  );
};
const Stone: React.FC<{ args: V3; pos: V3 }> = ({ args, pos }) => {
  const g = granite();
  return (
    <mesh position={pos} castShadow receiveShadow>
      <RoundedBoxGeo args={args} radius={0.012} />
      <meshPhysicalMaterial map={g.map} roughnessMap={g.rough} roughness={0.75} metalness={0} color="#c9c3bd" clearcoat={0.2} clearcoatRoughness={0.4} />
    </mesh>
  );
};
const Metal: React.FC<{ color: string; rough?: number; emissive?: string; ei?: number }> = ({ color, rough = 0.3, emissive, ei = 0 }) => (
  <meshPhysicalMaterial color={color} metalness={1} roughness={rough} clearcoat={0.3} clearcoatRoughness={0.25} emissive={emissive ?? "#000000"} emissiveIntensity={ei} />
);
/** Anonymous bronze athlete figure (outfield-player GLB, no face detail). */
// Cast-bronze skin: one physical material replaces the GLB voxel colour blocks (jury r1: "blocky voxel").
// Mottled roughness map = hand-rubbed highlights vs. dull patina; warmStudio env does the reflections.
let castRough: THREE.CanvasTexture | null = null;
const castRoughMap = () => {
  if (castRough) return castRough;
  const cv = document.createElement("canvas");
  cv.width = cv.height = 256;
  const c = cv.getContext("2d")!;
  c.fillStyle = "#808080";
  c.fillRect(0, 0, 256, 256);
  let s = 7;
  const rnd = () => ((s = (s * 16807) % 2147483647) / 2147483647);
  for (let i = 0; i < 420; i++) {
    const v = Math.floor(70 + rnd() * 130);
    c.fillStyle = `rgba(${v},${v},${v},0.35)`;
    c.beginPath();
    c.arc(rnd() * 256, rnd() * 256, 4 + rnd() * 22, 0, Math.PI * 2);
    c.fill();
  }
  castRough = new THREE.CanvasTexture(cv);
  castRough.wrapS = castRough.wrapT = THREE.RepeatWrapping;
  return castRough;
};
const Figure: React.FC<{ tint: string; size?: number; pos: V3; rot?: V3; rough?: number; clip?: string; ct?: number; env?: number }> = ({ tint, size = 1.5, pos, rot = [0, 0, 0], rough = 0.3, clip = "Idle", ct = 0, env = 1.35 }) => {
  const mat = useMemo(
    () => new THREE.MeshPhysicalMaterial({ color: tint, metalness: 1, roughness: rough + 0.12, roughnessMap: castRoughMap(), clearcoat: 0.45, clearcoatRoughness: 0.28, envMapIntensity: env }),
    [tint, rough, env],
  );
  return (
    <group position={pos} rotation={rot}>
      <AssetModel src={M("outfield-player-2b742a")} size={size} ground material={mat} castShadow receiveShadow clip={clip} clipTime={ct} />
    </group>
  );
};
// Warm haze card behind the subject: faces the camera and sits ~4 m past the aim point, so the
// bronze reads against a glowing umber field instead of the flat backdrop (jury r1 depth 3).
let hazeTex: THREE.CanvasTexture | null = null;
const Haze: React.FC<{ at: V3 }> = ({ at }) => {
  const mesh = useMemo(() => {
    if (!hazeTex) {
      const cv = document.createElement("canvas");
      cv.width = cv.height = 256;
      const c = cv.getContext("2d")!;
      const g = c.createRadialGradient(128, 128, 0, 128, 128, 128);
      g.addColorStop(0, "rgba(150,104,64,0.85)");
      g.addColorStop(0.45, "rgba(110,76,48,0.45)");
      g.addColorStop(1, "rgba(44,32,24,0)");
      c.fillStyle = g;
      c.fillRect(0, 0, 256, 256);
      hazeTex = new THREE.CanvasTexture(cv);
      hazeTex.colorSpace = THREE.SRGBColorSpace;
    }
    const m = new THREE.Mesh(new THREE.PlaneGeometry(11, 11), new THREE.MeshBasicMaterial({ map: hazeTex, transparent: true, depthWrite: false, fog: false }));
    m.renderOrder = -1;
    m.frustumCulled = false;
    return m;
  }, []);
  const aim = useMemo(() => new THREE.Vector3(), []);
  aim.set(at[0], at[1] + 0.4, at[2]);
  mesh.onBeforeRender = (_r, _s, cam) => {
    const dir = aim.clone().sub(cam.position).setY(0).normalize();
    mesh.position.copy(aim).addScaledVector(dir, 4.2);
    mesh.quaternion.copy(cam.quaternion);
    mesh.updateMatrixWorld();
    mesh.modelViewMatrix.multiplyMatrices(cam.matrixWorldInverse, mesh.matrixWorld);
    mesh.normalMatrix.getNormalMatrix(mesh.modelViewMatrix);
  };
  return <primitive object={mesh} />;
};
const canvasTex = (w: number, h: number, draw: (c: CanvasRenderingContext2D) => void) => {
  const cv = document.createElement("canvas");
  cv.width = w; cv.height = h;
  draw(cv.getContext("2d")!);
  const t = new THREE.CanvasTexture(cv);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return t;
};
/** Hanging medal: ribbon + disc + rim, facing +z. */
const Medal: React.FC<{ color: string; pos: V3; r?: number; drop?: number; swing?: number; rough?: number; ribbon?: string }> = ({ color, pos, r = 0.17, drop = 0, swing = 0, rough = 0.25, ribbon = "#7A1E22" }) => (
  <group position={[pos[0], pos[1] + drop, pos[2]]} rotation={[0, 0, swing]}>
    <mesh position={[0, -0.22, 0]} castShadow>
      <boxGeometry args={[0.07, 0.44, 0.008]} />
      <meshStandardMaterial color={ribbon} roughness={0.7} />
    </mesh>
    <group position={[0, -0.44 - r, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[r, r, 0.035, 48]} />
        <Metal color={color} rough={rough} />
      </mesh>
      <mesh>
        <torusGeometry args={[r, 0.016, 12, 48]} />
        <Metal color={color} rough={rough * 0.8} />
      </mesh>
      <mesh position={[0, 0, 0.019]}>
        <circleGeometry args={[r * 0.55, 5]} />
        <Metal color={lerpHex(color, "#ffffff", 0.18)} rough={rough * 0.7} />
      </mesh>
    </group>
  </group>
);

// ---- S0 hook: champion bows, a foreign flag climbs ---------------------------------------------
const S0: React.FC<{ t: number }> = ({ t }) => {
  const tex = useMemo(() => canvasTex(384, 256, (c) => {
    c.fillStyle = "#EDE3D0"; c.fillRect(0, 0, 384, 256);
    c.fillStyle = "#B3262B"; c.beginPath(); c.arc(192, 128, 72, 0, Math.PI * 2); c.fill();
  }), []);
  const geo = useMemo(() => new THREE.PlaneGeometry(1.2, 0.8, 24, 12), []);
  const pos = geo.getAttribute("position") as THREE.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i) + 0.6;
    pos.setZ(i, Math.sin(x * 5 - t * 5) * 0.07 * x);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();
  const fy = mix(1.0, 3.5, ss(1.2, 4.6, t));
  return (
    <group>
      <Lights at={[0.3, 1.2, 0]} />
      <Floor />
      <Stone args={[0.8, 0.55, 0.8]} pos={[0, 0.275, 0]} />
      <Stone args={[0.8, 0.38, 0.8]} pos={[-0.85, 0.19, 0]} />
      <Stone args={[0.8, 0.25, 0.8]} pos={[0.85, 0.125, 0]} />
      <Figure tint={BRONZE.polished} pos={[0, 0.55, 0]} rot={[0.26, 0, 0]} ct={t} />
      <group position={[1.7, 0, -0.9]}>
        <mesh position={[0, 2.1, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 4.2, 16]} />
          <Metal color={BRONZE.raw} rough={0.4} />
        </mesh>
        <mesh position={[0, 4.22, 0]}>
          <sphereGeometry args={[0.07, 16, 12]} />
          <Metal color={BRONZE.rubbed} rough={0.2} />
        </mesh>
        <mesh geometry={geo} position={[0.62, fy, 0]} castShadow>
          <meshStandardMaterial map={tex} side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      </group>
    </group>
  );
};

// ---- S1 Berlin 1936: the marathon runner breaks the tape ---------------------------------------
export const runnerZ = (t: number) => {
  const u = t - 5.4;
  if (u <= 7.14) return -10 + 1.4 * u;
  const d = Math.min(5, u - 7.14);
  return 1.4 * d - 0.14 * d * d;
};
const S1: React.FC<{ t: number }> = ({ t }) => {
  const track = useMemo(() => canvasTex(256, 1024, (c) => {
    c.fillStyle = "#6E3A26"; c.fillRect(0, 0, 256, 1024);
    let s2 = 9173; const r2 = () => ((s2 = (s2 * 16807) % 2147483647) / 2147483647);
    for (let i = 0; i < 4000; i++) { c.fillStyle = `rgba(0,0,0,${r2() * 0.18})`; c.fillRect(r2() * 256, r2() * 1024, 2, 2); }
    c.fillStyle = "#EADBC4"; for (const x of [6, 88, 168, 250]) c.fillRect(x - 3, 0, 6, 1024);
  }), []);
  const z = runnerZ(t);
  const running = t < 12.54 + 3;
  const bob = running ? 0.035 * Math.abs(Math.sin(t * 9)) : 0;
  const broken = clamp01((t - 12.54) / 0.6);
  return (
    <group>
      <Lights at={[0, 1, z]} />
      <Floor r={18} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.005, -1]} receiveShadow>
        <planeGeometry args={[2.6, 30]} />
        <meshStandardMaterial map={track} roughness={0.9} />
      </mesh>
      <Figure tint={BRONZE.polished} size={1.7} pos={[0, bob * 0.3, z]} rot={[running ? 0.06 : 0.02, 0, 0]} rough={0.26} clip={running ? "Run" : "Idle"} ct={t} />
      {[-1.4, 1.4].map((x) => (
        <mesh key={x} position={[x, 0.65, 0]} castShadow>
          <cylinderGeometry args={[0.04, 0.05, 1.3, 16]} />
          <Metal color={BRONZE.rubbed} rough={0.25} />
        </mesh>
      ))}
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (0.7 + broken * 0.1), 1.15 - broken * 0.35 * 0.5, broken * 0.25]} rotation={[0, s * broken * 0.6, s * broken * -0.9]}>
          <boxGeometry args={[1.4, 0.04, 0.005]} />
          <meshStandardMaterial color="#F1E7D6" roughness={0.6} />
        </mesh>
      ))}
      <group position={[1.9, 0, -5]} rotation={[0, Math.PI / 2, 0]}>
        <AssetModel src={M("athletics-hurdle-164f6f")} size={1.0} ground tint={BRONZE.raw} metalness={1} roughness={0.4} castShadow />
      </group>
      <group position={[-1.9, 0, 1.5]} rotation={[0, Math.PI / 2, 0]}>
        <AssetModel src={M("athletics-hurdle-164f6f")} size={1.0} ground tint={BRONZE.raw} metalness={1} roughness={0.4} castShadow />
      </group>
    </group>
  );
};

// ---- S2 colony: globe turns verdigris, an oak sapling grows ------------------------------------
const S2: React.FC<{ t: number }> = ({ t }) => {
  const grow = easeOutBack(lin(25.6, 28.8, t));
  const green = t >= 20.0;
  return (
    <group>
      <Lights at={[0.3, 1.0, 0.3]} />
      <Floor />
      <Stone args={[0.9, 0.8, 0.9]} pos={[0, 0.4, 0]} />
      <group position={[0, 0.8, 0]} rotation={[0, t * 0.45, 0.18]}>
        <AssetModel src={M("classroom-globe-16a96e")} size={1.3} ground tint={green ? BRONZE.verdigris : BRONZE.polished} metalness={1} roughness={green ? 0.55 : 0.25} castShadow />
      </group>
      <group position={[0.75, 0, 0.75]}>
        <mesh position={[0, 0.16, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.2, 0.15, 0.32, 32]} />
          <Metal color={BRONZE.polished} rough={0.25} />
        </mesh>
        <group position={[0, 0.31, 0]} scale={Math.max(0.001, grow)}>
          <AssetModel src={M("broadleaf-oak-997c22")} size={0.9} ground tint="#6E9A4A" roughness={0.7} castShadow />
        </group>
      </group>
    </group>
  );
};

// ---- S3 newspaper plate: the flag is scratched out, the press is shut --------------------------
const S3: React.FC<{ t: number }> = ({ t }) => {
  const tex = useMemo(() => canvasTex(1024, 720, (c) => {
    c.fillStyle = "#D4A672"; c.fillRect(0, 0, 1024, 720);
    c.fillStyle = "#3A2416";
    c.font = "bold 84px Georgia, serif"; c.textAlign = "center"; c.fillText("HARIAN · 1936", 512, 100);
    c.fillRect(40, 124, 944, 8);
    for (let col = 0; col < 2; col++) for (let r = 0; r < 20; r++) c.fillRect(40 + col * 160, 160 + r * 26, 130 - (r % 4 === 3 ? 50 : 0), 10);
    c.fillStyle = "#2A1A10"; c.fillRect(380, 160, 600, 500);
    c.fillStyle = "#8A6040";
    c.beginPath(); c.arc(680, 290, 46, 0, Math.PI * 2); c.fill();
    c.fillRect(620, 340, 120, 230);
    c.fillRect(580, 350, 40, 160); c.fillRect(740, 350, 40, 160);
  }), []);
  const shrink = 1 - ss(32.6, 33.8, t);
  const scratch = ss(33.0, 34.3, t);
  const dark = ss(34.6, 35.6, t);
  return (
    <group>
      <Lights at={[0, 1.1, 0]} keyK={1 - 0.35 * dark} />
      <Floor />
      <Stone args={[1.5, 0.85, 1.0]} pos={[0, 0.425, 0]} />
      <group position={[0, 1.13, 0.05]} rotation={[-0.62, 0, 0]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[1.36, 0.96, 0.04]} />
          <Metal color={BRONZE.raw} rough={0.4} />
        </mesh>
        <mesh position={[0, 0, 0.021]}>
          <planeGeometry args={[1.3, 0.9]} />
          <meshPhysicalMaterial map={tex} bumpMap={tex} bumpScale={1.5} metalness={1} roughness={0.32} color={lerpHex("#FFFFFF", "#6A5A4E", dark)} />
        </mesh>
        <mesh position={[0.207, 0.05, 0.026]} scale={Math.max(0.001, shrink)}>
          <circleGeometry args={[0.045, 32]} />
          <meshStandardMaterial color="#C42C30" emissive="#5A0E10" emissiveIntensity={0.6} roughness={0.35} />
        </mesh>
        {[0, 1, 2, 3].map((i) => (
          <mesh key={i} position={[0.207 + (i - 1.5) * 0.02, 0.05, 0.027]} rotation={[0, 0, 0.5 + i * 0.25]} scale={[Math.max(0.001, scratch), 1, 1]}>
            <planeGeometry args={[0.16, 0.008]} />
            <meshStandardMaterial color="#FFE0B0" emissive="#FFC880" emissiveIntensity={1.4} />
          </mesh>
        ))}
      </group>
      <group position={[1.55, 0, -0.2]} rotation={[0, -0.4, 0]}>
        <AssetModel src={M("newspaper-box-3f2c0e")} size={1.25} ground tint="#3A302A" metalness={1} roughness={0.5} castShadow />
      </group>
    </group>
  );
};

// ---- S4 four gold medals, the freight lift, the telegram that never came ----------------------
const DROPS = [38.0, 41.16, 41.5, 41.85];
const S4: React.FC<{ t: number }> = ({ t }) => {
  const fall = lin(46.3, 48.9, t);
  return (
    <group>
      <Lights at={[0.8, 1.3, 0]} />
      <Floor r={12} />
      {[-1.35, 1.35].map((x) => (
        <mesh key={x} position={[x * 0.7, 0.925, 0]} castShadow>
          <cylinderGeometry args={[0.035, 0.05, 1.85, 16]} />
          <Metal color={BRONZE.rubbed} rough={0.25} />
        </mesh>
      ))}
      <mesh position={[0, 1.85, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.04, 0.04, 2.0, 24]} />
        <Metal color={BRONZE.polished} rough={0.22} />
      </mesh>
      {DROPS.map((d, i) => {
        // all four hang from the start (dark), each turns gold with a swing kick at its drop time
        const k = clamp01((t - d) / 0.5);
        const sw = t < d ? 0 : Math.exp(-(t - d) * 1.6) * Math.sin((t - d) * 7) * 0.18;
        return <Medal key={i} color={lerpHex("#3A302A", GOLD, k)} pos={[-0.6 + i * 0.4, 1.83, 0]} r={0.15} swing={sw} rough={0.25 + 0.3 * (1 - k)} />;
      })}
      <group position={[2.2, 0, -0.2]}>
        <AssetModel src={M("brass-lift-door-bay-df3182")} size={2.4} ground tint="#3A302A" metalness={1} roughness={0.45} castShadow receiveShadow />
        <pointLight position={[0, 1.2, 0.7]} color="#FFB060" intensity={2.2} distance={4} decay={2} />
      </group>
      {t >= 46.3 ? (
        <mesh position={[1.7 + Math.sin(fall * 9) * 0.25, mix(2.6, 0.02, fall), 0.9]} rotation={[mix(0.4, -Math.PI / 2, fall) + Math.sin(fall * 13) * 0.4 * (1 - fall), fall * 2.2, 0]} castShadow>
          <planeGeometry args={[0.36, 0.24]} />
          <meshStandardMaterial color="#EFE4CC" side={THREE.DoubleSide} roughness={0.8} />
        </mesh>
      ) : null}
    </group>
  );
};

// ---- S5 1968 podium, the silver figure's badge, then the empty chair --------------------------
const S5: React.FC<{ t: number }> = ({ t }) => {
  const badge = ss(55.6, 56.4, t);
  const chair = ss(59.3, 61.0, t);
  return (
    <group>
      <Lights at={[0, 1.2, 0]} />
      <Floor r={12} />
      <Stone args={[0.8, 0.55, 0.8]} pos={[0, 0.275, 0]} />
      <Stone args={[0.8, 0.38, 0.8]} pos={[-0.85, 0.19, 0]} />
      <Stone args={[0.8, 0.25, 0.8]} pos={[0.85, 0.125, 0]} />
      <Figure tint={GOLD} pos={[0, 0.55, 0]} ct={t} />
      <Figure tint={SILVER} pos={[-0.85, 0.38, 0]} rot={[0, 0.35, 0]} rough={0.35} env={0.8} ct={t + 0.7} />
      <Figure tint={BRZ} pos={[0.85, 0.25, 0]} ct={t + 1.3} />
      <group position={[-0.85 + 0.07, 0.38 + 1.5 * 0.68, 0.2]}>
        <mesh scale={0.4 + 0.6 * badge}>
          <circleGeometry args={[0.06, 32]} />
          <meshStandardMaterial color="#FFF4DC" emissive="#FFE2A8" emissiveIntensity={2.2 * badge} transparent opacity={badge} />
        </mesh>
      </group>
      <group position={[1.9, 0, 0]}>
        <AssetModel src={M("dining-chair-530532")} size={0.95} ground tint={BRONZE.raw} metalness={1} roughness={0.35} castShadow receiveShadow />
        <Aimed spot pos={[0, 4.2, 0.6]} at={[0, 0.3, 0]} color="#FFE6C0" intensity={6 * chair} angle={0.32} shadow />
      </group>
    </group>
  );
};

// ---- S6 late recognition: a bronze timeline rail with star, torch, gavel -----------------------
const plateTex = (s: string) => canvasTex(256, 96, (c) => {
  c.fillStyle = "#C8925C"; c.fillRect(0, 0, 256, 96);
  c.fillStyle = "#2A1A10"; c.font = "bold 64px Georgia, serif"; c.textAlign = "center"; c.textBaseline = "middle"; c.fillText(s, 128, 52);
});
const S6: React.FC<{ t: number }> = ({ t }) => {
  const star = useMemo(() => {
    const sh = new THREE.Shape();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 ? 0.15 : 0.34, a = Math.PI / 2 + (i * Math.PI) / 5;
      if (i === 0) sh.moveTo(Math.cos(a) * r, Math.sin(a) * r); else sh.lineTo(Math.cos(a) * r, Math.sin(a) * r);
    }
    sh.closePath();
    const g = new THREE.ExtrudeGeometry(sh, { depth: 0.05, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.015, bevelSegments: 3 });
    g.center();
    return g;
  }, []);
  const plates = useMemo(() => ["1976", "1988", "2012"].map(plateTex), []);
  const flame = ss(71.1, 71.5, t);
  const fl = 1 + 0.12 * Math.sin(t * 19) + 0.08 * Math.sin(t * 31);
  const hit = clamp01((t - 75.6) / 0.35);
  const gavelRot = t < 75.6 ? -0.5 : -0.5 + 0.5 * Math.sin(Math.min(1, hit) * Math.PI / 2) - 0.12 * Math.exp(-(t - 75.95) * 6) * (t > 75.95 ? 1 : 0);
  return (
    <group>
      <Lights at={[0.4, 0.9, 0]} />
      <Floor r={12} />
      <mesh position={[0.25, 0.4, 0.55]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.025, 6.5, 16]} />
        <Metal color={BRONZE.polished} rough={0.22} />
      </mesh>
      {[-2, 0.4, 2.8].map((x, i) => (
        <group key={x} position={[x, 0, 0.55]}>
          <mesh position={[0, 0.2, 0]} castShadow>
            <cylinderGeometry args={[0.02, 0.03, 0.4, 12]} />
            <Metal color={BRONZE.raw} rough={0.4} />
          </mesh>
          <mesh position={[0, 0.48, 0.02]} rotation={[-0.3, 0, 0]}>
            <planeGeometry args={[0.42, 0.16]} />
            <meshPhysicalMaterial map={plates[i]} metalness={1} roughness={0.3} />
          </mesh>
        </group>
      ))}
      <Stone args={[0.5, 0.75, 0.5]} pos={[-2, 0.375, 0]} />
      <mesh position={[-2, 1.15, 0]} rotation={[0, Math.sin(t * 0.8) * 0.5, 0]} castShadow>
        <primitive object={star} attach="geometry" />
        <Metal color={GOLD} rough={0.2} emissive="#3A2408" ei={0.4} />
      </mesh>
      <Stone args={[0.5, 0.5, 0.5]} pos={[0.4, 0.25, 0]} />
      <group position={[0.4, 0.5, 0]}>
        <AssetModel src={M("pitch-torch-79d752")} size={1.0} ground tint={BRONZE.polished} metalness={1} roughness={0.25} castShadow />
        {flame > 0.01 ? (
          <group position={[0, 1.02, 0]} scale={[flame, flame * fl, flame]}>
            <mesh position={[0, 0.16, 0]}>
              <coneGeometry args={[0.11, 0.4, 24]} />
              <meshBasicMaterial color="#FF8A2A" transparent opacity={0.75} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <mesh position={[0, 0.11, 0]}>
              <coneGeometry args={[0.06, 0.24, 24]} />
              <meshBasicMaterial color="#FFE29A" transparent opacity={0.9} blending={THREE.AdditiveBlending} depthWrite={false} />
            </mesh>
            <pointLight position={[0, 0.2, 0]} color="#FFA040" intensity={2.5 * flame} distance={3} decay={2} />
          </group>
        ) : null}
      </group>
      <Stone args={[0.6, 0.5, 0.6]} pos={[2.8, 0.25, 0]} />
      <mesh position={[2.8, 0.54, 0]} castShadow>
        <cylinderGeometry args={[0.16, 0.18, 0.08, 40]} />
        <Metal color={BRONZE.brown} rough={0.35} />
      </mesh>
      <group position={[3.1, 0.6, 0]} rotation={[0, 0, gavelRot]}>
        <mesh position={[-0.2, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
          <cylinderGeometry args={[0.018, 0.022, 0.42, 16]} />
          <Metal color={BRONZE.polished} rough={0.25} />
        </mesh>
        <mesh position={[-0.42, 0.0, 0]} castShadow>
          <cylinderGeometry args={[0.065, 0.065, 0.24, 32]} />
          <Metal color={BRONZE.rubbed} rough={0.2} />
        </mesh>
      </group>
    </group>
  );
};

// ---- S7 medals polish bright on the AUDIRA plinth --------------------------------------------
const S7: React.FC<{ t: number }> = ({ t }) => {
  const k = ss(82.5, 84.0, t);
  return (
    <group>
      <Lights at={[0, 1.0, 0]} />
      <Floor />
      <Plinth3D patina={1 - k} />
      {[-0.32, 0.32].map((x) => (
        <mesh key={x} position={[x, TOP_Y + 0.32, -0.1]} castShadow>
          <cylinderGeometry args={[0.014, 0.018, 0.64, 12]} />
          <Metal color={BRONZE.rubbed} rough={0.25} />
        </mesh>
      ))}
      <mesh position={[0, TOP_Y + 0.64, -0.1]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.016, 0.016, 0.7, 12]} />
        <Metal color={BRONZE.polished} rough={0.25} />
      </mesh>
      {[GOLD, SILVER, BRZ].map((c, i) => (
        <group key={i} scale={0.5}>
          <Medal color={lerpHex(BRONZE.verdigris, c, k)} rough={mix(0.6, 0.2, k)} pos={[(-0.4 + i * 0.4), (TOP_Y + 0.63) * 2, -0.2]} r={0.16} />
        </group>
      ))}
    </group>
  );
};

const SCENES = [S0, S1, S2, S3, S4, S5, S6, S7];
export const World: React.FC<{ t: number }> = ({ t }) => {
  const i = sceneAt(t);
  const S = SCENES[i];
  return (
    <group position={[i * 100, 0, 0]}>
      {/* warm haze: the far floor melts into the umber backdrop, the subject stays crisp (depth) */}
      <fog attach="fog" args={["#2C2018", 6.5, 17]} />
      <S t={t} />
    </group>
  );
};
