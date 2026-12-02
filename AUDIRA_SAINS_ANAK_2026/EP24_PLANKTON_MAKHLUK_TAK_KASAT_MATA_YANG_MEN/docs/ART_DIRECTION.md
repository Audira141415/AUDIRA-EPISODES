# Art Direction — Plankton: Makhluk Tak Kasat Mata (`GLASSCRAFT`)

Style: GLASSCRAFT  <!-- G21 -->

## Idea
Satu tetes air laut yang menjadi galeri kaca raksasa: kamera menyelam dari pantai ke dalam tetes, dan setiap bab adalah "vitrin" kaca yang memamerkan satu sisi kehidupan plankton, lalu mundur lagi ke Bumi dari orbit.

## Look
- **Stage:** ruang air laut dalam biru-teal (`#04161f` ke `#0a3a4a`), lantai obsidian bermirror diganti dasar laut gelap memantul; kabut biru volumetrik, sinar matahari (god rays) dari atas.
- **Floors and stations:** tiap bab berdiri di cakram kaca melayang (pedestal kaca frosted) dengan label pill HUD; jarak antar stasiun ditempuh kamera spline menyelam.
- **Lighting:** key directional hangat dari atas (matahari menembus air) 2.8, rim cyan kiri + rim magenta/emerald kanan; backplate cahaya berwarna di belakang tiap sel hero; HDRI studio envIntensity 0.55.
- **Light by chapter:** c00 pantai siang hangat → tetes air kaustik; c01 laut terbuka biru terang; c02 sinar matahari tembus kuat, aksen emerald (klorofil); c03 galeri gelap ber-backplate cyan/amber (mikroskop); c04 dingin magenta, mikro; c05 biru dalam dengan siluet paus besar; c06 globe orbit bercahaya; c07 laut bercahaya hijau-biru dari orbit, hangat ke outro.

## Materials
- **Sel fitoplankton (hero):** bola/kapsul kaca transmissive (transmission 0.92, IOR 1.46, thickness 1.0), inti kloroplas emerald semi-emisif di dalam, permukaan sedikit normal noise.
- **Diatom:** cakram/elips kaca silika dengan pola pori radial (geometri lathe + lubang instanced), clearcoat 1, kilap tepi cyan.
- **Kokolitofor:** bola inti ditutup keping kapur (coccolith) instanced — material putih susu matte-satin (roughness 0.45) agar kontras dengan kaca.
- **Prochlorococcus:** bola kaca mungil hijau, dengan penggaris skala kaca.
- **Krill & paus biru:** krill GLB/mesh kustom kaca amber; paus biru siluet kaca besar biru (GLB bila ada di katalog, kalau tidak mesh kustom lathe), bukan Points.
- **Globe Bumi:** bola kaca dengan laut emerald bercahaya dan daratan frosted.
- **Close-up detail:** gelembung O₂ (droplet kaca), panah CO₂ prism bevel, timbangan kaca, tetes air.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| primary | #00f2fe | rim kiri, HUD, air terang |
| secondary | #43e97b | klorofil, oksigen, angka positif |
| accent | #f6d365 | matahari, krill, angka tahun |
| bg | #04161f | laut dalam / void |

## Typography (Inter/Montserrat bundled kit)
- **Chapter card:** 64 px, 800, tracking 0.02em, pill frosted.
- **Callout:** angka 120–160 px 900 di kartu kaca frosted (blur 20 px, border putih 20%), label 40 px.
- **Caption 9:16:** 58 px, kata aktif cyan `#00f2fe`, bounce kecil, y=1300.
- **Caption 16:9:** tidak dipakai (short only).

## Depiction rules
- Tidak menampilkan wajah orang nyata; hook pantai cukup siluet/tangan anak dan tetes air.
- Data angka hanya yang ada di SOURCE_REGISTER (1986, s.d. 20% Prochlorococcus/NOAA, ±50% oksigen dari laut, 6 ton krill/hari).
- AUDIRA muncul sekali di dunia 3D: diukir di pedestal kaca stasiun c03 (galeri mikroskop), plus AudiraSignature dan outro card.
