import { useState } from 'react';
import { LOGO_URL } from '../lib/logo.js';

export default function Logo({ ukuran = 44 }) {
  const [ok, setOk] = useState(true);
  const src = LOGO_URL || `${import.meta.env.BASE_URL}logo.jpg`;
  const gaya = { width: ukuran, height: ukuran };

  if (!ok) {
    return (
      <div className="logo-kp" style={{ ...gaya, fontSize: ukuran * 0.38 }} aria-hidden="true">
        KP
      </div>
    );
  }

  return (
    <img 
      className="logo-img" 
      style={gaya} 
      src={src} 
      alt="Logo Kementerian Agama" 
      onError={() => setOk(false)} 
    />
  );
}