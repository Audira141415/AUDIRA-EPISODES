# ASSET MANIFEST — EP24 Plankton (GLASSCRAFT, Remotion + R3F)

Root GLB: `E:/ASET/ASSET-AUDIRA/downloads/glb/` (salin ke `project/public/models/` saat scaffold).

## GLB nyata (lingkungan, terverifikasi ada)

| Chapter | Path relatif | Peran |
|---|---|---|
| c00 | `prop/beach-parasol-fd4530.glb` | Pantai, establishing hook |
| c01 | `prop/dive-marker-buoy-21beb7.glb` | Penanda permukaan laut terbuka |
| c01 | `animal/moon-jellyfish-0fa43c.glb` | Contoh zooplankton (dibuat material kaca) |
| c02 | `prop/broad-algae-frond-88a644.glb` | Lingkungan alas #1 |
| c02 | `prop/seagrass-tuft-862cc5.glb` | Lingkungan alas #1 |
| c04 | `prop/small-reef-rock-99062d.glb` | Pembanding skala |
| c04 | `animal/starfish-772749.glb` | Pembanding skala |
| c05 | `prop/table-coral-193fa6.glb` | Dasar laut rantai makanan |
| c05 | `prop/coral-rubble-seabed-tile-772a1f.glb` | Lantai dasar laut |
| c06 | `prop/tall-pine-tree-ab4108.glb` | Sisi "hutan" di timbangan |
| c06 | `prop/maple-tree-65fa12.glb` | Sisi "hutan" di timbangan |
| c07 | `vehicle/sunken-fishing-boat-061c70.glb` | Penanda dasar laut saat naik |

Kandidat tambahan (opsional, dari `ASSET_CANDIDATES.md`): `driftwood-log-89a68f`, `dry-soft-sand-tile-4a1df7`, `mushroom-coral-a2906e`, `reef-rock-pavement-tile-879f47`.

## Spesimen utama (tidak ada GLB; dibuat dari kit GLASSCRAFT)

Spesimen adalah objek kaca transmisif nyata (MeshPhysicalMaterial transmission ≥0.9, IOR 1.45–1.52, thickness), bukan Points/LineSegments/kubus polos.

| Spesimen | Konstruksi | Chapter |
|---|---|---|
| Sel fitoplankton | Kapsul kaca hijau + kloroplas internal emissive + gelembung O₂ (LiquidDroplet) | c01, c02 |
| Diatom | Silinder pipih/ kotak pil kaca berpola lubang (Lathe + alpha map pola silika) | c03 |
| Kokolitofor | Bola kaca + 12–16 keping kapur (disc buram putih) melingkupi | c03 |
| Prochlorococcus | Bola kaca kecil hijau, instanced ±40 | c04 |
| Krill | Lathe/tube tersegmen kaca oranye muda | c05 |
| Paus biru | Siluet kaca besar (Lathe + sirip extrude), frosted | c05 |
| Globe | Sphere kaca + peta laut emissive teal | c06 |
| Timbangan | Batang + 2 piring kaca | c06 |

## Kit & brand

- Kit: `F:/AUDIRA-SKILL-MOTION/kits/glasscraft/src/` (GlassSanctuary, GlassAtmosphere, GlassCard, LiquidDroplet, camera rig, GlassOverlay, materials).
- Finish: `APPLE_STUDIO_CLEAN`, exposure 1, envIntensity 0.55, AO, hdri studio, crisp directional key.
- Brand: `brand/stacked-reversed.svg`, `AudiraSignature`, ukiran "AUDIRA" di alas c03.
- SFX: whoosh, splash, bubble, glass shimmer, tick, low boom, riser, soft impact (library SFX proyek).
- VO: Cartesia voice `04b567df-2923-4b0c-896b-4b7df0a07e1a` (teks TTS tulis "Audira").
