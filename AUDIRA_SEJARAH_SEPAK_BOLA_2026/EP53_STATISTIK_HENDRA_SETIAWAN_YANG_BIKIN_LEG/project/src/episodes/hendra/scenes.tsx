// EP53 "Statistik Hendra Setiawan" — one felt diorama + moving camera per scene (multi-scene director, see Ep53Film.tsx).
// hook · intro · kido · ahsan · daddies · thomas · rare · payoff. Puppets are faceless wool dolls; poses step on twos (st()).
import React from "react";
import * as THREE from "three";
import type { FilmShot } from "../../core/scene/FilmScene.tsx";
import { mulberry32 } from "../../kits/feltcraft/core/motion";
import { CONE, Fuzzy, SPHERE } from "../../kits/feltcraft/scene/Fuzzy";
import {
  BACKDROP, Backdrop, Badge, CREAM, Carrier, FeltModel, GOLD, Lights, OAT, P, PINK, Pin, Ply, Pompom, RED, RUST,
  StitchFrame, TEAL, Table, TextPatch, felt, solveTargetY,
} from "./felt.tsx";
import { clamp01, lerp, lerp3, pop, ramp, st, type SceneId, type V3 } from "./timeline.ts";

export type SceneOut = { node: React.ReactNode; shot: FilmShot; bg: string; fog: [string, number, number] };

const INK = P.hudInk;
const SKIN = "#D9A47A";
const HAIR = "#2E1C12";
const COURT = "#3F8F5A";
const SEA = "#9CC9E0";
const LAND = "#7FB069";
const WOOD = "#A8754A";
const DIM = "#D9C9A8";

const GLB = {
  bench: "amphitheatre-bench-row-d72422",
  board: "bamboo-notice-board-f1e26d",
  cake: "layer-cake-45d142",
  score: "match-scoreboard-58f51e",
  truss: "stage-lighting-truss-run-34a824",
  cabinet: "trophy-cabinet-e963ac",
};

const shade = (c: string, f: number) => new THREE.Color(c).multiplyScalar(f).getStyle();
// r2: warm haze toward the wall colour; subject (~3.5 u) stays clear, hills and wall (6-7 u) fade back.
const fogOf = (c: string): [string, number, number] => [shade(c, 0.92), 5, 14];
const BOX = new THREE.BoxGeometry(1, 1, 1);
const count = (t: number, from: number, to: number, a: number, b: number) => Math.round(lerp(from, to, ramp(t, a, b)));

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

/** Camera pose whose `feet` point lands at y `px` (subject base at the karaoke band's top edge).
 *  `k` < 1 dollies the camera toward the feet (r2: subjects were framed too small). */
const frame = (cam: V3, feet: V3, tx: number, tz: number, fov: number, k = 1, px = 1272): FilmShot => {
  const c: V3 = [feet[0] + (cam[0] - feet[0]) * k, feet[1] + (cam[1] - feet[1]) * k, feet[2] + (cam[2] - feet[2]) * k];
  return { pos: c, target: [tx, solveTargetY(c, feet, tx, tz, fov, px), tz], fov };
};

/** Table point (y 0) seen at NDC (nx, ny) from `shot`: places foreground props in screen space. */
const floorAt = (shot: FilmShot, nx: number, ny: number): V3 => {
  const c = new THREE.PerspectiveCamera(shot.fov ?? 40, 9 / 16, 0.05, 100);
  c.position.set(...shot.pos);
  c.lookAt(new THREE.Vector3(...shot.target));
  c.updateMatrixWorld();
  const d = new THREE.Vector3(nx, ny, 0.5).unproject(c).sub(c.position).normalize();
  const s = d.y < -1e-4 ? -c.position.y / d.y : 3;
  return [c.position.x + d.x * s, 0, c.position.z + d.z * s];
};

// ───────────────────────────── shared set + props
const TABLE = "#DCC79C";
const GRASS = "#5E9E4E";
const RUNNER = "#4E9E64";

/** Midground: two rows of stitched felt hills between the props and the wall (layered depth). */
const Hills: React.FC<{ x: number; back: string; wallZ: number }> = ({ x, back, wallZ }) => {
  const rows = [
    { z: wallZ + 0.35, f: 0.78, h: 0.75, xs: [-2.6, -1.2, 0.3, 1.7, 3.1] },
    { z: wallZ + 0.75, f: 0.9, h: 0.5, xs: [-2.0, -0.5, 1.0, 2.4] },
  ];
  return (
    <group>
      {rows.map((rw, ri) =>
        rw.xs.map((hx, j) => {
          const w = 0.8 + ((j * 37 + ri * 11) % 5) * 0.12;
          const h = rw.h * (0.8 + ((j * 13) % 3) * 0.15);
          const arc: V3[] = [];
          for (let i = 0; i <= 16; i++) {
            const a = (i / 16) * Math.PI;
            arc.push([Math.cos(a) * w * 1.005, Math.sin(a) * h * 1.005, 0]);
          }
          return (
            <group key={`${ri}-${j}`} position={[x + hx, 0, rw.z]}>
              <mesh geometry={SPHERE} scale={[w, h, 0.22]} material={felt(shade(back, rw.f - (j % 2) * 0.06), 2)} receiveShadow />
              <Ply points={arc} r={0.011} color={CREAM} />
            </group>
          );
        }),
      )}
    </group>
  );
};

/** Grass tuft: a few felt blades. */
const Tuft: React.FC<{ position: V3; s?: number; color?: string }> = ({ position, s = 1, color = GRASS }) => (
  <group position={position} scale={s}>
    {[[-0.035, 0.09, -0.25], [0, 0.12, 0], [0.035, 0.08, 0.3], [0.015, 0.1, -0.1]].map(([dx, h, r], i) => (
      <mesh key={i} geometry={CONE} position={[dx, h / 2, (i % 2) * 0.02]} rotation={[0, 0, r]} scale={[0.028, h, 0.028]} material={felt(i % 2 ? shade(color, 1.15) : color, 1)} castShadow />
    ))}
  </group>
);

/** Foreground felt layer under the subject: stitched court runner, lying shuttles, tufts, pompoms (all below NDC y -0.6). */
const Fore: React.FC<{ shot: FilmShot }> = ({ shot }) => {
  const far = floorAt(shot, 0, -0.64);
  const near = floorAt(shot, 0, -1.05);
  const L = floorAt(shot, -1.3, -0.84), Rt = floorAt(shot, 1.3, -0.84);
  const cz = (far[2] + near[2]) / 2, dz = Math.max(0.1, near[2] - far[2]);
  const w = Math.max(1, Rt[0] - L[0]);
  const cx = (L[0] + Rt[0]) / 2;
  const sc = Math.max(0.6, Math.min(1.4, dz * 1.1));
  const at = (nx: number, ny: number) => floorAt(shot, nx, ny);
  const lineZ = far[2] + dz * 0.32;
  const stitch = (z: number): V3[] => [[cx - w / 2, 0.034, z], [cx + w / 2, 0.034, z]];
  return (
    <group>
      <mesh geometry={BOX} position={[cx, 0.014, cz]} scale={[w, 0.028, dz]} material={felt(RUNNER, 2)} receiveShadow />
      <mesh geometry={BOX} position={[cx, 0.03, lineZ]} scale={[w, 0.006, 0.03 * sc]} material={felt(CREAM, 1)} receiveShadow />
      <Ply points={stitch(far[2] + 0.025)} r={0.008} color={CREAM} />
      <Ply points={stitch(lineZ + 0.05 * sc)} r={0.007} color={RUST} />
      <Tuft position={at(-0.78, -0.76)} s={sc * 1.1} />
      <Tuft position={at(-0.55, -0.9)} s={sc * 0.8} />
      <Tuft position={at(0.82, -0.82)} s={sc} />
      <group position={at(0.5, -0.8)} rotation={[0, 0.6, 0]}>
        <Shuttle position={[0, 0.04, 0]} rot={Math.PI / 2} s={sc * 1.3} />
      </group>
      <group position={at(-0.2, -0.92)} rotation={[0, -0.9, 0]}>
        <Shuttle position={[0, 0.04, 0]} rot={Math.PI / 2} s={sc * 1.2} />
      </group>
      <Pompom position={at(0.18, -0.95)} color={GOLD} r={0.05 * sc} />
      <Pompom position={at(-0.95, -0.95)} color={PINK} r={0.06 * sc} />
      <Pompom position={at(0.98, -0.97)} color={RED} r={0.05 * sc} />
    </group>
  );
};

const Set: React.FC<{ target: V3; back: string; shot: FilmShot; wallZ?: number; keyPos?: V3; keyI?: number; hemi?: number; children?: React.ReactNode }> = ({
  target, back, shot, wallZ = -2.6, keyPos, keyI, hemi = 0.7, children,
}) => (
  <group>
    <Backdrop color={shade(back, 0.6)} z={wallZ} x={target[0]} />
    <Table x={target[0]} color={TABLE} />
    <Hills x={target[0]} back={back} wallZ={wallZ} />
    <Carrier z={1.7} x0={target[0] - 8} x1={target[0] + 8} />
    {children}
    <Fore shot={shot} />
    <Lights target={target} keyPos={keyPos} keyI={keyI} hemi={hemi} span={6} />
    <pointLight position={[target[0] - 1.2, target[1] + 1.8, target[2] + 2.4]} intensity={3.2} distance={5} color="#FFC890" />
    <directionalLight position={[target[0] + 1.8, target[1] + 3.2, target[2] - 4]} intensity={2.4} color="#FFD9A8" />
    {/* r2 soft fill from camera-right + warm floor bounce so the foreground does not fall to black */}
    <directionalLight position={[shot.pos[0] + 3, shot.pos[1] + 1, shot.pos[2] + 2]} intensity={0.9} color="#FFE9CC" />
    <pointLight position={[shot.pos[0], 0.7, shot.pos[2] - 1.0]} intensity={2.2} distance={4} color="#FFD7A0" />
  </group>
);

/** Opaque felt patch with a running-stitch frame; children sit on its front face. */
const Patch: React.FC<{ w: number; h: number; color: string; stitch?: string; d?: number; position?: V3; rotation?: V3; scale?: number; children?: React.ReactNode }> = ({
  w, h, color, stitch = CREAM, d = 0.05, position, rotation, scale = 1, children,
}) => (
  <group position={position} rotation={rotation} scale={scale}>
    <mesh geometry={roundGeo(w, h, Math.min(w, h) * 0.18, d)} material={felt(color, 1)} castShadow receiveShadow />
    <group position={[0, 0, d / 2 + 0.004]}>
      <StitchFrame w={w} h={h} color={stitch} step={0.06} r={0.009} inset={0.05} />
    </group>
    <group position={[0, 0, d / 2 + 0.01]}>{children}</group>
  </group>
);

/** Badminton racket, handle at origin pointing +y. */
const Racket: React.FC<{ color?: string }> = ({ color = TEAL }) => {
  const ring: V3[] = [];
  for (let i = 0; i < 24; i++) {
    const a = (i / 24) * Math.PI * 2;
    ring.push([Math.cos(a) * 0.085, 0.3 + Math.sin(a) * 0.11, 0]);
  }
  return (
    <group>
      <mesh position={[0, 0.09, 0]} material={felt(INK, 1)} castShadow>
        <cylinderGeometry args={[0.014, 0.014, 0.18, 8]} />
      </mesh>
      <mesh position={[0, 0.2, 0]} material={felt(color, 1)}>
        <cylinderGeometry args={[0.006, 0.006, 0.1, 6]} />
      </mesh>
      <mesh geometry={BOX} position={[0, 0.3, 0]} scale={[0.15, 0.2, 0.004]} material={felt(CREAM, 1)} />
      <Ply points={ring} r={0.012} color={color} closed />
    </group>
  );
};

/** Faceless wool badminton puppet: feet at the group origin, ~1.15 tall before `s`. */
const Puppet: React.FC<{ x: number; z: number; y?: number; shirt: string; shorts?: string; yaw?: number; raise?: number; s?: number; lean?: number; t: number; seed?: number }> = ({
  x, z, y = 0, shirt, shorts = CREAM, yaw = 0, raise = 0, s = 0.6, lean = 0, t, seed = 0,
}) => {
  const q = st(t + seed * 0.37);
  const breathe = Math.sin(q * 3.1 + seed) * 0.012;
  const arm = -lerp(2.7, 0.3, clamp01(raise));
  return (
    <group position={[x, y, z]} rotation={[0, yaw, lean]} scale={s}>
      {[-0.08, 0.08].map((lx, i) => (
        <group key={i}>
          <mesh position={[lx, 0.2, 0]} material={felt(SKIN, 1)} castShadow>
            <cylinderGeometry args={[0.055, 0.05, 0.4, 10]} />
          </mesh>
          <mesh geometry={BOX} position={[lx, 0.03, 0.03]} scale={[0.11, 0.06, 0.17]} material={felt(CREAM, 1)} castShadow />
        </group>
      ))}
      <mesh position={[0, 0.47, 0]} material={felt(shorts, 1)} castShadow>
        <cylinderGeometry args={[0.15, 0.17, 0.18, 14]} />
      </mesh>
      <Fuzzy geometry={SPHERE} color={shirt} position={[0, 0.72 + breathe, 0]} scale={[0.18, 0.24, 0.14]} shells={2} spacing={0.04} />
      {/* stitched seams: waist band, neckline, shorts hem */}
      <mesh position={[0, 0.56 + breathe, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 0.78, 1]} material={felt(CREAM, 1)}>
        <torusGeometry args={[0.165, 0.012, 6, 28]} />
      </mesh>
      <mesh position={[0, 0.93 + breathe, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt(CREAM, 1)}>
        <torusGeometry args={[0.07, 0.012, 6, 20]} />
      </mesh>
      <mesh position={[0, 0.385, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt(RUST, 1)}>
        <torusGeometry args={[0.172, 0.01, 6, 28]} />
      </mesh>
      <Fuzzy geometry={SPHERE} color={SKIN} position={[0, 1.06 + breathe, 0]} scale={0.14} shells={2} spacing={0.04} />
      <mesh position={[0, 1.075 + breathe, -0.01]} rotation={[-0.3, 0, 0]} material={felt(HAIR, 1)} castShadow>
        <sphereGeometry args={[0.152, 20, 12, 0, Math.PI * 2, 0, Math.PI * 0.5]} />
      </mesh>
      <group position={[-0.19, 0.86, 0]} rotation={[0, 0, 0.25]}>
        <mesh position={[0, -0.17, 0]} material={felt(SKIN, 1)} castShadow>
          <cylinderGeometry args={[0.042, 0.04, 0.34, 8]} />
        </mesh>
      </group>
      <group position={[0.19, 0.86, 0]} rotation={[0, 0, arm]}>
        <mesh position={[0, 0.17, 0]} material={felt(SKIN, 1)} castShadow>
          <cylinderGeometry args={[0.042, 0.04, 0.34, 8]} />
        </mesh>
        <group position={[0, 0.33, 0]}>
          <Racket />
        </group>
      </group>
    </group>
  );
};

/** Wool shuttlecock: cork at origin, feather skirt along +y. */
const Shuttle: React.FC<{ position: V3; rot?: number; s?: number }> = ({ position, rot = 0, s = 1 }) => (
  <group position={position} rotation={[0, 0, rot]} scale={s}>
    <Fuzzy geometry={SPHERE} color={CREAM} position={[0, 0.035, 0]} scale={0.035} shells={3} spacing={0.06} />
    <mesh geometry={CONE} position={[0, 0.095, 0]} rotation={[Math.PI, 0, 0]} scale={[0.06, 0.09, 0.06]} material={felt(CREAM, 1)} castShadow />
    <mesh position={[0, 0.06, 0]} rotation={[Math.PI / 2, 0, 0]} material={felt(RED, 1)}>
      <torusGeometry args={[0.03, 0.007, 6, 18]} />
    </mesh>
  </group>
);

/** Green felt court on the oatmeal table, net across x = 0. */
const Court: React.FC<{ L?: number; W?: number; position?: V3 }> = ({ L = 1.8, W = 0.9, position }) => {
  const y = 0.043;
  const line = (px: number, pz: number, sx: number, sz: number, k: number) => (
    <mesh key={k} geometry={BOX} position={[px, y, pz]} scale={[sx, 0.006, sz]} material={felt(CREAM, 1)} receiveShadow />
  );
  const sv = L * 0.147;
  const lines = [
    line(0, W / 2 - 0.01, L, 0.018, 0), line(0, -W / 2 + 0.01, L, 0.018, 1),
    line(0, W / 2 - 0.08, L, 0.012, 2), line(0, -W / 2 + 0.08, L, 0.012, 3),
    line(L / 2 - 0.01, 0, 0.018, W, 4), line(-L / 2 + 0.01, 0, 0.018, W, 5),
    line(sv, 0, 0.016, W, 6), line(-sv, 0, 0.016, W, 7),
    line((sv + L / 2) / 2, 0, L / 2 - sv, 0.012, 8), line(-(sv + L / 2) / 2, 0, L / 2 - sv, 0.012, 9),
    line(L / 2 - 0.06, 0, 0.012, W, 10), line(-L / 2 + 0.06, 0, 0.012, W, 11),
  ];
  const netZ: number[] = [];
  for (let zz = -W / 2; zz <= W / 2 + 1e-6; zz += 0.075) netZ.push(zz);
  return (
    <group position={position}>
      <mesh geometry={BOX} position={[0, 0.02, 0]} scale={[L, 0.04, W]} material={felt(COURT, 2)} castShadow receiveShadow />
      {lines}
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[0, 0.23, sd * (W / 2 + 0.03)]} material={felt(INK, 1)} castShadow>
          <cylinderGeometry args={[0.014, 0.016, 0.42, 8]} />
        </mesh>
      ))}
      {[0.24, 0.29, 0.34, 0.39].map((ny, i) => (
        <mesh key={`h${i}`} geometry={BOX} position={[0, ny, 0]} scale={[0.006, 0.006, W]} material={felt("#3A2A22", 1)} />
      ))}
      {netZ.map((nz, i) => (
        <mesh key={`v${i}`} geometry={BOX} position={[0, 0.315, nz]} scale={[0.006, 0.17, 0.006]} material={felt("#3A2A22", 1)} />
      ))}
      <mesh geometry={BOX} position={[0, 0.41, 0]} scale={[0.014, 0.026, W + 0.04]} material={felt(CREAM, 1)} castShadow />
    </group>
  );
};

/** Gold felt cup (lathe) with two loop handles; base at origin. */
const Trophy: React.FC<{ position: V3; s?: number; color?: string; label?: string }> = ({ position, s = 1, color = GOLD, label }) => {
  const pts = [
    [0.001, 0], [0.13, 0], [0.13, 0.05], [0.06, 0.08], [0.035, 0.2], [0.05, 0.25], [0.15, 0.33], [0.17, 0.52], [0.155, 0.53], [0.001, 0.53],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  return (
    <group position={position} scale={s}>
      <mesh material={felt(color, 1)} castShadow receiveShadow>
        <latheGeometry args={[pts, 32]} />
      </mesh>
      {[-1, 1].map((sd) => (
        <mesh key={sd} position={[sd * 0.19, 0.42, 0]} rotation={[0, 0, sd * 0.2]} material={felt(color, 1)} castShadow>
          <torusGeometry args={[0.06, 0.016, 8, 20, Math.PI * 1.3]} />
        </mesh>
      ))}
      {label && <TextPatch lines={[label]} w={0.24} h={0.1} d={0.02} size={150} bg={CREAM} ink={INK} position={[0, 0.03, 0.14]} />}
    </group>
  );
};

/** Thomas Cup: tall lidded gold cup on a red felt plinth; base at origin. */
const ThomasCup: React.FC<{ position: V3; s?: number }> = ({ position, s = 1 }) => {
  const pts = [
    [0.001, 0], [0.2, 0], [0.2, 0.06], [0.08, 0.1], [0.05, 0.3], [0.07, 0.36], [0.2, 0.46], [0.22, 0.68], [0.18, 0.72], [0.2, 0.76], [0.12, 0.86], [0.04, 0.9], [0.001, 0.92],
  ].map(([a, b]) => new THREE.Vector2(a, b));
  return (
    <group position={position} scale={s}>
      <mesh geometry={roundGeo(0.6, 0.26, 0.05, 0.6)} position={[0, 0.13, 0]} material={felt(RED, 1)} castShadow receiveShadow />
      <group position={[0, 0.26, 0]}>
        <mesh material={felt(GOLD, 1)} castShadow receiveShadow>
          <latheGeometry args={[pts, 36]} />
        </mesh>
        {[-1, 1].map((sd) => (
          <mesh key={sd} position={[sd * 0.25, 0.58, 0]} rotation={[0, 0, sd * 0.15]} material={felt(GOLD, 1)} castShadow>
            <torusGeometry args={[0.08, 0.02, 8, 20, Math.PI * 1.3]} />
          </mesh>
        ))}
        <Pompom position={[0, 0.9, 0]} color={GOLD} r={0.05} />
      </group>
    </group>
  );
};

/** Gold medal on a red/white ribbon; disc centre at origin, facing +z. */
const Medal: React.FC<{ position: V3; s?: number; text?: string[] }> = ({ position, s = 1, text = ["EMAS"] }) => (
  <group position={position} scale={s}>
    <mesh geometry={BOX} position={[-0.05, 0.2, -0.01]} rotation={[0, 0, -0.35]} scale={[0.06, 0.26, 0.01]} material={felt(RED, 1)} castShadow />
    <mesh geometry={BOX} position={[0.05, 0.2, -0.01]} rotation={[0, 0, 0.35]} scale={[0.06, 0.26, 0.01]} material={felt(CREAM, 1)} castShadow />
    <Badge text={text} r={0.12} bg={GOLD} ink={INK} emissive={0.15} />
  </group>
);

/** Wall calendar patch: red header strip, big date. */
const Calendar: React.FC<{ position: V3; lines: string[]; scale?: number; w?: number }> = ({ position, lines, scale = 1, w = 0.5 }) => (
  <group position={position} scale={scale}>
    <TextPatch lines={lines} w={w} h={0.5} d={0.04} size={170} bg={CREAM} ink={RED} />
    <mesh geometry={BOX} position={[0, 0.27, 0]} scale={[w, 0.07, 0.05]} material={felt(RED, 1)} castShadow />
    {[-0.14, 0.14].map((rx) => (
      <mesh key={rx} position={[rx * (w / 0.5), 0.32, 0.03]} material={felt(INK, 1)}>
        <torusGeometry args={[0.02, 0.006, 6, 12]} />
      </mesh>
    ))}
  </group>
);

const Confetti: React.FC<{ t: number; from: number; n?: number; w?: number; seed?: number }> = ({ t, from, n = 46, w = 2.2, seed = 53 }) => {
  if (t < from) return null;
  const q = st(t) - from;
  const rnd = mulberry32(seed);
  return (
    <group>
      {Array.from({ length: n }, (_, i) => {
        const x = (rnd() - 0.5) * w, z = (rnd() - 0.3) * 0.9, d = rnd() * 1.4, v = 0.45 + rnd() * 0.35, r0 = rnd() * 6;
        const y = 2.3 - ((q * v + d) % 2.3);
        return (
          <mesh key={i} geometry={BOX} position={[x + Math.sin(q * 2 + r0) * 0.05, y, z]} rotation={[r0 + q * 3, r0 * 0.7 + q * 2, 0]} scale={[0.04, 0.025, 0.006]} material={felt(i % 2 ? RED : CREAM, 1)} />
        );
      })}
    </group>
  );
};

/** Java island felt cut-out (normalised outline, ~2 wide). */
const javaGeo = (() => {
  const pts = [
    [-1, 0.05], [-0.85, 0.13], [-0.6, 0.15], [-0.35, 0.12], [-0.15, 0.17], [0.1, 0.14], [0.35, 0.19], [0.6, 0.13], [0.85, 0.11], [1, 0.03],
    [0.95, -0.06], [0.7, -0.1], [0.4, -0.16], [0.1, -0.12], [-0.2, -0.17], [-0.5, -0.14], [-0.8, -0.1], [-0.95, -0.04],
  ];
  const s = new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelEnabled: false });
  return g;
})();

// ───────────────────────────── c00 hook · 0–8 s: juara dunia di umur 35, kue lilin 35 di lapangan
const hook = (t: number): SceneOut => {
  const k = ramp(t, 0, 7.9);
  const cam = lerp3([-0.55, 1.2, 4.3], [0.35, 0.95, 3.5], k);
  const fov = 40;
  const tx = lerp(-0.05, 0.08, k);
  const q = st(t);
  const fly = ramp(q, 0.2, 1.4);
  const sh: V3 = [lerp(-1.3, -0.38, fly), 0.04 + Math.sin(fly * Math.PI) * 0.9, lerp(0.2, 0.62, fly)];
  const cakeH = 0.55 * (0.25 / 0.32);
  const flick = 1 + Math.sin(q * 17) * 0.12;
  const back = BACKDROP;
  const shot = frame(cam, [tx, 0, 0.78], tx, 0, fov, 0.9);
  return {
    node: (
      <Set target={[tx, 0.5, 0]} back={back} shot={shot}>
        <Court position={[0, 0, -0.35]} />
        <FeltModel id={GLB.cake} size={0.55} tint={PINK} mix={0.35} position={[-0.02, 0, 0.5]} />
        {[-0.07, 0.07].map((cx, i) => (
          <group key={i} position={[-0.02 + cx, cakeH, 0.5]}>
            <TextPatch lines={[i ? "5" : "3"]} w={0.12} h={0.17} d={0.05} size={420} bg={CREAM} ink={RED} position={[0, 0.085 * pop(t, 0.35 + i * 0.25, 0.4), 0]} scale={Math.max(0.001, pop(t, 0.35 + i * 0.25, 0.4))} />
            <mesh position={[0, 0.2, 0]} scale={[0.026 * flick, 0.05 * flick, 0.026]}>
              <sphereGeometry args={[1, 12, 10]} />
              <meshStandardMaterial color="#FFB347" emissive="#FF9A2E" emissiveIntensity={2.2} />
            </mesh>
          </group>
        ))}
        <pointLight position={[-0.02, cakeH + 0.3, 0.6]} intensity={0.9} distance={1.6} color="#FFB060" />
        <Puppet t={t} x={0.6} z={-0.25} shirt={RED} raise={lerp(0.2, 1, ramp(t, 0.6, 1.6)) - Math.max(0, Math.sin(q * 5)) * 0.08 * ramp(t, 1.6, 2)} s={0.62} yaw={-0.35} />
        <Shuttle position={sh} rot={fly < 1 ? q * 6 : 1.4} s={1.2} />
        <Pompom position={[-0.75, 0, -0.6]} color={GOLD} r={0.09} />
        <Pompom position={[0.95, 0, 0.25]} color={TEAL} r={0.07} />
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c01 intro · 8–21 s: Pemalang 1984 · 20+ tahun · 631 menang / 240 kalah
const intro = (t: number): SceneOut => {
  const pan = ramp(t, 15.0, 16.2);
  const drift = ramp(t, 8, 15);
  const cx = lerp(lerp(-0.25, 0.15, drift), 3.05 + 0.08 * ramp(t, 16.2, 21), pan);
  const cam: V3 = [cx, lerp(1.25, 1.1, pan), lerp(4.8, 4.5, ramp(t, 8, 21))];
  const fov = 40;
  const q = st(t);
  const grow = lerp(0.42, 0.56, ramp(t, 13.0, 14.0));
  const win = count(st(t), 0, 631, 15.4, 16.4);
  const loss = count(st(t), 0, 240, 18.0, 18.9);
  const back = "#E2B86A";
  const shot = frame(cam, [cx, 0, 0.62], cx, 0, fov, lerp(1, 0.86, pan));
  return {
    node: (
      <Set target={[cx, 0.6, 0]} back={back} shot={shot}>
        {/* Java map board */}
        <group position={[0, 0, -0.1]}>
          {[-0.65, 0.65].map((lx) => (
            <mesh key={lx} geometry={BOX} position={[lx, 0.18, -0.02]} scale={[0.06, 0.36, 0.06]} material={felt(WOOD, 1)} castShadow />
          ))}
          <Patch w={1.7} h={0.86} color={SEA} position={[0, 0.78, 0]}>
            <mesh geometry={javaGeo} position={[0, -0.02, 0]} scale={[0.72, 0.9, 1]} material={felt(LAND, 1)} castShadow />
            <group position={[-0.12, 0.13, 0.03]} scale={Math.max(0.001, pop(t, 8.9, 0.4))}>
              <group rotation={[Math.PI / 2, 0, 0]}>
                <Pin position={[0, 0, 0]} color={RED} tilt={0.15} />
              </group>
            </group>
            <TextPatch lines={["PEMALANG"]} w={0.46} h={0.11} d={0.02} size={110} bg={CREAM} ink={INK} position={[-0.12, 0.3, 0.02]} scale={Math.max(0.001, pop(t, 9.1, 0.35))} />
          </Patch>
        </group>
        <Puppet t={t} x={0.62} z={0.45} shirt={RED} s={grow} raise={0.55 + Math.sin(q * 2.4) * 0.12} yaw={-0.3} />
        {/* career record board */}
        <group position={[3.05, 0, 0]}>
          <FeltModel id={GLB.score} size={1.9} tint={RUST} mix={0.45} position={[0, 0, -0.9]} />
          {/* two separate upright boards on wooden legs: 631 MENANG big (left), 240 KALAH small (right) */}
          {[-0.58, -0.14, 0.24, 0.56].map((lx) => (
            <mesh key={lx} geometry={BOX} position={[lx, 0.3, 0.02]} scale={[0.04, 0.6, 0.04]} material={felt(WOOD, 1)} castShadow />
          ))}
          <TextPatch lines={[String(win), "MENANG"]} w={0.6} h={0.5} d={0.06} size={180} bg={GOLD} ink={INK} position={[-0.36, 0.84, 0.06]} />
          <group position={[0.4, 0.66, 0.06]} scale={1 + 0.12 * Math.sin(Math.PI * clamp01((t - 18.0) / 0.9))}>
            <TextPatch lines={[String(t < 18.0 ? 240 : loss), "KALAH"]} w={0.42} h={0.34} d={0.05} size={130} bg={CREAM} ink={RED} />
          </group>
          <Puppet t={t} x={0.02} z={0.5} shirt={RED} s={0.62} raise={0.85 + Math.sin(q * 2.4) * 0.1} seed={1} />
        </group>
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

/** Doubles rally: returns shuttle position and which side is hitting (−1 red, +1 gold). */
const rally = (t: number, period = 1.1) => {
  const q = st(t);
  const n = Math.floor(q / period);
  const ph = (q / period) % 1;
  const dir = n % 2 ? -1 : 1;
  const x = lerp(-0.42 * dir, 0.45 * dir, ph);
  const y = 0.62 + Math.sin(ph * Math.PI) * 0.55;
  return { pos: [x, y, 0.08] as V3, ph, hitter: dir > 0 ? -1 : 1 };
};

// ───────────────────────────── c02 kido · 21–37.5 s: Kido · 2007 · #1 · Beijing 2008 · 17 Agustus
const kido = (t: number): SceneOut => {
  const k = ramp(t, 21, 37.5);
  const cam = lerp3([-0.95, 1.3, 4.5], [0.85, 1.05, 3.9], k);
  const fov = 42;
  const tx = lerp(-0.2, 0.15, k);
  const playing = t < 32.6;
  const r = rally(t);
  const swingRed = playing && r.hitter === -1 ? 1 - Math.min(1, r.ph * 4) : 0.25;
  const swingGold = playing && r.hitter === 1 ? 1 - Math.min(1, r.ph * 4) : 0.25;
  const beaten = ramp(t, 34.0, 34.6);
  const win = ramp(t, 32.6, 33.2);
  const medalY = lerp(-0.3, 1.02, ramp(st(t), 32.4, 33.4));
  const back = "#D98C6A";
  const shot = frame(cam, [tx, 0, 0.62], tx, 0, fov, 0.92);
  return {
    node: (
      <Set target={[tx, 0.5, 0]} back={back} shot={shot}>
        <FeltModel id={GLB.truss} size={2.0} tint={RUST} mix={0.5} position={[0, 0, -1.35]} />
        <Court position={[0, 0, 0]} />
        <Puppet t={t} x={-0.38} z={0.2} shirt={RED} yaw={Math.PI / 2 - 0.5} raise={Math.max(swingRed, win)} s={0.6} />
        <Puppet t={t} x={-0.68} z={-0.18} shirt={RED} yaw={Math.PI / 2 - 0.3} raise={Math.max(0.3, win)} s={0.6} seed={2} />
        <Puppet t={t} x={0.42} z={-0.18} shirt={GOLD} shorts={RUST} yaw={-Math.PI / 2 + 0.4} raise={swingGold * (1 - beaten)} lean={beaten * 0.35} s={0.6} seed={3} />
        <Puppet t={t} x={0.72} z={0.2} shirt={GOLD} shorts={RUST} yaw={-Math.PI / 2 + 0.5} raise={0.3 * (1 - beaten)} lean={beaten * 0.3} s={0.6} seed={4} />
        {playing && <Shuttle position={r.pos} rot={r.hitter * 1.2} s={1.1} />}
        {t > 26.4 && t < 31.2 && <Badge text={["#1"]} r={0.15} bg={GOLD} ink={INK} position={[-0.55, 1.0, 0.2]} scale={pop(t, 26.4, 0.4)} emissive={0.1} />}
        {t > 32.3 && <Medal position={[0, medalY, 0.25]} s={1.7} text={["2008"]} />}
        {t > 36.1 && <Calendar position={[-0.5, 1.12, 0.35]} lines={["17", "AGUSTUS"]} scale={pop(t, 36.1, 0.35) * 0.8} />}
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c03 ahsan · 37.5–49.5 s: Ahsan · #1 2013 · JD 2013 & 2015 · Asian Games 2014
const STEP_X = [-0.02, 0.38, 0.78];
const STEP_H = [0.18, 0.36, 0.54];
const ahsan = (t: number): SceneOut => {
  const k = ramp(t, 37.5, 49.5);
  const cam = lerp3([-0.15, 1.25, 5.3], [0.3, 1.3, 5.0], k);
  const fov = 40;
  const tx = lerp(0.1, 0.15, k);
  const q = st(t);
  const climb = ramp(q, 40.2, 42.8) * 2.999;
  const i = Math.floor(climb);
  const f = climb - i;
  const hop = Math.sin(f * Math.PI) * 0.12;
  const px = lerp(STEP_X[i] - 0.55 * (i === 0 ? 1 : 0), STEP_X[i], i === 0 ? f : 1) + (i > 0 ? (STEP_X[i] - STEP_X[i - 1]) * (f - 1) * (1 - f) * 0 : 0);
  const climbX = i === 0 ? lerp(-0.95, STEP_X[0], f) : lerp(STEP_X[i - 1], STEP_X[i], f);
  const climbY = i === 0 ? lerp(0, STEP_H[0], ramp(f, 0.4, 1)) + hop : lerp(STEP_H[i - 1], STEP_H[i], ramp(f, 0.3, 0.8)) + hop;
  void px;
  const top = t > 42.8;
  const back = "#E6C79A";
  const colors = [TEAL, PINK, GOLD];
  const shot = frame(cam, [tx, 0, 0.66], tx, 0, fov);
  return {
    node: (
      <Set target={[tx, 0.6, 0]} back={back} shot={shot}>
        {STEP_X.map((sx, j) => (
          <group key={j}>
            <mesh geometry={roundGeo(0.4, STEP_H[j], 0.06, 0.62)} position={[sx, STEP_H[j] / 2, 0]} material={felt(colors[j], 1)} castShadow receiveShadow />
            <TextPatch lines={[String(3 - j)]} w={0.26} h={0.16} d={0.02} size={300} bg={CREAM} ink={INK} position={[sx, Math.max(0.09, STEP_H[j] / 2), 0.32]} />
          </group>
        ))}
        <Puppet t={t} x={climbX - 0.1} z={0.12} y={climbY} shirt={RED} raise={top ? 0.95 : 0.4} s={0.6} yaw={top ? 0 : 0.6} />
        <Puppet t={t} x={climbX + 0.12} z={-0.12} y={climbY} shirt={RED} shorts={INK} raise={top ? 0.85 : 0.35} s={0.6} yaw={top ? 0 : 0.6} seed={5} />
        {t > 42.5 && <Badge text={["#1"]} r={0.15} bg={GOLD} ink={INK} position={[0.86, 1.32, 0.05]} scale={pop(t, 42.5, 0.4)} emissive={0.1} />}
        {t > 44.1 && <Trophy position={[-0.62, 0, 0.45]} s={0.78 * pop(t, 44.1, 0.4) + 0.001} label="2013" />}
        {t > 45.1 && <Trophy position={[-0.36, 0, 0.5]} s={0.78 * pop(t, 45.1, 0.4) + 0.001} label="2015" />}
        {t > 46.9 && <Medal position={[0.38, 1.2, 0.2]} s={1.3 * pop(t, 46.9, 0.4)} text={["2014"]} />}
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c04 daddies · 49.5–58.4 s: dikira habis · 2019 · 11 final · All England · Basel
const daddies = (t: number): SceneOut => {
  const k = ramp(t, 49.5, 58.4);
  const cam = lerp3([0.55, 1.15, 4.8], [-0.2, 1.3, 4.2], k);
  const fov = 40;
  const tx = lerp(0.05, -0.05, k);
  const q = st(t);
  const up = ramp(q, 51.8, 52.4);
  const cheer = t > 57.2 ? 1 : 0;
  const jump = cheer ? Math.abs(Math.sin((q - 57.2) * 6)) * 0.1 : 0;
  const back = "#D98C8C";
  const slots = Array.from({ length: 11 }, (_, j) => {
    const row = j < 4 ? 0 : j < 8 ? 1 : 2;
    const col = j < 4 ? j : j < 8 ? j - 4 : j - 8;
    const n = row === 2 ? 3 : 4;
    const lit = t >= 52.3 + j * 0.12;
    return { x: (col - (n - 1) / 2) * 0.27, y: 0.25 - row * 0.24, lit, j };
  });
  const shot = frame(cam, [tx, 0, 0.7], tx, 0, fov, 0.88);
  return {
    node: (
      <Set target={[tx, 0.7, 0]} back={back} shot={shot}>
        <FeltModel id={GLB.board} size={1.75} tint={WOOD} mix={0.4} position={[0, 0, -0.45]} />
        <Patch w={1.3} h={0.86} color={CREAM} stitch={RUST} position={[0, 1.08, -0.1]}>
          {slots.map((sl) => (
            <Badge key={sl.j} text={[String(sl.j + 1)]} r={0.1} bg={sl.lit ? GOLD : DIM} ink={INK} position={[sl.x, sl.y, 0.02]} scale={sl.lit ? pop(t, 52.3 + sl.j * 0.12, 0.3) * 0.15 + 0.85 : 0.85} emissive={sl.lit ? 0.12 : 0} />
          ))}
        </Patch>
        {t > 54.4 && <TextPatch lines={["ALL ENGLAND", "2019"]} w={0.62} h={0.28} d={0.03} size={110} bg={RED} ink={CREAM} position={[-0.32, 1.32, 0.0]} rotation={[0, 0, 0.12]} scale={Math.max(0.001, 2 - pop(t, 54.4, 0.25))} />}
        {t > 55.9 && <TextPatch lines={["BASEL", "2019"]} w={0.5} h={0.26} d={0.03} size={120} bg={TEAL} ink={CREAM} position={[0.36, 0.86, 0.02]} rotation={[0, 0, -0.1]} scale={Math.max(0.001, 2 - pop(t, 55.9, 0.25))} />}
        <Puppet t={t} x={-0.32} z={0.45} y={jump} shirt={RED} s={0.55} raise={cheer ? 1 : lerp(0.05, 0.55, up)} lean={(1 - up) * 0.25} />
        <Puppet t={t} x={0.32} z={0.45} y={jump * 0.8} shirt={RED} shorts={INK} s={0.55} raise={cheer ? 0.9 : lerp(0.05, 0.5, up)} lean={-(1 - up) * 0.25} seed={6} />
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c05 thomas · 58.4–65.5 s: 2021 Piala Thomas · penantian 19 tahun
const thomas = (t: number): SceneOut => {
  const k = ramp(t, 58.4, 65.5);
  const a = lerp(-0.4, 0.35, k);
  const d = lerp(3.9, 3.5, k);
  const cam: V3 = [Math.sin(a) * d, 1.15, Math.cos(a) * d];
  const fov = 40;
  const year = count(st(t), 2002, 2021, 61.7, 62.5);
  const back = "#9FC7C4";
  const shot = frame(cam, [0, 0, 0.45], 0, 0, fov, 0.95);
  return {
    node: (
      <Set target={[0, 0.6, 0]} back={back} shot={shot}>
        <ThomasCup position={[0, 0, 0]} s={lerp(0.85, 1.05, pop(t, 58.5, 0.5))} />
        <Puppet t={t} x={-0.62} z={0.25} shirt={RED} s={0.55} raise={1} yaw={0.4} />
        <Puppet t={t} x={0.6} z={0.3} shirt={RED} shorts={INK} s={0.55} raise={0.9} yaw={-0.4} seed={7} />
        {t > 61.6 && <Calendar position={[0.2, 1.3, 0.15]} lines={[String(year)]} w={0.56} scale={pop(t, 61.6, 0.35) * 0.6} />}
        <Confetti t={t} from={59.0} />
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c06 rare · 65.5–79 s: 4 gelar utama · #1 dunia dua kali, dua pasangan
const TITLES: { lines: string[]; at: number }[] = [
  { lines: ["OLIM-", "PIADE"], at: 66.5 },
  { lines: ["JUARA", "DUNIA"], at: 67.6 },
  { lines: ["ASIAN", "GAMES"], at: 68.8 },
  { lines: ["ALL", "ENGLAND"], at: 70.4 },
];
const rare = (t: number): SceneOut => {
  const k1 = ramp(t, 65.5, 72.5);
  const k2 = ramp(t, 74.6, 79);
  const cam = lerp3(lerp3([-0.5, 1.35, 5.0], [0.1, 1.15, 4.3], k1), [0.55, 1.25, 4.6], k2);
  const fov = 40;
  const tx = lerp(-0.05, 0.1, k2);
  const back = "#E8A87C";
  const shot = frame(cam, [tx, 0, 0.62], tx, 0, fov, 0.92);
  return {
    node: (
      <Set target={[tx, 0.7, 0]} back={back} shot={shot}>
        <FeltModel id={GLB.cabinet} size={1.75} tint={WOOD} mix={0.45} position={[0, 0, -0.55]} />
        <mesh geometry={BOX} position={[0, 0.52, 0.12]} scale={[1.75, 0.07, 0.34]} material={felt(OAT, 1)} castShadow receiveShadow />
        {[-0.78, 0.78].map((lx) => (
          <mesh key={lx} geometry={BOX} position={[lx, 0.25, 0.12]} scale={[0.07, 0.5, 0.07]} material={felt(WOOD, 1)} castShadow />
        ))}
        {TITLES.map((ti, j) => {
          const lit = t >= ti.at;
          return (
            <Badge key={j} text={ti.lines} r={0.17} bg={lit ? GOLD : DIM} ink={INK} position={[-0.54 + j * 0.36, 0.78, 0.2]} scale={lit ? 0.85 + 0.15 * pop(t, ti.at, 0.35) : 0.85} emissive={lit ? 0.12 : 0} />
          );
        })}
        {t > 75.0 && <TextPatch lines={["KIDO", "2007"]} w={0.46} h={0.3} d={0.04} size={130} bg={RED} ink={CREAM} position={[-0.42, 1.3, 0.35]} rotation={[0, 0, 0.06]} scale={Math.max(0.001, pop(t, 75.0, 0.35))} />}
        {t > 75.6 && <TextPatch lines={["AHSAN", "2013"]} w={0.46} h={0.3} d={0.04} size={130} bg={TEAL} ink={CREAM} position={[0.42, 1.3, 0.35]} rotation={[0, 0, -0.06]} scale={Math.max(0.001, pop(t, 75.6, 0.35))} />}
        {t > 76.6 && <Badge text={["#1"]} r={0.13} bg={GOLD} ink={INK} position={[0, 1.38, 0.42]} scale={pop(t, 76.6, 0.35)} emissive={0.12} />}
        <Puppet t={t} x={0.95} z={0.5} shirt={RED} s={0.5} raise={t > 76.6 ? 1 : 0.35} yaw={-0.5} />
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

// ───────────────────────────── c07 payoff · 79–96.9 s: Istora Jan 2025 · senior Sep 2025 dua gelar · outro
const payoff = (t: number): SceneOut => {
  const pan = ramp(t, 83.4, 84.8);
  const cx = lerp(lerp(-0.2, 0.1, ramp(t, 79, 83.4)), 3.2, pan);
  const cam: V3 = [cx, lerp(1.25, 1.1, pan), lerp(lerp(4.5, 4.1, ramp(t, 79, 83.4)), lerp(4.4, 3.8, ramp(t, 84.8, 94)), pan)];
  const fov = 40;
  const q = st(t);
  const wave = Math.sin(q * 4) * 0.2;
  const back = BACKDROP;
  const shot = frame(cam, [cx, 0, 0.6], cx, 0, fov, 0.88);
  return {
    node: (
      <Set target={[cx, 0.6, 0]} back={back} shot={shot}>
        {/* Istora: empty stands, one spotlight on the court */}
        <FeltModel id={GLB.bench} size={2.6} tint={RUST} mix={0.4} position={[0, 0, -1.05]} />
        <mesh geometry={BOX} position={[0, 0.15, -1.55]} scale={[2.8, 0.3, 0.5]} material={felt(WOOD, 1)} receiveShadow />
        <FeltModel id={GLB.bench} size={2.6} tint={RUST} mix={0.4} position={[0, 0.3, -1.55]} />
        <Court position={[0, 0, 0]} />
        <Puppet t={t} x={-0.4} z={0.15} shirt={RED} s={0.6} raise={0.8 + wave} yaw={0.15} />
        <spotLight position={[-0.4, 3.0, 1.4]} intensity={5} angle={0.32} penumbra={0.7} distance={7} decay={1} color="#FFE6B8" />
        <TextPatch lines={["ISTORA", "SENAYAN"]} w={0.6} h={0.26} d={0.03} size={120} bg={CREAM} ink={INK} position={[0.45, 0.62, -0.75]} scale={Math.max(0.001, pop(t, 80.6, 0.35))} />
        {/* senior podium */}
        <group position={[3.2, 0, 0]}>
          <mesh geometry={roundGeo(0.5, 0.42, 0.05, 0.5)} position={[0, 0.21, 0]} material={felt(GOLD, 1)} castShadow receiveShadow />
          <mesh geometry={roundGeo(0.42, 0.28, 0.05, 0.46)} position={[-0.47, 0.14, 0]} material={felt(CREAM, 1)} castShadow receiveShadow />
          <mesh geometry={roundGeo(0.42, 0.2, 0.05, 0.46)} position={[0.47, 0.1, 0]} material={felt(TEAL, 1)} castShadow receiveShadow />
          <TextPatch lines={["SENIOR"]} w={0.4} h={0.14} d={0.02} size={110} bg={CREAM} ink={RED} position={[0, 0.24, 0.26]} />
          <Puppet t={t} x={-0.1} z={0} y={0.42} shirt={RED} s={0.55} raise={t > 87.3 ? 1 : 0.5} />
          <Puppet t={t} x={0.13} z={-0.04} y={0.42} shirt={RED} shorts={INK} s={0.55} raise={t > 87.3 ? 0.95 : 0.45} seed={8} />
          {t > 86.9 && <Medal position={[-0.33, 1.18, 0.2]} s={1.05 * pop(t, 86.9, 0.4)} text={["2025"]} />}
          {t > 87.3 && <Medal position={[0.36, 1.18, 0.2]} s={1.05 * pop(t, 87.3, 0.4)} text={["2025"]} />}
          <Confetti t={t} from={87.4} n={30} w={1.6} seed={9} />
        </group>
      </Set>
    ),
    shot,
    bg: back,
    fog: fogOf(back),
  };
};

export const SCENE_FN: Record<SceneId, (t: number) => SceneOut> = { hook, intro, kido, ahsan, daddies, thomas, rare, payoff };
