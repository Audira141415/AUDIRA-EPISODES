# STYLE DECISION — EP38 Zona Waktu

Style: PAPERWORLD

- Tanggal: 2026-11-28 (sesi A, s1)
- Engine: Remotion. Pilihan akhir di sesi B: gold engine PAPERWORLD = remotion-2d-svg (jury 4.17); alternatif R3F PaperSkin reskin + GLB (EP77 Katakombe 3.83). Dipilih AI sendiri (gerbang hanya render final).
- Style terpilih: **PAPERWORLD** — atlas kertas berlapis: peta Indonesia dari 3 lembar kertas warna (WIB/WITA/WIT), globe kertas dengan strip meridian, jam kertas, diorama 3/4 miring (bukan top-down).
- Alasan: topik geografi/peta butuh bentuk taktil yang jelas; PAPERWORLD jury avg 3.89 (gold 4.17), cocok rule 15 (tanpa wajah/logo nyata, figur kertas generik).
- Alternatif ditolak:
  - HISTORYMAP — dipakai EP37 (episode tepat sebelumnya), hindari back-to-back.
  - SATELLITEBRIEFING — jury final 3.59, depth mentok 3.5.
  - DATAPHYSICAL — default rule 15 tapi depth capped 3, nuansa finans.
- Cover referensi: `style/cover-reference.jpg` (dari `F:/AUDIRA-SKILL-MOTION/references/quality-bar/paperworld.jpg`).
- Cover topik: dirender di sesi B (frame hook peta 3 zona).
- Approved: n/a (gerbang acc hanya sebelum render final).

## Parameter dari motion memory (wajib diterapkan)
- Finish DOCUMENTARY_WARM, exposure 0.82, envIntensity 0.25, AO on (bila R3F).
- 2D gold: paperFiberOpacity 0.55, dofBlurStdDev 9, hazeOpacityMax 0.45, dropShadowStdDev 7, contactShadowStdDev 2.5, sceneCount 7.
- Drop shadow panjang terarah 30–40px, rim light, light pool per adegan.
- Kartu punya dinding sisi tebal + tepi potong pucat + serat multiply 0.55.
- Gunung/latar BG + haze krem hanya antara BG/MG; FG DOF blur di sudut.
- Callout = pita kertas di safe zone atas (di bawah 236px), chip ≥128px.
- Variasi close-up/skala; kamera tidak pernah diam (G13, push-in/track ±110px).
- Stem SFX −28 LUFS supaya gap G18c (VO ≥12 LU di atas SFX).

## Hindari
- Frame peta top-down dan frame yang beda hanya zoom (skor turun).
- Figur kerucut mulus (terbaca plastik): wajib lipatan/tepi potong.
- Label peta di luar x 60–1020 atau di atas plate caption.
- Plakat kosong/placeholder.
- Self-score ±0.5 di atas juri: koreksi ekspektasi.
