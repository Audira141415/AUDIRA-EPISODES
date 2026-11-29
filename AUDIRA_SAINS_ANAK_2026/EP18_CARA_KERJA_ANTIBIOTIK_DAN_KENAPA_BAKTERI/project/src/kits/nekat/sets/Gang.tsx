// NEKAT set "gang" — the picture. Layout data (houses, fences, spots) lives in gang.meta.ts.
import React, { useMemo } from "react";
import { clay, tiles } from "../kit/clay.ts";
import { rb } from "../kit/Person.tsx";
import { Chair, Cloud, Fence, Gate, House, Jemuran, Motor, Pole, Pot, Tree } from "./parts.tsx";
import { FENCES, HOUSES, GANG_HIDE_Z, MOTOR, POLE_AT } from "./gang.meta.ts";

export const STREET = { z0: 0, z1: 3.7 };
const groundBase = () => clay("#e7d6bd", { rough: 0.95 });

export const Gang: React.FC<{ hideZ?: number; motor?: boolean }> = React.memo(({ hideZ, motor = true }) => {
  const north = !(hideZ !== undefined && hideZ <= GANG_HIDE_Z + 0.01);
  const gateOpen = 1.3;
  const street = useMemo(() => clay("#ffffff", { map: tiles("#d9d3c8", "#c6beb0", 4, 8, [30, 2], true, 3), rough: 0.95 }), []);
  const yardS = useMemo(() => clay("#ffffff", { map: tiles("#f1dcc2", "#dfc4a2", 4, 4, [40, 2], false, 3), rough: 0.9 }), []);
  return (
    <group>
      {/* ground: base, street slab (y = 0), yards (raised 4 cm) */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={groundBase()} receiveShadow>
        <planeGeometry args={[240, 240]} />
      </mesh>
      <mesh geometry={rb(38, 0.2, STREET.z1 - STREET.z0, 0.02)} material={street} position={[0, -0.1, (STREET.z0 + STREET.z1) / 2]} receiveShadow />
      <mesh geometry={rb(38, 0.24, 2.6, 0.02)} material={yardS} position={[0, -0.08, -1.25]} receiveShadow />
      <mesh geometry={rb(38, 0.24, 2.4, 0.02)} material={yardS} position={[0, -0.08, 4.95]} receiveShadow />
      <mesh geometry={rb(38, 0.24, 6.0, 0.02)} material={yardS} position={[0, -0.09, 9.1]} receiveShadow />

      {HOUSES.filter((h) => north || h.face === 1 || h.rot !== undefined).map((h, i) => (
        <House key={i} s={h} />
      ))}

      {FENCES.filter((f) => north || f.z < 1).map((f, i) => (
        <Fence key={i} x0={f.x0} x1={f.x1} z={f.z} gap={f.gap} wall={f.wall} cap={f.cap} />
      ))}
      <Gate x={1.95} z={-0.1} w={1.55} open={gateOpen} color="#4f9f7a" dir={-1} />
      {/* Darto's yard & teras */}
      <Chair p={[-2.4, 0.16, -1.6]} yaw={0.4} color="#e0524a" />
      <Chair p={[-1.65, 0.16, -1.7]} yaw={-0.2} color="#e0524a" />
      <Jemuran p={[5.0, 0.04, -0.9]} len={2.3} yaw={0} />
      <Pot p={[-3.1, 0.04, -0.5]} />
      <Pot p={[-2.5, 0.04, -0.5]} flower="#f6d36b" />
      <Pot p={[3.2, 0.04, -0.5]} s={1.1} flower={null} leaf="#5aa864" />
      {/* street-side pots along the fence */}
      <Pot p={[-3.3, 0, 0.32]} s={0.9} />
      <Pot p={[2.5, 0, 0.32]} s={0.95} flower="#f6d36b" />
      <Pot p={[3.3, 0, 0.32]} s={0.85} flower="#ffffff" />
      <Pot p={[-6.0, 0, 0.32]} s={0.9} flower="#e98a6a" />
      <Pot p={[6.0, 0, 0.32]} s={0.9} />
      {/* pillar-top pots */}
      <Pot p={[-3.7, 1.24, -0.1]} s={0.6} flower="#f39ab0" />
      <Pot p={[3.7, 1.24, -0.1]} s={0.6} flower="#f6d36b" />

      {motor ? <Motor p={MOTOR.p} yaw={MOTOR.yaw} body="#7fc4cf" trim="#f3efe6" /> : null}

      <Pole p={[POLE_AT[0], 0, POLE_AT[1]]} anchors={[[0.5, 3.6, -2.4], [-19.5, 4.2, 0.6], [19, 4.2, 0.6], [4.4, 3.5, 5.0]]} />
      <Tree p={[-4.6, 0, -9.5]} s={1.2} />
      <Tree p={[5.2, 0, -10.5]} s={1.4} leaf="#6aae63" />
      <Tree p={[-12, 0, -10.5]} s={1.3} leaf="#86c47a" />
      {north ? <Tree p={[0.5, 0, 13]} s={1.3} /> : null}

      <Cloud p={[-14, 24, -80]} s={3} />
      <Cloud p={[10, 30, -90]} s={3.6} />
      <Cloud p={[30, 20, -70]} s={2.4} />
      <Cloud p={[-36, 18, -60]} s={2.6} />
      <Cloud p={[0, 22, 90]} s={3} />
      <Cloud p={[60, 22, 0]} s={3} />
      <Cloud p={[-60, 24, 10]} s={3} />
    </group>
  );
});

