// EP39 timing: film length, scene cuts (seconds, from the locked Cartesia VO) and easing helpers.
export const FILM_SECONDS = 90.5;
export const OUTRO_SECONDS = 3.0;
// s0 opening tree · s1 riset wall · s2 kebaruan · s3 emosi · s4 bot & algoritma · s5 UU ITE · s6 pola + penutup
export const CUTS = [0, 7.26, 19.86, 32.99, 44.64, 58.96, 71.69, 90.5];
export const sceneAt = (t: number) => {
  let i = 0;
  while (i < CUTS.length - 2 && t >= CUTS[i + 1]) i++;
  return i;
};
export const clamp01 = (x: number) => Math.min(1, Math.max(0, x));
export const ss = (a: number, b: number, t: number) => {
  const x = clamp01((t - a) / (b - a));
  return x * x * (3 - 2 * x);
};
export const lin = (a: number, b: number, t: number) => clamp01((t - a) / (b - a));
export const easeInCubic = (x: number) => x * x * x;
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeOutBack = (x: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// 0 outside [a, b], fades in/out over 0.35 s at the edges
export const within = (t: number, a: number, b: number) => clamp01((t - a) / 0.35) * clamp01((b - t) / 0.35);
