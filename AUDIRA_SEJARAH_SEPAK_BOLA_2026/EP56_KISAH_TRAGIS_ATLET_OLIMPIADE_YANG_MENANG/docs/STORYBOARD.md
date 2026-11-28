# STORYBOARD — Kisah Tragis Atlet Olimpiade yang Menang tapi Tidak Pernah Diakui Negaranya (`EP56`)

Style: BRONZEFORGE  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

> VO terkunci 87.11 s (Cartesia), film 90.2 s (outro 3.0 s). Potongan dari `project/src/scenes/ep56/timing.ts` CUTS = [0, 5.4, 17.6, 29.8, 37.3, 49.4, 64.5, 82.0, 90.2]. Kamera Hermite (`rig.ts`, fov 38) bergerak terus. Komposisi: `EP56Preview` (540x960@30), `EP56Final` (1080x1920@60), `EP56Cover`.

**World layout:**
- **Main stage:** 8 set perunggu di atas lantai granit, set ke-i di x = i·100. Hanya set aktif yang dipasang.
- **Chapter stations:** S0 podium + bendera, S1 lintasan, S2 globe + bibit ek, S3 pelat koran, S4 palang medali + lift, S5 podium 1968 + kursi, S6 rel tahun + obor + palu, S7 plinth AUDIRA.
- **Between stations:** potong keras di batas beat. Arah gerak kamera disambung antar set.
- **Station visibility:** `sceneAt(t)` memasang satu set per rentang CUTS.

**Planes in every shot:**
- **BG:** latar umber hangat #4A3628 dan HDRI warmStudio (envIntensity 1.15, exposure 1.15).
- **MG:** figur perunggu anonim (GLB outfield-player, tanpa wajah), blok granit (Plinth3D/Stone), dan props GLB.
- **FG:** gawang, tiang, palang, rel. Semua dekat kamera.
- **HUD:** tag chapter "01 · BENDERA ASING" sampai "08 · MEDALI ABADI", chip ikon (min 128 px), kartu angka (tepi merah untuk fakta tragis), YearRail 1976/1988/2012.
- **Subtitles:** karaoke di y 1300, kata aktif berwarna emas #E2A15C di plat gelap. Area 236 px atas dan 380 px bawah dibiarkan kosong.

| # | Time (VO locked) | Set | Aksi visual (mute-readable) | Gerak kamera | Audio |
|---|---|---|---|---|---|
| c00 Hook | 0:00.0–0:05.4 | podium granit, figur juara, tiang + bendera kain | figur menunduk, bendera asing naik ke puncak tiang | orbit pelan naik dari figur ke bendera | langkah, kibar kain, pad |
| c01 Context | 0:05.4–0:17.6 | lintasan atletik, pelari, tiang finis + pita, 2 gawang GLB | pelari mendekat lalu memutus pita (12.54 s); kartu BERLIN 1936 · 2:29:19 | kejar dari samping, sapu ke depan finis | langkah, pita putus, sorak |
| c02 Development | 0:17.6–0:29.8 | globe GLB di blok granit, pot perunggu, bibit ek GLB | globe berubah verdigris (20.0 s), bibit ek tumbuh (25.6–28.8 s); chip BENDERA DITUTUP BIBIT EK | dolly masuk ke globe, turun ke pot | dentang logam, riser |
| c03 Explanation | 0:29.8–0:37.3 | pelat koran "HARIAN · 1936", kotak koran GLB | cakram merah mengecil, goresan muncul, pelat meredup (34.6 s); kartu 9 bulan · 8 wartawan ditangkap | top-down dekat, lalu mundur | goresan, stempel |
| c04 Explanation | 0:37.3–0:49.4 | palang, 4 medali emas, pintu lift kuningan GLB, telegram | medali jatuh (38.0/41.16/41.5/41.85 s), lift menyala, telegram jatuh (46.3–48.9 s); chip LEWAT LIFT BARANG | sapu kiri ke kanan dari medali ke lift | denting medali, lift, kertas |
| c05 Climax | 0:49.4–1:04.5 | podium 1968 tiga figur, lencana, kursi makan GLB | lencana di figur perak menyala (55.6 s), lampu sorot ke kursi kosong (59.3 s); kartu 1968 · PERAK | orbit belakang ke depan, dekat figur perak, geser ke kursi | denting lencana, kerumunan |
| c06 Resolution | 1:04.5–1:22.0 | rel plakat 1976/1988/2012, bintang emas, obor GLB, palu | bintang berputar, obor menyala (71.1 s), palu mengetuk (75.6–75.95 s), YearRail menyala satu per satu | travelling kiri ke kanan sepanjang rel | whoosh obor, ketukan palu |
| c07 CTA | 1:22.0–1:30.2 | Plinth3D + plakat AUDIRA, 3 medali | patina memudar, medali kembali emas/perak/perunggu (82.5–84 s), lalu outro card (87.2 s) | dekat ke plakat AUDIRA, lalu mundur lebar | shimmer, brand sting |

GLB (`project/public/models/ep56`): outfield-player-2b742a, athletics-hurdle-164f6f, classroom-globe-16a96e, broadleaf-oak-997c22, newspaper-box-3f2c0e, brass-lift-door-bay-df3182, dining-chair-530532, pitch-torch-79d752.
SFX: `project/sfx/cues/ep56.py` membuat `project/public/audio/sfx.wav` (42 cue, -28.5 LUFS).
