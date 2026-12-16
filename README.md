# Dashboard Statistik Pegawai - versi terbaru (React + Vite)

## Menjalankan
    npm install
    npm run dev

- Dashboard publik : http://localhost:5173/
- Halaman admin    : http://localhost:5173/#/admin   (MODE CONTOH: kata sandi "demo")

## 1. Pasang logo
Buka `src/lib/logo.js`, tempel teks logo (data:image/jpeg;base64,...) di antara tanda kutip.
Alternatif: simpan gambar sebagai `public/logo.jpg`. Tanpa logo, tampil lencana "KP".

## 2. Hubungkan ke Google Sheet
1. Di Apps Script (yang terikat ke Sheet), buat file baru "Api" lalu tempel isi `gas/Api.gs`.
2. Deploy > New deployment > jenis Web app > Execute as: Me, Who has access: Anyone > Deploy.
   (Setiap kali kode Apps Script diubah: Deploy > Manage deployments > pensil > New version > Deploy.)
3. Salin alamat Web app (berakhiran /exec).
4. Salin `.env.example` menjadi `.env`, isi:  VITE_GAS_URL=alamat-tadi
5. Hentikan server (Ctrl+C) dan jalankan lagi `npm run dev`.
Tanda berhasil: di halaman admin muncul label hijau "Terhubung ke Google Sheet" dan login memakai akun dari aturAdmin().

Folder `supabase/` hanya dipakai jika suatu saat pindah ke database Supabase.

## Pembaruan terbaru (kelompok KUA, madrasah swasta, Kanwil + admin)
- Apps Script: ganti isi Kode.gs dengan gas/Kode.gs dan isi file Api dengan gas/Api.gs, lalu Deploy > New version.
- Setelah itu jalankan cekPembagian di Apps Script untuk melihat jumlah per kelompok.
- Admin: pilih unit atau kelompok di tab Data pegawai. Baris bertanda "Hanya dilihat" berasal dari tab ALL SATKER.
