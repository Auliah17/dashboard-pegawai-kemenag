import { useEffect, useMemo, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { GRUP_TAMBAHAN } from '../../lib/config.js';
import Logo from '../../components/Logo.jsx';

export default function Laporan() {
  const { sesi, tangani } = useAuth();
  const [rows, setRows] = useState(null);
  const [galat, setGalat] = useState('');
  const [statusFilter, setStatusFilter] = useState('Semua');

  useEffect(() => {
    let batal = false;
    const muat = async () => {
      try {
        const semuaUnit = [...sesi.opsi.unit, ...(sesi.opsi.grup || GRUP_TAMBAHAN).filter(x => x.kunci !== 'kanwil')];
        let gabungan = [];
        for (const u of semuaUnit) {
          const res = await api.list(sesi.token, u.kunci);
          gabungan = gabungan.concat(res.map(r => ({ ...r, unitNama: u.nama })));
        }
        if (!batal) setRows(gabungan);
      } catch (e) {
        if (!batal) setGalat(tangani(e));
      }
    };
    muat();
    return () => { batal = true; };
  }, [sesi.token]);

  const data = useMemo(() => {
    if (!rows) return [];
    let hasil = [...rows];
    if (statusFilter !== 'Semua') {
      hasil = hasil.filter(r => statusFilter === 'PNS' ? r.status !== 'PPPK' : r.status === 'PPPK');
    }
    hasil.sort((a, b) => {
      if (a.status !== b.status) return a.status === 'PPPK' ? 1 : -1;
      return a.nama.localeCompare(b.nama);
    });
    return hasil;
  }, [rows, statusFilter]);

  const jumlahPns = rows ? rows.filter(r => r.status !== 'PPPK').length : 0;
  const jumlahPppk = rows ? rows.filter(r => r.status === 'PPPK').length : 0;

  const cetak = () => window.print();

  if (galat) return <p className="galat kotak-galat" role="alert">{galat}</p>;
  if (!rows) return <p className="kosong-isi">Memuat data seluruh pegawai...</p>;

  return (
    <>
      <div className="laporan-alat">
        <div>
          <b>Total: {rows.length} pegawai</b>
          <span> · PNS/CPNS: {jumlahPns}</span>
          <span> · PPPK: {jumlahPppk}</span>
        </div>
        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
          <select value={statusFilter} onChange={e => setStatusFilter(e.target.value)} className="in">
            <option value="Semua">Semua Status</option>
            <option value="PNS">PNS / CPNS</option>
            <option value="PPPK">PPPK</option>
          </select>
          <button className="btn" onClick={cetak}>Cetak / Simpan PDF</button>
        </div>
      </div>

      <div className="laporan-cetak">
        <div className="kop">
          <Logo ukuran={64} />
          <div>
            <div className="kop-instansi">Kementerian Agama Republik Indonesia</div>
            <div className="kop-kantor">Kantor Kementerian Agama Kota Parepare</div>
            <div className="kop-alamat">Provinsi Sulawesi Selatan</div>
          </div>
        </div>
        <hr />
        <h1>Daftar Pegawai PNS dan PPPK</h1>
        <p className="laporan-sub">
          {statusFilter === 'Semua' ? 'Seluruh Pegawai' : statusFilter === 'PNS' ? 'Pegawai PNS / CPNS' : 'Pegawai PPPK'}
          {' '}· Total {data.length} orang
        </p>

        <table className="laporan-tabel">
          <thead>
            <tr>
              <th style={{ width: 40 }}>No</th>
              <th>Nama / NIP</th>
              <th style={{ width: 80 }}>Golongan</th>
              <th>Jabatan</th>
              <th style={{ width: 160 }}>Unit Kerja</th>
              <th style={{ width: 70 }}>Status</th>
            </tr>
          </thead>
          <tbody>
            {data.map((r, i) => (
              <tr key={r.id}>
                <td className="c">{i + 1}</td>
                <td>
                  <b>{r.nama}</b>
                  {r.nip && <div className="nip">NIP {r.nip}</div>}
                </td>
                <td className="c">{r.gol || '-'}</td>
                <td>{r.jabatan || '-'}</td>
                <td>{r.unitNama}</td>
                <td className="c">{r.status}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}
