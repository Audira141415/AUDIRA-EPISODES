// EP28 timing (seconds). Cuts snapped to VO word boundaries (snap_vo_cuts, audio/vo-words.json).
export const CUTS = [0, 7.661, 20.151, 28.042, 39.021, 52.031, 68.054, 82.085, 93.1];
export const FILM_SECONDS = 93.1;
export const OUTRO_SECONDS = 3.0;
export const EP28_SECONDS = FILM_SECONDS + OUTRO_SECONDS;
export const COVER_T = 2.4;
export const sceneAt = (t: number) => {
  for (let i = CUTS.length - 2; i >= 0; i--) if (t >= CUTS[i]) return i;
  return 0;
};
