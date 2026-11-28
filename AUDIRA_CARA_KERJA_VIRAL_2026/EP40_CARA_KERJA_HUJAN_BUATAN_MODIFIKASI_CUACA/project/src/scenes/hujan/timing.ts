// EP40 timing: film seconds from the locked VO (public/audio/vo-words.json, VO offset 0, ends 90.23 s).
export const FILM_SECONDS = 93.3;
export const OUTRO_SECONDS = 3.0;
/** Scene starts c00..c07 and film end (beat starts from the VO). */
export const CUTS = [0, 8.44, 18.51, 32.63, 44.54, 61.73, 71.55, 82.52, FILM_SECONDS] as const;

export const sceneAt = (t: number) => {
  for (let i = CUTS.length - 2; i >= 0; i--) if (t >= CUTS[i]) return i;
  return 0;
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
export const within = (t: number, a: number, b: number) => t >= a && t < b;
/** 0..1 window with soft edges (fade in after a, out before b). */
export const win = (t: number, a: number, b: number, f = 0.35) => clamp01((t - a) / f) * clamp01((b - t) / f);
