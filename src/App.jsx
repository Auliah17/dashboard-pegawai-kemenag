import { useEffect, useState } from 'react';
import Dashboard from './pages/Dashboard.jsx';
import AdminPage from './pages/admin/AdminPage.jsx';

// Alamat: "#/" = dashboard publik, "#/admin" = halaman admin
export default function App() {
  const [hash, setHash] = useState(window.location.hash);
  useEffect(() => {
    const f = () => { setHash(window.location.hash); window.scrollTo(0, 0); };
    window.addEventListener('hashchange', f);
    return () => window.removeEventListener('hashchange', f);
  }, []);
  return hash.startsWith('#/admin') ? <AdminPage /> : <Dashboard />;
}
