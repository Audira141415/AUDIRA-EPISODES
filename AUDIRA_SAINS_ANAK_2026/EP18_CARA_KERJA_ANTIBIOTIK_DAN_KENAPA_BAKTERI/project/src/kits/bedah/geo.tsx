// Geometry helpers. All UVs are in metres (1 UV unit = 1 m) so one material repeat value means the same real size
// on every piece; offsets decorrelate neighbouring pieces.

import React, { useEffect, useMemo } from "react";
import { BoxGeometry, BufferAttribute, BufferGeometry, CylinderGeometry, Float32BufferAttribute, Matrix4, PlaneGeometry, Quaternion, Vector3, type Material } from "three";
import type { V3 } from "./cam.ts";

/** Box with metre UVs. Faces: ±x use (d, h), ±y use (w, d), ±z use (w, h). `along` = axis the texture's u runs on for long members. */
export const boxUV = (w: number, h: number, d: number, ou = 0, ov = 0) => {
  const g = new BoxGeometry(w, h, d);
  const uv = g.getAttribute("uv") as BufferAttribute;
  const dims: [number, number][] = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  for (let f = 0; f < 6; f++)
    for (let i = 0; i < 4; i++) {
      const k = f * 4 + i;
      uv.setXY(k, uv.getX(k) * dims[f][0] + ou + f * 0.37, uv.getY(k) * dims[f][1] + ov + f * 0.21);
    }
  return g;
};

/** Plane in XY with metre UVs. */
export const planeUV = (w: number, h: number, ou = 0, ov = 0, sx = 1, sy = 1) => {
  const g = new PlaneGeometry(w, h, sx, sy);
  const uv = g.getAttribute("uv") as BufferAttribute;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * w + ou, uv.getY(i) * h + ov);
  return g;
};

const X = new Vector3(1, 0, 0), Y = new Vector3(0, 1, 0);
/** Matrix placing a unit-length +X member from a to b (returns length too). `roll` spins it about its own axis. */
export const spanMatrix = (a: V3, b: V3, roll = 0) => {
  const A = new Vector3(...a), B = new Vector3(...b);
  const dir = B.clone().sub(A);
  const len = dir.length();
  dir.normalize();
  const q = new Quaternion().setFromUnitVectors(X, dir);
  // keep the member's local Y as close to world up as possible (no random twist), then apply the roll
  const up = Y.clone().applyQuaternion(q);
  const want = Y.clone().sub(dir.clone().multiplyScalar(Y.dot(dir)));
  if (want.lengthSq() > 1e-6) {
    want.normalize();
    const ang = Math.atan2(up.clone().cross(want).dot(dir), up.dot(want));
    q.premultiply(new Quaternion().setFromAxisAngle(dir, ang));
  }
  if (roll) q.premultiply(new Quaternion().setFromAxisAngle(dir, roll));
  const m = new Matrix4().compose(A.clone().add(B).multiplyScalar(0.5), q, new Vector3(1, 1, 1));
  return { m, len };
};

/** Rectangular member (timber, batten) from a to b: section w (horizontal) × h (vertical). Texture u runs along it. */
export const Beam: React.FC<{ a: V3; b: V3; w: number; h: number; material: Material; roll?: number; seed?: number; shadow?: boolean }> = ({ a, b, w, h, material, roll = 0, seed = 0, shadow = true }) => {
  const { m, len } = useMemo(() => spanMatrix(a, b, roll), [a[0], a[1], a[2], b[0], b[1], b[2], roll]); // eslint-disable-line react-hooks/exhaustive-deps
  const g = useMemo(() => boxUV(len, h, w, seed * 1.7, seed * 0.9), [len, h, w, seed]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={material} matrix={m} matrixAutoUpdate={false} castShadow={shadow} receiveShadow />;
};

/** Bamboo culm geometry along +X, length L: slightly swollen node rings every ~`node` metres. u around, v along (metres). */
export const culmGeometry = (L: number, r: number, node = 0.38, seed = 0) => {
  const rings: number[] = [];
  const n = Math.max(1, Math.round(L / node));
  for (let i = 0; i <= n; i++) {
    const x = (i / n) * L;
    if (i > 0) rings.push(x - 0.012);
    rings.push(x);
    if (i < n) rings.push(x + 0.012);
  }
  const seg = 10;
  const pos: number[] = [], nor: number[] = [], uv: number[] = [], idx: number[] = [];
  rings.forEach((x, ri) => {
    const isNode = ri % 3 === 1 || rings.length < 3;
    const rr = r * (isNode ? 1.09 : 1) * (1 - 0.1 * (x / L));
    for (let s = 0; s <= seg; s++) {
      const a = (s / seg) * Math.PI * 2;
      pos.push(x - L / 2, Math.cos(a) * rr, Math.sin(a) * rr);
      nor.push(0, Math.cos(a), Math.sin(a));
      uv.push(s / seg, x / (node * 4) + seed * 0.31);
    }
  });
  for (let ri = 0; ri < rings.length - 1; ri++)
    for (let s = 0; s < seg; s++) {
      const a = ri * (seg + 1) + s, b = a + seg + 1;
      idx.push(a, a + 1, b, a + 1, b + 1, b);
    }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(pos, 3));
  g.setAttribute("normal", new Float32BufferAttribute(nor, 3));
  g.setAttribute("uv", new Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  return g;
};

/** Bamboo pole from a to b. */
export const Culm: React.FC<{ a: V3; b: V3; r?: number; material: Material; seed?: number }> = ({ a, b, r = 0.035, material, seed = 0 }) => {
  const { m, len } = useMemo(() => spanMatrix(a, b), [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const g = useMemo(() => culmGeometry(len, r, 0.38, seed), [len, r, seed]);
  useEffect(() => () => g.dispose(), [g]);
  return <mesh geometry={g} material={material} matrix={m} matrixAutoUpdate={false} castShadow receiveShadow />;
};

/** Round post / pole from a to b (smooth cylinder, metre UVs). */
export const Rod: React.FC<{ a: V3; b: V3; r: number; material: Material; shadow?: boolean }> = ({ a, b, r, material, shadow = true }) => {
  const { m, len } = useMemo(() => spanMatrix(a, b), [a[0], a[1], a[2], b[0], b[1], b[2]]); // eslint-disable-line react-hooks/exhaustive-deps
  const g = useMemo(() => {
    const c = new CylinderGeometry(r, r, len, 12, 1);
    c.rotateZ(Math.PI / 2);
    return c;
  }, [len, r]);
  return <mesh geometry={g} material={material} matrix={m} matrixAutoUpdate={false} castShadow={shadow} receiveShadow />;
};
