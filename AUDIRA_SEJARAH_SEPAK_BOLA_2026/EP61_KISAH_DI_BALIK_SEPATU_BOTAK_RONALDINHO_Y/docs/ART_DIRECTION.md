# ART DIRECTION — EP61 Sepatu Ronaldinho

Style: TOYDIORAMA
Engine: Remotion + R3F (3D), finish DOCUMENTARY_WARM

## Look
Dunia diorama mainan di atas meja kayu. Setiap shot adalah plinth walnut berbevel dengan permukaan sendiri (rumput cat, parket, pasir, felt), backdrop lukisan di belakang, dan figur mainan generik. Tampilan tilt-shift: DOF dangkal, prop latar depan blur di sepertiga bawah, cahaya dokumenter hangat dari satu spot yang diarahkan ke subjek plus rim light pendek. Sepatu putih-emas iklan 2005 menjadi benang merah dari hook sampai payoff, dibuat prosedural sebagai kulit berjahit. Adegan duka berganti ke backdrop senja ungu-oranye, gerak lambat, tanpa SFX keras.

## Material
- Meja: walnut dengan tekstur serat, clearcoat 0.35. Strip kuningan di tepi plinth.
- Permukaan: rumput bergaris, parket berkilau, pasir beriak, felt hijau/biru.
- Sepatu: upper extrude dengan tekstur kulit (bintik serat, ujung, tumit, pita emas, garis lipatan, jahitan putus-putus), bumpMap dari tekstur yang sama, clearcoat 0.3, sheen 0.35. Sol gelap, 8 pul emas, 3 tali putih. Tanpa logo.
- Figur: ToyPerson plastik dengan kulit generik, tanpa wajah nyata.
- Air kolam: plane clearcoat 1, biru siang atau biru senja.
- HUD: panel gelap opak rgba(14,20,29,.94), tepi kuningan, teks ≥ 34 px.

## Layer
- BG: backdrop lukisan (langit halaman, galangan, ruang TV, ruang belajar, senja, pantai, museum, lapangan latihan, sabana, malam).
- MG: plinth diorama + hero prop + figur.
- FG: prop GLB blur (kerucut, bola, rumput, peti, semak) di sepertiga bawah.
- HUD: satu kartu di tengah-atas (di bawah safe zone 236 px). Subtitle karaoke di y=1300. Bawah 380 px bersih.

## Larangan
- Wajah atau logo nyata (Nike, FIFA, Grêmio, Barcelona, Real Madrid). Nama hanya sebagai teks HUD.
- Adegan kematian eksplisit. Cukup kolam senja dan kursi kosong.
- Points / LineSegments / kubus polos sebagai visual utama.
- Label putih di atas latar putih, label bertumpuk, angka HUD diulang di papan dunia.
