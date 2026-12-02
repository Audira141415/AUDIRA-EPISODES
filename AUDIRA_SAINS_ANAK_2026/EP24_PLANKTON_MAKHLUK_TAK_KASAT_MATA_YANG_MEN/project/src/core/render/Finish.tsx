// Finishing layer for kits that drive their own camera rig: adds the starter's proven finishing
// chain (Post: ground-truth AO → bloom → tone mapping → grade with vignette and fine grain),
// a studio reflection environment, and an opaque background.
//
// Put it inside the kit's <ThreeCanvas>, after the kit's own camera rig:
//
//   <Finish frame={frame} background="#06170f" profile={COLOR_PROFILES.CYBER_NEON_VOID} />
//
// Why each part exists (motion-memory GLOBAL):
// - metal and glass need an environment to reflect, or they render black;
// - the composer renders into its own target, so the kit's CSS background behind a transparent
//   canvas is lost: pass the same colour as `background`;
// - depth of field is off by default (kits do not expose a focus distance); pass focus/aperture/
//   maxBlur to enable it for a specific shot;
// - additive or volumetric meshes (beams, halos, glows) belong on FX_LAYER, or ground-truth AO
//   can corrupt the frame; set `ao={false}` for kits built mostly from additive lines.
// - quality tier: input prop `audiraQuality: "light"` (passed by `npm run draft` for its camera clip only)
//   drops ground-truth AO, the heaviest pass. Stills, cover and final keep the full chain, so the
//   look that is scored is the look that ships; the clip is measured for motion only.

import React, { useLayoutEffect, useMemo } from "react";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, getInputProps, staticFile } from "remotion";
import {
  Color,
  EquirectangularReflectionMapping,
  NeutralToneMapping,
  PMREMGenerator,
  type PerspectiveCamera,
  type WebGLRenderTarget,
} from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { HDRLoader } from "three/examples/jsm/loaders/HDRLoader.js";
import { Post, type Shot } from "./Post.tsx";
import { COLOR_PROFILES, type ColorGradeProfile } from "./FinishingPresets.ts";
import { FormatFov } from "../film/format.ts";
import { SoftShadows } from "../scene/SoftShadows.tsx";

/** CC0 HDR environments in public/hdri (see public/hdri/README.md). */
export const HDRI = {
  studio: "hdri/studio_small_09_1k.hdr",
  warmStudio: "hdri/brown_photostudio_02_1k.hdr",
  sky: "hdri/kloofendal_48d_partly_cloudy_puresky_1k.hdr",
  night: "hdri/moonless_golf_1k.hdr",
  sunset: "hdri/venice_sunset_1k.hdr",
  forest: "hdri/small_empty_room_3_1k.hdr",
  city: "hdri/potsdamer_platz_1k.hdr",
  workshop: "hdri/adams_place_bridge_1k.hdr",
} as const;
export type HdriName = keyof typeof HDRI;

/** sRGB relative luminance above 0.6: white, cream, paper, pale sky. */
export function isLightBackground(css: string): boolean {
  const hex = new Color(css).getHex();
  const [r, g, b] = [16, 8, 0].map((s) => ((hex >> s) & 255) / 255);
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.6;
}

export const Finish: React.FC<{
  frame: number;
  /**
   * Solid colour matching the kit's AbsoluteFill background. Omit it when the scene already sets
   * its own background (`<color attach="background">`, possibly animated): Finish then leaves
   * scene.background alone. Not for CSS gradients: a gradient behind the canvas is lost.
   */
  background?: string;
  profile?: ColorGradeProfile;
  /** Default 1, or 0.82 when `background` is light (white/cream/sky), which otherwise blows out. */
  exposure?: number;
  /**
   * Studio reflections for metal/glass; intensity 0 disables. Default 0.35, or 0.25 on a light
   * `background`. The studio HDRI is nearly uniform (directional bias 0.17 of its mean), so it adds
   * fill from every side and flattens the key: on the dark-background test scene (2026-11-27) the
   * cube lit/shadow ratio is 1.54 at 0.55, 2.3 at 0.35, 2.65 at 0.3. Chrome keeps its reflection
   * contrast (luma std 65 -> 61), only darker. Rotating this HDRI does not help; lower it instead.
   */
  envIntensity?: number;
  /**
   * Real photographed reflections instead of the procedural RoomEnvironment (whose box lights show
   * up as squares on glossy surfaces). Loaded before the first frame renders; falls back to
   * RoomEnvironment if the file cannot be read.
   */
  /** Default: "studio" (real photographed HDRI). Pass undefined/null to use procedural RoomEnvironment. */
  hdri?: HdriName;
  /** Turn the HDRI around the vertical axis (radians) to place its key light. */
  envRotation?: number;
  /**
   * Default true. Pass false when the kit already runs its own EffectComposer: two composers on one
   * canvas both render the full scene and the later one overwrites the kit's bloom/grade. With false,
   * Finish only adds background and environment reflections; the kit keeps its tone mapping.
   */
  post?: boolean;
  ao?: boolean;
  aoRadius?: number;
  /**
   * PCF penumbra width (shadow-map texels) for every shadow-casting light, kit or episode rig.
   * Default 4: soft contact-to-far falloff like a ray-traced sun, at no measurable cost
   * (EP37 test 2026-11-29). 0 = three's hard default.
   */
  shadowSoftness?: number;
  focus?: number;
  aperture?: number;
  maxBlur?: number;
}> = ({
  frame,
  background,
  profile = COLOR_PROFILES.DOCUMENTARY_WARM,
  exposure: exposureProp,
  envIntensity: envIntensityProp,
  hdri = "studio",
  envRotation = 0,
  post = true,
  ao = true,
  aoRadius = 0.3,
  shadowSoftness = 4,
  focus = 10,
  aperture = 0,
  maxBlur = 0,
}) => {
  const { gl, scene, camera, advance } = useThree();
  const light = (getInputProps() as { audiraQuality?: string }).audiraQuality === "light";
  const lightBg = background !== undefined && isLightBackground(background);
  const exposure = exposureProp ?? (lightBg ? 0.82 : 1);
  const envIntensity = envIntensityProp ?? (lightBg ? 0.25 : 0.35);

  useLayoutEffect(() => {
    if (background === undefined) return;
    const prev = scene.background;
    scene.background = new Color(background);
    return () => {
      scene.background = prev;
    };
  }, [scene, background]);

  useLayoutEffect(() => {
    if (envIntensity <= 0) return;
    const pm = new PMREMGenerator(gl);
    let rt: WebGLRenderTarget | null = null;
    let disposed = false;
    const apply = (target: WebGLRenderTarget) => {
      rt = target;
      scene.environment = target.texture;
      scene.environmentIntensity = envIntensity;
      scene.environmentRotation.set(0, envRotation, 0);
    };
    const useRoom = () => {
      const room = new RoomEnvironment();
      apply(pm.fromScene(room, 0.04));
      room.dispose();
    };

    if (!hdri) {
      useRoom();
    } else {
      // Hold the render until the HDR is decoded, so no frame is drawn with missing reflections.
      const handle = delayRender(`Loading HDRI ${hdri}`);
      new HDRLoader().load(
        staticFile(HDRI[hdri]),
        (tex) => {
          if (!disposed) {
            tex.mapping = EquirectangularReflectionMapping;
            apply(pm.fromEquirectangular(tex));
            // The HDR arrives after this frame was already drawn (frameloop "never"):
            // redraw it with the new reflections before Remotion captures it.
            advance(performance.now()); // det-ok: redraw timestamp only; nothing animates from the R3F clock
          }
          tex.dispose();
          continueRender(handle);
        },
        undefined,
        () => {
          if (!disposed) {
            useRoom();
            advance(performance.now()); // det-ok: redraw timestamp only
          }
          continueRender(handle);
        },
      );
    }
    return () => {
      disposed = true;
      scene.environment = null;
      rt?.dispose();
      pm.dispose();
    };
  }, [gl, scene, envIntensity, hdri, envRotation, advance]);

  useLayoutEffect(() => {
    if (!post) return;
    gl.toneMapping = NeutralToneMapping;
    gl.toneMappingExposure = exposure;
  }, [gl, exposure, frame, post]);

  const cam = camera as PerspectiveCamera;
  const shot = useMemo<Shot>(
    () => ({ pos: [0, 0, 0], target: [0, 0, 0], fov: cam.fov ?? 35, focus, aperture, maxBlur, exposure }),
    [cam.fov, focus, aperture, maxBlur, exposure],
  );

  return (
    <>
      {/* 16:9 renders: convert the kit rig's portrait fov before the composer draws (no-op for 9:16). */}
      <FormatFov frame={frame} />
      <SoftShadows radius={shadowSoftness} frame={frame} />
      {post ? <Post shot={shot} frame={frame} ao={ao && !light} aoRadius={aoRadius} profile={profile} /> : null}
    </>
  );
};
