# STYLE_DECISION — Kenapa Air Laut Asin tapi Air Sungai Tidak (`EP16`)

Style: FELTCRAFT

- **Tanggal:** `2026-11-27`
- **Engine:** `remotion` (Remotion 4 + React Three Fiber, 3D, tier full3d prosedural kit + GLB pendukung bila perlu)
- **Style terpilih:** `FELTCRAFT`
- **Alasan (awam, terkait topik):** Ceritanya adalah perjalanan garam: batu di gunung, hujan, sungai, laut, uap, dan cerobong panas di dasar laut. Diorama kain flanel bisa menampilkan seluruh perjalanan itu sebagai satu dunia mainan yang hangat untuk anak: bukit flanel, sungai dari benang biru, awan pompom, matahari kancing, dan butir garam berupa manik putih kecil yang bisa dihitung mata. Garam yang "tertinggal" saat air menguap jadi terlihat jelas sebagai manik yang menumpuk.
- **Skor rekomendasi (G3):** ABYSSFORGE 67,6 (topik laut, tapi dunianya laut dalam saja, tidak punya gunung/sungai/hujan), NEGERI 56 (format seri "bikin negara", tidak cocok), PASIRFORGE 45,1, BONGKAR 40,8. FELTCRAFT dipilih manual (override): rekomendasi topik Sains di memori juri = FELTCRAFT utama, rata-rata final juri 3,92, gold `sains-anak-EP02` 4,17, lolos di EP01 dan EP02 seri ini.
- **Alternatif ditolak:** `ABYSSFORGE` — cocok untuk adegan dasar laut saja; 5 dari 7 adegan ada di daratan dan permukaan laut, dan juri pernah menilai latar navy datar. `WORLDFORGE` — lanskap nyata cocok untuk gunung-sungai-laut, tapi rata-rata final 3,64 dan juri berulang kali menilai material low-poly "mainan plastik" (EP58/EP59); FELTCRAFT memang mainan, jadi kelemahan itu jadi kekuatan. `TERRARIUM` — siklus air dalam toples, tapi baru 1 episode juri.
- **Cover referensi:** `cover-reference.png` (cover kit FELTCRAFT)
- **Cover topik:** `cover-topic.png` — dirender dari frame hook film di Sesi B (pipeline-guard memblokir kode adegan di Sesi A; preseden EP08). Framing di `cover.json`.
- **approved:** `yes` (style dipilih AI, aturan pengguna 2026-11-23; satu-satunya gerbang = render final tahap 9)

## Hukum Mutlak 5 (kit = material & cahaya, bukan lingkungan)
Diambil dari kit: `feltMaterial`, `<Fuzzy>` shell, `yarnMaterial`/`plyMaterial`, blanket stitch, matahari kancing, awan pompom, stop-motion on twos, maskot Kopi, cahaya hangat. Lingkungan dibangun per adegan sesuai VO: lereng batu abu, lembah sungai, permukaan laut, penampang dasar laut dengan magma, timbangan/toples data, panorama gunung-ke-laut.

## Parameter dari motion memory (`audira_style_memory get FELTCRAFT`)
- **Wajib diterapkan:**
  - `<Finish>` profile `DOCUMENTARY_WARM`, exposure 0.82, envIntensity 0.25, ao.
  - Latar luas (langit, laut, dinding) jangan felt gelap repeat tinggi: tekstur wol skala besar (repeat 2–4, bumpScale 2.5) + awan Fuzzy, warna menengah, key hangat `#FFE4BC` castShadow.
  - Adegan dasar laut (gelap secara alami): backdrop felt biru-ungu MENENGAH (bukan navy/hitam) dengan serat terlihat, magma merah-oranye sebagai sumber cahaya hangat, rim light, lantai felt bertekstur.
  - Maskot Kopi di luar pita karaoke (y 1280–1470): kaki diproyeksikan di y ≈ 1235 px; perpanjang alas diorama ke lensa saat kamera rendah.
  - Konsep abstrak jadi benda konkret opak berbingkai jahitan (ion = manik putih, uap = kapas tipis, siklus = panah jahitan) — bukan lembar transparan.
  - Benang (sungai, sinar) pakai `plyMaterial` / tube heliks tebal supaya tidak terbaca tabung plastik.
- **Parameter terbaik:** finishProfile DOCUMENTARY_WARM, exposure 0.82, envIntensity 0.25, ao true.
- **Hindari:**
  - Objek besar (matahari, laut, gunung) terpotong tepi; kartu HUD tengah menutupi kepala Kopi.
  - Counter angka mendarat setelah VO menyebut angka (span ≤ 1,5 dtk, mendarat sebelum kata).
  - Satu warna di atas warna sama (biru laut di biru langit): langit krem-biru muda, laut biru-teal, separasi hue.
  - Satu frame tanpa satu subjek utama (EP04 pabrik gula).
  - Gold EP02 dipakai sebagai titik awal kode (`kits/feltcraft/gold/sains-anak-EP02/code/`).
