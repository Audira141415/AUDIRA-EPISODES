# STYLE_DECISION — Momen Paling Mengharukan dalam Sejarah Olimpiade yang Bikin Nangis (EP59)

> Gerbang tahap 3. Style dan engine dipilih AI (keputusan pengguna 2026-11-23, tanpa acc). Cover = quality-bar penilaian skor.

- **Tanggal:** `2026-11-29`
- **Engine:** `remotion` (Remotion + R3F 3D, rule 13/14 default)
- **Style terpilih:** `TIMEFORGE`
- **Alasan (awam, terkait topik):** Kisah Derek dan Jim Redmond melintasi empat waktu: Seoul 1988 (mundur), Barcelona 1992 (jatuh lalu finis bersama ayah), London 2012 (Jim membawa obor), 2022 (Jim wafat). TIMEFORGE menempa satu benda melintasi era. Di sini bendanya adalah **plakat dan patung perunggu** di "museum waktu": tiap momen dicor sebagai diorama perunggu yang bersih di atas pedestal, dan cincin tahun di lantai berputar antar-era. Patung perunggu juga menghindari wajah asli (tanpa wajah nyata, tanpa logo Olimpiade).
- **Alternatif ditolak:** `CINESTORY` — 2D siluet, kuat untuk emosi tetapi skor juri SPORTFACTS 3D lebih tinggi; `CHARACTERFLOW` — butuh rig karakter ekspresif, pose rangkul berisiko. (VOXELVERSE, BATIKFORGE, TACTICBOARD, FILM16 dipakai sesi saudara EP58/60/61/62, tidak dipakai di sini maupun sebagai cadangan G21.)
- **Cover referensi:** `style/cover-reference.jpg` (AUDIRA-SKILL-MOTION/references/quality-bar/timeforge.jpg)
- **Cover topik:** `style/cover-topic.png` dibuat di sesi B dari frame hook film (`npm run cover` + `npm run audit:cover`), framing di `cover.json`
- **approved:** `n/a` (style tanpa acc; satu-satunya acc = gerbang render final, sudah diberikan di muka, lihat NOTES.md)

## Parameter dari motion memory (`audira_style_memory get TIMEFORGE`)
- **Wajib diterapkan:**
  - Satu subjek di tengah tiap frame; tiap beat emosional = set terpisah yang bersih (bukan diorama di dalam cluster cover). Jangan ulang set sama di > 2 frame contact sheet.
  - Prop visibility per shot (sembunyikan set era lain); render tiap stasiun hanya di jendela waktunya.
  - Overlay/HUD di y ≥ 400 (top safe 236), plakat tahun di atas y 1250, rail bawah di y ≤ 1320 dengan plate gelap rgba(10,12,18,0.72).
  - GLB katalog di still: `advance()` R3F setelah model terpasang sebelum `continueRender` (pola ep46/GlbLive.tsx).
  - Contact sheet diurutkan numerik, tanpa sel kosong.
  - Perunggu/emas = `meshPhysicalMaterial` metalness ~0.9, roughness 0.3–0.4, clearcoat + bump map (patina), bukan plastik polos.
  - Frame hook ≥ 2 dtk dengan subjek jelas.
- **Parameter terbaik:** finishProfile `DOCUMENTARY_WARM`, exposure 1.0, envIntensity 0.55, AO on, hdri `warmStudio`. Gold referensi: `F:/AUDIRA-SKILL-MOTION/kits/TIMEFORGE/gold/` (sejarah-sepak-bola-EP02, juri final 4.0).
- **Hindari:**
  - Studio pucat dengan kata caption abu muda (kata belum diucap ≥ 60% abu gelap), label < 30 px, sub kartu < 40 px.
  - Rolling year counter / odometer `overflow:hidden` (fault layout) → angka tahun teks statis dengan pop-in.
  - Outro wide lebih jauh dari d ~45.
  - Prop memotong tokoh; plakat tahun terpotong tepi atau tertutup caption.
