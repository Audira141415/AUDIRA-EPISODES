# Art Direction — Cara Kerja Antibiotik dan Kenapa Bakteri Semakin Kebal (`BEDAH`)

Style: PAPERWORLD

## Inti visual
Gaya "bedah": tiap benda penting dibelah dan diberi label yang menempel. Dua dunia: **mikro** (jaringan tubuh merah muda, bakteri, dinding sel) dan **lab** (bangku kayu, cawan petri, rak obat, wastafel). Kamera bergerak pelan dan selalu mendekati subjek.

## Lapisan (wajib di setiap frame)
- **FG:** debris jaringan dan butiran (Motes/Granules) yang buram oleh bokeh dan kena cahaya, memberi kedalaman.
- **MG:** subjek tajam (bakteri, dinding, cawan, rak) dengan rim light dan bayangan kontak.
- **BG:** lipatan jaringan bertekstur di kubah tertutup (mikro) atau dinding bata/plester bertekstur (lab). Tidak ada latar polos.

## Palet
- Jaringan: merah muda #E39A8E, lipatan #7E2F37.
- Bakteri biasa: biru #3E8FC4. Bakteri kebal: oranye #F08A2C (kulit bata). Mati: abu #8C7F78.
- Obat/penisilin: kapsul merah #D8452F + krem #F2ECE2. Plasmid: merah. Aksen label: amber #FFB23E.
- Overlay: plat rgba(12,18,26,0.88), teks putih, angka amber (kontras > 12:1).

## Material
Semua PBR bertekstur dari `kits/bedah/micro.ts` dan `tex.ts`: jaringan, kulit bakteri berstriasi, jaring peptidoglikan (dinding bata), gel sitoplasma, agar, kertas resep, foil blister, kayu, plester, ubin, lantai.

## Tipografi & overlay
- Plus Jakarta Sans 700/800. Kartu data di atas (top 250 px), label Pin 40 px di pita 620–1200 px, subtitle karaoke di y 1290 (plat gelap, kata aktif amber).
- Safe zone: 236 px atas dan 380 px bawah bersih dari teks.
- Tanpa ring HUD acak. Callout hanya kartu data dan Pin yang menunjuk benda nyata.

## Kamera
Spline per adegan, kecepatan ≤ 0.4 m/s, handheld halus, fokus bokeh selalu ke subjek. Potongan di batas adegan memakai dip gelap 0.08 s.

## Tokoh
Tidak ada tokoh di layar. Adegan 1928 diceritakan lewat benda: bangku lab, mikroskop, cawan petri berjamur. Model GLB dokter dicoba lalu dibuang karena pose-T dan bounding box skinned-nya membuat tokoh menutupi cawan dan terpotong tepi frame.
