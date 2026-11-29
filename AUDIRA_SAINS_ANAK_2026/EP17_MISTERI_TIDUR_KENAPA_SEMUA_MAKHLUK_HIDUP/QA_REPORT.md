# QA Gate: FINAL_MISTERI_TIDUR.mp4

- Date: 2026-11-29
- Mode: final (1080×1920 @ 60)
- Duration: 98.52 s · VO offset 0 s
- Verdict: **YELLOW — deliver only with a written reason for each yellow**

| Result | Area | Check |
|---|---|---|
| ok | spec | resolution 1080×1920 (want 1080×1920) |
| ok | spec | frame rate 60.00 (want 60) |
| ok | spec | video codec h264 (want h264) |
| ok | spec | pixel format yuv420p (want yuv420p) |
| ok | audio | audio codec aac (want aac) |
| ok | audio | sample rate 48000 Hz (want 48000) |
| ok | audio | integrated -13.6 LUFS (want -14 ±0.5; fix: node scripts/deliver.mjs) |
| ok | audio | true peak -2.1 dBFS (want < −1) |
| ok | picture | no black frames |
| ok | picture | no frozen stretch ≥ 2 s |
| ok | brand | artist "AUDIRA (Agus Dwi R.)" (want AUDIRA (Agus Dwi R.)) |
| ok | brand | copyright "© 2026 AUDIRA - Agus Dwi R. All rights reserved." |
| ok | brand | comment "AUDIRA-misteri-tidur-EP17 \| audira.my.id" (want AUDIRA-<slug>-<EP> \| audira.my.id) |
| ok | brand | title "Misteri Tidur: Kenapa Semua Makhluk Hidup Harus Tidur?" |
| ok | brand | signature VALID (key 498c3302271aadce, metadata) |
| ok | brand | C2PA Content Credentials present (Valid) |
| ok | brand | channel: src/episodes/tidur/TidurFilm.tsx: <AudiraSignature> [SAINS] handle @AudiraSains |
| YELLOW | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraSignature> handle={channelHandle} is an expression, not checked (want @AudiraSains; leave handle out to use the channel) |
| ok | brand | channel: src/episodes/tidur/TidurFilm.tsx: <AudiraOutro> [SAINS] handle @AudiraSains from src/brand/channel.json |
| ok | brand | channel: src/episodes/tidur/TidurFilm.tsx: <AudiraOutro> [SAINS] channel AUDIRA Sains from src/brand/channel.json |
| ok | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraOutro> handle @AudiraSains from src/brand/channel.json |
| ok | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraOutro> channel AUDIRA Sains from src/brand/channel.json |

## Reasons for each yellow

- (write one line per yellow before delivering)
