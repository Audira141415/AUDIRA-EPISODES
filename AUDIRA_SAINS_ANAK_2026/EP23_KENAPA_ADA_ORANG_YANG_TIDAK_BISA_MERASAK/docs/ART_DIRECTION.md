# Art Direction — EP23 Kenapa Ada Orang yang Tidak Bisa Merasakan Sakit?

Style: CIRCUITFORGE
<!-- G21: style ini dipakai di semua adegan; ganti style hanya lewat aturan G21 -->

## Idea
Tubuh punya "papan sirkuit alarm". Setiap ujung saraf adalah sensor di tepi papan, jalurnya tembaga, gerbangnya saklar Nav1.7, pusatnya chip otak. Pada orang dengan ketidakpekaan nyeri bawaan (CIPA), saklar Nav1.7 rusak sejak lahir: pulsa alarm tidak pernah berangkat. Penonton melihat sebab-akibat lewat pulsa cahaya: amber = sinyal sakit, cyan = sentuh/panas/dingin yang tetap jalan.

## Look
### Stage
Satu papan PCB makro hijau gelap yang berkesinambungan. Chip BGA "OTAK" di tengah, jalur tembaga octilinear menyebar ke sensor di tepi (jari, lidah, tulang).
### Floors and stations
1. SENSOR (kiri bawah): pad ENIG + sumber panas (GLB api kecil).
2. LAB (kanan atas): rak reagen GLB kecil + chip DNA "SCN9A".
3. GERBANG (tengah jalur): MOSFET Nav1.7 dengan tutup yang membuka/menutup.
4. OTAK (tengah): BGA dengan heat spreader, LED alarm.
5. OBAT (kanan bawah): kabinet obat GLB kecil + kapasitor "OPIOID".
### Lighting
CircuitReflections (RoomEnvironment PMREM 0.6), ambient #334155, key directional [4,9,5] 3.0–3.5 castShadow, gold point [-4,2,-4], amber point [-2,1,0]. FogExp2 0.018. Low-key, glow terkendali.
### Light by chapter
- c00 hook: amber panas dari api, LED alarm otak MATI.
- c01–c02: netral emas, cyan dingin di area lab.
- c03: pulsa amber kontras saat gerbang terbuka vs terkunci.
- c04: alertRed tipis di sensor luka (lidah, tulang).
- c05: powerGreen untuk opioid, amber redup.
- c06–c07: hangat emas, LED alarm menyala lagi = penjaga.

## Materials
Solder mask rough 0.65 metal 0.1; tembaga rough 0.35 metal 0.75; ENIG emas 0.22/0.92; silikon 0.15/0.85; kapasitor keramik #c2a68c; pulsa MeshBasic additive opacity 0.9; RoundedBox untuk makro.

## Palet
solderMaskDark #06170f, copperPourMid #0d3822, copperTraceBevel #1b5e3b, enigGold #d4af37, tinSolder #94a3b8, siliconDie #1e293b, silkscreenWhite #f1f5f9, electronAmber #ffb703, clockCyan #00f0ff, powerGreen #22c55e, alertRed #ef4444 (hemat).

## Tipografi
'Share Tech Mono', huruf besar, ≤5 kata per label, SafeLabel min 38px, plate rgba(6,23,15,0.8). Fakta penting di callout kinetik tengah/atas, bukan teks silkscreen kecil.

## Aturan penggambaran
- Tidak ada wajah/tubuh orang nyata atau luka grafis; tangan = ikon pad sensor, aman untuk anak.
- Tidak ada merek atau nomor part nyata.
- Safe zone: atas 236px, bawah 380px, sisi 60px. Subtitle karaoke y=1300.
