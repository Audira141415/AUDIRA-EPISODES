// NEKAT person — chunky toy proportions (big head, round belly, short limbs, mitten hands), matte clay. Built entirely
// from a PersonLook (cast.ts): skin, build, hair, face extras, top, bottom, hat, feet — so the buyer can recast the duo.
// Posed from targets: torso lean/twist, head nod/turn, hand + foot targets (two-bone IK) so hands land exactly on the
// tool they hold. The face is sculpted 3D (bead eyes, clay brows, mouth) and blends between 9 expressions.
// Local frame: faces +z, up +y, his LEFT side is +x. Root = ground point between the feet. All pose numbers are in
// "unit adult" space; build.s scales the whole figure (a bocil is 0.72).
import React, { useMemo } from "react";
import {
  Color, CylinderGeometry, Euler, LatheGeometry, MeshStandardMaterial, Quaternion, SphereGeometry, TorusGeometry,
  TubeGeometry, Vector2, Vector3, QuadraticBezierCurve3, ConeGeometry,
} from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { clay, plaid } from "./clay.ts";
import { clamp, ik2, mix, type V3 } from "../math.ts";
import { BD, headLift, type Face, type Pose } from "../rig.ts";
export { BD, EXPR, EXPRS, defaultPose, type Expr, type Face, type Pose } from "../rig.ts";
import type { PersonLook } from "../cast.ts";

// ------------------------------------------------------------------ geometry caches
const G = {
  sphere: new SphereGeometry(1, 32, 20),
  sphereLo: new SphereGeometry(1, 16, 12),
  torso: new SphereGeometry(1, 48, 32),
  cyl: new CylinderGeometry(1, 1, 1, 18, 1),
  hairShort: new SphereGeometry(BD.headR * 1.04, 40, 20, 0, Math.PI * 2, 0, 1.12),
  hairRing: new SphereGeometry(BD.headR * 1.035, 40, 10, Math.PI - 0.35, Math.PI + 0.7, 1.0, 0.62),
  hairCap: new SphereGeometry(BD.headR * 1.04, 40, 20, 0, Math.PI * 2, 0, 1.25),
  kerCap: new SphereGeometry(BD.headR * 1.09, 40, 16, 0, Math.PI * 2, 0, 0.98),
  kerBand: new SphereGeometry(BD.headR * 1.09, 40, 16, Math.PI / 2 + 0.92, Math.PI * 2 - 1.84, 0.95, 1.35),
  topi: new SphereGeometry(BD.headR * 1.06, 40, 16, 0, Math.PI * 2, 0, 1.2),
  caping: new ConeGeometry(0.4, 0.2, 40, 1, true),
  waistRoll: new TorusGeometry(0.232, 0.03, 10, 40),
  ring: new TorusGeometry(0.042, 0.007, 8, 24),
  spike: new ConeGeometry(0.05, 0.11, 10),
};
const rbox = new Map<string, RoundedBoxGeometry>();
export const rb = (w: number, h: number, d: number, r: number) => {
  const k = `${w}|${h}|${d}|${r}`;
  let g = rbox.get(k);
  if (!g) {
    g = new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 1e-3, h / 2 - 1e-3, d / 2 - 1e-3));
    rbox.set(k, g);
  }
  return g;
};
const latheCache = new Map<string, LatheGeometry>();
const lathe = (key: string, pts: [number, number][]) => {
  let g = latheCache.get(key);
  if (!g) {
    g = new LatheGeometry(pts.map(([r, y]) => new Vector2(r, y)), 40);
    latheCache.set(key, g);
  }
  return g;
};
/** Sarung / skirt / shorts tube from hem height `bottom` to the waist. */
const skirtGeo = (bottom: number, flare = 0) =>
  lathe(`sk|${bottom}|${flare}`, [
    [0.205 + flare, bottom], [0.243 + flare, bottom + 0.004], [0.248 + flare * 0.7, bottom + 0.12], [0.262, 0.36], [0.262, 0.47], [0.245, 0.6], [0.228, 0.665],
  ]);
/** Seated hips of a sarung / skirt: from the seat line up to the waist, never dipping below the seat (the standing
 *  profile's knee-level point would fold down through a seat). */
const seatedHipGeo = () =>
  lathe("seatedhip", [[0.2, 0.43], [0.24, 0.436], [0.26, 0.47], [0.262, 0.52], [0.252, 0.58], [0.24, 0.62], [0.228, 0.665]]);
const capeGeo = (b: number) => lathe(`cape|${b}`, [[0.29 * b, 0.2], [0.305 * b, 0.25], [0.275 * b, 0.33], [0.17 * b, 0.4], [0.1, 0.44]]);
/** Hip piece of trousers / shorts (the legs are tubes). */
const hipGeo = () => lathe("hip", [[0.19, 0.5], [0.215, 0.515], [0.238, 0.58], [0.24, 0.62], [0.228, 0.665]]);
const smileGeo = new Map<string, TubeGeometry>();
const smileLine = (smile: number, w: number) => {
  const s = Math.round(clamp(smile, -1, 1) * 6) / 6, ww = Math.round(w * 10) / 10;
  const k = `${s}|${ww}`;
  let g = smileGeo.get(k);
  if (!g) {
    const hw = 0.045 * ww;
    const c = new QuadraticBezierCurve3(new Vector3(-hw, 0.012 * s, 0), new Vector3(0, -0.05 * s, 0), new Vector3(hw, 0.012 * s, 0));
    g = new TubeGeometry(c, 16, 0.0085, 6, false);
    smileGeo.set(k, g);
  }
  return g;
};

// ------------------------------------------------------------------ torso material: top painted in the shader
const bodyMats = new Map<string, MeshStandardMaterial>();
const KIND_ID: Record<string, number> = { singlet: 0, kaos: 1, kemeja: 2, daster: 3 };
const torsoMat = (skin: string, shirt: string, shirt2: string, kind: string, stripes: boolean) => {
  const k = `${skin}|${shirt}|${shirt2}|${kind}|${stripes}`;
  let m = bodyMats.get(k);
  if (m) return m;
  m = clay("#ffffff").clone();
  const u = { uSkin: { value: new Color(skin) }, uShirt: { value: new Color(shirt) }, uShirt2: { value: new Color(shirt2) }, uKind: { value: KIND_ID[kind] ?? 1 }, uStripes: { value: stripes ? 1 : 0 } };
  m.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, u);
    sh.vertexShader = sh.vertexShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvObj = position;");
    sh.fragmentShader = sh.fragmentShader
      .replace("#include <common>", "#include <common>\nvarying vec3 vObj; uniform vec3 uSkin; uniform vec3 uShirt; uniform vec3 uShirt2; uniform float uKind; uniform float uStripes;")
      .replace(
        "#include <color_fragment>",
        `#include <color_fragment>
        {
          vec3 p = normalize(vObj);
          float ax = abs(p.x);
          float skinA = 0.0;
          if (uKind < 0.5) {
            float scoop = p.z > 0.0 ? 0.42 + 1.5 * ax * ax : 0.66 + 1.0 * ax * ax;
            float neck = (ax < 0.36 && p.y > scoop) ? 1.0 : 0.0;
            float arm = length(vec3(ax - 0.93, p.y - 0.5, p.z * 0.9)) < 0.5 ? 1.0 : 0.0;
            skinA = max(neck, arm);
          } else if (uKind < 2.5) {
            skinA = (ax < 0.34 && p.y > 0.8 + 0.6 * ax * ax && p.z > -0.2) ? 1.0 : 0.0;
          } else {
            skinA = (ax < 0.3 && p.y > 0.84 + 0.6 * ax * ax && p.z > -0.2) ? 1.0 : 0.0;
          }
          vec3 shirt = uShirt;
          if (uStripes > 0.5) {
            float s = sin(p.y * 22.0);
            float aa = fwidth(s) * 1.2;
            shirt = mix(uShirt, uShirt2, smoothstep(0.35 - aa, 0.35 + aa, s));
          }
          if (uKind > 1.5 && uKind < 2.5) {
            float placket = (ax < 0.035 && p.z > 0.0 && p.y < 0.8) ? 1.0 : 0.0;
            shirt = mix(shirt, uShirt2, placket);
          }
          diffuseColor.rgb = mix(shirt, uSkin, skinA);
        }`,
      );
  };
  m.customProgramCacheKey = () => "nekat-torso2";
  bodyMats.set(k, m);
  return m;
};

// ------------------------------------------------------------------ helpers
const UP = new Vector3(0, 1, 0);
const tmpQ = new Quaternion();
const Bone: React.FC<{ a: V3; b: V3; r: number; mat: MeshStandardMaterial; caps?: boolean }> = ({ a, b, r, mat, caps = true }) => {
  const va = new Vector3(...a), vb = new Vector3(...b);
  const d = vb.clone().sub(va);
  const L = Math.max(1e-4, d.length());
  const q = tmpQ.clone().setFromUnitVectors(UP, d.normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <>
      <mesh geometry={G.cyl} material={mat} position={mid} quaternion={q} scale={[r, L, r]} castShadow receiveShadow />
      {caps ? (
        <>
          <mesh geometry={G.sphereLo} material={mat} position={va} scale={r} castShadow receiveShadow />
          <mesh geometry={G.sphereLo} material={mat} position={vb} scale={r} castShadow receiveShadow />
        </>
      ) : null}
    </>
  );
};
const OnHead: React.FC<{ lon: number; lat: number; r: number; spin?: number; children: React.ReactNode }> = ({ lon, lat, r, spin = 0, children }) => (
  <group rotation={new Euler(-lat, lon, 0, "YXZ")}>
    <group position={[0, 0, r]} rotation={[0, 0, spin]}>
      {children}
    </group>
  </group>
);

export type PersonProps = {
  look: PersonLook;
  pose: Pose;
  face: Face;
  blink?: number;
  pos?: V3;
  rot?: V3;
  /** "hidden": everything below the waist hidden (inside a vehicle); "chair": thighs forward, shins down */
  seated?: "hidden" | "chair" | false;
  children?: React.ReactNode;
};

export const Person: React.FC<PersonProps> = ({ look, pose, face, blink = 0, pos = [0, 0, 0], rot = [0, 0, 0], seated = false, children }) => {
  const R = BD.headR;
  const hs = look.build?.head ?? 1;
  const scale = look.build?.s ?? 1;
  const belly = look.build?.belly ?? 1;
  const hairColor = look.hair?.color ?? "#231c18";
  const m = useMemo(() => {
    const b = look.bottom;
    const sh = b.kind === "sarung" ? plaid(b.color, b.color2 ?? "#2c4f69", b.color3 ?? "#e7c66b", [5, 2]) : null;
    return {
      skin: clay(look.skin),
      shade: clay(new Color(look.skin).multiplyScalar(0.86).getStyle()),
      hair: clay(hairColor, { rough: 0.9 }),
      stache: clay(hairColor, { rough: 0.95, bump: 0.8 }),
      torso: torsoMat(look.skin, look.top.color, look.top.color2 ?? "#ffffff", look.top.kind, !!look.top.stripes),
      shirt: clay(look.top.color),
      shirt2: clay(look.top.color2 ?? look.top.color),
      bottom: sh ? clay("#ffffff", { map: sh, rough: 0.92 }) : clay(b.color, { rough: 0.9 }),
      band: clay(b.color2 ?? b.color, { rough: 0.9 }),
      sole: clay(look.feet?.color ?? "#4c8fd0"),
      strap: clay(look.feet?.color2 ?? "#f2f2f0"),
      eye: clay("#1d1816", { rough: 0.35, bump: 0 }),
      white: clay("#fbfaf6", { rough: 0.5, bump: 0 }),
      mouth: clay("#4a1f22", { rough: 0.9, bump: 0 }),
      tongue: clay("#d86a6f", { rough: 0.8, bump: 0 }),
      hat: clay(look.hat?.color ?? (look.hat?.kind === "caping" ? "#d9be7c" : "#222"), { rough: 0.85, double: look.hat?.kind === "caping" }),
      glass: clay("#2b2626", { rough: 0.5, bump: 0 }),
      blush: clay("#ec9a95", { rough: 0.9, bump: 0 }),
      towel: clay(look.towel ?? "#ffffff"),
    };
  }, [look, hairColor]);

  const hip = pose.hip ?? [0, 0, 0];
  const P = new Vector3(hip[0], BD.waistY + hip[1], hip[2]);
  const qT = new Quaternion().setFromEuler(new Euler(pose.lean ?? 0, pose.twist ?? 0, pose.side ?? 0, "YXZ"));
  const tl = (x: number, y: number, z: number): V3 => {
    const v = new Vector3(x, y, z).applyQuaternion(qT).add(P);
    return [v.x, v.y, v.z];
  };
  const tr: V3 = [BD.torsoR[0] * belly, BD.torsoR[1], BD.torsoR[2] * belly];
  const shL = tl(BD.shX * belly, BD.shY, -0.01), shR = tl(-BD.shX * belly, BD.shY, -0.01);
  const head = tl(0, BD.headC + headLift(look), 0.0);
  const qH = qT.clone().multiply(new Quaternion().setFromEuler(new Euler(pose.nod ?? 0, pose.turn ?? 0, pose.tilt ?? 0, "YXZ")));
  const poleL = pose.poleL ?? [0.7, -0.4, -0.5], poleR = pose.poleR ?? [-0.7, -0.4, -0.5];
  const [elL, haL] = ik2(shL, pose.handL, BD.upper, BD.fore, poleL);
  const [elR, haR] = ik2(shR, pose.handR, BD.upper, BD.fore, poleR);
  const footL = pose.footL ?? [BD.footX, 0, 0.02], footR = pose.footR ?? [-BD.footX, 0, 0.02];
  const sleeve = look.top.kind !== "singlet";

  const hand = (at: V3, from: V3, side: 1 | -1) => {
    const d = new Vector3(at[0] - from[0], at[1] - from[1], at[2] - from[2]).normalize();
    const q = new Quaternion().setFromUnitVectors(UP, d);
    return (
      <group position={at} quaternion={q}>
        <mesh geometry={G.sphere} material={m.skin} scale={[BD.handR, BD.handR * 1.05, BD.handR * 0.95]} castShadow receiveShadow />
        <mesh geometry={G.sphereLo} material={m.skin} position={[-side * 0.05, -0.005, 0.035]} scale={[0.028, 0.034, 0.028]} castShadow receiveShadow />
      </group>
    );
  };
  const foot = (f: V3) =>
    look.feet?.kind === "shoes" ? (
      <group position={f}>
        <mesh geometry={rb(0.13, 0.03, 0.26, 0.012)} material={m.strap} position={[0, 0.015, 0.02]} castShadow receiveShadow />
        <mesh geometry={rb(0.12, 0.085, 0.24, 0.04)} material={m.sole} position={[0, 0.06, 0.02]} castShadow receiveShadow />
      </group>
    ) : (
      <group position={f}>
        <mesh geometry={rb(0.13, 0.026, 0.255, 0.012)} material={m.sole} position={[0, 0.013, 0.02]} castShadow receiveShadow />
        <mesh geometry={rb(0.1, 0.065, 0.2, 0.03)} material={m.skin} position={[0, 0.058, 0.015]} castShadow receiveShadow />
        <mesh geometry={rb(0.018, 0.014, 0.1, 0.006)} material={m.strap} position={[0.028, 0.093, 0.04]} rotation={[0.15, 0.62, 0]} castShadow />
        <mesh geometry={rb(0.018, 0.014, 0.1, 0.006)} material={m.strap} position={[-0.028, 0.093, 0.04]} rotation={[0.15, -0.62, 0]} castShadow />
        <mesh geometry={G.sphereLo} material={m.strap} position={[0, 0.09, 0.085]} scale={0.012} />
      </group>
    );

  // lower body
  const bk = look.bottom.kind;
  let lower: React.ReactNode = null;
  if (seated === "chair") {
    const wy = BD.waistY + hip[1];
    const knee = (s: number): V3 => [s * 0.11 + hip[0], wy - 0.16, hip[2] + 0.36];
    const thigh = (s: number): V3 => [s * 0.1 + hip[0], wy - 0.14, hip[2]];
    const cover = bk === "sarung" || bk === "skirt";
    lower = (
      <>
        {/* thighs: covered by the sarung / skirt lap, or legs (pants / shorts) */}
        {cover ? (
          <>
            <group position={[hip[0], 0, hip[2]]} scale={[belly, 1, 0.88 * belly]}>
              <mesh geometry={seatedHipGeo()} material={m.bottom} position={[0, hip[1], 0]} castShadow receiveShadow />
            </group>
            <mesh geometry={rb(0.46 * belly, 0.16, 0.5, 0.07)} material={m.bottom} position={[hip[0], wy - 0.12, hip[2] + 0.17]} castShadow receiveShadow />
            <mesh geometry={rb(0.44 * belly, 0.3, 0.12, 0.05)} material={m.bottom} position={[hip[0], wy - 0.3, hip[2] + 0.38]} castShadow receiveShadow />
          </>
        ) : (
          <>
            <Bone a={thigh(1)} b={knee(1)} r={0.07} mat={bk === "shorts" || bk === "pants" ? m.bottom : m.skin} />
            <Bone a={thigh(-1)} b={knee(-1)} r={0.07} mat={bk === "shorts" || bk === "pants" ? m.bottom : m.skin} />
            <mesh geometry={rb(0.46 * belly, 0.22, 0.34, 0.1)} material={m.bottom} position={[hip[0], wy - 0.08, hip[2] - 0.02]} castShadow receiveShadow />
          </>
        )}
        <Bone a={knee(1)} b={[footL[0], footL[1] + 0.07, footL[2] - 0.035]} r={0.05} mat={bk === "pants" ? m.bottom : m.skin} />
        <Bone a={knee(-1)} b={[footR[0], footR[1] + 0.07, footR[2] - 0.035]} r={0.05} mat={bk === "pants" ? m.bottom : m.skin} />
        {foot(footL)}
        {foot(footR)}
      </>
    );
  } else if (!seated) {
    const legged = bk === "pants" || bk === "shorts";
    const tube = bk === "sarung" ? skirtGeo(BD.hemY) : bk === "skirt" ? skirtGeo(0.075, 0.03) : hipGeo();
    const hipJ = (s: number): V3 => [s * BD.footX * 0.92 + hip[0], 0.56 + hip[1] * 0.6, hip[2]];
    const ankle = (f: V3): V3 => [f[0], f[1] + 0.07, f[2] - 0.035];
    const kneeAt = (s: number, f: V3): V3 => { const a = hipJ(s), b = ankle(f); return [mix(a[0], b[0], 0.48), mix(a[1], b[1], 0.48), mix(a[2], b[2], 0.48) + 0.012]; };
    lower = (
      <>
        <group position={[hip[0], hip[1], hip[2]]} scale={[belly, 1, 0.88 * belly]}>
          <mesh geometry={tube} material={m.bottom} castShadow receiveShadow />
          {bk === "sarung" ? <mesh geometry={G.waistRoll} material={m.bottom} position={[0, 0.655, 0]} rotation={[Math.PI / 2, 0, 0]} castShadow /> : null}
          {look.bottom.color2 && bk !== "sarung" ? <mesh geometry={G.waistRoll} material={m.band} position={[0, 0.645, 0]} rotation={[Math.PI / 2, 0, 0]} scale={[1, 1, 0.6]} castShadow /> : null}
        </group>
        {legged ? (
          <>
            {bk === "pants" ? (
              <>
                <Bone a={hipJ(1)} b={ankle(footL)} r={0.07} mat={m.bottom} />
                <Bone a={hipJ(-1)} b={ankle(footR)} r={0.07} mat={m.bottom} />
              </>
            ) : (
              <>
                <Bone a={hipJ(1)} b={kneeAt(1, footL)} r={0.085} mat={m.bottom} />
                <Bone a={hipJ(-1)} b={kneeAt(-1, footR)} r={0.085} mat={m.bottom} />
                <Bone a={kneeAt(1, footL)} b={ankle(footL)} r={0.048} mat={m.skin} />
                <Bone a={kneeAt(-1, footR)} b={ankle(footR)} r={0.048} mat={m.skin} />
              </>
            )}
          </>
        ) : (
          <>
            <Bone a={[BD.footX * 0.9 + hip[0], 0.42 + hip[1] * 0.5, hip[2]]} b={ankle(footL)} r={0.048} mat={m.skin} />
            <Bone a={[-BD.footX * 0.9 + hip[0], 0.42 + hip[1] * 0.5, hip[2]]} b={ankle(footR)} r={0.048} mat={m.skin} />
          </>
        )}
        {foot(footL)}
        {foot(footR)}
      </>
    );
  }

  const eyeH = face.eyeS * (1 - 0.88 * clamp(blink));
  const eyeLat = 0.06 + face.lookY * 0.06, eyeLon = 0.36;
  const lookOff = face.lookX * 0.06;
  const mouthO = face.mouthOpen;
  const hk = look.hat?.kind ?? "none";
  const hairStyle = hk === "kerudung" ? "none" : look.hair?.style ?? "none";
  const f = look.face ?? {};
  const browR = f.brows === "bushy" ? 0.024 : f.brows === "thin" ? 0.013 : 0.019;

  return (
    <group position={pos} rotation={new Euler(rot[0], rot[1], rot[2], "YXZ")} scale={scale}>
      <mesh geometry={G.torso} material={m.torso} position={tl(0, BD.torsoC, 0)} quaternion={qT} scale={tr} castShadow receiveShadow />
      {sleeve ? (
        <>
          <Bone a={shL} b={[mix(shL[0], elL[0], 0.5), mix(shL[1], elL[1], 0.5), mix(shL[2], elL[2], 0.5)]} r={BD.armR + 0.014} mat={m.shirt} />
          <Bone a={shR} b={[mix(shR[0], elR[0], 0.5), mix(shR[1], elR[1], 0.5), mix(shR[2], elR[2], 0.5)]} r={BD.armR + 0.014} mat={m.shirt} />
        </>
      ) : null}
      {look.top.kind === "kemeja" ? (
        <>
          <mesh geometry={rb(0.12, 0.05, 0.11, 0.02)} material={m.shirt} position={tl(0.075, BD.shY + 0.07, 0.06)} quaternion={qT.clone().multiply(new Quaternion().setFromEuler(new Euler(0.5, 0, -0.5)))} castShadow />
          <mesh geometry={rb(0.12, 0.05, 0.11, 0.02)} material={m.shirt} position={tl(-0.075, BD.shY + 0.07, 0.06)} quaternion={qT.clone().multiply(new Quaternion().setFromEuler(new Euler(0.5, 0, 0.5)))} castShadow />
        </>
      ) : null}
      <Bone a={shL} b={elL} r={BD.armR} mat={m.skin} />
      <Bone a={elL} b={haL} r={BD.armR * 0.92} mat={m.skin} />
      <Bone a={shR} b={elR} r={BD.armR} mat={m.skin} />
      <Bone a={elR} b={haR} r={BD.armR * 0.92} mat={m.skin} />
      {hand(haL, elL, 1)}
      {hand(haR, elR, -1)}
      {look.towel ? <mesh geometry={rb(0.12, 0.02, 0.5, 0.01)} material={m.towel} position={tl(0.13, 0.39, 0)} quaternion={qT} castShadow /> : null}
      {hk === "kerudung" ? <mesh geometry={capeGeo(belly)} material={m.hat} position={[P.x, P.y, P.z]} quaternion={qT} castShadow receiveShadow /> : null}
      {lower}

      {/* head */}
      <group position={head} quaternion={qH} scale={hs}>
        <mesh geometry={G.sphere} material={m.skin} scale={[R * 1.02, R, R * 0.98]} castShadow receiveShadow />
        <OnHead lon={Math.PI / 2} lat={0.02} r={R * 0.96}><mesh geometry={G.sphereLo} material={m.shade} scale={[0.042, 0.058, 0.03]} castShadow /></OnHead>
        <OnHead lon={-Math.PI / 2} lat={0.02} r={R * 0.96}><mesh geometry={G.sphereLo} material={m.shade} scale={[0.042, 0.058, 0.03]} castShadow /></OnHead>
        {hairStyle === "short" ? <mesh geometry={G.hairShort} material={m.hair} rotation={[-0.5, 0, 0]} castShadow /> : null}
        {hairStyle === "ring" ? <mesh geometry={G.hairRing} material={m.hair} castShadow /> : null}
        {hairStyle === "spiky" ? (
          <>
            <mesh geometry={G.hairShort} material={m.hair} rotation={[-0.5, 0, 0]} castShadow />
            {[[-0.07, -0.25], [0.07, -0.25], [0, 0.0], [-0.1, 0.2], [0.1, 0.2], [0, -0.45]].map(([x, a], i) => (
              <mesh key={i} geometry={G.spike} material={m.hair} position={[x, R * 0.95 - Math.abs(x) * 0.4, -0.03 + a * 0.12]} rotation={[a - 0.35, 0, -x * 3]} castShadow />
            ))}
          </>
        ) : null}
        {hairStyle === "bun" ? (
          <>
            <mesh geometry={G.hairCap} material={m.hair} rotation={[-0.45, 0, 0]} castShadow />
            <mesh geometry={G.sphere} material={m.hair} position={[0, R * 0.55, -R * 0.85]} scale={0.08} castShadow />
          </>
        ) : null}
        {hairStyle === "long" ? (
          <>
            <mesh geometry={G.hairCap} material={m.hair} rotation={[-0.45, 0, 0]} castShadow />
            <mesh geometry={rb(0.42, 0.44, 0.1, 0.05)} material={m.hair} position={[0, -0.06, -R * 0.78]} rotation={[0.12, 0, 0]} castShadow />
            <mesh geometry={rb(0.07, 0.3, 0.1, 0.03)} material={m.hair} position={[R * 0.93, -0.03, -0.04]} castShadow />
            <mesh geometry={rb(0.07, 0.3, 0.1, 0.03)} material={m.hair} position={[-R * 0.93, -0.03, -0.04]} castShadow />
          </>
        ) : null}
        {hk === "peci" ? <mesh geometry={G.cyl} material={m.hat} position={[0, R * 0.86, -0.02]} rotation={[-0.18, 0, 0]} scale={[R * 0.8, 0.12, R * 0.74]} castShadow /> : null}
        {hk === "kerudung" ? (
          <>
            <mesh geometry={G.kerCap} material={m.hat} rotation={[-0.15, 0, 0]} castShadow />
            <mesh geometry={G.kerBand} material={m.hat} rotation={[-0.15, 0, 0]} castShadow />
          </>
        ) : null}
        {hk === "topi" ? (
          <>
            <mesh geometry={G.topi} material={m.hat} rotation={[-0.25, 0, 0]} castShadow />
            <mesh geometry={G.sphereLo} material={m.hat} position={[0, R * 0.66, R * 0.86]} rotation={[-0.15, 0, 0]} scale={[0.14, 0.014, 0.11]} castShadow />
          </>
        ) : null}
        {hk === "caping" ? <mesh geometry={G.caping} material={m.hat} position={[0, R * 0.98, 0]} castShadow receiveShadow /> : null}
        {/* eyes: every face mesh stays mounted (hidden ones scale to zero) so parts keep their identity frame to frame */}
        {([1, -1] as const).map((s) => (
          <OnHead key={s} lon={s * eyeLon + lookOff} lat={eyeLat} r={R * 0.985}>
            <mesh geometry={G.sphereLo} material={m.white} position={[0, 0, -0.004]} scale={[0.05 * face.eyeW + 1e-4, 0.056 * face.eyeW + 1e-4, 0.02]} />
            <mesh geometry={G.sphere} material={m.eye} position={[0, 0, 0.004 * face.eyeW]} scale={eyeH > 0.16 ? [0.029 * (1 - 0.3 * face.eyeW), Math.max(0.004, 0.039 * eyeH * (1 - 0.3 * face.eyeW)), 0.017] : [1e-4, 1e-4, 1e-4]} />
            <mesh geometry={smileLine(0.9, 0.62)} material={m.eye} position={[0, 0.006, 0.006]} scale={eyeH > 0.16 ? 1e-4 : 1} />
            <mesh geometry={G.sphereLo} material={m.white} position={[0.009, 0.012 * Math.min(1, eyeH), 0.016 + 0.004 * face.eyeW]} scale={eyeH > 0.35 ? 0.0075 : 1e-4} />
            {f.lashes ? <mesh geometry={G.cyl} material={m.eye} position={[s * 0.026, 0.03, 0.006]} rotation={[0, 0, s * 0.9]} scale={eyeH > 0.16 ? [0.006, 0.03, 0.006] : [1e-4, 1e-4, 1e-4]} /> : null}
          </OnHead>
        ))}
        {f.glasses ? (
          <>
            {([1, -1] as const).map((s) => (
              <OnHead key={`g${s}`} lon={s * eyeLon} lat={0.06} r={R * 1.04}><mesh geometry={G.ring} material={m.glass} /></OnHead>
            ))}
            <OnHead lon={0} lat={0.07} r={R * 1.05}><mesh geometry={G.cyl} material={m.glass} rotation={[0, 0, Math.PI / 2]} scale={[0.006, 0.07, 0.006]} /></OnHead>
          </>
        ) : null}
        {f.blush ? ([1, -1] as const).map((s) => (
          <OnHead key={`bl${s}`} lon={s * 0.56} lat={-0.2} r={R * 0.975}><mesh geometry={G.sphereLo} material={m.blush} scale={[0.04, 0.024, 0.012]} /></OnHead>
        )) : null}
        {([1, -1] as const).map((s) => (
          <OnHead key={`b${s}`} lon={s * 0.37} lat={0.36 + face.browY * 2.2} r={R * 1.0} spin={s * face.browA}>
            <mesh geometry={G.cyl} material={m.stache} rotation={[0, 0, Math.PI / 2]} scale={[browR, 0.085, browR]} castShadow />
            <mesh geometry={G.sphereLo} material={m.stache} position={[0.0425, 0, 0]} scale={browR} />
            <mesh geometry={G.sphereLo} material={m.stache} position={[-0.0425, 0, 0]} scale={browR} />
          </OnHead>
        ))}
        <OnHead lon={0} lat={-0.1} r={R * 0.99}><mesh geometry={G.sphere} material={m.shade} scale={[0.05, 0.043, 0.045]} castShadow /></OnHead>
        <OnHead lon={0} lat={-0.5} r={R * 0.975}>
          <mesh geometry={G.sphere} material={m.mouth} scale={mouthO > 0.06 ? [0.058 * face.mouthW, 0.01 + 0.05 * mouthO, 0.02] : [1e-4, 1e-4, 1e-4]} />
          <mesh geometry={G.sphereLo} material={m.tongue} position={[0, -0.022 * mouthO, 0.008]} scale={mouthO > 0.4 ? [0.03 * face.mouthW, 0.016 * mouthO, 0.014] : [1e-4, 1e-4, 1e-4]} />
          <mesh geometry={smileLine(face.smile, face.mouthW)} material={m.mouth} position={[0, 0.004, 0.006]} scale={mouthO > 0.06 ? 1e-4 : 1} />
        </OnHead>
        {f.moustache
          ? [-1, -0.66, -0.33, 0, 0.33, 0.66, 1].map((u) => (
              <OnHead key={`m${u}`} lon={u * 0.5} lat={-0.29 - 0.13 * u * u} r={R * 0.99}>
                <mesh geometry={G.sphereLo} material={m.stache} scale={[0.04 - 0.012 * Math.abs(u), 0.03 - 0.008 * Math.abs(u), 0.022]} rotation={[0, 0, -u * 0.35]} castShadow />
              </OnHead>
            ))
          : null}
        {f.beard
          ? [-1, -0.6, -0.2, 0.2, 0.6, 1].map((u) => (
              <OnHead key={`bd${u}`} lon={u * 0.62} lat={-0.72 + 0.18 * u * u} r={R * 0.97}>
                <mesh geometry={G.sphereLo} material={m.stache} scale={[0.045, 0.04, 0.03]} castShadow />
              </OnHead>
            ))
          : null}
      </group>
      {children}
    </group>
  );
};

