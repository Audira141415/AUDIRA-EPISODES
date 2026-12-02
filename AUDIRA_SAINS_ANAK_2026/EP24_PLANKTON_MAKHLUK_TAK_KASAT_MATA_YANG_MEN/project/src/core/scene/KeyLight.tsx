// KeyLight — three-point light rig with a PCF shadow-casting key, sized for one scene scale.
//
//   <KeyLight extent={4} />                                  desk-scale scene (~4 units across)
//   <KeyLight extent={4} keyPos={[3, 6, 4]} keyColor="#ffe9cf" fill={0.5} rim="#7be0ff" />
//
// FilmScene enables PCF shadows on the canvas; this rig casts them. `extent` is the half-size of the
// shadow camera box: keep it just larger than the subject so shadow texels stay sharp.
//
// `sculpt` (default on) answers the recurring "flat lighting" jury note without touching the style
// palette: the key keeps its azimuth and colour but drops to at most 35° elevation (raking, longer
// shadows); ambient falls to 10% of `fill` and the hemisphere to 50% (top-lit vs under-side gradient
// instead of a flat wash); the key gains 60% so mean exposure holds; the rim gets x2.5 (min 2) so the
// subject separates from the background. Test scene (2026-11-27): lit/shadow face ratio 1.25 -> 1.76,
// mean luminance 107 -> 110, tonal range 139 -> 173; kit examples keep mean, saturation and clipping.
// The HDRI environment (FilmScene/Finish envIntensity) still adds fill, most on dark backgrounds (0.35 since 2026-11-27, was 0.55).
// Colours are never changed. `sculpt={false}` restores the old flat rig exactly.

import React from "react";

const SCULPT_MAX_EL = (35 * Math.PI) / 180;

/** Same azimuth and distance, elevation capped at `maxEl` (a raking key instead of a noon key). */
function lowerKey(p: [number, number, number], maxEl: number): [number, number, number] {
  const h = Math.hypot(p[0], p[2]);
  if (h < 1e-6) return p;
  const d = Math.hypot(p[0], p[1], p[2]);
  const el = Math.min(Math.atan2(p[1], h), maxEl);
  const k = (d * Math.cos(el)) / h;
  return [p[0] * k, d * Math.sin(el), p[2] * k];
}

export const KeyLight: React.FC<{
  /** Half-size of the shadow frustum in world units. Default 4. */
  extent?: number;
  /** Key light position (it aims at the origin). */
  keyPos?: [number, number, number];
  keyColor?: string;
  keyIntensity?: number;
  /** Ambient fill intensity. Default 0.35. */
  fill?: number;
  fillColor?: string;
  /** Rim/back light colour; null disables it. */
  rim?: string | null;
  rimIntensity?: number;
  /** Shadow map resolution. Default 2048. */
  mapSize?: number;
  /** Directional "sculpt" balance (low key, gradient fill, strong rim). Default true; false = old flat rig. */
  sculpt?: boolean;
}> = ({
  extent = 4,
  keyPos = [3, 6, 4],
  keyColor = "#fff4e6",
  keyIntensity = 2.2,
  fill = 0.35,
  fillColor = "#ffffff",
  rim = "#9ec9ff",
  rimIntensity = 0.9,
  mapSize = 2048,
  sculpt = true,
}) => {
  const key = sculpt ? lowerKey(keyPos, SCULPT_MAX_EL) : keyPos;
  const far = Math.hypot(...key) + extent * 2;
  const ambient = sculpt ? fill * 0.1 : fill;
  const hemi = sculpt ? fill * 0.5 : fill * 0.6;
  const keyI = sculpt ? keyIntensity * 1.6 : keyIntensity;
  const rimI = sculpt ? Math.max(rimIntensity * 2.5, 2) : rimIntensity;
  return (
    <>
      <ambientLight intensity={ambient} color={fillColor} />
      <hemisphereLight args={[fillColor, "#20242a", hemi]} />
      <directionalLight
        position={key}
        intensity={keyI}
        color={keyColor}
        castShadow
        shadow-mapSize-width={mapSize}
        shadow-mapSize-height={mapSize}
        shadow-camera-left={-extent}
        shadow-camera-right={extent}
        shadow-camera-top={extent}
        shadow-camera-bottom={-extent}
        shadow-camera-near={0.1}
        shadow-camera-far={far}
        shadow-bias={-0.0004}
        shadow-normalBias={0.02}
      />
      {rim ? <directionalLight position={[-key[0] * 0.8, key[1] * 0.6, -Math.abs(key[2]) - 2]} intensity={rimI} color={rim} /> : null}
    </>
  );
};
