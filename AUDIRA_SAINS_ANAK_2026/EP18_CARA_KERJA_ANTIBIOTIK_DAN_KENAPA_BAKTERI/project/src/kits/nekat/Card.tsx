// NEKAT character cards (kartu tokoh) and look-development views. One frame = one strip (1080 × h); make.mjs --menu /
// --cast renders the strips and stacks them into JPG cards:
//   header     big title + how-to lines
//   people     full bodies ("body") or heads ("head") in a row, a code + name under each
//   creatures  animals in a row, code + name
//   swatches   colour chips + text lines
import React, { useEffect, useState } from "react";
import { AbsoluteFill, continueRender, delayRender, useCurrentFrame, useVideoConfig } from "remotion";
import { ToyCanvas, type Shot } from "./kit/Stage.tsx";
import { Person, EXPR, defaultPose, type Expr } from "./kit/Person.tsx";
import { Creatures } from "./kit/Creatures.tsx";
import { clay } from "./kit/clay.ts";
import { F_DISPLAY, F_TEXT, nekatFonts } from "./kit/Hud.tsx";
import type { CreatureLook, PersonLook } from "./cast.ts";

export type CardItem = { look: PersonLook; code?: string; name: string; rotY?: number; expr?: Expr };
export type CreatureItem = { look: CreatureLook; code?: string; name: string; pose?: number };
export type CardStrip =
  | { kind: "header"; title: string; lines: string[] }
  | { kind: "people"; title?: string; frame: "body" | "head"; items: CardItem[] }
  | { kind: "creatures"; title?: string; items: CreatureItem[] }
  | { kind: "swatches"; title: string; colors: { code: string; name: string; hex: string }[]; lines: string[] };
export type CardProps = { strips: CardStrip[]; h: number };

const INKC = "#2b2533", PAPER = "#fff8ec", ACC = "#ff9a2e";
const band = (title: string) => (
  <div style={{ position: "absolute", left: 0, right: 0, top: 0, height: 64, background: INKC, color: PAPER, display: "flex", alignItems: "center", paddingLeft: 32, fontFamily: F_DISPLAY, fontSize: 34, letterSpacing: 1 }}>{title}</div>
);
const Floor: React.FC = () => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} material={clay("#efdcc2")} receiveShadow>
    <planeGeometry args={[80, 80]} />
  </mesh>
);
/** Camera that fits a row of n items (spacing d) and a content height y0…y1 between the title band and the labels. */
const rowShot = (W: number, H: number, n: number, d: number, y0: number, y1: number, tb: number, lb: number): { shot: Shot; vis: number; xs: number[] } => {
  const A = W / H, f01 = (H - tb - lb) / H, V = 22;
  const vis = Math.max((y1 - y0) / f01, (n * d) / (A * 0.97));
  const dist = vis / (2 * Math.tan(((V / 2) * Math.PI) / 180));
  const offPx = tb + (H - tb - lb) / 2 - H / 2;
  const camY = (y0 + y1) / 2 + (offPx / H) * vis;
  const xs = Array.from({ length: n }, (_, i) => (i - (n - 1) / 2) * d);
  return { shot: { pos: [0, camY, dist], target: [0, camY, 0], fov: V, shadowAt: [0, 0, 0], shadowBox: Math.max(6, n * d) }, vis, xs };
};
const Labels: React.FC<{ items: { code?: string; name: string }[]; xs: number[]; vis: number; W: number; H: number; lb: number }> = ({ items, xs, vis, W, H, lb }) => (
  <>
    <div style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: lb, background: PAPER }} />
    {items.map((it, i) => (
      <div key={i} style={{ position: "absolute", bottom: 8, left: W / 2 + (xs[i] / (vis * (W / H))) * W - 95, width: 190, textAlign: "center", fontFamily: F_TEXT, fontWeight: 700, color: INKC, lineHeight: 1.05 }}>
        {it.code ? <div style={{ fontFamily: F_DISPLAY, fontSize: 32, color: ACC }}>{it.code}</div> : null}
        <div style={{ fontSize: it.code ? 20 : 26 }}>{it.name}</div>
      </div>
    ))}
  </>
);

const PeopleStrip: React.FC<{ s: Extract<CardStrip, { kind: "people" }> }> = ({ s }) => {
  const { width: W, height: H } = useVideoConfig();
  const head = s.frame === "head";
  const tb = s.title ? 64 : 0, lb = 84;
  const smax = Math.max(...s.items.map((i) => (i.look.build?.s ?? 1) * (1 + ((i.look.build?.head ?? 1) - 1) * 0.3)));
  const { shot, vis, xs } = rowShot(W, H, s.items.length, head ? 0.62 : 1.0, head ? 0.98 * smax : 0, (head ? 1.62 : 1.66) * smax, tb, lb);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <ToyCanvas shot={shot}>
        <Floor />
        {s.items.map((it, i) => (
          <Person key={i} look={it.look} pose={defaultPose()} face={EXPR[it.expr ?? "grin"]} pos={[xs[i], 0, 0]} rot={[0, it.rotY ?? (head ? 0.32 : 0.18), 0]} />
        ))}
      </ToyCanvas>
      {s.title ? band(s.title) : null}
      <Labels items={s.items} xs={xs} vis={vis} W={W} H={H} lb={lb} />
    </AbsoluteFill>
  );
};
const CreatureStrip: React.FC<{ s: Extract<CardStrip, { kind: "creatures" }>; f: number }> = ({ s, f }) => {
  const { width: W, height: H } = useVideoConfig();
  const tb = s.title ? 64 : 0, lb = 84;
  const { shot, vis, xs } = rowShot(W, H, s.items.length, 0.95, 0, 0.95, tb, lb);
  return (
    <AbsoluteFill style={{ background: PAPER }}>
      <ToyCanvas shot={shot}>
        <Floor />
        {s.items.map((it, i) => (
          <Creatures key={i} look={it.look} t={f * 0.37 + i} list={[{ p: [xs[i], 0, 0], yaw: 0.45, pose: it.pose ?? 1, seed: 7 + i, eye: 1 }]} max={2} />
        ))}
      </ToyCanvas>
      {s.title ? band(s.title) : null}
      <Labels items={s.items} xs={xs} vis={vis} W={W} H={H} lb={lb} />
    </AbsoluteFill>
  );
};

export const NekatCard: React.FC<CardProps> = ({ strips }) => {
  const f = useCurrentFrame();
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { nekatFonts().then(() => continueRender(h)); }, [h]);
  const s = strips[f];
  if (!s) return <AbsoluteFill style={{ background: PAPER }} />;
  if (s.kind === "people") return <PeopleStrip s={s} />;
  if (s.kind === "creatures") return <CreatureStrip s={s} f={f} />;
  if (s.kind === "header") return (
    <AbsoluteFill style={{ background: PAPER, padding: "40px 40px", color: INKC }}>
      <div style={{ fontFamily: F_DISPLAY, fontSize: 76, letterSpacing: 1 }}>{s.title}</div>
      <div style={{ width: 120, height: 10, background: ACC, margin: "14px 0 20px", borderRadius: 5 }} />
      {s.lines.map((l, i) => <div key={i} style={{ fontFamily: F_TEXT, fontWeight: 700, fontSize: 30, lineHeight: 1.3, marginBottom: 6, color: i === s.lines.length - 1 ? "#d5711a" : INKC }}>{l}</div>)}
    </AbsoluteFill>
  );
  return (
    <AbsoluteFill style={{ background: PAPER, color: INKC }}>
      {band(s.title)}
      <div style={{ position: "absolute", top: 84, left: 32, right: 32, display: "grid", gridTemplateColumns: "repeat(8, 1fr)", gap: 10 }}>
        {s.colors.map((c) => (
          <div key={c.code} style={{ textAlign: "center" }}>
            <div style={{ height: 52, background: c.hex, border: `4px solid ${INKC}`, borderRadius: 12 }} />
            <div style={{ fontFamily: F_DISPLAY, fontSize: 24, color: "#d5711a", marginTop: 4 }}>{c.code}</div>
            <div style={{ fontFamily: F_TEXT, fontWeight: 700, fontSize: 16 }}>{c.name}</div>
          </div>
        ))}
      </div>
      <div style={{ position: "absolute", left: 32, right: 32, bottom: 20 }}>
        {s.lines.map((l, i) => <div key={i} style={{ fontFamily: F_TEXT, fontWeight: 700, fontSize: 22, lineHeight: 1.32, marginTop: 6 }}>{l}</div>)}
      </div>
    </AbsoluteFill>
  );
};
export const cardMetadata = ({ props }: { props: CardProps }) => ({ durationInFrames: Math.max(1, props.strips.length), height: props.h || 400 });

// ------------------------------------------------------------------ SetLook: one set from several cameras (look development)
//   frame 0 the authored wide view, 1 the hero's spot from the front, 2 from the left, 3 from the right, 4 high crane,
//   5 the set full of creatures (600 kucing) from the wide view. Props: { "set": "kebun", "creature": "ayam-putih" }.
import { SETS } from "./sets/index.ts";
import { SET_PICTURES } from "./sets/scenes.tsx";
import { homes } from "./population.ts";
import { resolveCreature } from "./cast.ts";
export const SetLook: React.FC<{ set: string; creature?: string; n?: number }> = ({ set, creature = "kucing-oren", n = 600 }) => {
  const f = useCurrentFrame();
  const [h] = useState(() => delayRender("fonts"));
  useEffect(() => { nekatFonts().then(() => continueRender(h)); }, [h]);
  const S = SETS[set];
  const Pic = SET_PICTURES[set];
  const P = S.hero;
  const views: Shot[] = [
    { ...S.wide, shadowAt: [P[0], 0, P[2]], shadowBox: 14 },
    { pos: [P[0] + 0.4, 2.3, P[2] + 5.6], target: [P[0], 1.0, P[2] + 0.6], fov: 50, shadowAt: [P[0], 0, P[2]], shadowBox: 8 },
    { pos: [P[0] - 5.5, 2.2, P[2] + 3.2], target: [P[0], 1.0, P[2] + 0.4], fov: 50, shadowAt: [P[0], 0, P[2]], shadowBox: 9 },
    { pos: [P[0] + 5.5, 2.2, P[2] + 3.2], target: [P[0], 1.0, P[2] + 0.4], fov: 50, shadowAt: [P[0], 0, P[2]], shadowBox: 9 },
    { ...S.top, shadowAt: [P[0], 0, P[2]], shadowBox: 16 },
    { ...S.wide, shadowAt: [P[0], 0, P[2]], shadowBox: 16 },
  ];
  const look = resolveCreature(creature);
  const crowd = f === 5 ? homes(S, look.species, true).slice(0, n) : [];
  return (
    <AbsoluteFill style={{ background: "#a9dcf3" }}>
      <ToyCanvas shot={views[Math.min(f, views.length - 1)]}>
        <Pic hideZ={f === 1 ? 3.7 : undefined} />
        {f === 5 ? <Creatures list={crowd} t={1} look={look} /> : null}
        <Person look={{ skin: "#c98d63", hair: { style: "short", color: "#2a2522" }, top: { kind: "singlet", color: "#f6f3ea" }, bottom: { kind: "sarung", color: "#3f6f8f" } }} pose={defaultPose()} face={EXPR.neutral} pos={P} />
      </ToyCanvas>
    </AbsoluteFill>
  );
};
