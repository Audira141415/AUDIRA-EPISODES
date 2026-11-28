// EP48 sets beyond the arena: C gym (audition), E trophy showroom, F blue bracket stage + ranking board, G lab.
// CHRONICLE: black silhouettes with per-person contour colour, PBR metal for trophies, textured floors/walls.
import React, { useMemo } from "react";
import { Color, DoubleSide, LatheGeometry, MeshBasicMaterial, MeshStandardMaterial, Vector2 } from "three";
import type { Look } from "./chronicle/Stage.tsx";
import { Figure, idle, POSES, type Pose } from "./chronicle/Figure.tsx";
import { Shafts } from "./chronicle/fxextra.tsx";
import { F_LABEL, F_STAMP } from "./chronicle/fonts.ts";
import { INK } from "./chronicle/looks.ts";
import type { V3 } from "./chronicle/cam.ts";
import { Model } from "./Model.tsx";
import { BAD, PLAYER, useCanvasTex, woodMap } from "./ArenaSet.tsx";
import { clamp, seg } from "./timing.ts";

export const GREEN = "#5fd068"; // Chia / Soh
export const ORANGE = "#ff8a3a"; // Hoki / Kobayashi

/** Linear blend of two poses (missing fields count as 0). */
export const mixPose = (a: Pose, b: Pose, k: number): Pose => {
  if (k <= 0) return a;
  if (k >= 1) return b;
  const n = (x?: number, y?: number) => (x ?? 0) + ((y ?? 0) - (x ?? 0)) * k;
  const o = (x: Record<string, number | undefined> = {}, y: Record<string, number | undefined> = {}) => {
    const r: Record<string, number> = {};
    new Set([...Object.keys(x), ...Object.keys(y)]).forEach((key) => { r[key] = n(x[key], y[key]); });
    return r;
  };
  const ah = a.head ?? [0, 0], bh = b.head ?? [0, 0];
  return {
    hipY: a.hipY === undefined && b.hipY === undefined ? undefined : n(a.hipY ?? 1, b.hipY ?? 1),
    lean: n(a.lean, b.lean), yaw: n(a.yaw, b.yaw), spine: n(a.spine, b.spine), side: n(a.side, b.side), twist: n(a.twist, b.twist),
    head: [n(ah[0], bh[0]), n(ah[1], bh[1])],
    armL: o(a.armL, b.armL), armR: o(a.armR, b.armR), legL: o(a.legL, b.legL), legR: o(a.legR, b.legR),
  } as Pose;
};

// ================================================================= looks
/** C: late-afternoon gym, orange window light raking across the floor (backlit, haze). */
export const GYM: Look = {
  key: { pos: [-14, 9, -10], color: "#ffa65a", intensity: 3.0, shadow: { box: 14, at: [0, 0, -1], far: 80, bias: -0.0005 } },
  hemi: { sky: "#6f7fa8", ground: "#2a1a12", intensity: 0.8 },
  fill: { pos: [6, 4, 14], color: "#5a6a9a", intensity: 0.4 },
  fog: { color: "#5a4a48", density: 0.03 },
  sky: { zenith: "#16203d", horizon: "#e38f5b", ground: "#1a1a24", sunDir: [-0.6, 0.2, -1], sunColor: "#ff9a5c", sunSize: 0, glow: 0.8, stars: 0 },
  exposure: 1.15,
  bloom: { strength: 0.32, radius: 0.5, threshold: 0.78 },
  grade: { shadow: "#132744", high: "#ffb070", amount: 0.2, contrast: 0.24, vignette: 0.54, grain: 0.026 },
  outline: { width: 1, halo: 0.4, gain: 1.9 },
};
/** E: dark warm showroom, spot per trophy. */
export const SHOWROOM: Look = {
  key: { pos: [2, 12, 6], color: "#ffd6a0", intensity: 2.4, shadow: { box: 10, at: [0, 1, -2], far: 60, bias: -0.0005 } },
  hemi: { sky: "#5a4a40", ground: "#140c08", intensity: 0.55 },
  fill: { pos: [-4, 3, 10], color: "#7a6a90", intensity: 0.35 },
  fog: { color: "#2a1c16", density: 0.03 },
  sky: { zenith: "#0c0806", horizon: "#2a1a12", ground: "#0c0806", sunDir: [0, 0.2, -1], sunColor: "#ffc890", sunSize: 0, glow: 0.2, stars: 0 },
  exposure: 1.2,
  bloom: { strength: 0.5, radius: 0.55, threshold: 0.7 },
  grade: { shadow: "#24120a", high: "#ffd08a", amount: 0.22, contrast: 0.26, vignette: 0.56, grain: 0.026 },
  outline: { width: 1, halo: 0.42, gain: 2.0 },
};
/** F: cold blue stage. Radial latar kept bright enough for qa_video (memory fix: no BLACK frames). */
export const BOARD: Look = {
  key: { pos: [-6, 14, 8], color: "#a8c0ff", intensity: 2.2, shadow: { box: 12, at: [0, 0, -1], far: 60, bias: -0.0005 } },
  hemi: { sky: "#3d5a90", ground: "#0b0f1c", intensity: 0.75 },
  fill: { pos: [6, 4, 12], color: "#5a7ab0", intensity: 0.45 },
  fog: { color: "#22405a", density: 0.025 },
  sky: { zenith: "#0a1622", horizon: "#22405a", ground: "#0a1622", sunDir: [0, 0.1, -1], sunColor: "#9fc0ff", sunSize: 0, glow: 0.5, stars: 0 },
  exposure: 1.15,
  bloom: { strength: 0.42, radius: 0.5, threshold: 0.74 },
  grade: { shadow: "#0e1a3a", high: "#d9e2ff", amount: 0.18, contrast: 0.22, vignette: 0.54, grain: 0.024 },
  outline: { width: 1, halo: 0.42, gain: 2.0 },
};
/** G: neutral backlit lab (hemi 0.95 / fill 0.5, memory fix for day sets). */
export const LAB: Look = {
  key: { pos: [0, 10, -12], color: "#e8f0ff", intensity: 2.6, shadow: { box: 10, at: [0, 1, -1], far: 60, bias: -0.0005 } },
  hemi: { sky: "#8a9ab8", ground: "#1a1c22", intensity: 0.95 },
  fill: { pos: [4, 4, 10], color: "#8090b0", intensity: 0.5 },
  fog: { color: "#3a4658", density: 0.022 },
  sky: { zenith: "#1a2230", horizon: "#4a5a70", ground: "#14161c", sunDir: [0, 0.2, -1], sunColor: "#e8f0ff", sunSize: 0, glow: 0.4, stars: 0 },
  exposure: 1.0,
  bloom: { strength: 0.4, radius: 0.5, threshold: 0.76 },
  grade: { shadow: "#16202e", high: "#e8f0ff", amount: 0.14, contrast: 0.24, vignette: 0.54, grain: 0.024 },
  outline: { width: 1, halo: 0.4, gain: 1.9 },
};

// ================================================================= shared bits
const WALL = new MeshStandardMaterial({ color: new Color("#2a2228"), roughness: 0.95 });
const DARKM = new MeshStandardMaterial({ color: new Color("#141118"), roughness: 0.8 });
const GOLDM = new MeshStandardMaterial({ color: new Color("#e8b04a"), metalness: 1, roughness: 0.22, emissive: new Color("#5a3608"), emissiveIntensity: 0.25 });
const GOLD_LIT = new MeshStandardMaterial({ color: new Color("#ffcc66"), metalness: 1, roughness: 0.14, emissive: new Color("#ff9a2a"), emissiveIntensity: 0.32 });
const GLOW = (c: string, k = 4) => new MeshBasicMaterial({ color: new Color(c).multiplyScalar(k), toneMapped: false, fog: false });
const WINDOW = GLOW("#ffb070", 3.2);

/** Loose racket (lying on the net tape in H): dark frame with an amber rim. */
export const Racket: React.FC<{ pos: V3; rot?: V3; scale?: number; glow?: number }> = ({ pos, rot = [0, 0, 0], scale = 1, glow = 1 }) => {
  const rim = useMemo(() => new MeshStandardMaterial({ color: new Color("#1a1410"), emissive: new Color(INK.hero), emissiveIntensity: 1.6 * glow, roughness: 0.5 }), [glow]);
  const str = useMemo(() => new MeshStandardMaterial({ color: new Color("#d8cfc0"), transparent: true, opacity: 0.35, side: DoubleSide, roughness: 0.8 }), []);
  return (
    <group position={pos} rotation={rot} scale={scale}>
      <mesh position={[0, 0.17, 0]} material={DARKM}><cylinderGeometry args={[0.014, 0.016, 0.34, 10]} /></mesh>
      <mesh position={[0, 0.03, 0]} material={DARKM}><cylinderGeometry args={[0.02, 0.02, 0.1, 10]} /></mesh>
      <mesh position={[0, 0.46, 0]} scale={[0.8, 1.1, 1]} material={rim}><torusGeometry args={[0.12, 0.009, 8, 40]} /></mesh>
      <mesh position={[0, 0.46, 0]} scale={[0.8, 1.1, 1]} material={str}><circleGeometry args={[0.118, 32]} /></mesh>
    </group>
  );
};

// ================================================================= C — gym (audition)
/** Wall height ruler with cm ticks and a red "minimal" mark. */
const Ruler: React.FC<{ pos: V3 }> = ({ pos }) => {
  const tex = useCanvasTex((g, w, h) => {
    g.fillStyle = "#e9dcc2"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#1a1410"; g.font = `bold 34px "${F_LABEL}"`; g.textAlign = "left";
    for (let cm = 100; cm <= 180; cm += 5) {
      const y = h - ((cm - 100) / 80) * (h - 40) - 20;
      g.fillRect(0, y - 2, cm % 10 === 0 ? 70 : 40, 4);
      if (cm % 10 === 0) g.fillText(`${cm}`, 84, y + 12);
    }
    const ym = h - ((150 - 100) / 80) * (h - 40) - 20;
    g.fillStyle = "#d8432f"; g.fillRect(0, ym - 5, w, 10);
  }, 256, 1024, []);
  return (
    <mesh position={pos}>
      <planeGeometry args={[0.32, 1.28]} />
      <meshStandardMaterial map={tex} roughness={0.85} emissive={new Color("#ffffff")} emissiveMap={tex} emissiveIntensity={0.18} />
    </mesh>
  );
};

/** Audition queue: kids in ivory, small Kevin (amber) last; after "latihan" Kevin trains, after "lolos" he cheers. */
export const GymSet: React.FC<{ t: number; train: number; pass: number }> = ({ t, train, pass }) => {
  const wood = useMemo(() => new MeshStandardMaterial({ map: woodMap(), roughness: 0.5, metalness: 0.05 }), []);
  const kids: { x: number; s: number }[] = [{ x: -2.6, s: 0.82 }, { x: -1.8, s: 0.86 }, { x: -1.0, s: 0.8 }, { x: -0.2, s: 0.84 }];
  const swing = Math.sin(t * 7.5) * 0.5 + 0.5;
  const kPose = pass > 0.5 ? BAD.cheer() : train > 0 ? mixPose(BAD.ready(), BAD.smash(), swing) : idle(POSES.stand(), t, 7, 0.6);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={wood} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      <mesh position={[0, 4, -3.2]} material={WALL} receiveShadow><boxGeometry args={[24, 8, 0.3]} /></mesh>
      {[-6.4, -3.2, 3.6, 6.8].map((x, i) => (
        <group key={x} position={[x, 3.4, -3.0]}>
          <mesh material={WINDOW}><planeGeometry args={[1.6, 3.2]} /></mesh>
          <mesh position={[0, 0, 0.02]} material={DARKM}><boxGeometry args={[0.08, 3.2, 0.04]} /></mesh>
          <mesh position={[0, 0, 0.02]} material={DARKM}><boxGeometry args={[1.6, 0.08, 0.04]} /></mesh>
          <Shafts from={[0, 0, 0.1]} yaw={0.5} tilt={-0.55} len={9} width={1.4} count={2} color="#ffb070" opacity={0.12} t={t + i} />
        </group>
      ))}
      <Ruler pos={[1.25, 1.22, -3.02]} />
      {/* net posts + a practice net to the right */}
      <mesh position={[5.0, 0.78, -1.2]} material={DARKM}><cylinderGeometry args={[0.03, 0.03, 1.56, 8]} /></mesh>
      {kids.map((k, i) => (
        <Figure key={i} id={40 + i} outline={INK.neutral} pos={[k.x, 0, -2.2]} rotY={0.25} pose={idle(POSES.stand(), t, 40 + i, 0.6)} look={{ scale: k.s, build: 0.9 }} t={t} />
      ))}
      <Figure id={1} outline={INK.hero} pos={train > 0 ? [0.4 + 2.6 * seg(train, 0, 0.3), 0, -1.6 + 0.6 * seg(train, 0, 0.3)] : [0.75, 0, -2.2]} rotY={train > 0 ? -0.5 : 0.25} pose={kPose} look={{ ...(train > 0 ? PLAYER : {}), scale: 0.66, build: 0.86 }} t={t} />
      <Model id="sf48/school-door-set-2523aa" position={[-3.6, 0, 2.4]} rotation={[0, 0.6, 0]} height={3.0} />
    </group>
  );
};

// ================================================================= E — trophy showroom
const cup = new LatheGeometry([
  [0.0, 0], [0.16, 0], [0.16, 0.04], [0.05, 0.08], [0.04, 0.26], [0.07, 0.3], [0.2, 0.42], [0.24, 0.62], [0.22, 0.64], [0.0, 0.5],
].map(([x, y]) => new Vector2(x, y)), 40);

/** Long shelf with 8 trophies that light up one by one (lit = 0…8), the cabinet GLB at the end, a spinning medal. */
export const ShowroomSet: React.FC<{ t: number; lit: number; medal: number }> = ({ t, lit, medal }) => {
  const floor = useMemo(() => new MeshStandardMaterial({ color: new Color("#1a1210"), roughness: 0.35, metalness: 0.2 }), []);
  const ribbon = useMemo(() => new MeshStandardMaterial({ color: new Color("#b8322a"), roughness: 0.9, side: DoubleSide }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      <mesh position={[0, 3, -1.4]} material={WALL} receiveShadow><boxGeometry args={[30, 6, 0.3]} /></mesh>
      {/* shelf */}
      <mesh position={[0, 1.0, -0.9]} material={DARKM} castShadow receiveShadow><boxGeometry args={[9.6, 0.1, 0.8]} /></mesh>
      <mesh position={[0, 0.5, -0.9]} material={DARKM} receiveShadow><boxGeometry args={[9.6, 1.0, 0.7]} /></mesh>
      {Array.from({ length: 8 }).map((_, i) => {
        const x = -4.2 + i * 1.2;
        const on = clamp(lit - i);
        return (
          <group key={i} position={[x, 1.05, -0.9]}>
            <mesh geometry={cup} material={on > 0.5 ? GOLD_LIT : GOLDM} scale={1.3 + 0.3 * on} castShadow />
            <mesh position={[0, 3.4, 0.4]} material={GLOW("#ffd6a0", 2.4 * on)}><cylinderGeometry args={[0.18, 0.18, 0.04, 16]} /></mesh>
            {on > 0 && <Shafts from={[0, 3.3, 0.4]} tilt={-1.5} len={3.1} width={0.6} count={1} color="#ffd6a0" opacity={0.12 * on} t={t + i} />}
          </group>
        );
      })}
      <Model id="sf48/trophy-cabinet-e963ac" position={[6.2, 0, -0.9]} rotation={[0, -0.4, 0]} height={2.4} />
      {/* Asian Games medal on a ribbon, spinning */}
      {/* Kevin in front of the shelf, Asian Games medal (metal, not a flat disc) lowered onto his chest */}
      <Figure id={1} outline={INK.hero} pos={[0.9, 0, 0.7]} rotY={-0.15} pose={idle(medal > 0.5 ? POSES.raiseFist() : POSES.stand(), t, 1, 0.5)} look={PLAYER} t={t} />
      {medal > 0 && (
        <group position={[0.92, 1.28 + 0.5 * (1 - medal), 0.92]} rotation={[0.12, 0.25 * Math.sin(t * 1.6), 0]} scale={0.62}>
          <mesh position={[-0.09, 0.3, -0.02]} rotation={[0, 0, 0.3]} material={ribbon}><planeGeometry args={[0.1, 0.62]} /></mesh>
          <mesh position={[0.09, 0.3, -0.02]} rotation={[0, 0, -0.3]} material={ribbon}><planeGeometry args={[0.1, 0.62]} /></mesh>
          <mesh rotation={[Math.PI / 2, 0, 0]} material={GOLDM} castShadow><cylinderGeometry args={[0.2, 0.2, 0.035, 48]} /></mesh>
          <mesh position={[0, 0, 0.02]} rotation={[Math.PI / 2, 0, 0]} material={GOLD_LIT}><cylinderGeometry args={[0.13, 0.13, 0.02, 40]} /></mesh>
        </group>
      )}
    </group>
  );
};

// ================================================================= F — bracket stage + ranking board
/** Bracket backdrop: two quarter-final boxes with Kevin/Marcus knocked out (crimson cross). */
const Bracket: React.FC<{ hit: number }> = ({ hit }) => {
  const tex = useCanvasTex((g, w, h) => {
    const bg = g.createRadialGradient(w / 2, h / 2, 40, w / 2, h / 2, w * 0.7);
    bg.addColorStop(0, "#22405a"); bg.addColorStop(1, "#0a1622");
    g.fillStyle = bg; g.fillRect(0, 0, w, h);
    g.strokeStyle = "rgba(200,220,255,0.6)"; g.lineWidth = 6;
    const box = (x: number, y: number, label: string, red = false) => {
      g.strokeStyle = red ? "#d8432f" : "rgba(200,220,255,0.6)"; g.strokeRect(x, y, 380, 90);
      g.fillStyle = red ? "#ffb0a0" : "#d9e2ff"; g.font = `bold 44px "${F_LABEL}"`; g.textAlign = "left"; g.fillText(label, x + 22, y + 60);
    };
    box(60, 120, "GIDEON / SUKAMULJO", hit > 0); box(60, 300, "KAMURA / SONODA");
    box(60, 560, "GIDEON / SUKAMULJO", hit > 1); box(60, 740, "CHIA / SOH");
    g.strokeStyle = "rgba(200,220,255,0.6)";
    [[440, 165, 255], [440, 345, 255], [440, 605, 695], [440, 785, 695]].forEach(([x, y, y2]) => { g.beginPath(); g.moveTo(x, y); g.lineTo(560, y); g.lineTo(560, y2); g.lineTo(640, y2); g.stroke(); });
    box(640, 210, "KAMURA / SONODA"); box(640, 650, "CHIA / SOH");
    g.fillStyle = "#ffb547"; g.font = `64px "${F_STAMP}"`; g.textAlign = "center"; g.fillText("AUDIRA · PEREMPAT FINAL", w / 2, 990);
  }, 1100, 1040, [hit]);
  return (
    <mesh position={[0, 2.4, -3.0]}>
      <planeGeometry args={[4.6, 4.35]} />
      <meshStandardMaterial map={tex} roughness={0.8} emissive={new Color("#ffffff")} emissiveMap={tex} emissiveIntensity={0.55} />
    </mesh>
  );
};

/** Dot-matrix world ranking: row #1 flips from GIDEON / SUKAMULJO to HOKI / KOBAYASHI (flip 0…1). */
const Ranking: React.FC<{ flip: number }> = ({ flip }) => {
  const on = flip > 0.5;
  const tex = useCanvasTex((g, w, h) => {
    g.fillStyle = "#06080c"; g.fillRect(0, 0, w, h);
    g.fillStyle = "#ffb547"; g.font = `86px "${F_STAMP}"`; g.textAlign = "center"; g.fillText("AUDIRA · PERINGKAT DUNIA", w / 2, 110);
    const rows: [string, string, string][] = on
      ? [["1", "HOKI / KOBAYASHI", ORANGE], ["2", "GIDEON / SUKAMULJO", "#ffb547"]]
      : [["1", "GIDEON / SUKAMULJO", "#ffb547"]];
    rows.forEach(([n, name, c], i) => {
      const y = 300 + i * 190;
      g.fillStyle = c; g.font = `bold 104px "${F_LABEL}"`; g.textAlign = "left";
      g.fillText(n, 80, y); g.fillText(name, 220, y);
    });
    // dot-matrix mask
    g.fillStyle = "rgba(0,0,0,0.55)";
    for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3);
    for (let x = 0; x < w; x += 8) g.fillRect(x, 0, 3, h);
  }, 1400, 700, [on]);
  return (
    <group position={[0, 3.1, -1.6]}>
      <Model id="sf48/match-scoreboard-58f51e" position={[0, -3.1, -0.4]} height={4.7} />
      <mesh position={[0, 0.25, 0.12]}>
        <planeGeometry args={[4.0, 2.0]} />
        <meshBasicMaterial map={tex} toneMapped={false} />
      </mesh>
    </group>
  );
};

/** F1: bracket + Chia/Soh (green) celebrating, Kevin/Marcus heads down. F2: ranking board flip. */
export const BoardSet: React.FC<{ t: number; mode: "bracket" | "rank"; hit: number; flip: number }> = ({ t, mode, hit, flip }) => {
  const floor = useMemo(() => new MeshStandardMaterial({ color: new Color("#0e1626"), roughness: 0.3, metalness: 0.3 }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      <mesh position={[0, 4, -3.4]} material={WALL}><boxGeometry args={[30, 8, 0.2]} /></mesh>
      {mode === "bracket" ? (
        <>
          <Bracket hit={hit} />
          <Figure id={11} outline={GREEN} pos={[1.1, 0, 0.8]} rotY={-0.4} pose={idle(BAD.cheer(), t, 11, 0.8)} look={PLAYER} t={t} />
          <Figure id={12} outline={GREEN} pos={[1.9, 0, 0.4]} rotY={-0.6} pose={idle(POSES.raiseFist(), t, 12, 0.8)} look={PLAYER} t={t} />
          <Figure id={1} outline={INK.hero} pos={[-1.2, 0, 1.0]} rotY={0.5} pose={idle(BAD.down(), t, 1, 0.4)} look={{ ...PLAYER, scale: 0.94 }} t={t} />
          <Figure id={2} outline={INK.ally} pos={[-2.0, 0, 0.6]} rotY={0.7} pose={idle(BAD.down(), t, 2, 0.4)} look={PLAYER} t={t} />
        </>
      ) : (
        <>
          <Ranking flip={flip} />
          <Figure id={21} outline={ORANGE} pos={[0.55, 0, 1.9]} rotY={-0.35} pose={idle(flip > 0.5 ? BAD.cheer() : BAD.ready(), t, 21, 0.7)} look={PLAYER} t={t} />
          <Figure id={22} outline={ORANGE} pos={[1.35, 0, 1.4]} rotY={-0.5} pose={idle(flip > 0.5 ? POSES.raiseFist() : BAD.ready(), t, 22, 0.7)} look={PLAYER} t={t} />
          <Figure id={1} outline={INK.hero} pos={[-0.65, 0, 2.3]} rotY={0.45} pose={idle(flip > 0.5 ? BAD.down() : POSES.stand(), t, 1, 0.4)} look={{ ...PLAYER, scale: 0.94 }} t={t} />
          <Figure id={2} outline={INK.ally} pos={[-1.4, 0, 1.8]} rotY={0.55} pose={idle(flip > 0.5 ? BAD.down() : POSES.stand(), t, 2, 0.4)} look={PLAYER} t={t} />
        </>
      )}
      {/* one crimson spot from above on the losing pair */}
      <mesh position={[-2, 6, 1]} material={GLOW("#ff4b3a", 2)}><cylinderGeometry args={[0.3, 0.3, 0.05, 16]} /></mesh>
      <Shafts from={[-2, 5.9, 1]} tilt={-1.5} len={6} width={1.6} count={2} color="#ff6a50" opacity={0.08} t={t} />
    </group>
  );
};

// ================================================================= G — lab (reflex myth)
/** Big wall clock (GLB) on a backlit wall, a lab bench, Kevin in profile at the left edge. */
export const LabSet: React.FC<{ t: number }> = ({ t }) => {
  const floor = useMemo(() => new MeshStandardMaterial({ color: new Color("#1c2028"), roughness: 0.4, metalness: 0.2 }), []);
  const panel = useMemo(() => GLOW("#cfe0ff", 0.7), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} material={floor} receiveShadow><planeGeometry args={[40, 40]} /></mesh>
      <mesh position={[0, 4, -2.6]} material={WALL}><boxGeometry args={[24, 8, 0.2]} /></mesh>
      <mesh position={[0, 3.0, -2.45]} material={panel}><planeGeometry args={[6.4, 3.6]} /></mesh>
      <Model id="sf48/wall-clock-0c555c" position={[0, 1.6, -2.2]} height={2.6} />
      <mesh position={[0, 0.9, 0.2]} material={DARKM} castShadow receiveShadow><boxGeometry args={[4.2, 0.08, 1.0]} /></mesh>
      {[-1.9, 1.9].map((x) => <mesh key={x} position={[x, 0.45, 0.2]} material={DARKM}><boxGeometry args={[0.08, 0.9, 0.9]} /></mesh>)}
      <Figure id={1} outline={INK.hero} pos={[-1.7, 0, 1.8]} rotY={1.2} pose={idle(BAD.ready(), t, 1, 0.6)} look={PLAYER} t={t} />
    </group>
  );
};

/** D2: single All England trophy on a dark plinth (rise 0…1 lifts it out of the plinth). */
export const Trophy: React.FC<{ pos: V3; rise: number; scale?: number }> = ({ pos, rise, scale = 2.2 }) => (
  <group position={pos}>
    <mesh position={[0, 0.45, 0]} material={DARKM} castShadow receiveShadow><cylinderGeometry args={[0.42, 0.5, 0.9, 32]} /></mesh>
    <mesh geometry={cup} material={rise > 0.5 ? GOLD_LIT : GOLDM} position={[0, 0.9 - 0.9 * (1 - rise), 0]} scale={scale} castShadow />
    {rise > 0 && <Shafts from={[0, 6, 0]} tilt={-1.5} len={5.4} width={1.2} count={2} color="#ffd6a0" opacity={0.14 * rise} t={rise * 3} />}
  </group>
);
