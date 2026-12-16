import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { UNIT_PUBLIK } from '../../lib/config.js';
import { bagianLengkap } from '../../lib/statistik.js';
import { tglID } from '../../lib/format.js';
import UnitPills from '../../components/UnitPills.jsx';
import KpiCards from '../../components/KpiCards.jsx';
import SebaranBar from '../../components/SebaranBar.jsx';
import { ChartJK, ChartGolongan, ChartPendidikan, ChartPensiun } from '../../components/Charts.jsx';

/** Membuka satu arsip tersimpan: angka dan grafik seperti dashboard, tetapi per tanggal arsip. */
export default function LihatArsip({ tanggal, onTutup }) {
  const { tangani } = useAuth();
  const [unit, setUnit] = useState('Semua');
  const [bagian, setBagian] = useState('Semua');
  const [s, setS] = useState(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    let batal = false;
    setS(null); setGalat('');
    api.stats(unit, bagian, tanggal)
      .then(h => { if (!batal) setS(h); })
      .catch(e => { if (!batal) setGalat(tangani(e)); });
    return () => { batal = true; };
  }, [unit, bagian, tanggal]);

  const u = UNIT_PUBLIK.find(x => x.kunci === unit);
  const daftarBagian = bagianLengkap(u);

  return (
    <section className="arsip-lihat">
      <div className="arsip-hero">
        <div className="arsip-judul">
          <div>
            <p className="instansi">Arsip tersimpan</p>
            <h2>Data per {tglID(tanggal)}</h2>
          </div>
          <button className="btn kontur" onClick={onTutup}>Tutup</button>
        </div>
        <UnitPills unit={unit} onPilih={k => { setUnit(k); setBagian('Semua'); }} />
        {daftarBagian.length > 0 && (
          <div className="sel-bagian">
            <label htmlFor="arsip-bagian">Bagian</label>{' '}
            <select id="arsip-bagian" value={bagian} onChange={e => setBagian(e.target.value)}>
              <option value="Semua">Semua bagian</option>
              {daftarBagian.map(b => <option key={b} value={b}>{b}</option>)}
            </select>
          </div>
        )}
        {s && <KpiCards s={s} />}
      </div>

      {galat && <p className="galat kotak-galat" role="alert">{galat}</p>}
      {!s && !galat && <p className="penjelasan">Memuat arsip...</p>}
      {s && s.total === 0 && <div className="kartu">Tidak ada data pada pilihan ini.</div>}
      {s && s.total > 0 && (
        <div className="grid">
          {s.perBagian.length > 0 && <SebaranBar judul={s.judulSebaran} items={s.perBagian} />}
          <ChartJK items={s.jenisKelamin} />
          <ChartGolongan items={s.golongan} />
          <ChartPendidikan items={s.pendidikan} />
          <ChartPensiun items={s.proyeksiPensiun} />
        </div>
      )}
      <p className="penjelasan">Ini foto angka yang tersimpan pada tanggal tersebut, bukan data hari ini.</p>
    </section>
  );
}
