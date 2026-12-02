// Blender hero shots (G26): shot list, plate status and paths shared by blender-render, preflight and render-final.
// Shot list: <episode>/blender/shots.json
//   { "fps": 30, "shots": [ { "id": "payoff", "blend": "payoff.blend", "seconds": 4.2,
//                             "engine": "eevee", "samples": 64, "hdri": "studio", "opaque": false } ] }
// "seconds" comes from the locked VO timeline (stage 6); frames = round(seconds * fps).
// Plates land in <project>/public/blender/<id>/0001.png … + plate.json (see core/assets/BlenderPlate.tsx).

import fs from "node:fs";
import path from "node:path";

export const BLENDER_EXE = process.env.AUDIRA_BLENDER || "D:/Blender/blender.exe";
export const BLENDER_SCRIPTS = process.env.AUDIRA_BLENDER_SCRIPTS || "F:/AUDIRA-ALL-SKILL/blender-mcp/scripts";
export const BRIDGE_URL = process.env.BLENDER_BRIDGE_URL || "http://127.0.0.1:6789";

/** Shot list of an episode, or null when the episode uses no Blender shot. Throws on a malformed file. */
export function loadShots(episodeDir) {
  const file = path.join(episodeDir, "blender", "shots.json");
  if (!fs.existsSync(file)) return null;
  const j = JSON.parse(fs.readFileSync(file, "utf8"));
  const fps = Number(j.fps) || 30;
  const shots = (j.shots || []).map((s) => {
    if (!s.id || !s.blend || !(Number(s.seconds) > 0)) throw new Error(`shots.json: each shot needs id, blend and seconds > 0 (${JSON.stringify(s)})`);
    return {
      engine: "eevee",
      ...s,
      blendPath: path.resolve(path.join(episodeDir, "blender"), s.blend),
      frames: Math.round(Number(s.seconds) * fps),
    };
  });
  return { file, fps, shots };
}

/** Plate on disk for one shot: frame count, plate.json, and whether it is complete. */
export function plateStatus(projectDir, shot, fps) {
  const dir = path.join(projectDir, "public", "blender", shot.id);
  const pngs = fs.existsSync(dir) ? fs.readdirSync(dir).filter((f) => /^\d{4}\.png$/.test(f)).length : 0;
  let meta = null;
  try { meta = JSON.parse(fs.readFileSync(path.join(dir, "plate.json"), "utf8")); } catch {}
  const problems = [];
  if (pngs === 0) problems.push("no frames (placeholder would render)");
  else if (pngs !== shot.frames) problems.push(`${pngs} frames, expected ${shot.frames} (${shot.seconds}s × ${fps} fps)`);
  if (meta && (meta.width !== 1080 || meta.height !== 1920)) problems.push(`resolution ${meta.width}x${meta.height}, need 1080x1920`);
  if (meta && meta.fps !== fps) problems.push(`plate fps ${meta.fps}, shots.json fps ${fps}`);
  if (meta && !shot.opaque && meta.alpha === false) problems.push("no alpha but shot is not marked opaque");
  return { dir, pngs, meta, ok: problems.length === 0, problems };
}

/** True when the bridge add-on answers a ping (Blender GUI open). */
export async function bridgeUp(timeoutMs = 2000) {
  try {
    const res = await fetch(`${BRIDGE_URL}/health`, { signal: AbortSignal.timeout(timeoutMs) });
    return res.ok;
  } catch {
    return false;
  }
}
