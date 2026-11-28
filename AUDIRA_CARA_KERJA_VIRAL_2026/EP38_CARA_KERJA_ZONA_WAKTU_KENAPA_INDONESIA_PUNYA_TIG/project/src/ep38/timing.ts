// EP38 Zona Waktu — timing locked to the Cartesia VO (public/audio/vo.wav, 87.91 s, 202 words).
// Film second = VO second (offset 0). Outro card fills 88.2–91.1.

export const FILM_SECONDS = 91.1;
export const OUTRO_SECONDS = 2.9;
export const XFADE = 0.45;

export type SceneId = "S1" | "S2" | "S3" | "S4" | "S5" | "S6" | "S7";
// S1 hook Sabang/Merauke · S2 rotasi 15° · S3 sejarah kereta → Greenwich · S4 tiga zona RI
// S5 batas berbelok (China/India/Nepal) · S6 wacana 2012 · S7 payoff + outro
export const SCENES: { id: SceneId; start: number; end: number }[] = [
  { id: "S1", start: 0, end: 8.2 },        // "Sabang ... cara kerjanya." (0.05–7.6)
  { id: "S2", start: 8.2, end: 17.8 },     // "Bumi berputar ... tiga zona." (8.36–17.4)
  { id: "S3", start: 17.8, end: 34.7 },    // "Dulu ... titik nol." (17.99–34.6)
  { id: "S4", start: 34.7, end: 55.7 },    // "Indonesia membaginya ... 1988." (34.86–55.3)
  { id: "S5", start: 55.7, end: 71.5 },    // "Di atas kertas ... Nepal +5:45." (55.84–71.1)
  { id: "S6", start: 71.5, end: 80.9 },    // "Tahun 2012 ... tetap tiga." (71.70–80.6)
  { id: "S7", start: 80.9, end: FILM_SECONDS }, // "Jadi zona waktu ... berikutnya." + outro
];

export type CalloutKind = "card" | "big" | "stamp" | "chip";
export type Callout = { t: number; until: number; text: string; kind: CalloutKind; x?: number; y: number; rot?: number };

// Every callout starts on the VO word it names (see vo-words.json).
export const CALLOUTS: Callout[] = [
  { t: 0.4, until: 2.9, text: "07.00 → 09.00", kind: "card", y: 300 },          // "jam tujuh ... sembilan"
  { t: 3.1, until: 5.9, text: "+2 JAM", kind: "big", y: 330 },                  // "Dua jam beda"
  { t: 6.2, until: 8.0, text: "AUDIRA", kind: "chip", y: 300 },                 // "Audira bedah"
  { t: 9.2, until: 13.6, text: "360° ÷ 24 = 15°", kind: "card", y: 300 },       // "tiga ratus enam puluh derajat"
  { t: 13.8, until: 17.6, text: "15° = 1 JAM", kind: "big", y: 330 },           // "bergeser satu jam"
  { t: 21.0, until: 23.1, text: "JADWAL KERETA KACAU", kind: "stamp", y: 380, rot: -6 }, // "jadwal kereta api"
  { t: 23.3, until: 28.8, text: "1879 · FLEMING · 24 ZONA", kind: "card", y: 300 },     // "Tahun 1879, Sandford Fleming"
  { t: 29.0, until: 32.4, text: "1884 · 26 NEGARA", kind: "card", y: 300 },     // "Lima tahun kemudian ... 26 negara"
  { t: 32.6, until: 34.7, text: "GREENWICH = 0°", kind: "card", y: 300 },       // "Greenwich sebagai titik nol"
  { t: 37.0, until: 42.8, text: "WIB +7", kind: "big", y: 330 },                // "WIB, plus tujuh"
  { t: 42.9, until: 47.1, text: "WITA +8", kind: "big", y: 330 },               // "WITA, plus delapan"
  { t: 47.2, until: 51.2, text: "WIT +9", kind: "big", y: 330 },                // "WIT, plus sembilan"
  { t: 52.6, until: 55.6, text: "SEJAK 1988", kind: "stamp", y: 380, rot: -5 }, // "sejak tahun 1988"
  { t: 56.0, until: 59.5, text: "LURUS TIAP 15°", kind: "card", y: 300 },       // "batas zona lurus"
  { t: 61.1, until: 63.1, text: "BERBELOK", kind: "chip", y: 300 },             // "berbelok mengikuti wilayah"
  { t: 63.3, until: 67.4, text: "1 ZONA ≈ 5 STRIP", kind: "card", y: 300 },     // "China ... selebar lima zona"
  { t: 67.5, until: 69.4, text: "INDIA +5:30", kind: "chip", y: 300 },          // "India ... plus lima tiga puluh"
  { t: 69.5, until: 71.4, text: "NEPAL +5:45", kind: "chip", y: 300 },          // "Nepal plus lima empat puluh lima"
  { t: 71.7, until: 77.5, text: "2012 · WACANA +8", kind: "card", y: 300 },     // "Tahun 2012 ... plus delapan"
  { t: 78.1, until: 79.9, text: "DITUNDA", kind: "stamp", y: 380, rot: -7 },    // "ditunda"
  { t: 79.95, until: 82.2, text: "TETAP 3", kind: "big", y: 330 },              // "tetap tiga"
  { t: 82.3, until: 84.1, text: "PUTARAN BUMI", kind: "card", y: 300 },         // "putaran Bumi"
  { t: 84.15, until: 87.9, text: "× KEBUTUHAN MANUSIA", kind: "card", y: 300 }, // "kebutuhan manusia"
];
