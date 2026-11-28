# STYLE_DECISION — Virus Bukan Makhluk Hidup, Tapi Bisa Mati — Ini Paradoksnya (`EP15`)

Style: NANOFORGE

> Tahap 3. Style + engine dipilih AI tanpa acc (keputusan pengguna 2026-11-23). Satu-satunya gerbang: acc sebelum render final (tahap 9).

- **Tanggal:** `2026-11-27`
- **Engine:** Remotion + R3F (3D), tier hybrid: subjek mikro (virus, sel, selaput lemak, busa sabun, kristal) prosedural meshPhysical; props skala manusia dari katalog GLB (mikroskop `research-microscope-77ce04`, wastafel `kitchen-sink-7ea438`, labu `alchemy-flask-b1b4fb`).
- **Style terpilih:** `NANOFORGE`
- **Alasan (awam, terkait topik):** Virus jauh lebih kecil dari sel, jadi videonya harus "masuk" ke dunia mikro: partikel virus berkilau seperti kaca di ruang gelap, selaput lemaknya terlihat robek oleh sabun. NANOFORGE dibuat persis untuk dunia nano bercahaya ini dan sudah lolos juri di seri yang sama (EP07 Sistem Imun 3.83, EP11 DNA 3.83).
- **Alternatif ditolak:** `BONGKAR` — exploded-view cocok untuk "membongkar" partikel virus, tapi juri menilai lightingnya datar (3) dan bahasanya studio benda sehari-hari, bukan dunia mikro; `STORYBOOK` — hangat untuk anak, tapi belum pernah dinilai juri dan kurang kuat untuk mekanisme sel/sabun.
- **Cover referensi:** `cover-reference.jpg` (salinan `F:/AUDIRA-ALL-SKILL/assets/style-covers/nanoforge.jpg`)
- **Cover topik:** `cover-topic.png` dirender di Sesi B dari frame hook komposisi film (pola EP11), framing di `cover.json`.
- **approved:** `no`  ← ubah `yes` HANYA dari jawaban pengguna sendiri

## Parameter dari motion memory (`audira_style_memory get NANOFORGE`, 2026-11-27)
- **Wajib diterapkan:**
  - `<Finish>` profile `CINEMA_TEAL_ORANGE`, exposure 1, envIntensity 0.55, AO on.
  - Subjek mikro utama: meshPhysical roughness ≤ 0.16, clearcoatRoughness ≤ 0.06, transmission ~0.4, iridescence ringan (EP07: material "clay matte" bila roughness 0.38).
  - Hook langsung di skala mikro atau adegan skala manusia tetap gelap + rim light (EP07 juri r2: hook kamar terang = lighting 3).
  - Count-up angka selesai ≥ 0,3 dtk sebelum kata angka di VO.
  - HUD callout bertumpuk LANGKAH 1–3 untuk rantai sebab (menempel → menyuntik → salinan → pecah).
  - Objek yang masuk dari samping wajib terlihat di frame pertama adegan (EP11 fix: start ±1,5, gerak mulai 0,2 dtk setelah cut); cek still di detik awal tiap adegan.
  - LabelPlate 3D lebar ≤ 3.1; galeri ≤ 4 objek; label HUD di atas objek 3D (z-order + safe margin).
  - Bingkai objek makro ≥ 60% lebar frame.
- **Parameter terbaik:** `finishProfile: CINEMA_TEAL_ORANGE`, `exposure: 1`, `envIntensity: 0.55`, `ao: true`.
- **Hindari:** frame kosong berisi satu subjek kecil (juri komposisi 3); ujung jari/kulit prosedural kapsul (terbaca plastik) → tangan pakai GLB atau tidak ditampilkan close-up; adegan latar gelap tanpa rim/exposure (qa-video BLACK false positive, tetap cek strip manual).
- **GLOBAL:** naskah tanpa blok Konteks di 3–15 dtk (Jawaban Pertama langsung), outro VO menyambung ke hook (loop); AUDIRA_OUTRO_TILE=off saat stills draf; logo outro brightness(0.96); render:final `--comp= --out=`; cek G18c + `node scripts/channel.mjs --check` sebelum juri.
