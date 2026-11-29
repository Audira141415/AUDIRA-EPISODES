// NEKAT tool library as DATA: every tool the hero tries, with its chip label, how it is used, how long the gag
// takes, which targets it can reach, what effect it has on them and the default backfire / arrival. The choreography
// for each `act` lives in acts.ts; the sound cues in scripts/lib/nekat-sound.mjs. Pure data (node + browser).
import type { Arrive, Backfire } from "./types.ts";

export type Effect = "hit" | "spray" | "suck" | "blow" | "lure" | "scare" | "catch" | "cover" | "fly" | "trap";
export type ToolDef = {
  label: string;
  about: string;
  /** choreography id in acts.ts */
  act: string;
  effect: Effect;
  /** tool time (s) when the counter jumps; the choreography before it stretches / holds to fit the line timing */
  flip: number;
  /** tool time of the impact (the effect reaches the targets) */
  impact: number;
  /** targets the tool works on (taken from the crowd nearest the stage), and where they wait (hero-local x / z) */
  targets: number;
  zone: [number, number, number, number];
  backfire: Backfire;
  arrive: Arrive;
  /** shortest sensible level (s) without a voice */
  min: number;
  /** the hero rides it (sits inside, stays out of his spot) */
  vehicle?: boolean;
  /** sound cue name for the tool's own noise */
  sound: string;
};

export const TOOLS: Record<string, ToolDef> = {
  sapu: { label: "SAPU", about: "broom swat (sapu ijuk)", act: "sapu", effect: "hit", flip: 1.42, impact: 0.64, targets: 3, zone: [-0.6, 0.55, 0.8, 1.35], backfire: "dodge", arrive: "pop", min: 2.3, sound: "swish" },
  selang: { label: "SELANG AIR", about: "garden hose spray from a reel", act: "selang", effect: "spray", flip: 1.3, impact: 0.55, targets: 4, zone: [-0.8, 0.7, 1.45, 2.4], backfire: "multiply", arrive: "pop", min: 2.3, sound: "water" },
  ember: { label: "EMBER AIR", about: "a bucket of water thrown in one splash", act: "ember", effect: "spray", flip: 1.2, impact: 0.62, targets: 4, zone: [-0.8, 0.7, 1.4, 2.3], backfire: "splash", arrive: "pop", min: 2.2, sound: "splash" },
  vacuum: { label: "PENYEDOT DEBU", about: "vacuum cleaner sucks them in… the canister swells and bursts", act: "vacuum", effect: "suck", flip: 1.6, impact: 0.2, targets: 5, zone: [-0.95, 0.7, 1.15, 2.2], backfire: "multiply", arrive: "burst", min: 2.6, sound: "vacuum" },
  damkar: { label: "MOBIL DAMKAR MINI", about: "ride-on mini fire truck drives in and sprays from its cannon", act: "damkar", effect: "spray", flip: 1.7, impact: 1.15, targets: 6, zone: [-0.95, 0.95, 0.9, 2.5], backfire: "multiply", arrive: "pop", min: 2.8, vehicle: true, sound: "siren" },
  kipas: { label: "KIPAS ANGIN RAKSASA", about: "giant standing fan blows them away… they come to cool off", act: "kipas", effect: "blow", flip: 1.4, impact: 0.7, targets: 5, zone: [-0.5, 0.95, 1.1, 2.1], backfire: "multiply", arrive: "march", min: 2.4, sound: "fan" },
  jaring: { label: "JARING", about: "net on a pole swoops over them… the bag bursts", act: "jaring", effect: "catch", flip: 1.45, impact: 0.66, targets: 3, zone: [-0.42, 0.42, 1.38, 1.95], backfire: "multiply", arrive: "burst", min: 2.3, sound: "swish" },
  umpan: { label: "UMPAN IKAN", about: "a bowl of fish slid out as bait… everyone comes to eat", act: "umpan", effect: "lure", flip: 1.4, impact: 0.85, targets: 5, zone: [-0.95, 0.95, 0.9, 2.5], backfire: "multiply", arrive: "march", min: 2.4, sound: "clink" },
  toa: { label: "TOA", about: "megaphone shout (sound rings)… they drop in from everywhere", act: "toa", effect: "scare", flip: 1.2, impact: 0.5, targets: 5, zone: [-0.85, 0.85, 1.2, 2.4], backfire: "multiply", arrive: "rain", min: 2.2, sound: "toa" },
  terompet: { label: "TEROMPET", about: "paper party horn blast (rings)… more arrive", act: "terompet", effect: "scare", flip: 1.2, impact: 0.5, targets: 5, zone: [-0.85, 0.85, 1.2, 2.4], backfire: "multiply", arrive: "rain", min: 2.2, sound: "horn" },
  payung: { label: "PAYUNG", about: "umbrella opened like a shield… then it rains creatures", act: "payung", effect: "cover", flip: 1.25, impact: 0.6, targets: 4, zone: [-0.7, 0.7, 1.0, 1.9], backfire: "multiply", arrive: "rain", min: 2.3, sound: "fwump" },
  drone: { label: "DRONE MAINAN", about: "toy drone with a remote buzzes them… they chase it back", act: "drone", effect: "fly", flip: 1.35, impact: 0.75, targets: 4, zone: [-0.8, 0.8, 1.4, 2.4], backfire: "chase", arrive: "march", min: 2.4, sound: "drone" },
  kardus: { label: "KARDUS JEBAKAN", about: "box propped on a stick drops over one (he yanks the string)… tipped up: more pour out", act: "kardus", effect: "trap", flip: 1.2, impact: 0.74, targets: 1, zone: [-0.05, 0.05, 0.92, 0.98], backfire: "multiply", arrive: "burst", min: 2.3, sound: "thump" },
};

export const BACKFIRES: Record<Backfire, string> = {
  multiply: "they just multiply (the tool's own arrival style)",
  dodge: "the targets dodge before it lands; copies pop up",
  chase: "the crowd turns on the hero; he backs away, arms up",
  splash: "it bounces back on the hero (water drips / a dust puff)",
  stuck: "the tool jams; he tugs and tugs while more arrive anyway",
};
export const ARRIVALS: Record<Arrive, string> = {
  pop: "pop up in a wave with clay puffs",
  burst: "fly out of the tool (canister / net / box) in volleys",
  rain: "fall from the sky and land with a squash",
  march: "hop in from outside the frame",
  climb: "hop up onto fences, benches and walls",
};
export const ENDINGS: Record<string, string> = {
  nap: "he gives up and naps on his back on the creature mountain (face up, Zzz), crane up to the whole set",
  adopt: "he sits on a chair, the named one on his lap — 'ya udah, dipelihara'",
  run: "he runs off past the camera; the crowd pours after him",
  cliffhanger: "relief… then a GIANT one rises behind the roof; he turns: shock",
  menyerah: "he sits down, they pile round him to the chest, a white flag goes up",
};
