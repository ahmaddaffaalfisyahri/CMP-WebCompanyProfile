# CMP Company Profile & Admin Panel

Website profil **PT Cipta Maju Persada** menampilkan layanan Mechanical, Electrical & Automation, portofolio proyek, serta informasi kontak. Admin Panel mengelola proyek, foto, pengaturan website, dan pesan masuk.

- [Pembaruan 30 November 2026](#pembaruan-30-november-2026)
- [Struktur proyek](#struktur-proyek)
- [Menjalankan proyek secara lokal](#menjalankan-proyek-secara-lokal)
- [Admin Panel dan penyimpanan data](#admin-panel-dan-penyimpanan-data)
- [Endpoint untuk pengecekan](#endpoint-untuk-pengecekan)
- [Deploy ke VPS](#deploy-ke-vps)
- [Troubleshooting](#troubleshooting)

## Pembaruan 30 November 2026

- **Halaman publik** memperbarui tampilan Hero dan About Us, menampilkan Vision & Mission dengan latar foto konveyor dan empat misi, serta menyajikan Turn-Key Solutions sebagai **Interactive Process**. Enam tahap layanan bisa dipilih lewat tab atau tombol panah. Bagian **Our Work** menyediakan filter kategori, paginasi, dan galeri proyek.
- **Admin Panel** memverifikasi sesi secara berkala dan menampilkan alasan saat pengguna perlu masuk kembali. Kotak Masuk kini punya tab **Riwayat** untuk melihat pesan yang diarsipkan.
- **Konfigurasi** memakai `/api` sebagai URL bawaan. Tetapkan `VITE_API_URL` saat backend berada di origin yang berbeda, dan isi variabel `DB_*` di `backend/.env` sesuai koneksi PostgreSQL yang digunakan.

## Struktur proyek

Frontend memakai React 19, React Router, Vite, Tailwind CSS, dan Lucide React. Backend memakai Node.js, Express, `pg` untuk koneksi PostgreSQL, dan Multer untuk unggahan.

```text
frontend/
├── public/cmp/                  # Foto bawaan, latar Hero, dan latar antarbagian
├── src/
│   ├── App.jsx                  # Route publik / dan admin /admin serta /login
│   ├── main.jsx
│   ├── components/cmp/          # Halaman publik aktif, styling, dan konten bawaan
│   ├── components/admin/        # Login, proyek, crop foto, pengaturan, dan inbox
│   ├── hooks/useAdminSession.js # Verifikasi, aktivitas, dan logout sesi admin
│   ├── pages/Admin.jsx
│   └── utils/                   # URL API dan pengaturan situs
├── .env.example
└── vite.config.js               # Proxy lokal /api dan /uploads

backend/
├── server.js                    # Entry point Express
├── config/db.js                 # Connection pool PostgreSQL
├── routes/                      # auth.js, projects.js, upload.js, settings.js, messages.js
├── controllers/                # Logika endpoint, termasuk appearanceController.js
├── middleware/auth.js
├── data/                       # File JSON pengaturan dan inbox
├── uploads/                    # Foto yang diunggah admin
├── .env.example
└── seed.js                     # Skrip pengisian data demo yang mereset tabel proyek
```

## Menjalankan proyek secara lokal

Siapkan Node.js yang kompatibel dengan Vite di proyek ini, yaitu **20.19+ pada seri 20 atau 22.12 ke atas**. Gunakan PostgreSQL yang aktif dan siapkan role yang dapat mengakses database CMP.

### 1. Instal dependensi dan atur environment

Dari folder utama proyek, jalankan:

```bash
npm --prefix backend ci
npm --prefix frontend ci
cp -n backend/.env.example backend/.env
cp -n frontend/.env.example frontend/.env.local
```

Isi `backend/.env` berdasarkan [template backend](backend/.env.example). Gunakan `PORT=3001` agar sesuai dengan proxy Vite. Isi `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` sesuai PostgreSQL yang dipakai. Isi `ADMIN_USER` dan `ADMIN_PASSWORD` untuk migrasi akun pertama. Buat nilai `AUTH_SECRET` dengan `openssl rand -hex 32`. Simpan konfigurasi awal di file `.env` yang diabaikan Git.

Contoh setelan lokal di `frontend/.env.local`. `VITE_API_URL` boleh dikosongkan untuk memakai `/api`.

```dotenv
VITE_API_URL=/api
VITE_CMP_API_ENABLED=false
```

Dengan nilai `/api`, Vite meneruskan request `/api` dan `/uploads` ke Express di `localhost:3001`. Jika memakai port Express lain, sesuaikan target di `frontend/vite.config.js`. Restart Vite setelah mengganti environment lokal.

### 2. Siapkan PostgreSQL

Jika database CMP sudah ada, gunakan database tersebut. Jika perlu database baru, buat `cmp` dengan role yang punya izin membuat database, misalnya melalui pgAdmin atau `createdb cmp`. Untuk membawa data proyek dari mesin lain, restore cadangan PostgreSQL dan salin file unggahan yang dirujuk proyek.

Jalankan `npm --prefix backend run migrate:admin` dari root repo untuk membuat tabel `admin_users` dan mengimpor akun pertama. PostgreSQL menyimpan username dan hash password scrypt. Menjalankan migrasi lagi akan mempertahankan akun di database. Setelah login dengan backend baru terverifikasi, hapus `ADMIN_USER` dan `ADMIN_PASSWORD` dari `backend/.env`. Backend memakai `AUTH_SECRET` untuk menandatangani sesi admin.

Jika database baru hanya perlu tabel kosong, buka Query Tool pada database `cmp` dan jalankan definisi tabel yang dipakai API. Gunakan role backend untuk membuat tabel, atau pastikan role tersebut mendapat izin pada tabel dan sequence `projects_id_seq` yang dibuat oleh `SERIAL`.

```sql
CREATE TABLE IF NOT EXISTS public.projects (
    id SERIAL PRIMARY KEY,
    category VARCHAR(100) NOT NULL,
    title VARCHAR(255) NOT NULL,
    description TEXT,
    tag VARCHAR(100),
    images JSONB DEFAULT '[]'::jsonb,
    client TEXT,
    scope JSONB,
    created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
    updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);
```

**Penting:** `backend/seed.js` menghapus isi tabel `projects` sebelum memasukkan 10 proyek demo. Gunakan skrip tersebut hanya pada database latihan yang memang boleh direset.

### 3. Jalankan backend dan frontend

Buka dua terminal di folder utama proyek:

```bash
# Terminal 1
npm run dev:backend

# Terminal 2
npm run dev:frontend
```

Website publik tersedia di `http://localhost:5173/` dan Admin Panel di `http://localhost:5173/admin` atau `http://localhost:5173/login`. API lokal berjalan di `http://localhost:3001/api`. Untuk membuat build produksi, jalankan `npm run build` dari folder utama. Hasilnya ada di `frontend/dist/`.

## Admin Panel dan penyimpanan data

- **Portfolio Projects** membaca dan menyimpan proyek di tabel PostgreSQL `projects`. Tambah atau edit proyek, lalu pilih foto untuk membuka editor dengan pratinjau kartu dan galeri. Klik ikon crop pada foto untuk menyesuaikan ulang. Kolom `images` menyimpan daftar jalur foto. File foto unggahan ada di `backend/uploads/` dan disajikan Express melalui `/uploads/`.
- **Pengaturan Web → Konten & kontak** mengatur judul dan deskripsi beranda, informasi About Us, serta alamat, telepon, email, dan **Link Google Maps**. Link HTTPS itu dipakai tombol **Open in Google Maps** di halaman publik.
- **Pengaturan Web → Foto halaman** memakai slot **Foto utama** untuk Hero, **Foto tim CMP** untuk About Us, dan **Foto latar Vision & Mission** untuk latar bagian tersebut. Foto latar bawaannya ada di `frontend/public/cmp/vision-conveyor.webp`. Slot kanan atas dan kanan bawah masih tersedia untuk konfigurasi galeri Hero lama. **Ganti foto** membuka editor foto baru. **Crop / Zoom** membuka foto yang sedang dipakai. Terapkan hasil crop, lalu klik **Simpan Pengaturan**.
- **Pesan Masuk** menampilkan pesan berstatus **Baru** atau **Sudah Dihubungi**. Penghitung di Admin Panel menunjukkan jumlah pesan **Baru** yang masih ada di Kotak Masuk. Klik **Hapus** dan konfirmasi untuk memindahkan pesan ke **Riwayat**. Pesan aktif dan arsip tersimpan di `backend/data/messages.json`.
- **Akun** mengubah kredensial admin di PostgreSQL. Menyimpan perubahan memerlukan password saat ini dan mengakhiri sesi admin lain.
- **Konten Website** menerbitkan teks dan foto per bagian halaman. Gunakan **Portofolio Proyek** untuk mengubah detail dan foto setiap proyek.
- **Pesan Masuk** menerima setiap kiriman dari formulir kontak. Untuk meneruskan pesan baru ke email kantor, isi `CMP_SMTP_HOST`, `CMP_SMTP_PORT`, `CMP_SMTP_USER`, `CMP_SMTP_PASS`, dan `CMP_MAIL_TO` di `backend/.env`, lalu restart backend. Untuk Titan, gunakan `smtp.titan.email` pada port `465` dengan TLS. `CMP_MAIL_FROM` memakai alamat akun SMTP jika dikosongkan. [Panduan SMTP Titan](https://support.titan.email/hc/en-us/articles/4405162224665-Configuring-Titan-on-Email-Scripts)
- Pengaturan tampilan disimpan di `backend/data/appearance.json`. Pengaturan lama ada di `backend/data/settings.json`. Simpan cadangan database, folder data, dan unggahan saat pindah server.

### Sesi admin

Admin Panel memeriksa token saat dibuka dan setiap 30 detik selama sesi berjalan. Admin perlu masuk kembali jika sesi yang sedang berjalan tidak aktif selama 1 jam, panel dibuka kembali setelah ditinggalkan selama 20 menit atau lebih, koneksi ke API terputus, atau token tidak lagi valid.

### Sumber portofolio publik dan formulir kontak

Secara default, website publik memakai proyek bawaan CMP dari `frontend/src/components/cmp/content.json`. Admin Panel tetap mengelola proyek melalui API. Set `VITE_CMP_API_ENABLED=true` setelah memverifikasi data proyek dan kontak pada API tersebut memang milik CMP. Pengaturan ini membuat portofolio publik membaca proyek dari PostgreSQL, mengaktifkan pembacaan kontak lama dari API, dan mengaktifkan pengiriman formulir kontak ke Kotak Masuk. Jika API proyek gagal dimuat, portofolio publik memakai proyek bawaan. Pengaturan tampilan dan link Maps dimuat terpisah dari flag tersebut.

## Endpoint untuk pengecekan

- `GET /api/health` mengecek apakah Express merespons.
- `GET /api/projects` membaca tabel `projects`. Respons `[]` berarti koneksi dan query berhasil, dengan tabel yang belum berisi proyek.
- `GET /api/settings/appearance` membaca pengaturan tampilan yang dipakai website publik.
- `POST /api/auth/login` membuat token admin. `GET /api/auth/verify` memeriksa token yang dikirim lewat header `Authorization: Bearer <token>`.
- `POST /api/messages` menerima kiriman formulir kontak. Admin memakai `GET /api/messages` untuk Kotak Masuk dan `GET /api/messages/history` untuk Riwayat.
- `PUT /api/messages/:id/status` mengubah status pesan aktif. `PUT /api/messages/:id/archive` memindahkan pesan ke Riwayat. Endpoint lama `DELETE /api/messages/:id` juga mengarsipkan pesan.
- Akses Kotak Masuk dan Riwayat serta perubahan data proyek, pengaturan, foto, dan pesan memerlukan token admin.

```bash
curl -fsS http://localhost:3001/api/health
curl -fsS http://localhost:3001/api/projects
curl -fsS http://localhost:5173/api/settings/appearance
```

## Deploy ke VPS

Contoh ini memakai Ubuntu/Debian dengan Nginx yang melayani website langsung. Langkah konfigurasi subdomain API berlaku jika frontend dan API akan memakai domain terpisah. Untuk instalasi yang sudah meneruskan `/api/` dan `/uploads/` dari domain utama, gunakan konfigurasi satu domain pada langkah build. Jika VPS memakai panel atau proxy lain untuk SSL, gunakan pengaturan domain dan sertifikat dari layanan tersebut.

### 1. Perbarui checkout dan jalankan backend

Masuk lewat SSH dan buka folder clone yang dipakai deploy. Lanjutkan jika branch yang dipakai adalah `main` dan working tree bersih. Simpan cadangan konfigurasi, data PostgreSQL, dan unggahan sebelum memperbarui produksi.

```bash
git status --short --branch
git pull --ff-only origin main
git log -1 --oneline
npm --prefix backend ci --omit=dev
npm --prefix frontend ci --include=dev
```

Pertahankan `backend/.env` yang sudah dipakai VPS. Cocokkan `PORT`, `DB_HOST`, `DB_PORT`, `DB_NAME`, `DB_USER`, dan `DB_PASSWORD` dengan layanan di VPS. Saat konfigurasi pertama kali, isi juga `ADMIN_USER`, `ADMIN_PASSWORD`, dan `AUTH_SECRET`.

Restore cadangan PostgreSQL dan salin unggahan secara terpisah jika datanya masih ada di Mac. Pertahankan `backend/data/` dan `backend/uploads/` antar-deploy serta beri proses Node izin tulis untuk menyimpan pengaturan dan pesan. Jika PostgreSQL di VPS baru dibuat dan belum punya tabel, ikuti bagian [Siapkan PostgreSQL](#2-siapkan-postgresql).

Dari root repo, jalankan `npm --prefix backend run migrate:admin` dan `npm --prefix backend run migrate:images` sebelum restart backend. Migrasi gambar mengimpor foto dari `backend/uploads`, `frontend/public`, dan `frontend/src/assets` ke tabel `image_assets` di PostgreSQL. Impor dapat dijalankan ulang dan mempertahankan URL yang sudah disimpan pada proyek. Cadangan PostgreSQL setelah migrasi mencakup byte gambar dan unggahan baru.

Untuk database proyek yang sudah ada, jalankan `npm --prefix backend run migrate:project-details` agar kolom klien dan lingkup pekerjaan tersedia untuk editor.

Restart proses Node melalui pengelola yang sudah digunakan. Untuk PM2, lihat nama di `pm2 list`, lalu gunakan `pm2 restart NAMA_PROSES --update-env`. Jika PM2 sudah terpasang dan layanan ini belum dibuat, jalankan `pm2 start server.js --name cmp-api` dari folder `backend` agar `dotenv` membaca file yang benar. Untuk systemd, restart unit backend yang sudah ada.

```bash
curl -fsS http://127.0.0.1:3001/api/health
curl -fsS http://127.0.0.1:3001/api/projects
```

Gunakan port dari `backend/.env` jika berbeda. `health` memeriksa Express. `projects` menjalankan query PostgreSQL. Respons `[]` berarti query berhasil dan tabel proyek kosong.

### 2. Hubungkan DNS dan Nginx

Buat record DNS `A` bernama `cmp-api` dengan nilai IP publik VPS. Gunakan `AAAA` hanya jika VPS melayani IPv6. Pastikan port TCP 80 dan 443 dapat diakses dari internet. Port Express dan PostgreSQL cukup digunakan secara internal.

Tambahkan server block berikut untuk API, misalnya di `/etc/nginx/sites-available/cmp-api`. Jika blok dengan `server_name` ini sudah ada, edit blok tersebut. Untuk file baru pada instalasi Ubuntu/Debian standar, aktifkan dengan `sudo ln -s /etc/nginx/sites-available/cmp-api /etc/nginx/sites-enabled/cmp-api`.

```nginx
server {
    listen 80;
    server_name cmp-api.ciptamajupersada.com;
    client_max_body_size 12m;

    location / {
        proxy_pass http://127.0.0.1:3001;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

`proxy_pass` meneruskan `/api/` dan `/uploads/` ke Express. Batas 12 MB memberi ruang untuk satu foto per request dari Admin Panel. Batas backend adalah 10 MB per file. Sesuaikan batas Nginx jika ada klien API yang mengunggah beberapa foto dalam satu request.

```bash
sudo nginx -t && sudo systemctl reload nginx
dig +short cmp-api.ciptamajupersada.com A
curl -fsS http://cmp-api.ciptamajupersada.com/api/health
```

### 3. Pasang sertifikat HTTPS

Gunakan Certbot yang sudah tersedia. Untuk instalasi baru dari paket Ubuntu/Debian, gunakan `sudo apt update && sudo apt install certbot python3-certbot-nginx`. Setelah DNS dan HTTP berhasil, terbitkan sertifikat API. Pastikan server block HTTP domain utama juga memiliki `server_name ciptamajupersada.com`. Jika sertifikat domain utama belum valid, terbitkan sertifikat untuk host tersebut juga.

```bash
sudo certbot --nginx -d cmp-api.ciptamajupersada.com
sudo certbot --nginx -d ciptamajupersada.com
sudo certbot renew --dry-run
curl -fsS https://cmp-api.ciptamajupersada.com/api/health
curl -fsS https://cmp-api.ciptamajupersada.com/api/projects
curl -fsS https://cmp-api.ciptamajupersada.com/api/settings/appearance
curl -fsSI https://ciptamajupersada.com/
```

### 4. Build dan publikasikan frontend

Jalankan build dari folder utama repositori. Untuk domain utama dengan reverse proxy ke Express, gunakan `/api`. Tetapkan URL secara eksplisit pada perintah ini untuk menimpa setelan lama di file environment.

```bash
VITE_API_URL=/api npm run build
```

Untuk API pada subdomain yang sudah memiliki DNS dan HTTPS, gunakan URL lengkap yang berakhiran `/api`.

```bash
VITE_API_URL=https://cmp-api.ciptamajupersada.com/api npm run build
```

Vite memasukkan `VITE_API_URL` dan `VITE_CMP_API_ENABLED` ke bundle saat build. Ulangi build setiap kali nilainya berubah. Tambahkan `VITE_CMP_API_ENABLED=true` pada perintah build untuk mengaktifkan portofolio dari database dan pengiriman formulir kontak setelah data API diverifikasi.

Publikasikan isi `frontend/dist/` ke document root yang sudah dipakai website. Jika Nginx langsung memakai `frontend/dist/` sebagai root, hasil build sudah berada di lokasi tersebut. Pada server block website, gunakan `try_files $uri $uri/ /index.html;` di `location /` agar membuka `/admin` atau `/login` langsung juga bekerja. Verifikasi halaman utama, login admin, dan foto unggahan lewat browser.

## Troubleshooting

- **Beranda tampil tapi admin gagal memuat proyek.** Periksa respons `/api/projects`. Jika `/api/health` berhasil dan `/api/projects` gagal, cek log backend, kredensial PostgreSQL, serta keberadaan tabel `public.projects`.
- **Login atau pengaturan gagal memuat.** Cek `VITE_API_URL` dan respons `/api/health` dari URL API yang dipakai frontend. Restart Vite untuk perubahan lokal atau buat ulang build untuk perubahan produksi.
- **Portofolio publik belum menampilkan perubahan admin.** Cek `VITE_CMP_API_ENABLED`, URL API yang dipakai saat build, dan isi respons `/api/projects`.
- **Formulir kontak menampilkan “Online messaging is currently unavailable”.** Set `VITE_CMP_API_ENABLED=true` setelah data API diverifikasi, lalu restart Vite atau buat ulang build.
- **Role PostgreSQL belum ada.** Gunakan nama role yang benar pada `DB_USER`. Di macOS dengan Homebrew, role awal bisa memakai nama akun macOS.
- **Port sudah terpakai.** Cek proses dengan `lsof -i :3001` atau `lsof -i :5173`. Hentikan proses dari terminal atau pengelola layanan yang menjalankannya, atau sesuaikan port.
- **Foto unggahan gagal tampil.** Cek apakah URL `/uploads/...` bisa dibuka dari origin API dan apakah file ada di `backend/uploads/`. Untuk editor crop saat API berada di subdomain lain, minta foto melalui Express agar respons gambar menyertakan header CORS.
