# NOTES — `Sains "kenapa" untuk umum & pelajar: fisika, biologi, kimia, bumi, astronomi` (`EP18`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- <...>

## Yang gagal (failed) + perbaikan (fix)
- <...>

## Teknis
- Offset VO: <...>
- Parameter render: <...>

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |

## Acc di muka pengguna (2026-11-29)

> "patuhi aturan mcp jgn melangkahi dan approve sampai vidoe jadi"

Membuka gerbang tahap 9 (render final). Gerbang juri buta, look.json, audio G18 dan caption tetap berlaku.

## Sesi A (2026-11-29)
- Style NEKAT (dipilih AI), engine Remotion + R3F; kit dipakai sebagai resep look + tata bahasa counter xN, bukan director (kit maks ~45 dtk).
- Naskah 203 kata (~86 dtk), tidak dipadatkan; teks TTS memakai "Audira".

## 2026-11-29 — Sesi B: CHARACTERFLOW gagal juri (G21)
- Juri buta putaran 1: 3.17 (L3 M3 D3 C3 Mo4 R3). Putaran 2 setelah poles: 3.33 (L4 M3 D3 C3 Mo4 R3). Tidak near-pass. record_score + append_lesson failed tercatat.
- Kelemahan: adegan mikro 45.27/56.2 datar satu bidang, ring shield 56.2 terbaca grafis acak, dokter terpotong kiri 69.97/91.13, kartu menabrak papan LAB, "BANYAK" kontras 1.6:1.
- Brief menyebut ganti ke NEGERI, tapi kit NEGERI = seri "bikin negara dari nol" (peta, bangunan, host chibi) — tidak cocok topik antibiotik. audira_recommend_fallback_style: exhausted, "Boleh finalkan draf terbaik (style-exhaustion override)". Keputusan ditanyakan ke sesi induk.

## 2026-11-29 — Sesi B: rebuild BEDAH (keputusan pengguna)
- Pengguna memilih "Rebuild in BEDAH" setelah CHARACTERFLOW gagal dan NEGERI dinilai tidak cocok (recommend_fallback_style habis).
- Kode look BEDAH diport ke `project/src/kits/bedah/`; adegan ditulis ulang. Ceiling draf semua 4, kamera 5/5.
- Juri buta r1: 3.17 (lighting 3, material 3, depth 3, composition 3, motion 4, readability 3). Lemah: adegan lab datar, beat plasmid 56.2 tidak terlihat, busa tanpa tangan 91.13, crop di 5.6/45.27/86.5. Poles r2 berjalan.
- Juri buta r2: 3.17 lagi (aspek sama, motion 4). Batas 2 putaran BEDAH tercapai, tidak near-pass. Lemah: lab/rak/wastafel masih datar, tekstur bata pada bakteri terbaca tanah liat, tangan prosedural low-poly (gagal mute test 91.13).
- Status: 3 style gagal (NEKAT 3.00, CHARACTERFLOW 3.33, BEDAH 3.17). Fallback style sudah habis. Berhenti, menunggu keputusan pengguna. Stage draft belum done, belum commit.

## 2026-11-29 — Style ke-4: PAPERWORLD (keputusan pengguna "coba style ke-4")
- G21 setelah NEKAT 3.00, CHARACTERFLOW 3.33, BEDAH 3.17 gagal. PAPERWORLD: juri rata 3.66 (34 data), gold 4.17; reskin PaperSkin (port EP77 Katakombe) pernah naikkan 3.33 ke 3.83 dalam satu putaran.
- Ini style terakhir: gagal 2 putaran berarti berhenti dan lapor.
- Catatan: STATUS sempat menampilkan tahap 8 centang / fase C tanpa juri lolos; draf belum benar-benar lolos.

## 2026-11-30 — PAPERWORLD r2 juri 3.33 (L3 M2.5 D3 C3 Mo5 R3.5); poles r3 atas perintah pengguna
- Pengguna: "coba poles sekali lg" — override eksplisit batas 2 putaran per style (G21) untuk episode ini, satu putaran saja.
- Fokus r3: material jangan faceted CG (smooth shading + grain kuat + tepi potong tebal), cahaya kontras (matahari rendah kuat, hemi turun), framing hook & dinding ditarik mundur.
- r3 juri buta: L3.5 M3 D3.5 C3.5 Mo4 R3.5, rata 3.50 → **diterima 3.50 setelah 2 putaran** (+1 poles override pengguna). Near-pass, lanjut render final.
- Acc final di muka (2026-11-30, via sesi induk): "buatakn 1 video short cek topik yg blm memiliki final lakuakn render skalian". Gerbang tahap 9 terbuka.

## 2026-11-30 — Final & Delivery
- Render: `npm run render:final -- --comp=AntibiotikFinal --out=../FINAL_EP18_ANTIBIOTIK.mp4 --vo=public/audio/vo.wav --sfx=public/audio/sfx.wav --title=... --slug=antibiotik --ep=EP18 --skip-memory-gate="near-pass juri buta r3 3.50 DITERIMA (G21 + poles override pengguna)"`.
- Gate memory dilewati dengan alasan di atas: juri buta r3 3.50 near-pass (bukan LOLOS ≥3.8), diterima per G21.
- Hasil: 1080×1920 60 fps, 5760 frame, 96.01 dtk; −13.6 LUFS, TP −1.8 dBFS; signature Ed25519 VALID + C2PA. qa-video PASS (65 CHECK direview, semua disengaja). QA GREEN.
- Audit look final: "PERLU POLES: depth ≤3" (sejalan skor depth juri 3.5). Dicatat, tidak dipoles.
- Cover baru dari AntibiotikPreview 45.27 dtk; THEME_CHECK 8 baris ya.
- Jadwal: Jumat 4 Des 2026, 19:00–20:40 WIB (TikTok → Threads). Caption lolos validator. SUBTITLES.srt 28 cue.
- Review terjadwal: ep18-antibiotik-review-24h (5 Des 19:00), -72h (7 Des 19:00), -7d (11 Des 19:00).
- Sesi: dilanjutkan di sesi yang sama setelah compaction (counter handover s6, tidak dibuka sesi baru).
