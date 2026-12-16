import { useEffect, useState } from 'react';
import { api } from '../../lib/api.js';
import { useAuth } from '../../hooks/useAuth.jsx';
import { tglID } from '../../lib/format.js';
import ConfirmDialog from '../../components/ConfirmDialog.jsx';
import LihatArsip from './LihatArsip.jsx';

export default function Arsip({ notif }) {
  const { sesi, tangani } = useAuth();
  const [tanggal, setTanggal] = useState(`${new Date().getFullYear()}-12-31`);
  const [daftar, setDaftar] = useState(null);
  const [sibuk, setSibuk] = useState(false);
  const [timpa, setTimpa] = useState(false);
  const [lihat, setLihat] = useState(null);   // tanggal arsip yang sedang dibuka
  const [versi, setVersi] = useState(0);      // memuat ulang tampilan setelah arsip ditimpa

  const muat = () => api.daftarArsip().then(setDaftar).catch(e => notif(tangani(e), 'galat'));
  useEffect(() => { muat(); }, []);

  const sudahAda = (daftar || []).some(x => x.nilai === tanggal);

  const jalankan = async () => {
    setSibuk(true);
    try {
      const r = await api.arsipkan(sesi.token, tanggal);
      notif(`Arsip ${tglID(r.tanggal)} tersimpan (${r.total} pegawai)${r.ditimpa ? ', menimpa arsip lama.' : '.'}`);
      await muat();
      setLihat(r.tanggal); setVersi(v => v + 1);
    } catch (e) { notif(tangani(e), 'galat'); }
    setSibuk(false); setTimpa(false);
  };
  const klik = () => { if (!tanggal) return notif('Pilih tanggal dulu.', 'galat'); sudahAda ? setTimpa(true) : jalankan(); };

  return (
    <>
      <div className="dua-kolom">
        <section className="kartu">
          <h2>Simpan arsip baru</h2>
          <p className="penjelasan">
            Arsip menyimpan angka statistik semua unit pada satu tanggal, supaya bisa dibuka lagi dan dibandingkan antar tahun.
            Cukup satu kali setahun, pada 31 Desember. Buat arsip lebih dulu, baru ubah data pegawai.
          </p>
          <div className="fld">
            <label htmlFor="a-tgl">Posisi data per tanggal</label>
            <input id="a-tgl" className="in" type="date" value={tanggal} onChange={e => setTanggal(e.target.value)} />
            {sudahAda && <p className="bantuan peringatan">Arsip untuk tanggal ini sudah ada. Menyimpan lagi akan menimpanya.</p>}
          </div>
          <button className="btn" onClick={klik} disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan arsip'}</button>
        </section>

        <section className="kartu">
          <h2>Arsip tersimpan</h2>
          {!daftar ? <p className="penjelasan">Memuat...</p>
            : daftar.length === 0 ? <p className="penjelasan">Belum ada arsip. Simpan arsip pertama di sebelah kiri.</p>
            : (
              <>
                <p className="penjelasan">Klik "Lihat data" untuk membuka angka pada tanggal itu.</p>
                <ul className="daftar-arsip">
                  {daftar.map(x => (
                    <li key={x.nilai} className={lihat === x.nilai ? 'dipilih' : ''}>
                      <span>{x.label}</span>
                      <button className="btn sek kecil" onClick={() => setLihat(x.nilai)} disabled={lihat === x.nilai}>
                        {lihat === x.nilai ? 'Sedang dilihat' : 'Lihat data'}
                      </button>
                    </li>
                  ))}
                </ul>
              </>
            )}
        </section>
      </div>

      {lihat && <LihatArsip key={lihat + ':' + versi} tanggal={lihat} onTutup={() => setLihat(null)} />}

      {timpa && (
        <ConfirmDialog judul="Timpa arsip lama?" tombolYa="Ya, timpa"
          teks={`Arsip tanggal ${tglID(tanggal)} sudah ada. Isinya akan diganti dengan data terbaru. Lanjutkan?`}
          onYa={jalankan} onBatal={() => setTimpa(false)} />
      )}
    </>
  );
}
