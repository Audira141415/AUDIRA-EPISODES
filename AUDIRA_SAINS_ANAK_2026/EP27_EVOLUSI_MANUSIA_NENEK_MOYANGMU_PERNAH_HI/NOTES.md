# NOTES — `Sains "kenapa" untuk umum & pelajar: fisika, biologi, kimia, bumi, astronomi` (`EP27`)

> Tahap 10–11. Pelajaran agar episode berikut mulai dari kualitas lebih tinggi. Simpan juga ke motion memory (`append_lesson` worked/failed/fix, `set_best`).

## Yang berhasil (worked)
- CHRONICLE (Remotion 2D, parallax SVG siluet + peta + counter kinetik) cocok untuk topik evolusi/sejarah panjang: 13 shot, callout angka (315 ribu tahun, 106 cm, 1–4%, 4–6%) terbaca jelas.
- Mix G18c: VO −16.6 LUFS, SFX ducked −32.8 LUFS, gap 16.2 LU → VO jelas di atas SFX.
- Poles sebelum render final: c04 BrandPlate dipindah ke y=420 agar tidak menutup figur; c05 peta `translate(500,800) scale(0.72)` agar Australia utuh.

## Yang gagal (failed) + perbaikan (fix)
- Juri buta terbaik hanya 3.67 (near-pass, style-exhaustion override sesi B, bukan LOLOS penuh 3.8). Fix ke depan: tambah gerak kamera/parallax di adegan 2D supaya aspek motion naik.
- render-final diblok 2 gate → dilewati dengan alasan tertulis (acc pengguna):
  - memory gate: tidak ada skor juri LOLOS untuk CHRONICLE (`--skip-memory-gate`, juri 3.67 near-pass).
  - G13 camera: medianSpeed 0.032 < 0.04 (`--skip-camera-gate`, film 2D CHRONICLE parallax SVG, bukan rig R3F; juri motion 4/5).
- Font 404 saat render: PlusJakartaSans 700/800 dan BarlowCondensed SemiBold/ExtraBold dirujuk `project/src/lib/hud.tsx` tapi tidak ada di `public/fonts`. Fallback font tampil rapi (outro dicek visual). Belum diperbaiki (file bersama) → follow-up.

## Teknis
- Acc pengguna: 2026-12-02 "Acc, render final".
- Offset VO: 0.3 s
- Parameter render: `node scripts/render-final.mjs --comp=EvolusiFinal --out=../FINAL_EP27_EVOLUSI_MANUSIA.mp4 --vo=public/audio/vo.wav --offset=0.3 --sfx=public/audio/sfx.wav --parallel-safe --gl=angle --encoder=nvenc --title="…" --slug=sains-anak-EP27 --ep=EP27 --skip-memory-gate="…" --skip-camera-gate="…"` (710 s, log `out/render-final.log`).
- Final: `FINAL_EP27_EVOLUSI_MANUSIA.mp4` 218.1 MB, 5904 frame, 1080×1920 @ 60, 98.4 s.
- Audio: in −16.7 LUFS / TP −4.4 → out −13.7 LUFS / TP −1.8 dBFS (gain +3.10 dB). Lolos −14 ±1 dan TP < −1.
- Metadata MP4 (title, artist AUDIRA (Agus Dwi R.), copyright, audira_signature) dicek ffprobe; signature Ed25519 498c3302271aadce VALID; C2PA tertanam.
- Look audit: no aspect capped below 4.
- qa-video: PASS setelah review 81 CHECK (`FINAL_EP27_EVOLUSI_MANUSIA_qa-video/qa-video.review.json`): pergantian kata subtitle karaoke (y 72–78 %), counter kinetik tahun 257.541→315 ribu dan DNA 1→4 %, adegan cermin. 27 perubahan di area partikel dilihat mata, aman.
- `audira_project_layout check`: errors kosong (3 warning path absolut di file output).
- Jadwal tayang: Minggu, 13 Des 2026 mulai 19:00 WIB (TikTok → Threads tiap 20 menit). Jum 11 Des = EP25, Sen 14 Des = EP28.
- Scheduled task review: `ep27-evolusi-review-24h` (14 Des 19:00), `ep27-evolusi-review-72h` (16 Des 19:00), `ep27-evolusi-review-7d` (20 Des 19:00).

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |
