import React from 'react';
import { createRoot } from 'react-dom/client';
import App from './App.jsx';
import { AuthProvider } from './hooks/useAuth.jsx';
import './styles.css';
import './admin.css';

// Jika ada galat, tampilkan pesannya di layar (bukan layar putih kosong).
class Batas extends React.Component {
  state = { galat: null };
  static getDerivedStateFromError(e) { return { galat: e }; }
  render() {
    if (!this.state.galat) return this.props.children;
    const g = this.state.galat;
    return (
      <div style={{ padding: 24, fontFamily: 'system-ui', maxWidth: 760, margin: '40px auto' }}>
        <h2>Halaman gagal ditampilkan</h2>
        <p>Salin tulisan di bawah ini dan kirim ke pengembang agar bisa diperbaiki.</p>
        <pre style={{ whiteSpace: 'pre-wrap', background: '#fdeceb', padding: 14, borderRadius: 8 }}>{String((g && g.stack) || g)}</pre>
      </div>
    );
  }
}

createRoot(document.getElementById('root')).render(<Batas><AuthProvider><App /></AuthProvider></Batas>);
