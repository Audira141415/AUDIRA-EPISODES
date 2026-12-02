# STORYBOARD — Plankton: Makhluk Tak Kasat Mata yang Menghasilkan Setengah Oksigen (`EP24`)

Style: GLASSCRAFT  <!-- G21: sama dengan STATUS.json data.style -->

> Waktu di bawah = estimasi naskah (±85 dtk). Dikunci ulang dari `audio/voiceover.json` di tahap 6 (Audio Master Clock). Kamera gerak kontinu, tanpa slide statis. Multi-plane BG / MG / FG / HUD / caption. Format 9:16 1080×1920.

**World layout:**
- **Main stage:** "Galeri setetes air laut": ruang bawah air teal (`#04161f`→`#0a3a4a`) berisi deretan alas kaca (pedestal) bening; tiap alas memamerkan satu spesimen kaca transmisif (transmission ≥0.9, IOR 1.45–1.52, thickness) di bawah god rays dari atas.
- **Chapter stations:** 7 station disusun di sepanjang spline menurun-memutar (c00 pantai di permukaan y=+6 → c01 laut terbuka y=+2 → c02–c04 galeri alas kaca y=0 → c05 rantai makanan y=−3 → c06 globe y=−1 → c07 naik ke permukaan/orbit).
- **Between stations:** kamera dolly sepanjang satu spline (core/camera/moves), tanpa cut keras; perpindahan diselubungi gelembung/partikel kaca (FG) dan pembiasan lensa droplet.
- **Station visibility:** tiap station mount ±1 dtk sebelum kamera tiba, unmount 1 dtk setelah lewat (hemat GPU).

**Planes in every shot:**
- **BG:** backplate gradient teal + god rays volumetrik + fog laut (wajib backplate berwarna, bukan void hitam).
- **MG:** spesimen kaca utama + GLB lingkungan (koral, alga, batu karang).
- **FG:** gelembung kaca / LiquidDroplet melayang dekat lensa, depth-of-field ringan.
- **HUD:** GlassCard frosted untuk chapter card, callout angka/tahun/nama, penggaris skala.
- **Subtitles:** karaoke y=1300, putih + kata aktif `#00f2fe`, safe top 236 px / bottom 380 px.

| # | Time (VO nyata) | Set | Aksi visual (mute-readable) | Gerak kamera | Audio |
|---|---|---|---|---|---|
| c00 Hook | 0:00.0–0:07.3 | Pantai (pasir, payung pantai, kayu apung) + permukaan laut | Napas anak digambarkan uap tipis di atas laut; satu tetes air kaca jatuh dan membesar memenuhi layar; callout "½ oksigen?" | Push-in cepat ke tetes air, lalu menembus permukaan | whoosh + splash kecil |
| c01 Intro | 0:07.3–0:15.0 | Laut terbuka, pelampung selam, ubur-ubur bulan | Puluhan sel kaca hanyut mengikuti panah arus; GlassCard "planktos = pengembara" | Track lateral mengikuti arus | ambient bawah air, chime pada kartu |
| c02 Pabrik oksigen | 0:15.0–0:30.2 | Alas kaca #1 + alga & lamun | Sel fitoplankton raksasa hijau berpendar; sinar matahari masuk → gelembung O₂ keluar dari sel; callout "klorofil + cahaya → O₂" | Crane turun ke alas, orbit 60° | bubble pops ritmis |
| c03 Bentuk ajaib | 0:30.2–0:41.4 | Alas kaca #2 & #3 (galeri) | Diatom = kotak perhiasan kaca silika berpola; kokolitofor = bola berlapis keping kapur; ukiran "AUDIRA" di alas #2 | Dolly menyusuri dua alas | glass shimmer |
| c04 Prochlorococcus | 0:41.4–0:54.1 | Alas kecil + batu karang + bintang laut | Penggaris skala HUD menyusut (mm→µm); sel bulat super kecil; callout "ditemukan 1986" + "s.d. 20% O₂ (NOAA)" | Zoom-in ekstrem (scale ramp) | tick-tick penggaris, impact kecil di angka |
| c05 Rantai makanan | 0:54.1–1:10.0 | Dasar laut koral meja/jamur/rubble | Rantai kaca: fitoplankton → krill kaca → paus biru kaca (siluet besar); callout "6 ton krill / hari" | Pull-back panjang menampakkan skala paus | low boom saat paus muncul |
| c06 Setengah? | 1:10.0–1:25.1 | Globe kaca + pohon (pinus, maple) | Globe: laut menyala vs darat; timbangan kaca: hutan vs laut seimbang; callout "±50% O₂ dari laut" | Orbit globe 90°, tilt ke timbangan | riser ke hit di 50% |
| c07 Payoff | 1:25.1–1:37.0 | Naik ke permukaan → laut bercahaya dari orbit, perahu karam di dasar sebagai penanda | Recap 4 ikon kaca berderet (sel, diatom, krill, globe); CTA "Ikuti AUDIRA" | Crane naik menembus permukaan | music lift |
| Outro | 1:37.0–1:39.5 | — | brand/stacked-reversed.svg + "Created by Agus Dwi R." + AudiraSignature | Static hold | soft impact |

## Shorts

Episode ini sudah short 9:16 tunggal; tidak ada turunan.

---
- Brand di dalam adegan: ukiran "AUDIRA" pada alas kaca c03 + CTA c07 + outro.
- Cover topik (`style/cover-topic.png`) dirender dari frame hook c00 di sesi B.
- Tiap baris "Aksi visual" terbaca tanpa suara (Mute Test).
