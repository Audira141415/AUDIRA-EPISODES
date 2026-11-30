// SoftShadows: widens the PCF penumbra of every shadow-casting light in the scene (three r186 PCF
// samples a 5-tap Vogel disk scaled by shadow.radius, in shadow-map texels). Works for kit and
// episode light rigs alike, so no rig needs its own prop. 0 leaves three's default (radius 1).
import React, { useLayoutEffect } from "react";
import { useThree } from "@react-three/fiber";
import type { Light, LightShadow } from "three";

export const SoftShadows: React.FC<{ radius: number; frame?: number }> = ({ radius, frame }) => {
  const scene = useThree((s) => s.scene);
  useLayoutEffect(() => {
    if (radius <= 0) return;
    scene.traverse((o) => {
      const l = o as Light & { shadow?: LightShadow };
      if (l.isLight && l.castShadow && l.shadow) l.shadow.radius = radius;
    });
  }, [scene, radius, frame]);
  return null;
};
