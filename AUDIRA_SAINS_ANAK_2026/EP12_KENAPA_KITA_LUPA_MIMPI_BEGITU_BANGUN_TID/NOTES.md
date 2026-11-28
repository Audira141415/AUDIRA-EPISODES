# NOTES — Kenapa Kita Lupa Mimpi Begitu Bangun Tidur? (`EP12`)

> Tahap 10–11. Channel AUDIRA Sains (@AudiraSains). Style FELTCRAFT, Remotion + R3F hybrid (+ 1 hero shot Blender Cycles).
> Acc render final dari pengguna (2026-11-28, Sesi C): "Acc, render final".

## Yang berhasil (worked)
- FELTCRAFT (diorama flanel, Kopi si rubah wol, gelembung mimpi wol yang terurai jadi benang) cocok untuk topik "lupa" yang abstrak: metafora visual langsung terbaca. Juri buta draf 3.83 LOLOS di putaran pertama, motion 5/5.
- Hero shot Blender `journal` (99 frame, Cycles 96 sampel, 22,3 dtk/frame, ±37 menit) sebagai pembuka payoff S8 menyatu dengan adegan R3F.
- Mix G18 revisi: final −13,6 LUFS, true peak −1,9 dBFS, VO 12,5 LU di atas SFX (G18c).
- Struktur 6 tahap (hook → jawaban pertama tanpa blok konteks → pengembangan → penjelasan → payoff → outro loop) dengan klaim hati-hati ("menduga", "penelitian kecil", "belum terbukti pada manusia").

## Yang gagal (failed) + perbaikan (fix)
- `render:final` tanpa `--out` hanya mencetak usage. Fix: selalu pass `--out=../out/FINAL_<EP>_<SLUG>.mp4`.
- Gerbang kamera G13 gagal: medianSpeed 0,037 < 0,04. Kamera sama dengan draf yang di-acc dan juri motion 5/5, jadi di-override `--skip-camera-gate` dengan alasan tercatat. Pelajaran: jalankan `audit:camera` di draf dan naikkan sedikit kecepatan dolly adegan diam sebelum acc.
- Gerbang channel menandai handle "@audira" di `src/scenes/news/PenggantiGibranWapres.tsx`, komp template dari scaffold yang tidak dipakai MimpiFinal. Override `--skip-channel`. Fix ke depan: buang komp template news dari `Root.tsx` scaffold.
- Render tanpa `--title/--slug/--ep` tidak menulis metadata kepemilikan dan tanda tangan. Diperbaiki tanpa render ulang: `remuxWithMeta` + `signFile/embedSignature` + C2PA dari `scripts/lib/` langsung pada MP4 (signature VALID, keyId 498c3302271aadce). Ke depan: selalu pass `--title --slug --ep` di perintah render final.
- Audit look otomatis final menahan material di 3 ("PERLU POLES"), sedangkan juri buta memberi material 4. Catat sebagai selisih metrik vs juri, bukan blocker.

## Teknis
- Offset VO: 0 (VO dikunci 78,72 dtk; film 81,62 dtk, outro 78,72–81,6).
- Parameter render: `npm run render:final -- --comp=MimpiFinal --out=../out/FINAL_EP12_LUPA_MIMPI.mp4 --vo=public/audio/vo.wav --sfx=public/audio/sfx.wav --log=error --skip-camera-gate="..." --skip-channel="..."`, lalu metadata: title "Kenapa Kita Lupa Mimpi Begitu Bangun Tidur?", comment `AUDIRA-sains-ep12-lupa-mimpi-EP12 | audira.my.id`.
- Output: `out/FINAL_EP12_LUPA_MIMPI.mp4` 1080×1920 @ 60, 4896 frame, 81,62 dtk, ±91 MB. Loudness in −16,4 → out −13,6 LUFS (gain +2,80 dB), TP −1,9 dBFS.
- Jadwal tayang: Rabu 2 Des 2026, 19:00–20:40 WIB (6 platform). Review terjadwal: `ep12-lupa-mimpi-review-24h` (3 Des 19:00), `-72h` (5 Des), `-7d` (9 Des).

## Pasca-tayang (24j / 72j / 7h)
| Waktu | Views | Avg durasi/retensi | Hook bertahan? | Komentar |
|-------|-------|--------------------|----------------|----------|
| 24j | | | | |
| 72j | | | | |
| 7h | | | | |
