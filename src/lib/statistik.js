// Port dari hitung_() di Code.gs.
import { UNIT, UNIT_PUBLIK, BELUM, BUP, STATUS, LEVEL, GOLONGAN } from './config.js';

export const bagianLengkap = u => (u && u.bagian.length ? [...u.bagian, BELUM] : []);

const NAMA_UNIT = Object.fromEntries(UNIT_PUBLIK.map(u => [u.kunci, u.nama]));
const NAMA_UNIT_LENGKAP = {
  kantor: 'Kantor Kemenag Kota Parepare',
  man2:   'MAN 2 Kota Parepare',
  man1:   'MAN 1 Kota Parepare',
  mtsn:   'MTsN Kota Parepare',
  kanwil: 'Kanwil Kemenag Prov. Sulsel'
};

function labelUnit(r) {
  if ((r.unit === 'kua' || r.unit === 'swasta') && r.bagian) return r.bagian;
  return NAMA_UNIT_LENGKAP[r.unit] || NAMA_UNIT[r.unit] || r.unit || 'Lainnya';
}

/* ---------- Parser jabatan (Ekstraksi Dinamis) ---------- */
export function kategoriDariJabatan(jab) {
  if (!jab) return 'Belum diisi';
  let t = jab.trim();

  // 1. Kelompok Utama (Prioritas Mutlak)
  if (/guru kelas|^guru\b|bidang studi/i.test(t)) return 'Guru';
  if (/penyuluh/i.test(t)) return 'Penyuluh Agama';
  if (/penghulu/i.test(t)) return 'Penghulu';
  if (/pengawas sekolah/i.test(t)) return 'Pengawas Sekolah';
  if (/kepala kantor|kepala seksi|kepala sub ?bagian/i.test(t)) return 'Struktural';

  // 2. Ekstraksi Dinamis untuk Jabatan Fungsional/Pelaksana Lainnya
  // Buang embel-embel unit kerja
  t = t.split(/\s+pada\s+|\s+di\s+|\s+Kantor\s+|\s+KUA\s+|\s+Kanwil\s+/i)[0];
  
  // Buang teks dalam tanda kurung, misal "(Jabatan Pelaksana)"
  t = t.replace(/\(.*?\)/g, '');
  
  // Buang tingkatan jenjang
  t = t.replace(/\s*(Ahli\s+Madya|Ahli\s+Muda|Ahli\s+Pertama|Pertama|Muda|Madya|Terampil|Penyelia|Mahir)\b/ig, '');
  
  // Buang jabatan rangkap
  t = t.replace(/\s*\/\s*.*/, '');
  
  return t.replace(/\s+/g, ' ').trim() || 'Jabatan Lainnya';
}

export function jenjangDariJabatan(jab) {
  if (!jab) return 'Belum diisi';
  const j = jab.toLowerCase();
  if (/ahli madya|\bmadya\b/.test(j)) return 'Ahli Madya';
  if (/ahli muda|\bmuda\b/.test(j)) return 'Ahli Muda';
  if (/ahli pertama|\bpertama\b/.test(j)) return 'Ahli Pertama';
  if (/kepala/.test(j)) return 'Struktural';
  return 'Pelaksana';
}

export function bidangDariJabatan(jab, kategori) {
  if (!jab) return null;

  if (kategori === 'Guru') {
    const m = jab.match(/bidang studi\s+(.+)/i);
    if (m) {
      return m[1]
        .replace(/\s+(?:pada|di)\s+.*/i, '')
        .replace(/\s+(?:MAN|MTsN|MAS|MIS|MA|MTsS|MTs|MI|SD|SLTA|Kantor|KUA|Kanwil)\b.*/i, '')
        .replace(/\(.*?\)/g, '') // Buang kurung jika ada
        .trim();
    }
    
    if (/guru kelas/i.test(jab)) return 'Guru Kelas';

    let sisa = jab
      .replace(/^Guru\s+(Ahli\s+Madya|Ahli\s+Muda|Ahli\s+Pertama|Madya|Muda|Pertama)?\s*/i, '')
      .replace(/\s+(?:pada|di)\s+.*/i, '')
      .replace(/\s*\/\s*.*/, '')
      .trim();
    
    sisa = sisa.replace(/^Guru\s+/i, '');
    
    if (!sisa || /Guru Kelas|Kepala/i.test(sisa)) return 'Guru Kelas';
    if (/\b(MAS|MAN|MTsN|MIS|SD|SMP|SMA|Sekolah|Madrasah)\b/i.test(sisa)) return 'Guru Kelas';
    
    return sisa;
  }

  if (kategori === 'Struktural') {
    if (/kepala kantor/i.test(jab)) return 'Kepala Kantor';
    const m = jab.match(/(?:kepala\s+)?(sub\s*bagian\s+tata\s+usaha|seksi\s+[a-z\s]+?(?=\s+Kantor|\s*$))/i);
    if (m) return m[1].trim().replace(/\b\w/g, c => c.toUpperCase());
  }

  let bersih = jab.split(/\s+pada\s+|\s+di\s+|\s+Kantor\s+|\s+KUA\s+|\s+Kanwil\s+/i)[0];
  bersih = bersih.replace(/\(.*?\)/g, ''); // Buang kurung jika ada
  bersih = bersih.replace(/\s*(Ahli\s+Madya|Ahli\s+Muda|Ahli\s+Pertama|Pertama|Muda|Madya|Terampil|Penyelia|Mahir)\b/ig, '');
  bersih = bersih.replace(/\s*\/\s*.*/, '');
  
  return bersih.replace(/\s+/g, ' ').trim() || null;
}

/* ---------- Statistik utama ---------- */
export function hitungStatistik(semua, unitKunci = 'Semua', bagian = 'Semua', asOf = new Date()) {
  const u = unitKunci === 'Semua' ? null : UNIT_PUBLIK.find(x => x.kunci === unitKunci);
  let rows = u ? semua.filter(r => r.unit === u.kunci) : semua;
  if (u && bagian !== 'Semua') rows = rows.filter(r => (bagian === BELUM ? !r.bagian : r.bagian === bagian));

  const umur = d => (d ? Math.floor((asOf - d) / 31557600000) : null);
  const hitungKe = (fn, urut) => {
    const m = {};
    rows.forEach(r => { const k = fn(r) || 'Belum diisi'; m[k] = (m[k] || 0) + 1; });
    const rank = k => (urut && urut.includes(k) ? urut.indexOf(k) : 999);
    return Object.keys(m).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map(k => ({ label: k, n: m[k] }));
  };

  const usiaR = r => (r.usia != null ? r.usia : umur(r.lahir));
  const usia = rows.map(usiaR).filter(x => x !== null && x >= 0);
  const lima = new Date(asOf.getFullYear() + 5, asOf.getMonth(), asOf.getDate());
  const segera = r => (r.tmtPensiun ? r.tmtPensiun > asOf && r.tmtPensiun <= lima
                                    : usiaR(r) !== null && usiaR(r) >= BUP - 5);
  const y0 = asOf.getFullYear();
  const proyeksi = Array.from({ length: 6 }, (_, i) => ({
    label: String(y0 + i),
    n: rows.filter(r => r.tmtPensiun && r.tmtPensiun > asOf && r.tmtPensiun.getFullYear() === y0 + i).length
  }));
  const mk = rows.filter(r => r.mkThn != null).map(r => r.mkThn + (r.mkBln || 0) / 12);
  const rata = a => (a.length ? Math.round((a.reduce((x, y) => x + y, 0) / a.length) * 10) / 10 : null);

  let judulSebaran = '', grup = [];
  if (!u) {
    judulSebaran = 'unit kerja';
    grup = UNIT_PUBLIK.map(x => ({ label: x.nama, kunci: x.kunci, d: semua.filter(r => r.unit === x.kunci) }))
      .filter((g, i) => i < UNIT.length || g.d.length);
    const tak = semua.filter(r => !UNIT_PUBLIK.some(x => x.kunci === r.unit));
    if (tak.length) grup.push({ label: 'Belum diketahui', d: tak });
  } else if (u.bagian.length) {
    judulSebaran = 'bagian';
    grup = u.bagian.map(b => ({ label: b, d: semua.filter(r => r.unit === u.kunci && r.bagian === b) }));
    const belum = semua.filter(r => r.unit === u.kunci && !r.bagian);
    if (belum.length) grup.push({ label: BELUM, d: belum });
  }

  const katMap = {}, unitMap = {}, jenMap = {}, bidMap = {}, detailMap = {};
  rows.forEach(r => {
    const kat  = kategoriDariJabatan(r.jabatan);
    const jen  = jenjangDariJabatan(r.jabatan);
    const bid  = bidangDariJabatan(r.jabatan, kat);
    const unit = labelUnit(r);

    katMap[kat] = (katMap[kat] || 0) + 1;
    (unitMap[kat] = unitMap[kat] || {})[unit] = (unitMap[kat][unit] || 0) + 1;
    (jenMap[kat]  = jenMap[kat]  || {})[jen]  = (jenMap[kat][jen]  || 0) + 1;
    if (bid) (bidMap[kat] = bidMap[kat] || {})[bid] = (bidMap[kat][bid] || 0) + 1;

    const key = [kat, unit, bid || '', jen].join('|');
    detailMap[key] = (detailMap[key] || 0) + 1;
  });
  const keArr = o => Object.entries(o).map(([label, n]) => ({ label, n })).sort((a, b) => b.n - a.n);
  const nested = m => Object.fromEntries(Object.entries(m).map(([k, v]) => [k, keArr(v)]));
  const detailJabatan = Object.entries(detailMap).map(([key, n]) => {
    const [kategori, unit, bidang, jenjang] = key.split('|');
    return { kategori, unit, bidang: bidang || null, jenjang, n };
  }).sort((a, b) => b.n - a.n);

  return {
    unit: unitKunci, bagian,
    tanggalData: asOf.toLocaleDateString('id-ID'),
    total: rows.length,
    pns: rows.filter(r => r.status === 'PNS').length,
    pppk: rows.filter(r => r.status === 'PPPK').length,
    rataUsia: rata(usia),
    rataMK: rata(mk),
    pensiun5: rows.filter(segera).length,
    pensiunTahun: rows.filter(r => r.tmtPensiun && r.tmtPensiun.getFullYear() === y0).length,
    tahun: y0,
    jenisKelamin: hitungKe(r => r.jk, ['L', 'P']),
    status: hitungKe(r => r.status, STATUS),
    rentangUsia: [['< 30', 0, 29], ['30-39', 30, 39], ['40-49', 40, 49], ['50-59', 50, 59], ['60+', 60, 200]]
      .map(b => ({ label: b[0], n: usia.filter(x => x >= b[1] && x <= b[2]).length })),
    golongan: hitungKe(r => r.gol, GOLONGAN),
    pendidikan: hitungKe(r => r.level, LEVEL),
    proyeksiPensiun: proyeksi,
    judulSebaran,
    perBagian: grup.map(g => ({ label: g.label, kunci: g.kunci, n: g.d.length })),

    kategoriJabatan: keArr(katMap),
    jabatanPerUnit: nested(unitMap),
    jabatanPerJenjang: nested(jenMap),
    jabatanPerBidang: nested(bidMap),
    detailJabatan
  };
}

const koma = x => String(x).replace('.', ',');

export function buatRingkasan(s) {
  if (!s || !s.total) return [];
  const hit = (arr, k) => (arr.find(x => x.label === k) || { n: 0 }).n;
  const out = [];

  const p = hit(s.jenisKelamin, 'P'), l = hit(s.jenisKelamin, 'L');
  if (p + l > 0) {
    out.push(`Komposisi gender didominasi oleh <b>${p > l ? 'Perempuan' : 'Laki-laki'}</b> (${p > l ? Math.round((p/(p+l))*100) : Math.round((l/(p+l))*100)}%).`);
  }

  if (s.rataUsia != null && s.rataMK != null) {
    out.push(`Rata-rata usia <b>${koma(s.rataUsia)} tahun</b> dengan masa kerja <b>${koma(s.rataMK)} tahun</b>.`);
  }

  const gol = s.golongan.filter(g => g.label !== 'Belum diisi').sort((a, b) => b.n - a.n)[0];
  if (gol) {
    out.push(`Golongan terbanyak berada di <b>${gol.label}</b> sebanyak ${gol.n} orang.`);
  }

  out.push(`Terdapat <b>${s.pensiun5} pegawai</b> yang akan memasuki masa pensiun dalam 5 tahun ke depan.`);

  return out;
}