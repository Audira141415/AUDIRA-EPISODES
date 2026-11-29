// NEKAT set "kebun" — the picture (data in kebun.meta.ts).
import React from "react";
import { clay } from "../kit/clay.ts";
import { rb } from "../kit/Person.tsx";
import { B, BambooFence, Banana, Cart, Cloud, Gentong, HayBale, Hills, House, Kandang, Palm, Pot, Saung, Terraces, Tree, Well } from "./parts.tsx";
import { BALE, CART, KANDANG, KEBUN_HOUSE, SAUNG, WELL } from "./kebun.meta.ts";

export const Kebun: React.FC = React.memo(() => (
  <group>
    <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.02, 0]} material={clay("#9fcf7a", { rough: 0.95 })} receiveShadow>
      <planeGeometry args={[240, 240]} />
    </mesh>
    <mesh geometry={rb(16, 0.2, 5.6, 0.05)} material={clay("#d9b98a", { rough: 0.95 })} position={[0, -0.1, 1.6]} receiveShadow />
    <mesh geometry={rb(5.5, 0.2, 1.4, 0.05)} material={clay("#d4b283", { rough: 0.95 })} position={[0, -0.09, -1.05]} receiveShadow />
    <House s={KEBUN_HOUSE} />
    <Kandang {...KANDANG} />
    <HayBale p={BALE.p} s={BALE.s} />
    <HayBale p={[-5.6, 0, -0.3]} />
    <HayBale p={[-5.6, 0.62, -0.3]} s={[0.7, 0.62, 0.5]} yaw={0.2} />
    <Well p={WELL} />
    <Cart p={CART.p} yaw={CART.yaw} />
    <Gentong p={[1.9, 0, -0.3]} />
    <Pot p={[0.9, 0, -0.5]} leaf="#5aa864" flower={null} />
    <Saung p={SAUNG.p} yaw={SAUNG.yaw} />
    <BambooFence x0={-12} x1={-5.0} z={-0.95} />
    <BambooFence x0={8.0} x1={13} z={-0.95} />
    <BambooFence x0={-12} x1={12} z={-8.2} />
    <Banana p={[-6.8, 0, -1.6]} />
    <Banana p={[8.8, 0, -1.4]} s={1.1} yaw={0.6} />
    <Banana p={[-9.5, 0, 1.5]} s={0.95} yaw={1.2} />
    <Banana p={[10.5, 0, 2.5]} yaw={2.2} />
    <Palm p={[-3.0, 0, -6.0]} s={1.15} />
    <Palm p={[7.0, 0, -8.0]} s={1.3} lean={-0.1} />
    <Palm p={[11.0, 0, -4.5]} s={1.2} />
    <Tree p={[-11.5, 0, -6.5]} s={1.3} />
    <Tree p={[12.5, 0, -7.5]} s={1.4} leaf="#6aae63" />
    <Tree p={[-13, 0, 6]} s={1.2} leaf="#86c47a" />
    <Tree p={[13, 0, 7]} s={1.3} />
    <B p={[0, 0.25, 11]} s={[30, 0.5, 0.8]} c="#7fb866" r={0.2} shadow={false} />
    <Terraces z0={-9.0} rows={8} />
    <Hills z={-70} />
    <Cloud p={[-14, 24, -80]} s={3} />
    <Cloud p={[12, 30, -90]} s={3.6} />
    <Cloud p={[32, 20, -70]} s={2.4} />
    <Cloud p={[-38, 18, -60]} s={2.6} />
    <Cloud p={[0, 22, 90]} s={3} />
  </group>
));
