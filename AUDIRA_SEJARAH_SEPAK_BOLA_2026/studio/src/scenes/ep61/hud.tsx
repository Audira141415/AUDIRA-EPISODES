// EP61 HUD: TOYDIORAMA callouts (dark opaque panels, warm brass accents) for every number, year and name.
// One dominant label per frame: paired callouts are sequenced, never stacked.
// Timings come from T (word starts in the VO timing, checked by W in lib.tsx). Text only: no faces, no logos.
import React from "react";
import { C, CUTS, T, clamp, outBack, win } from "./lib.tsx";
import { F_CAPTION, F_LABEL, F_STAMP } from "./fonts.ts";

const pop = (t: number, a: number) => outBack(clamp((t - a) / 0.38));
const SHADOW = `0 3px 0 rgba(0,0,0,0.6)`;
const PANEL = "rgba(14,20,29,0.94)";
const EDGE = "2px solid rgba(232,190,110,0.55)";
const DROP = "0 14px 34px rgba(0,0,0,0.55)";

type BigP = { t: number; a: number; b: number; text: string; kicker?: string; label?: string; y: number; size?: number; side?: "l" | "r"; color?: string };
/** Big chalk stat: kicker, Anton numeral, paper label below. */
const Big: React.FC<BigP> = ({ t, a, b, text, kicker, label, y, size = 200, side, color = C.chalk }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = pop(t, a);
  const left = side === "l" ? 60 : side === "r" ? 420 : 60;
  const right = side === "l" ? 420 : side === "r" ? 60 : 60;
  return (
    <div style={{ position: "absolute", left, right, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateY(${(1 - k) * 60}px) scale(${0.7 + 0.3 * k})`, transformOrigin: "50% 0" }}>
      <div style={{ background: PANEL, border: EDGE, borderRadius: 26, boxShadow: DROP, padding: "18px 44px 22px", textAlign: "center", maxWidth: "100%" }}>
      {kicker && <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 46, letterSpacing: 8, color: C.lane, textShadow: SHADOW }}>{kicker}</div>}
      <div style={{ fontFamily: F_STAMP, fontSize: size, lineHeight: 1.0, color, whiteSpace: "pre-line", textShadow: SHADOW }}>{text}</div>
      {label && (
        <div style={{ position: "relative", display: "inline-block", marginTop: 12, fontFamily: F_LABEL, fontWeight: 800, fontSize: 42, letterSpacing: 3, color: C.ink, background: C.lane, padding: "6px 24px 2px", borderRadius: 10 }}>
          {label}
        </div>
      )}
      </div>
    </div>
  );
};

type ChipP = { t: number; a: number; b: number; text: string; y: number; tone?: "slate" | "lane" | "home" };
/** Chalk-slate chip, slides in from the left. */
const Chip: React.FC<ChipP> = ({ t, a, b, text, y, tone = "slate" }) => {
  const o = win(t, a, b, 0.12, 0.08);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.3);
  const fs = text.length > 18 ? 66 : 80;
  const bar = tone === "lane" ? C.lane : tone === "home" ? C.home : "#E8BE6E";
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o, transform: `translateX(${(1 - k) * -80}px)` }}>
      <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: fs, lineHeight: 1.15, letterSpacing: 3, color: "#FFFFFF", background: "#0E141D", border: "3px solid rgba(232,190,110,0.85)", borderLeft: `20px solid ${bar}`, borderRadius: 18, padding: "28px 46px 24px", minHeight: 128, boxSizing: "border-box", boxShadow: DROP, textAlign: "center", maxWidth: 1000 }}>{text}</div>
    </div>
  );
};

/** Paper name plate (text only). */
const Plate: React.FC<{ t: number; a: number; b: number; kicker: string; name: string; y: number; size?: number }> = ({ t, a, b, kicker, name, y, size = 88 }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.35);
  return (
    <div style={{ position: "absolute", left: 70, right: 70, top: y, opacity: o, transform: `scaleX(${0.6 + 0.4 * k})` }}>
      <div style={{ position: "relative", background: PANEL, border: EDGE, borderRadius: 18, borderTop: `12px solid ${C.home}`, boxShadow: DROP, padding: "12px 30px 12px", textAlign: "center" }}>
        <div style={{ fontFamily: F_LABEL, fontWeight: 800, fontSize: 38, letterSpacing: 6, color: "#E8BE6E" }}>{kicker}</div>
        <div style={{ fontFamily: F_STAMP, fontSize: size, lineHeight: 1.05, color: C.chalk }}>{name}</div>
      </div>
    </div>
  );
};

/** Rubber stamp (payoff verdicts); optional chalk strike-through. */
const Stamp: React.FC<{ t: number; a: number; b: number; text: string; color: string; y: number; rot: number; strike?: number }> = ({ t, a, b, text, color, y, rot, strike = 0 }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  const k = clamp((t - a) / 0.22);
  return (
    <div style={{ position: "absolute", left: 0, right: 0, top: y, display: "flex", justifyContent: "center", opacity: o }}>
      <div style={{ position: "relative", fontFamily: F_STAMP, fontSize: 130, letterSpacing: 4, color, border: `12px solid ${color}`, borderRadius: 20, padding: "6px 40px 0", background: PANEL, transform: `rotate(${rot}deg) scale(${1.8 - 0.8 * k})`, textShadow: "0 0 18px rgba(7,11,16,0.7)" }}>
        {text}
        {strike > 0 && <div style={{ position: "absolute", left: -20, top: "46%", height: 18, width: `${strike * 112}%`, background: C.chalk, transform: "rotate(-6deg)", borderRadius: 9 }} />}
      </div>
    </div>
  );
};

const Cite: React.FC<{ t: number; a: number; b: number; text: string }> = ({ t, a, b, text }) => {
  const o = win(t, a, b);
  if (o <= 0) return null;
  return <div style={{ position: "absolute", left: 40, right: 40, top: 1440, fontFamily: F_CAPTION, fontWeight: 800, fontSize: 42, lineHeight: 1.2, color: "#FFFFFF", opacity: o, background: "#0E141D", border: "2px solid rgba(232,190,110,0.85)", borderRadius: 12, padding: "14px 24px", textAlign: "center" }}>{text}</div>;
};

const end = (k: keyof typeof CUTS) => CUTS[k][1] - 0.15;

export const Hud: React.FC<{ t: number }> = ({ t }) => (
  <>
    {/* HOOK */}
    <Big t={t} a={0.6} b={2.8} text={"VIDEO INI\nMENIPU DUNIA"} y={280} size={150} />
    <Chip t={t} a={2.9} b={T.mistar - 0.3} text="SEPATU PUTIH-EMAS" y={300} />
    <Big t={t} a={T.mistar - 0.2} b={end("hook")} text="1 MISTAR" kicker="BOLA BOLAK-BALIK KE" y={400} size={170} color={C.lane} />
    {/* INTRO */}
    <Plate t={t} a={T.nike} b={T.y2005 - 0.1} kicker="IKLAN SEPATU" name="NIKE" y={280} size={80} />
    <Big t={t} a={T.y2005} b={T.sejuta - 0.1} text="2005" y={290} size={200} />
    <Big t={t} a={T.sejuta} b={T.ronaldinho - 0.1} text={"1.000.000×"} kicker="DITONTON" label="YOUTUBE" y={290} size={170} />
    <Plate t={t} a={T.ronaldinho} b={end("tv")} kicker="SANG PEMAIN" name="RONALDINHO" y={290} />
    <Chip t={t} a={T.porto} b={end("map")} text="PORTO ALEGRE, BRASIL" y={290} tone="lane" />
    {/* KELUARGA */}
    <Big t={t} a={T.y1980} b={T.vila - 0.1} text="1980" kicker="LAHIR" y={280} size={210} />
    <Chip t={t} a={T.vila} b={T.ayah - 0.1} text="VILA NOVA" y={300} />
    <Plate t={t} a={T.ayah} b={T.gremio - 0.1} kicker={"AYAH · JOÃO"} name="PEKERJA GALANGAN KAPAL" y={280} size={72} />
    <Chip t={t} a={T.gremio} b={T.rumah - 0.1} text={"KAKAK DIKONTRAK GRÊMIO"} y={300} />
    <Chip t={t} a={T.rumah} b={end("house")} text="RUMAH BERKOLAM" y={300} tone="lane" />
    {/* DUSK */}
    <Big t={t} a={T.januari} b={T.delapan - 0.1} text={"JANUARI\n1989"} y={280} size={130} side="r" />
    <Big t={t} a={T.delapan} b={end("dusk")} text="8 TAHUN" kicker="UMUR RONALDINHO" y={280} size={180} color={C.paper} />
    {/* SENTUHAN */}
    <Chip t={t} a={T.setahun} b={T.dua - 0.1} text="SETAHUN SEBELUMNYA" y={300} />
    <Big t={t} a={T.dua} b={T.menangis - 0.1} text="2 SENTUHAN" kicker="CUMA BOLEH" y={280} size={170} color={C.lane} />
    <Chip t={t} a={T.menangis} b={T.paham - 0.1} text="DIA MENANGIS" y={300} tone="home" />
    <Chip t={t} a={T.paham} b={end("touch")} text="LALU PAHAM" y={300} tone="lane" />
    {/* PANTAI */}
    <Chip t={t} a={T.futsal} b={T.pantai - 0.1} text="FUTSAL" y={300} />
    <Chip t={t} a={T.pantai} b={T.sempit - 0.1} text="SEPAK BOLA PANTAI" y={300} />
    <Chip t={t} a={T.sempit} b={T.umur - 0.1} text="RUANG SEMPIT" y={300} tone="lane" />
    <Big t={t} a={T.tigabelas} b={T.skor - 0.1} text="UMUR 13" y={280} size={170} />
    <Big t={t} a={T.skor} b={end("beach")} text="23-0" kicker="SEMUA GOLNYA" y={280} size={210} color={C.led} />
    {/* HISTORY */}
    <Big t={t} a={T.elastico} b={T.bukan - 0.1} text="ELASTICO" y={280} size={180} color={C.lane} />
    <Chip t={t} a={T.bukan} b={T.sergio - 0.1} text="BUKAN PENEMUNYA" y={300} tone="home" />
    <Plate t={t} a={T.sergio} b={T.rivelino - 0.1} kicker="PENCIPTA" name={"SÉRGIO ECHIGO"} y={280} />
    <Big t={t} a={T.y1964} b={T.piala - 0.1} text="1964" kicker="RIVELINO" y={280} size={190} />
    <Big t={t} a={T.y1970} b={T.meniru - 0.1} text="1970" kicker="PIALA DUNIA" y={280} size={190} />
    <Chip t={t} a={T.meniru} b={end("history")} text="MENIRU DARI REKAMAN" y={300} />
    {/* TEKNIK */}
    <Chip t={t} a={T.dorong} b={T.memutar - 0.1} text={"1 · DORONG KELUAR"} y={300} />
    <Chip t={t} a={T.memutar} b={T.bek - 0.1} text={"2 · PUTAR & TARIK BALIK"} y={300} tone="home" />
    <Chip t={t} a={T.bek} b={end("elastico")} text="BEK TELANJUR BERGESER" y={300} tone="lane" />
    <Chip t={t} a={T.nigeria} b={T.gaucho - 0.1} text="NIGERIA" y={300} tone="home" />
    <Plate t={t} a={T.gaucho} b={end("africa")} kicker="JULUKAN" name={"THE GAÚCHO"} y={280} />
    {/* PAYOFF */}
    <Big t={t} a={T.p2005} b={T.poin960 - 0.1} text="2005" label="PEMAIN TERBAIK DUNIA FIFA" y={280} size={190} />
    <Chip t={t} a={T.poin960} b={T.real - 0.1} text={"960 POIN · FIFA 2005"} y={300} tone="lane" />
    <Chip t={t} a={T.real} b={T.bernabeu - 0.1} text="REAL MADRID BERTEPUK TANGAN" y={300} />
    <Chip t={t} a={T.bernabeu} b={end("stadium")} text={"BERNABÉU · 19 NOV 2005 · 0-3"} y={300} />
    <Stamp t={t} a={T.efek} b={T.triknya + 0.5} text="EFEK KOMPUTER?" color={C.home} y={300} rot={-6} strike={clamp((t - T.triknya) / 0.3)} />
    <Stamp t={t} a={T.triknya + 0.55} b={T.audira - 0.2} text="TRIKNYA ASLI" color={C.lane} y={300} rot={4} />
    <Big t={t} a={T.audira} b={T.audira + 3.5} text="AUDIRA" kicker="IKUTI" label="KISAH BOLA BERIKUTNYA" y={290} size={180} />
    <Cite t={t} a={80.3} b={88.1} text="Sumber: FIFA World Player 2005; La Liga, 19 Nov 2005" />
  </>
);
