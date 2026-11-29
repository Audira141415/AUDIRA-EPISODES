// NEKAT set pictures by id (the data lives in index.ts).
import React from "react";
import { Gang } from "./Gang.tsx";
import { Kebun } from "./Kebun.tsx";
import { Sekolah } from "./Sekolah.tsx";

export const SET_PICTURES: Record<string, React.FC<{ hideZ?: number }>> = {
  gang: ({ hideZ }) => <Gang hideZ={hideZ} />,
  kebun: () => <Kebun />,
  sekolah: () => <Sekolah />,
};
