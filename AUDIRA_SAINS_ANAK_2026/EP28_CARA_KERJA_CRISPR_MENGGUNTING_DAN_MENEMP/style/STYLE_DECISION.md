# STYLE_DECISION — Cara Kerja CRISPR (`EP28`)

Style: SCALEFORGE  <!-- G21 -->

- **Tanggal:** `2026-12-02` (ganti style, G21)
- **Engine:** Remotion + R3F (3D, dunia skala + lapisan HUD 2D pengukur)
- **Style terpilih:** `SCALEFORGE`
- **Riwayat:** `NANOFORGE` gagal juri buta 2 putaran (3.17 lalu 3.33, di bawah 3.5) sehingga G21 mewajibkan ganti style. Kritik juri: latar navy datar, kontras rendah tanpa key light, tanpa lapisan BG/MG/FG dan kabut, panel "EDITOR GEN" padat tanpa subjek (watermark menabrak header), kembar berupa dua bola pink polos dengan kartu 2018 menutupi, material plastik seragam, Cas9 gumpalan putih. Yang dipertahankan: subjek berganti mengikuti VO, callout angka besar terbaca.
- **Alasan (awam, terkait topik):** CRISPR paling mudah dipahami sebagai perjalanan ukuran: dari tubuh manusia (1,7 m) turun ke sel, heliks DNA (2 nm), lalu enzim Cas9 yang memotong satu titik. SCALEFORGE dibuat untuk "powers of ten": tiap beat punya satu subjek jelas, braket ukur oranye dan label 10ⁿ m, jadi penonton selalu tahu seberapa kecil yang sedang dilihat. Bingkainya pengukuran, bukan molekul mengambang (beda dari NANOFORGE).
- **Alternatif ditolak:** `TERRARIUM` (tidak punya bahasa skala), `CERDIK` (2D stick, beat molekul tidak terbaca).
- **Cover referensi:** `F:/AUDIRA-ALL-SKILL/assets/style-covers/scaleforge.jpg`
- **Cover topik:** `cover-topic.png` dirender dari frame hook (t=2.4 dtk: manusia GLB di studio putih + braket 1,7 m + kartu "1 HURUF SALAH") · framing di `cover.json`.
- **approved:** `no` (gerbang satu-satunya = render final, tahap 9)

## Parameter dari motion memory (SCALEFORGE)
- Finish terbaik: profile `APPLE_STUDIO_CLEAN`, exposure 1, envIntensity 0.55, ao off.
- Normal/roughness bervariasi per objek, bayangan tajam dari key rendah, haze/kabut warna latar.
- Kartu kinetik tampil penuh paling lambat 0,4 dtk sebelum waktu sampel contact sheet.
- Judul besar putih (bukan biru di atas gelap); sub-label HUD minimal 36 px.
- Framing tidak berulang antar key frame; tidak ada subjek terpotong tepi; karakter GLB tidak menabrak judul.
- Satu subjek minimal 30% lebar frame + satu kartu HUD di sampingnya dengan garis penunjuk; latar gradien, key + rim, kabut.
