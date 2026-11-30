# NOTES — `Sejarah peradaban Islam yang jarang diketahui` (`EP58`)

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

## Draf juri (Sesi B, 2026-11-30)
- Putaran 1: 3.33 (L3 M3 D4 C3 Mo5 R2), PERLU POLES; G22 F2/F6 tidak cocok VO.
- Putaran 2: 3.67 (L3 M3 D4 C3 Mo5 R4). Diterima 3.67 setelah 2 putaran (near-pass, DITERIMA, bukan gagal). Lesson fix lighting/material/composition dicatat.
- style/cover.json tertimpa metadata render oleh skrip cover; isi Sesi A (judul SUMUR USMAN y=330, backing #13306F 88%, minPx 96) masih di STORYBOARD/STYLE_DECISION.
- Acc final 2026-11-30 (Sesi C): "Acc, render". G18c: VO -16.0 LUFS, SFX ducked -31.0 LUFS, gap 15.0 LU.

## Final & Delivery (Sesi C, 2026-11-30)
- `FINAL_EP58_SUMUR_USMAN.mp4`: 99.504 dtk, 1080×1920 @60, h264 + aac, 104 MB. Audio -13.6 LUFS, TP -1.9 dBFS, LRA 4.5. Ed25519 + C2PA VALID, metadata kepemilikan tertulis.
- Gate render dilewati dengan alasan tercatat: `--skip-memory-gate` (near-pass juri buta 3.67, DITERIMA per G21) dan `--skip-channel` (`PenggantiGibranWapres.tsx` sisa template, tidak dipakai Ep58Final).
- Look audit final: PERLU POLES, material ≤ 3 (detail 9.6 vs cover 20.2). Sama dengan draf yang diterima. Dikirim apa adanya per acc pengguna.
- Log berisi 404 GLB `polyfork/prop/…`: ini probe subfolder di AssetModel; fallback ke folder datar `public/models/polyfork/` berhasil, model tampil.
- Caption 6 platform lolos validator. Jadwal Kamis 17 Des 2026 19.00–20.40 WIB.
- Review terjadwal: ep58-review-24h (18 Des), ep58-review-72h (20 Des), ep58-review-7d (24 Des), 19.00 WIB.
- Pelajaran: MOSAICFORGE untuk kisah sahabat lolos near-pass, tapi material tertahan 3. Episode berikutnya tambah tekstur/grain pada batu dan tanah liat sejak tahap 7.
