import { useState } from 'react';
import Header from '../components/Header.jsx';
import Logo from '../components/Logo.jsx';
import UnitPills from '../components/UnitPills.jsx';
import KpiCards from '../components/KpiCards.jsx';
import SebaranBar from '../components/SebaranBar.jsx';
import SebaranJabatan from '../components/SebaranJabatan.jsx';
import { ChartJK, ChartStatus, ChartUsia, ChartGolongan, ChartPendidikan, ChartPensiun } from '../components/Charts.jsx';
import { useStats } from '../hooks/useStats.js';
import { UNIT_PUBLIK } from '../lib/config.js';
import { bagianLengkap, buatRingkasan } from '../lib/statistik.js';
import { MODE_CONTOH } from '../lib/api.js';
import '../dashboard.css';

function Rangka() {
  return (
    <div className="d-kpi">
      {[0, 1, 2, 3].map(i => (
        <div key={i} className="d-kpi-kartu">
          <div className="d-skel" style={{ width: 44, height: 44, borderRadius: 10 }} />
          <div style={{ flex: 1 }}>
            <div className="d-skel" style={{ height: 14, width: '50%', marginBottom: 10 }} />
            <div className="d-skel" style={{ height: 24, width: '30%' }} />
          </div>
        </div>
      ))}
    </div>
  );
}

export default function Dashboard() {
  const [unit, setUnit] = useState('Semua');
  const [bagian, setBagian] = useState('Semua');
  const { stats: s, memuat, galat } = useStats(unit, bagian);

  const [jab, setJab] = useState({ kategori: null, tab: 'unit', unit: null, bidang: null });
  const resetJab = () => setJab({ kategori: null, tab: 'unit', unit: null, bidang: null });

  const isFocused = !!jab.kategori;

  const u = UNIT_PUBLIK.find(x => x.kunci === unit);
  const daftarBagian = bagianLengkap(u);
  const namaUnit = unit === 'Semua' ? 'Semua unit' : u.nama;
  const terfilter = unit !== 'Semua' || bagian !== 'Semua';

  const pilihUnit = k => { setUnit(k); setBagian('Semua'); resetJab(); };
  const reset = () => pilihUnit('Semua');
  const keIsi = () => { const el = document.getElementById('isi'); if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' }); };
  const kalimat = buatRingkasan(s);
  const formatAngka = n => new Intl.NumberFormat('id-ID').format(n);

  return (
    <div className="public-dash">
      <Header />
      {MODE_CONTOH && (
        <div className="banner-contoh">
          <b>Ini DATA CONTOH (fiktif), bukan data pegawai yang sebenarnya.</b> Alamat Google Sheet belum terbaca. Periksa file .env, lalu jalankan ulang <code>npm run dev</code>.
        </div>
      )}

      {!isFocused && (
        <section className="d-hero">
          <div className="wrap d-hero-isi">
            <div className="d-hero-judul">
              <Logo ukuran={68} />
              <div>
                <p className="instansi">Kantor Kementerian Agama Kota Parepare</p>
                <h1>Dashboard Kepegawaian</h1>
              </div>
            </div>
            <span className="d-chip" aria-live="polite">
              <i className="d-titik" />{memuat ? 'Memuat data...' : s ? `Pembaruan: ${s.tanggalData}` : ''}
            </span>
          </div>
        </section>
      )}

      {!isFocused && (
        <div className="d-kpi-wrap">{s ? <KpiCards s={s} /> : <Rangka />}</div>
      )}

      <div className={`d-filter ${isFocused ? 'mode-fokus' : ''}`} id="filter-bar" role="region" aria-label="Filter data">
        <div className="wrap">
          {isFocused ? (
             <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', width: '100%', flexWrap: 'wrap', gap: '8px' }}>
               <button className="btn sek" onClick={resetJab} style={{ padding: '8px 16px', borderRadius: '8px', display: 'flex', alignItems: 'center', gap: '8px', fontWeight: 600 }}>
                 &larr; Kembali ke Dashboard
               </button>
               <span style={{ fontWeight: 600, color: '#64748b', fontSize: '0.9rem' }}>
                 Mode Rincian: <b>{jab.kategori}</b>
               </span>
             </div>
          ) : (
            <>
              <div className="d-filter-baris">
                <UnitPills terang unit={unit} onPilih={pilihUnit} />
                <div className="d-alat">
                  {daftarBagian.length > 0 && (
                    <select aria-label="Bagian" className="d-pilih" value={bagian} onChange={e => { setBagian(e.target.value); resetJab(); }}>
                      <option value="Semua">Semua bagian</option>
                      {daftarBagian.map(b => <option key={b} value={b}>{b}</option>)}
                    </select>
                  )}
                  <button className="btn sek kecil d-cetak" onClick={() => window.print()} title="Cetak Ringkasan Halaman Ini">Cetak PDF</button>
                </div>
              </div>
              <p className="d-filter-info">
                Menampilkan <b>{namaUnit}{bagian === 'Semua' ? '' : ' / ' + bagian}</b>
                {s ? <> · <b>{s.total}</b> pegawai</> : null}
                {terfilter && <button className="link" onClick={reset}>Reset Filter</button>}
              </p>
            </>
          )}
        </div>
      </div>

      <main className="d-isi" id="isi">
        {galat && <div className="pesan" role="alert">{galat}</div>}
        
        {memuat && !isFocused && (
          <div className="d-grid">
            {[0, 1, 2, 3].map(i => <div key={i} className="d-kartu"><div className="d-skel" style={{ height: 24, width: '40%', marginBottom: 14 }} /><div className="d-skel" style={{ height: 230 }} /></div>)}
          </div>
        )}
        
        {s && s.total === 0 && <div className="d-kartu d-muncul">Belum ada data untuk pilihan ini.</div>}
        
        {s && s.total > 0 && (
          <>
            {!isFocused && (
              <>
                {kalimat.length > 0 && (
                  <section className="d-ringkas d-muncul" aria-label="Insight Kepegawaian">
                    <h2>Insight Kepegawaian</h2>
                    <div className="d-insight-grid">
                      {kalimat.map((k, i) => (
                        <div key={i} className="d-insight-card">
                          <div className="d-insight-check">✓</div>
                          <div className="d-insight-text" dangerouslySetInnerHTML={{ __html: k }} />
                        </div>
                      ))}
                    </div>
                  </section>
                )}

                {s.perBagian.length > 0 && (
                  <SebaranBar judul={s.judulSebaran} items={s.perBagian}
                              onKlik={unit === 'Semua' ? k => { pilihUnit(k); keIsi(); } : undefined} />
                )}
              </>
            )}

            {s.kategoriJabatan?.length > 0 && (
              <SebaranJabatan
                s={s}
                state={jab}
                setState={setJab}
                onReset={resetJab}
                formatAngka={formatAngka}
              />
            )}

            {!isFocused && (
              <>
                <div className="d-judul-blok" style={{ marginTop: '32px' }}>
                  <h2>Komposisi Demografi</h2>
                  <p>Arahkan kursor pada grafik untuk melihat detail jumlah dan persentasenya.</p>
                </div>
                <div className="d-grid">
                  <ChartJK items={s.jenisKelamin} />
                  <ChartStatus items={s.status} />
                  <ChartUsia items={s.rentangUsia} />
                  <ChartGolongan items={s.golongan} />
                  <ChartPendidikan items={s.pendidikan} />
                  <ChartPensiun items={s.proyeksiPensiun} />
                </div>
              </>
            )}
          </>
        )}

        {!isFocused && (
          <>
            <details className="d-bantuan">
              <summary>Penjelasan Istilah</summary>
              <dl>
                <div><dt>PNS / CPNS</dt><dd>Pegawai Negeri Sipil / Calon PNS (masih masa percobaan).</dd></div>
                <div><dt>PPPK</dt><dd>Pegawai Pemerintah dengan Perjanjian Kerja.</dd></div>
                <div><dt>Golongan</dt><dd>Pangkat pegawai. PNS memakai I sampai IV (a sampai e), PPPK memakai angka romawi V sampai XVII.</dd></div>
                <div><dt>Pensiun tahun ini</dt><dd>Pegawai yang tanggal pensiunnya (TMT pensiun) jatuh pada tahun berjalan. Umumnya pada usia 58 tahun.</dd></div>
              </dl>
            </details>

            <p className="d-kaki">Halaman publik hanya menampilkan angka ringkasan. Data per orang tidak ditampilkan.</p>
          </>
        )}
      </main>
    </div>
  );
}
