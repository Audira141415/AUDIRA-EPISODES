# SCRIPT — Cara Kerja Face ID (`EP33`)

Style: ULIK

- Sumber kebenaran teks VO: `project/script-lines.json` (notasi `{tampil|ucap}`), 208 kata ucap, target 85–90 dtk.
- Voice Cartesia `04b567df-2923-4b0c-896b-4b7df0a07e1a`. Teks TTS menulis "Audira", bukan AUDIRA.
- Fakta & sumber: `research/SOURCE_REGISTER.md`.

| ID | Babak ULIK | Teks (tampil) | Sumber |
|---|---|---|---|
| s1 | Hook | Kamar gelap gulita, tapi ponselmu tetap kenal wajahmu. Kok bisa? | Apple Support 102381 (bekerja dalam gelap) |
| s2 | Hook → konteks | Namanya Face ID, diperkenalkan Apple bersama iPhone X pada 12 September 2017. Di Audira, kita ulik cara kerjanya. | Apple Newsroom 2017 |
| s3 | Intip (opening line) | Coba kita intip dalam poni layarnya. Ada tiga bagian kamera TrueDepth: flood illuminator menyiram wajah dengan cahaya inframerah, dot projector menembakkan lebih dari 30.000 titik, lalu kamera inframerah membacanya. | Apple Newsroom 2017 |
| s4 | Mekanisme | Titik di hidung posisinya beda dengan titik di pipi. Dari pergeseran itu terbentuk peta kedalaman 3D wajahmu, plus satu foto inframerah. Makanya Face ID tetap jalan tanpa lampu. | Apple Support 102381 |
| s5 | Mekanisme | Data itu diolah neural engine, yang di iPhone X sanggup 600 miliar operasi per detik. Wajahmu diubah jadi deretan angka, dikunci terenkripsi di Secure Enclave, ruang terpisah dalam chip. | Apple Newsroom 2017 (A11), Apple Support 102381 |
| s6 | Mekanisme | Face ID juga mengecek perhatian: mata harus terbuka dan menatap layar. Jaringan sarafnya dilatih menolak topeng. Gagal 5 kali, ponsel minta kode sandi. | Apple Support 102381, Apple Platform Security |
| s7 | Vonis angka | Seberapa aman? Peluang orang asing membuka ponselmu lewat Face ID kurang dari 1 banding 1.000.000. Touch ID 1 banding 50.000. Menebak kode 4 digit, 1 banding 10.000. | Apple Platform Security / Support |
| s8 | Vonis + CTA | Catatannya: kembar dan anak di bawah 13 tahun lebih mungkin lolos. Wajahmu kunci yang kuat, kode sandi tetap pintu cadangannya. Ikuti Audira untuk ulik teknologi berikutnya. | Apple Support 102381 |

Catatan risiko: judul tidak mengklaim "pasti lebih aman dari password"; vonis menyebut kode sandi tetap cadangan. Angka 30.000 & 600 miliar = data peluncuran 2017 (iPhone X), disebut eksplisit.
