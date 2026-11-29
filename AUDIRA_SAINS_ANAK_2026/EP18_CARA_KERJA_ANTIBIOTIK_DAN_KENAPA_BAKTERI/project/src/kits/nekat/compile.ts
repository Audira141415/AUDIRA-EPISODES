// NEKAT director — compiles a Story (stories/<id>/story.json) into a Plan: segment timing from the voice-over (or
// paced captions without one), the counter jumps on the punch word, the cast, the set, an automatic camera per shot
// and the sound cues. Pure TypeScript: node runs it (scripts/make.mjs) and the browser reads the Plan (Film.tsx).
import type { Arrive, Backfire, Cam, Cue, LineSpec, PLine, Plan, PShot, Seg, SegKind, Story, Timed } from "./types.ts";
import { captionBoxes, captionHome, captionRect, captionTop, captionYs, frameOf, overlapArea, overlaps, partCardRect, titleRect, type Rect } from "./caption.ts";
import { SETS, HIDE_Z } from "./sets/index.ts";
import { dressProblems, withDressing } from "./dressing.ts";
import { CREATURES, PEOPLE, creatureProblems, personProblems, resolveCreature, resolvePerson, type CreatureLook, type PersonLook } from "./cast.ts";
import { TOOLS, ENDINGS } from "./tools.ts";
import { SPECIES } from "./species.ts";
import { fitShot, pushed, safeBox, clearLine, projectPt } from "./camera.ts";
import { NAP_NOD, levelSubjects, sceneAt, tauOf, type Scene, type ToolDesc } from "./acts.ts";
import { BD, headCentre, headTop, toWorld } from "./rig.ts";
import { rideFit, rideOk } from "./ride.ts";
import { drawnFor, homes, laneOf, stageCentre } from "./population.ts";
import { shapeOf } from "./species.ts";
import type { V3 } from "./math.ts";

export const LEAD = 0.06;
const BACKFIRES: Backfire[] = ["multiply", "dodge", "chase", "splash", "stuck"];
const ARRIVES: Arrive[] = ["pop", "burst", "rain", "march", "climb"];
const norm = (w: string) => w.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]/g, "");
/** Caption text → the words the voice says (no *stars*, no line breaks). */
export const plain = (s: string) => s.replace(/\*/g, "").replace(/\s*\n\s*/g, " ").trim();
export const titleLines = (story: Story): string[] => {
  if (Array.isArray(story.title)) return story.title.map((x) => x.toUpperCase());
  const t = story.title.toUpperCase().trim();
  const words = t.split(/\s+/);
  if (words.length <= 2) return [t];
  // "BISA GAK" / "<NAME…>" / "<REST?>": first two words, then split the rest in two balanced lines
  const head = words.slice(0, 2).join(" ");
  const rest = words.slice(2);
  if (rest.length <= 2) return [head, rest.join(" ")];
  const weak = new Set(["SI", "SANG", "DI", "KE", "DARI", "YANG", "SAMA", "DAN", "PAK", "BU", "MBAK", "MAS", "KAKEK", "NENEK", "BANG", "SAMPAI", "BUAT", "PAKAI"]);
  let best = 1, bd = 1e9;
  for (let k = 1; k < rest.length; k++) { const a = rest.slice(0, k).join(" ").length, b = rest.slice(k).join(" ").length; const pen = Math.abs(a - b) + (weak.has(rest[k - 1]) ? 30 : 0); if (pen < bd) { bd = pen; best = k; } }
  return [head, rest.slice(0, best).join(" "), rest.slice(best).join(" ")];
};

// ------------------------------------------------------------------ the script as one list of lines
export type Flat = { seg: SegKind; li: number; text: string; by?: string; vo: boolean; title?: boolean };
export const flatLines = (story: Story): Flat[] => {
  const out: Flat[] = [];
  const say = story.hook?.say !== false;
  out.push({ seg: "hook", li: -1, text: plain(Array.isArray(story.title) ? story.title.join(" ") : story.title), vo: say, title: true });
  const push = (seg: SegKind, li: number, ls?: LineSpec[]) => (ls ?? []).forEach((l) => out.push({ seg, li, text: l.text, by: l.by, vo: l.vo !== false }));
  push("hook", -1, story.hook?.lines);
  story.levels.forEach((l, i) => push("level", i, l.lines));
  push("peak", -1, story.peak?.lines);
  push("ending", -1, story.ending?.lines);
  return out;
};
/** The sentences the voice-over must say, in order (make.mjs aligns them with whisper). */
export const voiceScript = (story: Story) => flatLines(story).filter((l) => l.vo).map((l) => plain(l.text));

const paceWords = (text: string, t0: number, t1: number) => {
  const raw = plain(text).split(/\s+/).filter(Boolean);
  const wt = raw.map((w) => 0.55 + w.replace(/[,.?!…"“”]/g, "").length * 0.085 + (/[,.?!…]["”]?$/.test(w) ? 0.4 : 0));
  const tot = wt.reduce((a, b) => a + b, 0) || 1;
  let acc = 0;
  return raw.map((w, i) => { const a = t0 + ((t1 - t0) * acc) / tot; acc += wt[i]; return { w, t0: a, t1: t0 + ((t1 - t0) * acc) / tot }; });
};
/** Reading time of a caption line (s). */
const readDur = (text: string) => Math.min(2.6, Math.max(0.9, 0.42 + plain(text).split(/\s+/).length * 0.27));

export type SeriesState = { count: number; set: string; part: number; cast: Record<string, { preset?: string; creature?: string; look: Record<string, unknown>; name?: string }>; hero: string; pest: string; partner?: string };
export type CompileOpts = { aspect: number; audio?: string; timing?: Timed[]; state?: SeriesState; fast?: boolean };

/** Compile a story. Throws an Error listing every problem in plain language when the story cannot be built. */
export const compile = (story: Story, o: CompileOpts): Plan => {
  const errors: string[] = [], warnings: string[] = [];
  const st = o.state && story.continue ? o.state : undefined;
  const setId = story.set ?? st?.set;
  const S0 = SETS[setId];
  if (!S0) throw new Error(`set "${setId}" does not exist (have: ${Object.keys(SETS).join(", ")})`);
  for (const d of story.dressing ?? []) errors.push(...dressProblems(d, S0));
  const S = withDressing(S0, errors.length ? undefined : story.dressing);
  // ---------------------------------------------------------------- cast
  const cast = { ...(st?.cast ?? {}), ...(story.cast ?? {}) };
  const people = Object.entries(cast).filter(([, c]) => !c.creature);
  const animals = Object.entries(cast).filter(([, c]) => !!c.creature);
  for (const [id, c] of people) {
    if (!c.preset || !PEOPLE[c.preset]) { errors.push(`cast "${id}": person preset "${c.preset}" does not exist (have: ${Object.keys(PEOPLE).join(", ")}) — an animal needs "creature"`); continue; }
    for (const p of personProblems(resolvePerson(c.preset, c.look) as unknown as Record<string, unknown>)) errors.push(`cast "${id}": ${p}`);
  }
  for (const [id, c] of animals) {
    if (!CREATURES[c.creature!] && !Object.values(CREATURES).some((x) => x.look.species === c.creature)) { errors.push(`cast "${id}": creature "${c.creature}" does not exist (have: ${Object.keys(CREATURES).join(", ")})`); continue; }
    for (const p of creatureProblems(resolveCreature(c.creature!, c.look) as unknown as Record<string, unknown>)) errors.push(`cast "${id}": ${p}`);
  }
  const heroId = story.hero ?? st?.hero ?? people[0]?.[0];
  const pestId = story.pest ?? st?.pest ?? animals[0]?.[0];
  const partnerId = story.partner ?? st?.partner ?? people.find(([id]) => id !== heroId)?.[0];
  if (!heroId || !cast[heroId] || cast[heroId].creature) errors.push(`the story needs a person as the hero ("hero": a cast id with a "preset")`);
  if (!pestId || !cast[pestId] || !cast[pestId].creature) errors.push(`the story needs an animal that multiplies ("pest": a cast id with a "creature")`);
  if (people.length > 2) warnings.push(`only the hero and one partner appear on screen: ${people.slice(2).map(([id]) => id).join(", ")} left out`);
  // ---------------------------------------------------------------- levels
  if (!story.levels?.length) errors.push(`"levels" is empty: write 2–6 tool attempts`);
  if ((story.levels?.length ?? 0) > 7) warnings.push(`${story.levels.length} levels make a long episode (the genre runs 3–5); consider splitting into two parts`);
  story.levels?.forEach((l, i) => {
    if (!TOOLS[l.tool]) errors.push(`level ${i + 1}: tool "${l.tool}" does not exist (have: ${Object.keys(TOOLS).join(", ")})`);
    if (l.backfire && !BACKFIRES.includes(l.backfire)) errors.push(`level ${i + 1}: backfire "${l.backfire}" unknown (have: ${BACKFIRES.join(", ")})`);
    if (l.arrive && !ARRIVES.includes(l.arrive)) errors.push(`level ${i + 1}: arrive "${l.arrive}" unknown (have: ${ARRIVES.join(", ")})`);
    if (!l.lines?.length) warnings.push(`level ${i + 1}: no lines — add a short shout and a punch line (the genre talks in captions)`);
    for (const ln of l.lines ?? []) if (ln.by && !cast[ln.by]) errors.push(`level ${i + 1}: "by": "${ln.by}" is not in cast`);
  });
  if (!story.ending?.kind || !ENDINGS[story.ending.kind]) errors.push(`ending.kind "${story.ending?.kind}" unknown (have: ${Object.keys(ENDINGS).join(", ")})`);
  for (const ln of [...(story.hook?.lines ?? []), ...(story.peak?.lines ?? []), ...(story.ending?.lines ?? [])]) if (ln.by && !cast[ln.by]) errors.push(`line "${ln.text.slice(0, 30)}…": "by": "${ln.by}" is not in cast`);
  if (errors.length) throw new Error("the story cannot be built yet:\n  - " + errors.join("\n  - "));

  const heroLook = resolvePerson(cast[heroId!].preset!, cast[heroId!].look);
  const pestLook = resolveCreature(cast[pestId!].creature!, cast[pestId!].look);
  const partnerLook: PersonLook | undefined = partnerId ? resolvePerson(cast[partnerId].preset!, cast[partnerId].look) : undefined;
  const nameOf = (id?: string) => (id ? cast[id]?.name ?? id : undefined);
  const sp = pestLook.species;

  // ---------------------------------------------------------------- counter curve
  const start = Math.max(1, Math.round(story.counter?.start ?? st?.count ?? 1));
  const curve = story.counter?.curve ?? "escalate";
  const mult = (i: number) => Array.isArray(curve) ? curve[Math.min(i, curve.length - 1)] : curve === "x2" ? 2 : curve === "x4" ? 4 : curve === "x8" ? 8 : [2, 2, 4, 8, 8, 10, 10][Math.min(i, 6)];
  let n = start;
  const tos = story.levels.map((l, i) => { const v = l.to ?? Math.round(n * mult(i)); if (v <= n) warnings.push(`level ${i + 1}: the counter goes ${n} → ${v} — it should grow every level`); n = v; return v; });
  const lastTo = tos[tos.length - 1] ?? start;
  const peakTo = story.peak?.to ?? (story.peak?.lines?.length ? lastTo * 8 : lastTo);
  const capHere = homes(S, sp, !!partnerId).length;

  // ---------------------------------------------------------------- timing
  const flat = flatLines(story);
  const voiced = !!o.timing;
  const spokenIdx = flat.map((l, i) => (l.vo ? i : -1)).filter((i) => i >= 0);
  if (voiced && o.timing!.length !== spokenIdx.length) throw new Error(`the voice timing has ${o.timing!.length} sentences, the script ${spokenIdx.length}`);
  const timed = new Map<number, Timed>();
  if (voiced) spokenIdx.forEach((fi, k) => timed.set(fi, o.timing![k]));
  type SegDraft = { kind: SegKind; li: number; lines: number[] };
  const drafts: SegDraft[] = [{ kind: "hook", li: -1, lines: [] }, ...story.levels.map((_, i) => ({ kind: "level" as SegKind, li: i, lines: [] as number[] })), ...(story.peak?.lines?.length || story.peak?.to ? [{ kind: "peak" as SegKind, li: -1, lines: [] }] : []), { kind: "ending", li: -1, lines: [] }];
  flat.forEach((l, i) => { const d = drafts.find((x) => x.kind === l.seg && x.li === l.li); if (d) d.lines.push(i); });
  const segT: { t0: number; t1: number; flipRel?: number; lines: PLine[] }[] = [];
  const mkLine = (fi: number, t0: number, t1: number, spoken: boolean, words?: { w: string; t0: number; t1: number }[]): PLine => ({
    text: flat[fi].text, by: flat[fi].by, who: flat[fi].by ? nameOf(flat[fi].by)?.toUpperCase() : undefined, t0, t1, spoken, words: words ?? paceWords(flat[fi].text, t0, t1),
  });
  const starIdx = (text: string) => { const m = text.match(/\*([^*]+)\*/); if (!m) return -1; const before = plain(text.slice(0, m.index)).split(/\s+/).filter(Boolean).length; return before; };
  if (!voiced) {
    let t = 0;
    drafts.forEach((d) => {
      const ls = d.lines.filter((fi) => !flat[fi].title);
      const lines: PLine[] = [];
      if (d.kind === "hook") {
        let a = 2.15;
        for (const fi of ls) { const dur = readDur(flat[fi].text); lines.push(mkLine(fi, t + a, t + a + dur, false)); a += dur + 0.1; }
        const D = Math.max(2.3, a + 0.1);
        segT.push({ t0: t, t1: t + D, lines });
        t += D;
      } else if (d.kind === "level") {
        const T = TOOLS[story.levels[d.li].tool];
        let punch = ls.findIndex((fi) => /\*[^*]+\*/.test(flat[fi].text) && !flat[fi].by);
        if (punch < 0) punch = ls.findIndex((fi) => /\*[^*]+\*/.test(flat[fi].text));
        if (punch < 0) punch = ls.length - 1;
        let a = 0.12;
        const pre = ls.slice(0, Math.max(0, punch));
        for (const fi of pre) { const dur = readDur(flat[fi].text); lines.push(mkLine(fi, t + a, t + a + dur, false)); a += dur + 0.08; }
        const F = Math.max(T.flip * 0.92, a + 0.12);
        let b = F - 0.06;
        for (const fi of ls.slice(Math.max(0, punch))) { const dur = readDur(flat[fi].text); lines.push(mkLine(fi, t + b, t + b + dur, false)); b += dur + 0.06; }
        const D = Math.max(T.min, b + 0.12, F + 0.95);
        segT.push({ t0: t, t1: t + D, flipRel: F, lines });
        t += D;
      } else if (d.kind === "peak") {
        let a = 0.75;
        for (const fi of ls) { const dur = readDur(flat[fi].text); lines.push(mkLine(fi, t + a, t + a + dur, false)); a += dur + 0.06; }
        const D = Math.max(2.2, a + 0.15);
        segT.push({ t0: t, t1: t + D, flipRel: 0.85, lines });
        t += D;
      } else {
        let a = 0.2;
        for (const fi of ls) { const dur = readDur(flat[fi].text) + 0.25; lines.push(mkLine(fi, t + a, t + a + dur, false)); a += dur + 0.08; }
        const D = Math.max(3.4, a + 1.7);
        segT.push({ t0: t, t1: t + D, lines });
        t += D;
      }
    });
  } else {
    drafts.forEach((d, di) => {
      const sp0 = d.lines.filter((fi) => flat[fi].vo).map((fi) => timed.get(fi)!);
      if (!sp0.length && d.kind !== "hook") errors.push(`${d.kind === "level" ? `level ${d.li + 1}` : d.kind}: no line is in the voice-over — every part needs at least one spoken line`);
      const t0 = di === 0 ? 0 : (sp0[0]?.t0 ?? 0) - LEAD;
      segT.push({ t0, t1: 0, lines: [] });
    });
    if (errors.length) throw new Error("the story cannot be built yet:\n  - " + errors.join("\n  - "));
    const lastSpoken = o.timing![o.timing!.length - 1];
    segT.forEach((s, i) => { s.t1 = i < segT.length - 1 ? segT[i + 1].t0 : Math.max(lastSpoken.t1 + 1.7, s.t0 + 3.4); });
    drafts.forEach((d, di) => {
      const s = segT[di];
      let cursor = s.t0 + 0.1;
      for (const fi of d.lines) {
        if (flat[fi].title) continue;
        const tm = timed.get(fi);
        if (tm) { s.lines.push(mkLine(fi, tm.t0, Math.min(s.t1 - 0.04, tm.t1 + 0.25), true, tm.words.map((w, k) => ({ w: w.w, t0: w.t, t1: tm.words[k + 1]?.t ?? tm.t1 })))); cursor = tm.t1 + 0.05; }
        else { const dur = readDur(flat[fi].text); s.lines.push(mkLine(fi, cursor, Math.min(s.t1 - 0.04, cursor + dur), false)); cursor += dur + 0.06; }
      }
      if (d.kind === "level") {
        const T = TOOLS[story.levels[d.li].tool];
        if (s.t1 - s.t0 < T.min * 0.75) warnings.push(`level ${d.li + 1} (${T.label}) is ${(s.t1 - s.t0).toFixed(1)} s in the voice — the gag needs about ${T.min} s; the action is compressed (say a few more words there)`);
      }
    });
  }
  // flips: the starred word (or level.flip) of the punch line
  const flipOf = (lines: PLine[], word: string | undefined, dflt: number, where: string, t0: number, t1: number, minGap = 0.55) => {
    let at: number | undefined;
    for (const l of lines) {
      if (word) { const w = l.words.find((x) => norm(x.w).startsWith(norm(word))); if (w) { at = w.t0; break; } }
      else { const k = starIdx(l.text); if (k >= 0 && l.words[k]) { at = l.words[k].t0; if (!l.by) break; } }
    }
    if (word && at === undefined) warnings.push(`${where}: the flip word "${word}" is not in its lines — the counter jumps at the default moment`);
    let f = at ?? dflt;
    if (f < t0 + minGap) { if (voiced && minGap > 0.3) warnings.push(`${where}: the counter would jump ${(f - t0).toFixed(2)} s after the cut — put the punch word later in the line`); f = t0 + minGap; }
    if (f > t1 - 0.5) f = t1 - 0.5;
    return f;
  };
  const segs: Seg[] = [];
  let count = start;
  drafts.forEach((d, di) => {
    const s = segT[di];
    const seg: Seg = { kind: d.kind, i: di, t0: +s.t0.toFixed(3), t1: +s.t1.toFixed(3), lines: s.lines, count };
    if (d.kind === "level") {
      const L = story.levels[d.li], T = TOOLS[L.tool];
      const dflt = voiced ? (s.lines.filter((l) => !l.by).slice(-1)[0]?.t0 ?? s.lines.slice(-1)[0]?.t0 ?? s.t0 + T.flip) : s.t0 + (s.flipRel ?? T.flip);
      const flip = flipOf(s.lines, L.flip, dflt, `level ${d.li + 1}`, s.t0, s.t1);
      const backfire = L.backfire ?? T.backfire;
      seg.level = { n: d.li + 1, tool: L.tool, label: (L.label ?? T.label).toUpperCase(), backfire, arrive: L.arrive ?? T.arrive, from: count, to: tos[d.li], flip: +flip.toFixed(3) };
      count = tos[d.li];
    } else if (d.kind === "peak") {
      const flip = flipOf(s.lines, undefined, s.t0 + 0.85, "peak", s.t0, s.t1, 0.2);
      const lastTool = story.levels[story.levels.length - 1]?.tool;
      seg.peak = { from: count, to: peakTo, flip: +flip.toFixed(3), vehicle: !!TOOLS[lastTool]?.vehicle };
      count = peakTo;
    } else if (d.kind === "ending") {
      const lastTool = story.levels[story.levels.length - 1]?.tool;
      seg.ending = { kind: story.ending.kind, part: (story.ending.part ?? `PART ${story.part ?? (st ? st.part + 1 : 1)}`).toUpperCase(), next: (story.ending.next ?? "BERSAMBUNG…").toUpperCase(), count, vehicle: !!TOOLS[lastTool]?.vehicle };
    }
    seg.count = d.kind === "level" ? seg.level!.from : d.kind === "peak" ? seg.peak!.from : count;
    segs.push(seg);
  });
  if (errors.length) throw new Error("the story cannot be built yet:\n  - " + errors.join("\n  - "));
  const duration = +segs[segs.length - 1].t1.toFixed(3);
  if (duration > 62) warnings.push(`the episode is ${duration.toFixed(0)} s — the genre lands best at 15–45 s`);
  for (const sg of segs) for (const l of sg.lines) if (plain(l.text).length > 54) warnings.push(`caption "${plain(l.text).slice(0, 40)}…" is long for a phone (≤ 54 letters; split it into two lines)`);
  const keys = [{ t: 0, n: start }];
  for (const sg of segs) {
    if (sg.level && sg.level.to !== sg.level.from) keys.push({ t: sg.level.flip, n: sg.level.to });
    if (sg.peak && sg.peak.to !== sg.peak.from) keys.push({ t: sg.peak.flip, n: sg.peak.to });
  }
  const label = (story.counter?.label ?? SPECIES[sp].id).toUpperCase();
  const plan: Plan = {
    id: story.id, title: titleLines(story), set: S0.id, dressing: story.dressing?.length ? story.dressing : undefined, light: story.time ?? S.light ?? "siang", aspect: o.aspect, duration,
    hero: { id: heroId!, name: nameOf(heroId)!, look: heroLook }, partner: partnerId && partnerLook ? { id: partnerId, name: nameOf(partnerId)!, look: partnerLook } : undefined,
    pest: { id: pestId!, name: nameOf(pestId)!, look: pestLook as CreatureLook },
    counter: { label, keys }, drawn: { end: Math.max(...keys.map((k) => k.n)), cap: capHere }, part: segs[segs.length - 1].ending?.part ?? "PART 1", segs, shots: [], cues: [], audio: o.audio, voiced, warnings,
  };
  // ---------------------------------------------------------------- shots
  const shots: PShot[] = [];
  segs.forEach((sg) => {
    const D = sg.t1 - sg.t0;
    if (sg.kind === "hook" && D > 4.4) { const m = sg.t0 + Math.max(2.2, D * 0.5); shots.push(draft(shots.length, sg.t0, m, sg.i, "hook"), draft(shots.length + 1, m, sg.t1, sg.i, "hook2")); }
    else if (sg.kind === "hook") shots.push(draft(shots.length, sg.t0, sg.t1, sg.i, "hook"));
    else if (sg.kind === "level" && D > 3.7 && sg.level!.flip - 0.3 - sg.t0 > 1.3 && sg.t1 - (sg.level!.flip - 0.3) > 1.3) {
      const m = sg.level!.flip - 0.3;
      shots.push(draft(shots.length, sg.t0, m, sg.i, "attempt"), draft(shots.length + 1, m, sg.t1, sg.i, "result"));
    } else shots.push(draft(shots.length, sg.t0, sg.t1, sg.i, sg.kind === "level" ? "level" : sg.kind === "peak" ? "peak" : "end"));
  });
  plan.shots = shots;
  // cameras (they need the scene, which needs the plan)
  let prevAz: number | undefined;
  for (const sh of shots) {
    const r = solve(plan, sh, prevAz, o.fast);
    sh.a = r.a; sh.b = r.b; sh.hold = r.hold; sh.vis = +r.vis.toFixed(2);
    sh.shadowAt = [r.a.target[0], 0, r.a.target[2]];
    sh.shadowBox = Math.max(5, Math.min(16, Math.hypot(r.a.pos[0] - r.a.target[0], r.a.pos[2] - r.a.target[2]) * 0.9 + 2.5));
    const hz = HIDE_Z[S0.id];
    const napEnd = sh.role === "end" && segs[sh.seg].ending?.kind === "nap";
    if (hz !== undefined && !napEnd && r.a.pos[2] > hz && r.b.pos[2] > hz - 0.3) sh.hide = hz;
    if (r.az !== undefined) prevAz = r.az;
    if (r.vis < 0.75) warnings.push(`shot ${sh.i + 1} (${sh.role}, ${sh.t0.toFixed(1)} s): the camera could not see the hero clearly — check the still`);
  }
  if (plan.segs.some((g) => g.level && TOOLS[g.level.tool]?.vehicle) && !rideOk(plan.hero.look))
    warnings.push(`${plan.hero.name} has no steering-wheel fit in the ride-on truck for this build (belly / head) — use a calmer build or another tool`);
  placeCaptions(plan, warnings);
  plan.cues = cuesOf(plan);
  return plan;
};

// ------------------------------------------------------------------ captions clear of faces
const smoothK = (x: number) => { const t = Math.max(0, Math.min(1, x)); return t * t * t * (t * (t * 6 - 15) + 10); };
export const camOf = (sh: PShot, t: number): Cam => {
  const k = smoothK((t - sh.t0 - (sh.hold ?? 0)) / Math.max(0.01, sh.t1 - sh.t0 - (sh.hold ?? 0)));
  const m = (a: V3, b: V3): V3 => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k];
  return { pos: m(sh.a.pos, sh.b.pos), target: m(sh.a.target, sh.b.target), fov: sh.a.fov + (sh.b.fov - sh.a.fov) * k };
};
/** Screen rectangles (design px) that a caption must not cover at time t: heads (hero, partner), the tool's working end. */
export const keepClear = (plan: Plan, t: number, cam: Cam): { who: string; r: Rect }[] => {
  const wide = plan.aspect > 1, { W, H } = frameOf(wide);
  const f = norm3(sub3(cam.target, cam.pos)), right = norm3(cross3(f, [0, 1, 0])), upv = cross3(right, f);
  const px = (p: V3) => { const q = projectPt(p, cam.pos, cam.target, cam.fov, plan.aspect); return { x: (q.x * 0.5 + 0.5) * W, y: (1 - (q.y * 0.5 + 0.5)) * H, d: q.depth }; };
  const onScreen = (r: Rect) => r.x1 > 0 && r.x0 < W && r.y1 > 0 && r.y0 < H;
  const disc = (c: V3, rad: number, who: string) => {
    const a = px(c);
    if (a.d < 0.15) return null;
    const e = px(add3(c, [upv[0] * rad, upv[1] * rad, upv[2] * rad]));
    const R = Math.hypot(e.x - a.x, e.y - a.y);
    const r = { x0: a.x - R, x1: a.x + R, y0: a.y - R * 1.05, y1: a.y + R * 1.2 };
    return onScreen(r) ? { who, r } : null;
  };
  const sc = sceneAt(plan, t);
  const out: { who: string; r: Rect }[] = [];
  const headOf = (a: NonNullable<Scene["hero"]>, look: PersonLook): V3 => {
    const s = look.build?.s ?? 1;
    if (a.rot) return [a.pos[0], a.pos[1] + 0.02 * s, a.pos[2] - (BD.waistY + BD.headC) * s];
    return toWorld(a.pos, a.yaw, s, headCentre(a.pose, look));
  };
  if (sc.hero) { const l = plan.hero.look; const d = disc(headOf(sc.hero, l), BD.headR * (l.build?.s ?? 1) * (l.build?.head ?? 1) * 1.3, plan.hero.name); if (d) out.push(d); }
  if (sc.partner && plan.partner) { const l = plan.partner.look; const d = disc(headOf(sc.partner, l), BD.headR * (l.build?.s ?? 1) * (l.build?.head ?? 1) * 1.3, plan.partner.name); if (d) out.push(d); }
  const seg = plan.segs[segIdx(plan, t)];
  if (seg.kind === "level") {
    for (const d of sc.tools) {
      const pts = workingEnd(d);
      if (!pts.length) continue;
      const ps = pts.map(px).filter((q) => q.d > 0.15);
      if (!ps.length) continue;
      const r = { x0: Math.min(...ps.map((q) => q.x)) - 60, x1: Math.max(...ps.map((q) => q.x)) + 60, y0: Math.min(...ps.map((q) => q.y)) - 60, y1: Math.max(...ps.map((q) => q.y)) + 60 };
      if (onScreen(r)) out.push({ who: "the tool", r });
    }
  }
  return out;
};
/** The part of a tool a caption must not hide (not long handles or set-size vehicles). */
const workingEnd = (d: ToolDesc): V3[] => {
  switch (d.kind) {
    case "broom": return [[d.top[0] + d.dir[0] * 1.25, d.top[1] + d.dir[1] * 1.25, d.top[2] + d.dir[2] * 1.25]];
    case "net": return [[d.grip[0] + d.dir[0] * 1.6, d.grip[1] + d.dir[1] * 1.6, d.grip[2] + d.dir[2] * 1.6]];
    case "umbrella": return [[d.grip[0] + d.dir[0] * 0.8, d.grip[1] + d.dir[1] * 0.8, d.grip[2] + d.dir[2] * 0.8]];
    case "box": return [[d.p[0] - 0.46, d.p[1], d.p[2] - 0.46], [d.p[0] + 0.46, d.p[1] + 0.62, d.p[2] + 0.46], [d.p[0] - 0.46, d.p[1] + 0.62, d.p[2] + 0.46], [d.p[0] + 0.46, d.p[1], d.p[2] - 0.46]];
    case "vacuum": return [d.can, [d.can[0], d.can[1] + 0.55, d.can[2]], d.handle];
    case "bucket": case "bowl": case "toa": case "drone": return [d.p];
    case "flag": return [[d.grip[0], d.grip[1] + 0.9, d.grip[2]]];
    default: return [];
  }
};
const segIdx = (plan: Plan, t: number) => { let i = 0; for (let k = 0; k < plan.segs.length; k++) if (t >= plan.segs[k].t0 - 1e-6) i = k; return i; };
export const shotIdx = (plan: Plan, t: number) => { let i = 0; for (let k = 0; k < plan.shots.length; k++) if (t >= plan.shots[k].t0 - 1e-6) i = k; return i; };
type Keep = { who: string; r: Rect };
const lineSpan = (seg: Seg, ln: PLine) => { const t0 = Math.max(ln.t0, seg.t0), t1 = Math.min(ln.t1, seg.t1); return { t0, t1 }; };
const lineSamples = (t0: number, t1: number) => [0.04, 0.25, 0.5, 0.75, 0.96].map((k) => t0 + (t1 - t0) * k);
/** Everything a caption line must stay off over its whole span: faces + tool (projected per sample), the hook title, the end card. */
const keepsOf = (plan: Plan, seg: Seg, ln: PLine): Keep[] => {
  const wide = plan.aspect > 1, { t0, t1 } = lineSpan(seg, ln);
  const out = lineSamples(t0, t1).flatMap((t) => keepClear(plan, t, camOf(plan.shots[shotIdx(plan, t)], t)));
  const hook = plan.segs[0];
  if (t0 < Math.min(hook.t1 - 0.05, 2.25)) out.push({ who: "the title", r: titleRect(plan.title, wide) });
  const end = plan.segs[plan.segs.length - 1];
  if (end.ending && t1 > end.t0 + endCardAt(end)) {
    const k = end.ending.kind;
    out.push({ who: "the end card", r: partCardRect(k === "nap" || k === "adopt" ? (wide ? 300 : 430) : wide ? 640 : 1180, wide) });
  }
  return out;
};
/** Nearest free height for a line (cost 0), else the least-covered one. */
const bestY = (plan: Plan, seg: Seg, ln: PLine, keeps: Keep[]) => {
  const wide = plan.aspect > 1;
  const h0 = captionRect(ln.text, ln.who, 0, wide);
  let best = { y: captionHome(wide, seg.kind), cost: Infinity, who: "" };
  for (const y of captionYs(wide, seg.kind, h0.y1 - h0.y0)) {
    const boxes = captionBoxes(ln.text, ln.who, y, wide);
    const hit = keeps.filter((k) => boxes.some((b) => overlaps(b, k.r, 6)));
    if (!hit.length) return { y, cost: 0, who: "" };
    const cost = hit.reduce((acc, k) => acc + boxes.reduce((s0, b) => s0 + overlapArea(b, k.r), 0) + 1, 0);
    if (cost < best.cost) best = { y, cost, who: hit[0].who };
  }
  return best;
};
/** A gentle reframe of one shot: tilt the aim (rad, + looks up) and widen the lens (×fov). Camera position unchanged, so
 *  walls, hides and the lens-clear zone stay as solved. */
const reframed = (c: Cam, tilt: number, zoom: number): Cam => {
  const f = norm3(sub3(c.target, c.pos)), right = norm3(cross3(f, [0, 1, 0])), up = cross3(right, f);
  const d = Math.hypot(c.target[0] - c.pos[0], c.target[1] - c.pos[1], c.target[2] - c.pos[2]);
  const g: V3 = [f[0] * Math.cos(tilt) + up[0] * Math.sin(tilt), f[1] * Math.cos(tilt) + up[1] * Math.sin(tilt), f[2] * Math.cos(tilt) + up[2] * Math.sin(tilt)];
  return { ...c, target: [c.pos[0] + g[0] * d, c.pos[1] + g[1] * d, c.pos[2] + g[2] * d], fov: Math.min(62, c.fov * zoom) };
};
const REFRAMES: [number, number][] = [[0.05, 1], [-0.05, 1], [0, 1.12], [0.1, 1], [-0.1, 1], [0.05, 1.12], [-0.05, 1.12], [0.1, 1.12], [-0.1, 1.12], [0, 1.25], [0.08, 1.25], [-0.08, 1.25]];
/** Per caption line: the nearest height whose boxes (text + speaker chip) cover no face, no tool head (levels), no title
 *  or end card. A shot whose lines find no free height is reframed (small tilt / wider lens) when that frees every line
 *  in it and keeps the hero's head well inside the frame. Still covered → plan warning. */
const placeCaptions = (plan: Plan, warnings: string[]) => {
  const wide = plan.aspect > 1, { W, H } = frameOf(wide);
  const lines = plan.segs.flatMap((seg) => seg.lines.map((ln) => ({ seg, ln }))).filter(({ seg, ln }) => { const s0 = lineSpan(seg, ln); return s0.t1 > s0.t0; });
  const blocked = (L: typeof lines) => L.filter(({ seg, ln }) => bestY(plan, seg, ln, keepsOf(plan, seg, ln)).cost > 0);
  const shotsOf = (seg: Seg, ln: PLine) => { const { t0, t1 } = lineSpan(seg, ln); return [...new Set(lineSamples(t0, t1).map((t) => shotIdx(plan, t)))]; };
  const heroInside = (i: number) => {
    const sh = plan.shots[i];
    for (const k of [0.1, 0.5, 0.9]) {
      const t = sh.t0 + (sh.t1 - sh.t0) * k;
      const hero = keepClear(plan, t, camOf(sh, t)).find((c) => c.who === plan.hero.name);
      if (hero && (hero.r.x0 < 30 || hero.r.x1 > W - 30 || hero.r.y0 < captionTop(wide) || hero.r.y1 > H - 120)) return false;
    }
    return true;
  };
  const todo = [...new Set(blocked(lines).flatMap(({ seg, ln }) => shotsOf(seg, ln)))];
  for (const i of todo) {
    const sh = plan.shots[i], a0 = sh.a, b0 = sh.b;
    const mine = lines.filter(({ seg, ln }) => shotsOf(seg, ln).includes(i));
    const before = blocked(mine).length;
    if (!before) continue;
    const wasInside = heroInside(i);
    let done = false;
    for (const [tilt, zoom] of REFRAMES) {
      sh.a = reframed(a0, tilt, zoom); sh.b = reframed(b0, tilt, zoom);
      if ((!wasInside || heroInside(i)) && blocked(mine).length === 0) { done = true; sh.reframe = { tilt, zoom }; break; }
    }
    if (!done) { sh.a = a0; sh.b = b0; }
  }
  for (const { seg, ln } of lines) {
    const pick = bestY(plan, seg, ln, keepsOf(plan, seg, ln));
    ln.y = pick.y;
    if (pick.cost > 0) warnings.push(`caption "${plain(ln.text).slice(0, 36)}" (${ln.t0.toFixed(1)} s) still covers ${pick.who}${/^the /.test(pick.who) ? "" : "'s face"} at every height — shorten the line or give that beat a calmer camera`);
  }
};
const sub3 = (a: V3, b: V3): V3 => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
const cross3 = (a: V3, b: V3): V3 => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const norm3 = (a: V3): V3 => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
const draft = (i: number, t0: number, t1: number, seg: number, role: PShot["role"]): PShot => ({ i, t0: +t0.toFixed(3), t1: +t1.toFixed(3), seg, role, a: { pos: [0, 2, 6], target: [0, 1, 0], fov: 45 }, b: { pos: [0, 2, 6], target: [0, 1, 0], fov: 45 }, shadowAt: [0, 0, 0], shadowBox: 8, vis: 1 });

// ------------------------------------------------------------------ framing
const toolPts = (d: ToolDesc): V3[] => {
  switch (d.kind) {
    case "broom": return [d.top, [d.top[0] + d.dir[0] * 1.3, d.top[1] + d.dir[1] * 1.3, d.top[2] + d.dir[2] * 1.3]];
    case "hose": return [d.nozzle, d.reel];
    case "vacuum": return [d.can, [d.can[0], 0.7, d.can[2]], d.handle];
    case "truck": return [[d.p[0] - 1.0 * d.ride.k, 0, d.p[2]], [d.p[0] + 1.0 * d.ride.k, 1.3 * d.ride.k, d.p[2]]];
    case "fan": return [d.p, [d.p[0], 1.95, d.p[2]]];
    case "net": return [d.grip, [d.grip[0] + d.dir[0] * 1.9, d.grip[1] + d.dir[1] * 1.9, d.grip[2] + d.dir[2] * 1.9]];
    case "umbrella": return [d.grip, [d.grip[0] + d.dir[0] * 1.0, d.grip[1] + d.dir[1] * 1.0 + 0.3, d.grip[2] + d.dir[2] * 1.0]];
    case "drone": case "bowl": case "toa": case "remote": case "bucket": case "chair": return [d.p];
    case "box": return [d.p, [d.p[0], d.p[1] + 0.62, d.p[2]]];
    case "flag": return [d.grip, [d.grip[0], d.grip[1] + 0.9, d.grip[2]]];
    default: return [];
  }
};
const heroPts = (sc: Scene, look: PersonLook): V3[] => {
  const h = sc.hero;
  if (!h) return [];
  const s = look.build?.s ?? 1;
  if (h.rot) return [h.pos];
  const top = toWorld(h.pos, h.yaw, s, headTop(h.pose, look));
  return [top, [h.pos[0], h.pos[1] + (h.seated === "hidden" ? 0.6 : 0.02), h.pos[2]], toWorld(h.pos, h.yaw, s, [0.32, 0.9, 0.1]), toWorld(h.pos, h.yaw, s, [-0.32, 0.9, 0.1])];
};
type Solved = { a: PShot["a"]; b: PShot["b"]; vis: number; az?: number; hold?: number };
const solve = (plan: Plan, sh: PShot, prevAz: number | undefined, fast?: boolean): Solved => {
  const S = withDressing(SETS[plan.set], plan.dressing), seg = plan.segs[sh.seg], look = plan.hero.look, s = look.build?.s ?? 1, aspect = plan.aspect;
  const hz = HIDE_Z[plan.set];
  const sc0 = sceneAt(plan, sh.t0 + 0.02);
  const scenes = [0.02, 0.35, 0.65, 0.95].map((k) => sceneAt(plan, sh.t0 + (sh.t1 - sh.t0) * k));
  const centre = stageCentre(S);
  const heroAll = scenes.flatMap((x) => heroPts(x, look));
  const headW = sc0.hero ? toWorld(sc0.hero.pos, sc0.hero.yaw, s, headCentre(sc0.hero.pose, look)) : add3(S.hero, [0, 1.2, 0]);
  const pick = (sc: Scene, R: number, cap: number) =>
    sc.crowd.filter((q) => q.p[1] < 2.2 && Math.hypot(q.p[0] - centre[0], q.p[2] - centre[2]) < R).sort((a, b) => Math.hypot(a.p[0] - centre[0], a.p[2] - centre[2]) - Math.hypot(b.p[0] - centre[0], b.p[2] - centre[2])).slice(0, cap).map((q) => [q.p[0], q.p[1] + 0.3, q.p[2]] as V3);
  const box = safeBox(aspect, sh.role === "hook" || sh.role === "hook2" ? "hook" : "x");
  const wide = aspect > 1;
  const azAround = (c: number, span: number, step: number) => { const out: number[] = []; for (let a = -span; a <= span + 1e-6; a += step) out.push(c + a); return out; };
  if (sh.role === "hook" || sh.role === "hook2") {
    const perch = S.perch.p;
    const mate = scenes[0].partner ? [scenes[0].partner.pos, [scenes[0].partner.pos[0], scenes[0].partner.pos[1] + 1.45 * (plan.partner?.look.build?.s ?? 1), scenes[0].partner.pos[2]] as V3] : [];
    const pts = [...heroAll, [perch[0], perch[1] + 0.05, perch[2]] as V3, [perch[0], perch[1] + 0.62, perch[2]] as V3, ...(seg.count <= 6 ? pick(scenes[1], 2.6, 6) : []), ...(sh.role === "hook" ? mate : [])];
    const f = fitShot(sh.role === "hook2" ? heroAll : pts, { aspect, S, fov: wide ? 40 : 46, azs: azAround(sh.role === "hook2" ? -14 : 12, 30, 6), els: [10, 14, 18, 6], box, see: [headW, perch], prevAz, hideZ: hz, minD: 1.6 });
    return { a: f.cam, b: pushed(f.cam, 0.08), vis: f.visFirst, az: f.az };
  }
  if (sh.role === "peak") {
    const h = sc0.hero!;
    const fwd = h.yaw;
    let best: Solved | null = null;
    for (const off of [24, -24, 38, -38, 12, -12]) {
      const az = fwd + (off * Math.PI) / 180;
      const d = 2.25 * s;
      const tgt = add3(headW, [0, -0.16 * s, 0]);
      const pos: V3 = [tgt[0] + Math.sin(az) * d, tgt[1] + 0.12, tgt[2] + Math.cos(az) * d];
      const blockers = hz !== undefined && pos[2] > hz && pos[1] < 4 ? S.blockers.filter((b) => b.min[2] < hz) : S.blockers;
      const ok = clearLine(pos, headW, blockers) && !blockers.some((b) => pos[0] > b.min[0] - 0.2 && pos[0] < b.max[0] + 0.2 && pos[1] < b.max[1] + 0.2 && pos[2] > b.min[2] - 0.2 && pos[2] < b.max[2] + 0.2);
      if (!ok) continue;
      const a = { pos, target: tgt, fov: wide ? 38 : 42 };
      const b = { pos: [pos[0] + Math.cos(az) * -0.25, pos[1] - 0.02, pos[2] - Math.sin(az) * -0.25] as V3, target: add3(tgt, [0, 0.02, 0]), fov: a.fov };
      best = { a, b, vis: 1, az };
      break;
    }
    return best ?? { a: { pos: add3(headW, [0.8, 0.1, 2.0]), target: headW, fov: 42 }, b: { pos: add3(headW, [0.9, 0.1, 1.9]), target: headW, fov: 42 }, vis: 0.5 };
  }
  if (sh.role === "end") {
    const e = seg.ending!;
    if (e.kind === "nap") {
      // start above his face, looking down along the face normal (head away from the camera = face upright on screen)
      const hp = scenes[0].hero!.pos;
      const head: V3 = [hp[0], hp[1] + 0.02 * s, hp[2] - (BD.waistY + BD.headC) * s];
      // nearly overhead (0.3 rad toward his feet): the face (nodded NAP_NOD toward the chest) faces the lens, the legs
      // and the creature on them stay low in the frame
      const th = Math.min(0.3, NAP_NOD);
      const nrm: V3 = [0, Math.cos(th), Math.sin(th)];
      const d = (wide ? 1.75 : 1.55) * s + 0.2;
      const a = { pos: [head[0] + 0.12, head[1] + nrm[1] * d, head[2] + nrm[2] * d] as V3, target: [head[0], head[1], head[2] + 0.2 * s] as V3, fov: wide ? 40 : 42 };
      return { a, b: S.wide, vis: 1, hold: 0.55 };
    }
    if (e.kind === "adopt") {
      const P = S.hero;
      const a = { pos: add3(P, [0.55, 1.2 * s + 0.25, 2.5 * s + 0.4]), target: add3(P, [0, 0.95 * s, 0.1]), fov: wide ? 40 : 44 };
      return { a, b: { pos: add3(P, [1.1, 2.7, 5.2]), target: add3(P, [0, 1.65, 0]), fov: a.fov }, vis: 1, hold: 0.6 };
    }
    if (e.kind === "run") {
      const P = S.hero;
      const a = { pos: add3(P, [-0.9, 1.4, 4.0]), target: add3(P, [0.25, 0.75, 1.0]), fov: wide ? 46 : 50 };
      return { a, b: { ...a, target: add3(P, [0.55, 0.7, 1.4]) }, vis: 1 };
    }
    if (e.kind === "cliffhanger") {
      // low in front of the hero, looking up: his feet near the bottom, the giant's eyes over the roof near the top
      const G = S.giant, P = S.hero;
      const h1 = shapeOf(plan.pest.look.species, 1).height * G.scale;
      const eyes: V3 = [G.p[0], h1 * 0.8, G.p[2]], ears: V3 = [G.p[0], h1, G.p[2]];
      const box = safeBox(aspect, "x");
      for (const fov of wide ? [44, 50, 56] : [52, 58, 64, 70])
        for (const back of [3.2, 3.8, 4.4, 5.0])
          for (const up of [0.8, 1.1, 1.5]) {
            const pos = add3(P, [0.55, up, back]);
            if (pos[2] > S.bounds.z1) continue;
            for (let k = 0; k <= 20; k++) {
              const tgt: V3 = [P[0] + (G.p[0] - P[0]) * 0.25, 0.4 + k * 0.18, P[2] - 1.5];
              const ok = [P, add3(P, [0, 1.5 * s, 0]), eyes, ears].every((q) => { const pr = projectPt(q, pos, tgt, fov, aspect); return pr.x > box[0] && pr.x < box[1] && pr.y > box[2] && pr.y < 0.62; })
                && projectPt(eyes, pos, tgt, fov, aspect).y > projectPt(G.over, pos, tgt, fov, aspect).y + 0.03;
              if (ok) { const a = { pos, target: tgt, fov }; return { a, b: pushed(a, 0.04), vis: 1 }; }
            }
          }
      const a = { pos: add3(P, [0.55, 1.0, 4.4]), target: add3(P, [0, 2.2, -1.5]), fov: wide ? 50 : 64 };
      return { a, b: pushed(a, 0.04), vis: 1 };
    }
    const P = S.hero;
    const a = { pos: add3(P, [0.7, 3.1, 4.3]), target: add3(P, [0, 1.15, 0.15]), fov: wide ? 42 : 48 };
    return { a, b: pushed(a, 0.1), vis: 1 };
  }
  // level shots: the hero (+ tool), the targets where they wait and land, the nearest arrivals
  const L = seg.level!;
  const T = TOOLS[L.tool];
  const attempt = sh.role === "attempt";
  const result = sh.role === "result";
  const subj = levelSubjects(plan, sh.seg);
  const lift = (p: V3): V3 => [p[0], p[1] + 0.35, p[2]];
  const scenesH = T.vehicle ? scenes.filter((_, k) => sh.t0 + (sh.t1 - sh.t0) * [0.02, 0.35, 0.65, 0.95][k] >= subj.arriveAt) : scenes;
  const heroL = (scenesH.length ? scenesH : scenes.slice(-1)).flatMap((x) => heroPts(x, look));
  const tools = (scenesH.length ? scenesH : scenes.slice(-1)).flatMap((x) => x.tools.flatMap(toolPts));
  const pts = [...heroL, ...tools, ...(result ? [] : subj.targets.map(lift)), ...(attempt ? [] : subj.arrivals.slice(0, result ? 10 : 6).map(lift))];
  if (T.vehicle) { const ln = laneOf(S), k = rideFit(look).k; pts.push([ln.stopX - 1.0 * k, 0, ln.z], [ln.stopX + 1.0 * k, 1.25 * k, ln.z]); }
  const els = result ? [22, 28, 16, 34] : attempt ? [12, 18, 8, 24] : [16, 22, 10, 28];
  const center = T.vehicle ? 18 : result ? -10 : attempt ? 14 : 4;
  const headL = T.vehicle && scenesH.length ? toWorld(scenesH[0].hero!.pos, scenesH[0].hero!.yaw, s, headCentre(scenesH[0].hero!.pose, look)) : headW;
  const opts = { aspect, S, fov: wide ? 44 : result ? 56 : 54, azs: azAround(center, fast ? 30 : 36, fast ? 10 : 6), els, box, see: [headL, ...subj.targets.slice(0, 2).map(lift)], prevAz, hideZ: hz, minD: 1.6, prefer: center };
  const f = fitShot(pts, opts);
  if (sh.role === "level" && subj.arrivals.length) {
    // tight on the attempt, then ease back after the flip to show who arrived (same angle: no swing)
    const all = [...pts, ...subj.arrivals.slice(0, 10).map(lift)];
    const g = fitShot(all, { ...opts, azs: [(f.az * 180) / Math.PI], els: [f.el], prevAz: undefined });
    if (g.ok && g.d > f.d * 1.08) return { a: f.cam, b: g.cam, vis: f.visFirst, az: f.az, hold: Math.max(0, L.flip - sh.t0 - 0.15) };
  }
  return { a: f.cam, b: pushed(f.cam, 0.07), vis: f.visFirst, az: f.az };
};
const add3 = (a: V3, b: V3): V3 => [a[0] + b[0], a[1] + b[1], a[2] + b[2]];

// ------------------------------------------------------------------ sound cues (scripts/lib/nekat-sound.mjs plays them)
const cuesOf = (plan: Plan): Cue[] => {
  const c: Cue[] = [];
  c.push({ t: 0.08, k: "title" });
  plan.shots.forEach((sh, i) => { if (i) c.push({ t: sh.t0, k: "cut" }); });
  for (const sg of plan.segs) {
    if (sg.level) {
      const L = sg.level, T = TOOLS[L.tool];
      const F = L.flip - sg.t0;
      const real = (τ: number) => sg.t0 + (F >= T.flip ? τ + (F - T.flip) : τ < T.flip ? (τ * F) / T.flip : F + (τ - T.flip));
      c.push({ t: sg.t0 + 0.06, k: "chip", n: L.n });
      c.push({ t: real(Math.max(0, T.impact - 0.35)), k: `tool:${T.sound}`, v: real(T.flip + 0.25) - real(Math.max(0, T.impact - 0.35)) });
      if (L.backfire !== "stuck") c.push({ t: real(T.impact), k: T.effect === "hit" || T.effect === "catch" || T.effect === "trap" ? "impact" : T.effect === "suck" ? "slurp" : "hop" });
      else c.push({ t: real(T.impact) + 0.1, k: "stuck", v: L.flip - real(T.impact) });
      c.push({ t: L.flip, k: "flip", v: Math.round(L.to / Math.max(1, L.from)) });
      c.push({ t: L.flip, k: "arrive", n: drawnFor(L.to, plan.drawn.end, plan.drawn.cap) - drawnFor(L.from, plan.drawn.end, plan.drawn.cap), v: L.arrive === "burst" ? 1 : L.arrive === "rain" ? 2 : L.arrive === "march" ? 3 : 0 });
      const last = !plan.segs.some((x) => x.level && x.level.n > L.n);
      if (L.n === 1 || last) c.push({ t: L.flip + 0.12, k: `voice:${plan.pest.look.species}`, n: Math.min(3, 1 + Math.floor(Math.log10(Math.max(1, L.to)))) });
      if (L.backfire === "splash") c.push({ t: L.flip + 0.02, k: "splash" });
      if (L.backfire === "chase") c.push({ t: L.flip + 0.3, k: "scramble", v: 1.0 });
      if (L.backfire === "dodge") c.push({ t: real(Math.max(0.05, T.impact - 0.36)), k: "hop" });
    }
    if (sg.peak) {
      c.push({ t: sg.t0 + 0.02, k: "sting" });
      if (sg.peak.to !== sg.peak.from) { c.push({ t: sg.peak.flip, k: "flip", v: Math.round(sg.peak.to / Math.max(1, sg.peak.from)) }); c.push({ t: sg.peak.flip, k: "arrive", n: 60, v: 0 }); }

    }
    if (sg.ending) {
      const e = sg.ending;
      c.push({ t: sg.t0 + 0.05, k: `end:${e.kind}`, v: sg.t1 - sg.t0 });
      c.push({ t: sg.t0 + endCardAt(sg), k: "part" });
    }
  }
  return c.sort((a, b) => a.t - b.t);
};
/** When (from the ending's start) the PART card lands. */
export const endCardAt = (sg: Seg) => {
  const lastLine = sg.lines.length ? Math.max(...sg.lines.map((l) => l.t1)) - sg.t0 : 0;
  const base = sg.ending?.kind === "cliffhanger" ? 2.35 : sg.ending?.kind === "menyerah" ? 2.0 : 1.85;
  return Math.min(sg.t1 - sg.t0 - 1.2, Math.max(base, lastLine + 0.1));
};
void homes; void tauOf;
