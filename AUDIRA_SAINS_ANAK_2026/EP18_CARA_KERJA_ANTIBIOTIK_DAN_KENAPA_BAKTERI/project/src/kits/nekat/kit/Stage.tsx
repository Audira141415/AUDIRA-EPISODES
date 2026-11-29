// NEKAT Stage: the toy-diorama light. One warm soft sun (blurred shadow map), a big pastel sky/ground bounce,
// ambient occlusion for the clay contact shadows, a flat pastel sky colour. No bloom, no vignette, no flares, no grain.
// Chain: MSAA scene → NaN guard → GTAO → neutral tone map (keeps the pastel hues) → tiny contrast/sat grade.
import React, { useLayoutEffect, useMemo } from "react";
import { useFrame, useThree } from "@react-three/fiber";
import { ThreeCanvas } from "@remotion/three";
import { useVideoConfig } from "remotion";
import {
  Color, DirectionalLight, Fog, HalfFloatType, HemisphereLight, NeutralToneMapping, Object3D, PCFShadowMap,
  PerspectiveCamera, Vector3, WebGLRenderTarget,
} from "three";
import { EffectComposer } from "three/examples/jsm/postprocessing/EffectComposer.js";
import { RenderPass } from "three/examples/jsm/postprocessing/RenderPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { OutputPass } from "three/examples/jsm/postprocessing/OutputPass.js";
import { ShaderPass } from "three/examples/jsm/postprocessing/ShaderPass.js";
import type { V3 } from "../math.ts";
import { QaProbe } from "../../../core/qa/scene-qa.tsx";

export type Shot = { pos: V3; target: V3; fov: number; shadowAt?: V3; shadowBox?: number };

export type Light = {
  sun: { dir: V3; color: string; intensity: number };
  hemi: { sky: string; ground: string; intensity: number };
  sky: string;
  fog: { color: string; near: number; far: number };
  exposure: number;
  ao: number;
  contrast: number;
  sat: number;
};

/** Late afternoon ("sore"): warmer, lower sun, a touch more contrast. */
export const TOY_SORE: Light = {
  sun: { dir: [-0.62, 0.52, 0.58], color: "#ffd9a8", intensity: 2.6 },
  hemi: { sky: "#e3dcf2", ground: "#f2cfae", intensity: 1.45 },
  sky: "#f3c99e",
  fog: { color: "#f2d2b4", near: 30, far: 110 },
  exposure: 1.0,
  ao: 0.9,
  contrast: 0.12,
  sat: 1.05,
};
/** Soft late-morning pastel day. */
export const TOY_DAY: Light = {
  sun: { dir: [-0.42, 0.8, 0.52], color: "#fff0dc", intensity: 2.5 },
  hemi: { sky: "#dcebff", ground: "#f3dcc4", intensity: 1.55 },
  sky: "#a9dcf3",
  fog: { color: "#bfe4f4", near: 30, far: 110 },
  exposure: 1.0,
  ao: 0.9,
  contrast: 0.1,
  sat: 1.04,
};

const GradeShader = {
  uniforms: { tDiffuse: { value: null }, uContrast: { value: 0.1 }, uSat: { value: 1.0 } },
  vertexShader: /* glsl */ `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`,
  fragmentShader: /* glsl */ `
    uniform sampler2D tDiffuse; uniform float uContrast; uniform float uSat; varying vec2 vUv;
    void main(){
      vec4 c = texture2D(tDiffuse, vUv);
      c.rgb = mix(c.rgb, c.rgb * c.rgb * (3.0 - 2.0 * c.rgb), uContrast);
      float l = dot(c.rgb, vec3(0.2126, 0.7152, 0.0722));
      c.rgb = mix(vec3(l), c.rgb, uSat);
      gl_FragColor = vec4(clamp(c.rgb, 0.0, 1.0), 1.0);
    }`,
};
const SanitizeShader = {
  uniforms: { tDiffuse: { value: null } },
  vertexShader: `varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }`,
  fragmentShader: `uniform sampler2D tDiffuse; varying vec2 vUv;
    void main() { vec4 c = texture2D(tDiffuse, vUv); if (any(isnan(c)) || any(isinf(c))) c = vec4(0.0, 0.0, 0.0, 1.0); gl_FragColor = vec4(clamp(c.rgb, 0.0, 32.0), 1.0); }`,
};

const Rig: React.FC<{ shot: Shot; light: Light; children: React.ReactNode }> = ({ shot, light, children }) => {
  const { gl, scene, camera, size } = useThree();
  const rig = useMemo(() => {
    const target = new Object3D();
    const sun = new DirectionalLight("#fff", 2);
    sun.target = target;
    sun.castShadow = true;
    sun.shadow.mapSize.set(4096, 4096);
    sun.shadow.radius = 5;
    sun.shadow.blurSamples = 16;
    sun.shadow.bias = -0.0004;
    sun.shadow.normalBias = 0.025;
    const hemi = new HemisphereLight("#fff", "#888", 1);
    return { target, sun, hemi };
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
    gtao.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.3, thickness: 1.2, scale: 1.0, samples: 16, distanceFallOff: 1.0, screenSpaceRadius: false });
    gtao.updatePdMaterial({ lumaPhi: 10, depthPhi: 2, normalPhi: 3, radius: 6, rings: 2, samples: 16 });
    composer.addPass(gtao);
    composer.addPass(new OutputPass());
    const grade = new ShaderPass(GradeShader);
    composer.addPass(grade);
    return { composer, gtao, grade };
  }, [gl, scene, camera, size.width, size.height]);

  useLayoutEffect(() => {
    const cam = camera as PerspectiveCamera;
    cam.position.set(...shot.pos);
    cam.up.set(0, 1, 0);
    cam.lookAt(...shot.target);
    cam.fov = shot.fov;
    cam.near = 0.05;
    cam.far = 400;
    cam.updateProjectionMatrix();
    cam.updateMatrixWorld();
    gl.toneMapping = NeutralToneMapping;
    gl.shadowMap.autoUpdate = false;
  }, [shot, camera, gl]);

  useFrame(() => {
    const L = light;
    const at = shot.shadowAt ?? shot.target;
    const box = shot.shadowBox ?? 10;
    const dir = new Vector3(...L.sun.dir).normalize();
    rig.target.position.set(...at);
    rig.target.updateMatrixWorld();
    rig.sun.position.set(at[0] + dir.x * 50, at[1] + dir.y * 50, at[2] + dir.z * 50);
    rig.sun.color.set(L.sun.color);
    rig.sun.intensity = L.sun.intensity;
    const sc = rig.sun.shadow.camera;
    sc.left = -box;
    sc.right = box;
    sc.top = box;
    sc.bottom = -box;
    sc.near = 1;
    sc.far = 120;
    sc.updateProjectionMatrix();
    rig.sun.updateMatrixWorld();
    rig.hemi.color.set(L.hemi.sky);
    rig.hemi.groundColor.set(L.hemi.ground);
    rig.hemi.intensity = L.hemi.intensity;
    scene.background = new Color(L.sky);
    const fog = scene.fog as Fog | null;
    if (!fog) scene.fog = new Fog(L.fog.color, L.fog.near, L.fog.far);
    else {
      fog.color.set(L.fog.color);
      fog.near = L.fog.near;
      fog.far = L.fog.far;
    }
    gl.toneMappingExposure = L.exposure;
    chain.gtao.blendIntensity = L.ao;
    chain.grade.uniforms.uContrast.value = L.contrast;
    chain.grade.uniforms.uSat.value = L.sat;
    gl.shadowMap.needsUpdate = true;
    chain.composer.render();
  }, 1);

  return (
    <>
      <primitive object={rig.target} />
      <primitive object={rig.sun} />
      <primitive object={rig.hemi} />
      {children}
    </>
  );
};

/** One canvas for the whole film (same set every shot): the camera and the actors change per frame. */
export const ToyCanvas: React.FC<{ shot: Shot; light?: Light; children: React.ReactNode }> = ({ shot, light = TOY_DAY, children }) => {
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows={{ type: PCFShadowMap }}
      dpr={1}
      gl={{ antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" }}
      camera={{ fov: shot.fov, position: shot.pos, near: 0.05, far: 400 }}
    >
      <Rig shot={shot} light={light}>
        {children}
        <QaProbe />
      </Rig>
    </ThreeCanvas>
  );
};
