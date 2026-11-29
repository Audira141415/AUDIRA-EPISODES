# NOTES — `Sains "kenapa" untuk umum & pelajar: fisika, biologi, kimia, bumi, astronomi` (`EP17`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Acc di muka pengguna (gerbang tahap 9)
- 2026-11-29, dari sesi induk: "patuhi aturan mcp jgn melangkahi dan approve sampai vidoe jadi". Gerbang acc render final dianggap terbuka; juri buta, look.json PASS, dan audio G18 tetap wajib.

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

## Sesi C · Final (2026-11-29)
- Gerbang acc: dibuka memakai acc di muka pengguna (lihat atas). Juri 3.83 LOLOS, look.json OK.
- G18c nyata: VO -15.9 LUFS, SFX ducked -30.7 LUFS, gap 14.8 LU (min 12).
- Final `FINAL_MISTERI_TIDUR.mp4`: 5910 frame 1080x1920 @ 60 fps, 98.5 dtk, -13.6 LUFS, TP -2.1 dBFS, look audit OK.
- render:final dijalankan tanpa --title/--slug, jadi metadata ditulis via remuxWithMeta, lalu `npm run sign -- ../FINAL_MISTERI_TIDUR.mp4 --c2pa` (Ed25519 + C2PA VALID). Deliver GREEN.
- YELLOW deliver: handle di MultiSceneDirector.tsx berupa ekspresi. Film ini memakai `handle="@AudiraSains"` langsung di TidurFilm.tsx, jadi aman.
- Caption 6 platform lolos validator. Tayang Sabtu 5 Des 2026, TikTok 19:00 sampai Threads 20:40 WIB.
- Review terjadwal: audira-sains-ep17-review-24h/72h/7d (6, 8, 12 Des 2026, 19:30 WIB).
