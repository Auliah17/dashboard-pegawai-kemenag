import { useState } from 'react';
import Modal from '../../components/Modal.jsx';
import { useAuth } from '../../hooks/useAuth.jsx';
import { JENJANG, GRUP_TAMBAHAN } from '../../lib/config.js';

const PETUNJUK = {
  kua: 'tulisan "KUA", misalnya "Penyuluh Agama Ahli Pertama pada KUA Kec. Ujung".',
  swasta: 'nama madrasah atau sekolahnya (MTsS, MIS, MAS, MA, RA/BA, SD, SLTA), misalnya "Guru Ahli Pertama pada MIS Al Munawwarah".'
};

const SARAN_JABATAN = [
  'Guru Ahli Madya Bidang Studi ',
  'Guru Ahli Muda Bidang Studi ',
  'Guru Ahli Pertama Bidang Studi ',
  'Guru Ahli Pertama / Guru Kelas',
  'Penyuluh Agama Ahli Madya',
  'Penyuluh Agama Ahli Muda',
  'Penyuluh Agama Ahli Pertama',
  'Penghulu Ahli Madya',
  'Penghulu Ahli Muda',
  'Penghulu Ahli Pertama',
  'Kepala Sub Bagian Tata Usaha',
  'Kepala Seksi Pendidikan Madrasah',
  'Kepala Seksi Pendidikan Agama Islam',
  'Kepala Seksi Bimbingan Masyarakat Islam',
  'Kepala Seksi Penyelenggaraan Haji dan Umrah',
  'Penata Layanan Operasional',
  'Pengadministrasi Perkantoran',
  'Analis Kebijakan Ahli Pertama',
  'Pranata Komputer Ahli Pertama',
  'Perencana Ahli Pertama',
  'Arsiparis Ahli Pertama'
];

const KOSONG = {
  nama: '', nip: '', jk: '', lahir: '', status: 'PNS', gol: '', tmtGol: '', jabatan: '', tmtJab: '',
  mkThn: '', mkBln: '', pend: '', pendThn: '', jenjang: '', bagian: '', tmtPensiun: '', ket: ''
};

function Field({ id, label, wajib, bantuan, galat, penuh, children }) {
  return (
    <div className={'fld' + (penuh ? ' penuh' : '') + (galat ? ' ada-galat' : '')}>
      <label htmlFor={id}>{label}{wajib && <small> (wajib)</small>}</label>
      {children}
      {galat ? <p className="galat">{galat}</p> : bantuan ? <p className="bantuan">{bantuan}</p> : null}
    </div>
  );
}

function periksa(v, punyaBagian) {
  const e = {};
  if (!v.nama.trim()) e.nama = 'Nama wajib diisi.';
  if (!v.jk) e.jk = 'Pilih jenis kelamin.';
  if (!v.lahir) e.lahir = 'Tanggal lahir wajib diisi.';
  if (!v.status) e.status = 'Pilih status kepegawaian.';
  if (!v.jenjang) e.jenjang = 'Pilih jenjang pendidikan.';
  if (punyaBagian && !v.bagian) e.bagian = 'Pilih bagian.';
  ['mkThn', 'mkBln', 'pendThn'].forEach(k => { if (v[k] !== '' && !/^\d+$/.test(String(v[k]).trim())) e[k] = 'Isi dengan angka saja.'; });
  if (!e.mkBln && v.mkBln !== '' && Number(v.mkBln) > 11) e.mkBln = 'Bulan 0 sampai 11.';
  
  if (v.lahir && v.tmtPensiun && new Date(v.tmtPensiun) <= new Date(v.lahir)) {
    e.tmtPensiun = 'TMT Pensiun harus setelah tanggal lahir.';
  }

  return e;
}

export default function PegawaiForm({ rec, unitAwal, onSimpan, onTutup }) {
  const { sesi, tangani } = useAuth();
  const opsi = sesi.opsi;
  const ubah = !!(rec && rec.id);
  const [unit, setUnit] = useState(ubah ? rec.unit : unitAwal);
  const [v, setV] = useState(() => {
    const awal = { ...KOSONG };
    if (rec) Object.keys(KOSONG).forEach(k => { if (rec[k] !== undefined && rec[k] !== null) awal[k] = String(rec[k]); });
    return awal;
  });
  const [galat, setGalat] = useState({});
  const [umum, setUmum] = useState('');
  const [sibuk, setSibuk] = useState(false);

  // Filter grup agar 'kanwil' tidak muncul
  const grup = (opsi.grup || GRUP_TAMBAHAN).filter(x => x.kunci !== 'kanwil');
  const unitGrup = grup.some(x => x.kunci === unit);
  const dariAll = ubah ? String(rec.id).startsWith('all:') : unitGrup;
  const u = opsi.unit.find(x => x.kunci === unit) || { bagian: [] };
  const punyaBagian = u.bagian.length > 0 && !dariAll;
  const set = k => e => { const nilai = e.target.value; setV(p => ({ ...p, [k]: nilai })); setGalat(p => ({ ...p, [k]: undefined })); };
  const jenjangDaftar = v.jenjang && !JENJANG.includes(v.jenjang) ? [v.jenjang, ...JENJANG] : JENJANG;

  const simpan = async () => {
    const e = periksa(v, punyaBagian);
    setGalat(e); setUmum('');
    if (Object.keys(e).length) {
      setTimeout(() => document.querySelector('.ada-galat input, .ada-galat select')?.focus(), 0);
      return;
    }
    const r = { unit, id: ubah ? rec.id : '', namaAsal: ubah ? rec.nama : '' };
    Object.keys(KOSONG).forEach(k => { r[k] = String(v[k]).trim(); });
    if (!punyaBagian) r.bagian = '';
    setSibuk(true);
    try { await onSimpan(r); }
    catch (err) { setUmum(tangani(err)); setSibuk(false); }
  };

  const F = (id, k, props = {}) => <input id={id} className="in" value={v[k]} onChange={set(k)} {...props} />;

  return (
    <Modal judul={ubah ? 'Ubah data pegawai' : 'Tambah pegawai'} onTutup={onTutup}>
      <div className="modal-badan">
        {dariAll && (
          <p className="catatan-baca">Pegawai ini tersimpan di tab <b>ALL SATKER</b>. Kelompok dan bagiannya dibaca otomatis dari teks jabatan, jadi mengubah jabatan bisa memindahkannya ke kelompok lain.</p>
        )}
        <section className="bagian-form">
          <h3>Data diri</h3>
          <div className="kisi">
            <Field id="f-unit" label="Unit kerja" bantuan={ubah ? (dariAll ? '' : 'Unit tidak bisa diubah. Untuk memindahkan pegawai, hapus lalu tambahkan di unit baru.') : ''}>
              <select id="f-unit" className="in" value={unit} disabled={ubah} onChange={e => { setUnit(e.target.value); setV(p => ({ ...p, bagian: '' })); }}>
                {opsi.unit.map(x => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
                {grup.map(x => <option key={x.kunci} value={x.kunci}>{x.nama}</option>)}
              </select>
            </Field>
            {punyaBagian && (
              <Field id="f-bagian" label="Bagian" wajib galat={galat.bagian}>
                <select id="f-bagian" className="in" value={v.bagian} onChange={set('bagian')}>
                  <option value="">Pilih bagian</option>
                  {u.bagian.map(b => <option key={b} value={b}>{b}</option>)}
                </select>
              </Field>
            )}
            <Field id="f-nama" label="Nama lengkap beserta gelar" wajib galat={galat.nama} penuh>{F('f-nama', 'nama')}</Field>
            
            <Field id="f-nip" label="NIP" penuh bantuan="Boleh diisi NIP lama dan NIP baru, dipisah garis miring.">
              <input 
                id="f-nip" 
                className="in" 
                value={v.nip} 
                onChange={e => {
                  const val = e.target.value.replace(/[^0-9\s\/]/g, ''); 
                  setV(p => ({ ...p, nip: val }));
                }} 
                placeholder="Contoh: 19800101 200501 1 001" 
              />
            </Field>

            <Field id="jk-L" label="Jenis kelamin" wajib galat={galat.jk}>
              <div className="radio-grup">
                <label><input type="radio" id="jk-L" name="jk" value="L" checked={v.jk === 'L'} onChange={set('jk')} /> Laki-laki</label>
                <label><input type="radio" id="jk-P" name="jk" value="P" checked={v.jk === 'P'} onChange={set('jk')} /> Perempuan</label>
              </div>
            </Field>
            <Field id="f-lahir" label="Tanggal lahir" wajib galat={galat.lahir}>{F('f-lahir', 'lahir', { type: 'date' })}</Field>
            <Field id="f-status" label="Status kepegawaian" wajib galat={galat.status}>
              <select id="f-status" className="in" value={v.status} onChange={set('status')}>
                {opsi.status.map(x => <option key={x}>{x}</option>)}
              </select>
            </Field>
          </div>
        </section>

        <section className="bagian-form">
          <h3>Pangkat dan jabatan</h3>
          <div className="kisi">
            <Field id="f-gol" label="Golongan / ruang" bantuan="Contoh: III/c. Untuk PPPK isi angka romawi saja, misalnya IX.">
              {F('f-gol', 'gol', { list: 'dl-gol', placeholder: 'III/c' })}
              <datalist id="dl-gol">{opsi.golongan.map(g => <option key={g} value={g} />)}</datalist>
            </Field>
            <Field id="f-tmtgol" label="TMT pangkat">{F('f-tmtgol', 'tmtGol', { type: 'date' })}</Field>
            
            <Field id="f-jabatan" label="Nama jabatan" penuh bantuan={unitGrup && !ubah ? 'Harus memuat ' + (PETUNJUK[unit] || '') : 'Contoh penulisan: Guru Ahli Muda Bidang Studi Matematika, atau Penata Layanan Operasional.'}>
              {F('f-jabatan', 'jabatan', { list: 'dl-jabatan', placeholder: 'Pilih saran atau ketik manual...' })}
              <datalist id="dl-jabatan">
                {SARAN_JABATAN.map(j => <option key={j} value={j} />)}
              </datalist>
            </Field>
            
            <Field id="f-tmtjab" label="TMT jabatan">{F('f-tmtjab', 'tmtJab', { type: 'date' })}</Field>
          </div>
        </section>

        <section className="bagian-form">
          <h3>Masa kerja</h3>
          <div className="kisi">
            <Field id="f-mkthn" label="Tahun" galat={galat.mkThn}>{F('f-mkthn', 'mkThn', { inputMode: 'numeric' })}</Field>
            <Field id="f-mkbln" label="Bulan" galat={galat.mkBln}>{F('f-mkbln', 'mkBln', { inputMode: 'numeric' })}</Field>
          </div>
        </section>

        <section className="bagian-form">
          <h3>Pendidikan terakhir</h3>
          <div className="kisi">
            <Field id="f-jenjang" label="Jenjang" wajib galat={galat.jenjang}>
              <select id="f-jenjang" className="in" value={v.jenjang} onChange={set('jenjang')}>
                <option value="">Pilih jenjang</option>
                {jenjangDaftar.map(j => <option key={j}>{j}</option>)}
              </select>
            </Field>
            <Field id="f-pendthn" label="Tahun lulus" galat={galat.pendThn}>{F('f-pendthn', 'pendThn', { inputMode: 'numeric' })}</Field>
            <Field id="f-pend" label="Nama sekolah / perguruan tinggi" penuh>{F('f-pend', 'pend', { placeholder: 'Contoh: IAIN Parepare' })}</Field>
          </div>
        </section>

        <section className="bagian-form">
          <h3>Pensiun dan catatan</h3>
          <div className="kisi">
            <Field id="f-tmtpensiun" label="TMT pensiun" penuh galat={galat.tmtPensiun} bantuan="Biarkan kosong agar dihitung otomatis (usia 58 tahun). Isi hanya untuk jabatan dengan batas usia lain.">
              {F('f-tmtpensiun', 'tmtPensiun', { type: 'date' })}
            </Field>
            <Field id="f-ket" label="Keterangan" penuh>{F('f-ket', 'ket')}</Field>
          </div>
        </section>
        {umum && <p className="galat kotak-galat" role="alert">{umum}</p>}
      </div>
      <div className="modal-kaki">
        <button className="btn sek" onClick={onTutup} disabled={sibuk}>Batal</button>
        <button className="btn" onClick={simpan} disabled={sibuk}>{sibuk ? 'Menyimpan...' : 'Simpan'}</button>
      </div>
    </Modal>
  );
}