# Art Direction — Misteri Tidur: Kenapa Semua Makhluk Hidup Harus Tidur (`PLUSHFORGE`)

Style: PLUSHFORGE  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

## Idea
Satu kamar tidur anak di malam hari, dilihat dari ukuran boneka. Setiap bab adalah "stasiun" di atas kasur besar berselimut perca. Semua makhluk (ubur-ubur, Hydra, tikus, burung, otak) dijahit sebagai boneka kain yang ikut bersiap tidur.

## Look
- **Stage:** kasur besar dengan selimut perca (kit `quiltPoint`), headboard beludru ungu, dinding plum bergaris `#2C2336`, lampu peri hangat di belakang, jendela bulan biru. Lantai kayu gelap `#4A2F24` di luar kasur.
- **Stations:** c00/c02 = mangkuk kaca di meja samping (ubur-ubur plush di air biru tua); c01/c07 = bantal + anak di balik selimut (GLB `kid-in-a-bedsheet`); c03 = kotak sepatu "lab" dengan jam weker felt; c04 = dahan di headboard, burung hantu plush; c05/c06 = bantal-otak plush raksasa (dua belahan dijahit) di tengah selimut.
- **Lighting:** key lampu meja `#FFD6A6` dari kiri-depan, rim bulan `#9FB6FF` dari belakang supaya bulu plush berkilau, fill `#C9D3FF` rendah. HDRI warmStudio, envIntensity 0.35, exposure 0.85, finish APPLE_STUDIO_CLEAN, AO aktif.
- **Cahaya per bab:** c00 hook gelap biru + glow ubur-ubur; c01 hangat lampu meja; c02 siang (key kuning) ke malam (rim biru dominan); c03 netral karton, sedikit dingin, tidak seram; c04 bulan kuat + bayangan pemangsa ungu di dinding; c05 cyan lembut dari aliran cairan; c06 proyektor hangat (film ingatan); c07 sunrise emas lembut + outro.

## Materials
- **Ubur-ubur (GLB `moon-jellyfish-0fa43c`):** material ditimpa `plushMaps('lilac')` + sheen pucat, opacity 0.92, emissive biru tipis; tentakel jadi pita felt.
- **Tikus (GLB `rat-base`):** `plushMaps('snow')`, telinga felt pink, mata kancing; hanya lesu (kepala menunduk, kelopak bordir turun), tanpa luka.
- **Burung hantu (GLB `owl-base`):** `plushMaps('honey')`, satu mata kancing terbuka, satu mata bordir garis (tidur).
- **Bantal-otak:** prosedural `seamSphere` dua belahan, plush rose dengan jahitan lekuk. c04: kiri glow kuning (terjaga), kanan redup biru (tidur). c05: celah antar "sel" pompom melebar, aliran benang biru membawa manik abu (limbah) keluar.
- **Detail close-up:** jarum + gulungan benang, kancing lepas, jam weker felt, label kain krem, tanda tanya bordir emas di atas ubur-ubur.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| primary | #F2C35C | bordir emas: tanda tanya, angka HUD, bantal AUDIRA |
| secondary | #9FB6FF | rim bulan, malam, aliran cairan otak |
| accent | #C9403A | judul label kain, highlight angka penting |
| bg | #1B1622 | latar kamar plum gelap |
| plushLilac | #E6DDEC | ubur-ubur |
| plushHoney | #B47A45 | burung hantu, maskot beruang |
| label | rgba(250,241,226,0.92) | pelat label kain HUD |

## Typography (font kit PLUSHFORGE, bundled)
- **Chapter card:** label kain krem dijahit, 54 px, weight 800, teks `#3A2A3E`, border putus-putus `#C9403A`, mulai y = 262 px.
- **Callout:** pelat felt bulat, angka 120–150 px emas bordir (`2017`, `11–32 HARI`, `60%`, `2013`, `2008`, `9–11 JAM`), label 40 px.
- **Caption 9:16:** karaoke y = 1300, 64 px, kata aktif `#F2C35C`, outline gelap 6 px.

## Depiction rules
- Tanpa orang nyata dan tanpa wajah peneliti; Cirelli & Tononi hanya teks kutipan di kertas.
- Tikus kurang tidur digambarkan lesu dan mengantuk: tanpa darah, luka, kematian, atau jarum ke hewan.
- Wajah hewan selalu boneka (mata kancing, mulut bordir), bukan realistis.
- AUDIRA di dunia 3D: bordir satin di bantal depan (c01, c07) + label "AUDIRA SAINS" di kotak lab c03.
