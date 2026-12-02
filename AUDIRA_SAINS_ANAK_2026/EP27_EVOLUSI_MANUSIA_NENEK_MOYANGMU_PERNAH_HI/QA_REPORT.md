# QA Report — EP27_EVOLUSI_MANUSIA_NENEK_MOYANGMU_PERNAH_HI

- [x] 1080×1920, 60 fps, tanpa frame hitam, outro AUDIRA (5904 frame, 98.4 s; qa-video PASS)
- [x] VO jelas, -14 LUFS, true peak < -1 dBFS (−13.7 LUFS, TP −1.8 dBFS; G18c gap 16.2 LU)
- [x] Subtitle sinkron, di dalam safe zone (karaoke y≈1300)
- [x] signature AUDIRA aktif (AudiraSignature), hilang saat outro; Ed25519 498c3302271aadce VALID, C2PA
- [x] Metadata MP4 dicek dengan ffprobe
- [x] SOCIAL_CAPTIONS.md lolos audira_validate_social_captions (0 error)
- [x] `audira_project_layout` check: errors kosong
