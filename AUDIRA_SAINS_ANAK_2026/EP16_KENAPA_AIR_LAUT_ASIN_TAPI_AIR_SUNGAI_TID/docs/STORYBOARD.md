# STORYBOARD — Kenapa Air Laut Asin tapi Air Sungai Tidak (`EP16`)

Style: FELTCRAFT  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

> Waktu di bawah = estimasi dari naskah 198 kata. Di tahap 6 semua potongan digeser ke detik VO Cartesia (Audio Master Clock). Kamera bergerak kontinu (Anti-PPT). Multi-plane BG / MG / FG / HUD / caption.

**World layout:**
- **Main stage:** satu meja jahit dengan diorama memanjang kiri→kanan: gunung batu (x −8), lembah sungai (x −3…+2), muara + dermaga mini (x +3), laut (x +4…+10). Penampang dasar laut = potongan kue di bawah laut (y −2…−4), terlihat saat kamera turun di depan "kaca" potongan.
- **Chapter stations:** S2 lereng batu (kiri atas), S3 lembah sungai (tengah), S4–S5 permukaan laut (kanan), S6 penampang dasar laut (kanan bawah), S7 meja data (pulau kecil terpisah di depan meja, z +4), S8 panorama.
- **Between stations:** kamera mengikuti manik garam (carrier element) kiri→kanan sepanjang sungai; turun menembus permukaan laut ke penampang; naik keluar ke panorama. Arah gerak konsisten kiri→kanan (vector law).
- **Station visibility:** semua station tinggal di satu dunia; station yang tidak dibidik di-cull per waktu (`t`) untuk performa, tapi tidak pernah hilang di dalam frame.

**Planes in every shot:**
- **BG:** backdrop langit flanel + awan pompom di benang (bawah laut: backdrop biru-ungu menengah).
- **MG:** set piece station (batu / sungai / laut / cerobong / timbangan).
- **FG:** notions kit (gulungan benang + jarum rajut, spool kayu, bunga pompom) di tepi bawah, atau tetes kaca / kapas uap dekat lensa.
- **HUD:** judul hook, kartu callout felt-paper, counter putaran.
- **Subtitles:** karaoke y 1300, 56–64 px, kata aktif `#C9563A`.

| # | Time (VO locked) | Set | Aksi visual (mute-readable) | Gerak kamera | Audio |
|---|---|---|---|---|---|
| 1 | 0,0–3,0 | Panorama diorama (hook) | Frame 0: sungai benang turun ke laut, judul "KENAPA LAUT ASIN?" sudah terbaca; Kopi menyesap gelas air laut lalu mengernyit (pose on twos) | Push-in pelan 3/4 tinggi, target Kopi + gelas | pop judul di frame 0; sip SFX; "bleh" whoosh kecil |
| 2 | 3,0–15,0 | Lereng batu hujan | (a) awan pompom menghujani lereng batu abu; (b) close-up tetes kaca menghantam batu, retak jahitan menjalar; (c) manik putih lepas dari batu, larut ke genangan. Callout "HUJAN SEDIKIT ASAM" lalu "ION" | Crane turun dari awan ke batu (3–7), macro dolly ke retak (7–11), tilt ikuti manik ke genangan (11–15) | whoosh tiap potongan; rintik hujan; crack kecil saat retak; pop callout ×2 |
| 3 | 15,0–27,0 | Lembah sungai | Sungai benang membawa 6–8 manik hanyut; gelas air sungai di tepian dengan 3 manik saja. Callout "< 1.000 ppm" + "air sungai = sedikit garam" | Tracking samping kiri→kanan mengikuti manik (side), berhenti lembut di gelas | arus air lembut; whoosh masuk; pop callout |
| 4 | 27,0–40,0 | Permukaan laut | Matahari kancing memanas; kapas uap naik dari laut ke awan; manik garam tertinggal di laut (uap tanpa manik). Callout "AIR MENGUAP, GARAM TERTINGGAL"; awan menghujani gunung lagi di BG | Low angle di permukaan laut, tilt naik ikuti uap, lalu pan ke awan dan kembali | whoosh; desis uap; pop callout |
| 5 | 40,0–48,0 | Laut (siklus) | Panah jahitan siklus berputar di atas diorama; tumpukan manik di laut naik setiap putaran; counter "PUTARAN ×1 ×2 ×3 …" | Aerial top-down 3/4 orbit pelan | tik counter tiap putaran; riser kecil mulai |
| 6 | 48,0–56,0 | Penampang dasar laut | Retakan dasar laut, magma oranye bercahaya, cerobong menyemburkan kapas abu + manik. Callout "CEROBONG PANAS DASAR LAUT" | Dive menembus permukaan laut ke penampang, push ke cerobong | whoosh dive (bubble); gemuruh rendah magma; pop callout |
| 7 | 56,0–70,0 | Meja data | Timbangan spool: 1 kg air laut (toples) ↔ gundukan 35 g manik; count-up "35 g / kg" (3,5%); lalu pai jahitan terisi 85% "natrium + klorida", sisanya magnesium, sulfat, lainnya; Kopi menunjuk sendok garam dapur | Push-in frontal ke timbangan (56–63), crane ke pai di meja (63–70) | whoosh; count-up tick mendarat sebelum "tiga puluh lima"; pop pai; ding garam dapur |
| 8 | 70,0–84,0 | Panorama sunrise (payoff) | Kamera naik melihat seluruh perjalanan: gunung → sungai → muara → laut; manik bercahaya mengalir sebagai barisan kurir; papan "AUDIRA SAINS" di dermaga | Crane naik + pull-back besar (aerial), golden hour | riser selesai → IMPACT payoff di "kurir kecil"; ambience laut |
| 9 | 84,0–90,0 | Tepi sungai → outro | Kopi melambai di tepi sungai yang mengalir ke laut (loop ke frame 0); 2–3 dtk terakhir `<AudiraOutro code="SAINS">` | Push-in pelan ke Kopi, cut ke outro | whoosh outro; jingle outro |

## Cover topik
Frame hook (row 1) di detik ±1,2 dirender 1080×1920 sebagai `style/cover-topic.png` di Sesi B (framing dicatat di `style/cover.json`). Varian A/B: (A) panorama + Kopi mengernyit, (B) close-up gelas air laut dengan manik di depan sungai.

## Catatan kontinuitas
- Carrier element = manik garam putih: selalu bergerak kiri→kanan sampai laut, lalu turun ke dasar, lalu naik di payoff.
- Objek yang masuk dari samping wajib terlihat di frame pertama adegannya (pelajaran EP11); cek still di detik awal tiap adegan, bukan hanya tengah.
- Kopi tidak masuk pita karaoke y 1280–1470 (kaki di y ≈ 1235).
- Lebar frame 9:16 hanya 0,56× tinggi: hitung lebar objek sebelum menaruhnya (laut, matahari, timbangan tidak terpotong tepi).
