// EP17 "Misteri Tidur" — scenes and camera (PLUSHFORGE kit). The bedroom frames the hook, intro and
// payoff; each science beat gets its own felt set (aquarium, lab cage, night tree, brain laundry, memory shelf).
import React from "react";
import * as THREE from "three";
import { quiltPoint } from "../../kits/plushforge/lib/seams.ts";
import { PlushBear } from "../../kits/plushforge/scene/Plush3D.tsx";
import { bearAt } from "../../kits/plushforge/scene/Bedroom3D.tsx";
import { FELT, PLUSH_PALETTE as P } from "../../kits/plushforge/lib/palette.ts";
import { Blanket, BedroomSet, FabricModel, FeltBox, FeltCard, FeltSign, GlassBowl, TintBall, TintPlush, type Icon } from "./parts.tsx";
import { CUE, clamp01, glide, lerp, pop, ramp, spline, step12, type SceneId, type V3 } from "./timeline.ts";

const qy = (x: number, z: number) => quiltPoint(x, z, [])[1];
const D2R = Math.PI / 180;

// ───────────────────────────────── camera: orbit keys [az°, el°, dist] around moving targets
type Path = { a: number; b: number; tgt: V3[]; orb: V3[]; fov?: number };
const orbit = (tgt: V3, [az, el, d]: V3): V3 => [
  tgt[0] + d * Math.sin(az * D2R) * Math.cos(el * D2R),
  tgt[1] + d * Math.sin(el * D2R),
  tgt[2] + d * Math.cos(az * D2R) * Math.cos(el * D2R),
];

const PATHS: Record<SceneId, Path[]> = {
  // push-in on the glass bowl on the bedside table
  hook: [{ a: 0, b: 7.7, tgt: [[1.62, 0.16, -0.8], [1.62, 0.15, -0.8], [1.62, 0.14, -0.8]], orb: [[22, 16, 2.0], [14, 12, 1.7], [6, 9, 1.45]] }],
  // crane down from the AUDIRA pillow to the sleeping kid and the felt icons
  intro: [{ a: 7.7, b: 17.3, tgt: [[0, 0.34, -0.85], [0, 0.32, -0.5], [0, 0.3, -0.15], [0, 0.28, -0.05]], orb: [[0, 40, 1.8], [4, 34, 2.3], [8, 28, 2.7], [12, 24, 2.8]] }],
  // orbit the jellyfish, then dolly to the hydra
  ubur: [
    { a: 17.3, b: 28.3, tgt: [[-0.12, 0.42, 0.05], [-0.1, 0.42, 0.05], [-0.06, 0.4, 0.05], [0.0, 0.39, 0.06]], orb: [[-26, 10, 1.9], [-10, 12, 1.75], [6, 12, 1.7], [12, 10, 1.75]] },
    { a: 28.3, b: 29.45, tgt: [[0.0, 0.39, 0.06], [0.52, 0.27, 0.1]], orb: [[12, 10, 1.75], [16, 9, 1.15]] },
    { a: 29.45, b: 33.4, tgt: [[0.52, 0.27, 0.1], [0.53, 0.26, 0.1], [0.54, 0.25, 0.1]], orb: [[16, 9, 1.15], [24, 10, 1.08], [32, 11, 1.12]] },
  ],
  // shoebox lab: wide establishing, then in on the rat
  tikus: [{ a: 33.4, b: 44.8, tgt: [[0, 0.2, 0.15], [-0.02, 0.19, 0.15], [-0.06, 0.18, 0.15], [-0.08, 0.17, 0.15]], orb: [[26, 18, 2.4], [12, 16, 2.1], [-2, 13, 1.75], [-10, 11, 1.5]] }],
  // crane up the felt tree to the owl on its branch, pull back for the predator
  burung: [{ a: 44.8, b: 54.55, tgt: [[0.3, 0.14, 0.25], [0.35, 0.54, 0.0], [0.35, 0.56, 0.0], [0.35, 0.52, 0.0], [0.35, 0.5, 0.0]], orb: [[-12, 2, 1.7], [-6, 4, 1.45], [0, 6, 1.3], [6, 7, 1.6], [10, 8, 2.0]] }],
  // the felt brain in its wash tub, then pan to the magnified cells and the waste bucket
  otak: [
    { a: 54.55, b: 60.0, tgt: [[-0.03, 0.27, 0.1], [-0.02, 0.27, 0.1], [-0.01, 0.27, 0.1]], orb: [[-22, 16, 2.25], [-10, 14, 2.15], [0, 13, 2.1]] },
    { a: 60.0, b: 65.85, tgt: [[-0.01, 0.27, 0.1], [0.42, 0.3, 0.12], [0.46, 0.28, 0.12], [0.48, 0.26, 0.12]], orb: [[0, 13, 2.1], [8, 10, 1.5], [14, 10, 1.32], [18, 11, 1.42]] },
  ],
  // pan screen → drawer rack → theory board, then pull back over all three
  ingatan: [{ a: 65.85, b: 85.98, tgt: [[-0.62, 0.3, 0.1], [-0.55, 0.3, 0.1], [-0.05, 0.28, 0.1], [0.45, 0.3, 0.1], [0.45, 0.3, 0.1], [0.0, 0.32, 0.0]], orb: [[-14, 9, 1.45], [-6, 9, 1.4], [0, 9, 1.5], [4, 9, 1.75], [6, 12, 1.8], [4, 20, 3.1]] }],
  // low side shot past the bear to the kid, wide pull-back, push to the AUDIRA pillow; the outro keeps drifting
  payoff: [{ a: 85.98, b: 95.3, tgt: [[0.38, 0.2, 0.25], [0.22, 0.24, 0.05], [0, 0.26, -0.15], [0, 0.3, -0.5], [0, 0.34, -0.85]], orb: [[64, 9, 1.3], [40, 18, 2.1], [14, 24, 2.9], [2, 22, 2.3], [0, 20, 1.65]] }],
  outro: [{ a: 95.3, b: 98.5, tgt: [[0, 0.34, -0.85], [0, 0.36, -0.9]], orb: [[0, 20, 1.65], [-6, 24, 1.9]] }],
};

export const cameraAt = (t: number, id: SceneId) => {
  const paths = PATHS[id];
  const p = paths.find((x) => t < x.b) ?? paths[paths.length - 1];
  const k = glide((t - p.a) / (p.b - p.a));
  const target = spline(p.tgt, k);
  const o = spline(p.orb, k);
  return { pos: orbit(target, o), target, fov: p.fov ?? 34, focus: o[2] };
};

// ───────────────────────────────── shared bits
const Room: React.FC<{ t: number; pillows?: boolean }> = ({ t, pillows }) => <BedroomSet t={t} pillows={pillows} />;

/** A felt set for one science beat: floor slab and back wall, so the bedroom is out of frame. */
const WALL_Z = -0.6;
const Stage: React.FC<{ floor: string; wall: string; trim?: string; children?: React.ReactNode }> = ({ floor, wall, trim = P.embroidery, children }) => (
  <group>
    <FeltBox args={[3.4, 0.04, 2.4]} color={floor} position={[0, -0.02, 0.4]} tile={6} />
    <FeltBox args={[3.4, 2.4, 0.04]} color={wall} position={[0, 1.18, WALL_Z]} tile={6} />
    <FeltBox args={[3.4, 0.05, 0.03]} color={trim} position={[0, 0.06, WALL_Z + 0.035]} />
    {children}
  </group>
);

const Stars: React.FC<{ t: number; pts: [number, number][]; color?: string }> = ({ t, pts, color = "#F2D98C" }) => (
  <>
    {pts.map(([x, y], i) => (
      <TintBall key={i} r={0.012 + (i % 3) * 0.004} color={color} gores={4} position={[x, y + Math.sin(t * 1.5 + i) * 0.004, WALL_Z + 0.03]} />
    ))}
  </>
);

/** A felt sign that pops in at `at` and (optionally) out at `out`. */
const PopSign: React.FC<{ t: number; at: number; out?: number; icon: Icon; r: number; position: V3; bg?: string; fg?: string; text?: string; rotation?: V3 }> = ({ t, at, out, icon, r, position, bg, fg, text, rotation }) => {
  const tt = step12(t);
  const s = pop(tt, at, 0.42) * (out === undefined ? 1 : 1 - clamp01((tt - out) / 0.25));
  const bob = Math.sin((tt - at) * 2.2) * 0.008;
  return <FeltSign icon={icon} r={r} bg={bg} fg={fg} text={text} position={[position[0], position[1] + bob, position[2]]} rotation={rotation} scale={s} />;
};

const BedsideTable: React.FC = () => <FabricModel id="bedside-table-740c6b" size={0.55} fit="y" position={[1.62, -0.55, -0.8]} rotation={[0, -0.35, 0]} repeat={4} />;

const KID_Z = 0.3;
/** The kid in a bedsheet, lying on its back with the head toward the AUDIRA pillow. */
const SleepingKid: React.FC<{ t: number }> = ({ t }) => (
  <group position={[0, qy(0, 0) + 0.035 + Math.sin(t * 1.3) * 0.004, KID_Z]}>
    <FabricModel id="kid-in-a-bedsheet-f9c403" clip="Idle" time={t * 0.35} size={0.78} rotation={[-Math.PI / 2, 0, 0]} repeat={4} />
  </group>
);

// ───────────────────────────────── hook 0–7.7
const Hook: React.FC<{ t: number }> = ({ t }) => {
  const bob = Math.sin(t * 2.4) * 0.012;
  return (
    <group>
      <Room t={t} />
      <BedsideTable />
      <GlassBowl r={0.13} position={[1.62, 0.12, -0.8]} glow={0.1 + 0.08 * Math.sin(t * 3)} />
      <FabricModel id="moon-jellyfish-0fa43c" clip="Swim" time={t} size={0.13} position={[1.62, 0.06 + bob, -0.8]} opacity={0.88} repeat={2} tint="#F4C9D9" />
      <PopSign t={t} at={CUE.noBrain - 0.15} icon="brainX" r={0.07} position={[1.42, 0.2, -0.72]} />
      <PopSign t={t} at={CUE.question - 0.15} icon="question" r={0.07} position={[1.82, 0.2, -0.72]} bg={P.embroidery} fg={P.hud} />
    </group>
  );
};

// ───────────────────────────────── intro 7.7–17.3
const Intro: React.FC<{ t: number }> = ({ t }) => {
  const y = qy(0, 0) + 0.42;
  return (
    <group>
      <Room t={t} />
      <BedsideTable />
      <SleepingKid t={t} />
      <Blanket position={[0, qy(0, 0.4), 0.5]} len={0.55} r={0.17} color="#E9D7C4" />
      <PopSign t={t} at={CUE.iconMakan - 0.1} icon="plate" r={0.075} position={[-0.24, y, 0.05]} />
      <PopSign t={t} at={CUE.iconMain - 0.1} icon="ball" r={0.075} position={[0, y + 0.03, 0.05]} />
      <PopSign t={t} at={CUE.iconBahaya - 0.1} icon="danger" r={0.075} position={[0.24, y, 0.05]} bg="#F6D7C9" fg={P.accent} />
    </group>
  );
};

// ───────────────────────────────── ubur 17.3–33.4
const NIGHT = 22.146;
const HYDRA: V3 = [0.53, 0.04, 0.1];
const TANK = { x: 0.2, y: 0.36, w: 1.25, h: 0.66, d: 0.5, z: 0.05 };
/** Glass aquarium on a felt shelf, with gravel and weed. */
const Aquarium: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <FeltBox args={[1.6, 0.06, 0.66]} color={P.wood} position={[TANK.x, 0.0, TANK.z]} />
    <mesh position={[TANK.x, TANK.y, TANK.z]} renderOrder={1}>
      <boxGeometry args={[TANK.w - 0.02, TANK.h - 0.02, TANK.d - 0.02]} />
      <meshPhysicalMaterial color="#5E9CCB" emissive="#1F4A78" emissiveIntensity={0.25} roughness={0.2} transparent opacity={0.16} depthWrite={false} side={THREE.BackSide} />
    </mesh>
    <mesh position={[TANK.x, TANK.y, TANK.z]} renderOrder={3}>
      <boxGeometry args={[TANK.w, TANK.h, TANK.d]} />
      <meshPhysicalMaterial color="#CFE7F7" roughness={0.05} clearcoat={1} transparent opacity={0.1} depthWrite={false} />
    </mesh>
    {/* felt rim: top and bottom frame */}
    {[0.035, TANK.h + 0.03].map((y, i) =>
      [-1, 1].map((sd) => (
        <React.Fragment key={`${i}${sd}`}>
          <FeltBox args={[TANK.w + 0.03, 0.03, 0.03]} color="#2D5E7A" position={[TANK.x, y, TANK.z + (sd * TANK.d) / 2]} />
          <FeltBox args={[0.03, 0.03, TANK.d]} color="#2D5E7A" position={[TANK.x + (sd * TANK.w) / 2, y, TANK.z]} />
        </React.Fragment>
      )),
    )}
    {Array.from({ length: 22 }, (_, i) => (
      <TintBall key={i} r={0.022 + (i % 4) * 0.005} color={["#E8DDCB", "#C9A57E", "#9EB6C8", "#E7A6B8"][i % 4]} gores={4} position={[TANK.x - TANK.w / 2 + 0.05 + i * 0.054, 0.05, TANK.z - 0.12 + ((i * 7) % 5) * 0.06]} />
    ))}
    {[-0.36, -0.3, 0.2, 0.74].map((x, i) => (
      <mesh key={i} position={[x, 0.16, TANK.z - 0.17]} rotation={[0, 0, Math.sin(t * 1.2 + i) * 0.12]} castShadow>
        <capsuleGeometry args={[0.014, 0.2 + (i % 2) * 0.08, 6, 12]} />
        <TintPlush color="#6F9E62" />
      </mesh>
    ))}
  </group>
);
const Hydra: React.FC<{ t: number }> = ({ t }) => {
  const s = pop(step12(t), CUE.hydra - 0.75, 0.5) * 1.3;
  if (s <= 0.001) return null;
  const sway = Math.sin(t * 1.6) * 0.15;
  const sleepy = ramp(t, 30.5, 32.0);
  return (
    <group position={HYDRA} scale={s}>
      <TintBall r={0.07} color="#8C8890" gores={4} position={[0, -0.01, 0]} scale={[1.3, 0.5, 1]} />
      <mesh position={[0, 0.03, 0]} castShadow>
        <cylinderGeometry args={[0.045, 0.06, 0.06, 24]} />
        <TintPlush color="#8FBF8A" />
      </mesh>
      <mesh position={[0, 0.15, 0]} rotation={[0, 0, sway * 0.3]} castShadow>
        <capsuleGeometry args={[0.032, 0.18, 8, 20]} />
        <TintPlush color="#A9D39A" />
      </mesh>
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        const droop = lerp(0.5, 1.6, sleepy);
        return (
          <group key={i} position={[0, 0.26, 0]} rotation={[0, a, 0]}>
            <mesh position={[0.06, 0.04 - droop * 0.02, 0]} rotation={[0, 0, -droop + Math.sin(t * 2 + i) * 0.12]} castShadow>
              <capsuleGeometry args={[0.009, 0.11, 4, 10]} />
              <TintPlush color="#C3E2B2" />
            </mesh>
          </group>
        );
      })}
    </group>
  );
};

const Ubur: React.FC<{ t: number }> = ({ t }) => {
  const night = t >= NIGHT;
  // day: fast pulse; night: slow pulse
  const rate = night ? 1.3 : 4.2;
  const pulse = Math.sin((t - 17.3) * rate);
  // finger touch 24.6–26.2, late reaction (squash) at 26.4–27.0, droop after "lesu"
  const fIn = ramp(t, 24.55, 25.1) * (1 - ramp(t, 25.7, 26.3));
  const late = Math.sin(clamp01((t - 26.35) / 0.7) * Math.PI);
  const lesu = ramp(t, CUE.lesu - 0.2, CUE.lesu + 0.6);
  const sx = 1 + pulse * (night ? 0.04 : 0.07) + late * 0.12;
  const sy = 1 - pulse * (night ? 0.05 : 0.09) - late * 0.2 - lesu * 0.1;
  const y = 0.34 - lesu * 0.07 + Math.sin(t * 0.9) * 0.01;
  const sunS = 1 - clamp01((step12(t) - NIGHT) / 0.3);
  const moonS = pop(step12(t), NIGHT, 0.45);
  return (
    <Stage floor="#D9C7AE" wall="#2F4E74" trim="#E8DDCB">
      <Stars t={t} pts={[[-0.7, 1.0], [-0.45, 1.15], [0.95, 1.05], [1.1, 0.85], [-0.9, 0.78]]} />
      <Aquarium t={t} />
      <group position={[-0.12, y, 0.05]} rotation={[0, t * 0.15, lesu * 0.35]} scale={[sx, sy, sx]}>
        <FabricModel id="moon-jellyfish-0fa43c" clip={night ? "Idle" : "Swim fast"} time={night ? (t - 17.3) * 0.5 : t - 17.3} size={0.42} opacity={0.88} repeat={2} tint="#F4C9D9" position={[0, -0.18, 0]} />
      </group>
      {/* finger: a felt fingertip on a sleeve dipping in through the open top of the tank */}
      {fIn > 0.001 ? (
        <group position={[-0.1, lerp(1.1, 0.72, fIn), 0.08]}>
          <mesh castShadow>
            <capsuleGeometry args={[0.035, 0.22, 8, 20]} />
            <TintPlush color="#F0C4A4" />
          </mesh>
          <mesh position={[0, 0.22, 0]} castShadow>
            <cylinderGeometry args={[0.07, 0.07, 0.18, 24]} />
            <TintPlush color="#7290B4" />
          </mesh>
        </group>
      ) : null}
      {sunS > 0.001 ? <FeltSign icon="sun" r={0.09} position={[0.42, 0.86, WALL_Z + 0.05]} bg={P.embroidery} fg="#8A5A1C" scale={sunS * pop(step12(t), 17.5, 0.4)} /> : null}
      {night ? <FeltSign icon="moon" r={0.09} position={[0.42, 0.86, WALL_Z + 0.05]} bg="#3B3F6E" fg="#DCE4FF" scale={moonS} /> : null}
      <Hydra t={t} />
      <PopSign t={t} at={CUE.hydra + 0.9} icon="zz" r={0.055} position={[0.66, 0.5, 0.12]} bg="#3B3F6E" fg="#DCE4FF" />
    </Stage>
  );
};

// ───────────────────────────────── tikus 33.4–44.8
const BOX = { w: 0.74, h: 0.3, d: 0.5, x: 0, z: 0.15 };
const CARD = "#C89B6A";
const AlarmClock: React.FC<{ t: number; position: V3 }> = ({ t, position }) => {
  const shake = Math.sin(t * 40) * 0.04;
  const tt = step12(t);
  return (
    <group position={position} rotation={[0, -0.3, shake]}>
      <mesh rotation={[Math.PI / 2, 0, 0]} position={[0, 0.1, 0]} castShadow>
        <cylinderGeometry args={[0.08, 0.08, 0.05, 32]} />
        <TintPlush color={P.accent} />
      </mesh>
      <FeltSign icon="clock" r={0.07} position={[0, 0.1, 0.026]} bg="#FAF1E2" fg={P.hud} />
      <mesh position={[0, 0.1, 0.045]} rotation={[0, 0, -tt * 9]}>
        <boxGeometry args={[0.008, 0.06, 0.006]} />
        <meshStandardMaterial color={P.hud} />
      </mesh>
      <mesh position={[0, 0.1, 0.046]} rotation={[0, 0, -tt * 1.2]}>
        <boxGeometry args={[0.01, 0.04, 0.006]} />
        <meshStandardMaterial color={P.hud} />
      </mesh>
      {[-1, 1].map((sd) => (
        <TintBall key={sd} r={0.03} color={P.embroidery} gores={4} position={[sd * 0.055, 0.19, 0]} />
      ))}
      {[-1, 1].map((sd) => (
        <mesh key={`l${sd}`} position={[sd * 0.05, 0.02, 0]} castShadow>
          <cylinderGeometry args={[0.01, 0.012, 0.05, 10]} />
          <TintPlush color={P.hud} />
        </mesh>
      ))}
    </group>
  );
};

const Tikus: React.FC<{ t: number }> = ({ t }) => {
  const base = 0.0;
  const shrink = lerp(1, 0.7, ramp(t, CUE.menyusut - 0.1, CUE.menyusut + 0.55));
  const plate = pop(step12(t), CUE.makan - 0.15, 0.45);
  const arrow = ramp(t, CUE.makan + 0.1, CUE.makan + 1.0);
  const tired = ramp(t, 37.5, 39.0);
  return (
    <Stage floor="#E8DDCB" wall="#BFD9C9" trim="#86A08B">
      {/* lab shelf with felt flasks on the wall */}
      <FeltBox args={[1.4, 0.04, 0.16]} color={P.wood} position={[0, 0.78, WALL_Z + 0.1]} />
      {([[-0.5, "#E7A6B8"], [-0.32, "#9EC5E8"], [0.36, "#F2C35C"], [0.52, "#A9D39A"]] as [number, string][]).map(([x, c], i) => (
        <group key={i} position={[x, 0.8, WALL_Z + 0.1]}>
          <TintBall r={0.05} color={c} gores={4} position={[0, 0.05, 0]} />
          <mesh position={[0, 0.12, 0]}>
            <cylinderGeometry args={[0.016, 0.02, 0.06, 12]} />
            <TintPlush color="#EDE6DA" />
          </mesh>
        </group>
      ))}
      <group position={[BOX.x, base, BOX.z]}>
        {/* wire cage roof: arches over the open box */}
        {[-0.2, -0.1, 0, 0.1, 0.2].map((z) => (
          <mesh key={z} position={[0, BOX.h, z]}>
            <torusGeometry args={[BOX.w / 2, 0.006, 6, 48, Math.PI]} />
            <meshStandardMaterial color="#B8BCC6" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {[0.35, 0.9, 1.57, 2.24, 2.79].map((a) => (
          <mesh key={a} position={[(Math.cos(a) * BOX.w) / 2, BOX.h + (Math.sin(a) * BOX.w) / 2, 0]} rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.005, 0.005, 0.42, 6]} />
            <meshStandardMaterial color="#B8BCC6" metalness={0.6} roughness={0.35} />
          </mesh>
        ))}
        {/* open-front shoebox: floor, back wall, side walls */}
        <FeltBox args={[BOX.w, 0.02, BOX.d]} color={CARD} position={[0, 0.01, 0]} />
        <FeltBox args={[BOX.w, BOX.h, 0.02]} color={CARD} position={[0, BOX.h / 2, -BOX.d / 2]} />
        <FeltBox args={[0.02, BOX.h, BOX.d]} color="#B8875A" position={[-BOX.w / 2, BOX.h / 2, 0]} />
        <FeltBox args={[0.02, BOX.h, BOX.d]} color="#B8875A" position={[BOX.w / 2, BOX.h / 2, 0]} />
        <FeltCard icon="text" text="AUDIRA SAINS · LAB" w={0.46} h={0.07} position={[0, BOX.h - 0.06, -BOX.d / 2 + 0.012]} bg="#FAF1E2" fg={P.hud} rim={P.embroidery} />
        <group position={[-0.12, 0.02, 0.06]} rotation={[tired * 0.08, 0.5, 0]} scale={shrink}>
          <FabricModel id="rat-base" clip="Idle" time={(t - 33.4) * lerp(0.6, 0.25, tired)} size={0.24} repeat={3} tint="#B9AFA8" />
        </group>
        <AlarmClock t={t} position={[0.2, 0.02, -0.05]} />
        {plate > 0.001 ? (
          <group position={[-0.03, 0.03, 0.17]} scale={plate}>
            <mesh castShadow receiveShadow>
              <cylinderGeometry args={[0.065, 0.055, 0.015, 32]} />
              <TintPlush color="#FAF1E2" />
            </mesh>
            {[[-0.02, 0.01], [0.022, -0.012], [0.005, 0.025]].map(([x, z], i) => (
              <TintBall key={i} r={0.016} color={i === 1 ? "#86A08B" : FELT.rose} gores={4} position={[x, 0.018, z]} />
            ))}
          </group>
        ) : null}
        {arrow > 0.001 ? (
          <group position={[0.07, 0.06 + arrow * 0.12, 0.17]} scale={arrow}>
            <mesh castShadow>
              <boxGeometry args={[0.02, 0.1, 0.02]} />
              <TintPlush color={P.accent} />
            </mesh>
            <mesh position={[0, 0.07, 0]} castShadow>
              <coneGeometry args={[0.035, 0.05, 4]} />
              <TintPlush color={P.accent} />
            </mesh>
          </group>
        ) : null}
      </group>
    </Stage>
  );
};

// ───────────────────────────────── burung 44.8–54.55
const Hawk: React.FC<{ t: number }> = ({ t }) => {
  const k = clamp01((t - (CUE.bahaya - 0.3)) / 2.6);
  const shape = React.useMemo(() => {
    const s = new THREE.Shape();
    s.moveTo(0, 0.05);
    s.quadraticCurveTo(0.12, 0.09, 0.32, 0.02);
    s.lineTo(0.16, -0.01);
    s.lineTo(0.05, -0.08);
    s.lineTo(0, -0.05);
    s.lineTo(-0.05, -0.08);
    s.lineTo(-0.16, -0.01);
    s.lineTo(-0.32, 0.02);
    s.quadraticCurveTo(-0.12, 0.09, 0, 0.05);
    return s;
  }, []);
  if (k <= 0 || k >= 1) return null;
  const flap = 1 + Math.sin(t * 9) * 0.12;
  return (
    <mesh position={[lerp(-1.4, 1.4, k), 0.78 + Math.sin(k * Math.PI) * 0.08, WALL_Z + 0.04]} scale={[1.3, 1.3 * flap, 1]}>
      <shapeGeometry args={[shape]} />
      <meshBasicMaterial color="#0E0A14" transparent opacity={0.7 * Math.sin(k * Math.PI)} />
    </mesh>
  );
};

const Burung: React.FC<{ t: number }> = ({ t }) => {
  const look = ramp(t, CUE.bahaya, CUE.bahaya + 0.6) * (1 - ramp(t, 53.2, 54));
  const halves = pop(step12(t), CUE.setengahOtak - 0.1, 0.5);
  return (
    <Stage floor="#5E7A52" wall="#3A4475" trim="#2D2236">
      <Stars t={t} pts={[[-0.6, 0.95], [-0.3, 1.1], [0.0, 0.92], [0.9, 1.0], [1.05, 0.7], [-0.85, 0.62]]} />
      <FeltSign icon="moon" r={0.11} position={[-0.42, 0.78, WALL_Z + 0.05]} bg="#3B3F6E" fg="#DCE4FF" />
      {/* felt tree: trunk on the grass, branch reaching left */}
      <mesh position={[0.84, 0.24, -0.06]} castShadow>
        <cylinderGeometry args={[0.04, 0.06, 0.5, 16]} />
        <TintPlush color="#5A3D2B" />
      </mesh>
      <TintBall r={0.2} color="#4F7A48" gores={6} position={[0.9, 0.62, -0.12]} scale={[1.2, 0.9, 0.8]} />
      {[-0.4, 0.15, 0.6].map((x, i) => (
        <TintBall key={i} r={0.07} color="#6F9E62" gores={4} position={[x, 0.04, 0.3 - i * 0.1]} scale={[1.5, 0.7, 1]} />
      ))}
      <group position={[0.3, 0.42, -0.06]}>
        <mesh rotation={[0, 0, Math.PI / 2 + 0.06]} castShadow receiveShadow>
          <capsuleGeometry args={[0.028, 1.0, 8, 20]} />
          <TintPlush color="#6B4A35" />
        </mesh>
        {[-0.35, 0.42].map((x, i) => (
          <TintBall key={i} r={0.05} color="#7FA06E" gores={4} position={[x, 0.04, 0.02]} scale={[1.4, 0.7, 0.8]} />
        ))}
      </group>
      <group position={[0.35, 0.445, -0.03]} rotation={[0, look * -0.6, 0]}>
        <FabricModel id="owl-base" clip="Idle" time={(t - 44.8) * 0.6} size={0.26} repeat={3} />
      </group>
      <PopSign t={t} at={CUE.satuMata - 0.1} icon="eyeClosed" r={0.06} position={[0.17, 0.64, 0.04]} bg="#3B3F6E" fg="#DCE4FF" />
      <PopSign t={t} at={CUE.satuMata + 0.25} icon="eyeOpen" r={0.06} position={[0.53, 0.64, 0.04]} bg={P.embroidery} fg={P.hud} />
      {halves > 0.001 ? (
        <group position={[0.35, 0.29, 0.08]} scale={halves}>
          <mesh position={[-0.006, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
            <sphereGeometry args={[0.085, 32, 20, 0, Math.PI]} />
            <TintPlush color="#F2C35C" />
          </mesh>
          <mesh position={[0.006, 0, 0]} rotation={[0, 0, -Math.PI / 2]} castShadow>
            <sphereGeometry args={[0.085, 32, 20, 0, Math.PI]} />
            <TintPlush color="#6E8FD0" />
          </mesh>
          <FeltSign icon="text" text="ON" r={0.03} position={[-0.11, 0.07, 0.03]} bg="#F2C35C" fg={P.hud} />
          <FeltSign icon="zz" r={0.03} position={[0.11, 0.07, 0.03]} bg="#6E8FD0" fg="#FAF1E2" />
        </group>
      ) : null}
      <Hawk t={t} />
    </Stage>
  );
};

// ───────────────────────────────── otak 54.55–65.85
const BRAIN: V3 = [-0.05, 0.32, 0.1];
const BR = { rx: 0.1, ry: 0.125, rz: 0.18 };
const LENS: V3 = [0.4, 0.33, 0.12];
const BUCKET: V3 = [0.62, 0, 0.24];

/** Folds of one felt hemisphere: sinuous cords laid over the top and around the outer side. */
const gyriCurves = (side: number) => {
  const out: THREE.CatmullRomCurve3[] = [];
  const put = (dx: number, dy: number, dz: number) => new THREE.Vector3(dx * BR.rx * 1.01, dy * BR.ry * 1.01, dz * BR.rz * 1.01);
  for (let i = 0; i < 6; i++) {
    const b = 0.22 + i * 0.135;
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 28; j++) {
      const a = lerp(-1.45, 1.45, j / 28);
      const dx = Math.min(0.97, b + 0.07 * Math.sin(a * 6 + i * 1.7));
      const rest = Math.sqrt(1 - dx * dx);
      pts.push(put(side * dx, rest * Math.cos(a), rest * Math.sin(a)));
    }
    out.push(new THREE.CatmullRomCurve3(pts));
  }
  for (const h of [-0.62, -0.38, -0.12]) {
    const pts: THREE.Vector3[] = [];
    for (let j = 0; j <= 24; j++) {
      const c = lerp(-1.25, 1.25, j / 24);
      const dy = h + 0.07 * Math.sin(c * 6 + h * 9);
      const rest = Math.sqrt(1 - dy * dy);
      pts.push(put(side * rest * Math.cos(c), dy, rest * Math.sin(c)));
    }
    out.push(new THREE.CatmullRomCurve3(pts));
  }
  return out;
};

/** A stuffed felt brain: two hemispheres with corded folds, cerebellum and stem. */
const FeltBrain: React.FC<{ t: number }> = ({ t }) => {
  const curves = React.useMemo(() => [-1, 1].map((sd) => gyriCurves(sd)), []);
  const breathe = 1 + Math.sin(t * 1.4) * 0.015;
  return (
    <group position={BRAIN} rotation={[0.08, -0.75, 0]} scale={breathe}>
      {[-1, 1].map((sd, k) => (
        <group key={sd} position={[sd * (BR.rx * 0.95 + 0.006), 0, 0]}>
          <mesh scale={[BR.rx, BR.ry, BR.rz]} castShadow receiveShadow>
            <sphereGeometry args={[1, 48, 32]} />
            <TintPlush color="#EBA9BC" />
          </mesh>
          {curves[k].map((c, i) => (
            <mesh key={i} castShadow>
              <tubeGeometry args={[c, 64, 0.013, 8, false]} />
              <TintPlush color="#D88AA2" />
            </mesh>
          ))}
        </group>
      ))}
      <TintBall r={0.075} color="#D98FA6" gores={10} position={[0, -0.09, -0.14]} scale={[1.5, 0.75, 0.9]} />
      <mesh position={[0, -0.16, -0.07]} rotation={[0.35, 0, 0]} castShadow>
        <capsuleGeometry args={[0.03, 0.1, 8, 16]} />
        <TintPlush color="#E9B7C4" />
      </mesh>
    </group>
  );
};

/** Felt wash tub with water and soap bubbles. */
const WashTub: React.FC<{ t: number }> = ({ t }) => {
  const foam = ramp(t, CUE.limbah - 0.6, CUE.limbah + 0.6);
  return (
    <group position={[BRAIN[0], 0, BRAIN[2]]}>
      <mesh position={[0, 0.085, 0]} castShadow receiveShadow>
        <cylinderGeometry args={[0.27, 0.23, 0.17, 48, 1, true]} />
        <meshPhysicalMaterial color="#7FB3D9" roughness={0.9} sheen={0.5} sheenColor="#ffffff" side={THREE.DoubleSide} />
      </mesh>
      <mesh position={[0, 0.17, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <torusGeometry args={[0.27, 0.018, 12, 64]} />
        <TintPlush color="#5A8FBF" />
      </mesh>
      <mesh position={[0, 0.13, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[0.255, 48]} />
        <meshPhysicalMaterial color="#9ED0EE" emissive="#2F6FA8" emissiveIntensity={0.15} roughness={0.15} clearcoat={1} transparent opacity={0.8} />
      </mesh>
      {Array.from({ length: 12 }, (_, i) => {
        const a = (i / 12) * Math.PI * 2 + 0.3;
        const r = 0.2 + (i % 3) * 0.02;
        return <TintBall key={i} r={0.022 + (i % 3) * 0.01} color="#F7FBFF" gores={4} position={[Math.cos(a) * r, 0.15 + Math.sin(t * 2 + i) * 0.008, Math.sin(a) * r]} />;
      })}
      {foam > 0
        ? Array.from({ length: 5 }, (_, i) => {
            const u = (((t - CUE.limbah) * 0.35 + i / 5) % 1 + 1) % 1;
            return <TintBall key={`f${i}`} r={0.016 * foam} color="#F7FBFF" gores={4} position={[-0.12 + i * 0.06, 0.2 + u * 0.5, 0.12]} />;
          })
        : null}
      <FeltCard icon="text" text="CUCI OTAK" w={0.2} h={0.05} position={[0, 0.08, 0.262]} bg="#FAF1E2" fg={P.hud} rim={P.embroidery} />
    </group>
  );
};

const Otak: React.FC<{ t: number }> = ({ t }) => {
  const lens = pop(step12(t), 59.9, 0.5);
  const gap = lerp(0.07, 0.105, ramp(t, 60.3, 62.6));
  const ch = Math.max(0.006, gap - 0.06);
  const flow = clamp01((t - (CUE.limbah - 0.5)) / 0.6);
  const curve = React.useMemo(
    () =>
      new THREE.CatmullRomCurve3([
        new THREE.Vector3(LENS[0] + 0.04, LENS[1] + 0.06, LENS[2] + 0.03),
        new THREE.Vector3(LENS[0] + 0.045, LENS[1] - 0.1, LENS[2] + 0.03),
        new THREE.Vector3(LENS[0] + 0.11, 0.13, LENS[2] + 0.08),
        new THREE.Vector3(BUCKET[0], 0.14, BUCKET[2]),
      ]),
    [],
  );
  return (
    <Stage floor="#E8DDCB" wall="#BFD8E6" trim="#7FB3D9">
      {/* laundry wall: a felt washing line with two pegged socks */}
      <mesh position={[0, 0.88, WALL_Z + 0.08]} rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[0.004, 0.004, 1.6, 6]} />
        <TintPlush color="#EDE6DA" />
      </mesh>
      {[[-0.5, "#F2C35C"], [-0.3, "#E7A6B8"], [0.55, "#A9D39A"]].map(([x, c], i) => (
        <FeltBox key={i} args={[0.09, 0.15, 0.015]} color={c as string} position={[x as number, 0.8, WALL_Z + 0.08]} rotation={[0, 0, Math.sin(t * 1.1 + i) * 0.05]} />
      ))}
      <WashTub t={t} />
      <FeltBrain t={t} />
      {lens > 0.001 ? (
        <group scale={lens}>
          {/* stand */}
          <mesh position={[LENS[0], (LENS[1] - 0.15) / 2, LENS[2] - 0.02]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, LENS[1] - 0.15, 10]} />
            <TintPlush color={P.wood} />
          </mesh>
          <group position={LENS}>
            <mesh rotation={[0, 0, 0]} castShadow>
              <torusGeometry args={[0.15, 0.018, 12, 64]} />
              <TintPlush color="#E2B65A" />
            </mesh>
            <mesh position={[0, 0, -0.012]}>
              <circleGeometry args={[0.15, 48]} />
              <meshPhysicalMaterial color="#F6D9E0" roughness={0.95} sheen={0.6} sheenColor="#ffffff" />
            </mesh>
            {/* cleaning channels between the cells widen */}
            {[-1, 1].map((sd) => (
              <React.Fragment key={sd}>
                <mesh position={[(sd * gap) / 2, 0, -0.004]}>
                  <boxGeometry args={[ch, 2 * gap + 0.06, 0.006]} />
                  <TintPlush color="#6FA3E0" />
                </mesh>
                <mesh position={[0, (sd * gap) / 2, -0.004]}>
                  <boxGeometry args={[2 * gap + 0.06, ch, 0.006]} />
                  <TintPlush color="#6FA3E0" />
                </mesh>
              </React.Fragment>
            ))}
            {Array.from({ length: 9 }, (_, i) => {
              const x = (i % 3) - 1, y = Math.floor(i / 3) - 1;
              return <TintBall key={i} r={0.03} color={i % 2 ? "#D98FA6" : "#E7A6B8"} gores={6} position={[x * gap, y * gap, 0.012]} />;
            })}
          </group>
        </group>
      ) : null}
      {/* waste bucket */}
      <group position={BUCKET} scale={lens}>
        <mesh position={[0, 0.06, 0]} castShadow receiveShadow>
          <cylinderGeometry args={[0.065, 0.055, 0.12, 32, 1, true]} />
          <meshPhysicalMaterial color="#8C8890" roughness={0.9} side={THREE.DoubleSide} />
        </mesh>
        <FeltCard icon="text" text="LIMBAH" w={0.12} h={0.04} position={[0, 0.06, 0.068]} bg="#FAF1E2" fg={P.hud} rim="#8C8890" />
      </group>
      {flow > 0 ? (
        <>
          <mesh>
            <tubeGeometry args={[curve, 60, 0.008 * flow, 8, false]} />
            <meshPhysicalMaterial color="#6FA3E0" roughness={0.5} sheen={0.6} sheenColor="#ffffff" transparent opacity={0.85} />
          </mesh>
          {Array.from({ length: 6 }, (_, i) => {
            const u = (((t - CUE.limbah) * 0.22 + i / 6) % 1 + 1) % 1;
            const p = curve.getPointAt(u);
            const show = t > CUE.amiloid - 0.4 || i < 3;
            return show ? <TintBall key={i} r={0.014} color="#6E6A72" gores={4} position={[p.x, p.y, p.z + 0.01]} /> : null;
          })}
        </>
      ) : null}
    </Stage>
  );
};

// ───────────────────────────────── ingatan 65.85–85.98
const SCREEN: V3 = [-0.6, 0, 0.12];
const RACK: V3 = [-0.05, 0, 0.12];
const BOARD: V3 = [0.5, 0, 0.12];
const REEL: Icon[] = ["sun", "book", "plate", "ball", "moon"];
const Ingatan: React.FC<{ t: number }> = ({ t }) => {
  const tt = step12(t);
  const sy = 0, ry = 0, by = 0;
  const frame = tt < CUE.putarUlang - 0.3 ? "moon" : REEL[Math.floor((tt - CUE.putarUlang) / 0.8) % REEL.length];
  const rewind = tt > CUE.putarUlang - 0.3 && tt < 75;
  return (
    <Stage floor="#D9C7AE" wall="#E9D9BC" trim="#B5875B">
      {/* memory library: two felt shelves of stored books on the back wall */}
      {[0.6, 0.92].map((y, row) => (
        <group key={row} position={[0, y, WALL_Z + 0.1]}>
          <FeltBox args={[1.7, 0.035, 0.16]} color={P.wood} />
          {Array.from({ length: 14 }, (_, i) => (
            <FeltBox key={i} args={[0.05, 0.14 + ((i * 5 + row) % 3) * 0.025, 0.11]} color={["#7290B4", "#E7A6B8", "#F2C35C", "#86A08B", "#C98A73"][(i + row * 2) % 5]} position={[-0.78 + i * 0.12, 0.09 + ((i * 5 + row) % 3) * 0.012, 0]} />
          ))}
        </group>
      ))}
      {/* fabric movie screen on two posts */}
      <group position={[SCREEN[0], sy, SCREEN[2]]}>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.2, 0.17, -0.02]} castShadow>
            <cylinderGeometry args={[0.012, 0.014, 0.34, 10]} />
            <TintPlush color={P.wood} />
          </mesh>
        ))}
        <FeltCard icon={frame as Icon} w={0.34} h={0.24} position={[0, 0.24, 0]} bg={frame === "moon" ? "#3B3F6E" : "#FAF1E2"} fg={frame === "moon" ? "#DCE4FF" : P.hud} rim="#2D2236" />
        {rewind ? <FeltSign icon="text" text="◀◀" r={0.035} position={[0.14, 0.33, 0.02]} bg={P.accent} fg="#FAF1E2" /> : null}
      </group>
      {/* drawer rack: four plush drawers */}
      <group position={[RACK[0], ry, RACK[2]]}>
        <FeltBox args={[0.26, 0.36, 0.18]} color={P.wood} position={[0, 0.18, -0.02]} />
        {[0, 1, 2, 3].map((i) => (
          <group key={i} position={[0, 0.05 + i * 0.085, 0.075]}>
            <FeltBox args={[0.22, 0.07, 0.02]} color={i % 2 ? "#7290B4" : "#E8DDCB"} />
            <TintBall r={0.012} color={P.embroidery} gores={4} position={[0, 0, 0.016]} />
          </group>
        ))}
        <FeltCard icon="text" text="INGATAN" w={0.2} h={0.05} position={[0, 0.41, -0.02]} bg="#FAF1E2" fg={P.hud} rim={P.embroidery} />
      </group>
      {/* memory cards fly from the screen into the drawers */}
      {[0, 1, 2, 3].map((i) => {
        const k = clamp01((tt - (CUE.simpan - 0.2 + i * 0.4)) / 0.9);
        if (k <= 0 || k >= 1) return null;
        const a: V3 = [SCREEN[0], sy + 0.24, SCREEN[2] + 0.05];
        const b: V3 = [RACK[0], ry + 0.05 + (3 - i) * 0.085, RACK[2] + 0.1];
        const e = glide(k);
        return (
          <FeltCard key={i} icon={REEL[i]} w={0.08} h={0.06} position={[lerp(a[0], b[0], e), lerp(a[1], b[1], e) + Math.sin(e * Math.PI) * 0.12, lerp(a[2], b[2], e)]} rotation={[0, 0, (1 - e) * 0.6]} scale={1 - 0.4 * e} />
        );
      })}
      {/* cork theory board with three crossed-out notes */}
      <group position={[BOARD[0], by, BOARD[2]]}>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.17, 0.12, -0.03]} rotation={[0.12, 0, 0]} castShadow>
            <cylinderGeometry args={[0.01, 0.012, 0.26, 8]} />
            <TintPlush color={P.wood} />
          </mesh>
        ))}
        <FeltBox args={[0.42, 0.3, 0.02]} color="#B5875B" position={[0, 0.26, 0]} />
        {[0, 1, 2].map((i) => {
          const x = (i - 1) * 0.13;
          const xk = pop(tt, 77.5 + i * 0.8, 0.35);
          return (
            <group key={i} position={[x, 0.26 + (i === 1 ? 0.03 : -0.02), 0.014]} rotation={[0, 0, (i - 1) * 0.08]}>
              <FeltCard icon="text" text={`TEORI\n${i + 1}`} w={0.11} h={0.11} d={0.006} bg={["#F6E3A8", "#CFE3F2", "#F6D7C9"][i]} fg={P.hud} rim="#EDE6DA" />
              {xk > 0.001
                ? [-1, 1].map((sd) => (
                    <mesh key={sd} position={[0, 0, 0.012]} rotation={[0, 0, sd * 0.78]} scale={[1, xk, 1]}>
                      <boxGeometry args={[0.018, 0.15, 0.008]} />
                      <TintPlush color={P.accent} />
                    </mesh>
                  ))
                : null}
            </group>
          );
        })}
        <FeltCard icon="text" text="KENAPA TIDUR?" w={0.3} h={0.045} position={[0, 0.44, 0.012]} bg="#FAF1E2" fg={P.hud} rim={P.embroidery} />
      </group>
    </Stage>
  );
};

// ───────────────────────────────── payoff 85.98–95.3, outro 95.3–98.5
const Payoff: React.FC<{ t: number }> = ({ t }) => {
  const cover = lerp(0.45, 1.0, ramp(t, 90.8, 93.2));
  const pull = ramp(t, 90.8, 93.2);
  const b = bearAt(t);
  const bx = 0.56, bz = lerp(0.36, 0.2, pull);
  const s = {
    ...b,
    pos: [bx, b.pos[1], bz] as V3,
    yaw: -0.5,
    armL: [lerp(-0.4, -1.4, pull), 0.3] as [number, number],
    armR: [lerp(-0.4, -1.4, pull), -0.3] as [number, number],
    press: 1,
  };
  return (
    <group>
      <Room t={t} />
      <BedsideTable />
      <SleepingKid t={t} />
      <Blanket position={[0, qy(0, 0.55), 0.55]} len={0.75} r={0.17} cover={cover} color="#E9D7C4" />
      <PlushBear s={s} t={t} baseY={qy(bx, bz) - 0.004} />
      <PopSign t={t} at={CUE.bersih + 0.2} icon="zz" r={0.06} position={[0.28, qy(0, -0.3) + 0.36, -0.3]} bg="#3B3F6E" fg="#DCE4FF" />
    </group>
  );
};

export const SCENES: Record<SceneId, React.FC<{ t: number }>> = {
  hook: Hook,
  intro: Intro,
  ubur: Ubur,
  tikus: Tikus,
  burung: Burung,
  otak: Otak,
  ingatan: Ingatan,
  payoff: Payoff,
  outro: Payoff,
};
