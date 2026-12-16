import { useState } from 'react';
import Modal from './Modal.jsx';

export default function ConfirmDialog({ judul, teks, tombolYa, bahaya, onYa, onBatal }) {
  const [sibuk, setSibuk] = useState(false);
  const ya = async () => { setSibuk(true); try { await onYa(); } finally { setSibuk(false); } };
  return (
    <Modal judul={judul} onTutup={onBatal} lebar={460}>
      <div className="modal-badan"><p style={{ margin: 0 }}>{teks}</p></div>
      <div className="modal-kaki">
        <button className="btn sek" onClick={onBatal} disabled={sibuk}>Batal</button>
        <button className={'btn' + (bahaya ? ' bahaya' : '')} onClick={ya} disabled={sibuk}>{sibuk ? 'Memproses...' : tombolYa}</button>
      </div>
    </Modal>
  );
}
