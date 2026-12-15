# Rekonstruksi website company profile dengan sistem CMP

Gunakan dokumen ini sebagai brief untuk developer atau coding agent. Proyek CMP adalah referensi sistem. Website perusahaan tujuan adalah sumber kebenaran untuk identitas, konten, dan aset yang tampil.

**Proyek referensi:** [CMP Company Profile](./README.md)  
**Website perusahaan tujuan:** [isi URL atau path repositori]  
**Folder kerja hasil rekonstruksi:** [isi path proyek baru]

## Tujuan

Rekonstruksi website perusahaan tujuan dengan sistem halaman publik, panel admin, API, database, pengelolaan media, dan kotak masuk yang digunakan proyek CMP. Pindahkan sistem ke proyek terpisah dan terapkan pada isi website perusahaan tujuan. Sesuaikan komponen dan model data jika perusahaan tujuan memiliki bagian, halaman, atau layanan yang berbeda.

Pertahankan nama perusahaan, logo dan favicon, warna dan tipografi merek, bahasa dan teks yang sudah disetujui, struktur navigasi, alamat URL yang digunakan, informasi kontak, tautan eksternal, foto, video, proyek, nama dan logo klien, mitra, sertifikasi, serta informasi legal. Pertahankan relasi antara proyek, foto, kategori, dan klien. Modernisasi tata letak dan interaksi sesuai kebutuhan sambil menjaga elemen dan makna tersebut. Catat informasi yang belum tersedia agar dapat dilengkapi dari sumber resmi perusahaan tujuan.

## Sistem yang diadopsi

- **Halaman publik:** React, Vite, React Router, Tailwind CSS, dan styling halaman aktif di `frontend/src/components/cmp/`. Gunakan komponen navigasi, bagian konten, portofolio, daftar klien, dan formulir kontak sesuai inventaris tujuan. Portofolio mendukung filter, paginasi, detail, dan galeri. Daftar klien mendukung urutan dan ukuran logo serta tampilan berwarna saat kartu diarahkan.
- **Admin:** `frontend/src/pages/Admin.jsx`, `frontend/src/components/admin/`, dan `frontend/src/hooks/useAdminSession.js` mencakup login, verifikasi sesi, pengelolaan akun, CRUD proyek, crop dan preview media, pengaturan konten dan foto, serta inbox dan riwayat pesan. Adaptasikan pengaturan per bagian agar setiap bagian yang dikelola benar-benar terhubung ke halaman publik.
- **API:** `backend/server.js`, `routes/`, `controllers/`, dan `middleware/auth.js`. Pertahankan kontrak API yang dipakai frontend, termasuk `/api/auth`, `/api/projects`, `/api/upload`, `/api/settings/appearance`, dan `/api/messages`. Operasi admin tetap memerlukan sesi yang valid.
- **Penyimpanan:** PostgreSQL untuk proyek, akun, dan media yang dikelola oleh backend. Pengaturan dan inbox memakai file JSON di `backend/data/`, sementara file unggahan disajikan lewat `/uploads` dengan dukungan akses media dari `/api/media`. Periksa implementasi backend saat menyiapkan peta migrasi dan cadangan.
- **Integrasi:** Proxy Vite untuk pengembangan, SMTP jika dibutuhkan untuk notifikasi pesan, serta hosting frontend dan backend dengan HTTPS dan fallback rute SPA. Gunakan konfigurasi dan tujuan pengiriman milik perusahaan tujuan.

## Langkah implementasi

1. **Inventaris situs tujuan.** Catat seluruh URL dan anchor, bagian publik, versi bahasa, teks, aset, metadata SEO, formulir, dan integrasi. Ambil tangkapan layar desktop dan mobile untuk referensi. Cadangkan situs, database, dan media sebelum migrasi. Jika sebuah URL berubah, petakan redirect ke halaman yang setara.
2. **Salin sistem ke folder terpisah.** Bawa kode sumber frontend dan backend, lockfile, contoh environment, skrip migrasi yang relevan, dan konfigurasi build. Buat database, penyimpanan, akun admin, kata sandi, dan `AUTH_SECRET` baru. Isi folder data dan unggahan hanya dari data tujuan yang memang akan dimigrasikan. Kecualikan `.git`, `.vercel`, `node_modules`, `dist`, environment aktual, dump dan pesan CMP, kredensial, serta data demo CMP.
3. **Masukkan konten perusahaan tujuan.** Tinjau `frontend/src/utils/websiteContent.js`, komponen publik, `frontend/public/cmp/`, `frontend/index.html`, konfigurasi deployment, serta default dan validasi di `backend/controllers/appearanceController.js`. Isi dengan teks, gambar, metadata, kontak, dan daftar klien milik perusahaan tujuan. Periksa juga nilai fallback agar konten CMP tidak muncul ketika API kosong atau koneksi terputus. Untuk logo, gunakan aset resmi dan cek bentuk serta detail logo pada tampilan normal, hover, dan preview admin.
4. **Siapkan data dan jalankan lokal.** Buat tabel proyek mengikuti skema di [README](./README.md), lalu jalankan `npm --prefix backend run migrate:admin` untuk akun awal. Impor proyek dan pengaturan tujuan serta cocokkan semua jalur media. Hindari `backend/seed.js` pada database yang berisi data tujuan karena skrip itu menghapus proyek sebelum mengisi data demo.
5. **Uji alur lengkap.** Jalankan build dan uji website serta panel admin memakai database uji tujuan. Aktifkan pembacaan proyek publik dari API dan formulir kontak dengan `VITE_CMP_API_ENABLED=true` setelah API dan datanya siap. Pastikan `VITE_API_URL` sesuai dengan origin API. Deploy ke staging untuk verifikasi sebelum mengarahkan domain produksi.

### Perintah lokal dari root proyek tujuan

```bash
npm --prefix backend ci
npm --prefix frontend ci
cp -n backend/.env.example backend/.env
```

Isi `backend/.env` dan buat `frontend/.env.local` sesuai konfigurasi tujuan. Proxy lokal memakai `/api` dan `/uploads` dan mengarah ke backend pada port 3001 secara bawaan. Setelah database dan akun siap, jalankan dua proses berikut di terminal terpisah.

```bash
npm run dev:backend
npm run dev:frontend
```

Jalankan `npm run build` untuk menghasilkan `frontend/dist/`. Perubahan pada variabel `VITE_*` produksi memerlukan build ulang.

## Kriteria selesai

- [ ] Semua halaman dan tautan penting cocok dengan inventaris situs tujuan. Konten, identitas, aset, metadata, dan fallback memakai data tujuan.
- [ ] Halaman publik berfungsi di desktop dan mobile. Logo klien jelas pada kartu normal dan hover. Filter, detail proyek, galeri, dan navigasi berjalan sesuai rancangan.
- [ ] Admin dapat masuk dan keluar, mengubah konten, mengelola proyek, mengunggah dan crop foto, mengatur logo klien, dan melihat perubahan tersimpan pada halaman publik.
- [ ] Formulir kontak mengirim pesan uji ke inbox tujuan. Perubahan status dan arsip bekerja. Uji SMTP hanya dengan alamat penerima uji sampai konfigurasi produksi siap.
- [ ] URL langsung seperti `/admin` dan `/login` bekerja setelah refresh. Foto bawaan dan unggahan dapat dibuka lewat konfigurasi hosting tujuan.
- [ ] Build berhasil. Database, folder data, dan media memiliki cadangan serta langkah pemulihan. Catat perubahan yang dibuat, hasil pengujian, dan konten tujuan yang masih menunggu konfirmasi.
