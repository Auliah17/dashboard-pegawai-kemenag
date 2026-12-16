import { useEffect, useRef } from 'react';

/** Jendela dialog. Tutup dengan tombol Batal, tombol X, atau tombol Esc. */
export default function Modal({ judul, onTutup, lebar = 720, children }) {
  const ref = useRef(null);
  useEffect(() => {
    const d = ref.current;
    if (d && !d.open) d.showModal();
    return () => { if (d && d.open) d.close(); };
  }, []);
  return (
    <dialog ref={ref} className="modal" style={{ width: `min(${lebar}px, 94vw)` }} onClose={onTutup} aria-label={judul}>
      <div className="modal-kepala">
        <h2>{judul}</h2>
        <button type="button" className="tutup" onClick={onTutup} aria-label="Tutup">&times;</button>
      </div>
      {children}
    </dialog>
  );
}
