// EP51 film sets beyond the arena, painted once into albedo (material + value) and relit per frame.
// Art px (8 screen px each); visible frame at rest is 0..135 × 0..240. Each returns { back, mid, near }.
//   shelf()    B1/B3  trophy corridor: 6 lit niches, brass plaques (warm yellow)
//   diamond()  B2     baseball diamond at dusk: fence + sky (back), infield dirt + bases (mid), dugout rail (near)
//   stage()    C      black podium stage under one gold spot
//   arcade()   D      dark game room: arcade cabinet with a big screen, joystick deck in front
//   dayBoard() E1     daytime arena scoreboard, pale blue: sky + roof (back), board frame (mid), seat backs (near)
//   ringCase() E2     glass display case with two shelves for rings
//   vault()    F      dim red vault room: steel door + three lock plates
import { rng } from "../../kits/pixelstory/core/noise.ts";
import { createAlbedo, painter } from "../../kits/pixelstory/environment/albedo.ts";
import { floor, plankWall } from "../../kits/pixelstory/environment/props.ts";

// ---------------------------------------------------------------- shelf (B1, B3)
export const SHELF = { Y: 150, slot: (i: number) => 14 + i * 34, PLAQUE_Y: 156, N: 6 };
export const shelf = () => {
  const back = createAlbedo(300, 330, -50, -75);
  const b = painter(back);
  plankWall(b, -50, -75, 300, 330, { mat: "woodDark", base: 0.32, seed: 23 });
  for (let i = 0; i < SHELF.N; i++) {
    const x = SHELF.slot(i);
    b.rect(x - 13, 92, 26, 58, "woodDark", { val: 0.16 });
    b.disc(x, 92, 13, "woodDark", { val: 0.16 });
    b.hline(x - 6, 82, 12, "amberLamp", { val: 0.95, emit: 0.7 });
  }
  b.rect(-50, 60, 300, 4, "wood", { val: 0.6 });
  b.hline(-50, 64, 300, "woodDark", { val: 0.2 });
  const mid = createAlbedo(300, 120, -50, 146);
  const m = painter(mid);
  m.rect(-50, SHELF.Y, 300, 4, "wood", { val: 0.8, ny: -1 });
  m.hline(-50, SHELF.Y, 300, "ivoryLit", { val: 0.5 });
  m.shade(-50, SHELF.Y + 4, 300, 2, 0.55);
  m.rect(-50, SHELF.Y + 6, 300, 110, "woodDark", { val: 0.32, jitter: 0.04, seed: 21 });
  for (let i = 0; i < SHELF.N; i++) {
    const x = SHELF.slot(i);
    m.rect(x - 12, SHELF.PLAQUE_Y, 24, 9, "metal", { val: 0.75 });
    m.hline(x - 12, SHELF.PLAQUE_Y, 24, "metal", { val: 0.95 });
    m.rect(x - 15, 172, 30, 46, "woodDark", { val: 0.24 });
    m.hline(x - 15, 172, 30, "wood", { val: 0.45 });
  }
  const near = createAlbedo(320, 140, -60, 204);
  const n = painter(near);
  n.rect(-60, 214, 320, 130, "woodDark", { val: 0.2 });
  n.rect(-60, 210, 320, 4, "metal", { val: 0.6 });
  n.hline(-60, 210, 320, "metal", { val: 0.9 });
  return { back, mid, near };
};

// ---------------------------------------------------------------- diamond (B2)
export const DIAMOND = { HOME: { x: 67, y: 196 }, FENCE_Y: 96, BAT: { x: 54, y: 196 } };
export const diamond = () => {
  const back = createAlbedo(220, 190, -42, -75);
  const b = painter(back);
  for (let y = -75; y < DIAMOND.FENCE_Y; y++) b.hline(-42, y, 220, "dusk", { val: 0.42 + ((y + 75) / 171) * 0.45, jitter: 0.04, seed: 9 });
  b.disc(30, 70, 10, "amberLamp", { val: 0.95, emit: 0.9 });
  b.rect(-42, DIAMOND.FENCE_Y, 220, 12, "leaf", { val: 0.3 });
  b.hline(-42, DIAMOND.FENCE_Y, 220, "ivoryLit", { val: 0.6 });
  for (let x = -40; x < 178; x += 9) b.vline(x, DIAMOND.FENCE_Y + 1, 11, "leaf", { val: 0.22 });
  const mid = createAlbedo(240, 160, -52, 106);
  const m = painter(mid);
  for (let y = 108; y < 266; y++) {
    const band = Math.floor((y - 108) / 7) % 2;
    m.hline(-52, y, 240, "leaf", { val: 0.6 + band * 0.08 + ((y - 108) / 150) * 0.12, jitter: 0.06, seed: y });
  }
  // infield dirt diamond in perspective, bases as ivory squares
  const H = DIAMOND.HOME;
  m.poly([[H.x, H.y + 6], [H.x + 58, 160], [H.x, 128], [H.x - 58, 160]], "mesa", { val: 0.62, jitter: 0.06, seed: 4 });
  m.poly([[H.x, H.y - 6], [H.x + 34, 162], [H.x, 142], [H.x - 34, 162]], "leaf", { val: 0.66 });
  m.disc(H.x, 160, 4, "mesa", { val: 0.7 });
  for (const [x, y] of [[H.x + 55, 160], [H.x, 129], [H.x - 55, 160]] as const) m.rect(x - 2, y - 1, 4, 3, "ivoryLit", { val: 0.9 });
  m.poly([[H.x - 2, H.y], [H.x + 2, H.y], [H.x + 2, H.y + 2], [H.x, H.y + 3], [H.x - 2, H.y + 2]], "ivoryLit", { val: 0.95 });
  m.line(H.x, H.y, H.x + 60, 158, "ivoryLit", { val: 0.6 });
  m.line(H.x, H.y, H.x - 60, 158, "ivoryLit", { val: 0.6 });
  const near = createAlbedo(240, 70, -52, 206);
  const n = painter(near);
  n.rect(-52, 222, 240, 50, "frame", { val: 0.18 });
  n.rect(-52, 216, 240, 4, "metal", { val: 0.55 });
  n.hline(-52, 216, 240, "metal", { val: 0.85 });
  return { back, mid, near };
};

// ---------------------------------------------------------------- stage (C)
export const STAGE = { FLOOR_Y: 150, slot: (i: number) => 22 + i * 18, BARS: [184, 214] };
export const stage = () => {
  const back = createAlbedo(320, 300, -50, -75);
  const b = painter(back);
  for (let x = -50; x < 270; x++) {
    const f = 0.5 + 0.5 * Math.sin(x * 0.5);
    b.vline(x, -75, 225, "frame", { val: 0.12 + f * 0.16, jitter: 0.03, seed: x + 51 });
  }
  b.hline(-50, -42, 320, "amberLamp", { val: 0.7, emit: 0.35 });
  const mid = createAlbedo(320, 120, -50, 140);
  const m = painter(mid);
  floor(m, -50, STAGE.FLOOR_Y, 320, 110, 51);
  m.hline(-50, STAGE.FLOOR_Y, 320, "wood", { val: 0.9, ny: -1 });
  // long black podium with six gold pedestals
  m.rect(10, STAGE.FLOOR_Y - 10, 116, 10, "frame", { val: 0.3 });
  m.hline(10, STAGE.FLOOR_Y - 10, 116, "amberLamp", { val: 0.8 });
  for (let i = 0; i < 6; i++) m.rect(STAGE.slot(i) - 5, STAGE.FLOOR_Y - 14, 10, 4, "metal", { val: 0.7 });
  m.shade(8, STAGE.FLOOR_Y, 120, 3, 0.55);
  for (const x of STAGE.BARS) m.shade(x - 12, STAGE.FLOOR_Y, 24, 2, 0.4);
  const near = createAlbedo(340, 140, -60, 206);
  const n = painter(near);
  n.rect(-60, 226, 340, 120, "frame", { val: 0.16 });
  for (let x = -60; x < 280; x += 16) n.disc(x + 8, 226, 7, "frame", { val: 0.2 });
  return { back, mid, near };
};

// ---------------------------------------------------------------- arcade (D)
export const ARCADE = { SCREEN: { x: 20, y: 30, w: 95, h: 104 }, DECK_Y: 150 };
export const arcade = () => {
  const back = createAlbedo(200, 300, -32, -75);
  const b = painter(back);
  plankWall(b, -32, -75, 200, 300, { mat: "book3", base: 0.2, seed: 7 });
  const r = rng(51);
  for (let i = 0; i < 40; i++) b.put(-30 + Math.floor(r() * 196), -70 + Math.floor(r() * 120), "teal", { val: 0.6, emit: 0.4 });
  const mid = createAlbedo(170, 220, -18, 10);
  const m = painter(mid);
  const S = ARCADE.SCREEN;
  m.rect(S.x - 12, S.y - 22, S.w + 24, 18, "book1", { val: 0.5 }); // marquee box
  m.rect(S.x - 12, S.y - 4, S.w + 24, S.h + 8, "frame", { val: 0.3 });
  m.rect(S.x, S.y, S.w, S.h, "screen", { val: 0.15, emit: 0.1 });
  m.rect(S.x - 14, ARCADE.DECK_Y - 12, S.w + 28, 14, "frame", { val: 0.4 });
  m.hline(S.x - 14, ARCADE.DECK_Y - 12, S.w + 28, "metal", { val: 0.8 });
  m.rect(S.x - 10, ARCADE.DECK_Y + 2, S.w + 20, 80, "book1", { val: 0.32 });
  const near = createAlbedo(200, 80, -32, 196);
  const n = painter(near);
  n.rect(-32, 214, 200, 60, "frame", { val: 0.22 });
  n.hline(-32, 214, 200, "metal", { val: 0.6 });
  // joystick + buttons, out of focus
  n.vline(30, 200, 14, "metal", { val: 0.6 });
  n.disc(30, 200, 4, "book1", { val: 0.75 });
  for (const [x, c] of [[78, "book1"], [92, "amberLamp"], [106, "teal"]] as const) n.disc(x, 210, 4, c, { val: 0.8 });
  return { back, mid, near };
};

// ---------------------------------------------------------------- dayBoard (E1)
export const BOARD = { x: 10, y: 40, w: 115, h: 100 };
export const dayBoard = () => {
  const back = createAlbedo(220, 260, -42, -75);
  const b = painter(back);
  for (let y = -75; y < 185; y++) b.hline(-42, y, 220, "sky", { val: 0.72 + (y / 260) * 0.2, jitter: 0.03, seed: 5 });
  for (let x = -42; x < 178; x += 10) b.line(x, -75, x + 5, 20, "metal", { val: 0.55 });
  b.hline(-42, 20, 220, "metal", { val: 0.75 });
  const mid = createAlbedo(160, 160, -12, 30);
  const m = painter(mid);
  const B = BOARD;
  m.rect(B.x - 4, B.y - 4, B.w + 8, B.h + 8, "metal", { val: 0.5 });
  m.rect(B.x, B.y, B.w, B.h, "screen", { val: 0.12, emit: 0.05 });
  m.vline(B.x + B.w / 2 - 2, B.y + B.h + 4, 40, "metal", { val: 0.45 });
  m.vline(B.x + B.w / 2 + 2, B.y + B.h + 4, 40, "metal", { val: 0.45 });
  const near = createAlbedo(220, 80, -42, 196);
  const n = painter(near);
  n.rect(-42, 222, 220, 50, "teal", { val: 0.3 });
  for (let x = -42; x < 178; x += 13) {
    n.rect(x + 1, 208, 11, 16, "teal", { val: 0.5 });
    n.hline(x + 1, 208, 11, "teal", { val: 0.75 });
  }
  return { back, mid, near };
};

// ---------------------------------------------------------------- ringCase (E2)
export const CASE = { x: -10, y: 70, w: 260, ROW1: 104, ROW2: 150 };
export const ringCase = () => {
  const back = createAlbedo(320, 300, -50, -75);
  const b = painter(back);
  plankWall(b, -50, -75, 320, 300, { mat: "woodDark", base: 0.24, seed: 61 });
  const mid = createAlbedo(300, 140, -40, 64);
  const m = painter(mid);
  const C = CASE;
  m.rect(C.x, C.y, C.w, 100, "frame", { val: 0.2 });
  for (const y of [C.ROW1, C.ROW2]) {
    m.rect(C.x, y, C.w, 3, "metal", { val: 0.7, ny: -1 });
    m.shade(C.x, y + 3, C.w, 2, 0.5);
  }
  m.rect(C.x, C.y + 100, C.w, 30, "woodDark", { val: 0.35 });
  m.hline(C.x, C.y, C.w, "ivoryLit", { val: 0.8 });
  const near = createAlbedo(320, 90, -50, 196);
  const n = painter(near);
  n.rect(-50, 206, 320, 80, "woodDark", { val: 0.24 });
  n.hline(-50, 206, 320, "metal", { val: 0.8 });
  return { back, mid, near };
};

// ---------------------------------------------------------------- vault (F)
export const VAULT = { DOOR: { x: 67, y: 100, r: 56 }, LOCKS: [34, 67, 100], LOCK_Y: 170 };
export const vault = () => {
  const back = createAlbedo(220, 300, -42, -75);
  const b = painter(back);
  for (let y = -75; y < 225; y++) b.hline(-42, y, 220, "dusk", { val: 0.24 + Math.sin(y * 0.5) * 0.03, jitter: 0.04, seed: 77 });
  for (let x = -42; x < 178; x += 16) b.vline(x, -75, 300, "dusk", { val: 0.16 });
  const D = VAULT.DOOR;
  b.disc(D.x, D.y, D.r + 4, "metal", { val: 0.3 });
  b.disc(D.x, D.y, D.r, "metal", { val: 0.52, jitter: 0.04, seed: 8 });
  b.disc(D.x, D.y, D.r - 8, "metal", { val: 0.42 });
  for (let k = 0; k < 8; k++) {
    const a = (k / 8) * Math.PI * 2;
    b.disc(D.x + Math.cos(a) * (D.r - 4), D.y + Math.sin(a) * (D.r - 4), 2, "metal", { val: 0.8 });
  }
  b.disc(D.x, D.y, 10, "metal", { val: 0.7 });
  const mid = createAlbedo(220, 120, -42, 140);
  const m = painter(mid);
  floor(m, -42, 160, 220, 100, 71);
  for (const x of VAULT.LOCKS) {
    m.rect(x - 13, VAULT.LOCK_Y - 26, 26, 30, "metal", { val: 0.35 });
    m.hline(x - 13, VAULT.LOCK_Y - 26, 26, "metal", { val: 0.75 });
    m.shade(x - 13, VAULT.LOCK_Y + 4, 26, 2, 0.5);
  }
  const near = createAlbedo(220, 80, -42, 200);
  const n = painter(near);
  for (let x = -42; x < 178; x += 22) n.rect(x, 200, 5, 80, "metal", { val: 0.28 });
  n.rect(-42, 226, 220, 60, "frame", { val: 0.16 });
  return { back, mid, near };
};
