// EP59 Redmond — TIMEFORGE "bronze time museum" sets. Every set stands on a dark granite plinth with a gold edge;
// the subject is always a real GLB (outfield-player rig cast in bronze, track tile, hoarding, bleacher, stretcher, torch).
// All sets stay mounted (hidden outside their window) so GLB and troika-text holds resolve on frame 0, never mid-render.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { SceneText } from "../../core/polish/Drei.tsx";
import { clamp01, keys, lerp, pop, ramp, rnd, type V3 } from "./timeline.ts";

export const C = {
  bg: "#0E1626",
  bronze: "#8C5A2B",
  track: "#A8432F",
  gold: "#FFD36A",
  granite: "#161C28",
  ivory: "#F3EDE2",
  red: "#E0453A",
  led: "#0A0D14",
};
const GY = 0.06; // top of the track tile
const PLAYER = "outfield-player-2b742a";
const HALF_PI = Math.PI / 2;

// ───────────────────────────── bronze
let bronzeMat: THREE.MeshPhysicalMaterial | null = null;
/** Shared cast-bronze material: #8C5A2B, metal 0.9, rough 0.36, clearcoat, blotchy patina bump (seeded canvas). */
export const bronze = () => {
  if (bronzeMat) return bronzeMat;
  const N = 256;
  const cv = document.createElement("canvas");
  cv.width = cv.height = N;
  const g = cv.getContext("2d")!;
  g.fillStyle = "#808080";
  g.fillRect(0, 0, N, N);
  for (let i = 0; i < 420; i++) {
    const v = Math.round(80 + rnd(i * 5.9 + 3) * 95);
    g.fillStyle = `rgba(${v},${v},${v},0.2)`;
    g.beginPath();
    g.arc(rnd(i * 3.1) * N, rnd(i * 7.7 + 1) * N, 4 + rnd(i * 1.3 + 2) * 26, 0, Math.PI * 2);
    g.fill();
  }
  const img = g.getImageData(0, 0, N, N);
  for (let p = 0; p < N * N; p++) {
    const d = (rnd(p * 0.913) - 0.5) * 40;
    img.data[p * 4] += d;
    img.data[p * 4 + 1] += d;
    img.data[p * 4 + 2] += d;
  }
  g.putImageData(img, 0, 0);
  const tex = new THREE.CanvasTexture(cv);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 4);
  bronzeMat = new THREE.MeshPhysicalMaterial({
    color: C.bronze,
    metalness: 0.9,
    roughness: 0.36,
    clearcoat: 0.45,
    clearcoatRoughness: 0.3,
    bumpMap: tex,
    bumpScale: 1.1,
  });
  return bronzeMat;
};

type Rig = { scene: THREE.Group; clips: THREE.AnimationClip[] };
const cache = new Map<string, Promise<Rig>>();
const loadRig = (url: string) => {
  let p = cache.get(url);
  if (!p) {
    p = new Promise<Rig>((res, rej) => new GLTFLoader().load(url, (g) => res({ scene: g.scene, clips: g.animations }), undefined, rej));
    p.catch(() => cache.delete(url));
    cache.set(url, p);
  }
  return p;
};

/**
 * The outfield-player rig cast in bronze. `time` is the clip time in seconds (driven by the film clock).
 * `arm` restores the bind (T-pose) rotation of one arm chain after the clip, so two figures standing
 * ~0.55 apart read as one arm over the partner's shoulders.
 */
export const BronzeFigure: React.FC<{ clip?: string; time: number; size?: number; arm?: "L" | "R" }> = ({ clip = "Idle", time, size = 1.75, arm }) => {
  const url = staticFile(`models/polyfork/character-anim/${PLAYER}.glb`);
  const [data, setData] = useState<Rig | null>(null);
  const hold = useRef<number | null>(null);
  const advance = useThree((s) => s.advance);
  const release = () => {
    if (hold.current === null) return;
    const h = hold.current;
    hold.current = null;
    continueRender(h);
  };
  useLayoutEffect(() => {
    let alive = true;
    hold.current = delayRender("Loading bronze figure", { timeoutInMilliseconds: 60000 });
    loadRig(url).then(
      (d) => alive && setData(d),
      () => alive && release(),
    );
    return () => {
      alive = false;
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [url]);

  const rig = useMemo(() => {
    if (!data) return null;
    const c = SkeletonUtils.clone(data.scene) as THREE.Group;
    const mat = bronze();
    c.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.material = mat;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
    });
    const side = arm === "L" ? "Left" : "Right";
    const armBones: { bone: THREE.Object3D; q: THREE.Quaternion }[] = [];
    if (arm)
      c.traverse((o) => {
        if ((o as THREE.Bone).isBone && o.name.includes(side) && /(Shoulder|Arm|ForeArm|Hand)$/.test(o.name)) armBones.push({ bone: o, q: o.quaternion.clone() });
      });
    const mixer = new THREE.AnimationMixer(c);
    const actions = new Map(data.clips.map((a) => [a.name, mixer.clipAction(a)] as const));
    const box = new THREE.Box3().setFromObject(c);
    const dim = box.getSize(new THREE.Vector3());
    const k = size / Math.max(dim.y, 1e-6);
    const ctr = box.getCenter(new THREE.Vector3());
    c.scale.setScalar(k);
    c.position.set(-ctr.x * k, -box.min.y * k, -ctr.z * k);
    const root = new THREE.Group();
    root.add(c);
    return { root, mixer, actions, armBones };
  }, [data, size, arm]);

  const apply = () => {
    if (!rig) return;
    const want = rig.actions.has(clip) ? clip : "Idle";
    rig.actions.forEach((a, n) => {
      if (n === want) {
        if (!a.isRunning()) a.play();
      } else if (a.isRunning()) a.stop();
    });
    rig.mixer.setTime(Math.max(0, time));
    rig.armBones.forEach(({ bone, q }) => bone.quaternion.copy(q));
  };
  useFrame(apply);
  useLayoutEffect(() => {
    if (!rig) return;
    apply();
    advance(performance.now()); // det-ok: redraw only; the pose comes from the Remotion frame
    requestAnimationFrame(release);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig]);

  return rig ? <primitive object={rig.root} /> : null;
};

/** A bronze figure on the ground at `pos`, facing `yaw`; `fall` 0→1 topples it forward about the feet. */
export const Figure: React.FC<{
  clip?: string;
  time: number;
  pos: V3;
  yaw?: number;
  fall?: number;
  sway?: number;
  bob?: number;
  arm?: "L" | "R";
  size?: number;
  children?: React.ReactNode;
}> = ({ clip, time, pos, yaw = 0, fall = 0, sway = 0, bob = 0, arm, size = 1.75, children }) => (
  <group position={pos} rotation={[0, yaw, 0]}>
    <group position={[0, bob - fall * 0.05, 0]} rotation={[fall * 1.36, 0, sway]}>
      <BronzeFigure clip={clip} time={time} arm={arm} size={size} />
      {children}
    </group>
  </group>
);

// ───────────────────────────── museum furniture
const goldMat = { color: "#C9A24A", metalness: 1, roughness: 0.28 } as const;

/** Dark chamfered granite plinth with a gold edge band; top face at y = 0. Optional red track tile on top. */
export const Base: React.FC<{ w?: number; track?: boolean; lanes?: boolean }> = ({ w = 4.6, track = true, lanes = true }) => (
  <group>
    <mesh position={[0, -0.17, 0]} castShadow receiveShadow>
      <RoundedBoxGeo args={[w, 0.34, w]} radius={0.06} />
      <meshStandardMaterial color={C.granite} roughness={0.5} metalness={0.25} />
    </mesh>
    <mesh position={[0, -0.05, 0]}>
      <boxGeometry args={[w + 0.03, 0.03, w + 0.03]} />
      <meshStandardMaterial {...goldMat} />
    </mesh>
    {track && (
      <>
        <AssetModel assetType="prop" id="a-running-track-tile-daf991" size={4} ground tint={C.track} roughness={0.85} metalness={0} position={[0, 0, 0]} />
        {lanes &&
          [-1.5, -0.5, 0.5, 1.5].map((z) => (
            <mesh key={z} position={[0, GY + 0.004, z]} rotation={[-HALF_PI, 0, 0]} receiveShadow>
              <planeGeometry args={[3.96, 0.045]} />
              <meshStandardMaterial color={C.ivory} roughness={0.7} />
            </mesh>
          ))}
      </>
    )}
  </group>
);

/** Museum floor + a faint warm pool under the plinth. */
export const Floor: React.FC = () => (
  <group>
    <mesh rotation={[-HALF_PI, 0, 0]} position={[0, -0.34, 0]} receiveShadow>
      <circleGeometry args={[40, 64]} />
      <meshStandardMaterial color="#0B111D" roughness={0.92} metalness={0.05} />
    </mesh>
  </group>
);

/** Scrolling lane dashes + gold speed streaks: the track moves, the bronze runner stays centred. */
const Speed: React.FC<{ t: number; v: number; streaks?: boolean }> = ({ t, v, streaks = true }) => (
  <group>
    {Array.from({ length: 24 }, (_, i) => {
      const lane = i % 2 ? 0.5 : -0.5;
      const x = ((((Math.floor(i / 2) * 0.66 - t * v) % 7.92) + 7.92) % 7.92) - 3.96;
      const vis = Math.abs(x) < 1.9;
      return (
        <mesh key={i} position={[x, GY + 0.006, lane]} rotation={[-HALF_PI, 0, 0]} visible={vis}>
          <planeGeometry args={[0.3, 0.05]} />
          <meshStandardMaterial color={C.ivory} roughness={0.6} />
        </mesh>
      );
    })}
    {streaks &&
      Array.from({ length: 7 }, (_, i) => {
        const x = ((((rnd(i + 3) * 9 - t * v * 1.6) % 9) + 9) % 9) - 4.5;
        const a = clamp01(1 - Math.abs(x) / 3.2);
        return (
          <mesh key={i} position={[x, 0.35 + rnd(i * 2.3) * 1.35, -0.55 - rnd(i * 4.1) * 0.5]} visible={a > 0.02}>
            <boxGeometry args={[0.9 + rnd(i) * 0.6, 0.012, 0.012]} />
            <meshStandardMaterial color={C.gold} emissive={C.gold} emissiveIntensity={1.6 * a} transparent opacity={0.85 * a} />
          </mesh>
        );
      })}
  </group>
);

/** LED face mounted on an advertising-hoarding GLB. Text is always mounted; `show` scales it in. */
const LedBoard: React.FC<{ size: number; pos: V3; children?: React.ReactNode; glow?: string }> = ({ size, pos, children, glow = "#1A2233" }) => {
  const h = size * 0.83;
  return (
    <group position={pos}>
      <AssetModel assetType="prop" id="advertising-hoarding-run-efe4bc" size={size} ground tint="#3A3F4A" roughness={0.5} metalness={0.4} />
      <group position={[0, h * 0.55, size * 0.25 + 0.03]}>
        <mesh>
          <planeGeometry args={[size * 0.9, h * 0.62]} />
          <meshStandardMaterial color={C.led} emissive={glow} emissiveIntensity={0.6} roughness={0.35} />
        </mesh>
        <group position={[0, 0, 0.01]}>{children}</group>
      </group>
    </group>
  );
};

const Txt: React.FC<{ s: string; size: number; color: string; y?: number; x?: number; show?: number; font?: "display" | "sans" | "serif" | "pixel" }> = ({
  s,
  size,
  color,
  y = 0,
  x = 0,
  show = 1,
  font = "display",
}) => (
  <group position={[x, y, 0]} scale={Math.max(0.0001, show)}>
    <SceneText font={font} fontSize={size} color={color} anchorX="center" anchorY="middle" letterSpacing={0.02}>
      {s}
    </SceneText>
  </group>
);

// ───────────────────────────── sets
const YAW_X = HALF_PI; // facing +x (profile to the camera)

/** S1 hook 0–8.43: the runner falls on the red track; the father runs in from the right. */
export const Hook: React.FC<{ t: number }> = ({ t }) => {
  const fall = ramp(t, 0.35, 1.05);
  const j = ramp(t, 3.4, 7.3);
  const jx = lerp(3.6, 1.2, j);
  const jz = lerp(-1.3, -0.6, j);
  return (
    <group>
      <Base w={4.6} />
      <Speed t={Math.min(t, 0.6)} v={6} streaks={t < 0.5} />
      <Figure clip="Run" time={Math.min(t, 0.3) * 1.1} pos={[-0.95, GY, 0.05]} yaw={YAW_X} fall={fall} />
      <group visible={t > 3.3}>
        <Figure clip={t < 6.7 ? "Run" : "Walk"} time={(t - 3.4) * 1.05} pos={[jx, GY, jz]} yaw={-HALF_PI + 0.35 * j} size={1.8} />
      </group>
    </group>
  );
};

/** S2 scoreboard 8.43–18.43: hoarding GLB as the LED board, lamps switch on one by one. */
export const Board: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base w={4.6} />
    <LedBoard size={2.8} pos={[0, GY, -0.4]}>
      <Txt s="BARCELONA" size={0.16} color={C.gold} y={0.42} font="sans" show={pop(t, 9.0)} />
      <Txt s="3 · 8 · 1992" size={0.42} color={C.ivory} y={0.08} show={pop(t, 10.2)} />
      <Txt s="400 M PUTRA · SEMIFINAL" size={0.14} color={C.gold} y={-0.3} font="sans" show={pop(t, 13.2)} />
    </LedBoard>
    {Array.from({ length: 8 }, (_, i) => {
      const on = ramp(t, 9.0 + i * 0.22, 9.15 + i * 0.22);
      return (
        <mesh key={i} position={[-1.12 + i * 0.32, GY + 2.45, -0.15]}>
          <sphereGeometry args={[0.065, 16, 12]} />
          <meshStandardMaterial color="#3a3220" emissive={C.gold} emissiveIntensity={2.4 * on} />
        </mesh>
      );
    })}
    {[-1.85, 1.85].map((x) => (
      <AssetModel key={x} assetType="prop" id="athletics-hurdle-164f6f" size={0.95} ground tint={C.ivory} roughness={0.5} position={[x, GY, 0.9]} rotation={[0, 0, 0]} />
    ))}
    <Figure clip="Idle" time={t - 8.43} pos={[1.3, GY, 1.15]} yaw={-0.3} size={1.25} />
  </group>
);

/** S3 clinic 18.43–27.81: Derek, 8 surgical bands pop around him, the Seoul LED clock; he walks away at 26. */
export const Clinic: React.FC<{ t: number }> = ({ t }) => {
  const away = ramp(t, 25.9, 26.6);
  const walk = Math.max(0, t - 26.1);
  const clock = ramp(t, 23.3, 24.0);
  const ticks = 30;
  const left = Math.round(lerp(ticks, 0, ramp(t, 26.0, 27.7)));
  return (
    <group>
      <Base w={4.6} track={false} />
      <Figure clip={t < 26.1 ? "Idle" : "Walk"} time={t < 26.1 ? t - 18.43 : walk} pos={[0, 0, -walk * 0.5]} yaw={lerp(0.2, Math.PI, away)} />
      {Array.from({ length: 8 }, (_, i) => {
        const a = Math.PI * (0.08 + (0.84 * i) / 7);
        const s = pop(t, 21.93 + i * 0.17, 0.35);
        return (
          <group key={i} position={[Math.cos(a) * 1.25, 0.55 + Math.sin(a) * 1.15, -0.35]} rotation={[0.4, t * 0.6 + i, 0]} scale={Math.max(0.0001, s)}>
            <mesh>
              <torusGeometry args={[0.15, 0.035, 12, 32]} />
              <meshStandardMaterial color={C.ivory} roughness={0.55} />
            </mesh>
            <mesh position={[0.17, 0, 0]}>
              <boxGeometry args={[0.07, 0.05, 0.02]} />
              <meshStandardMaterial color={C.red} emissive={C.red} emissiveIntensity={0.5} />
            </mesh>
          </group>
        );
      })}
      <group position={[0.95, lerp(0.8, 2.35, clock), -0.7]} scale={Math.max(0.0001, clock)}>
        <mesh>
          <RoundedBoxGeo args={[0.95, 0.95, 0.14]} radius={0.05} />
          <meshStandardMaterial color={C.led} roughness={0.4} metalness={0.3} />
        </mesh>
        {Array.from({ length: ticks }, (_, i) => {
          const a = HALF_PI - (i / ticks) * Math.PI * 2;
          const lit = i < left;
          return (
            <mesh key={i} position={[Math.cos(a) * 0.36, Math.sin(a) * 0.36, 0.08]} rotation={[0, 0, a]}>
              <boxGeometry args={[0.07, 0.022, 0.01]} />
              <meshStandardMaterial color="#300" emissive={C.red} emissiveIntensity={lit ? 2.2 : 0.05} />
            </mesh>
          );
        })}
      </group>
    </group>
  );
};

/** S4 sprint 27.81–37.82: bronze runner sprinting in place, the track scrolls, LED shows 45,03 at 33. */
export const Sprint: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base w={4.6} lanes={false} />
    <Speed t={t} v={7} />
    <Figure clip="Run" time={(t - 27.81) * 1.15} pos={[0, GY, 0]} yaw={YAW_X} />
    <LedBoard size={2.0} pos={[0.85, GY, -1.55]}>
      <Txt s="BABAK 1" size={0.13} color={C.gold} y={0.22} font="sans" show={pop(t, 28.2)} />
      <Txt s="45,03" size={0.34} color={C.ivory} y={-0.06} show={pop(t, 33.0)} />
    </LedBoard>
  </group>
);

/** S5 injury 37.82–50.04: run, the hamstring tears (41.1), fall (42.65), stretcher in (44) and refused (46.4), limp alone. */
export const Injury: React.FC<{ t: number }> = ({ t }) => {
  const fall = ramp(t, 42.65, 43.35) * (1 - ramp(t, 47.3, 48.4));
  const runT = Math.min(t, 42.65) - 37.82;
  const limping = t >= 48.3;
  const lt = Math.max(0, t - 48.3);
  const tear = ramp(t, 41.1, 41.5) * (1 - ramp(t, 47.0, 48.0));
  const pulse = 0.6 + 0.4 * Math.sin(t * 9);
  const sx = keys(t, [
    [44.0, 4.6],
    [45.2, 0.35],
    [46.4, 0.35],
    [47.6, 4.8],
  ])[0];
  const slow = t < 41.1 ? 7 : lerp(7, 0, ramp(t, 41.1, 42.7));
  const scroll = t < 41.1 ? t : 41.1 + (t - 41.1) * 0.5;
  return (
    <group>
      <Base w={4.6} lanes={false} />
      <Speed t={scroll} v={slow} streaks={t < 41.2} />
      <Figure
        clip={limping ? "Walk" : t < 42.65 ? "Run" : "Run"}
        time={limping ? lt * 0.55 : runT * 1.1}
        pos={[-0.55 + lt * 0.22, GY, 0]}
        yaw={YAW_X}
        fall={fall}
        sway={limping ? Math.sin(lt * 3.4) * 0.08 : 0}
        bob={limping ? -Math.abs(Math.sin(lt * 3.4)) * 0.05 : 0}
      >
        <mesh position={[0.1, 0.62, -0.09]} visible={tear > 0.01}>
          <sphereGeometry args={[0.1, 16, 12]} />
          <meshStandardMaterial color="#400" emissive={C.red} emissiveIntensity={3 * tear * pulse} transparent opacity={0.85 * tear} />
        </mesh>
        <pointLight position={[0.1, 0.62, -0.2]} color={C.red} intensity={6 * tear * pulse} distance={2.2} decay={1.6} />
      </Figure>
      <group visible={t > 43.8 && t < 47.7}>
        <AssetModel assetType="prop" id="touchline-stretcher-f08e97" size={1.9} ground tint="#D9D3C7" roughness={0.55} position={[sx, GY, -0.95]} />
      </group>
    </group>
  );
};

/** S6 father 50.04–62.03: Jim comes down the bleachers, crosses the track and puts his arm round Derek (57.1). */
export const Father: React.FC<{ t: number }> = ({ t }) => {
  const [jx, jy, jz] = keys(t, [
    [50.6, 1.0, 3.05, -2.75],
    [54.0, 1.0, 0.0, -1.45],
    [55.4, 0.9, GY, -0.9],
    [57.1, 0.28, GY, 0],
  ]);
  const hug = t >= 57.1;
  const walk = Math.max(0, t - 57.1);
  const dz = walk * 0.12;
  const dYaw = lerp(0.55, 0, ramp(t, 56.4, 57.1));
  return (
    <group>
      <Base w={5.2} />
      <AssetModel assetType="prop" id="bleacher-stand-run-1627c2" size={4.6} ground tint="#4A4F5A" roughness={0.6} metalness={0.3} position={[0.4, -0.34, -3.0]} rotation={[0, HALF_PI, 0]} />
      <Figure
        clip={hug ? "Walk" : "Walk"}
        time={hug ? walk * 0.45 : (t - 50.04) * 0.45}
        pos={[-0.28, GY, dz]}
        yaw={hug ? 0 : dYaw}
        arm={hug ? "L" : undefined}
        sway={hug ? 0 : Math.sin(t * 3.2) * 0.07}
      />
      <Figure
        clip={hug ? "Walk" : t < 55.4 ? "Run" : "Walk"}
        time={hug ? walk * 0.45 : (t - 50.6) * 1.0}
        pos={hug ? [0.28, GY, dz] : [jx, jy, jz]}
        yaw={hug ? 0 : t < 55.4 ? 0 : -0.9}
        arm={hug ? "R" : undefined}
        size={1.8}
      />
    </group>
  );
};

/** S7 finish 62.03–76.90: arm in arm across the line, flashes from the stands, the result board reads DNF. */
export const Finish: React.FC<{ t: number }> = ({ t }) => {
  const z = keys(t, [
    [62.03, -1.5],
    [64.7, 0],
    [68.2, 1.25],
  ])[0];
  const walking = t < 68.2;
  const wt = walking ? (t - 62.03) * 0.5 : (68.2 - 62.03) * 0.5;
  return (
    <group>
      <Base w={5.2} lanes={false} />
      <mesh position={[0, GY + 0.005, 0]} rotation={[-HALF_PI, 0, 0]} receiveShadow>
        <planeGeometry args={[3.96, 0.14]} />
        <meshStandardMaterial color={C.ivory} roughness={0.6} />
      </mesh>
      {[-1.5, -0.5, 0.5, 1.5].map((x) => (
        <mesh key={x} position={[x, GY + 0.004, 0]} rotation={[-HALF_PI, 0, HALF_PI]}>
          <planeGeometry args={[3.96, 0.04]} />
          <meshStandardMaterial color={C.ivory} roughness={0.7} />
        </mesh>
      ))}
      <Figure clip={walking ? "Walk" : "Idle"} time={walking ? wt : t - 68.2} pos={[-0.28, GY, z]} arm="L" />
      <Figure clip={walking ? "Walk" : "Idle"} time={walking ? wt : t - 68.2} pos={[0.28, GY, z]} arm="R" size={1.8} />
      <LedBoard size={3.0} pos={[0, -0.34, -2.9]}>
        <Txt s="REDMOND" size={0.36} color={C.ivory} y={0.16} show={pop(t, 70.0)} />
        <Txt s="— DNF —" size={0.3} color={C.red} y={-0.26} show={pop(t, 74.9, 0.3)} />
      </LedBoard>
      {[-2.2, 2.2].map((x, k) => (
        <group key={x}>
          <AssetModel assetType="prop" id="advertising-hoarding-run-efe4bc" size={1.2} ground tint="#3A3F4A" roughness={0.5} metalness={0.4} position={[x, -0.34, -2.2]} />
          {Array.from({ length: 4 }, (_, i) => {
            const f = Math.floor(t * 9 + i * 3 + k * 7);
            const on = t > 65.6 && t < 70 && rnd(f * 1.7 + i) > 0.72;
            return (
              <mesh key={i} position={[x - 0.4 + i * 0.27, 1.25 + rnd(i + k * 4) * 0.4, -2.35]}>
                <sphereGeometry args={[0.04, 10, 8]} />
                <meshStandardMaterial color="#222" emissive="#FFFFFF" emissiveIntensity={on ? 6 : 0} />
              </mesh>
            );
          })}
        </group>
      ))}
    </group>
  );
};

/** S8 torch 76.90–84.15: the Olympic torch GLB, lit at 80.0 (London 2012); Jim's bronze beside it. */
export const Torch: React.FC<{ t: number }> = ({ t }) => {
  const lit = ramp(t, 80.0, 80.6);
  const fl = 1 + 0.12 * Math.sin(t * 23) + 0.08 * Math.sin(t * 37 + 1);
  return (
    <group>
      <Base w={3.6} track={false} />
      <AssetModel assetType="prop" id="pitch-torch-79d752" size={2.0} ground tint="#B9BEC8" roughness={0.3} metalness={0.85} position={[-0.35, 0, 0]} />
      <group position={[-0.35, 2.02, 0]} scale={[lit * fl, lit * fl * (1 + 0.1 * Math.sin(t * 17)), lit * fl]}>
        <mesh position={[0, 0.22, 0]}>
          <coneGeometry args={[0.13, 0.5, 20]} />
          <meshStandardMaterial color="#FF7A1A" emissive="#FF6A10" emissiveIntensity={3.2} transparent opacity={0.9} />
        </mesh>
        <mesh position={[0, 0.15, 0]}>
          <coneGeometry args={[0.07, 0.3, 16]} />
          <meshStandardMaterial color="#FFE08A" emissive="#FFD36A" emissiveIntensity={4} />
        </mesh>
      </group>
      <pointLight position={[-0.35, 2.4, 0.3]} color="#FF9A3A" intensity={14 * lit * fl} distance={6} decay={1.5} />
      {/* station key + rim so 76.9–80.0 (torch still unlit) is not a near-black frame (qa-video BLACK@76.90) */}
      <pointLight position={[0.9, 3.4, 2.6]} color="#F2DEC0" intensity={26} distance={9} decay={1.5} />
      <pointLight position={[-1.6, 2.2, -1.8]} color="#8FB0E0" intensity={10} distance={7} decay={1.5} />
      <Figure clip="Point" time={0.9} pos={[0.55, 0, 0.15]} yaw={-0.35} size={1.8} />
    </group>
  );
};

/** S8b memoriam 84.15–87.93: Jim cast alone on a tall plinth, engraved plaque, two candles. */
export const Memoriam: React.FC<{ t: number }> = ({ t }) => {
  const fl = 1 + 0.15 * Math.sin(t * 19) + 0.1 * Math.sin(t * 31);
  return (
    <group>
      <Base w={3.2} track={false} />
      <mesh position={[0, 0.45, 0]} castShadow receiveShadow>
        <RoundedBoxGeo args={[1.15, 0.9, 1.0]} radius={0.05} />
        <meshStandardMaterial color="#1E2533" roughness={0.45} metalness={0.25} />
      </mesh>
      <mesh position={[0, 0.47, 0.505]}>
        <planeGeometry args={[0.92, 0.42]} />
        <meshStandardMaterial {...goldMat} />
      </mesh>
      <group position={[0, 0.47, 0.51]}>
        <Txt s="JIM REDMOND" size={0.12} color="#2A1C0C" y={0.06} font="serif" />
        <Txt s="AYAH" size={0.07} color="#2A1C0C" y={-0.1} font="sans" />
      </group>
      <Figure clip="Idle" time={0.6} pos={[0, 0.9, 0]} size={1.8} />
      {[-1.0, 1.0].map((x) => (
        <group key={x} position={[x, 0, 0.6]}>
          <mesh position={[0, 0.2, 0]}>
            <cylinderGeometry args={[0.07, 0.07, 0.4, 20]} />
            <meshStandardMaterial color={C.ivory} roughness={0.6} />
          </mesh>
          <mesh position={[0, 0.47, 0]} scale={[1, fl, 1]}>
            <coneGeometry args={[0.035, 0.12, 12]} />
            <meshStandardMaterial color="#FFB24A" emissive="#FFB24A" emissiveIntensity={4} />
          </mesh>
          <pointLight position={[0, 0.6, 0.1]} color="#FFB060" intensity={2.2 * fl} distance={3} decay={1.6} />
        </group>
      ))}
    </group>
  );
};

/** S9 monument 87.93–end: father and son, arm in arm, cast on a pedestal engraved AUDIRA, ringed by the red track. */
export const Monument: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Base w={5.2} track={false} />
    <mesh position={[0, 0.02, 0]} rotation={[-HALF_PI, 0, 0]} receiveShadow>
      <ringGeometry args={[1.75, 2.45, 96]} />
      <meshStandardMaterial color={C.track} roughness={0.85} />
    </mesh>
    {[1.95, 2.2].map((r) => (
      <mesh key={r} position={[0, 0.025, 0]} rotation={[-HALF_PI, 0, 0]}>
        <ringGeometry args={[r - 0.012, r + 0.012, 96]} />
        <meshStandardMaterial color={C.ivory} roughness={0.7} />
      </mesh>
    ))}
    <mesh position={[0, 0.12, 0]} castShadow receiveShadow>
      <RoundedBoxGeo args={[2.3, 0.24, 1.7]} radius={0.04} />
      <meshStandardMaterial color="#1E2533" roughness={0.45} metalness={0.25} />
    </mesh>
    <mesh position={[0, 0.24 + 0.6, 0]} castShadow receiveShadow>
      <RoundedBoxGeo args={[1.8, 1.2, 1.3]} radius={0.05} />
      <meshStandardMaterial color="#1A2130" roughness={0.42} metalness={0.3} />
    </mesh>
    <mesh position={[0, 1.45, 0]}>
      <boxGeometry args={[1.84, 0.03, 1.34]} />
      <meshStandardMaterial {...goldMat} />
    </mesh>
    <group position={[0, 0.9, 0.655]}>
      <Txt s="AUDIRA" size={0.36} color={C.gold} y={0.06} />
      <Txt s="BARCELONA 1992" size={0.075} color={C.ivory} y={-0.24} font="sans" />
    </group>
    <Figure clip="Idle" time={0.4 + (t - 87.93) * 0.2} pos={[-0.28, 1.46, 0]} arm="L" />
    <Figure clip="Idle" time={1.1 + (t - 87.93) * 0.2} pos={[0.28, 1.46, 0]} arm="R" size={1.8} />
  </group>
);
