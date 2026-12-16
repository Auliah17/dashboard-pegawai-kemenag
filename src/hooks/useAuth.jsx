import { createContext, useContext, useState } from 'react';
import { api } from '../lib/api.js';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [sesi, setSesi] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem('sesi')); } catch { return null; }
  });

  const hapusSesi = () => { sessionStorage.removeItem('sesi'); setSesi(null); };

  const masuk = async (user, sandi) => {
    const r = await api.login(user, sandi);
    const s = { token: r.token, user: r.user, opsi: r.opsi };
    try { sessionStorage.setItem('sesi', JSON.stringify(s)); } catch { /* abaikan */ }
    setSesi(s);
  };
  const keluar = () => { if (sesi) api.keluar(sesi.token).catch(() => {}); hapusSesi(); };

  // Ubah galat jadi teks; jika sesi habis, otomatis keluar ke halaman masuk.
  const tangani = e => {
    const t = (e && e.message ? e.message : String(e)).replace(/^Error:\s*/, '');
    if (t.indexOf('Sesi berakhir') >= 0) hapusSesi();
    return t;
  };

  return <Ctx.Provider value={{ sesi, masuk, keluar, tangani }}>{children}</Ctx.Provider>;
}
