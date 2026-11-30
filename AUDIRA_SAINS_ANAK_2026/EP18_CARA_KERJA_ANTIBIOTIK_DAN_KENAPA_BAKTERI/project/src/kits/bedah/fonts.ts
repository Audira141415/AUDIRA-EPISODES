import { continueRender, delayRender, staticFile } from "remotion";

// BEDAH type: Plus Jakarta Sans Bold (SIL OFL — licence text in OFL-plus-jakarta-sans.txt at the project root),
// bundled in public/fonts, for captions, labels and annotations.
export const F_CAPTION = "Plus Jakarta Sans";

let ready: Promise<void> | null = null;
export const fontsReady = (): Promise<void> => {
  if (ready) return ready;
  if (typeof document === "undefined") return (ready = Promise.resolve());
  const handle = delayRender("bedah fonts");
  const ttf = (file: string, weight: string) => new FontFace(F_CAPTION, `url(${staticFile(`fonts/${file}`)}) format("truetype")`, { weight });
  // one file: labels ask for 800 and get this bold
  const faces = [ttf("PlusJakartaSans_700Bold.ttf", "700")];
  ready = Promise.all(
    faces.map(async (f) => {
      await f.load();
      (document.fonts as unknown as { add(f: FontFace): void }).add(f);
    }),
  ).then(
    () => continueRender(handle),
    (e) => {
      continueRender(handle);
      throw e;
    },
  );
  return ready;
};
