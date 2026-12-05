# STORYBOARD — `<TOPIK>` (`EP<NN>`)

Style: <STYLE>  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

> Standar EP01 Makkah (Short 9:16, Rule 09). Minimal 6 baris data (s1–s8), waktu VO terkunci (Audio Master Clock). Multi-scene ≥ 4–6 adegan visual berbeda, kamera gerak kontinu (`shotPlan` — Anti-PPT). Multi-plane: BG / MG / FG / HUD / caption.
> *(Catatan Opsi A: 12 Director Standalone Engines tidak wajib menulis file ini manual karena compiler mengatur set & kamera otomatis.)*

**World layout:**
- **Main stage:** <deskripsi set utama dan posisinya>
- **Scene stations:** <deskripsi pergantian subjek/set per babak>
- **Camera continuity:** <gerak kamera kontinu via `shotPlan` (`pushIn`/`orbit`/`crane`/`reveal`)>
- **Model GLB / Aset 3D (G17):** <daftar model `.glb` atau jalur v4 per scene agar konsisten>

**Planes in every shot:**
- **BG:** <backdrop, fog, langit>
- **MG:** <set piece / subjek hero 3D utama (`<Subject>` / `<Solid>`)>
- **FG:** <elemen dekat kamera untuk kedalaman>
- **HUD:** `<CoverTitle>` (0–1,2s), `<StepChip>` (bila bernomor), callout angka kinetik `<SafeLabel>`
- **Subtitles:** karaoke per kata di y=1300, jarak kata ≥ 0.4em, bounce ≤ 1.04

| Scene | Waktu (VO locked) | BG / MG / FG / HUD | Kamera | Audio (VO + SFX) |
|---|---|---|---|---|
| s1 Hook | 0:00–0:03 | <frame 0 = cover + subjek hero nyata + `<CoverTitle>`> | <pushIn/orbit dari pose cover> | <VO hook + impact halus> |
| s2 Jawaban Pertama | 0:03–0:15 | <langsung fakta/mekanisme mengejutkan, ≥ 2 pergantian visual> | <dolly/crane> | <whoosh cut + pop callout> |
| s3 Pengembangan 1 | 0:15–0:30 | <subjek babak baru + callout data kinetik> | <orbit/truck> | <whoosh + pop angka> |
| s4 Pengembangan 2 | 0:30–0:45 | <transformasi/babak berikutnya> | <reveal/pushIn> | <whoosh + pop angka> |
| s5 Pengembangan 3 | 0:45–1:00 | <eskalasi / detail dekat / konflik> | <crane/tracking> | <riser tipis> |
| s6 Penjelasan | 1:00–1:15 | <bedah mekanisme / sebab-akibat> | <orbit/rackFocus> | <pop callout> |
| s7 Payoff | 1:15–1:25 | <klimaks visual + angka puncak> | <reveal megah> | <riser + impact payoff> |
| s8 Outro | 1:25–akhir | <hero loop + `<AudiraOutro />` 2–3 dtk terakhir> | <pullOut> | <outro chime + loop VO> |

---
- Brand AUDIRA di dalam adegan 3D min. 1× + `<AudiraSignature />` + `<AudiraOutro />` — anti-reupload.
- Safe zone 9:16: Remotion top 180 px bersih (world3d panel y=236 px), karaoke y=1300, bottom 380 px bersih.
- Setiap baris kolom visual wajib lolos Mute Test (G22 `THEME_CHECK.md` + G24 sound-off & phone test 360px).
