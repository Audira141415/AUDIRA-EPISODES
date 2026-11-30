# Style Decision — EP23 Tak Bisa Nyeri

- Tanggal: 2026-11-30
- Engine: remotion (Remotion + R3F)
- Style terpilih: CIRCUITFORGE (#18)
- Alasan: sistem nyeri = rangkaian alarm listrik. Saraf = jalur tembaga PCB, Nav1.7 = gerbang/saklar MOSFET di ujung jalur, sinyal sakit = pulsa amber yang lari ke chip otak (BGA). CIPA = saklar yang tidak pernah menutup, pulsa berhenti di tengah jalan. Sebab-akibat terbaca tanpa suara. Juri 4.0 di cara-kerja-viral-EP31.
- Alternatif ditolak: CINESTORY (tidak punya bahasa "sirkuit" untuk kanal ion), THERMALFORGE (fokus panas, bukan sinyal).
- Cover referensi: F:/AUDIRA-SKILL-MOTION/references/quality-bar/circuitforge.*
- Cover topik: dibuat setelah scaffold (`npm run cover` -> style/cover.json, `npm run audit:cover`), pose 3/4 chip dilebarkan dist ~10.
- approved: n/a (gerbang style dihapus 2026-11-23)

## Parameter dari motion memory

### Wajib diterapkan
- RoomEnvironment lewat PMREMGenerator (environmentIntensity ~0.6) di semua adegan logam (CircuitReflections).
- Kamera act 2–3 dilebarkan: lebar 9:16 = 2·d·tan(fov/2)·9/16; chip 3.2 unit butuh d >= ~10 pada fov 38–40.
- `<Finish>` profile CINEMA_TEAL_ORANGE, exposure 1, envIntensity 0.55, ao true.
- FogExp2("#040e08", 0.018) via useThree (bukan attach di group).
- Hook: kamera dist 8, el 38; tanpa glow layar terang.
- Subtitle plate rgba(0,0,0,0.94), 52px; HUD font min 38px.

### Parameter terbaik
- key 3.5, fill ratio 0.68, rim 0.45, ambient 0.28; directional [4,9,5]; gold point [-4,2,-4] 1.8; amber point [-2,1,0] 2.0.
- 12 partikel debu emisif opacity 0.45 + jalur tembaga emisif untuk kedalaman FG.
- Prop tiap beat naik dari papan di depan chip lalu tenggelam lagi; kamera bergerak tanpa cut (pola EP31).

### Hindari
- Frame hampir hitam (logam tanpa env map). Jangan hapus CircuitReflections/Finish.
- Dunia mainan: objek dunia nyata ditata seperti kota toy di atas PCB (EP01 QRIS gagal 2.67/3.0). Objek nyata dibuat sebagai komponen/chip, GLB hanya aksen kecil.
- Kamera terlalu cepat (>3 hentakan/10 dtk). Label di tepi frame terpotong.
- Linear fog, sudut jalur selain 0/45/90°, glow tanpa batas, nomor part/merek nyata.
