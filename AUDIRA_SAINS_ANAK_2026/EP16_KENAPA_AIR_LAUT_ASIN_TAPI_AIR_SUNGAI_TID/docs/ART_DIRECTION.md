# Art Direction — Kenapa Air Laut Asin tapi Air Sungai Tidak (`FELTCRAFT`)

Style: FELTCRAFT  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

## Idea
Satu meja jahit raksasa berisi diorama flanel "perjalanan garam": gunung batu di kiri, sungai benang biru berkelok di tengah, laut flanel di kanan dengan penampang dasar laut di bawahnya. Butir garam = manik putih kecil yang bisa diikuti mata dari batu, lewat sungai, sampai menumpuk di laut. Kopi si rubah wol menjadi pemandu.

## Look
- **Stage:** alas flanel oatmeal `#C8B48A` dengan blanket stitch krem di tepinya; backdrop langit felt biru muda `#BFD9E6` tekstur wol skala besar (repeat 2–4, bumpScale 2.5) + awan pompom Fuzzy di benang. Kabut hangat tipis untuk memisahkan lapisan jauh.
- **Floors and stations:** 
  - S1 Hook: panorama diorama utuh (bukit → sungai → laut), dua gelas kaca kecil di FG.
  - S2 Lereng batu: bukit flanel abu `#9A9690` dengan "batu" pompom felt padat bertekstur, retak = jahitan running stitch karat.
  - S3 Lembah sungai: sungai = pita benang biru `plyMaterial` tebal (tube heliks), tepian bukit hijau kit, batu kerikil manik.
  - S4/S5 Laut: permukaan laut flanel biru-teal `#3E8FA8` bergelombang (heightfield lembut, felt), matahari kancing, kapas uap, awan pompom.
  - S6 Penampang dasar laut: potongan kue lapis flanel (air teal di atas, dasar coklat, lapisan magma merah-oranye `#E2572B` emissive di bawah), cerobong felt coklat gelap dengan kapas abu mengepul.
  - S7 Data: timbangan kayu spool + toples kaca; diagram pai flanel jahitan.
  - S8 Payoff/outro: diorama utuh, matahari kancing rendah (sunrise), manik garam bercahaya mengalir.
- **Lighting:** `<Finish profile="DOCUMENTARY_WARM" exposure={0.82} envIntensity={0.25} ao />`. Key hangat `#FFE4BC` castShadow (soft), rim hangat dari belakang untuk fuzz, hemisphere `#D7E8FF`/`#E8C99A` 0.45, point hangat dekat subjek.
- **Light by chapter:**
  - Hook: siang cerah hangat, key 3/4 depan.
  - Lereng hujan: sedikit mendung (key turun 20%, langit flanel abu-biru `#A9BFCB`), tetes kaca berkilau dari rim.
  - Sungai: siang, raking samping rendah supaya serat benang terbaca.
  - Laut + uap: matahari kancing jadi sumber utama, kuning hangat.
  - Dasar laut: backdrop biru-ungu menengah `#4A5296` (bukan navy), magma = sumber cahaya oranye hangat + rim biru lembut. Tidak gelap total.
  - Data: studio meja jahit, key hangat lembut.
  - Payoff: golden sunrise, key rendah oranye `#FFB870`, bayangan panjang.

## Materials
- **Batu (hero S2):** `feltMaterial` abu + `<Fuzzy shells={2}>`, bumpScale 2.5; retak = tube benang karat `#B5532F`.
- **Sungai benang (hero S3):** `plyMaterial` biru `#5DA9D6`, tube heliks tebal r 0.06–0.09, alur pilin terlihat; arus = UV scroll pelan pada tekstur ply.
- **Laut (hero S4/S5):** `feltMaterial` teal repeat 3, gelombang heightfield lembut 2 frekuensi, sheen tinggi; buih = pompom putih kecil.
- **Ion / garam (manik):** `beadMaterial` putih susu `#F6F3EC` roughness 0.25 clearcoat 0.5, r 0.035–0.05; satu-satunya objek berkilau kecil di dunia (selain mata Kopi).
- **Tetes hujan:** kaca transmisif IOR 1.333, thickness 0.12, di depan latar berwarna (pelajaran EP02).
- **Uap:** kapas Fuzzy putih semi-opak (alphaTest), bukan sprite transparan datar.
- **Magma / cerobong:** felt oranye emissive 0.6 + Fuzzy shell; cerobong felt coklat `#5A3A28`; asap kapas abu.
- **Timbangan & toples:** spool kayu roughness 0.55 clearcoat 0.3; toples kaca transmisif; gundukan garam = instanced manik.
- **Kopi:** `WoolFox3D` kit apa adanya (Fuzzy, mata manik, syal teal).
- **Close-up detail:** blanket stitch di puncak bukit, jahitan tepi laut, kancing matahari 4 lubang, benang awan, label kain kecil.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| skyFelt | #BFD9E6 | backdrop langit siang |
| rainSky | #A9BFCB | langit mendung S2 |
| rock | #9A9690 | batu lereng |
| river | #5DA9D6 | sungai benang |
| sea | #3E8FA8 | laut flanel |
| deepFelt | #4A5296 | backdrop dasar laut (menengah, bukan navy) |
| magma | #E2572B | magma emissive |
| salt | #F6F3EC | manik garam / ion |
| hillMid | #86AE5E | bukit hijau kit |
| ground | #C8B48A | alas oatmeal |
| hudInk | #4A2E1E | teks |
| hudPaper | #FFF7E8 | pelat kartu |
| hudAccent | #C9563A | label aksen pendek |

## Typography (font bundled kit / starter)
- **Chapter card:** tidak dipakai (short); judul hook "KENAPA LAUT ASIN?" 120–140 px, extra-bold, ink coklat di pelat kertas flanel krem berjahit, tinggi ≥ 8% layar, y 300–520.
- **Callout:** kartu felt-paper `#FFF7E8` bertepi jahitan, angka 96–120 px ink, label 34–40 px; top ≥ 262 px; maks satu kartu data per adegan; counter mendarat ≤ 1,5 dtk dan SEBELUM kata angka di VO.
- **Caption 9:16:** karaoke per kata y = 1300, 56–64 px, kata aktif `#C9563A`, bounce ≤ 1,04, jarak kata ≥ 0,4 em; bottom 380 px bersih.
- **Caption 16:9:** tidak diproduksi (short only).

## Depiction rules
- Tidak ada wajah orang nyata; satu-satunya karakter = Kopi (rubah wol orisinal kit).
- Konsep kimia (ion, garam terlarut) digambar sebagai manik putih konkret dan dihitung, bukan rumus. Label "Na⁺ / Cl⁻" hanya di kartu data S7, ukuran ≥ 34 px.
- Tidak menyebut angka umur/waktu tinggal garam; panah siklus + counter putaran menggantikannya.
- Sungai tetap punya beberapa manik (koreksi judul: sungai bukan tanpa garam).
- AUDIRA di dunia 3D: papan flanel bordir "AUDIRA SAINS" di dermaga mini muara (S8), terlihat di payoff; plus `<AudiraSignature seed="sains-anak-EP16" handle="@AudiraSains" />` dan `<AudiraOutro code="SAINS">`.
