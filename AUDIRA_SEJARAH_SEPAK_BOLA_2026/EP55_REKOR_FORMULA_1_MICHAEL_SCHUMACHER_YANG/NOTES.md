# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP55`)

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

## Gerbang render final (acc di muka)
- approved: true. Kata pengguna 2026-11-28 (diteruskan sesi induk): "buatkan 5 video short ... langsung jalnakan 5 task dan smua otomatis termausk rendernya,gunakan style yg blm digunakna all aprove".
- Style: Y2KCHROME (Remotion + R3F), dipilih AI 2026-11-28.

- 2026-11-29 Sesi B: draf diterima 3.50 setelah 2 putaran (juri buta putaran 1 L3 M3 D3 C3 Mo5 R4). Lanjut final tanpa poles (G21).

## Sesi C · Final (2026-11-29)
- Render `Sf55Final` 1080×1920 @60, 6449 frame, 341.5 dtk (nvenc, angle). Durasi 107.48 dtk.
- Mix bawaan render-final: −13.8 LUFS, TP −0.9 dBFS (gagal TP < −1). Audio diganti mix manual gaya EP52: VO loudnorm −16/TP −1.5, SFX −10 dB + sidechaincompress (threshold 0.015, ratio 8, attack 5, release 350, kunci = VO), amix normalize=0, lalu `deliver.mjs -14 -2`. Video di-copy, metadata dipertahankan, ditandatangani ulang (`npm run sign`, VALID, key 498c3302271aadce).
- QA akhir: −14.4 LUFS, TP −1.7 dBFS. G18c: VO −16.3 LUFS vs SFX ter-duck −37.0 LUFS = 20.7 LU (≥ 12, lolos). Metadata title/artist/copyright/comment ada. Outro AUDIRA Sport Facts + "Created by Agus Dwi R." terlihat di 1.5 dtk terakhir.
- Tahap 10: SOCIAL_CAPTIONS.md lolos validator, SUBTITLES.srt (23 cue). Jadwal upload Senin 7 Des 2026 19.00–20.40 WIB. Review terjadwal: ep55-schumacher-review-24h (8 Des 19.00), -72h (10 Des 19.00), -7d (14 Des 19.00).
