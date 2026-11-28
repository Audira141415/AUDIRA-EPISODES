// EP51 shared set — PIXELSTORY indoor basketball arena at night, painted once into albedo layers (back / floor / near).
// Used by the cover, the hook, the payoff and the outro. Art px on the 1080 × 1920 stage (8 screen px per art px → 135 × 240).
// Generic arena: no NBA or team marks. Brand: AUDIRA on the courtside LED board.
import { rng } from "../../kits/pixelstory/core/noise.ts";
import { createAlbedo, painter } from "../../kits/pixelstory/environment/albedo.ts";

export const ROOF_Y = 34;
export const LED_Y = 132;
export const FLOOR_Y = 140;
/** Hero mid-air (feet), the rim he flies to, his floor shadow. */
export const HERO = { x: 54, y: 150 };
export const RIM = { x: 104, y: 92 };
export const SHADOW = { x: 60, y: 186 };
export const SPOT = { x: 70, y: -6 };
export const JUMBO = { x: 34, y: 2, w: 66, h: 26 };

export type P = ReturnType<typeof painter>;

export const buildArena = () => {
  // ---- back: dark roof with truss, hanging jumbotron, two tiers of red/black crowd
  const back = createAlbedo(175, 150, -20, -10);
  const b = painter(back);
  for (let y = -10; y < ROOF_Y; y++) b.hline(-20, y, 175, "sky", { val: 0.12 + (y / ROOF_Y) * 0.16, jitter: 0.05, seed: 23 });
  for (let x = -20; x < 155; x += 12) {
    b.line(x, -10, x + 6, ROOF_Y - 4, "metal", { val: 0.32 });
    b.line(x + 12, -10, x + 6, ROOF_Y - 4, "metal", { val: 0.32 });
  }
  b.hline(-20, ROOF_Y - 4, 175, "metal", { val: 0.5 });
  // jumbotron: steel box with four dark screens (text is HUD, not paint)
  const J = JUMBO;
  b.vline(J.x + 8, -10, J.y + 10, "metal", { val: 0.4 });
  b.vline(J.x + J.w - 8, -10, J.y + 10, "metal", { val: 0.4 });
  b.rect(J.x, J.y, J.w, J.h, "metal", { val: 0.3 });
  b.rect(J.x + 2, J.y + 2, J.w - 4, J.h - 4, "screen", { val: 0.22, emit: 0.2 });
  b.hline(J.x, J.y + J.h, J.w, "amberLamp", { val: 0.8, emit: 0.6 });
  const crowd = (y0: number, h: number, seed: number) => {
    b.rect(-20, y0, 175, h, "stone", { val: 0.22 });
    const r = rng(seed);
    for (let y = y0 + 1; y < y0 + h - 1; y += 2)
      for (let x = -20; x < 155; x++) {
        const v = r();
        if (v < 0.34) b.put(x, y, "book1", { val: 0.55 + r() * 0.3 });
        else if (v < 0.5) b.put(x, y, "ivoryLit", { val: 0.4 + r() * 0.2 });
        else if (v < 0.62) b.put(x, y, "frame", { val: 0.3 });
      }
    b.shade(-20, y0, 175, 2, 0.55);
  };
  crowd(ROOF_Y, 44, 91);
  b.rect(-20, ROOF_Y + 44, 175, 3, "metal", { val: 0.5 });
  crowd(ROOF_Y + 47, LED_Y - ROOF_Y - 47, 1998);

  // ---- floor: LED boards, parquet planks in perspective, paint key, backboard + rim (right)
  const floor = createAlbedo(175, 120, -20, LED_Y - 4);
  const f = painter(floor);
  f.rect(-20, LED_Y, 175, 8, "screen", { val: 0.3, emit: 0.25 });
  f.hline(-20, LED_Y, 175, "metal", { val: 0.8 });
  for (let y = FLOOR_Y; y < LED_Y + 116; y++) {
    const depth = (y - FLOOR_Y) / 100;
    f.hline(-20, y, 175, "wood", { val: 0.6 + depth * 0.16, jitter: 0.08, seed: y * 3 });
  }
  // plank seams: verticals that splay with depth + staggered butt joints
  for (let k = -12; k < 14; k++)
    for (let y = FLOOR_Y; y < LED_Y + 116; y += 2) {
      const x = 67 + k * (6 + (y - FLOOR_Y) * 0.09);
      f.put(x, y, "woodDark", { val: 0.42 });
      if ((y + k * 7) % 22 === 0) f.hline(x, y, 6, "woodDark", { val: 0.45 });
    }
  f.shade(-20, FLOOR_Y, 175, 3, 0.55);
  // paint key (dark red) under the rim, white lines
  f.poly([[84, FLOOR_Y + 6], [140, FLOOR_Y + 6], [150, FLOOR_Y + 40], [72, FLOOR_Y + 40]], "book1", { val: 0.45 });
  f.line(84, FLOOR_Y + 6, 72, FLOOR_Y + 40, "ivoryLit", { val: 0.8 });
  f.hline(72, FLOOR_Y + 40, 78, "ivoryLit", { val: 0.8 });
  f.hline(-20, FLOOR_Y + 6, 175, "ivoryLit", { val: 0.55 });
  // hero shadow, thrown down-left by the overhead spot
  for (let y = 0; y < 4; y++) f.shade(SHADOW.x - 9 + y, SHADOW.y + y, 18 - y * 2, 1, 0.5 + y * 0.1);

  // backboard stanchion + glass + rim (mid layer so the hero flies in front)
  const rim = createAlbedo(60, 110, 86, 70);
  const r = painter(rim);
  r.rect(130, 100, 4, 70, "metal", { val: 0.45 });
  r.rect(120, 168, 22, 8, "metal", { val: 0.35 });
  r.rect(110, 72, 24, 22, "ivoryLit", { val: 0.32 });
  r.rect(112, 74, 20, 18, "screen", { val: 0.18, emit: 0.08 });
  r.rect(117, 82, 10, 8, "ivoryLit", { val: 0.6 });
  r.rect(RIM.x - 7, RIM.y, 14, 2, "amberLamp", { val: 0.85, emit: 0.2 });
  for (let k = 0; k < 6; k++) r.line(RIM.x - 6 + k * 2.4, RIM.y + 2, RIM.x - 4 + k * 1.6, RIM.y + 10, "ivoryLit", { val: 0.65 });

  // ---- near: courtside seat backs + a towel bench, out of focus
  const near = createAlbedo(175, 50, -20, 200);
  const n = painter(near);
  n.rect(-20, 222, 175, 30, "frame", { val: 0.16 });
  for (let x = -20; x < 155; x += 14) {
    n.rect(x + 1, 212, 11, 14, "book1", { val: 0.3 });
    n.hline(x + 1, 212, 11, "book1", { val: 0.5 });
  }
  return { back, floor, rim, near };
};
