# QA Gate: FINAL_ATLET_TAK_DIAKUI.mp4

- Date: 2026-11-28
- Mode: final (1080×1920 @ 60)
- Duration: 90.20 s · VO offset 0 s
- Verdict: **YELLOW — deliver only with a written reason for each yellow**

| Result | Area | Check |
|---|---|---|
| ok | spec | resolution 1080×1920 (want 1080×1920) |
| ok | spec | frame rate 60.00 (want 60) |
| ok | spec | video codec h264 (want h264) |
| ok | spec | pixel format yuv420p (want yuv420p) |
| ok | audio | audio codec aac (want aac) |
| ok | audio | sample rate 48000 Hz (want 48000) |
| ok | audio | integrated -13.7 LUFS (want -14 ±0.5; fix: node scripts/deliver.mjs) |
| ok | audio | true peak -1.9 dBFS (want < −1) |
| ok | picture | no black frames |
| ok | picture | no frozen stretch ≥ 2 s |
| ok | brand | artist "AUDIRA (Agus Dwi R.)" (want AUDIRA (Agus Dwi R.)) |
| ok | brand | copyright "© 2026 AUDIRA - Agus Dwi R. All rights reserved." |
| ok | brand | comment "AUDIRA-atlet-tak-diakui-EP56 \| audira.my.id" (want AUDIRA-<slug>-<EP> \| audira.my.id) |
| ok | brand | title "Kisah Tragis Atlet Olimpiade yang Menang tapi Tidak Diakui Negaranya" |
| ok | brand | signature VALID (key 498c3302271aadce, metadata) |
| ok | brand | C2PA Content Credentials present (Valid) |
| ok | brand | channel: src/scenes/ep56/EP56Film.tsx: <AudiraSignature> [SPORTFACTS] handle @AudiraSportFacts from src/brand/channel.json |
| ok | brand | channel: src/scenes/news/PenggantiGibranWapres.tsx: <AudiraSignature> handle @AudiraExplained from src/brand/channel.json |
| YELLOW | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraSignature> handle={channelHandle} is an expression, not checked (want @AudiraExplained; leave handle out to use the channel) |
| ok | brand | channel: src/scenes/ep56/EP56Film.tsx: <AudiraOutro> [SPORTFACTS] handle @AudiraSportFacts from src/brand/channel.json |
| ok | brand | channel: src/scenes/ep56/EP56Film.tsx: <AudiraOutro> [SPORTFACTS] channel AUDIRA Sport Facts from src/brand/channel.json |
| ok | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraOutro> handle @AudiraExplained from src/brand/channel.json |
| ok | brand | channel: src/templates/MultiSceneDirector.tsx: <AudiraOutro> channel AUDIRA Explained from src/brand/channel.json |

## Reasons for each yellow

- (write one line per yellow before delivering)
