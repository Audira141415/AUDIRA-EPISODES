// NEKAT effects: clay dust puffs (grow fast, shrink to nothing — never linger), sound rings from a megaphone (flat
// rings that travel and fade by shrinking, no glow), wind streaks from the fan, water drips falling off a wet hero.
import React, { useLayoutEffect, useRef } from "react";
import { InstancedMesh, Matrix4, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry, Vector3 } from "three";
import { clay } from "./clay.ts";
import { basis } from "./props.tsx";
import { clamp, norm, type V3 } from "../math.ts";
import type { Puff } from "../acts.ts";

const M = new Matrix4(), Q = new Quaternion(), S = new Vector3(), T = new Vector3();
const puffGeo = new SphereGeometry(1, 12, 8);
const puffMat = new MeshStandardMaterial({ color: "#fff7ea", roughness: 0.95 });
export const Puffs: React.FC<{ puffs: Puff[]; t: number; max?: number }> = ({ puffs, t, max = 2400 }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    let n = 0;
    for (const [k, pf] of puffs.entries()) {
      const L = 0.32, age = t - pf.t0;
      if (age < 0 || age > L) continue;
      const u = age / L;
      const R = (pf.r ?? 0.3) * (0.35 + 0.9 * (1 - Math.pow(1 - u, 2)));
      const sz = (pf.r ?? 0.3) * 0.3 * Math.sin(Math.PI * Math.pow(u, 0.6));
      for (let i = 0; i < 6 && n < max; i++) {
        const a = (i / 6) * Math.PI * 2 + k * 0.7;
        T.set(pf.p[0] + Math.cos(a) * R, pf.p[1] + 0.1 + u * 0.22 + (i % 2) * 0.05, pf.p[2] + Math.sin(a) * R);
        M.compose(T, Q.identity(), S.setScalar(Math.max(0.0001, sz * (0.8 + 0.2 * (i % 3)))));
        m.setMatrixAt(n++, M);
      }
    }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[puffGeo, puffMat, max]} frustumCulled={false} />;
};

const ringGeo = new TorusGeometry(1, 0.06, 8, 40);
/** Rings travelling along dir from p between t0 and t1 (local time t), one every 0.18 s. */
export const Rings: React.FC<{ p: V3; dir: V3; t: number; t0: number; t1: number; color: string }> = ({ p, dir, t, t0, t1, color }) => {
  const d = norm(dir);
  const q = basis(d, [1, 0, 0]);
  const out: React.ReactNode[] = [];
  for (let k = 0; t0 + k * 0.18 < t1; k++) {
    const age = t - (t0 + k * 0.18);
    if (age < 0 || age > 0.7) continue;
    const u = age / 0.7;
    const r = 0.14 + u * 0.55;
    const fade = Math.sin(Math.PI * Math.min(1, u * 1.15));
    out.push(
      <mesh key={k} geometry={ringGeo} material={clay(color, { bump: 0 })} position={[p[0] + d[0] * u * 1.6, p[1] + d[1] * u * 1.6, p[2] + d[2] * u * 1.6]} quaternion={q} scale={[r, r, r * Math.max(0.05, fade) * 0.6]} rotation={[Math.PI / 2, 0, 0]} />,
    );
  }
  return <group>{out}</group>;
};
const streakGeo = new SphereGeometry(1, 8, 6);
const streakMat = new MeshStandardMaterial({ color: "#ffffff", roughness: 0.6 });
/** Wind streaks: thin white capsules flying along dir from p (on 0…1). */
export const Wind: React.FC<{ p: V3; dir: V3; t: number; on: number }> = ({ p, dir, t, on }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    const d = norm(dir);
    Q.copy(basis(d));
    let n = 0;
    if (on > 0.01)
      for (let i = 0; i < 14; i++) {
        const u = (((t * 1.6 + i / 14) % 1) + 1) % 1;
        const ox = Math.sin(i * 12.9898) * 0.45, oy = Math.sin(i * 78.233) * 0.4;
        const len = 0.18 * on * Math.sin(Math.PI * u);
        T.set(p[0] + d[0] * u * 2.4 + ox * d[2], p[1] + oy, p[2] + d[2] * u * 2.4 - ox * d[0]);
        M.compose(T, Q, S.set(0.012 * on, Math.max(0.0001, len), 0.012 * on));
        m.setMatrixAt(n++, M);
      }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[streakGeo, streakMat, 14]} frustumCulled={false} />;
};
const dropGeo = new SphereGeometry(1, 10, 8);
const dropMat = new MeshStandardMaterial({ color: "#86cdf2", roughness: 0.35 });
/** Drips falling off the hero's head after a splash (from t0, for 1.4 s, thinning out). */
export const Drips: React.FC<{ p: V3; t: number; t0: number }> = ({ p, t, t0 }) => {
  const ref = useRef<InstancedMesh>(null);
  useLayoutEffect(() => {
    const m = ref.current;
    if (!m) return;
    let n = 0;
    const age = t - t0;
    if (age > 0 && age < 1.6)
      for (let i = 0; i < 10; i++) {
        const per = 0.55 + 0.2 * Math.abs(Math.sin(i * 3.1));
        const u = (((age + i * 0.13) % per) + per) % per / per;
        const a = i * 2.39996, r = 0.12 + 0.08 * Math.abs(Math.sin(i * 7.7));
        const fade = clamp((1.6 - age) / 0.5);
        T.set(p[0] + Math.cos(a) * r, p[1] - 0.05 - u * u * 1.1, p[2] + Math.sin(a) * r);
        const s = 0.018 * fade * Math.sin(Math.PI * Math.min(1, u * 1.2));
        M.compose(T, Q.identity(), S.set(Math.max(0.0001, s), Math.max(0.0001, s * 1.6), Math.max(0.0001, s)));
        m.setMatrixAt(n++, M);
      }
    m.count = n;
    m.instanceMatrix.needsUpdate = true;
  });
  return <instancedMesh ref={ref} args={[dropGeo, dropMat, 10]} frustumCulled={false} />;
};
