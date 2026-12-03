// Batch 2 @AudiraSains #11–#26 (2026-12-03). Slot: Sen–Jum 13:00 & 19:00, Sab–Min 10:00 & 19:00 WIB. Merge ke meta.json.
import fs from 'node:fs';
const ROOT = 'F:/AUDIRA-EPISODES';
const OUT = `${ROOT}/_UPLOAD_SAINS`;
const S = `${ROOT}/AUDIRA_SAINS_ANAK_2026`;
const list = [
  ['EP11_DNA_MANUSIA_99_SAMA_DENGAN_SIMPANSE_LALU', 'FINAL_EP11_DNA_SIMPANSE_tagged.mp4', '4 Dec 2026', '13:00'],
  ['EP13_SUHU_PALING_DINGIN_DI_ALAM_SEMESTA_ADA_D', 'FINAL_EP13_SUHU_TERDINGIN.mp4', '4 Dec 2026', '19:00'],
  ['EP14_CARA_KERJA_MEMORI_KENAPA_INGATAN_KITA_BI', 'FINAL_EP14_INGATAN_PALSU.mp4', '5 Dec 2026', '10:00'],
  ['EP15_VIRUS_BUKAN_MAKHLUK_HIDUP_TAPI_BISA_MATI', 'FINAL_EP15_PARADOKS_VIRUS.mp4', '5 Dec 2026', '19:00'],
  ['EP16_KENAPA_AIR_LAUT_ASIN_TAPI_AIR_SUNGAI_TID', 'FINAL_EP16_LAUT_ASIN.mp4', '6 Dec 2026', '10:00'],
  ['EP17_MISTERI_TIDUR_KENAPA_SEMUA_MAKHLUK_HIDUP', 'FINAL_MISTERI_TIDUR.mp4', '6 Dec 2026', '19:00'],
  ['EP18_CARA_KERJA_ANTIBIOTIK_DAN_KENAPA_BAKTERI', 'FINAL_EP18_ANTIBIOTIK.mp4', '7 Dec 2026', '13:00'],
  ['EP20_BINTANG_YANG_KAMU_LIHAT_MALAM_INI_MUNGKI', 'FINAL_EP20_BINTANG_TUA.mp4', '7 Dec 2026', '19:00'],
  ['EP21_KENAPA_KITA_MENGUAP_SAAT_ORANG_LAIN_MENG', 'FINAL_MENGUAP_MENULAR.mp4', '8 Dec 2026', '13:00'],
  ['EP22_FOSIL_TERTUA_DI_BUMI_JEJAK_KEHIDUPAN_3_5', 'FINAL_EP22_FOSIL_TERTUA.mp4', '8 Dec 2026', '19:00'],
  ['EP23_KENAPA_ADA_ORANG_YANG_TIDAK_BISA_MERASAK', 'FINAL_EP23.mp4', '9 Dec 2026', '13:00'],
  ['EP24_PLANKTON_MAKHLUK_TAK_KASAT_MATA_YANG_MEN', 'FINAL_EP24_PLANKTON.mp4', '9 Dec 2026', '19:00'],
  ['EP25_FISIKA_KUANTUM_UNTUK_PEMULA_DUNIA_DI_BAW', 'project/out/FINAL_EP25_FISIKA_KUANTUM.mp4', '10 Dec 2026', '13:00'],
  ['EP26_KENAPA_MANUSIA_PUNYA_SIDIK_JARI_YANG_BER', 'FINAL_EP26_SIDIK_JARI.mp4', '10 Dec 2026', '19:00'],
  ['EP27_EVOLUSI_MANUSIA_NENEK_MOYANGMU_PERNAH_HI', 'FINAL_EP27_EVOLUSI_MANUSIA.mp4', '11 Dec 2026', '13:00'],
  ['EP28_CARA_KERJA_CRISPR_MENGGUNTING_DAN_MENEMP', 'FINAL_EP28_CRISPR.mp4', '11 Dec 2026', '19:00'],
];
function parse(file) {
  const t = fs.readFileSync(file, 'utf8').replace(/\r/g, '');
  const sec = (t.split(/^## YouTube Shorts.*$/m)[1] || '').split(/^## /m)[0];
  const title = (sec.match(/\*\*Judul[^*]*\*\*\s*(.+)/) || [])[1]?.trim();
  const tags = (sec.match(/\*\*Tags[^*]*\*\*\s*(.+)/) || [])[1]?.trim();
  let desc = (sec.match(/\*\*Deskripsi[^*]*\*\*\s*\n([\s\S]*?)\n\*\*Tags/) || [])[1]?.trim();
  if (!desc) desc = (sec.match(/\*\*Deskripsi[^*]*\*\*[ \t]*(\S.+)/) || [])[1]?.trim();
  if (!desc) {
    const d = (sec.match(/^Deskripsi(?: SEO)?:\s*(.+)$/m) || [])[1]?.trim();
    const src = (sec.match(/^Sumber:\s*(.+)$/m) || [])[1]?.trim();
    const h = (sec.match(/^(?:Hashtag[^:]*|Tags):\s*(#.+)$/m) || [])[1]?.trim();
    if (d) desc = [d, src && 'Sumber: ' + src, 'Seri Sains "Kenapa" dari AUDIRA Sains (@AudiraSains). Created by Agus Dwi R.', h].filter(Boolean).join('\n\n');
  }
  return { title, desc, tags, sec };
}
const meta = JSON.parse(fs.readFileSync(`${OUT}/meta.json`, 'utf8'));
const bad = [];
list.forEach(([ep, fin, dt, tm], i) => {
  const n = i + 11, dir = `${S}/${ep}`;
  const src = `${dir}/${fin}`;
  if (!fs.existsSync(src)) { bad.push(ep + ' no final'); return; }
  const p = parse(`${dir}/SOCIAL_CAPTIONS.md`);
  if (!p.title || !p.desc || !p.tags) { bad.push(ep + ' meta ' + JSON.stringify({ t: !!p.title, d: !!p.desc, g: !!p.tags, secLen: p.sec.length })); return; }
  const t = /#shorts/i.test(p.title) ? p.title : `${p.title} #shorts`;
  const g = p.tags.replace(/,\s*$/, '');
  if (t.length > 100 || p.desc.length > 5000 || g.length > 500) { bad.push(ep + ` long t${t.length} d${p.desc.length} g${g.length}`); return; }
  const name = `${n}_${ep.slice(0, 4)}.mp4`;
  if (!fs.existsSync(`${OUT}/${name}`)) fs.linkSync(src, `${OUT}/${name}`);
  meta[n] = { file: name, t, d: p.desc, g, dt, tm };
});
if (bad.length) { console.log('BAD', bad.join('\n')); process.exit(1); }
fs.writeFileSync(`${OUT}/meta.json`, JSON.stringify(meta, null, 1));
for (const [k, v] of Object.entries(meta)) if (+k >= 11) console.log(k, v.file, v.dt, v.tm, '|', v.t, '| d', v.d.length, '| g', v.g.length);
