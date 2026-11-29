// EP18 Cara kerja antibiotik — one NEKAT clay lab world per scene (docs/STORYBOARD.md). t = film seconds (= VO clock).
// Every scene owns its world at the origin. Cameras orbit a target that chains between keyed framings and always
// drifts (azimuth and radius move linearly), so no shot ever parks. Portrait 9:16: subjects stay within ±1.2 in x.
import React, { useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useFrame, useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import * as SkeletonUtils from "three/examples/jsm/utils/SkeletonUtils.js";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { clay } from "../../kits/nekat/kit/clay.ts";
import { Puffs } from "../../kits/nekat/kit/fx.tsx";
import { INK } from "../../kits/nekat/kit/Hud.tsx";
import type { Puff } from "../../kits/nekat/acts.ts";
import { clamp01, lerp, lerp3, pop, ramp, rnd, smooth, span, step12, type SceneId, type V3 } from "./timeline.ts";

type SP = { t: number };

export const COL = {
  bakteri: "#4F8EF7",
  bakteri2: "#3C78E0",
  mutan: "#FF8A2B",
  bahaya: "#E2574C",
  agar: "#F2D98A",
  mint: "#CFE8D6",
  table: "#F4EAD8",
  jamur: "#5FB35A",
  virus: "#9B6FD6",
  gold: "#E8B838",
};

const MODEL = {
  bottle: staticFile("models/bottle-ca0f79.glb"),
  doctor: staticFile("models/doctor-d49de0.glb"),
  sink: staticFile("models/scrub-sink-station-3cefec.glb"),
};

const GLASS = new THREE.MeshStandardMaterial({ color: "#DFF3FF", transparent: true, opacity: 0.32, roughness: 0.08, side: THREE.DoubleSide, depthWrite: false });
const BUBBLE = new THREE.MeshStandardMaterial({ color: "#FFFFFF", transparent: true, opacity: 0.55, roughness: 0.15 });

// ───────────────────────────────── clay parts
const BODY_R = 0.38;
/** Crack segments drawn on the front of the body: [x, y, rotZ, length]. */
const CRACKS: [number, number, number, number][] = [
  [0.3, 0.2, 0.9, 0.2], [0.34, 0.02, -0.8, 0.2], [0.27, -0.16, 0.8, 0.18], [-0.3, 0.2, -0.85, 0.2], [-0.34, 0.0, 0.75, 0.18], [0.02, -0.22, 0.1, 0.22],
];
const BODY_L = 0.72;

/** Clay bacterium: rod body lying along x, face on +z, three flagella at the -x end, optional orange helmet. */
export const Bact: React.FC<{
  t: number; p: V3; s?: number; ry?: number; rz?: number; color?: string; helmet?: number; seed?: number; still?: boolean; squash?: number;
  /** X eyes. */ dead?: boolean;
  /** 0→1: cracks spread over the front of the wall. */ crack?: number;
}> = ({ t, p, s = 1, ry = 0, rz = 0, color = COL.bakteri, helmet = 0, seed = 0, still = false, squash = 0, dead = false, crack = 0 }) => {
  if (s <= 0.001) return null;
  const tt = step12(t);
  const w = still ? 0 : Math.sin(tt * 6 + seed * 3.1);
  const sq = squash + (still ? 0 : 0.04 * Math.sin(tt * 9 + seed));
  return (
    <group position={p} rotation={[0, ry + w * 0.08, rz]} scale={[s * (1 + sq), s * (1 - sq * 0.7), s * (1 + sq)]}>
      <group position={[0, BODY_R, 0]}>
        <mesh rotation={[0, 0, Math.PI / 2]} castShadow receiveShadow material={clay(color, { rough: 0.72 })}>
          <capsuleGeometry args={[BODY_R, BODY_L, 8, 22]} />
        </mesh>
        {[-0.15, 0.15].map((x) => (
          <group key={x} position={[x, 0.1, 0.31]}>
            {dead ? (
              [0.785, -0.785].map((r) => (
                <mesh key={r} position={[0, 0, 0.06]} rotation={[0, 0, r]} material={clay(INK)}>
                  <boxGeometry args={[0.2, 0.05, 0.04]} />
                </mesh>
              ))
            ) : (
              <>
                <mesh material={clay("#FFFFFF", { rough: 0.4 })}>
                  <sphereGeometry args={[0.105, 14, 10]} />
                </mesh>
                <mesh position={[0, -0.01, 0.075]} material={clay(INK, { rough: 0.3 })}>
                  <sphereGeometry args={[0.05, 10, 8]} />
                </mesh>
              </>
            )}
          </group>
        ))}
        {crack > 0.001
          ? CRACKS.map(([x, y, r, l], i) => {
              const k = clamp01(crack * 1.6 - i * 0.12);
              return k > 0 ? (
                <mesh key={`c${i}`} position={[x, y, Math.sqrt(Math.max(0, BODY_R * BODY_R - y * y)) + 0.012]} rotation={[0, 0, r]} scale={[k, 1, 1]} material={clay(INK)}>
                  <boxGeometry args={[l, 0.04, 0.03]} />
                </mesh>
              ) : null;
            })
          : null}
        <mesh position={[0, -0.1, 0.355]} rotation={[0.2, 0, 0]} material={clay(INK)}>
          <torusGeometry args={[0.06, 0.016, 6, 12, Math.PI]} />
        </mesh>
        {[-0.18, 0, 0.18].map((y, i) => (
          <mesh key={i} position={[-(BODY_L / 2 + BODY_R + 0.12), y, 0]} rotation={[0, 0, Math.PI / 2 + 0.5 * Math.sin(tt * 8 + i * 1.7 + seed)]} material={clay(color)}>
            <cylinderGeometry args={[0.03, 0.018, 0.3, 6]} />
          </mesh>
        ))}
        {helmet > 0.001 ? (
          <group position={[0.05, 0.27, 0]} scale={helmet}>
            <mesh castShadow material={clay(COL.mutan, { rough: 0.45 })}>
              <sphereGeometry args={[0.3, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2]} />
            </mesh>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={clay("#D96A12", { rough: 0.45 })}>
              <torusGeometry args={[0.3, 0.045, 8, 22]} />
            </mesh>
            <mesh position={[0, 0.3, 0]} material={clay("#FFF8EC")}>
              <sphereGeometry args={[0.06, 10, 8]} />
            </mesh>
          </group>
        ) : null}
      </group>
    </group>
  );
};

// ───────────────────────────────── posed GLB character
/** Bone aim: [bone, child bone, world direction the bone→child segment should point]. */
type Aim = [string, string, V3];
type CharData = { scene: THREE.Group; clips: THREE.AnimationClip[] };
const charCache = new Map<string, Promise<CharData>>();
const loadChar = (url: string) => {
  let pr = charCache.get(url);
  if (!pr) {
    pr = new Promise<CharData>((res, rej) => new GLTFLoader().load(url, (g) => res({ scene: g.scene, clips: g.animations }), undefined, rej));
    charCache.set(url, pr);
  }
  return pr;
};
const _a = new THREE.Vector3();
const _b = new THREE.Vector3();
const _w = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _bw = new THREE.Quaternion();
const _pw = new THREE.Quaternion();

/**
 * Rigged GLB posed deterministically: its own clip seeked to `clipT`, then bones aimed at world directions
 * (independent of the rig's local bone axes). Grounded and scaled to `height`. Never a T-pose.
 */
const PosedChar: React.FC<{ src: string; height: number; clip?: string; clipT: number; aims?: Aim[]; tint?: string; rotation?: V3 }> = ({
  src,
  height,
  clip = "Idle",
  clipT,
  aims = [],
  tint,
  rotation,
}) => {
  const [data, setData] = useState<CharData | null>(null);
  const hold = useRef<number | null>(null);
  const advance = useThree((st) => st.advance);
  const release = () => {
    if (hold.current === null) return;
    const h = hold.current;
    hold.current = null;
    continueRender(h);
  };
  useLayoutEffect(() => {
    let alive = true;
    hold.current = delayRender(`Loading posed character ${src}`, { timeoutInMilliseconds: 60000 });
    loadChar(src).then(
      (d) => (alive ? setData(d) : undefined),
      () => release(),
    );
    return () => {
      alive = false;
      release();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [src]);
  const rig = useMemo(() => {
    if (!data) return null;
    const c = SkeletonUtils.clone(data.scene) as THREE.Group;
    const bones: Record<string, THREE.Object3D> = {};
    c.traverse((o) => {
      if (o.name) bones[o.name] = o;
      if (!(o instanceof THREE.Mesh)) return;
      o.castShadow = true;
      o.receiveShadow = true;
      o.frustumCulled = false;
      if (tint) o.material = clay(tint, { rough: 0.9 });
    });
    const box = new THREE.Box3().setFromObject(c);
    const k = height / Math.max(box.max.y - box.min.y, 1e-6);
    const centre = box.getCenter(new THREE.Vector3());
    c.scale.multiplyScalar(k);
    c.position.set(-centre.x * k, -box.min.y * k, -centre.z * k);
    const root = new THREE.Group();
    root.add(c);
    const mixer = new THREE.AnimationMixer(c);
    const pick = data.clips.find((a) => a.name === clip) ?? data.clips[0];
    if (pick) mixer.clipAction(pick).play();
    return { root, mixer, bones };
  }, [data, clip, height, tint]);
  const pose = () => {
    if (!rig) return;
    rig.mixer.setTime(clipT);
    if (!aims.length) return;
    rig.root.updateWorldMatrix(true, true);
    for (const [bn, cn, d] of aims) {
      const bone = rig.bones[bn];
      const child = rig.bones[cn];
      if (!bone || !child || !bone.parent) continue;
      bone.getWorldPosition(_a);
      child.getWorldPosition(_b);
      const cur = _b.sub(_a).normalize();
      _w.set(d[0], d[1], d[2]).normalize();
      _q.setFromUnitVectors(cur, _w);
      bone.getWorldQuaternion(_bw);
      bone.parent.getWorldQuaternion(_pw);
      bone.quaternion.copy(_pw.invert().multiply(_q.multiply(_bw)));
      bone.updateWorldMatrix(false, true);
    }
  };
  useFrame(pose);
  useLayoutEffect(() => {
    if (!rig) return;
    pose();
    advance(performance.now()); // det-ok: redraw only; the pose comes from the Remotion frame
    requestAnimationFrame(release);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [rig]);
  return <group rotation={rotation}>{rig ? <primitive object={rig.root} /> : null}</group>;
};

/** Fleming (facing ~+z, rotated toward the dish): leans in, looks down, points at the mould. */
const FLEMING_DISH: Aim[] = [
  ["Spine2", "Neck", [0.1, 0.93, 0.35]],
  ["Neck", "Head", [0.12, 0.78, 0.6]],
  ["LeftArm", "LeftForeArm", [0.3, -0.6, 0.74]],
  ["LeftForeArm", "LeftHand", [0.25, -0.45, 0.86]],
];
/** Fleming 1945 (rot y -0.5): right arm points at the WHO board behind-left. */
const FLEMING_BOARD: Aim[] = [
  ["Neck", "Head", [-0.35, 0.9, -0.25]],
  ["RightArm", "RightForeArm", [-0.75, 0.2, -0.63]],
  ["RightForeArm", "RightHand", [-0.72, 0.32, -0.62]],
];
/** Doctor at the sink (facing +x): looks down, forearms forward to the tap, scrubbing on twos. */
const sinkAims = (t: number): Aim[] => {
  const sc = 0.2 * Math.sin(step12(t) * 18) * ramp(t, 90.4, 90.7);
  return [
    ["Neck", "Head", [0.45, 0.88, 0]],
    ["LeftArm", "LeftForeArm", [0.4, -0.9, -0.12]],
    ["RightArm", "RightForeArm", [0.4, -0.9, 0.12]],
    ["LeftForeArm", "LeftHand", [0.95, 0.12 + sc, 0.2]],
    ["RightForeArm", "RightHand", [0.95, 0.12 - sc, -0.2]],
  ];
};

/** Two-tone capsule pill along x. `split` 0→1 pulls the halves apart (cut by the enzyme). */
export const Pill: React.FC<{ p: V3; rot?: V3; s?: number; split?: number }> = ({ p, rot = [0, 0, 0], s = 0.6, split = 0 }) => (
  <group position={p} rotation={rot} scale={s}>
    <mesh position={[-0.17 - split * 0.45, 0, 0]} rotation={[0, 0, Math.PI / 2 + split * 0.6]} castShadow material={clay(COL.bahaya, { rough: 0.3 })}>
      <capsuleGeometry args={[0.2, 0.3, 6, 16]} />
    </mesh>
    <mesh position={[0.17 + split * 0.45, 0, 0]} rotation={[0, 0, Math.PI / 2 - split * 0.6]} castShadow material={clay("#FFF8EC", { rough: 0.3 })}>
      <capsuleGeometry args={[0.2, 0.3, 6, 16]} />
    </mesh>
  </group>
);

const FIB = Array.from({ length: 14 }, (_, i) => {
  const y = 1 - (2 * (i + 0.5)) / 14;
  const r = Math.sqrt(1 - y * y);
  const a = i * 2.39996;
  return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
});
const UP = new THREE.Vector3(0, 1, 0);

const Virus: React.FC<{ t: number; p: V3; s?: number; shake?: number }> = ({ t, p, s = 1, shake = 0 }) => {
  const qs = useMemo(() => FIB.map((d) => new THREE.Quaternion().setFromUnitVectors(UP, d)), []);
  const tt = step12(t);
  const jx = shake * 0.12 * Math.sin(tt * 40);
  return (
    <group position={[p[0] + jx, p[1], p[2]]} rotation={[0, tt * 0.6, 0]} scale={s}>
      <mesh castShadow material={clay(COL.virus, { rough: 0.6 })}>
        <sphereGeometry args={[0.45, 22, 16]} />
      </mesh>
      {qs.map((q, i) => (
        <group key={i} quaternion={q}>
          <mesh position={[0, 0.52, 0]} material={clay("#7E52BD")}>
            <cylinderGeometry args={[0.035, 0.045, 0.16, 6]} />
          </mesh>
          <mesh position={[0, 0.62, 0]} material={clay("#F4B6D8")}>
            <sphereGeometry args={[0.065, 8, 6]} />
          </mesh>
        </group>
      ))}
    </group>
  );
};

const Dish: React.FC<{ r?: number; agar: string }> = ({ r = 2, agar }) => (
  <group>
    <mesh position={[0, 0.06, 0]} receiveShadow material={clay(agar, { rough: 0.45 })}>
      <cylinderGeometry args={[r, r, 0.1, 56]} />
    </mesh>
    <mesh position={[0, 0.13, 0]} material={GLASS}>
      <cylinderGeometry args={[r + 0.06, r + 0.06, 0.26, 56, 1, true]} />
    </mesh>
    <mesh position={[0, 0.01, 0]} material={GLASS}>
      <cylinderGeometry args={[r + 0.08, r + 0.08, 0.02, 56]} />
    </mesh>
  </group>
);

/** Lab table + mint wall + a back shelf of bottles (BG plane, softened by fog). */
const Lab: React.FC<{ dark?: boolean; wall?: string; bottles?: boolean }> = ({ dark, wall = COL.mint, bottles = true }) => (
  <group>
    <mesh position={[0, -0.25, 0]} receiveShadow material={clay(dark ? "#26323C" : COL.table, { rough: 0.85 })}>
      <boxGeometry args={[18, 0.5, 14]} />
    </mesh>
    <mesh position={[0, 4.5, -6]} receiveShadow material={clay(dark ? "#1B242C" : wall, { rough: 0.9 })}>
      <planeGeometry args={[26, 11]} />
    </mesh>
    <mesh position={[0, 2.6, -5.6]} castShadow receiveShadow material={clay(dark ? "#34414C" : "#E9D6B4")}>
      <boxGeometry args={[10, 0.14, 0.8]} />
    </mesh>
    {bottles
      ? [-3.2, -1.6, 1.6, 3.2].map((x, i) => <AssetModel key={i} src={MODEL.bottle} size={0.9} ground position={[x, 2.67, -5.6]} rotation={[0, i * 0.7, 0]} />)
      : null}
  </group>
);

/** FG plane: a small rack of glass tubes with coloured liquid. */
const Tubes: React.FC<{ p: V3; ry?: number }> = ({ p, ry = 0 }) => (
  <group position={p} rotation={[0, ry, 0]}>
    <mesh position={[0, 0.22, 0]} castShadow material={clay("#E9D6B4")}>
      <boxGeometry args={[1.1, 0.12, 0.34]} />
    </mesh>
    {[COL.bakteri, COL.jamur, COL.mutan, COL.virus].map((c, i) => (
      <group key={i} position={[-0.39 + i * 0.26, 0.4, 0]}>
        <mesh material={GLASS}>
          <cylinderGeometry args={[0.09, 0.09, 0.8, 14, 1, true]} />
        </mesh>
        <mesh position={[0, -0.18, 0]} material={clay(c, { rough: 0.3 })}>
          <cylinderGeometry args={[0.075, 0.075, 0.4, 14]} />
        </mesh>
      </group>
    ))}
  </group>
);

const Medal: React.FC<{ p: V3; s: number; t: number }> = ({ p, s, t }) =>
  s <= 0.001 ? null : (
    <group position={p} scale={s} rotation={[0, Math.sin(step12(t) * 1.3) * 0.4, 0]}>
      <mesh position={[-0.14, 0.5, 0]} rotation={[0, 0, 0.35]} material={clay(COL.bahaya)}>
        <boxGeometry args={[0.16, 0.6, 0.04]} />
      </mesh>
      <mesh position={[0.14, 0.5, 0]} rotation={[0, 0, -0.35]} material={clay(COL.bakteri)}>
        <boxGeometry args={[0.16, 0.6, 0.04]} />
      </mesh>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={clay(COL.gold, { rough: 0.3 })}>
        <cylinderGeometry args={[0.38, 0.38, 0.08, 32]} />
      </mesh>
      <mesh position={[0, 0, 0.045]} material={clay("#F6D46A", { rough: 0.3 })}>
        <circleGeometry args={[0.26, 28]} />
      </mesh>
    </group>
  );

const Shield: React.FC<{ p: V3; s: number }> = ({ p, s }) =>
  s <= 0.001 ? null : (
    <group position={p} scale={s} rotation={[0, 0.35, 0]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} castShadow material={clay(COL.bakteri, { rough: 0.5 })}>
        <cylinderGeometry args={[0.62, 0.62, 0.12, 36]} />
      </mesh>
      <mesh material={clay("#FFFFFF")} position={[0, 0, 0.07]}>
        <boxGeometry args={[0.2, 0.7, 0.04]} />
      </mesh>
      <mesh material={clay("#FFFFFF")} position={[0, 0, 0.07]}>
        <boxGeometry args={[0.7, 0.2, 0.04]} />
      </mesh>
      <mesh material={clay("#FFF8EC")}>
        <torusGeometry args={[0.62, 0.06, 8, 36]} />
      </mesh>
    </group>
  );

/** Enzyme "scissors": two blades on a pivot; `open` 1 = wide, 0 = shut. */
const Scissors: React.FC<{ p: V3; s: number; open: number }> = ({ p, s, open }) =>
  s <= 0.001 ? null : (
    <group position={p} scale={s} rotation={[0, -0.3, 0]}>
      {[1, -1].map((k) => (
        <group key={k} rotation={[0, 0, k * open * 0.45]}>
          <mesh position={[-0.38, 0, k * 0.03]} castShadow material={clay("#C06BD8", { rough: 0.35 })}>
            <boxGeometry args={[0.7, 0.09, 0.04]} />
          </mesh>
          <mesh position={[0.24, -k * 0.12, k * 0.03]} material={clay("#7E52BD")}>
            <torusGeometry args={[0.11, 0.035, 8, 16]} />
          </mesh>
        </group>
      ))}
    </group>
  );

let signTex: THREE.CanvasTexture | null = null;
const signTexture = () => {
  if (signTex) return signTex;
  const c = document.createElement("canvas");
  c.width = 1024;
  c.height = 256;
  const g = c.getContext("2d")!;
  g.fillStyle = INK;
  g.beginPath();
  g.roundRect(8, 8, 1008, 240, 60);
  g.fill();
  g.fillStyle = "#FFF8EC";
  g.beginPath();
  g.roundRect(28, 28, 968, 200, 46);
  g.fill();
  g.fillStyle = COL.mutan;
  g.font = "900 140px Arial Black, Arial, sans-serif";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillText("AUDIRA LAB", 512, 136);
  signTex = new THREE.CanvasTexture(c);
  signTex.colorSpace = THREE.SRGBColorSpace;
  return signTex;
};

const Sign: React.FC<{ p: V3; s: number }> = ({ p, s }) =>
  s <= 0.001 ? null : (
    <group position={p} scale={s}>
      <mesh>
        <planeGeometry args={[2.6, 0.65]} />
        <meshStandardMaterial map={signTexture()} roughness={0.7} />
      </mesh>
    </group>
  );

// ───────────────────────────────── scenes
const HookScene: React.FC<SP> = ({ t }) => {
  // Two drug drops fall on the giant bacterium; it swats each away (5,6 s and 7,4 s).
  const drop = (t0: number, side: number) => {
    const fall = clamp01((t - t0) / 0.55);
    const fly = clamp01((t - t0 - 0.55) / 0.8);
    const hit: V3 = [0.15, 1.45, 0.25];
    const p: V3 = fly > 0 ? [hit[0] + side * 3.2 * fly, hit[1] + 1.2 * Math.sin(fly * Math.PI) - 1.2 * fly, hit[2] + 0.8 * fly] : [hit[0], hit[1] + 5 * (1 - fall * fall), hit[2]];
    return { p, vis: t > t0 && fly < 1, rot: [0, 0, fly * 7 * side] as V3 };
  };
  const d1 = drop(5.0, 1);
  const d2 = drop(6.85, -1);
  const swat = Math.max(Math.exp(-Math.pow((t - 5.6) / 0.18, 2)), Math.exp(-Math.pow((t - 7.45) / 0.18, 2)));
  const puffs: Puff[] = [
    { p: [0.15, 1.4, 0.25], t0: 5.55, r: 0.5 },
    { p: [0.15, 1.4, 0.25], t0: 7.4, r: 0.5 },
  ];
  return (
    <group>
      <Lab dark />
      <Dish r={2.6} agar="#3A4A55" />
      <Bact t={t} p={[0, 0.12, 0]} s={1.65 * (0.4 + 0.6 * pop(t, 0.1, 0.5))} ry={-0.45 + swat * 0.5} squash={swat * 0.12} seed={1} />
      {Array.from({ length: 7 }, (_, i) => {
        const a = i * 0.9 + 0.4;
        const r = 1.75 + 0.35 * rnd(i);
        return <Bact key={i} t={t} p={[Math.cos(a) * r, 0.11, Math.sin(a) * r]} s={0.36 * pop(t, 0.6 + i * 0.15, 0.4)} ry={a + 1.2} seed={i + 3} />;
      })}
      {d1.vis ? <Pill p={d1.p} rot={d1.rot} s={0.55} /> : null}
      {d2.vis ? <Pill p={d2.p} rot={d2.rot} s={0.55} /> : null}
      <Puffs puffs={puffs} t={t} />
      <Tubes p={[1.7, 0, 3.0]} ry={-0.5} />
    </group>
  );
};

const OBAT = span("obat");
/** Pill flight in the "obat" scene: hits the bacterium (13,5 s), flies on, bounces off the virus (15,2 s). */
const obatPill = (t: number): { p: V3; rot: V3 } => {
  if (t < 13.5) {
    const k = clamp01((t - 11.4) / 2.1);
    return { p: [lerp(-5, -2.55, k), 0.75, 0.25], rot: [0, 0, 0] };
  }
  if (t < 15.2) {
    const k = (t - 13.5) / 1.7;
    return { p: [lerp(-2.55, 1.85, k), 0.75 + 0.35 * Math.sin(k * Math.PI), 0.25], rot: [0, 0, -k * 0.4] };
  }
  const k = clamp01((t - 15.2) / 0.9);
  return { p: [lerp(1.85, 0.95, k), lerp(0.75, 0.14, k * k) + 0.5 * Math.sin(k * Math.PI), lerp(0.25, 0.7, k)], rot: [0, 0, 2.6 * k] };
};

const ObatScene: React.FC<SP> = ({ t }) => {
  const pill = obatPill(t);
  const burst = clamp01((t - 13.5) / 0.22);
  const freeze = ramp(t, 18.9, 19.6);
  const puffs: Puff[] = [
    { p: [-2.4, 0.5, 0.2], t0: 13.5, r: 0.6 },
    { p: [2.4, 0.6, 0.2], t0: 15.2, r: 0.35 },
    { p: [-2.4, 0.4, 1.0], t0: 18.25, r: 0.5 },
  ];
  // Red cross over the virus: the drug does nothing to it.
  const x = pop(t, 15.45, 0.35) * (1 - ramp(t, 17.4, 17.7));
  return (
    <group>
      <Lab />
      <Bact t={t} p={[-2.4, 0, 0.2]} s={0.85 * (1 - burst)} ry={0.1} squash={burst * 0.4} seed={2} />
      <Virus t={t} p={[2.45, 0.6, 0.2]} s={0.95} shake={Math.exp(-Math.pow((t - 15.35) / 0.25, 2))} />
      {x > 0.001 ? (
        <group position={[2.45, 1.65, 0.3]} scale={x}>
          {[0.78, -0.78].map((r) => (
            <mesh key={r} rotation={[0, 0, r]} material={clay(COL.bahaya)}>
              <boxGeometry args={[0.85, 0.17, 0.12]} />
            </mesh>
          ))}
        </group>
      ) : null}
      <Pill p={pill.p} rot={pill.rot} s={0.6} />
      {/* kill or stop growing: one bursts, one turns grey and freezes */}
      <Bact t={t} p={[-2.4, 0, 1.0]} s={0.6 * pop(t, 17.6, 0.35) * (1 - clamp01((t - 18.25) / 0.2))} ry={0.5} seed={5} />
      <Bact t={t} p={[-1.0, 0, 1.1]} s={0.6 * pop(t, 17.75, 0.35)} ry={-0.4} seed={6} still={freeze > 0.5} color={freeze > 0.5 ? "#9AA6B6" : COL.bakteri} />
      <Bact t={t} p={[-1.7, 0, 1.9]} s={0.5 * pop(t, 17.9, 0.35) * (1 - clamp01((t - 18.7) / 0.2))} ry={0.2} seed={7} />
      <Puffs puffs={[...puffs, { p: [-1.7, 0.3, 1.9], t0: 18.7, r: 0.4 }]} t={t} />
      <Tubes p={[-0.2, 0, -1.2]} />
      <Tubes p={[OBAT.start > 0 ? 3.6 : 0, 0, 1.6]} ry={-0.3} />
    </group>
  );
};

const COLONIES: V3[] = Array.from({ length: 80 }, (_, i) => {
  const a = rnd(i * 3.1) * Math.PI * 2;
  const r = 0.25 + Math.sqrt(rnd(i * 7.7)) * 1.6;
  return [Math.cos(a) * r, 0.12, Math.sin(a) * r];
});
const MOLD: V3 = [0.55, 0.11, -0.35];

const PetriScene: React.FC<SP> = ({ t }) => {
  const mold = ramp(t, 24.4, 25.6);
  const ringR = 0.95 * ramp(t, 25.5, 27.2);
  return (
    <group>
      <Lab />
      <Dish r={2} agar={COL.agar} />
      {COLONIES.map((c, i) => {
        const d = Math.hypot(c[0] - MOLD[0], c[2] - MOLD[2]);
        const s = (d < 0.45 ? 0 : 1) * (d < ringR ? 0 : 1) * pop(t, 20.6 + rnd(i) * 1.2, 0.3);
        return s > 0 ? (
          <mesh key={i} position={c} scale={[s, s * 0.45, s]} castShadow material={clay(i % 3 ? "#FFF3D6" : "#F6E2B0", { rough: 0.6 })}>
            <sphereGeometry args={[0.09 + rnd(i * 2) * 0.05, 10, 8]} />
          </mesh>
        ) : null;
      })}
      {/* clear zone around the mould */}
      {ringR > 0.01 ? (
        <mesh position={[MOLD[0], 0.115, MOLD[2]]} rotation={[-Math.PI / 2, 0, 0]} material={clay("#FFF6CF", { rough: 0.4 })}>
          <circleGeometry args={[ringR, 40]} />
        </mesh>
      ) : null}
      <group position={MOLD} scale={mold}>
        {Array.from({ length: 9 }, (_, i) => {
          const a = i * 0.7;
          const r = i === 0 ? 0 : 0.16 + 0.1 * rnd(i);
          return (
            <mesh key={i} position={[Math.cos(a) * r, 0.05 + rnd(i + 9) * 0.08, Math.sin(a) * r]} castShadow material={clay(i % 2 ? COL.jamur : "#3F8F45", { rough: 0.9 })}>
              <sphereGeometry args={[0.16 - (i ? 0.04 : 0), 12, 10]} />
            </mesh>
          );
        })}
      </group>
      {/* Fleming as a dark silhouette behind the dish (no face) */}
      <group position={[-0.9, 0, -2.4 + 0.5 * (1 - ramp(t, 22.0, 23.0))]} scale={0.2 + 0.8 * ramp(t, 21.9, 22.5)} visible={t > 21.85}>
        <PosedChar src={MODEL.doctor} height={2.5} clipT={t} tint="#5A6B84" rotation={[0, 0.36, 0]} aims={FLEMING_DISH} />
      </group>
      <group position={[1.55, 0, 1.65]} scale={pop(t, 29.0, 0.4)}>
        <AssetModel src={MODEL.bottle} size={1.25} ground rotation={[0, -0.4, 0]} />
      </group>
      <Medal p={[0.45, 1.75, 1.45]} s={pop(t, 33.1, 0.4) * 0.9} t={t} />
      <Tubes p={[-1.9, 0, 2.2]} ry={0.4} />
    </group>
  );
};

/** Brick ring = cell wall: 13 bricks × 3 rows around a lying bacterium (face stays visible over the wall). */
const ROWS = 3;
const PER = 13;
const WALL_R = 1.05;
const SHARDS = Array.from({ length: 10 }, (_, i) => ({ a: i * 0.628 + 0.2, up: 1.4 + rnd(i + 70) * 1.0, v: 1.3 + rnd(i + 80) * 0.8, s: 0.07 + rnd(i + 90) * 0.05 }));
const BRICKS = Array.from({ length: ROWS * PER }, (_, i) => {
  const row = Math.floor(i / PER);
  const col = i % PER;
  const a = ((col + (row % 2) * 0.5) / PER) * Math.PI * 2;
  return { row, a, i };
});

const DindingScene: React.FC<SP> = ({ t }) => {
  // Bricks are laid one by one 35,7–39,0 s; slots after #31 get a penicillin ring instead (39,8–41,8 s).
  const LAID = 24;
  const holes = [2, 6, 10, 15, 19, 22];
  const burst = 44.75;
  const dead = clamp01((t - burst) / 0.2);
  const BY = 0.1 + BODY_R * 0.8;
  const puffs: Puff[] = [
    { p: [0, BY + 0.2, 0.3], t0: burst, r: 0.4 },
    ...holes.map((h, k) => ({ p: [Math.cos(BRICKS[h].a) * WALL_R, 0.15 + BRICKS[h].row * 0.22, Math.sin(BRICKS[h].a) * WALL_R] as V3, t0: 42.9 + k * 0.12, r: 0.25 })),
  ];
  const fly = clamp01((t - burst) / 0.9);
  return (
    <group>
      <Lab />
      <mesh position={[0, 0.02, 0]} receiveShadow material={clay(COL.agar, { rough: 0.5 })}>
        <cylinderGeometry args={[1.6, 1.6, 0.04, 40]} />
      </mesh>
      <Bact
        t={t}
        p={[0, 0.1, 0]}
        s={0.8 * (1 - 0.18 * ramp(t, 44.75, 45.6))}
        squash={0.12 * ramp(t, 43.7, 44.6) + 0.5 * ramp(t, 44.75, 45.4)}
        crack={ramp(t, 43.9, 44.6)}
        color={dead > 0.5 ? "#9AA6B6" : COL.bakteri}
        dead={dead > 0.5}
        still={dead > 0.5}
        seed={4}
      />
      {/* wall shards fly off the burst body */}
      {fly > 0 && fly < 1
        ? SHARDS.map((sh, i) => {
            const d = fly * sh.v;
            return (
              <mesh key={`s${i}`} position={[Math.cos(sh.a) * (0.25 + d), BY + sh.up * fly * 0.9 - 2.4 * fly * fly, Math.sin(sh.a) * (0.25 + d) * 0.7 + 0.2]} rotation={[fly * 6 + i, fly * 4, i]} scale={sh.s * (1 - 0.4 * fly)} castShadow material={clay(i % 2 ? COL.bakteri2 : COL.bakteri, { rough: 0.7 })}>
                <dodecahedronGeometry args={[1, 0]} />
              </mesh>
            );
          })
        : null}
      {BRICKS.map((b) => {
        const radius = WALL_R;
        const y = 0.13 + b.row * 0.22;
        const pos: V3 = [Math.cos(b.a) * radius, y, Math.sin(b.a) * radius];
        if (b.i >= LAID) {
          const at = 39.8 + ((b.i - LAID) / (BRICKS.length - LAID)) * 2.0;
          const k = clamp01((t - at) / 0.35);
          if (k <= 0 || dead > 0.5) return null;
          return (
            <mesh key={b.i} position={[pos[0] * (1 + (1 - k) * 2), y + (1 - k) * 1.2, pos[2] * (1 + (1 - k) * 2)]} rotation={[0, -b.a, Math.PI / 2]} material={clay(b.i % 2 ? COL.mutan : "#FFF8EC", { rough: 0.35 })}>
              <torusGeometry args={[0.085, 0.03, 8, 16]} />
            </mesh>
          );
        }
        const at = 35.7 + (b.i / LAID) * 3.3;
        const k = smooth(clamp01((t - at) / 0.3));
        if (k <= 0) return null;
        const hole = holes.indexOf(b.i);
        const out = hole >= 0 ? clamp01((t - (42.9 + hole * 0.12)) / 0.5) : 0;
        const fall = Math.max(out, clamp01((t - burst - 0.1 - b.row * 0.08) / 0.7));
        const fx = 1 + fall * 0.9;
        return (
          <mesh
            key={b.i}
            position={[pos[0] * fx, Math.max(0.09, y + (1 - k) * 1.5 - fall * fall * y), pos[2] * fx]}
            rotation={[fall * 1.2, -b.a + Math.PI / 2, fall * 0.8]}
            castShadow
            material={clay(b.i % 2 ? COL.bakteri : COL.bakteri2, { rough: 0.75 })}
          >
            <boxGeometry args={[0.5, 0.2, 0.18]} />
          </mesh>
        );
      })}
      <Puffs puffs={puffs} t={t} />
    </group>
  );
};

const C: V3 = [0, 0, 0.3];
const FIELD: V3[] = (() => {
  const out: V3[] = [];
  for (let r = -4; r <= 4; r++)
    for (let q = -4; q <= 4; q++) {
      const x = (q + (r % 2) * 0.5) * 0.72;
      const z = r * 0.62;
      if (Math.hypot(x, z) > 2.7 || Math.hypot(x - C[0], z - C[2]) < 0.9) continue;
      out.push([x, 0.1, z]);
    }
  return out;
})();
const SPLIT = Array.from({ length: 8 }, (_, i) => {
  const a = (i / 8) * Math.PI * 2 + 0.3;
  const born = i === 0 ? -1 : i === 1 ? 53.9 : i < 4 ? 54.4 : 54.9;
  const parent = i === 0 ? 0 : i === 1 ? 0 : i < 4 ? i - 2 : i - 4;
  return { p: [C[0] + Math.cos(a) * 0.6, 0.1, C[2] + Math.sin(a) * 0.6] as V3, born, parent };
});

const MutanScene: React.FC<SP> = ({ t }) => {
  const orange = ramp(t, 49.4, 49.9);
  const pills = [0, 1, 2, 3, 4].map((i) => {
    const t0 = 50.9 + i * 0.2;
    const k = clamp01((t - t0) / 0.5);
    const x = -1.6 + i * 0.8;
    const z = i % 2 ? -1.2 : 1.4;
    return { t0, k, p: [x, 0.15 + 5 * (1 - k * k), z] as V3 };
  });
  const puffs: Puff[] = [
    ...pills.map((p) => ({ p: [p.p[0], 0.2, p.p[2]] as V3, t0: p.t0 + 0.5, r: 0.35 })),
    ...FIELD.map((f, i) => ({ p: [f[0], 0.25, f[2]] as V3, t0: 51.9 + rnd(i) * 0.7, r: 0.22 })),
  ];
  return (
    <group>
      <Lab />
      <mesh position={[0, 0.03, 0]} receiveShadow material={clay(COL.agar, { rough: 0.5 })}>
        <cylinderGeometry args={[3.0, 3.0, 0.06, 56]} />
      </mesh>
      {FIELD.map((f, i) => {
        const die = 51.9 + rnd(i) * 0.7;
        const gone = t > die;
        const s = 0.4 * pop(t, 46.0 + rnd(i + 11) * 1.4, 0.35) * (1 - smooth(clamp01((t - die - 0.25) / 0.6)));
        return <Bact key={i} t={t} p={f} s={s} ry={rnd(i * 5) * 6.28} seed={i} color={gone ? "#9AA6B6" : COL.bakteri} dead={gone} still={gone} squash={gone ? 0.25 : 0} />;
      })}
      {SPLIT.map((sp, i) => {
        if (i > 0 && t < sp.born) return null;
        const from = i === 0 ? C : SPLIT[sp.parent].p;
        const k = i === 0 ? ramp(t, 53.9, 54.25) : smooth(clamp01((t - sp.born) / 0.3));
        const p = lerp3(from, sp.p, k);
        const s = i === 0 ? 0.48 : 0.48 * (0.6 + 0.4 * k);
        return <Bact key={`m${i}`} t={t} p={p} s={s} ry={i * 0.8} seed={20 + i} color={i === 0 && orange < 0.5 ? COL.bakteri : COL.mutan} helmet={i === 0 ? pop(t, 49.6, 0.35) : 1} />;
      })}
      {pills.map((p, i) => (p.k > 0 && p.k < 1 ? <Pill key={i} p={p.p} rot={[0.4, i, 0.3]} s={0.5} /> : null))}
      <Puffs puffs={puffs} t={t} />
    </group>
  );
};

const PlasmidScene: React.FC<SP> = ({ t }) => {
  const DON: V3 = [-0.8, 0, 0];
  const REC: V3 = [0.8, 0, 0];
  const bridge = ramp(t, 57.5, 58.3);
  const travel = ramp(t, 58.9, 60.6);
  const turned = ramp(t, 62.0, 62.6);
  const pillK = clamp01((t - 62.9) / 1.0);
  const cut = clamp01((t - 64.3) / 0.45);
  const open = t < 63.4 ? 1 : t < 64.3 ? 1 - 0.3 * Math.sin((t - 63.4) * 12) ** 2 : Math.max(0, 1 - (t - 64.3) / 0.12);
  const ringP: V3 = [lerp(DON[0], REC[0], travel), 0.32 + 0.35 * Math.sin(travel * Math.PI), 0];
  const ROW = [-1.5, -0.5, 0.5, 1.5];
  return (
    <group>
      <Lab />
      <mesh position={[0, 0.02, 0]} receiveShadow material={clay(COL.agar, { rough: 0.5 })}>
        <cylinderGeometry args={[2.4, 2.4, 0.04, 48]} />
      </mesh>
      <Bact t={t} p={DON} s={0.66} ry={0.15} color={COL.mutan} helmet={1} seed={30} />
      <Bact t={t} p={REC} s={0.66} ry={Math.PI - 0.15} color={turned > 0.5 ? COL.mutan : COL.bakteri} helmet={pop(t, 62.3, 0.35)} seed={31} />
      {bridge > 0.01 ? (
        <mesh position={[0, 0.3, 0]} rotation={[0, 0, Math.PI / 2]} scale={[1, bridge, 1]} material={clay("#BFD9FF", { rough: 0.5 })}>
          <cylinderGeometry args={[0.07, 0.07, 1.0, 10]} />
        </mesh>
      ) : null}
      {t > 58.6 && t < 61.0 ? (
        <mesh position={ringP} rotation={[Math.PI / 2 + 0.3, step12(t) * 3, 0]} castShadow material={clay(COL.jamur, { rough: 0.4 })}>
          <torusGeometry args={[0.2, 0.06, 10, 28]} />
        </mesh>
      ) : null}
      <Scissors p={[1.25, 0.55, 0.75]} s={pop(t, 63.3, 0.35) * (1 - ramp(t, 65.2, 65.6))} open={open} />
      {t > 62.9 && t < 66 ? <Pill p={[lerp(2.6, 1.3, smooth(pillK)), 0.55 - cut * cut * 0.4, 0.75]} s={0.55} split={cut} rot={[0, -0.3, cut * 0.3]} /> : null}
      {ROW.map((x, i) => {
        const at = 66.4 + i * 0.25;
        const hopK = clamp01((t - (at - 0.4)) / 0.4);
        const on = t > at;
        return (
          <group key={i}>
            <Bact t={t} p={[x, 0, -1.35]} s={0.5 * pop(t, 64.9 + i * 0.1, 0.35)} ry={0.3 - i * 0.2} color={on ? COL.mutan : COL.bakteri} helmet={pop(t, at, 0.3)} seed={40 + i} />
            {hopK > 0 && hopK < 1 ? (
              <mesh position={[lerp(REC[0], x, hopK), 0.4 + 0.8 * Math.sin(hopK * Math.PI), lerp(0, -1.35, hopK)]} rotation={[Math.PI / 2, 0, 0]} material={clay(COL.jamur)}>
                <torusGeometry args={[0.12, 0.04, 8, 20]} />
              </mesh>
            ) : null}
          </group>
        );
      })}
    </group>
  );
};

const DataScene: React.FC<SP> = ({ t }) => {
  const SLOTS: V3[] = [[-0.74, 2.0, -0.8], [0, 2.0, -0.8], [0.74, 2.0, -0.8], [-0.74, 0.9, -0.8], [0, 0.9, -0.8], [0.74, 0.9, -0.8]];
  const hot = ramp(t, 69.4, 69.9);
  const flex = 1 + 0.45 * ramp(t, 82.3, 83.0) + 0.06 * Math.sin(step12(t) * 14) * ramp(t, 82.3, 82.6);
  const tip = ramp(t, 76.2, 76.85);
  const spill = (i: number) => clamp01((t - 76.6 - i * 0.15) / 0.7);
  return (
    <group>
      <Lab />
      {/* WHO data board with two ledges */}
      <mesh position={[0, 1.6, -1.08]} castShadow receiveShadow material={clay(INK)}>
        <boxGeometry args={[2.5, 2.6, 0.12]} />
      </mesh>
      <mesh position={[0, 1.6, -1.0]} receiveShadow material={clay("#FFF8EC", { rough: 0.9 })}>
        <boxGeometry args={[2.3, 2.4, 0.06]} />
      </mesh>
      {[1.95, 0.85].map((y) => (
        <mesh key={y} position={[0, y, -0.8]} castShadow receiveShadow material={clay("#E9D6B4")}>
          <boxGeometry args={[2.2, 0.08, 0.42]} />
        </mesh>
      ))}
      {/* gold halo behind the 1-in-6 resistant slot */}
      {hot > 0.01 ? (
        <mesh position={[0.74, 2.22, -0.96]} scale={hot} material={clay("#FFD27A", { rough: 0.5 })}>
          <circleGeometry args={[0.45, 36]} />
        </mesh>
      ) : null}
      {SLOTS.map((p, i) => {
        const isHot = i === 2;
        return (
          <Bact
            key={i}
            t={t}
            p={p}
            s={0.38 * pop(t, 68.5 + i * 0.1, 0.35) * (isHot ? flex : 1)}
            ry={0.3 - (i % 3) * 0.1}
            color={isHot && hot > 0.5 ? COL.mutan : COL.bakteri}
            helmet={isHot ? pop(t, 69.7, 0.35) : 0}
            seed={50 + i}
          />
        );
      })}
      {/* misuse: the bottle tips and pills roll out */}
      <group position={[-0.75, 0, 1.0]} rotation={[0, 0, tip * 1.45]} scale={pop(t, 75.7, 0.35)} visible={t > 75.7}>
        <AssetModel src={MODEL.bottle} size={1.05} ground position={[-0.2, 0, 0]} />
      </group>
      {[0, 1, 2, 3].map((i) => {
        const k = spill(i);
        return k > 0 ? <Pill key={i} p={[lerp(-0.4, 0.15 + i * 0.32, k), 0.13, lerp(1.0, 1.25 + (i % 2) * 0.3, k)]} rot={[0, i * 0.7, -k * 8]} s={0.42} /> : null;
      })}
      {/* Fleming's 1945 warning: dark silhouette steps in */}
      <group position={[lerp(2.7, 1.45, ramp(t, 78.2, 79.0)), 0, 0.15]} visible={t > 78.0}>
        <PosedChar src={MODEL.doctor} height={2.4} clipT={t} tint="#5A6B84" rotation={[0, -0.5, 0]} aims={FLEMING_BOARD} />
      </group>
    </group>
  );
};

const SHELF_Y = [0.08, 0.75, 1.42, 2.09];
const SLOT_X = [-0.66, -0.22, 0.22, 0.66];
/** Near-empty medicine cabinet: 16 slots, two GLB bottles (new drugs are rare). */
const Cabinet: React.FC<{ t: number }> = ({ t }) => (
  <group position={[-0.6, 0, -1.0]}>
    <mesh position={[0, 1.1, -0.27]} castShadow receiveShadow material={clay("#D9BF94", { rough: 0.85 })}>
      <boxGeometry args={[2.0, 2.3, 0.08]} />
    </mesh>
    {[-1.0, 1.0].map((x) => (
      <mesh key={x} position={[x, 1.1, 0]} castShadow receiveShadow material={clay("#D9BF94", { rough: 0.85 })}>
        <boxGeometry args={[0.08, 2.3, 0.6]} />
      </mesh>
    ))}
    {SHELF_Y.map((y) => (
      <mesh key={y} position={[0, y, 0]} castShadow receiveShadow material={clay("#E9D6B4", { rough: 0.8 })}>
        <boxGeometry args={[1.95, 0.06, 0.55]} />
      </mesh>
    ))}
    {SHELF_Y.slice(0, 3).map((y, r) =>
      SLOT_X.map((x, c) => {
        const bottle = (r === 1 && c === 1) || (r === 2 && c === 3);
        if (bottle) {
          const at = r === 1 ? 85.7 : 86.05;
          return (
            <group key={`${r}${c}`} position={[x, y + 0.03, 0.02]} scale={pop(t, at, 0.35)} visible={t > at}>
              <AssetModel src={MODEL.bottle} size={0.52} ground rotation={[0, 0.3 * c, 0]} />
            </group>
          );
        }
        return (
          <mesh key={`${r}${c}`} position={[x, y + 0.035, 0.02]} rotation={[-Math.PI / 2, 0, 0]} material={clay("#BFA987")}>
            <ringGeometry args={[0.08, 0.13, 20]} />
          </mesh>
        );
      }),
    )}
  </group>
);

const PayoffScene: React.FC<SP> = ({ t }) => {
  const push = ramp(t, 89.2, 90.4);
  const bubbles = Array.from({ length: 10 }, (_, i) => {
    const t0 = 90.5 + i * 0.2;
    const k = clamp01((t - t0) / 1.5);
    return { k, p: [1.5 + (rnd(i) - 0.5) * 0.4, 1.25 + k * 1.1, -1.3 + (rnd(i + 4) - 0.5) * 0.45] as V3 };
  });
  return (
    <group>
      <Lab wall="#F6E3C4" bottles={false} />
      {[[0.55, 0, 0.8], [0.0, 0, 1.1], [1.05, 0, 1.15]].map((p, i) => (
        <Bact
          key={i}
          t={t}
          p={[p[0] + push * (1.1 + i * 0.2), 0, p[2] + push * 0.6]}
          s={0.45 * (1 - 0.45 * push)}
          ry={-0.3 + i * 0.4}
          color={COL.mutan}
          helmet={1}
          seed={60 + i}
        />
      ))}
      <Cabinet t={t} />
      {/* doctor at the sink, in profile, hands at the tap */}
      <group position={[0.95, 0, -1.3]} scale={0.3 + 0.7 * pop(t, 88.3, 0.45)} visible={t > 88.2}>
        <PosedChar src={MODEL.doctor} height={2.25} clipT={t} rotation={[0, Math.PI / 2, 0]} aims={sinkAims(t)} />
      </group>
      <Shield p={[0.15, 2.05, -0.6]} s={pop(t, 88.8, 0.4) * 0.5} />
      <group position={[1.8, 0, -1.3]}>
        <AssetModel src={MODEL.sink} size={1.6} ground rotation={[0, -Math.PI / 2, 0]} />
      </group>
      {bubbles.map((b, i) =>
        b.k > 0 && b.k < 1 ? (
          <mesh key={i} position={b.p} scale={0.08 + 0.07 * Math.sin(b.k * Math.PI)} material={BUBBLE}>
            <sphereGeometry args={[1, 14, 10]} />
          </mesh>
        ) : null,
      )}
      <Sign p={[0, 3.3, -2.4]} s={pop(t, 91.7, 0.45)} />
    </group>
  );
};

export const SCENES: Record<SceneId, React.FC<SP>> = {
  hook: HookScene,
  obat: ObatScene,
  petri: PetriScene,
  dinding: DindingScene,
  mutan: MutanScene,
  plasmid: PlasmidScene,
  data: DataScene,
  payoff: PayoffScene,
  outro: PayoffScene,
};

// ───────────────────────────────── camera
type O = { tg: V3; r: number; az: number; el: number; fov?: number };
type Key = [number, O, number?];
const mixO = (a: O, b: O, k: number): O => ({
  tg: lerp3(a.tg, b.tg, k),
  r: lerp(a.r, b.r, k),
  az: lerp(a.az, b.az, k),
  el: lerp(a.el, b.el, k),
  fov: lerp(a.fov ?? 38, b.fov ?? 38, k),
});

const CAMS: Record<Exclude<SceneId, "outro">, Key[]> = {
  hook: [
    [0, { tg: [0, 0.7, 0], r: 10.5, az: -0.4, el: 1.15 }],
    [0.3, { tg: [0, 0.75, 0], r: 7.4, az: -0.12, el: 0.78 }, 7.5],
    [8.2, { tg: [0.15, 0.8, 0.2], r: 6.4, az: 0.05, el: 0.55 }, 2.6],
  ],
  obat: [
    [11.2, { tg: [-2.4, 0.5, 0.25], r: 6.0, az: -0.2, el: 0.3 }],
    [13.6, { tg: [2.4, 0.6, 0.25], r: 5.7, az: 0.0, el: 0.26 }, 1.5],
    [17.3, { tg: [-1.6, 0.45, 1.0], r: 5.6, az: 0.1, el: 0.4 }, 1.2],
  ],
  petri: [
    [20.5, { tg: [0, 0, 0], r: 7.8, az: -0.1, el: 1.28 }],
    [20.9, { tg: [-0.6, 1.8, -1.6], r: 6.6, az: -0.2, el: 0.3 }, 1.3],
    [24.4, { tg: [0.35, 0, -0.15], r: 5.4, az: 0.0, el: 1.2 }, 1.2],
    [28.6, { tg: [0.9, 0.85, 1.2], r: 5.0, az: 0.3, el: 0.38 }, 1.2],
  ],
  dinding: [
    [34.3, { tg: [0, 0.6, 0], r: 6.4, az: -0.45, el: 0.75 }],
    [35.5, { tg: [0, 0.65, 0], r: 5.3, az: 0.05, el: 0.5 }, 4.0],
    [42.6, { tg: [0, 0.45, 0], r: 5.2, az: 0.15, el: 0.62 }, 1.4],
  ],
  mutan: [
    [46.0, { tg: [0, 0, 0.2], r: 9.4, az: 0, el: 1.38, fov: 40 }],
    [46.6, { tg: [0, 0.2, 0.3], r: 7.0, az: 0.1, el: 1.05, fov: 40 }, 4.0],
    [52.8, { tg: [0, 0.3, 0.3], r: 4.9, az: 0.25, el: 0.85 }, 2.0],
  ],
  plasmid: [
    [56.2, { tg: [0, 0.35, 0], r: 7.4, az: -0.1, el: 0.42 }],
    [58.4, { tg: [0, 0.35, 0], r: 6.0, az: -0.05, el: 0.3 }, 1.8],
    [62.6, { tg: [0.9, 0.45, 0.35], r: 4.4, az: 0.2, el: 0.3 }, 1.3],
    [65.0, { tg: [0, 0.4, -0.5], r: 6.4, az: 0.1, el: 0.55 }, 1.6],
  ],
  data: [
    [68.3, { tg: [0, 1.55, -0.9], r: 7.0, az: -0.08, el: 0.12, fov: 42 }],
    [70.0, { tg: [0.15, 1.55, -0.9], r: 6.3, az: 0.05, el: 0.1, fov: 42 }, 2.0],
    [75.0, { tg: [-0.2, 0.5, 1.0], r: 4.8, az: -0.2, el: 0.45, fov: 40 }, 1.5],
    [77.9, { tg: [0.6, 1.2, 0.3], r: 5.8, az: 0.12, el: 0.25 }, 1.5],
    [80.3, { tg: [0.6, 1.9, -0.9], r: 5.0, az: 0.08, el: 0.14 }, 2.0],
  ],
  payoff: [
    [83.7, { tg: [0.0, 0.75, 0.3], r: 5.4, az: -0.15, el: 0.3 }],
    [83.9, { tg: [-0.5, 1.05, -0.9], r: 5.9, az: -0.08, el: 0.2 }, 2.0],
    [87.9, { tg: [0.55, 1.15, -1.1], r: 5.6, az: 0.0, el: 0.2 }, 1.5],
    [89.7, { tg: [1.15, 1.15, -1.2], r: 4.6, az: 0.12, el: 0.18 }, 1.5],
    [91.8, { tg: [0.4, 2.0, -1.6], r: 6.4, az: 0.1, el: 0.2 }, 1.8],
  ],
};

export const cameraAt = (t: number, id: SceneId) => {
  const sid = id === "outro" ? "payoff" : id;
  const keys = CAMS[sid];
  let o = keys[0][1];
  for (let i = 1; i < keys.length; i++) {
    const [at, ok, d = 1.2] = keys[i];
    const dur = Math.max(d, 1.5) * 1.45; // slower glides: fewer jolts per 10 s (no glide under ~2,2 s)
    o = mixO(o, ok, ramp(t, at, at + dur));
  }
  // constant drift: the camera never parks
  const age = t - span(sid).start;
  const az = o.az + 0.03 * age;
  const r = o.r * (1 - 0.006 * age);
  const el = o.el;
  const pos: V3 = [o.tg[0] + r * Math.cos(el) * Math.sin(az), o.tg[1] + r * Math.sin(el), o.tg[2] + r * Math.cos(el) * Math.cos(az)];
  return { pos, target: o.tg, fov: o.fov ?? 38 };
};
