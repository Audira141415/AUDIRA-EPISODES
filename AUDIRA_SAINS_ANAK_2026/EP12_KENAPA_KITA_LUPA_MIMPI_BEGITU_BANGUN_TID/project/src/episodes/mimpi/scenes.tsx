// EP12 "Kenapa Kita Lupa Mimpi Begitu Bangun Tidur" — one felt diorama + camera pose per scene (multi-scene director, see MimpiFilm.tsx).
// hook · brain · many · inertia · twins · mouse · hoop · book · outro. Every camera moves; poses step on twos (st()).
import React from "react";
import * as THREE from "three";
import type { FilmShot } from "../../core/scene/FilmScene.tsx";
import { mulberry32 } from "../../kits/feltcraft/core/motion";
import { CONE, CYL, Fuzzy, SPHERE } from "../../kits/feltcraft/scene/Fuzzy";
import {
  Backdrop, Badge, CREAM, Carrier, Fox, FeltModel, GOLD, Lights, OAT, P, PINK, Pin, Ply, Pompom, RED, RUST,
  Spool, StitchFrame, TEAL, Table, TextPatch, felt, solveTargetY,
} from "./felt.tsx";
import { lerp, lerp3, pop, ramp, smooth, st, type SceneId, type V3 } from "./timeline.ts";

export type SceneOut = { node: React.ReactNode; shot: FilmShot; bg: string; fog: [string, number, number] };

const NIGHT = "#7B78C4";
const LAV = "#B9A6E6";
const ORANGE = "#E8833A";
const WOOD = "#A8754A";
const WOOD_LT = "#C8925E";
const FOG: [string, number, number] = ["#8E86B5", 14, 42];
// warm dark haze: the far wall sinks toward a darker tone than the lit subject
const fogOf = (c: string): [string, number, number] => [shade(c, 0.62), 6, 24];

const GLB = {
  clock: "prop/wall-clock-0c555c",
  bedside: "prop/bedside-table-740c6b",
  shelf: "ultra/bookshelf-5e881a",
  lamp: "ultra/floor-lamp-f0ba3f",
  book: "ultra/lefthand-item-30f012",
  house: "two-story-house-40f6dc",
};

const BOX = new THREE.BoxGeometry(1, 1, 1);
const roundCache = new Map<string, THREE.ExtrudeGeometry>();
/** Rounded felt slab in the XY plane, centred, depth d. */
const roundGeo = (w: number, h: number, r: number, d: number) => {
  const key = [w, h, r, d].map((v) => v.toFixed(3)).join(",");
  let g = roundCache.get(key);
  if (g) return g;
  const s = new THREE.Shape();
  const x = -w / 2, y = -h / 2;
  s.moveTo(x + r, y);
  s.lineTo(x + w - r, y);
  s.quadraticCurveTo(x + w, y, x + w, y + r);
  s.lineTo(x + w, y + h - r);
  s.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  s.lineTo(x + r, y + h);
  s.quadraticCurveTo(x, y + h, x, y + h - r);
  s.lineTo(x, y + r);
  s.quadraticCurveTo(x, y, x + r, y);
  g = new THREE.ExtrudeGeometry(s, { depth: d, bevelEnabled: false, curveSegments: 8 });
  g.translate(0, 0, -d / 2);
  roundCache.set(key, g);
  return g;
};

const shade = (c: string, f: number) => new THREE.Color(c).multiplyScalar(f).getStyle();

// ───────────────────────────── shared felt props
const Set: React.FC<{ target: V3; back: string; wallZ?: number; floor?: string; keyPos?: V3; keyI?: number; span?: number; hemi?: number; carrier?: boolean; children?: React.ReactNode }> = ({
  target, back, wallZ = -3, floor = OAT, keyPos, keyI, span, hemi = 0.65, carrier = true, children,
}) => (
  <group>
    {/* wall a shade darker than the scene colour so the lit subject separates from it */}
    <Backdrop color={shade(back, 0.6)} z={wallZ} x={target[0]} />
    <Table x={target[0]} color={floor} />
    {carrier && <Carrier z={1.9} x0={target[0] - 9} x1={target[0] + 9} />}
    {children}
    <Lights target={target} keyPos={keyPos} keyI={keyI} span={span} hemi={hemi} />
    {/* warm subject key: falls off before the wall */}
    <pointLight position={[target[0] - 1.2, target[1] + 1.8, target[2] + 2.4]} intensity={3.2} distance={5} color="#FFC890" />
    {/* back rim: lights the subject's edges, the wall only receives it from behind */}
    <directionalLight position={[target[0] + 1.8, target[1] + 3.2, target[2] - 4]} intensity={2.4} color="#FFD9A8" />
  </group>
);

/** Opaque felt patch with a running-stitch frame; children sit on its front face. */
const Patch: React.FC<{ w: number; h: number; color: string; stitch?: string; d?: number; position?: V3; rotation?: V3; scale?: number; children?: React.ReactNode }> = ({
  w, h, color, stitch = CREAM, d = 0.05, position, rotation, scale = 1, children,
}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={roundGeo(w, h, Math.min(w, h) * 0.22, d)} material={felt(color, 1)} castShadow receiveShadow />
    <group position={[0, 0, d / 2 + 0.004]}>
      <StitchFrame w={w} h={h} color={stitch} step={0.06} r={0.009} inset={0.05} />
    </group>
    <group position={[0, 0, d / 2 + 0.01]}>{children}</group>
  </group>
);

const Fish: React.FC<{ position?: V3; color?: string; s?: number; rot?: number }> = ({ position, color = ORANGE, s = 1, rot = 0 }) => (
  <group position={position} scale={s} rotation={[0, 0, rot]}>
    <Fuzzy geometry={SPHERE} color={color} scale={[0.16, 0.1, 0.045]} shells={2} spacing={0.04} />
    <mesh geometry={CONE} position={[-0.2, 0, 0]} rotation={[0, 0, -Math.PI / 2]} scale={[0.08, 0.1, 0.025]} material={felt(color, 1)} />
    <mesh position={[0.09, 0.03, 0.045]} material={felt("#2E1C12", 1)}>
      <sphereGeometry args={[0.016, 10, 8]} />
    </mesh>
  </group>
);

const Cloud: React.FC<{ position?: V3; s?: number; color?: string }> = ({ position, s = 1, color = CREAM }) => (
  <group position={position} scale={s}>
    {([[-0.08, 0, 0.07], [0, 0.04, 0.09], [0.08, 0, 0.07]] as const).map(([x, y, r], i) => (
      <Fuzzy key={i} geometry={SPHERE} color={color} position={[x, y, 0]} scale={[r, r, r * 0.5]} shells={2} spacing={0.05} />
    ))}
  </group>
);

/** Lavender dream patch: felt fish swimming between pompom clouds. */
const DreamCard: React.FC<{ position?: V3; scale?: number; t: number; w?: number; h?: number }> = ({ position, scale = 1, t, w = 0.9, h = 0.68 }) => {
  const q = st(t);
  return (
    <Patch w={w} h={h} color={LAV} position={position} scale={scale}>
      <Cloud position={[-0.22, 0.17, 0]} s={0.9} />
      <Cloud position={[0.24, 0.2, 0]} s={0.7} />
      <Fish position={[0.02 + Math.sin(q * 2) * 0.06, -0.08, 0.02]} rot={Math.sin(q * 3) * 0.12} />
      <Pompom position={[0.3, -0.24, 0]} color={GOLD} r={0.04} />
    </Patch>
  );
};

const Bed: React.FC<{ x: number; z: number; w?: number; l?: number; quilt?: string[]; rotY?: number; s?: number; y?: number }> = ({
  x, z, w = 1.0, l = 1.6, quilt = [TEAL, GOLD, PINK, CREAM], rotY = 0, s = 1, y = 0,
}) => {
  const cols = 3, rows = 4;
  const pw = w / cols, pl = (l * 0.72) / rows;
  return (
    <group position={[x, y, z]} rotation={[0, rotY, 0]} scale={s}>
      <mesh geometry={BOX} position={[0, 0.11, 0]} scale={[w + 0.08, 0.22, l + 0.08]} material={felt(WOOD, 2)} castShadow receiveShadow />
      <mesh geometry={BOX} position={[0, 0.27, 0]} scale={[w, 0.1, l]} material={felt(CREAM, 2)} castShadow receiveShadow />
      {Array.from({ length: cols * rows }, (_, i) => {
        const c = i % cols, r = Math.floor(i / cols);
        return (
          <mesh key={i} geometry={BOX} position={[-w / 2 + pw * (c + 0.5), 0.335, l / 2 - pl * (r + 0.5)]} scale={[pw - 0.012, 0.03, pl - 0.012]} material={felt(quilt[(c + r) % quilt.length], 1)} receiveShadow castShadow />
        );
      })}
      <Fuzzy geometry={SPHERE} color={CREAM} position={[0, 0.37, -l / 2 + 0.2]} scale={[w * 0.38, 0.07, 0.15]} shells={2} spacing={0.04} />
      <mesh geometry={BOX} position={[0, 0.4, -l / 2 - 0.05]} scale={[w + 0.12, 0.8, 0.07]} material={felt(WOOD, 2)} castShadow receiveShadow />
      <Pompom position={[-w / 2, 0.8, -l / 2 - 0.05]} color={GOLD} r={0.06} />
      <Pompom position={[w / 2, 0.8, -l / 2 - 0.05]} color={GOLD} r={0.06} />
    </group>
  );
};

const Window: React.FC<{ position: V3; w: number; h: number; pane: string; children?: React.ReactNode; emissive?: number }> = ({ position, w, h, pane, children, emissive = 0 }) => {
  const fr = felt(WOOD, 1);
  const b = 0.07;
  return (
    <group position={position}>
      <mesh geometry={BOX} scale={[w, h, 0.02]}>
        <meshStandardMaterial color={pane} roughness={1} emissive={pane} emissiveIntensity={emissive} />
      </mesh>
      {[
        [0, h / 2, w + b, b],
        [0, -h / 2, w + b, b],
      ].map(([x, y, sw, sh], i) => (
        <mesh key={i} geometry={BOX} position={[x, y, 0.03]} scale={[sw, sh, 0.08]} material={fr} castShadow />
      ))}
      {[-w / 2, w / 2].map((x, i) => (
        <mesh key={`v${i}`} geometry={BOX} position={[x, 0, 0.03]} scale={[b, h + b, 0.08]} material={fr} castShadow />
      ))}
      <group position={[0, 0, 0.02]}>{children}</group>
    </group>
  );
};

/** Kopi (or a friend) lying on the side, head toward +z after `heading`. */
const LyingFox: React.FC<{ t: number; position: V3; heading?: number; s?: number; coat?: string; closed?: boolean; cap?: boolean }> = ({
  t, position, heading = -Math.PI / 2, s = 1, coat, closed = true, cap = false,
}) => (
  <group position={[position[0], position[1] + 0.34 * s, position[2]]} rotation={[0, heading, 0]} scale={s}>
    <group rotation={[0, 0, -1.45]}>
      <Fox t={t} x={0} y={-0.4} z={0} closed={closed} coat={coat} cap={cap} squash={Math.sin(st(t) * 2.4) * 0.03} />
    </group>
  </group>
);

const Zzz: React.FC<{ t: number; position: V3; s?: number }> = ({ t, position, s = 1 }) => (
  <group position={position} scale={s}>
    {[0, 1, 2].map((i) => {
      const ph = (st(t) * 0.5 + i / 3) % 1;
      return (
        <group key={i} position={[ph * 0.25, ph * 0.5, 0]} scale={0.6 + ph * 0.6}>
          <TextPatch lines={["Z"]} w={0.16} h={0.16} d={0.03} bg={LAV} ink="#3E3A7A" size={150} />
        </group>
      );
    })}
  </group>
);

const Pencil: React.FC = () => (
  <group rotation={[0.4, 0, -0.5]}>
    <mesh position={[0, 0.12, 0]} material={felt(GOLD, 1)} castShadow>
      <cylinderGeometry args={[0.022, 0.022, 0.26, 8]} />
    </mesh>
    <mesh position={[0, -0.03, 0]} material={felt("#E8C99A", 1)}>
      <coneGeometry args={[0.022, 0.05, 8]} />
    </mesh>
    <mesh position={[0, 0.26, 0]} material={felt(PINK, 1)}>
      <cylinderGeometry args={[0.024, 0.024, 0.03, 8]} />
    </mesh>
  </group>
);

/** Felt clock hands overlaid on the wall-clock GLB face. */
const Hands: React.FC<{ a: number; position: V3; r?: number }> = ({ a, position, r = 0.1 }) => (
  <group position={position}>
    <mesh position={[0, 0, -0.004]} material={felt(CREAM, 1)}>
      <cylinderGeometry args={[r, r, 0.012, 28]} />
    </mesh>
    <group rotation={[Math.PI / 2, 0, 0]}>
      <group rotation={[0, 0, -a]}>
        <mesh position={[0, r * 0.38, 0.012]} material={felt("#2E1C12", 1)}>
          <boxGeometry args={[r * 0.12, r * 0.76, 0.008]} />
        </mesh>
      </group>
      <group rotation={[0, 0, -a / 12]}>
        <mesh position={[0, r * 0.25, 0.014]} material={felt(RED, 1)}>
          <boxGeometry args={[r * 0.16, r * 0.5, 0.008]} />
        </mesh>
      </group>
    </group>
  </group>
);

// ─────────────────────────────────────────── 1 hook 0–6.8: Kopi wakes on a patchwork bed, the dream patch unravels
const hook = (t: number): SceneOut => {
  const k = ramp(t, 0, 6.8);
  const cam = lerp3([1.1, 0.85, 7.0], [0.45, 1.1, 5.6], k);
  const fov = 38;
  const fx = -0.42, fy = 0.35, fz = 0.25;
  const tx = lerp(0.1, 0.05, k), tz = 0;
  const ty = solveTargetY(cam, [fx, fy, fz], tx, tz, fov, 1235);
  const target: V3 = [tx, ty, tz];
  const q = st(t);
  const awake = t > 3.7;
  const shrink = ramp(t, 4.21, 4.85);
  const bob = Math.sin(q * 2.2) * 0.03;
  const bub: V3 = [0.48, 1.62 + bob, 0.05];
  const un = ramp(t, 4.35, 5.7);
  const gone = 1 - ramp(t, 6.1, 6.7);
  const spiral: V3[] = [];
  const n = Math.max(2, Math.floor(4 + un * 40));
  for (let i = 0; i < n; i++) {
    const a = i * 0.55;
    const r = 0.03 + i * 0.011;
    spiral.push([bub[0] + Math.cos(a) * r, bub[1] + Math.sin(a) * r - i * 0.012 * un, bub[2] + 0.06]);
  }
  return {
    node: (
      <Set target={target} back="#BFD9E6" wallZ={-2.6} keyPos={[-5, 5, 5]} hemi={0.85}>
        <Window position={[-1.25, 1.75, -2.5]} w={0.95} h={1.05} pane="#FFE3B0" emissive={0.35}>
          <Cloud position={[0.1, 0.15, 0.02]} s={1.1} />
        </Window>
        <Bed x={-0.1} z={0} w={1.15} l={1.5} />
        <Fox
          t={t} x={fx} y={fy} z={fz} sit={1} s={0.9} cap closed={!awake}
          yaw={0.25}
          headYaw={awake ? lerp(0, 0.55, ramp(t, 3.7, 4.2)) : 0}
          headTilt={awake ? -0.25 : 0.25 + Math.sin(q * 1.6) * 0.08}
          ear={awake ? 1.15 : 0.85}
          yawn={t > 5.2 ? Math.sin(ramp(t, 5.2, 6.6) * Math.PI) : 0}
        />
        {shrink < 1 && (
          <group>
            <DreamCard t={t} position={bub} scale={(1 - shrink) * (0.85 + pop(t, 0, 0.5) * 0.15)} />
            {[0.05, 0.075, 0.1].map((r, i) => (
              <Pompom key={i} position={lerp3([-0.28, 1.35, 0.2], [0.18, 1.32, 0.1], (i + 1) / 4) as V3} color={LAV} r={r * 0.5 * (1 - shrink)} />
            ))}
          </group>
        )}
        {un > 0 && gone > 0 && (
          <group scale={gone} position={[bub[0] * (1 - gone), bub[1] * (1 - gone), 0]}>
            <Ply points={spiral} r={0.014} color={LAV} />
          </group>
        )}
        <Spool position={[-1.45, 0, 1.45]} color={GOLD} s={0.9} />
        <Fuzzy geometry={SPHERE} color={PINK} position={[1.3, 0.24, 1.4]} scale={0.24} shells={4} spacing={0.05} />
        <Ply points={[[1.18, 0.12, 1.5], [0.9, 0.02, 1.7], [0.5, 0.02, 1.6], [0.2, 0.02, 1.85]]} r={0.016} color={PINK} />
        <pointLight position={[0.3, 1.9, 1.0]} intensity={3} distance={4} color="#FFD8A0" />
        <pointLight position={[0.6, 1.6, -1.2]} intensity={2.5} distance={3} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov },
    bg: "#BFD9E6",
    fog: fogOf("#BFD9E6"),
  };
};

// ─────────────────────────────────────────── 2 brain 6.8–17.6: dream tags queue toward the memory drawer; it shuts first
const LINE = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.85, 1.32, 0.12),
  new THREE.Vector3(-0.3, 1.52, 0.22),
  new THREE.Vector3(0.3, 1.47, 0.26),
  new THREE.Vector3(0.82, 1.3, 0.32),
]);
const LINE_PTS: V3[] = LINE.getPoints(12).map((v) => [v.x, v.y, v.z]);
const TAGS = [
  { text: ["IKAN"], bg: GOLD, ink: "#4A2E1E" },
  { text: ["TERBANG"], bg: TEAL, ink: CREAM },
  { text: ["PANTAI"], bg: RED, ink: CREAM },
];
const grooves = (cx: number): V3[][] =>
  [-0.95, -0.35, 0.3, 0.9].map((phi, j) =>
    Array.from({ length: 11 }, (_, i) => {
      const u = -0.85 + (i / 10) * 1.7;
      const c = Math.sqrt(1 - u * u);
      const wig = Math.sin(i * 1.7 + j) * 0.12;
      const ph = phi + wig;
      return [cx + Math.sin(ph) * c * 0.2 * 1.05, 0.88 + Math.cos(ph) * c * 0.34 * 1.04, u * 0.46] as V3;
    }),
  );
const GROOVES = [...grooves(-1.17), ...grooves(-0.83)];

const brain = (t: number): SceneOut => {
  const k = ramp(t, 6.8, 17.6);
  const cam = lerp3([-0.7, 1.4, 8.6], [0.7, 1.5, 8.3], k);
  const target: V3 = [lerp(-0.1, 0.2, k), 1.0, 0];
  const close = ramp(t, 9.85, 10.19);
  const drawerZ = lerp(0.36, 0, close);
  const slam = t > 10.19 && t < 10.45 ? Math.sin((t - 10.19) * 60) * 0.012 : 0;
  const q = st(t);
  const clockIn = pop(t, 12.6, 0.5);
  return {
    node: (
      <Set target={target} back="#A9D3C9" wallZ={-2.6} keyPos={[-6, 5, 4]}>
        <spotLight position={[0, 3.2, 2.6]} target-position={[0, 0.9, 0]} angle={0.5} penumbra={0.7} intensity={28} distance={7} color="#FFD6A8" />
        {/* felt brain on a spool stand */}
        <Spool position={[-1.0, 0, 0]} color={CREAM} s={1.1} />
        <group position={[-1.0, 0.54, 0]} scale={1.5 * (1 + Math.sin(q * 3) * 0.012)}>
        <group position={[1.0, -0.54, 0]}>
          {[-1.17, -0.83].map((x) => (
            <Fuzzy key={x} geometry={SPHERE} color="#E8A0A8" position={[x, 0.88, 0]} scale={[0.2, 0.34, 0.46]} shells={3} spacing={0.035} />
          ))}
          {GROOVES.map((pts, i) => (
            <Ply key={i} points={pts} r={0.012} color={RUST} />
          ))}
        </group>
        </group>
        {/* drawer cabinet */}
        <group position={[1.0, 0, -0.1]}>
          <mesh geometry={BOX} position={[0, 0.65, 0]} scale={[1.0, 1.3, 0.6]} material={felt(WOOD, 2)} castShadow receiveShadow />
          {[0.25, 0.65].map((y) => (
            <group key={y} position={[0, y, 0.31]}>
              <mesh geometry={BOX} scale={[0.86, 0.32, 0.05]} material={felt(WOOD_LT, 1)} castShadow />
              <Pompom position={[0, -0.04, 0.03]} color={GOLD} r={0.04} />
            </group>
          ))}
          <group position={[0, 1.05, drawerZ + 0.31 + slam]}>
            <mesh geometry={BOX} position={[0, 0, -0.25]} scale={[0.84, 0.3, 0.5]} material={felt(WOOD_LT, 1)} castShadow />
            <mesh geometry={BOX} scale={[0.86, 0.32, 0.05]} material={felt(WOOD_LT, 1)} castShadow />
            <Pompom position={[0, -0.04, 0.03]} color={GOLD} r={0.04} />
          </group>
          <TextPatch lines={["AUDIRA SAINS"]} w={0.62} h={0.13} d={0.02} bg={CREAM} ink="#4A2E1E" size={64} position={[0, 0.65, 0.35]} />
          {[-0.4, 0.4].map((x) => (
            <mesh key={x} position={[x, 1.55, -0.05]} material={felt(P.yarnBrown, 1)}>
              <cylinderGeometry args={[0.02, 0.02, 0.5, 8]} />
            </mesh>
          ))}
          <TextPatch lines={["INGATAN", "PANJANG"]} w={1.0} h={0.44} d={0.05} bg={TEAL} ink={CREAM} border={CREAM} size={96} position={[0, 1.6, -0.02]} />
        </group>
        {/* yarn line and the queue of dream tags */}
        <Ply points={LINE_PTS} r={0.014} color={RUST} />
        {TAGS.map((tg, i) => {
          const u = Math.min(0.78 - i * 0.2, Math.max(0, (t - 7.0 - i * 0.45) / 3.0) * (0.8 - i * 0.2));
          const p = LINE.getPoint(Math.max(0, u));
          const brk = ramp(t, 10.3 + i * 0.3, 11.6 + i * 0.3);
          const sway = Math.sin(q * 4 + i) * 0.06;
          if (brk >= 1) return null;
          if (brk > 0) {
            return (
              <group key={i}>
                {[0, 1, 2, 3, 4].map((j) => {
                  const a = j * 1.26 + i;
                  return (
                    <mesh key={j} position={[p.x + Math.cos(a) * brk * 0.35, p.y - 0.17 + Math.sin(a) * brk * 0.2 - brk * brk * 0.7, p.z + 0.05]} scale={(1 - brk) * 0.06} material={felt(tg.bg, 1)} castShadow>
                      <dodecahedronGeometry args={[1, 0]} />
                    </mesh>
                  );
                })}
              </group>
            );
          }
          return (
            <group key={i} position={[p.x, p.y, p.z]} rotation={[0, 0, sway]}>
              <mesh position={[0, -0.05, 0]} material={felt(RUST, 1)}>
                <cylinderGeometry args={[0.006, 0.006, 0.1, 6]} />
              </mesh>
              <Badge text={tg.text} r={0.13} bg={tg.bg} ink={tg.ink} position={[0, -0.19, 0]} />
            </group>
          );
        })}
        {clockIn > 0 && (
          <group position={[1.85, 0, 0.25]} scale={clockIn}>
            <FeltModel id={GLB.clock} size={1.1} tint={GOLD} mix={0.55} />
          </group>
        )}
        <Pompom position={[-1.9, 0, 1.3]} color={GOLD} />
        <pointLight position={[-1.0, 1.4, 1.2]} intensity={2.5} distance={3} color="#FFD8A0" />
        <pointLight position={[1.0, 2.2, -1.0]} intensity={2.5} distance={3.5} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov: 38 },
    bg: "#A9D3C9",
    fog: fogOf("#A9D3C9"),
  };
};

// ─────────────────────────────────────────── 3 many 17.6–25.3: felt village at night, dream patches rise from every window
const HOUSES: { p: V3; c: string; r: number }[] = [
  { p: [-1.55, 0.3, -1.3], c: RED, r: 0.5 },
  { p: [-0.65, 0.18, -0.55], c: CREAM, r: -0.2 },
  { p: [0.35, 0.12, -0.75], c: GOLD, r: 0.3 },
  { p: [1.25, 0.38, -1.5], c: TEAL, r: -0.4 },
  { p: [1.85, 0.15, -0.6], c: PINK, r: 0.1 },
];
const many = (t: number): SceneOut => {
  const k = ramp(t, 17.6, 25.3);
  const cam = lerp3([0.15, 0.7, 6.4], [-0.1, 1.9, 5.9], k);
  const target: V3 = [0.1, lerp(0.6, 0.85, k), -0.6];
  const q = st(t);
  const count = Math.floor(lerp(3, 20, ramp(t, 17.7, 24.6)));
  return {
    node: (
      <Set target={target} back={NIGHT} wallZ={-4} floor="#6A62B0" keyPos={[-5, 6, 4]} keyI={1.9} hemi={0.7} carrier={false}>
        <Fuzzy geometry={SPHERE} color="#5B529F" position={[-1.7, 0, -1.6]} scale={[1.9, 0.6, 1.1]} shells={3} spacing={0.02} />
        <Fuzzy geometry={SPHERE} color="#4E7FA0" position={[1.6, 0, -1.9]} scale={[2.1, 0.75, 1.2]} shells={3} spacing={0.02} />
        <Fuzzy geometry={SPHERE} color="#7466B8" position={[0.1, 0, -0.75]} scale={[2.6, 0.32, 0.9]} shells={3} spacing={0.02} />
        {HOUSES.map((h, i) => (
          <FeltModel key={i} id={GLB.house} size={0.9} tint={h.c} mix={0.7} position={h.p} rotation={[0, h.r, 0]} />
        ))}
        {/* button moon */}
        <group position={[-1.05, 2.3, -2.6]}>
          <mesh rotation={[Math.PI / 2, 0, 0]}>
            <cylinderGeometry args={[0.38, 0.38, 0.06, 40]} />
            <meshStandardMaterial color="#FFF1C8" emissive="#FFE29A" emissiveIntensity={0.55} roughness={1} />
          </mesh>
          {[[-0.1, 0.1], [0.1, 0.1], [-0.1, -0.1], [0.1, -0.1]].map(([x, y], i) => (
            <mesh key={i} position={[x, y, 0.035]} rotation={[Math.PI / 2, 0, 0]} material={felt("#B89A5A", 1)}>
              <cylinderGeometry args={[0.035, 0.035, 0.02, 12]} />
            </mesh>
          ))}
          <Ply points={[[-0.1, 0.1, 0.05], [0.1, -0.1, 0.05]]} r={0.01} color={RUST} />
          <Ply points={[[0.1, 0.1, 0.05], [-0.1, -0.1, 0.05]]} r={0.01} color={RUST} />
          <pointLight position={[0, 0, 0.6]} intensity={2.5} distance={4} color="#FFE7B0" />
        </group>
        {/* rising dream patches */}
        {Array.from({ length: count }, (_, i) => {
          const h = HOUSES[i % 5];
          const age = Math.max(0, q - (17.6 + i * 0.36));
          const rnd = mulberry32(i + 3);
          const dx = (rnd() - 0.5) * 0.6;
          const y = h.p[1] + 0.75 + age * 0.34;
          if (y > 3.4) return null;
          return (
            <group key={i} position={[h.p[0] + dx * Math.min(1, age), y, h.p[2] + 0.35]} rotation={[0, 0, Math.sin(q * 2 + i) * 0.15]} scale={0.32 * pop(q, 17.6 + i * 0.36, 0.4)}>
              <Patch w={0.62} h={0.46} color={[LAV, "#F2B5C4", "#A8D8E8"][i % 3]}>
                <Fish s={0.9} position={[0, -0.03, 0]} color={[ORANGE, TEAL, RED][i % 3]} />
                <Cloud position={[0.15, 0.13, 0]} s={0.6} />
              </Patch>
            </group>
          );
        })}
        {/* sign boards */}
        {[
          { x: -0.42, text: ["TIDUR", "REM"], bg: TEAL, ink: CREAM, at: 22.9 },
          { x: 0.48, text: ["TIDUR", "NYENYAK"], bg: GOLD, ink: "#4A2E1E", at: 24.5 },
        ].map((b) => {
          const s = pop(t, b.at, 0.45);
          if (s <= 0) return null;
          return (
            <group key={b.x} position={[b.x, 0, 0.7]} scale={s * 0.82} rotation={[0, -b.x * 0.25, 0]}>
              <mesh position={[0, 0.33, -0.03]} material={felt(P.yarnBrown, 1)} castShadow>
                <cylinderGeometry args={[0.025, 0.03, 0.66, 8]} />
              </mesh>
              <TextPatch lines={b.text} w={0.95} h={0.48} d={0.05} bg={b.bg} ink={b.ink} border={CREAM} size={90} position={[0, 0.82, 0]} />
            </group>
          );
        })}
        <pointLight position={[-0.6, 0.9, -0.2]} intensity={2.2} distance={2.5} color="#FFC060" />
        <pointLight position={[1.3, 1.1, -0.8]} intensity={2.2} distance={2.5} color="#FFC060" />
        {/* foreground: starry felt rug, pompom stars and low clouds fill the lower third */}
        <Patch w={3.0} h={1.3} color="#4F4596" stitch={GOLD} position={[0.1, 0.03, 1.55]} rotation={[-Math.PI / 2, 0, 0.04]} />
        {([[-1.1, 1.2], [-0.5, 1.9], [0.2, 1.3], [0.8, 2.0], [1.3, 1.25], [-0.15, 2.3], [1.0, 1.6]] as const).map(([x, z], i) => (
          <Pompom key={i} position={[x, 0.06, z]} color={i % 2 ? "#FFE29A" : GOLD} r={0.055 + (i % 3) * 0.015} />
        ))}
        <Cloud position={[-1.35, 0.14, 2.1]} s={1.7} color="#E9E2FF" />
        <Cloud position={[1.45, 0.14, 2.4]} s={1.5} color="#F2E8FF" />
        <Cloud position={[0.55, 0.12, 0.6]} s={1.1} color="#E9E2FF" />
        <pointLight position={[0, 0.8, 2.6]} intensity={1.6} distance={3} color="#FFD8A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov: 38 },
    bg: NIGHT,
    fog: fogOf(NIGHT),
  };
};

// ─────────────────────────────────────────── 4 inertia 25.3–34.6: fogged felt window, the dream appliqué drifts apart
const PIECES: { p: V3; d: V3; kind: "fish" | "cloud" | "sun" | "star" }[] = [
  { p: [-0.25, 0.08, 0], d: [-0.5, -0.25, 0], kind: "fish" },
  { p: [0.28, 0.28, 0], d: [0.45, 0.3, 0], kind: "cloud" },
  { p: [-0.35, 0.36, 0], d: [-0.35, 0.45, 0], kind: "cloud" },
  { p: [0.33, -0.2, 0], d: [0.5, -0.35, 0], kind: "sun" },
  { p: [0.02, -0.33, 0], d: [0.05, -0.5, 0], kind: "star" },
];
const FOGS: V3[] = [[-0.4, 0.3, 0], [0.0, 0.1, 0], [0.38, 0.32, 0], [-0.3, -0.25, 0], [0.3, -0.18, 0], [0.05, 0.42, 0], [-0.05, -0.38, 0]];
const inertia = (t: number): SceneOut => {
  const k = ramp(t, 25.3, 34.6);
  const cam = lerp3([-0.55, 1.3, 6.0], [-0.05, 1.35, 4.9], k);
  const fov = 38;
  const fx = -0.45, fz = 0.9;
  const tx = lerp(-0.05, 0.0, k), tz = 0;
  const ty = solveTargetY(cam, [fx, 0, fz], tx, tz, fov, 1235);
  const target: V3 = [tx, ty, tz];
  const q = st(t);
  const brk = ramp(t, 29.8, 33.4);
  const yawn = t > 26.3 && t < 28.6 ? Math.sin(ramp(t, 26.3, 28.6) * Math.PI) : 0;
  const rub = t > 28.4 && t < 31.6;
  return {
    node: (
      <Set target={target} back="#9FB3C9" wallZ={-2.4} keyPos={[-6, 3, 4]} keyI={2.6}>
        <Window position={[0.7, 0.72, -0.7]} w={1.1} h={0.72} pane="#DDE4EC" emissive={0.18}>
          {PIECES.map((pc, i) => {
            const s = 1 - brk * 0.55;
            const pos: V3 = [pc.p[0] + pc.d[0] * brk * 0.45, pc.p[1] + pc.d[1] * brk * 0.45, 0.02 + i * 0.004];
            return (
              <group key={i} position={pos} rotation={[0, 0, brk * (i % 2 ? 1.2 : -1.2)]} scale={s}>
                {pc.kind === "fish" && <Fish s={1.4} />}
                {pc.kind === "cloud" && <Cloud s={1.1} color="#FFFFFF" />}
                {pc.kind === "sun" && (
                  <mesh rotation={[Math.PI / 2, 0, 0]} material={felt(GOLD, 1)}>
                    <cylinderGeometry args={[0.11, 0.11, 0.03, 24]} />
                  </mesh>
                )}
                {pc.kind === "star" && <Pompom position={[0, -0.06, 0]} color={PINK} r={0.06} />}
              </group>
            );
          })}
          {FOGS.map((f, i) => {
            const g = ramp(t, 31.0 + i * 0.25, 33.6 + i * 0.15);
            if (g <= 0) return null;
            return <Fuzzy key={i} geometry={SPHERE} color="#F4EEE4" position={[f[0], f[1], 0.06]} scale={[0.26 * g, 0.2 * g, 0.05]} shells={3} spacing={0.06} />;
          })}
        </Window>
        <Fox
          t={t} x={fx} z={fz} s={0.72} yaw={0.45}
          closed={yawn > 0.3 || rub}
          yawn={yawn}
          armLift={rub ? 0.85 + Math.sin(q * 14) * 0.12 : 0.1}
          headTilt={rub ? 0.2 : -0.12}
          headYaw={0.25}
          ear={0.9}
        />
        <Spool position={[1.25, 0, 1.0]} color={TEAL} s={0.75} />
        <pointLight position={[0.4, 1.6, 0.2]} intensity={2.8} distance={3} color="#FFE4BC" />
        <pointLight position={[-0.4, 1.4, -0.2]} intensity={1.8} distance={2.2} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov },
    bg: "#9FB3C9",
    fog: fogOf("#9FB3C9"),
  };
};

// ─────────────────────────────────────────── 5 twins 34.6–44.6: two beds — light sleeper (big ears) vs deep sleeper
const twins = (t: number): SceneOut => {
  const k = smooth(ramp(t, 34.6, 44.6));
  const cam = lerp3([0.0, 4.4, 4.6], [2.0, 2.3, 5.7], k);
  const fov = 38;
  const fx = -0.6, fy = 0.35, fz = 0.15;
  const tx = lerp(-0.15, 0.05, k), tz = -0.1;
  const ty = solveTargetY(cam, [fx, fy, fz], tx, tz, fov, 1235);
  const target: V3 = [tx, ty, tz];
  const q = st(t);
  const ear = lerp(1, 1.6, ramp(t, 35.0, 36.0));
  const waves = ramp(t, 36.0, 36.6);
  return {
    node: (
      <Set target={target} back="#8481C9" wallZ={-1.7} floor="#B99C7A" keyPos={[-5, 6, 4]} keyI={2.0} hemi={0.75}>
        <Bed x={-0.6} z={0} w={0.95} l={1.55} quilt={[TEAL, GOLD, "#A8D8E8", CREAM]} />
        <Bed x={0.6} z={0} w={0.95} l={1.55} quilt={[RED, PINK, CREAM, GOLD]} />
        <Fox t={t} x={fx} y={fy} z={fz} sit={1} s={0.78} cap closed ear={ear} headTilt={0.15} headYaw={-0.2} />
        {waves > 0 &&
          [0, 1, 2].map((i) => {
            const ph = (q * 0.9 + i / 3) % 1;
            const r = 0.15 + ph * 0.35;
            const pts: V3[] = Array.from({ length: 7 }, (_, j) => {
              const a = Math.PI * 0.65 + (j / 6) * Math.PI * 0.7;
              return [-0.85 + Math.cos(a) * r, 1.15 + Math.sin(a) * r * 0.9, 0.1];
            });
            return (
              <group key={i} scale={waves}>
                <Ply points={pts} r={0.014 * (1 - ph * 0.5)} color={GOLD} />
              </group>
            );
          })}
        <LyingFox t={t} position={[0.6, 0.35, 0.05]} s={0.75} coat="#E9D3B0" />
        <Zzz t={t} position={[0.75, 0.95, 0.2]} s={0.9} />
        <FeltModel id={GLB.lamp} size={1.45} tint={GOLD} mix={0.5} position={[0, 0, -0.85]} />
        <pointLight position={[0, 1.35, -0.75]} intensity={3.5} distance={3} color="#FFC870" />
        <group position={[0, 1.45, -1.62]}>
          <FeltModel id={GLB.clock} size={0.9} tint={CREAM} mix={0.5} />
          <Hands a={st(t) * 6} position={[0, 0.72, 0.06]} r={0.11} />
        </group>
        <pointLight position={[-0.9, 1.6, 0.8]} intensity={2} distance={3} color="#FFD2A0" />
        <pointLight position={[0.1, 1.2, 0.5]} intensity={3.2} distance={3.6} color="#FFCF96" />
      </Set>
    ),
    shot: { pos: cam, target, fov },
    bg: "#8481C9",
    fog: fogOf("#8481C9"),
  };
};

// ─────────────────────────────────────────── 6 mouse 44.6–57.5: sleeping felt mouse, cutaway badge (hypothalamus to hippocampus)
const NEST: V3[][] = [0, 1, 2, 3].map((j) =>
  Array.from({ length: 12 }, (_, i) => {
    const a = (i / 12) * Math.PI * 2;
    const r = 0.44 + Math.sin(a * 3 + j) * 0.03 - j * 0.02;
    return [Math.cos(a) * r, 0.05 + j * 0.05 + Math.sin(a * 2 + j) * 0.015, Math.sin(a) * r * 0.85] as V3;
  }),
);
const RING: V3[] = Array.from({ length: 24 }, (_, i) => {
  const a = (i / 24) * Math.PI * 2;
  return [Math.cos(a) * 0.56, Math.sin(a) * 0.56, 0.045] as V3;
});
const SIGNAL = new THREE.CatmullRomCurve3([
  new THREE.Vector3(-0.22, 0.2, 0.06),
  new THREE.Vector3(-0.05, 0.05, 0.07),
  new THREE.Vector3(0.05, 0.18, 0.07),
  new THREE.Vector3(0.18, 0.02, 0.07),
]);
const SIGNAL_PTS: V3[] = SIGNAL.getPoints(10).map((v) => [v.x, v.y, v.z]);
const DENDRITES: V3[][] = Array.from({ length: 7 }, (_, i) => {
  const a = Math.PI * 0.35 + (i / 6) * Math.PI * 1.25;
  const l = 0.62 + (i % 3) * 0.12;
  return [0, 0.35, 0.7, 1].map((f, j) => [Math.cos(a + j * 0.18 * (i % 2 ? 1 : -1)) * l * f, Math.sin(a + j * 0.18 * (i % 2 ? 1 : -1)) * l * f, Math.sin(j + i) * 0.06] as V3);
});
const TWIGS: V3[][] = DENDRITES.flatMap((d, i) => [0.42, -0.42].map((da) => {
  const [x, y] = d[2];
  const a = Math.atan2(y, x) + da;
  return [d[2], [x + Math.cos(a) * 0.22, y + Math.sin(a) * 0.22, d[2][2] + 0.03] as V3, [x + Math.cos(a) * 0.36, y + Math.sin(a) * 0.36 - 0.03 * (i % 2), d[2][2]] as V3];
}));
const AXON = new THREE.CatmullRomCurve3([[0.2, -0.22, 0], [0.55, -0.5, 0.06], [0.95, -0.62, 0.1], [1.25, -0.9, 0.08]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
const AXON_PTS: V3[] = AXON.getPoints(16).map((v) => [v.x, v.y, v.z]);
const TERMINALS: V3[][] = [-0.7, -0.2, 0.3].map((da) => {
  const e = AXON_PTS[AXON_PTS.length - 1];
  const a = -0.75 + da;
  return [e, [e[0] + Math.cos(a) * 0.14, e[1] + Math.sin(a) * 0.14, e[2]] as V3, [e[0] + Math.cos(a) * 0.24, e[1] + Math.sin(a) * 0.24, e[2] + 0.02] as V3];
});
/** Felt/wool neuron: fuzzy cell body, yarn dendrites, myelin beads on a glowing axon, a signal bead running out. */
const Neuron: React.FC<{ t: number; grow: number; position: V3 }> = ({ t, grow, position }) => {
  if (grow <= 0) return null;
  const q = st(t);
  const sig = AXON.getPoint((q * 0.5) % 1);
  const glow = 0.6 + 0.4 * Math.sin(q * 5);
  return (
    <group position={position} scale={grow}>
      <Fuzzy geometry={SPHERE} color="#E77FA8" position={[0, 0, 0]} scale={[0.3, 0.27, 0.24]} shells={4} spacing={0.04} />
      <Fuzzy geometry={SPHERE} color="#7A3E86" position={[0.04, 0.03, 0.17]} scale={[0.09, 0.08, 0.06]} shells={2} spacing={0.03} />
      {DENDRITES.map((pts, i) => <Ply key={i} points={pts} r={0.028 - (i % 3) * 0.003} color="#E77FA8" />)}
      {TWIGS.map((pts, i) => <Ply key={`t${i}`} points={pts} r={0.013} color="#F2A6C2" />)}
      <Ply points={AXON_PTS} r={0.03} color="#FFD36A" emissive={0.5 + glow * 0.6} />
      {[3, 6, 9, 12].map((j) => {
        const p = AXON.getPoint(j / 16);
        return <Fuzzy key={j} geometry={SPHERE} color={CREAM} position={[p.x, p.y, p.z]} scale={[0.09, 0.06, 0.06]} shells={2} spacing={0.03} />;
      })}
      {TERMINALS.map((pts, i) => <Ply key={`a${i}`} points={pts} r={0.016} color="#FFD36A" emissive={0.6} />)}
      <Pompom position={[sig.x, sig.y, sig.z + 0.05]} color="#FFF1B8" r={0.05} />
      <pointLight position={[sig.x, sig.y, sig.z + 0.3]} intensity={2.2} distance={1.4} color="#FFC040" />
      <pointLight position={[0, 0.2, 0.9]} intensity={1.6 * glow} distance={2} color="#FF9CC4" />
    </group>
  );
};
const mouse = (t: number): SceneOut => {
  const k = ramp(t, 44.6, 57.5);
  const cam = lerp3([-0.3, 1.35, 7.0], [0.5, 1.3, 5.9], k);
  const target = lerp3([-0.05, 0.55, 0], [0.15, 0.75, 0], k) as V3;
  const q = st(t);
  const breathe = 1 + Math.sin(q * 2.5) * 0.035;
  const badge = pop(t, 49.6, 0.5);
  const pulse = 0.5 + 0.5 * Math.sin(q * 6);
  const mem = 1 - 0.7 * ramp(t, 51.9, 55.2);
  const bead = SIGNAL.getPoint((q * 0.6) % 1);
  const neuron = pop(t, 45.2, 0.7);
  return {
    node: (
      <Set target={target} back="#B88E6A" wallZ={-2.6} floor="#E7D3B0" keyPos={[-6, 4, 5]}>
        {/* second wall colour + pinned research cards */}
        <Patch w={0.62} h={0.46} color={TEAL} position={[-1.25, 1.95, -2.48]} rotation={[0, 0, 0.08]}>
          <Fish s={0.9} color={ORANGE} />
        </Patch>
        <Patch w={0.55} h={0.42} color="#F2B5C4" position={[-1.15, 1.1, -2.48]} rotation={[0, 0, -0.1]}>
          <Cloud s={0.9} />
        </Patch>
        <Pompom position={[-1.25, 2.13, -2.42]} color={RED} r={0.035} />
        <Pompom position={[-1.15, 1.26, -2.42]} color={GOLD} r={0.035} />
        <FeltModel id={GLB.shelf} size={1.1} tint={WOOD} mix={0.5} position={[1.7, 0, -1.9]} rotation={[0, -0.3, 0]} />
        <directionalLight position={[target[0] + 2.5, target[1] + 3, target[2] - 5]} intensity={1.8} color="#FFB070" />
        {/* hero: big wool neuron, signal glowing down the axon (VO "peneliti menemukan sel saraf") */}
        <Neuron t={t} grow={neuron} position={[0.15, 1.05, -0.55]} />
        <group position={[-0.62, 0, 1.05]} scale={0.8}>
          {NEST.map((pts, i) => (
            <Ply key={i} points={pts} closed r={0.045} color={i % 2 ? "#E8D8B8" : OAT} />
          ))}
          <group scale={[breathe, breathe, 1]}>
            <Fuzzy geometry={SPHERE} color="#9A9AA6" position={[0, 0.2, 0]} scale={[0.27, 0.17, 0.21]} shells={4} spacing={0.04} />
            <Fuzzy geometry={SPHERE} color="#9A9AA6" position={[0.25, 0.18, 0.06]} scale={[0.13, 0.11, 0.12]} shells={4} spacing={0.04} />
            {[-0.06, 0.08].map((dz) => (
              <mesh key={dz} position={[0.22, 0.31, 0.06 + dz]} rotation={[Math.PI / 2, 0, 0.3]} material={felt(PINK, 1)} castShadow>
                <cylinderGeometry args={[0.06, 0.06, 0.015, 18]} />
              </mesh>
            ))}
            <mesh position={[0.38, 0.17, 0.07]} material={felt("#D97A8A", 1)}>
              <sphereGeometry args={[0.022, 10, 8]} />
            </mesh>
            <mesh position={[0.32, 0.21, 0.17]} rotation={[0, 0.6, Math.PI]} material={felt("#2E1C12", 1)}>
              <torusGeometry args={[0.022, 0.006, 6, 12, Math.PI]} />
            </mesh>
          </group>
          <Ply points={[[-0.25, 0.12, 0], [-0.32, 0.08, 0.2], [-0.12, 0.07, 0.3], [0.1, 0.07, 0.28]]} r={0.012} color={PINK} />
        </group>
        <Zzz t={t} position={[-0.45, 0.45, 1.1]} s={0.55} />
        {badge > 0 && (
          <group position={[1.0, 1.75, -0.3]} scale={badge * 0.55} rotation={[0, -0.2, 0]}>
            <mesh rotation={[Math.PI / 2, 0, 0]} material={felt(CREAM, 1)} castShadow>
              <cylinderGeometry args={[0.62, 0.62, 0.06, 48]} />
            </mesh>
            <Ply points={RING} closed r={0.01} color={RUST} />
            {/* hypothalamus button */}
            <group position={[-0.28, 0.22, 0.05]}>
              <mesh rotation={[Math.PI / 2, 0, 0]}>
                <cylinderGeometry args={[0.11, 0.11, 0.04, 28]} />
                <meshStandardMaterial color={GOLD} emissive="#FFB030" emissiveIntensity={0.25 + pulse * 0.9} roughness={0.9} />
              </mesh>
              {[[-0.03, 0.03], [0.03, 0.03], [-0.03, -0.03], [0.03, -0.03]].map(([x, y], i) => (
                <mesh key={i} position={[x, y, 0.022]} rotation={[Math.PI / 2, 0, 0]} material={felt("#8A5A12", 1)}>
                  <cylinderGeometry args={[0.012, 0.012, 0.01, 8]} />
                </mesh>
              ))}
              <pointLight position={[0, 0, 0.3]} intensity={1.5 * pulse} distance={0.9} color="#FFB030" />
            </group>
            <Ply points={SIGNAL_PTS} r={0.012} color={GOLD} emissive={0.4} />
            <Pompom position={[bead.x, bead.y - 0.025, bead.z + 0.02]} color="#FFE29A" r={0.025} />
            {/* seahorse (hippocampus) */}
            <group position={[0.24, -0.06, 0.06]}>
              {[0, 1, 2, 3, 4].map((i) => {
                const a = -0.4 + i * 0.75;
                const r = 0.11 - i * 0.012;
                return <Fuzzy key={i} geometry={SPHERE} color={TEAL} position={[Math.cos(a) * 0.06 * i * 0.6, 0.14 - i * 0.07, 0]} scale={[r * 0.8, r, r * 0.6]} shells={2} spacing={0.04} />;
              })}
              <mesh position={[0.09, 0.17, 0]} rotation={[0, 0, -1.2]} material={felt(TEAL, 1)}>
                <cylinderGeometry args={[0.018, 0.026, 0.1, 8]} />
              </mesh>
              <Ply points={[[0.02, -0.18, 0], [0.08, -0.25, 0], [0.03, -0.3, 0], [-0.02, -0.26, 0]]} r={0.018} color={TEAL} />
            </group>
            <Pompom position={[0.04, -0.36, 0.06]} color={GOLD} r={0.1 * mem} />
            <Ply points={[[-0.45, -0.38, 0.03], [-0.7, -0.75, 0.2], [-0.95, -1.05, 0.45]]} r={0.01} color={RUST} />
          </group>
        )}
        <Spool position={[1.6, 0, 1.2]} color={PINK} s={0.8} />
        <pointLight position={[-0.5, 1.0, 1.3]} intensity={2.4} distance={3} color="#FFD8A0" />
        <pointLight position={[0.5, 2.0, -1.0]} intensity={2.2} distance={3} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov: 38 },
    bg: "#C89F7A",
    fog: fogOf("#C89F7A"),
  };
};

// ─────────────────────────────────────────── 7 hoop 57.5–65.3: embroidery hoop, tangled threads combed tidy, loose ones snipped
const HOOP_R = 0.7;
const HOOP_Y = 1.2;
const LOOSE = [2, 6, 9, 12];
const THREAD_COL = [RED, TEAL, GOLD, PINK, "#6B67B8", ORANGE, "#5BA35B"];
const WOB = Array.from({ length: 14 }, (_, i) => {
  const rnd = mulberry32(i * 7 + 1);
  return Array.from({ length: 7 }, () => (rnd() - 0.5) * 0.5);
});
const hoop = (t: number): SceneOut => {
  const k = ramp(t, 57.5, 65.3);
  const cam = lerp3([-1.8, 0.95, 5.0], [1.4, 1.1, 4.9], k);
  const target: V3 = [lerp(-0.15, 0.15, k), 1.15, 0];
  const q = st(t);
  const needleY = lerp(0.62, -0.62, ramp(t, 59.0, 62.0));
  return {
    node: (
      <Set target={target} back="#EFE3CC" wallZ={-2.4} floor="#D9C3A0" keyPos={[-6, 1.6, 3]} keyI={2.8} hemi={0.7}>
        <group position={[0, HOOP_Y, 0]}>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={felt("#CFE3DD", 1)} receiveShadow castShadow>
            <cylinderGeometry args={[HOOP_R - 0.02, HOOP_R - 0.02, 0.012, 48]} />
          </mesh>
          {[-0.03, 0.03].map((z) => (
            <mesh key={z} position={[0, 0, z]} material={felt("#B07A4A", 1)} castShadow>
              <torusGeometry args={[HOOP_R, 0.045, 12, 64]} />
            </mesh>
          ))}
          <mesh position={[0, HOOP_R + 0.07, 0]} material={felt(GOLD, 1)} castShadow>
            <boxGeometry args={[0.1, 0.12, 0.12]} />
          </mesh>
          {Array.from({ length: 14 }, (_, i) => {
            const y = 0.58 - i * 0.09;
            const L = Math.sqrt(HOOP_R * HOOP_R - y * y) * 0.92;
            const tc = lerp(59.0, 62.0, (0.62 - y) / 1.24);
            const loose = LOOSE.indexOf(i);
            const c = ramp(q, tc - 0.15, tc + 0.35);
            let drop = 0;
            if (loose >= 0) {
              const ct = 62.0 + loose * 0.5;
              const dt = Math.max(0, q - ct);
              drop = dt * dt * 2.2;
              if (drop > 1.6) return null;
            }
            const pts: V3[] = Array.from({ length: 7 }, (_, j) => {
              const x = lerp(-L, L, j / 6);
              const w = (1 - c) * WOB[i][j];
              const sag = loose >= 0 ? Math.sin((j / 6) * Math.PI) * -0.05 : 0;
              return [x + (drop > 0 ? (j - 3) * drop * 0.05 : 0), y + w + sag - drop, 0.02 + (j % 2) * 0.006];
            });
            return <Ply key={i} points={pts} r={0.011} color={loose >= 0 ? "#9C8F86" : THREAD_COL[i % THREAD_COL.length]} />;
          })}
          {/* knitting needle combing through */}
          <group position={[Math.sin(q * 5) * 0.32, needleY, 0.09]} rotation={[0, 0, 0.35]}>
            <mesh>
              <cylinderGeometry args={[0.014, 0.014, 0.95, 10]} />
              <meshStandardMaterial color="#C9CED6" metalness={0.8} roughness={0.3} />
            </mesh>
            <mesh position={[0, -0.5, 0]} rotation={[Math.PI, 0, 0]}>
              <coneGeometry args={[0.014, 0.06, 10]} />
              <meshStandardMaterial color="#C9CED6" metalness={0.8} roughness={0.3} />
            </mesh>
            <Pompom position={[0, 0.47, 0]} color={RED} r={0.035} />
          </group>
        </group>
        {/* hoop stand */}
        {[-0.22, 0.22].map((x) => (
          <mesh key={x} position={[x, 0.27, 0]} rotation={[0, 0, x > 0 ? -0.25 : 0.25]} material={felt("#B07A4A", 1)} castShadow>
            <cylinderGeometry args={[0.03, 0.04, 0.6, 8]} />
          </mesh>
        ))}
        <Spool position={[-1.1, 0, 0.6]} color={RED} s={0.8} />
        <Spool position={[1.15, 0, 0.5]} color={TEAL} s={0.7} />
        <Pin position={[0.75, 0, 1.0]} color={GOLD} />
        <pointLight position={[0.4, 1.6, 1.2]} intensity={2.4} distance={3} color="#FFE4BC" />
        <pointLight position={[0, 1.4, -1.0]} intensity={2.2} distance={3} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov: 38 },
    bg: "#EFE3CC",
    fog: fogOf("#EFE3CC"),
  };
};

// ─────────────────────────────────────────── 8 book 65.3–73.1: golden morning — sit still, close eyes, write in the dream book
const book = (t: number): SceneOut => {
  const k = ramp(t, 65.3, 73.1);
  const bump = t > 71.27 && t < 71.6 ? Math.sin(((t - 71.27) / 0.33) * Math.PI) * 0.04 : 0;
  const cam = lerp3([0.75, 1.3, 6.2], [0.3, 1.15, 5.0], k);
  cam[2] -= bump;
  const fov = 38;
  const fx = -0.45, fz = 0.45;
  const tx = lerp(0.05, 0.0, k), tz = 0.3;
  const ty = solveTargetY(cam, [fx, 0, fz], tx, tz, fov, 1235);
  const target: V3 = [tx, ty, tz];
  const q = st(t);
  const still = t >= 68.76 && t < 69.69;
  const eyes = t >= 69.69 && t < 71.2;
  const write = t >= 71.27;
  const open = ramp(t, 71.0, 71.4);
  return {
    node: (
      <Set target={target} back="#F3D9A8" wallZ={-2.6} floor="#E2C08C" keyPos={[-6, 4, 5]} keyI={2.7} hemi={0.85}>
        <Window position={[-1.1, 1.75, -2.5]} w={1.0} h={1.1} pane="#FFE9B8" emissive={0.5}>
          <Pompom position={[0.15, 0.1, 0.02]} color={GOLD} r={0.14} />
        </Window>
        <Fox
          t={t} x={fx} z={fz} s={0.85} sit={1}
          yaw={0.6}
          closed={eyes}
          headTilt={write ? 0.3 : eyes ? -0.15 : still ? 0.05 : 0.1 + Math.sin(q * 2) * 0.05}
          headYaw={write ? 0.2 : 0}
          armLift={write ? 0.5 + Math.sin(q * 9) * 0.12 : still ? 0.1 : 0.2}
        >
          {write && <Pencil />}
        </Fox>
        {/* dream book: teal cover stitched AUDIRA, opens on "tulis" */}
        <group position={[0.3, 0.02, 0.8]} rotation={[0, -0.35, 0]}>
          <mesh geometry={BOX} position={[0.22, 0.02, 0]} scale={[0.44, 0.04, 0.58]} material={felt(TEAL, 1)} castShadow receiveShadow />
          <mesh geometry={BOX} position={[0.21, 0.05, 0]} scale={[0.41, 0.03, 0.54]} material={felt(CREAM, 1)} receiveShadow />
          <group position={[0, 0.06, 0]} rotation={[0, 0, Math.PI * open * 0.96]}>
            <mesh geometry={BOX} position={[0.22, 0.012, 0]} scale={[0.44, 0.024, 0.58]} material={felt(TEAL, 1)} castShadow />
            <TextPatch lines={["AUDIRA"]} w={0.34} h={0.12} d={0.01} bg={TEAL} ink={CREAM} border={CREAM} size={110} position={[0.22, 0.03, 0]} rotation={[-Math.PI / 2, 0, 0]} />
          </group>
          {write && (
            <group position={[0.21, 0.068, 0]} rotation={[-Math.PI / 2, 0, 0]}>
              <group scale={pop(t, 71.4, 0.4)}>
                <Fish position={[0, -0.08, 0.01]} s={0.9} />
              </group>
              <group scale={pop(t, 71.9, 0.4)}>
                <Cloud position={[-0.08, 0.13, 0.01]} s={0.8} />
              </group>
              <group scale={pop(t, 72.4, 0.4)}>
                <Cloud position={[0.1, 0.16, 0.01]} s={0.6} color={LAV} />
              </group>
            </group>
          )}
        </group>
        <FeltModel id={GLB.book} size={0.55} tint={TEAL} mix={0.6} position={[1.05, 0, 0.1]} rotation={[0, -0.5, 0]} />
        <FeltModel id={GLB.bedside} size={0.75} tint={WOOD_LT} mix={0.5} position={[0.95, 0, -1.0]} rotation={[0, -0.3, 0]} />
        {write && t < 71.9 && <pointLight position={[0.3, 0.6, 0.9]} intensity={4 * (1 - ramp(t, 71.27, 71.9))} distance={2} color="#FFE29A" />}
        <pointLight position={[-0.4, 1.7, 1.2]} intensity={3} distance={3.5} color="#FFD8A0" />
        <pointLight position={[0.2, 1.5, -0.8]} intensity={2.4} distance={3} color="#FFD2A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov },
    bg: "#F3D9A8",
    fog: fogOf("#F3D9A8"),
  };
};

// ─────────────────────────────────────────── 9 outro 73.1–81.6: pull back — the whole bedroom is a felt diorama on the craft table
const outro = (t: number): SceneOut => {
  const k = smooth(ramp(t, 73.1, 80.6));
  const cam = lerp3([0.1, 1.05, 3.4], [0.45, 3.2, 8.2], k);
  const target = lerp3([-0.15, 0.55, 0], [0, 0.75, 0], k) as V3;
  const fov = lerp(38, 40, k);
  const night = ramp(t, 74.0, 78.0);
  const pane = new THREE.Color("#FFE3B0").lerp(new THREE.Color("#3E3A7A"), night).getStyle();
  const bubble = pop(t, 75.2, 0.8);
  return {
    node: (
      <Set target={target} back={NIGHT} wallZ={-4} keyPos={[-6, 6, 5]} keyI={2.5} span={11}>
        <group position={[0, 0.12, 0]}>
          <mesh geometry={BOX} position={[0, -0.06, 0]} scale={[2.6, 0.12, 1.8]} material={felt("#D9B98C", 2)} castShadow receiveShadow />
          <mesh geometry={BOX} position={[0, 0.8, -0.9]} scale={[2.6, 1.6, 0.06]} material={felt("#9FB3C9", 2)} castShadow receiveShadow />
          <mesh geometry={BOX} position={[-1.3, 0.8, 0]} scale={[0.06, 1.6, 1.8]} material={felt("#8FA3BF", 2)} castShadow receiveShadow />
          <Window position={[0.35, 1.05, -0.85]} w={0.6} h={0.55} pane={pane} emissive={0.3}>
            {night > 0.5 && <Pompom position={[0.12, 0.05, 0.02]} color="#FFF1C8" r={0.06 * night} />}
          </Window>
          <Bed x={-0.55} z={-0.05} w={0.75} l={1.2} s={1} />
          <LyingFox t={t} position={[-0.55, 0.35, 0.05]} heading={-0.25} s={0.55} cap />
          {bubble > 0 && <DreamCard t={t} position={[-0.25, 1.05, 0.0]} scale={0.45 * bubble} />}
          <FeltModel id={GLB.shelf} size={0.6} tint={WOOD} mix={0.5} position={[0.95, 0, -0.65]} />
          <FeltModel id={GLB.lamp} size={1.0} tint={GOLD} mix={0.5} position={[0.35, 0, -0.55]} />
          <FeltModel id={GLB.bedside} size={0.38} tint={WOOD_LT} mix={0.5} position={[0.05, 0, -0.55]} />
          <pointLight position={[0.35, 0.95, -0.4]} intensity={2.5} distance={2} color="#FFC870" />
        </group>
        <Spool position={[-2.0, 0, 1.3]} color={GOLD} />
        <Spool position={[2.0, 0, 0.9]} color={TEAL} s={0.8} />
        <Pompom position={[1.6, 0, 1.6]} color={PINK} />
        <Pin position={[-1.5, 0, 1.8]} color={RED} />
        <pointLight position={[0, 2.6, 1.4]} intensity={4} distance={5} color="#FFD8A0" />
      </Set>
    ),
    shot: { pos: cam, target, fov },
    bg: NIGHT,
    fog: FOG,
  };
};

export const SCENE_FN: Record<SceneId, (t: number) => SceneOut> = { hook, brain, many, inertia, twins, mouse, hoop, book, outro };
export { CYL };
