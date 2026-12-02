# Shotlist — EP63 Kenapa Timnas Indonesia Tidak Pernah Lolos Piala Dunia (HISTORYMAP, Remotion 2D + R3F)

Style: HISTORYMAP hybrid — peta kertas lipat (Natural Earth, tekstur kertas multiply, garis lipatan, debu parallax) dan garis waktu emas untuk sejarah; stadion GLB 3D malam untuk babak modern; tanpa wajah orang nyata, tanpa logo FIFA/AFC/PSSI (nama hanya teks)
Hook: peta Indonesia merah di atas kertas, angka 1938 terbaca di frame 0, lalu INDONESIA dicoret dan diganti HINDIA BELANDA
Offset: 0

Waktu = detik film = detik VO (Audio Master Clock, `studio/src/scenes/sf63/timeline.json`, VO 97,77 dtk, total 101,75). Kode: `studio/src/scenes/sf63/map.tsx` (shot 2D), `world.tsx` (shot 3D), potongan di `CUTS` lib.tsx, callout di `hud.tsx`.
Baris berakhiran angka 2 bukan potongan gambar: hanya callout baru di shot yang sama.

| # | Waktu | Objek | Aksi | Kamera | Teks layar | Beat |
|---|---|---|---|---|---|---|
| H | 0.00–4.74 | peta kertas, Indonesia merah | nama INDONESIA dicoret, plat HINDIA BELANDA muncul (impact) | push-in pelan | 1938 · PERNAH MAIN · TAPI BUKAN SEBAGAI INDONESIA | Hook |
| R | 4.74–12.20 | peta Asia–Eropa, pin Batavia dan Reims | rute putus-putus Batavia ke Reims tergambar (whoosh) | pan dan zoom ke Prancis | 5 JUNI 1938 · TIM ASIA PERTAMA · REIMS, PRANCIS | 1938 |
| R2 | 12.28–17.97 | papan skor kayu, peta kembali ke Indonesia | skor 0–6 pop (impact), zoom balik | zoom out ke Nusantara | HINDIA BELANDA 0–6 HUNGARIA · 0 KALI LOLOS · KENAPA? | 1938 |
| T | 17.97–25.90 | garis waktu emas 1938–1958, bagan kualifikasi | garis waktu tergambar, bagan INDONESIA vs CINA, cabang ISRAEL digelapkan (impact) | statis, debu parallax | 1958 · KUALIFIKASI · MENOLAK BERTANDING · VS ISRAEL | 1958 |
| T2 | 25.97–29.10 | tinta emas menggambar garis lapangan | garis lapangan tergambar (whoosh) | statis | ALASAN POLITIK · TIKET LEPAS · TANPA SATU TENDANGAN | 1958 |
| L | 29.10–36.60 | lapangan GLB dari atas, dua belahan | lapangan terbelah dua (impact) | top-down, turun pelan | LUKA BUATAN SENDIRI · 2012 · LIGA TERBELAH DUA · ISL · IPL · 30 MEI 2015 | Luka |
| L2 | 36.60–44.82 | gawang, rantai dan gembok, kabut beku | gembok mengunci gawang (impact), kabut menebal | push-in ke gawang | DIBEKUKAN · TERHENTI · 2018 | Luka |
| A | 44.82–56.84 | stadion GLB malam, lampu sorot | lampu stadion menyala satu per satu (riser) | crane naik dan orbit | ANGIN BERBALIK · 2024 · PUTARAN 3 · 2–0 ARAB SAUDI · 1–0 CINA · PUTARAN 4 | Bangkit |
| J | 56.84–65.90 | peta malam Timur Tengah, pin Arab Saudi, Irak | pin tuan rumah berdenyut, papan LED skor (impact) | zoom ke Arab Saudi | OKTOBER 2025 · 2–3 ARAB SAUDI · 1–0 IRAK | Putaran 4 |
| J2 | 65.90–67.98 | gawang GLB di kabut | gawang tenggelam di kabut (drone) | dolly mundur | 0 POIN · LANGKAH TERAKHIR | Putaran 4 |
| P | 67.98–78.45 | garis waktu emas 1958–2025, tiga simpul merah | simpul POLITIK, KONFLIK PENGURUS, KOMPETISI TIDAK STABIL pop (ding) | statis, debu parallax | BUKAN SATU PELATIH · HAMPIR 7 DEKADE · POLANYA SAMA | Pola |
| D | 78.45–83.55 | meja pelatih kosong, kursi berputar, jam dinding | kursi berputar pelan (whoosh) | push-in ke meja | PELATIH DATANG & PERGI · PATRICK KLUIVERT · 16 OKT 2025 | Pola |
| G | 83.55–97.90 | stadion GLB, terowongan pemain, bola | bola menggelinding keluar terowongan (riser) | dolly maju dari terowongan | DI DEPAN PINTU · JANUARI 2026 · JOHN HERDMAN · DOBRAK ATAU KETUK? · 4 TAHUN LAGI? | Payoff |
| O | 97.90–101.75 | stadion, kartu AUDIRA | outro card | tahan | IKUTI AUDIRA | Outro |
