# Art Direction — Momen Paling Mengharukan dalam Sejarah Olimpiade (TIMEFORGE)

Style: TIMEFORGE  <!-- G21: ID style aktif (sama dengan STATUS.json data.style). Ganti style = tulis ulang file ini. -->

## Idea
Sebuah **museum waktu perunggu** di malam hari: di tengah lantai gelap ada cincin tahun (1988 · 1992 · 2012 · 2022) berupa lintasan lari merah; tiap momen kisah Redmond dicor sebagai diorama perunggu sendiri di atas pedestal hitam, disorot satu lampu tungsten hangat. Kamera berjalan dari pedestal ke pedestal mengikuti cincin; tiap pedestal hanya hidup di bab-nya.

## Look
- **Stage:** lantai granit hitam mengilap (roughness 0.25) dengan lintasan merah bata 8 jalur yang melingkar menjadi cincin tahun; garis jalur putih bernomor 1–8. Backdrop gradasi biru malam #0E1626 → hitam, fog tipis (near 18, far 70). Tidak ada logo/cincin Olimpiade.
- **Floors and stations:** 9 stasiun terpisah di sepanjang cincin: S1 lintasan jatuh, S2 papan skor malam Barcelona, S3 meja klinik + jam start Seoul, S4 papan waktu 45,03, S5 diorama hamstring + tandu, S6 tribun + ayah turun, S7 garis finis berdua + DNF, S8 obor London + plakat memoriam, S9 hero monumen ayah-anak. Satu stasiun terlihat per shot (visibility window).
- **Lighting:** key tungsten 3200K dari atas-samping (spot, penumbra 0.6), rim dingin biru #6FA8FF dari belakang, fill rendah 0.25. HDRI warmStudio, envIntensity 0.55, exposure 1.0, finish DOCUMENTARY_WARM, AO on.
- **Light by chapter:** c00–c01 malam stadion, sorot putih keras + rim biru; c02 klinik dingin hijau-pucat (fluoresen); c03 sorot emas penuh energi; c04 merah peringatan pada otot, sisanya redup; c05 tungsten hangat dari tribun; c06 cahaya putih-emas + flash kamera tribun; c07 golden hour jingga → outro gelap hangat.

## Materials
- **Patung pelari & ayah (hero):** GLB karakter katalog (`outfield-player-2b742a`, klip Run/Walk; pose rangkul via rotasi tulang lengan) dengan `meshPhysicalMaterial` perunggu color #8C5A2B, metalness 0.9, roughness 0.35, clearcoat 0.4, bump map patina (noise hijau-gelap di cekungan). Wajah tanpa detail, nomor dada generik timbul.
- **Pedestal & plakat tahun:** batu hitam #15171C roughness 0.4 dengan tepi chamfer ber-edge sheen; plakat emas metalness 0.95 roughness 0.25, angka tahun timbul ≥ 30 px saat tampil.
- **Lintasan:** merah bata #A8432F roughness 0.8 dengan bump butiran karet, garis cat putih.
- **Obor & tandu:** obor emas brushed, api = sprite emisif oranye; tandu kanvas krem (sheen 0.5) rangka aluminium (`touchline-stretcher-f08e97` / `casualty-stretcher-965771`).
- **Close-up detail:** 8 gelang pasien plastik putih berlabel, jam start LED merah, papan waktu LED kuning "45,03", diagram otot hamstring semi-transparan merah emisif, stempel "DNF" merah karet.

## Palette
| Token | Hex | Kegunaan |
|---|---|---|
| primary | #C8893F | perunggu hangat, patung, plakat |
| secondary | #A8432F | lintasan merah bata |
| accent | #FFD36A | callout emas, kata caption aktif, api obor |
| alert | #E2483D | hamstring robek, stempel DNF |
| bg | #0E1626 | backdrop malam |

## Typography (Bebas Neue + Inter Tight, bundled)
- **Chapter card:** Bebas Neue 96 px, letter-spacing 0.04em, emas #FFD36A di plate gelap.
- **Callout:** kartu kaca gelap rgba(10,12,18,0.72), angka 140–180 px Bebas Neue, sub ≥ 40 px Inter Tight 600; area y 400–1200.
- **Caption 9:16:** y 1300, Inter Tight 800 64 px, kata aktif emas + bounce 1.08, kata belum diucap #8A8F99, word gap 14 px.
- **Caption 16:9:** tidak dipakai (short only).

## Depiction rules
- Tidak menampilkan wajah asli Derek/Jim Redmond; tokoh = patung perunggu tanpa detail wajah. Nama hanya lewat name plate.
- Tidak ada cincin Olimpiade, logo IOC, Visa, Nike, atau maskot resmi. "BARCELONA 1992" ditulis sebagai teks HUD/plakat generik.
- Cedera digambarkan sebagai diagram otot menyala, bukan luka/darah.
- AUDIRA muncul di dunia 3D satu kali: ukiran "AUDIRA" di dasar pedestal hero c07, plus `AudiraSignature` dan outro card 2–3 dtk terakhir ("Created by Agus Dwi R.").
