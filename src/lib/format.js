export const tglID = s => (s ? s.split('-').reverse().join('/') : '-');

/** Daftar isian penting yang masih kosong (aturan sama dengan "data lengkap" di Code.gs). */
export function kekurangan(r, punyaBagian) {
  const k = [];
  if (!r.gol) k.push('golongan');
  if (!r.jabatan) k.push('jabatan');
  if (!r.jenjang && !r.pend) k.push('pendidikan');
  if (!r.lahir) k.push('tanggal lahir');
  if (!r.jk) k.push('jenis kelamin');
  if (punyaBagian && !r.bagian) k.push('bagian');
  return k;
}

export const JK_TEKS = { L: 'Laki-laki', P: 'Perempuan' };
export const tglKosong = s => (s ? s.split('-').reverse().join('/') : '');
export const mkTeks = r => (r.mkThn === '' || r.mkThn == null ? '' : `${r.mkThn} th ${r.mkBln === '' || r.mkBln == null ? 0 : r.mkBln} bln`);

// Sel CSV aman: semua dikutip; awalan = + - @ diberi tanda ' agar tidak dibaca Excel sebagai rumus
const sel = v => {
  let t = String(v == null ? '' : v);
  if (/^[=+\-@]/.test(t)) t = "'" + t;
  return '"' + t.replace(/"/g, '""') + '"';
};
// NIP ditulis sebagai teks agar Excel tidak mengubahnya menjadi 1,5E+17
const selNip = v => (v ? '"=""' + String(v).replace(/"/g, '""') + '"""' : '""');

/** Isi file CSV (pemisah titik koma, cocok untuk Excel berbahasa Indonesia). Tambahkan BOM saat menyimpan. */
export function buatCsv(rows, punyaBagian) {
  const kolom = [
    ['No', (r, i) => sel(i + 1)],
    ['Nama', r => sel(r.nama)],
    ['NIP', r => selNip(r.nip)],
    ['Jenis Kelamin', r => sel(JK_TEKS[r.jk] || '')],
    ['Tanggal Lahir', r => sel(tglKosong(r.lahir))],
    ['Status', r => sel(r.status)],
    ['Golongan', r => sel(r.gol)],
    ['TMT Pangkat', r => sel(tglKosong(r.tmtGol))],
    ['Jabatan', r => sel(r.jabatan)],
    ['TMT Jabatan', r => sel(tglKosong(r.tmtJab))],
    ...(punyaBagian ? [['Bagian', r => sel(r.bagian)]] : []),
    ['Masa Kerja (Tahun)', r => sel(r.mkThn)],
    ['Masa Kerja (Bulan)', r => sel(r.mkBln)],
    ['Jenjang Pendidikan', r => sel(r.jenjang)],
    ['Sekolah / Perguruan Tinggi', r => sel(r.pend)],
    ['Tahun Lulus', r => sel(r.pendThn)],
    ['TMT Pensiun', r => sel(tglKosong(r.tmtPensiun))],
    ['Keterangan', r => sel(r.ket)]
  ];
  const baris = [kolom.map(k => sel(k[0])).join(';')];
  rows.forEach((r, i) => baris.push(kolom.map(k => k[1](r, i)).join(';')));
  return baris.join('\r\n');
}

/** Nama file aman, mis. "Daftar Pegawai MAN 2" -> "daftar-pegawai-man-2-2026-11-26.csv" */
export function namaFile(judul, tanggal = new Date()) {
  const slug = String(judul).toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '');
  const t = `${tanggal.getFullYear()}-${String(tanggal.getMonth() + 1).padStart(2, '0')}-${String(tanggal.getDate()).padStart(2, '0')}`;
  return `${slug || 'daftar'}-${t}.csv`;
}
