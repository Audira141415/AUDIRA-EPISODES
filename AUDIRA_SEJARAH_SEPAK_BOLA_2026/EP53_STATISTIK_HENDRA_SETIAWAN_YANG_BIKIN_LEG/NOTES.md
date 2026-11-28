# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP53`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- FELTCRAFT + R3F: motion kamera kuat (juri motion 5), depth lapisan felt terbaca (4).
- Callout statistik (631–240, 4 gelar dunia, 19 tahun Piala Thomas) jadi hook cover TikTok/YT.
- Final lolos G18 sekali render: -13.9 LUFS, TP -1.9 dBFS; G18c gap VO-SFX 13.1 LU.

## Yang gagal (failed) + perbaikan (fix)
- Juri r1 3.17 → r2 3.50: lighting, material, composition, readability tertahan di 3. Lain kali: key light lebih bertekstur untuk felt, subtitle/label lebih besar, subjek tunggal per adegan.
- render-final diblok gerbang motion memory (tidak ada skor juri LOLOS). Fix: `--skip-memory-gate` dengan alasan G21 (terbaik 3.50 ≥ 3.5, acc di muka).

## Teknis
- Offset VO: 0 (VO 93.96 s + outro 2.9 s = film 96.917 s, 5814 frame @ 60 fps, 1080×1920).
- Parameter render: `node scripts/render-final.mjs --comp=Ep53Final --out=out/FINAL_EP53.mp4 --vo=public/audio/vo.wav --offset=0 --sfx=public/audio/sfx.wav --title="Statistik Hendra Setiawan" --slug=ep53-hendra-setiawan --skip-memory-gate="G21: ..."` (369.7 s). Signature Ed25519 VALID + C2PA, metadata kepemilikan AUDIRA.
- Skor final (self = juri r2): L3 M3 D4 C3 Mo5 R3 = 3.50.
- Tayang: Jumat 4 Des 2026, 19.00–20.40 WIB (6 platform). Review terjadwal 5/7/11 Des 19.30 WIB.

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## Acc pengguna (gerbang render final dibuka di muka, 2026-11-28)
> "buatkan 5 video short ... langsung jalnakan 5 task dan smua otomatis termausk rendernya,gunakan style yg blm digunakna all aprove"

Tahap 9 lanjut langsung ke render final tanpa menunggu. Style: FELTCRAFT (klaim di `_style/STYLE_CLAIMS_2026-11-28.md`).

## Draf (2026-11-29)
- Juri r1 3.17, r2 3.50 (L3 M3 D4 C3 Mo5 R3): diterima 3.50 setelah 2 putaran (G21 auto-accept).
- Kalender F6 dipercepat: hitung 2002→2021 di 61.7–62.5 s (scenes.tsx:635), sudah 2021 sebelum 62.5 s.
