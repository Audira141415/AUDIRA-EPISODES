// EP63 2D paper layer (HISTORYMAP): Natural Earth land on folded paper, Batavia -> Reims route, gold 1938/1958 timeline,
// the 1958 bracket, the night map of the round-4 host and the 1958 -> 2025 pattern line. Pure function of t.
import React, { useMemo } from "react";
import { Img } from "remotion";
import { LAND } from "../ep01/worldData.ts";
import { C, CUTS, ShotId, clamp, ease, lerp, outBack, seg, shotAt, win } from "./lib.tsx";
import { F_CITE, F_LABEL, F_STAMP } from "./fonts.ts";
import paper from "./tex/paper.jpg";
import smoke from "./tex/smoke.png";

const KX = 0.97; // cos(~14 deg): keep the tropics true to shape
const CY = 820; // map centre on screen (above the karaoke line)

// ---- land rings, prebuilt once in degree space (x = lon * KX, y = -lat)
type Ring = [number, number][];
const centroid = (r: Ring) => { let x = 0, y = 0; r.forEach(([a, b]) => { x += a; y += b; }); return [x / r.length, y / r.length]; };
const span = (r: Ring) => { let a = 1e9, b = -1e9; r.forEach(([x]) => { a = Math.min(a, x); b = Math.max(b, x); }); return b - a; };
const toD = (rs: Ring[]) => rs.map((r) => "M" + r.map(([lon, lat]) => `${(lon * KX).toFixed(2)},${(-lat).toFixed(2)}`).join("L") + "Z").join("");
const RINGS = LAND as Ring[];
const isIndo = (r: Ring) => {
  const [x, y] = centroid(r);
  if (x < 95 || x > 141.2 || y < -11.5 || y > 6) return false;
  if (y > 1.4 && x < 121) return false; // Malay peninsula, Sabah/Sarawak
  if (x > 124.9 && x < 127.6 && y > -9.6 && y < -8) return false; // Timor-Leste
  return true;
};
const nearest = (lon: number, lat: number) => {
  let best = RINGS[0], bd = 1e9;
  RINGS.forEach((r) => { const [x, y] = centroid(r); const d = Math.hypot(x - lon, y - lat) - span(r) * 0.15; if (span(r) > 4 && d < bd) { bd = d; best = r; } });
  return best;
};
const D_ALL = toD(RINGS);
const D_INDO = toD(RINGS.filter(isIndo));
const D_KSA = toD([nearest(44.6, 24.2)]);
const D_IRQ = toD([nearest(43.7, 33.0)]);

// ---- map views per time: centre lon/lat and px per degree
type View = { t: number; lon: number; lat: number; z: number };
const VIEWS: View[] = [
  { t: 0, lon: 118, lat: -2.5, z: 15.5 },
  { t: 4.742, lon: 117, lat: -2, z: 17.5 },
  { t: 5.6, lon: 112, lat: 2, z: 11 },
  { t: 7.6, lon: 58, lat: 22, z: 6.8 },
  { t: 9.8, lon: 54, lat: 24, z: 6.4 },
  { t: 11.2, lon: 6, lat: 47.5, z: 19 },
  { t: 13.6, lon: 4.5, lat: 48.5, z: 22 },
  { t: 15.2, lon: 116, lat: -2, z: 14 },
  { t: 17.974, lon: 117, lat: -2, z: 15.5 },
  { t: 17.975, lon: 100, lat: 12, z: 7.2 },
  { t: 29.1, lon: 100, lat: 12, z: 7.8 },
  { t: 56.844, lon: 44, lat: 26, z: 13 },
  { t: 65.9, lon: 41, lat: 23, z: 19 },
  { t: 67.982, lon: 112, lat: 0, z: 9 },
  { t: 78.45, lon: 112, lat: 0, z: 10 },
];
const viewAt = (t: number) => {
  let i = 0;
  while (i < VIEWS.length - 2 && t > VIEWS[i + 1].t) i++;
  const a = VIEWS[i], b = VIEWS[i + 1];
  const k = ease((t - a.t) / Math.max(1e-3, b.t - a.t));
  return { lon: lerp(a.lon, b.lon, k), lat: lerp(a.lat, b.lat, k), z: lerp(a.z, b.z, k) };
};
/** lon/lat -> screen px (1080 x 1920 space). */
const scr = (t: number, lon: number, lat: number) => {
  const v = viewAt(t);
  return [540 + (lon - v.lon) * KX * v.z, CY - (lat - v.lat) * v.z] as const;
};

const MAP_SHOTS: ShotId[] = ["hook", "reims", "t1958", "jeddah", "pola"];
const BATAVIA: [number, number] = [106.8, -6.2];
const REIMS: [number, number] = [4.03, 49.26];
const HOST: [number, number] = [39.2, 21.5];

// ---- small HTML pieces
const Label: React.FC<{ x: number; y: number; text: string; sub?: string; o: number; dark?: boolean; size?: number; color?: string }> = ({ x, y, text, sub, o, dark, size = 50, color }) => (
  <div style={{ position: "absolute", left: x - 300, width: 600, top: y, textAlign: "center", opacity: o, transform: "translateY(-50%)" }}>
    <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: size, letterSpacing: 5, color: color ?? (dark ? C.goldHi : C.ink), textShadow: dark ? `0 3px 0 ${C.nightDeep}` : `0 2px 0 rgba(242,235,221,0.9), 0 0 12px rgba(242,235,221,0.9)` }}>{text}</div>
    {sub && <div style={{ fontFamily: F_CITE, fontStyle: "italic", fontSize: 40, color: dark ? C.bone : C.inkSoft, marginTop: -2 }}>{sub}</div>}
  </div>
);
const Pin: React.FC<{ x: number; y: number; o: number; color?: string; t: number; a: number }> = ({ x, y, o, color = C.red, t, a }) => {
  const k = outBack(clamp((t - a) / 0.4));
  const pulse = ((t - a) % 1.2) / 1.2;
  return (
    <div style={{ position: "absolute", left: x, top: y, opacity: o }}>
      <div style={{ position: "absolute", left: -40 * (0.4 + pulse), top: -40 * (0.4 + pulse), width: 80 * (0.4 + pulse), height: 80 * (0.4 + pulse), borderRadius: "50%", border: `4px solid ${color}`, opacity: 1 - pulse }} />
      <div style={{ position: "absolute", left: -15, top: -15, width: 30, height: 30, borderRadius: "50%", background: color, border: `5px solid ${C.bone}`, transform: `scale(${k})`, boxShadow: "0 4px 10px rgba(0,0,0,0.5)" }} />
    </div>
  );
};

// ---- gold timeline (S3 jump 1938 -> 1958; S7 pattern 1958 -> 2025)
const Timeline: React.FC<{ t: number; y: number; from: number; to: number; ticks: number[]; a: number; knots?: { at: number; text: string; year: number }[] }> = ({ t, y, from, to, ticks, a, knots = [] }) => {
  const draw = ease(seg(t, a, a + 1.4));
  const X = (yr: number) => 110 + ((yr - from) / (to - from)) * 860;
  return (
    <div style={{ position: "absolute", left: 0, top: y, width: 1080, height: 10 }}>
      <div style={{ position: "absolute", left: 110, top: -4, height: 10, width: 860 * draw, background: `linear-gradient(90deg, ${C.gold}, ${C.goldHi})`, borderRadius: 5, boxShadow: "0 3px 0 rgba(42,30,20,0.6)" }} />
      {ticks.map((yr, i) => {
        const o = clamp((draw * 860 - (X(yr) - 110)) / 40);
        return (
          <div key={yr} style={{ position: "absolute", left: X(yr) - 120, width: 240, top: i % 2 ? 26 : -96, textAlign: "center", opacity: o }}>
            <div style={{ position: "absolute", left: 113, top: i % 2 ? -26 : 66, width: 14, height: 30, background: C.ink }} />
            <div style={{ fontFamily: F_STAMP, fontSize: 60, color: C.ink, lineHeight: 1 }}>{yr}</div>
          </div>
        );
      })}
      {knots.map((k, i) => {
        const o = win(t, k.at, 99, 0.25, 0.2), p = outBack(clamp((t - k.at) / 0.4));
        return (
          <div key={i} style={{ position: "absolute", left: X(k.year) - 26, top: -22, opacity: o }}>
            <div style={{ width: 52, height: 52, borderRadius: "50%", background: C.red, border: `6px solid ${C.bone}`, transform: `scale(${p})`, boxShadow: "0 4px 0 rgba(42,30,20,0.6)" }} />
          </div>
        );
      })}
    </div>
  );
};

// ---- S3 bracket: Indonesia beats China, then the Israel tie is never played
const Bracket: React.FC<{ t: number }> = ({ t }) => {
  const o = win(t, 21.6, CUTS.t1958[1] - 1.3, 0.3, 0.3);
  if (o <= 0) return null;
  // round 2: "lost" = warm brown card with bone text (readable); "void" = neutral slate card, bone text (not dimmed away)
  const box = (x: number, y: number, text: string, a: number, dim = 0, win_ = false, tone: "lost" | "void" = "lost"): React.ReactNode => {
    const k = outBack(clamp((t - a) / 0.35));
    const bg = dim ? (tone === "void" ? "#39404C" : "#5C4632") : C.bone;
    return (
      <div style={{ position: "absolute", left: x, top: y, width: 380, height: 104, borderRadius: 14, background: bg, border: `5px solid ${win_ ? C.gold : dim ? "#1E1610" : C.ink}`, display: "flex", alignItems: "center", justifyContent: "center", transform: `scale(${k})`, boxShadow: "0 6px 0 rgba(42,30,20,0.6), 0 18px 30px rgba(20,12,6,0.45)" }}>
        <div style={{ fontFamily: F_STAMP, fontSize: 60, color: dim ? "#F2E8D6" : C.ink, letterSpacing: 2, textShadow: dim ? "0 2px 0 rgba(0,0,0,0.5)" : undefined }}>{text}</div>
      </div>
    );
  };
  const line = (x: number, y: number, w: number, h: number, a: number, color: string = C.gold) => (
    <div style={{ position: "absolute", left: x, top: y, width: w * (w > 10 ? ease(seg(t, a, a + 0.4)) : 1), height: h * (h > 10 ? ease(seg(t, a, a + 0.4)) : 1), background: color }} />
  );
  const dark = seg(t, 24.36, 25.2);
  return (
    <div style={{ position: "absolute", inset: 0, opacity: o }}>
      {box(60, 650, "INDONESIA", 21.6)}
      {box(60, 770, "CINA", 22.64, 0.6)}
      {line(440, 697, 60, 10, 22.9)}
      {line(440, 817, 60, 10, 22.9, "#8A7A68")}
      {line(495, 697, 10, 130, 22.9)}
      {line(500, 757, 60, 10, 23.1)}
      {box(570, 705, "INDONESIA", 23.1, 0, true)}
      <div>
        {line(760, 809, 10, 31, 24.0, dark > 0.5 ? "#5A4A3A" : C.gold)}
        {box(570, 840, "ISRAEL", 24.36, dark, false, "void")}
      </div>
      {/* light hatch over the void card: the tie was never played (text stays readable) */}
      <div style={{ position: "absolute", left: 575, top: 845, width: 370, height: 94, opacity: dark * 0.5, background: "repeating-linear-gradient(45deg, rgba(14,26,43,0.55) 0 10px, rgba(0,0,0,0) 10px 26px)", borderRadius: 10 }} />
    </div>
  );
};

// ---- S3 -> S4 transition (round 2): one focus object instead of pitch lines over the map.
// A ticket "PIALA DUNIA 1958" drops in and tears in two; the split matches the pitch splitting in S4.
const PitchInk: React.FC<{ t: number }> = ({ t }) => {
  const a = CUTS.t1958[1] - 1.5;
  const k = outBack(clamp((t - a) / 0.4)), tear = ease(seg(t, a + 0.7, a + 1.4));
  if (t < a) return null;
  const half = (side: -1 | 1) => (
    <div style={{ position: "absolute", left: side < 0 ? 0 : 300, top: 0, width: 300, height: 300, overflow: "hidden", transform: `translate(${side * tear * 70}px, ${tear * 40}px) rotate(${side * tear * 9}deg)`, transformOrigin: side < 0 ? "100% 100%" : "0 100%" }}>
      <div style={{ position: "absolute", left: side < 0 ? 0 : -300, top: 0, width: 600, height: 300, borderRadius: 18, background: C.bone, border: `6px solid ${C.ink}`, boxSizing: "border-box", display: "flex", flexDirection: "column", alignItems: "center", justifyContent: "center", gap: 6 }}>
        <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 52, letterSpacing: 6, color: C.ink }}>PIALA DUNIA</div>
        <div style={{ fontFamily: F_STAMP, fontSize: 120, color: C.red, lineHeight: 1 }}>1958</div>
        <div style={{ fontFamily: F_CITE, fontStyle: "italic", fontSize: 36, color: C.inkSoft }}>tiket yang tak terpakai</div>
      </div>
    </div>
  );
  return (
    <div style={{ position: "absolute", left: 240, top: 330, width: 600, height: 300, transform: `scale(${k})`, filter: "drop-shadow(0 22px 26px rgba(20,12,6,0.55))" }}>
      {half(-1)}
      {half(1)}
    </div>
  );
};

export const MapLayer: React.FC<{ t: number }> = ({ t }) => {
  const id = shotAt(t);
  const show = MAP_SHOTS.includes(id);
  const fadeIn = id === "pola" ? clamp((t - CUTS.pola[0]) / 0.45) : 1;
  const night = id === "jeddah";
  const v = viewAt(t);
  const push = 1 + (t - CUTS[id][0]) * 0.006; // slow push-in inside every map shot (lt * ~0.04 at 7 s)
  const tf = `translate(${540 - v.lon * KX * v.z} ${CY + v.lat * v.z}) scale(${v.z})`;
  const fg = useMemo(() => ({ a: 0.0, b: 0.0 }), []);
  if (!show) return null;
  const ocean = night ? C.night : C.paper;
  const land = night ? "#24324A" : C.land;
  const route = ease(seg(t, 7.7, 10.1));
  const [bx, by] = scr(t, ...BATAVIA), [rx, ry] = scr(t, ...REIMS), [hx, hy] = scr(t, ...HOST);
  const mx = (bx + rx) / 2, my = Math.min(by, ry) - 260;
  const indoStrike = seg(t, 2.94, 3.3);
  const mapDim = id === "t1958" || id === "pola" ? 0.32 : 1;
  return (
    <div style={{ position: "absolute", inset: 0, opacity: fadeIn, background: ocean, overflow: "hidden" }}>
      <div style={{ position: "absolute", inset: 0, transform: `scale(${push})`, transformOrigin: `540px ${CY}px` }}>
        <svg width={1080} height={1920} style={{ position: "absolute", inset: 0, opacity: mapDim, filter: night ? "drop-shadow(0 10px 14px rgba(0,0,0,0.6))" : "drop-shadow(0 10px 12px rgba(42,30,20,0.38))" }}>
          <g transform={tf}>
            {Array.from({ length: 37 }, (_, i) => -180 + i * 10).map((lon) => <line key={`m${lon}`} x1={lon * KX} y1={-85} x2={lon * KX} y2={85} stroke={night ? "rgba(201,162,39,0.18)" : "rgba(90,70,48,0.2)"} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />)}
            {Array.from({ length: 17 }, (_, i) => -80 + i * 10).map((lat) => <line key={`p${lat}`} x1={-180 * KX} y1={-lat} x2={180 * KX} y2={-lat} stroke={night ? "rgba(201,162,39,0.18)" : "rgba(90,70,48,0.2)"} strokeWidth={1.2} vectorEffect="non-scaling-stroke" />)}
            <path d={D_ALL} fill={land} stroke={night ? "rgba(201,162,39,0.55)" : C.inkSoft} strokeWidth={1.6} strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
            {!night && <path d={D_INDO} fill={C.red} fillOpacity={id === "hook" ? 0.85 - indoStrike * 0.35 : 0.7} stroke={C.ink} strokeWidth={2} vectorEffect="non-scaling-stroke" />}
            {night && <path d={D_KSA} fill="#3A4A66" stroke={C.goldHi} strokeWidth={3} vectorEffect="non-scaling-stroke" />}
            {night && <path d={D_IRQ} fill="#2E3B55" stroke={C.gold} strokeWidth={2} fillOpacity={seg(t, 64.0, 64.6)} vectorEffect="non-scaling-stroke" />}
          </g>
          {id === "reims" && route > 0 && (
            <g>
              <path d={`M${bx},${by} Q${mx},${my} ${rx},${ry}`} fill="none" stroke={C.ink} strokeWidth={14} strokeOpacity={0.25} pathLength={1} strokeDasharray={1} strokeDashoffset={1 - route} />
              <path d={`M${bx},${by} Q${mx},${my} ${rx},${ry}`} fill="none" stroke={C.red} strokeWidth={8} strokeDasharray="0.02 0.012" pathLength={1} strokeDashoffset={0} style={{ clipPath: "none" }} opacity={route > 0.02 ? 1 : 0} strokeLinecap="round" mask={undefined} />
            </g>
          )}
        </svg>
        {/* labels and pins (HTML, 1.6x) */}
        {id === "hook" && (() => {
          const [x, y] = scr(t, 117, -1.5);
          return (
            <>
              <Label x={x} y={y + 130} text="INDONESIA" o={1} size={86} color={C.ink} />
              <div style={{ position: "absolute", left: x - 230, top: y + 128, width: 460 * indoStrike, height: 12, background: C.red, transform: "rotate(-4deg)", transformOrigin: "0 50%" }} />
              <Label x={x} y={y + 230} text="HINDIA BELANDA" sub="nama tim di Piala Dunia 1938" o={seg(t, 3.0, 3.4)} size={64} color={C.red} />
            </>
          );
        })()}
        {id === "reims" && (
          <>
            <Pin x={bx} y={by} o={win(t, 5.3, 11.0)} t={t} a={5.3} />
            <Label x={bx} y={by + 70} text="BATAVIA" o={win(t, 5.6, 10.6)} size={46} />
            <Pin x={rx} y={ry} o={win(t, 9.9, 15.0)} t={t} a={9.9} />
            <Label x={rx} y={ry - 90} text="REIMS · PRANCIS" o={win(t, 10.2, 15.0)} size={56} />
            {(() => { const [x, y] = scr(t, 117, -1.5); return <Label x={x} y={y + 150} text="INDONESIA" sub="merdeka, belum pernah lolos" o={win(t, 15.3, 18.2)} size={70} />; })()}
          </>
        )}
        {id === "jeddah" && (
          <>
            <Pin x={hx} y={hy} o={win(t, 57.2, 66)} t={t} a={57.2} color={C.goldHi} />
            <Label x={hx + 60} y={hy + 90} text="ARAB SAUDI" sub="tuan rumah putaran 4" o={win(t, 57.4, 66)} dark size={56} />
            {(() => { const [x, y] = scr(t, 43.7, 33.2); return <Label x={x} y={y} text="IRAK" o={win(t, 64.0, 66)} dark size={52} />; })()}
          </>
        )}
      </div>
      {/* timelines and bracket live on the paper, not on the map */}
      {id === "t1958" && (
        <>
          <Timeline t={t} y={1130} from={1934} to={1962} ticks={[1938, 1958]} a={18.2} />
          <Bracket t={t} />
          <PitchInk t={t} />
        </>
      )}
      {id === "pola" && (
        <>
          <Timeline t={t} y={940} from={1950} to={2030} ticks={[1958, 1990, 2025]} a={68.6} knots={[{ at: 73.86, text: "POLITIK", year: 1958 }, { at: 74.63, text: "KONFLIK", year: 2015 }, { at: 76.19, text: "KOMPETISI", year: 2025 }]} />
          {[
            { at: 73.86, text: "POLITIK", x: 200, y: 680 },
            { at: 74.63, text: "KONFLIK PENGURUS", x: 560, y: 1050 },
            { at: 76.19, text: "KOMPETISI TIDAK STABIL", x: 540, y: 1150 },
          ].map((k) => (
            <div key={k.text} style={{ position: "absolute", left: 0, right: 0, top: k.y, display: "flex", justifyContent: k.x < 400 ? "flex-start" : "center", paddingLeft: k.x < 400 ? 90 : 0, opacity: win(t, k.at, 78.4, 0.25, 0.25), transform: `translateY(${(1 - outBack(clamp((t - k.at) / 0.4))) * 30}px)` }}>
              <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 50, letterSpacing: 3, color: C.bone, background: C.ink, borderLeft: `10px solid ${C.red}`, padding: "6px 22px 4px", borderRadius: 8, boxShadow: "0 5px 0 rgba(42,30,20,0.5)" }}>{k.text}</div>
            </div>
          ))}
        </>
      )}
      {/* paper grain (multiply) + fold lines */}
      <Img src={paper} style={{ position: "absolute", inset: 0, width: 1080, height: 1920, objectFit: "cover", mixBlendMode: "multiply", opacity: night ? 0.35 : 0.85 }} />
      {[360, 720].map((x) => <div key={x} style={{ position: "absolute", left: x - 3, top: 0, width: 6, height: 1920, background: "linear-gradient(90deg, rgba(42,30,20,0) 0%, rgba(42,30,20,0.16) 45%, rgba(255,250,235,0.22) 55%, rgba(42,30,20,0) 100%)" }} />)}
      {[640, 1280].map((y) => <div key={y} style={{ position: "absolute", top: y - 3, left: 0, height: 6, width: 1080, background: "linear-gradient(180deg, rgba(42,30,20,0) 0%, rgba(42,30,20,0.16) 45%, rgba(255,250,235,0.22) 55%, rgba(42,30,20,0) 100%)" }} />)}
      {/* foreground dust/cloud parallax */}
      {[0, 1].map((i) => (
        <Img key={i} src={smoke} style={{ position: "absolute", left: -300 + ((t * (22 + i * 16) + i * 420) % 900) - 300, top: i ? 1350 : 120, width: 1500, height: 600, opacity: (night ? 0.18 : 0.22) + fg.a, mixBlendMode: night ? "screen" : "multiply", filter: night ? "none" : "sepia(0.6)" }} />
      ))}
    </div>
  );
};
