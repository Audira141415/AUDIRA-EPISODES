# QA Report — EP18_CARA_KERJA_ANTIBIOTIK_DAN_KENAPA_BAKTERI

File: `FINAL_EP18_ANTIBIOTIK.mp4` (2026-11-30, 173.8 MB). Status: **GREEN**.

- [x] 1080×1920, 60 fps, 5760 frame (96.01 dtk), h264, outro AUDIRA
- [x] VO jelas, −13.6 LUFS terintegrasi (target −14, toleransi ±0.5), true peak −1.8 dBFS (< −1)
- [x] G18c: VO −16.2 LUFS vs SFX ducked −32.1 LUFS, jarak 15.9 LU (min 12)
- [x] Subtitle sinkron, di dalam safe zone (baris y 1300)
- [x] Signature AUDIRA aktif: Ed25519 key 498c3302271aadce VALID, C2PA tertanam (`FINAL_EP18_ANTIBIOTIK.mp4.sig.json`)
- [x] Metadata MP4 (ffprobe): title, artist "AUDIRA (Agus Dwi R.)", copyright, comment, date
- [x] qa-video: PASS setelah review 65 CHECK (62 LONCAT = highlight kata karaoke/callout masuk, 3 FLICKER = drift kamera + sun lambat; semua disengaja, dicek strip)
- [x] SOCIAL_CAPTIONS.md lolos audira_validate_social_captions (6 platform, jadwal WIB, label AI)
- [x] SUBTITLES.srt dibuat (28 cue, 203 kata dari vo-words.json)

Catatan: audit look final (`FINAL_EP18_ANTIBIOTIK.look.json`) menandai "PERLU POLES: depth capped at 3 or lower". Tidak dipoles lagi: draf diterima near-pass 3.50 setelah poles override pengguna, brief melarang poles ulang.
