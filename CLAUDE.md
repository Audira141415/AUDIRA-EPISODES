# AUDIRA Episodes Workspace (CLAUDE.md)

Master directive resmi di: [`F:\AUDIRA-ALL-SKILL\.agents\rules\00_audira_master_directive.md`](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/00_audira_master_directive.md).

## Aturan Utama Produksi Video di Folder Ini:

1. **Dual Engine (2D / 3D) — Bebas & Fleksibel**:
   - **2D Motion Graphic (Remotion 2D / HyperFrames)**: Sangat direkomendasikan untuk explainer, berita, infografis data, kutipan, dan edukasi konsep. Visual konkret (ilustrasi bertingkat BG/MG/FG, foto cutout, teks kinetik per kata, diagram, peta). Dilarang visual kosong atau statis.
   - **3D Motion (Remotion + R3F)**: Ikuti **3 jalur sah aset 3D (v4)**: **(A) Custom Blender `.glb` / `<BlenderPlate>`** (prioritas hero cutaway/in-flight), **(B) Sculpted Procedural Engineering** (`Lathe/Extrude/Tube/RoundedBoxGeo` + `MeshPhysicalMaterial` + `core/concepts/`) khusus style cutaway/mekanikal (`INNERWORKS`, `BONGKAR`, `BEDAH`, `ANATOMIX`, `NANOFORGE`), atau **(C) Vetted Polyfork `.glb`** dari `E:/ASET/ASSET-AUDIRA/downloads/glb/` (3.288+ aset) via `<useGLTF />` / `<AssetModel />` khusus lingkungan/diorama/arsitektur/karakter yang lolos inspeksi visual. **DILARANG KERAS** membuat partikel matematika titik (`Points`), garis acak (`LineSegments`), atau kubus melayang polos (`<boxGeometry>`) sebagai visual utama adegan!

2. **Hukum Keselarasan Visual-Narasi & Multi-Scene (Wajib Mutlak)**:
   - **DILARANG SCENE MONOLITIK**: Dilarang membiarkan 1 objek yang sama berada di layar sepanjang seluruh durasi video (statis) sementara narasi berganti topik, meskipun kamera berputar!
   - **MINIMAL 4–6 ADEGAN BERBEDA**: Setiap video 60–90 detik WAJIB terdiri dari minimal 4 hingga 6 adegan visual yang berbeda (Multi-Scene) yang berganti setiap 10–20 detik mengikuti alur naskah. Objek visual utama di layar WAJIB BERGANTI ATAU BERTRANSFORMASI TOTAL mencerminkan apa yang sedang diucapkan narator (misal: struktur batu ➔ teras arca ➔ letusan gunung/abu ➔ penemuan/restorasi puzzle ➔ golden sunrise).
   - **KINETIC HUD CALLOUT**: Layar TIDAK BOLEH hanya menampilkan teks subtitle putih berjalan di bawah. Setiap kali narator menyebutkan angka metrik, tahun, atau fakta kunci, WAJIB muncul Card Grafis / Callout Kinetik / Infografis Data di area tengah/atas layar.
   - **KIT STYLE BUKAN JEBAKAN LINGKUNGAN**: Style kit adalah resep shader dan pencahayaan, bukan memenjarakan video ke background statis default kit (contoh: dilarang memaksakan pantai berombak untuk candi pegunungan).

3. **Pipeline Produksi 11 Tahap**:
   - Selalu ikuti 11 tahap di `00_audira_master_directive.md`.
   - Catat progres di `STATUS.json` per episode via MCP `audira_episode_status`.
   - Naskah 190–350 kata (±130 WPM, VO ≤ 170 detik; sweet spot 150–170 detik untuk topik proses/kisah, data kompetitor 2026-12-04). Master clock Cartesia VO — wajib bebas noise (**G18f**: `VO_CLEAN` highpass 80 Hz + `afftdn` + soft `agate` sebelum `loudnorm`, noise floor jeda ≤ −45 dBFS, SNR ≥ 22 dB, clip ≤ 0,5%, anti-click fade per chunk).
   - Format: Vertikal 9:16 (1080×1920), 60 FPS render final. *(Opsi A: 12 Director Standalone Engines cukup `STATUS.json`, `STYLE_DECISION.md`, `SOURCE_REGISTER.md`, & `SCRIPT.md` tanpa wajib menulis 3 docs desain manual.)*
   - Safe zone 9:16: **Remotion = Top 180 px bersih** (world3d = panel mulai y=236 px), subtitle karaoke di y=1300, Bottom 380 px bersih untuk UI media sosial.

4. **Mode Memoles (Rule 21 / G27 — Draf & Pasca-Final)**:
   - Setiap permintaan poles/revisi wajib diawali kontrak bedah presisi di `NOTES.md`: `POLISH_LEVEL (L0–L3) / WHERE / PROBLEM / CHANGE / KEEP`. Ubah hanya `CHANGE`, kunci semua di `KEEP`.
   - Pakai level terendah: **L0** (caption/SRT/metadata) & **L1** (audio/VO G18f/ducking/mastering durasi tetap) **dilarang render ulang 3D** (`ffmpeg -c:v copy`); **L2** bedah 1–2 scene tanpa ubah VO/style; **L3** ubah VO (wajib G11) atau ganti style (wajib G21).
   - Backup `FINAL_VIDEO.mp4` + contact sheet lama ke `archive/pre-polish-<YYYYMMDD-HHMM>/` sebelum menimpa final; sajikan perbandingan **Before vs After**; **rollback otomatis** bila aspek lain anjlok (≥ 4 → < 3) atau muncul FAIL baru di G13/G14/G18f/G19/G22/G25. Referensi lengkap: [`21_motion_polish_mode.md`](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/21_motion_polish_mode.md).
