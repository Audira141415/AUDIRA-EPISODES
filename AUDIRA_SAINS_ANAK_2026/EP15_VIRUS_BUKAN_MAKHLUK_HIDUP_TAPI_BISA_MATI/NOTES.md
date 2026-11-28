# NOTES — Virus Bukan Makhluk Hidup, Tapi Bisa Mati? (`EP15`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- Style NANOFORGE (Remotion + R3F), 8 adegan. Sequence "tenggelam" render Blender menambah kedalaman (juri depth 4, lighting 4, motion 4).
- Mix audio sesuai G18c: VO −16,7 LUFS, SFX −31,8 LUFS, jarak 15,1 LU. VO jelas di atas SFX.
- Audit visual final: tidak ada aspek yang dibatasi di bawah 4 (`FINAL_EP15_PARADOKS_VIRUS.look.json`).

## Yang gagal (failed) + perbaikan (fix)
- Juri r1 3.17, r2 3.50. Material, composition, readability masing-masing 3. Kartu HUD terlalu padat. Episode sains berikut: kurangi teks per kartu, satu objek pahlawan per adegan.
- Render final `--jobs=3` gagal dua kali (part 22, lalu part 55): `net::ERR_SOCKET_NOT_CONNECTED` saat memuat `fonts/manrope-latin-400-normal.woff2`. Beberapa proses Node sempat memakai port 47301 bersamaan, jadi server yang ditutup satu proses memutus font proses lain. Fix: jalankan ulang dengan `--jobs=1 --concurrency=3`. Part yang selesai dipakai ulang.

## Teknis
- Offset VO: 0 (VO Cartesia 83,08 dtk, film 86,8 dtk termasuk outro 3,2 dtk).
- Parameter render: `node scripts/render-final.mjs --comp=VirusFinal --out=../FINAL_EP15_PARADOKS_VIRUS.mp4 --vo=public/audio/vo.wav --offset=0 --sfx=public/audio/sfx.wav --jobs=1 --parts=6 --concurrency=3 --gl=vulkan --encoder=nvenc --skip-memory-gate="G21 ..."` (dua percobaan pertama memakai `--jobs=3 --concurrency=2`).
- QA final: 1080×1920 @60, 5208 frame, 86,80 dtk, −13,7 LUFS, true peak −1,8 dBFS (gain +3,20 dB). Metadata kepemilikan tertulis. Signature Ed25519 VALID, C2PA tertanam. 180,8 MB.
- Gerbang memori dilewati dengan `--skip-memory-gate` (G21: juri r2 3.50 diterima setelah 2 putaran, acc pengguna 2026-11-28).

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## 2026-11-28 · Sesi B selesai
- Draf juri r1 3.17, r2 3.50 (lighting 4, material 3, depth 4, composition 3, motion 4, readability 3). Diterima 3.50 setelah 2 putaran (aturan G21: terbaik >= 3.5 langsung final).
- Sheet: draft/DRAFT_SHEET.jpg. Klip cek: draft/CHECK_63-81s.mp4.

## 2026-11-28 · Sesi C selesai
- Final `FINAL_EP15_PARADOKS_VIRUS.mp4` (86,8 dtk, −13,7 LUFS). Caption 6 platform lolos validator, jadwal Senin 30 Nov 2026 19:00–20:40 WIB.
- Review terjadwal: +24 jam (1 Des 19:00), +72 jam (3 Des 19:00), +7 hari (7 Des 19:00).
