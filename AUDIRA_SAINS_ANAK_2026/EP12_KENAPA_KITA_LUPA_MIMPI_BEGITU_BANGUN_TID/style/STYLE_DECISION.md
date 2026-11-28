# STYLE_DECISION — Kenapa Kita Lupa Mimpi Begitu Bangun Tidur (`EP12`)

Style: FELTCRAFT

- **Tanggal:** `2026-11-27`
- **Engine:** Remotion + R3F (3D), tier hybrid: diorama flanel prosedural dari kit (`Fuzzy`, `feltMaterial`, `WoolFox3D` maskot Kopi) + GLB props kamar (jam dinding, meja samping kasur) yang dibungkus material felt.
- **Style terpilih:** `FELTCRAFT`
- **Alasan (awam, terkait topik):** Ceritanya soal tidur dan mimpi, jadi dunianya kamar tidur dari kain flanel: Kopi si rubah wol tidur di kasur berjahit, mimpinya berupa gelembung wol yang terurai jadi benang begitu ia bangun. Hangat, lembut, ramah anak, dan style ini punya skor juri terbaik di seri sains (rata-rata 4.08, 2 dari 2 episode lolos, gold EP02 4.17).
- **Alternatif ditolak:** `ANATOMIX` — cocok untuk otak, tapi juri sains menilai 3.17 dan 3.67 (set low-poly polos, label menimpa hologram); topik ini lebih soal pengalaman tidur daripada anatomi otak. `DREAMCORE` — tema "mimpi" pas di nama, tapi suasana liminal-nya terasa ganjil/menyeramkan untuk anak, dan juri satu-satunya episode Remotion memberi 2.67.
- **Cover referensi:** `cover-reference.png` (salinan `F:/AUDIRA-ALL-SKILL/assets/style-covers/feltcraft.png`)
- **Cover topik:** `cover-topic.png` dirender di Sesi B dari frame hook film (pipeline-guard memblokir kode adegan di fase A; pola sama dengan EP11).
- **approved:** `no`  ← gerbang satu-satunya ada di render final (tahap 9)

## Parameter dari motion memory (`audira_style_memory get FELTCRAFT`)
- Wajib diterapkan: `<Finish profile={COLOR_PROFILES.DOCUMENTARY_WARM} exposure={0.82} envIntensity={0.25} ao />`, tanpa hdri. Key hangat `#FFE4BC` castShadow + rim `#FFD2A0` + hemisphere 0.9. Boneka dan props bergerak on twos (`stepT`), kamera mulus 60 fps. Minimal satu garis jahitan terbaca di tiap shot.
- Parameter terbaik: latar luas pakai tekstur wol skala besar (bercak radial + serat kasar, bumpScale 2.5, repeat 2–4), warna felt menengah (`#3E4282`-ish atau lebih terang), bukan navy gelap. `plyMaterial` (3-ply + bump 2.2 + fuzz shell) untuk benang hero. Maskot di luar pita karaoke (y 1280–1470): kaki diproyeksikan di y ≈ 1235 px.
- Hindari: adegan malam dengan flanel biru tua/hitam (terbaca void datar, lighting/material 3) → malam = backdrop biru-ungu menengah `#6F6FB8`–`#8A86C9` dengan serat terlihat + lampu tidur hangat. Lembar transparan besar sebagai "konsep" (kaca berembun) → jadikan benda flanel opak kecil berbingkai jahitan, utuh di frame. Objek besar terpotong tepi; kartu HUD menutupi kepala Kopi; count-up yang belum mendarat saat VO menyebut angka. Hijau-di-hijau / satu hue untuk subjek dan latar.
