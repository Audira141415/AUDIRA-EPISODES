// NEKAT cast library (original designs): human presets for the duo (T codes) and creature presets with colour
// variants (H codes). A story picks a preset and may override any look field; buyers describe people with the codes
// on the kartu tokoh (`make.mjs --menu`). Pure data + validation (node + browser).
import { SPECIES } from "./species.ts";

export type HairStyle = "short" | "ring" | "none" | "bun" | "long" | "spiky";
export type HatKind = "none" | "peci" | "kerudung" | "topi" | "caping";
export type TopKind = "singlet" | "kaos" | "kemeja" | "daster";
export type BottomKind = "sarung" | "shorts" | "pants" | "skirt";
export type PersonLook = {
  skin: string;
  build?: { s?: number; belly?: number; head?: number };
  hair?: { style: HairStyle; color: string };
  face?: { moustache?: boolean; beard?: boolean; glasses?: boolean; lashes?: boolean; blush?: boolean; brows?: "thin" | "thick" | "bushy" };
  /** color2 = collar / pocket (kemeja) or the stripe colour when stripes: true */
  top: { kind: TopKind; color: string; color2?: string; stripes?: boolean };
  /** sarung: color2 + color3 = the two plaid lines; skirt / pants / shorts: color2 = a waist band */
  bottom: { kind: BottomKind; color: string; color2?: string; color3?: string };
  hat?: { kind: HatKind; color?: string };
  feet?: { kind: "sandal" | "shoes"; color: string; color2?: string };
  towel?: string;
};
export type CreatureLook = { species: string; body: string; accent: string; belly: string; nose: string; eye?: string; pattern?: "stripes" | "spots" | "plain" };

export const PEOPLE: Record<string, { about: string; look: PersonLook }> = {
  bapak: { about: "bapak gang: kaos kutang, sarung kotak, sandal jepit, kumis tebal", look: {
    skin: "#c98d63", hair: { style: "short", color: "#2a2522" }, face: { moustache: true, brows: "thick" },
    top: { kind: "singlet", color: "#f6f3ea" }, bottom: { kind: "sarung", color: "#3f6f8f", color2: "#2c4f69", color3: "#e7c66b" },
    feet: { kind: "sandal", color: "#4c8fd0", color2: "#f2f2f0" } } },
  ibu: { about: "ibu: kerudung, daster panjang, sandal", look: {
    skin: "#d9a27a", build: { belly: 1.02 }, face: { lashes: true, blush: true, brows: "thin" }, hat: { kind: "kerudung", color: "#d9577a" },
    top: { kind: "daster", color: "#6aa6d8", color2: "#f4f1e8" }, bottom: { kind: "skirt", color: "#6aa6d8" },
    feet: { kind: "sandal", color: "#e8833a", color2: "#f2f2f0" } } },
  bocil: { about: "bocil: anak kecil, kaos belang, celana pendek, rambut jabrik", look: {
    skin: "#d09a70", build: { s: 0.72, head: 1.2, belly: 0.92 }, hair: { style: "spiky", color: "#231c18" }, face: { brows: "thin" },
    top: { kind: "kaos", color: "#e2574c", color2: "#fbf7ee", stripes: true }, bottom: { kind: "shorts", color: "#2f4f93" },
    feet: { kind: "sandal", color: "#5b9a4b", color2: "#f2f2f0" } } },
  kakek: { about: "kakek: botak pinggir uban, peci, kemeja, sarung hijau, kacamata", look: {
    skin: "#c08660", build: { s: 0.96, belly: 0.94 }, hair: { style: "ring", color: "#e6e2da" }, face: { moustache: true, glasses: true, brows: "bushy" },
    hat: { kind: "peci", color: "#2b2626" }, top: { kind: "kemeja", color: "#f1ede4", color2: "#d8d2c4" },
    bottom: { kind: "sarung", color: "#3b6b4a", color2: "#2b4f36", color3: "#d8c27a" }, feet: { kind: "sandal", color: "#6b4a2a", color2: "#3a2a1c" } } },
  nenek: { about: "nenek: sanggul uban, kacamata, baju cokelat, rok panjang", look: {
    skin: "#c99470", build: { s: 0.92, belly: 0.96 }, hair: { style: "bun", color: "#cfcac2" }, face: { glasses: true, lashes: true, brows: "thin" },
    top: { kind: "kaos", color: "#a8664a" }, bottom: { kind: "skirt", color: "#6b4a2a", color2: "#e8c58a" },
    feet: { kind: "sandal", color: "#8a5a3a", color2: "#3a2a1c" } } },
  satpam: { about: "satpam: kemeja putih, celana & topi biru tua, sepatu hitam, kumis", look: {
    skin: "#b98058", build: { belly: 1.06 }, hair: { style: "short", color: "#1d1917" }, face: { moustache: true, brows: "thick" },
    hat: { kind: "topi", color: "#2f3a5a" }, top: { kind: "kemeja", color: "#f4f2ec", color2: "#2f3a5a" }, bottom: { kind: "pants", color: "#2f3a5a", color2: "#1d1917" },
    feet: { kind: "shoes", color: "#1d1917" } } },
  pemuda: { about: "pemuda: kaos oranye, celana panjang, rambut jabrik", look: {
    skin: "#c98d63", build: { belly: 0.86 }, hair: { style: "spiky", color: "#1d1917" }, face: { brows: "thick" },
    top: { kind: "kaos", color: "#e8833a" }, bottom: { kind: "pants", color: "#3a5a8a" }, feet: { kind: "sandal", color: "#2c2930", color2: "#f2f2f0" } } },
  mbak: { about: "mbak: rambut panjang, kaos kuning, rok biru muda", look: {
    skin: "#e0b08a", build: { s: 0.97, belly: 0.84 }, hair: { style: "long", color: "#2a1a12" }, face: { lashes: true, blush: true, brows: "thin" },
    top: { kind: "kaos", color: "#f2c94c" }, bottom: { kind: "skirt", color: "#6aa6d8" }, feet: { kind: "sandal", color: "#d9577a", color2: "#f2f2f0" } } },
  pakrt: { about: "pak RT: kemeja marun, peci, celana panjang, perut buncit, kumis", look: {
    skin: "#bf8660", build: { belly: 1.28 }, hair: { style: "short", color: "#1d1917" }, face: { moustache: true, brows: "bushy" },
    hat: { kind: "peci", color: "#1d1917" }, top: { kind: "kemeja", color: "#a3262e", color2: "#e8c58a" }, bottom: { kind: "pants", color: "#3a3532" },
    feet: { kind: "sandal", color: "#3a2a1c", color2: "#6b4a2a" } } },
};

export const CREATURES: Record<string, { about: string; look: CreatureLook }> = {
  "kucing-oren": { about: "kucing oren belang (the classic)", look: { species: "kucing", body: "#f29a3f", accent: "#c8662a", belly: "#fbf3e6", nose: "#e98a8f", eye: "#2a211d", pattern: "stripes" } },
  "kucing-hitam": { about: "kucing hitam, dada putih", look: { species: "kucing", body: "#3d373b", accent: "#2a2528", belly: "#f4efe6", nose: "#e2a0a6", eye: "#e8c34a", pattern: "plain" } },
  "kucing-belang": { about: "kucing belang tiga (putih + bercak oranye)", look: { species: "kucing", body: "#f6f1e7", accent: "#e08a3c", belly: "#ffffff", nose: "#e98a8f", eye: "#2a211d", pattern: "spots" } },
  "kucing-abu": { about: "kucing abu belang", look: { species: "kucing", body: "#a3a8ae", accent: "#6e747c", belly: "#eef0f2", nose: "#e2a0a6", eye: "#2a211d", pattern: "stripes" } },
  "ayam-putih": { about: "ayam putih, jengger merah", look: { species: "ayam", body: "#f7f4ec", accent: "#e6e0d0", belly: "#ffffff", nose: "#f2b33d", eye: "#231c18", pattern: "plain" } },
  "ayam-cokelat": { about: "ayam kampung cokelat", look: { species: "ayam", body: "#b5683c", accent: "#7a3f22", belly: "#e0a466", nose: "#f2b33d", eye: "#231c18", pattern: "plain" } },
  "bebek-putih": { about: "bebek putih, paruh oranye", look: { species: "bebek", body: "#f7f6f0", accent: "#e3e1d8", belly: "#ffffff", nose: "#f39a3a", eye: "#231c18", pattern: "plain" } },
  "bebek-cokelat": { about: "bebek cokelat", look: { species: "bebek", body: "#a87b55", accent: "#6e4d33", belly: "#d9b98f", nose: "#e8a33a", eye: "#231c18", pattern: "plain" } },
  "kambing-putih": { about: "kambing putih", look: { species: "kambing", body: "#f3efe6", accent: "#d9d2c4", belly: "#ffffff", nose: "#e5a3a3", eye: "#2a211d", pattern: "plain" } },
  "kambing-cokelat": { about: "kambing cokelat bercak", look: { species: "kambing", body: "#9a6a45", accent: "#f0e6d6", belly: "#e2c8a4", nose: "#3a2a22", eye: "#2a211d", pattern: "spots" } },
  "kambing-hitam": { about: "kambing hitam", look: { species: "kambing", body: "#3e3836", accent: "#ece6dc", belly: "#6a605c", nose: "#2a2422", eye: "#e8c34a", pattern: "plain" } },
};

const isObj = (x: unknown): x is Record<string, unknown> => !!x && typeof x === "object" && !Array.isArray(x);
const deep = (a: Record<string, unknown>, b: Record<string, unknown>): Record<string, unknown> => {
  const o: Record<string, unknown> = { ...a };
  for (const [k, v] of Object.entries(b)) o[k] = isObj(v) && isObj(a[k]) ? deep(a[k] as Record<string, unknown>, v) : v;
  return o;
};
/** Deep-merge look overrides (later wins). */
export const mergeLook = (a?: Record<string, unknown>, b?: Record<string, unknown>): Record<string, unknown> => deep(a ?? {}, b ?? {});
export const resolvePerson = (preset: string, over?: Record<string, unknown>): PersonLook => {
  const p = PEOPLE[preset];
  if (!p) throw new Error(`person preset "${preset}" does not exist (have: ${Object.keys(PEOPLE).join(", ")})`);
  return (over ? deep(p.look as unknown as Record<string, unknown>, over) : p.look) as unknown as PersonLook;
};
export const resolveCreature = (preset: string, over?: Record<string, unknown>): CreatureLook => {
  const p = CREATURES[preset] ?? Object.values(CREATURES).find((c) => c.look.species === preset);
  if (!p) throw new Error(`creature "${preset}" does not exist (have: ${Object.keys(CREATURES).join(", ")})`);
  return (over ? deep(p.look as unknown as Record<string, unknown>, over) : p.look) as unknown as CreatureLook;
};

// ------------------------------------------------------------------ KARTU TOKOH codes
export const MENU = {
  hair: [
    { code: "R1", name: "pendek", style: "short" }, { code: "R2", name: "botak pinggir", style: "ring" }, { code: "R3", name: "botak", style: "none" },
    { code: "R4", name: "sanggul", style: "bun" }, { code: "R5", name: "panjang", style: "long" }, { code: "R6", name: "jabrik", style: "spiky" },
  ],
  hat: [
    { code: "K1", name: "tanpa", kind: "none" }, { code: "K2", name: "peci", kind: "peci" }, { code: "K3", name: "kerudung", kind: "kerudung" },
    { code: "K4", name: "topi", kind: "topi" }, { code: "K5", name: "caping", kind: "caping" },
  ],
  face: [
    { code: "F1", name: "kumis", face: { moustache: true } }, { code: "F2", name: "jenggot", face: { beard: true } }, { code: "F3", name: "kacamata", face: { glasses: true } },
    { code: "F4", name: "bulu mata", face: { lashes: true } }, { code: "F5", name: "pipi merah", face: { blush: true } }, { code: "F6", name: "alis tebal", face: { brows: "bushy" } },
  ],
  build: [
    { code: "B1", name: "anak", build: { s: 0.72, head: 1.2, belly: 0.92 } }, { code: "B2", name: "kurus", build: { belly: 0.82 } },
    { code: "B3", name: "sedang", build: { belly: 1 } }, { code: "B4", name: "gendut", build: { belly: 1.3 } }, { code: "B5", name: "tinggi", build: { s: 1.08 } },
  ],
  top: [
    { code: "A1", name: "kaos kutang", kind: "singlet" }, { code: "A2", name: "kaos", kind: "kaos" }, { code: "A3", name: "kemeja", kind: "kemeja" }, { code: "A4", name: "daster", kind: "daster" },
  ],
  bottom: [
    { code: "S1", name: "sarung", kind: "sarung" }, { code: "S2", name: "celana pendek", kind: "shorts" }, { code: "S3", name: "celana panjang", kind: "pants" }, { code: "S4", name: "rok panjang", kind: "skirt" },
  ],
  skin: [
    { code: "KL1", name: "kulit terang", hex: "#eac3a0" }, { code: "KL2", name: "kuning langsat", hex: "#dcaa80" },
    { code: "KL3", name: "sawo matang", hex: "#c98d63" }, { code: "KL4", name: "cokelat gelap", hex: "#94603e" },
  ],
  colors: [
    { code: "W1", name: "merah", hex: "#d8412f" }, { code: "W2", name: "oranye", hex: "#e8833a" }, { code: "W3", name: "kuning", hex: "#f2c94c" },
    { code: "W4", name: "hijau", hex: "#5b9a4b" }, { code: "W5", name: "tosca", hex: "#2f9c93" }, { code: "W6", name: "biru muda", hex: "#6aa6d8" },
    { code: "W7", name: "biru", hex: "#3a7bd5" }, { code: "W8", name: "dongker", hex: "#2f3a5a" }, { code: "W9", name: "ungu", hex: "#8a5ab8" },
    { code: "W10", name: "pink", hex: "#d9577a" }, { code: "W11", name: "marun", hex: "#a3262e" }, { code: "W12", name: "cokelat", hex: "#8a5a3a" },
    { code: "W13", name: "krem", hex: "#efe2c4" }, { code: "W14", name: "putih", hex: "#f6f3ea" }, { code: "W15", name: "abu", hex: "#8d8f94" }, { code: "W16", name: "hitam", hex: "#2c2930" },
  ],
} as const;
export const tokohCode = (preset: string) => `T${Object.keys(PEOPLE).indexOf(preset) + 1}`;
export const hewanCode = (preset: string) => `H${Object.keys(CREATURES).indexOf(preset) + 1}`;

export const menuText = () => [
  "KARTU TOKOH codes (buyer says a code or a word → write the field):",
  "  T1…T" + Object.keys(PEOPLE).length + " orang = \"preset\": " + Object.keys(PEOPLE).map((k) => `${tokohCode(k)} ${k}`).join(", "),
  "  H1…H" + Object.keys(CREATURES).length + " hewan = \"creature\": " + Object.keys(CREATURES).map((k) => `${hewanCode(k)} ${k}`).join(", "),
  "  rambut  → hair.style (+ hair.color): " + MENU.hair.map((h) => `${h.code} ${h.name}="${h.style}"`).join(", "),
  "  penutup kepala → hat.kind (+ hat.color): " + MENU.hat.map((h) => `${h.code} ${h.name}="${h.kind}"`).join(", "),
  "  wajah   → face: " + MENU.face.map((f) => `${f.code} ${f.name}=${JSON.stringify(f.face)}`).join(", "),
  "  badan   → build: " + MENU.build.map((b) => `${b.code} ${b.name}=${JSON.stringify(b.build)}`).join(", "),
  "  atasan  → top.kind (+ top.color, top.color2, top.stripes): " + MENU.top.map((t) => `${t.code} ${t.name}="${t.kind}"`).join(", "),
  "  bawahan → bottom.kind (+ bottom.color; sarung color2/color3 = garis kotak): " + MENU.bottom.map((t) => `${t.code} ${t.name}="${t.kind}"`).join(", "),
  "  kulit   → skin: " + MENU.skin.map((c) => `${c.code} ${c.name} ${c.hex}`).join(", "),
  "  warna   → any colour field: " + MENU.colors.map((c) => `${c.code} ${c.name} ${c.hex}`).join(", "),
  "  hewan   → creature look: body, accent (belang / bercak / sayap), belly, nose (hidung / paruh + kaki unggas), eye, pattern stripes|spots|plain",
  "  A colour the buyer names that is not on the card: pick a flat hex close to it (no neon, no gradients).",
].join("\n");

// ------------------------------------------------------------------ validation (buyer-made looks are checked)
const HEX = /^#[0-9a-fA-F]{6}$/;
const RANGE: Record<string, [number, number]> = { s: [0.65, 1.15], belly: [0.8, 1.4], head: [0.85, 1.3] };
export const personProblems = (look: Record<string, unknown>): string[] => {
  const p: string[] = [];
  const known = ["skin", "build", "hair", "face", "top", "bottom", "hat", "feet", "towel"];
  for (const k of Object.keys(look)) if (!known.includes(k)) p.push(`unknown look field "${k}" (have: ${known.join(", ")})`);
  const hex = (v: unknown, where: string) => { if (typeof v !== "string" || !HEX.test(v)) p.push(`${where} must be a colour like "#3a7bd5" (got ${JSON.stringify(v)})`); };
  hex(look.skin, "skin");
  const obj = (k: string, fields: Record<string, "hex" | "bool" | string[] | [number, number]>, required: string[] = [], must = false) => {
    const v = look[k];
    if (v === undefined) { if (must) p.push(`${k} missing`); return; }
    if (!isObj(v)) { p.push(`${k} must be an object`); return; }
    for (const r of required) if (v[r] === undefined) p.push(`${k}.${r} missing`);
    for (const [f, val] of Object.entries(v)) {
      const rule = fields[f];
      if (!rule) { p.push(`unknown ${k} field "${f}" (have: ${Object.keys(fields).join(", ")})`); continue; }
      if (rule === "hex") hex(val, `${k}.${f}`);
      else if (rule === "bool") { if (typeof val !== "boolean") p.push(`${k}.${f} must be true or false`); }
      else if (typeof rule[0] === "number") { const [a, b] = rule as [number, number]; if (typeof val !== "number" || val < a || val > b) p.push(`${k}.${f} must be a number ${a}–${b} (got ${JSON.stringify(val)})`); }
      else if (!(rule as string[]).includes(String(val))) p.push(`${k}.${f} "${val}" unknown (have: ${(rule as string[]).join(", ")})`);
    }
  };
  obj("build", { s: RANGE.s, belly: RANGE.belly, head: RANGE.head });
  obj("hair", { style: MENU.hair.map((h) => h.style), color: "hex" }, ["style", "color"]);
  obj("face", { moustache: "bool", beard: "bool", glasses: "bool", lashes: "bool", blush: "bool", brows: ["thin", "thick", "bushy"] });
  obj("top", { kind: MENU.top.map((t) => t.kind), color: "hex", color2: "hex", stripes: "bool" }, ["kind", "color"], true);
  obj("bottom", { kind: MENU.bottom.map((t) => t.kind), color: "hex", color2: "hex", color3: "hex" }, ["kind", "color"], true);
  obj("hat", { kind: MENU.hat.map((h) => h.kind), color: "hex" }, ["kind"]);
  obj("feet", { kind: ["sandal", "shoes"], color: "hex", color2: "hex" }, ["kind", "color"]);
  if (look.towel !== undefined) hex(look.towel, "towel");
  const top = look.top as Record<string, unknown> | undefined, bottom = look.bottom as Record<string, unknown> | undefined;
  if (top?.kind === "daster" && bottom && bottom.kind !== "skirt") p.push(`top.kind "daster" is a long dress: use bottom.kind "skirt" (same colour)`);
  return p;
};
export const creatureProblems = (look: Record<string, unknown>): string[] => {
  const p: string[] = [];
  const known = ["species", "body", "accent", "belly", "nose", "eye", "pattern"];
  for (const k of Object.keys(look)) if (!known.includes(k)) p.push(`unknown creature field "${k}" (have: ${known.join(", ")})`);
  if (!SPECIES[String(look.species)]) p.push(`species "${look.species}" unknown (have: ${Object.keys(SPECIES).join(", ")}) — another animal needs a new species in src/nekat/species.ts`);
  for (const k of ["body", "accent", "belly", "nose"]) if (typeof look[k] !== "string" || !HEX.test(String(look[k]))) p.push(`${k} must be a colour like "#f29a3f" (got ${JSON.stringify(look[k])})`);
  if (look.eye !== undefined && (typeof look.eye !== "string" || !HEX.test(look.eye))) p.push(`eye must be a colour`);
  if (look.pattern !== undefined && !["stripes", "spots", "plain"].includes(String(look.pattern))) p.push(`pattern "${look.pattern}" unknown (have: stripes, spots, plain)`);
  return p;
};
