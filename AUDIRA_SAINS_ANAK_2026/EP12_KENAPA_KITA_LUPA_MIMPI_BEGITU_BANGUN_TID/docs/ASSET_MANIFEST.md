# ASSET_MANIFEST — Kenapa Kita Lupa Mimpi Begitu Bangun Tidur (EP12)

Style: FELTCRAFT

Engine Remotion + R3F, tier hybrid. Tokoh dan set utama = benda flanel prosedural dari kit FELTCRAFT (`F:/AUDIRA-SKILL-MOTION/kits/feltcraft/`: `Fuzzy`, `feltMaterial`, `fuzzShellMaterial`, `yarnMaterial`, `WoolFox3D`, `FeltLandscape3D`) — ini bahasa visual style, bukan primitif polos: setiap bentuk punya serat felt, fuzz shell, dan jahitan. Props kamar dari katalog GLB lokal `E:/ASET/ASSET-AUDIRA/downloads/glb/` dengan material diganti felt/kayu (GLB tint mentah terbaca plastik, lihat memory FELTCRAFT).

Referensi gold: `F:/AUDIRA-SKILL-MOTION/kits/feltcraft/gold/sains-anak-EP02/` (GOLD.json, code/scenes, contact sheet).

## Karakter
| Aset | Sumber | Scene | Catatan |
|---|---|---|---|
| Kopi si rubah wol + topi tidur | kit `scene/WoolFox3D.tsx` + topi `Fuzzy` CONE teal + pompom | S1, S4, S5, S8, S9 | pose on twos; slot `children` untuk pensil/buku |
| Rubah kedua (tidur) | `WoolFox3D` warna krem-cokelat | S5 | pose tidur meringkuk |
| Tikus flanel | `Fuzzy` SPHERE/CONE abu `#9A9AA6`, telinga merah muda, mata manik | S6 | bukan GLB `desk-mouse` (itu mouse komputer) |

## Props GLB
| Aset | id / type | Path lokal | Scene |
|---|---|---|---|
| Jam dinding | `wall-clock-0c555c` / prop | `E:/ASET/ASSET-AUDIRA/downloads/glb/prop/wall-clock-0c555c.glb` | S2, S5 |
| Meja samping kasur | `bedside-table-740c6b` / prop | `E:/ASET/ASSET-AUDIRA/downloads/glb/prop/bedside-table-740c6b.glb` | S1, S8, S9 |
| Rak buku | `bookshelf-5e881a` / ultra | `E:/ASET/ASSET-AUDIRA/downloads/glb/ultra/bookshelf-5e881a.glb` | S1, S9 (dinding kamar) |
| Buku sampul keras | `lefthand-item-30f012` / ultra | `E:/ASET/ASSET-AUDIRA/downloads/glb/ultra/lefthand-item-30f012.glb` | S8 (buku mimpi; sampul diganti felt + jahitan "AUDIRA") |
| Lampu lantai | `floor-lamp-f0ba3f` / ultra | `E:/ASET/ASSET-AUDIRA/downloads/glb/ultra/floor-lamp-f0ba3f.glb` | S5, S9 (lampu tidur hangat) |

Semua GLB: material di-override (`feltMaterial` / kayu roughness 0.55 clearcoat 0.3), cek still tiap kali dipindah. GLB ber-rig (bila ada) wajib `SkeletonUtils.clone`.

## Set prosedural flanel
| Set | Komponen | Scene |
|---|---|---|
| Kamar Kopi | kasur kotak felt dengan selimut patchwork + feston, bantal `Fuzzy`, karpet bulat running stitch, jendela berbingkai spool | S1, S4, S8, S9 |
| Gelembung mimpi | bola wol krem + fuzz 1 shell, isi ikan terbang felt + awan pompom; terurai = tube `plyMaterial` | S1, S2, S3, S9 |
| Otak berlaci | ellipsoid felt `#E8A0A8` + alur jahit rust; laci papan kayu berlabel "INGATAN PANJANG · AUDIRA SAINS" | S2 |
| Kota malam | rumah felt (prisma jahit), bukit `FeltLandscape3D` diwarnai biru-ungu, bulan kancing, bunting REM/NREM | S3 |
| Jendela berembun | bingkai kayu, panel felt opak abu-biru bercak, jejak usapan | S4 |
| Kasur kembar | dua kasur felt, gelombang suara = busur benang | S5 |
| Sarang + cutaway kepala tikus | lingkar benang cokelat, kancing hipotalamus emissive, kuda laut felt hipokampus, bola ingatan wol | S6 |
| Pamidangan sulam | ring kayu + linen, jaring `plyMaterial` kusut → rapi, jarum rajut | S7 |
| Notions FG | gulungan benang + jarum rajut, spool, pompom (kit) | semua |

## HUD / brand
| Aset | Path | Catatan |
|---|---|---|
| SafeLabel | `starter/src/core/hud/SafeLabel.tsx` | pelat krem, ink `#4A2E1E`, ≥ 44 px |
| Icon | `src/core/icons` (lucide) `Clock`, `Moon`, `Ear`, `NotebookPen` + `ICON_HUD` | callout S2, S3, S5, S8 |
| Outro | `<AudiraOutro code="SAINS">` | wajib (channel gate) |
| Brand kit | `F:/AUDIRA-EPISODES/CHANNEL_BRAND/channel-brand-audira-sains/src/` | wordmark/symbol reversed |
| Tanda tangan | `AudiraSignature` seed `sains-anak-EP12`, handle `@AudiraSains` | lapisan terakhir |

## Audio
| Aset | Sumber |
|---|---|
| VO | Cartesia voice `04b567df-2923-4b0c-896b-4b7df0a07e1a` (Sesi B, teks dari `docs/SCRIPT.md`) |
| SFX | `npm run sfx` dari SHOTLIST + timing VO (whoosh potongan, pop teks, tick jam, riser S7 + impact S8), TARGET_LUFS sesuai G18 (cek G18c ≥ 12 LU) |
