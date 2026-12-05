# STYLE_DECISION — `<TOPIK>` (`EP<NN>`)

> Tahap 3 (tanpa menunggu acc pengguna sejak 2026-11-23; satu-satunya acc ada di Tahap 9 sebelum render final). Cover = quality-bar penilaian skor. G20: dilarang meninggalkan placeholder `<STYLE>`/`TBD`/`approved: no` sebelum lanjut ke Tahap 4.

- **Tanggal:** `<YYYY-MM-DD>`
- **Sumber pilihan:** pilihan otomatis AI (`audira_recommend_style`) / pilihan langsung pengguna (User Override Mutlak)
- **Engine:** `remotion` (Remotion + R3F default) | `hyperframes` (2D murni non-fisik) | `world3d` (hanya bila pengguna memaksa)
- **Style terpilih:** `<STYLE>`
- **Alasan (awam, terkait topik):** <...>
- **Alternatif ditolak:** `<STYLE>` — <alasan>; `<STYLE>` — <alasan>
- **Blender:** `tidak` | `<id shot> — <alasan>` (maks 2 shot, ≤ 25% durasi)
- **Cover referensi:** `cover-reference.<ext>`
- **Cover topik:** `cover-topic.png` (dari komposisi film, frame hook) · framing di `cover.json`
- **approved:** `yes`  ← diisi `yes` begitu AI memilih dan melaporkannya satu baris (G20)

## Parameter dari motion memory (`audira_style_memory get <STYLE>`)
- Wajib diterapkan: <...>
- Parameter terbaik: <...>
- Hindari: <...>
