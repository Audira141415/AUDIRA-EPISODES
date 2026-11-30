// Camera + finishing chain (from PRECISION; proven in PRECISION, TIMEFORGE and BUILDFORGE).
// The rig applies the shot for this frame before R3F advances, then the composer renders: scene (MSAA) → ground-truth AO → depth of field → restrained
// bloom → Khronos PBR Neutral tone mapping → grade (warmth, vignette, fine grain).

import React, { useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { useVideoConfig } from "remotion";
import { type Camera, HalfFloatType, NeutralToneMapping, PerspectiveCamera, Vector2, Vector3, WebGLRenderTarget } from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { BokehPass } from "three/examples/jsm/postprocessing/BokehPass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { Pass } from "three/examples/jsm/postprocessing/Pass.js";
import { COLOR_PROFILES, type ColorGradeProfile } from "./FinishingPresets";

/**
 * Render layer for additive / volumetric effects (light shafts, glows, halos, beams). Put such
 * meshes on this layer ONLY (`mesh.layers.set(FX_LAYER)`): the camera still renders them, but the
 * depth-based passes (GTAO, depth of field) skip them. Large transparent volumes on the default
 * layer corrupt those passes and can silently blank the whole frame.
 */
export const FX_LAYER = 1;

/** Run a pass with the FX layer hidden from the camera (depth/normal passes must not see effects). */
export const withoutFx = <P extends Pass>(pass: P, camera: Camera): P => {
  const render = pass.render.bind(pass);
  pass.render = (renderer, writeBuffer, readBuffer, deltaTime, maskActive) => {
    camera.layers.disable(FX_LAYER);
    try {
      render(renderer, writeBuffer, readBuffer, deltaTime, maskActive);
    } finally {
      camera.layers.enable(FX_LAYER);
    }
  };
  return pass;
};

export type Shot = {
  pos: [number, number, number];
  target: [number, number, number];
  fov: number;
  roll?: number;
  /** Focus distance (world units) and lens aperture for the bokeh pass. */
  focus: number;
  aperture: number;
  maxBlur: number;
  exposure: number;
  /** Horizontal motion blur length as a fraction of frame width (whip pans, see moves.ts). 0 = off. */
  blur?: number;
};

export const CameraRig: React.FC<{ shot: Shot; near?: number; far?: number }> = ({ shot, near = 1, far = 900 }) => {
  const { camera, gl } = useThree();
  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera;
    cam.position.set(...shot.pos);
    cam.up.set(Math.sin(shot.roll ?? 0), Math.cos(shot.roll ?? 0), 0);
    cam.lookAt(...shot.target);
    cam.fov = shot.fov;
    cam.near = near;
    cam.far = far;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    cam.layers.enable(FX_LAYER);
    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = shot.exposure;
  }, [shot, camera, gl, near, far]);
  return null;
};

/**
 * Replaces non-finite pixels (NaN/Inf from a faulty custom shader) right after the scene render.
 * Without it, bloom spreads a single NaN pixel across the whole frame and the frame renders blank
 * with no error — found in testing with a custom light-shaft shader.
 */
const NanGuardShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main(){ vec4 c = texture2D(tDiffuse, vUv);
      if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0);
      gl_FragColor = clamp(c, 0.0, 64.0); }`,
};

/** Directional box blur along uDir (uv units, full length), for whip-pan motion blur. */
const PanBlurShader = {
  uniforms: { tDiffuse: { value: null }, uDir: { value: new Vector2(0, 0) } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `uniform sampler2D tDiffuse; uniform vec2 uDir; varying vec2 vUv;
    void main(){ vec4 acc = vec4(0.0);
      for (int i = 0; i < 32; i++) acc += texture2D(tDiffuse, clamp(vUv + uDir * (float(i) / 31.0 - 0.5), 0.0, 1.0));
      gl_FragColor = acc / 32.0; }`,
};

const GradeShader = {
  uniforms: {
    tDiffuse: { value: null },
    uTime: { value: 0 },
    uVignette: { value: 0.14 },
    uGrain: { value: 0.012 },
    uAberration: { value: 0.002 },
    uContrast: { value: 0.24 },
    uSaturation: { value: 1.12 },
    uHlTint: { value: new Vector3(0.002, 0.001, -0.003) },
    uShTint: { value: new Vector3(-0.004, 0.0, 0.006) },
    uRes: { value: new Vector2(1080, 1920) },
  },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse;
    uniform float uTime;
    uniform float uVignette;
    uniform float uGrain;
    uniform float uAberration;
    uniform float uContrast;
    uniform float uSaturation;
    uniform vec3 uHlTint;
    uniform vec3 uShTint;
    uniform vec2 uRes;
    varying vec2 vUv;

    float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }

    void main(){
      // 1. Chromatic lens aberration
      vec2 dir = vUv - 0.5;
      vec2 rUv = vUv + dir * uAberration;
      vec2 bUv = vUv - dir * uAberration;
      float r = texture2D(tDiffuse, rUv).r;
      float g = texture2D(tDiffuse, vUv).g;
      float b = texture2D(tDiffuse, bUv).b;
      float a = texture2D(tDiffuse, vUv).a;
      vec4 c = vec4(r, g, b, a);

      // 2. Luminance & Tinting
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb += smoothstep(0.6, 1.0, l) * uHlTint;
      c.rgb += (1.0 - smoothstep(0.0, 0.5, l)) * uShTint;

      // 3. Gentle S-curve contrast
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), uContrast);

      // 3b. Saturation boost (vibrance-style: low-sat pixels get more boost)
      float lum2 = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      float sat = max(max(c.r, c.g), max(c.b, 0.001)) - min(min(c.r, c.g), c.b);
      float boost = mix(uSaturation, 1.0 + (uSaturation - 1.0) * 0.4, sat);
      c.rgb = mix(vec3(lum2), c.rgb, boost);

      // 4. Optical vignette
      vec2 d = (vUv - 0.5) * vec2(1.0, 1.25);
      c.rgb *= 1.0 - uVignette * smoothstep(0.35, 0.95, length(d));

      // 5. Micro film grain
      float grainNoise = hash(vUv * uRes + uTime * 17.0) - 0.5;
      c.rgb += grainNoise * uGrain;

      gl_FragColor = c;
    }`,
};

export const Post: React.FC<{
  shot: Shot;
  frame: number;
  ao?: boolean;
  aoRadius?: number;
  profile?: ColorGradeProfile;
}> = ({ shot, frame, ao = true, aoRadius = 0.28, profile = COLOR_PROFILES.CINEMA_TEAL_ORANGE }) => {
  const { gl, scene, camera, size } = useThree();
  const { fps } = useVideoConfig();
  const chain = useMemo(() => {
    const w = size.width, h = size.height;
    const rt = new WebGLRenderTarget(w, h, { type: HalfFloatType, samples: 4 });
    const composer = new EffectComposer(gl, rt);
    // Match the canvas dpr: at 1 the chain is upscaled into the larger drawing buffer and the extra
    // pixels add cost without detail. setSize below resizes every pass to w×h×dpr.
    composer.setPixelRatio(gl.getPixelRatio());
    composer.setSize(w, h);
    composer.addPass(new RenderPass(scene, camera));
    composer.addPass(new ShaderPass(NanGuardShader));
    if (ao) {
      const gtao = new GTAOPass(scene, camera, w, h);
      gtao.blendIntensity = 1.0;
      gtao.updateGtaoMaterial({ radius: aoRadius, distanceExponent: 1.8, thickness: 0.5, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false });
      gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 5, rings: 2, samples: 16 });
      composer.addPass(withoutFx(gtao, camera));
    }
    const dof = withoutFx(new BokehPass(scene, camera, { focus: 10, aperture: 0.002, maxblur: 0.008 }), camera);
    composer.addPass(dof);
    const bloom = new UnrealBloomPass(new Vector2(w, h), 0.14, 0.45, 2.2);
    composer.addPass(bloom);
    const panBlur = new ShaderPass(PanBlurShader);
    panBlur.enabled = false;
    composer.addPass(panBlur);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    grade.uniforms.uRes.value.set(w, h);
    composer.addPass(grade);
    return { composer, dof, grade, panBlur };
  }, [gl, scene, camera, size.width, size.height, ao, aoRadius]);

  useLayoutEffect(() => {
    const u = chain.dof.uniforms as unknown as Record<string, { value: number }>;
    u.focus.value = shot.focus;
    u.aperture.value = shot.aperture;
    u.maxblur.value = shot.maxBlur;
    chain.dof.enabled = shot.maxBlur > 0 && shot.aperture > 0;
    const blur = shot.blur ?? 0;
    chain.panBlur.enabled = blur > 0.0005;
    (chain.panBlur.uniforms.uDir.value as Vector2).set(blur, 0);
    // Grain changes ~30×/s at any fps: per-frame noise at 60 fps eats platform re-encode bitrate.
    chain.grade.uniforms.uTime.value = Math.floor(frame / Math.max(1, Math.round(fps / 30))) % 997;

    // Apply color grade profile parameters
    if (profile) {
      chain.grade.uniforms.uVignette.value = profile.vignette;
      chain.grade.uniforms.uGrain.value = profile.grain;
      chain.grade.uniforms.uAberration.value = profile.chromaticAberration;
      chain.grade.uniforms.uContrast.value = profile.contrastCurve;
      chain.grade.uniforms.uSaturation.value = profile.saturation;
      (chain.grade.uniforms.uHlTint.value as Vector3).set(...profile.highlightTint);
      (chain.grade.uniforms.uShTint.value as Vector3).set(...profile.shadowTint);
    }
  }, [frame, fps, chain, shot, profile]);

  useFrame(() => {
    chain.composer.render();
  }, 1);
  return null;
};
