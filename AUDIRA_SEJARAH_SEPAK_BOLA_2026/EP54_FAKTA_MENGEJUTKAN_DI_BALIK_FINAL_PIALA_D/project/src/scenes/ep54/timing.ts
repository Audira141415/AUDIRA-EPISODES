// EP54 timing: film length, scene cuts (seconds, from the locked Cartesia VO, 105.9 s) and easing helpers.
export const FILM_SECONDS = 106.0;
export const OUTRO_SECONDS = 3.0;
export const TOTAL_SECONDS = FILM_SECONDS + OUTRO_SECONDS;
// s0 studio hook, s1 Lusail, s2 2-0, s3 comeback 2-2, s4 extra time 3-3, s5 shootout, s6 trophy, s7 studio close
export const CUTS = [0, 11.3, 29.45, 43.05, 55.9, 75.45, 89.8, 100.2, TOTAL_SECONDS];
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
export const easeOutCubic = (x: number) => 1 - Math.pow(1 - x, 3);
export const easeOutBack = (x: number) => {
  const c = 1.4;
  return 1 + (c + 1) * Math.pow(x - 1, 3) + c * Math.pow(x - 1, 2);
};
export const mix = (a: number, b: number, k: number) => a + (b - a) * k;
// 0 outside [a, b], fades in and out over 0.35 s at the edges
export const within = (t: number, a: number, b: number) => clamp01((t - a) / 0.35) * clamp01((b - t) / 0.35);
