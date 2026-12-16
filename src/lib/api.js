// Semua pemanggilan data lewat file ini.
//  - Tanpa VITE_GAS_URL di .env  -> MODE CONTOH (data fiktif di memori, kata sandi: demo)
//  - Dengan VITE_GAS_URL         -> memanggil Google Apps Script (gas/Api.gs) yang membaca/menulis Google Sheet
import { UNIT, GRUP_TAMBAHAN, STATUS, GOL_PILIHAN } from './config.js';
import { hitungStatistik } from './statistik.js';

const GAS_URL = import.meta.env.VITE_GAS_URL;
export const MODE_CONTOH = !GAS_URL;

export async function panggilGas(fn, ...args) {
  let res;
  try {
    // Tanpa header Content-Type agar browser tidak mengirim pra-permintaan (CORS) yang ditolak Apps Script
    res = await fetch(GAS_URL, { method: 'POST', body: JSON.stringify({ fn, args }) });
  } catch {
    throw new Error('Tidak bisa terhubung ke server. Periksa koneksi internet.');
  }
  let j;
  try { j = await res.json(); } catch { throw new Error('Jawaban server tidak terbaca. Pastikan alamat Apps Script benar dan akses diatur "Siapa saja".'); }
  if (!j.ok) throw new Error(j.error || 'Terjadi kesalahan.');
  return j.data;
}

/* ------------------------- MODE CONTOH ------------------------- */
const tunda = (v, ms = 250) => new Promise(r => setTimeout(() => r(v), ms));
const p2 = n => String(n).padStart(2, '0');
let db = null, seq = 100;

function buatDemo() {
  const nama = ['Dra. Sitti Hamidah', 'Hadriah, S.Ag.', 'Irham, S.Pd., M.Pd.', 'Nurbaeni, S.Ag.', 'Andi Mappaseng, S.Pd.', 'Rahmawati, S.E.',
    'Muh. Yusuf, S.Kom.', 'Hj. Saleha, S.Ag.', 'Abd. Rahman, M.Pd.I.', 'Nur Aisyah, S.Pd.', 'Syamsuddin, S.H.', 'Fatmawati, S.Sos.',
    'Ahmad Fauzi, S.Pd.', 'Rosdiana, S.Ag.', 'Basri, S.Pd.I.', 'Hasniati, S.Pd.', 'Zainal Abidin, S.Ag.', 'Marwah, A.Md.',
    'Kamaruddin, S.Pd.', 'Sitti Aminah, S.Ag.', 'Burhanuddin, M.Pd.', 'Halimah, S.Pd.', 'Ismail, S.Kom.', 'Nurhayati, S.Ag.'];
  const jab = ['Guru Ahli Madya', 'Guru Madya', 'Guru Ahli Muda', 'Pengadministrasi Umum', 'Penyuluh Agama Islam Ahli Muda', 'Pengelola Keuangan'];
  const gol = ['III/a', 'III/b', 'III/c', 'III/d', 'IV/a', 'IV/b', 'IV/c'];
  const jenj = ['S-1/Sarjana', 'S-1/Sarjana', 'S-2/Magister', 'D-III/Diploma', 'SLTA'];
  return nama.map((n, i) => {
    const u = UNIT[i % UNIT.length], th = 1962 + ((i * 7) % 34), bln = (i % 9) + 1;
    return {
      id: `${u.kunci}:${i + 1}`, unit: u.kunci, nama: n,
      nip: `${th}${p2(bln)}152010${p2(1 + (i % 2))}100${i % 10}`,
      jk: i % 3 === 0 ? 'L' : 'P', lahir: `${th}-${p2(bln)}-${p2(10 + (i % 9))}`,
      status: i % 11 === 0 ? 'PPPK' : 'PNS',
      gol: i % 7 === 3 ? '' : gol[i % gol.length], tmtGol: '2020-04-01',
      jabatan: jab[i % jab.length], tmtJab: '2015-01-01',
      mkThn: 8 + ((i * 3) % 28), mkBln: i % 12,
      pend: 'IAIN Parepare', pendThn: th + 23, jenjang: jenj[i % jenj.length],
      bagian: u.bagian.length && i % 8 !== 0 ? u.bagian[i % u.bagian.length] : '',
      tmtPensiun: `${th + 58}-${p2(bln === 12 ? 1 : bln + 1)}-01`, ket: ''
    };
  });
}
const LEVEL_DARI_JENJANG = { 'SD': 'SD', 'SLTP': 'SMP', 'SLTA': 'SMA/MA', 'D-I': 'D1', 'D-II': 'D2', 'D-III/Diploma': 'D3', 'D-IV': 'D4',
  'S-1/Sarjana': 'S1', 'S-2/Magister': 'S2', 'S-3/Doktor': 'S3' };
const tglDari = t => (t ? new Date(t + 'T12:00:00') : null);
const barisPublik = list => list.map(r => ({
  unit: r.unit, bagian: r.bagian || '', jk: r.jk, status: r.status, gol: r.gol,
  level: LEVEL_DARI_JENJANG[r.jenjang] || 'Lainnya', lahir: tglDari(r.lahir),
  mkThn: r.mkThn === '' ? null : r.mkThn, mkBln: r.mkBln === '' ? null : r.mkBln, tmtPensiun: tglDari(r.tmtPensiun)
}));
function simpanArsipContoh(tanggal) {
  const [y, m, d] = tanggal.split('-').map(Number);
  db.arsipData[tanggal] = { rows: barisPublik(db.pegawai), asOf: new Date(y, m - 1, d, 23, 59) };
  if (!db.arsip.includes(tanggal)) db.arsip.push(tanggal);
}
function init() {
  if (db) return;
  db = { pegawai: buatDemo(), tambahan: buatTambahan(), arsip: [], arsipData: {}, log: [] };
  simpanArsipContoh('2025-12-31');
}
function catat(aksi, nama = '') {
  const d = new Date();
  db.log.unshift({ waktu: `${p2(d.getDate())}/${p2(d.getMonth() + 1)} ${p2(d.getHours())}:${p2(d.getMinutes())}`, admin: 'admin', aksi, nama });
}
const opsiAdmin = () => ({ unit: UNIT.map(u => ({ kunci: u.kunci, nama: u.nama, bagian: u.bagian })),
  grup: GRUP_TAMBAHAN.map(u => ({ kunci: u.kunci, nama: u.nama, bagian: u.bagian })), status: STATUS, golongan: GOL_PILIHAN });
// kata kunci jabatan per kelompok (di Apps Script: ATURAN_SATKER)
const CIRI_GRUP = { kua: /\bkua\b/i, swasta: /\b(mtss?|mis?|mas?|ra|ba|sd|smp|slta)\b/i, kanwil: /kanwil/i };
const PETUNJUK_GRUP = { kua: 'tulisan "KUA"', swasta: 'nama madrasah atau sekolahnya (MTsS, MIS, MAS, MA, RA/BA, SD, SLTA)', kanwil: 'tulisan "Kanwil"' };

// Pegawai yang hanya ada di tab ALL SATKER (contoh): hanya bisa dilihat
function buatTambahan() {
  const T = [
    ['Nurlela, S.Ag.', 'kua', 'Penyuluh Agama Ahli Pertama pada KUA Kec. Ujung', 'KUA Ujung'],
    ['Hasbi, S.Ag.', 'kua', 'Penghulu Ahli Muda pada KUA Kecamatan Soreang', 'KUA Soreang'],
    ['Rahmi, S.Pd.I.', 'kua', 'Penata Layanan Operasional pada KUA Kecamatan Bacukiki', 'KUA Bacukiki'],
    ['Mukhlis, S.Ag.', 'kua', 'Penyuluh Agama Ahli Pertama pada KUA Kec. Bacukiki Barat', 'KUA Bacukiki Barat'],
    ['Sitti Aisyah, S.Pd.', 'swasta', 'Guru Ahli Pertama Bidang Studi Fiqih pada MTsS DDI Taqwa', 'MTs swasta'],
    ['Andi Rahman, S.Pd.', 'swasta', 'Guru Ahli Pertama / Guru Kelas pada MIS Al Munawwarah', 'MI swasta'],
    ['Hj. Nurhaedah, S.Pd.', 'swasta', 'Guru Ahli Pertama / Guru Kelas pada RA UMDI Lapadde Mas', 'RA/BA'],
    ['Yusran, S.Pd.', 'swasta', 'Guru Ahli Pertama Bidang Studi Pendidikan Agama Islam pada SD Negeri', 'Sekolah umum'],
    ['Fitriani, S.Kom.', 'kanwil', 'Penata Layanan Operasional pada Kanwil Kementerian Agama Provinsi Sulawesi Selatan', ''],
    ['Basri, S.Pd.', 'man2', 'Guru Ahli Pertama Bidang Studi Matematika pada MAN 2 Kota Parepare', ''],
    ['Ratna, S.E.', 'kantor', 'Penata Layanan Operasional pada Sub Bagian Tata Usaha Kantor Kementerian Agama Kota Parepare', 'Subbagian Tata Usaha']
  ];
  return T.map(([nama, unit, jabatan, bagian], i) => ({
    id: `all:${200 + i}`, unit, nama, nip: `PW00058${p2(i)} / 19970401202521${1 + (i % 2)}0${p2(i)}`.replace(/ /g, ' '), jk: i % 2 ? 'L' : 'P',
    lahir: '1990-05-12', status: 'PNS', gol: 'III/b', tmtGol: '', jabatan, tmtJab: '', mkThn: 8, mkBln: 2,
    pend: '', pendThn: '', jenjang: 'S-1/Sarjana', bagian, tmtPensiun: '2048-06-01', ket: '', dariAll: true
  }));
}

const contoh = {
  login: (user, sandi) => {
    init();
    if (sandi !== 'demo') throw new Error('Mode contoh: kata sandinya adalah "demo".');
    catat('masuk');
    return { token: 'demo', user: user || 'admin', opsi: opsiAdmin() };
  },
  keluar: () => 1,
  adminList: (t, unit) => {
    init();
    return db.pegawai.filter(x => x.unit === unit).map(x => ({ ...x })).concat(db.tambahan.filter(x => x.unit === unit).map(x => ({ ...x })));
  },
  adminSave: (t, r) => {
    init();
    const keAll = String(r.id || '').startsWith('all:') || GRUP_TAMBAHAN.some(x => x.kunci === r.unit);
    if (keAll) {
      const { id, namaAsal, ...isi } = r;
      const nama = r.nama.trim();
      if (id) {
        const k = db.tambahan.findIndex(x => x.id === id);
        if (k < 0) throw new Error('Data sudah berubah. Muat ulang daftar lalu coba lagi.');
        db.tambahan[k] = { ...db.tambahan[k], ...isi, nama, dariAll: true };
        catat('ubah', nama);
        return id;
      }
      if (CIRI_GRUP[r.unit] && !CIRI_GRUP[r.unit].test(r.jabatan || '')) {
        throw new Error('Jabatan harus memuat ' + PETUNJUK_GRUP[r.unit] + ', karena kelompok dibaca dari jabatan.');
      }
      const baru = `all:${++seq}`;
      db.tambahan.push({ ...isi, nama, id: baru, dariAll: true });
      catat('tambah', nama);
      return baru;
    }
    const nama = r.nama.trim();
    if (db.pegawai.some(x => x.nama.toLowerCase() === nama.toLowerCase() && x.lahir === r.lahir && x.id !== r.id))
      throw new Error('Pegawai dengan nama dan tanggal lahir yang sama sudah ada.');
    const { id, namaAsal, ...isi } = r;
    if (id) {
      const k = db.pegawai.findIndex(x => x.id === id);
      if (k < 0) throw new Error('Data sudah berubah. Muat ulang daftar lalu coba lagi.');
      db.pegawai[k] = { ...db.pegawai[k], ...isi, nama };
      catat('ubah', nama);
      return id;
    }
    const baru = `${r.unit}:${++seq}`;
    db.pegawai.push({ ...isi, nama, id: baru });
    catat('tambah', nama);
    return baru;
  },
  adminDelete: (t, unit, id, nama) => {
    init();
    if (String(id || '').startsWith('all:')) { db.tambahan = db.tambahan.filter(x => x.id !== id); catat('hapus', nama); return 1; }
    db.pegawai = db.pegawai.filter(x => x.id !== id);
    catat('hapus', nama);
    return 1;
  },
  adminArsipkan: (t, tanggal) => {
    init();
    const ditimpa = db.arsip.includes(tanggal);
    simpanArsipContoh(tanggal);
    catat(ditimpa ? 'arsip-timpa' : 'arsip');
    return { tanggal, total: db.pegawai.length, ditimpa };
  },
  getStats: (unit, bagian, posisi) => {
    init();
    const a = db.arsipData[posisi];
    if (!a) throw new Error('Arsip untuk pilihan itu tidak ditemukan.');
    return hitungStatistik(a.rows, unit || 'Semua', bagian || 'Semua', a.asOf);
  },
  adminLog: () => { init(); return db.log.slice(0, 8); },
  daftarArsip: () => { init(); return [...db.arsip].sort().reverse().map(x => ({ nilai: x, label: x.split('-').reverse().join('/') })); }
};

const jalan = (fn, ...args) => (MODE_CONTOH ? tunda(null).then(() => contoh[fn](...args)) : panggilGas(fn, ...args));

/** Menyamakan bentuk hasil getStats (Apps Script) dengan yang dipakai komponen React. */
export function normalisasiStat(h) {
  if (Array.isArray(h.status)) h.pppk = (h.status.find(x => x.label === 'PPPK') || { n: 0 }).n;
  if (h.pppk === undefined) h.pppk = 0;
  return h;
}

export const api = {
  stats: (unit, bagian, posisi) => jalan('getStats', unit, bagian, posisi).then(normalisasiStat),
  login: (u, p) => jalan('login', u, p),
  keluar: t => jalan('keluar', t),
  list: (t, unit) => jalan('adminList', t, unit),
  save: (t, r) => jalan('adminSave', t, r),
  hapus: (t, unit, id, nama) => jalan('adminDelete', t, unit, id, nama),
  arsipkan: (t, tanggal) => jalan('adminArsipkan', t, tanggal),
  log: t => jalan('adminLog', t),
  daftarArsip: () => jalan('daftarArsip')
};
