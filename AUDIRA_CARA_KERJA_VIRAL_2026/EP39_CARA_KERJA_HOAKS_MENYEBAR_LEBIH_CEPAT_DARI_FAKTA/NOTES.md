# NOTES — EP39 Hoaks Cepat

## Final (2026-11-28, sesi C)
- Acc pengguna: "Acc, render" (2026-11-28).
- `FINAL_EP39_HOAKS_CEPAT.mp4`: 5430 frame, 1080×1920 @ 60 fps, 179.8 MB.
- Audio: −13.6 LUFS, true peak −2 dBFS. G18c gap 18.4 LU.
- Metadata + tanda tangan Ed25519 VALID, C2PA tertanam. Outro AUDIRA + Created by Agus Dwi R. ada.
- Style BROADCASTFORGE, juri terbaik 3.50 (R1 3.50, R2 2.83). Diterima langsung final per G21.
- Audit look: "PERLU POLES: depth capped at 3". Tidak dipoles, sesuai keputusan G21.

## Pelajaran
- Render segmen sekuensial hang di part 39 (frame 3532): `delayRender` milik SceneText "DI INDONESIA" tidak pernah dilepas. Still tunggal di frame yang sama lolos.
- Penyebab: troika `sync()` tidak memanggil callback bila mesh tidak perlu sync lagi.
- Fix di `project/src/core/polish/Drei.tsx`: hold dilepas otomatis setelah 8 detik. Perlu dibawa ke template core.

## Delivery
- Caption 6 platform: `SOCIAL_CAPTIONS.md` (validator ok).
- Jadwal tayang Rabu 2 Des 2026 19:00–20:40 WIB.
- 3 scheduled task review: ep39-hoaks-review-24h/72h/7d.
