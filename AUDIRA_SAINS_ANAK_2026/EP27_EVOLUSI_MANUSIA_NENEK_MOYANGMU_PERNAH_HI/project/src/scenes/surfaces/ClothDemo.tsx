// Reference scene for <AssetCharacter cloth>: three animated rigged characters, medium close-up.
// Compare two frames to check the weave stays on the body while the limbs move.
//   after : npx remotion still src/index.ts ClothDemoPreview out/cloth.png --frame=20 --gl=angle
//   before: add --props='{"plain":true}' (same scene, no fabric)
//   other characters: --props='{"ids":["doctor-d49de0","police-officer-1cc379","townswoman-5aa87f"]}'

import React from "react";
import { ThreeCanvas } from "@remotion/three";
import { useCurrentFrame, useVideoConfig } from "remotion";
import { Finish } from "../../core/render/Finish.tsx";
import { COLOR_PROFILES } from "../../core/render/FinishingPresets.ts";
import { AssetCharacter, type CharacterClip } from "../../core/assets/AssetCharacter.tsx";

export const CLOTH_DEMO_SECONDS = 3;

// beige shirt + brown apron; blue jeans; khaki trousers + backpack
const CAST: { id: string; clip: CharacterClip; x: number; ry: number }[] = [
  { id: "barista-505240", clip: "Wave", x: -0.58, ry: 0.35 },
  { id: "cafe-customer-ca7e8e", clip: "Cheer", x: 0, ry: 0 },
  { id: "backpacker-f56207", clip: "Point", x: 0.58, ry: -0.35 },
];

export const ClothDemo: React.FC<{ plain?: boolean; ids?: string[] }> = ({ plain = false, ids }) => {
  const cast = ids ? CAST.map((c, i) => ({ ...c, id: ids[i] ?? c.id })) : CAST;
  const frame = useCurrentFrame();
  const { width, height } = useVideoConfig();
  return (
    <ThreeCanvas
      width={width}
      height={height}
      shadows
      camera={{ position: [0, 1.2, 4.3], fov: 34, near: 0.05, far: 60 }}
      onCreated={({ camera }) => camera.lookAt(0, 1.05, 0)}
    >
      <directionalLight position={[2.5, 4, 3]} intensity={2.4} castShadow shadow-mapSize={[2048, 2048]} shadow-bias={-0.0005} shadow-normalBias={0.03} />
      <directionalLight position={[-3, 2, -2]} intensity={0.9} color="#cfe0ff" />
      <hemisphereLight args={["#eef4ff", "#6b5a48", 0.4]} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[20, 20]} />
        <meshStandardMaterial color="#b9b2a6" roughness={0.9} />
      </mesh>
      {cast.map((c) => (
        <AssetCharacter key={c.id} id={c.id} clip={c.clip} size={1.75} ground position={[c.x, 0, 0]} rotation={[0, c.ry, 0]} cloth={!plain} />
      ))}
      <Finish frame={frame} background="#d8dde3" hdri="studio" profile={COLOR_PROFILES.APPLE_STUDIO_CLEAN} />
    </ThreeCanvas>
  );
};
