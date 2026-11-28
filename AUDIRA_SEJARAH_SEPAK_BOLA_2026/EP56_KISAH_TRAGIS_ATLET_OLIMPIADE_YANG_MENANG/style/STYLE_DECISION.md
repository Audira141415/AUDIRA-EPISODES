# STYLE_DECISION — Kisah Tragis Atlet Olimpiade yang Menang tapi Tidak Pernah Diakui Negaranya (`EP56`)

- **Tanggal:** `2026-11-28`
- **Engine:** Remotion + R3F (3D), kit `F:/AUDIRA-SKILL-MOTION/kits/bronzeforge`
- **Style terpilih:** `BRONZEFORGE` (dipilih AI tanpa acc, keputusan pengguna 2026-11-23; klaim di `_style/STYLE_CLAIMS_2026-11-28.md`)
- **Alasan (awam, terkait topik):** Cerita ini soal medali dan pengakuan yang datang terlambat. Perunggu yang dicor, didinginkan, lalu menua jadi monumen ber-patina adalah metafora langsung: prestasi yang dibentuk dalam panas, dibiarkan "berkarat" puluhan tahun, lalu akhirnya berdiri sebagai monumen. Figur abstrak hasil cor juga memenuhi aturan tanpa wajah orang nyata.
- **Alternatif ditolak:** `STAINEDGLASS` — khidmat tapi terlalu religius untuk kisah olahraga; `MOSAICFORGE` — ornamen geometris tidak membawa tema medali/waktu. Style yang sudah dipakai seri (TACTICBOARD, VINTAGEFORGE, PAPERWORLD, FILMNOIR, COMICFORGE, CHAINREACTION, PIXELSTORY, CHRONICLE, HISTORYMAP, TIMEFORGE, DATAPHYSICAL, MARBLEMUSEUM) dan klaim batch ini (FELTCRAFT, BROADCASTFORGE) dikecualikan.
- **Cover referensi:** `F:/AUDIRA-ALL-SKILL/assets/style-covers/bronzeforge.png` / `kits/bronzeforge/cover.jpg`
- **Cover topik:** dibuat di sesi B dari frame hook (podium perunggu + bendera asing), ≥2 dtk.
- **approved:** `yes` (style tanpa gerbang; gerbang render final dibuka di muka oleh pengguna, lihat NOTES.md)

## Parameter dari motion memory (`audira_style_memory get BRONZEFORGE`)
- Belum ada skor juri (style belum pernah dipakai). Risiko: tak ada data.
- Wajib diterapkan (dari kit + pelajaran style lain): logam metalness 1 + HDRI `warmStudio` (perunggu matte coklat terbaca plastik, pelajaran TIMEFORGE EP46); satu subjek di tengah per frame; set tidak diulang di >2 frame contact sheet; label HUD ≥ 30 px @1080; frame sheet hook ≥2 dtk; tidak ada objek di zona bawah 380 px.
- Hindari: layar gelap total (terdeteksi BLACK), figur orang nyata/wajah, monumen nyata.

## Peta adegan → bahasa visual BRONZEFORGE
| Beat | Visual |
|---|---|
| c00 hook | Podium granit, figur perunggu abstrak menunduk, bendera kain asing naik di tiang; chip `BERLIN 1936` |
| c01 intro | Lintasan maraton perunggu, figur pelari cor melintas finis; stopwatch `2:29:19` |
| c02 | Peta Asia Timur relief perunggu, Korea tertutup patina; kartu dada `SON KITEI`; bibit ek perunggu-verdigris |
| c03 | Pelat cetak koran (relief), bendera tergores; stempel `DIBREDEL`; `9 BULAN` · `8 WARTAWAN` |
| c04 | Empat medali emas dicor (pour dari kit) → pintu lift barang besi; `4 EMAS` |
| c05 | Podium 1968 dari belakang, lencana cor di dada; kursi kosong 1972; `1968 · PERAK` |
| c06 | Timeline 1976 · 1988 · 2012: medali sipil, obor HDR menyala, palu sidang; `80.000` |
| c07 | Tiga medali menua ber-patina lalu dipoles terang di plinth granit, plakat AUDIRA; outro |
