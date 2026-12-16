/**
 * Tempel di Apps Script proyek LAMA (satu file dengan Code.gs), jalankan ekspor() sekali.
 * Hasilnya: tab baru "EXPORT_SUPABASE" berisi satu baris per pegawai.
 * Unduh tab itu sebagai CSV (File > Unduh > CSV), lalu impor ke tabel impor_pegawai di Supabase.
 */
function ekspor() {
  const ss = SpreadsheetApp.getActive();
  const s = bacaSemua_();
  const kol = ['unit','bagian','nama','nip','jk','tgl_lahir','status','gol','tmt_gol','jabatan','tmt_jabatan',
               'mk_tahun','mk_bulan','pend_nama','pend_tahun','jenjang','level','tmt_pensiun','ket'];
  const t = d => (d instanceof Date ? Utilities.formatDate(d, ZONA, 'yyyy-MM-dd') : '');
  const baris = s.recs.map(r => [
    r.unit, r.bagian, r.nama, r.nip, r.jk, t(r.lahir), r.status, r.gol, t(r.tmtGol), r.jabatan, t(r.tmtJab),
    r.mkThn === null ? '' : r.mkThn, r.mkBln === null ? '' : r.mkBln, r.pend, r.pendThn === null ? '' : r.pendThn,
    r.jenjang, r.level === 'Lainnya' ? '' : r.level, t(r.tmtPensiun), r.ket
  ]);
  let sh = ss.getSheetByName('EXPORT_SUPABASE');
  if (sh) sh.clear(); else sh = ss.insertSheet('EXPORT_SUPABASE');
  sh.getRange(1, 1, 1, kol.length).setValues([kol]).setFontWeight('bold');
  sh.getRange(2, 1, baris.length, 4).setNumberFormat('@');            // NIP tetap teks
  sh.getRange(2, 1, baris.length, kol.length).setValues(baris);
  Logger.log('Diekspor: ' + baris.length + ' pegawai. Periksa baris tanpa jk/tgl_lahir sebelum impor.');
}
