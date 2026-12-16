import { UNIT_PUBLIK, GOLONGAN } from './config.js';
import { MODE_CONTOH, panggilGas } from './api.js';

function acak(seed) { let s = seed; return () => (s = (s * 16807) % 2147483647) / 2147483647; }

/* ---------- Nama panjang untuk teks jabatan demo ---------- */
const NAMA_LENGKAP = {
  kantor: 'Kantor Kementerian Agama Kota Parepare',
  man2:   'MAN 2 Kota Parepare',
  man1:   'MAN 1 Kota Parepare',
  mtsn:   'MTsN Kota Parepare',
  kua:    'KUA',
  swasta: 'Madrasah swasta & sekolah umum',
  kanwil: 'Kanwil Kementerian Agama Provinsi Sulawesi Selatan'
};
function namaTempat(u, bagian) {
  if (u.kunci === 'kua' && bagian) return bagian;                 // 'KUA Bacukiki'
  if (u.kunci === 'swasta' && bagian) return bagian;              // 'MTs swasta', dst.
  return NAMA_LENGKAP[u.kunci] || u.nama;
}

/* ---------- Daftar jabatan untuk demo ---------- */
const BIDANG_GURU = [
  'Fisika', 'Matematika', 'Bahasa Inggris', 'Bahasa Arab', 'Bahasa Indonesia',
  'Akidah Akhlak', "Al-Qur'an Hadits", 'Fiqih', 'Sejarah Kebudayaan Islam',
  'Kimia', 'Biologi', 'Ekonomi', 'Sosiologi', 'Geografi', 'Sejarah',
  'PPKN', 'Pendidikan Agama Islam', 'Seni Budaya',
  'Pendidikan Jasmani, Olahraga dan Kesehatan',
  'Teknologi Informasi dan Komunikasi', 'Bimbingan dan Konseling',
  'Prakarya dan Kewirausahaan'
];
const JENJANG_GURU     = ['Guru Ahli Madya', 'Guru Ahli Muda', 'Guru Ahli Pertama', 'Guru Pertama'];
const JENJANG_PENYULUH = ['Penyuluh Agama Ahli Madya', 'Penyuluh Agama Ahli Muda', 'Penyuluh Agama Ahli Pertama'];
const JENJANG_PENGHULU = ['Penghulu Ahli Madya', 'Penghulu Ahli Muda', 'Penghulu Ahli Pertama'];

function jabatanDemo(u, bagian, rnd) {
  const pilih = a => a[Math.floor(rnd() * a.length)];
  const tempat = namaTempat(u, bagian);
  const p = rnd();

  if (u.kunci === 'kantor' && u.bagian.length && bagian === u.bagian[0]) {
    return 'Kepala Kantor Kementerian Agama Kota Parepare';
  }

  if (['man2', 'man1', 'mtsn', 'swasta'].includes(u.kunci)) {
    if (p < 0.85) {
      const j = pilih(JENJANG_GURU);
      if (rnd() < 0.12) return `${j} / Guru Kelas pada ${tempat}`;
      return `${j} Bidang Studi ${pilih(BIDANG_GURU)} pada ${tempat}`;
    }
    return `Penata Layanan Operasional pada ${tempat}`;
  }

  if (u.kunci === 'kua') {
    if (p < 0.55) return `${pilih(JENJANG_PENYULUH)} pada ${tempat}`;
    if (p < 0.78) return `${pilih(JENJANG_PENGHULU)} pada ${tempat}`;
    return `Penata Layanan Operasional pada ${tempat}`;
  }

  if (u.kunci === 'kantor') {
    if (bagian && /seksi|subbagian/i.test(bagian) && p < 0.35) {
      return `Kepala ${bagian} Kantor Kementerian Agama Kota Parepare`;
    }
    if (p < 0.50) return `Penata Layanan Operasional pada ${bagian ? bagian + ', ' : ''}Kantor Kementerian Agama Kota Parepare`;
    if (p < 0.60) return `Pengadministrasi Perkantoran pada ${bagian ? bagian + ', ' : ''}Kantor Kementerian Agama Kota Parepare`;
    if (p < 0.68) return 'Analis Kebijakan Ahli Pertama pada Subbagian Tata Usaha Kantor Kementerian Agama Kota Parepare';
    if (p < 0.74) return 'Perencana Ahli Pertama pada Subbagian Tata Usaha Kantor Kementerian Agama Kota Parepare';
    if (p < 0.79) return 'Pranata Komputer Ahli Pertama pada Subbagian Tata Usaha Kantor Kementerian Agama Kota Parepare';
    if (p < 0.83) return 'Arsiparis Ahli Pertama pada Subbagian Tata Usaha Kantor Kementerian Agama Kota Parepare';
    if (p < 0.86) return 'Pranata Humas Ahli Pertama pada Subbagian Tata Usaha Kantor Kementerian Agama Kota Parepare';
    if (p < 0.91) return 'Pengawas Sekolah Ahli Madya TK/RA/SD/MI pada Kantor Kementerian Agama Kota Parepare';
    return 'Penelaah Teknis Kebijakan pada Kantor Kementerian Agama Kota Parepare';
  }

  if (u.kunci === 'kanwil') {
    if (p < 0.60) return 'Penata Layanan Operasional pada Kanwil Kementerian Agama Provinsi Sulawesi Selatan';
    if (p < 0.78) return 'Penyuluh Agama Ahli Pertama pada Kanwil Kementerian Agama Provinsi Sulawesi Selatan';
    return 'Analis Kebijakan Ahli Pertama pada Kanwil Kementerian Agama Provinsi Sulawesi Selatan';
  }

  return `Penata Layanan Operasional pada ${tempat}`;
}

/* ---------- Generator data demo ---------- */
function buatDemo() {
  const rnd = acak(42);
  const pilih = a => a[Math.floor(rnd() * a.length)];
  const jumlah = { kantor: 78, man2: 105, man1: 128, mtsn: 47, kua: 24, swasta: 40, kanwil: 8 };
  const lvl = ['SMA/MA', 'D3', 'S1', 'S1', 'S1', 'S1', 'S2'];
  const gol = GOLONGAN.slice(5, 13);
  const out = [];
  UNIT_PUBLIK.forEach(u => {
    for (let i = 0; i < jumlah[u.kunci]; i++) {
      const th = 1966 + Math.floor(rnd() * 34);
      const lahir = new Date(th, Math.floor(rnd() * 12), 1 + Math.floor(rnd() * 27), 12);
      const pppk = rnd() < 0.08;

      const bag = !u.bagian.length
        ? ''
        : (u.kunci === 'kantor'
            ? (i === 0 ? u.bagian[0] : pilih(u.bagian.slice(1)))
            : pilih(u.bagian));

      out.push({
        unit: u.kunci,
        bagian: bag,
        jk: rnd() < 0.54 ? 'P' : 'L',
        lahir,
        status: pppk ? 'PPPK' : 'PNS',
        gol: pppk ? 'IX' : pilih(gol),
        level: pilih(lvl),
        mkThn: 2 + Math.floor(rnd() * 33), mkBln: Math.floor(rnd() * 12),
        tmtPensiun: new Date(lahir.getFullYear() + 58, lahir.getMonth() + 1, 1, 12),
        jabatan: jabatanDemo(u, bag, rnd)
      });
    }
  });
  return out;
}

/* ---------- Ambil data (contoh atau server) ---------- */
let cache = null;

async function dariGas() {
  const { pegawai } = await panggilGas('dataPublik');
  return pegawai.map(r => ({
    ...r,
    jabatan: r.jabatan || '',
    tmtPensiun: r.tmtPensiun ? new Date(r.tmtPensiun + 'T12:00:00') : null
  }));
}

export async function getPegawai() {
  if (cache) return cache;
  if (MODE_CONTOH) { await new Promise(r => setTimeout(r, 300)); cache = buatDemo(); }
  else cache = await dariGas();
  return cache;
}