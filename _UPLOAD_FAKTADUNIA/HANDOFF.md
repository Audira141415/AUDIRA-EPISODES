# HANDOFF — Upload @AudiraFaktaDunia (2026-11-26, sesi 1)

## Status
- Channel: Audira Fakta Dunia, Studio channel `UCXSakSCAxvjKhIa0ang18Dg`, tab Content > Shorts.
- Studio berisi 24 Shorts Public (EP01–22, EP27, EP28). 0 draf, 0 scheduled.
- 51 file siap di folder ini (`01_…mp4`–`51_…mp4`, hardlink). Jadwal + dasar riset: `UPLOAD_PLAN.md`. Metadata: `meta.json` (key = nomor).
- File > 10 MB, jadi tool `file_upload` Claude in Chrome tidak bisa. Pengguna upload manual (Create > Upload videos, seret file, tutup dialog = draf).
- NEXT: pengguna upload gelombang 1 (`01`–`15`). Lalu jadwalkan tiap draf.

## Resep per draf (teruji di @AudiraSportFacts, lihat `_UPLOAD_SPORTFACTS/HANDOFF.md`)
1. Shorts list: "Edit draft" pada baris berjudul `NN_…` (judul awal = nama file).
2. Judul + deskripsi via JS: `#textbox` aria-label diawali `Add a title` / `Tell viewers`, `focus()`, `execCommand('selectAll')`, `execCommand('insertText', false, teks)`.
3. Tombol "Show more" → radio "Yes, AI was used" (altered/synthetic) → textbox Tags: klik, `computer type` tags + koma di akhir (JS insertText tidak jalan untuk tags).
4. Stepper Visibility → Schedule (expand). Tanggal: klik `#datepicker-trigger`, triple-click input tanggal di popup (screenshot dulu untuk koordinat), ketik `27 Nov 2026`, Enter. Jam: klik input jam di `ytcp-datetime-picker`, pilih option `HH:MM`.
5. Verifikasi picker → `#done-button` → dialog "Video scheduled" → Close. Bila "We are still checking your content": Got it, lalu Schedule lagi.

## Selesai bila
75 baris di Shorts = 24 Public + 51 Scheduled, tanggal/jam sesuai `UPLOAD_PLAN.md`.

## Update sesi 1 (2026-11-26, lanjutan)
- Pengguna upload 10 file (01–10), semua masuk sebagai draf (judul awal = nama file, mis. `01 SN EP23 …`).
- SELESAI terjadwal: #1 Tembok Berlin (27 Nov 12:00), dialog "Video scheduled" terkonfirmasi.
- SISA: #2–#10 (draf), lalu #11–#51 belum diupload (gelombang berikut: 11–25 setelah limit harian reset).
- Helper JS di tab Studio (hilang bila reload; inject ulang dengan meta dari `meta.json`): `window.M` (key nomor: t,d,g,dt,tm), `__s1(n)` (buka draf, isi judul+desk, Show more, AI=Yes, fokus Tags), lalu `computer type` tags + koma akhir, `__s2(n)` (Visibility, expand Schedule, tanggal+jam), `__fin()` (Schedule + baca dialog), `__close()`.
- Deskripsi SB (tanpa "Created by") ditambah: "Seri Fakta Dunia. Created by Agus Dwi R. AUDIRA. #FaktaDunia #FaktaUnik #Audira".
- SELESAI #1–#10 terjadwal 27 Nov–1 Des sesuai tabel (Studio: 10 Scheduled + 24 Public, 0 draf). Tanggal di `__s2` diisi via JS (insertText ke input popup + Enter), tanpa koordinat. TERUJI.
- NEXT: pengguna upload `11_…`–`25_…` (atau sebanyak limit harian), lalu jalankan `__s1(n)` → `computer type` tags → `__s2(n)` → `__fin()` per nomor; meta 11+ harus di-inject ke `window.M` dari `meta.json`.

## Sesi 1 akhir (2026-11-26 15:15): UPLOAD OTOMATIS LEWAT BROWSER TERUJI
- Pengguna minta Claude upload SEMUA sisa file sendiri (pengguna pulang kerja, tidak ada di depan PC).
- Cara: `python -I F:/AUDIRA-EPISODES/_UPLOAD_FAKTADUNIA/serve.py` (background; 127.0.0.1:8765, endpoint `/c/<i>/<file>` potongan 32 MB, CORS untuk studio.youtube.com). Di tab Studio: tempel `helpers.js`, klik Create → Upload videos, lalu `await __send(['NN_….mp4'])`. File 11 (354 MB) TERKIRIM, dialog upload terbuka (judul `11 SN EP32 KELINCI AUSTRALIA`).
- Jangan jalankan dua server sekaligus (Windows mengizinkan dua bind di port sama → 404 aneh). Cek `Get-CimInstance Win32_Process -Filter "Name like 'python%'"`.
- Tab Claude in Chrome: grup MCP, tab Studio channel UCXSakSCAxvjKhIa0ang18Dg (tabId lama 92552842, cek ulang dengan tabs_context_mcp).
- NEXT: tunggu #11 selesai proses → isi metadata + jadwal (#11 = 2 Des 12:00). Lalu upload #12 dst satu per satu (atau 2–3 per dialog), jadwalkan tiap draf sesuai `meta.json`. Bila muncul pesan batas upload harian ("daily upload limit"), berhenti dan catat nomor terakhir di sini; lanjut besok.
- Selesai bila: 75 Shorts = 24 Public + 51 Scheduled.

## Sesi 2 (2026-11-29): analisa ulang + jadwal 20 draf
- Studio sekarang: 10 Scheduled (#1-#10), Public lama, 20 DRAF = #16-#35 (judul masih nama file `16 SN EP36 ...`, tanpa deskripsi). #11-#15 TIDAK ada di Studio (upload #11 sesi 1 tidak jadi). Total Shorts 54.
- Analisa Audience 28 hari (29 Nov): heatmap tetap sama dengan UPLOAD_PLAN: puncak 17.00-21.00 WIB tiap hari (paling gelap Sen 18, Sel 17, Rab 18-19, Jum/Sab 20-21, Min 20), akhir pekan ramai 09.00-12.00. Audiens 97% Indonesia, 87% HP, 25-44 th 63%, 99.9% non-subscriber (distribusi feed, jam tayang tidak jadi faktor utama). Views per video stabil 1.1k-1.5k. Slot dipertahankan: Sen-Jum 12:00 & 18:00, Sab-Min 10:00 & 18:00 WIB.
- Keputusan: draf #16-#35 digeser maju mengisi 2-11 Des tanpa celah -> `SCHEDULE_2026-11-29.json` (override tanggal/jam meta.json). #11-#15 dan #36-#51 nanti mulai Sab 12 Des 10:00.
- NEXT: jadwalkan 20 draf pakai resep di atas (inject helpers + window.M dari meta.json, ganti dt/tm dari SCHEDULE_2026-11-29.json). Selesai bila Studio: 30 Scheduled (#1-#10, #16-#35), 0 draf.
- SELESAI 2026-11-29: 20 draf #16-#35 terjadwal sesuai SCHEDULE_2026-11-29.json (judul+desk+tags+AI=Yes). Studio halaman 1: 25 Scheduled + 5 Public, 0 draf. Sisa: upload #11-#15 & #36-#51, slot mulai Sab 12 Des 10:00.

## Sesi 3 (2026-12-03) — jadwal 2 hari sekali, #36–#51 @18:00 WIB

Studio sebelum sesi: 74 Shorts = 36 Public + 18 Scheduled (3–11 Des) + 20 Draft (#32–#51).
- Jadwal: `SCHEDULE_2026-12-03.json` (#36=13 Des 2026 … #51=12 Jan 2027, tiap 2 hari, 18:00).
- Helper + data M: `_UPLOAD_FAKTADUNIA/inject_36-51.js` (tempel ke tab Studio bila reload).
- Resep per video: `await __s1(n)` → `computer type` tags `M[n].g` + "," di field Tags → `await __s2(n)` (cek picker tanggal + 18:00) → `await __fin()` (harus "Video scheduled") → `__close()`.
- URL draft: filter VISIBILITY=DRAFT di Studio Shorts (semua draft satu halaman).
- SELESAI (terverifikasi di Studio 2026-12-03): #36–#51 semua Scheduled 18:00 WIB — #36 13 Des, #37 15 Des, #38 17 Des, #39 19 Des, #40 21 Des, #41 23 Des, #42 25 Des, #43 27 Des, #44 29 Des, #45 31 Des 2026, #46 2 Jan, #47 4 Jan, #48 6 Jan, #49 8 Jan, #50 10 Jan, #51 12 Jan 2027. AI disclosure Yes, tags dari M[n].g.
- SISA: tidak ada. Draf duplikat #32–#35 DIHAPUS PERMANEN 2026-12-03 atas persetujuan pengguna; video aslinya tetap Scheduled 10–11 Des. Studio: 0 draf. #11–#15 belum pernah di-upload.
- CATATAN: deskripsi YouTube menolak karakter `<` / `>` (error "Oops", picker jadwal tak muncul). Desk #40 'kuda > manusia' diganti 'kuda lebih banyak dari manusia' hanya di Studio; meta.json/inject_36-51.js belum diubah.
- Draft #32–#35 = duplikat → sudah dihapus (lihat SISA).
- #11–#15 belum pernah di-upload (tidak ada di Studio) → laporkan ke pengguna.

## Sesi 3 lanjutan (2026-12-03): #11–#15 diupload + dijadwalkan
- Upload 5 file sekaligus lewat `serve.py` + `__send` (±870 MB, ±7 menit). Tanpa batas harian.
- Jadwal lanjut pola 2 hari 18:00 setelah #51: #11 = 14 Jan 2027, #12 = 16 Jan, #13 = 18 Jan, #14 = 20 Jan, #15 = 22 Jan. Semua dialog "Video scheduled" terkonfirmasi. Judul/desk/tags dari meta.json (`inject_11-15.js`), AI disclosure Yes. Desk #14 (SB) sudah punya "Created by", jadi tidak ditambah.
- Metadata diisi lewat ikon pensil di panel progres upload (`__s1b(n)`), sementara file lain masih terupload. Tidak perlu reload.
- Studio: 0 draf. Semua 51 file folder ini sudah di Studio. SISA: tidak ada.
- Catatan: Studio memblokir `eval` (Trusted Types), jadi helper harus ditempel langsung di javascript_tool.
