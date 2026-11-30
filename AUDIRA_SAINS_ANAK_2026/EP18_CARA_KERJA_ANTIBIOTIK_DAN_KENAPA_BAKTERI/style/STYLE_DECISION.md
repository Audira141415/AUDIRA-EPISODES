# STYLE_DECISION — Cara Kerja Antibiotik dan Kenapa Bakteri Semakin Kebal (`EP18`)

Style: PAPERWORLD

- **Tanggal:** `2026-11-30` (ganti style G21 ketiga, style ke-4; keputusan pengguna "coba style ke-4")
- **Riwayat gagal juri:** `NEKAT` 3.00; `CHARACTERFLOW` 3.33; `BEDAH` 3.17 (2 putaran). Semua < 3.5.
- **Engine:** `remotion` (Remotion 4 + React Three Fiber, kit `src/kits/paperworld/` material kertas + token palet; lapisan `PaperSkin` di `src/episodes/antibiotik/paper.tsx`, port dari EP77 Katakombe)
- **Style terpilih:** `PAPERWORLD`
- **Alasan (awam, terkait topik):** Juri tiga style sebelumnya terus mengeluhkan permukaan datar, plastik, dan tekstur bata yang terbaca tanah liat. PAPERWORLD mengubah setiap permukaan jadi kertas karton potong (serat, bercak pulp, tepi potongan pucat) dan menyalakan tiap adegan seperti diorama kertas: lampu kunci hangat rendah dengan bayangan panjang plus satu isian dingin per adegan. Untuk anak, bakteri, obat, dan dinding sel terbaca seperti model kerajinan sekolah yang jelas bentuknya. Data juri: rata-rata 3.66 (34 data), gold 4.17; reskin yang sama menaikkan EP77 dari 3.33 ke 3.83 dalam satu putaran.
- **Alternatif ditolak:** `NEKAT`, `CHARACTERFLOW`, `BEDAH` sudah gagal juri. Ini style terakhir sebelum berhenti (aturan 4 style).
- **Fleming:** tidak ditampilkan. Adegan 1928 lewat bangku lab, mikroskop, cawan petri berjamur.
- **Cover topik:** `cover-topic.png` dirender ulang dari adegan dinding sel dengan skin kertas.
- **approved:** `yes` (style dipilih AI, aturan pengguna 2026-11-23)

## Riwayat: keputusan BEDAH (2026-11-29)
Style: BEDAH

- **Tanggal:** `2026-11-29` (ganti style G21 kedua)
- **Riwayat gagal juri:** `NEKAT` terbaik 3.00; `CHARACTERFLOW` 2 putaran 3.17 lalu 3.33 (keduanya < 3.5, jadi wajib ganti style).
- **Engine:** `remotion` (Remotion 4 + React Three Fiber, kit `src/kits/bedah/`: ShotCanvas + Stage + GTAO/Bokeh/Bloom/Grade, label Pin)
- **Style terpilih:** `BEDAH`
- **Alasan (awam, terkait topik):** Antibiotik bekerja di tempat yang tak terlihat, yaitu dinding sel bakteri. BEDAH adalah gaya "belah lalu tunjuk": benda dibelah (cutaway), bagian dalamnya terlihat, lalu tiap bagian diberi label yang menempel di benda itu. Anak bisa melihat langsung dinding bata bakteri, penisilin yang menghalangi pemasangan bata, dinding yang jebol, dan plasmid yang dioper. Juri CHARACTERFLOW mengkritik lapisan datar, tanpa rim light, latar polos, ring HUD acak, tokoh terpotong tepi, kartu menabrak papan nama, dan label kecil. BEDAH menjawab semuanya: dunia jaringan bertekstur 3 lapis (debris FG buram, subjek MG, lipatan jaringan BG), rim light + bayangan kontak, material PBR bertekstur, label plat gelap 40 px dengan kontras > 12:1, tanpa ring HUD.
- **Alternatif ditolak:** `NEKAT` dan `CHARACTERFLOW` sudah gagal juri. `NEGERI` disimpan sebagai cadangan bila BEDAH < 3.5.
- **Fleming:** tidak ditampilkan sama sekali. Adegan 1928 diceritakan lewat bangku lab, mikroskop, dan cawan petri berjamur.
- **Cover topik:** `cover-topic.png` — dirender ulang dari adegan dinding sel BEDAH.
- **approved:** `yes` (style dipilih AI, aturan pengguna 2026-11-23)

## Hukum Mutlak 5 (kit = resep look, bukan lingkungan)
Dari kit BEDAH diambil: rig kamera spline lambat (≤ 0.4 m/s) + handheld halus, Stage (matahari berbayang, hemisphere, kabut, sky dome), rantai post (GTAO, bokeh fokus ke subjek, bloom, grade), label Pin yang menempel ke titik 3D. TIDAK dipakai: set default kit. Lingkungan dibangun per adegan sesuai VO: dunia jaringan tubuh, lab 1928, penampang dinding sel, koloni membelah, jembatan plasmid, meja 6 cawan data WHO, rak obat dan wastafel.
