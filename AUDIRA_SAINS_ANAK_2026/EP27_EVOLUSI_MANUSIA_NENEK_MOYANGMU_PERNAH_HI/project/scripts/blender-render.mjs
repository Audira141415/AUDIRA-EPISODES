// Render Blender hero shots headless into public/blender/<id>/ for <BlenderPlate> (G26).
//   npm run blender:render                       all shots in <episode>/blender/shots.json
//   npm run blender:render -- payoff             one shot
//   npm run blender:render -- --preview          one middle-frame still per shot → public/blender/<id>-preview.png
//   npm run blender:render -- --res=540x960      quick test size (render:final still needs 1080x1920)
// Sequences only after the VO is locked (stage 6) and the stage 9 approval; previews are fine at stage 7–8.
// Never through the MCP bridge: it times out after 60 s and blocks the Blender UI.

import fs from "node:fs";
import path from "node:path";
import { spawn } from "node:child_process";
import { findEpisode } from "./lib/memory.mjs";
import { BLENDER_EXE, BLENDER_SCRIPTS, loadShots, plateStatus } from "./lib/blender.mjs";

const args = process.argv.slice(2);
const opt = (k) => args.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const preview = args.includes("--preview");
const only = args.filter((a) => !a.startsWith("--"));

const ep = findEpisode();
if (!ep) { console.error("blender:render: no episode found (STATUS.json or style/STYLE_DECISION.md above this folder)."); process.exit(1); }
const list = loadShots(ep.dir);
if (!list || !list.shots.length) { console.error(`blender:render: no shots in ${ep.dir}/blender/shots.json.`); process.exit(1); }
if (!fs.existsSync(BLENDER_EXE)) { console.error(`blender:render: Blender not found at ${BLENDER_EXE} (set AUDIRA_BLENDER).`); process.exit(1); }
const script = path.join(BLENDER_SCRIPTS, "render_sequence.py");

const shots = list.shots.filter((s) => !only.length || only.includes(s.id));
if (!shots.length) { console.error(`blender:render: no shot named ${only.join(", ")}.`); process.exit(1); }

const run = (argv) => new Promise((resolve) => {
  const p = spawn(BLENDER_EXE, argv, { stdio: ["ignore", "pipe", "pipe"] });
  let tail = "";
  let last = 0;
  const onData = (b) => {
    const s = b.toString();
    tail = (tail + s).slice(-4000);
    for (const line of s.split(/\r?\n/)) {
      if (line.startsWith("AUDIRA_")) console.log("  " + line);
      const m = line.match(/Fra:(\d+)/);
      if (m && Number(m[1]) >= last + 30) { last = Number(m[1]); process.stdout.write(`  frame ${last}\n`); }
    }
  };
  p.stdout.on("data", onData);
  p.stderr.on("data", onData);
  p.on("close", (code) => resolve({ code, tail }));
});

let failed = 0;
for (const s of shots) {
  if (!fs.existsSync(s.blendPath)) { console.error(`✗ ${s.id}: missing ${s.blendPath}`); failed++; continue; }
  const base = ["-b", s.blendPath, "-P", script, "--", "--frames", String(s.frames), "--fps", String(list.fps),
    "--engine", opt("engine") || s.engine, "--res", opt("res") || "1080x1920"];
  if (s.samples) base.push("--samples", String(s.samples));
  if (s.hdri) base.push("--hdri", s.hdri);
  if (s.opaque) base.push("--opaque");
  if (preview) base.push("--still", path.resolve("public", "blender", `${s.id}-preview.png`));
  else base.push("--out", path.resolve("public", "blender", s.id));
  console.log(`▶ ${s.id}: ${preview ? "preview still" : `${s.frames} frames`} (${opt("engine") || s.engine})`);
  const r = await run(base);
  if (r.code !== 0) { console.error(`✗ ${s.id}: Blender exit ${r.code}\n${r.tail.split("\n").slice(-8).join("\n")}`); failed++; continue; }
  if (!preview) {
    const st = plateStatus(process.cwd(), s, list.fps);
    if (st.ok) console.log(`✓ ${s.id}: ${st.pngs} frames, ${st.meta?.secPerFrame ?? "?"} s/frame`);
    else if (opt("res")) console.log(`! ${s.id}: test render — ${st.problems.join("; ")}`);
    else { console.error(`✗ ${s.id}: ${st.problems.join("; ")}`); failed++; }
  }
}
process.exit(failed ? 1 : 0);
