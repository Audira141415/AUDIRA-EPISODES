# ASSET_MANIFEST — Virus Bukan Makhluk Hidup, Tapi Bisa Mati (`EP15`)

Style: NANOFORGE

Katalog GLB tidak punya virus, sel, bakteri, sabun, daun tembakau, atau globe (cek `audira_search_assets` 2026-11-25 dan 2026-11-27). Subjek mikro dibuat prosedural meshPhysical (pola EP07 `cells.tsx` dan EP11 `dna.tsx`, keduanya lolos juri 3.83). Props skala manusia dari katalog GLB.

| Aset | Sumber | Adegan | Catatan |
|---|---|---|---|
| Partikel virus berduri + selaput lemak | prosedural `virus.tsx` (ikosahedron meshPhysical + duri instanced + cangkang lipid) | c00, c01, c02, c03, c07 | hero; roughness ≤ 0.16, transmission 0.4 |
| Molekul sabun (kepala + ekor) | prosedural instanced ball-stick | c01, c07 | ratusan, seeded |
| Gelembung/busa sabun | prosedural sphere transmission 1 + iridescence 1 | c00, c01, c07 | FG |
| Untai RNA tumpah | prosedural tube spline emissive | c01, c03 | |
| Sel inang + salinan virus mini | prosedural (pola `cells.tsx`) | c02, c03, c05 | pecah = pecahan cangkang |
| Bakteri berflagela | prosedural kapsul + useSurfaceGrain | c02, c05 | pembanding ukuran |
| Daun tembakau mosaik | prosedural plane melengkung + tekstur belang | c04 | daun sehat/sakit |
| Saringan porselen Chamberland | prosedural silinder keramik | c04 | |
| Labu kaca | GLB `alchemy-flask-b1b4fb` (prop) | c04 | cairan → kristal |
| Kristal jarum | prosedural heksagonal transmission 0.9 | c04 | |
| Mikroskop | GLB `research-microscope-77ce04` (prop) | c04 transisi | transisi lensa mikro→meja |
| Penggaris skala mikro | prosedural + HUD | c05 | ≤ 4 objek |
| Bola dunia + titik pandemi | prosedural sphere + tekstur peta (public) + titik emissive | c06 | |
| Plat "LAB VIRUS AUDIRA" | `LabelPlate` 3D lebar ≤ 3.1 | c06 | brand di dunia 3D |
| Wastafel | GLB `kitchen-sink-7ea438` (prop) | c07 | rim light, gelap |
| Ikon HUD | `src/core/icons` (lucide) `ICON_HUD` | c01–c06 | |
| HDRI | `public/hdri` (salin dari EP11) | semua | env 0.55 |
| Outro card | `src/brand/AudiraOutro.tsx` code SAINS | outro | 3 dtk, logo brightness 0.96 |
| Tanda tangan bergerak | `src/brand/AudiraSignature.tsx` seed `sains-EP15-virus-paradoks`, handle `@AudiraSains` | semua | lapisan terakhir |
| VO | Cartesia voice `04b567df-2923-4b0c-896b-4b7df0a07e1a`, `public/audio/vo.wav` | semua | Sesi B tahap 6 |
| SFX | `npm run sfx` dari SHOTLIST + timing VO | semua | G18 stem −26 LUFS (turunkan ke −27/−28 bila G18c < 12 LU) |

Brand kit channel: `F:/AUDIRA-EPISODES/CHANNEL_BRAND/channel-brand-audira-sains`. Basis proyek: salin `EP11_DNA_MANUSIA_99_SAMA_DENGAN_SIMPANSE_LALU/project` (sudah NANOFORGE + SAINS, tanpa node_modules bila bisa di-link/instal ulang) atau scaffold baru via `audira_init_motion_project`.
