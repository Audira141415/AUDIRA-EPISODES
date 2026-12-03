# HANDOFF — Upload @AudiraSains (2026-11-26, sesi 1)

## Status
- Channel AUDIRA Sains, Studio `UC0Wn15Pp3YYLM90e534Gsxg`, UI bahasa Indonesia. Jadwal + riset jam: `UPLOAD_PLAN.md` (disetujui pengguna). Metadata: `meta.json` / `M.js` (key 1–10: t, d, g, dt, tm).
- Audience: bukan untuk anak. Label AI: Ya.
- SELESAI terjadwal (dialog konfirmasi "akan ditetapkan menjadi publik"): #1 (27 Nov 13.00), #2 (27 Nov 19.00), #3 (28 Nov 10.00, cek di tabel), #4 (28 Nov 19.00), #5 (29 Nov 10.00), #6 (29 Nov 19.00). Upload file masih berjalan di tab Studio; jangan tutup tab.
- SISA: #7 (30 Nov 13.00), #8 (30 Nov 19.00), #9 (1 Des 13.00), #10 (1 Des 19.00). Tag tiap nomor ada di meta.json key g.

## Cara
- Server file: `python -I F:/AUDIRA-EPISODES/_UPLOAD_SAINS/serve.py` (port **8767**).
- Inject `helpers.js` + isi `M.js` ke tab Studio (hilang bila reload).

## Helper di tab (UI bahasa Indonesia; definisikan ulang bila tab reload)
- `window.M` = fetch `http://127.0.0.1:8767/meta.json` (eval diblok CSP).
- `__new(n)`: tutup dialog, Buat > Upload video, `__send([M[n].file])`, `__s1b(n)` (judul+desk lewat aria-label "Tambahkan judul"/"Beri tahu penonton", radio VIDEO_MADE_FOR_KIDS_NOT_MFK, "Tampilkan lebih banyak", VIDEO_HAS_ALTERED_CONTENT_YES, fokus Tag).
- Lalu `computer type` tags + koma akhir, lalu `__done(n)`: `__s2` (step-badge-3, expand #second-container-expand-button, tanggal "1 Des 2026", jam "13.00", zona = GMT+0700 lokal) + `__fin` (#done-button "Jadwalkan") + `__ok` (klik "Oke" pada "Kami masih memeriksa konten Anda").
- Bungkus output dengan `__clean()` (filter blokir teks berisi ? = &).

## Selesai bila
Studio Shorts AUDIRA Sains: 10 baris Terjadwal sesuai tabel UPLOAD_PLAN.md, 0 draf.

## SELESAI (2026-11-26, sesi 1)
- #1–#10 semua sudah diisi metadata + dijadwalkan (dialog konfirmasi tiap nomor: tanggal/jam sesuai UPLOAD_PLAN.md).
- Tabel Shorts: #1–#5 "Dijadwalkan". #6–#10 masih mengupload file saat dicatat; jadwal ikut tersimpan dan berlaku setelah upload+proses selesai. Tab Studio harus tetap terbuka sampai semua upload 100%.
- Server 8767 boleh dimatikan setelah semua upload selesai (file sudah ada di memori tab).
- Upload berikutnya: lanjut dari Rab 2 Des 2026 13.00 (slot Sen–Jum 13.00 & 19.00, Sab–Min 10.00 & 19.00).

## SELESAI (2026-12-03, sesi 2) — batch 2 #11–#26
- `build2.mjs` membuat hardlink `11_EP11.mp4` … `26_EP28.mp4` + meta key 11–26 (slot 4 Des 13.00 s/d 11 Des 19.00).
- Terverifikasi di tabel Shorts: 16 baris "Dijadwalkan", judul benar, tanggal 4–11 Des (2 per hari).
  - #11 EP11 4 Des 13.00 · #12 EP13 4 Des 19.00 · #13 EP14 5 Des 10.00 · #14 EP15 5 Des 19.00
  - #15 EP16 6 Des 10.00 · #16 EP17 6 Des 19.00 · #17 EP18 7 Des 13.00 · #18 EP20 7 Des 19.00
  - #19 EP21 8 Des 13.00 · #20 EP22 8 Des 19.00 · #21 EP23 9 Des 13.00 · #22 EP24 9 Des 19.00
  - #23 EP25 10 Des 13.00 · #24 EP26 10 Des 19.00 · #25 EP27 11 Des 13.00 · #26 EP28 11 Des 19.00
- Cara cepat: kirim banyak file sekaligus lewat satu dialog upload, lalu klik pensil per file di panel progres. Isi meta, tag dan jadwal. "Jadwalkan" bisa saat file masih mengupload (klik Oke pada "masih memeriksa", ulangi jadwal).
- Bila dialog belum siap, meta kosong (terjadi pada #21/#23/#24). Perbaikan lewat halaman Detail video: isi judul/desk, "Tampilkan lebih banyak", label AI Ya, tag, Simpan.
- Sisa final Sains belum diupload: tidak ada di daftar batch ini. Upload berikutnya mulai Sab 12 Des 2026 10.00.
