# Asset Manifest — EP53 Statistik Hendra Setiawan

Style: FELTCRAFT

## Proyek
- Basis: salinan `src/`, `scripts/`, `sfx/`, `package.json`, `tsconfig`, `remotion.config` dari studio seri `AUDIRA_SEJARAH_SEPAK_BOLA_2026/studio` ke `EP53/project` (studio dipakai sesi EP54–57, tidak diubah). `node_modules` dan `public/{brand,fonts,glb,hdri}` berupa junction.
- `core/scene/FilmScene.tsx` disalin dari EP12 Lupa Mimpi (AUDIRA_SAINS_ANAK_2026).
- Kode episode: `project/src/episodes/hendra/` (timeline.ts, felt.tsx, scenes.tsx, Hud.tsx, Ep53Film.tsx, Cover.tsx).

## Model 3D (GLB nyata, dari `E:/ASET/ASSET-AUDIRA/downloads/glb/`, salinan di `project/public/models/ep53/`)

| File | Ukuran | Adegan | Peran |
|---|---|---|---|
| layer-cake-45d142.glb | 21,8 KB | hook, cover | kue ulang tahun 35 |
| match-scoreboard-58f51e.glb | 111,4 KB | intro | papan skor 631/240 |
| stage-lighting-truss-run-34a824.glb | 73,6 KB | kido | panggung final Olimpiade |
| bamboo-notice-board-f1e26d.glb | 106,7 KB | daddies | papan 11 final |
| trophy-cabinet-e963ac.glb | 83,3 KB | rare | lemari 4 gelar |
| amphitheatre-bench-row-d72422.glb | 20,3 KB | payoff (2×) | tribun Istora |

Objek lain (boneka wol, raket, kok pompom, lapangan, piala, medali, kalender, lencana, konfeti) dibuat dari primitif flanel di `felt.tsx` / `scenes.tsx`.

## Audio
| File | Isi |
|---|---|
| audio/vo.wav, project/public/audio/vo.wav | VO Cartesia voice 04b567df…, 93,96 dtk |
| audio/vo-words.json | timing per kata (karaoke + callout) |
| audio/sfx.wav, project/public/audio/sfx.wav | stem SFX (`npm run sfx`, cue auto, dari docs/SHOTLIST.md) |

## Brand
- AudiraSignature + AudiraOutro (code SPORTFACTS), kit `CHANNEL_BRAND/channel-brand-audira-sport-facts/src/` (wordmark/symbol/horizontal reversed).
- "Created by Agus Dwi R." di outro card.

## Hak dan konten
- Tanpa wajah orang nyata (boneka wol tanpa wajah), tanpa logo BWF/IOC/PBSI. Nama dan angka sesuai `research/SOURCE_REGISTER.md`.
