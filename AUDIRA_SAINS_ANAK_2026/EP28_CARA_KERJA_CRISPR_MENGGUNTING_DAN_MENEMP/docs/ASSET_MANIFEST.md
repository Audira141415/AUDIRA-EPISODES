# ASSET_MANIFEST — Cara Kerja CRISPR (`EP28`) · NANOFORGE

Katalog GLB tidak punya molekul (`dna`, `virus`, `scissors` = 0 hasil, 2026-11-25). Objek molekul = mesh prosedural PBR (tube/capsule/instanced, material frosted/transmission), bukan Points/LineSegments. GLB nyata dipakai untuk adegan makro.

| Chapter | Objek | Sumber | Catatan |
|---|---|---|---|
| c00, c03, c04, c07 | Heliks DNA dokumen (basa berlabel) | prosedural instanced capsule + tube | basa merah = emissive merah |
| c00, c02–c04, c06 | Cas9 (clam dua lobus) | prosedural (lathe/sphere sculpt) transmission | RNA pemandu = tube oranye menyala |
| c01 | Bakteri, fag, rak arsip | prosedural (capsule; ikosahedron + ekor) | |
| c02 | Ilmuwan (siluet), mikroskop, rak tabung | GLB `senior-scientist-631736`, `research-microscope-77ce04`, `sample-tube-rack-3a32bd` (E:/ASET/ASSET-AUDIRA/downloads/glb/) | siluet backlit, wajah tak terlihat |
| c05 | Medali Nobel, sel darah sabit/bulat, dokter | prosedural (disk/torus); GLB `doctor-d49de0` opsional | |
| c06 | Pohon keluarga node | prosedural sphere + tube | tanpa wajah |
| Outro | outro card | `shared/assets/brand/audira-outro-card.svg` + brand kit `channel-brand-audira-sains` | |
| SFX | whoosh, snip, beep, chime, drone | `npm run sfx` (sesi B) | VO ≥12 LU di atas SFX (G18c) |
