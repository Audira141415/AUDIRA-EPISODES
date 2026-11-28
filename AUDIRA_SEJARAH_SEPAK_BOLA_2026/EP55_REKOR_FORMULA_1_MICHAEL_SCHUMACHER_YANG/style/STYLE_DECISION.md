# STYLE_DECISION — Rekor Formula 1 Michael Schumacher yang Baru Disamai 15 Tahun Kemudian (`EP55`)

> Tahap 3. Style + engine dipilih AI tanpa acc (keputusan pengguna 2026-11-23). Klaim di `../_style/STYLE_CLAIMS_2026-11-28.md`.

- **Tanggal:** `2026-11-28`
- **Engine:** Remotion + R3F (3D), studio seri `studio/`, scene `studio/src/scenes/sf55`, comp `Sf55Final`
- **Style terpilih:** `Y2KCHROME` (kit `studio/src/kits/y2kchrome`)
- **Alasan (awam, terkait topik):** cerita ini soal trofi dan rekor. Trofi krom mengilap, mobil F1 berlapis logam, dan rak trofi yang memantulkan cahaya studio membuat "7 gelar" dan "91 kemenangan" terasa seperti benda berharga yang bisa dihitung di layar. Belum pernah dipakai seri ini.
- **Alternatif ditolak:** `RETROWAVE` — sudah dipakai EP14 seri ini; `TOYDIORAMA` — tercatat di EP04/EP05 seri ini; `DATAPHYSICAL`, `BROADCASTFORGE`, `FELTCRAFT`, `BRONZEFORGE` — diklaim sesi EP53/54/56/57.
- **Cover topik:** frame hook (counter krom "7" + "91", mobil F1 krom melintas)
- **approved:** `n/a` (gerbang style dihapus 2026-11-23; acc render final dibuka di muka, lihat NOTES.md)

## Parameter dari motion memory (`audira_style_memory get Y2KCHROME`)
- Wajib diterapkan: krom metalness 1, roughness ~0.07, clearcoat 1, iridescence ~0.55, tanpa tint dasar; env dengan softbox putih + pita navy di bawah horizon; `scene.environmentIntensity` ~0.45, krom punya envMap sendiri. Langit gradien dalam (aqua ke biru tua/ungu), key 3.1, bayangan kontak navy di bawah tiap prop.
- Parameter terbaik: Finish `APPLE_STUDIO_CLEAN`, exposure 0.86, bloomThreshold 1.05.
- Hindari: langit pucat (pearl), lantai putih yang menyatu dengan prop; setengah bawah frame kosong (kritik juri seri EP52).
- Model GLB nyata: mobil F1/balap, trofi, bendera dari `E:/ASET/ASSET-AUDIRA/downloads/glb/`. Tanpa logo tim/sponsor nyata dan tanpa wajah (siluet helm).
