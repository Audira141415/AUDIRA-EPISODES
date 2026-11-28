# Art Direction — EP55 Rekor Formula 1 Michael Schumacher

Style: Y2KCHROME

Engine: Remotion + R3F (3D). Model nyata dari katalog GLB lokal, tanpa Points/LineSegments/kubus polos sebagai visual utama.

## Look

Studio krom era Y2K yang cerah dan optimistis. Langit berupa kubah gradien: cakrawala aqua #86ECF2 naik ke biru #2D7BEA, biru royal #2438C4, lalu violet #3B1E94 di puncak, sehingga objek krom memantulkan warna langit dan bukan hitam. Lantai panggung periwinkle #8E97EA berbentuk lingkaran dengan cincin krom tipis, bayangan kontak navy lembut di bawah setiap objek. Kamera bergerak terus (dolly, orbit, crane, truck) per shot, dengan tone mapping ACES dan exposure 0,86 supaya highlight krom tidak pecah. Aksen neon pink, cyan, dan lime hanya di garis pantul lingkungan dan di HUD. Callout memakai Anton bertekstur gradien krom dengan bayangan navy tegas, chip kaca navy transparan berbingkai putih, dan pelat nama putih. Karaoke Plus Jakarta Sans 800 di y=1300 dengan kata aktif lime. Tidak ada logo tim, sponsor, atau wajah orang nyata.

## Material

Krom utama: MeshPhysicalMaterial putih, metalness 1, roughness 0,07, clearcoat 1, iridescence 0,55, dengan envMap sendiri berintensitas 1,15 dari lingkungan PMREM buatan (softbox putih di atas, delapan pita navy di bawah cakrawala, garis pink/cyan/lime) agar pantulan terbaca sebagai krom dan bukan cermin kosong. Intensitas lingkungan global 0,45. Mobil GT memakai tint: putih bersih untuk era awal, merah #E0141E dengan bagian gelap #141414 untuk era Ferrari, tanpa decal atau logo. Trofi, rim plinth, dan cincin panggung memakai krom yang sama; badan plinth navy satin. Ban dan bendera memakai material asli GLB. Lampu: hemisphere 0,55, key directional 3,1 dengan shadow map 2048 PCF, rim cyan 1,3, titik pink 6.

## Polish putaran 1 (2026-11-28)

- Langit tampak: navy di horizon ke violet di puncak. Langit pantulan (ENV_SKY) dipisah, bagian bawahnya terang, plus enam strip softbox putih. Hasilnya krom terbaca perak, dengan garis navy tipis di bawah horizon.
- Lantai: logam navy gelap #121C52 (roughness 0.3). Ring cyan tipis, fog navy (14 sampai 48), plinth satin navy.
- Rim magenta ditambah di sebelah rim cyan; key light tetap 3.1, exposure 0.86. Bloom tidak dipakai karena paket postprocessing tidak terpasang.
- Trofi, turntable dan helm memakai CHROME dengan normal dihaluskan (`smooth`).
- Framing: mobil Ferrari dan Puncak dikecilkan supaya terlihat utuh. Truck Beruntun dibuat satu gerakan lambat. Payoff 7=7 diberi jarak 0.56.
- Karaoke: pelat latar navy transparan.
