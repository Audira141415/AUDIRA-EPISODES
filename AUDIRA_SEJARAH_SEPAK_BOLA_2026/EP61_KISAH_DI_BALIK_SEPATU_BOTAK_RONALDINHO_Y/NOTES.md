# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP61`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- TOYDIORAMA 7 lingkungan diorama untuk kisah biografi pemain: juri buta 3.67 (L4 M3 D4 C3 Mo4 R4), near-pass DITERIMA, final tanpa poles.
- Remix manual G18c: VO loudnorm -16, SFX -10 dB + sidechain keyed VO. Gap VO ke SFX 20.7 LU (VO -16, SFX setelah duck -36.7).

## Yang gagal (failed) + perbaikan (fix)
- Render-final pertama berhenti di gerbang determinisme: Math.random tanpa seed di `src/scenes/ep27/Cover.tsx` dan `ep34/Cover.tsx` (bukan EP61). Fix: `--skip-det="Math.random ep27/34 Cover, bukan EP61"`.
- Aspek lemah untuk episode berikutnya: material 3 dan komposisi 3.

## Teknis
- Offset VO: VO 94.85 s, komposisi Ep61Final 98.85 s (5931 frame @60), outro 4 s.
- Parameter render: `node scripts/render-final.mjs --comp=Ep61Final --vo=public/audio/ep61/vo.wav --sfx=public/audio/ep61/sfx.wav --title="Kisah di Balik Sepatu Ronaldinho" --slug=sepakbola-EP61 --ep=EP61 --gl=angle --encoder=nvenc --parallel-safe --skip-det=...` (342 s render).
- Remix: amix normalize=0 + apad + -shortest, lalu `deliver.mjs -14 -2`: -14.3 LUFS, true peak -1.5 dBFS. Metadata diremux dari mix studio, `npm run sign -- ... --c2pa`: Ed25519 VALID + C2PA.
- QA: `audira_qa_video` hardOnly PASS (5 cut, 0 temuan).

## Review terjadwal
- Upload Rabu 16 Des 2026 19.00 WIB. Task: `review-ep61-sepatu-ronaldinho-24h` (17 Des 19.00), `-72h` (19 Des 19.00), `-7d` (23 Des 19.00).

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## Acc gerbang render final (diberikan di muka)
- 2026-11-29, dari pengguna lewat sesi induk: "jalankan langsung 5 task sampai ke pembuatan video final berhasil ... setiap hand over langsung mulai jgn menunggu manual". Render final langsung jalan bila juri LOLOS atau near-pass (>= 3.5, tanpa aspek < 2.5).

## Catatan fakta untuk caption (sesi C)
- Frasa judul "sepatu botak" tidak didukung sumber. Naskah memakai sepatu iklan Nike 2005 (CGI) sebagai hook. Caption jangan mengklaim sepatu botak atau Ronaldinho penemu elastico (penciptanya Sergio Echigo).

## Sesi B · draf juri (2026-11-30)
- TACTICBOARD: 2.92 -> 3.17, gagal (G21, ganti style).
- TOYDIORAMA: r1 3.50 -> r2 3.67 (weighted 3.62). **diterima 3.67 setelah 2 putaran** (near-pass DITERIMA, bukan gagal; tanpa aspek < 2.5). Aspek lemah: material, composition. Tidak dipoles lagi, langsung render final di Sesi C.
- VO 94.85 s, SFX 62 cue. Mix bawaan studio gagal G18c: pakai remix manual (lihat handover STATUS.json).
