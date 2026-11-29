// NEKAT director — data types. A Story is what an author writes (stories/<id>/story.json); a Plan is the compiled
// film. Both are plain JSON: the same Plan drives the picture (Film.tsx), the sound (scripts/lib/nekat-sound.mjs) and
// the QA gate. Pure TypeScript (no React / three): node runs the compiler directly.
import type { V3 } from "./math.ts";
import type { CreatureLook, PersonLook } from "./cast.ts";
import type { BoxTop, Zone } from "./crowd.ts";
import type { Dress } from "./dressing.ts";

export type Box = { min: V3; max: V3 };
export type Cam = { pos: V3; target: V3; fov: number };

// ------------------------------------------------------------------ sets
export type SlopeSpec = { o: V3; e: [number, number]; downYaw: number; angle: number; cols: number; rows: number; dx: number; dz: number; fill?: number };
export type SetMeta = {
  id: string;
  about: string;
  /** where the hero stands in the levels; he always faces +z (toward the cameras) */
  hero: V3;
  /** the partner's spot (the second human of the duo) and facing yaw */
  watch: { p: V3; yaw: number };
  /** the named creature's spot in the opening (y = the surface it sits on) */
  perch: { p: V3; yaw: number };
  /** areas the crowd fills, one layer first (nearest the action first), y = floor height */
  ground: { x0: number; x1: number; z0: number; z1: number; y?: number }[];
  /** things creatures can stand ON (height map boxes x0, x1, z0, z1, top): fence caps, walls, seats */
  tops: BoxTop[];
  /** strips along ledges where creatures climb up at mid counts (dropped onto `tops`) */
  ledges: { cx: number; cz: number; rx: number; rz: number; facing: number }[];
  /** roofs + flat roofs filled at the ending */
  roofs: SlopeSpec[];
  flats: { x0: number; x1: number; z0: number; z1: number; y: number }[];
  /** the crowd keeps out of these (pots, poles, trees, doors) */
  avoid: Zone[];
  /** solid volumes: cameras stay out and need a clear line of sight past them */
  blockers: Box[];
  /** vehicles enter from this x (left), along z = hero.z + 0.75, and stop left of the stage */
  laneFrom: number;
  /** a giant creature rises here (cliffhanger ending): behind a roof */
  giant: { p: V3; scale: number; over: V3 };
  /** camera bounds (x, z) and max height */
  bounds: { x0: number; x1: number; z0: number; z1: number; y1: number };
  /** authored views: the whole set full (peak / ending), and the high crane end */
  wide: Cam;
  top: Cam;
  /** default light */
  light?: "siang" | "sore";
};

// ------------------------------------------------------------------ story (authored)
export type LineSpec = {
  text: string;
  /** who says it (a cast id): a name chip shows, the mouth moves. Without: the narrator / caption voice */
  by?: string;
  /** false = on screen only, not in the voice-over */
  vo?: boolean;
};
export type Backfire = "multiply" | "dodge" | "chase" | "splash" | "stuck";
export type Arrive = "pop" | "burst" | "rain" | "march" | "climb";
export type LevelSpec = {
  tool: string;
  /** counter after this level (default: from counter.curve) */
  to?: number;
  backfire?: Backfire;
  arrive?: Arrive;
  /** text on the LEVEL chip (default: the tool's name) */
  label?: string;
  /** the word the counter jumps on (default: the *starred* word of the level's lines) */
  flip?: string;
  lines?: LineSpec[];
};
export type CastEntry = { preset?: string; creature?: string; tokoh?: string; look?: Record<string, unknown>; name?: string };
export type Story = {
  id: string;
  /** the challenge question, e.g. "Bisa gak Pak Darto ngusir Si Oren?" (or 2–3 lines) */
  title: string | string[];
  set: string;
  time?: "siang" | "sore";
  format?: "portrait" | "landscape";
  part?: number;
  /** series name: the end state is saved to series/<name>/state.json; "continue": true starts from it */
  series?: string;
  continue?: boolean;
  cast: Record<string, CastEntry>;
  hero?: string;
  pest?: string;
  partner?: string;
  counter?: { label?: string; start?: number; curve?: "x2" | "x4" | "x8" | "escalate" | number[] };
  hook?: { lines?: LineSpec[]; say?: boolean };
  levels: LevelSpec[];
  peak?: { to?: number; lines?: LineSpec[] };
  ending: { kind: string; lines?: LineSpec[]; part?: string; next?: string };
  /** set dressing from stories/<id>/props.json (make.mjs fills it) */
  dressing?: Dress[];
};

// ------------------------------------------------------------------ timing
export type Word = { w: string; t: number };
export type Timed = { text: string; t0: number; t1: number; words: Word[] };

// ------------------------------------------------------------------ plan (compiled)
export type PLine = { text: string; by?: string; who?: string; t0: number; t1: number; words: { w: string; t0: number; t1: number }[]; spoken: boolean; /** caption centre line (design px), chosen clear of faces */ y?: number };
export type SegKind = "hook" | "level" | "peak" | "ending";
export type PLevel = { n: number; tool: string; label: string; backfire: Backfire; arrive: Arrive; from: number; to: number; flip: number };
export type Seg = {
  kind: SegKind;
  i: number;
  t0: number;
  t1: number;
  lines: PLine[];
  level?: PLevel;
  peak?: { from: number; to: number; flip: number; vehicle: boolean };
  ending?: { kind: string; part: string; next: string; count: number; vehicle: boolean };
  /** count shown during this segment (before a flip) */
  count: number;
};
export type ShotRole = "hook" | "hook2" | "attempt" | "result" | "level" | "peak" | "end";
export type PShot = {
  i: number; t0: number; t1: number; seg: number; role: ShotRole; a: Cam; b: Cam; shadowAt: V3; shadowBox: number; vis: number;
  /** camera holds key a this long before moving to b */
  hold?: number;
  /** the set hides its pieces beyond this z (the camera stands there) */
  hide?: number;
  /** small tilt (rad) / lens widening applied so a caption clears the faces */
  reframe?: { tilt: number; zoom: number };
};
export type PActor = { id: string; name: string; look: PersonLook };
export type PPest = { id: string; name: string; look: CreatureLook };
export type Cue = { t: number; k: string; n?: number; v?: number };
export type Plan = {
  id: string;
  title: string[];
  set: string;
  light: "siang" | "sore";
  aspect: number;
  duration: number;
  hero: PActor;
  partner?: PActor;
  pest: PPest;
  counter: { label: string; keys: { t: number; n: number }[] };
  /** counter → drawn creatures: exact up to 40, then log up to `cap` (homes in this set) at `end` */
  drawn: { end: number; cap: number };
  part: string;
  segs: Seg[];
  shots: PShot[];
  cues: Cue[];
  audio?: string;
  voiced: boolean;
  dressing?: Dress[];
  warnings: string[];
};
