// EP61: join the 8 Cartesia clips into one master VO and write the studio scene clock.
//   node docs/build-timeline.mjs   (run from the episode folder)
// In:  studio/public/audio/ep61/<id>.wav + <id>-words.json, docs/script-lines.json ({display|spoken})
// Out: studio/public/audio/ep61/vo.wav, vo.timing.json, studio/src/scenes/ep61/timeline.json
import fs from "node:fs";
import path from "node:path";
import { spawnSync } from "node:child_process";

const EP = path.resolve(path.dirname(new URL(import.meta.url).pathname.replace(/^\/(\w:)/, "$1")), "..");
const STUDIO = path.resolve(EP, "../studio");
const A = path.join(STUDIO, "public/audio/ep61");
const LEAD = 0.1, GAP = 0.1, OUTRO_HOLD = 4.0;
const SEC = { c00_hook: "HOOK", c01_intro: "INTRO", c02: "KELUARGA", c03: "SENTUHAN", c04: "PANTAI", c05: "ELASTICO", c06: "TEKNIK", c07_payoff: "PAYOFF" };
const lines = JSON.parse(fs.readFileSync(path.join(EP, "docs/script-lines.json"), "utf8"));

const run = (c, a) => spawnSync(c, a, { encoding: "utf8" });
const dur = (f) => Number(run("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f]).stdout.trim());
const leadSilence = (f) => {
  const log = run("ffmpeg", ["-i", f, "-af", "silencedetect=n=-40dB:d=0.1", "-f", "null", "-"]).stderr;
  const s = log.match(/silence_start: ([\d.]+)/), e = log.match(/silence_end: ([\d.]+)/);
  return s && Number(s[1]) < 0.02 && e ? Math.max(0, Number(e[1]) - 0.06) : 0;
};
// display tokens aligned to spoken TTS tokens
const align = (text) => {
  const out = [];
  for (const m of text.matchAll(/\{([^|}]*)\|([^}]*)\}|(\S+)/g)) {
    if (m[3]) out.push({ d: m[3], n: 1 });
    else {
      const d = m[1].trim().split(/\s+/), s = m[2].trim().split(/\s+/);
      if (d.length === s.length) d.forEach((x) => out.push({ d: x, n: 1 }));
      else out.push({ d: m[1].trim(), n: s.length });
    }
  }
  return out;
};

let t = LEAD;
const clips = [], parts = [];
for (const l of lines) {
  const wav = path.join(A, `${l.id}.wav`);
  const raw = JSON.parse(fs.readFileSync(path.join(A, `${l.id}-words.json`), "utf8"));
  const cut = leadSilence(wav), d = dur(wav) - cut;
  const tok = align(l.text);
  const nSpoken = tok.reduce((a, x) => a + x.n, 0);
  if (nSpoken !== raw.length) throw new Error(`${l.id}: spoken tokens ${nSpoken} != TTS words ${raw.length}`);
  let k = 0;
  const words = tok.map((x) => {
    const a = raw[k], b = raw[k + x.n - 1];
    k += x.n;
    return { w: x.d, s: +(Math.max(0, a.start - cut) + t).toFixed(3), e: +(Math.max(0, b.end - cut) + t).toFixed(3) };
  });
  clips.push({ id: l.id, section: SEC[l.id], text: tok.map((x) => x.d).join(" "), start: +t.toFixed(3), end: +(t + d).toFixed(3), words });
  parts.push({ wav, cut, d });
  t += d + GAP;
}
const voEnd = clips[clips.length - 1].end;

// master: lead silence, each clip trimmed, GAP between, 48 kHz mono
const inputs = parts.flatMap((p) => ["-i", p.wav]);
const chain = parts.map((p, i) => `[${i}:a]atrim=start=${p.cut.toFixed(3)},asetpts=PTS-STARTPTS,aresample=48000,aformat=channel_layouts=mono${i < parts.length - 1 ? `,apad=pad_dur=${GAP}` : ""}[a${i}]`).join(";");
const graph = `${chain};${parts.map((_, i) => `[a${i}]`).join("")}concat=n=${parts.length}:v=0:a=1,adelay=${LEAD * 1000}[out]`;
const r = run("ffmpeg", ["-v", "error", "-y", ...inputs, "-filter_complex", graph, "-map", "[out]", "-c:a", "pcm_s16le", path.join(A, "vo.wav")]);
if (r.status !== 0) throw new Error(r.stderr);

const out = { lead: LEAD, voEnd, total: +(voEnd + OUTRO_HOLD).toFixed(3), sections: Object.fromEntries(clips.map((c) => [c.section, [c.start, c.end]])), clips };
const dir = path.join(STUDIO, "src/scenes/ep61");
fs.mkdirSync(dir, { recursive: true });
fs.writeFileSync(path.join(dir, "timeline.json"), JSON.stringify(out, null, 1));
// vo.timing.json for sfx / lint (flat words, seconds)
const flat = clips.flatMap((c) => c.words.map((w) => ({ text: w.w, start: w.s, end: w.e })));
fs.writeFileSync(path.join(A, "vo.timing.json"), JSON.stringify({ words: flat }, null, 1));
console.log("voEnd", voEnd, "total", out.total, "vo.wav", dur(path.join(A, "vo.wav")).toFixed(2));
for (const c of clips) console.log(c.id, c.start, c.end, c.words.length);
