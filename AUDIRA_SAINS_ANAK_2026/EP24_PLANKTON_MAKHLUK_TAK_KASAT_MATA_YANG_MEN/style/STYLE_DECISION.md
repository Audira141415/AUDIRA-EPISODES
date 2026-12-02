# STYLE_DECISION — Plankton (EP24)

- **Tanggal:** `2026-11-30`
- **Engine:** Remotion + R3F (3D)
- **Style terpilih:** `GLASSCRAFT`
- **Alasan (awam, terkait topik):** Plankton adalah dunia mikro yang tembus cahaya. Diatom benar-benar berumah kaca (silika), sel fitoplankton menyerap sinar matahari, dan laut adalah lensa raksasa. Kaca refraktif GLASSCRAFT (transmission, IOR, kaustik) membuat sel terasa seperti "perhiasan kecil di bawah mikroskop", persis bahasa naskah.
- **Alternatif ditolak:** `PLUSHFORGE` — sudah dipakai episode final seri ini (daftar hindari); `TERRARIUM` — dipakai EP22 antrean yang sama; `CERDIK` — kuat untuk cerita tokoh, lemah untuk subjek mikro tanpa karakter.
- **Cover referensi:** `style/cover-reference.jpg` (quality-bar kit)
- **Cover topik:** `cover-topic.png` dirender di sesi B dari frame hook film (diatom kaca di atas tetes laut), framing di `cover.json`.
- **approved:** `no` (gerbang hanya di render final, tahap 9)

## Parameter dari motion memory (`audira_style_memory get GLASSCRAFT`)
- Wajib diterapkan: `<Finish profile=APPLE_STUDIO_CLEAN exposure=1 envIntensity=0.55 ao hdri="studio">`; kaca WAJIB transmissive nyata (transmission ≥0.9, IOR 1.45–1.52, thickness), bukan panel emisif.
- Hindari: kristal kaca di atas void hitam tanpa backplate berwarna (jadi gelap) → selalu ada cakram/backplate berwarna atau caustic glow di belakang tiap sel hero; satu key directional tajam selain rim cyan/magenta; jangan crop subjek di tepi stage.
- Juri lama 3.33 (EP02, HyperFrames 2D, kaca datar). Episode ini 3D penuh dengan kaca refraktif + lingkungan laut biru-hijau (bukan hanya void hitam) untuk naikkan lighting/material/depth.
