# EP12 Lupa Mimpi — rencana kode tahap 7 (ditulis Sesi B s3, dilanjut sesi berikutnya)

Pola kode = EP11 (`../../EP11_DNA_MANUSIA_99_SAMA_DENGAN_SIMPANSE_LALU/project/src/episodes/dna/`: timeline.ts, parts.tsx, scenes.tsx, Hud.tsx, DnaFilm.tsx, Root.tsx). Salin strukturnya:
- `timeline.ts` SUDAH ditulis (SCENES, ramp, pop, st on-twos, MIMPI_SECONDS 81.6, OUTRO 2.9).
- `MimpiFilm.tsx`: seperti DnaFilm: `<Voiceover src="audio/vo.wav" offset={0}/>`, `FilmScene` dengan `profile={COLOR_PROFILES.DOCUMENTARY_WARM} exposure={0.82} envIntensity={0.25} ao near={0.05}` (tanpa hdri custom), fade dip 0.16 dtk di tiap cut, `<Hud/>`, Karaoke (maks 4 kata, plate gelap cokelat rgba(40,24,16,0.78), teks krem, kata aktif #F2B53B, Georgia/FONT 54 px, top 1300), `<AudiraSignature seed="sains-anak-EP12" outroSeconds={OUTRO_SECONDS}/>` (tanpa prop handle), `<AudiraOutro seconds={OUTRO_SECONDS} code="SAINS"/>`.
- NUMS merge: "dua menit"→"2 menit", "delapan belas"→"18", "dua ribu sembilan belas"→"2019", "seribu sembilan ratus delapan puluh tiga"→"1983".
- Root.tsx: daftarkan `MimpiPreview` (540×960@30) dan `MimpiFinal` (1080×1920@60).

## Kit API (src/kits/feltcraft)
- `Fuzzy({geometry,color,shells,spacing,position,rotation,scale})`, `SPHERE/CONE/CYL`; `feltMaterial(color,repeat)`, `fuzzShellMaterial`, `yarnMaterial`, `beadMaterial`; `FELTCRAFT_PALETTE` (foxOrange #E37A2E, foxCream #F7E8D0, foxDark #4A2A1A, scarf #3E9C95, cheek #F29AA0, stitchCream #FFF6E3, stitchRust #B5532F, hudInk #4A2E1E, hudPaper #FFF7E8, hudAccent #C9563A, keyWarm #FFE4BC).
- `WoolFox3D` terkunci ke timeline demo (computeFoxPose) → buat `Fox` sendiri di parts.tsx (salin geometri WoolFox3D) dengan prop: position, yaw, scale, squash, armLift, eyes open/closed (torus setengah gelap), cap (topi tidur CONE indigo + pompom krem + brim), earScale, headTilt, yawn (elips mulut gelap), warna tubuh (rubah kedua krem-cokelat), children di tangan.
- GLB: `<AssetModel src={staticFile("models/polyfork/prop/wall-clock-0c555c.glb")} size ground tint roughness={1}/>`; juga prop/bedside-table-740c6b, ultra/bookshelf-5e881a, ultra/floor-lamp-f0ba3f (semua ada di public/models/polyfork).
- Label 3D = canvas texture di plane (lihat LabelPlate EP11 parts.tsx baris ~495), bukan drei Text.

## Material episode
- `bigFelt(color)`: canvas 1024 bercak radial lembut + serat kasar 1–3 px, map+bump, bumpScale 2.5, repeat 2–3 (latar luas).
- `wood()`: physical #B98A5A roughness 0.55 clearcoat 0.3 + tekstur serat.
- `plyMat(color)`: tekstur garis diagonal (pilin 3-ply) di TubeGeometry, sheen 1, bump 2.2.
- `Stitches({pts,closed,gap,color})`: instancedMesh kapsul di sepanjang CatmullRom — minimal satu garis jahitan per shot.

## Lighting rig (semua scene)
hemisphere 0.9 (#D7E8FF / #E8C99A), key directional #FFE4BC ±2.2 castShadow dari atas-samping, rim point #FFD2A0 di belakang subjek, point hangat dekat subjek. Malam: backdrop #7B78C4 (bukan navy) + lampu tidur hangat.

## Scene (detik VO terkunci)
| id | detik | isi | kamera | HUD (detik muncul) |
|---|---|---|---|---|
| hook | 0–6.8 | kamar fajar dinding #BFD9E6, Kopi duduk di kasur patchwork bertopi tidur, gelembung mimpi = badge flanel lavender berbingkai jahitan berisi ikan felt + awan pompom; di "hilang!" 4.21 badge mengecil & terurai jadi benang spiral plyMat; FG gulungan benang + spool | low wide → push-in ke gelembung | "KE MANA MIMPIMU?" sejak frame 0 |
| brain | 6.8–17.6 | dinding merah muda, otak felt #E8A0A8 + alur jahit rust, lemari laci kayu label "INGATAN PANJANG · AUDIRA SAINS"; 3 badge mimpi antre di benang menuju laci; laci menutup di 10.19, badge pecah | side dolly kiri→kanan | "TIDAK DIHAPUS" 7.4, "TIDAK SEMPAT DISIMPAN" 9.4, "±2 MENIT" mendarat ≤14.1 (VO 14.38) + ikon Clock |
| many | 17.6–25.3 | langit #7B78C4, bukit felt ungu, 5 rumah felt jendela hangat, bulan kancing; badge mimpi naik dari jendela makin banyak; papan bendera "TIDUR REM" / "TIDUR NYENYAK" | crane naik | "MIMPI LEBIH BANYAK" 18.8, chip REM 22.9, NREM 24.5, ikon Moon |
| inertia | 25.3–34.6 | dinding abu-biru #9FB3C9, jendela kayu, panel felt berembun opak dengan gambar mimpi appliqué yang buyar (potongan menjauh + gumpalan kabut krem tumbuh); Kopi menguap & mengusap | macro push-in ke kaca | "SLEEP INERTIA" 29.6 + sub "otak masih mengantuk" |
| twins | 34.6–44.6 | kamar malam #8481C9, lampu lantai GLB hangat, dua kasur: kiri Kopi telinga besar (earScale 1.6) + busur gelombang suara benang, kanan rubah krem tidur menyamping + "Zzz"; jam dinding GLB, jarum felt berputar | top-down miring → arc samping | "18 vs 18" count-up mendarat ≤38.3 (VO 38.51), "LEBIH PEKA SUARA" 41.0, "BANGUN LEBIH LAMA" 42.7, ikon Ear |
| mouse | 44.6–57.5 | dinding cokelat hangat #C89F7A, sarang torus benang, tikus felt abu #9A9AA6 tidur; badge cutaway: kancing hipotalamus emissive amber berdenyut, benang sinyal ke kuda laut felt (hipokampus), bola ingatan mengecil | wide → orbit ke close-up | "2019" ≤47.2, "TIKUS · HIPOTALAMUS" 50.3, cap "BELUM TERBUKTI PADA MANUSIA" 56.2 |
| hoop | 57.5–65.3 | linen krem #EFE3CC, pamidangan kayu, ±14 benang kusut disisir jarum rajut jadi rapi, 4 benang lepas digunting/jatuh 62–64 | low raking side track (key rendah samping) | "1983" ≤58.6, "CRICK & MITCHISON" 60.9, "DUGAAN" 62.4; riser mulai 63 |
| book | 65.3–73.1 | kamar pagi keemasan #F3D9A8, Kopi duduk diam (68.76), mata terpejam (69.69), menulis (71.27) di buku mimpi sampul teal berlabel jahit "AUDIRA", halaman terisi ikan & awan; IMPACT saat buku terbuka penuh ±71.3 | push-in hangat | chip "1 DIAM" 68.7, "2 PEJAM" 69.6, "3 TULIS" 71.2, ikon NotebookPen |
| outro | 73.1–81.6 | pull-back: seluruh kamar diorama di meja kerajinan, rak buku + lampu + meja samping GLB, Kopi berbaring tidur, gelembung mimpi baru terbentuk (loop ke hook); jendela pagi→malam | crane-up pull-back | "CERITAKAN DI KOMENTAR" 73.4; outro card 78.7–81.6 |

Framing: Kopi kaki di y ≤ 1235 px (frac 0.643); kartu HUD di pita atas y 236–700, jangan tutupi kepala Kopi. Kamera level: camY = feetY + 0.24·d·tan(fov/2) menaruh kaki di ±frac 0.62.

## Setelah kode
1. `npx tsc --noEmit` (atau `npm run typecheck`), still 9 frame (`npm run stills -- out/s <t1,...> MimpiPreview`), cek, poles.
2. Cover topik: still 1080×1920 frame hook (±1.0 dtk, MimpiFinal) → `../style/cover-topic.png`.
3. `docs/SHOTLIST.md` (format EP11: header Style/Hook/Offset: 0 + tabel `| # | Waktu | Objek | Aksi | Kamera | Teks layar | Beat |`) → `npm run sfx` → cek G18c (VO ≥ 12 LU di atas SFX).
4. Tahap 8: contact sheet 8 frame + `draft/THEME_CHECK.md` (G22) + `npm run audit:visual` + juri buta subagent (qa/jury.md) → `record_score` judge jury.
