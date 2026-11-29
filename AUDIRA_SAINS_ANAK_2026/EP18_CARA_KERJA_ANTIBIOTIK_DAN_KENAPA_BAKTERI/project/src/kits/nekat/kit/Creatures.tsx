// NEKAT instanced creatures: any number (up to the species cap) in two poses, each with idle life — slow breathing, an
// occasional 6-frame blink, a tail sway (outward only, never into its own body) or a head peck. Pop-ins are scale-eased
// by the caller, never a one-frame appearance.
import React, { useLayoutEffect, useMemo, useRef } from "react";
import { Color, Euler, InstancedMesh, Matrix4, Quaternion, Vector3 } from "three";
import { creatureGeo, creatureMat } from "./creatureGeo.ts";
import { SPECIES } from "../species.ts";
import { clamp, hash } from "../math.ts";
import type { CreatureLook } from "../cast.ts";

import type { Inst } from "../crowd.ts";
export type { Inst };

const TINTS: [number, number, number][] = [
  [1, 1, 1], [1.03, 0.96, 0.9], [0.96, 0.93, 0.9], [1.02, 0.99, 0.95], [0.98, 0.9, 0.84], [1.04, 1.0, 0.97], [0.93, 0.88, 0.84],
];
export const blinkAt = (t: number, seed: number) => {
  const P = 2.6 + 2.6 * hash(seed * 3.1);
  const l = (((t + hash(seed * 7.7) * P) % P) + P) % P;
  return l < 0.2 ? Math.sin((l / 0.2) * Math.PI) : 0;
};
const peck = (t: number, seed: number) => {
  const P = 1.8 + 1.6 * hash(seed * 2.3);
  const l = (((t + hash(seed * 5.1) * P) % P) + P) % P;
  return l < 0.42 ? 0.5 - 0.5 * Math.cos((l / 0.42) * Math.PI * 2) : 0;
};

const M = new Matrix4(), M2 = new Matrix4(), Q = new Quaternion(), E = new Euler(0, 0, 0, "YXZ"), S = new Vector3(), T = new Vector3();
const C = new Color();

export const Creatures: React.FC<{ list: Inst[]; t: number; look: CreatureLook; max?: number; shadows?: boolean }> = ({ list, t, look, max, shadows = true }) => {
  const def = SPECIES[look.species];
  const cap = max ?? def.cap + 8;
  const geo = useMemo(() => [creatureGeo(look, 0), creatureGeo(look, 1)], [look]);
  const mats = useMemo(() => ({ body: creatureMat(look, "body"), eyes: creatureMat(look, "eyes"), part: creatureMat(look, "part") }), [look]);
  const refs = [
    [useRef<InstancedMesh>(null), useRef<InstancedMesh>(null), useRef<InstancedMesh>(null)],
    [useRef<InstancedMesh>(null), useRef<InstancedMesh>(null), useRef<InstancedMesh>(null)],
  ];

  useLayoutEffect(() => {
    for (const pose of [0, 1]) {
      const [rb, re, rp] = refs[pose].map((r) => r.current);
      const g = geo[pose], mv = def.poses[pose].move;
      let n = 0;
      for (const c of list) {
        if (c.pose !== pose) continue;
        const s = c.s ?? 1;
        if (s <= 0.001 || n >= cap) continue;
        const breathe = 1 + 0.018 * Math.sin(t * 2.4 + c.seed * 1.7);
        const sq = c.squash ?? 0;
        E.set(c.pitch ?? 0, c.yaw, c.roll ?? 0, "YXZ");
        Q.setFromEuler(E);
        S.set(s * (1 + 0.22 * sq), s * breathe * (1 - 0.3 * sq), s * (1 + 0.22 * sq));
        T.set(c.p[0], c.p[1], c.p[2]);
        M.compose(T, Q, S);
        rb?.setMatrixAt(n, M);
        if (re) {
          const open = clamp((c.eye ?? 1) * (1 - 0.9 * blinkAt(t, c.seed)), 0.06, 1.2);
          M2.compose(T.set(g.eyeAt[0], g.eyeAt[1], g.eyeAt[2]), Q.identity(), S.set(1, open, 1));
          re.setMatrixAt(n, M2.premultiply(M));
        }
        if (rp && mv) {
          const w = c.wag ?? 1;
          const a = mv.mode === "sway" ? mv.amp * (0.5 - 0.5 * Math.cos(t * mv.speed * w + c.seed * 2.3)) : mv.amp * peck(t * w, c.seed);
          E.set(mv.axis === "x" ? a : 0, mv.axis === "y" ? a : 0, 0, "YXZ");
          M2.compose(T.set(g.partAt[0], g.partAt[1], g.partAt[2]), Q.setFromEuler(E), S.set(1, 1, 1));
          rp.setMatrixAt(n, M2.premultiply(M));
        }
        const tint = TINTS[Math.floor(hash(c.seed * 5.3) * TINTS.length)];
        C.setRGB(tint[0], tint[1], tint[2]);
        rb?.setColorAt(n, C);
        rp?.setColorAt(n, C);
        re?.setColorAt(n, C.setRGB(1, 1, 1));
        n++;
      }
      for (const m of [rb, re, rp]) {
        if (!m) continue;
        m.count = n;
        m.instanceMatrix.needsUpdate = true;
        if (m.instanceColor) m.instanceColor.needsUpdate = true;
      }
    }
  });

  const mesh = (pose: number, i: number) => {
    const g = geo[pose];
    const part = [g.body, g.eyes, g.part][i];
    if (!part) return null;
    const mat = [mats.body, mats.eyes, mats.part][i];
    return <instancedMesh key={`${pose}${i}`} ref={refs[pose][i]} args={[part, mat, cap]} castShadow={shadows && i !== 1} receiveShadow frustumCulled={false} />;
  };
  return (
    <group>
      {[0, 1].flatMap((pose) => [0, 1, 2].map((i) => mesh(pose, i)))}
    </group>
  );
};
