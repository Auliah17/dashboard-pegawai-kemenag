/**
 * Tempel sebagai FILE BARU (mis. "Api.gs") di proyek Apps Script lama, di samping Code.gs.
 * Code.gs tidak perlu diubah. File ini hanya membuka fungsi-fungsi yang sudah ada sebagai API untuk React.
 *
 * Setelah ditempel: Deploy > Manage deployments > ikon pensil > Version: New version > Deploy.
 * Pengaturan: Execute as = Me, Who has access = Anyone.
 * Salin alamat Web app (berakhiran /exec) ke VITE_GAS_URL di file .env proyek React.
 */
function doPost(e) {
  let keluaran;
  try {
    const p = JSON.parse(e.postData.contents);
    const FN = {
      login: login, keluar: keluar,
      adminList: adminList, adminSave: adminSave, adminDelete: adminDelete,
      adminArsipkan: adminArsipkan, adminLog: adminLog,
      daftarArsip: daftarArsip_, dataPublik: dataPublik_, getStats: getStats
    };
    if (!FN[p.fn]) throw new Error('Perintah tidak dikenal.');
    keluaran = { ok: true, data: FN[p.fn].apply(null, p.args || []) };
  } catch (err) {
    keluaran = { ok: false, error: String(err && err.message ? err.message : err) };
  }
  return ContentService.createTextOutput(JSON.stringify(keluaran)).setMimeType(ContentService.MimeType.JSON);
}

/** Data untuk dashboard publik: TANPA nama, NIP, dan tanggal lahir (usia dikirim sebagai angka).
 *  Pegawai yang hanya ada di tab ALL SATKER sudah dikelompokkan dari jabatannya oleh bacaSemua_(). */
function dataPublik_() {
  const s = bacaSemua_();
  const sekarang = new Date();
  const t = d => (d instanceof Date ? Utilities.formatDate(d, ZONA, 'yyyy-MM-dd') : null);
  return {
    peringatan: s.peringatan,
    pegawai: s.recs.map(r => ({
      unit: r.unit, bagian: r.bagian, jk: r.jk, status: r.status, gol: r.gol, level: r.level,
      usia: r.lahir ? Math.floor((sekarang - r.lahir) / 31557600000) : null,
      mkThn: r.mkThn, mkBln: r.mkBln, tmtPensiun: t(r.tmtPensiun)
    }))
  };
}
