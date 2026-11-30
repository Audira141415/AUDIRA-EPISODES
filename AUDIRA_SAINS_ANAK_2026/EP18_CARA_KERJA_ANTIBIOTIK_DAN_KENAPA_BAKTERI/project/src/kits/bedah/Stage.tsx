// Stage — daylight, sky and the finishing chain of a BEDAH shot.
//
// The look is "real building site on a clear day": one hard sun with crisp shadows, a blue sky bounce, a deep blue
// sky dome with drifting cumulus, light aerial haze, contact shadows from ambient occlusion and a punchy grade.
// Chain: MSAA scene → NaN guard → GTAO → (depth of field for inserts) → faint bloom → neutral tone map → grade.

import React, { useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import {
  BackSide, Color, DirectionalLight, FogExp2, HalfFloatType, HemisphereLight, Mesh, NeutralToneMapping, Object3D,
  PerspectiveCamera, ShaderMaterial, SphereGeometry, Vector2, Vector3, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { Shot, V3 } from "./cam.ts";

/** Render layer for rain and other see-through effects: the camera draws it, the depth-based passes (AO, DOF) skip it. */
export const FX_LAYER = 1;

export type Look = {
  /** direction TOWARD the sun */
  sun: { dir: V3; color: string; intensity: number };
  hemi: { sky: string; ground: string; intensity: number };
  fog: { color: string; density: number };
  sky: { zenith: string; horizon: string; cover: number; cloud: string; shade: string; drift: number };
  exposure: number;
  bloom: number;
  ao: number;
  grade: { contrast: number; sat: number; vignette: number; grain: number; tint: string };
};

const C = (x: string) => new Color(x);
const mixC = (a: string, b: string, t: number) => "#" + C(a).lerp(C(b), t).getHexString();
const m = (a: number, b: number, t: number) => a + (b - a) * t;
const m3 = (a: V3, b: V3, t: number): V3 => [m(a[0], b[0], t), m(a[1], b[1], t), m(a[2], b[2], t)];

/** Blend two looks (weather changing inside a shot). */
export const mixLook = (a: Look, b: Look, t: number): Look => {
  if (t <= 0) return a;
  if (t >= 1) return b;
  return {
    sun: { dir: m3(a.sun.dir, b.sun.dir, t), color: mixC(a.sun.color, b.sun.color, t), intensity: m(a.sun.intensity, b.sun.intensity, t) },
    hemi: { sky: mixC(a.hemi.sky, b.hemi.sky, t), ground: mixC(a.hemi.ground, b.hemi.ground, t), intensity: m(a.hemi.intensity, b.hemi.intensity, t) },
    fog: { color: mixC(a.fog.color, b.fog.color, t), density: m(a.fog.density, b.fog.density, t) },
    sky: {
      zenith: mixC(a.sky.zenith, b.sky.zenith, t), horizon: mixC(a.sky.horizon, b.sky.horizon, t), cover: m(a.sky.cover, b.sky.cover, t),
      cloud: mixC(a.sky.cloud, b.sky.cloud, t), shade: mixC(a.sky.shade, b.sky.shade, t), drift: m(a.sky.drift, b.sky.drift, t),
    },
    exposure: m(a.exposure, b.exposure, t),
    bloom: m(a.bloom, b.bloom, t),
    ao: m(a.ao, b.ao, t),
    grade: {
      contrast: m(a.grade.contrast, b.grade.contrast, t), sat: m(a.grade.sat, b.grade.sat, t), vignette: m(a.grade.vignette, b.grade.vignette, t),
      grain: m(a.grade.grain, b.grade.grain, t), tint: mixC(a.grade.tint, b.grade.tint, t),
    },
  };
};

/** Clear tropical late morning: the house look. */
export const DAY: Look = {
  sun: { dir: [-0.5, 0.78, 0.42], color: "#fff2dc", intensity: 3.1 },
  hemi: { sky: "#e3e9f6", ground: "#b59877", intensity: 1.55 },
  fog: { color: "#a9c8ee", density: 0.0045 },
  sky: { zenith: "#05287e", horizon: "#6ea4e4", cover: 0.43, cloud: "#ffffff", shade: "#a3b4d0", drift: 1 },
  exposure: 0.95,
  bloom: 0.1,
  ao: 1,
  grade: { contrast: 0.24, sat: 1.04, vignette: 0.1, grain: 0.005, tint: "#ffffff" },
};

/** Rain: sun gone, grey ceiling, cool flat light. */
export const RAIN: Look = {
  sun: { dir: [-0.5, 0.78, 0.42], color: "#dfe6f0", intensity: 0.9 },
  hemi: { sky: "#cfd8e4", ground: "#8d867c", intensity: 2.7 },
  fog: { color: "#a3aebb", density: 0.012 },
  sky: { zenith: "#66758a", horizon: "#a3afbe", cover: 0.98, cloud: "#b4bdc9", shade: "#6c7684", drift: 2.4 },
  exposure: 1.0,
  bloom: 0.05,
  ao: 1,
  grade: { contrast: 0.2, sat: 0.86, vignette: 0.2, grain: 0.005, tint: "#eef3ff" },
};

// ---------------------------------------------------------------- sky dome with cumulus
const SkyShader = {
  uniforms: {
    uZenith: { value: new Color() }, uHorizon: { value: new Color() }, uSunDir: { value: new Vector3(0, 1, 0) },
    uCover: { value: 0.5 }, uCloud: { value: new Color() }, uShade: { value: new Color() }, uTime: { value: 0 },
  },
  vertexShader: /* glsl */ `varying vec3 vDir; void main(){ vDir = normalize(position); vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0); gl_Position = p.xyww; }`,
  fragmentShader: /* glsl */ `
    precision highp float;
    uniform vec3 uZenith; uniform vec3 uHorizon; uniform vec3 uSunDir; uniform float uCover; uniform vec3 uCloud; uniform vec3 uShade; uniform float uTime;
    varying vec3 vDir;
    float hash(vec2 p){ vec3 q = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973)); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
    float vn(vec2 p){ vec2 i = floor(p), f = fract(p); vec2 u = f * f * (3.0 - 2.0 * f);
      return mix(mix(hash(i), hash(i + vec2(1, 0)), u.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), u.x), u.y); }
    float fbm(vec2 p){ float a = 0.5, s = 0.0; for (int i = 0; i < 5; i++){ s += a * vn(p); p = p * 2.03 + vec2(17.1, 9.2); a *= 0.5; } return s; }
    // puffy: big soft masses with rounded billows carved on their edges
    float dens(vec2 p){
      float base = 0.58 * vn(p * vec2(0.5, 0.62)) + 0.30 * vn(p * 1.05 + 7.3) + 0.12 * vn(p * 2.3 + 3.1);
      float bil = 0.0, a = 0.5; vec2 q = p * 2.6;
      for (int i = 0; i < 4; i++){ bil += a * abs(2.0 * vn(q) - 1.0); q = q * 2.07 + vec2(3.7, 1.3); a *= 0.5; }
      return base - bil * 0.24 + 0.07;
    }
    void main(){
      vec3 d = normalize(vDir);
      float h = max(d.y, 0.0);
      vec3 c = mix(uHorizon, uZenith, 1.0 - exp(-h * 4.2));
      // warm, bright haze band right at the horizon
      c = mix(c, uHorizon * 1.08 + vec3(0.04, 0.03, 0.0), exp(-h * 14.0) * 0.7);
      vec3 s = normalize(uSunDir);
      float cs = max(dot(d, s), 0.0);
      c += vec3(1.0, 0.96, 0.88) * (0.10 * pow(cs, 8.0) + 0.5 * pow(cs, 200.0));
      if (d.y > 0.0) {
        vec2 p = d.xz / (d.y + 0.34) * 2.5 + vec2(uTime * 0.012, uTime * 0.004);
        float n = dens(p);
        float cov = 1.0 - uCover;
        float a = smoothstep(cov, cov + 0.09, n);
        if (a > 0.0) {
          vec2 toSun = normalize(s.xz + vec2(1e-4)) * 0.3;
          float lit = n - dens(p + toSun);
          float light = clamp(0.7 + lit * 3.2, 0.0, 1.0);
          // thick cores go grey underneath
          float core = smoothstep(cov + 0.1, cov + 0.3, n);
          vec3 cc = mix(uShade, uCloud, light) * mix(1.0, 0.8, core);
          a *= smoothstep(0.015, 0.16, d.y);
          c = mix(c, cc, a * 0.97);
        }
      }
      gl_FragColor = vec4(c, 1.0);
    }`,
};

// ---------------------------------------------------------------- grade
const GradeShader = {
  uniforms: {
    tDiffuse: { value: null }, uTime: { value: 0 }, uRes: { value: new Vector2(1080, 1920) }, uTint: { value: new Color("#fff") },
    uContrast: { value: 0.2 }, uSat: { value: 1.1 }, uVignette: { value: 0.15 }, uGrain: { value: 0.01 },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uTime; uniform vec2 uRes; uniform vec3 uTint;
    uniform float uContrast; uniform float uSat; uniform float uVignette; uniform float uGrain; varying vec2 vUv;
    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb *= uTint;
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), uContrast);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      vec2 d = (vUv - 0.5) * vec2(1.0, 0.8);
      c.rgb *= 1.0 - uVignette * smoothstep(0.3, 0.9, length(d));
      c.rgb += (hash(vUv * uRes + uTime * 17.0) - 0.5) * uGrain;
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), 1.0);
    }`,
};

const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() { vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(clamp(c.rgb, 0.0, 32.0), 1.0); }`,
};

export const Stage: React.FC<{ shot: Shot; look: Look; frame: number; t: number; children: React.ReactNode }> = ({ shot, look, frame, t, children }) => {
  const { gl, scene, camera, size } = useThree();

  const rig = useMemo(() => {
    const target = new Object3D();
    const sun = new DirectionalLight("#fff", 3);
    sun.target = target;
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.radius = 2.2;
    sun.shadow.bias = -0.0003;
    sun.shadow.normalBias = 0.03;
    const hemi = new HemisphereLight("#fff", "#444", 1);
    const sky = new Mesh(new SphereGeometry(1, 48, 24), new ShaderMaterial({ ...SkyShader, uniforms: Object.fromEntries(Object.entries(SkyShader.uniforms).map(([k, v]) => [k, { value: (v.value as { clone?: () => unknown }).clone ? (v.value as { clone: () => unknown }).clone() : v.value }])), side: BackSide, depthWrite: false, fog: false }));
    sky.frustumCulled = false;
    sky.renderOrder = -10;
    return { target, sun, hemi, sky };
  }, []);

  const chain = useMemo(() => {
    const w = size.width, h = size.height;
    const rt = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 8 });
    const composer = new EffectComposer(gl, rt);
    composer.setPixelRatio(1);
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(SanitizeShader));
    const gtao = new GTAOPass(scene, camera, w, h);
    gtao.updateGtaoMaterial({ radius: 0.55, distanceExponent: 1.4, thickness: 1.0, scale: 1.15, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    const skipFx = <P extends { render: (...a: never[]) => void }>(pass: P) => {
      const r = pass.render.bind(pass) as (...a: unknown[]) => void;
      (pass as unknown as { render: (...a: unknown[]) => void }).render = (...a: unknown[]) => { camera.layers.disable(FX_LAYER); try { r(...a); } finally { camera.layers.enable(FX_LAYER); } };
      return pass;
    };
    composer.addPass(skipFx(gtao));
    const dof = new BokehPass(scene, camera, { focus: 10, aperture: 0.002, maxblur: 0.008 });
    composer.addPass(skipFx(dof));
    const bloom = new UnrealBloomPass(new Vector2(w, h), 0.1, 0.5, 1.0);
    composer.addPass(bloom);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    (grade.uniforms.uRes.value as Vector2).set(w, h);
    composer.addPass(grade);
    return { composer, gtao, dof, bloom, grade };
  }, [gl, scene, camera, size.width, size.height]);

  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera;
    cam.position.set(...shot.pos);
    cam.up.set(Math.sin(shot.roll ?? 0), Math.cos(shot.roll ?? 0), 0);
    cam.lookAt(...shot.target);
    cam.fov = shot.fov;
    cam.near = 0.08;
    cam.far = 1500;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(FX_LAYER);
    gl.toneMapping = NeutralToneMapping;
    gl.shadowMap.autoUpdate = false;
  }, [shot, camera, gl]);

  useFrame(() => {
    const L = look;
    const at = shot.shadowAt ?? shot.target;
    const box = shot.shadowBox ?? 12;
    const dir = new Vector3(...L.sun.dir).normalize();
    rig.target.position.set(...at);
    rig.target.updateMatrixWorld();
    rig.sun.position.set(at[0] + dir.x * 60, at[1] + dir.y * 60, at[2] + dir.z * 60);
    rig.sun.color.set(L.sun.color);
    rig.sun.intensity = L.sun.intensity;
    const sc = rig.sun.shadow.camera;
    sc.left = -box; sc.right = box; sc.top = box; sc.bottom = -box;
    sc.near = 1;
    sc.far = 140;
    sc.updateProjectionMatrix();
    rig.sun.updateMatrixWorld();
    rig.hemi.color.set(L.hemi.sky);
    rig.hemi.groundColor.set(L.hemi.ground);
    rig.hemi.intensity = L.hemi.intensity;

    const fog = scene.fog as FogExp2 | null;
    if (!fog) scene.fog = new FogExp2(L.fog.color, L.fog.density);
    else { fog.color.set(L.fog.color); fog.density = L.fog.density; }

    const cam = camera as PerspectiveCamera;
    rig.sky.position.copy(cam.position);
    rig.sky.scale.setScalar(cam.far * 0.9);
    rig.sky.updateMatrixWorld();
    const su = (rig.sky.material as ShaderMaterial).uniforms;
    su.uZenith.value.set(L.sky.zenith);
    su.uHorizon.value.set(L.sky.horizon);
    su.uSunDir.value.copy(dir);
    su.uCover.value = L.sky.cover;
    su.uCloud.value.set(L.sky.cloud);
    su.uShade.value.set(L.sky.shade);
    su.uTime.value = t * L.sky.drift;

    gl.toneMappingExposure = L.exposure;
    chain.bloom.strength = L.bloom;
    chain.gtao.blendIntensity = L.ao;
    const du = chain.dof.uniforms as unknown as Record<string, { value: number }>;
    const blur = shot.blur ?? 0;
    chain.dof.enabled = blur > 0;
    du.focus.value = shot.focus ?? 8;
    du.aperture.value = blur * 0.0009;
    du.maxblur.value = 0.012;
    const g = chain.grade.uniforms;
    g.uTime.value = frame % 997;
    g.uTint.value.set(L.grade.tint);
    g.uContrast.value = L.grade.contrast;
    g.uSat.value = L.grade.sat;
    g.uVignette.value = L.grade.vignette;
    g.uGrain.value = L.grade.grain;
    gl.shadowMap.needsUpdate = true;
    chain.composer.render();
  }, 1);

  return (
    <>
      <primitive object={rig.target} />
      <primitive object={rig.sun} />
      <primitive object={rig.hemi} />
      <primitive object={rig.sky} />
      {children}
    </>
  );
};
