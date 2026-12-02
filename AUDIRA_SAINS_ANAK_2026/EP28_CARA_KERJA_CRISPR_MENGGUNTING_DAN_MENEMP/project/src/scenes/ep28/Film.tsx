// EP28 — Cara Kerja CRISPR: Menggunting dan Menempel Gen. Style SCALEFORGE (Remotion + R3F, G21 switch from NANOFORGE).
// A "powers of ten" measuring journey: human (10⁰ m) → cell → bacterium → DNA helix → Cas9 cut → repair → patient → twins → back.
// Every beat: gradient backdrop sphere + fog, key/rim light, one subject, an orange measuring bracket and a glass HUD card
// with a leader line projected from the 3D anchor. Real GLB people (polyfork) in the human-scale beats. Hard cuts at CUTS.
import React, { useMemo } from "react";
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { FilmScene } from "../../core/scene/FilmScene.tsx";
import { KeyLight } from "../../core/scene/KeyLight.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { AssetModel } from "../../core/assets/AssetModel.tsx";
import { Subtitle, type WordTiming } from "../../core/hud/Subtitle.tsx";
import { SafeLabel } from "../../core/hud/SafeLabel.tsx";
import { Voiceover } from "../../core/film/Voiceover.tsx";
import { AudiraOutro } from "../../brand/AudiraOutro.tsx";
import { AudiraSignature } from "../../brand/AudiraSignature.tsx";
import { SCALE_PALETTE as S } from "../../kits/scaleforge/lib/palette";
import { lerp, seg, ease } from "../../kits/nanoforge/core/motion";
import { CUTS, FILM_SECONDS, OUTRO_SECONDS, COVER_T, sceneAt } from "./timing.ts";
import rawWords from "../../../public/audio/vo-words.json";

type V3 = [number, number, number];
const ORANGE = S.accent; // #FF6B2C
const COOL = S.accentCool; // #3AA8FF
const RED = "#EF4444";
const GREEN = "#34D399";
const GOLD = "#F5C451";

// ───────────────────────── captions: spoken tokens → display text
const MERGE: [string[], string][] = [
  [["D", "N", "A"], "DNA"],
  [["R", "N", "A"], "RNA"],
  [["Kas", "sembilan"], "Cas9"],
  [["dua", "puluh"], "20"],
];
const REPL: Record<string, string> = { krisper: "CRISPR", audira: "AUDIRA" };
const WORDS: WordTiming[] = (() => {
  const src = rawWords as { text: string; start: number; end: number }[];
  const bare = (s: string) => s.replace(/[.,!?]+$/, "");
  const punct = (s: string) => s.match(/[.,!?]+$/)?.[0] ?? "";
  const out: WordTiming[] = [];
  for (let i = 0; i < src.length; i++) {
    const m = MERGE.find(([seq]) => seq.every((w, k) => src[i + k] && bare(src[i + k].text) === w));
    if (m) {
      const last = src[i + m[0].length - 1];
      out.push({ text: m[1] + punct(last.text), start: src[i].start, end: last.end });
      i += m[0].length - 1;
      continue;
    }
    const b = bare(src[i].text);
    const r = REPL[b.toLowerCase()];
    out.push({ text: r ? r + punct(src[i].text) : src[i].text, start: src[i].start, end: src[i].end });
  }
  return out;
})();

// ───────────────────────── materials (cached). Roughness varies per object: satin protein, wet membrane, metal, glass.
const MAT = new Map<string, THREE.Material>();
type MatOpt = { rough?: number; metal?: number; tr?: number; emi?: number; em?: string; opacity?: number; sheen?: number; cc?: number };
function mat(color: string, o: MatOpt = {}) {
  const e = Math.round((o.emi ?? 0) * 20) / 20;
  const key = [color, o.rough ?? 0.4, o.metal ?? 0, o.tr ?? 0, e, o.em ?? "", o.opacity ?? 1, o.sheen ?? 0, o.cc ?? 0.3].join("|");
  let m = MAT.get(key);
  if (!m) {
    m = new THREE.MeshPhysicalMaterial({
      color, roughness: o.rough ?? 0.4, metalness: o.metal ?? 0, transmission: o.tr ?? 0, thickness: 0.9, ior: 1.4,
      clearcoat: o.cc ?? 0.3, clearcoatRoughness: 0.2, sheen: o.sheen ?? 0, sheenColor: new THREE.Color("#ffffff"), sheenRoughness: 0.5,
      emissive: new THREE.Color(o.em ?? color), emissiveIntensity: e,
      transparent: (o.opacity ?? 1) < 1, opacity: o.opacity ?? 1,
    });
    MAT.set(key, m);
  }
  return m;
}

// protein-surface bump: displace vertices along their normal by a sum of sines (cached per shape)
const GEO = new Map<string, THREE.BufferGeometry>();
function bump(key: string, make: () => THREE.BufferGeometry, amp: number, f = 5.5) {
  let g = GEO.get(key);
  if (!g) {
    g = make();
    const p = g.attributes.position;
    const n = g.attributes.normal;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), y = p.getY(i), z = p.getZ(i);
      const d = amp * (Math.sin(f * x + 1.3) * Math.sin(f * 1.17 * y + 0.4) * Math.sin(f * 0.93 * z + 2.1) + 0.45 * Math.sin(f * 2.3 * (x + y) + 0.7) * Math.sin(f * 2.1 * z));
      p.setXYZ(i, x + n.getX(i) * d, y + n.getY(i) * d, z + n.getZ(i) * d);
    }
    g.computeVertexNormals();
    GEO.set(key, g);
  }
  return g;
}
const lobeGeo = () => bump("lobe", () => new THREE.SphereGeometry(1, 72, 48), 0.06, 5.2);
const cellGeo = () => bump("bact", () => new THREE.CapsuleGeometry(1.35, 2.8, 16, 48), 0.05, 4.2);
const nucGeo = () => bump("nuc", () => new THREE.SphereGeometry(1, 64, 40), 0.07, 4);

const UP = new THREE.Vector3(0, 1, 0);
const Rod: React.FC<{ a: V3; b: V3; r: number; m: THREE.Material }> = ({ a, b, r, m }) => {
  const va = new THREE.Vector3(...a);
  const vb = new THREE.Vector3(...b);
  const d = vb.clone().sub(va);
  const L = d.length();
  const q = new THREE.Quaternion().setFromUnitVectors(UP, d.clone().normalize());
  const mid = va.clone().add(vb).multiplyScalar(0.5);
  return (
    <mesh position={mid} quaternion={q} material={m} castShadow>
      <capsuleGeometry args={[r, Math.max(0.01, L - 2 * r), 6, 12]} />
    </mesh>
  );
};
const hash = (i: number) => {
  const s = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};

// ───────────────────────── DNA helix along X (clearcoat backbone tubes + satin capsule base pairs)
const PAIRS: [string, string][] = [
  ["#F2B33D", "#2BB3C9"],
  ["#2BB3C9", "#F2B33D"],
  ["#8B6CF0", "#E2556E"],
  ["#E2556E", "#8B6CF0"],
];
type HelixProps = {
  x0: number; x1: number; R?: number; pitch?: number; step?: number; seed?: number;
  base?: (i: number, x: number) => { c?: [string, string]; emi?: number; hide?: boolean } | void;
  backbone?: string; backMetal?: number;
};
const Helix: React.FC<HelixProps> = ({ x0, x1, R = 0.9, pitch = 3.4, step = 0.34, seed = 0, base, backbone = "#9FB3C8", backMetal = 0.15 }) => {
  const tubes = useMemo(() => {
    return [0, 1].map((k) => {
      const pts: THREE.Vector3[] = [];
      for (let x = x0; x <= x1 + 1e-6; x += 0.08) {
        const th = (2 * Math.PI * x) / pitch + k * Math.PI;
        pts.push(new THREE.Vector3(x, R * Math.cos(th), R * Math.sin(th)));
      }
      return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), Math.max(8, Math.round((x1 - x0) * 22)), 0.13, 12, false);
    });
  }, [x0, x1, R, pitch]);
  const rungs: React.ReactNode[] = [];
  for (let i = Math.ceil(x0 / step); i * step <= x1; i++) {
    const x = i * step;
    const o = base?.(i, x) || {};
    if (o.hide) continue;
    const th = (2 * Math.PI * x) / pitch;
    const a: V3 = [x, R * Math.cos(th), R * Math.sin(th)];
    const b: V3 = [x, -a[1], -a[2]];
    const m: V3 = [x, 0, 0];
    const c = o.c ?? PAIRS[Math.floor(hash(i + seed) * 4)];
    const emi = o.emi ?? 0.05;
    rungs.push(
      <Rod key={i + "a"} a={a} b={m} r={0.09} m={mat(c[0], { rough: 0.45, sheen: 0.4, emi })} />,
      <Rod key={i + "b"} a={m} b={b} r={0.09} m={mat(c[1], { rough: 0.45, sheen: 0.4, emi })} />,
    );
  }
  return (
    <group>
      {tubes.map((g, k) => (
        <mesh key={k} geometry={g} material={mat(backbone, { rough: 0.3, metal: backMetal, cc: 1 })} castShadow />
      ))}
      {rungs}
    </group>
  );
};

// ───────────────────────── Cas9: four distinct domains (REC satin violet, NUC teal, HNH orange metal, RuvC navy) + glowing guide RNA
const GUIDE_TUBE = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 40; i++) {
    const u = i / 40;
    pts.push(new THREE.Vector3(-1.7 + 3.4 * u, 0.62 + 0.12 * Math.sin(u * 9), 0.95 + 0.1 * Math.cos(u * 7)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.075, 10, false);
})();
// additive fresnel shell: emissive edge glow that separates glossy protein lobes from the backdrop
const FRES = new Map<string, THREE.Material>();
function fres(color: string, k = 1.6) {
  const key = color + k;
  let m = FRES.get(key);
  if (!m) {
    m = new THREE.ShaderMaterial({
      uniforms: { c: { value: new THREE.Color(color) }, k: { value: k } },
      vertexShader: "varying vec3 vN; varying vec3 vV; void main(){ vec4 mv = modelViewMatrix * vec4(position, 1.0); vN = normalize(normalMatrix * normal); vV = normalize(-mv.xyz); gl_Position = projectionMatrix * mv; }",
      fragmentShader: "uniform vec3 c; uniform float k; varying vec3 vN; varying vec3 vV; void main(){ float f = pow(1.0 - max(dot(normalize(vN), normalize(vV)), 0.0), 3.0); gl_FragColor = vec4(c * f * k, f); }",
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, toneMapped: false,
    });
    FRES.set(key, m);
  }
  return m;
}
const Lobe: React.FC<{ p: V3; s: V3; m: THREE.Material; rim: string; k?: number }> = ({ p, s, m, rim, k }) => (
  <group position={p} scale={s}>
    <mesh geometry={lobeGeo()} material={m} castShadow />
    <mesh geometry={lobeGeo()} material={fres(rim, k)} scale={1.025} />
  </group>
);
const Cas9: React.FC<{ open?: number; glow?: number; match?: number; cut?: number }> = ({ open = 0.3, glow = 0, match = 0, cut = 0 }) => {
  const nuc = match > 0.5 ? GREEN : "#14B8A6";
  return (
    <group>
      <Lobe p={[0, 1.15 + open * 0.4, 0]} s={[1.75, 0.72, 1.15]} m={mat("#7C5CFF", { rough: 0.38, sheen: 1, cc: 1, tr: 0.18 })} rim="#C4B5FD" />
      <Lobe p={[0.15, -1.1 - open * 0.4, 0]} s={[1.55, 0.62, 1.05]} m={mat(nuc, { rough: 0.2, cc: 1, tr: 0.22, emi: match * 0.25 })} rim="#99F6E4" />
      <Lobe p={[-1.35, 0.1, 0.55]} s={[0.62, 0.7, 0.62]} m={mat("#FF8A3D", { rough: 0.16, metal: 0.8, cc: 1, emi: 0.1 + cut * 1.6, em: "#FF6B2C" })} rim="#FFD0A8" k={1.2} />
      <Lobe p={[1.45, -0.15, 0.45]} s={[0.68, 0.6, 0.66]} m={mat("#1E3A8A", { rough: 0.5, sheen: 0.7, cc: 0.8 })} rim="#93C5FD" />
      <mesh geometry={GUIDE_TUBE}>
        <meshStandardMaterial color="#FF9A4D" emissive={ORANGE} emissiveIntensity={1.2 + glow * 2.2} roughness={0.35} toneMapped={false} />
      </mesh>
    </group>
  );
};

// ───────────────────────── backdrop: gradient sphere (no flat background) with a glow behind the subject
const BackdropMat = () =>
  new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { top: { value: new THREE.Color() }, bot: { value: new THREE.Color() }, glow: { value: new THREE.Color() }, dir: { value: new THREE.Vector3(0, 0, -1) }, amt: { value: 0.6 } },
    vertexShader: "varying vec3 vDir; void main(){ vDir = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }",
    fragmentShader:
      "uniform vec3 top; uniform vec3 bot; uniform vec3 glow; uniform vec3 dir; uniform float amt; varying vec3 vDir;" +
      "float h3(vec3 p){ p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }" +
      "float n3(vec3 x){ vec3 i = floor(x); vec3 f = fract(x); f = f * f * (3.0 - 2.0 * f);" +
      " return mix(mix(mix(h3(i), h3(i + vec3(1,0,0)), f.x), mix(h3(i + vec3(0,1,0)), h3(i + vec3(1,1,0)), f.x), f.y)," +
      " mix(mix(h3(i + vec3(0,0,1)), h3(i + vec3(1,0,1)), f.x), mix(h3(i + vec3(0,1,1)), h3(i + vec3(1,1,1)), f.x), f.y), f.z); }" +
      "void main(){ vec3 v = normalize(vDir); float h = smoothstep(-0.32, 0.38, v.y); vec3 c = mix(bot, top, h);" +
      " float hz = 0.5 * n3(v * 7.0) + 0.3 * n3(v * 15.0) + 0.2 * n3(v * 31.0); c *= 0.72 + 0.56 * hz;" +
      " float g = pow(max(dot(v, normalize(dir)), 0.0), 70.0); c += glow * g * amt; gl_FragColor = vec4(c, 1.0); }",
  });
const Backdrop: React.FC<{ look: Look; shot: Shot }> = ({ look, shot }) => {
  const m = useMemo(BackdropMat, []);
  m.uniforms.top.value.set(look.top);
  m.uniforms.bot.value.set(look.bot);
  m.uniforms.glow.value.set(look.glow);
  m.uniforms.amt.value = look.glowAmt ?? 0.55;
  m.uniforms.dir.value.set(shot.target[0] - shot.pos[0], shot.target[1] - shot.pos[1] + 0.15 * Math.abs(shot.target[2] - shot.pos[2]), shot.target[2] - shot.pos[2]);
  return (
    <mesh position={shot.pos} material={m} renderOrder={-10}>
      <sphereGeometry args={[90, 48, 32]} />
    </mesh>
  );
};
const Floor: React.FC<{ color: string; rough?: number }> = ({ color, rough = 0.92 }) => (
  <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
    <circleGeometry args={[160, 96]} />
    <meshStandardMaterial color={color} roughness={rough} metalness={0.02} />
  </mesh>
);
// far background specks (BG layer only; never the subject)
const DUST = Array.from({ length: 40 }, (_, i) => {
  const u = hash(i * 3 + 1) * 2 - 1;
  const ph = hash(i * 7 + 2) * Math.PI * 2;
  const r = Math.sqrt(1 - u * u);
  return { p: [26 * r * Math.cos(ph), 26 * u * 0.7, 26 * r * Math.sin(ph)] as V3, s: 0.18 + hash(i * 11) * 0.45 };
});
const Dust: React.FC<{ t: number; color: string }> = ({ t, color }) => (
  <group rotation={[0, t * 0.02, 0]}>
    {DUST.map((b, i) => (
      <mesh key={i} position={b.p}>
        <sphereGeometry args={[b.s, 10, 8]} />
        <meshBasicMaterial color={color} transparent opacity={0.22} toneMapped={false} depthWrite={false} />
      </mesh>
    ))}
  </group>
);

// ───────────────────────── looks per beat (backdrop, fog, light)
type Look = {
  top: string; bot: string; glow: string; glowAmt?: number; fog: string; near: number; far: number;
  key: string; keyI: number; keyPos: V3; rim: string; rimI: number; fill: number; fillColor: string; amb: number;
  floor?: string; micro?: boolean;
};
const DEEP: Look = { top: "#163A6B", bot: "#03050B", glow: ORANGE, glowAmt: 0.5, fog: "#0B1A33", near: 15, far: 44, key: "#FFF1DC", keyI: 3.8, keyPos: [4.5, 5, 5], rim: COOL, rimI: 2.4, fill: 0.3, fillColor: "#9fb7ff", amb: 0.16, micro: true };
const LAB: Look = { ...DEEP, top: "#26303F", bot: "#07090D", glow: "#FFB86B", glowAmt: 0.65, fog: "#141A24", near: 4, far: 20, key: "#FFE9CF", keyI: 3.8, keyPos: [2.5, 4.5, 3], rim: "#7FB6FF", rimI: 3, fill: 0.25, fillColor: "#9fb7ff", amb: 0.12, floor: "#181C24", micro: true };
const LOOKS: Record<string, Look> = {
  hook: { ...DEEP, top: "#16223F", bot: "#04050B", glow: "#3B5BDB", glowAmt: 0.6, fog: "#0A1020", rim: "#9CC8FF", rimI: 3 },
  cell: { ...DEEP, glow: "#6FD3FF", glowAmt: 0.45 },
  helix: DEEP,
  bact: { ...DEEP, top: "#11403C", bot: "#020807", glow: "#5EEAD4", glowAmt: 0.45, fog: "#0A2420", rim: "#5EEAD4" },
  lab: LAB,
  cas: { ...DEEP, top: "#1B2F66", glow: "#FF7A1A", glowAmt: 0.6 },
  repair: { ...DEEP, top: "#0F3B33", bot: "#02070A", glow: GREEN, glowAmt: 0.45, fog: "#082420", keyPos: [3, 2.2, 5] },
  medal: { ...DEEP, top: "#3A2610", bot: "#050302", glow: "#FFC46B", glowAmt: 0.6, fog: "#1E1408", key: "#FFE6C2", rim: "#FFD08A" },
  vessel: { ...DEEP, top: "#4A1020", bot: "#0A0206", glow: "#FF8A6B", glowAmt: 0.5, fog: "#14040A", near: 7, far: 30, rim: "#FFB4A6", rimI: 3 },
  off: { ...DEEP, top: "#46121C", bot: "#060204", glow: RED, glowAmt: 0.5, fog: "#200810", rim: "#FCA5A5" },
  twins: { ...LAB, glow: "#9CC8FF", glowAmt: 0.6 },
  ban: { ...LAB, top: "#3A1420", glow: RED, glowAmt: 0.55, fog: "#1A0810", rim: "#FCA5A5" },
  dawn: { ...LAB, top: "#1E2440", bot: "#07050A", glow: "#FFB45A", glowAmt: 0.8, fog: "#1A1418", near: 6, far: 24, floor: "#1E1814", key: "#FFC98A", keyI: 4, keyPos: [3, 3, 3], rim: "#9CC8FF", rimI: 2.6 },
};
function lookAt(t: number): Look {
  const k = sceneAt(Math.min(t, FILM_SECONDS - 0.01));
  if (k === 0) return t < 3.3 ? LOOKS.hook : t < 4.4 ? LOOKS.cell : LOOKS.helix;
  if (k === 1) return LOOKS.bact;
  if (k === 2) return t < 25.45 ? LOOKS.lab : LOOKS.cas;
  if (k === 3) return LOOKS.cas;
  if (k === 4) return LOOKS.repair;
  if (k === 5) return t < 56.6 ? LOOKS.medal : LOOKS.vessel;
  if (k === 6) return t < 70.9 ? LOOKS.off : t < 78.73 ? LOOKS.twins : LOOKS.ban;
  return LOOKS.dawn;
}

// ───────────────────────── camera: shot list in seconds (pose interpolation inside each span, hard cut between)
type Shot = { pos: V3; target: V3; fov: number };
type Sub = { t0: number; t1: number; a: Shot; b: Shot };
const sh = (pos: V3, target: V3, fov = 36): Shot => ({ pos, target, fov });
const cas9X = (t: number) => lerp(-5, 2, seg(t, 28.24, 36.3, ease.bioFlow));
const SUBS: Sub[] = [
  { t0: 0, t1: 3.3, a: sh([3.2, 1.6, 7.4], [0.5, 0.45, 0.2]), b: sh([2.4, 1.3, 6.2], [0.5, 0.45, 0.2]) },
  { t0: 3.3, t1: 4.4, a: sh([0.6, 0.6, 10.5], [0, 0.2, 0]), b: sh([0.3, 0.4, 8.0], [0, 0.15, 0]) },
  { t0: 4.4, t1: CUTS[1], a: sh([0.8, 0.9, 12.5], [0.4, 0.15, 0]), b: sh([0.2, 0.6, 11.0], [0.5, 0.1, 0]) },
  { t0: CUTS[1], t1: 13.0, a: sh([-3.0, 2.2, 13.5], [0, 0.25, 0]), b: sh([2.6, 1.2, 13.0], [0, 0.2, 0]) },
  { t0: 13.0, t1: CUTS[2], a: sh([2.2, 0.9, 11.4], [0.2, 0.1, 0.3]), b: sh([0.8, 0.5, 10.4], [0.1, 0.05, 0.3]) },
  { t0: CUTS[2], t1: 25.45, a: sh([1.0, 2.1, 3.7], [-0.2, 1.65, -0.7]), b: sh([0.5, 1.95, 3.3], [-0.2, 1.65, -0.7]) },
  { t0: 25.45, t1: CUTS[3], a: sh([1.4, 0.8, 14.5], [0, 0.1, 0]), b: sh([0.6, 0.5, 12.2], [0, 0.05, 0]) },
  { t0: CUTS[3], t1: 37.9, a: sh([-2.6, 1.7, 12.6], [-5, 0.1, 0]), b: sh([4.4, 1.3, 11.6], [2, 0.05, 0]) },
  { t0: 37.9, t1: CUTS[4], a: sh([3.4, 0.9, 12.8], [1.3, 0.05, 0]), b: sh([3.0, 0.7, 12.0], [1.3, 0.05, 0]) },
  { t0: CUTS[4], t1: CUTS[5], a: sh([3.4, -1.4, 14.0], [1.1, 0.6, 0]), b: sh([2.4, -1.1, 12.8], [0.6, 0.6, 0]) },
  { t0: CUTS[5], t1: 56.6, a: sh([-2.6, 0.9, 9.8], [0, 0.15, 0]), b: sh([2.2, 0.6, 9.4], [0, 0.15, 0]) },
  { t0: 56.6, t1: CUTS[6], a: sh([0.6, 0.5, 11.8], [0, 0.1, 0]), b: sh([-0.4, 0.4, 10.8], [0, 0.1, 0]) },
  { t0: CUTS[6], t1: 70.9, a: sh([0.4, 0.8, 11.2], [0.6, 0.1, 0]), b: sh([0.9, 0.6, 10.2], [0.8, 0.1, 0]) },
  { t0: 70.9, t1: 76.0, a: sh([0.6, 2.7, 5.4], [0, 0.8, 0]), b: sh([0.3, 2.4, 4.8], [0, 0.8, 0]) },
  { t0: 76.0, t1: CUTS[7], a: sh([1.2, 2.8, 6.0], [0, 1.0, -0.6]), b: sh([1.8, 3.2, 6.8], [0, 1.0, -0.6]) },
  { t0: CUTS[7], t1: FILM_SECONDS, a: sh([1.6, 2.2, 7.2], [0, 1.9, 0]), b: sh([0.8, 2.3, 7.6], [0, 1.9, 0]) },
];
const lv = (a: V3, b: V3, u: number): V3 => [lerp(a[0], b[0], u), lerp(a[1], b[1], u), lerp(a[2], b[2], u)];
function camAt(t: number): Shot {
  const ft = Math.min(t, FILM_SECONDS - 0.01);
  const s = SUBS.find((q) => ft >= q.t0 && ft < q.t1) ?? SUBS[SUBS.length - 1];
  const u = seg(ft, s.t0, s.t1, ease.smooth);
  if (s.t0 === CUTS[3]) {
    // tracking shot: rides with Cas9 along the helix
    const cx = cas9X(ft);
    return sh([cx + lerp(2.4, 2.0, u), lerp(1.7, 1.2, u), lerp(12.6, 11.4, u)], [cx - 0.1, 0.05, 0], 36);
  }
  return { pos: lv(s.a.pos, s.b.pos, u), target: lv(s.a.target, s.b.target, u), fov: lerp(s.a.fov, s.b.fov, u) };
}
// screen projection of a world point (1080×1920 layout px) for leaders and brackets
const PCAM = new THREE.PerspectiveCamera(36, 1080 / 1920, 0.1, 200);
function proj(s: Shot, p: V3): [number, number] {
  PCAM.fov = s.fov;
  PCAM.position.set(...s.pos);
  PCAM.up.set(0, 1, 0);
  PCAM.lookAt(...s.target);
  PCAM.updateProjectionMatrix();
  PCAM.updateMatrixWorld(true);
  const v = new THREE.Vector3(...p).project(PCAM);
  return [((v.x + 1) / 2) * 1080, ((1 - v.y) / 2) * 1920];
}

// ───────────────────────── c00 hook: human (10⁰ m) → cell (10⁻⁵ m) → helix with one wrong letter, Cas9 arrives
const Cell: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0.2, t * 0.25, 0]}>
    <mesh scale={2.1} geometry={nucGeo()} material={mat("#A9D8FF", { rough: 0.18, tr: 0.75, opacity: 0.55, cc: 1 })} />
    <mesh scale={0.85} geometry={nucGeo()} material={mat("#7C5CFF", { rough: 0.5, sheen: 0.8, emi: 0.15 })} castShadow />
    {Array.from({ length: 5 }, (_, i) => {
      const a = i * 1.26 + 0.3;
      return (
        <mesh key={i} position={[1.35 * Math.cos(a), 0.6 * Math.sin(a * 1.7), 1.35 * Math.sin(a)]} rotation={[a, 0, a * 0.6]} material={mat("#FF8A3D", { rough: 0.35, cc: 0.8 })}>
          <capsuleGeometry args={[0.16, 0.42, 6, 14]} />
        </mesh>
      );
    })}
    <mesh rotation={[1.2, 0.2, 0]} material={mat("#5EEAD4", { rough: 0.3, emi: 0.2 })}>
      <torusGeometry args={[1.25, 0.05, 10, 64]} />
    </mesh>
  </group>
);
const C00: React.FC<{ t: number }> = ({ t }) => {
  if (t < 3.3) {
    const blink = 0.5 + 0.5 * Math.sin(t * 6);
    return (
      <group rotation={[0.25, -0.35, 0.62]}>
        <group rotation={[t * 0.2, 0, 0]}>
          <Helix x0={-9} x1={9} seed={3} backbone="#C8D4E2" base={(i) => (i === 2 ? { c: [RED, RED], emi: 1.4 + 2.2 * blink } : { c: hash(i * 7) > 0.5 ? ["#5B7CFA", "#38BDF8"] : ["#7C5CFF", "#2DD4BF"] })} />
          <mesh position={[0.68, 0, 0]} scale={[0.3, 1.0, 1.0]}>
            <sphereGeometry args={[1, 32, 24]} />
            <meshBasicMaterial color={RED} transparent opacity={0.12 + 0.12 * blink} toneMapped={false} depthWrite={false} />
          </mesh>
        </group>
        <pointLight position={[0.68, 0, 1.4]} color={RED} intensity={4 + 6 * blink} distance={4} />
      </group>
    );
  }
  if (t < 4.4) return <Cell t={t} />;
  const blink = 0.5 + 0.5 * Math.sin(t * 7);
  const cx = lerp(4.2, 1.6, seg(t, 4.5, 7.2, ease.bioFlow));
  return (
    <group>
      <group rotation={[0.25, -0.35, 0.62]}>
        <group rotation={[t * 0.25, 0, 0]}>
          <Helix x0={-8} x1={8} seed={3} base={(i) => (i === 2 ? { c: [RED, RED], emi: 0.5 + 1.2 * blink } : undefined)} />
        </group>
        <pointLight position={[0.68, 0, 1.4]} color={RED} intensity={2 + 4 * blink} distance={4} />
      </group>
      <group position={[cx, 1.9, 0.8]} rotation={[0.1, -0.4, 0.2]} scale={0.62}>
        <Cas9 open={0.4} />
      </group>
    </group>
  );
};

// ───────────────────────── c01 bacterium + docking phage + CRISPR archive (10⁻⁶ m)
const PILI: [V3, V3][] = Array.from({ length: 16 }, (_, i) => {
  const a = i * 2.39996 + 0.4;
  const h = -1.9 + ((i * 0.618) % 1) * 3.8;
  const rr = h > 1.4 || h < -1.4 ? Math.sqrt(Math.max(0.05, 1.35 ** 2 - (Math.abs(h) - 1.4) ** 2)) : 1.35;
  const L = 0.45 + hash(i * 19) * 0.4;
  const n: V3 = [Math.cos(a), 0, Math.sin(a)];
  return [[n[0] * rr * 0.97, h, n[2] * rr * 0.97], [n[0] * (rr + L), h + (hash(i * 3) - 0.5) * 0.3, n[2] * (rr + L)]];
});
const FLAGELLUM = (() => {
  const pts: THREE.Vector3[] = [];
  for (let i = 0; i <= 60; i++) {
    const u = i / 60;
    pts.push(new THREE.Vector3(0.28 * Math.sin(u * 14) * u, -u * 1.6, 0.28 * Math.cos(u * 14) * u));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 120, 0.04, 8, false);
})();
const Bacterium: React.FC<{ t: number }> = ({ t }) => {
  const newOne = seg(t, 13.1, 14.0);
  return (
    <group>
      <mesh geometry={cellGeo()} material={mat("#A8C25A", { rough: 0.5, tr: 0.35, opacity: 0.82, sheen: 0.6, cc: 0.4 })} castShadow />
      <mesh scale={[0.82, 0.92, 0.82]} geometry={cellGeo()} material={mat("#3F6B2A", { rough: 0.7, opacity: 0.5 })} />
      {PILI.map((p, i) => (
        <Rod key={i} a={p[0]} b={p[1]} r={0.025} m={mat("#D9E7A8", { rough: 0.5 })} />
      ))}
      <group position={[0.1, -2.7, 0]} rotation={[0, t * 5, 0]}>
        <mesh geometry={FLAGELLUM} material={mat("#C9DB8C", { rough: 0.45 })} />
      </group>
      {/* CRISPR archive: repeats (pale) + spacers (coloured); the newest one is the virus piece (red) */}
      <group position={[0.1, -0.1, 1.2]} rotation={[0, 0, Math.PI / 2]}>
        {Array.from({ length: 7 }, (_, i) => {
          const x = -1.7 + i * 0.5;
          return (
            <group key={i}>
              <mesh position={[x, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat("#EEF2F7", { rough: 0.3 })}>
                <capsuleGeometry args={[0.1, 0.1, 4, 10]} />
              </mesh>
              <mesh position={[x + 0.25, 0, 0]} rotation={[0, 0, Math.PI / 2]} material={mat(["#F2B33D", "#8B6CF0", "#2BB3C9"][i % 3], { rough: 0.35, emi: 0.35 })}>
                <capsuleGeometry args={[0.13, 0.18, 4, 10]} />
              </mesh>
            </group>
          );
        })}
        {newOne > 0 ? (
          <mesh position={[lerp(3.2, 1.85, newOne), lerp(0.5, 0, newOne), 0]} rotation={[0, 0, Math.PI / 2]} scale={1 + 0.3 * (1 - newOne)} material={mat(RED, { rough: 0.3, emi: 0.9 })}>
            <capsuleGeometry args={[0.15, 0.22, 4, 10]} />
          </mesh>
        ) : null}
        <pointLight position={[0, 0.4, 0.8]} color="#FFB46B" intensity={2.4} distance={4} />
      </group>
    </group>
  );
};
const Phage: React.FC<{ t: number }> = ({ t }) => {
  const land = seg(t, 7.86, 12.1, ease.bioFlow);
  const lift = seg(t, 13.2, 14.0, ease.bioFlow);
  if (lift >= 1) return null;
  const pos: V3 = [lerp(1.5, 0.05, land), lerp(5.0, 3.0, land) + 0.4 * lift, lerp(0.6, 0.2, land)];
  const inject = seg(t, 12.1, 13.1);
  return (
    <group position={pos} rotation={[0, t * 0.3, lerp(-0.5, 0, land)]} scale={0.85 * (1 - lift)}>
      <mesh position={[0, 1.25, 0]} material={mat("#C7CDD8", { rough: 0.22, metal: 0.85, cc: 1 })} castShadow>
        <icosahedronGeometry args={[0.58, 0]} />
      </mesh>
      <mesh position={[0, 0.45, 0]} material={mat("#8A94A6", { rough: 0.45, metal: 0.6 })}>
        <cylinderGeometry args={[0.12, 0.12, 1.0, 16]} />
      </mesh>
      {[0.15, 0.35, 0.55, 0.75].map((y) => (
        <mesh key={y} position={[0, y, 0]} material={mat("#5C6678", { rough: 0.5, metal: 0.6 })}>
          <torusGeometry args={[0.13, 0.03, 8, 20]} />
        </mesh>
      ))}
      {Array.from({ length: 6 }, (_, i) => {
        const a = (i / 6) * Math.PI * 2;
        return <Rod key={i} a={[0, 0, 0]} b={[0.55 * Math.cos(a), -0.38, 0.55 * Math.sin(a)]} r={0.04} m={mat("#AEB6C4", { rough: 0.3, metal: 0.8 })} />;
      })}
      {inject > 0 && inject < 1 ? (
        <mesh position={[0, -0.4 - inject * 0.4, 0]} material={mat(RED, { emi: 1 })}>
          <capsuleGeometry args={[0.05, 0.6, 4, 8]} />
        </mesh>
      ) : null}
    </group>
  );
};
// lying diagonally so the long cell fills the 9:16 width under the title band
const BACT_POSE = { pos: [0, 0, 0] as V3, rot: [0, 0, Math.PI / 2 - 0.62] as V3, s: 0.62 };
const C01: React.FC<{ t: number }> = ({ t }) => (
  <group position={BACT_POSE.pos} rotation={BACT_POSE.rot} scale={BACT_POSE.s}>
    <Bacterium t={t} />
    <Phage t={t} />
  </group>
);

// ───────────────────────── c02 lab (two generic scientists, microscope) → dive into Cas9 (10⁻⁸ m)
const C02: React.FC<{ t: number }> = ({ t }) => {
  if (t < 25.45) {
    return (
      <group>
        <Floor color={LOOKS.lab.floor!} />
        <mesh position={[0.15, 0.92, -0.75]} receiveShadow castShadow>
          <boxGeometry args={[3.2, 0.08, 1.0]} />
          <meshStandardMaterial color="#C9CED6" roughness={0.35} metalness={0.1} />
        </mesh>
        {[-1.3, 1.6].map((x) => (
          <mesh key={x} position={[x, 0.45, -0.75]} castShadow>
            <boxGeometry args={[0.08, 0.9, 0.9]} />
            <meshStandardMaterial color="#8A94A6" roughness={0.4} metalness={0.7} />
          </mesh>
        ))}
        <group position={[0.35, 0.96, -0.8]} rotation={[0, -0.5, 0]}>
          <AssetModel id="research-microscope-77ce04" assetType="prop" size={0.75} ground />
        </group>
        <group position={[1.25, 0.96, -0.7]} rotation={[0, -0.3, 0]}>
          <AssetModel id="sample-tube-rack-3a32bd" assetType="prop" size={0.45} ground />
        </group>
        <Dish p={[-0.45, 0.97, -0.45]} s={0.22} />
        <group position={[-0.2, 1.65, -0.75]} rotation={[0.3, t * 0.4, Math.PI / 2]} scale={0.15}>
          <Helix x0={-3.4} x1={3.4} seed={6} backbone="#9CDCFF" base={() => ({ emi: 0.9 })} />
        </group>
        <pointLight position={[-0.2, 1.7, -0.3]} color="#7FC8FF" intensity={3} distance={3} />
      </group>
    );
  }
  const a = seg(t, 25.5, 27.2, ease.bioFlow);
  return (
    <group rotation={[0, lerp(-0.9, -0.2, a) + (t - 25.45) * 0.05, 0]} scale={lerp(0.6, 1, a)}>
      <Cas9 open={0.35} glow={seg(t, 26.4, 27.0)} />
    </group>
  );
};

// ───────────────────────── c03 Cas9 + guide RNA scan the helix, match, cut
const TARGET_X = 2.2;
const C03: React.FC<{ t: number }> = ({ t }) => {
  const cx = cas9X(t);
  const match = seg(t, 36.5, 36.9);
  const cut = Math.exp(-((t - 37.95) ** 2) * 30);
  return (
    <group>
      <Helix
        x0={-15} x1={15} R={0.62} seed={5}
        base={(i, x) => (Math.abs(x - TARGET_X) < 1.0 ? { c: match > 0.5 ? [GREEN, GREEN] : ["#F2B33D", "#2BB3C9"], emi: 0.1 + match * 0.6 } : undefined)}
      />
      <group position={[cx, 0, 0]} rotation={[0, -0.25, 0]}>
        <Cas9 open={0.15 - 0.15 * match} glow={seg(t, 30.8, 31.4) * (1 - seg(t, 35.8, 36.4)) + match} match={match} cut={cut} />
      </group>
      {cut > 0.02 ? <pointLight position={[TARGET_X, 0.4, 1.4]} color={RED} intensity={18 * cut} distance={6} /> : null}
    </group>
  );
};

// ───────────────────────── c04 cut ends (low diagonal), Cas9 drifts away, ligase joins, green template
const C04: React.FC<{ t: number }> = ({ t }) => {
  const gap = lerp(1.3, 0, seg(t, 44.2, 46.4, ease.bioFlow));
  const away = seg(t, 39.3, 43.6, ease.bioFlow);
  const lig = seg(t, 43.9, 44.8) * (1 - seg(t, 46.6, 47.2));
  const tpl = seg(t, 46.7, 48.6, ease.bioFlow);
  const fixed = seg(t, 48.4, 49.2);
  const baseFix = (i: number, x: number) => (Math.abs(x) < 1.5 && fixed > 0 ? { c: [GREEN, GREEN] as [string, string], emi: 0.3 * fixed } : undefined);
  return (
    <group rotation={[0, -0.55, 0.22]}>
      <group position={[-gap / 2, 0, 0]}>
        <Helix x0={-12} x1={-0.35} R={0.7} seed={8} base={baseFix} />
      </group>
      <group position={[gap / 2, 0, 0]}>
        <Helix x0={0.35} x1={12} R={0.7} seed={8} base={baseFix} />
      </group>
      <group position={[lerp(0.4, 0.8, away), lerp(1.4, 0.7, away), lerp(0.2, -2.4, away)]} rotation={[0, t * 0.15, 0.3]} scale={0.5}>
        <Cas9 open={0.6} glow={0.1} />
      </group>
      {lig > 0.01 ? (
        <group position={[0, lerp(-2.2, -0.2, seg(t, 43.9, 44.8)), 0.4]} scale={0.55 * lig}>
          <mesh geometry={lobeGeo()} material={mat("#2FBF8F", { rough: 0.4, sheen: 0.8, emi: 0.25 })} castShadow />
          <pointLight color={GREEN} intensity={6} distance={4} />
        </group>
      ) : null}
      {tpl > 0.01 ? (
        <group position={[0, lerp(3.2, 1.75, tpl), lerp(2.5, 0.3, tpl)]} scale={0.55}>
          <Helix x0={-2.6} x1={2.6} R={0.55} seed={2} backbone="#34D399" base={() => ({ c: [GREEN, "#A7F3D0"], emi: 0.35 })} />
        </group>
      ) : null}
    </group>
  );
};

// ───────────────────────── c05 Nobel medal → blood vessel: sickle vs normal cell
const Medal: React.FC<{ t: number }> = ({ t }) => (
  <group rotation={[0.12, -0.4 + (t - 52) * 0.1, 0]} position={[0, 0.2, 0]}>
    <mesh rotation={[Math.PI / 2, 0, 0]} material={mat(GOLD, { rough: 0.28, metal: 1, cc: 0.6 })} castShadow>
      <cylinderGeometry args={[1.7, 1.7, 0.2, 96]} />
    </mesh>
    <mesh material={mat("#FFD27A", { rough: 0.16, metal: 1 })}>
      <torusGeometry args={[1.7, 0.1, 18, 96]} />
    </mesh>
    <mesh position={[0, 0, 0.11]} material={mat("#C8952E", { rough: 0.55, metal: 1 })}>
      <circleGeometry args={[1.45, 72]} />
    </mesh>
    <group position={[0, 0, 0.2]} scale={0.32} rotation={[0, 0, 0.6]}>
      <Helix x0={-3.4} x1={3.4} seed={9} backbone="#FFE4A3" backMetal={1} base={() => ({ c: [GOLD, "#FFE4A3"] })} />
    </group>
    {/* ribbon */}
    <mesh position={[0, 2.35, -0.05]} material={mat("#1E3A8A", { rough: 0.6, sheen: 1 })}>
      <boxGeometry args={[0.9, 1.3, 0.04]} />
    </mesh>
  </group>
);
const DISC = (() => {
  const pts: THREE.Vector2[] = [];
  const prof = (r: number) => Math.sqrt(Math.max(0, 1 - r * r)) * (0.207 + 2.003 * r * r - 1.123 * r ** 4) * 0.55;
  for (let i = 0; i <= 24; i++) {
    const r = Math.sin((i / 24) * (Math.PI / 2));
    pts.push(new THREE.Vector2(r, prof(r) + 0.004));
  }
  for (let i = 24; i >= 0; i--) {
    const r = Math.sin((i / 24) * (Math.PI / 2));
    pts.push(new THREE.Vector2(r, -prof(r) - 0.004));
  }
  return new THREE.LatheGeometry(pts, 64);
})();
const CRESCENT = (() => {
  const s = new THREE.Shape();
  s.absarc(0, 0, 1, 1.008, Math.PI * 2 - 1.008, false);
  s.absarc(0.45, 0, 0.85, Math.PI * 2 - 1.473, 1.473, true);
  const g = new THREE.ExtrudeGeometry(s, { depth: 0.22, bevelEnabled: true, bevelThickness: 0.09, bevelSize: 0.07, bevelSegments: 5, curveSegments: 48 });
  g.center();
  return g;
})();
const FLOW = Array.from({ length: 16 }, (_, i) => ({ x0: hash(i * 5) * 34, y: (hash(i * 9) - 0.5) * 8, z: -6 - hash(i * 13) * 6, r: hash(i * 17) * 6 }));
const Vessel: React.FC<{ t: number }> = ({ t }) => {
  const u = seg(t, 64.6, 65.6, ease.smooth);
  const disc = (pos: V3, k: number, sc = 1) => (
    <group position={pos} rotation={[Math.PI / 2 - 0.5, 0, 0.15 * Math.sin(t * 0.6 + k)]} scale={1.05 * sc}>
      <mesh geometry={DISC} material={mat("#D7263D", { rough: 0.38, sheen: 0.9, cc: 0.5 })} castShadow />
    </group>
  );
  return (
    <group>
      <mesh rotation={[0, 0, Math.PI / 2]}>
        <cylinderGeometry args={[12, 12, 70, 64, 1, true]} />
        <meshStandardMaterial color="#5A1020" emissive="#2A060C" emissiveIntensity={0.35} roughness={0.75} side={THREE.BackSide} />
      </mesh>
      {Array.from({ length: 9 }, (_, i) => (
        <mesh key={"rib" + i} position={[-16 + i * 4, 0, 0]} rotation={[0, Math.PI / 2, 0]} material={mat("#8A1E30", { rough: 0.5, sheen: 0.6 })}>
          <torusGeometry args={[11.7, 0.35, 12, 96]} />
        </mesh>
      ))}
      {FLOW.map((c, i) => {
        const x = ((c.x0 + (t - 56) * 1.3) % 34) - 17;
        return (
          <group key={i} position={[x, c.y, c.z]} rotation={[c.r + t * 0.4, c.r, 0]} scale={0.6}>
            <mesh geometry={DISC} material={mat("#B91C3A", { rough: 0.45, sheen: 0.6 })} />
          </group>
        );
      })}
      {disc([-0.98, 0.3, 0.3], 0, 0.78)}
      {u < 1 ? (
        <group position={[0.98, 0.3, 0.3]} rotation={[0.25, 0.25 * Math.sin(t * 0.5), 0.5]} scale={0.8 * (1 - u)}>
          <mesh geometry={CRESCENT} material={mat("#7F1230", { rough: 0.75, sheen: 0.3 })} castShadow />
        </group>
      ) : null}
      {u > 0 ? disc([0.98, 0.3, 0.3], 1, 0.78 * u) : null}
      <pointLight position={[-1.8, 2.4, 3.6]} color="#FFE1C4" intensity={14} distance={10} />
      <pointLight position={[2.2, -1, 2.6]} color="#FDA4AF" intensity={5} distance={7} />
    </group>
  );
};
const C05: React.FC<{ t: number }> = ({ t }) => (t < 56.6 ? <Medal t={t} /> : <Vessel t={t} />);

// ───────────────────────── c06 off-target cut → twins 2018 (generic GLB kids) → generations → banned
const OFF_X = 1.0;
const OffTarget: React.FC<{ t: number }> = ({ t }) => {
  const x = seg(t, 69.2, 69.7);
  return (
    <group rotation={[0.15, -0.3, 0.35]}>
      <Helix x0={-9} x1={9} seed={11} base={(i, bx) => (Math.abs(bx - OFF_X) < 0.4 ? { c: [RED, RED], emi: 0.6 } : undefined)} />
      <group position={[OFF_X - 0.2, 1.7, 0.4]} scale={0.6} rotation={[0, -0.3, 0]}>
        <Cas9 open={0.2} cut={Math.exp(-((t - 69.9) ** 2) * 30)} />
      </group>
      {x > 0 ? (
        <group position={[OFF_X, 0, 1.4]} scale={x}>
          <Rod a={[-0.8, -0.8, 0]} b={[0.8, 0.8, 0]} r={0.13} m={mat(RED, { emi: 0.9, rough: 0.3 })} />
          <Rod a={[-0.8, 0.8, 0]} b={[0.8, -0.8, 0]} r={0.13} m={mat(RED, { emi: 0.9, rough: 0.3 })} />
        </group>
      ) : null}
    </group>
  );
};
const Dish: React.FC<{ p: V3; s?: number }> = ({ p, s = 1 }) => (
  <group position={p} scale={s}>
    <mesh position={[0, 0.06, 0]} material={mat("#DCEBFA", { rough: 0.05, tr: 0.92, cc: 1 })} castShadow receiveShadow>
      <cylinderGeometry args={[1.45, 1.45, 0.12, 96]} />
    </mesh>
    <mesh position={[0, 0.2, 0]} rotation={[Math.PI / 2, 0, 0]} material={mat("#E8F4FF", { rough: 0.05, tr: 0.9, cc: 1 })}>
      <torusGeometry args={[1.45, 0.035, 10, 96]} />
    </mesh>
    <mesh position={[0, 0.2, 0]} rotation={[-Math.PI / 2, 0, 0]} material={mat("#FFC9A8", { rough: 0.15, tr: 0.6, opacity: 0.55 })}>
      <circleGeometry args={[1.4, 72]} />
    </mesh>
  </group>
);
const CELL8: V3[] = [-1, 1].flatMap((x) => [-1, 1].flatMap((y) => [-1, 1].map((z) => [x * 0.1, y * 0.1, z * 0.1] as V3)));
const Embryo: React.FC<{ p: V3; t: number; edit: number; s?: number }> = ({ p, t, edit, s = 1 }) => (
  <group position={p} scale={s} rotation={[0.3, t * 0.2, 0]}>
    <mesh material={mat("#E8F4FF", { rough: 0.12, opacity: 0.28, cc: 1 })}>
      <sphereGeometry args={[0.36, 48, 32]} />
    </mesh>
    <mesh material={fres("#BFE3FF", 1.2)} scale={1.02}>
      <sphereGeometry args={[0.36, 48, 32]} />
    </mesh>
    {CELL8.map((c, i) => (
      <mesh key={i} position={c} material={mat(i === 0 && edit > 0.5 ? "#FF6B6B" : "#FFB48A", { rough: 0.35, sheen: 0.8, tr: 0.25, emi: i === 0 ? edit * 0.8 : 0.05 })}>
        <sphereGeometry args={[0.135, 24, 16]} />
      </mesh>
    ))}
  </group>
);
const EMB: V3[] = [[-0.42, 0.45, 0.25], [0.42, 0.45, -0.25]];
const Twins: React.FC<{ t: number }> = ({ t }) => {
  const ban = seg(t, 78.8, 79.4);
  const c1 = Math.exp(-((t - 72.6) ** 2) * 30);
  const c2 = Math.exp(-((t - 74.4) ** 2) * 30);
  const mv = seg(t, 73.0, 74.0, ease.bioFlow);
  const casOut = seg(t, 75.0, 76.0, ease.bioFlow);
  const cx = lerp(EMB[0][0], EMB[1][0], mv);
  const cz = lerp(EMB[0][2], EMB[1][2], mv);
  return (
    <group>
      <Floor color={(t < 78.73 ? LOOKS.twins : LOOKS.ban).floor!} rough={0.5} />
      <Dish p={[0, 0, 0]} s={0.8} />
      <Embryo p={EMB[0]} t={t} edit={seg(t, 72.5, 72.8)} />
      <Embryo p={EMB[1]} t={t + 1.3} edit={seg(t, 74.3, 74.6)} />
      {casOut < 1 ? (
        <group position={[cx, lerp(1.0, 2.4, casOut), lerp(cz + 0.3, -0.6, casOut)]} rotation={[0.4, -0.3, 0.2]} scale={0.14 * (1 - casOut)}>
          <Cas9 open={0.25} glow={0.5} cut={Math.max(c1, c2)} />
        </group>
      ) : null}
      {c1 + c2 > 0.02 ? <pointLight position={[cx, 0.9, cz + 0.4]} color={RED} intensity={10 * (c1 + c2)} distance={3} /> : null}
      {/* fogged midground: real lab props behind the dish */}
      <group position={[-1.2, 0, -2.8]} rotation={[0, 0.5, 0]}>
        <AssetModel id="research-microscope-77ce04" assetType="prop" size={1.6} ground />
      </group>
      <group position={[1.3, 0, -3.2]} rotation={[0, -0.4, 0]}>
        <AssetModel id="sample-tube-rack-3a32bd" assetType="prop" size={1.0} ground />
      </group>
      {/* inherited edit: 2 then 4 descendants, each carrying the red mark */}
      {[[-0.5, 0.5], [-0.9, -0.3, 0.3, 0.9]].map((row, r) =>
        row.map((x, i) => {
          const s = seg(t, 76.3 + r * 0.6 + i * 0.1, 76.9 + r * 0.6 + i * 0.1, ease.smooth);
          return s > 0.01 ? <Embryo key={r + "-" + i} p={[x, 1.25 + r * 0.75, -0.7 - r * 0.5]} t={t + i} edit={1} s={0.55 * s} /> : null;
        }),
      )}
      {ban > 0.01 ? (
        <mesh rotation={[-Math.PI / 2, 0, t * 0.3]} position={[0, 0.03, 0]} scale={ban}>
          <torusGeometry args={[1.45, 0.05, 10, 128]} />
          <meshStandardMaterial color={RED} emissive={RED} emissiveIntensity={1.4} toneMapped={false} />
        </mesh>
      ) : null}
    </group>
  );
};
const C06: React.FC<{ t: number }> = ({ t }) => (t < 70.9 ? <OffTarget t={t} /> : <Twins t={t} />);

// ───────────────────────── c07 payoff: golden helix + scientist at dawn
const C07: React.FC<{ t: number }> = ({ t }) => (
  <group>
    <Floor color={LOOKS.dawn.floor!} rough={0.55} />
    <group position={[0, 1.55, -0.2]} rotation={[0, t * 0.3, Math.PI / 2]} scale={0.3}>
      <Helix x0={-3.4} x1={3.4} seed={4} backbone="#FFD27A" backMetal={1} />
    </group>
    <mesh position={[0, 0.04, -0.2]} material={mat("#3B2A22", { rough: 0.3, metal: 0.6 })} receiveShadow castShadow>
      <cylinderGeometry args={[0.55, 0.62, 0.08, 48]} />
    </mesh>
    <group position={[-0.6, 2.35 + 0.06 * Math.sin(t * 1.2), 0.6]} rotation={[0.2, 0.5 + 0.1 * Math.sin(t * 0.5), 0.25]} scale={0.2}>
      <Cas9 open={0.35} glow={0.4} />
    </group>
    <pointLight position={[0, 1.4, 0.9]} color="#FFD08A" intensity={5} distance={5} />
    <pointLight position={[0, 2.2, -2.5]} color="#FF9A4D" intensity={12} distance={8} />
  </group>
);

const SCENES = [C00, C01, C02, C03, C04, C05, C06, C07];

// ───────────────────────── measuring brackets (orange, with end ticks; projected from world points)
type Meas = { at: number; to: number; top: V3; bot: V3; label: string };
const MEAS: Meas[] = [
  { at: 3.45, to: 4.4, top: [-2.35, 2.0, 0], bot: [-2.35, -2.0, 0], label: "10 µm" },
  { at: 61.6, to: 64.5, top: [-1.95, 1.1, 0.3], bot: [-1.95, -0.5, 0.3], label: "8 µm" },
  { at: 71.3, to: 76.0, top: [-0.85, 0.81, 0.25], bot: [-0.85, 0.09, 0.25], label: "0,1 mm" },
];
const Bracket: React.FC<{ t: number; shot: Shot }> = ({ t, shot }) => {
  const m = MEAS.find((q) => t >= q.at && t < q.to);
  if (!m) return null;
  const o = Math.min(seg(t, m.at, m.at + 0.3), 1 - seg(t, m.to - 0.2, m.to));
  const [x1, y1] = proj(shot, m.top);
  const [x2, y2] = proj(shot, m.bot);
  const x = Math.min(x1, x2);
  const grow = seg(t, m.at, m.at + 0.5, ease.smooth);
  const yb = lerp(y1, y2, grow);
  return (
    <svg data-layout-ignore width="100%" height="100%" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0, opacity: o }}>
      <line x1={x} y1={y1} x2={x} y2={yb} stroke={ORANGE} strokeWidth={5} />
      <line x1={x - 16} y1={y1} x2={x + 16} y2={y1} stroke={ORANGE} strokeWidth={5} />
      <line x1={x - 16} y1={yb} x2={x + 16} y2={yb} stroke={ORANGE} strokeWidth={5} />
      <text x={x - 18} y={(y1 + y2) / 2} transform={`rotate(-90 ${x - 18} ${(y1 + y2) / 2})`} textAnchor="middle" fill={ORANGE} fontFamily="Manrope, sans-serif" fontWeight={800} fontSize={38} stroke="rgba(0,0,0,0.75)" strokeWidth={6} paintOrder="stroke">
        {m.label}
      </text>
    </svg>
  );
};

// ───────────────────────── HUD: big kinetic callouts (white titles) + glass cards (orange bar, scale row, leader to subject)
const PLATE = "rgba(9,14,24,0.86)";
type Call = { at: number; to: number; text: string; size?: number; sub?: string; subColor?: string };
const CALLS: Call[] = [
  { at: 0.19, to: 3.9, text: "1 HURUF SALAH", size: 100, sub: "BISA SAKIT SEUMUR HIDUP", subColor: "#FF8A8A" },
  { at: 8.08, to: 11.3, text: "CRISPR", size: 130, sub: "SISTEM KEKEBALAN BAKTERI" },
  { at: 18.6, to: 20.1, text: "2007", size: 150, sub: "BUKTI DILAPORKAN" },
  { at: 20.6, to: 25.3, text: "2012", size: 150, sub: "CHARPENTIER · DOUDNA" },
  { at: 32.91, to: 35.8, text: "20 HURUF", size: 120, sub: "RNA PEMANDU" },
  { at: 37.91, to: 39.0, text: "POTONG!", size: 120, subColor: RED },
  { at: 52.5, to: 56.5, text: "2020", size: 150, sub: "NOBEL KIMIA" },
  { at: 56.69, to: 61.3, text: "DES 2023", size: 120, sub: "CASGEVY · TERAPI PERTAMA" },
  { at: 70.6, to: 76.0, text: "2018", size: 150, sub: "BAYI KEMBAR · DUNIA MARAH", subColor: "#FF8A8A" },
  { at: 82.35, to: 85.4, text: "BUKAN TOMBOL HAPUS", size: 84 },
  { at: 90.5, to: 93.1, text: "Ikuti AUDIRA", size: 100, sub: "SAINS DI BALIK BERITA" },
];
const Callout: React.FC<{ c: Call; t: number }> = ({ c, t }) => {
  const inn = seg(t, c.at, c.at + 0.28, ease.smooth);
  const out = 1 - seg(t, c.to - 0.25, c.to, ease.smooth);
  const o = Math.min(inn, out);
  if (o <= 0.01) return null;
  const y = 380;
  const fs = Math.min(c.size ?? 60, 860 / (c.text.length * 0.72));
  const s = lerp(0.72, 1, ease.smooth(inn)) * (1 + 0.04 * Math.exp(-((t - c.at - 0.3) ** 2) * 40));
  return (
    <AbsoluteFill style={{ transform: `scale(${s})`, transformOrigin: `50% ${(y / 1920) * 100}%` }}>
      <SafeLabel x={540} y={y} align="center" size={fs} color="#ffffff" weight={900} plate={PLATE} opacity={o} letterSpacing={2} maxWidth={940} style={{ borderBottom: `8px solid ${ORANGE}` }}>
        {c.text}
      </SafeLabel>
      {c.sub ? (
        <SafeLabel x={540} y={y + fs * 1.2 + 62} align="center" size={42} color={c.subColor ?? ORANGE} weight={800} plate={PLATE} opacity={o} letterSpacing={3}>
          {c.sub}
        </SafeLabel>
      ) : null}
    </AbsoluteFill>
  );
};
type Card = { at: number; to: number; title: string; scale: string; anchor?: (t: number) => V3; bar?: string };
const cas9At = (t: number): V3 => [cas9X(t) - 0.1, 0.3, 0.6];
const CARDS: Card[] = [
  { at: 4.21, to: 7.5, title: "AUDIRA · GUNTING GEN", scale: "DNA · 2 nm · 10⁻⁹ m", anchor: (t) => [lerp(4.2, 1.6, seg(t, 4.5, 7.2, ease.bioFlow)), 1.9, 0.8] },
  { at: 11.5, to: 12.9, title: "BAKTERI", scale: "≈ 2 µm · 10⁻⁶ m", anchor: () => [0.6, 0.5, 0.8] },
  { at: 13.0, to: 17.3, title: "DNA VIRUS DISIMPAN", scale: "ARSIP CRISPR · 10⁻⁸ m", anchor: () => [0.05, 0.05, 0.75] },
  { at: 25.91, to: 28.0, title: "ENZIM Cas9", scale: "≈ 10 nm · 10⁻⁸ m", anchor: () => [0, 1.1, 0.8] },
  { at: 28.15, to: 30.75, title: "Cas9 · ENZIM GUNTING", scale: "≈ 10 nm · 10⁻⁸ m", anchor: (t) => cas9At(t) },
  { at: 30.85, to: 32.8, title: "RNA PEMANDU", scale: "PENUNJUK ALAMAT DI DNA", anchor: (t) => [cas9X(t), 0.62, 0.95] },
  { at: 36.6, to: 37.85, title: "COCOK PERSIS", scale: "TARGET DITEMUKAN", anchor: () => [TARGET_X, 0, 0.6], bar: GREEN },
  { at: 39.1, to: 40.9, title: "DNA TERPOTONG", scale: "2 nm · 10⁻⁹ m", anchor: () => [0, 0, 0.3], bar: RED },
  { at: 40.99, to: 43.8, title: "Cas9 TIDAK MENEMPEL", scale: "LEPAS SETELAH MEMOTONG", anchor: (t) => { const a = seg(t, 39.3, 43.6, ease.bioFlow); return [lerp(0.4, 0.8, a) * 0.85 - lerp(0.2, -2.4, a) * 0.52, lerp(1.4, 0.7, a), lerp(0.4, 0.8, a) * 0.52 + lerp(0.2, -2.4, a) * 0.85]; } },
  { at: 43.9, to: 46.6, title: "SEL MENYAMBUNG SENDIRI", scale: "ENZIM PENYAMBUNG", anchor: () => [0, -0.2, 0.4], bar: GREEN },
  { at: 46.68, to: 51.9, title: "CETAKAN DNA BARU", scale: "HURUF BENAR DISALIN", anchor: () => [0, 1.6, 0.4], bar: GREEN },
  { at: 61.5, to: 64.5, title: "SEL SABIT", scale: "SEL DARAH · 8 µm · 10⁻⁵ m", anchor: () => [0.98, 0.3, 0.3], bar: RED },
  { at: 64.68, to: 68.0, title: "HEMOGLOBIN JANIN", scale: "SEL KEMBALI BULAT", anchor: () => [0.98, 0.3, 0.3], bar: GREEN },
  { at: 69.03, to: 70.5, title: "SALAH POTONG", scale: "TITIK YANG KELIRU", anchor: () => [1.25, 0.2, 1.6], bar: RED },
  { at: 76.19, to: 78.6, title: "DIWARISKAN KE ANAK CUCU", scale: "GENERASI BERIKUTNYA", anchor: () => [0, 2.0, -1.2] },
  { at: 78.73, to: 82.0, title: "BANYAK NEGARA MELARANG", scale: "EDIT GEN EMBRIO MANUSIA", anchor: () => [0, 0.6, 0], bar: RED },
  { at: 85.5, to: 90.3, title: "GUNTING TEPAT", scale: "TANGAN HATI-HATI", anchor: () => [-0.6, 2.35, 0.6] },
];
const CARD_X = 70;
const CARD_Y = 400;
const CardView: React.FC<{ c: Card; t: number; shot: Shot }> = ({ c, t, shot }) => {
  const o = Math.min(seg(t, c.at, c.at + 0.3), 1 - seg(t, c.to - 0.25, c.to));
  if (o <= 0.01) return null;
  const slide = lerp(-40, 0, ease.smooth(seg(t, c.at, c.at + 0.35)));
  const bar = c.bar ?? ORANGE;
  const a = c.anchor ? proj(shot, c.anchor(t)) : null;
  const ly0 = CARD_Y + 190;
  const lx0 = CARD_X + 60;
  return (
    <AbsoluteFill style={{ opacity: o, transform: `translateX(${slide}px)` }}>
      <SafeLabel x={CARD_X} y={CARD_Y} align="left" size={52} color="#ffffff" weight={900} plate={PLATE} letterSpacing={1} maxWidth={760} style={{ borderLeft: `10px solid ${bar}` }}>
        {c.title}
      </SafeLabel>
      <SafeLabel x={CARD_X} y={CARD_Y + 98} align="left" size={38} color={bar === ORANGE ? ORANGE : bar} weight={800} plate={PLATE} letterSpacing={2} maxWidth={760} style={{ borderLeft: `10px solid ${bar}` }}>
        {c.scale}
      </SafeLabel>
      {a && a[1] > ly0 + 40 && a[1] < 1250 ? (
        <svg data-layout-ignore width="100%" height="100%" viewBox="0 0 1080 1920" style={{ position: "absolute", inset: 0 }}>
          <polyline points={`${lx0},${ly0} ${lx0},${ly0 + 30} ${a[0]},${a[1]}`} fill="none" stroke={bar} strokeWidth={4} strokeDasharray={`${1400 * seg(t, c.at + 0.1, c.at + 0.5)} 1400`} />
          <circle cx={a[0]} cy={a[1]} r={11} fill={bar} stroke="#ffffff" strokeWidth={3} opacity={seg(t, c.at + 0.4, c.at + 0.55)} />
        </svg>
      ) : null}
    </AbsoluteFill>
  );
};

// foreground motes (blurred, near the frame edges) for depth in the micro beats
const MOTES = Array.from({ length: 6 }, (_, i) => ({ x: [70, 1010, 120, 980, 60, 1000][i], y: 300 + i * 190 + hash(i) * 80, r: 50 + hash(i * 7) * 90, sp: 6 + hash(i * 3) * 10 }));
const Motes: React.FC<{ t: number; color: string }> = ({ t, color }) => (
  <AbsoluteFill data-layout-ignore style={{ pointerEvents: "none" }}>
    {MOTES.map((m, i) => (
      <div
        key={i}
        data-layout-ignore
        style={{
          position: "absolute", left: `${((m.x - m.r) / 1080) * 100}%`, top: `${((m.y - m.r - ((t * m.sp) % 160)) / 1920) * 100}%`, width: `${((m.r * 2) / 1080) * 100}%`, aspectRatio: "1", borderRadius: "50%",
          background: `radial-gradient(circle, ${color}55 0%, ${color}00 70%)`, filter: "blur(14px)",
        }}
      />
    ))}
  </AbsoluteFill>
);

const Flash: React.FC<{ t: number }> = ({ t }) => {
  const w = Math.max(Math.exp(-((t - 25.45) ** 2) * 40), Math.exp(-((t - 3.3) ** 2) * 60) * 0.7);
  const r = Math.max(Math.exp(-((t - 37.95) ** 2) * 80), Math.exp(-((t - 69.9) ** 2) * 80)) * 0.4;
  return (
    <>
      {w > 0.01 ? <AbsoluteFill data-layout-ignore style={{ background: "#eaf6ff", opacity: w }} /> : null}
      {r > 0.01 ? <AbsoluteFill data-layout-ignore style={{ background: RED, opacity: r, mixBlendMode: "screen" }} /> : null}
    </>
  );
};

// ───────────────────────── film
export const EP28Film: React.FC<{ cover?: boolean }> = ({ cover = false }) => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  const t = cover ? COVER_T : frame / fps;
  const ft = Math.min(t, FILM_SECONDS - 0.01);
  const Scene = SCENES[sceneAt(ft)];
  const shot = camAt(t);
  const L = lookAt(ft);
  return (
    <>
      {!cover ? <Voiceover src="audio/vo.wav" offset={0} /> : null}
      <FilmScene frame={frame} shot={shot} background={L.bot} profile={COLOR_PROFILES.APPLE_STUDIO_CLEAN} hdri="studio" exposure={1} envIntensity={0.55} near={0.1} far={200}>
        <fog attach="fog" args={[L.fog, L.near, L.far]} />
        <Backdrop look={L} shot={shot} />
        <KeyLight extent={8} keyPos={L.keyPos} keyColor={L.key} keyIntensity={L.keyI} fill={L.fill} fillColor={L.fillColor} rim={L.rim} rimIntensity={L.rimI} />
        <ambientLight intensity={L.amb} color={L.fillColor} />
        {L.micro ? <Dust t={t} color={L.glow} /> : null}
        <Scene t={ft} />
      </FilmScene>
      <AbsoluteFill style={{ pointerEvents: "none" }}>
        {ft < FILM_SECONDS - 0.02 ? <AbsoluteFill data-layout-ignore style={{ background: "radial-gradient(ellipse 75% 60% at 50% 48%, rgba(0,0,0,0) 55%, rgba(0,0,0,0.38) 100%)" }} /> : null}
        {L.micro && ft < FILM_SECONDS - 0.02 ? <Motes t={t} color={L.glow} /> : null}
        {ft < FILM_SECONDS - 0.02 ? <Bracket t={ft} shot={shot} /> : null}
        {cover ? (
          <>
            <SafeLabel x={540} y={380} align="center" size={92} color="#ffffff" weight={900} plate={PLATE} letterSpacing={2} style={{ borderBottom: `8px solid ${ORANGE}` }}>
              1 HURUF SALAH
            </SafeLabel>
            <SafeLabel x={540} y={552} align="center" size={42} color="#FF8A8A" weight={800} plate={PLATE} letterSpacing={3}>
              BISA SAKIT SEUMUR HIDUP
            </SafeLabel>
          </>
        ) : ft < FILM_SECONDS - 0.02 ? (
          <>
            <Flash t={t} />
            {CALLS.map((c, i) => (
              <Callout key={i} c={c} t={t} />
            ))}
            {CARDS.map((c, i) => (
              <CardView key={i} c={c} t={t} shot={shot} />
            ))}
            <Subtitle words={WORDS} frame={frame} fps={fps} maxWords={4} size={56} activeColor={ORANGE} baseColor="#ffffff" plate="rgba(0,0,0,0.92)" position={1300} />
          </>
        ) : null}
        {!cover ? (
          <>
            <AudiraSignature seed="EP28_CARA_KERJA_CRISPR_MENGGUNTING_DAN_MENEMP" code="SAINS" outroSeconds={OUTRO_SECONDS} scale={1.2} />
            <AudiraOutro seconds={OUTRO_SECONDS} code="SAINS" />
          </>
        ) : null}
      </AbsoluteFill>
    </>
  );
};
