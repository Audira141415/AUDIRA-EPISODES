# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP63`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- HISTORYMAP + R3F: peta perkamen dengan rute/pin kinetik membuat lini waktu 1938 → 2025 terbaca jelas; juri memberi motion 5 (kamera dolly + push per adegan).
- Callout kinetik per angka (0–6, 1958, 30 Mei 2015, 2–0, 2–3, 0–1) cocok SOURCE_REGISTER; isu 1958 dan 2015 dinarasikan netral, tanpa wajah/logo FIFA/AFC/PSSI (rule 15).
- G18c 13.0 LU (VO −16 LUFS di atas SFX −29 LUFS): narasi jelas di atas efek.

## Yang gagal (failed) + perbaikan (fix)
- Juri putaran 1 hanya 3.17 (readability 2): subjudul abu kecil dan kartu 1958 bertumpuk di frame 8. Fix putaran 2: subjudul diperbesar/dikontraskan, kartu dipisah → 3.67 (near-pass diterima).
- Lighting/material perkamen masih datar dan figur stadion terlihat plastik (L3 M3). Untuk episode HISTORYMAP berikut: tambah rim light + tekstur roughness perkamen sejak awal.

## Teknis
- Offset VO: VO Cartesia 97.77 s mulai frame 0; film 101.75 s (6105 frame @60) termasuk outro 3.8 s.
- Parameter render: `render-final.mjs --comp=Sf63Final --parallel-safe --gl=angle --encoder=nvenc`, 452.9 s. Audio in −16.1 LUFS / TP −4.1 → out −13.7 LUFS / TP −1.8 dBFS (gain 2.50 dB). Metadata kepemilikan + Ed25519 VALID + C2PA tertanam.
- Final: `FINAL_EP63_Timnas_Piala_Dunia.mp4` (231 MB). Tayang Jumat 11 Des 2026 19.00–20.40 WIB.

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## 2026-12-02 Draf juri
- Juri buta putaran 1: 3.17 (L3 M3 D3 C3 R2). Putaran 2: 3.67 (L3 M3 D4 C4 R3, motion 5) — diterima 3.67 setelah 2 putaran (near-pass, bukan gagal).
- Aspek lemah tercatat (lesson fix): lighting/material parchment datar, figur stadion plastik, subjudul abu kecil, kartu 1958 bertumpuk di frame 8.
