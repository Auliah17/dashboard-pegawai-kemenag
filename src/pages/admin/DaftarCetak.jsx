import { createPortal } from 'react-dom';
import { tglKosong, mkTeks } from '../../lib/format.js';

/** Lembar cetak: tampil hanya saat mencetak (lihat .cetak-only di admin.css). Dipasang langsung di <body>. */
export default function DaftarCetak({ judul, sub, rows, punyaBagian }) {
  const hariIni = new Date().toLocaleDateString('id-ID');
  return createPortal(
    <div className="cetak-only">
      <div className="cetak-kop">
        <b>KEMENTERIAN AGAMA REPUBLIK INDONESIA</b><br />
        KANTOR KEMENTERIAN AGAMA KOTA PAREPARE
      </div>
      <h1>{judul}</h1>
      {sub && <p className="cetak-sub">{sub}</p>}
      <table className="cetak-tabel">
        <thead>
          <tr>
            <th>No</th><th>Nama / NIP</th><th>Gol.</th><th>Jabatan</th>
            {punyaBagian && <th>Bagian</th>}
            <th>Lahir</th><th>Pendidikan</th><th>Masa Kerja</th><th>TMT Pensiun</th><th>Status</th><th>Ket.</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => (
            <tr key={r.id}>
              <td className="c">{i + 1}</td>
              <td><b>{r.nama}</b><br />{r.nip}</td>
              <td className="c">{r.gol}{r.tmtGol ? <><br />{tglKosong(r.tmtGol)}</> : null}</td>
              <td>{r.jabatan}{r.tmtJab ? <><br />TMT {tglKosong(r.tmtJab)}</> : null}</td>
              {punyaBagian && <td>{r.bagian}</td>}
              <td className="c">{tglKosong(r.lahir)}</td>
              <td>{r.jenjang}{r.pend ? <><br />{r.pend}{r.pendThn ? ` (${r.pendThn})` : ''}</> : null}</td>
              <td className="c">{mkTeks(r)}</td>
              <td className="c">{tglKosong(r.tmtPensiun)}</td>
              <td className="c">{r.status}</td>
              <td>{r.ket}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="cetak-kaki">Dicetak pada {hariIni} · {rows.length} pegawai</p>
    </div>,
    document.body
  );
}
