# STYLE_DECISION — Statistik Hendra Setiawan yang Bikin Legenda Dunia Angkat Topi (`EP53`)

> Gerbang tahap 3. Style dipilih AI sendiri (keputusan pengguna 2026-11-23), tanpa acc.

- **Tanggal:** `2026-11-28`
- **Engine:** Remotion + R3F (3D)
- **Style terpilih:** `FELTCRAFT`
- **Alasan (awam, terkait topik):** Statistik karier yang padat (631–240, 2 pasangan, rekor ranking #1) dibuat jadi diorama wol/flanel yang hangat: lapangan bulu tangkis flanel dengan garis jahitan, kok pompom, trofi & medali dari kain berkilau, tangga ranking dari bantal flanel, kartu angka kertas-jahit. Kesan "kerajinan tangan" cocok dengan legenda veteran yang bertahan 20+ tahun ("The Daddies") dan membuat angka mudah dibaca. Skor juri FELTCRAFT 4.08 (2 ep lolos), belum pernah dipakai seri ini, diklaim di `_style/STYLE_CLAIMS_2026-11-28.md`.
- **Alternatif ditolak:** `HISTORYMAP` — kuat untuk peta, tapi topik ini statistik/trofi, bukan wilayah; `MOSAICFORGE` — ornamen geometris kurang cocok untuk olahraga modern; `DATAPHYSICAL` — kelemahan depth tercatat 2.9–3.
- **Cover referensi:** `F:/AUDIRA-ALL-SKILL/assets/style-covers/feltcraft.*`
- **Cover topik:** dibuat di Sesi B bersama scaffold (frame hook: lapangan flanel + kue lilin "35" + kok pompom).
- **approved:** `n/a` (style dipilih AI; gerbang acc hanya render final, sudah dibuka di muka — lihat NOTES.md)

## Parameter dari motion memory (`audira_style_memory get FELTCRAFT`)
- Wajib diterapkan: `<Finish profile="DOCUMENTARY_WARM" exposure={0.82} envIntensity={0.25} ao />`. Latar luas jangan felt gelap repeat tinggi: tekstur wol skala besar repeat 2–4, bumpScale 2.5, key hangat `#FFDCA8` castShadow. plyMaterial / Fuzzy shell pada objek utama (bukan yarnMaterial polos).
- Satu subjek terang per frame, latar beda hue dari subjek; rim light / kabut tipis agar subjek terpisah (depth).
- Karakter/objek jangan masuk pita karaoke y 1280–1470; objek besar tidak terpotong tepi; kartu HUD tidak menutupi subjek. Counter angka mendarat ≤1,5 dtk sebelum VO menyebutnya.
- Final: pass `--vo` dan `--sfx`, `--out`, `--title/--slug/--ep`; buang komposisi template yang tidak dipakai dari Root.tsx.
- Hindari: adegan malam/latar navy-hitam (void datar); lembar transparan besar; hijau-di-hijau (lapangan hijau + latar hijau) → lapangan flanel hijau di atas latar krem/terracotta hangat.
- Aturan wajah: pemain = boneka wol stilisasi tanpa wajah realistis (bukan potret orang nyata); tanpa logo BWF/IOC asli.
