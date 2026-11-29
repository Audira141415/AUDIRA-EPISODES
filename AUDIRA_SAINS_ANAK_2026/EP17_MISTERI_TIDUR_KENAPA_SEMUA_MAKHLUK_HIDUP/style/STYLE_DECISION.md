# STYLE_DECISION — Misteri Tidur: Kenapa Semua Makhluk Hidup Harus Tidur (`EP17`)

> Gerbang tahap 3. Style + engine dipilih AI (keputusan pengguna 2026-11-23), gerbang acc hanya sebelum render final; acc di muka 2026-11-29 tercatat di NOTES.md.

- **Tanggal:** `2026-11-29`
- **Engine:** Remotion 4 + React Three Fiber (3D), kit `F:/AUDIRA-SKILL-MOTION/kits/PLUSHFORGE`
- **Style terpilih:** `PLUSHFORGE`
- **Alasan (awam, terkait topik):** Topik tidur untuk anak. Dunia kamar tidur hangat berisi boneka kain di atas selimut perca terasa seperti cerita sebelum tidur, sehingga sains tentang tidur langsung terhubung dengan pengalaman anak tiap malam. Semua hewan (ubur-ubur, tikus, burung) tampil sebagai boneka plush yang lucu, jadi adegan tikus kurang tidur tidak menyeramkan.
- **Alternatif ditolak:** `BACKROOMS` — suasana liminal terlalu seram untuk anak, disimpan sebagai cadangan G21; `FILMNOIR` — kontras gelap cocok untuk "misteri" tapi kehilangan kehangatan tema tidur, cadangan kedua.
- **Larangan dari sesi induk:** jangan pakai style saudara (NEKAT, GLITCHFORGE, STORYBOOK, TIPIKAL, CHARACTERFLOW, BATIKFORGE) atau yang sudah dipakai seri (WORLDFORGE, NANOFORGE, ANATOMIX, CAIR, DISASTERSIM, SCALEFORGE, ABYSSFORGE, FELTCRAFT).
- **Cover referensi:** `F:/AUDIRA-SKILL-MOTION/kits/PLUSHFORGE/cover.jpg`
- **Cover topik:** `cover-topic.png` dibuat dari frame hook film (ubur-ubur plush di kamar gelap, tanda tanya bordir) di tahap 7–8.
- **approved:** `yes (AI, aturan 2026-11-23: style tanpa acc pengguna)`

## Parameter dari motion memory (`audira_style_memory get PLUSHFORGE`)
- Wajib diterapkan: belum ada `mustApply`. Seed: permukaan kain berbulu, jahitan terlihat, mata kancing glossy, warna cerah tidak neon, HDRI warmStudio, skala makro.
- Parameter terbaik: finishProfile `APPLE_STUDIO_CLEAN`, exposure `0.85`, envIntensity `0.35`, ao `true`, hdri `warmStudio`.
- Hindari: vinyl glossy (INFLATABLE), felt matte gerak patah (FELTCRAFT), wajah hewan realistis. Ceiling terukur lighting/material/depth/composition = 4, jadi kejar juri lewat komposisi + keterbacaan + gerak kamera.
- Aset GLB utama (rule 3D): `animal/moon-jellyfish-0fa43c.glb`, `animal/jellyfish-base.glb`, `animal/rat-base.glb`, `animal/owl-base.glb`, `prop/bed-6e10e8.glb`, `prop/bedside-table-740c6b.glb`, `character/kid-in-a-bedsheet-f9c403.glb`; material ditimpa `plushMaps()/feltMaps()` dari kit supaya terbaca sebagai boneka kain. Boneka beruang madu kit = maskot pemandu (tidak menggantikan GLB sebagai objek utama).
