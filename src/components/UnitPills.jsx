import { UNIT_PUBLIK } from '../lib/config.js';

// terang = tampilan untuk latar putih (bilah filter); tanpa itu, untuk latar hijau
export default function UnitPills({ unit, onPilih, terang }) {
  const daftar = [{ kunci: 'Semua', nama: 'Semua unit' }, ...UNIT_PUBLIK];
  return (
    <div className={'pil' + (terang ? ' terang' : '')} role="group" aria-label="Pilih unit kerja">
      {daftar.map(x => (
        <button key={x.kunci} aria-pressed={x.kunci === unit} onClick={() => onPilih(x.kunci)}>{x.nama}</button>
      ))}
    </div>
  );
}
