// EP51 sprites — generic red-and-black #23 basketball player (no face, no team mark), trophies and cups.
// Flat regions finished with the kit's sel-out + form shading. The number 23 is HUD text laid over the shirt.
import { blank, type Palette, type Sprite } from "../../kits/pixelstory/pixel/sprite.ts";
import { finish, type FillSpec, type Material } from "../../kits/pixelstory/pixel/finish.ts";
import { mixHex } from "../../kits/pixelstory/core/palette.ts";

const drawer = (W: number, H: number) => {
  const s = blank(W, H);
  const set = (x: number, y: number, c: string) => {
    if (x >= 0 && y >= 0 && x < W && y < H) s.cells[y * W + x] = c;
  };
  const rect = (x: number, y: number, w: number, h: number, c: string) => {
    for (let yy = 0; yy < h; yy++) for (let xx = 0; xx < w; xx++) set(x + xx, y + yy, c);
  };
  const ell = (cx: number, cy: number, rx: number, ry: number, c: string) => {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++)
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++)
        if (((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1) set(x, y, c);
  };
  const thick = (x0: number, y0: number, x1: number, y1: number, t: number, c: string) => {
    const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) * 2);
    for (let i = 0; i <= n; i++) rect(Math.round(x0 + ((x1 - x0) * i) / n - t / 2 + 0.5), Math.round(y0 + ((y1 - y0) * i) / n - t / 2 + 0.5), t, t, c);
  };
  return { s, set, rect, ell, thick };
};

export const mat = (base: string, shade: string, light: string, out: string): Material => ({ base, shade, light, out });
export const SPEC: Record<string, FillSpec> = {
  g: { mat: mat("g", "G", "y", "o"), region: "cup" },
  G: { mat: mat("G", "o", "g", "o"), region: "cup" },
  a: { mat: mat("a", "A", "e", "o"), region: "ball" },
  k: { mat: mat("k", "K", "l", "u"), region: "skin" },
  r: { mat: mat("r", "R", "q", "x"), region: "shirt" },
  s: { mat: mat("s", "S", "j", "m"), region: "shorts" },
  w: { mat: mat("w", "v", "W", "z"), region: "white" },
  b: { mat: mat("b", "b", "B", "b"), region: "boot" },
  i: { mat: mat("i", "I", "W", "z"), region: "silver" },
};
export const HERO_PAL: Palette = {
  g: "#E9B347", G: "#A8701E", y: "#FFEBA8", o: "#4A2A10",
  a: "#E0702A", A: "#9A4418", e: "#FFB070",
  k: "#8A5A3C", K: "#5E3A24", l: "#B07A54", u: "#2A160C",
  r: "#C8202E", R: "#7A1420", q: "#F0606A", x: "#2A0A10",
  s: "#C8202E", S: "#7A1420", j: "#F0606A", m: "#2A0A10",
  w: "#F3E6CC", v: "#B9A688", W: "#FFF8E8", z: "#4A3A30",
  b: "#22161A", B: "#4A3A3E",
  i: "#C9CED6", I: "#7E8590",
};
export const teamPal = (shirt: string, shorts: string): Palette => ({
  ...HERO_PAL,
  r: shirt, R: mixHex(shirt, "#2A0A14", 0.45), q: mixHex(shirt, "#FFF4DC", 0.35), x: mixHex(shirt, "#0D0809", 0.75),
  s: shorts, S: mixHex(shorts, "#2A0A14", 0.45), j: mixHex(shorts, "#FFF4DC", 0.35), m: mixHex(shorts, "#0D0809", 0.75),
});
export const PAL = {
  HERO: HERO_PAL,
  RIVAL: teamPal("#2A4BB0", "#2A4BB0"),
  BAT: teamPal("#EDE6DA", "#9AA0AA"),
};

/** 36 × 60 hero mid-dunk, flying right: ball raised in the right hand, left knee tucked. No facial features. */
export const dunkFill = (): Sprite => {
  const d = drawer(36, 60);
  // raised arm + ball
  d.thick(22, 18, 30, 6, 4, "k");
  d.ell(31, 4, 4, 4, "a");
  d.set(31, 1, "A"); d.set(31, 2, "A"); d.set(31, 6, "A"); d.set(28, 4, "A"); d.set(34, 4, "A");
  // trailing arm
  d.thick(12, 20, 5, 30, 4, "k");
  // head (shaved, no features) + neck
  d.ell(18, 11, 4.5, 5, "k");
  d.rect(16, 15, 4, 3, "k");
  // jersey: red tank with white trim, arm holes show skin
  for (let y = 18; y < 36; y++) {
    const half = y < 21 ? 5 + (y - 18) : 7;
    d.rect(18 - half, y, half * 2 + 1, 1, "r");
  }
  d.rect(14, 18, 9, 1, "w");
  d.rect(11, 22, 1, 14, "w");
  d.rect(25, 22, 1, 14, "w");
  // shorts (long, 90s cut)
  d.rect(10, 36, 17, 10, "s");
  d.rect(10, 45, 17, 1, "w");
  // tucked left leg (bent forward), straight right leg trailing down
  d.thick(14, 46, 22, 52, 4, "k");
  d.thick(22, 52, 18, 58, 4, "k");
  d.rect(15, 56, 6, 3, "b");
  d.thick(22, 46, 26, 54, 4, "k");
  d.thick(26, 54, 31, 57, 4, "k");
  d.rect(30, 55, 6, 3, "b");
  return finish(d.s, SPEC);
};

export type Pose = "run0" | "run1" | "stand" | "swing";
/** 14 × 28 generic player (tank + shorts) facing right. */
export const playerFill = (pose: Pose): Sprite => {
  const d = drawer(14, 28);
  const arm = (sx: number, hx: number, hy: number) => d.thick(sx, 9, hx, hy, 2, "k");
  const leg = (hx: number, fx: number, fy: number) => {
    d.thick(hx, 20, fx, fy, 2, "k");
    d.rect(fx - 1, fy, 3, 2, "b");
  };
  if (pose === "run0") { arm(4, 2, 14); arm(10, 12, 13); leg(5, 2, 25); leg(9, 11, 24); }
  else if (pose === "run1") { arm(4, 3, 13); arm(10, 12, 14); leg(5, 4, 25); leg(9, 9, 25); }
  else if (pose === "swing") {
    // batter follow-through: both hands high over the left shoulder
    d.thick(4, 9, 2, 4, 2, "k");
    d.thick(10, 9, 3, 4, 2, "k");
    leg(5, 3, 25); leg(9, 11, 25);
  } else { arm(4, 3, 16); arm(10, 11, 16); leg(5, 5, 25); leg(9, 9, 25); }
  d.ell(7, 4, 2.6, 2.8, "k");
  d.rect(6, 7, 3, 1, "k");
  d.rect(4, 8, 7, 8, "r");
  d.rect(4, 16, 7, 4, "s");
  return finish(d.s, SPEC);
};
export const ballFill = (): Sprite => {
  const d = drawer(4, 4);
  d.ell(1.5, 1.5, 1.8, 1.8, "a");
  d.set(1, 1, "A");
  return finish(d.s, SPEC);
};

/** 12 × 18 generic championship trophy: gold basketball on a stem, dark plinth with a gold band. */
export const trophyFill = (): Sprite => {
  const d = drawer(12, 18);
  d.ell(6, 5, 4.6, 4.6, "g");
  d.rect(2, 5, 9, 1, "G");
  d.rect(6, 1, 1, 9, "G");
  d.rect(3, 2, 2, 2, "y");
  d.rect(5, 10, 2, 3, "G");
  d.rect(3, 12, 6, 1, "g");
  d.rect(2, 13, 8, 5, "b");
  d.rect(3, 14, 6, 1, "G");
  return finish(d.s, SPEC);
};
/** 10 × 14 generic finals-MVP cup: silver bowl, gold handles, dark base. */
export const mvpFill = (): Sprite => {
  const d = drawer(10, 14);
  d.rect(2, 1, 6, 5, "i");
  d.rect(3, 6, 4, 1, "i");
  d.rect(0, 2, 2, 1, "g"); d.rect(0, 3, 1, 2, "g");
  d.rect(8, 2, 2, 1, "g"); d.rect(9, 3, 1, 2, "g");
  d.rect(4, 7, 2, 3, "G");
  d.rect(2, 10, 6, 4, "b");
  d.rect(3, 11, 4, 1, "g");
  return finish(d.s, SPEC);
};
