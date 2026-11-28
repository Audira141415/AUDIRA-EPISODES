# Art Direction — Virus Bukan Makhluk Hidup, Tapi Bisa Mati (`NANOFORGE`)

Style: NANOFORGE

## Idea
Satu "dunia mikro gelap" tempat partikel virus berkilau seperti permata kaca: kamera terus menyelam dan bergeser dari partikel ke selaput lemak yang robek oleh sabun, ke sel yang dibajak, keluar ke meja lab sejarah (daun tembakau, kristal), ke penggaris ukuran virus raksasa, ke bola dunia sejarah pandemi, lalu kembali ke wastafel berbusa dan partikel di frame 0 (loop).

## Look
- **Stage:** ruang hampa biru-hitam (#050A18), kabut teal tipis, partikel debu molekul berkilau di BG (kecil, bukan subjek), tanpa lantai di adegan mikro. Adegan skala manusia (meja lab, globe, wastafel) tetap gelap dengan rim light, tidak pernah kamar terang.
- **Floors and stations:** mikro = cincin glow tipis sebagai jangkar ruang; meja lab = permukaan kayu gelap mengilap dengan pantulan; globe di dudukan logam; wastafel GLB dengan air bergelombang dan busa.
- **Lighting:** `<Finish>` CINEMA_TEAL_ORANGE, exposure 1, envIntensity 0.55, AO on, HDRI studio. Key putih-dingin kiri atas, rim cyan + magenta + emas mengikuti kamera, bloom sedang pada untai RNA dan busa.
- **Light by chapter:** hook = hitam pekat + rim cyan kuat pada duri virus; jawaban (sabun) = busa putih-pelangi iridesen, selaput lemak kuning-emas robek; tidak hidup = biru dingin redup (virus diam) vs sel hijau berdenyut; membajak sel = merah-magenta saat salinan memenuhi sel; tembakau/kristal = lampu meja amber hangat + kilau kristal putih; virus raksasa = teal netral dengan garis penggaris; sejarah = merah pandemi lalu sapuan teal vaksin; outro = busa putih + teal.

## Materials
- **Partikel virus (hero):** inti ikosahedron/bola meshPhysical ungu-magenta, roughness 0.12, clearcoat 1 / clearcoatRoughness 0.05, transmission 0.4, iridescence 0.4; duri protein (paku berkepala bulat, instanced) cyan glossy; selaput lemak = cangkang tipis kuning-emas translusen dengan sheen.
- **Molekul sabun:** kepala bola biru glossy + ekor tabung oranye (ball-stick ala NANOFORGE), instanced ratusan; busa = gelembung meshPhysical transmission 1, iridescence 1, thickness tipis.
- **Untai RNA:** tabung spline bercahaya cyan-emas (emissive 1.5) yang tumpah keluar saat selaput robek.
- **Sel inang:** bola besar translusen hijau-teal (transmission 0.4) dengan nukleus terlihat dan organel kecil; salinan virus mini instanced; pecah = cangkang retak jadi pecahan.
- **Bakteri (pembanding):** kapsul lonjong hijau dengan flagela tipis, roughness 0.16 + tekstur pori (useSurfaceGrain seeded).
- **Daun tembakau:** plane melengkung berurat dengan tekstur mosaik belang (hijau tua/muda), sheen; saringan porselen = silinder putih matte keramik.
- **Kristal:** jarum heksagonal meshPhysical transmission 0.9, IOR 1.5, kilau tajam.
- **Bola dunia:** sphere gelap dengan benua terang (tekstur peta), titik merah emissive; plat "LAB VIRUS AUDIRA" (`LabelPlate` lebar ≤ 3.1).
- **Close-up detail:** mikroskop GLB, labu GLB, wastafel GLB, penggaris skala HUD, ikon lucide (Ban/X, Flame, Wind, Utensils, Syringe, Globe) untuk callout.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| virus | #B04DFF | inti partikel virus |
| spike | #36E6FF | duri protein, aksen HUD |
| lipid | #FFC94D | selaput lemak |
| soap | #8FD8FF | molekul sabun/busa |
| alert | #FF4D5E | infeksi, pandemi, coretan |
| cell | #3FE0A0 | sel hidup, daun sehat |
| bg | #050A18 | latar |

## Typography (Font starter `FONT`, bundled)
- **Chapter card:** 60–84 px, weight 900, CAPS pendek.
- **Callout:** angka/tahun 110–130 px (count-up selesai ≥ 0,3 dtk sebelum kata VO), label 46 px; kartu di samping subjek dengan garis penunjuk, tidak menimpa hero; z-order di atas objek 3D.
- **Caption 9:16:** karaoke 50 px weight 800 di y 1300, maks 4 kata, jarak kata ≥ 0.4em, kata aktif cyan scale ≤ 1.04, pelat gelap. Top 236 px dan bottom 380 px bersih.

## Depiction rules
- Tidak ada wajah orang nyata: Ivanovsky dan Stanley hanya nama di HUD, tanpa potret.
- Akurasi: kata "mati" hanya di hook; visual dan HUD menulis "INAKTIF". Status hidup = "HIDUP?" (perdebatan), bukan fakta.
- Penyederhanaan "diam seperti debu" boleh untuk anak; tidak menampilkan virus bergerak sendiri di luar sel (melayang pasif, tanpa propulsi).
- Pandemi 1918 tanpa mayat/korban: hanya titik merah di globe dan angka.
- AUDIRA di dunia 3D sekali: plat "LAB VIRUS AUDIRA" di dudukan globe (c06).
