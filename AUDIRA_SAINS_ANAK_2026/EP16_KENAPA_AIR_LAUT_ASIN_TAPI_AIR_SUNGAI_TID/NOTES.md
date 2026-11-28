# NOTES — `Sains "kenapa" untuk umum & pelajar: fisika, biologi, kimia, bumi, astronomi` (`EP16`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- <...>

## Yang gagal (failed) + perbaikan (fix)
- <...>

## Teknis
- Offset VO: 0 (VO 81.69 s, film 85 s, outro 82-85 s)
- Parameter render: npm run render:final -- --comp=LautFinal (1080x1920@60) --vo=public/audio/vo.wav --offset=0 --sfx=public/audio/sfx.wav --skip-memory-gate (G21)

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## 2026-11-28 Sesi B (s5)
- Tahap 7 selesai (scenes.tsx, LautFilm.tsx, Root: LautPreview/LautFinal). Hero shot Blender: "vent" 51.78–55.70 s (4.6%), blender/shots.json; baru preview still, sekuens PNG menunggu acc tahap 9.
- Draf: juri blind putaran 1 = 3.33, putaran 2 = 3.50. Diterima 3.50 setelah 2 putaran (G21: >= 3.5 langsung final).
- G18c PASS: VO -16.3 LUFS, SFX -34.7 LUFS (selisih 18.4 LU).

## 2026-11-28 Sesi C (s6)
- Gerbang tahap 9: acc pengguna 2026-11-28 "Acc, render final".
- Blender vent: 118/118 PNG (G26 ok), eevee 32 sampel.
- Render final: gate memori menolak (tidak ada skor juri lolos >= 3.8). Override `--skip-memory-gate` dengan alasan G21: 2 putaran, terbaik 3.50 >= 3.5 langsung final, plus acc pengguna.
- Caption 6 platform lolos validator. Tayang Jumat 4 Des 2026 mulai 19:00 WIB.
- Pelajaran: (1) episode yang diterima lewat G21 (3.50) selalu kena gate memori render:final; siapkan override sejak awal sesi C supaya tidak membuang satu putaran. (2) Cacat yang sengaja tidak dipoles (85% muncul 3x, karakter Kopi terpotong kiri/subtitle, depth datar frame 3 dan 5, kamera terlalu cepat 61-63 s) jadi daftar cek untuk episode FELTCRAFT berikutnya. (3) Render 1080x1920@60 ±6.7 fps di mesin ini, 85 s ≈ 13 menit; jalankan di background dan kerjakan caption sambil menunggu.
