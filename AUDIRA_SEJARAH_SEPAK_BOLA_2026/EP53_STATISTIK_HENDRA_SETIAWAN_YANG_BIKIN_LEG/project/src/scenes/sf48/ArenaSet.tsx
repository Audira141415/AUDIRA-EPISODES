// EP48 — Kevin Sanjaya. CHRONICLE look: an indoor badminton arena. Roof light banks behind the court cut the
// players out as black silhouettes; Kevin = amber contour (hero), Marcus = cyan, opponents per scene colour.
// Stylised figures only: no faces, no real logos, no flags. AUDIRA lives on the board behind the far baseline.
import React, { useLayoutEffect, useMemo } from "react";
import { CanvasTexture, Color, DoubleSide, MeshBasicMaterial, MeshStandardMaterial, RepeatWrapping, SRGBColorSpace } from "three";
import type { Look } from "./chronicle/Stage.tsx";
import { Figure, POSES, idle, type Costume, type Pose } from "./chronicle/Figure.tsx";
import { Shafts } from "./chronicle/fxextra.tsx";
import { F_STAMP } from "./chronicle/fonts.ts";
import type { V3 } from "./chronicle/cam.ts";

export const HALF_W = 3.05; // doubles half-width (m)
export const HALF_L = 6.7; // half-length
export const NET_H = 1.55;

/** Arena at night: dark hall, warm roof banks behind the far stands as the key, blue haze. */
export const ARENA: Look = {
  key: { pos: [3, 18, -20], color: "#ffe1b0", intensity: 2.8, shadow: { box: 16, at: [0, 0, 0], far: 120, bias: -0.0005 } },
  hemi: { sky: "#4a5a8a", ground: "#120e10", intensity: 0.62 },
  fill: { pos: [6, 5, 22], color: "#6a76a8", intensity: 0.34 },
  fog: { color: "#222b46", density: 0.018 },
  sky: { zenith: "#05070f", horizon: "#1c2438", ground: "#0c0d16", sunDir: [0.2, 0.05, -1], sunColor: "#ffc890", sunSize: 0.0, glow: 0.3, stars: 0 },
  exposure: 1.1,
  bloom: { strength: 0.38, radius: 0.55, threshold: 0.76 },
  grade: { shadow: "#101b3a", high: "#ffc98a", amount: 0.18, contrast: 0.24, vignette: 0.54, grain: 0.026 },
  outline: { width: 1, halo: 0.38, gain: 1.9 },
};
/** B: cooler side angle, crimson tension. */
export const ARENA_COLD: Look = {
  ...ARENA, key: { ...ARENA.key, pos: [-14, 16, -6], color: "#d8e2ff", intensity: 2.6 },
  fog: { color: "#1c2640", density: 0.02 }, grade: { ...ARENA.grade, shadow: "#0e1630", high: "#ffb0a0", amount: 0.2, vignette: 0.56 },
};
/** D: bright match lights, backlit (hemi 0.95 / fill 0.5 / shafts 0.1, memory fix for depth). */
export const ARENA_BRIGHT: Look = {
  ...ARENA, exposure: 1.3, key: { ...ARENA.key, intensity: 3.6, color: "#fff0d2" }, hemi: { sky: "#7a86b0", ground: "#1a1612", intensity: 0.95 },
  fill: { pos: [6, 5, 22], color: "#6a76a8", intensity: 0.5 }, fog: { color: "#3a4666", density: 0.016 }, grade: { ...ARENA.grade, vignette: 0.52, amount: 0.16 },
};
/** H: empty arena, golden dusk light through the high windows. */
export const ARENA_GOLD: Look = {
  ...ARENA, exposure: 1.25, key: { ...ARENA.key, pos: [-16, 9, -14], color: "#ffbf6e", intensity: 3.4 },
  hemi: { sky: "#8a6a50", ground: "#1a100a", intensity: 0.7 }, fog: { color: "#4a3426", density: 0.02 },
  grade: { shadow: "#2a1410", high: "#ffcf8a", amount: 0.24, contrast: 0.26, vignette: 0.56, grain: 0.026 },
  outline: { width: 1, halo: 0.45, gain: 2.2 },
};

// ---------------------------------------------------------------- poses (racket in the right hand)
const A = (fwd = 0, out = 0.08, elbow = 0.12, twist = 0) => ({ fwd, out, elbow, twist });
export const BAD = {
  ready: (): Pose => ({ hipY: 0.82, lean: 0.22, spine: 0.12, armR: A(0.95, 0.35, 1.3, 0.3), armL: A(0.7, 0.3, 1.2, -0.2), legL: { fwd: 0.35, out: 0.18, knee: 0.55 }, legR: { fwd: -0.15, out: 0.2, knee: 0.45 }, head: [0.15, 0] }),
  /** jump smash: racket arm cocked high behind the head, free arm pointing at the shuttle */
  smash: (): Pose => ({ hipY: 0.95, lean: -0.18, spine: -0.12, twist: -0.35, armR: A(2.9, 0.35, 1.25, 0.4), armL: A(2.2, -0.1, 0.25, -0.2), legL: { fwd: 0.55, out: 0.1, knee: 0.9, ankle: 0.4 }, legR: { fwd: -0.35, out: 0.08, knee: 1.1, ankle: 0.5 }, head: [0.45, 0] }),
  /** follow-through after the smash */
  hit: (): Pose => ({ hipY: 0.92, lean: 0.25, spine: 0.15, twist: 0.4, armR: A(1.1, -0.25, 0.25, 0.2), armL: A(0.2, 0.4, 0.6, -0.3), legL: { fwd: 0.5, out: 0.1, knee: 0.5 }, legR: { fwd: -0.45, out: 0.1, knee: 0.8, ankle: 0.4 }, head: [0, 0] }),
  /** net lunge: long step, racket up in front of the tape */
  lunge: (): Pose => ({ hipY: 0.66, lean: 0.38, spine: 0.15, armR: A(1.75, 0.2, 0.45, 0.2), armL: A(-0.6, 0.35, 0.3, 0), legR: { fwd: 1.05, out: 0.08, knee: 1.15, ankle: -0.2 }, legL: { fwd: -0.85, out: 0.08, knee: 0.35, ankle: 0.5 }, head: [0.2, 0] }),
  drive: (): Pose => ({ hipY: 0.84, lean: 0.18, twist: 0.5, armR: A(1.3, 0.85, 0.5, 0.6), armL: A(0.6, 0.45, 1.0, -0.2), legL: { fwd: 0.4, out: 0.2, knee: 0.4 }, legR: { fwd: -0.25, out: 0.25, knee: 0.45 }, head: [0.05, -0.2] }),
  /** head down, racket hanging: a lost point */
  down: (): Pose => ({ ...POSES.stand(), spine: 0.25, head: [-0.55, 0], armR: A(0.05, 0.12, 0.15), armL: A(0.15, 0.1, 0.5) }),
  cheer: (): Pose => ({ ...POSES.stand(), armR: A(2.7, 0.3, 0.2), armL: A(2.5, 0.35, 0.3), head: [0.4, 0], legL: { fwd: 0.05, out: 0.15 }, legR: { fwd: -0.05, out: 0.15 } }),
};
export const PLAYER: Costume = { itemR: "racket", scale: 1.0, build: 0.96 };

export type Player = { id: number; ink: string; pose: Pose; pos: V3; rotY: number; scale?: number; seed?: number };
export const Players: React.FC<{ t: number; list: Player[] }> = ({ t, list }) => (
  <>
    {list.map((p) => (
      <Figure key={p.id} id={p.id} outline={p.ink} pos={p.pos} rotY={p.rotY} pose={idle(p.pose, t, p.seed ?? p.id, 0.6)} look={{ ...PLAYER, scale: p.scale ?? 1 }} t={t} />
    ))}
  </>
);

// ---------------------------------------------------------------- textures
export const useCanvasTex = (draw: (g: CanvasRenderingContext2D, w: number, h: number) => void, w: number, h: number, deps: unknown[]) => {
  const tex = useMemo(() => {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d")!, w, h);
    const t = new CanvasTexture(c);
    t.colorSpace = SRGBColorSpace; t.anisotropy = 8;
    return t;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, deps);
  useLayoutEffect(() => () => tex.dispose(), [tex]);
  return tex;
};

/** Court mat: green synthetic with white doubles lines, scuffs and grain (deterministic). */
let courtTex: CanvasTexture | null = null;
const courtMap = () => {
  if (courtTex) return courtTex;
  const W = 1024, H = 2048, c = document.createElement("canvas");
  c.width = W; c.height = H;
  const g = c.getContext("2d")!;
  let seed = 11;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  g.fillStyle = "#2f6a4c"; g.fillRect(0, 0, W, H);
  for (let i = 0; i < 1400; i++) {
    const x = rnd() * W, y = rnd() * H, r = 4 + rnd() * 40;
    g.fillStyle = rnd() < 0.5 ? `rgba(10,30,20,${0.05 + rnd() * 0.08})` : `rgba(150,200,160,${0.03 + rnd() * 0.04})`;
    g.beginPath(); g.ellipse(x, y, r, r * 0.6, rnd() * 3, 0, 7); g.fill();
  }
  // lines (court 6.1 × 13.4 m → 1024 × 2048 px with margins)
  const mx = 40, my = 40, sx = (W - 2 * mx) / 6.1, sy = (H - 2 * my) / 13.4;
  const X = (m: number) => mx + m * sx, Y = (m: number) => my + m * sy;
  g.strokeStyle = "rgba(244,240,228,0.92)"; g.lineWidth = 9;
  g.strokeRect(X(0), Y(0), 6.1 * sx, 13.4 * sy);
  [0.46, 5.64].forEach((x) => { g.beginPath(); g.moveTo(X(x), Y(0)); g.lineTo(X(x), Y(13.4)); g.stroke(); });
  [0.76, 4.72, 8.68, 12.64].forEach((y) => { g.beginPath(); g.moveTo(X(0), Y(y)); g.lineTo(X(6.1), Y(y)); g.stroke(); });
  g.beginPath(); g.moveTo(X(3.05), Y(0)); g.lineTo(X(3.05), Y(4.72)); g.moveTo(X(3.05), Y(8.68)); g.lineTo(X(3.05), Y(13.4)); g.stroke();
  for (let i = 0; i < 40; i++) { // shoe scuffs
    g.strokeStyle = `rgba(20,40,28,${0.12 + rnd() * 0.12})`; g.lineWidth = 3 + rnd() * 8;
    const x = rnd() * W, y = rnd() * H; g.beginPath(); g.moveTo(x, y); g.quadraticCurveTo(x + rnd() * 120 - 60, y + rnd() * 120 - 60, x + rnd() * 200 - 100, y + rnd() * 200 - 100); g.stroke();
  }
  courtTex = new CanvasTexture(c); courtTex.colorSpace = SRGBColorSpace; courtTex.anisotropy = 8;
  return courtTex;
};
let woodTex: CanvasTexture | null = null;
export const woodMap = () => {
  if (woodTex) return woodTex;
  const c = document.createElement("canvas"); c.width = c.height = 1024;
  const g = c.getContext("2d")!;
  let seed = 23;
  const rnd = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
  for (let i = 0; i < 16; i++) { const v = 70 + rnd() * 30; g.fillStyle = `rgb(${v + 40},${v + 10},${v - 20})`; g.fillRect(i * 64, 0, 64, 1024); g.fillStyle = "rgba(20,10,5,0.5)"; g.fillRect(i * 64, 0, 2, 1024); }
  for (let i = 0; i < 2600; i++) { g.fillStyle = `rgba(${rnd() < 0.5 ? "40,20,8" : "180,130,80"},${0.05 + rnd() * 0.08})`; g.fillRect(rnd() * 1024, rnd() * 1024, 1 + rnd() * 2, 10 + rnd() * 60); }
  woodTex = new CanvasTexture(c); woodTex.colorSpace = SRGBColorSpace; woodTex.wrapS = woodTex.wrapT = RepeatWrapping; woodTex.repeat.set(12, 12);
  return woodTex;
};
let netTex: CanvasTexture | null = null;
const netMap = () => {
  if (netTex) return netTex;
  const c = document.createElement("canvas"); c.width = 512; c.height = 64;
  const g = c.getContext("2d")!;
  g.clearRect(0, 0, 512, 64); g.strokeStyle = "rgba(20,20,24,0.95)"; g.lineWidth = 2;
  for (let x = 0; x <= 512; x += 8) { g.beginPath(); g.moveTo(x, 0); g.lineTo(x, 64); g.stroke(); }
  for (let y = 0; y <= 64; y += 8) { g.beginPath(); g.moveTo(0, y); g.lineTo(512, y); g.stroke(); }
  netTex = new CanvasTexture(c); netTex.wrapS = netTex.wrapT = RepeatWrapping; netTex.repeat.set(6, 1);
  return netTex;
};

const DARK = new MeshStandardMaterial({ color: new Color("#16131a"), roughness: 0.85 });
const STAND = new MeshStandardMaterial({ color: new Color("#2a2430"), roughness: 1 });
const TAPE = new MeshStandardMaterial({ color: new Color("#f4f0e4"), roughness: 0.6, emissive: new Color("#40382e"), emissiveIntensity: 0.4 });
const LAMP = new MeshBasicMaterial({ color: new Color("#fff2d6").multiplyScalar(5), toneMapped: false, fog: false });

/** Court mat + wooden hall floor + net and posts. */
export const Court: React.FC = () => {
  const net = useMemo(() => new MeshStandardMaterial({ map: netMap(), alphaMap: netMap(), transparent: true, color: new Color("#202024"), side: DoubleSide, roughness: 0.9, depthWrite: false }), []);
  const court = useMemo(() => new MeshStandardMaterial({ map: courtMap(), bumpMap: courtMap(), bumpScale: 0.6, roughness: 0.82 }), []);
  const wood = useMemo(() => new MeshStandardMaterial({ map: woodMap(), roughness: 0.55, metalness: 0.05 }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.005, 0]} material={wood} receiveShadow>
        <planeGeometry args={[80, 80]} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.004, 0]} material={court} receiveShadow>
        <planeGeometry args={[6.1 * 1024 / 944, 13.4 * 2048 / 1968]} />
      </mesh>
      <mesh position={[0, NET_H - 0.38, 0]} material={net}>
        <planeGeometry args={[HALF_W * 2 + 0.1, 0.76]} />
      </mesh>
      <mesh position={[0, NET_H - 0.02, 0]} material={TAPE} castShadow>
        <boxGeometry args={[HALF_W * 2 + 0.1, 0.075, 0.02]} />
      </mesh>
      {[-1, 1].map((s) => (
        <mesh key={s} position={[s * (HALF_W + 0.05), NET_H / 2, 0]} material={DARK} castShadow>
          <cylinderGeometry args={[0.025, 0.03, NET_H, 10]} />
        </mesh>
      ))}
    </group>
  );
};

/** Board behind the far baseline: AUDIRA as part of the hall (anti-crop brand). */
export const Board: React.FC<{ text?: string; z?: number }> = ({ text = "AUDIRA  ·  SPORT FACTS", z = -HALF_L - 2.2 }) => {
  const tex = useCanvasTex((g, w, h) => {
    g.fillStyle = "#14101a"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffb547"; g.fillRect(0, 14, w, 8); g.fillRect(0, h - 22, w, 8);
    g.font = `140px "${F_STAMP}"`; g.textAlign = "center"; g.textBaseline = "middle";
    g.fillStyle = "#f4ead8"; g.fillText(text, w / 2, h / 2 + 6);
  }, 2048, 220, [text]);
  return (
    <mesh position={[0, 2.75, z]}>
      <planeGeometry args={[11, 1.16]} />
      <meshStandardMaterial map={tex} roughness={0.8} emissive={new Color("#ffffff")} emissiveMap={tex} emissiveIntensity={0.5} />
    </mesh>
  );
};

/** Stepped stands with a crowd behind the far end and along the left side, roof light banks with shafts. */
export const Hall: React.FC<{ t: number; cheer?: number; crowd?: number; lights?: number; shafts?: number }> = ({ t, cheer = 0.4, crowd = 1, lights = 1, shafts = 0.08 }) => {
  const people = useMemo(() => {
    const out: { x: number; y: number; z: number; ry: number; pose: number; s: number }[] = [];
    let k = 0;
    for (let row = 0; row < 4; row++) {
      const z = -HALF_L - 4 - row * 1.6, y = 0.4 + row * 0.75;
      const n = 12 + row * 2;
      for (let i = 0; i < n; i++) {
        k++;
        const x = (i / (n - 1) - 0.5) * (16 + row * 3) + Math.sin(k * 12.9) * 0.3;
        out.push({ x, y, z, ry: -x * 0.02 + Math.sin(k * 3.1) * 0.25, pose: Math.abs(Math.floor(Math.sin(k * 7.7) * 10)) % 4, s: 0.92 + 0.08 * Math.sin(k * 5.3) });
      }
    }
    return out;
  }, []);
  const shown = Math.round(people.length * crowd);
  return (
    <group>
      {[0, 1, 2, 3].map((r) => (
        <mesh key={r} position={[0, r * 0.75 + 0.02, -HALF_L - 4 - r * 1.6]} material={STAND} receiveShadow>
          <boxGeometry args={[34, 0.8, 1.6]} />
        </mesh>
      ))}
      {people.slice(0, shown).map((c, i) => {
        const up = c.pose === 0 || (c.pose === 1 && cheer > 0.5);
        const pose = up ? POSES.raiseFist() : c.pose === 2 ? POSES.lookUp() : POSES.stand();
        return <Figure key={i} id={200 + i} pos={[c.x, c.y, c.z]} rotY={c.ry} pose={idle(pose, t, i, 0.5)} look={{ scale: c.s }} t={t} />;
      })}
      {/* back wall + roof */}
      <mesh position={[0, 8, -HALF_L - 12]} material={DARK}><boxGeometry args={[60, 16, 0.4]} /></mesh>
      {lights > 0 && [-6, 0, 6].map((x, i) => (
        <group key={x} position={[x, 11, -HALF_L - 3]}>
          <mesh material={LAMP}><boxGeometry args={[2.6, 0.25, 0.9]} /></mesh>
          <Shafts from={[0, -0.1, 0]} yaw={x * 0.04} tilt={-1.15} len={18} width={2.2} count={3} color="#ffe2b0" opacity={shafts * lights} t={t + i} />
        </group>
      ))}
      <Board />
    </group>
  );
};

/** Shuttlecock: cork + feather skirt, glowing, with a fading trail along `path(k)`. */
const CORK = new MeshStandardMaterial({ color: new Color("#fff6e6"), emissive: new Color("#ffe2b0"), emissiveIntensity: 2.2, roughness: 0.5 });
const FEATHER = new MeshStandardMaterial({ color: new Color("#fffaf0"), emissive: new Color("#ffe8c0"), emissiveIntensity: 1.6, roughness: 0.7, side: DoubleSide, transparent: true, opacity: 0.95 });
export const Shuttle: React.FC<{ pos: V3; dir: V3; trail?: V3[]; scale?: number }> = ({ pos, dir, trail = [], scale = 1 }) => {
  const yaw = Math.atan2(dir[0], dir[2]);
  const pitch = -Math.atan2(dir[1], Math.hypot(dir[0], dir[2]));
  return (
    <group>
      <group position={pos} rotation={[pitch + Math.PI / 2, yaw, 0, "YXZ"]} scale={scale}>
        <mesh position={[0, 0.02, 0]} material={CORK}><sphereGeometry args={[0.028, 14, 10]} /></mesh>
        <mesh position={[0, -0.04, 0]} rotation={[Math.PI, 0, 0]} material={FEATHER}><coneGeometry args={[0.04, 0.08, 16, 1, true]} /></mesh>
      </group>
      {trail.map((p, i) => (
        <mesh key={i} position={p} material={CORK} scale={scale * (1 - i / (trail.length + 1)) * 0.8}>
          <sphereGeometry args={[0.022, 8, 6]} />
        </mesh>
      ))}
    </group>
  );
};
