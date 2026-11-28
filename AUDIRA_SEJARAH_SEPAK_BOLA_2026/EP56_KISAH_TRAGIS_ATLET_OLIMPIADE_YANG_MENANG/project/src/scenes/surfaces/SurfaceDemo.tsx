// Reference scene for photo PBR surfaces (core/materials/Surface.tsx): rolling grass terrain seen
// from a high camera (aerial tiling test) plus one swatch per surface kind.
//   after : npx remotion still src/index.ts SurfaceDemoPreview out/surfaces.png --frame=60
//   before: add --props='{"plain":true}' (same scene, flat colours only)

import React, { useMemo } from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import * as THREE from "three";
import { Finish } from "../../core/render/Finish.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { RoundedBoxGeo } from "../../core/polish/Polish.tsx";
import { TriplanarMaterial } from "../../core/materials/Surface.tsx";
import { SURFACE_KINDS, type SurfaceKind } from "../../core/materials/surfaces.ts";

export const SURFACE_DEMO_SECONDS = 4;

const BASE: Record<SurfaceKind, string> = {
  grass: "#7da35a",
  sand: "#d9c08f",
  dirt: "#8a6a4a",
  rock: "#8d8a84",
  snow: "#eef2f6",
  wood: "#a8744a",
  planks: "#9b7a58",
  bark: "#6b4f3a",
  concrete: "#b8b6b0",
  plaster: "#e6e0d4",
  metal: "#c9ccd1",
  fabric: "#9a3b3b",
  asphalt: "#55575a",
  cloth: "#c9b89a",
  denim: "#3f5a7a",
};

const Terrain: React.FC<{ plain: boolean }> = ({ plain }) => {
  const geo = useMemo(() => {
    const g = new THREE.PlaneGeometry(400, 400, 200, 200);
    g.rotateX(-Math.PI / 2);
    const p = g.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const x = p.getX(i), z = p.getZ(i);
      p.setY(i, Math.sin(x * 0.03) * 3 + Math.cos(z * 0.025 + 1) * 4 + Math.sin((x + z) * 0.08) * 0.8 - 4);
    }
    g.computeVertexNormals();
    return g;
  }, []);
  return (
    <mesh geometry={geo} receiveShadow>
      {plain ? <meshStandardMaterial color={BASE.grass} roughness={0.95} /> : <TriplanarMaterial kind="grass" color={BASE.grass} roughness={0.95} />}
    </mesh>
  );
};

const Swatch: React.FC<{ kind: SurfaceKind; i: number; plain: boolean }> = ({ kind, i, plain }) => {
  const col = i % 5, row = Math.floor(i / 5);
  const metal = kind === "metal" ? 1 : 0;
  return (
    <mesh position={[(col - 2) * 2.3, 0.6 + row * 0, -row * 2.6]} castShadow receiveShadow>
      <RoundedBoxGeo args={[1.8, 1.2, 1.8]} radius={0.12} />
      {plain ? (
        <meshStandardMaterial color={BASE[kind]} roughness={0.8} metalness={metal} />
      ) : (
        <TriplanarMaterial kind={kind} color={BASE[kind]} roughness={0.8} metalness={metal} tile={kind === "fabric" || kind === "cloth" || kind === "denim" ? 0.6 : 1.2} />
      )}
    </mesh>
  );
};

export const SurfaceDemo: React.FC<{ plain?: boolean }> = ({ plain = false }) => {
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  const t = frame / 60;
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ position: [3 + t * 0.3, 7.5, 9], fov: 46, near: 0.1, far: 600 }}
      onCreated={({ camera }) => camera.lookAt(0, -1, -6)}
    >
      <directionalLight position={[-12, 14, 6]} intensity={2.6} castShadow shadow-mapSize={[2048, 2048]} shadow-camera-left={-14} shadow-camera-right={14} shadow-camera-top={14} shadow-camera-bottom={-14} />
      <hemisphereLight args={["#cfe6ff", "#5a4a32", 0.45]} />
      <fog attach="fog" args={["#cfe0ee", 60, 320]} />
      <Terrain plain={plain} />
      {SURFACE_KINDS.map((k, i) => (
        <Swatch key={k} kind={k} i={i} plain={plain} />
      ))}
      <Finish frame={frame} background="#cfe0ee" hdri="sky" profile={COLOR_PROFILES.APPLE_STUDIO_CLEAN} />
    </ThreeCanvas>
  );
};
