// NEKAT set "sekolah" — the picture (data in sekolah.meta.ts).
import React, { useMemo } from "react";
import { clay, tiles } from "../kit/clay.ts";
import { rb } from "../kit/Person.tsx";
import { B, Bench, Board, Cloud, FlagPole, Planter, School, Tree } from "./parts.tsx";
import { BENCHES, BOARD, FLAG, PLANTERS, SCHOOL } from "./sekolah.meta.ts";

export const Sekolah: React.FC = React.memo(() => {
  const court = useMemo(() => clay("#ffffff", { map: tiles("#dcd8cf", "#c9c3b8", 4, 4, [26, 7], false, 3), rough: 0.95 }), []);
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={clay("#9fcf7a", { rough: 0.95 })} receiveShadow>
        <planeGeometry args={[240, 240]} />
      </mesh>
      <mesh geometry={rb(26, 0.2, 6.4, 0.03)} material={court} position={[0, -0.1, 1.6]} receiveShadow />
      <School {...SCHOOL} />
      {BENCHES.map(([x, z], i) => <Bench key={i} p={[x, 0, z]} color={["#6aa6d8", "#e8833a", "#5b9a4b"][i % 3]} />)}
      {PLANTERS.map(([x, z], i) => <Planter key={i} p={[x, 0, z]} s={1.25} leaf={i ? "#6aae63" : "#79bf6e"} />)}
      <FlagPole p={FLAG} />
      <Board p={BOARD.p} yaw={BOARD.yaw} />
      {/* far side: low wall + trees beyond the field */}
      <B p={[0, 0.5, 21]} s={[40, 1.0, 0.3]} c="#efe6d6" r={0.05} />
      {[-14, -8, -2, 4, 10, 16].map((x, i) => <Tree key={i} p={[x, 0, 23]} s={1.3} leaf={i % 2 ? "#6aae63" : "#86c47a"} />)}
      <Tree p={[-13.5, 0, 2.5]} s={1.3} />
      <Tree p={[13.5, 0, 1.5]} s={1.4} leaf="#6aae63" />
      <Tree p={[-10, 0, -12]} s={1.5} />
      <Tree p={[9, 0, -13]} s={1.6} leaf="#86c47a" />
      <Cloud p={[-14, 24, -80]} s={3} />
      <Cloud p={[10, 30, -90]} s={3.6} />
      <Cloud p={[30, 20, -70]} s={2.4} />
      <Cloud p={[-36, 18, -60]} s={2.6} />
      <Cloud p={[0, 22, 90]} s={3} />
    </group>
  );
});
