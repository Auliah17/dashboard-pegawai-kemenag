import { useEffect, useRef, useState } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { MODE_CONTOH } from '../../lib/api.js';
import Logo from '../../components/Logo.jsx';
import Login from './Login.jsx';
import KelolaData from './KelolaData.jsx';
import Arsip from './Arsip.jsx';
import Riwayat from './Riwayat.jsx';
import Laporan from './Laporan.jsx';

const TAB = [
  { id: 'data', nama: 'Data pegawai' },
  { id: 'laporan', nama: 'Daftar PNS & PPPK' }, // label tab dirapikan
  { id: 'arsip', nama: 'Arsip tahunan' },
  { id: 'riwayat', nama: 'Riwayat perubahan' }
];

export default function AdminPage() {
  const { sesi } = useAuth();
  return sesi ? <Isi /> : <Login />;
}

function Isi() {
  const { keluar } = useAuth();
  const [tab, setTab] = useState('data');
  const [toast, setToast] = useState(null);
  const waktu = useRef(null);

  const notif = (teks, jenis = 'ok') => {
    setToast({ teks, jenis });
    clearTimeout(waktu.current);
    waktu.current = setTimeout(() => setToast(null), 5000);
  };
  useEffect(() => () => clearTimeout(waktu.current), []);

  return (
    <>
      <header className="top">
        <div className="wrap">
          <div className="brand">
            <Logo ukuran={42} />
            <div>
              <b>Kelola Data Pegawai</b>
              <small>Kemenag Kota Parepare</small>
            </div>
          </div>
          <div className="akun">
            <a className="btn kontur" href="#/">Lihat dashboard</a>
            <button className="btn kontur" onClick={keluar}>Keluar</button>
          </div>
        </div>
      </header>

      {MODE_CONTOH && (
        <div className="banner-contoh">
          Mode contoh: data di sini fiktif dan akan kembali semula bila halaman dimuat ulang.
        </div>
      )}

      <nav className="tabs" aria-label="Menu admin">
        <div className="wrap" role="tablist">
          {TAB.map(t => (
            <button
              key={t.id}
              role="tab"
              aria-selected={tab === t.id}
              onClick={() => setTab(t.id)}
            >
              {t.nama}
            </button>
          ))}
        </div>
      </nav>

      <main className="wrap admin-isi">
        {tab === 'data' && <KelolaData notif={notif} />}
        {tab === 'laporan' && <Laporan />}
        {tab === 'arsip' && <Arsip notif={notif} />}
        {tab === 'riwayat' && <Riwayat />}
      </main>

      {toast && (
        <div className={'toast ' + toast.jenis} role="status">
          {toast.teks}
        </div>
      )}
    </>
  );
}
