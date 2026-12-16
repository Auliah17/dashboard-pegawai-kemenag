import { useEffect, useMemo, useState } from 'react';
import { getPegawai } from '../lib/data.js';
import { hitungStatistik } from '../lib/statistik.js';

export function useStats(unit, bagian) {
  const [pegawai, setPegawai] = useState(null);
  const [galat, setGalat] = useState('');

  useEffect(() => {
    getPegawai().then(setPegawai).catch(e => setGalat('Data belum bisa dimuat: ' + (e.message || e)));
  }, []);

  const stats = useMemo(() => (pegawai ? hitungStatistik(pegawai, unit, bagian) : null), [pegawai, unit, bagian]);
  return { stats, memuat: !pegawai && !galat, galat };
}
