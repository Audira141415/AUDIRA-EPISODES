# Art Direction — Cara Kerja Face ID (`ULIK`)

Style: ULIK

## Idea
Satu take tanpa potong di kamar tidur malam hari: ponsel generik di tangan membuka kunci dalam gelap, kamera masuk ke poni layar, modul TrueDepth terbuka, titik inframerah jatuh di kepala manekin, lalu mundur ke vonis "seberapa aman".

## Look
- **Stage (dunia: kamar tidur, malam):** meja samping ranjang kayu jati hangat (y=0, 1 unit = 2 cm), dinding cat krem dengan lis kayu di bawah, jendela dengan hujan di kaca (sumber cahaya biru kota), lampu tidur bohlam kuning di kiri (key hangat). Prop 2–4: lampu tidur, buku tergeletak, gelas air, charger kabel melengkung. Tak satu pun lebih jenuh dari ponsel.
- **Stand-in wajah:** kepala manekin putih doff di rak dinding (alis, hidung, dagu terbaca, tanpa identitas), menghadap kamera. Dipakai untuk titik IR dan peta kedalaman. Tangan = bentuk kapsul halus satu warna kulit, tanpa wajah orang nyata.
- **Lighting:** exposure ≈ 1, warm grade `Post hd={{ split: warm, contrast: 0.3, rim }}`; lampu tidur key hangat + bounce jendela biru dingin; beat "tanpa lampu" (s4) lampu tidur dimatikan, adegan tetap terbaca lewat cahaya IR (diberi tint magenta-merah, tag ILUSTRASI: "inframerah tak terlihat mata, diwarnai").
- **Light by chapter:** hook gelap biru + glow layar; intip modul = rim hangat; peta kedalaman = gradien termal pada manekin; Secure Enclave = cahaya kuning aksen dari dalam chip; vonis = lampu tidur nyala lagi, hangat.

## Material
- **Ponsel (hero):** bodi aluminium satin abu tanpa merek, kaca layar hitam reflektif, poni lebar generik (bukan bentuk notch Apple persis). Casing atas bergeser (slide) untuk membuka modul.
- **Modul TrueDepth:** tiga silinder kecil berderet — flood illuminator (lensa susu buram), dot projector (lensa dengan pola kisi), kamera IR (lensa gelap dengan cincin). Permukaan potong rata non-metal abu muda (rough 0.55, metal 0). Ukuran diperbesar, tag "modul diperbesar".
- **Titik IR:** instanced dot di permukaan manekin (bukan partikel melayang), unlit `FX_LAYER`, merah-magenta.
- **Chip:** die silikon abu-hijau dengan pin, tutup terangkat; di dalam brankas kecil (Secure Enclave) pintu tertutup, aksen kuning.
- **Gembok (s7):** tiga gembok sederhana lathe, bar peluang di atasnya.

## Palet
Biru malam #1B2640, kayu hangat #8A5A36, krem dinding #E8DCC4, inframerah #E0336B (ILUSTRASI), aksen ciri dari seed (`src/ciri.json`).

## Tipografi
Plus Jakarta Sans 800 (judul header, kartu angka), JetBrains Mono 700 (kicker, pill, tag sumber). Font lokal OFL dari scaffold.

## Aturan penggambaran
Tanpa logo Apple, tanpa ponsel bermerek, tanpa wajah orang nyata. Nama produk hanya di VO dan kartu teks. Setiap angka punya tag sumber; ukuran yang dibesarkan diberi tag. Branding: kata AUDIRA di sticker charger/lampu + `AudiraSignature` + outro card 2–3 dtk.
