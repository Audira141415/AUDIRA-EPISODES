# NOTES — EP60 Rekor Badminton Indonesia yang Tidak Diketahui Banyak Orang

## Acc render final di muka (gerbang tahap 9 terbuka)
Kutipan pengguna (2026-11-29, via sesi induk): "jalankan langsung 5 task sampai ke pembuatan video final berhasil ... setiap hand over langsung mulai jgn menunggu manual"
Bila juri LOLOS atau near-pass (>=3.5 tanpa aspek <2.5), update stage final `approved: true` dan render final tanpa menunggu.

## Keputusan
- Style BATIKFORGE (Remotion + R3F hybrid), dipilih sesi induk. Jangan pakai VOXELVERSE/TIMEFORGE/TACTICBOARD/FILM16 (sesi saudara).
- Hook diperbaiki: 7x beruntun = Rudy Hartono All England 1968–1974 (bukan Piala Thomas).

## Yang berhasil (worked)
- (diisi tahap 10)

## Yang gagal (failed) + perbaikan (fix)
- (diisi tahap 10)

## Sesi B: hasil juri (2026-11-30)
- BATIKFORGE: r1 2.83, r2 3.42, lalu G21 ganti style.
- MARBLEMUSEUM: r1 3.42, r2 3.67 (L3.5 M3.0 D4.0 C3.5 Mo4.0 R4.0). Diterima 3.67 (near-pass) setelah 2 putaran; tidak dipoles lagi.
- Aspek lemah: emas masih terbaca perunggu, hotspot cangkir f7, adegan c01/c03/c06 berantakan, handle 34px (minimum 36px).

## Sesi C · Final (2026-11-30)
- Handle outro dinaikkan 34 → 38 px (`project/src/brand/AudiraOutro.tsx`).
- Fix bug kamera: `c06` punya 2 beat tapi 3 key, crash preflight di 82.5 s (`Cannot read properties of undefined (reading 'az')`). Ditambah key ke-4 `{ az: 18, d: 2.9 }`.
- Override render final (alasan):
  - `--skip-memory-gate`: near-pass juri buta MARBLEMUSEUM r2 3.67 (min aspek 3.0) setelah 2 putaran, DITERIMA per aturan near-pass ≥ 3.5.
  - `--skip-channel`: temuan hanya di `src/scenes/news/PenggantiGibranWapres.tsx` (template lain, handle "@audira"), tidak dipakai BadmintonFinal.
- FINAL_VIDEO.mp4: 6030 frame, 1080×1920 @ 60, 100.5 s, -13.6 LUFS, TP -1.9 dBFS. G18c gap 16.3 LU. Signature Ed25519 VALID + C2PA. qa-video PASS (77 temuan direview: subtitle karaoke, chip HUD, gerak kamera, semua disengaja).
- Audit look final: "PERLU POLES: depth capped at 3 or lower". Tidak dipoles (brief sesi C: dilarang poles/ganti style); catatan untuk episode MARBLEMUSEUM berikutnya.
- Caption 6 platform lolos validator. Tayang Selasa 15 Des 2026 19.00–20.40 WIB. Review terjadwal: 16 Des, 18 Des, 22 Des 2026 20.00 WIB.
