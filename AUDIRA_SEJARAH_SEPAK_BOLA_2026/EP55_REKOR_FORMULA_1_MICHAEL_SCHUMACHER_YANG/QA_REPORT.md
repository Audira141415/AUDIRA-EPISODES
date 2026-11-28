# QA_REPORT — EP55 Rekor Schumacher (final)

| Cek | Hasil | Status |
|---|---|---|
| Resolusi / fps | 1080×1920 @ 60, 6449 frame | OK |
| Durasi | 107.48 dtk (VO 103.48 + outro) | OK |
| Loudness | −14.4 LUFS integrated | OK |
| True peak | −1.7 dBFS | OK (< −1) |
| G18c VO vs SFX | −16.3 vs −37.0 LUFS = 20.7 LU | OK (≥ 12) |
| Metadata kepemilikan | title, artist, copyright, comment | OK |
| Tanda tangan | Ed25519 498c3302271aadce, VALID | OK |
| Outro AUDIRA | logo, AUDIRA Sport Facts, Created by Agus Dwi R. | OK |
| Juri draf | 3.50 (L3 M3 D3 C3 Mo5 R4), diterima G21 | OK |

Catatan: mix bawaan render-final memberi TP −0.9 dBFS, jadi audio diganti mix manual gaya EP52 + `deliver.mjs -14 -2` (detail di NOTES.md).
