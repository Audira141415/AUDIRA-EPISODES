# Asset Manifest — Evolusi Manusia (`EP27`, CHRONICLE, Remotion 2D)

Engine 2D: tidak ada GLB. Semua visual digambar di kode (SVG/Canvas) dengan library CHRONICLE 2D dari EP29 Rudy Hartono (`AUDIRA_SHORT_BARU_2026_11_23/EP29_RUDY_HARTONO_8X_ALL_ENGLAND/project/src/lib`). File itu disalin ke `project/src/lib` EP27, dan tidak diedit di tempat asalnya.

| Chapter | Aset | Sumber / cara | Status |
|---|---|---|---|
| semua | Siluet manusia berpose + kontur emas | `lib/fig.tsx` (diberi proporsi per spesies: sapiens, Neanderthal kekar, floresiensis 106 cm, Denisova berkabut) | salin + parameter baru |
| semua | Stempel tanggal, counter, kartu callout, pin | `lib/hud.tsx` | salin |
| c00, c02, c04 | Set bukit senja, padang salju, hutan tropis | `lib/set.tsx` + gradien mood baru | salin + set baru di file EP27 |
| c01, c04, c05 | Peta dunia (Afrika, Eropa, Siberia, Indonesia, Filipina) | GeoJSON garis pantai Natural Earth 110m → path SVG, digambar emas | buat di sesi B |
| c01 | Tengkorak fosil siluet | path SVG digambar tangan (tanpa wajah) | buat |
| c03 | Interior gua + tulang jari | SVG berlapis + mask berkas senter | buat |
| c06 | Untai DNA dua warna | heliks prosedural 2D (SVG path parametrik) | buat |
| c07 | Timeline bercabang + cermin | SVG + mask | buat |
| outro | Logo, outro card, `AudiraSignature` | `project/src/brand/` (template episode) | ada |
| audio | VO Cartesia voice `04b567df-2923-4b0c-896b-4b7df0a07e1a` | `audira_generate_voiceover` dari teks `docs/SCRIPT.md` | sesi B tahap 6 |
| audio | SFX: angin, api, tetes gua, serangga, stamp, tick, whoosh, chime | pustaka SFX studio (`project/sfx/`) | sesi B tahap 7 |
