# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP59`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- <...>

## Yang gagal (failed) + perbaikan (fix)
- <...>

## Teknis
- Offset VO: <...>
- Parameter render: <...>

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## Acc gerbang render final (diberikan di muka, 2026-11-29)
> "jalankan langsung 5 task sampai ke pembuatan video final berhasil ... setiap hand over langsung mulai jgn menunggu manual"

Render final boleh langsung jalan bila juri LOLOS atau near-pass.

## Override gerbang render final (sesi C, 2026-11-30)
- `--skip-memory-gate`: skor juri draf TIMEFORGE 3.83 LOLOS (L4 M4 D3 C3 Mo5 R4) sudah tercatat 2026-11-29 di TIMEFORGE.md, tapi tanpa label episode `sejarah-sepak-bola-EP59`, jadi gerbang tidak menemukannya.
- `--skip-channel`: pemicunya `src/scenes/news/PenggantiGibranWapres.tsx` (template berita lain, handle "@audira"), yang tidak dipakai RedmondFinal. RedmondFilm memakai `AudiraSignature code="SPORTFACTS"` tanpa handle, sehingga handle diambil dari channel @AudiraSportFacts.

## Final v2 (sesi C, 2026-11-30)
- Final v1 juri buta 3.33 (L4 M3 D3 C3 Mo4 R3; skor tercatat 3.17 setelah cap lighting): chip HUD bertumpuk saat crossfade, chip tanggal dobel dengan papan skor 3D, S8 76.9–80 terlalu gelap (qa-video BLACK@76.90/78.83).
- Perbaikan v2: `parts.tsx` Torch dapat key + rim light; `Hud.tsx` CHIPS jadi satu chip sekaligus (slot 0), jeda ≥ 0,3 dtk setelah fade 0,25 dtk, chip "3 AGUSTUS 1992" dihapus (papan skor 3D sudah menampilkannya).
- Render v2: 5928 frame 60 fps, −13.6 LUFS, TP −1.6 dBFS, G18c gap 17.6 LU. Sign VALID. qa-video hardOnly PASS (0 temuan).
- look.json: lighting cap 3 karena 1 frame (18.53 dtk, range 40) = frame transisi gelap antar adegan S2→S3, bukan adegan gelap. Diterima.
