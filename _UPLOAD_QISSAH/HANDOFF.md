# HANDOFF — TikTok @audira.qissah (2026-12-04, sesi 1)

## Status
- Profil diubah: username `@audira.qissah`, nama AUDIRA QISSAH, bio baru. **Foto profil masih logo DEV** (ganti manual oleh pengguna).
- 79 short QISSAH (hardlink `NN_<SERI>_EPxx….mp4` di folder ini, dibuat `build-tiktok.mjs`), metadata `meta_tiktok.json` (file, dt, tm, caption). Slot: 2 per hari 12:00 dan 19:00 WIB mulai 5 Des 2026 (#79 = 13 Jan 2027).
- **#1–#50 TERJADWAL** (5 Des 12:00 … 29 Des 19:00). Diverifikasi di /tiktokstudio/content: 50 slot unik GMT+7, 0 deskripsi berawalan nama file, label AI aktif.
- **#51–#79 (29 video) TERTUNDA.** Saat klik Schedule #51, TikTok menolak dengan toast "You can only schedule up to 30 posts." Angka 30 tidak cocok dengan 50 post yang sudah lolos; kemungkinan batas berlaku per periode/akun baru. Tidak ada post #51 yang tersimpan.

## Lanjut nanti
- Coba lagi beberapa hari lagi (setelah sebagian post tayang), mulai dari #51 (30 Des 12:00). Bila toast batas muncul lagi: berhenti dan lapor.
- Bila tanggal slot sudah lewat, geser jadwal (`build-tiktok.mjs` baris tanggal mulai) dan buat ulang `meta_tiktok.json` untuk sisa nomor.

## Resep (Claude in Chrome, TikTok Studio upload)
- Helper: `F:\temp\claude\s\976817750518\scratchpad\helpers_q.js` (scratchpad, bisa hilang; salin bila perlu). Inject di /tiktokstudio/upload, pengguna klik label merah lalu pilih semua mp4 + `meta_tiktok.json` (file masuk `window.__all`, TM dari JSON; hilang saat reload).
- Loop: `__run(a,b)` tanpa await, pantau `__LOG`. Per video: `__one` (upload, deskripsi, jadwal, AI) lalu `__fire` (cek `__check`, klik Schedule).
- Deskripsi: tunggu teks "Uploaded（" muncul dulu, baru seleksi teks daun (TreeWalker) + paste sintetis; cek innerText SAMA PERSIS, ulangi bila gagal. Paste sebelum upload selesai = caption ditambahkan di belakang nama file (bug #9/#12/#14/#16, sudah diperbaiki).
- Dialog akun baru: "Allow your video to be saved…" klik Allow; "Turn on automatic content checks?" klik Cancel.
- Toast ditangkap MutationObserver ke `window.__toasts` untuk membaca pesan batas.
- Kecepatan ±1,5–2,5 menit per video.
