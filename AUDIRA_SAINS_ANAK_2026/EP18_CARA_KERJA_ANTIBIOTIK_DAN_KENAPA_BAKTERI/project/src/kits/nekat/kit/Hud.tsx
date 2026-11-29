// NEKAT HUD — our own "challenge show" graphics, flat colours only: a cream sticker counter with a creature badge and
// a sliding number, a ×N multiplier tag, a level chip naming the tool, chunky outlined captions with one highlighted
// word (*like this*) and a speaker chip, a hook title and a PART card. Drawn in a 1080 × 1920 (or 1920 × 1080) frame.
// Safe zones (portrait): nothing important above y 160 or below y 1610.
import React from "react";
import { continueRender, delayRender, staticFile } from "remotion";
import { clamp, easeBack, easeOut, lin, smooth } from "../math.ts";
import type { CreatureLook } from "../cast.ts";
import { SPECIES } from "../species.ts";

export const F_DISPLAY = "NekatLilita";
export const F_TEXT = "NekatJakarta";
export const INK = "#2b2533";
export const ORANGE = "#ff9a2e";
export const CREAM = "#fff8ec";

let ready: Promise<void> | null = null;
export const nekatFonts = (): Promise<void> => {
  if (ready) return ready;
  if (typeof document === "undefined") return (ready = Promise.resolve());
  const h = delayRender("nekat fonts");
  const faces = [
    new FontFace(F_DISPLAY, `url(${staticFile("nekat/LilitaOne-Regular.ttf")}) format("truetype")`),
    new FontFace(F_TEXT, `url(${staticFile("fonts/PlusJakartaSans_700Bold.ttf")}) format("truetype")`, { weight: "700" }),
  ];
  ready = Promise.all(faces.map(async (f) => { await f.load(); (document.fonts as unknown as { add(f: FontFace): void }).add(f); })).then(
    () => continueRender(h),
    (e) => { continueRender(h); throw e; },
  );
  return ready;
};

const fmt = (n: number) => n.toLocaleString("id-ID");

/** Round badge of the counted creature, drawn from its look (cat / chicken / duck / goat). */
export const CreatureBadge: React.FC<{ size: number; look: CreatureLook }> = ({ size, look }) => {
  const kind = SPECIES[look.species]?.badge ?? "cat";
  const B = look.body, A = look.accent, W = look.belly, N = look.nose;
  const st = { stroke: INK, strokeWidth: 5, strokeLinejoin: "round" as const };
  return (
    <svg width={size} height={size} viewBox="0 0 100 100">
      {kind === "cat" ? (
        <>
          <path d="M18 40 L22 10 L42 28 Z" fill={B} {...st} />
          <path d="M82 40 L78 10 L58 28 Z" fill={B} {...st} />
          <ellipse cx="50" cy="56" rx="38" ry="33" fill={B} {...st} />
          {look.pattern !== "plain" ? <path d="M42 26 L44 38 M50 24 L50 37 M58 26 L56 38" stroke={A} strokeWidth="5" strokeLinecap="round" /> : null}
          <ellipse cx="38" cy="58" rx="4.5" ry="6" fill={INK} />
          <ellipse cx="62" cy="58" rx="4.5" ry="6" fill={INK} />
          <ellipse cx="50" cy="71" rx="13" ry="9" fill={W} />
          <path d="M46 67 L54 67 L50 71 Z" fill={N} />
        </>
      ) : kind === "chicken" ? (
        <>
          <circle cx="40" cy="20" r="8" fill="#e0483f" {...st} />
          <circle cx="54" cy="17" r="9" fill="#e0483f" {...st} />
          <ellipse cx="50" cy="56" rx="34" ry="34" fill={B} {...st} />
          <path d="M80 54 L96 60 L80 66 Z" fill={N} {...st} />
          <ellipse cx="66" cy="50" rx="5" ry="6.5" fill={INK} />
          <path d="M72 70 Q76 82 70 86" stroke="#e0483f" strokeWidth="7" fill="none" strokeLinecap="round" />
          <ellipse cx="38" cy="66" rx="14" ry="10" fill={A} {...st} />
        </>
      ) : kind === "duck" ? (
        <>
          <ellipse cx="48" cy="52" rx="34" ry="32" fill={B} {...st} />
          <path d="M74 56 Q98 56 96 66 Q86 72 72 66 Z" fill={N} {...st} />
          <ellipse cx="60" cy="44" rx="5" ry="6.5" fill={INK} />
          <ellipse cx="32" cy="68" rx="14" ry="9" fill={A} {...st} />
        </>
      ) : (
        <>
          <path d="M34 26 Q28 8 18 10" stroke="#d8cbb0" strokeWidth="9" fill="none" strokeLinecap="round" />
          <path d="M66 26 Q72 8 82 10" stroke="#d8cbb0" strokeWidth="9" fill="none" strokeLinecap="round" />
          <ellipse cx="14" cy="44" rx="13" ry="6" fill={B} {...st} />
          <ellipse cx="86" cy="44" rx="13" ry="6" fill={B} {...st} />
          <ellipse cx="50" cy="50" rx="30" ry="32" fill={B} {...st} />
          <ellipse cx="50" cy="68" rx="18" ry="13" fill={W} {...st} />
          <ellipse cx="38" cy="46" rx="4.5" ry="6" fill={INK} />
          <ellipse cx="62" cy="46" rx="4.5" ry="6" fill={INK} />
          <path d="M44 64 L56 64" stroke={N} strokeWidth="5" strokeLinecap="round" />
          <path d="M46 82 L50 96 L54 82 Z" fill={A} {...st} />
        </>
      )}
    </svg>
  );
};

/** Counter keys: [{t, n}] — value n from time t (s). Number slides (0.28 s), card bumps, ×N tag pops. */
export const Counter: React.FC<{ t: number; keys: { t: number; n: number }[]; label: string; show: [number, number]; look: CreatureLook; wide?: boolean }> = ({ t, keys, label, show, look, wide }) => {
  const inA = easeOut(lin(t, show[0], show[0] + 0.3));
  const outA = 1 - smooth(lin(t, show[1] - 0.25, show[1]));
  if (inA <= 0 || outA <= 0) return null;
  let i = 0;
  while (i < keys.length - 1 && t >= keys[i + 1].t) i++;
  const cur = keys[i], prev = i > 0 ? keys[i - 1] : null;
  const age = t - cur.t;
  const slide = prev ? easeOut(clamp(age / 0.28)) : 1;
  const bumpS = prev && age < 0.36 ? 1 + 0.09 * Math.sin((age / 0.36) * Math.PI) : 1;
  const mult = prev ? Math.round(cur.n / prev.n) : 0;
  const tagA = prev ? easeBack(clamp(age / 0.25), 2.2) * (1 - smooth(lin(age, 1.1, 1.35))) : 0;
  const big = cur.n >= 1000;
  const W = 600;
  const fsz = (v: number) => Math.min(110, 400 / (fmt(v).length * 0.56));
  return (
    <div style={{ position: "absolute", left: wide ? 56 : 0, right: wide ? undefined : 0, top: wide ? 44 : 168, display: "flex", justifyContent: "center", opacity: outA, transform: `translateY(${(1 - inA) * -60}px)${wide ? " scale(0.82)" : ""}`, transformOrigin: "0 0" }}>
      <div style={{ position: "relative", transform: `scale(${bumpS})` }}>
        <div
          style={{
            width: W, height: 176, background: big ? ORANGE : CREAM, border: `8px solid ${INK}`, borderRadius: 40, boxShadow: `0 12px 0 ${INK}`,
            display: "flex", alignItems: "center", padding: "0 30px", boxSizing: "border-box", gap: 22,
          }}
        >
          <CreatureBadge size={118} look={look} />
          <div style={{ display: "flex", flexDirection: "column", lineHeight: 1 }}>
            <div style={{ fontFamily: F_DISPLAY, fontSize: 44, letterSpacing: 4, color: big ? CREAM : "#e9802a" }}>{label}</div>
            <div style={{ position: "relative", height: 108, width: 380, overflow: "hidden" }}>
              {prev && slide < 1 ? (
                <div style={{ position: "absolute", left: 0, top: 0, fontFamily: F_DISPLAY, fontSize: fsz(prev.n), lineHeight: "108px", color: INK, transform: `translateY(${-slide * 110}px)` }}>{fmt(prev.n)}</div>
              ) : null}
              <div style={{ position: "absolute", left: 0, top: 0, fontFamily: F_DISPLAY, fontSize: fsz(cur.n), lineHeight: "108px", color: INK, transform: `translateY(${(1 - slide) * 110}px)` }}>{fmt(cur.n)}</div>
            </div>
          </div>
        </div>
        {tagA > 0.01 ? (
          <div
            style={{
              position: "absolute", right: -46, top: -34, transform: `scale(${tagA}) rotate(10deg)`, background: "#e8453c", color: CREAM,
              border: `7px solid ${INK}`, borderRadius: 26, padding: "6px 20px 2px", fontFamily: F_DISPLAY, fontSize: 64, boxShadow: `0 8px 0 ${INK}`,
            }}
          >
            ×{mult}
          </div>
        ) : null}
      </div>
    </div>
  );
};

/** Level chip under the counter: "LEVEL n" + tool name; slides in from the left. */
export const LevelChip: React.FC<{ t: number; t0: number; t1: number; level: number; tool: string; wide?: boolean }> = ({ t, t0, t1, level, tool, wide }) => {
  const a = easeOut(lin(t, t0, t0 + 0.28)) * (1 - smooth(lin(t, t1 - 0.2, t1)));
  if (a <= 0.001) return null;
  const size = tool.length > 18 ? 40 : 50;
  return (
    <div style={{ position: "absolute", left: wide ? 56 : 0, right: wide ? undefined : 0, top: wide ? 232 : 384, display: "flex", justifyContent: "center", opacity: a, transform: `translateX(${(1 - a) * -120}px)${wide ? " scale(0.82)" : ""}`, transformOrigin: "0 0" }}>
      <div style={{ display: "flex", border: `7px solid ${INK}`, borderRadius: 999, overflow: "hidden", boxShadow: `0 9px 0 ${INK}` }}>
        <div style={{ background: ORANGE, color: INK, fontFamily: F_DISPLAY, fontSize: size, padding: "8px 26px 2px", whiteSpace: "nowrap" }}>LEVEL {level}</div>
        <div style={{ background: INK, color: CREAM, fontFamily: F_DISPLAY, fontSize: size, padding: "8px 30px 2px", letterSpacing: 1, whiteSpace: "nowrap" }}>{tool}</div>
      </div>
    </div>
  );
};

export type Line = { text: string; at: number; end: number; speaker?: string };
import { fitSize, wrap } from "../caption.ts";
export { wrap };
const renderText = (s: string) =>
  s.split("\n").map((ln, li) => (
    <div key={li}>
      {ln.split(/(\*[^*]+\*)/g).map((part, pi) =>
        part.startsWith("*") ? (
          <span key={pi} style={{ color: ORANGE }}>{part.slice(1, -1)}</span>
        ) : (
          <span key={pi}>{part}</span>
        ),
      )}
    </div>
  ));

/** Caption line: pops up (0.14 s ease), fades out (0.1 s). y = centre line. */
export const Caption: React.FC<{ t: number; line: Line; y?: number; size?: number; width?: number }> = ({ t, line, y = 1250, size: size0 = 100, width = 980 }) => {
  if (t < line.at || t > line.end) return null;
  const size = fitSize(wrap(line.text), size0, width);
  const a = easeBack(clamp((t - line.at) / 0.16), 1.4);
  const out = 1 - smooth(lin(t, line.end - 0.1, line.end));
  return (
    <div style={{ position: "absolute", left: 50, right: 50, top: y, transform: `translateY(-50%) translateY(${(1 - a) * 30}px) scale(${0.9 + 0.1 * a})`, opacity: out * clamp(a * 3), textAlign: "center" }}>
      {line.speaker ? (
        <div style={{ display: "inline-block", marginBottom: 14, background: CREAM, color: INK, fontFamily: F_DISPLAY, fontSize: 40, padding: "6px 20px 0", borderRadius: 16, border: `6px solid ${INK}` }}>
          {line.speaker}
        </div>
      ) : null}
      <div
        style={{
          fontFamily: F_DISPLAY, fontSize: size, lineHeight: 1.08, color: "#ffffff", WebkitTextStroke: `${Math.round(size * 0.16)}px ${INK}`,
          paintOrder: "stroke fill", letterSpacing: 1,
        }}
      >
        {renderText(wrap(line.text))}
      </div>
    </div>
  );
};
/** Hook title: 3 stacked lines pop in one after another; slides up and away at the end. */
export const Title: React.FC<{ t: number; lines: string[]; t0: number; t1: number; y?: number; width?: number }> = ({ t, lines, t0, t1, y = 420, width = 1020 }) => {
  if (t < t0 || t > t1) return null;
  const out = smooth(lin(t, t1 - 0.25, t1));
  const base = lines.length === 1 ? [118] : lines.length === 2 ? [86, 112] : [76, 118, 100];
  const sizes = base.map((sz, i) => fitSize(lines[i] ?? "", sz, width));
  return (
    <div style={{ position: "absolute", left: 30, right: 30, top: y, textAlign: "center", opacity: 1 - out, transform: `translateY(${-out * 80}px)` }}>
      {lines.map((ln, i) => {
        const a = easeBack(clamp((t - t0 - i * 0.14) / 0.22), 1.8);
        return (
          <div
            key={i}
            style={{
              fontFamily: F_DISPLAY, fontSize: sizes[i] ?? 100, lineHeight: 1.04, color: i === (lines.length > 1 ? 1 : 0) ? ORANGE : "#ffffff",
              WebkitTextStroke: `${Math.round((sizes[i] ?? 100) * 0.15)}px ${INK}`, paintOrder: "stroke fill", transform: `scale(${a})`, opacity: clamp(a * 4),
            }}
          >
            {renderText(ln)}
          </div>
        );
      })}
    </div>
  );
};

/** End card: tilted PART sticker + a small "to be continued" line. */
export const PartCard: React.FC<{ t: number; t0: number; part: string; next: string; y?: number }> = ({ t, t0, part, next, y = 430 }) => {
  if (t < t0) return null;
  const a = easeBack(clamp((t - t0) / 0.3), 2);
  const b = easeOut(clamp((t - t0 - 0.35) / 0.3));
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", flexDirection: "column", alignItems: "center", gap: 26 }}>
      <div
        style={{
          transform: `scale(${a}) rotate(-5deg)`, background: ORANGE, color: INK, fontFamily: F_DISPLAY, fontSize: 150, padding: "18px 56px 4px",
          border: `10px solid ${INK}`, borderRadius: 44, boxShadow: `0 16px 0 ${INK}`,
        }}
      >
        {part}
      </div>
      <div style={{ opacity: b, transform: `translateY(${(1 - b) * 20}px)`, background: CREAM, color: INK, fontFamily: F_DISPLAY, fontSize: 52, padding: "10px 30px 2px", border: `7px solid ${INK}`, borderRadius: 22 }}>
        {next}
      </div>
    </div>
  );
};

/** 3D-anchored "Z z z" (screen-space position supplied by the caller). */
export const Zzz: React.FC<{ t: number; x: number; y: number; show: number }> = ({ t, x, y, show }) => {
  if (show <= 0) return null;
  return (
    <>
      {[0, 1, 2].map((i) => {
        const u = ((t * 0.55 + i / 3) % 1 + 1) % 1;
        const a = Math.sin(u * Math.PI) * show;
        return (
          <div key={i} style={{ position: "absolute", left: x + u * 90 + i * 10, top: y - u * 170, opacity: a, fontFamily: F_DISPLAY, fontSize: 56 + i * 16, color: CREAM, WebkitTextStroke: `9px ${INK}`, paintOrder: "stroke fill" }}>
            Z
          </div>
        );
      })}
    </>
  );
};
