// EP48 — Kevin Sanjaya "tak terkalahkan?" (CHRONICLE). Multi-scene director, every cut on the locked VO (timing.ts).
// A hook (= cover jump smash, MITOS) → B1 rally vs Endo/Watanabe, 6 losses in a row → B2 All England 2020 final score
// → C gym audition (DITOLAK → LOLOS 2007) → D1 Minions rally → D2 All England 2017 trophy, #1, 7 Superseries
// → E trophy showroom 2018 (8 World Tour, Asian Games gold, BWF player of the year) → F1 quarter-final bracket
// → F2 ranking board flip (Hoki/Kobayashi, 20 Sep 2022) → G1 lab, 0.3 s vs a blink → G2 net play
// → H empty golden arena, racket on the net tape, PENSIUN 16 MEI 2024, 215 MINGGU (AUDIRA outro from Root).
// Numbers on screen: research/SOURCE_REGISTER.md #1–#9.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ShotCanvas } from "./chronicle/ShotCanvas.tsx";
import { chronicleFontsReady, F_LABEL, F_STAMP } from "./chronicle/fonts.ts";
import { Captions, Counter, DateStamp, Frame, NameTag, AMBER, CRIMSON, IVORY, DIM, type Word as CapWord } from "./chronicle/Overlay.tsx";
import { camAt, handheld, type CamKey, type V3 } from "./chronicle/cam.ts";
import { INK } from "./chronicle/looks.ts";
import { Figure, idle, POSES } from "./chronicle/Figure.tsx";
import { ARENA, ARENA_BRIGHT, ARENA_COLD, ARENA_GOLD, BAD, Court, Hall, NET_H, PLAYER, Players, Shuttle } from "./ArenaSet.tsx";
import { COVER_SHOT, HookSet, Title } from "./Cover.tsx";
import { BOARD, BoardSet, GYM, GymSet, LAB, LabSet, Racket, SHOWROOM, ShowroomSet, Trophy, mixPose } from "./sets.tsx";
import { BigValue, Chip, Flash, InkCut, Stamp } from "./hud.tsx";
import { CLIPS, CUT, OUTRO_AT, T, VO_END, clamp, lerp, pop, seg, win } from "./timing.ts";

type SceneId = "A" | "B1" | "B2" | "C" | "D1" | "D2" | "E" | "F1" | "F2" | "G1" | "G2" | "H";
const sceneAt = (t: number): SceneId =>
  t < CUT.b1 ? "A" : t < CUT.b2 ? "B1" : t < CUT.c ? "B2" : t < CUT.d1 ? "C" : t < CUT.d2 ? "D1" : t < CUT.e ? "D2"
    : t < CUT.f1 ? "E" : t < CUT.f2 ? "F1" : t < CUT.g1 ? "F2" : t < CUT.g2 ? "G1" : t < CUT.h ? "G2" : "H";

const K = (t: number, pos: V3, target: V3, fov = 44, hold = false): CamKey => ({ t, pos, target, fov, hold });
const INKBG = "#120d0b";

const KEYS = /^(dua|ratus|lima|belas|minggu|satu|mitos|enam|beruntun|endo|watanabe|ditolak|kecil|lolos|tujuh|minions|cepat|net|delapan|emas|terbaik|perempat|aaron|soh|hoki|kobayashi|nol|tiga|detik|kedipan|seratus|empat|milidetik|refleks|pensiun|puncak|audira)/i;
const CAP: CapWord[] = CLIPS.flatMap((c) => c.words.map((w) => ({ w: w.w, t: w.s, key: KEYS.test(w.w) })));

/** Shuttle rally between two points; period p seconds per crossing, alternating direction. */
const rally = (t: number, a: V3, b: V3, p: number, h = 1.4): { pos: V3; dir: V3; trail: V3[] } => {
  const at = (s: number): V3 => {
    const n = Math.floor(s / p), u = (s - n * p) / p;
    const [from, to] = n % 2 === 0 ? [a, b] : [b, a];
    return [lerp(from[0], to[0], u), lerp(from[1], to[1], u) + h * 4 * u * (1 - u), lerp(from[2], to[2], u)];
  };
  const pos = at(t), prev = at(t - 0.03);
  return { pos, dir: [pos[0] - prev[0], pos[1] - prev[1], pos[2] - prev[2]], trail: [at(t - 0.05), at(t - 0.1), at(t - 0.15)] };
};

// ================================================================= A — hook (cover frame → push in, smash on "tak", MITOS)
const HookScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [
    K(0, COVER_SHOT.pos, COVER_SHOT.target, COVER_SHOT.fov),
    K(T.tak, [2.0, 1.25, 8.6], [-0.2, 2.0, 0.3], 40),
    K(CUT.b1, [1.2, 1.35, 6.6], [-0.1, 1.75, 0.1], 40),
  ];
  const shot = handheld(camAt(keys, t), t, { hits: [T.tak, T.mitos], hit: 0.018, seed: 48 });
  const hit = t < T.tak ? 0 : 0.6 + 1.9 * seg(t, T.tak, T.tak + 1.4);
  const jump = t < T.tak ? 1 : 1 - seg(t, T.tak + 0.1, T.tak + 0.7);
  return (
    <ShotCanvas shot={shot} look={ARENA} frame={frame}>
      <HookSet t={2 + t} jump={jump} hit={hit} />
    </ShotCanvas>
  );
};
const HookHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Title o={1 - seg(t, T.mitos - 0.3, T.mitos)} />
    <Stamp t={t} a={T.mitos} b={CUT.b1} text="MITOS" sub="#1 DUNIA ≠ TAK PERNAH KALAH" color={CRIMSON} y={300} size={190} />
    <Flash t={t} at={T.tak} max={0.5} />
  </>
);

// ================================================================= B1 — side of the net: Endo/Watanabe beat the Minions 6× in a row
const Tally: React.FC<{ t: number; a: number; b: number; ticks: number[]; y: number }> = ({ t, a, b, ticks, y }) => {
  const v = win(t, a, b, 0.2, 0.3);
  if (v <= 0) return null;
  const n = ticks.filter((x) => t >= x).length;
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, textAlign: "center", opacity: v }}>
      <div style={{ display: "flex", justifyContent: "center", gap: 18 }}>
        {ticks.map((x, i) => (
          <div key={i} style={{ width: 104, height: 104, border: `5px solid ${i < n ? CRIMSON : DIM}`, background: i < n ? "rgba(216,67,47,0.85)" : "rgba(18,13,11,0.55)", transform: `scale(${i < n ? pop(t, x) || 1 : 1})`, fontFamily: F_STAMP, fontSize: 70, lineHeight: "100px", color: IVORY }}>
            {i < n ? "✕" : ""}
          </div>
        ))}
      </div>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 52, letterSpacing: 6, color: IVORY, marginTop: 18, textShadow: "0 2px 14px rgba(0,0,0,0.7)" }}>
        <span style={{ fontFamily: F_STAMP, fontSize: 84, color: CRIMSON, marginRight: 14 }}>{n}×</span>KALAH BERUNTUN
      </div>
    </div>
  );
};
const B_RALLY_A: V3 = [0.7, 2.1, 1.0];
const B_RALLY_B: V3 = [-0.6, 2.2, -1.2];
const RallyScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.b1, [4.6, 1.8, 4.4], [0, 1.5, 0], 46), K(CUT.b2, [5.2, 1.9, 2.8], [0, 1.5, -0.2], 44)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.mengalahkan, T.enam], hit: 0.01, seed: 7 });
  const lost = t > T.enam;
  const r = rally(t, B_RALLY_A, B_RALLY_B, 0.62);
  const nearHit = Math.floor(t / 0.62) % 2 === 1;
  return (
    <ShotCanvas shot={shot} look={ARENA_COLD} frame={frame}>
      <Hall t={t} cheer={0.5} />
      <Court />
      <Players t={t} list={[
        { id: 1, ink: INK.hero, pose: lost ? BAD.down() : nearHit ? BAD.drive() : BAD.ready(), pos: [0.8, 0, 1.3], rotY: Math.PI - 0.2 },
        { id: 2, ink: INK.ally, pose: lost ? BAD.down() : BAD.ready(), pos: [-0.9, 0, 4.2], rotY: Math.PI },
        { id: 3, ink: INK.foe, pose: lost ? BAD.cheer() : nearHit ? BAD.ready() : BAD.smash(), pos: [-0.7, 0, -1.4], rotY: 0.2 },
        { id: 4, ink: INK.foe, pose: lost ? POSES.raiseFist() : BAD.ready(), pos: [1.0, 0, -3.6], rotY: 0 },
      ]} />
      {!lost && <Shuttle pos={r.pos} dir={r.dir} trail={r.trail} scale={2.4} />}
    </ShotCanvas>
  );
};
const RallyHud: React.FC<{ t: number }> = ({ t }) => {
  const step = (T.beruntun - T.mengalahkan) / 5;
  return (
    <>
      <NameTag s={t} a={T.endo} b={CUT.b2} name="ENDO / WATANABE" role="JEPANG" y={270} />
      <Tally t={t} a={T.mengalahkan - 0.2} b={CUT.b2} ticks={[0, 1, 2, 3, 4, 5].map((i) => T.mengalahkan + i * step)} y={450} />
    </>
  );
};

// ================================================================= B2 — All England 2020 final (21-18 12-21 21-19)
const ScoreTable: React.FC<{ t: number; a: number; b: number; y: number }> = ({ t, a, b, y }) => {
  const v = win(t, a, b, 0.3, 0.3);
  if (v <= 0) return null;
  const g3 = seg(t, T.kalah, T.kalah + 0.3);
  const row = (name: string, s: number[], color: string, k: number, win3: boolean) => (
    <div style={{ display: "flex", alignItems: "center", padding: "14px 28px", borderTop: "2px solid rgba(244,234,216,0.2)", opacity: seg(t, a + k, a + k + 0.3) }}>
      <span style={{ flex: 1, fontFamily: F_LABEL, fontWeight: 800, fontSize: 46, letterSpacing: 2, color }}>{name}</span>
      {s.map((x, i) => (
        <span key={i} style={{ width: 98, textAlign: "center", fontFamily: F_STAMP, fontSize: 70, color: i === 2 && g3 > 0.5 ? (win3 ? CRIMSON : DIM) : IVORY, background: i === 2 && g3 > 0.5 ? "rgba(216,67,47,0.18)" : "none" }}>{x}</span>
      ))}
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, opacity: v, background: "rgba(18,13,11,0.84)", border: `3px solid ${AMBER}`, boxShadow: "0 18px 60px rgba(0,0,0,0.55)" }}>
      <div style={{ background: AMBER, color: INKBG, fontFamily: F_STAMP, fontSize: 60, letterSpacing: 4, textAlign: "center", padding: "10px 0 4px" }}>FINAL ALL ENGLAND 2020</div>
      <div style={{ display: "flex", padding: "10px 28px 0", fontFamily: F_LABEL, fontWeight: 700, fontSize: 36, letterSpacing: 4, color: DIM }}>
        <span style={{ flex: 1 }}>PASANGAN</span>
        {["GIM 1", "GIM 2", "GIM 3"].map((g) => <span key={g} style={{ width: 98, textAlign: "center", fontSize: 30 }}>{g}</span>)}
      </div>
      {row("ENDO / WATANABE", [21, 12, 21], "#ff8a7a", 0.2, true)}
      {row("GIDEON / SUKAMULJO", [18, 21, 19], AMBER, 0.4, false)}
      <div style={{ background: CRIMSON, color: IVORY, fontFamily: F_LABEL, fontWeight: 800, fontSize: 50, letterSpacing: 4, textAlign: "center", padding: "10px 0 6px", opacity: g3 }}>KALAH TIPIS DI GIM KETIGA</div>
    </div>
  );
};
const FinalScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.b2, [2.0, 1.3, 8.6], [-0.2, 1.5, -2.2], 44), K(CUT.c, [1.2, 1.2, 7.4], [-0.3, 1.45, -2.4], 42)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.kalah], hit: 0.012, seed: 9 });
  return (
    <ShotCanvas shot={shot} look={ARENA_COLD} frame={frame}>
      <Hall t={t} cheer={0.9} />
      <Court />
      <Players t={t} list={[
        { id: 1, ink: INK.hero, pose: BAD.down(), pos: [0.5, 0, 2.6], rotY: Math.PI + 0.25 },
        { id: 2, ink: INK.ally, pose: BAD.down(), pos: [-1.3, 0, 3.4], rotY: Math.PI - 0.2 },
        { id: 3, ink: INK.foe, pose: BAD.cheer(), pos: [-0.9, 0, -2.4], rotY: 0.2 },
        { id: 4, ink: INK.foe, pose: POSES.raiseFist(), pos: [1.2, 0, -3.4], rotY: -0.2 },
      ]} />
      <Shuttle pos={[0.2, 0.05, 1.2]} dir={[0, -1, 0]} scale={2.4} />
    </ShotCanvas>
  );
};
const FinalHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <ScoreTable t={t} a={T.termasuk} b={CUT.c} y={260} />
  </>
);

// ================================================================= C — gym audition
const GymScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [
    K(CUT.c, [-0.6, 1.5, 6.4], [-0.6, 1.05, -2.2], 44),
    K(T.latihan - 0.2, [0.4, 1.35, 5.2], [0.4, 1.0, -2.2], 42),
    K(T.latihan + 2.4, [2.8, 1.3, 4.8], [2.3, 0.95, -1.3], 42),
    K(CUT.d1, [3.4, 1.2, 4.0], [2.7, 1.05, -1.2], 40),
  ];
  const shot = handheld(camAt(keys, t), t, { hits: [T.ditolak, T.lolos], hit: 0.01, seed: 11 });
  return (
    <ShotCanvas shot={shot} look={GYM} frame={frame}>
      <GymSet t={t} train={t >= T.latihan ? t - T.latihan : 0} pass={seg(t, T.lolos, T.lolos + 0.2)} />
    </ShotCanvas>
  );
};
const GymHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Stamp t={t} a={T.ditolak} b={T.latihan} text="DITOLAK" color={CRIMSON} y={270} size={150} />
    <Chip t={t} a={T.audisi} b={T.latihan} text="AUDISI PB DJARUM · BADAN KECIL" y={470} />
    <Chip t={t} a={T.latihan} b={T.lolos} text="LATIHAN SETIAP HARI" dark={false} y={300} />
    <Stamp t={t} a={T.lolos} b={CUT.d1} text="LOLOS" sub="TAHUN 2007" color={AMBER} y={270} size={170} />
  </>
);

// ================================================================= D1 — Minions rally (bright match lights)
const MinionsScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.d1, [0.6, 3.4, 10.4], [0, 1.0, -0.4], 46), K(CUT.d2, [-0.8, 2.6, 8.2], [0, 1.1, -0.2], 44)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.minions, T.cepat], hit: 0.01, seed: 13 });
  const r = rally(t, [0.4, 2.0, 1.1], [-0.4, 2.2, -2.8], 0.42, 0.6);
  const nearHit = Math.floor(t / 0.42) % 2 === 1;
  return (
    <ShotCanvas shot={shot} look={ARENA_BRIGHT} frame={frame}>
      <Hall t={t} cheer={0.85} />
      <Court />
      <Players t={t} list={[
        { id: 1, ink: INK.hero, pose: nearHit ? BAD.drive() : BAD.ready(), pos: [0.4, 0, 1.3], rotY: Math.PI - 0.1, scale: 0.92 },
        { id: 2, ink: INK.ally, pose: nearHit ? BAD.ready() : BAD.smash(), pos: [-0.6, 0, 4.4], rotY: Math.PI },
        { id: 3, ink: INK.neutral, pose: BAD.ready(), pos: [-0.5, 0, -2.6], rotY: 0 },
        { id: 4, ink: INK.neutral, pose: BAD.ready(), pos: [1.2, 0, -4.8], rotY: 0 },
      ]} />
      <Shuttle pos={r.pos} dir={r.dir} trail={r.trail} scale={2.4} />
    </ShotCanvas>
  );
};
const MinionsHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <NameTag s={t} a={CUT.d1 + 0.2} b={T.minions} name="KEVIN & MARCUS" role="GANDA PUTRA INDONESIA" y={280} />
    <Stamp t={t} a={T.minions} b={CUT.d2} text="MINIONS" color={AMBER} y={270} size={170} />
    <Chip t={t} a={T.mungil} b={CUT.d2} text="MUNGIL, TAPI SUPER CEPAT" y={640} />
  </>
);

// ================================================================= D2 — All England 2017 trophy, #1, 7 Superseries
const TrophyScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.d2, [2.2, 1.6, 7.8], [0, 1.5, 0.8], 42), K(T.naik, [0.3, 1.8, 8.0], [0, 1.5, 0.8], 42), K(CUT.e, [-1.6, 1.9, 7.8], [0, 1.5, 0.8], 44)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.juara], hit: 0.012, seed: 17 });
  const cheer = t > T.juara;
  return (
    <ShotCanvas shot={shot} look={ARENA} frame={frame}>
      <Hall t={t} cheer={1} shafts={0.12} />
      <Court />
      <Trophy pos={[0, 0, 0.8]} rise={seg(t, CUT.d2 + 0.2, T.juara)} />
      <Players t={t} list={[
        { id: 1, ink: INK.hero, pose: cheer ? BAD.cheer() : BAD.ready(), pos: [-1.1, 0, 1.6], rotY: 0.5, scale: 0.92 },
        { id: 2, ink: INK.ally, pose: cheer ? POSES.raiseFist() : BAD.ready(), pos: [1.2, 0, 1.4], rotY: -0.5 },
      ]} />
    </ShotCanvas>
  );
};
const TrophyHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <DateStamp s={t} a={CUT.d2} b={T.naik} top="JUARA ALL ENGLAND" big="2017" y={260} />
    <Stamp t={t} a={T.naik} b={T.menyapu} text="#1 DUNIA" color={AMBER} y={270} size={170} />
    <Counter s={t} a={T.menyapu} b={CUT.e} from={0} to={7} roll={[T.menyapu, T.menyapu + 1.0]} label="GELAR SUPERSERIES 2017" y={270} color={AMBER} />
  </>
);

// ================================================================= E — trophy showroom 2018
const ShowroomScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [
    K(CUT.e, [-4.0, 1.7, 2.6], [-3.4, 1.4, -0.9], 38),
    K(T.delapan, [-2.4, 1.7, 3.2], [-1.8, 1.4, -0.9], 40),
    K(T.emas, [1.0, 1.25, 6.6], [0.9, 0.7, -0.4], 46),
    K(CUT.f1, [0.2, 1.3, 6.4], [0.5, 0.8, -0.4], 46),
  ];
  const shot = handheld(camAt(keys, t), t, { hits: [T.emas, T.pemain], hit: 0.008, seed: 19 });
  return (
    <ShotCanvas shot={shot} look={SHOWROOM} frame={frame}>
      <ShowroomSet t={t} lit={8 * clamp((t - T.delapan) / 1.2)} medal={seg(t, T.emas, T.emas + 0.5)} />
    </ShotCanvas>
  );
};
const ShowroomHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <DateStamp s={t} a={CUT.e} b={T.delapan} top="MUSIM" big="2018" y={260} />
    <Counter s={t} a={T.delapan} b={T.emas} from={0} to={8} roll={[T.delapan, T.delapan + 1.2]} label="GELAR WORLD TOUR 2018" y={270} color={AMBER} />
    <Chip t={t} a={T.emas} b={T.pemain} text="EMAS ASIAN GAMES 2018" y={300} />
    <BigValue t={t} a={T.pemain} b={CUT.f1} label="PEMAIN PUTRA TERBAIK BWF" value="2017 · 2018" color={AMBER} y={270} size={150} />
  </>
);

// ================================================================= F1 — quarter-final bracket
const BracketScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.f1, [0, 2.2, 9.4], [0, 2.0, -2.0], 46), K(T.aaron, [0.5, 2.0, 8.4], [0.3, 1.9, -1.6], 44), K(CUT.f2, [1.4, 1.7, 7.2], [1.0, 1.6, -0.6], 42)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.perempat1, T.perempat2], hit: 0.012, seed: 23 });
  const hit = (t >= T.perempat1 + 0.3 ? 1 : 0) + (t >= T.perempat2 + 0.3 ? 1 : 0);
  return (
    <ShotCanvas shot={shot} look={BOARD} frame={frame}>
      <BoardSet t={t} mode="bracket" hit={hit} flip={0} />
    </ShotCanvas>
  );
};
const BracketHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Stamp t={t} a={T.perempat1} b={T.perempat2} text="GUGUR PEREMPAT FINAL" sub="KEJUARAAN DUNIA 2018" color={CRIMSON} y={250} size={84} />
    <Stamp t={t} a={T.perempat2} b={T.aaron} text="GUGUR PEREMPAT FINAL" sub="OLIMPIADE TOKYO" color={CRIMSON} y={250} size={84} />
    <NameTag s={t} a={T.aaron} b={CUT.f2} name="AARON CHIA / SOH WOOI YIK" role="MALAYSIA" y={260} />
  </>
);

// ================================================================= F2 — ranking board flip
const RankScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.f2, [0.4, 1.05, 10.4], [0, 1.75, -0.6], 46), K(CUT.g1, [-0.2, 1.0, 9.4], [0, 1.75, -0.6], 46)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.direbut], hit: 0.016, seed: 29 });
  return (
    <ShotCanvas shot={shot} look={BOARD} frame={frame}>
      <BoardSet t={t} mode="rank" hit={0} flip={seg(t, T.direbut, T.direbut + 0.3)} />
    </ShotCanvas>
  );
};
const RankHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <DateStamp s={t} a={CUT.f2} b={CUT.g1} top="TAKHTA #1 DIREBUT" big="20 SEP 2022" y={236} size={110} />
    <Flash t={t} at={T.direbut} color="#ff8a3a" max={0.35} />
  </>
);

// ================================================================= G1 — lab: 0.3 s is inside a blink (100–400 ms)
const BlinkBar: React.FC<{ t: number; a: number; b: number; y: number }> = ({ t, a, b, y }) => {
  const v = win(t, a, b, 0.25, 0.3);
  if (v <= 0) return null;
  const W = 860, x = (ms: number) => (ms / 400) * W;
  const zone = seg(t, T.kedipan, T.kedipan + 0.6);
  const mark = seg(t, T.nol, T.nol + 0.4);
  return (
    <div style={{ position: "absolute", left: 110, width: W, top: y, opacity: v }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 44, letterSpacing: 6, color: IVORY, textAlign: "center", marginBottom: 110, textShadow: "0 2px 12px rgba(0,0,0,0.7)" }}>WAKTU · MILIDETIK</div>
      <div style={{ position: "relative", height: 64, background: "rgba(18,13,11,0.78)", border: `3px solid ${IVORY}` }}>
        <div style={{ position: "absolute", left: x(100), width: (x(400) - x(100)) * zone, top: 0, bottom: 0, background: `repeating-linear-gradient(135deg, rgba(216,67,47,0.85) 0 14px, rgba(216,67,47,0.35) 14px 28px)` }} />
        {mark > 0 && (
          <div style={{ position: "absolute", left: x(300) - 4, top: -54, width: 8, height: 64 + 54 + 10, background: AMBER, opacity: mark }}>
            <div style={{ position: "absolute", top: -62, left: -110, width: 228, textAlign: "center", fontFamily: F_STAMP, fontSize: 56, color: AMBER, whiteSpace: "nowrap" }}>0,3 DTK</div>
          </div>
        )}
      </div>
      <div style={{ position: "relative", height: 56, fontFamily: F_LABEL, fontWeight: 700, fontSize: 40, color: DIM }}>
        {[0, 100, 200, 300, 400].map((ms) => <span key={ms} style={{ position: "absolute", left: x(ms) - 40, width: 80, textAlign: "center", top: 8 }}>{ms}</span>)}
      </div>
      <div style={{ textAlign: "center", marginTop: 10, opacity: zone, fontFamily: F_LABEL, fontWeight: 800, fontSize: 46, letterSpacing: 3, color: IVORY, background: "rgba(216,67,47,0.9)", padding: "8px 0 6px" }}>KEDIPAN MATA 100–400 MS</div>
    </div>
  );
};
const LabScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.g1, [-0.4, 1.6, 6.6], [-1.0, 1.5, -1.2], 46), K(CUT.g2, [-0.8, 1.5, 5.6], [-1.2, 1.4, -1.2], 44)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.milidetik + 0.3], hit: 0.012, seed: 31 });
  return (
    <ShotCanvas shot={shot} look={LAB} frame={frame}>
      <LabSet t={t} />
    </ShotCanvas>
  );
};
const LabHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Chip t={t} a={CUT.g1 + 0.1} b={T.nol} text="MITOS REFLEKS" color={CRIMSON} y={260} />
    <BlinkBar t={t} a={T.nol - 0.1} b={CUT.g2} y={250} />
    <Stamp t={t} a={T.milidetik + 0.3} b={CUT.g2} text="TIDAK LEBIH CEPAT" color={CRIMSON} y={720} size={104} />
  </>
);

// ================================================================= G2 — net play (lunge at the tape)
const NetScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.g2, [4.8, 1.5, 3.4], [0.1, 1.2, 0.2], 44), K(CUT.h, [3.8, 1.3, 2.6], [0.1, 1.25, 0.2], 42)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.permainan, T.net], hit: 0.014, seed: 37 });
  const k = (Math.sin((t - CUT.g2) * 4.2) + 1) / 2;
  const r = rally(t, [0.25, 1.75, 0.35], [-0.3, 1.9, -1.6], 0.36, 0.25);
  return (
    <ShotCanvas shot={shot} look={ARENA_BRIGHT} frame={frame}>
      <Hall t={t} cheer={0.7} />
      <Court />
      <Figure id={1} outline={INK.hero} pos={[0.3, 0, 0.95]} rotY={Math.PI - 0.15} pose={mixPose(BAD.ready(), BAD.lunge(), k)} look={PLAYER} t={t} />
      <Players t={t} list={[
        { id: 3, ink: INK.foe, pose: BAD.ready(), pos: [-0.5, 0, -1.9], rotY: 0.1 },
        { id: 4, ink: INK.foe, pose: BAD.ready(), pos: [1.3, 0, -4.2], rotY: 0 },
      ]} />
      <Shuttle pos={r.pos} dir={r.dir} trail={r.trail} scale={2.6} />
    </ShotCanvas>
  );
};
const NetHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <Chip t={t} a={CUT.g2 + 0.1} b={T.permainan} text="BUKAN REFLEKS AJAIB" color={CRIMSON} y={280} />
    <Stamp t={t} a={T.permainan} b={CUT.h} text="CEPAT DI DEPAN NET" sub="SENJATA KEVIN" color={AMBER} y={270} size={120} />
  </>
);

// ================================================================= H — empty golden arena, racket on the tape, 215 weeks
const EndScene: React.FC<{ t: number; frame: number }> = ({ t, frame }) => {
  const keys = [K(CUT.h, [3.4, 1.8, 5.0], [-0.3, 1.2, 1.0], 46), K(T.dua215b, [4.2, 2.4, 7.0], [-0.4, 1.5, 0.8], 44), K(OUTRO_AT + 1, [4.8, 3.0, 9.0], [-0.4, 1.6, 0.8], 46)];
  const shot = handheld(camAt(keys, t), t, { hits: [T.dua215b], hit: 0.012, seed: 41 });
  const proud = seg(t, T.bertahan, T.bertahan + 0.5);
  return (
    <ShotCanvas shot={shot} look={ARENA_GOLD} frame={frame}>
      <Hall t={t} crowd={0} lights={0.5} shafts={0.16} />
      <Court />
      <Racket pos={[0.15, NET_H + 0.02, 0]} rot={[Math.PI / 2, 0, 0.35]} scale={2.4} glow={1.3} />
      <Figure id={1} outline={INK.hero} pos={[-1.0, 0, 1.8]} rotY={0.6} pose={idle(proud > 0.5 ? POSES.raiseFist() : BAD.down(), t, 1, 0.5)} look={{ scale: 1, build: 0.96 }} t={t} />
    </ShotCanvas>
  );
};
const EndHud: React.FC<{ t: number }> = ({ t }) => (
  <>
    <DateStamp s={t} a={CUT.h + 0.1} b={T.kalahBerkali} top="PENSIUN" big="16 MEI 2024" y={260} size={140} />
    <Chip t={t} a={T.kalahBerkali} b={T.dua215b} text="KALAH BERKALI-KALI" color={CRIMSON} y={300} />
    <BigValue t={t} a={T.dua215b} b={OUTRO_AT + 0.4} label="#1 DUNIA BERTAHAN" value="215 MINGGU" color={AMBER} y={270} size={170} />
    <Flash t={t} at={T.dua215b} max={0.45} />
  </>
);

// ================================================================= director
export const Film: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const t = frame / fps;
  const [h] = useState(() => delayRender("sf48 fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => { chronicleFontsReady().then(() => { setOk(true); continueRender(h); }); }, [h]);
  const sc = sceneAt(t);
  const cuts = [CUT.b1, CUT.b2, CUT.c, CUT.d1, CUT.d2, CUT.e, CUT.f1, CUT.f2, CUT.g1, CUT.g2, CUT.h];
  return (
    <AbsoluteFill style={{ background: "#05070f" }}>
      {ok && (
        <>
          {sc === "A" && <HookScene t={t} frame={frame} />}
          {sc === "B1" && <RallyScene t={t} frame={frame} />}
          {sc === "B2" && <FinalScene t={t} frame={frame} />}
          {sc === "C" && <GymScene t={t} frame={frame} />}
          {sc === "D1" && <MinionsScene t={t} frame={frame} />}
          {sc === "D2" && <TrophyScene t={t} frame={frame} />}
          {sc === "E" && <ShowroomScene t={t} frame={frame} />}
          {sc === "F1" && <BracketScene t={t} frame={frame} />}
          {sc === "F2" && <RankScene t={t} frame={frame} />}
          {sc === "G1" && <LabScene t={t} frame={frame} />}
          {sc === "G2" && <NetScene t={t} frame={frame} />}
          {sc === "H" && <EndScene t={t} frame={frame} />}
          <Frame width={width} height={height}>
            {sc === "A" && <HookHud t={t} />}
            {sc === "B1" && <RallyHud t={t} />}
            {sc === "B2" && <FinalHud t={t} />}
            {sc === "C" && <GymHud t={t} />}
            {sc === "D1" && <MinionsHud t={t} />}
            {sc === "D2" && <TrophyHud t={t} />}
            {sc === "E" && <ShowroomHud t={t} />}
            {sc === "F1" && <BracketHud t={t} />}
            {sc === "F2" && <RankHud t={t} />}
            {sc === "G1" && <LabHud t={t} />}
            {sc === "G2" && <NetHud t={t} />}
            {sc === "H" && <EndHud t={t} />}
            <Captions s={t} words={CAP} max={3} y={1300} end={VO_END + 0.3} />
            <InkCut t={t} cuts={cuts} />
          </Frame>
        </>
      )}
    </AbsoluteFill>
  );
};
