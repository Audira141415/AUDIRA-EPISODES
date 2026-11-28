# SHOTPLAN_B — EP16 Laut Asin (Sesi B s3 → s4)

Style: FELTCRAFT

VO terkunci: `project/public/audio/vo.wav` 81,69 dtk, 198 kata, `vo-words.json` + `vo.timing.json`. Film = 85 dtk (VO + outro 3 dtk di 82–85). Clock film = clock VO (offset 0).

## Status proyek (sudah jadi di s3)
- `project/` disalin dari EP11 starter (kit `src/kits/feltcraft` identik dengan EP02), `node_modules` = junction ke EP05. check-env Ready, smoke OK.
- `src/Root.tsx`: komposisi Dna sudah dihapus. Tambahkan `LautPreview` (540×960@30) + `LautFinal` (1080×1920@60).
- Kode adegan BELUM ditulis. Folder target: `src/episodes/laut/` (timeline.ts, parts.tsx, scenes.tsx, LautFilm.tsx).
- Referensi arsitektur (dibaca s3, tidak perlu dibuka ulang kecuali butuh detail): EP59 `FAKTADUNIA/AUDIRA_SEJARAH_NEGARA_2026/EP59_FINLANDIA_3_JUTA_SAUNA/project/src/episode/` — pola `SHOTS` (Catmull-Rom keys per shot), `CARDS` (HudCard count-up, stop-motion 12 fps), `LOOK` per adegan (bg/hemi/key/rim/fog), `SCENES` map, `Subtitle` plate krem y 1290 size 56, `Voiceover src="audio/vo.wav" offset={0}`, `AudiraOutro seconds={3}`, `AudiraSignature seed outroSeconds`. Kit FELTCRAFT: `feltMaterial(color, repeat)`, `Fuzzy` + `SPHERE/CONE/CYL`, `yarnMaterial`, `beadMaterial`, `WoolFox3D f={...}` (Kopi; pose dari `computeFoxPose(f)`: f=120 berdiri, f=660 lengan terangkat), palette `FELTCRAFT_PALETTE`. Finish: `DOCUMENTARY_WARM`, exposure 0.82, envIntensity 0.25, ao, hdri "warmStudio". Tidak ada `core/icons` di starter ini; cek `node_modules/lucide-react` sebelum memakai ikon.
- Display subtitle: "Audira" → "AUDIRA".

## Potongan adegan (detik VO)
| Scene | Waktu | Set | Kata jangkar |
|---|---|---|---|
| A hook | 0–5,20 | panorama diorama, Kopi + gelas air laut di pantai | judul "KENAPA LAUT ASIN?" terbaca frame 0 (card from −0,3) |
| B batu hujan | 5,20–18,50 | batu abu Fuzzy, awan pompom hujan, tetes kaca, retak benang karat, manik lepas ke genangan | hujan 8,62 · asam 9,35 · mengikis 12,04 · ion 14,86 · larut 16,90 |
| C sungai | 18,50–29,44 | sungai benang lurus sepanjang x, tepi felt hijau, 8 manik hanyut, gelas 3 manik di tepi | sungai 18,50 · bergaram 21,59 · seribu 25,09 · lidah 27,31 |
| D penguapan | 29,44–42,99 | laut felt teal bergelombang, matahari kancing, uap kapas naik, manik tertinggal, awan tumbuh, hujan di gunung jauh | ujung jalan 33,67 · matahari 34,77 · tertinggal 37,74 · hujan 39,30 · garam baru 41,70 |
| E siklus | 42,99–51,78 | panorama + cincin panah jahitan berputar, tumpukan manik di laut naik, counter putaran | putaran 42,99 · garam masuk 47,08 · menumpuk 50,47 |
| F dasar laut | 51,78–59,57 | penampang: backdrop felt #4A5296, lapisan dasar, retakan magma oranye emissive, cerobong semburan abu + manik | dasar laut 53,05 · retakan 55,19 · magma 56,55 · cerobong 58,31 |
| G meja data | 59,57–67,68 | timbangan spool: toples 1 kg ↔ gundukan 35 g; pai jahitan 85%; pengocok garam dapur | tiga puluh lima 61,86 · delapan puluh lima 63,27 · garam dapur 66,66 |
| H payoff | 67,68–75,77 | panorama golden hour, manik bercahaya berbaris di sungai (kurir), papan "AUDIRA SAINS" di pantai | kurir 72,48 (IMPACT) · gudangnya 75,00 |
| I outro | 75,77–82,0 | Kopi melambai di tepi sungai dekat laut (framing mirip hook → loop) | Audira 76,69 · mengantar garam 81,39 |
| outro card | 82,0–85,0 | `AudiraOutro` | — |

## Kartu HUD (y 250, krem felt, tinta #4A2E1E, aksen #C9563A; count-up mendarat sebelum kata)
- −0,3–5,1 "KENAPA LAUT ASIN?" sub "tapi sungai tidak"
- 8,4–10,4 "HUJAN SEDIKIT ASAM" · 11,8–14,1 "BATU TERKIKIS" · 14,3–18,4 "ION" sub "butir garam super kecil"
- 18,6–20,4 "SUNGAI MENGANGKUT ION" · 20,5–24,3 "AIR SUNGAI JUGA BERGARAM" · 24,4–27,2 count "< 1.000" sub "bagian per sejuta" · 27,3–29,3 "LIDAH TAK BISA MERASA"
- 32,4–34,6 "LAUT = UJUNG JALAN" · 34,8–37,0 "AIR MENGUAP" · 37,1–39,2 "GARAM TERTINGGAL" · 39,3–42,9 "HUJAN LAGI, GARAM BARU"
- 43,0–47,0 counter "PUTARAN ×1…×N" · 47,0–51,7 "GARAM MASUK, AIR PERGI"
- 51,9–54,0 "SUMBER DARI DASAR LAUT" · 55,8–57,4 "DIPANASKAN MAGMA" · 57,5–59,5 "CEROBONG PANAS"
- 61,3–63,1 count 35 "g" title "GARAM / 1 KG AIR LAUT" sub "± 3,5%" · 63,0–65,7 count 85 "%" title "NATRIUM + KLORIDA" · 65,8–67,6 "= GARAM DAPUR"
- 72,0–74,2 "SUNGAI = KURIR" · 74,2–75,7 "LAUT = GUDANG"

## Tata letak dunia panorama (A, E, H, I)
Gunung abu Fuzzy di belakang (0,0,−6) + topi salju; bukit hijau samping; sungai benang (5 tube paralel biru #5DA9D6, plyMaterial buatan sendiri) berkelok dari kaki gunung ke kanan depan; laut felt teal #2F8F9B bergelombang di kanan (≈ x 1,5…6, z −3…2); Kopi di pantai depan kiri (−0,4, 0, 1,2) dengan gelas kaca berisi manik. Hitung lebar 9:16: lebar terlihat ≈ 0,387 × jarak kamera (fov 38).

## Sisa langkah Sesi B
1. Tulis `src/episodes/laut/*` + daftarkan di Root → `npx tsc --noEmit`.
2. Still per beat (`npm run stills -- out/qa <detik...> LautPreview`), poles.
3. Cover topik: `style/cover-topic.png` 1080×1920 dari detik ±1,2 (`npm run cover` atau stills di LautFinal) + `style/cover.json`.
4. `SHOTLIST.md` + `npm run sfx` (TARGET_LUFS −28 bila G18c tipis).
5. `draft/THEME_CHECK.md`, `node scripts/channel.mjs --check`, cek G18c, `npm run draft -- LautPreview` (contact sheet + audit:visual + audit:camera, render `--parallel-safe`), juri buta `record_score` (maks 2 putaran).
6. Handover `newSession: true` → Sesi C (judul `EP16 Laut Asin · C1 (sN)`).
