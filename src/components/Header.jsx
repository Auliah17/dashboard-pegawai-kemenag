import { useAuth } from '../hooks/useAuth.jsx';
import Logo from './Logo.jsx';

export default function Header() {
  const { sesi } = useAuth();
  return (
    <header className="top">
      <div className="wrap">
        <div className="brand">
          <Logo ukuran={42} />
          <div><b>Statistik Pegawai</b><small>Kemenag Kota Parepare</small></div>
        </div>
        <div className="akun">
          <a className="btn kontur" href="#/admin">{sesi ? 'Kelola data' : 'Masuk admin'}</a>
        </div>
      </div>
    </header>
  );
}
