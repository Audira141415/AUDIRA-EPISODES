# Art Direction — Cara Kerja CRISPR (`SCALEFORGE`)

Style: SCALEFORGE  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

## Idea
Satu perjalanan ukuran "powers of ten" ke dalam tubuh: manusia 10⁰ m, sel 10⁻⁵ m, bakteri 10⁻⁶ m, heliks DNA 10⁻⁹ m, Cas9 memotong, sel menyambung, lalu kembali ke manusia. Setiap beat diukur: braket oranye + label 10ⁿ m + gauge log di kanan atas.

## Look
- **Stage:** studio ukur putih-hangat (#F2F4F7 ke #D9E0EA) untuk skala manusia; skala mikro = gradien dalam (biru tinta #12305A di atas ke #03050B di bawah) dengan cahaya oranye/teal dari belakang. Tidak ada latar datar: selalu sfera gradien + kabut warna latar.
- **Floors and stations:** lantai studio penangkap bayangan (manusia, lab, kembar, penutup); skala mikro tanpa lantai, kedalaman dari kabut + partikel jauh (BG), subjek (MG), serpih buram dekat kamera (FG).
- **Lighting:** key directional rendah hangat #FFF1DC (bayangan tajam), rim dingin #3AA8FF dari belakang, fill rendah. Finish APPLE_STUDIO_CLEAN, exposure 1, envIntensity 0.55.
- **Light by chapter:** c00 studio putih lalu sel/DNA biru dalam; c01 bakteri hijau-amber dengan rim teal; c02 lab hangat siang; c03 Cas9 key oranye keras + rim biru; c04 perbaikan hijau lembut; c05 medali emas lalu pembuluh merah-hangat; c06 kembar di spotlight pucat, larangan merah; c07 fajar emas hangat.

## Materials
- **Heliks DNA:** tulang punggung tube clearcoat biru-abu (roughness 0.35), pasangan basa kapsul empat warna, satu basa salah merah emisif.
- **Cas9:** empat domain berbeda (REC ungu satin, NUC teal, HNH oranye metalik, RuvC biru tua), permukaan bump prosedural, RNA pemandu = tube oranye menyala, bukan gumpalan putih.
- **Bakteri / fag:** kapsul bump hijau-amber semi-transmisi (rough 0.5); fag kepala ikosahedron metalik + ekor bergaris + kaki.
- **Sel darah:** cakram bikonkaf (lathe) merah satin vs bulan sabit merah tua kasar.
- **GLB:** manusia, ilmuwan, anak kembar dari katalog lokal (material asli, tanpa close-up wajah).
- **Close-up detail:** ujung potong DNA, ligase hijau, cetakan DNA hijau, medali emas.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| accent | #FF6B2C | braket ukur, label 10ⁿ, gauge aktif |
| accentCool | #3AA8FF | rim, garis penunjuk sekunder |
| studio | #F2F4F7 | latar skala manusia |
| space | #03050B | dasar gradien mikro |
| ink / inkLight | #141A22 / #E8EEF6 | teks di terang / gelap |
| alert | #EF4444 | huruf salah, potong, larangan |
| fix | #34D399 | cocok, sambungan, cetakan |

## Typography (Manrope, bundled)
Judul kinetik putih tebal 900 di pelat kaca gelap rgba(9,14,24,0.86); angka ukur oranye; sub-label minimal 36 px; subtitle karaoke y=1300.

## Depiction rules
- Satu subjek minimal 30% lebar frame per beat, satu kartu HUD di sampingnya + garis penunjuk ke subjek.
- Tanpa wajah orang nyata (Charpentier, Doudna, kembar 2018 = figur GLB generik tanpa close-up wajah).
- Points/LineSegments/kubus polos dilarang sebagai visual utama; molekul = mesh PBR prosedural.
- Area aman: atas 236 px bersih, bawah 380 px bersih, tidak ada panel di jangkar watermark.
