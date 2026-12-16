// Sesuaikan unit & bagian di sini (setara konstanta UNIT di Code.gs)
export const BELUM = 'Belum ditentukan';
export const BUP = 58; // batas usia pensiun bawaan

export const UNIT = [
  {
    kunci: 'kantor', nama: 'Kantor',
    bagian: [
      'Kepala Kantor',
      'Subbagian Tata Usaha',
      'Seksi Pendidikan Madrasah',
      'Seksi Pendidikan Agama Islam',
      'Seksi Pendidikan Diniyah dan Pondok Pesantren',
      'Seksi Bimbingan Masyarakat Islam',
      'Penyelenggara Zakat dan Wakaf',
      'Pengawas Sekolah'
    ]
  },
  { kunci: 'man2', nama: 'MAN 2', bagian: [] },
  { kunci: 'man1', nama: 'MAN 1', bagian: [] },
  { kunci: 'mtsn', nama: 'MTsN', bagian: [] }
];

export const GRUP_TAMBAHAN = [
  {
    kunci: 'kua', nama: 'KUA',
    bagian: ['KUA Bacukiki', 'KUA Bacukiki Barat', 'KUA Ujung', 'KUA Soreang']
  },
  {
    kunci: 'swasta', nama: 'Madrasah swasta & sekolah umum',
    bagian: ['MTs swasta', 'MI swasta', 'MA swasta', 'RA/BA', 'SD/SLTA (Negeri & Swasta)']
  }
  // 'kanwil' DIHAPUS
];

export const UNIT_PUBLIK = [...UNIT, ...GRUP_TAMBAHAN];

export const STATUS = ['PNS', 'CPNS', 'PPPK'];
export const LEVEL = ['SD', 'SMP', 'SMA/MA', 'D1', 'D2', 'D3', 'D4', 'S1', 'S2', 'S3', 'Lainnya'];
export const GOLONGAN = [
  ...['I', 'II', 'III'].flatMap(x => ['a', 'b', 'c', 'd'].map(s => `${x}/${s}`)),
  ...['a', 'b', 'c', 'd', 'e'].map(s => `IV/${s}`)
];

export const JENJANG = ['SD', 'SLTP', 'SLTA', 'D-I', 'D-II', 'D-III/Diploma', 'D-IV', 'S-1/Sarjana', 'S-2/Magister', 'S-3/Doktor'];
export const GOL_PILIHAN = [...GOLONGAN, 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI', 'XII', 'XIII', 'XIV', 'XV', 'XVI', 'XVII'];
export const KATA_AKSI = { masuk: 'masuk ke sistem', tambah: 'menambah', ubah: 'mengubah', hapus: 'menghapus', arsip: 'mengarsipkan posisi', 'arsip-timpa': 'menimpa arsip' };