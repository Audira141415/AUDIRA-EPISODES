# AUDIRA Episodes Workspace (`AGENTS.md` — Paritas Penuh dengan `CLAUDE.md`)

> Dokumen ini menyamakan seluruh aturan kerja **Antigravity** di `F:\AUDIRA-EPISODES` agar 100% identik dengan [`CLAUDE.md`](file:///f:/AUDIRA-EPISODES/CLAUDE.md).

Master directive & 14 aturan motion (`Rule 07–19, 21`):
- [`00_audira_master_directive.md`](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/00_audira_master_directive.md)
- [`INDEX.md` (14 Aturan Motion)](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/INDEX.md)
- [`motion-studio.md` (Pipeline 11 Tahap)](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/on-demand/motion-studio.md)
- [`pipeline-guards.md` (`G1–G27`)](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/on-demand/pipeline-guards.md)
- [`SKILL.md` (AUDIRA-SKILL-MOTION)](file:///f:/AUDIRA-SKILL-MOTION/SKILL.md)

## Aturan Utama Produksi Video di Folder Ini

1. **Dual Engine (2D / 3D) — Bebas & Fleksibel (Rule 07, 13–18)**:
   - **Prioritas #0 (User Override Mutlak):** Bila pengguna menyebut nama style eksplisit, pilihan pengguna langsung menang.
   - **2D Motion Graphic (Remotion 2D / HyperFrames 2D — 8 style resmi)**: Direkomendasikan untuk topik tanpa benda fisik (explainer konsep, kartu berita, infografis data, kutipan, tutorial layar). Visual konkret (ilustrasi bertingkat BG/MG/FG, cutout, teks kinetik, diagram, peta). Dilarang visual kosong/statis.
   - **3D Motion (Remotion + R3F — default)**: Ikuti **3 jalur sah aset 3D (v4)**: **(A) Custom Blender `.glb` / `<BlenderPlate>`** (prioritas hero cutaway/in-flight), **(B) Sculpted Procedural Engineering** (`Lathe/Extrude/Tube/RoundedBoxGeo` + `MeshPhysicalMaterial` + `core/concepts/`) khusus style cutaway/mekanikal (`INNERWORKS`, `BONGKAR`, `BEDAH`, `ANATOMIX`, `NANOFORGE`), atau **(C) Vetted Polyfork `.glb`** dari `E:/ASET/ASSET-AUDIRA/downloads/glb/` via `<useGLTF />` / `<AssetModel />` khusus lingkungan/diorama/arsitektur/karakter yang lolos inspeksi visual. **DILARANG KERAS** membuat partikel titik (`Points`), garis acak (`LineSegments`), atau kubus polos (`<boxGeometry>`) sebagai visual utama!

2. **Hukum Keselarasan Visual-Narasi & Multi-Scene (Rule 19 — Wajib Mutlak)**:
   - **DILARANG SCENE MONOLITIK**: Dilarang membiarkan 1 objek yang sama statis sepanjang video sementara narasi berganti topik.
   - **MINIMAL 4–6 ADEGAN BERBEDA**: Setiap video 60–90 detik wajib terdiri dari minimal 4–6 adegan visual berbeda yang berganti setiap 10–20 detik mengikuti VO.
   - **KINETIC HUD CALLOUT**: Setiap angka metrik, tahun, atau fakta kunci wajib muncul sebagai Card Grafis / Callout Kinetik / Infografis Data (bukan hanya subtitle putih di bawah).
   - **KIT STYLE BUKAN JEBAKAN LINGKUNGAN**: Style kit adalah resep shader & lighting, bukan memenjarakan latar ke preset default yang tidak nyambung dengan topik.

3. **Pipeline Produksi 11 Tahap & Guard Otomatis (`G1–G27`)**:
   - Wajib lacak progres di `STATUS.json` lewat MCP `audira_episode_status` (`init`/`update`/`get`/`handover`).
   - Wajib render final hanya lewat MCP `audira_render_batch` (jangan bypass via terminal; dicegat otomatis oleh `pipeline-guard.mjs`). Satu-satunya gerbang acc pengguna ada di tahap 9 (tepat sebelum render final).
   - Naskah 190–350 kata (±130 WPM, VO ≤ 170 detik). Master clock Cartesia VO — wajib bebas noise (**G18f**: `VO_CLEAN` highpass 80 Hz + `afftdn` + soft `agate` sebelum `loudnorm`, noise floor jeda ≤ −45 dBFS, SNR ≥ 22 dB, clip ≤ 0,5%, anti-click fade 12 ms per chunk).
   - Format: Vertikal 9:16 (`1080×1920`), 60 FPS render final, master −14 LUFS & true peak < −1 dBFS, tanda tangan `AudiraSignature` + Ed25519 + metadata kepemilikan.
   - **Pengecualian Opsi A (12 Standalone Engines)**: `CINESTORY`, `BEDAH`, `STORYBOOK`, `CHRONICLE`, `CERDIK`, `NEGERI`, `TIPIKAL`, `NEKAT`, `BONGKAR`, `CHARACTERFLOW`, `PANELVERSE`, `KOTAK` cukup siapkan `STATUS.json`, `style/STYLE_DECISION.md`, `research/SOURCE_REGISTER.md`, dan `docs/SCRIPT.md` lalu jalankan compiler (`make.mjs` / `make.ts`).
   - Safe zone 9:16: **Remotion = Top 180 px bersih** (`world3d` = panel mulai y=236 px), subtitle karaoke di y=1300, Bottom 380 px bersih.
   - Penjadwalan Review Tahap 11 (+24 jam / +72 jam / +7 hari): di Antigravity gunakan tool bawaan `schedule` (padanan `mcp__scheduled-tasks__create_scheduled_task` di Claude Desktop).

4. **Mode Memoles (Rule 21 / G27 — Draf & Pasca-Final)**:
   - Setiap revisi/poles wajib diawali kontrak bedah presisi di `NOTES.md`: `POLISH_LEVEL (L0–L3) / WHERE / PROBLEM / CHANGE / KEEP`. Ubah hanya `CHANGE`, kunci semua di `KEEP`.
   - Pilih level terendah: **L0** (caption/SRT/metadata) & **L1** (audio/VO G18f/ducking/mastering durasi tetap) **dilarang render ulang 3D** (`ffmpeg -c:v copy`); **L2** bedah 1–2 scene tanpa ubah VO/style; **L3** ubah VO (wajib G11) atau ganti style (wajib G21).
   - Backup `FINAL_VIDEO.mp4` + contact sheet lama ke `archive/pre-polish-<YYYYMMDD-HHMM>/` sebelum menimpa final; sajikan perbandingan **Before vs After**; **rollback otomatis** bila aspek lain anjlok (≥ 4 → < 3) atau muncul FAIL baru di G13/G14/G18f/G19/G22/G25. Detail: [`21_motion_polish_mode.md`](file:///f:/AUDIRA-ALL-SKILL/.agents/rules/21_motion_polish_mode.md).
