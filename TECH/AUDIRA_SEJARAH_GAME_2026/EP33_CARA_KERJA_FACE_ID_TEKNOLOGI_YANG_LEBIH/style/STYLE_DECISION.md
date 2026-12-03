# STYLE_DECISION — Cara Kerja Face ID (`EP33`)

Style: ULIK

- **Tanggal:** 2026-12-03
- **Engine:** Remotion + R3F (3D), core starter + referensi ULIK (style 23, light style, tanpa kit). Scaffold: `node F:\AUDIRA-SKILL-MOTION\new-project.mjs <episode>/project --kit=ulik`
- **Style terpilih:** `ULIK`
- **Alasan:** permintaan pengguna 2026-12-03: uji ULIK untuk TECH (uji coba pertama style ini). Topik cocok: pertanyaan "kok bisa" tentang benda sehari-hari (ponsel), dijawab dengan masuk ke dalam benda (modul kamera di poni layar) dalam satu take tanpa potong, lalu vonis praktis (seberapa aman).
- **Alternatif ditolak:** `INNERWORKS` — studio miniatur, bukan tempat nyata penonton; `PRECISION` — gaya iklan produk premium, berisiko mirip trade dress Apple.
- **Cover topik:** `style/cover-topic.png` dibuat di sesi B dari still hook (kamar gelap, ponsel di tangan, titik IR di kepala manekin).
- **approved:** tidak perlu (style dipilih pengguna; gerbang acc hanya sebelum render final)

## Parameter dari motion memory (`audira_style_memory get ULIK`)
- Belum ada data (0 episode). Episode ini = data pertama ULIK. Sisihkan 1 putaran stills ekstra (light style, objek dibangun baru).
- Wajib dari `references/ulik.md`: satu kamera tanpa potong (`--cuts=` kosong), jam naskah `voice()` + anchor `S.at()`, tanpa detik telanjang, header per beat dengan satu `*kata kunci*`, pill label, kartu angka bersumber, tag ILUSTRASI / DIPERBESAR, summary card, ciri seed dari `new-project.mjs` (jangan 0).
- Hindari: wajah orang nyata, logo/bentuk khas Apple (notch persis, kamera tiga lensa ikonik), potongan keras, permukaan potong metalik gelap.

## Variasi (variasi.mjs tidak ada di paket; dicatat manual)
`{"judul":"Face ID kok bisa kenal wajah dalam gelap?","dunia":"kamar tidur","tata":"di tangan","waktu":"malam lampu tidur","cuaca":"hujan di kaca","palet":"biru malam kayu hangat","kamera":"rise from detail","elemen":"kepala manekin di rak"}`
