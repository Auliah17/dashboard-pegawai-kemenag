/**
 * Dashboard Statistik Pegawai - Kementerian Agama Kota Parepare
 * Pasang di Apps Script yang terikat ke Google Sheet (Ekstensi > Apps Script).
 *
 * Membaca sheet berformat "Daftar Urut Kepangkatan" (DUK), satu sheet per unit kerja.
 * Satu pegawai = DUA baris: baris pertama berisi data, baris kedua berisi NIP (di kolom NAMA).
 * Kolom dikenali dari BARIS PENOMORAN (1, 2, 3 ... 14) di bawah judul kolom,
 * jadi sel yang digabung (merge) tidak masalah.
 *
 * Tiga kolom tambahan (nomor 15-17) dibuat otomatis oleh siapkanKolom():
 *   15 = JENIS KELAMIN (L/P), 16 = BAGIAN, 17 = STATUS (PNS/CPNS/PPPK).
 */

const SHEET_SNAP = 'ArsipData';
const SHEET_LOG = 'Log';
const JUDUL = 'Kementerian Agama Kota Parepare';
const ZONA = 'Asia/Makassar';
const CACHE_DETIK = 300;
const SESI_DETIK = 21600; // 6 jam (batas maksimum CacheService)

/* ===== SESUAIKAN: nama sheet (tab) tiap unit harus SAMA PERSIS ===== */
const UNIT = [
  {
    kunci: 'kantor', nama: 'Kantor', sheet: 'KANTOR',
    bagian: [
      'Kepala Kantor',
      'Subbagian Tata Usaha',
      'Seksi Pendidikan Madrasah',
      'Seksi Pendidikan Agama Islam',
      'Seksi Pendidikan Diniyah dan Pondok Pesantren',
      'Seksi Bimbingan Masyarakat Islam',
      'Penyelenggara Zakat dan Wakaf'
    ]
  },
  { kunci: 'man2', nama: 'MAN 2', sheet: 'MAN 2', bagian: [] },
  { kunci: 'man1', nama: 'MAN 1', sheet: 'MAN 1', bagian: [] },
  { kunci: 'mtsn', nama: 'MTsN', sheet: 'MTSN', bagian: [] }
  // Pilihan "Semua unit" membaca tab ALL SATKER (lihat konstanta SEMUA di bawah).
  // Mau tambah unit lain (mis. KUA)? Salin satu baris di atas, ganti kunci, nama, dan sheet.
];

/* Tab daftar lengkap seluruh satker. Dipakai untuk TOTAL pada pilihan "Semua unit". Tab ini tidak diubah oleh dashboard. */
const SEMUA = { kunci: 'all', nama: 'ALL SATKER', sheet: 'ALL SATKER', bagian: [] };

/* Pegawai yang ada di tab ALL SATKER tetapi belum punya tab unit sendiri dikelompokkan dari teks JABATAN-nya.
   Kelompok di bawah ini TIDAK punya sheet sendiri: hanya dipakai untuk statistik, bukan untuk Kelola data.
   Mau mengubah atau menambah kelompok? Ubah GRUP_TAMBAHAN, ATURAN_SATKER, dan ATURAN_BAGIAN_GRUP lalu jalankan cekPembagian(). */
const GRUP_TAMBAHAN = [
  { kunci: 'kua', nama: 'KUA', bagian: ['KUA Bacukiki', 'KUA Bacukiki Barat', 'KUA Ujung', 'KUA Soreang'] },
  { kunci: 'swasta', nama: 'Madrasah swasta & sekolah umum', bagian: ['MTs swasta', 'MI swasta', 'MA swasta', 'RA/BA', 'Sekolah umum'] },
  { kunci: 'kanwil', nama: 'Kanwil', bagian: [] }
];
const SEMUA_GRUP = UNIT.concat(GRUP_TAMBAHAN);

/* Menentukan KELOMPOK dari teks jabatan (huruf kecil). Urutan penting: aturan pertama yang cocok dipakai. */
const ATURAN_SATKER = [
  [/kanwil|kantor wilayah/, 'kanwil'],
  [/\bkua\b|kantor urusan agama/, 'kua'],
  [/pengawas (sekolah|madrasah|pendidikan)/, 'kantor'],
  [/\bman\s*2\b/, 'man2'],
  [/\bman\s*1\b/, 'man1'],
  [/\bmtsn\b/, 'mtsn'],
  [/\bmtss?\b|\bmis?\b|\bmas?\b|\bra\b|\bba\b|\bsd\b|\bsmp\b|\bsltp\b|\bslta\b|\bsma\b|\bsmk\b/, 'swasta'],
  [/kantor kementerian agama|kantor kemenag|sub ?bagian tata usaha|\bseksi\b|zakat|wakaf|kepala kantor/, 'kantor']
];
/* BAGIAN di dalam kelompok tambahan (untuk kelompok 'kantor' dipakai ATURAN_BAGIAN di atas). */
const ATURAN_BAGIAN_GRUP = {
  kua: [[/bacukiki barat/, 'KUA Bacukiki Barat'], [/bacukiki/, 'KUA Bacukiki'], [/ujung/, 'KUA Ujung'], [/soreang/, 'KUA Soreang']],
  swasta: [[/\bmtss?\b/, 'MTs swasta'], [/\bmis?\b/, 'MI swasta'], [/\bra\b|\bba\b/, 'RA/BA'],
           [/\bmas?\b/, 'MA swasta'], [/\bsd\b|\bsmp\b|\bsltp\b|\bslta\b|\bsma\b|\bsmk\b/, 'Sekolah umum']]
};

const BELUM = 'Belum ditentukan';

/* Menentukan BAGIAN dari teks JABATAN bila kolom Bagian di sheet kosong (hanya untuk unit yang punya daftar bagian).
   Urutan penting: aturan pertama yang cocok dipakai. Teks jabatan diubah ke huruf kecil sebelum dicocokkan.
   Tambahkan baris baru di sini bila ada jabatan yang belum terbaca (jalankan cekBagian() untuk melihat daftarnya). */
const ATURAN_BAGIAN = [
  [/^kepala kantor (?!urusan)/, 'Kepala Kantor'],
  [/sub ?bagian tata usaha/, 'Subbagian Tata Usaha'],
  [/seksi pendidikan madrasah/, 'Seksi Pendidikan Madrasah'],
  [/seksi pendidikan agama islam/, 'Seksi Pendidikan Agama Islam'],
  [/seksi pendidikan diniyah|pondok pesantren/, 'Seksi Pendidikan Diniyah dan Pondok Pesantren'],
  [/seksi bimbingan masyarakat islam|seksi bimas islam/, 'Seksi Bimbingan Masyarakat Islam'],
  [/zakat|wakaf/, 'Penyelenggara Zakat dan Wakaf'],
  [/pengawas pendidikan agama islam/, 'Seksi Pendidikan Agama Islam'],
  [/pengawas madrasah/, 'Seksi Pendidikan Madrasah']
];

// Nomor kolom pada baris penomoran DUK
const F = { NO: 1, NAMA: 2, GOL: 3, TMT_GOL: 4, JABATAN: 5, TMT_JAB: 6, MK_THN: 7, MK_BLN: 8,
            PEND: 9, PEND_THN: 10, PEND_JAM: 11, LAHIR: 12, TMT_PENSIUN: 13, KET: 14,
            JK: 15, BAGIAN: 16, STATUS: 17 };
const STATUS = ['PNS', 'CPNS', 'PPPK'];
const LEVEL = ['SD', 'SMP', 'SMA/MA', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3', 'Lainnya'];
const GOLONGAN = (function () {
  const g = [];
  ['I', 'II', 'III'].forEach(x => ['a', 'b', 'c', 'd'].forEach(s => g.push(x + '/' + s)));
  ['a', 'b', 'c', 'd', 'e'].forEach(s => g.push('IV/' + s));
  return g;
})();
const BUP = 58; // batas usia pensiun bawaan untuk TMT Pensiun yang dikosongkan

/* =============== Penyiapan (jalankan sekali) =============== */

function setup() {
  const ss = SpreadsheetApp.getActive();
  buatSheetBantu_();
  const hasil = siapkanKolom();
  Logger.log(hasil);
  try { SpreadsheetApp.getUi().alert(hasil + '\n\nLangkah berikutnya: isi akun admin lewat aturAdmin().'); } catch (e) {}
}

function buatSheetBantu_() {
  const ss = SpreadsheetApp.getActive();
  if (!ss.getSheetByName(SHEET_SNAP)) {
    const ar = ss.insertSheet(SHEET_SNAP);
    ar.getRange(1, 1, 1, 5).setValues([['Tanggal posisi', 'Unit', 'Dibuat', 'Oleh', 'Data (JSON)']]).setFontWeight('bold');
    ar.getRange(2, 1, 500).setNumberFormat('@');
    ar.setFrozenRows(1);
  }
  if (!ss.getSheetByName(SHEET_LOG)) {
    const lg = ss.insertSheet(SHEET_LOG);
    lg.getRange(1, 1, 1, 5).setValues([['Waktu', 'Admin', 'Aksi', 'ID', 'Nama']]).setFontWeight('bold');
    lg.setFrozenRows(1);
  }
}

/** Menambah kolom 15-17 (Jenis Kelamin, Bagian, Status) dan dropdown di tiap sheet unit. */
function siapkanKolom() {
  const pesan = [];
  UNIT.forEach(u => {
    try {
      let info = infoSheet_(u);
      if ([15, 16, 17].some(k => info.peta[k] === undefined)) { tambahKolom_(info); info = infoSheet_(u); }
      const sh = info.sh;
      const n = Math.max(1, Math.min(1000, sh.getMaxRows() - info.mulai + 1));
      const dd = (k, daftar) => {
        const aturan = SpreadsheetApp.newDataValidation().requireValueInList(daftar, true).setAllowInvalid(false).build();
        sh.getRange(info.mulai, info.peta[k] + 1, n).setDataValidation(aturan);
      };
      dd(F.JK, ['L', 'P']);
      dd(F.STATUS, STATUS);
      if (u.bagian.length) dd(F.BAGIAN, u.bagian);
      pesan.push('OK  : ' + u.nama + ' (sheet "' + u.sheet + '")');
    } catch (e) {
      pesan.push('GAGAL: ' + u.nama + ' - ' + e.message);
    }
  });
  return pesan.join('\n');
}

function tambahKolom_(info) {
  const sh = info.sh;
  const judul = {}; judul[15] = 'JENIS KELAMIN'; judul[16] = 'BAGIAN'; judul[17] = 'STATUS';
  let c = sh.getLastColumn() + 1;
  [15, 16, 17].forEach(k => {
    if (info.peta[k] !== undefined) return;
    if (sh.getMaxColumns() < c) sh.insertColumnsAfter(sh.getMaxColumns(), c - sh.getMaxColumns());
    sh.getRange(info.nomor, c).setValue(k).setHorizontalAlignment('center');
    if (info.nomor > 1) sh.getRange(info.nomor - 1, c).setValue(judul[k]).setFontWeight('bold').setHorizontalAlignment('center');
    c++;
  });
}

/** Periksa apakah semua sheet unit terbaca dan berapa pegawai yang dihitung. Lihat hasilnya di Log eksekusi. */
function cekSheet() {
  const ss = SpreadsheetApp.getActive();
  Logger.log('Sheet yang ada: ' + ss.getSheets().map(s => '"' + s.getName() + '"').join(', '));
  let jumlah = 0;
  UNIT.forEach(u => {
    try {
      const b = bacaUnit_(u);
      jumlah += b.recs.length;
      Logger.log(u.nama + ': OK. Data mulai baris ' + b.info.mulai + ', ' + b.recs.length + ' pegawai terbaca.');
      const lewat = dilewati_(b.info);
      if (lewat.length) {
        Logger.log('   Baris berisi nama tetapi kolom NO bukan angka (TIDAK dihitung): ' + lewat.length + '. Contoh -> ' + lewat.slice(0, 8).join(' | '));
      }
    } catch (e) { Logger.log(u.nama + ': ' + e.message); }
  });
  Logger.log('JUMLAH SEMUA UNIT: ' + jumlah + ' pegawai.');
  try {
    const a = bacaUnit_(SEMUA);
    Logger.log('Tab ALL SATKER (dipakai untuk total "Semua unit") berisi ' + a.recs.length + ' pegawai. Selisih dengan jumlah keempat unit (' + (a.recs.length - jumlah) + ') dikelompokkan dari jabatan (lihat cekPembagian).');
  } catch (e) { Logger.log('ALL SATKER: ' + e.message); }
}

/** Menampilkan jabatan yang belum terbaca bagiannya. Lihat hasilnya di Log eksekusi, lalu tambahkan aturan di ATURAN_BAGIAN. */
function cekBagian() {
  UNIT.filter(u => u.bagian.length).forEach(u => {
    const recs = bacaUnit_(u).recs;
    const hitung = {}, belum = {};
    recs.forEach(r => {
      const b = r.bagian || BELUM;
      hitung[b] = (hitung[b] || 0) + 1;
      if (!r.bagian) belum[r.jabatan || '(jabatan kosong)'] = (belum[r.jabatan || '(jabatan kosong)'] || 0) + 1;
    });
    Logger.log(u.nama + ' - jumlah per bagian: ' + JSON.stringify(hitung));
    const daftar = Object.keys(belum).sort((a, b) => belum[b] - belum[a]);
    Logger.log('Jabatan yang belum terbaca bagiannya (' + daftar.length + ' jenis):');
    daftar.slice(0, 40).forEach(j => Logger.log('  ' + belum[j] + 'x  ' + j));
  });
}

/** Menampilkan jumlah pegawai per kelompok dan bagian, serta jabatan yang belum bisa dikelompokkan. Lihat hasilnya di Log eksekusi. */
function cekPembagian() {
  const s = bacaSemua_();
  const hit = {};
  s.recs.forEach(r => {
    const b = r.bagian || '-';
    hit[r.unit] = hit[r.unit] || { n: 0, b: {} };
    hit[r.unit].n++; hit[r.unit].b[b] = (hit[r.unit].b[b] || 0) + 1;
  });
  Logger.log('Total pegawai terhitung: ' + s.recs.length);
  Object.keys(hit).forEach(g => Logger.log(g + ': ' + hit[g].n + ' orang -> ' + JSON.stringify(hit[g].b)));
  const tak = s.recs.filter(r => !SEMUA_GRUP.some(x => x.kunci === r.unit));
  Logger.log('Belum diketahui kelompoknya: ' + tak.length);
  tak.slice(0, 30).forEach(r => Logger.log('   ' + String(r.jabatan).slice(0, 140)));
}

/** Baris yang punya nama tetapi tidak dihitung karena kolom NO bukan angka (baris NIP diabaikan). */
function dilewati_(info) {
  const sh = info.sh, last = sh.getLastRow();
  if (last < info.mulai) return [];
  const nilai = sh.getRange(info.mulai, 1, last - info.mulai + 1, sh.getLastColumn()).getValues();
  const hasil = [];
  nilai.forEach((r, i) => {
    const no = String(r[info.peta[F.NO]]).trim(), nm = String(r[info.peta[F.NAMA]]).trim();
    if (nm && !/^\d+$/.test(no) && !/\d{8}/.test(nm)) hasil.push((info.mulai + i) + ': NO="' + no + '" NAMA="' + nm.slice(0, 30) + '"');
  });
  return hasil;
}

/**
 * Ubah USERNAME dan PASSWORD di bawah, jalankan sekali,
 * lalu KEMBALIKAN PASSWORD ke teks semula agar tidak tersimpan di kode.
 * (Akun yang sudah tersimpan TIDAK hilang saat kode diganti. Jalankan fungsi ini hanya untuk mengganti kata sandi.)
 */
function aturAdmin() {
  const USERNAME = 'admin';
  const PASSWORD = 'GANTI-DENGAN-SANDI-BARU';
  if (PASSWORD.indexOf('GANTI-DENGAN') === 0 || PASSWORD.length < 10) {
    throw new Error('Ganti PASSWORD dulu (minimal 10 karakter).');
  }
  const garam = Utilities.getUuid();
  PropertiesService.getScriptProperties().setProperties({
    ADMIN_USER: USERNAME, ADMIN_GARAM: garam, ADMIN_HASH: hash_(PASSWORD, garam)
  });
  Logger.log('Akun admin tersimpan untuk pengguna: ' + USERNAME);
}

function hash_(sandi, garam) {
  return Utilities.base64Encode(
    Utilities.computeDigest(Utilities.DigestAlgorithm.SHA_256, garam + ':' + sandi));
}

/** Jalankan jika login gagal: membuka kunci 5x salah sandi. */
function resetKunci() {
  CacheService.getScriptCache().remove('gagal');
  Logger.log('Kunci login dibuka.');
}

/** Memeriksa penyebab login gagal. Lihat hasilnya di Log eksekusi. */
function cekAkun() {
  const p = PropertiesService.getScriptProperties().getProperties();
  const ss = SpreadsheetApp.getActive();
  Logger.log('Akun admin: ' + (p.ADMIN_HASH ? 'SUDAH tersimpan untuk "' + p.ADMIN_USER + '"' : 'BELUM ada, jalankan aturAdmin()'));
  Logger.log('Terikat ke Google Sheet: ' + (ss ? 'ya' : 'TIDAK (buat skrip lewat Ekstensi > Apps Script di dalam sheet)'));
  Logger.log('Kunci login: ' + (Number(CacheService.getScriptCache().get('gagal') || 0) >= 5 ? 'TERKUNCI, jalankan resetKunci()' : 'tidak terkunci'));
}

/* =============== Web app & statistik publik =============== */

/** Alamat /exec dibuka langsung di browser: hanya penanda bahwa API hidup. Halaman tampilan ada di proyek React. */
function doGet() {
  return ContentService.createTextOutput(JUDUL + ' - API aktif.');
}

/** unit: 'Semua' atau kunci unit. bagian: 'Semua' atau nama bagian. posisi: 'live' atau 'yyyy-MM-dd'. */
function getStats(unit, bagian, posisi) {
  unit = unit || 'Semua';
  bagian = bagian || 'Semua';
  posisi = posisi || 'live';
  const u = unit === 'Semua' ? null : cariGrup_(unit);
  if (!u || bagianLengkap_(u).indexOf(bagian) < 0) bagian = 'Semua';

  let hasil;
  if (posisi === 'live') {
    const cache = CacheService.getScriptCache();
    const kunci = 'stats:live:' + unit + ':' + bagian;
    const hit = cache.get(kunci);
    if (hit) {
      hasil = JSON.parse(hit);
    } else {
      const s = bacaSemua_();
      hasil = hitung_(s, unit, bagian, new Date());
      hasil.peringatan = s.peringatan;
      cache.put(kunci, JSON.stringify(hasil), CACHE_DETIK);
    }
  } else {
    const m = ambilArsip_(posisi, unit);
    if (!m || !m[bagian]) throw new Error('Arsip untuk pilihan itu tidak ditemukan.');
    hasil = m[bagian];
  }
  hasil.posisi = posisi;
  hasil.daftarUnit = SEMUA_GRUP.map(x => ({ kunci: x.kunci, nama: x.nama }));
  hasil.daftarBagian = bagianLengkap_(u);
  hasil.daftarPosisi = daftarArsip_();
  return hasil;
}

function hitung_(S, unitK, bagian, asOf) {
  const semua = S.recs;
  const u = unitK === 'Semua' ? null : cariGrup_(unitK);
  let rows = u ? semua.filter(r => r.unit === u.kunci) : semua;
  if (u && bagian !== 'Semua') rows = rows.filter(r => bagian === BELUM ? !r.bagian : r.bagian === bagian);

  const umur = d => d ? Math.floor((asOf - d) / 31557600000) : null;
  const hitungKe = (fn, urut) => {
    const m = {};
    rows.forEach(r => { const k = fn(r) || 'Belum diisi'; m[k] = (m[k] || 0) + 1; });
    const rank = k => (urut && urut.indexOf(k) >= 0) ? urut.indexOf(k) : 999;
    return Object.keys(m).sort((a, b) => rank(a) - rank(b) || a.localeCompare(b)).map(k => ({ label: k, n: m[k] }));
  };

  const usia = rows.map(r => umur(r.lahir)).filter(x => x !== null && x >= 0);
  const batas = [['< 30', 0, 29], ['30-39', 30, 39], ['40-49', 40, 49], ['50-59', 50, 59], ['60+', 60, 200]];

  const lima = new Date(asOf.getFullYear() + 5, asOf.getMonth(), asOf.getDate());
  const segeraPensiun = r => r.tmtPensiun ? (r.tmtPensiun > asOf && r.tmtPensiun <= lima)
                                           : (umur(r.lahir) !== null && umur(r.lahir) >= BUP - 5);
  const y0 = asOf.getFullYear();
  const proyeksi = [];
  for (let y = y0; y <= y0 + 5; y++) {
    proyeksi.push({ label: String(y), n: rows.filter(r => r.tmtPensiun && r.tmtPensiun > asOf && r.tmtPensiun.getFullYear() === y).length });
  }

  const mk = rows.filter(r => r.mkThn !== null).map(r => r.mkThn + (r.mkBln || 0) / 12);

  let judul = '', grup = [];
  if (!u) {
    judul = 'unit kerja';
    grup = SEMUA_GRUP.map(x => ({ label: x.nama, d: semua.filter(r => r.unit === x.kunci) }))
      .filter((g, i) => i < UNIT.length || g.d.length);        // kelompok tambahan yang kosong tidak ditampilkan
    const tak = semua.filter(r => !SEMUA_GRUP.some(x => x.kunci === r.unit));
    if (tak.length) grup.push({ label: 'Belum diketahui', d: tak });
  } else if (u.bagian.length) {
    judul = 'bagian';
    grup = u.bagian.map(b => ({ label: b, d: semua.filter(r => r.unit === u.kunci && r.bagian === b) }));
    const belum = semua.filter(r => r.unit === u.kunci && !r.bagian);
    if (belum.length) grup.push({ label: BELUM, d: belum });
  }

  return {
    tanggalData: Utilities.formatDate(asOf, ZONA, 'dd/MM/yyyy'),
    unit: unitK, bagian: bagian,
    total: rows.length,
    pns: rows.filter(r => r.status === 'PNS').length,
    rataUsia: usia.length ? Math.round(usia.reduce((a, b) => a + b, 0) / usia.length * 10) / 10 : null,
    rataMK: mk.length ? Math.round(mk.reduce((a, b) => a + b, 0) / mk.length * 10) / 10 : null,
    pensiun5: rows.filter(segeraPensiun).length,
    pensiunTahun: rows.filter(r => r.tmtPensiun && r.tmtPensiun.getFullYear() === asOf.getFullYear()).length,
    tahun: asOf.getFullYear(),
    lengkap: rows.filter(r => r.gol && r.jabatan && (r.jenjang || r.pend) && r.lahir && r.jk && (!u || !u.bagian.length || r.bagian)).length,
    jenisKelamin: hitungKe(r => r.jk, ['L', 'P']),
    status: hitungKe(r => r.status, STATUS),
    golongan: hitungKe(r => r.gol, GOLONGAN),
    pendidikan: hitungKe(r => r.level, LEVEL),
    rentangUsia: batas.map(b => ({ label: b[0], n: usia.filter(x => x >= b[1] && x <= b[2]).length })),
    proyeksiPensiun: proyeksi,
    judulSebaran: judul,
    perBagian: grup.map(g => ({
      label: g.label, L: g.d.filter(r => r.jk === 'L').length, P: g.d.filter(r => r.jk === 'P').length, n: g.d.length
    }))
  };
}

/* =============== Login admin =============== */

function login(user, sandi) {
  const cache = CacheService.getScriptCache();
  const gagal = Number(cache.get('gagal') || 0);
  if (gagal >= 5) throw new Error('Terlalu banyak percobaan gagal. Coba lagi dalam 10 menit.');

  const p = PropertiesService.getScriptProperties().getProperties();
  const ok = p.ADMIN_HASH && String(user) === p.ADMIN_USER &&
             hash_(String(sandi), p.ADMIN_GARAM) === p.ADMIN_HASH;
  if (!ok) {
    cache.put('gagal', String(gagal + 1), 600);
    Utilities.sleep(1000);
    throw new Error('Nama pengguna atau kata sandi salah.');
  }
  cache.remove('gagal');
  const token = Utilities.getUuid() + Utilities.getUuid();
  cache.put('sesi:' + token, String(user), SESI_DETIK);
  log_(user, 'masuk', '', '');
  return {
    token: token, user: String(user),
    opsi: { unit: UNIT.map(x => ({ kunci: x.kunci, nama: x.nama, bagian: x.bagian })),
            grup: GRUP_TAMBAHAN.map(x => ({ kunci: x.kunci, nama: x.nama, bagian: x.bagian })), status: STATUS, golongan: GOLONGAN }
  };
}

function keluar(token) {
  CacheService.getScriptCache().remove('sesi:' + token);
}

function cek_(token) {
  const u = token ? CacheService.getScriptCache().get('sesi:' + token) : null;
  if (!u) throw new Error('Sesi berakhir. Silakan masuk lagi.');
  return u;
}

/* =============== Kelola data (khusus admin) =============== */

function adminList(token, kunci) {
  cek_(token);
  const k = kunci || UNIT[0].kunci;
  const kelompok = GRUP_TAMBAHAN.some(x => x.kunci === k);
  // isi tab unit (bisa diubah)
  const tab = kelompok ? [] : bacaUnit_(cariUnit_(k)).recs.map(toForm_);
  // pegawai yang hanya ada di ALL SATKER untuk unit/kelompok ini (disimpan di tab ALL SATKER, id berawalan "all:")
  const tambahan = bacaSemua_().recs.filter(r => r.cocok === false && r.unit === k).map(r => {
    const f = toForm_(r); f.id = 'all:' + r.baris; f.dariAll = true; return f;
  });
  return tab.concat(tambahan);
}

/* Petunjuk bila jabatan tidak cocok dengan kelompok yang dipilih (kelompok dibaca dari teks jabatan). */
const PETUNJUK_GRUP = {
  kua: 'tulisan "KUA", misalnya "Penyuluh Agama Ahli Pertama pada KUA Kec. Ujung"',
  swasta: 'nama madrasah atau sekolahnya (MTsS, MIS, MAS, MA, RA/BA, SD, SLTA), misalnya "Guru Ahli Pertama pada MIS Al Munawwarah"',
  kanwil: 'tulisan "Kanwil", misalnya "pada Kanwil Kementerian Agama Provinsi Sulawesi Selatan"'
};

/** Data kelompok tambahan atau baris ber-id "all:" disimpan di tab ALL SATKER. */
function dariAll_(r) {
  return !!r && (String(r.id || '').indexOf('all:') === 0 || GRUP_TAMBAHAN.some(x => x.kunci === r.unit));
}

function adminSave(token, r) {
  const user = cek_(token);
  const keAll = dariAll_(r);
  const u = keAll ? SEMUA : cariUnit_(r && r.unit);
  if (keAll && !r.id && grupDariJabatan_(r.jabatan) !== r.unit) {
    throw new Error('Jabatan harus memuat ' + (PETUNJUK_GRUP[r.unit] || 'nama satker yang sesuai') + ', karena kelompok dibaca dari jabatan.');
  }
  validasi_(u, r);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    let info = infoSheet_(u);
    if ([15, 16, 17].some(k => info.peta[k] === undefined)) { tambahKolom_(info); info = infoSheet_(u); }
    const sh = info.sh;
    const recs = bacaUnit_(u).recs;
    const nama = String(r.nama).trim();
    const ubah = !!r.id;
    let baris, aksi, span = 2;

    if (ubah) {
      const bagian = String(r.id).split(':');
      baris = Number(bagian[1]);
      const lama = recs.find(x => x.baris === baris);
      if (bagian[0] !== u.kunci || !lama || lama.nama.toLowerCase() !== String(r.namaAsal || '').trim().toLowerCase()) {
        throw new Error('Data sudah berubah. Muat ulang daftar lalu coba lagi.');
      }
      span = lama.span;
      aksi = 'ubah';
    }
    if (recs.some(x => x.nama.toLowerCase() === nama.toLowerCase() && tglStr_(x.lahir) === r.lahir && x.baris !== baris)) {
      throw new Error('Pegawai dengan nama dan tanggal lahir yang sama sudah ada.');
    }

    const lc = sh.getLastColumn();
    const terakhir = recs.length ? recs[recs.length - 1] : null;
    if (!ubah) {
      if (terakhir) {
        // Tambahkan satu blok baru (sebanyak baris per pegawai) di bawah pegawai terakhir,
        // dengan format dan sel gabungan yang sama seperti blok terakhir.
        span = terakhir.span;
        const barisAkhir = terakhir.baris + span - 1;
        sh.insertRowsAfter(barisAkhir, span);
        baris = barisAkhir + 1;
        sh.getRange(terakhir.baris, 1, span, lc).copyTo(sh.getRange(baris, 1, span, lc));
        sh.getRange(baris, 1, span, lc).clearContent();
      } else {
        sh.insertRowsAfter(info.nomor, 2);
        baris = info.mulai;
        span = 2;
      }
      aksi = 'tambah';
    }

    let tmtP = r.tmtPensiun;
    if (!tmtP) { const L = tglKe_(r.lahir); tmtP = tglStr_(new Date(L.getFullYear() + BUP, L.getMonth() + 1, 1, 12)); }
    const angka = x => { const n = num_(x); return n === null ? '' : n; };

    const nilai = {};
    if (!ubah) nilai[F.NO] = recs.length + 1;
    nilai[F.NAMA] = nama;
    nilai[F.GOL] = String(r.gol || '').trim();
    nilai[F.TMT_GOL] = r.tmtGol || '';
    nilai[F.JABATAN] = String(r.jabatan || '').trim();
    nilai[F.TMT_JAB] = r.tmtJab || '';
    nilai[F.MK_THN] = angka(r.mkThn);
    nilai[F.MK_BLN] = angka(r.mkBln);
    nilai[F.PEND] = String(r.pend || '').trim();
    nilai[F.PEND_THN] = angka(r.pendThn);
    nilai[F.PEND_JAM] = String(r.jenjang).trim();
    nilai[F.LAHIR] = r.lahir;
    nilai[F.TMT_PENSIUN] = tmtP;
    nilai[F.KET] = String(r.ket || '').trim();
    nilai[F.JK] = r.jk;
    nilai[F.BAGIAN] = u.bagian.length ? r.bagian : '';
    nilai[F.STATUS] = r.status;
    const kolomTgl = [F.TMT_GOL, F.TMT_JAB, F.LAHIR, F.TMT_PENSIUN];

    const rg = sh.getRange(baris, 1, 1, lc);
    const rumus = rg.getFormulas()[0];
    const arr = rg.getValues()[0].map((v, i) => rumus[i] || v);
    const rujukan = ubah ? baris : (terakhir ? terakhir.baris : null);
    const acuan = rujukan ? sh.getRange(rujukan, 1, 1, lc).getValues()[0] : null;

    Object.keys(nilai).forEach(key => {
      const k = Number(key);
      const c = info.peta[k];
      if (c === undefined) throw new Error('Kolom bernomor ' + k + ' tidak ditemukan di sheet "' + u.sheet + '".');
      if (rumus[c]) return; // sel berisi rumus dibiarkan
      const v = nilai[key];
      if (kolomTgl.indexOf(k) >= 0) {
        if (!v) { arr[c] = ''; return; }
        const teks = acuan && acuan[c] !== '' && !(acuan[c] instanceof Date);
        if (teks) {
          sh.getRange(baris, c + 1).setNumberFormat('@');
          arr[c] = Utilities.formatDate(tglKe_(v), ZONA, 'dd-MM-yyyy');
        } else {
          arr[c] = tglKe_(v);
        }
      } else {
        arr[c] = v;
      }
    });
    rg.setValues([arr]);

    // NIP ditulis di baris kedua pada kolom NAMA
    const nip = String(r.nip || '').trim();
    if (span >= 2 && (!ubah || nip)) {
      sh.getRange(baris + 1, info.peta[F.NAMA] + 1).setNumberFormat('@').setValue(nip);
    }

    log_(user, aksi, u.kunci + ':' + baris, nama);
    hapusCache_();
    return u.kunci + ':' + baris;
  } finally {
    lock.releaseLock();
  }
}

function adminDelete(token, kunci, id, namaAsal) {
  const user = cek_(token);
  const u = String(id || '').indexOf('all:') === 0 ? SEMUA : cariUnit_(kunci);
  const lock = LockService.getScriptLock();
  lock.waitLock(10000);
  try {
    const info = infoSheet_(u);
    const recs = bacaUnit_(u).recs;
    const p = String(id).split(':');
    const baris = Number(p[1]);
    const lama = recs.find(x => x.baris === baris);
    if (p[0] !== u.kunci || !lama || lama.nama.toLowerCase() !== String(namaAsal || '').trim().toLowerCase()) {
      throw new Error('Data sudah berubah. Muat ulang daftar lalu coba lagi.');
    }
    info.sh.deleteRows(baris, lama.span);

    // Rapikan ulang nomor urut (kolom NO)
    const sisa = bacaUnit_(u).recs;
    if (sisa.length) {
      const awal = sisa[0].baris, akhir = sisa[sisa.length - 1].baris;
      const rg = info.sh.getRange(awal, info.peta[F.NO] + 1, akhir - awal + 1, 1);
      const f = rg.getFormulas(), v = rg.getValues();
      let n = 0;
      rg.setValues(v.map((x, i) => f[i][0] ? [f[i][0]] : [/^\d+$/.test(String(x[0]).trim()) ? ++n : x[0]]));
    }
    log_(user, 'hapus', id, lama.nama);
    hapusCache_();
  } finally {
    lock.releaseLock();
  }
}

/** Simpan arsip statistik pada tanggal tertentu, mis. '2026-12-31'. */
function adminArsipkan(token, tanggal) {
  const user = cek_(token);
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(String(tanggal));
  if (!m) throw new Error('Tanggal tidak valid.');
  const asOf = new Date(+m[1], +m[2] - 1, +m[3], 23, 59);
  const s = bacaSemua_();
  if (s.peringatan.length) throw new Error('Arsip dibatalkan. ' + s.peringatan.join(' '));

  const susun = k => {
    const u = k === 'Semua' ? null : cariGrup_(k);
    const o = { Semua: hitung_(s, k, 'Semua', asOf) };
    bagianLengkap_(u).forEach(b => { o[b] = hitung_(s, u.kunci, b, asOf); });
    return o;
  };
  const baru = ['Semua'].concat(SEMUA_GRUP.map(u => u.kunci)).map(k => {
    const json = JSON.stringify(susun(k));
    if (json.length > 49000) throw new Error('Data arsip terlalu besar untuk satu sel.');
    return [tanggal, k === 'Semua' ? '*' : k, new Date(), user, json];
  });

  buatSheetBantu_();
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SNAP);
  let ditimpa = false;
  for (let r = sh.getLastRow(); r >= 2; r--) {
    if (kunci_(sh.getRange(r, 1).getValue()) === tanggal) { sh.deleteRow(r); ditimpa = true; }
  }
  const awal = Math.max(sh.getLastRow(), 1) + 1;
  sh.getRange(awal, 1, baru.length, 1).setNumberFormat('@');
  sh.getRange(awal, 1, baru.length, 5).setValues(baru);
  log_(user, ditimpa ? 'arsip-timpa' : 'arsip', tanggal, '');
  return { tanggal: tanggal, total: hitung_(s, 'Semua', 'Semua', asOf).total, ditimpa: ditimpa };
}

/** 8 aktivitas admin terakhir untuk kartu "Aktivitas terbaru". */
function adminLog(token) {
  cek_(token);
  const lg = SpreadsheetApp.getActive().getSheetByName(SHEET_LOG);
  if (!lg || lg.getLastRow() < 2) return [];
  const n = Math.min(8, lg.getLastRow() - 1);
  return lg.getRange(lg.getLastRow() - n + 1, 1, n, 5).getValues().reverse().map(r => ({
    waktu: r[0] instanceof Date ? Utilities.formatDate(r[0], ZONA, 'dd/MM HH:mm') : '',
    admin: r[1], aksi: r[2], nama: r[4] || r[3]
  }));
}

/* =============== Membaca sheet format DUK =============== */

function bagianDariJabatan_(jabatan, u) {
  const t = String(jabatan || '').toLowerCase().replace(/\s+/g, ' ').trim();
  if (!t) return '';
  for (let i = 0; i < ATURAN_BAGIAN.length; i++) {
    if (ATURAN_BAGIAN[i][0].test(t) && u.bagian.indexOf(ATURAN_BAGIAN[i][1]) >= 0) return ATURAN_BAGIAN[i][1];
  }
  return '';
}

/** Daftar bagian untuk filter dan arsip: bagian resmi + "Belum ditentukan". */
function bagianLengkap_(u) { return u && u.bagian.length ? u.bagian.concat([BELUM]) : []; }

function cariUnit_(kunci) {
  const u = UNIT.find(x => x.kunci === kunci);
  if (!u) throw new Error('Unit tidak dikenal.');
  return u;
}

/** Mencari unit atau kelompok (termasuk kelompok tambahan tanpa sheet) untuk statistik. */
function cariGrup_(kunci) {
  const u = SEMUA_GRUP.find(x => x.kunci === kunci);
  if (!u) throw new Error('Unit tidak dikenal.');
  return u;
}

function grupDariJabatan_(jabatan) {
  const t = String(jabatan || '').toLowerCase().replace(/\s+/g, ' ').trim();
  for (let i = 0; i < ATURAN_SATKER.length; i++) if (ATURAN_SATKER[i][0].test(t)) return ATURAN_SATKER[i][1];
  return '';
}

function bagianGrup_(kunci, jabatan) {
  if (kunci === 'kantor') return bagianDariJabatan_(jabatan, UNIT[0]);
  const t = String(jabatan || '').toLowerCase().replace(/\s+/g, ' ').trim();
  const aturan = ATURAN_BAGIAN_GRUP[kunci] || [];
  for (let i = 0; i < aturan.length; i++) if (aturan[i][0].test(t)) return aturan[i][1];
  return '';
}

/** Mencari baris penomoran kolom (1..14 berurutan) dan memetakan nomor -> indeks kolom. */
function infoSheet_(u) {
  const sh = SpreadsheetApp.getActive().getSheetByName(u.sheet);
  if (!sh) throw new Error('Sheet "' + u.sheet + '" tidak ditemukan. Sesuaikan konstanta UNIT di Kode.gs.');
  const n = Math.min(40, sh.getLastRow());
  const lc = Math.min(40, sh.getLastColumn());
  if (!n || !lc) throw new Error('Sheet "' + u.sheet + '" kosong.');
  const atas = sh.getRange(1, 1, n, lc).getValues();
  for (let i = 0; i < n; i++) {
    const peta = {};
    atas[i].forEach((v, c) => {
      const s = String(v).trim();
      if (/^\d{1,2}$/.test(s) && peta[+s] === undefined) peta[+s] = c;
    });
    let ok = true;
    for (let k = 1; k <= 14; k++) if (peta[k] === undefined || (k > 1 && peta[k] <= peta[k - 1])) ok = false;
    if (ok) return { sh: sh, nomor: i + 1, mulai: i + 2, peta: peta };
  }
  throw new Error('Baris penomoran kolom (1, 2, 3 ... 14) tidak ditemukan di sheet "' + u.sheet + '".');
}

function bacaUnit_(u) {
  const info = infoSheet_(u);
  const sh = info.sh;
  const last = sh.getLastRow();
  const recs = [];
  if (last >= info.mulai) {
    const nilai = sh.getRange(info.mulai, 1, last - info.mulai + 1, sh.getLastColumn()).getValues();
    nilai.forEach((r, i) => {
      const v = k => (info.peta[k] === undefined ? '' : r[info.peta[k]]);
      if (!/^\d+$/.test(String(v(F.NO)).trim()) || !String(v(F.NAMA)).trim()) return; // lewati baris non-data
      const rec = rec_(u, v, info.mulai + i);
      const b2 = nilai[i + 1];
      rec._t2 = b2 ? String(b2[info.peta[F.NAMA]]).trim() : '';  // baris kedua: NIP
      recs.push(rec);
    });
    // Jumlah baris per pegawai (umumnya 2: nama di baris pertama, NIP di baris kedua)
    const selisih = {};
    for (let i = 1; i < recs.length; i++) {
      const d = recs[i].baris - recs[i - 1].baris;
      selisih[d] = (selisih[d] || 0) + 1;
    }
    const ks = Object.keys(selisih);
    const modus = ks.length ? Number(ks.sort((a, b) => selisih[b] - selisih[a])[0]) : 2;
    recs.forEach((rc, i) => {
      rc.span = i < recs.length - 1 ? recs[i + 1].baris - rc.baris : modus;
      rc.nip = rc.span >= 2 && /\d{8}/.test(rc._t2) ? rc._t2 : '';   // NIP PNS berawalan angka, NIP PPPK berawalan "PW"
      if (!rc.jk) rc.jk = jkDariNip_(rc.nip, rc.lahir);
      delete rc._t2;
    });
  }
  return { info: info, recs: recs };
}

function bacaSemua_() {
  let recs = [];
  const peringatan = [];
  UNIT.forEach(u => {
    try { recs = recs.concat(bacaUnit_(u).recs); }
    catch (e) { peringatan.push('Data unit ' + u.nama + ' belum dapat dibaca.'); Logger.log(u.nama + ': ' + e.message); }
  });

  // Daftar lengkap dari tab ALL SATKER (untuk total "Semua unit")
  let all = null;
  try {
    all = bacaUnit_(SEMUA).recs;
    const peta = {};
    recs.forEach(r => { peta[kunciOrang_(r)] = r; });
    all.forEach(r => {
      const m = peta[kunciOrang_(r)];
      r.cocok = !!m;                                   // ada di salah satu tab unit
      if (m) { if (!r.jk) r.jk = m.jk; if (!r.bagian) r.bagian = m.bagian; }
    });
    // Yang hanya ada di ALL SATKER: kelompok dan bagiannya dibaca dari teks jabatan, lalu ikut dihitung
    all.filter(r => !r.cocok).forEach(r => {
      const g = grupDariJabatan_(r.jabatan);
      r.unit = g || 'belum';
      r.bagian = g ? bagianGrup_(g, r.jabatan) : '';
      recs.push(r);
    });
  } catch (e) {
    all = null;
    peringatan.push('Data ALL SATKER belum dapat dibaca. Total dihitung dari tab unit.');
    Logger.log('ALL SATKER: ' + e.message);
  }
  return { recs: recs, all: all, peringatan: peringatan };
}

function rec_(u, v, baris) {
  const pend = String(v(F.PEND)).trim();          // kolom 9: nama sekolah / perguruan tinggi
  const jabatan = String(v(F.JABATAN)).trim();
  let bagian = String(v(F.BAGIAN)).trim();
  if (!bagian && u.bagian.length) bagian = bagianDariJabatan_(jabatan, u);
  const jenjang = String(v(F.PEND_JAM)).trim();   // kolom 11: jenjang, mis. "S-1/Sarjana"
  let level = level_(jenjang);
  if (!level || level === 'Lainnya') {
    const l2 = level_(pend);
    if (l2 && l2 !== 'Lainnya') level = l2;
  }
  if (!level) level = level_(pend);
  return {
    unit: u.kunci, baris: baris,
    nama: String(v(F.NAMA)).trim(),
    gol: gol_(v(F.GOL)), tmtGol: tgl_(v(F.TMT_GOL)),
    jabatan: jabatan, tmtJab: tgl_(v(F.TMT_JAB)),
    mkThn: num_(v(F.MK_THN)), mkBln: num_(v(F.MK_BLN)),
    pend: pend, jenjang: jenjang, level: level, pendThn: num_(v(F.PEND_THN)),
    lahir: tgl_(v(F.LAHIR)), tmtPensiun: tgl_(v(F.TMT_PENSIUN)),
    ket: String(v(F.KET)).trim(),
    jk: jk_(v(F.JK)), bagian: bagian, status: stat_(v(F.STATUS), gol_(v(F.GOL)))
  };
}

function toForm_(r) {
  const n = x => x === null ? '' : x;
  return {
    id: r.unit + ':' + r.baris, unit: r.unit, nama: r.nama, nip: r.nip, jk: r.jk, lahir: tglStr_(r.lahir),
    status: r.status, gol: r.gol, tmtGol: tglStr_(r.tmtGol), jabatan: r.jabatan, tmtJab: tglStr_(r.tmtJab),
    mkThn: n(r.mkThn), mkBln: n(r.mkBln), pend: r.pend, pendThn: n(r.pendThn), jenjang: r.jenjang,
    bagian: r.bagian, tmtPensiun: tglStr_(r.tmtPensiun), ket: r.ket
  };
}

/* =============== Pembantu =============== */

const BULAN = { januari: 1, februari: 2, maret: 3, april: 4, mei: 5, juni: 6, juli: 7, agustus: 8, september: 9,
                oktober: 10, november: 11, desember: 12, jan: 1, feb: 2, mar: 3, apr: 4, jun: 6, jul: 7,
                agu: 8, agt: 8, ags: 8, sep: 9, okt: 10, nov: 11, des: 12 };

function mk_(y, m, d) { const t = new Date(y, m - 1, d, 12); return t.getMonth() === m - 1 ? t : null; }

/** Membaca tanggal berupa Date atau teks: 31-12-2026, 31/12/2026, 2026-12-31, 31 Desember 2026. */
function tgl_(v) {
  if (v instanceof Date) return isNaN(v) ? null : v;
  const s = String(v == null ? '' : v).trim();
  if (!s) return null;
  let m = /^(\d{1,2})\s*[-\/.]\s*(\d{1,2})\s*[-\/.]\s*(\d{4})$/.exec(s);
  if (m) return mk_(+m[3], +m[2], +m[1]);
  m = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(s);
  if (m) return mk_(+m[1], +m[2], +m[3]);
  m = /^(\d{1,2})\s+([A-Za-z]+)\.?\s+(\d{4})$/.exec(s);
  if (m && BULAN[m[2].toLowerCase()]) return mk_(+m[3], BULAN[m[2].toLowerCase()], +m[1]);
  return null;
}

function gol_(v) {
  const s = String(v == null ? '' : v).toUpperCase().replace(/\s+/g, '');
  const m = /^(IV|III|II|I)[\/\-.]?([A-E])$/.exec(s);
  return m ? m[1] + '/' + m[2].toLowerCase() : String(v == null ? '' : v).trim();
}

function level_(v) {
  const s = String(v || '').toUpperCase().trim();
  if (!s) return '';
  if (/\bS-?3\b|DOKTOR/.test(s)) return 'S3';
  if (/\bS-?2\b|MAGISTER|\bM\.[A-Z]/.test(s)) return 'S2';
  if (/\bS-?1\b|SARJANA|\bS\.[A-Z]/.test(s)) return 'S1';
  if (/\bD-?(4|IV)\b/.test(s)) return 'D4';
  if (/\bD-?(3|III)\b|DIPLOMA III/.test(s)) return 'D3';
  if (/\bD-?(2|II)\b/.test(s)) return 'D2';
  if (/\bD-?(1|I)\b/.test(s)) return 'D1';
  if (/\bSMA\b|\bSLTA\b|\bSMK\b|\bMAN?\b|\bPGA\b|\bSPG\b|\bSMU\b/.test(s)) return 'SMA/MA';
  if (/\bSMP\b|\bSLTP\b|\bMTS\b/.test(s)) return 'SMP';
  if (/\bSD\b|\bMI\b/.test(s)) return 'SD';
  return 'Lainnya';
}

function jk_(v) {
  const s = String(v || '').trim().toUpperCase();
  if (/^(L|LAKI|LAKI-LAKI|PRIA)$/.test(s)) return 'L';
  if (/^(P|PEREMPUAN|WANITA)$/.test(s)) return 'P';
  return '';
}

/** Status kosong dianggap PNS (sheet DUK memang berisi PNS). */
function stat_(v, gol) {
  const s = String(v || '').trim().toUpperCase();
  if (STATUS.indexOf(s) >= 0) return s;
  // Golongan PPPK berupa angka romawi saja (IX, X, XI, ...), tanpa huruf ruang seperti "III/c" milik PNS.
  if (/^(I|II|III|IV|V|VI|VII|VIII|IX|X|XI|XII|XIII|XIV|XV|XVI|XVII)$/.test(String(gol || '').trim().toUpperCase())) return 'PPPK';
  return 'PNS';
}

/** Jenis kelamin dari NIP 18 digit: digit ke-15 (1 = laki-laki, 2 = perempuan). Dicocokkan dengan tanggal lahir bila ada. */
function jkDariNip_(nip, lahir) {
  const m = /\d{18}/.exec(String(nip || '').replace(/\s+/g, ''));
  if (!m) return '';
  const n = m[0];
  if (lahir && n.slice(0, 8) !== Utilities.formatDate(lahir, ZONA, 'yyyyMMdd')) return '';
  return n.charAt(14) === '1' ? 'L' : n.charAt(14) === '2' ? 'P' : '';
}

/** Kunci pencocokan antar tab: NIP 18 digit bila ada, jika tidak nama + tanggal lahir. */
function kunciOrang_(r) {
  const m = /\d{18}/.exec(String(r.nip || '').replace(/\s+/g, ''));
  return m ? 'N' + m[0] : r.nama.toLowerCase() + '|' + tglStr_(r.lahir);
}

function num_(x) {
  const s = String(x == null ? '' : x).trim().replace(',', '.');
  if (s === '') return null;
  const n = Number(s);
  return isFinite(n) ? n : null;
}

function tglStr_(d) { return d instanceof Date ? Utilities.formatDate(d, ZONA, 'yyyy-MM-dd') : ''; }
function kunci_(v) { return v instanceof Date ? tglStr_(v) : String(v); }
function tglKe_(s) {
  const p = String(s).split('-').map(Number);
  return new Date(p[0], p[1] - 1, p[2], 12);
}

function validasi_(u, r) {
  const tgl = x => /^\d{4}-\d{2}-\d{2}$/.test(String(x || ''));
  if (!r || !String(r.nama || '').trim()) throw new Error('Nama wajib diisi.');
  if (['L', 'P'].indexOf(r.jk) < 0) throw new Error('Pilih jenis kelamin.');
  if (!tgl(r.lahir)) throw new Error('Tanggal lahir wajib diisi.');
  if (STATUS.indexOf(r.status) < 0) throw new Error('Pilih status kepegawaian.');
  if (!String(r.jenjang || '').trim()) throw new Error('Jenjang pendidikan wajib diisi.');
  if (u.bagian.length && u.bagian.indexOf(r.bagian) < 0) throw new Error('Pilih bagian.');
  ['tmtGol', 'tmtJab', 'tmtPensiun'].forEach(k => { if (r[k] && !tgl(r[k])) throw new Error('Format tanggal tidak valid.'); });
}

function ambilArsip_(tanggal, unitK) {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SNAP);
  if (!sh || sh.getLastRow() < 2) return null;
  const v = sh.getRange(2, 1, sh.getLastRow() - 1, 5).getValues();
  const b = v.find(r => kunci_(r[0]) === tanggal && String(r[1]) === (unitK === 'Semua' ? '*' : unitK));
  return b ? JSON.parse(b[4]) : null;
}

function daftarArsip_() {
  const sh = SpreadsheetApp.getActive().getSheetByName(SHEET_SNAP);
  if (!sh || sh.getLastRow() < 2) return [];
  const t = sh.getRange(2, 1, sh.getLastRow() - 1, 1).getValues().map(r => kunci_(r[0])).filter(Boolean);
  return Array.from(new Set(t)).sort().reverse().map(x => ({ nilai: x, label: x.split('-').reverse().join('/') }));
}

function log_(user, aksi, id, nama) {
  try {
    const lg = SpreadsheetApp.getActive().getSheetByName(SHEET_LOG);
    if (lg) lg.appendRow([new Date(), user, aksi, id, nama]);
  } catch (e) { /* kegagalan mencatat log tidak boleh menggagalkan aksi utama */ }
}

function hapusCache_() {
  const k = [];
  ['Semua'].concat(SEMUA_GRUP.map(u => u.kunci)).forEach(x => {
    k.push('stats:live:' + x + ':Semua');
    const u = SEMUA_GRUP.find(y => y.kunci === x);
    bagianLengkap_(u).forEach(b => k.push('stats:live:' + x + ':' + b));
  });
  CacheService.getScriptCache().removeAll(k);
}

/** Jika ada yang mengedit langsung di sheet, statistik ikut diperbarui. */
function onEdit() { hapusCache_(); }
