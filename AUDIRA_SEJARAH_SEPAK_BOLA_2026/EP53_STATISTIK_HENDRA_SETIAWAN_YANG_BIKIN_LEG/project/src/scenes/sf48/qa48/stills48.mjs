// Visual QA: bundle once, render chosen frames of a composition, tile them into a contact sheet.
//   node scripts/stills.mjs <outDir> <frame,frame,...> <compositionId> [scale]
// Frames may be given in seconds with an "s" suffix (e.g. 4.5s), using the composition's fps.

import "../../../../scripts/lib/tmpdir.mjs";
import path from "node:path";
import fs from "node:fs";
import { execFileSync, spawnSync } from "node:child_process";
import { fileURLToPath } from "node:url";
import { context } from "../../../../scripts/lib/memory.mjs";
import { bundle } from "@remotion/bundler";
import { openBrowser, renderStill, selectComposition } from "@remotion/renderer";
import { glMode, isWebGLError, switchToSoftware, tolerateClosedTargets } from "../../../../scripts/gl.mjs";
import { withRenderPort } from "../../../../scripts/lib/render-port.mjs";

tolerateClosedTargets();

const [outDir, list, id, scaleArg = "1"] = process.argv.slice(2);
if (!outDir || !list || !id) {
  console.error("usage: node scripts/stills.mjs <outDir> <frame,frame,...|4.5s,...> <compositionId> [scale]");
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });

const serveUrl = await bundle({ entryPoint: path.resolve(process.env.SF48_ENTRY || "src/index.ts") });
// bundles are ~50 MB each; never leave them in the temp dir, even when a render throws
const cleanup = () => fs.rmSync(serveUrl, { recursive: true, force: true });
process.on("exit", cleanup);
const composition = await withRenderPort((port) => selectComposition({ port, serveUrl, id }));
const frames = list.split(",").map((t) => (t.endsWith("s") ? Math.round(parseFloat(t) * composition.fps) : parseInt(t, 10)));
// A contact sheet always shows the outro card (directive 00 stage 8): add one when the list stops before the last 3 s.
// AUDIRA_OUTRO_TILE=off keeps the list as given (cover or single-frame checks).
{
  const last = composition.durationInFrames - 1;
  if (process.env.AUDIRA_OUTRO_TILE !== "off" && frames.length > 1 && !frames.some((f) => f >= last - Math.round(3 * composition.fps))) {
    frames.push(Math.max(0, last - Math.round(1.5 * composition.fps)));
    console.log(`outro tile added: frame ${frames.at(-1)}`);
  }
}
const files = [];
const renderAll = async (gl) => {
  // one browser for all stills: WebGL contexts are expensive to create and tear down
  const puppeteerInstance = await openBrowser("chrome", { chromiumOptions: { gl } });
  try {
    files.length = 0;
    for (const frame of frames) {
      const output = path.join(outDir, `f${String(frame).padStart(4, "0")}.png`);
      await withRenderPort((port) => renderStill({ port, composition, serveUrl, output, frame, scale: Number(scaleArg), chromiumOptions: { gl }, timeoutInMilliseconds: 180000, puppeteerInstance }));
      files.push(output);
      process.stdout.write(`${frame} `);
    }
  } finally {
    // after a WebGL crash the tab may already be gone; closing must not hide the original error
    await puppeteerInstance.close({ silent: true }).catch(() => {});
  }
};
const gl = glMode();
try {
  await renderAll(gl);
} catch (e) {
  if (gl === "swangle" || !isWebGLError(e)) throw e;
  await renderAll(switchToSoftware());
}
console.log();
cleanup();

// contact sheet (needs ffmpeg; skipped if missing)
try {
  const w = Math.round(composition.width * Number(scaleArg)), h = Math.round(composition.height * Number(scaleArg));
  const cols = Math.min(4, files.length), rows = Math.ceil(files.length / cols), n = cols * rows;
  if (n > 1) {
    const inputs = files.flatMap((f) => ["-i", f]);
    const pads = Array.from({ length: n - files.length }, () => ["-f", "lavfi", "-i", `color=c=black:s=${w}x${h}`]).flat();
    const filter =
      Array.from({ length: n }, (_, i) => `[${i}:v]scale=${w}:${h},setsar=1[v${i}]`).join(";") + ";" +
      Array.from({ length: n }, (_, i) => `[v${i}]`).join("") +
      `xstack=inputs=${n}:layout=` + Array.from({ length: n }, (_, i) => `${(i % cols) * w}_${Math.floor(i / cols) * h}`).join("|") +
      `,scale='min(2160,iw)':-2`;
    execFileSync("ffmpeg", ["-v", "error", "-y", ...inputs, ...pads, "-filter_complex", filter, "-frames:v", "1", path.join(outDir, "_sheet.jpg")]);
    console.log(`sheet: ${path.join(outDir, "_sheet.jpg")}`);
  }
} catch {
  console.log("(contact sheet skipped: ffmpeg not available)");
}

// motion memory: measure these stills against the style cover and record the run (see lib/memory.mjs)
{
  const ctx = context({ comp: id });
  if (ctx.style && process.env.AUDIRA_MEMORY !== "off") {
    const r = spawnSync(process.execPath, [path.resolve("scripts/visual-audit.mjs"), outDir,
      `--comp=${id}`, "--source=stills", `--json=${path.join(outDir, "look.json")}`, `--sheet=${path.join(outDir, "compare.jpg")}`], { encoding: "utf8" });
    const capped = (r.stdout?.match(/PERLU POLES:[^\n]*/) || [])[0];
    if (r.status === 0 || r.status === 1) console.log(`audit: ${ctx.style} ${capped ?? "no aspect capped below 4"} (${path.join(outDir, "look.json")})`);
    else console.error(`(audit skipped: ${String(r.stderr || r.error?.message || "").trim().split("\n")[0]})`);
  }
}
// a render that failed on the GPU path leaves its timeout timer behind; do not wait for it
process.exit(0);
