import React, { useMemo } from 'react';
import { AbsoluteFill, useCurrentFrame, useVideoConfig } from 'remotion';
import { Canvas, useFrame } from '@react-three/fiber';
import { Finish } from '../../../core/render/Finish';
import * as THREE from 'three';
import { AudiraSignature } from '../../../assets/brand/AudiraSignature';
import {
  BRONZE_PALETTE,
  CAST,
  patinaAt,
  pourProgress,
  coolGlow,
  getBronzeMaterial,
  getMoltenMaterial,
  getMoldMaterial,
  getForgeFloorMaterial,
  getForgeWallMaterial,
} from '../lib/materials';
import { getBronzeforgeCamera } from '../camera/rig';

function MoldBox({ t }: { t: number }) {
  const mat = useMemo(() => getMoldMaterial(), []);
  const isOpen = t > CAST.unmold;
  return (
    <group>
      {/* Bottom half — always present */}
      <mesh position={[0, -0.12, 0]}>
        <boxGeometry args={[0.6, 0.12, 0.6]} />
        <primitive object={mat} attach="material" />
      </mesh>
      {/* Top half — lifts away on unmold */}
      {!isOpen && (
        <mesh position={[0, 0.06, 0]}>
          <boxGeometry args={[0.6, 0.1, 0.6]} />
          <primitive object={mat} attach="material" />
        </mesh>
      )}
    </group>
  );
}

function MoltenPour({ t }: { t: number }) {
  const p = pourProgress(t);
  if (p <= 0) return null;
  const mat = useMemo(() => getMoltenMaterial(), []);
  const height = p * 0.18;
  return (
    <>
      {/* Stream */}
      <mesh position={[0.08, 0.3, 0]} rotation={[0.1, 0, 0]}>
        <cylinderGeometry args={[0.015, 0.025, 0.4 * p, 8]} />
        <primitive object={mat} attach="material" />
      </mesh>
      {/* Pool in mold */}
      <mesh position={[0, -0.06 + height / 2, 0]}>
        <cylinderGeometry args={[0.24, 0.24, height, 24]} />
        <primitive object={mat} attach="material" />
      </mesh>
      <pointLight position={[0, 0.1, 0]} intensity={coolGlow(t) * 4} color={BRONZE_PALETTE.molten} distance={2.5} />
    </>
  );
}

function BronzeCasting({ t }: { t: number }) {
  if (t < CAST.unmold) return null;
  const patina = patinaAt(t);
  const mat = useMemo(() => getBronzeMaterial(patina), [Math.round(patina * 10)]);
  const p = Math.min(1, (t - CAST.unmold) / 0.8);
  return (
    <mesh position={[0, p * 0.08, 0]} scale={[p, p, p]}>
      <torusGeometry args={[0.18, 0.06, 16, 48]} />
      <primitive object={mat} attach="material" />
    </mesh>
  );
}

function Scene({ frame, fps }: { frame: number; fps: number }) {
  const t = frame / fps;
  const cam = getBronzeforgeCamera(t);
  const glow = coolGlow(t);

  useFrame(({ camera }) => {
    camera.position.set(...cam.pos);
    camera.lookAt(...cam.target);
    (camera as THREE.PerspectiveCamera).fov = cam.fov;
    (camera as THREE.PerspectiveCamera).updateProjectionMatrix();
  });

  return (
    <>
      <ambientLight intensity={0.2} color="#C88040" />
      <pointLight position={[-1, 2, 1]} intensity={0.8} color="#C09060" />
      <Finish preset="DOCUMENTARY_WARM" />

      <MoldBox t={t} />
      <MoltenPour t={t} />
      <BronzeCasting t={t} />

      <mesh position={[0, -0.2, 0]} rotation={[-Math.PI / 2, 0, 0]}>
        <planeGeometry args={[4, 3]} />
        <primitive object={getForgeFloorMaterial()} attach="material" />
      </mesh>
      <mesh position={[0, 0.5, -1.2]}>
        <planeGeometry args={[4, 3]} />
        <primitive object={getForgeWallMaterial(glow)} attach="material" />
      </mesh>
    </>
  );
}

export const BronzeforgeExample: React.FC = () => {
  const frame = useCurrentFrame();
  const { fps } = useVideoConfig();
  return (
    <AbsoluteFill style={{ background: BRONZE_PALETTE.bg }}>
      <Canvas camera={{ position: [0.3, 1.4, 2.0], fov: 36 }}>
        <Scene frame={frame} fps={fps} />
      </Canvas>
      <AudiraSignature seed="bronzeforge-example" handle="@audira" />
    </AbsoluteFill>
  );
};
