# EP15 Sesi B — rencana kode (ditulis s3, 2026-11-27)

## Sudah selesai (s3)
- `project/` = salinan EP11 project (scripts, sfx, src, public/brand|fonts|hdri). `node_modules` = junction ke `EP05_SISI_BULAN_YANG_SAMA/project/node_modules`.
- GLB props di `project/public/models/polyfork/`: `alchemy-flask-b1b4fb.glb`, `kitchen-sink-7ea438.glb`, `research-microscope-77ce04.glb` (pakai `<AssetModel id=... size=.. ground />` dari `src/core/assets/AssetModel.tsx`).
- VO Cartesia DIKUNCI: `project/public/audio/vo.wav` 83,08 dtk, speed 1.05, 213 kata, teks `docs/VO_TTS.txt` (WHO ditulis "We Ha O"). `npm run vo` selesai → `public/audio/vo.timing.json`. `public/audio/sfx.wav` BELUM ada (jalankan `npm run sfx` setelah `docs/SHOTLIST.md`).
- `src/episodes/dna` → `src/episodes/virus` (file: `VirusFilm.tsx` [isi masih DnaFilm], `parts.tsx`, `scenes.tsx`, `Hud.tsx` [isi masih EP11]). `timeline.ts` SUDAH ditulis untuk EP15 (SCENES di bawah, `VIRUS_SECONDS` 86.8, `OUTRO_SECONDS` 3.2, helper ramp/lerp3/pop tetap).
- Root.tsx BELUM diubah: hapus import/komposisi Dna, daftarkan `VirusPreview` / `VirusFinal` (pola sama, `Math.round(VIRUS_SECONDS*fps)`).

## Timeline (detik film, potong di jeda VO)
| id | rentang | VO |
|---|---|---|
| hook | 0–5.0 | Virus itu bukan makhluk hidup (0.12) / Tapi sabun (2.31) / Kok bisa? (3.93) |
| soap | 5.0–17.9 | Jawabannya 5.22, mati 7.11, Sabun merobek 7.93, selaput lemak 8.75, Isinya tumpah 10.51, menulari lagi 12.49, inaktif 14.61, Audira Sains 15.59, paradoksnya 17.00 |
| inert | 17.9–27.2 | Kenapa 18.22, makan 20.42, bernapas 21.13, energi 22.93, Di luar sel 24.32, debu 26.32 |
| hijack | 27.2–35.8 | menempel 28.08, menyuntikkan 29.15, dipaksa 31.30, ribuan 32.06, pecah 33.99, menyebar 34.95 |
| lab | 35.8–52.5 | Keanehannya 36.12, Tahun 1892 38.24–39.26, Ivanovsky 40.28, getah daun tembakau 41.25, saringan penahan bakteri 42.83–43.47, tetap menular 44.92, Tahun 1935 46.01–47.12, Stanley 47.51, kristal 48.76, garam 49.55, Kristal itu masih bisa menulari daun sehat 50.36–51.84 |
| giant | 52.5–63.2 | virus raksasa 53.44, amuba 54.54, Pithovirus 55.45, 1,5 56.36–56.77 mikrometer 56.90, sebesar bakteri 57.96, sebagian ilmuwan 59.72, hidup 61.30, hanya di dalam sel 62.18–62.68 |
| history | 63.2–75.8 | mengubah sejarah 64.32, Flu tahun 1918 65.42–66.47, menewaskan 66.86, 50 juta 67.62–67.97, vaksin 70.76, Tahun 1980 72.26–73.02, WHO 73.58, cacar hilang 74.32 |
| outro | 75.8–86.8 | Kecil 76.10, tidak hidup 76.80, tapi kuat 78.02, senjata paling sederhana 79.44, wastafelmu 81.72, sabun 82.68; VO end 83.08; outro card 83.6–86.8 |

## Komponen prosedural (tulis di `virus/parts.tsx`, reuse helper EP11: `bumpyGeo`, `cached`, `quatTo`, `drift`, `Medium`, `Rims`, `LabelPlate`; material `glass()` roughness 0.12 transmission 0.4 clearcoatRoughness 0.05 iridescence)
- `Virion` {pos,s,open 0..1,spill 0..1,seed,t,rot,glow}: kapsid ikosahedron (detail 1) r 0.62 emas/cyan; selaput lipid = 12 potongan sphereGeometry (4 phi × 3 theta) warna lipidAmber transmission 0.4 iridescence; ±40 duri (stick+knob, sebaran Fibonacci) ikut potongan terdekat; `open` → tiap potongan terbang keluar sepanjang normal + rotasi + fade; `spill` → untai RNA TubeGeometry emissive magenta tumbuh keluar.
- `Soap` molekul: kepala sphere cyan r 0.07 + ekor stick amber 0.3, ±60 buah di cangkang r 2.2 → r 1.05, ekor menghadap ke dalam.
- `Bubble`: sphere transmission 1, iridescence 1, roughness 0.02.
- `HostCell` r 2.4 translusen ungu/pink + nukleus; pecah = potongan cangkang seperti Virion; `MiniVirion` (sphere + 12 duri) untuk salinan (count naik, lalu menyebar ke kamera).
- `Bacterium` kapsul hijau-teal + flagela rantai sphere bergoyang sinus; `LiveCell` bumpy berdenyut (membranePulse).
- Lab: meja gelap (plane), `Leaf` plane melengkung + tekstur kanvas (bentuk daun + urat) + overlay belang kuning opacity `mottle`; `Filter` silinder keramik putih clearcoat + gelas di bawah; bakteri merah tertahan di atas, tetes cyan lolos; kristal jarum heksagonal (cylinder 6 sisi) transmission 0.9 di cawan dekat labu GLB; mikroskop GLB di kiri.
- Giant: penggaris = plane tekstur kanvas skala µm; flu (r 0.12) · Mimivirus (r 0.4 + serat) · Pithovirus (LatheGeometry lonjong ±1.5 unit + sumbat) · bakteri (2.0); amuba translusen besar di BG; sel hijau berisi virus di x≈5 untuk "HIDUP?".
- History: globe sphere r 2.2 laut gelap + daratan kanvas noise, titik merah emissive menyebar, cincin teal menyapu (vaksin) mematikan titik; LabelPlate "LAB VIRUS AUDIRA" (lebar ≤ 3.1) di dudukan.
- Outro: Virion besar + molekul sabun (callback), pull-back ke wastafel GLB (size ±4) dengan busa gelembung; 83.1–83.6 busa memenuhi frame.

## Kamera (setiap adegan bergerak)
hook push-in (0,0.3,9)→(0,0.2,6.4) + orbit kecil, gelembung mulai x −1.2 (terlihat frame 0) · soap dive 7→3.2 sampai 10, lalu pull-back 3.2→8 · inert truck x −1→1 + push di 24.3 (virus depan z 1.5, bakteri kiri-atas z −2, sel hidup kanan-bawah z −2.5; virus meredup jadi abu-abu seperti debu) · hijack crane dari atas (0,6,4)→(0,3.5,2.5) lalu pull-back (0,1,9) saat pecah · lab dolly x: −4.6 (mikroskop, 35.8) → −3.2 (38.2 daun sakit) → −1.8 (41.5 saringan) → −0.6 (44.5 daun A) → 1.4 (46.5 labu) → 2.4 (49 kristal) → 3.4 (51 daun B), kamera tinggi 2.6 jarak ±6 · giant truck x −2.4→1.4 (52.5–58.5), lalu ke sel hijau x 5 (58.5–60) + push-in · history orbit setengah lingkar + rise · outro pull-back besar.
Lebar terlihat di jarak d (fov 40, 9:16) ≈ 0.41·d → subjek hero ≥ 60% lebar.

## HUD (`Hud.tsx`, pola Card EP11; y 260–600, size 56–150)
hook: "TIDAK HIDUP…" at −0.3 (terlihat frame 0) · "TAPI BISA MATI?" 2.3 · soap: "TIDAK BENAR-BENAR MATI" 6.2 · "SELAPUT LEMAK" 8.75 · "ISI TUMPAH" 10.5 · "TIDAK MENULAR LAGI" 12.5 · "INAKTIF" 14.6 (cap teal, thud) · "AUDIRA SAINS · PARADOKS" 15.5 · inert: "TIDAK HIDUP?" 18.2 · baris ikon MAKAN ✕ 20.4 / BERNAPAS ✕ 21.1 / ENERGI ✕ 22.9 (SVG sederhana; lucide tidak ada di node_modules) · "DIAM SEPERTI DEBU" 24.3 · hijack: LANGKAH 1 MENEMPEL 28.08 / 2 MENYUNTIK 29.15 / 3 MENYALIN 31.3 / 4 PECAH 33.99 (bertumpuk) · count-up "RIBUAN" 0→1.000+ selesai 31.7 · lab: "1892 · IVANOVSKY" 38.2 · "SARINGAN PENAHAN BAKTERI" 42.8 · "TETAP MENULAR" 44.9 · "1935 · STANLEY" 46.0 · "KRISTAL · SEPERTI GARAM" 48.8 · "KRISTAL MASIH MENULAR" 50.4 · giant: "VIRUS RAKSASA" 53.4 · "PITHOVIRUS 1,5 µm" 55.5 · "≈ BAKTERI" 57.7 · "HIDUP?" 61.3 berkedip · "…HANYA DI DALAM SEL" 62.0 · history: "1918 · FLU" 65.4 · count-up "±50 JUTA" 66.3→67.3 · "VAKSIN" 70.7 · "1980 · CACAR HILANG" 72.3/74.3 · outro: "KECIL" 76.1 · "TIDAK HIDUP" 76.8 · "TAPI KUAT" 78.0 · "SABUN" 82.6 besar.
Karaoke NUMS: "delapan belas sembilan puluh dua"→1892, "sembilan belas tiga puluh lima"→1935, "satu koma lima"→1,5, "sembilan belas delapan belas"→1918, "lima puluh juta"→50 juta, "sembilan belas delapan puluh"→1980, "we ha o"→WHO. Karaoke berhenti di VO_END+0.4.
VirusFilm: `AudiraSignature seed="sains-EP15-virus-paradoks"` (handle dari channel.json @AudiraSains), `AudiraOutro code="SAINS"`, Finish CINEMA_TEAL_ORANGE exposure 1 env 0.55 ao.

## Sisa langkah
1. Tulis parts/scenes/Hud/VirusFilm, Root.tsx, `npm run typecheck`, `npm run check-env`, `npm run smoke`.
2. `docs/SHOTLIST.md` (format EP11) → `npm run sfx` (G18 −26 LUFS).
3. `npm run cover -- VirusFinal --episode=.. --at=1.5s` → `style/cover-topic.png` + `cover_1080x1350.png`.
4. `npm run draft -- VirusPreview --frames=<detik awal+tengah tiap adegan> --clip=63-81` (render paralel episode lain: tambahkan opsi parallel-safe bila ada).
5. `draft/THEME_CHECK.md` (G22), G18c, `node scripts/channel.mjs --check`, skor self + juri buta (`qa/jury.md`), maks 2 putaran.
6. Handover newSession → Sesi C.
