// React side of core/materials/surfaces.ts: load photo PBR surfaces with the frame held by
// delayRender, so no frame renders before the textures are on the GPU.
//
//   const rock = useSurface("rock");                       // SurfaceMaps | null
//   <SurfaceMaterial kind="planks" repeat={[4, 2]} />       // UV meshes (planes, boxes)
//   <TriplanarMaterial kind="grass" color="#7da35a" />      // no UVs needed (heightfields, GLB-less sets)
//   useEffect(() => { if (rock) applySurfaceToObject(gltf.scene, rock) }, [rock])  // GLBs
//
// Reference scene: `npx remotion still src/index.ts SurfaceDemoPreview out/surfaces.png --frame=60`.

import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useThree } from "@react-three/fiber";
import { continueRender, delayRender, staticFile } from "remotion";
import { applySurface, loadSurface, surfaceProps, type ApplySurfaceOptions, type SurfaceKind, type SurfaceMaps } from "./surfaces.ts";

/**
 * Loads one surface; holds rendering until it is drawn. Use inside the <ThreeCanvas>. Null on the
 * first pass. `kind` null loads nothing (lets a component make the surface optional).
 */
export const useSurface = (kind: SurfaceKind | null): SurfaceMaps | null => {
  const advance = useThree((s) => s.advance);
  const [maps, setMaps] = useState<SurfaceMaps | null>(null);
  const hold = useRef<number | null>(null);
  const release = () => {
    if (hold.current !== null) continueRender(hold.current);
    hold.current = null;
  };
  useEffect(() => {
    if (!kind) return;
    let live = true;
    hold.current = delayRender(`Loading surface ${kind}`, { timeoutInMilliseconds: 60000 });
    loadSurface(kind, staticFile)
      .then((s) => live && setMaps(s))
      .catch((e) => {
        console.error(`[surface] ${kind}:`, e);
        release();
      });
    return () => {
      live = false;
      release();
    };
  }, [kind]);
  // Once the textured material is committed: draw this frame again (frameloop "never"), then let
  // Remotion capture it. Same pattern as AssetModel.
  useLayoutEffect(() => {
    if (!maps) return;
    advance(performance.now()); // det-ok: redraw timestamp only; nothing animates from the R3F clock
    requestAnimationFrame(release);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [maps]);
  return kind ? maps : null;
};

type StdProps = Omit<React.ComponentProps<"meshStandardMaterial">, "ref">;

/** UV-mapped photo material. `repeat` = tiles across the mesh's UV range. */
export const SurfaceMaterial: React.FC<StdProps & { kind: SurfaceKind; repeat?: number | [number, number]; normalScale?: number }> = ({
  kind,
  repeat = 1,
  normalScale = 1,
  ...rest
}) => {
  const s = useSurface(kind);
  const props = useMemo(() => (s ? surfaceProps(s, repeat, normalScale) : null), [s, repeat, normalScale]);
  return <meshStandardMaterial key={props ? "ready" : "wait"} {...rest} {...(props ?? {})} />;
};

/** World-space triplanar photo material: no UVs, no visible tiling from the air. */
export const TriplanarMaterial: React.FC<
  { kind: SurfaceKind; color?: THREE.ColorRepresentation; roughness?: number; metalness?: number; vertexColors?: boolean; side?: THREE.Side } & ApplySurfaceOptions
> = ({ kind, color = "#ffffff", roughness = 0.9, metalness = 0, vertexColors = false, side, ...opts }) => {
  const s = useSurface(kind);
  const optsKey = JSON.stringify(opts);
  const mat = useMemo(() => {
    const m = new THREE.MeshStandardMaterial({ color, roughness, metalness, vertexColors, ...(side !== undefined ? { side } : {}) });
    return s ? applySurface(m, s, opts) : m;
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [s, color, roughness, metalness, vertexColors, side, optsKey]);
  useEffect(() => () => mat.dispose(), [mat]);
  return <primitive object={mat} attach="material" />;
};
