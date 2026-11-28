# Art Direction — Kenapa Kita Lupa Mimpi Begitu Bangun Tidur (`FELTCRAFT`)

Style: FELTCRAFT

## Idea
Satu dunia tidur dari kain flanel di atas meja kerajinan: kamar Kopi si rubah wol adalah pusatnya, dan tiap babak membuka "set" flanel baru (otak berlaci, kota malam, jendela berembun, kasur kembar, sarang tikus, pamidangan sulam) sebelum kembali ke kamar di pagi hari. Mimpi selalu tampil sebagai gelembung wol yang bisa terurai jadi benang, jadi "lupa" terlihat sebagai benang yang lepas.

## Look
- **Stage:** meja kerajinan kayu muda dengan alas felt oatmeal `#C8B48A`; tiap set berdiri di atas papan felt berbingkai jahitan feston krem. Backdrop dinding kertas/felt bertekstur wol skala besar.
- **Floors and stations:** kamar (lantai felt oatmeal + karpet bulat ber-running stitch), otak (felt merah muda `#E8A0A8` berjahit alur), kota malam (bukit felt biru-ungu + rumah felt), jendela berembun (bingkai kayu spool), dua kasur (selimut patchwork), sarang tikus (benang cokelat melingkar), pamidangan (ring kayu + kain linen).
- **Lighting:** hemisphere `#D7E8FF` / `#E8C99A` 0.9; key directional [3.5, 5.5, 4.5] 2.1 `#FFE4BC` castShadow (2048, radius 5); rim [-3, 3, -4] 1.2 `#FFD2A0`; point hangat dekat subjek 2.2. Finish `DOCUMENTARY_WARM`, exposure 0.82, envIntensity 0.25, AO on, tanpa hdri.
- **Light by chapter:**
  - c00 hook: fajar pucat dari jendela (key dari kiri, sedikit biru) + lampu tidur hangat; gelembung mimpi bercahaya lembut.
  - c01 otak: hangat merah muda, spot di laci "INGATAN PANJANG".
  - c02 kota malam: backdrop biru-ungu MENENGAH `#7B78C4` (bukan navy), jendela rumah kuning hangat, bulan kancing emas sebagai key.
  - c03 jendela berembun: abu-biru lembut, satu raking light samping supaya serat terlihat.
  - c04 kasur kembar: lampu tidur kiri lebih terang (Kopi terjaga), kanan redup.
  - c05 tikus: hangat cokelat, kancing hipotalamus emissive kuning 0.4.
  - c06 pamidangan: raking rendah samping (bukan top-down datar), hemisphere 0.45.
  - c07 payoff: golden morning penuh, key emas dari jendela.
  - c08 outro: transisi pagi→malam di jendela, lampu tidur menyala lagi.

## Materials
- **Kopi (WoolFox3D):** felt oranye `#E37A2E` + krem, fuzz shells 2–3, mata manik glossy, topi tidur felt teal `#3E9C95` dengan pompom.
- **Gelembung mimpi:** bola wol krem tembus sedikit (felt + fuzz 1 shell) berisi figur felt mini (ikan terbang biru, awan pompom); saat lupa, permukaan terurai jadi `plyMaterial` benang yang melayang.
- **Otak flanel:** felt merah muda dengan alur dijahit benang rust `#B5532F`; laci dari papan spool kayu (roughness 0.55 clearcoat 0.3) berlabel jahit.
- **Jam dinding:** GLB `wall-clock-0c555c` dengan material diganti felt krem + jarum kayu jarum rajut; angka sebagai cross-stitch.
- **Kaca berembun:** panel flanel opak abu-biru `#B9C8D6` dengan bercak lebih terang (bukan lembar transparan besar), bingkai kayu; usapan = jejak lebih gelap yang memperlihatkan gambar.
- **Tikus:** felt abu `#9A9AA6` + telinga merah muda, fuzz 2 shells; kepala cutaway felt menampilkan kancing hipotalamus dan kuda laut hipokampus felt hijau-teal.
- **Jaring saraf:** benang `plyMaterial` tebal (tube heliks) di ring sulam kayu, latar linen krem bertekstur.
- **Close-up detail:** jahitan feston pada tepi selimut, kancing bulan, label jahit "AUDIRA" di sampul buku mimpi, simpul benang yang lepas.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| primary | #E37A2E | Kopi, aksen hangat |
| secondary | #7B78C4 | langit malam felt (menengah, bukan navy) |
| accent | #F2B53B | bulan/matahari kancing, kancing hipotalamus, angka HUD |
| dream | #FFF6E3 | gelembung mimpi wol krem |
| brain | #E8A0A8 | otak flanel |
| bg | #BFD9E6 | backdrop felt siang |
| ink | #4A2E1E | teks HUD di pelat kertas krem `#FFF7E8` |
| label | #C9563A | label aksen pendek (DUGAAN, BELUM TERBUKTI) |

## Typography (Georgia serif + Courier New, bundled sistem)
- **Chapter card:** Georgia italic 64 px, ink di pelat kertas krem berjahit, maks 6 kata.
- **Callout:** `<SafeLabel>` ≥ 44 px, angka hero 120–160 px (±2 MENIT, 18 vs 18, 2019, 1983), count-up mendarat ≥ 0,3 dtk sebelum VO menyebutnya.
- **Caption 9:16:** karaoke y ≈ 1300, 54 px Georgia bold, kata aktif `#C9563A`, bounce ≤ 1.04, jarak kata ≥ 0,4em; Kopi tidak boleh masuk pita 1280–1470.
- **Caption 16:9:** tidak diproduksi (short only).

## Depiction rules
- Tanpa wajah manusia nyata: tokoh = Kopi (maskot rubah wol kit) dan rubah/tikus flanel.
- Crick & Mitchison hanya kartu nama teks, tanpa foto atau potret.
- Tikus tampil sebagai boneka flanel tidur tenang; tidak ada adegan eksperimen, alat suntik, atau hewan disakiti.
- Otak tampil sebagai benda flanel lucu, bukan organ berdaging.
- AUDIRA di dunia 3D: jahitan "AUDIRA" di sampul buku mimpi (c07) dan label kecil "AUDIRA SAINS" di laci otak (c01).
