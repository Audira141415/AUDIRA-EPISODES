# STYLE_DECISION — Evolusi Manusia: Nenek Moyangmu Pernah Hidup Bersama Spesies Lain (`EP27`)

> Tahap 3. Style dan engine dipilih AI sendiri (keputusan pengguna 2026-11-23). Gerbang acc hanya sebelum render final.

- **Tanggal:** `2026-12-02`
- **Engine:** Remotion 2D (skill `audira-2d-motion`), library CHRONICLE 2D dari `AUDIRA_SHORT_BARU_2026_11_23/EP29_RUDY_HARTONO_8X_ALL_ENGLAND/project/src/lib` (`fig.tsx` siluet, `hud.tsx`, `set.tsx`)
- **Style terpilih:** `CHRONICLE`
- **Alasan (awam, terkait topik):** Kisah ini tentang beberapa jenis manusia purba, tempat (Maroko, Eropa, Siberia, Flores, Luzon) dan angka (315 ribu tahun, 106 cm, 1–4%, 4–6%, 40 ribu tahun). CHRONICLE adalah gaya dokumenter siluet berkontur emas dengan stempel tanggal, counter dan pin peta. Dengan gaya ini setiap angka dan tempat menjadi callout yang jelas. Siluet tanpa wajah juga jujur secara ilmiah: rupa Denisova belum diketahui, jadi tidak ada wajah rekaan. Tinggi dan postur yang berbeda (floresiensis kecil, Neanderthal kekar) tetap terbaca dari siluetnya.
- **Kenapa 2D, bukan 3D:** Katalog GLB tidak punya model hominin atau fosil, jadi 3D murni akan memakai karakter modern yang salah zaman. Topiknya bertumpu pada peta, pohon keluarga dan diagram DNA, yang merupakan kekuatan 2D (lihat `docs/ASSET_CANDIDATES.md`). Kit CHRONICLE 3D tidak dipakai karena relief map-nya hanya satu wilayah per film dan setnya tidak punya gua atau zaman es.
- **Alternatif ditolak:**
  - `TIMEFORGE`: morph objek di studio. Tidak cocok untuk kisah migrasi lintas benua.
  - `NANOFORGE`: hanya kuat untuk bab DNA, lemah untuk peta dan sosok.
  - `PAPERWORLD`: diorama kertas terasa bagus, tetapi angka dan pin peta kurang tegas di layar HP.
- **Cover referensi:** `cover-reference.jpg` (cover CHRONICLE EP29 Rudy Hartono, quality bar)
- **Cover topik:** `cover-topic.png` dirender di sesi B dari komposisi film (frame hook: empat siluet berjajar di bukit senja) · framing di `cover.json`
- **approved:** `no`  (gerbang hanya di render final)

## Parameter dari motion memory (`audira_style_memory get CHRONICLE`)
- Wajib diterapkan: kontur emas pada setiap siluet, stempel tanggal atau counter untuk setiap angka, grade hangat-gelap, kamera selalu bergerak (pan/zoom pelan, tanpa frame diam).
- Parameter terbaik: palet tinta gelap + emas + satu aksen per spesies; HUD chip ≥ 128 px; callout di tengah-atas layar (di bawah safe zone 236 px).
- Hindari: grain berat yang menutup angka; satu set dipakai lebih dari dua bab berturut-turut; wajah realistis.
