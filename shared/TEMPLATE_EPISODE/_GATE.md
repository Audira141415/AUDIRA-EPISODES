# ⛔ _GATE.md — HARGA MATI (baca & taati, tema apa pun)

> Template episode AUDIRA (revisi 2026-12-05). Disalin otomatis oleh `audira_project_layout add_episode` → `EP<NN>_<JUDUL>/`. Centang `[x]` tiap tahap + catat via `audira_episode_status update`.

## 4 ATURAN HARGA MATI
1. **SATU GERBANG ACC (TAHAP 9)** — Style & engine dipilih AI sendiri sesuai topik (User Override Mutlak bila pengguna menyebut style). Satu-satunya gerbang persetujuan pengguna adalah tepat sebelum render final 1080×1920 (Tahap 9).
2. **VO MASTER CLOCK & ZERO-NOISE (G18f)** — Dilarang render MP4 sebelum VO Cartesia dikunci. VO wajib melewati `VO_CLEAN` sebelum `loudnorm=I=-16` dan lolos G18f (noise floor ≤ −45 dBFS, SNR ≥ 22 dB, clip ≤ 0,5%).
3. **RISET HEMAT TOKEN** — Halaman web mentah jangan pernah masuk konteks utama; delegasikan ke subagent → `research/SOURCE_REGISTER.md`.
4. **MODE MEMOLES (Rule 21 / G27)** — Poles draf maks 2 putaran/style (G16). Poles pasca-final wajib kontrak `POLISH_LEVEL (L0–L3) / WHERE / PROBLEM / CHANGE / KEEP`, backup final lama, Before vs After, & anti-regresi.

## ISI TEMA (ganti sekali, dipakai semua file)
- Topik: `<TOPIK>`
- Seri: `<AKUN>_<SERI>_<YYYY>` · Episode: `EP<NN>_<JUDUL>`
- Channel: `<KODE>` (EXPLAINED/FAKTADUNIA/QISSAH/SPORTFACTS/TECH/SAINS) · Handle: otomatis dari `CHANNEL_BRAND` (JANGAN ketik handle manual)
- Format: `9:16 1080x1920 @60` (Remotion + R3F default; HyperFrames 2D untuk topik 2D murni non-fisik; world3d hanya bila pengguna memaksa)

## 11 TAHAP (urut, ✅ = satu-satunya gerbang acc pengguna)
- [ ] **0. Pre-flight** — `npm run preflight -- --episode=<dir>` (G1 + G18d/f check).
- [ ] **1. Memori & Aturan** — `audira_motion_brain` + `audira_style_memory` (`GLOBAL` + `scope:channel`) + 2–3 ep terakhir.
- [ ] **2. Riset** → `research/SOURCE_REGISTER.md` + `research/RESEARCH_REPORT.md` (via subagent, min 5 sumber terverifikasi).
- [ ] **3. Style + Engine (tanpa acc)** — Prioritas #0: User Override Mutlak. Bila tidak disebut: `audira_recommend_style` (87 canonical aktif di `styles.manifest.json`, prioritas 17 unggulan). Laporkan 1 baris, isi `style/STYLE_DECISION.md` (`approved: yes`), simpan `cover-reference.*` & render cover topik.
- [ ] **4. Docs & Naskah (tanpa acc)** — Naskah 6 babak (**Hook → Jawaban Pertama [dilarang blok Konteks] → Pengembangan → Penjelasan → Payoff → Outro loop**), **190–350 kata @ ±130 WPM** (VO ≤ 170 dtk), `{display|spoken}`, `{AUDIRA|Audira}` di `docs/SCRIPT.md`. Untuk 75 Visual Kits: lengkapi `docs/ART_DIRECTION.md`, `docs/STORYBOARD.md`, `docs/ASSET_MANIFEST.md` (baris `Style: <ID>`, G21). *Pengecualian Opsi A: 12 Standalone Engines cukup `SCRIPT.md` + `STYLE_DECISION.md` + `SOURCE_REGISTER.md`.* *(Sesi A selesai → pindah otomatis ke Sesi B.)*
- [ ] **5. Scaffold + Setup Kit** — Salin starter + kit (atau `new-project.mjs --kit=<style>`), `npm run check-env`, `npm run smoke`.
- [ ] **6. VO Cartesia + Timing (G18f)** — `audira_generate_voiceover` (anti-click 12 ms per chunk) → `npm run vo -- <audio>` → `snap_vo_cuts.py`. **⛔ Dilarang render MP4 sebelum VO dikunci.**
- [ ] **7. Bangun Adegan + SFX** — Multi-scene ≥ 4–6 adegan berbeda, `<Finish>`, `<Subject>`/`<Solid>` (G19/G25), `<CoverTitle>`, `<AudiraOutro>`, `<AudiraSignature>`, aset 3D jalur v4 (Blender / Sculpted Procedural cutaway / Vetted Polyfork `.glb`), `npm run sfx` (`TARGET_LUFS = -28.5`).
- [ ] **8. Draf = Contact Sheet + Juri Buta (tanpa acc)** — `npm run draft -- <PreviewComp>` → isi `draft/THEME_CHECK.md` (G22, semua `ya`) → sound-off + phone test 360px (G24) → `record_score` (`self` lalu `jury`). Maks 2 putaran/style (G16): LOLOS ≥ 3.8 (min ≥ 3) atau near-pass putaran 2 ≥ 3.5 (min ≥ 2.5, aspek kunci ≥ 3, terlemah putaran 1 naik). *(Sesi B selesai → pindah otomatis ke Sesi C.)*
- [ ] **9. ✅ Gerbang Render Final (SATU-SATUNYA ACC)** — Tunjukkan contact sheet draf, skor juri, durasi, & hasil G18c/G18f → tunggu acc pengguna (`approved: true`). Cek `qa-scene.mjs` (G19), `audit:rig` 5/5 (G14), `camera.json` (G13), `look.json` PASS, plate Blender (G26). Render final 1× lewat `audira_render_batch` (60 fps, `--vo` + `--sfx`, G18f/G18c/G18e −14 LUFS TP < −1 dBFS, tanda tangan Ed25519 + metadata) → `npm run deliver -- ../FINAL_VIDEO.mp4` (`deliver-check.mjs`, semua RED = blokir, YELLOW catat di `NOTES.md`).
- [ ] **10. Delivery** — `SOCIAL_CAPTIONS.md` 6 platform + `## Jadwal Upload (WIB)` + `## Label Konten AI` lolos `audira_validate_social_captions`, tampil di chat. Tulis `NOTES.md`, `append_lesson` + `set_best`, hapus file perantara, jadwalkan 3 task review (+24j/+72j/+7h).
- [ ] **11. Review Pasca-Tayang** — +24 jam, +72 jam, +7 hari → `NOTES.md` + `audira_style_memory scope:channel`.
