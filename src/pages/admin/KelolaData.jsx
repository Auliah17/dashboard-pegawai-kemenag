import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { kekurangan, buatCsv, namaFile } from '../../lib/format.js';
import { kategoriDariJabatan } from '../../lib/statistik.js';
import DaftarCetak from './DaftarCetak.jsx';
import PegawaiForm from './PegawaiForm.jsx';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import { GRUP_TAMBAHAN } from '../../lib/config.js';

const BARIS_PER_HALAMAN = 25;
const BELUM_TEKS = 'Belum ditentukan';

export default function KelolaData({ notif }) {
  const { sesi, tangani } = useAuth();
  const [unit, setUnit] = useState('Semua');
  const [data, setData] = useState(null);
  const [galat, setGalat] = useState('');
  const [cari, setCari] = useState('');
  const [hanyaBelum, setHanyaBelum] = useState(false);
  
  const [filterKategori, setFilterKategori] = useState('Semua');
  const [filterStatus, setFilterStatus] = useState('Semua');
  const [filterPensiun, setFilterPensiun] = useState('Semua');
  const [bagianPilih, setBagianPilih] = useState('Semua');

  const [halaman, setHalaman] = useState(1);
  const [sortConfig, setSortConfig] = useState({ key: 'nama', arah: 'asc' });
  
  const [form, setForm] = useState(null);
  const [hapus, setHapus] = useState(null);
  const [cetak, setCetak] = useState(false);
  const [sibukSemua, setSibukSemua] = useState(false);

  const grup = (sesi.opsi.grup || GRUP_TAMBAHAN).filter(x => x.kunci !== 'kanwil');
  const unitList = sesi.opsi.unit;

  const unitObj = unit === 'Semua'
    ? { nama: 'Semua Unit', bagian: [] }
    : [...unitList, ...grup].find(x => x.kunci === unit) || { nama: '', bagian: [] };
  const punyaBagian = unit !== 'Semua' && unitObj.bagian.length > 0;

  useEffect(() => { 
    setBagianPilih('Semua'); 
    setFilterKategori('Semua');
    setFilterStatus('Semua');
    setFilterPensiun('Semua'); 
  }, [unit]);

  // === MUAT DATA DENGAN CACHE sessionStorage (LEBIH CEPAT) ===
  const muat = useCallback(async (paksa = false) => {
    setGalat('');
    const cacheKey = `kelola:${unit}`;
    
    if (!paksa) {
      const dariCache = sessionStorage.getItem(cacheKey);
      if (dariCache) {
        try { setData(JSON.parse(dariCache)); } catch {}
      } else {
        setData(null);
      }
    } else {
      setData(null);
    }

    try {
      if (unit === 'Semua') {
        const semuaUnit = [...unitList, ...grup];
        const hasilSemua = await Promise.all(
          semuaUnit.map(async (u) => {
            const res = await api.list(sesi.token, u.kunci);
            return res.map(r => ({ ...r, unitNama: u.nama }));
          })
        );
        const gabungan = hasilSemua.flat();
        setData(gabungan);
        sessionStorage.setItem(cacheKey, JSON.stringify(gabungan));
      } else {
        const res = await api.list(sesi.token, unit);
        const lengkap = res.map(r => ({ ...r, unitNama: unitObj.nama }));
        setData(lengkap);
        sessionStorage.setItem(cacheKey, JSON.stringify(lengkap));
      }
    } catch (e) {
      setGalat(tangani(e));
    }
  }, [sesi.token, unit, unitObj.nama]);

  useEffect(() => { muat(); setHalaman(1); }, [muat]);

  useEffect(() => {
    if (!cetak) return undefined;
    const timer = setTimeout(() => {
      document.body.classList.add('mode-cetak');
      const selesai = () => {
        document.body.classList.remove('mode-cetak');
        window.removeEventListener('afterprint', selesai);
        setCetak(false);
      };
      window.addEventListener('afterprint', selesai);
      window.print();
    }, 250);
    return () => clearTimeout(timer);
  }, [cetak]);

  useEffect(() => { setHalaman(1); }, [cari, hanyaBelum, bagianPilih, filterKategori, filterStatus, filterPensiun]);

  const q = cari.trim().toLowerCase();
  const semua = data || [];
  
  const hariIni = new Date();
  const limaTahunMendatang = new Date(hariIni.getFullYear() + 5, hariIni.getMonth(), hariIni.getDate());

  const cekPensiun = (r) => {
    if (!r.tmtPensiun) return { is5Tahun: false, isTahunIni: false, tahun: '-' };
    const tgl = new Date(r.tmtPensiun);
    if (isNaN(tgl.getTime())) return { is5Tahun: false, isTahunIni: false, tahun: '-' };
    
    const is5Tahun = tgl > hariIni && tgl <= limaTahunMendatang;
    const isTahunIni = tgl.getFullYear() === hariIni.getFullYear();
    return { is5Tahun, isTahunIni, tahun: tgl.getFullYear() };
  };

  const tahunPensiunTersedia = useMemo(() => {
    const tahunIni = new Date().getFullYear();
    const batasAkhir = tahunIni + 5;
    const set = new Set();
    semua.forEach(r => {
      if (r.tmtPensiun) {
        const tgl = new Date(r.tmtPensiun);
        if (!isNaN(tgl.getTime())) {
          const th = tgl.getFullYear();
          if (th >= tahunIni && th <= batasAkhir) set.add(th);
        }
      }
    });
    return Array.from(set).sort();
  }, [semua]);

  const jumlahBelum = semua.filter(r => kekurangan(r, punyaBagian).length).length;
  const jumlahPensiun5 = semua.filter(r => cekPensiun(r).is5Tahun).length;
  const saringBelum = hanyaBelum && jumlahBelum > 0;

  const mintaSort = (key) => {
    setSortConfig(prev => {
      if (prev.key === key) return { key, arah: prev.arah === 'asc' ? 'desc' : 'asc' };
      return { key, arah: 'asc' };
    });
  };

  const kategoriTersedia = useMemo(() => {
    const set = new Set();
    semua.forEach(r => {
      set.add(kategoriDariJabatan(r.jabatan));
    });
    return Array.from(set).sort();
  }, [semua]);

  const daftar = useMemo(() => {
    let hasil = semua.filter(r => {
      const kat = kategoriDariJabatan(r.jabatan);
      const p = cekPensiun(r);

      const cocokCari = (!q || r.nama.toLowerCase().includes(q) || String(r.nip).includes(q) || (r.jabatan && r.jabatan.toLowerCase().includes(q)));
      const cocokBelum = (!saringBelum || kekurangan(r, punyaBagian).length);
      const cocokBagian = (bagianPilih === 'Semua' || (bagianPilih === BELUM_TEKS ? !r.bagian : r.bagian === bagianPilih));
      
      const cocokKategori = (filterKategori === 'Semua' || kat === filterKategori);
      const cocokStatus = (filterStatus === 'Semua' || r.status === filterStatus);
      
      let cocokPensiun = true;
      if (filterPensiun === 'tahun_ini') cocokPensiun = p.isTahunIni;
      else if (filterPensiun === '5_tahun') cocokPensiun = p.is5Tahun;
      else if (filterPensiun !== 'Semua') cocokPensiun = p.tahun === Number(filterPensiun);

      return cocokCari && cocokBelum && cocokBagian && cocokKategori && cocokStatus && cocokPensiun;
    });

    if (sortConfig.key) {
      hasil.sort((a, b) => {
        let valA = a[sortConfig.key] || '';
        let valB = b[sortConfig.key] || '';
        const result = String(valA).localeCompare(String(valB), undefined, { numeric: true, sensitivity: 'base' });
        return sortConfig.arah === 'asc' ? result : -result;
      });
    }
    return hasil;
  }, [semua, q, saringBelum, bagianPilih, punyaBagian, sortConfig, filterKategori, filterStatus, filterPensiun]);

  const totalHalaman = Math.ceil(daftar.length / BARIS_PER_HALAMAN);
  const mulai = (halaman - 1) * BARIS_PER_HALAMAN;
  const terlihat = daftar.slice(mulai, mulai + BARIS_PER_HALAMAN);

  const judulDaftar = `Daftar Pegawai ${unitObj.nama}`;
  const subDaftar = [bagianPilih !== 'Semua' ? bagianPilih : '', filterKategori !== 'Semua' ? filterKategori : '', q ? `Pencarian: "${cari.trim()}"` : '']
    .filter(Boolean).join(' · ');

  const unduh = () => {
    const blob = new Blob(['\uFEFF' + buatCsv(daftar, punyaBagian)], { type: 'text/csv;charset=utf-8' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = namaFile(judulDaftar);
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(a.href), 1500);
    notif(`Daftar ${daftar.length} pegawai diunduh. Buka dengan Excel.`);
  };

  const unduhSemua = async () => {
    setSibukSemua(true);
    try {
      const semuaUnit = [...unitList, ...grup];
      const hasilSemua = await Promise.all(
        semuaUnit.map(async (u) => {
          const res = await api.list(sesi.token, u.kunci);
          return res.map(r => ({ ...r, unitNama: u.nama }));
        })
      );
      let gabungan = hasilSemua.flat();
      gabungan.sort((a, b) => {
        if (a.status !== b.status) return (a.status === 'PPPK' ? 1 : -1);
        return a.nama.localeCompare(b.nama);
      });
      const blob = new Blob(['\uFEFF' + buatCsv(gabungan, true)], { type: 'text/csv;charset=utf-8' });
      const a = document.createElement('a');
      a.href = URL.createObjectURL(blob);
      a.download = `Semua_Pegawai_PNS_PPPK_${new Date().toISOString().slice(0, 10)}.csv`;
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1500);
      notif(`Berhasil mengunduh ${gabungan.length} pegawai.`);
    } catch (err) {
      notif(tangani(err), 'galat');
    }
    setSibukSemua(false);
  };

  const simpan = async r => {
    await api.save(sesi.token, r);
    setForm(null);
    notif(r.id ? 'Perubahan tersimpan.' : 'Pegawai baru ditambahkan.');
    sessionStorage.removeItem(`kelola:${unit}`);
    muat(true);
  };

  const konfirmasiHapus = async () => {
    try {
      await api.hapus(sesi.token, hapus.unit, hapus.id, hapus.nama);
      notif('Data pegawai dihapus.');
      sessionStorage.removeItem(`kelola:${unit}`);
      muat(true);
    } catch (e) { notif(tangani(e), 'galat'); }
    setHapus(null);
  };

  const Th = ({ label, kunci, kanan }) => {
    const aktif = sortConfig.key === kunci;
    return (
      <th 
        className={`sortable ${kanan ? 'kanan' : ''} ${aktif ? 'aktif' : ''}`}
        onClick={() => kunci && mintaSort(kunci)}
        style={{ cursor: kunci ? 'pointer' : 'default', userSelect: 'none' }}
      >
        <div className="th-isi" style={{ justifyContent: kanan ? 'flex-end' : 'flex-start' }}>
          {label} {kunci && <span className="th-panah">{aktif ? (sortConfig.arah === 'asc' ? '▲' : '▼') : '↕'}</span>}
        </div>
      </th>
    );
  };

  return (
    <>
      {data && (
        <div className="tiles">
          <div onClick={() => { setFilterStatus('Semua'); setFilterKategori('Semua'); setFilterPensiun('Semua'); setBagianPilih('Semua'); }} style={{ cursor: 'pointer' }} title="Tampilkan semua pegawai">
            <small>Total pegawai</small><b>{semua.length}</b>
          </div>
          <div onClick={() => setFilterStatus('PNS')} className={`perhatian-klik ${filterStatus === 'PNS' ? 'aktif' : ''}`} style={{ cursor: 'pointer' }} title="Filter PNS">
            <small>PNS dan CPNS</small><b>{semua.filter(r => r.status !== 'PPPK').length}</b>
          </div>
          <div onClick={() => setFilterStatus('PPPK')} className={`perhatian-klik ${filterStatus === 'PPPK' ? 'aktif' : ''}`} style={{ cursor: 'pointer' }} title="Filter PPPK">
            <small>PPPK</small><b>{semua.filter(r => r.status === 'PPPK').length}</b>
          </div>
          <div 
            className={`perhatian-klik ${filterPensiun === '5_tahun' ? 'aktif' : ''}`} 
            onClick={() => setFilterPensiun(filterPensiun === '5_tahun' ? 'Semua' : '5_tahun')}
            style={{ cursor: 'pointer' }} title="Filter yang pensiun 5 tahun ke depan"
          >
            <small>Pensiun (5 Tahun)</small><b>{jumlahPensiun5}</b>
          </div>
        </div>
      )}

      <section className="kartu">
        <div className="bar-alat">
          <div className="kiri" style={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
            <select 
              className="in" 
              value={unit} 
              onChange={e => { setUnit(e.target.value); setCari(''); }}
              style={{ maxWidth: '220px' }}
            >
              <option value="Semua">Semua Unit</option>
              {unitList.map(x => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
              {grup.map(x => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
            </select>

            {punyaBagian && (
              <select 
                aria-label="Bagian" 
                className={`in ${bagianPilih !== 'Semua' ? 'filter-aktif' : ''}`} 
                value={bagianPilih} 
                onChange={e => setBagianPilih(e.target.value)}
                style={{ maxWidth: '220px' }}
              >
                <option value="Semua">Semua Bagian</option>
                {[...unitObj.bagian, BELUM_TEKS].map(b => <option key={b} value={b}>{b}</option>)}
              </select>
            )}

            <select className={`in ${filterKategori !== 'Semua' ? 'filter-aktif' : ''}`} value={filterKategori} onChange={e => setFilterKategori(e.target.value)} style={{ maxWidth: '170px' }}>
              <option value="Semua">Semua Kategori</option>
              {kategoriTersedia.map(kat => (
                <option key={kat} value={kat}>{kat}</option>
              ))}
            </select>

            <select className={`in ${filterStatus !== 'Semua' ? 'filter-aktif' : ''}`} value={filterStatus} onChange={e => setFilterStatus(e.target.value)} style={{ maxWidth: '120px' }}>
              <option value="Semua">Semua Status</option>
              <option value="PNS">PNS</option>
              <option value="PPPK">PPPK</option>
            </select>

            <select className={`in ${filterPensiun !== 'Semua' ? 'filter-aktif' : ''}`} value={filterPensiun} onChange={e => setFilterPensiun(e.target.value)} style={{ maxWidth: '180px' }}>
              <option value="Semua">Semua Pensiun</option>
              <option value="tahun_ini">Pensiun Tahun Ini</option>
              <option value="5_tahun">Pensiun 5 Tahun</option>
              {tahunPensiunTersedia.map(th => (
                <option key={th} value={String(th)}>Tahun {th}</option>
              ))}
            </select>

            <input type="search" className="in cari" placeholder="Cari nama/NIP/Jabatan..." value={cari} onChange={e => setCari(e.target.value)} style={{ minWidth: '150px', flex: 1 }} />
          </div>
          
          <div className="alat-kanan">
            <button className="btn sek" onClick={() => setCetak(true)}>Cetak</button>
            <button className="btn sek" onClick={unduh}>Excel</button>
            <button className="btn" onClick={unduhSemua} disabled={sibukSemua} title="Unduh seluruh pegawai PNS & PPPK semua unit dalam satu file">
              {sibukSemua ? 'Mengunduh...' : 'Unduh Semua'}
            </button>
            <button className="btn sek" onClick={() => setForm({ rec: null })}>+ Tambah</button>
            <button className="btn sek" onClick={() => muat(true)} title="Muat ulang dari server">Refresh</button>
          </div>
        </div>

        {data && (
          <div className="ringkas">
            <span>Menampilkan <b>{daftar.length}</b> pegawai</span>
            {jumlahBelum > 0 && (
              <label className="saring">
                <input type="checkbox" checked={hanyaBelum} onChange={e => setHanyaBelum(e.target.checked)} />
                Hanya yang datanya belum lengkap
              </label>
            )}
          </div>
        )}

        {galat && <p className="galat kotak-galat" role="alert">{galat} <button className="link" onClick={() => muat(true)}>Coba lagi</button></p>}

        <div className="gulir">
          <table className="tabel">
            <thead>
              <tr>
                <Th label="Nama / NIP" kunci="nama" />
                <Th label="Golongan" kunci="gol" />
                <Th label="Jabatan" kunci="jabatan" />
                <Th label="Unit" kunci="unitNama" />
                <Th label="Bagian" kunci="bagian" />
                <Th label="Status" kunci="status" />
                <Th label="Pensiun" kunci="tmtPensiun" />
                <th className="kanan">Aksi</th>
              </tr>
            </thead>
            <tbody>
              {!data && !galat && <tr><td colSpan={8} className="kosong-isi">Memuat data...</td></tr>}
              {data && terlihat.map(r => {
                const kurang = kekurangan(r, punyaBagian);
                const p = cekPensiun(r);
                return (
                  <tr key={r.id}>
                    <td>
                      <b>{r.nama}</b>{r.dariAll && <span className="lencana baca" title="ALL SATKER">ALL SATKER</span>}
                      {r.nip && <span className="nip">NIP {r.nip}</span>}
                      {kurang.length > 0 && <span className="kurang">Belum diisi: {kurang.join(', ')}</span>}
                    </td>
                    <td>{r.gol || '-'}</td>
                    <td>
                      <div>{r.jabatan || '-'}</div>
                      <small style={{ color: '#64748b' }}>{kategoriDariJabatan(r.jabatan)}</small>
                    </td>
                    <td>{r.unitNama || unitObj.nama}</td>
                    <td>{r.bagian || '-'}</td>
                    <td><span className={'lencana ' + String(r.status).toLowerCase()}>{r.status}</span></td>
                    <td>
                      {p.isTahunIni ? (
                        <span className="lencana pensiun-merah">Tahun {p.tahun}</span>
                      ) : p.is5Tahun ? (
                        <span className="lencana pensiun-kuning">{p.tahun}</span>
                      ) : (
                        <span style={{ color: '#94a3b8' }}>{p.tahun}</span>
                      )}
                    </td>
                    <td className="aksi">
                      <button className="btn sek kecil" onClick={() => setForm({ rec: r })}>Ubah</button>
                      <button className="btn sek kecil merah" onClick={() => setHapus(r)}>Hapus</button>
                    </td>
                  </tr>
                );
              })}
              {data && terlihat.length === 0 && (
                <tr>
                  <td colSpan={8} className="kosong-isi">
                    <div style={{ textAlign: 'center', padding: '30px 20px', color: '#64748b' }}>
                      <div style={{ fontSize: '2.5rem', marginBottom: '12px' }}>🗂️</div>
                      <b style={{ display: 'block', color: '#334155', fontSize: '1.1rem', marginBottom: '8px' }}>Tidak ada data ditemukan.</b>
                      Coba ubah kata kunci pencarian atau filter Anda.
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {data && totalHalaman > 1 && (
          <div className="pagination">
            <button className="btn sek kecil" onClick={() => setHalaman(h => Math.max(h - 1, 1))} disabled={halaman === 1}>&laquo; Prev</button>
            <span className="info-halaman">Hal <b>{halaman}</b> / <b>{totalHalaman}</b> ({daftar.length} baris)</span>
            <button className="btn sek kecil" onClick={() => setHalaman(h => Math.min(h + 1, totalHalaman))} disabled={halaman === totalHalaman}>Next &raquo;</button>
          </div>
        )}
      </section>

      {cetak && <DaftarCetak judul={judulDaftar} sub={subDaftar} rows={daftar} punyaBagian={punyaBagian} />}
      {form && <PegawaiForm rec={form.rec} unitAwal={unit} onSimpan={simpan} onTutup={() => setForm(null)} />}
      {hapus && (
        <ConfirmDialog judul="Hapus data pegawai?" bahaya tombolYa="Ya, hapus"
          teks={`Data "${hapus.nama}" akan dihapus permanen.`}
          onYa={konfirmasiHapus} onBatal={() => setHapus(null)} />
      )}
    </>
  );
}
