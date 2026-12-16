import { Chart as ChartJS, ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend } from 'chart.js';
import { Bar, Doughnut } from 'react-chartjs-2';

ChartJS.register(ArcElement, BarElement, CategoryScale, LinearScale, Tooltip, Legend);

const HIJAU = '#0f6b45', MUDA = '#1d8f62', EMAS = '#c8962e', BIRU = '#1f7a8c', MAWAR = '#c4577a', ABU = '#a9b8af';
const ORANYE = '#e07a1f', ORANYE_MUDA = '#f0bd8a';
const TINTA = '#16231c', REDUP = '#64736b', GARIS = '#edf1ee';
const FONT = '"Public Sans", system-ui, sans-serif';

const persen = (n, total) => (total ? Math.round((n / total) * 1000) / 10 : 0);
const formatPersen = p => String(p.toFixed(1)).replace('.', ',');

// Tooltip
const tooltip = {
  backgroundColor: TINTA, padding: 10, cornerRadius: 8, displayColors: false,
  callbacks: {
    title: items => items[0].label,
    label: c => {
      const t = c.dataset.data.reduce((a, b) => a + b, 0);
      return `${c.raw} pegawai (${formatPersen(persen(c.raw, t))}%)`;
    }
  }
};

// Tulisan di tengah donat
const pusatTeks = {
  id: 'pusatTeks',
  afterDraw(chart, _args, opsi) {
    if (!opsi || opsi.teks == null) return;
    const { ctx, chartArea: { left, right, top, bottom } } = chart;
    const x = (left + right) / 2, y = (top + bottom) / 2;
    ctx.save();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillStyle = TINTA; ctx.font = `700 26px ${FONT}`; ctx.fillText(String(opsi.teks), x, y - 8);
    ctx.fillStyle = REDUP; ctx.font = `500 12px ${FONT}`; ctx.fillText(opsi.sub || '', x, y + 14);
    ctx.restore();
  }
};

function Kartu({ judul, sub, kosong, children }) {
  return (
    <section className="d-kartu d-muncul">
      <div className="d-kartu-kepala">
        <h2>{judul}</h2>
        {sub && <span className="d-sub">{sub}</span>}
      </div>
      <div className="d-kotak" style={{ height: 'auto', minHeight: 260 }}>
        {kosong ? <p className="d-kosong">Belum ada data</p> : children}
      </div>
    </section>
  );
}

function Donat({ judul, items, warna }) {
  const total = items.reduce((a, b) => a + b.n, 0);
  const data = items.map((i, idx) => ({
    ...i,
    persen: total ? (i.n / total) * 100 : 0,
    warna: warna[idx % warna.length]
  }));

  return (
    <Kartu judul={judul} kosong={!items.length || !total}>
      <div style={{ position: 'relative', height: 220 }}>
        <Doughnut
          data={{
            labels: data.map(i => i.label),
            datasets: [{
              data: data.map(i => i.n),
              backgroundColor: data.map(i => i.warna),
              borderColor: '#fff',
              borderWidth: 2,
              hoverOffset: 6
            }]
          }}
          options={{
            responsive: true,
            maintainAspectRatio: false,
            cutout: '66%',
            animation: { duration: 600 },
            plugins: {
              legend: { display: false },
              tooltip,
              pusatTeks: { teks: total, sub: 'pegawai' }
            }
          }}
          plugins={[pusatTeks]}
        />
      </div>

      {/* Legenda kustom: selalu tampil persentase */}
      <ul className="donat-legenda">
        {data.map((i) => (
          <li key={i.label}>
            <span className="donat-warna" style={{ background: i.warna }} />
            <span className="donat-label">{i.label}</span>
            <span className="donat-nilai">
              {i.n} <small>({formatPersen(i.persen)}%)</small>
            </span>
          </li>
        ))}
      </ul>
    </Kartu>
  );
}

const opsiBar = horizontal => ({
  responsive: true, maintainAspectRatio: false, animation: { duration: 600 },
  indexAxis: horizontal ? 'y' : 'x',
  plugins: { legend: { display: false }, tooltip },
  scales: horizontal
    ? { x: { beginAtZero: true, ticks: { precision: 0, color: REDUP }, grid: { color: GARIS }, border: { display: false } },
        y: { grid: { display: false }, ticks: { color: TINTA } } }
    : { x: { grid: { display: false }, ticks: { color: REDUP } },
        y: { beginAtZero: true, ticks: { precision: 0, color: REDUP }, grid: { color: GARIS }, border: { display: false } } }
});

function Batang({ judul, sub, items, warna, horizontal }) {
  return (
    <Kartu judul={judul} sub={sub} kosong={!items.length}>
      <Bar
        data={{
          labels: items.map(i => i.label),
          datasets: [{
            data: items.map(i => i.n),
            backgroundColor: warna,
            borderWidth: 0,
            borderRadius: 6,
            maxBarThickness: 38
          }]
        }}
        options={opsiBar(horizontal)}
      />
    </Kartu>
  );
}

export function ChartJK({ items }) {
  const jk = items.map(i => ({ label: i.label === 'L' ? 'Laki-laki' : i.label === 'P' ? 'Perempuan' : i.label, n: i.n }));
  return <Donat judul="Jenis kelamin" items={jk} warna={[BIRU, MAWAR, ABU]} />;
}
export const ChartStatus = ({ items }) => <Donat judul="Status kepegawaian" items={items || []} warna={[HIJAU, EMAS, BIRU, ABU]} />;
export const ChartUsia = ({ items }) => <Batang judul="Kelompok usia" sub="tahun" items={items || []} warna={MUDA} />;
export const ChartGolongan = ({ items }) => <Batang judul="Golongan" items={items} warna={HIJAU} />;
export const ChartPendidikan = ({ items }) => <Batang judul="Pendidikan terakhir" items={items} warna={EMAS} horizontal />;
export const ChartPensiun = ({ items }) => (
  <Batang judul="Perkiraan pensiun per tahun" sub="6 tahun ke depan" items={items}
         warna={items.map((_, i) => (i === 0 ? ORANYE : ORANYE_MUDA))} />
);