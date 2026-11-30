# Storyboard — EP23 Tak Bisa Nyeri

Style: CIRCUITFORGE

## World layout
Satu papan PCB kontinu. Chip OTAK di [0,0,0]. Sensor jari [-4,0,3], lab [3.5,0,-3], gerbang Nav1.7 [-1.8,0,1.4], obat [3.5,0,3]. Kamera berpindah antar stasiun tanpa cut; waktu final dikunci ke VO di sesi B.

## Planes
- BG: substrat PCB gelap + FogExp2.
- MG: komponen (chip, MOSFET, kapasitor, pad) + GLB aksen.
- FG: partikel debu emisif, jalur tembaga emisif blur.
- HUD: callout kinetik (2006, 3 KELUARGA, SCN9A, NAV1.7, 2015, NALOXONE).
- Subtitles: karaoke y=1300, plate rgba(0,0,0,0.94).

| # | Time (VO locked) | Set | Aksi visual (mute-readable) | Gerak kamera | Audio |
|---|---|---|---|---|---|
| c00 | 0:00–0:08 | Sensor jari + api | Pad "JARI" dekat api GLB; pulsa amber mencoba berangkat lalu padam; LED otak tetap gelap; HUD "ALARM: MATI" | Hook dist 8 el 38, push-in pelan | dengung listrik, buzz putus |
| c01 | 0:08–0:17 | Papan penuh | AUDIRA di silkscreen; label "NYERI BAWAAN: TIDAK ADA"; callout "2006" | Pull-back ke 3/4 chip, dist 10 | whoosh, ding callout |
| c02 | 0:17–0:27 | Lab | Rak reagen GLB naik dari papan; 3 pin "KELUARGA" menyala; chip DNA "SCN9A" terpasang | Truck kanan ke lab | klik solder, 3 tik |
| c03 | 0:27–0:41 | Gerbang Nav1.7 | MOSFET "NAV1.7" membuka: pulsa amber lari ke OTAK. Versi rusak: gerbang terkunci, pulsa mati di depan | Dolly sepanjang jalur ke top-down framingFrom([0,13.5,4],[0,0,0.4],40) | arus naik, kunci clack |
| c04 | 0:41–0:52 | Sensor luka | Pad LIDAH dan TULANG retak merah, otak tidak menerima apa-apa; bel GLB diam; HUD "TANPA ALARM = BAHAYA" | Orbit pelan rendah | retak, alarm bisu |
| c05 | 0:52–1:04 | Sensor + obat | Pulsa cyan (sentuh/panas/dingin) tetap sampai; callout "2015"; kapasitor hijau "OPIOID" penuh; "NALOXONE" menguras sebagian | Crane naik ke stasiun obat | blip cyan, isi kapasitor |
| c06 | 1:04–1:15 | Obat | Kabinet obat GLB; tutup Nav1.7 di orang sehat: pulsa melemah tapi tidak hilang; HUD "HASIL MASIH LEMAH" | Push-in ke gerbang | dengung turun |
| c07 | 1:15–1:23 | Papan penuh | Semua jalur emas, LED alarm OTAK + bel menyala = penjaga; "Ikuti AUDIRA" | Pull-back lebar 3/4 | swell hangat |
| End | 1:23–1:25 | End screen | Kartu ikuti | statis halus | sting |
| Outro | 2–3 dtk terakhir | Outro card | AudiraSignature, "Created by Agus Dwi R." | — | logo hit |

## Shorts
| Potongan | Rentang | Hook |
|---|---|---|
| S1 | c00–c01 | Tangan terbakar tapi tidak sakit |
| S2 | c03 | Saklar Nav1.7 yang rusak |
