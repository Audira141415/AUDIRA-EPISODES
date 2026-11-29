// NEKAT caption layout (pure TypeScript, shared by the HUD and the compiler): how a caption line wraps and sizes, the
// screen boxes it fills (text + speaker chip) and where it may sit. The compiler keeps every caption off the hero's and
// the partner's heads (and the tool's working end during a level) by moving the line to the nearest free height.

/** Break a long caption into two lines at the space nearest the middle (an explicit \n wins). */
export const wrap = (s: string) => {
  if (s.includes("\n") || s.replace(/\*/g, "").length <= 20) return s;
  const mid = s.length / 2;
  let best = -1;
  for (let i = 0; i < s.length; i++) if (s[i] === " " && (best < 0 || Math.abs(i - mid) < Math.abs(best - mid))) best = i;
  return best < 0 ? s : s.slice(0, best) + "\n" + s.slice(best + 1);
};
/** Font size that keeps the longest line inside `width` (Lilita One ≈ 0.52 em per letter). */
export const fitSize = (text: string, size: number, width: number) => {
  const longest = Math.max(...text.split("\n").map((l) => l.replace(/\*/g, "").length));
  const per = size * 0.52;
  return longest * per > width ? Math.max(size * 0.62, width / (longest * 0.52)) : size;
};

/** Design frame of the HUD (the overlay is drawn at this size and scaled to the video). */
export const frameOf = (wide: boolean) => (wide ? { W: 1920, H: 1080 } : { W: 1080, H: 1920 });
export const CAPTION = {
  size: (wide: boolean) => (wide ? 80 : 100),
  width: (wide: boolean) => (wide ? 1500 : 980),
  chip: 82,
};
export type Rect = { x0: number; x1: number; y0: number; y1: number };

// Lilita One advance widths (1/1000 em) for " "…"~", "…", "é", "è" — read from public/nekat/LilitaOne-Regular.ttf (hmtx).
const GLYPHS = " !\"#$%&'()*+,-./0123456789:;<=>?@ABCDEFGHIJKLMNOPQRSTUVWXYZ[\\]^_`abcdefghijklmnopqrstuvwxyz{|}~…éè";
const ADV = [188,287,460,833,531,798,667,301,430,422,557,602,305,525,229,573,639,406,525,528,598,524,575,500,570,565,277,277,484,580,450,584,867,655,594,561,616,493,472,621,644,429,462,620,435,907,648,696,570,706,590,531,502,628,661,953,683,615,563,385,587,385,687,636,350,517,520,424,565,486,375,516,501,273,271,531,272,788,551,513,555,511,396,450,368,544,521,752,557,537,454,362,628,362,459,909,486,486];
/** Rendered width (px) of one line in Lilita One at `size`, with letter-spacing and the outside half of the stroke. */
export const textWidth = (line: string, size: number, spacing = 1, stroke = 0.16) => {
  let em = 0, n = 0;
  for (const ch of line.replace(/\*/g, "")) { const i = GLYPHS.indexOf(ch); em += i < 0 ? 0.6 : ADV[i] / 1000; n++; }
  return em * size + n * spacing + stroke * size;
};
/** Screen boxes (design px) of a caption centred at yc: the speaker chip and the text block (as the HUD lays them out). */
export const captionBoxes = (text: string, speaker: string | undefined, yc: number, wide: boolean): Rect[] => {
  const t = wrap(text);
  const size = fitSize(t, CAPTION.size(wide), CAPTION.width(wide));
  const lines = t.split("\n");
  const tw = Math.max(...lines.map((l) => textWidth(l, size)));
  const th = lines.length * size * 1.08 + size * 0.1;
  const chipH = speaker ? CAPTION.chip : 0;
  const { W } = frameOf(wide);
  const top = yc - (th + chipH) / 2;
  const out: Rect[] = [{ x0: W / 2 - tw / 2, x1: W / 2 + tw / 2, y0: top + chipH, y1: top + chipH + th }];
  if (speaker) { const cw = textWidth(speaker, 40, 0, 0) + 40 + 12; out.push({ x0: W / 2 - cw / 2, x1: W / 2 + cw / 2, y0: top, y1: top + chipH - 14 }); }
  return out;
};
/** Bounding box of captionBoxes. */
export const captionRect = (text: string, speaker: string | undefined, yc: number, wide: boolean): Rect => {
  const b = captionBoxes(text, speaker, yc, wide);
  return { x0: Math.min(...b.map((r) => r.x0)), x1: Math.max(...b.map((r) => r.x1)), y0: Math.min(...b.map((r) => r.y0)), y1: Math.max(...b.map((r) => r.y1)) };
};
/** Hook title block (lines stacked from `top`, sizes as the HUD's Title). */
export const titleRect = (lines: string[], wide: boolean): Rect => {
  const width = wide ? 1500 : 1020, top = wide ? 300 : 420, { W } = frameOf(wide);
  const base = lines.length === 1 ? [118] : lines.length === 2 ? [86, 112] : [76, 118, 100];
  const sizes = base.map((sz, i) => fitSize(lines[i] ?? "", sz, width));
  const w = Math.max(...lines.map((l, i) => textWidth(l, sizes[i] ?? 100, 0, 0.15)));
  return { x0: W / 2 - w / 2, x1: W / 2 + w / 2, y0: top - 10, y1: top + sizes.reduce((a, b) => a + b * 1.04, 0) + 10 };
};
/** End card ("PART n" sticker + next line) laid out from `top`. */
export const partCardRect = (top: number, wide: boolean): Rect => { const { W } = frameOf(wide); return { x0: W / 2 - 330, x1: W / 2 + 330, y0: top - 20, y1: top + 380 }; };
/** Preferred centre line of a caption (portrait: lower third; the peak sits a little lower to clear the close-up). */
export const captionHome = (wide: boolean, seg: string) => (wide ? (seg === "peak" ? 900 : 850) : seg === "peak" ? 1440 : 1250);
/** Candidate centre lines for a caption of height h: home first, then every 10 px between the chips and the
 *  platform UI, nearest to home first. */
export const captionYs = (wide: boolean, seg: string, h: number): number[] => {
  const lo = captionTop(wide) + h / 2, hi = captionFloor(wide) - h / 2, home = Math.min(hi, Math.max(lo, captionHome(wide, seg)));
  const ys: number[] = [home];
  for (let y = Math.ceil(lo / 10) * 10; y <= hi; y += 10) if (Math.abs(y - home) > 1) ys.push(y);
  return ys.sort((a, b) => Math.abs(a - home) - Math.abs(b - home));
};
/** Highest a caption box may reach (counter + level chips above) and lowest (platform UI below). */
export const captionTop = (wide: boolean) => (wide ? 300 : 470);
export const captionFloor = (wide: boolean) => (wide ? 1040 : 1610);
export const overlaps = (a: Rect, b: Rect, pad = 0) => a.x0 < b.x1 + pad && a.x1 > b.x0 - pad && a.y0 < b.y1 + pad && a.y1 > b.y0 - pad;
export const overlapArea = (a: Rect, b: Rect) => Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0));
