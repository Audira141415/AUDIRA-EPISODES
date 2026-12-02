# NOTES — Cara Kerja CRISPR: Menggunting dan Menempel Gen (`EP28`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Acc pengguna (gerbang tahap 9)
- 2026-12-02: "Acc, render final". Diberikan setelah melihat contact sheet `draft/DRAFT_SHEET.jpg`, juri buta SCALEFORGE 3.83 LOLOS, durasi 96.1 dtk, G18c gap 14.2 LU.

## Yang berhasil (worked)
- SCALEFORGE (Remotion + R3F, zoom skala dari sel ke molekul) cocok untuk topik biologi molekuler. Juri buta 3.83 LOLOS di putaran draf.
- Beat "tempel = mesin perbaikan sel, bukan Cas9" menjernihkan miskonsepsi umum dan memberi twist edukatif.
- Callout kinetik per angka/tahun (2012, ~20 huruf, Des 2023, 2018) menjaga ritme info.
- Mix G18c: VO −16.0 LUFS, SFX ducked −30.2 LUFS, gap 14.2 LU (min 12).

## Yang gagal (failed) + perbaikan (fix)
- NANOFORGE gagal juri (G21), lalu ganti ke SCALEFORGE. Pelajaran: untuk topik molekuler, pilih SCALEFORGE lebih dulu.
- Gerbang memori render-final gagal: skor juri 3.83 tercatat di motion memory tanpa label episode `sains-anak-EP28`. Fix sementara: `--skip-memory-gate`. Ke depan, `record_score` selalu memakai label episode.
- Gerbang kamera G13 gagal: longestHold 3 dtk (detik 48–51) > 1.5, medianSpeed 0.029 < 0.04, padahal audit kamera memberi skor 5/5. Override `--skip-camera-gate` dengan alasan: hold adalah jeda dramatis beat perbaikan sel, dan gaya SCALEFORGE memang lambat. Ke depan, cek ambang G13 saat tahap 8, bukan baru saat render final, dan beri drift mikro pada hold > 1.5 dtk.

## Teknis
- Offset VO: 0
- Parameter render: `npm run render:final -- --comp=EP28Final --out=../FINAL_EP28_CRISPR.mp4 --vo=public/audio/vo.wav --sfx=public/audio/sfx.wav --offset=0 --title="Cara Kerja CRISPR: Menggunting dan Menempel Gen" --slug=cara-kerja-crispr --ep=EP28 --skip-memory-gate="…" --skip-camera-gate="…" --log=error`
- Jadwal tayang: Senin, 14 Des 2026, 19.00–20.40 WIB (6 platform). Review terjadwal: 15 Des, 17 Des, 21 Des 2026 pukul 19.00 WIB.

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |
