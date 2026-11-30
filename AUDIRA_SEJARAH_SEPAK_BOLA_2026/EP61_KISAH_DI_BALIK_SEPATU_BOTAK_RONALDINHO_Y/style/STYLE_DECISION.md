# STYLE DECISION — EP61 Sepatu Ronaldinho

- **Style terpilih:** `TOYDIORAMA` (G21, ganti dari TACTICBOARD)
- **Tanggal:** `2026-11-30`
- **Engine:** Remotion + R3F (3D)
- **Finish:** DOCUMENTARY_WARM (exposure 1, envIntensity 0.55, AO on, hdri warmStudio)

Style: TOYDIORAMA

## Alasan
- TACTICBOARD GAGAL juri 2 putaran: 2.92 lalu 3.17 (< 3.5), jadi G21 mewajibkan ganti style. Keluhan juri: papan abu-abu datar dan kosong, sepatu plastik matte, sepertiga bawah kosong, label putih di atas putih ("LORONG KELUAR"), kartu 960 menutupi gawang, rumah terpotong.
- TOYDIORAMA adalah cadangan G21 pertama yang sudah dicatat sejak sesi A. Diorama mainan cocok untuk kisah masa kecil: halaman rumah, kolam, pantai, dan sentuhan ayah terasa hangat dan personal.
- Rule 13 football-r3f: topik sepak bola wajib Remotion + R3F. Rule 15: semua tokoh berupa figur mainan generik (ToyPerson), tanpa wajah nyata dan tanpa logo merek atau klub.
- Sibling seri memakai VOXELVERSE (EP58), TIMEFORGE (EP59), BATIKFORGE (EP60), dan FILM16 (EP62). Keempatnya tetap dilarang untuk EP61.

## Alternatif ditolak
- TACTICBOARD: gagal juri 2.92 → 3.17 (G21).
- CHARACTERFLOW: butuh karakter berwajah, berisiko melanggar rule 15 untuk tokoh nyata.
- Cadangan G21 berikutnya bila TOYDIORAMA < 3.5 setelah 2 putaran: DATAPHYSICAL.

## Palet
- Meja dan plinth: kayu walnut #5A3A22, strip kuningan #C9A15A.
- Rumput diorama: hijau cat #5FAE4E bergaris, felt #3E7A45.
- Hero: sepatu kulit krem #EEE4CE dengan ujung #E1CDA2, tumit dan pita emas #C9A15A, jahitan #8A6A3A.
- Duka (senja): ungu #8C7AB8, oranye redup #FFAE6A, air kolam #2D4572.
- HUD: panel gelap opak rgba(14,20,29,.94), tepi kuningan, teks putih ≥ 34 px.

## Kamera
- Satu kamera Catmull-Rom per shot. Tinggi 1.8–1.9, jarak 8.2–8.8, fov 32. Adegan elastico lebih tinggi (2.1–2.3) supaya gerak bola terbaca; adegan senja lebih rendah (1.25–1.35).
- Fokus DOF di subjek. Prop latar depan (kerucut, bola, rumput, peti) blur di sepertiga bawah.

## mustApply dari memori TOYDIORAMA
- Finish DOCUMENTARY_WARM, exposure 1, envIntensity 0.55, AO on, hdri warmStudio.
- Spot hangat angle 0.3, penumbra 0.55, diarahkan ke subjek. Rim point light jarak pendek. Ambient ±0.2.
- Pose ToyPerson hanya berubah lewat mixPose(a, b, ease(seg(t, beat-0.15, beat+0.25))).
- Figur baru muncul dengan skala ber-easing (outBack 0.5 dtk).
- Prop latar depan blur di sepertiga bawah.
- Satu hero prop, satu tag, satu kartu per shot. Satu label dominan per frame. Papan di dunia tidak mengulang angka HUD.

## Cover topik
Frame cover = beat hook (t=4.0): halaman diorama, gawang mainan, figur hero menendang bola ke mistar, sepatu kulit di atas dudukan walnut, panel judul gelap "SEPATU RONALDINHO · TRIK ATAU TIPUAN?". File: `style/cover-topic.png`.
