import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { KATA_AKSI } from '../../lib/config.js';

export default function Riwayat() {
  const { sesi, tangani } = useAuth();
  const [log, setLog] = useState(null);
  const [galat, setGalat] = useState('');
  const muat = () => { setLog(null); setGalat(''); api.log(sesi.token).then(setLog).catch(e => setGalat(tangani(e))); };
  useEffect(() => { muat(); }, []);

  return (
    <section className="kartu">
      <div className="bar-alat">
        <h2 style={{ margin: 0 }}>Riwayat perubahan terbaru</h2>
        <button className="btn sek kecil" onClick={muat}>Muat ulang</button>
      </div>
      {galat && <p className="galat kotak-galat">{galat}</p>}
      {!log && !galat && <p className="penjelasan">Memuat...</p>}
      {log && log.length === 0 && <p className="penjelasan">Belum ada aktivitas.</p>}
      {log && log.length > 0 && (
        <ul className="riwayat">
          {log.map((x, i) => (
            <li key={i}>
              <span>{x.admin} {KATA_AKSI[x.aksi] || x.aksi}{x.nama && x.aksi !== 'masuk' ? <> <b>{x.nama}</b></> : null}</span>
              <small>{x.waktu}</small>
            </li>
          ))}
        </ul>
      )}
      <p className="penjelasan">Menampilkan 8 aktivitas terakhir.</p>
    </section>
  );
}
