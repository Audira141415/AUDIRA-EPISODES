# STYLE_DECISION — Cara Kerja CRISPR (`EP28`)

- **Tanggal:** `2026-12-02`
- **Engine:** Remotion + R3F (3D, tier hybrid: dunia molekul 3D + lapisan HUD 2D "editor dokumen")
- **Style terpilih:** `NANOFORGE`
- **Alasan (awam, terkait topik):** CRISPR terjadi di skala molekul. NANOFORGE dibuat untuk bioteknologi dan rekayasa genetika (bestFor kit menyebut CRISPR), jadi heliks DNA, enzim Cas9 dan sel darah tampil sebagai objek nano yang nyata, bukan diagram datar. Skor rekomendasi 53.9 (topik 38), 2 episode Remotion lolos juri. Seri ini baru memakai RISOFORGE, FELTCRAFT, GLASSCRAFT, jadi tidak berulang.
- **Alternatif ditolak:** `TERRARIUM` — cocok proses kecil tertutup, tapi tidak punya bahasa visual molekul; `CERDIK` — tokoh stick 2D cocok cerita trik, beat molekul (Cas9 memotong) tidak terbaca di dunianya (kelemahan juri EP01: prop konsep terpotong).
- **Cover referensi:** `F:/AUDIRA-ALL-SKILL/assets/style-covers/nanoforge.jpg`
- **Cover topik:** `cover-topic.png` dirender di sesi B dari komposisi film (frame hook c00: heliks DNA + basa merah + Cas9 masuk) · framing di `cover.json`. Render 2 variasi framing (A/B).
- **approved:** `no` (gerbang satu-satunya = render final, tahap 9)

## Parameter dari motion memory (NANOFORGE)
- Wajib diterapkan (kelemahan juri lama):
  - Material: jangan plastik glossy seragam. Pakai frosted/transmission + roughness bervariasi + subsurface lembut untuk heliks dan Cas9; normal/noise mikro.
  - Readability: kartu HUD angka di pelat gelap solid, selalu di luar geometri terang/glow; kartu muncul pada kata pertama frasa angka VO.
  - Composition: payoff jangan padat; objek utama ≥ 30% lebar frame; tidak ada objek terpotong di tepi; satu kartu HUD per beat.
  - Lighting: adegan jangan terlalu gelap. Key hangat + rim dingin per beat, exposure cukup (bukan BLACK frame).
- Hindari: Points/LineSegments sebagai visual utama; jari kapsul plastik; latar gelap kosong di close-up.
- Lapisan HUD 2D: kolom "cari" (RNA pemandu), kursor potong, "tempel" (cetakan DNA) ala editor dokumen.
