# ASSET_MANIFEST — Kenapa Air Laut Asin tapi Air Sungai Tidak (`EP16`)

Style: FELTCRAFT

Dunia flanel dibuat prosedural dari kit FELTCRAFT (gold `sains-anak-EP02` sebagai titik awal kode). GLB polyfork low-poly hanya dipakai untuk props kecil yang lalu diberi material felt/kayu kit (bukan material asli GLB) supaya tidak terbaca plastik. Cek katalog `audira_search_assets` 2026-11-27.

| Aset | Sumber | Adegan | Catatan |
|---|---|---|---|
| Alas diorama + backdrop langit | kit `FeltLandscape3D` + `feltMaterial` (repeat 2–4, bump 2.5) | semua | warna menengah, awan Fuzzy |
| Bukit hijau + blanket stitch | kit `FeltLandscape3D` | S1, S3, S8 | stitch terbaca tiap shot |
| Lereng / batu abu | prosedural `<Fuzzy>` felt abu, retak tube benang karat | S2 | hero S2 |
| Awan hujan pompom | kit `Fuzzy` SPHERE + benang gantung | S2, S4 | versi abu-biru untuk hujan |
| Tetes hujan | prosedural kaca transmisif IOR 1.333 thickness 0.12 | S2 | latar berwarna di belakang |
| Manik garam / ion | prosedural instanced `beadMaterial` putih `#F6F3EC` | S2–S8 | carrier element |
| Sungai benang | prosedural tube heliks `plyMaterial` biru | S1, S3, S8 | arus UV scroll |
| Gelas air sungai / laut | prosedural kaca transmisif + manik di dalam | S1, S3 | 3 manik vs banyak manik |
| Laut flanel | prosedural heightfield felt teal + buih pompom | S1, S4, S5, S8 | normal analitik (pelajaran FLUIDFORGE) |
| Matahari kancing | kit button sun | S4, S8 | sunrise di S8 |
| Uap kapas | prosedural `<Fuzzy>` putih alphaTest | S4 | bukan sprite datar |
| Panah siklus jahitan | prosedural tube benang krem + kepala panah felt | S5 | berputar |
| Penampang dasar laut + magma + cerobong | prosedural lapisan felt (teal/coklat/oranye emissive) | S6 | backdrop `#4A5296` |
| Timbangan + toples + gundukan garam | spool kayu kit + kaca transmisif + instanced manik | S7 | angka 35 g / kg |
| Diagram pai jahitan 85% | prosedural cakram felt bersektor + jahitan tepi | S7 | label ≥ 34 px |
| Dermaga mini | GLB `lake-dock-run-f5380e` (prop, 480 tri) diberi material kayu spool | S8 | opsional; fallback prosedural papan |
| Lentera dermaga | GLB `dock-lantern-post-5e58a4` (prop, 246 tri) | S8 | opsional |
| Papan "AUDIRA SAINS" | prosedural plat felt bordir (Text drei) di dermaga | S8 | brand di dunia 3D |
| Maskot Kopi | kit `WoolFox3D` (stop-motion on twos) | S1, S7, S9 | di luar pita karaoke |
| Notions FG | kit (benang + jarum rajut, spool, bunga pompom) | semua | FG bawah |
| Outro card | `src/brand/AudiraOutro.tsx` `code="SAINS"` | outro | filter brightness(0.96), handle 38 px |
| Tanda tangan bergerak | `src/brand/AudiraSignature.tsx` seed `sains-anak-EP16`, handle `@AudiraSains` | semua | lapisan terakhir |
| Brand kit channel | `F:/AUDIRA-EPISODES/CHANNEL_BRAND/channel-brand-audira-sains` | outro | logo reversed |
| VO | Cartesia voice default `04b567df-2923-4b0c-896b-4b7df0a07e1a`, `public/audio/vo.wav` | semua | Sesi B tahap 6, teks "Audira" |
| SFX | `npm run sfx` dari shotlist + timing VO | semua | G18, TARGET_LUFS −28 bila G18c tipis |
