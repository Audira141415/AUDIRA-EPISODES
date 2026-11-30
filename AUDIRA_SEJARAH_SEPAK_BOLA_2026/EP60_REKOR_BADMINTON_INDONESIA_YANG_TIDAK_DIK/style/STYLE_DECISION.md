# STYLE_DECISION — Rekor Badminton Indonesia yang Tidak Diketahui Banyak Orang (`EP60`)

Style: MARBLEMUSEUM

- **Tanggal:** `2026-11-30` (G21: ganti style setelah BATIKFORGE gagal juri 2 putaran)
- **engine:** remotion (Remotion 4 + R3F, tier hybrid: dunia 3D GLB + HUD/callout 2D)
- **Style terpilih:** `MARBLEMUSEUM`
- **Alasan (awam, terkait topik):** Rekor yang tidak dikejar negara lain paling pas dipajang seperti koleksi museum: 14 Piala Thomas berbaris di atas plinth marmer di bawah lampu sorot, Rudy Hartono, Susi Susanti, dan Alan Budikusuma sebagai prasasti batu dengan plakat kuningan, emas Barcelona 1992 di dalam vitrin.
- **Riwayat G21:** BATIKFORGE putaran 1 = 2.83, putaran 2 = 3.42 (< 3.5) lalu ganti style. Kesalahan yang tidak boleh diulang: lapangan hijau datar tanpa grading, latar kosong datar di belakang siluet, figur plastik menggumpal.
- **Alternatif ditolak:** `DATAPHYSICAL` (terbaca tapi dingin), `TOYDIORAMA` (dipakai EP57 seri ini). Style sesi saudara (VOXELVERSE, TIMEFORGE, TACTICBOARD, FILM16) tidak dipakai.
- **Cover topik:** `style/cover-topic.png` = still `BadmintonCover` (aula marmer, kok di plinth beludru, judul REKOR BADMINTON INDONESIA)
- **Skor tercatat:** belum (draf MARBLEMUSEUM menunggu juri buta)
- **approved:** `yes` (style dipilih AI tanpa gerbang, aturan 2026-11-23)

## Parameter
- finishProfile `APPLE_STUDIO_CLEAN`, exposure 0.82, envIntensity 0.35.
- Marmer #CFC6B4 dengan urat world-space (`makeMarbleMaterial`), emas `makeGiltMaterial`, lantai catur mengilap (`makeFloorTexture`, repeat 14), dinding oxblood + dado marmer + rel emas.
- Lampu tiap ruang: key hangat #FFD9A8 sudut sempit dengan bayangan + rim dingin #8FB4FF + wash hangat ke dinding.
- Hindari: lampu datar dari depan, latar kosong, objek utama terpotong, callout menutupi subjek.
