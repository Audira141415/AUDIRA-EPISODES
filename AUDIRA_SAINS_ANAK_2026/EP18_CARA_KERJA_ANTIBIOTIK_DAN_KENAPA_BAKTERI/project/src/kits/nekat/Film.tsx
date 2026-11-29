// NEKAT film renderer: reads a compiled Plan (compile.ts) and draws it — one toy canvas for the whole episode (one set),
// the camera of the current shot, the hero + partner, the crowd, tools and effects from acts.ts (pure data), and the
// challenge HUD (counter, level chip, captions with speaker chips, hook title, PART card). Every frame is a pure function
// of the plan and the frame number.
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, Html5Audio, staticFile, useCurrentFrame, useVideoConfig, type CalculateMetadataFunction } from "remotion";
import { PerspectiveCamera, Vector3 } from "three";
import { ToyCanvas, TOY_DAY, TOY_SORE, type Shot } from "./kit/Stage.tsx";
import { Person } from "./kit/Person.tsx";
import { Creatures } from "./kit/Creatures.tsx";
import { Drips, Puffs, Rings, Wind } from "./kit/fx.tsx";
import { BoxTrap, Bowl, Stick, Broom, Bucket, Drone, Fan, FireTruck, Flag, Hose, Net, Nozzle, Reel, Remote, Toa, Umbrella, Vacuum, WaterArc } from "./kit/props.tsx";
import { Chair, Dressing } from "./sets/parts.tsx";
import { Caption, Counter, LevelChip, PartCard, Title, Zzz, nekatFonts } from "./kit/Hud.tsx";
import { SET_PICTURES } from "./sets/scenes.tsx";
import { sceneAt, segIndexAt, type ToolDesc } from "./acts.ts";
import { endCardAt } from "./compile.ts";
import { qaNoOverlay, Solid } from "../../core/qa/scene-qa.tsx";
import type { Plan, PShot } from "./types.ts";
import type { V3 } from "./math.ts";

export type FilmProps = { plan: Plan; frames?: number[] };
export const nekatMetadata: CalculateMetadataFunction<FilmProps> = ({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.plan.duration * 60)) });
export const nekatMetadata30: CalculateMetadataFunction<FilmProps> = ({ props }) => ({ durationInFrames: Math.max(1, Math.round(props.plan.duration * 30)) });
export const nekatStillsMetadata: CalculateMetadataFunction<FilmProps> = ({ props }) => ({ durationInFrames: Math.max(1, props.frames?.length ?? 1) });

const c01 = (x: number) => (x < 0 ? 0 : x > 1 ? 1 : x);
const smoother = (x: number) => { const t = c01(x); return t * t * t * (t * (t * 6 - 15) + 10); };
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const mix3 = (a: V3, b: V3, t: number): V3 => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

const camAt = (S: PShot, t: number): Shot => {
  const hold = S.hold ?? 0;
  const k = smoother((t - S.t0 - hold) / Math.max(0.01, S.t1 - S.t0 - hold));
  return { pos: mix3(S.a.pos, S.b.pos, k), target: mix3(S.a.target, S.b.target, k), fov: mix(S.a.fov, S.b.fov, k), shadowAt: S.shadowAt, shadowBox: S.shadowBox };
};
/** Creatures this close to the shot's camera path are left out for the whole shot (no giant blur at the lens, no pop). */
const NEAR = 0.85;
const clearOfLens = (S: PShot, p: V3) => {
  const a = S.a.pos, b = S.b.pos, q: V3 = [p[0], p[1] + 0.3, p[2]];
  const ab: V3 = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], aq: V3 = [q[0] - a[0], q[1] - a[1], q[2] - a[2]];
  const L = ab[0] * ab[0] + ab[1] * ab[1] + ab[2] * ab[2];
  const k = L > 1e-6 ? Math.max(0, Math.min(1, (aq[0] * ab[0] + aq[1] * ab[1] + aq[2] * ab[2]) / L)) : 0;
  return Math.hypot(q[0] - a[0] - ab[0] * k, q[1] - a[1] - ab[1] * k, q[2] - a[2] - ab[2] * k) > NEAR;
};
const project = (shot: Shot, p: V3, w: number, h: number) => {
  const c = new PerspectiveCamera(shot.fov, w / h, 0.05, 400);
  c.position.set(...shot.pos);
  c.lookAt(...shot.target);
  c.updateMatrixWorld();
  const v = new Vector3(...p).project(c);
  return { x: (v.x * 0.5 + 0.5) * w, y: (1 - (v.y * 0.5 + 0.5)) * h };
};

const ToolView: React.FC<{ d: ToolDesc; t: number; tl: number }> = ({ d, t, tl }) => {
  switch (d.kind) {
    case "broom": return <Broom top={d.top} dir={d.dir} side={[1, 0, 0]} />;
    case "hose": return (<><Reel p={d.reel} /><Hose pts={d.pts} /><Nozzle p={d.nozzle} dir={d.dir} /></>);
    case "water": return <WaterArc from={d.from} vel={d.vel} t={t} on={d.on} n={d.n} r={d.r} seed={d.seed} />;
    case "vacuum": return <Vacuum can={d.can} yaw={d.yaw} handle={d.handle} dir={d.dir} swell={d.swell} lid={d.lid} />;
    case "truck": return <Solid id="truck" kind="set" touch={["*"]}><FireTruck p={d.p} yaw={d.yaw} spin={d.spin} aim={d.aim} cyaw={d.cyaw} ride={d.ride} /></Solid>;
    case "fan": return <Solid id="fan" kind="set" touch={["*"]}><Fan p={d.p} yaw={d.yaw} spin={d.spin} /></Solid>;
    case "wind": return <Wind p={d.p} dir={d.dir} t={t} on={d.on} />;
    case "net": return <Net grip={d.grip} dir={d.dir} bag={d.bag} />;
    case "bowl": return <Solid id="bowl" kind="prop" touch={["hero", "crowd"]}><Bowl p={d.p} /></Solid>;
    case "toa": return <Toa p={d.p} dir={d.dir} horn={d.horn} />;
    case "rings": return <Rings p={d.p} dir={d.dir} t={tl} t0={d.t0} t1={d.t1} color={d.color} />;
    case "umbrella": return <Umbrella grip={d.grip} dir={d.dir} open={d.open} />;
    case "drone": return <Solid id="drone" kind="prop" touch={["crowd"]}><Drone p={d.p} yaw={d.yaw} tilt={d.tilt} /></Solid>;
    case "remote": return <Remote p={d.p} yaw={d.yaw} />;
    case "box": return <BoxTrap p={d.p} yaw={d.yaw} tilt={d.tilt} />;
    case "bucket": return <Bucket p={d.p} tilt={d.tilt} />;
    case "drips": return <Drips p={d.p} t={t} t0={d.t0} />;
    case "chair": return <Solid id="chair" kind="set" touch={["*"]}><group position={d.p} rotation={[0, d.yaw, 0]} scale={d.s}><Chair p={[0, 0, 0]} yaw={0} color="#e0524a" /></group></Solid>;
    case "flag": return <Flag grip={d.grip} wave={d.wave} />;
    case "stick": return <Stick p={d.p} lean={d.lean} hand={d.hand} />;
  }
};

export const NekatFilm: React.FC<FilmProps> = ({ plan, frames }) => {
  const at = useCurrentFrame();
  const { fps, width, height } = useVideoConfig();
  const frame = frames?.length ? frames[Math.min(frames.length - 1, at)] : at;
  const T = frame / (frames?.length ? 30 : fps);
  const [h] = useState(() => delayRender("nekat fonts"));
  const [ok, setOk] = useState(false);
  useEffect(() => { nekatFonts().then(() => { setOk(true); continueRender(h); }); }, [h]);
  const Picture = SET_PICTURES[plan.set];
  const light = plan.light === "sore" ? TOY_SORE : TOY_DAY;
  if (!plan.shots.length) return <AbsoluteFill style={{ background: "#a9dcf3" }} />;
  let si = 0;
  for (let i = 0; i < plan.shots.length; i++) if (T >= plan.shots[i].t0) si = i;
  const S = plan.shots[si];
  const shot = camAt(S, T);
  const seg = plan.segs[segIndexAt(plan, T)];
  const sc = sceneAt(plan, T);
  const crowd = sc.crowd.filter((q) => (S.hide === undefined || q.p[2] < S.hide - 0.05) && clearOfLens(S, q.p));
  const wide = width > height, LW = wide ? 1920 : 1080, LH = wide ? 1080 : 1920;
  const zzz = sc.zzz ? project(shot, sc.zzz.at, LW, LH) : null;
  const end = plan.segs[plan.segs.length - 1];
  const hold = sc.tools.some((d) => d.kind === "truck") ? ["truck", "tool", "chair"] : ["tool", "chair"];
  const contact = seg.kind === "peak" || seg.kind === "ending" ? ["hero", "chair", "truck"] : [];
  const hook = plan.segs[0];
  return (
    <AbsoluteFill style={{ background: light.sky }}>
      {ok ? (
        <>
          <ToyCanvas shot={shot} light={light}>
            <Picture hideZ={S.hide} />
            {plan.dressing?.filter((d) => S.hide === undefined || d.at[1] < S.hide).map((d) => <Dressing key={d.name} d={d} />)}
            {sc.hero ? (
              <Solid id="hero" kind="body" touch={[...hold, ...(seg.kind === "ending" ? ["crowd"] : [])]}>
                <Person look={plan.hero.look} pose={sc.hero.pose} face={sc.hero.face} blink={sc.hero.blink} pos={sc.hero.pos} rot={sc.hero.rot ?? [0, sc.hero.yaw, 0]} seated={sc.hero.seated} />
              </Solid>
            ) : null}
            {sc.partner && plan.partner ? (
              <Solid id="partner" kind="body">
                <Person look={plan.partner.look} pose={sc.partner.pose} face={sc.partner.face} blink={sc.partner.blink} pos={sc.partner.pos} rot={[0, sc.partner.yaw, 0]} />
              </Solid>
            ) : null}
            <Solid id="crowd" kind="set" touch={contact}>
              <Creatures list={crowd} t={T} look={plan.pest.look} />
            </Solid>
            {sc.giant ? <Creatures list={[{ p: sc.giant.p, yaw: sc.giant.yaw, pose: 1, s: sc.giant.scale, seed: 5, eye: 1.1 }]} t={T} look={plan.pest.look} max={2} /> : null}
            <Puffs puffs={sc.puffs} t={T} />
            {sc.tools.map((d, i) => <React.Fragment key={`${d.kind}${i}`}><ToolView d={d} t={T} tl={T - seg.t0} /></React.Fragment>)}
          </ToyCanvas>
          {qaNoOverlay() ? null : (
            <div style={{ position: "absolute", left: 0, top: 0, width: LW, height: LH, transform: `scale(${width / LW})`, transformOrigin: "0 0" }}>
              {zzz && sc.zzz ? <Zzz t={T} x={zzz.x} y={zzz.y} show={sc.zzz.show} /> : null}
              <Counter t={T} keys={plan.counter.keys} label={plan.counter.label} show={[0.35, 9999]} look={plan.pest.look} wide={wide} />
              {plan.segs.filter((s) => s.level).map((s) => (
                <LevelChip key={s.i} t={T} t0={s.t0 + 0.04} t1={s.t1} level={s.level!.n} tool={s.level!.label} wide={wide} />
              ))}
              <Title t={T} lines={plan.title} t0={0.08} t1={Math.min(hook.t1 - 0.05, 2.25)} y={wide ? 300 : 420} width={wide ? 1500 : 1020} />
              {seg.lines.map((ln, i) => (
                <Caption key={`${seg.i}-${i}`} t={T} line={{ text: ln.text, at: ln.t0, end: ln.t1, speaker: ln.who }} y={ln.y ?? (wide ? 850 : seg.kind === "peak" ? 1440 : 1250)} size={wide ? 80 : 100} width={wide ? 1500 : 980} />
              ))}
              {end.ending ? <PartCard t={T} t0={end.t0 + endCardAt(end)} part={end.ending.part} next={end.ending.next} y={end.ending.kind === "nap" || end.ending.kind === "adopt" ? (wide ? 300 : 430) : wide ? 640 : 1180} /> : null}
            </div>
          )}
        </>
      ) : null}
      {plan.audio && !frames ? <Html5Audio src={staticFile(plan.audio)} /> : null}
    </AbsoluteFill>
  );
};
