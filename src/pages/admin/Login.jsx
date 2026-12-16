import { useState } from 'react';
import { useAuth } from '../../hooks/useAuth.jsx';
import { MODE_CONTOH } from '../../lib/api.js';
import Logo from '../../components/Logo.jsx';
import '../../Login.css';

export default function Login() {
  const { masuk, tangani } = useAuth();
  const [user, setUser] = useState('');
  const [sandi, setSandi] = useState('');
  const [lihat, setLihat] = useState(false);
  const [galat, setGalat] = useState('');
  const [sibuk, setSibuk] = useState(false);

  const kirim = async e => {
    e.preventDefault();
    setGalat(''); setSibuk(true);
    try { await masuk(user.trim(), sandi); }
    catch (err) { setGalat(tangani(err)); setSibuk(false); }
  };

  return (
    <div className="login-page">
      {/* SISI KIRI: Branding */}
      <div className="login-left">
        <div className="login-left-bg-shapes">
          <div className="shape shape-1"></div>
          <div className="shape shape-2"></div>
        </div>
        
        <div className="login-left-content">
          <div className="login-brand">
            <Logo ukuran={90} />
            <h1>Kelola Data Pegawai</h1>
            <p>Kantor Kementerian Agama Kota Parepare</p>
          </div>
          
          <div className="login-features">
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Tambah, ubah, dan hapus data pegawai</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Simpan arsip statistik tiap akhir tahun</span>
            </div>
            <div className="feature-item">
              <span className="feature-icon">✓</span>
              <span>Pantau riwayat perubahan data</span>
            </div>
          </div>
        </div>
      </div>

      {/* SISI KANAN: Form Login */}
      <div className="login-right">
        <div className="login-form-wrap">
          <div className="login-header">
            <h2>Selamat Datang Kembali</h2>
            <p>Silakan masuk menggunakan akun administrator Anda.</p>
          </div>

          {MODE_CONTOH && (
            <div className="login-alert" style={{ background: '#fffbeb', color: '#b45309', borderColor: '#fde68a' }}>
              Aplikasi belum terhubung ke Google Sheet. Untuk sementara, gunakan kata sandi <b>demo</b>.
            </div>
          )}

          {galat && <div className="login-alert">{galat}</div>}

          <form onSubmit={kirim} className="login-form">
            <div className="input-group">
              <label>Nama Pengguna</label>
              <div className="input-field">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M16 7a4 4 0 11-8 0 4 4 0 018 0zM12 14a7 7 0 00-7 7h14a7 7 0 00-7-7z" />
                </svg>
                <input 
                  type="text" 
                  placeholder="Masukkan username" 
                  value={user}
                  onChange={(e) => setUser(e.target.value)}
                  disabled={sibuk}
                  autoComplete="username"
                  autoFocus
                />
              </div>
            </div>

            <div className="input-group">
              <label>Kata Sandi</label>
              <div className="input-field">
                <svg fill="none" viewBox="0 0 24 24" stroke="currentColor">
                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2zm10-10V7a4 4 0 00-8 0v4h8z" />
                </svg>
                <input 
                  type={lihat ? "text" : "password"} 
                  placeholder="Masukkan kata sandi" 
                  value={sandi}
                  onChange={(e) => setSandi(e.target.value)}
                  disabled={sibuk}
                  autoComplete="current-password"
                />
                <button type="button" className="btn-toggle-pass" onClick={() => setLihat(!lihat)}>
                  {lihat ? 'Sembunyikan' : 'Tampilkan'}
                </button>
              </div>
            </div>

            <button type="submit" className="btn-login" disabled={sibuk || !user || !sandi}>
              {sibuk ? <span className="spinner"></span> : 'Masuk ke Dashboard'}
            </button>
          </form>

          <div className="login-footer">
            <a href="#/">Kembali ke dashboard publik</a>
          </div>
        </div>
      </div>
    </div>
  );
}