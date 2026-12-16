import { useEffect, useState } from 'react';

export default function SebaranBar({ judul, items, onKlik }) {
  const total = items.reduce((a, b) => a + b.n, 0);
  const maks = Math.max(1, ...items.map(b => b.n));
  const [siap, setSiap] = useState(false);

  // batang tumbuh pelan setiap kali daftar berganti
  useEffect(() => {
    setSiap(false);
    const id = requestAnimationFrame(() => requestAnimationFrame(() => setSiap(true)));
    return () => cancelAnimationFrame(id);
  }, [items]);

  return (
    <section className="d-kartu d-lebar d-muncul">
      <div className="d-kartu-kepala">
        <h2>Sebaran pegawai per {judul}</h2>
        {onKlik && <span className="d-sub">Klik salah satu baris untuk membukanya</span>}
      </div>
      <div className="d-sebar">
        {items.map(b => {
          const klik = onKlik && b.kunci;
          const persen = total ? Math.round((b.n / total) * 1000) / 10 : 0;
          return (
            <div key={b.label} className={'d-baris' + (klik ? ' klik' : '')}
                 onClick={klik ? () => onKlik(b.kunci) : undefined}
                 role={klik ? 'button' : undefined} tabIndex={klik ? 0 : undefined}
                 onKeyDown={klik ? e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onKlik(b.kunci); } } : undefined}
                 title={`${b.label}: ${b.n} pegawai (${String(persen).replace('.', ',')}%)`}>
              <span className="d-label">{b.label}</span>
              <div className="d-jalur"><i style={{ width: siap ? Math.round((b.n / maks) * 100) + '%' : '0%' }} /></div>
              <span className="d-nilai"><b>{b.n}</b><small>{String(persen).replace('.', ',')}%</small></span>
            </div>
          );
        })}
      </div>
    </section>
  );
}
