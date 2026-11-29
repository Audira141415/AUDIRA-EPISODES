# Art Direction — Cara Kerja Antibiotik dan Kenapa Bakteri Semakin Kebal (`NEKAT`)

Style: NEKAT

## Idea
Satu meja lab mainan clay raksasa tempat "tantangan NEKAT": Dokter Rara (clay, jas lab) mencoba membasmi bakteri; tiap percobaan sebagian bakteri selamat dan counter BAKTERI KEBAL ×N melompat. Semua adegan adalah pulau-pulau di meja lab yang sama.

## Look
- **Stage:** meja lab clay krem-mint (#EAF4EC) berkaki clay tebal, dinding lab gradien mint→krem, fog lembut jauh.
- **Stations:** S1 cawan petri raksasa (kaca bening tebal, agar kuning), S2 penampang dinding sel = tembok bata clay ungu muda, S3 lapangan koloni (karpet agar dengan ratusan bakteri), S4 jembatan plasmid antar dua bakteri besar, S5 papan data clay (kotak 6 bakteri), S6 panggung tameng + wastafel GLB.
- **Lighting:** key hangat #FFE9C8 kiri atas, castShadow lembut, fill mint, rim putih untuk siluet clay, envIntensity 0.35, exposure 0.95, ACES, AO.
- **Light by chapter:** hook gelap teal + spotlight ke bakteri; c01–c03 terang siang lab; c04–c05 hangat-oranye saat mutan menang; c06 dingin biru data; c07 keemasan optimis.

## Materials
- **Bakteri (pest):** gumpalan clay kapsul biru #4F8EF7, roughness 0.85, sheen tipis, mata titik besar, flagela clay; mutan oranye #FF8A2B dengan "helm" kecil (tanda kebal).
- **Dokter Rara (hero):** karakter mitten clay ala kit (kepala bulat, jas putih, stetoskop), mata titik kartun, bukan orang nyata. GLB `doctor-d49de0` (Point/Cheer) hanya di payoff bila menyatu dengan look clay.
- **Kapsul antibiotik:** clay dua warna merah-putih, clearcoat 0.3; molekul penisilin = cincin clay kuning.
- **Detail:** bata clay bertekstur sidik jari, cincin plasmid DNA hijau, enzim gunting clay, tameng clay, wastafel `scrub-sink-station-3cefec`.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| primary | #4F8EF7 | bakteri biasa |
| secondary | #FF8A2B | bakteri kebal, kata bintang caption, tag ×N |
| accent | #E2574C | kapsul obat, callout bahaya |
| bg | #EAF4EC | meja/dinding lab krem-mint |

## Typography (Lilita One + Plus Jakarta Sans, bundled)
- **Chip LEVEL / chapter card:** Lilita One 64 px, outline 8 px gelap, pill oranye.
- **Callout:** Lilita One 96–140 px untuk angka (1,27 JUTA, 1928, 1945, 1 DARI 6, 2023), kartu clay putih sudut bulat.
- **Caption 9:16:** karaoke y 1300, Lilita 60 px putih outline, kata aktif #FF8A2B, bounce kecil.
- **Counter:** kanan atas di bawah safe zone 236 px: "BAKTERI KEBAL" + angka + tag ×N pop.

## Depiction rules
- Tidak ada wajah orang nyata; Fleming = siluet clay tanpa wajah + name plate.
- Tidak ada darah, luka, atau pasien sakit; bahaya lewat counter dan warna oranye.
- Pesan aman: antibiotik hanya dengan resep dokter; tidak menyebut dosis/merek.
- AUDIRA di dunia 3D: label "AUDIRA LAB" di botol dan papan data, plus outro card.
