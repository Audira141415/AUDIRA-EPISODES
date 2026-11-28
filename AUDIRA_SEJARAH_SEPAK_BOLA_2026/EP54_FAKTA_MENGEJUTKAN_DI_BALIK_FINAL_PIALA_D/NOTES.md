# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP54`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Acc render final (dibuka di muka, 2026-11-28)
Kutipan pengguna (diteruskan sesi induk): "buatkan 5 video short ... langsung jalnakan 5 task dan smua otomatis termausk rendernya,gunakan style yg blm digunakna all aprove"

## Yang berhasil (worked)
- RISOFORGE (2D risograph Remotion) cocok untuk kronologi final: figur siluet pink (Prancis) vs biru (Argentina), skor dan menit sebagai callout kinetik. Juri buta R2 LOLOS 4.0 (L4 M4 D3 C4 Mo5 R4).
- Outro AudiraSignature code=SPORTFACTS otomatis menampilkan @AudiraSportFacts + Created by Agus Dwi R.

## Yang gagal (failed) + perbaikan (fix)
- BROADCASTFORGE gagal juri (3.17 lalu 2.67), G21 ganti ke RISOFORGE.
- Render final pertama exit 1: channel gate menandai scene template `src/scenes/news/PenggantiGibranWapres.tsx` (handle @audira) yang tidak dipakai EP54. Fix: `--skip-channel` dengan alasan tercatat. Lain kali hapus scene template news dari scaffold sepak bola.
- Render tanpa `--title/--slug` sehingga metadata kepemilikan kosong. Fix: remux stream-copy (remuxWithMeta) + `npm run sign` (VALID). Lain kali selalu pass `--title --slug --ep`.
- Audit look final: lighting/material ≤3 (PERLU POLES); poles untuk episode RISOFORGE berikut.

## Teknis
- Offset VO: 0 (Voiceover offset={0} di Film2.tsx)
- Parameter render: `node scripts/render-final.mjs --comp=EP54Final --out=../FINAL_EP54.mp4 --vo=public/audio/vo.wav --sfx=public/audio/sfx.wav --skip-channel=…`, 1080×1920@60, 6540 frame, 109.0 dtk, 112.5 MB. Audio: −13.6 LUFS, TP −2.0 dBFS, G18c VO −16.0 vs SFX −34.0 (gap 18 LU). Metadata title/artist/copyright/comment + audira_signature VALID.

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |
