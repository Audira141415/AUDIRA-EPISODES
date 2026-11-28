# NOTES — `Sejarah sepak bola dunia: juara Piala Dunia, pemain terbaik, klub paling sering juara, rekor, dan momen legendaris` (`EP56`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- BRONZEFORGE + figur perunggu generik (tanpa wajah asli/logo IOC) cocok untuk kisah atlet sejarah; G18c 16.5 LU, VO jelas di atas SFX.
- Metadata kepemilikan ditulis ulang via `remuxWithMeta` (lib/media.mjs) tanpa render ulang, lalu `npm run sign -- <mp4> --c2pa` (Ed25519 VALID, key 498c3302271aadce, C2PA tertanam).

## Yang gagal (failed) + perbaikan (fix)
- Gerbang determinisme: Math.random tanpa seed di World.tsx:236 (tekstur grain). Fix: LCG ber-seed `r2` (seed 9173).
- Gerbang channel: `handle=""` di EP56Film.tsx. Fix: hapus prop (pakai channel dari SERIES.json). Template `src/scenes/news/PenggantiGibranWapres.tsx` juga punya `handle="@audira"`, dihapus.
- Render final tanpa `--title/--slug` -> MP4 tanpa metadata, deliver RED. Fix: remux metadata + sign ulang. Lain kali pass `--title --slug --ep` di render:final.

## Teknis
- Offset VO: 0. VO 87.11 s, film 90.2 s (5412 frame, 1080x1920 @ 60 fps), render 851.6 s.
- Audio: input -16.2 LUFS -> master -13.7 LUFS, TP -1.9 dBFS (gain +2.60 dB), G18c gap 16.5 LU.
- File final: `FINAL_ATLET_TAK_DIAKUI.mp4`. Deliver GREEN; gate YELLOW hanya `src/templates/MultiSceneDirector.tsx` handle ekspresi (template, tidak dipakai EP56Final).
- Jadwal tayang: Selasa 8 Des 2026 19.00-20.40 WIB (SOCIAL_CAPTIONS.md). Review terjadwal: ep56-atlet-tak-diakui-review-24h (9 Des 19.00), -72h (11 Des 19.00), -7d (15 Des 19.00).

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## Acc pengguna di muka (2026-11-28)
Kutipan pengguna (via sesi induk): "buatkan 5 video short ... langsung jalnakan 5 task dan smua otomatis termausk rendernya,gunakan style yg blm digunakna all aprove". Gerbang render final tahap 9 dibuka di muka; render final jalan tanpa menunggu.

## Style
BRONZEFORGE (Remotion + R3F), dipilih AI 2026-11-28. Lihat style/STYLE_DECISION.md.
