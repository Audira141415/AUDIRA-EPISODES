// EP50 — Fakta Brutal di Balik Karier Mike Tyson. CHRONICLE, Remotion + R3F.
// 12 scenes cut on the locked VO (timing.ts): H0 hook · N1 gym · N2 Albany · N3 champ · K street · T Tokyo ·
// S court · S2 cell · G Vegas · U office · P museum · O loop back to the hook.
// Tyson = amber contour, rivals = blue/crimson/grey, referee + coach = ivory. No real faces; the 1992 case is
// shown only as the verdict (gavel + bench), never a person on the other side.
import React, { useEffect, useState } from "react";
import * as THREE from "three";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ShotCanvas } from "./chronicle/ShotCanvas.tsx";
import { chronicleFontsReady } from "./chronicle/fonts.ts";
import { Captions, Counter, DateStamp, Frame, NameTag, AMBER, CRIMSON, IVORY, type Word as CapWord } from "./chronicle/Overlay.tsx";
import { camAt, handheld, type CamKey, type V3 } from "./chronicle/cam.ts";
import { mixLook, type Look } from "./chronicle/Stage.tsx";
import { DUSK, INK, ROOM_NIGHT } from "./chronicle/looks.ts";
import { Figure, gait, idle, POSES, type Pose } from "./chronicle/Figure.tsx";
import { Shafts } from "./chronicle/fxextra.tsx";
import { Model } from "./Model.tsx";
import { BOX, FLOOR as F, Ring, Stadium, useBanner } from "./RingSet.tsx";
import { BOX2, BOXER_LOOK, GymSet, LightPool, mixPose } from "./sets.tsx";
import { BigValue, Calendar, Chip, Count, Flash, HonorBar, InkCut, RecordCard, RedPulse, Stamp } from "./hud.tsx";
import { Belt, HookSet, HOOK_KEYS, hookLook, K, KO } from "./hook.tsx";
import { Title } from "./Cover.tsx";
import { CLIPS, CUT, seg, T, TOTAL, win } from "./timing.ts";

type SP = { t: number; frame: number };
const shotOf = (keys: CamKey[], t: number, hits: number[] = [], seed = 1) => handheld(camAt(keys, t), t, { hits, hit: 0.02, seed });

// ---------------------------------------------------------------- looks
const ALBANY: Look = { ...KO, key: { ...KO.key, color: "#ffcf96" }, grade: { ...KO.grade, high: "#ffc27a" } };
const CHAMP: Look = {
  ...KO,
  key: { ...KO.key, color: "#ffd27a", intensity: 4.8 },
  bloom: { strength: 0.6, radius: 0.65, threshold: 0.66 },
  grade: { ...KO.grade, high: "#ffd27a", amount: 0.24 },
};
const TOKYO: Look = {
  ...KO,
  key: { ...KO.key, color: "#c4d8ff", intensity: 4.2 },
  hemi: { sky: "#3b6ea8", ground: "#0c1424", intensity: 0.8 },
  fog: { color: "#1e3354", density: 0.018 },
  sky: { ...KO.sky, zenith: "#08122a", horizon: "#3b6ea8", glow: 0.7 },
  grade: { ...KO.grade, shadow: "#0c1a36", high: "#b4ceff", amount: 0.22 },
};
const VEGAS: Look = {
  ...KO,
  key: { ...KO.key, color: "#ffc4a8", intensity: 4.4 },
  hemi: { sky: "#8a2a26", ground: "#1a0808", intensity: 0.8 },
  fog: { color: "#4a1a1a", density: 0.017 },
  sky: { ...KO.sky, zenith: "#1a0608", horizon: "#c8312b", glow: 0.8 },
  grade: { ...KO.grade, shadow: "#2a0c0c", high: "#ff9a7a", amount: 0.24 },
};
const STREET: Look = { ...DUSK, exposure: (DUSK.exposure ?? 1) * 1.05, fog: { color: "#3a2c34", density: 0.02 } };
const COURT: Look = {
  ...ROOM_NIGHT,
  key: { pos: [-7, 10, -6], color: "#d6e2f4", intensity: 2.4, shadow: { box: 14, at: [0, 0, -3], far: 80, bias: -0.0006 } },
  hemi: { sky: "#5a6a80", ground: "#151820", intensity: 0.7 },
  fill: { pos: [4, 4, 10], color: "#8090b0", intensity: 0.35 },
  fog: { color: "#283040", density: 0.02 },
  exposure: 1.15,
  grade: { ...ROOM_NIGHT.grade, shadow: "#141c2a", high: "#e4ecf8", amount: 0.18 },
};
const CELL: Look = {
  ...ROOM_NIGHT,
  key: { pos: [1.5, 6, 3], color: "#c4ecd0", intensity: 1.6, shadow: { box: 8, at: [0, 0, -2], far: 40, bias: -0.0006 } },
  hemi: { sky: "#3a5a46", ground: "#0a100c", intensity: 0.65 },
  fog: { color: "#16241c", density: 0.03 },
  exposure: 1.2,
  grade: { ...ROOM_NIGHT.grade, shadow: "#0c1a12", high: "#d0f0d8" },
};
const OFFICE: Look = { ...ROOM_NIGHT, hemi: { ...ROOM_NIGHT.hemi, intensity: 0.55 }, exposure: 1.1, bloom: { strength: 0.1, radius: 0.3, threshold: 0.96 } };
const MUSEUM: Look = {
  ...ROOM_NIGHT,
  key: { pos: [2, 12, 2], color: "#ffd08a", intensity: 1.9, shadow: { box: 10, at: [0, 0, -3], far: 60, bias: -0.0006 } },
  hemi: { sky: "#4a3a2a", ground: "#0a0806", intensity: 0.55 },
  fog: { color: "#1a120c", density: 0.024 },
  exposure: 1.2,
  bloom: { strength: 0.35, radius: 0.5, threshold: 0.85 },
  grade: { ...ROOM_NIGHT.grade, shadow: "#1a1008", high: "#ffd08a", amount: 0.22 },
};

// ---------------------------------------------------------------- figure helpers
const punch = (t: number, period = 0.55, seed = 0): Pose => {
  const x = t / period + seed;
  const u = x - Math.floor(x);
  const p = [BOX2.jabL(), BOX2.jabR(), BOX.hook()][Math.floor(x) % 3];
  return mixPose(BOX.guard(), p, Math.sin(Math.PI * Math.min(1, u * 1.6)));
};
const Boxer: React.FC<{ id: number; c: string; pos: V3; rotY: number; pose: Pose; t: number; big?: boolean }> = ({ id, c, pos, rotY, pose, t, big }) => (
  <Figure id={id} outline={c} pos={pos} rotY={rotY} pose={pose} look={big ? { ...BOXER_LOOK, scale: 1.16 } : BOXER_LOOK} t={t} />
);
/** Knocked-down boxer: whole body toppled by k (0 standing … 1 on the canvas). */
const Faller: React.FC<{ id: number; c: string; pos: V3; rotY: number; pose: Pose; k: number; t: number; big?: boolean }> = ({ id, c, pos, rotY, pose, k, t, big }) => (
  <group position={pos} rotation={[0, rotY, 0]}>
    <group rotation={[-1.42 * k, 0, -1.42 * k * 0.2]}>
      <Boxer id={id} c={c} pos={[0, 0, 0]} rotY={0} pose={mixPose(pose, BOX.fall(), k)} t={t} big={big} />
    </group>
  </group>
);
const Referee: React.FC<{ pos: V3; rotY: number; t: number; a: number; b: number; wave?: boolean; c?: string }> = ({ pos, rotY, t, a, b, wave, c = INK.neutral }) => {
  const on = t >= a && t <= b;
  const cnt = ((t - a) / (wave ? 0.3 : 0.155)) % 1;
  const pose = on ? (wave ? { ...BOX2.count(0.5 + 0.5 * Math.sin(Math.PI * 2 * cnt)), lean: 0.05, spine: 0, head: [0, 0] as [number, number] } : BOX2.count(Math.sin(Math.PI * cnt))) : idle(POSES.stand(), t, 4, 0.6);
  return <Figure id={3} outline={c} pos={pos} rotY={rotY} pose={pose} t={t} />;
};
const RingBase: React.FC<{ t: number; banner: string; cheer?: number; pool?: V3 }> = ({ t, banner, cheer = 0.6, pool = [0.4, F, -2.0] }) => (
  <>
    <Stadium t={t} cheer={cheer} />
    <Ring banner={banner} />
    <group position={pool}>
      <LightPool r={1.8} strength={0.42} />
    </group>
    <pointLight position={[-2.6, F + 2.6, -3.6]} color="#ffb547" intensity={22} distance={9} decay={1.6} />
  </>
);
const Mat: React.FC<{ c: string; r?: number; m?: number; e?: string }> = ({ c, r = 0.8, m = 0, e }) => <meshStandardMaterial color={c} roughness={r} metalness={m} emissive={e ?? "#000000"} />;

// ---------------------------------------------------------------- H0 hook (0 – gym)
const brkOf = (t: number) => seg(t, T.runtuh - 0.05, T.runtuh + 0.95);
const HookScene: React.FC<SP> = ({ t, frame }) => {
  const brk = brkOf(t);
  return (
    <ShotCanvas shot={shotOf(HOOK_KEYS(CUT.gym), t, [T.runtuh], 2)} look={hookLook(brk)} frame={frame}>
      <HookSet t={t} brk={brk} cheer={1} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- N1 gym (debut 1985)
const GymScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.gym;
  const keys = [K(a, [-0.6, 1.5, 4.2], [0.5, 1.25, -1.0], 42), K(CUT.albany, [0.4, 1.35, 3.3], [0.6, 1.3, -1.0], 40)];
  const x = (t - a) / 0.5;
  const hitK = Math.max(0, Math.sin(Math.PI * Math.min(1, (x - Math.floor(x)) * 1.6)));
  const swing = 0.16 * Math.sin((t - a) * 6.2) * (0.6 + 0.4 * hitK);
  return (
    <ShotCanvas shot={shotOf(keys, t)} look={{ ...ROOM_NIGHT, hemi: { ...ROOM_NIGHT.hemi, intensity: 0.6 }, exposure: 1.2 }} frame={frame}>
      <GymSet t={t} boxer={punch(t - a, 0.5)} bagSwing={swing} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- N2 Albany (19 KO streak)
const FOES: { at: number; pos: V3; c: string; rotY: number }[] = [
  { at: 11.0, pos: [-1.2, F, -2.6], c: "#9aa3ad", rotY: 0.9 },
  { at: 11.9, pos: [1.6, F, -2.4], c: "#b8a48a", rotY: -0.9 },
  { at: 12.8, pos: [0.3, F, -3.1], c: "#8fa0b8", rotY: 0.1 },
];
const AlbanyScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.albany;
  const keys = [K(a, [0.9, F + 1.7, 3.6], [0.2, F + 1.0, -2.3], 50), K(CUT.champ, [-0.5, F + 1.5, 3.1], [0.3, F + 1.0, -2.4], 48)];
  const i = FOES.findIndex((f) => t < f.at + 0.25);
  const facing = FOES[i < 0 ? 2 : i];
  const me: V3 = [0.15, F, -1.2];
  const yaw = Math.atan2(facing.pos[0] - me[0], facing.pos[2] - me[2]);
  return (
    <ShotCanvas shot={shotOf(keys, t, FOES.map((f) => f.at), 3)} look={ALBANY} frame={frame}>
      <RingBase t={t} banner="AUDIRA  ·  ALBANY NY" cheer={0.7} pool={[0.2, F, -2.0]} />
      <Boxer id={1} c={INK.hero} pos={me} rotY={yaw} pose={punch(t, 0.42)} t={t} />
      {FOES.map((f, n) => (
        <Faller key={n} id={10 + n} c={f.c} pos={f.pos} rotY={f.rotY} pose={idle(BOX.guard(), t, n, 0.6)} k={seg(t, f.at, f.at + 0.7)} t={t} />
      ))}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- N3 champ (Berbick, 22 Nov 1986)
const ChampScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.champ, ko = T.jatuhkan;
  const keys = [
    K(a, [0.2, F + 1.3, 3.2], [0.5, F + 1.35, -2.0], 50),
    K(ko - 0.1, [1.6, F + 0.8, 2.6], [0.4, F + 1.2, -1.8], 50),
    K(ko + 0.9, [-0.3, F + 0.95, 1.4], [0.0, F + 0.5, -2.2], 58),
    K(T.umurnya - 0.3, [0.5, F + 0.5, 0.9], [1.0, F + 1.6, -2.0], 60),
    K(CUT.street, [0.9, F + 0.85, 2.6], [1.05, F + 1.45, -2.0], 52),
  ];
  const k = seg(t, ko, ko + 0.8);
  const win1 = seg(t, T.umurnya - 0.2, T.umurnya + 0.5);
  const tyson = t < ko ? punch(t, 0.5) : mixPose(BOX.heldPunch(), BOX2.victory(), win1);
  const beltK = seg(t, T.duaPuluh, T.duaPuluh + 0.5);
  return (
    <ShotCanvas shot={shotOf(keys, t, [ko], 4)} look={mixLook(KO, CHAMP, win1)} frame={frame}>
      <RingBase t={t} banner="AUDIRA  ·  LAS VEGAS 1986" cheer={0.5 + 0.5 * win1} pool={[0.6, F, -2.0]} />
      <Boxer id={1} c={INK.hero} pos={[1.05, F, -2.0]} rotY={-1.3} pose={idle(tyson, t, 1, 0.5)} t={t} />
      <Faller id={2} c="#9aa3ad" pos={[0.1, F, -2.1]} rotY={1.45} pose={idle(BOX.guard(), t, 2, 0.6)} k={k} t={t} big />
      <Referee pos={[-1.4, F, -1.1]} rotY={1.1} t={t} a={T.trevor} b={T.umurnya - 0.3} />
      {beltK > 0 && <Belt pos={[1.05, F + 2.42 - 1.2 * (1 - beltK), -1.9]} k={0} />}
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- K street (childhood, Cus D'Amato)
const StreetScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.street, b = CUT.tokyo;
  const p = (t - a) / (b - a);
  const z = -1.5 - 8.5 * p;
  const keys = [K(a, [0.3, 1.6, 3.2], [0, 2.0, -14], 56), K(b, [-0.2, 1.5, -3.6], [0, 1.9, -14], 54)];
  const door = 0.8 + 0.2 * Math.sin(t * 3.1);
  return (
    <ShotCanvas shot={shotOf(keys, t, [], 5)} look={STREET} frame={frame}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -8]} receiveShadow>
        <planeGeometry args={[12, 40]} />
        <Mat c="#1c1a1e" r={0.35} m={0.25} />
      </mesh>
      {[-1, 1].map((s) => (
        <React.Fragment key={s}>
          <Model id="sf50/brick-tenement-7d2014" position={[s * 2.95, 0, -5]} rotation={[0, (-s * Math.PI) / 2, 0]} height={7.5} />
          <Model id="sf50/brick-tenement-7d2014" position={[s * 2.95, 0, -11]} rotation={[0, (-s * Math.PI) / 2, 0]} height={8.5} />
        </React.Fragment>
      ))}
      <Model id="sf50/fire-escape-section-0b473a" position={[-1.3, 0.4, -7.5]} rotation={[0, Math.PI / 2, 0]} height={4.2} />
      <Model id="sf50/street-lamp-136745" position={[1.25, 0, -4.2]} height={3.4} />
      <pointLight position={[1.1, 3.2, -4.2]} color="#ffc27a" intensity={16} distance={8} decay={1.6} />
      {/* gym door at the end of the alley */}
      <mesh position={[0, 1.5, -14.6]}>
        <planeGeometry args={[2.0, 3.0]} />
        <meshBasicMaterial color={[1.6 * door, 1.1 * door, 0.55 * door]} toneMapped={false} />
      </mesh>
      <mesh position={[0, 3.25, -14.55]}>
        <boxGeometry args={[2.6, 0.5, 0.1]} />
        <Mat c="#2a1c14" />
      </mesh>
      <pointLight position={[0, 1.8, -13.6]} color="#ffb060" intensity={26} distance={12} decay={1.5} />
      <Shafts from={[0, 2.6, -14.3]} tilt={-1.35} len={9} width={1.6} count={3} color="#ffc27a" opacity={0.12} t={t} />
      <Figure id={1} outline={INK.hero} pos={[0.05, 0, z]} rotY={Math.PI} pose={gait((t - a) * Math.PI * 2.0)} look={{ scale: 0.95 }} t={t} />
      <Figure id={4} outline={INK.neutral} pos={[0.45, 0, -13.6]} rotY={0} pose={idle(POSES.akimbo(), t, 3, 0.7)} t={t} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- T Tokyo (Douglas, 11 Feb 1990)
const TokyoScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.tokyo, ko = T.jatuhT;
  const keys = [
    K(a, [0.3, F + 1.5, 3.4], [0.4, F + 1.3, -2.0], 50),
    K(ko - 0.2, [-2.0, F + 0.5, 2.8], [0.1, F + 1.2, -1.7], 50),
    K(ko + 1.2, [-1.5, F + 0.45, 0.7], [0.5, F + 0.95, -2.1], 56),
    K(T.koT - 0.2, [0.1, F + 1.45, 3.0], [0.5, F + 1.0, -2.1], 54),
    K(CUT.court, [0.6, F + 1.6, 2.9], [0.8, F + 1.3, -2.1], 52),
  ];
  const k = seg(t, ko, ko + 0.85);
  const wob = seg(t, ko - 0.7, ko - 0.1);
  const tysonPose = mixPose(punch(t, 0.6, 1), BOX2.wobble(), wob);
  const dWin = seg(t, T.koT - 0.2, T.koT + 0.4);
  const douglas = t < ko + 0.3 ? punch(t, 0.45) : mixPose(BOX.heldPunch(), BOX2.victory(), dWin);
  return (
    <ShotCanvas shot={shotOf(keys, t, [ko], 6)} look={TOKYO} frame={frame}>
      <RingBase t={t} banner="AUDIRA  ·  TOKYO DOME" cheer={0.4 + 0.4 * dWin} pool={[0.4, F, -2.0]} />
      <Boxer id={2} c="#6fa8ff" pos={[1.0, F, -2.0]} rotY={-1.3} pose={idle(douglas, t, 2, 0.5)} t={t} big />
      <Faller id={1} c={INK.hero} pos={[0.0, F, -2.1]} rotY={1.45} pose={tysonPose} k={k} t={t} />
      <Referee pos={[-1.3, F, -1.0]} rotY={1.1} t={t} a={T.pertama} b={T.koT + 0.2} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- S court (verdict, Feb 1992)
const Gavel: React.FC<{ lift: number }> = ({ lift }) => (
  <group position={[0.6, 1.02, 1.2]}>
    <mesh position={[0, 0.03, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[0.16, 0.18, 0.06, 32]} />
      <Mat c="#4a2a16" r={0.45} />
    </mesh>
    <group position={[0.42, 0.14, 0]} rotation={[0, 0, -lift]}>
      <mesh position={[-0.42, 0, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow>
        <cylinderGeometry args={[0.085, 0.085, 0.3, 24]} />
        <Mat c="#5a3018" r={0.4} />
      </mesh>
      <mesh position={[-0.21, 0, 0]} rotation={[0, 0, Math.PI / 2]} castShadow>
        <cylinderGeometry args={[0.025, 0.03, 0.46, 12]} />
        <Mat c="#3a1e0e" r={0.5} />
      </mesh>
    </group>
  </group>
);
const CourtScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.court, hit = T.bersalah;
  const keys = [
    K(a, [0.2, 2.1, 4.6], [0, 1.7, -6], 44),
    K(T.juri - 0.1, [0.9, 1.75, 3.4], [0.5, 1.2, -1], 42),
    K(hit + 0.5, [1.5, 1.3, 2.7], [0.6, 1.05, 1.2], 40),
    K(T.vonis - 0.1, [-0.45, 1.7, 3.7], [-0.3, 1.3, -5.6], 50),
    K(CUT.cell, [-0.6, 2.0, 2.8], [-1.0, 1.4, -3], 44),
  ];
  const lift = t < hit - 0.45 ? 1.0 : t < hit ? 1.0 + 0.25 * seg(t, hit - 0.45, hit - 0.2) - 1.25 * seg(t, hit - 0.12, hit) : 0.18 * Math.max(0, 1 - (t - hit) * 3) * Math.abs(Math.sin((t - hit) * 18));
  const standT = seg(t, T.membantah - 0.4, T.membantah + 0.2);
  return (
    <ShotCanvas shot={shotOf(keys, t, [hit], 7)} look={COURT} frame={frame}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -3]} receiveShadow>
        <planeGeometry args={[16, 20]} />
        <Mat c="#3a2618" r={0.5} />
      </mesh>
      <mesh position={[0, 4, -9]} receiveShadow>
        <planeGeometry args={[16, 8]} />
        <Mat c="#4a4a52" r={0.9} />
      </mesh>
      {[-4.2, -1.4, 1.4, 4.2].map((x) => (
        <mesh key={x} position={[x, 4.4, -8.95]}>
          <planeGeometry args={[1.5, 4.2]} />
          <meshBasicMaterial color={[0.42, 0.5, 0.64]} toneMapped={false} />
        </mesh>
      ))}
      <Shafts from={[-1.4, 5.6, -8.6]} yaw={0.2} tilt={-1.0} len={11} width={1.4} count={4} color="#dce8ff" opacity={0.12} t={t} />
      {/* raised bench */}
      <mesh position={[0, 0.3, -6]} castShadow receiveShadow>
        <boxGeometry args={[6.5, 0.6, 2.2]} />
        <Mat c="#3a2416" r={0.55} />
      </mesh>
      {/* judge's bench: tall panelled front + seal */}
      <mesh position={[0, 1.3, -5.2]} castShadow receiveShadow>
        <boxGeometry args={[4.2, 1.4, 0.35]} />
        <Mat c="#5a361c" r={0.45} />
      </mesh>
      {[-1.4, 0, 1.4].map((x) => (
        <mesh key={x} position={[x, 1.3, -5.0]} castShadow>
          <boxGeometry args={[1.1, 1.0, 0.06]} />
          <Mat c="#6e4426" r={0.4} />
        </mesh>
      ))}
      <mesh position={[0, 2.05, -5.0]} castShadow>
        <boxGeometry args={[4.4, 0.12, 0.6]} />
        <Mat c="#3a2212" r={0.4} />
      </mesh>
      <mesh position={[0, 3.3, -8.9]}>
        <circleGeometry args={[0.75, 48]} />
        <meshStandardMaterial color="#b08440" metalness={0.85} roughness={0.35} />
      </mesh>

      <pointLight position={[0.4, 2.6, -4.2]} color="#ffd9a0" intensity={12} distance={6} decay={1.6} />
      {/* empty benches + rail (MG) */}
      {[-2.6, 2.6].map((x) => (
        <mesh key={x} position={[x, 0.5, -1.6]} castShadow>
          <boxGeometry args={[3.2, 1.0, 0.5]} />
          <Mat c="#2e1c12" r={0.6} />
        </mesh>
      ))}
      {/* defendant table + Tyson standing from "membantah" */}
      <mesh position={[-1.6, 0.4, -3.2]} castShadow>
        <boxGeometry args={[2.0, 0.8, 0.9]} />
        <Mat c="#2e1c12" r={0.6} />
      </mesh>
      <Figure id={1} outline={INK.hero} pos={[-1.6, 0, -2.4]} rotY={Math.PI} pose={mixPose(POSES.stand(), POSES.point("R", 0.2), standT)} t={t} />
      {/* FG gavel table */}
      <mesh position={[0.6, 0.5, 1.2]} castShadow receiveShadow>
        <boxGeometry args={[1.4, 1.0, 0.9]} />
        <Mat c="#24160c" r={0.5} />
      </mesh>
      <Gavel lift={lift} />
      <pointLight position={[1.4, 2.2, 2.0]} color="#ffd9a0" intensity={18} distance={5} decay={1.6} />
      <pointLight position={[-1.6, 2.4, -1.2]} color="#ffc890" intensity={10} distance={5} decay={1.6} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- S2 cell (1992 → 1995)
const CellScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.cell, b = CUT.vegas;
  const keys = [K(a, [0.6, 1.45, 2.8], [0, 1.15, -2], 44), K(b, [0.1, 1.35, 2.0], [0.1, 1.1, -2], 42)];
  return (
    <ShotCanvas shot={shotOf(keys, t, [], 8)} look={CELL} frame={frame}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[8, 8]} />
        <Mat c="#3a403a" r={0.9} />
      </mesh>
      <mesh position={[0, 2, -3.6]} receiveShadow>
        <planeGeometry args={[8, 4]} />
        <Mat c="#56625a" r={0.95} />
      </mesh>
      <mesh position={[0.4, 0.22, -2.9]} castShadow receiveShadow>
        <boxGeometry args={[1.8, 0.44, 0.6]} />
        <Mat c="#2a302a" r={0.8} />
      </mesh>
      <Figure id={1} outline={INK.hero} pos={[0.4, 0, -2.7]} rotY={0} pose={idle(POSES.sitChair(), t, 2, 0.5)} t={t} />
      <Model id="sf50/barred-cell-door-571e9c" position={[0, 0, -1.2]} height={2.6} />
      <pointLight position={[0.2, 2.7, -2.4]} color="#c4f0d0" intensity={10} distance={6} decay={1.6} />
      <mesh position={[1.6, 2.7, -3.55]}>
        <planeGeometry args={[0.6, 0.35]} />
        <meshBasicMaterial color={[1.0, 1.2, 1.05]} toneMapped={false} />
      </mesh>
      <Shafts from={[1.6, 2.7, -3.5]} tilt={-0.9} len={4} width={0.5} count={3} color="#d8f4e0" opacity={0.1} t={t} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- G Vegas (Holyfield rematch, 28 Jun 1997)
const VegasScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.vegas, bite = T.menggigit;
  const keys = [
    K(a, [0.4, F + 1.6, 3.5], [0.5, F + 1.3, -2.0], 50),
    K(bite - 0.6, [1.9, F + 1.5, 1.6], [0.5, F + 1.4, -2.0], 46),
    K(T.dq - 0.2, [-0.2, F + 1.7, 3.0], [-0.4, F + 1.2, -1.6], 50),
    K(T.honor - 0.2, [0.2, F + 3.4, 4.4], [0.3, F + 0.6, -1.8], 52),
    K(CUT.office, [0.8, F + 3.6, 4.0], [0.3, F + 0.6, -1.8], 50),
  ];
  const clinch = win(t, bite - 0.4, bite + 1.1, 0.35, 0.4);
  const sep = seg(t, T.dq - 0.2, T.dq + 0.6);
  const hx = 1.0 - 0.5 * clinch + 0.6 * sep;
  const tysonPose = clinch > 0.5 ? mixPose(BOX.guard(), BOX2.wobble(), 0.3) : punch(t, 0.5);
  const holy = clinch > 0.5 ? BOX.ropes() : punch(t, 0.55, 1);
  return (
    <ShotCanvas shot={shotOf(keys, t, [bite, T.dq], 9)} look={VEGAS} frame={frame}>
      <RingBase t={t} banner="AUDIRA  ·  LAS VEGAS 1997" cheer={0.5 + 0.5 * sep} pool={[0.4, F, -2.0]} />
      <Boxer id={2} c={INK.foe} pos={[hx, F, -2.0]} rotY={-1.3} pose={idle(holy, t, 2, 0.5)} t={t} big />
      <Boxer id={1} c={INK.hero} pos={[0.0 - 0.4 * sep, F, -2.1]} rotY={1.45 + 0.3 * sep} pose={idle(tysonPose, t, 1, 0.5)} t={t} />
      <Referee pos={[-1.3 + 0.6 * sep, F, -1.0]} rotY={1.1} t={t} a={T.dq} b={T.honor} wave c="#8c8478" />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- U office (400 M earned, bankrupt 2003)
const paperCash = (m: THREE.MeshStandardMaterial) => {
  m.emissive?.set("#000000");
  m.roughness = 0.9;
  m.metalness = 0;
  m.color.multiplyScalar(0.62);
};
const Cash: React.FC<{ layers: number }> = ({ layers }) => (
  <group position={[-0.15, 0.8, -1.25]}>
    {Array.from({ length: Math.max(1, layers) }, (_, l) =>
      [-0.42, -0.14, 0.14, 0.42].flatMap((x) =>
        [-0.12, 0.12].map((z) => <Model key={`${l}${x}${z}`} id="sf50/banded-cash-bundle-7da278" position={[x, l * 0.075, z]} height={0.075} tint={paperCash} />),
      ),
    )}
  </group>
);
const OfficeScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.office, b = CUT.museum;
  const keys = [K(a, [-1.0, 1.8, 1.8], [0, 0.85, -1.2], 44), K(T.agustus, [0.6, 1.6, 1.5], [0, 0.85, -1.2], 42), K(b, [0.2, 2.2, 0.9], [0, 0.8, -1.2], 40)];
  const layers = Math.round(6 - 5 * seg(t, T.empatRatus + 0.6, T.utang + 0.8));
  return (
    <ShotCanvas shot={shotOf(keys, t, [T.pailit], 10)} look={OFFICE} frame={frame}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[10, 10]} />
        <Mat c="#2a1e18" r={0.6} />
      </mesh>
      <mesh position={[0, 2.2, -3.4]} receiveShadow>
        <planeGeometry args={[10, 4.4]} />
        <Mat c="#2e2a30" r={0.9} />
      </mesh>
      {/* night window with city lights */}
      <mesh position={[1.4, 2.0, -3.38]}>
        <planeGeometry args={[2.2, 1.6]} />
        <meshBasicMaterial color="#0e1630" toneMapped={false} />
      </mesh>
      {Array.from({ length: 18 }, (_, i) => (
        <mesh key={i} position={[0.45 + ((i * 0.37) % 1.9), 1.35 + ((i * 0.53) % 1.2), -3.37]}>
          <planeGeometry args={[0.06, 0.08]} />
          <meshBasicMaterial color={[1.4, 1.1, 0.6]} toneMapped={false} />
        </mesh>
      ))}
      <Model id="sf50/office-desk-021eb3" position={[0, 0, -1.25]} height={0.8} />
      <Cash layers={layers} />
      {/* papers */}
      {[[-0.8, 0.2], [0.75, 0.05]].map(([x, r], i) => (
        <mesh key={i} rotation={[-Math.PI / 2, 0, r]} position={[x, 0.805, -0.95]}>
          <planeGeometry args={[0.3, 0.42]} />
          <Mat c="#e8e0d0" r={0.9} />
        </mesh>
      ))}
      {/* desk lamp */}
      <group position={[0.85, 0.8, -1.45]}>
        <mesh position={[0, 0.22, 0]}>
          <cylinderGeometry args={[0.015, 0.015, 0.44, 8]} />
          <Mat c="#1a1a1a" m={0.6} r={0.4} />
        </mesh>
        <mesh position={[-0.08, 0.46, 0.04]} rotation={[0, 0, 0.5]}>
          <coneGeometry args={[0.13, 0.18, 24, 1, true]} />
          <Mat c="#2a3a22" m={0.5} r={0.4} e="#1a1408" />
        </mesh>
      </group>
      <pointLight position={[0.72, 1.2, -1.35]} color="#ffcf7a" intensity={5} distance={4} decay={1.6} />
      <pointLight position={[-2, 2.4, 1.5]} color="#7f93c8" intensity={4} distance={8} decay={1.6} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- P museum (record + Hall of Fame 2011)
const BRONZE = { color: "#7a5228", metalness: 0.85, roughness: 0.42 };
const Plaque: React.FC = () => {
  const label = useBanner("AUDIRA  ·  SPORT FACTS");
  return (
    <group position={[0, 0, -3]}>
      <mesh position={[0, 0.55, 0]} castShadow receiveShadow>
        <boxGeometry args={[1.5, 1.1, 0.8]} />
        <Mat c="#1e1814" r={0.4} />
      </mesh>
      <mesh position={[0, 2.25, 0]} castShadow>
        <boxGeometry args={[1.5, 2.2, 0.12]} />
        <meshStandardMaterial {...BRONZE} />
      </mesh>
      <group scale={0.95}>
        <Belt pos={[0, 2.62, 0.2]} k={0} />
      </group>
      <mesh position={[0, 1.6, 0.07]}>
        <boxGeometry args={[1.1, 0.16, 0.03]} />
        <meshStandardMaterial {...BRONZE} color="#c8944a" />
      </mesh>
      <mesh position={[0, 0.75, 0.41]}>
        <planeGeometry args={[1.3, 0.2]} />
        <meshBasicMaterial map={label} transparent toneMapped={false} />
      </mesh>
    </group>
  );
};
const MuseumScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.museum, b = CUT.out;
  const keys = [K(a, [0.6, 1.8, 5.2], [0, 1.9, -3], 42), K(T.tahun, [-0.4, 1.6, 4.0], [0, 1.8, -3], 42), K(b, [0.2, 1.65, 1.6], [0, 2.2, -3], 40)];
  return (
    <ShotCanvas shot={shotOf(keys, t, [], 11)} look={MUSEUM} frame={frame}>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0, -2]} receiveShadow>
        <planeGeometry args={[12, 20]} />
        <Mat c="#141012" r={0.22} m={0.3} />
      </mesh>
      <mesh position={[0, 3, -6]}>
        <planeGeometry args={[12, 6]} />
        <Mat c="#1c1614" r={0.9} />
      </mesh>
      {[-1, 1].flatMap((s) =>
        [-5, -1, 3].map((z) => (
          <mesh key={`${s}${z}`} position={[s * 2.6, 2.5, z]} castShadow receiveShadow>
            <cylinderGeometry args={[0.28, 0.32, 5, 24]} />
            <Mat c="#3a2e24" r={0.5} />
          </mesh>
        )),
      )}
      <Plaque />
      <Shafts from={[0, 7, -2.6]} tilt={0.08} len={7} width={1.6} count={4} color="#ffd08a" opacity={0.15} t={t} />
      <pointLight position={[0, 3.6, -1.6]} color="#ffd08a" intensity={7} distance={6} decay={1.6} />
      <pointLight position={[-2.2, 2.4, -4.2]} color="#ffb547" intensity={8} distance={6} decay={1.6} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- O outro: back to the hook (loop)
const OutroScene: React.FC<SP> = ({ t, frame }) => {
  const a = CUT.out;
  const ks = HOOK_KEYS(1);
  const keys = [K(a, [-0.9, F + 1.4, 1.9], [0.3, F + 1.5, -2.5], 58), { ...ks[0], t: TOTAL - 3.8 }];
  return (
    <ShotCanvas shot={shotOf(keys, t, [], 12)} look={hookLook(0)} frame={frame}>
      <HookSet t={t} brk={0} cheer={1} />
    </ShotCanvas>
  );
};

// ---------------------------------------------------------------- scene table
const SCENES: [number, number, React.FC<SP>][] = [
  [0, CUT.gym, HookScene],
  [CUT.gym, CUT.albany, GymScene],
  [CUT.albany, CUT.champ, AlbanyScene],
  [CUT.champ, CUT.street, ChampScene],
  [CUT.street, CUT.tokyo, StreetScene],
  [CUT.tokyo, CUT.court, TokyoScene],
  [CUT.court, CUT.cell, CourtScene],
  [CUT.cell, CUT.vegas, CellScene],
  [CUT.vegas, CUT.office, VegasScene],
  [CUT.office, CUT.museum, OfficeScene],
  [CUT.museum, CUT.out, MuseumScene],
  [CUT.out, TOTAL + 1, OutroScene],
];

// ---------------------------------------------------------------- HUD
const Hud: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* H0 */}
    <Title chip="20 TH 4 BLN" o={1 - seg(t, 4.2, 4.7)} />
    <Flash t={t} at={T.runtuh} color="#ffe2c8" />
    <RedPulse t={t} at={T.runtuh} />
    <Stamp t={t} a={T.runtuh} b={CUT.gym} text="RUNTUH" color={CRIMSON} y={300} size={120} />
    {/* N1 gym */}
    <DateStamp s={t} a={T.y1985 - 0.2} b={CUT.albany} top="DEBUT PRO" big="6 MAR 1985" y={250} />
    <Chip t={t} a={T.umur18} b={CUT.albany} text="UMUR 18" y={600} />
    {/* N2 Albany */}
    <Counter s={t} a={CUT.albany} b={CUT.champ} from={0} to={19} roll={[T.sembilan, T.ko19 - 0.1]} label="LAGA PERTAMA · MENANG" y={260} color={AMBER} />
    <Stamp t={t} a={T.semua} b={CUT.champ} text="SEMUA KO" color={CRIMSON} y={600} size={112} />
    {/* N3 champ */}
    <DateStamp s={t} a={T.november - 0.1} b={T.trevor - 0.1} top="JUARA DUNIA WBC" big="22 NOV 1986" y={250} />
    <Chip t={t} a={T.trevor} b={T.umurnya - 0.1} text="TREVOR BERBICK · RONDE 2" y={300} />
    <BigValue t={t} a={T.duaPuluh - 0.1} b={CUT.street} label="UMURNYA SAAT JUARA" value="20 TH 4 BLN" note="TERMUDA DALAM SEJARAH" color={AMBER} y={260} size={150} />
    {/* K street */}
    <Chip t={t} a={T.ibunya} b={T.cus - 0.15} text="IBU WAFAT · UMUR 16" y={300} color={IVORY} />
    <NameTag s={t} a={T.cus} b={CUT.tokyo} name="CUS D'AMATO" role="pelatih & wali" y={300} />
    {/* T Tokyo */}
    <DateStamp s={t} a={T.feb1990 - 0.1} b={T.ronde10 - 0.15} top="TOKYO DOME" big="11 FEB 1990" y={250} />
    <BigValue t={t} a={T.ronde10} b={T.pertama - 0.1} label="BUSTER DOUGLAS" value="RONDE 10" color={IVORY} y={260} size={150} />
    <Count t={t} a={T.pertama} b={T.koT} end={T.koT} y={300} />
    <Stamp t={t} a={T.koT} b={CUT.court} text="KO" sub="GELAR LEPAS" color={CRIMSON} y={280} size={150} />
    {/* S court */}
    <DateStamp s={t} a={T.feb1992 - 0.1} b={T.vonis - 0.15} top="PUTUSAN JURI" big="FEB 1992" y={250} />
    <Flash t={t} at={T.bersalah} max={0.35} dur={0.25} />
    <BigValue t={t} a={T.vonis} b={T.membantah - 0.1} label="VONIS" value="6 TAHUN" color={IVORY} y={260} size={170} />
    <Chip t={t} a={T.membantah} b={CUT.cell} text="TYSON MEMBANTAH · BANDING" y={300} />
    {/* S2 cell */}
    <Calendar t={t} a={CUT.cell} flip={T.tigaTahun} b={CUT.vegas} y={260} />
    <Chip t={t} a={T.tigaTahun} b={CUT.vegas} text="BEBAS BERSYARAT · 3 TAHUN" y={760} />
    {/* G Vegas */}
    <NameTag s={t} a={T.evander - 0.1} b={T.laga - 0.1} name="EVANDER HOLYFIELD" role="laga ulang perebutan gelar" y={300} />
    <DateStamp s={t} a={T.laga} b={T.menggigit - 0.2} top="LAGA ULANG" big="28 JUN 1997" y={250} />
    <RedPulse t={t} at={T.menggigit} />
    <Stamp t={t} a={T.dq} b={T.honor - 0.1} text="DISKUALIFIKASI" color={CRIMSON} y={300} size={104} />
    <HonorBar t={t} a={T.honor} cut={T.ditahan} b={CUT.office} y={190} />
    {/* U office */}
    <Counter s={t} a={T.empatRatus - 0.2} b={T.agustus - 0.1} from={0} to={400} roll={[T.empatRatus, T.empatRatus + 1.4]} unit=" JT $" label="PENGHASILAN KARIER ±" y={260} color={AMBER} />
    <Stamp t={t} a={T.agustus} b={CUT.museum} text="PAILIT" sub="AGUSTUS 2003" color={CRIMSON} y={260} size={140} />
    <BigValue t={t} a={T.utang} b={CUT.museum} label="UTANG" value="34 JT $" color={IVORY} y={640} size={120} />
    {/* P museum */}
    <RecordCard
      t={t}
      a={T.lima - 0.2}
      b={T.tahun - 0.1}
      y={260}
      rows={[
        { label: "MENANG", value: "50", at: T.lima },
        { label: "MENANG KO", value: "44", at: T.empat44, color: AMBER },
        { label: "KALAH", value: "7", at: T.empat44 + 0.65, color: CRIMSON },
      ]}
      note="REKOR PRO (PER 2024)"
    />
    <BigValue t={t} a={T.tahun} b={CUT.out} label="INTERNATIONAL BOXING" value="HALL OF FAME" note="MASUK 2011" color={AMBER} y={260} size={120} />
    {/* O loop */}
    <Title chip="20 TH 4 BLN" o={win(t, T.outro + 0.4, TOTAL - 3.8, 0.4, 0.3)} />
  </>
);

// ---------------------------------------------------------------- captions
const KEYS = /^(tyson|mike|ko|douglas|holyfield|evander|berbick|audira|pailit|bersalah|termuda)/i;
const CAP: CapWord[] = CLIPS.flatMap((c) => c.words.map((w) => ({ w: w.w, t: w.s, key: KEYS.test(w.w) })));

export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const [h] = useState(() => delayRender("sf50 fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => { chronicleFontsReady().then(() => { setOk(true); continueRender(h); }); }, [h]);
  const cur = SCENES.find(([a, b]) => t >= a && t < b) ?? SCENES[SCENES.length - 1];
  const Scene = cur[2];
  return (
    <AbsoluteFill style={{ background: "#060a1a" }}>
      {ok && (
        <>
          <Scene t={t} frame={frame} />
          <Frame width={width} height={height}>
            <Hud t={t} />
            <Captions s={t} words={CAP} max={3} y={1300} end={TOTAL - 3.8} />
            <InkCut t={t} cuts={Object.values(CUT)} />
          </Frame>
        </>
      )}
    </AbsoluteFill>
  );
};


