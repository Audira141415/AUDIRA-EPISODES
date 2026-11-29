# STYLE_DECISION — Cara Kerja Antibiotik dan Kenapa Bakteri Semakin Kebal (`EP18`)

Style: NEKAT

- **Tanggal:** `2026-11-29`
- **Engine:** `remotion` (Remotion 4 + React Three Fiber, 3D clay prosedural dari resep kit NEKAT + GLB pendukung)
- **Style terpilih:** `NEKAT`
- **Alasan (awam, terkait topik):** Resistansi antibiotik adalah tantangan yang makin sulit tiap kali dicoba: obat disemprot, bakteri yang selamat malah beranak pinak. Itu persis tata bahasa NEKAT: judul pertanyaan, level demi level dengan alat makin besar, counter "×N" melompat di kata kunci, ending twist. Penonton anak langsung paham "bakteri kebal = makin banyak" dari counter tanpa harus mendengar suara.
- **Alternatif ditolak:** `CHARACTERFLOW` — cadangan G21 pertama; karakter bagus tapi tidak punya mesin counter eskalasi yang jadi inti cerita. `NEGERI` — cadangan G21 kedua; format "bikin negara" kurang pas untuk mikrobiologi. Style seri/saudara (WORLDFORGE, NANOFORGE, ANATOMIX, FELTCRAFT, PLUSHFORGE, GLITCHFORGE, dll.) tidak dipakai demi keunikan.
- **Cover topik:** `cover-topic.png` — dirender dari frame hook film di Sesi B (pipeline-guard memblokir kode adegan di Sesi A). Framing di `cover.json`.
- **approved:** `yes` (style dipilih AI, aturan pengguna 2026-11-23; acc di muka pengguna 2026-11-29 membuka gerbang tahap 9)

## Hukum Mutlak 5 (kit = resep look, bukan lingkungan)
Dari kit NEKAT diambil: material clay lembut (toy-clay, roughness tinggi, warna pastel jenuh), karakter mitten berlengan pendek, creature = gumpalan clay, counter HUD "×N" (angka slide + tag pop di kata bintang), chip LEVEL, caption Lilita One tebal ber-outline dengan satu kata oranye, efek pop puff clay saat bakteri muncul, skor synth yang naik satu lapis tiap level. TIDAK dipakai: set gang/kebun/sekolah dan director story.json (durasi kit maks ±45 dtk, AUDIRA butuh 80–92 dtk + callout data + outro). Lingkungan dibangun per adegan sesuai VO: lab cawan petri, penampang dinding sel bata, lapangan koloni, jembatan plasmid, papan data WHO, panggung tameng.

## Parameter dari motion memory (`audira_style_memory get NEKAT`)
- Memori NEKAT masih kosong (0 episode) — episode ini jadi data pertama. Terapkan aturan umum juri: tiap frame satu subjek utama, callout angka mendarat ≤ 1,5 dtk sebelum kata, separasi hue (bakteri biru vs mutan oranye vs latar krem-mint), objek besar tidak terpotong tepi.
- Hindari: latar datar satu warna, primitif polos tanpa material clay, popping antar frame, kartu HUD menutupi wajah tokoh.
