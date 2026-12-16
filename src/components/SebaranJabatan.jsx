import { useMemo } from 'react';

const Ikon = ({ tipe, size = 22 }) => {
  const p = { width: size, height: size, viewBox: "0 0 24 24", fill: "none", stroke: "currentColor", strokeWidth: 2, strokeLinecap: "round", strokeLinejoin: "round" };
  switch (tipe) {
    case 'graduation': return <svg {...p}><path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/></svg>;
    case 'book': return <svg {...p}><path d="M2 3h6a4 4 0 0 1 4 4v14a3 3 0 0 0-3-3H2z"/><path d="M22 3h-6a4 4 0 0 0-4 4v14a3 3 0 0 1 3-3h7z"/></svg>;
    case 'signature': return <svg {...p}><path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><polyline points="16 11 18 13 22 9"/></svg>;
    case 'search': return <svg {...p}><circle cx="11" cy="11" r="8"/><line x1="21" y1="21" x2="16.65" y2="16.65"/></svg>;
    case 'briefcase': return <svg {...p}><rect x="2" y="7" width="20" height="14" rx="2" ry="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/></svg>;
    case 'layers': return <svg {...p}><polygon points="12 2 2 7 12 12 22 7 12 2"/><polyline points="2 17 12 22 22 17"/><polyline points="2 12 12 17 22 12"/></svg>;
    case 'monitor': return <svg {...p}><rect x="2" y="3" width="20" height="14" rx="2" ry="2"/><line x1="8" y1="21" x2="16" y2="21"/><line x1="12" y1="17" x2="12" y2="21"/></svg>;
    case 'message': return <svg {...p}><path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/></svg>;
    case 'target': return <svg {...p}><circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/></svg>;
    case 'folder': return <svg {...p}><path d="M22 19a2 2 0 0 1-2 2H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h5l2 3h9a2 2 0 0 1 2 2z"/></svg>;
    case 'chart': return <svg {...p}><line x1="18" y1="20" x2="18" y2="10"/><line x1="12" y1="20" x2="12" y2="4"/><line x1="6" y1="20" x2="6" y2="14"/></svg>;
    case 'settings': return <svg {...p}><circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z"/></svg>;
    case 'pie': return <svg {...p}><path d="M21.21 15.89A10 10 0 1 1 8 2.83"/><path d="M22 12A10 10 0 0 0 12 2v10z"/></svg>;
    case 'dollar': return <svg {...p}><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/></svg>;
    case 'flask': return <svg {...p}><path d="M10 2v7.31"/><path d="M14 9.3V1.99"/><path d="M8.5 2h7"/><path d="M14 9.3a6.5 6.5 0 1 1-4 0"/><path d="M5.58 16.5h12.85"/></svg>;
    case 'shield': return <svg {...p}><path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/></svg>;
    case 'code': return <svg {...p}><polyline points="16 18 22 12 16 6"/><polyline points="8 6 2 12 8 18"/></svg>;
    default: return <svg {...p}><circle cx="12" cy="12" r="10"/><path d="M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3"/><line x1="12" y1="17" x2="12.01" y2="17"/></svg>;
  }
};

const META = {
  'Guru':                        { bg: '#ecfdf5', color: '#059669', icon: 'graduation' },
  'Penyuluh Agama':              { bg: '#fffbeb', color: '#d97706', icon: 'book' },
  'Penghulu':                    { bg: '#f5f3ff', color: '#7c3aed', icon: 'signature' },
  'Pengawas Sekolah':            { bg: '#eff6ff', color: '#2563eb', icon: 'search' },
  'Struktural':                  { bg: '#fef2f2', color: '#dc2626', icon: 'briefcase' },
  'Pelaksana':                   { bg: '#f8fafc', color: '#475569', icon: 'layers' },
  'Pranata Komputer':            { bg: '#f0f9ff', color: '#0284c7', icon: 'monitor' },
  'Pranata Humas':               { bg: '#fdf2f8', color: '#db2777', icon: 'message' },
  'Pranata Keuangan':            { bg: '#fefce8', color: '#ca8a04', icon: 'dollar' },
  'Pranata Laboratorium':        { bg: '#f0fdfa', color: '#0d9488', icon: 'flask' },
  'Pustakawan':                  { bg: '#f5f3ff', color: '#8b5cf6', icon: 'book' },
  'Perencana':                   { bg: '#fff7ed', color: '#ea580c', icon: 'target' },
  'Arsiparis':                   { bg: '#fdf4ff', color: '#c026d3', icon: 'folder' },
  'Analis':                      { bg: '#f1f5f9', color: '#334155', icon: 'chart' },
  'Penelaah Teknis':             { bg: '#f1f5f9', color: '#475569', icon: 'settings' },
  'Pembimbing Teknis':           { bg: '#f1f5f9', color: '#475569', icon: 'settings' },
  'Penyelenggara Zakat & Wakaf': { bg: '#ecfdf5', color: '#059669', icon: 'pie' },
  'Pengawas Halal':              { bg: '#ecfdf5', color: '#059669', icon: 'shield' },
  'Pengembang Teknologi':        { bg: '#f0f9ff', color: '#0284c7', icon: 'code' },
  'Statistisi':                  { bg: '#f8fafc', color: '#94a3b8', icon: 'pie' },
  'Belum diisi':                 { bg: '#f8fafc', color: '#94a3b8', icon: 'help' }
};

// Palet warna cadangan untuk jabatan yang baru (belum ada di META)
const PALET = [
  { bg: '#f3e8ff', color: '#9333ea', icon: 'layers' },
  { bg: '#ffedd5', color: '#ea580c', icon: 'briefcase' },
  { bg: '#ccfbf1', color: '#0d9488', icon: 'chart' },
  { bg: '#fce7f3', color: '#db2777', icon: 'settings' },
  { bg: '#e0e7ff', color: '#4f46e5', icon: 'folder' }
];

const getMeta = (kat) => {
  if (META[kat]) return META[kat];
  // Jika jabatan baru tidak ada di META, pilih warna dari PALET secara acak namun konsisten berdasarkan panjang string
  const index = kat.length % PALET.length;
  return PALET[index];
};

function KartuKategori({ nama, n, total, onClick, formatAngka }) {
  const m = getMeta(nama);
  const kosong = n === 0;
  const pct = total ? (n / total) * 100 : 0;
  const pctTxt = total ? Math.round(pct) : 0;
  
  return (
    <button className={`prof-card${kosong ? ' kosong' : ''}`} onClick={() => !kosong && onClick(nama)} disabled={kosong}>
      <div className="prof-card-head">
        <div className="prof-card-icon" style={{ background: m.bg, color: m.color }}>
          <Ikon tipe={m.icon} />
        </div>
        <div className="prof-card-pct">{kosong ? '—' : `${pctTxt}%`}</div>
      </div>
      <div className="prof-card-body">
        <span className="prof-card-title">{nama}</span>
        {kosong ? <span className="prof-card-empty">Belum ada data</span> : <span className="prof-card-number">{formatAngka(n)}</span>}
      </div>
      <div className="prof-card-bar">
        <div className="prof-card-bar-fill" style={{ width: `${pct}%`, background: m.color }} />
      </div>
    </button>
  );
}

function DaftarBar({ items, total, warna, onKlik, formatAngka, max = 15 }) {
  if (!items.length) return <p className="prof-empty">Belum ada data.</p>;
  const tampil = items.slice(0, max);
  const sisa = items.slice(max);

  const baris = (x, i) => {
    const pct = total ? (x.n / total) * 100 : 0;
    const bisa = !!onKlik;
    return (
      <li key={i}>
        <button className="prof-list-item" disabled={!bisa} onClick={bisa ? () => onKlik(x.label) : undefined}>
          <div className="prof-list-row">
            <span className="prof-list-label">{x.label}</span>
            <span className="prof-list-value">{formatAngka(x.n)}</span>
          </div>
          <div className="prof-list-bar-bg">
            <div className="prof-list-bar-fill" style={{ width: `${pct}%`, background: warna }} />
          </div>
        </button>
      </li>
    );
  };

  return (
    <div className="prof-list-wrap">
      <ul className="prof-list">{tampil.map(baris)}</ul>
      {sisa.length > 0 && (
        <details className="prof-details">
          <summary>Lihat {sisa.length} unit/bidang lainnya</summary>
          <ul className="prof-list" style={{ marginTop: '12px' }}>{sisa.map((x, i) => baris(x, tampil.length + i))}</ul>
        </details>
      )}
    </div>
  );
}

function TabelData({ data, formatAngka, kategori }) {
  if (!data.length) return <p className="prof-empty">Belum ada data.</p>;

  const grup = {};
  data.forEach(d => {
    grup[d.unit] = grup[d.unit] || [];
    grup[d.unit].push(d);
  });
  
  const entri = Object.entries(grup).sort((a, b) => {
    const sa = a[1].reduce((s, x) => s + x.n, 0);
    const sb = b[1].reduce((s, x) => s + x.n, 0);
    return sb - sa;
  });

  const labelKolom = 
    kategori === 'Guru' ? 'Mata Pelajaran / Bidang' : 
    kategori === 'Struktural' ? 'Nama Jabatan Struktural' : 
    (kategori === 'Penyuluh Agama' || kategori === 'Penghulu') ? 'Keterangan' : 
    'Nama Jabatan';

  return (
    <div className="prof-table-wrap">
      {entri.map(([unit, rows]) => {
        const subtotal = rows.reduce((a, b) => a + b.n, 0);
        const sortedRows = [...rows].sort((a, b) => b.n - a.n || (a.bidang || '').localeCompare(b.bidang || ''));
        
        return (
          <div key={unit} className="prof-table-card">
            <div className="prof-table-header">
              <h4>{unit}</h4>
              <span className="prof-badge-total">{formatAngka(subtotal)} Pegawai</span>
            </div>
            <table className="prof-table">
              <thead>
                <tr>
                  <th style={{ width: '50%' }}>{labelKolom}</th>
                  <th style={{ width: '30%' }}>Jenjang</th>
                  <th style={{ width: '20%', textAlign: 'right' }}>Jumlah</th>
                </tr>
              </thead>
              <tbody>
                {sortedRows.map((r, i) => (
                  <tr key={i}>
                    <td className="prof-td-label">{r.bidang || '—'}</td>
                    <td><span className="prof-badge-jenjang">{r.jenjang || '—'}</span></td>
                    <td style={{ textAlign: 'right', fontWeight: 700, color: '#0f172a' }}>{formatAngka(r.n)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      })}
    </div>
  );
}

export default function SebaranJabatan({ s, state, setState, onReset, formatAngka }) {
  const { kategori, tab, unit, bidang } = state;
  const set = patch => setState({ ...state, ...patch });

  const kartu = useMemo(() => {
    const m = {};
    (s.kategoriJabatan || []).forEach(k => { m[k.label] = k.n; });
    return Object.entries(m).sort((a, b) => b[1] - a[1]);
  }, [s.kategoriJabatan]);

  const totalSemua = kartu.reduce((a, b) => a + b[1], 0);

  if (kategori && (unit || bidang)) {
    const rows = (s.detailJabatan || []).filter(
      d => d.kategori === kategori && (!unit || d.unit === unit) && (!bidang || d.bidang === bidang)
    );
    const totalRows = rows.reduce((a, b) => a + b.n, 0);
    
    return (
      <section className="prof-jabatan d-muncul">
        <header className="prof-header" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: '12px' }}>
          <button className="prof-btn-back" onClick={() => set({ unit: null, bidang: null })}>
            &larr; Kembali ke {kategori}
          </button>
          <div>
            <h3 style={{ margin: 0 }}>{[unit, bidang].filter(Boolean).join(' — ')}</h3>
            <p style={{ margin: '4px 0 0 0' }}>{kategori} · Total {formatAngka(totalRows)} Pegawai</p>
          </div>
        </header>
        <TabelData data={rows} formatAngka={formatAngka} kategori={kategori} />
      </section>
    );
  }

  if (kategori) {
    const perUnit   = s.jabatanPerUnit[kategori]    || [];
    const perBidang = s.jabatanPerBidang[kategori]  || [];
    const perJen    = s.jabatanPerJenjang[kategori] || [];
    const adaBidang = perBidang.length > 0;
    const totalKat  = perUnit.reduce((a, b) => a + b.n, 0);
    const warna     = getMeta(kategori).color;

    return (
      <section className="prof-jabatan d-muncul">
        <header className="prof-header" style={{ alignItems: 'flex-start', flexDirection: 'column', gap: '12px' }}>
          <button className="prof-btn-back" onClick={onReset}>
            &larr; Kembali ke Semua Kategori
          </button>
          <div>
            <h3 style={{ margin: 0, fontSize: '1.8rem' }}>{kategori}</h3>
            <p style={{ margin: '4px 0 0 0' }}>Total {formatAngka(totalKat)} pegawai tersebar di {perUnit.length} unit kerja</p>
          </div>
        </header>

        <div className="prof-tabs" style={{ marginTop: '16px' }}>
          <button className={tab === 'unit' ? 'aktif' : ''} onClick={() => set({ tab: 'unit' })}>Per Unit Kerja</button>
          {adaBidang && <button className={tab === 'bidang' ? 'aktif' : ''} onClick={() => set({ tab: 'bidang' })}>Per Bidang Studi</button>}
          <button className={tab === 'jenjang' ? 'aktif' : ''} onClick={() => set({ tab: 'jenjang' })}>Per Jenjang</button>
        </div>

        <div className="prof-tab-content">
          {tab === 'unit' && <DaftarBar items={perUnit} total={totalKat} warna={warna} onKlik={u => set({ unit: u })} formatAngka={formatAngka} />}
          {tab === 'bidang' && adaBidang && <DaftarBar items={perBidang} total={totalKat} warna={warna} onKlik={b => set({ bidang: b })} formatAngka={formatAngka} />}
          {tab === 'jenjang' && <DaftarBar items={perJen} total={totalKat} warna={warna} formatAngka={formatAngka} />}
        </div>
      </section>
    );
  }

  return (
    <section className="prof-jabatan d-muncul">
      <div className="prof-section-title">
        <h2>Sebaran Jabatan</h2>
        <p>Statistik distribusi pegawai berdasarkan klasifikasi jabatan fungsional, struktural, dan pelaksana.</p>
      </div>
      <div className="prof-total-banner">
        <div className="prof-total-text">
          <span>TOTAL PEGAWAI TERDATA</span>
          <strong>{formatAngka(totalSemua)}</strong>
        </div>
        <div className="prof-total-icon"><Ikon tipe="chart" size={48} /></div>
      </div>
      <div className="prof-grid">
        {kartu.map(([nama, n]) => (
          <KartuKategori key={nama} nama={nama} n={n} total={totalSemua} formatAngka={formatAngka}
                         onClick={k => set({ kategori: k, tab: 'unit', unit: null, bidang: null })} />
        ))}
      </div>
    </section>
  );
}