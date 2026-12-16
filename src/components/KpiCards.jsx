import { useCountUp } from '../hooks/useCountUp.js';

const svg = (...d) => (
  <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
    {d}
  </svg>
);
const IKON = {
  total: svg(<path key="a" d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />, <circle key="b" cx="9" cy="7" r="4" />, <path key="c" d="M22 21v-2a4 4 0 0 0-3-3.87" />, <path key="d" d="M16 3.13a4 4 0 0 1 0 7.75" />),
  usia: svg(<path key="a" d="M20 21v-2a4 4 0 0 0-4-4H8a4 4 0 0 0-4 4v2" />, <circle key="b" cx="12" cy="7" r="4" />),
  pensiun: svg(<rect key="a" x="3" y="4" width="18" height="18" rx="2" />, <path key="b" d="M16 2v4M8 2v4M3 10h18" />),
  masa: svg(<rect key="a" x="2" y="7" width="20" height="14" rx="2" />, <path key="b" d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16" />)
};

function Angka({ nilai, desimal = 0 }) {
  const v = useCountUp(nilai, 700);
  if (nilai == null || Number.isNaN(nilai)) return <>-</>;
  return <>{desimal ? Number(v).toFixed(desimal).replace('.', ',') : String(Math.round(v))}</>;
}

function Kartu({ ikon, aksen, judul, nilai, desimal, sub, info }) {
  return (
    <div className="d-kpi-kartu d-muncul" role="listitem" title={info}>
      <div className={'d-ikon ' + aksen}>{IKON[ikon]}</div>
      <div>
        <small>{judul}</small>
        <b className="d-angka"><Angka nilai={nilai} desimal={desimal} /></b>
        <span>{sub}</span>
      </div>
    </div>
  );
}

export default function KpiCards({ s }) {
  return (
    <div className="d-kpi" role="list">
      <Kartu ikon="total" aksen="" judul="Total pegawai" nilai={s.total} sub={`PNS ${s.pns} · PPPK ${s.pppk || 0}`}
             info="Jumlah seluruh pegawai pada pilihan yang sedang ditampilkan." />
      <Kartu ikon="usia" aksen="biru" judul="Rata-rata usia" nilai={s.rataUsia} desimal={1} sub="tahun"
             info="Rata-rata usia seluruh pegawai saat ini." />
      <Kartu ikon="pensiun" aksen="oranye" judul={`Pensiun tahun ${s.tahun}`} nilai={s.pensiunTahun} sub={`${s.pensiun5} dalam 5 tahun`}
             info={`Pegawai yang masa pensiunnya (TMT pensiun) jatuh pada tahun ${s.tahun}. Angka di bawahnya adalah yang akan pensiun dalam 5 tahun ke depan.`} />
      <Kartu ikon="masa" aksen="emas" judul="Rata-rata masa kerja" nilai={s.rataMK} desimal={1} sub="tahun"
             info="Rata-rata masa kerja pegawai, sesuai data pada daftar urut kepangkatan." />
    </div>
  );
}
