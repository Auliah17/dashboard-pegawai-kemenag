import { useEffect, useRef, useState } from 'react';


export function useCountUp(target, durasi = 700) {
  const [nilai, setNilai] = useState(0);
  const dari = useRef(0);
  useEffect(() => {
    if (target == null || Number.isNaN(target)) { setNilai(target); return undefined; }
    const kurang = typeof window !== 'undefined' && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (kurang) { setNilai(target); dari.current = target; return undefined; }
    const awal = dari.current, mulai = performance.now();
    let id;
    const langkah = t => {
      const p = Math.min(1, (t - mulai) / durasi);
      setNilai(awal + (target - awal) * (1 - Math.pow(1 - p, 3)));
      if (p < 1) id = requestAnimationFrame(langkah); else dari.current = target;
    };
    id = requestAnimationFrame(langkah);
    return () => cancelAnimationFrame(id);
  }, [target, durasi]);
  return nilai;
}
