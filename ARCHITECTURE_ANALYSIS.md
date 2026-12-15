# Analisis arsitektur CMP Company Profile

CMP terdiri dari satu frontend React untuk pengunjung dan admin, satu API Express, dan beberapa tempat penyimpanan. PostgreSQL menyimpan proyek. Pesan dan dua jenis pengaturan disimpan sebagai JSON, foto unggahan sebagai file, dan kredensial admin melalui environment serta file konfigurasi lokal. Portofolio publik memakai proyek bawaan secara default. Perubahan proyek dari admin terlihat di portofolio publik ketika build mengaktifkan integrasi API dan data API lolos pemeriksaan frontend. Pengaturan tampilan punya jalur publik tersendiri. (`frontend/src/App.jsx:1–6`, `frontend/src/components/cmp/Interactive.jsx:188–215`, `frontend/src/utils/websiteSettings.js:4,63–86`, `backend/server.js:20–29`.)

## 1. Cara membaca analisis

- **Terverifikasi dari repositori** berarti ditemukan pada kode, manifest, skema SQL, konfigurasi, atau struktur file. Nomor baris merujuk pada snapshot workspace yang diperiksa.
- **Penilaian** berarti kesimpulan teknis yang ditarik dari implementasi. Contohnya, dua instance berpotensi saling menimpa perubahan ketika keduanya memakai file yang sama. Jumlah instance aktual belum diketahui.
- **Belum dapat dipastikan** mencakup versi yang benar-benar berjalan di server, nilai konfigurasi environment, skema dan isi PostgreSQL aktif, topologi produksi, kebijakan pencadangan, serta kapasitas di bawah beban nyata.
- Pemeriksaan dilakukan secara statis. Server, seed, query database, dan skrip build tidak dijalankan. File environment dikecualikan dari pemeriksaan isi. Referensi autentikasi menjelaskan cara kode bekerja tanpa mencantumkan nilai kredensial.

## 2. Stack dan arsitektur sistem

| Area | Implementasi yang ditemukan | Fungsi dalam proyek |
| --- | --- | --- |
| Frontend | React dan React DOM 19, React Router DOM 7, JavaScript JSX dan ES modules | React merender UI di browser. Router memilih halaman publik atau portal admin. `frontend/package.json:5–10,17–21`, `frontend/src/App.jsx:1–6`. |
| Build dan UI | Vite 8, Tailwind CSS 4, CSS kustom, Lucide React, Babel dengan React Compiler, ESLint | Vite membangun aset frontend dan menyediakan proxy lokal. Tailwind dan CSS mengatur tampilan, Lucide memasok ikon. `frontend/package.json:12–35`, `frontend/vite.config.js:1–20`, `frontend/src/index.css:1–2`, `frontend/src/components/cmp/CMPPublicSite.jsx:1–11`. |
| Dependensi frontend lain | EmailJS, Headless UI, Heroicons | Manifest mendeklarasikan ketiganya. Pemanggilan EmailJS ditemukan pada komponen kontak lama di luar jalur rute publik saat ini. `frontend/package.json:12–17`, `frontend/src/components/sections/Contacts.jsx:1–2,98–119`, `frontend/src/App.jsx:1–6`, `frontend/src/components/cmp/Sections.jsx:7,172–175`. |
| Backend | Node.js/CommonJS, Express 4, CORS, dotenv, Multer, nodemon untuk mode dev | Express menerima HTTP, dotenv memuat konfigurasi, CORS mengatur akses lintas origin, Multer memproses multipart, dan nodemon menjalankan ulang server saat pengembangan. `backend/package.json:5–19`, `backend/server.js:1–18`, `backend/routes/upload.js:1–27`. |
| Akses data | PostgreSQL melalui pool `pg` 8 dan query SQL langsung, modul Node `fs`, `path`, dan `crypto` | Pool menyediakan koneksi untuk proyek. Modul bawaan menyediakan I/O file, path, tanda tangan sesi, dan revisi tampilan. `backend/config/db.js:1–20`, `backend/controllers/projectsController.js:1–13,37–82`, `backend/controllers/appearanceController.js:1–6,67–87`, `backend/middleware/auth.js:1–15`. |

Versi di atas berasal dari manifest. `README.md:49–51` mendokumentasikan batas versi Node untuk pengembangan. Root `npm run dev` menjalankan frontend saja. Skrip `dev:backend` menjalankan backend secara terpisah dan `build` mengarah ke frontend. (`package.json:6–14`.)

```mermaid
flowchart LR
    Visitor["Browser pengunjung"] --> Public["React · halaman publik"]
    AdminUser["Browser admin"] --> Admin["React · portal admin"]
    Public --> Bundled["Bundle konten dan aset /cmp"]
    Public -->|"Tampilan selalu diminta · proyek dan kontak mengikuti flag"| API["API Express"]
    Admin -->|"HTTP JSON dan multipart · Bearer pada rute terlindungi"| API
    API -->|"SQL melalui pg Pool"| PG[("PostgreSQL · projects")]
    API --> JSON["File JSON · messages, settings, appearance"]
    API --> Credentials["Environment dan konfigurasi kredensial lokal"]
    API --> Files["Disk · backend/uploads"]
    Public -->|"HTTP gambar /uploads"| Static["Express static"]
    Admin -->|"HTTP gambar /uploads"| Static
    Static --> Files
```

Secara lokal, Vite meneruskan `/api` dan `/uploads` ke Express di port 3001. Klien memakai `/api` sebagai base URL bawaan. Untuk URL API absolut, helper gambar memakai origin API untuk path `/uploads/`. Ini memungkinkan browser mengambil API dan gambar dari host backend saat origin frontend berbeda. (`frontend/vite.config.js:13–19`, `frontend/src/utils/api.js:1–10`.)

**Deploy yang terdokumentasi.** README menggambarkan build statis, reverse proxy Nginx yang meneruskan API dan unggahan, serta fallback ke `index.html` untuk deep link React Router. `frontend/vercel.json` juga mendeklarasikan layanan dan rewrite `/api`. File itu tidak mencantumkan pemetaan backend eksplisit untuk `/uploads`. Keberlakuan konfigurasi Vercel, origin yang dipakai, dan deploy yang sedang aktif belum dapat dipastikan. (`README.md:172–194,216–232`, `frontend/vercel.json:1–31`.)

## 3. Struktur folder, entry point, dan inisialisasi

| Lokasi | Tanggung jawab dan bukti |
| --- | --- |
| `frontend/index.html`, `frontend/src/main.jsx`, `frontend/src/App.jsx` | HTML menyediakan elemen `root`. `main` memuat CSS, menangani posisi scroll saat reload beranda, lalu me-render React dalam `StrictMode`. `App` memetakan `/` ke `CMPPublicSite`, serta `/admin` dan `/login` ke komponen `Admin` yang sama. `index.html:12`, `main.jsx:1–28`, `App.jsx:1–6`. |
| `frontend/src/components/cmp/` | Jalur publik aktif. `CMPPublicSite.jsx` mengatur navigasi, layout dan footer. `Sections.jsx` memuat pengaturan dan merender bagian situs. `Interactive.jsx` berisi portofolio, galeri, dan formulir kontak. `Solutions.jsx` menangani tampilan proses layanan. `content.json` memuat proyek bawaan. `CMPPublicSite.jsx:1–13,184–208`, `Sections.jsx:1–8,96–108,172–175`, `Interactive.jsx:97–100,188–284`, `Solutions.jsx:1–5`, `content.json:47–62`. |
| `frontend/src/pages/`, `components/admin/` | `Admin.jsx` memilih login atau dashboard, mengoordinasikan CRUD, modal, dan notifikasi. Modal menangani formulir, profil, inbox, pengaturan tampilan, konfirmasi, dan crop. `frontend/src/pages/Admin.jsx:8–18,83–182,297–350`. |
| `frontend/src/hooks/`, `utils/` | Sesi, animasi berkaitan dengan viewport dan penutupan modal, scroll, URL API, header autentikasi, serta kontrak pengaturan tampilan. `hooks/useAdminSession.js:4–12,68–109`, `hooks/useInView.js:1–15`, `hooks/useMotionDismiss.js:1–15`, `utils/api.js:1–10`, `utils/websiteSettings.js:42–101`, `components/cmp/CMPPublicSite.jsx:7`. |
| `frontend/public/cmp/`, `frontend/src/assets/` | `public/cmp` menyediakan aset dengan path tetap `/cmp/…`. Modul yang membutuhkan logo mengimpornya dari `src/assets` melalui bundler. `frontend/src/utils/websiteSettings.js:21–44`, `frontend/src/components/cmp/CMPPublicSite.jsx:5–8`, `frontend/src/pages/Admin.jsx:7`. |
| `frontend/src/components/sections/`, `components/layout/` | Komponen lama seperti `Homepage`, `PortfolioProjects`, `Contacts` dan `Navbar` masih tersedia di source. Jalur aktif berangkat dari `App` menuju `cmp/CMPPublicSite` dan `cmp/Sections`. Contoh implementasi lama membaca API secara langsung, termasuk kontak berbasis EmailJS. `frontend/src/App.jsx:1–6`, `frontend/src/components/cmp/CMPPublicSite.jsx:1–11,208`, `frontend/src/components/sections/Homepage.jsx:86`, `PortfolioProjects.jsx:442`, `Contacts.jsx:98–119`, `frontend/src/components/layout/Navbar.jsx:1–2,198`. |
| `backend/server.js`, `routes/`, `middleware/` | Menyusun aplikasi HTTP, mendaftarkan router berdasarkan domain, dan memasang autentikasi pada rute tertentu. `backend/server.js:1–29,125–139`, `backend/routes/projects.js:1–12`, `backend/middleware/auth.js:47–62`. |
| `backend/controllers/`, `config/` | Handler HTTP mengerjakan validasi, aturan bisnis, akses data, dan pembentukan respons. `config/db.js` membuat pool PostgreSQL. `backend/controllers/projectsController.js:1–17,37–56`, `backend/controllers/appearanceController.js:31–64,90–115`, `backend/config/db.js:1–20`. |
| `backend/data/`, `backend/uploads/`, `backend/seed.js` | JSON runtime untuk pesan dan pengaturan, file foto lokal yang dilayani Express, dan skrip pengisian ulang proyek demo. Seed dapat membuat tabel, menghapus baris lama, menyalin foto, lalu memasukkan proyek. `backend/controllers/messagesController.js:5–24`, `settingsController.js:4,28–43`, `appearanceController.js:6,67–87`, `backend/server.js:20–21`, `backend/seed.js:12–23,131–177`. |
| `scripts/extract-cmp.cjs`, prototipe HTML di root | Skrip ekstraksi membaca prototipe dan menulis aset serta source frontend. Entry point runtime memuat hasil yang sudah ada. `scripts/extract-cmp.cjs:1–11,20,29`, `frontend/src/App.jsx:1–6`. |

**Urutan backend.** Node masuk melalui `server.js`. dotenv dipanggil sebelum impor router. Impor router proyek memuat controller dan pool. Pool membuka koneksi awal dengan callback untuk mencatat hasil. Impor router upload memuat controller yang memastikan folder unggahan tersedia. Express kemudian memasang CORS, parser JSON dan URL-encoded, static uploads, router API, handler status, dan fallback 404. `app.listen` memakai `PORT` dengan default 3001, dilewati saat `NODE_ENV=test`, dan aplikasi diekspor. Listen berjalan tanpa menunggu keberhasilan koneksi awal, sehingga respons `/api/health` hanya membuktikan Express dapat merespons. (`backend/package.json:5–8`, `backend/server.js:1–29,125–139`, `backend/routes/projects.js:1–4`, `backend/controllers/projectsController.js:1`, `backend/config/db.js:4–20`, `backend/controllers/uploadController.js:1–5`.)

## 4. Layered Architecture dan dependensi antarfile

**Penilaian.** Backend dapat dijelaskan sebagai satu aplikasi Express dengan pemisahan awal berdasarkan lapisan HTTP dan fitur. Route memilih pintu masuk. Middleware menjalankan pemeriksaan bersama. Controller merangkap logika fitur dan penyimpanan. Pemisahan route membuat aturan akses mudah dilihat di satu tempat. Akses langsung dari controller membuat fitur kecil mudah ditelusuri, dengan konsekuensi bahwa perubahan cara menyimpan data menyentuh handler HTTP. (`backend/server.js:23–29`, `backend/routes/messages.js:1–13`, `backend/controllers/messagesController.js:5–24,27–102`, `backend/controllers/projectsController.js:1–16,37–90`.)

| Lapisan | Peran pada CMP |
| --- | --- |
| Route | Memetakan method dan path ke urutan middleware serta handler. Router settings menggabungkan pengaturan lama dan appearance. `backend/routes/settings.js:1–12`. |
| Middleware | CORS dan parsing dipasang global. `requireAuth` membaca Bearer, memverifikasi token, mengisi `req.user`, dan memanggil `next`. Multer ditempatkan setelah autentikasi supaya parsing dan penulisan unggahan berlangsung setelah pemeriksaan akses. `backend/server.js:15–18`, `backend/middleware/auth.js:47–62`, `backend/routes/upload.js:24–28`. |
| Controller | Mengubah request HTTP menjadi operasi fitur dan respons. Contoh `updateAppearance` membaca data, memvalidasi input, mengecek revisi, menyimpan, lalu membentuk respons. `backend/controllers/appearanceController.js:99–115`. |
| Service | Belum ada modul service terpisah yang terlihat dalam rantai aktif. Aturan seperti arsip pesan atau pengecekan revisi berada di controller dan helper lokal. `backend/controllers/messagesController.js:71–103`, `backend/controllers/appearanceController.js:31–64,99–110`. |
| Repository | Belum ada modul repository terpisah. `pool.query` dipanggil langsung dari controller proyek. Helper baca/tulis JSON menjalankan peran akses data di file controller masing-masing. `backend/controllers/projectsController.js:1–13,59–82`, `messagesController.js:5–24`, `settingsController.js:28–43`, `appearanceController.js:67–87`. |
| Model | Model relasional proyek tampak pada DDL dan struktur hasil query. Pesan dan pengaturan berupa objek JSON dengan bentuk ditentukan kode. Tidak ditemukan ORM ataupun kelas model yang dipakai jalur ini. `backend/seed.js:135–146`, `backend/controllers/projectsController.js:8–13`, `backend/controllers/messagesController.js:43–59`, `backend/controllers/settingsController.js:6–26`, `backend/package.json:10–15`. |

Panah menunjukkan impor atau penggunaan langsung. Garis putus-putus menunjukkan panggilan HTTP lintas frontend dan backend.

```mermaid
flowchart TD
    Main["main.jsx"] --> App["App.jsx"]
    App --> Public["CMPPublicSite.jsx"]
    App --> Admin["Admin.jsx"]
    Public --> Sections["Sections.jsx"]
    Sections --> Interactive["Interactive.jsx"]
    Sections --> Web["utils/websiteSettings.js"]
    Interactive --> Web
    Admin --> Session["hooks/useAdminSession.js"]
    Admin --> Modals["Komponen admin"]
    Modals --> Web
    Modals --> Api["utils/api.js"]
    Admin --> Api
    Session --> Api
    Interactive --> Api
    Web --> Api
    Web --> Content["cmp/content.json"]
    Interactive -.-> Server["server.js"]
    Session -.-> Server
    Admin -.-> Server
    Modals -.-> Server
    Web -.-> Server
    Server --> AR["routes/auth.js"]
    Server --> PR["routes/projects.js"]
    Server --> SR["routes/settings.js"]
    Server --> MR["routes/messages.js"]
    Server --> UR["routes/upload.js"]
    AR --> AC["authController.js"]
    PR --> PC["projectsController.js"]
    SR --> SC["settingsController.js"]
    SR --> APC["appearanceController.js"]
    MR --> MC["messagesController.js"]
    UR --> UC["uploadController.js"]
    PC --> DB["config/db.js"]
    APC -->|"UPLOAD_DIR"| UC
    AR --> Auth["middleware/auth.js"]
    PR --> Auth
    SR --> Auth
    MR --> Auth
    UR --> Auth
    AC -->|"createToken, verifyToken"| Auth
```

Referensi impor utama mencakup `frontend/src/main.jsx:1–6`, `frontend/src/App.jsx:1–3`, `frontend/src/components/cmp/CMPPublicSite.jsx:1–11`, `Sections.jsx:1–8`, `Interactive.jsx:1–7`, `frontend/src/pages/Admin.jsx:8–18`, `frontend/src/hooks/useAdminSession.js:1–2`, `frontend/src/components/admin/WebsiteSettingsModal.jsx:1–13`, `frontend/src/utils/websiteSettings.js:1–2`, `backend/server.js:6–10`, `backend/routes/auth.js:1–4`, `projects.js:1–4`, `settings.js:1–5`, `messages.js:1–4`, `upload.js:1–6`, `backend/controllers/authController.js:1–5`, `projectsController.js:1`, `appearanceController.js:1–6`. Panggilan HTTP dilakukan oleh komponen, hook, atau fungsi pengaturan yang memakai helper URL tersebut.

## 5. Inventaris endpoint HTTP

Semua rute berada setelah CORS dan parser global. **Publik** berarti tidak dipasang `requireAuth` pada rute tersebut. **Bearer** berarti `requireAuth`. `verify` memeriksa Bearer di dalam controller. Tabel berikut mencatat method eksplisit dan static GET/HEAD. Express dapat merespons HEAD melalui handler GET, dan CORS menangani preflight sesuai middleware. (`backend/server.js:15–29`, `backend/routes/auth.js:6–10`, `backend/controllers/authController.js:70–93`.)

| Method dan path | Akses atau middleware spesifik | Handler | Tabel atau penyimpanan | Referensi rute |
| --- | --- | --- | --- | --- |
| `POST /api/auth/login` | Publik | `authController.login` | Environment dan konfigurasi lokal | `backend/routes/auth.js:6` |
| `GET /api/auth/verify` | Bearer diperiksa dalam handler | `authController.verify` | Environment dan konfigurasi lokal | `backend/routes/auth.js:7` |
| `GET /api/auth/profile` | Bearer | `authController.getProfile` | Environment dan konfigurasi lokal | `backend/routes/auth.js:8` |
| `PUT /api/auth/update-profile` | Bearer, cek password saat ini di handler | `authController.updateProfile` | Konfigurasi lokal dan environment proses | `backend/routes/auth.js:9` |
| `POST /api/auth/logout` | Publik | `authController.logout` | — | `backend/routes/auth.js:10` |
| `POST /api/login/login` | Publik | `authController.login` | Environment dan konfigurasi lokal | `backend/server.js:25`, `backend/routes/auth.js:6` |
| `GET /api/login/verify` | Bearer diperiksa dalam handler | `authController.verify` | Environment dan konfigurasi lokal | `backend/server.js:25`, `backend/routes/auth.js:7` |
| `GET /api/login/profile` | Bearer | `authController.getProfile` | Environment dan konfigurasi lokal | `backend/server.js:25`, `backend/routes/auth.js:8` |
| `PUT /api/login/update-profile` | Bearer, cek password saat ini di handler | `authController.updateProfile` | Konfigurasi lokal dan environment proses | `backend/server.js:25`, `backend/routes/auth.js:9` |
| `POST /api/login/logout` | Publik | `authController.logout` | — | `backend/server.js:25`, `backend/routes/auth.js:10` |
| `GET /api/projects` | Publik | `projectsController.getAllProjects` | `projects` | `backend/routes/projects.js:6` |
| `GET /api/projects/:id` | Publik | `projectsController.getProjectById` | `projects` | `backend/routes/projects.js:7` |
| `POST /api/projects` | Bearer | `projectsController.createProject` | `projects` | `backend/routes/projects.js:8` |
| `PUT /api/projects/:id` | Bearer | `projectsController.updateProject` | `projects` | `backend/routes/projects.js:9` |
| `DELETE /api/projects/:id` | Bearer | `projectsController.deleteProject` | `projects` | `backend/routes/projects.js:10` |
| `GET /api/messages` | Bearer | `messagesController.getAll` | `backend/data/messages.json` | `backend/routes/messages.js:6` |
| `GET /api/messages/history` | Bearer | `messagesController.getHistory` | `backend/data/messages.json` | `backend/routes/messages.js:7` |
| `POST /api/messages` | Publik | `messagesController.create` | `backend/data/messages.json` | `backend/routes/messages.js:8` |
| `PUT /api/messages/:id/status` | Bearer | `messagesController.updateStatus` | `backend/data/messages.json` | `backend/routes/messages.js:9` |
| `PUT /api/messages/:id/archive` | Bearer | `messagesController.archive` | `backend/data/messages.json` | `backend/routes/messages.js:10` |
| `DELETE /api/messages/:id` | Bearer | `messagesController.archive` | `backend/data/messages.json` | `backend/routes/messages.js:11` |
| `GET /api/settings` | Publik | `settingsController.getSettings` | `backend/data/settings.json` | `backend/routes/settings.js:7` |
| `PUT /api/settings` | Bearer | `settingsController.updateSettings` | `backend/data/settings.json` | `backend/routes/settings.js:8` |
| `GET /api/settings/appearance` | Publik | `appearanceController.getAppearance` | `backend/data/appearance.json` | `backend/routes/settings.js:9` |
| `PUT /api/settings/appearance` | Bearer | `appearanceController.updateAppearance` | `backend/data/appearance.json` dan cek file `uploads` | `backend/routes/settings.js:10` |
| `POST /api/upload` | Bearer, Multer `array('images', 20)` | `uploadController.uploadFiles` | `backend/uploads/` | `backend/routes/upload.js:27` |
| `DELETE /api/upload` | Bearer | `uploadController.deleteFile` | `backend/uploads/` | `backend/routes/upload.js:28` |
| `GET /api/health` | Publik | Handler inline, JSON status dan waktu | — | `backend/server.js:125` |
| `GET /api` | Publik | `renderApiStatus`, HTML | — | `backend/server.js:32–123,126` |
| `GET /` pada Express | Publik | `renderApiStatus`, HTML | — | `backend/server.js:32–123,127` |
| `GET /uploads/<filename>`, `HEAD /uploads/<filename>` | Publik, `express.static` | File statis Express | `backend/uploads/` | `backend/server.js:20–21` |

Path akhir adalah gabungan prefix di `server.js` dan path lokal router. Karena router auth dipasang dua kali, route login punya alias `POST /api/login/login`. Tidak ada handler eksplisit `POST /api/login`. Request yang mencapai fallback mendapat JSON 404. (`backend/server.js:24–29,129–130`, `backend/routes/auth.js:1–12`.)

## 6. Alur request–response dan aturan bisnis

### 6.1 Login, verifikasi, profil, dan logout

```mermaid
sequenceDiagram
    actor A as Admin
    participant UI as LoginPortal dan hook sesi
    participant E as Express dan router auth
    participant C as authController
    participant H as Helper token
    A->>UI: Masukkan username dan password
    UI->>E: POST /api/auth/login dengan JSON
    E->>C: login
    C->>C: Periksa input dan kredensial lokal
    alt Input dan kredensial valid
        C->>H: Tanda tangani identitas dan masa berlaku
        H-->>C: Token sesi
        C-->>UI: 200 dengan ok, token, dan user
        UI->>UI: Simpan sesi di localStorage dan tampilkan dashboard
        UI->>E: GET /api/auth/verify dengan Bearer
        E->>C: verify
        C->>H: Periksa tanda tangan dan kedaluwarsa
        C-->>UI: Profil atau error autentikasi
    else Input atau konfigurasi bermasalah
        C-->>UI: 400, 401, atau 503
    end
```

- `LoginPortal` mengirim JSON dan meminta respons sukses beserta token. Server membaca konfigurasi admin, mengutamakan match nilai nama pengguna dan password yang ditemukan di file lokal, lalu membandingkan input. Field kosong menghasilkan 400, konfigurasi kurang 503, kredensial salah 401. Profil respons berisi role `admin` yang ditetapkan kode. (`frontend/src/components/admin/LoginPortal.jsx:17–38`, `backend/controllers/authController.js:5–25,32–67`.)
- Token adalah payload base64url berisi nama pengguna dan kedaluwarsa tujuh hari, ditambah tanda tangan HMAC-SHA256. Tanda tangan menjaga integritas. Encoding payload membuatnya dapat dibaca. Middleware hanya memeriksa Bearer, tanda tangan dan kedaluwarsa melalui helper, lalu menetapkan `req.user`. Tidak ada pemeriksaan role per operasi, lookup akun, atau pencocokan username token dengan kredensial terbaru pada middleware. (`backend/middleware/auth.js:8–41,47–62`, `backend/controllers/authController.js:70–105`.)
- Hook memverifikasi sesi tersimpan saat dibuka, heartbeat 30 detik dengan timeout 8 detik, idle satu jam, batas buka kembali 20 menit sejak jejak kehadiran yang digunakan hook, dan logout saat offline/cek gagal. Ini adalah aturan UI. Logout manual membersihkan sesi browser sebelum memberi tahu backend. Handler server mengirim konfirmasi tanpa merekam pencabutan token. Penggantian profil memeriksa password saat ini, menyimpan kredensial lokal, memperbarui environment proses, dan mengeluarkan token baru. Token lama masih dapat diterima selama tanda tangan dan masa berlaku valid. (`frontend/src/hooks/useAdminSession.js:4–12,31–65,74–109,119–191,207–229`, `backend/controllers/authController.js:108–189`, `backend/middleware/auth.js:21–41`.)

### 6.2 Proyek

```mermaid
sequenceDiagram
    participant B as Admin atau halaman publik
    participant R as Router projects
    participant C as projectsController
    participant D as PostgreSQL
    B->>R: GET /api/projects atau GET /api/projects/:id
    R->>C: Handler baca publik
    C->>D: SELECT daftar atau detail
    D-->>C: Baris hasil query
    C-->>B: Array atau objek proyek
    opt Admin mengubah proyek
        B->>R: POST, PUT, atau DELETE dengan Bearer
        R->>R: requireAuth
        R->>C: Handler mutasi
        C->>D: INSERT, UPDATE, atau DELETE parametrik
        D-->>C: RETURNING baris
        C-->>B: 201 atau 200 saat berhasil
        B->>R: GET /api/projects untuk memuat ulang daftar
    end
```

- Admin memuat daftar saat dashboard dibuka. Form menggabungkan kandidat kategori dan judul, memangkas judul, memakai `General` sebagai kategori fallback, lalu menyamakan `tag` dengan kategori. `Admin.jsx` memilih POST untuk tambah dan PUT untuk edit. (`frontend/src/pages/Admin.jsx:116–166,297–305`, `frontend/src/components/admin/ProjectFormModal.jsx:9–25,95–111`, `frontend/src/utils/api.js:13–26`.)
- Backend mengurutkan daftar dari `created_at` terbaru. Detail dan mutasi berdasarkan `id`. Create mewajibkan `category` dan `title`, menyimpan `images` sebagai JSON, lalu mengembalikan baris baru dengan 201. Update memakai `COALESCE` untuk mempertahankan beberapa kolom ketika parameter SQL bernilai NULL, dan selalu mengubah `updated_at` pada baris yang cocok. `images: null` melalui serialisasi menjadi JSON null, sehingga berbeda dari nilai yang dihilangkan. Delete menghapus baris dan mengembalikan objek berisi pesan serta baris yang dihapus. Detail, update, dan delete merespons 404 bila baris tidak ditemukan. (`backend/controllers/projectsController.js:8–107`.)
- Publik membaca data bawaan terlebih dahulu. Bila flag aktif dan array API sesuai bentuk yang diharapkan, array API menggantikan fallback, termasuk jika array itu kosong. URL gambar API difilter, data fallback mendapat override foto lama menurut slot, dan paginasi delapan item dilakukan di browser setelah filter kategori. (`frontend/src/components/cmp/Interactive.jsx:5–11,188–215,241–246`, `frontend/src/utils/websiteSettings.js:4,46–55`.)

### 6.3 Pesan

```mermaid
sequenceDiagram
    participant P as Formulir publik
    participant A as Admin Inbox
    participant C as Router dan messagesController
    participant F as messages.json
    opt Flag API publik aktif
        P->>C: POST /api/messages dengan nama, email, pesan
        C->>C: Periksa field wajib dan bentuk pesan baru
        C->>F: Baca daftar, tambah pesan, ganti file
        C-->>P: 201 beserta data pesan
    end
    A->>C: GET /api/messages atau /history dengan Bearer
    C->>F: Baca daftar
    C-->>A: Data aktif atau arsip yang sudah diurutkan
    A->>C: PUT status atau archive dengan Bearer
    C->>F: Perbarui status atau archived_at
    C-->>A: 200 dan data terbaru, atau 404
```

- Form aktif mengirim nama, email, pesan dengan batas panjang di HTML, mengecek input kosong dan flag, lalu memberi feedback. Backend menerima juga `phone` dan `subject` opsional, memberi default untuk keduanya, menyimpan status awal `unread` dan timestamp ISO, kemudian mengembalikan pesan yang dibuat. Pengecekan keberadaan field di server terjadi sebelum trim. (`frontend/src/components/cmp/Interactive.jsx:250–284`, `backend/controllers/messagesController.js:42–68`.)
- Inbox memfilter pesan tanpa `archived_at`, diurutkan menurut `created_at` terbaru. Riwayat memfilter arsip dan mengurutkan menurut `archived_at`. Perubahan status hanya mencari pesan aktif. UI mengirim `unread` atau `contacted`. Server memakai nilai `status` yang truthy jika diberikan, atau melakukan toggle. Arsip menambahkan timestamp satu kali sehingga permintaan arsip berulang mempertahankan hasil. Rute DELETE lama melakukan arsip yang sama. (`backend/controllers/messagesController.js:27–40,71–102`, `backend/routes/messages.js:6–11`, `frontend/src/components/admin/MessagesInboxModal.jsx:17–71`.)

### 6.4 Settings lama dan appearance

```mermaid
sequenceDiagram
    participant P as Halaman publik atau editor admin
    participant R as Router settings
    participant S as settingsController
    participant A as appearanceController
    participant F as File JSON lokal
    P->>R: GET /api/settings/appearance
    R->>A: getAppearance
    A->>F: Baca appearance dan hitung revisi
    A-->>P: text, photos, revision
    opt Flag publik aktif pada klien
        P->>R: GET /api/settings
        R->>S: getSettings
        S->>F: Baca settings atau buat default bila hilang
        S-->>P: hero dan contact
    end
    opt Editor admin menyimpan appearance
        P->>R: PUT /api/settings/appearance dengan Bearer
        R->>A: updateAppearance
        A->>A: Validasi field, file foto, dan revisi
        A->>F: Simpan file sementara lalu rename
        A-->>P: 200 dan revisi baru · 400 atau 409 jika ditolak
    end
    opt Klien API mengubah settings lama
        P->>R: PUT /api/settings dengan Bearer
        R->>S: updateSettings
        S->>F: Merge hero dan contact lalu simpan
        S-->>P: 200 dan pengaturan hasil merge
    end
```

- **Settings lama.** GET membaca `settings.json`. Jika file belum ada, handler mencoba menulis default. Kegagalan baca atau parse di blok baca mengembalikan default. PUT melakukan shallow merge pada dua grup `hero` dan `contact` lalu menulis file. Klien publik saat ini mengambil hanya `address`, `phone`, dan `email` dari API lama jika flag aktif dan ketiga field merupakan string berisi. Editor admin aktif menyimpan melalui endpoint appearance. (`backend/controllers/settingsController.js:4–58`, `frontend/src/utils/websiteSettings.js:70–86`, `frontend/src/components/admin/WebsiteSettingsModal.jsx:150–166,232–259`.)
- **Appearance.** Halaman publik menggabungkan default frontend → kontak lama → override `appearance.text`. Bila pembacaan appearance gagal, state awal tetap memberi fallback. Foto halaman memakai override per slot dengan fallback aset asli saat gambar gagal dimuat. Tautan Maps berasal dari default/appearance. Endpoint GET memakai `Cache-Control: no-store`. Bila file belum ada, server mengembalikan objek teks dan foto kosong, dengan revisi null. (`frontend/src/components/cmp/Sections.jsx:50–58,96–108,172–175`, `frontend/src/utils/websiteSettings.js:6–16,63–77`, `frontend/src/components/cmp/Interactive.jsx:267–281`, `backend/controllers/appearanceController.js:67–75,90–97`.)
- **Publikasi appearance.** Editor memuat revisi dan menyimpan hanya teks yang berbeda dari dasar. Foto hasil crop ditampung di browser dan diunggah satu per satu saat simpan. Backend memeriksa field, slot dan keberadaan file, mempertahankan override foto portofolio lama yang sudah tersimpan, memeriksa kecocokan revisi, lalu mengganti file melalui rename. Revisi adalah hash SHA-256 dari isi file. 409 memberi tahu editor bahwa konfigurasi berubah sejak pembacaan sebelumnya. PUT membangun kembali peta override sehingga slot halaman yang dihilangkan kembali ke default. (`frontend/src/components/admin/WebsiteSettingsModal.jsx:50–72,150–166,203–215,232–263`, `backend/controllers/appearanceController.js:22–64,67–87,99–114`.)

### 6.5 Upload dan penghapusan foto

```mermaid
sequenceDiagram
    participant U as Editor admin
    participant R as Router upload
    participant M as Multer
    participant D as Disk uploads
    participant C as uploadController
    U->>U: Crop di browser dan buat file JPEG
    U->>R: POST /api/upload dengan Bearer dan multipart images
    R->>R: requireAuth
    R->>M: Proses images dan periksa batas
    M->>D: Simpan file
    M->>C: Isi req.files
    C-->>U: 200 dengan urls
    U->>U: Simpan URL melalui operasi proyek atau appearance terpisah
    opt Penghapusan eksplisit
        U->>R: DELETE /api/upload dengan Bearer dan filename
        R->>C: deleteFile
        C->>D: Hapus file berdasarkan basename
        C-->>U: 200, 400, 404, atau 500
    end
```

Multer memeriksa ekstensi dan MIME yang dilaporkan, membatasi 10 MiB per file dan 20 file pada field `images`, lalu memberi nama berbasis waktu dan angka acak. Crop dilakukan di Canvas browser dan menghasilkan JPEG. Form proyek upload segera setelah crop, sedangkan editor appearance menunggu tombol simpan. Path `/uploads/...` yang dikembalikan `uploadFiles` dikirim ke server melalui request terpisah saat referensinya disimpan. Saat file dihapus, controller memakai `path.basename`, cek keberadaan, dan `fs.unlink`. Express dapat melayani foto secara publik melalui path hasil upload. (`backend/routes/upload.js:8–28`, `backend/controllers/uploadController.js:4–39`, `backend/server.js:20–21`, `frontend/src/components/admin/ImageCropModal.jsx:104–135`, `ProjectFormModal.jsx:52–93`, `WebsiteSettingsModal.jsx:232–255`.)

## 7. Desain data dan ERD

DDL yang ditemukan ada di `backend/seed.js:135–146` dan `README.md:81–92`. Kolomnya sama. Seed menggunakan nama `projects` tanpa schema eksplisit, dan README menggunakan `public.projects`. Query aplikasi juga memakai nama tanpa schema. Resolusi nama oleh PostgreSQL mengikuti `search_path` koneksi yang aktif. Skema di bawah menggambarkan definisi dalam repositori. Perubahan yang mungkin pernah dilakukan langsung di database belum dapat dipastikan. (`backend/controllers/projectsController.js:8–26,45–50,63–82,94–99`.)

| Kolom `projects` | Tipe SQL | Key, constraint, dan default | Arti |
| --- | --- | --- | --- |
| `id` | `SERIAL` | Primary key, unik, wajib, nilai otomatis dari sequence | Identitas yang digunakan oleh detail, update, dan delete. |
| `category` | `VARCHAR(100)` | `NOT NULL`, panjang maksimum 100, tanpa default | Label kategori untuk filter portofolio. |
| `title` | `VARCHAR(255)` | `NOT NULL`, panjang maksimum 255, tanpa default | Judul proyek. |
| `description` | `TEXT` | Nullable, tanpa default | Deskripsi bebas. |
| `tag` | `VARCHAR(100)` | Nullable, panjang maksimum 100, tanpa default | Label tambahan yang diisi sama dengan kategori oleh form aktif. |
| `images` | `JSONB` | Nullable, default array JSON kosong | Menyimpan daftar jalur menurut konvensi aplikasi. DDL menerima nilai JSON lain dan tidak memeriksa keberadaan file. |
| `created_at` | `TIMESTAMP WITH TIME ZONE` | Nullable, default `NOW()` | Waktu pembuatan dan dasar pengurutan daftar. |
| `updated_at` | `TIMESTAMP WITH TIME ZONE` | Nullable, default `NOW()` | Waktu perubahan. Controller mengisinya saat update. |

Default dipakai saat insert menghilangkan kolom atau meminta nilai default. Default sendiri tidak menjamin nilai selalu terisi. `NOT NULL` juga tidak melarang string kosong. DDL menunjukkan satu primary key, tanpa foreign key, constraint `CHECK`, aturan unik selain primary key, atau indeks tambahan yang dideklarasikan. Indeks dari primary key mendukung pencarian berdasarkan ID. Nilai `images` menyimpan referensi file sebagai string sehingga PostgreSQL tidak bisa menegakkan relasi atau cascade untuk foto. (`backend/seed.js:135–146`, `README.md:81–92`, `backend/controllers/projectsController.js:8–13,38–50,60–80`, `frontend/src/components/admin/ProjectFormModal.jsx:95–111`.)

```mermaid
erDiagram
    PROJECTS {
        serial id PK
        varchar category "100 chars, NOT NULL"
        varchar title "255 chars, NOT NULL"
        text description "nullable"
        varchar tag "100 chars, nullable"
        jsonb images "default empty array, nullable"
        timestamptz created_at "default NOW, nullable"
        timestamptz updated_at "default NOW, nullable"
    }
```

ERD memiliki satu entitas karena hanya satu tabel relasional yang dapat dibuktikan dari DDL. Menambahkan garis dari proyek ke file foto akan menggambarkan relasi SQL yang belum ada. Hubungan melalui path terlihat pada diagram sistem dan alur upload.

### Data di luar PostgreSQL

| Penyimpanan | Bentuk dan hubungan yang diketahui | Referensi |
| --- | --- | --- |
| `backend/data/messages.json` | Array pesan. Satu objek berisi `id`, `name`, `email`, `phone`, `subject`, `message`, `status`, `created_at`, dan `archived_at` setelah diarsipkan. ID string dari waktu dan angka acak dipakai untuk pencarian, tanpa constraint unik database. `archived_at` menentukan inbox atau riwayat. | `backend/controllers/messagesController.js:5–14,27–40,43–59,71–102`. |
| `backend/data/settings.json` | Objek `hero` dengan `establishedYear`, `countriesCount`, `yearsExperience`, `typewriterPhrases`. Objek `contact` dengan `address`, `phone`, `whatsapp`, `email`, `mapsUrl`. Bentuk default dari kode dan penulisan ulang lewat shallow merge. | `backend/controllers/settingsController.js:4–26,28–58`. |
| `backend/data/appearance.json` | Objek override `text` dan `photos`. `text` dapat memuat `heroTitle`, `heroDescription`, `establishedYear`, `disciplineCount`, `projectSolutions`, `address`, `phone`, `email`, `mapsUrl`. `photos` memetakan `heroMain`, `heroTop`, `heroBottom`, `aboutTeam`, `vision` ke path file dan dapat mempertahankan slot lama berbentuk `cmp-<proyek>-<indeks>`. `revision` dihitung dari isi file saat respons. | `backend/controllers/appearanceController.js:6–16,22–87,99–110`, `frontend/src/utils/websiteSettings.js:21–55`. |
| `backend/uploads/` | Berkas fisik dengan URL publik. Proyek dan appearance dapat masing-masing mereferensikan file di folder ini. Upload tidak membuat tabel metadata. | `backend/server.js:20–21`, `backend/controllers/uploadController.js:4–21`, `projectsController.js:39–50`, `appearanceController.js:26–28,58–64`. |
| `frontend/src/components/cmp/content.json` | Portofolio bawaan mempunyai ID string berawalan `cmp-`, data seperti `client` dan `scope`, dan daftar aset. Slot override foto bawaan memakai ID dan indeks gambar. ID proyek PostgreSQL berasal dari `SERIAL`. Kedua daftar dibaca melalui jalur terpisah. | `frontend/src/components/cmp/content.json:47–69`, `frontend/src/utils/websiteSettings.js:46–55`, `frontend/src/components/cmp/Interactive.jsx:199–209`, `backend/seed.js:136–145`. |
| Environment dan konfigurasi lokal backend | Kredensial admin tunggal dibaca dari environment/file. Profil dan sesi tidak memiliki tabel akun atau sesi dalam DDL yang ditemukan. | `backend/controllers/authController.js:5–25,95–105,139–189`, `backend/middleware/auth.js:8–41`, `backend/seed.js:135–146`. |

## 8. Validasi, keamanan akses, dan error handling

| Mekanisme | Fakta dan dampak |
| --- | --- |
| Autentikasi dan authorization | Token membuktikan bahwa server pernah menerbitkan sesi yang masih berlaku. Pada rute yang dilindungi, lolos pemeriksaan token sudah cukup untuk melanjutkan operasi. Role di payload respons dipakai sebagai informasi profil. Token disimpan di `localStorage`, sehingga kode JavaScript pada origin yang sama dapat membacanya. Belum terverifikasi apakah lapisan produksi menambahkan pembatasan login atau pembatasan origin. Di aplikasi, CORS memakai wildcard dan rute login/kontak tidak memasang pembatas laju. `backend/middleware/auth.js:21–62`, `backend/controllers/authController.js:50–61,70–105,188–189`, `frontend/src/hooks/useAdminSession.js:207–213`, `backend/server.js:15–18`, `backend/routes/auth.js:6`, `backend/routes/messages.js:8`. |
| Validasi proyek dan SQL | Query mutasi dan detail memakai parameter SQL, sehingga data dipisahkan dari teks query. Controller create memeriksa keberadaan kategori dan judul, sedangkan update langsung meneruskan nilai ke query. Belum ada pemeriksaan tipe/batas panjang field, format ID, atau bentuk array path pada write handler. Kesalahan input yang ditolak PostgreSQL bisa tampil sebagai 500. Nama kolom keluaran mengikuti `SELECT *` atau `RETURNING *`, sehingga perubahan skema dapat mengubah kontrak API. `backend/controllers/projectsController.js:8–107`. |
| Validasi pesan dan settings | Kontak publik memvalidasi bentuk dasar di UI, sedangkan server pesan menerima field truthy sebelum trim dan tidak membatasi format atau panjang field di controller. Status pesan menerima nilai truthy apa pun. Settings lama menerima properti dalam grup `hero` dan `contact` secara longgar. API perlu memvalidasi input sendiri karena pemanggil bisa datang dari luar UI. `frontend/src/components/cmp/Interactive.jsx:250–284`, `backend/controllers/messagesController.js:43–58,71–85`, `backend/controllers/settingsController.js:50–58`. |
| Validasi appearance dan upload | Appearance memeriksa nama field, tipe, panjang, bilangan bulat, judul 1–3 baris, bentuk kontak, URL HTTPS yang dapat diparse dan file yang benar-benar ada. Ketentuan URL mengizinkan host HTTPS di luar Google Maps. Filter upload memeriksa ekstensi dan MIME yang dikirim dengan pola yang tidak di-anchor. Tidak ditemukan pemeriksaan isi gambar sebelum file disajikan publik. `backend/controllers/appearanceController.js:7–64`, `backend/routes/upload.js:9–27`, `backend/server.js:20–21`. |
| Bentuk error dan respons | Proyek mengembalikan array atau baris langsung, auth dan pengaturan memakai bentuk `{ok, ...}`, sementara upload memakai `{urls}`. 404 fallback berisi `{error}`. Controller proyek dan appearance menormalkan sebagian error di dalam handler. Error dari parser, Multer dan exception sinkron yang tidak ditangani handler dapat mengikuti error handler bawaan Express karena aplikasi hanya memasang fallback 404 dan tidak memasang error middleware sendiri. Klien yang mengasumsikan JSON bisa kehilangan pesan spesifik. `backend/controllers/projectsController.js:8–34,45–55`, `authController.js:32–67`, `appearanceController.js:90–115`, `uploadController.js:13–21`, `backend/routes/upload.js:17–27`, `backend/server.js:15–18,125–139`. |
| Error verifikasi token | `timingSafeEqual` mensyaratkan panjang kedua buffer sama. Tidak ada pemeriksaan panjang sebelum pemanggilan, dan pemanggilan ada di luar blok `try`. Dengan demikian sebagian token tak valid bisa memicu exception dan berakhir sebagai 500 alih-alih 401. `backend/middleware/auth.js:21–41,47–62`, `backend/controllers/authController.js:70–81`. |

## 9. Coupling, cohesion, dan konsistensi

- **Coupling** adalah ketergantungan antarbagian. Controller proyek bergantung pada Express dan detail SQL sekaligus. Controller appearance mengimpor direktori dari controller upload, termasuk efek samping pembuatan folder pada saat modul dimuat. Pemisahan ini cukup mudah diikuti saat fitur kecil, tetapi menyulitkan pengujian aturan bisnis secara terisolasi dan pergantian media simpan. **Cohesion** adalah seberapa erat tanggung jawab di satu modul. Router per fitur cukup kohesif. `AdminDashboard` mencampur tabel, state modal, orkestrasi network, penanganan error dan penghitung pesan, sementara `Interactive.jsx` mencakup dua domain, portofolio dan kontak. (`backend/controllers/projectsController.js:1–16,37–82`, `appearanceController.js:1–6,99–114`, `uploadController.js:1–5`, `frontend/src/pages/Admin.jsx:99–182,295–350`, `frontend/src/components/cmp/Interactive.jsx:188–284`.)
- **Duplikasi dan evolusi kontrak.** Logika memeriksa Bearer ada di middleware dan handler verify. Aturan form appearance dan backend berulang untuk memberikan feedback cepat sekaligus menegakkan kontrak server. Kedua definisi perlu dijaga sejalan. DDL ganda di seed dan README juga bisa menyimpang. `tag` menyalin `category` di form, sementara backend mengizinkan nilai berbeda. Settings lama dan appearance tumpang tindih pada data kontak, dengan precedence yang jelas di UI tetapi dua tempat yang bisa diedit lewat API. (`backend/middleware/auth.js:47–62`, `backend/controllers/authController.js:70–81`, `backend/controllers/appearanceController.js:31–64`, `frontend/src/components/admin/WebsiteSettingsModal.jsx:23–72`, `backend/seed.js:135–146`, `README.md:81–92`, `frontend/src/components/admin/ProjectFormModal.jsx:95–111`, `backend/controllers/projectsController.js:39–50,65–80`, `frontend/src/components/cmp/Sections.jsx:97–108`.)
- **Konsistensi file dan referensi.** Membatalkan form proyek setelah upload, mengganti foto, atau menghapus baris proyek dapat meninggalkan berkas tanpa referensi. Menghapus foto dari form proyek langsung menghapus file sebelum proyek disimpan. Jika form dibatalkan setelah penghapusan, baris yang lama bisa tetap menunjuk ke file yang hilang. Endpoint hapus file tidak memeriksa referensi proyek atau appearance. Pada appearance, 409 setelah upload berhasil dapat meninggalkan file yang belum terpublikasi. (`frontend/src/components/admin/ProjectFormModal.jsx:52–93`, `frontend/src/pages/Admin.jsx:297–305`, `backend/controllers/projectsController.js:93–107`, `backend/controllers/uploadController.js:24–39`, `frontend/src/components/admin/WebsiteSettingsModal.jsx:232–263`, `backend/controllers/appearanceController.js:99–110`.)
- **Konfirmasi sukses di klien.** Hapus proyek menampilkan toast sukses setelah `fetch` selesai tanpa memeriksa status HTTP. Penghapusan foto juga mengubah state lokal tanpa mengecek status HTTP. Ini memungkinkan UI menyatakan atau memperlihatkan perubahan meskipun Express menolaknya. Inbox sudah punya pola verifikasi respons sebelum mengubah state. (`frontend/src/pages/Admin.jsx:169–182`, `frontend/src/components/admin/ProjectFormModal.jsx:85–93`, `frontend/src/components/admin/MessagesInboxModal.jsx:53–68`.)
- **Penulisan bersamaan.** Pesan dan appearance memakai file sementara lalu rename sehingga pembaca tidak melihat JSON yang baru tertulis sebagian. Dalam satu proses Node, rangkaian sinkron di controller berjalan tanpa yield. Pada beberapa proses, dua penulis tetap dapat membaca versi lama yang sama lalu bergantian mengganti file. Revisi appearance membantu mendeteksi konflik ketika satu versi terbaru sudah terlihat, tetapi baca–bandingkan–rename bukan mekanisme compare-and-swap lintas proses. Settings lama menulis langsung. Pada volume besar, operasi file sinkron, parse dan serialisasi membuat event loop menunggu. (`backend/controllers/messagesController.js:7–24,49–63,75–85`, `backend/controllers/appearanceController.js:67–87,99–110`, `backend/controllers/settingsController.js:28–57`.)
- **Kesiapan operasional.** Probe pool memakai `pool.connect` dengan callback yang hanya mengambil error dan tidak melepaskan client sukses. Ini berpotensi mengurangi kapasitas pool selama umur proses. Seed menghapus data proyek lalu mengisi ulang dengan beberapa query dan operasi file tanpa transaksi pelindung, sehingga kegagalan di tengah dapat menyisakan hasil parsial. Workspace melacak dua file JSON lama dan sejumlah file dalam `uploads/`. Aturan ignore mencakup appearance serta file sementara pesan. Deploy dan backup perlu memperlakukan runtime data secara eksplisit. (`backend/config/db.js:4–20`, `backend/seed.js:131–177`, `.gitignore:19–26`, `README.md:110–117`, inventaris Git `backend/data/` dan `backend/uploads/`.)
- **Dua sumber portofolio.** Build default menjaga halaman publik bisa menampilkan proyek bawaan saat API belum siap. Admin masih berhasil mengubah database meskipun portofolio publik melihat bundle. Status flag dan fallback yang tidak terekspos ke admin membuat jalur publikasi perlu dijelaskan agar pengguna memahami hasil publish. (`frontend/src/pages/Admin.jsx:117–166`, `frontend/src/utils/websiteSettings.js:4,46–55`, `frontend/src/components/cmp/Interactive.jsx:198–209`, `README.md:123–125`.)

## 10. Kesiapan ketika fitur dan jumlah pengguna bertambah

| Skenario | Penilaian dari kode | Data yang perlu diukur atau diverifikasi |
| --- | --- | --- |
| Situs profil dengan sedikit admin dan konten kecil | Satu aplikasi Express mudah dioperasikan. Bundle dan fallback mengurangi ketergantungan render publik pada data proyek. PostgreSQL sudah menjadi tempat yang sesuai bagi data proyek. `frontend/src/components/cmp/Interactive.jsx:198–215`, `backend/config/db.js:4–20`. | Origin aktual, keberhasilan deploy backend, kelengkapan data proyek, akses gambar, dan restore cadangan. |
| Bertambahnya proyek dan lalu lintas publik | Daftar dibaca seluruhnya menggunakan `SELECT *`, baru difilter dan dipaginasi di browser. Ukuran respons dan kerja browser bertambah bersama jumlah proyek. `backend/controllers/projectsController.js:8–13`, `frontend/src/components/cmp/Interactive.jsx:199–215,241–245`. | Ukuran payload, jumlah proyek, latensi query, slow query, serta biaya transfer gambar. |
| Bertambahnya pesan dan interaksi admin | Inbox membaca array penuh dan melakukan filter/sort. Setiap mutasi menulis ulang file, tanpa pagination server. Dashboard juga mengambil seluruh inbox untuk menghitung unread. Heartbeat menambah satu permintaan berkala per sesi aktif. `backend/controllers/messagesController.js:7–40,61–63,71–102`, `frontend/src/pages/Admin.jsx:135–145`, `frontend/src/hooks/useAdminSession.js:8–11,141–152,183–191`. | Pertumbuhan ukuran file, waktu blok event loop, laju pesan, jumlah admin aktif, dan kebutuhan retensi. |
| Beberapa replika backend atau restart rutin | Pool per proses dapat menunjuk PostgreSQL yang sama, sedangkan disk lokal, konfigurasi akun, dan JSON memerlukan strategi persistensi bersama atau sinkronisasi. Bila unggahan atau JSON berbeda antar-instance, admin dan publik dapat melihat versi berbeda. `backend/config/db.js:4–10`, `backend/controllers/uploadController.js:4–5`, `messagesController.js:5–24`, `appearanceController.js:67–87`, `authController.js:139–167`. | Jumlah instance, jenis filesystem, lokasi volume, izin tulis, distribusi konfigurasi, dan pola backup. |
| Lebih banyak admin atau akses per peran | Otorisasi saat ini sesuai untuk model admin tunggal. Kebutuhan akun per orang, hak berbeda, pencabutan sesi, dan audit perubahan memerlukan perubahan model akun dan sesi. `backend/controllers/authController.js:10–25,50–61,139–189`, `backend/middleware/auth.js:47–62`. | Siapa yang mengubah apa, tuntutan audit, durasi sesi, dan prosedur rotasi kredensial. |

Belum ada dasar untuk menetapkan batas pengguna, target latensi, atau kebutuhan memisah layanan. Langkah yang dapat dievaluasi lebih dulu adalah memperbaiki batas data dan kontrak dalam aplikasi yang sama, kemudian mengukur titik lambatnya.

## 11. Rekomendasi dan urutan prioritas

Prioritas didasarkan pada dampak yang tampak dari kode. **P0** untuk integritas data dan batas akses utama. **P1** untuk keandalan dan pertumbuhan fitur. **P2** untuk optimasi yang perlu dipandu oleh kebutuhan atau metrik.

| Prioritas | Perbaikan yang disarankan | Alasan dan manfaat | Risiko atau biaya perubahan |
| --- | --- | --- | --- |
| P0 | Tangani semua token tidak valid sebagai kegagalan autentikasi yang konsisten. Tetapkan strategi penyimpanan kredensial ber-hash dan sesi yang dapat dicabut saat logout atau perubahan akun. Batasi percobaan login sesuai kebutuhan operasional. | Menutup jalur error 500 dari validasi token dan membuat kontrol akses backend selaras dengan ekspektasi logout. `backend/middleware/auth.js:21–41,47–62`, `backend/controllers/authController.js:42–50,139–189`. | Perlu rencana transisi kredensial, sesi aktif kemungkinan perlu login ulang, dan pembatas laju harus memperhitungkan reverse proxy serta penggunaan bersama. |
| P0 | Simpan perubahan referensi foto lebih dulu dengan pencatatan file baru. Hapus file lama setelah verifikasi referensi, dan tambahkan pembersihan media yatim dengan masa tenggang. Periksa status HTTP sebelum mengubah state atau menampilkan sukses. Validasi isi dan tipe foto sebelum dipublikasikan. | Mengurangi gambar rusak, hasil sukses palsu, dan pertumbuhan disk. `frontend/src/pages/Admin.jsx:170–182`, `frontend/src/components/admin/ProjectFormModal.jsx:52–93`, `WebsiteSettingsModal.jsx:244–259`, `backend/routes/upload.js:17–27`, `backend/controllers/uploadController.js:24–39`. | Pembersihan perlu inventaris referensi proyek, appearance, dan konten yang masih bergantung pada aset lama. Gunakan simulasi tanpa hapus sebelum mengaktifkan pembersihan. |
| P0 | Terapkan validasi server dengan kontrak per fitur, error JSON yang konsisten untuk request API, serta pembatas laju pada formulir publik. Pertahankan kontrak lama melalui kompatibilitas atau versi API selama transisi. | Status, tipe, panjang dan bentuk input dapat diverifikasi sebelum tulis. Klien mendapat error yang dapat dipahami. `backend/controllers/messagesController.js:43–58,71–85`, `settingsController.js:50–58`, `projectsController.js:38–55,60–89`, `backend/server.js:15–18,129–139`. | Payload dan status lama mungkin berubah. Pembatas laju yang terlalu ketat bisa menolak kiriman yang sah. |
| P1 | Jadikan PostgreSQL tempat penyimpanan inbox bila volume atau jumlah instance bertambah. Tambahkan skema versi, impor data lama yang dapat diverifikasi, constraint status, serta indeks berdasarkan kueri inbox dan arsip. Pertimbangkan penyimpanan terpusat untuk pengaturan berversi dan media berdasarkan topologi. | Transaksi dan update per baris mengurangi risiko lost update dan penulisan ulang seluruh file. Skema dapat didokumentasikan dari satu sumber berversi. `backend/controllers/messagesController.js:7–40,71–102`, `appearanceController.js:67–110`, `backend/seed.js:135–150`, `README.md:81–94`. | Migrasi memerlukan backup, pencocokan hasil impor, penanganan data lama dan rencana rollback. Penyimpanan media terpusat menambah konfigurasi serta biaya operasional. |
| P1 | Pisahkan operasi bisnis yang berkembang dari adapter HTTP dan data secara bertahap. Mulai dari aturan publish appearance dan alur foto. Satukan dokumentasi sumber portofolio dan tentukan siklus hidup endpoint settings lama, `tag`, serta alias auth. | Memudahkan pengujian alur inti dan mengurangi duplikasi serta perubahan lintas lapisan. Admin dapat memahami apakah hasil edit terlihat publik. `backend/controllers/appearanceController.js:31–115`, `backend/server.js:24–25`, `frontend/src/components/admin/WebsiteSettingsModal.jsx:150–166,232–263`, `frontend/src/components/cmp/Interactive.jsx:198–215`. | Abstraksi yang terlalu dini menambah file dan sulit dilacak. Perubahan alias atau field bisa memengaruhi pemanggil lama yang belum terinventarisasi. |
| P1 | Lepaskan koneksi probe dengan benar dan pisahkan liveness Express dari readiness PostgreSQL. Pantau latensi dan error per endpoint tanpa mencatat kredensial atau isi pesan. | Mengembalikan kapasitas pool dan membantu membedakan server hidup dari fitur proyek yang siap. `backend/config/db.js:12–18`, `backend/server.js:125,132–139`, `backend/controllers/projectsController.js:8–16`. | Probe database menambah beban kecil dan perlu timeout. Readiness perlu definisi yang sesuai bila fitur berbasis file tetap boleh melayani saat database terganggu. |
| P2 | Setelah mengukur pertumbuhan, tambahkan pagination dan filter di API, pilih kolom respons secara eksplisit, serta ukur kebutuhan indeks dan cache gambar. | Menurunkan ukuran respons dan menjaga kontrak stabil ketika skema bertambah. `backend/controllers/projectsController.js:8–30`, `frontend/src/components/cmp/Interactive.jsx:198–215,241–245`. | Pagination mengubah bentuk daftar dan cara menghitung kategori. Indeks menambah biaya tulis dan penyimpanan. Perubahan cache perlu mempertimbangkan penggantian foto. |

Urutan belajar yang mengikuti alur CMP adalah membaca `App.jsx` dan `server.js`, menelusuri satu request login untuk memahami middleware dan otorisasi, mengikuti write proyek sampai query dan DDL, lalu membandingkannya dengan pesan dan appearance. Perbandingan tersebut menunjukkan kapan handler cukup memanggil satu query, kapan file lokal menyederhanakan penyimpanan, dan kapan kebutuhan transaksi, revisi, atau kontrak API mulai menentukan desain.
