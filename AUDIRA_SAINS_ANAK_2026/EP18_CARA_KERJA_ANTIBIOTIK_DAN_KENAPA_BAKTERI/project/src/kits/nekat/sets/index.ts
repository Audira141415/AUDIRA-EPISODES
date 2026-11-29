// NEKAT sets registry (pure data). A new set = a meta file (spots, crowd areas, tops, blockers…) + a picture
// component registered in scenes.tsx. See KIT.md › Adding a set.
import type { SetMeta } from "../types.ts";
import { GANG, GANG_HIDE_Z } from "./gang.meta.ts";
import { KEBUN } from "./kebun.meta.ts";
import { SEKOLAH } from "./sekolah.meta.ts";

export const SETS: Record<string, SetMeta> = { gang: GANG, kebun: KEBUN, sekolah: SEKOLAH };
/** Sets whose far side (z beyond the value) hides while the camera stands there. */
export const HIDE_Z: Record<string, number> = { gang: GANG_HIDE_Z };
