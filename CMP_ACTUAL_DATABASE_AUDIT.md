# CMP Company Profile · Audit database aktual

Audit read-only per 4 Desember 2026, waktu Jakarta. Acuan target adalah `CMP_DATABASE_BLUEPRINT_V2.md`. Dokumen ini membedakan **terverifikasi lokal**, **terverifikasi dari source/dokumentasi**, **penilaian**, **rekomendasi**, dan **pending verification**.

## 1. Executive summary

**No-go untuk migrasi dan cutover.** Target database belum dikonfirmasi sebagai development atau production. Akses produksi belum diotorisasi. Karena itu, tidak ada percobaan koneksi ke database atau endpoint aplikasi. Schema aktual, data proyek managed, dan kesiapan volume produksi masih menunggu verifikasi. Audit source dan inventaris file lokal selesai.

| Temuan | Status dan dampak |
| --- | --- |
| Schema yang ditemukan di repositori hanya mendefinisikan tabel `projects`. | **Fakta source.** DDL ini merupakan baseline pembanding. Tabel, indeks, grant, dan isi database yang sedang berjalan belum diketahui. `backend/seed.js:135–146`, `README.md:81–92`. |
| Workspace lokal berisi 7 proyek bawaan, 0 pesan pada snapshot JSON, 4 override foto, dan 39 file unggahan. | **Fakta lokal.** Seluruh referensi foto yang diperiksa dari appearance dan portofolio bawaan dapat ditemukan. Proyek managed belum dapat dihitung. |
| Dua dari tiga field kontak yang dapat diambil loader legacy berbeda dari default frontend. | **Fakta lokal/source.** Dua build dengan flag yang berbeda dapat memilih alamat dan telepon berbeda tanpa perubahan file. Pemilik konten perlu menyetujui nilai kanonik. `frontend/src/utils/websiteSettings.js:6–16,70–77`, `frontend/src/components/cmp/Sections.jsx:96–108`, `backend/data/settings.json:13–19`. |
| Dua kelompok checksum upload identik, masing-masing berisi dua file. | **Fakta lokal.** URL berbeda dipertahankan saat impor. Data yang tersedia belum cukup untuk menentukan orphan. |
| Node 26.13.0, npm 11.20.0, Express 4.22.2 dan pg 8.23.0 tersedia lokal. | **Fakta lokal.** Syarat dasar dari kandidat runner yang direview tampak cocok untuk Node dan pg lokal. PostgreSQL server, dependensi transitive, serta runtime produksi masih perlu diuji. |
| Backup dan staging belum direhearsal. | **Pending verification.** Blueprint V2 menjadikan restore terkoordinasi PostgreSQL dan volume media sebagai gerbang, karena satu backup database tidak memuat bytes media. `CMP_DATABASE_BLUEPRINT_V2.md:213–267,317–371`. |

**Batas pelaksanaan.** Pemeriksaan memakai inventory filesystem, pembacaan source/manifest, parse JSON, header file, dan checksum dalam memori. Isi file environment tidak dibaca. Tidak ada server, seed, migration, SQL, backup, restore, atau provisioning yang dijalankan. Snapshot lokal hanya menggambarkan file workspace pada waktu audit.

## 2. Environment audit

| Bagian | Hasil | Ruang lingkup verifikasi |
| --- | --- | --- |
| Host dan runtime | Darwin arm64. `node --version` menunjukkan 26.13.0, `npm --version` menunjukkan 11.20.0. | **Lokal.** Versi yang menjalankan proses Node di deployment belum diketahui. |
| Express | Manifest `^4.19.2`. Lockfile dan paket yang teresolusi dari backend sama-sama 4.22.2. | **Lokal/source.** `backend/package.json:10–15`, `backend/package-lock.json:401–406`. |
| pg | Manifest `^8.12.0`. Lockfile dan paket teresolusi sama-sama 8.23.0. | **Lokal/source.** `backend/package.json:10–15`, `backend/package-lock.json:974–983`. |
| Multer | Manifest `^1.4.5-lts.1`. Lockfile dan paket teresolusi sama-sama 1.4.5-lts.2. | **Lokal/source.** Ini relevan untuk validasi dan staging upload. `backend/package.json:10–15`, `backend/package-lock.json:834–840`. |
| PostgreSQL | `psql`, `pg_dump`, dan `pg_restore` melaporkan 17.11 dari Homebrew. | **Klien lokal.** Versi server, nama database, target dan status layanan belum dikonfirmasi. Keberadaan klien tidak membuktikan ada server development yang aman diakses. |
| Cara development dijalankan | Vite mem-proxy `/api` dan `/uploads` ke backend lokal port 3001. Root dev menjalankan frontend dan tersedia skrip backend terpisah. File `backend/.env` dan `frontend/.env` ada. | **Source dan keberadaan file lokal.** Nilai aktif serta target database tidak diperiksa. `frontend/vite.config.js:13–19`, `package.json:6–14`, `backend/server.js:12–13`. |
| Environment backend | dotenv dipanggil saat startup dan pada modul database. `NODE_ENV` mengubah tautan pada halaman status dan menentukan apakah `listen` dijalankan saat mode test. Environment Node dan mode Vite berpengaruh pada aplikasi, sedangkan klasifikasi database memerlukan bukti target terpisah. | **Source.** `backend/server.js:1–10,118,133–139`, `backend/config/db.js:1–10`. Tidak ada konfirmasi mode runtime aktual. |
| Koneksi dan pool | Satu `pg.Pool` diekspor. Properti host, port, database, user dan password dibaca dari `DB_*`. Di konstruktor tidak terlihat konfigurasi eksplisit TLS, `max`, timeout, atau `search_path`. Callback probe tidak menerima dan me-release client sukses. | **Source.** Probe tersebut berpotensi menahan satu slot pool. Health hanya memeriksa respons Express. Grant efektif, connection limit, TLS dan parameter server belum diketahui. `backend/config/db.js:1–20`, `backend/server.js:125–139`. |
| Deployment | README mencontohkan VPS Ubuntu/Debian, Nginx, PM2 atau systemd, build statis dan SPA fallback. Proxy contoh meneruskan upload dengan batas `12m`. `frontend/vercel.json` mendeklarasikan service/rewrite API, dengan catch-all frontend dan tanpa rewrite upload eksplisit. | **Dokumentasi/source.** Host aktif, proxy efektif, jumlah replika, root volume, izin service user, URL/prefix serta flag build produksi belum diverifikasi. `README.md:143–165,172–194,216–232`, `frontend/vercel.json:1–32`. |
| `node-pg-migrate` | Belum tercantum di manifest/lock backend dan tidak teresolusi saat audit. Referensi v9.0.0 melaporkan Node ≥20.11, PostgreSQL ≥13, rentang peer pg yang mencakup v8, dan paket ESM. | **Evaluasi dokumen.** CLI/job release terpisah cocok secara konsep dengan backend CommonJS. Pin rilis stabil setelah menguji versi server, runtime job, dependensi transitif, lock dan transaksi. Versi kandidat adalah acuan evaluasi, belum merupakan keputusan instalasi. `backend/package.json:5–19`, `CMP_DATABASE_BLUEPRINT_V2.md:319–324`. [Prasyarat runner v9.0.0](https://github.com/salsita/node-pg-migrate/blob/v9.0.0/README.md#preconditions) · [Manifest runner v9.0.0](https://github.com/salsita/node-pg-migrate/blob/v9.0.0/package.json). |

## 3. Actual database schema

**Status seluruh pemeriksaan server PostgreSQL: pending verification.** Tidak ada database name aktual, hasil `SHOW`, output katalog, atau hitungan record dari koneksi. Lokasi workspace dan template README belum cukup untuk mengotorisasi koneksi. Nama `public.projects` diperoleh dari DDL README, sementara seed dan controller memakai `projects` tanpa nama schema. Resolusi bergantung pada `search_path` koneksi aktual. `README.md:75–94`, `backend/seed.js:135–146`, `backend/controllers/projectsController.js:8–30,45–50,63–82,94–99`.

| Kolom `projects` yang dideklarasikan | Tipe, constraints, default pada DDL repo | Catatan audit aktual yang tertunda |
| --- | --- | --- |
| `id` | `SERIAL PRIMARY KEY`. PK unik, wajib, dengan sequence dan default yang dibuat oleh `SERIAL`. | Cek tipe, nama/ownership/privilege sequence, default aktual dan high-water mark. |
| `category` | `VARCHAR(100) NOT NULL`. | Cek blank, whitespace, label setara beda kapitalisasi, serta label yang dipakai frontend. |
| `title` | `VARCHAR(255) NOT NULL`. | Cek blank dan kelompok kemungkinan duplikat tanpa mengeluarkan nilai record. |
| `description` | `TEXT`, nullable. | Bedakan NULL dari string kosong dalam DTO. |
| `tag` | `VARCHAR(100)`, nullable. | Hitung perbedaan terhadap kategori. UI aktif menyamakan keduanya, tetapi API menerima keduanya. `frontend/src/components/admin/ProjectFormModal.jsx:95–111`. |
| `images` | `JSONB DEFAULT '[]'::jsonb`, nullable. | Bedakan SQL NULL, JSON null, array kosong, array valid, JSON non-array, item non-string dan path hilang. |
| `created_at` | `TIMESTAMPTZ DEFAULT NOW()`, nullable. | Cek NULL dan timestamp sama ketika membandingkan urutan publik. |
| `updated_at` | `TIMESTAMPTZ DEFAULT NOW()`, nullable. Controller mengisinya saat update. | Cek NULL, timestamp di luar ekspektasi, dan trigger produksi. `backend/controllers/projectsController.js:65–82`. |

DDL yang ditemukan tidak menunjukkan FK, CHECK, indeks tambahan atau unique constraint di luar PK. Indeks PK merupakan konsekuensi schema yang dideklarasikan. Belum ada bukti apakah instalasi aktual pernah ditambah tabel, constraint, kolom, trigger, atau index lain. `backend/seed.js:135–146`, `README.md:81–92`.

### Protokol lanjutan setelah target disetujui

1. Gunakan koneksi audit terpisah dengan role least-privilege yang sudah tersedia dan target yang dikonfirmasi. Jangan mengimpor modul `config/db.js` atau start server untuk menguji koneksi. Keduanya memiliki efek samping koneksi, dan proses startup juga mengimpor controller yang dapat membuat direktori. `backend/config/db.js:12–20`, `backend/server.js:6–10`, `backend/controllers/uploadController.js:4–5`.
2. Terapkan timeout koneksi singkat, `statement_timeout` awal 5 detik dan `lock_timeout` awal 1 detik melalui konfigurasi koneksi sesi audit. Mulai transaksi `BEGIN ISOLATION LEVEL REPEATABLE READ READ ONLY`. Konfirmasi `SHOW transaction_read_only`, lalu gunakan SELECT/SHOW dan akhiri transaksi setelah pemeriksaan singkat. Pisahkan hitungan besar agar tidak menahan snapshot lama. Bila timeout, catat tabel sebagai belum dihitung dan jadwalkan pemeriksaan terkontrol pada staging/replica yang diotorisasi.
3. Simpan output audit hanya sebagai metadata dan agregat. Tampilkan nama database yang disetujui, role yang dapat disamarkan, dan ekspresi default/check yang telah ditinjau untuk memastikan tidak mengandung nilai sensitif. Jangan menampilkan path eksternal mentah bila mengandung informasi akses.

| Objek audit aktual | Pemeriksaan berikutnya, seluruhnya pending |
| --- | --- |
| Identitas koneksi, versi dan schema | `SELECT current_database(), current_schema(), current_schemas(true)` dan `SHOW server_version`, `SHOW search_path`. Cocokkan dengan target yang disetujui. Inventaris schema dan objek dari `pg_namespace` serta `pg_class`, dengan kategori objek dan pengecualian schema sistem yang dicatat. |
| Tabel dan kolom | `information_schema.tables` dan `information_schema.columns` untuk objek aplikasi pada semua schema yang relevan. Cocokkan tipe, nullability, identity, default, trigger, view, dan kolom tambahan yang dapat terbawa lewat `SELECT *`. |
| Keys, CHECK, index dan sequence | Periksa `pg_constraint` dengan definisi constraint yang disanitasi, `pg_indexes` dan katalog index untuk validitas, serta `pg_sequences` dan dependensi ownership sequence. Cek posisi sequence terhadap ID maksimum tanpa memanggil `nextval`. |
| Grant | `information_schema.table_privileges` dan pemeriksaan `has_schema_privilege`, `has_table_privilege`, `has_sequence_privilege` untuk role relevan yang disetujui. Bedakan izin baca role audit, DML aplikasi, dan DDL migrator. Grant yang terlihat dari role terbatas dapat tidak lengkap. |
| Count dan anomali | Jalankan COUNT per tabel aplikasi dengan timeout. Hitung null/blank, duplicate kelompok judul/kategori, status ilegal, orphan FK jika ada, serta tipe/elemen `images`. Untuk missing file, bandingkan daftar path internal yang dilindungi dengan inventory storage pada snapshot yang sama. Publikasikan hanya jumlah dan contoh anonim. |

## 4. Existing data inventory

| Domain | Pemilik saat ini | Inventaris terverifikasi dan batas |
| --- | --- | --- |
| Proyek managed | PostgreSQL menurut controller. | Format ID integer pada DDL. Row count, isi, duplikat, kategori, path media dan kualitas data **pending verification**. Admin memuat data dari API. `backend/controllers/projectsController.js:8–107`, `frontend/src/pages/Admin.jsx:117–182`. |
| Proyek curated | Bundle frontend. | **Lokal:** 7 objek, 7 ID string `cmp-N` unik, 4 kategori berbeda, 32 link foto proyek unik. Tidak ada judul duplikat setelah trim/casefold. `scope` merupakan string kosong di 7 objek. Judul, kategori, client dan deskripsi terisi. `frontend/src/components/cmp/content.json:47–192`. |
| Seed demo | Array fixture dan aset yang ingin disalin oleh `backend/seed.js`. | **Source:** 10 proyek demo, 20 nama gambar unik. Tidak ada padanan judul exact setelah trim/casefold dengan curated. Ini bukan audit isi tabel managed. Seluruh 20 nama ada di folder uploads lokal, tetapi absen pada direktori sumber copy yang dideklarasikan seed. Jangan pakai seed sebagai importer. `backend/seed.js:12–23,26–128,149–171`. |
| Pesan | JSON lokal melalui controller. | **Lokal:** snapshot berupa array kosong. **Source:** ID string berprefix `msg_` dengan timestamp dan angka acak. Arsip diwakili field `archived_at`. Kualitas isi dan tabrakan ID pada runtime/produksi belum diketahui. `backend/data/messages.json:1`, `backend/controllers/messagesController.js:43–69,71–103`. |
| Settings dan appearance | File legacy serta default frontend/backend. | **Lokal:** dua grup settings, nol override teks appearance, empat override foto. Nilai efektif mengikuti mode build dan prioritas. `backend/data/settings.json:1–20`, `backend/data/appearance.json:1–9`, `frontend/src/components/cmp/Sections.jsx:96–108`. |
| Akun dan sesi | Environment/file lokal, token signed dan localStorage. | **Source:** satu konfigurasi admin, tanpa lookup user/session ke PostgreSQL di jalur auth. Jumlah akun, sesi aktif dan metode login di deployment harus dikonfirmasi tanpa membaca kredensial. `backend/controllers/authController.js:5–25,32–105,108–189`, `backend/middleware/auth.js:8–41,47–62`, `frontend/src/hooks/useAdminSession.js:207–229`. |
| Konten bisnis hardcoded | Section JSX, utility default, dan bundle. | **Source:** misi, copy About/Vision, fakta profil, langkah layanan dan copy lain punya sumber terkait layout. Pisahkan teks bisnis dan referensi foto dari ikon, CSS, urutan presentasional dan logika animasi saat impor. `frontend/src/components/cmp/Sections.jsx:10–33,114–175`, `frontend/src/components/cmp/Solutions.jsx:7–56,121–190`, `frontend/src/utils/websiteSettings.js:6–44`. |

## 5. Legacy storage audit

```mermaid
flowchart LR
    Default["Default frontend"] --> Mix["Komposisi teks situs"]
    Legacy["settings.json · kontak legacy"] -->|"Jika flag aktif dan trio field valid"| Mix
    A["appearance.json · override teks dan foto"] -->|"Prioritas terakhir"| Mix
    Bundle["content.json · proyek curated"] -->|"Default atau fallback"| Portfolio["Portofolio publik"]
    A -->|"Slot foto proyek legacy"| Bundle
    ProjectDB[("PostgreSQL · proyek managed")] -->|"Jika flag aktif dan data lolos pemeriksaan"| Portfolio
    ProjectDB --> Admin["Dashboard admin"]
    Messages["messages.json · inbox dan riwayat"] --> Admin
```

| Sumber | Bentuk, cek lokal, dan konflik yang ditemukan |
| --- | --- |
| `messages.json` | JSON parse berhasil dan array kosong. Belum ada record untuk menilai validitas email, panjang pesan, ID, timestamp, status, atau PII. Controller memeriksa field wajib sebelum trim, dan menerima status truthy tanpa allowlist. Implikasi untuk migrasi adalah staging perlu mengaudit nilai sejarah sebelum mengaktifkan CHECK final. `backend/controllers/messagesController.js:43–58,71–85`. |
| `settings.json` | Dua objek, `hero` dengan 4 field dan `contact` dengan 5 field. Tiga angka hero bertipe integer dan `typewriterPhrases` array. Kontak berupa string. Cek sederhana email, adanya digit telepon dan awalan HTTPS Maps lulus. Alamat dan telepon berbeda dari frontend default dan backend default. Email sama pada ketiga sumber. `mapsUrl` berbeda antara file dan kedua default, tetapi loader legacy publik tidak mengambil Maps. Tahun berdiri pada file sama dengan default backend dan berbeda dari default frontend. Hanya trio alamat/telepon/email dari pengaturan legacy yang masuk komposisi aktif. `backend/data/settings.json:1–20`, `backend/controllers/settingsController.js:4–26,50–58`, `frontend/src/utils/websiteSettings.js:6–16,70–77`. |
| `appearance.json` | Dua objek `text/photos`. Text kosong. Ada 3 slot halaman dan 1 slot portofolio legacy. Empat referensi upload ada dan slot lama menunjuk ID dan indeks dalam bundle. Revisi tidak disimpan di file sebagai field pada snapshot ini. Server menghitung hash isi ketika dibaca. Penggantian file lewat rename menghindari write parsial yang terlihat pembaca, tetapi belum menyediakan compare-and-swap lintas proses. `backend/data/appearance.json:1–9`, `backend/controllers/appearanceController.js:22–64,67–87,99–110`. |
| `content.json` | Objek `assets/projects`. Ada 43 entri peta aset `/cmp/`, seluruhnya memiliki file lokal. Semua 32 referensi foto proyek tersedia. `scope` kosong perlu dipertahankan dalam pemetaan DTO sampai nilai editorial diputuskan. Dua sumber portofolio tidak boleh digabung berdasarkan kemiripan label/foto saja. `frontend/src/components/cmp/content.json:1–192`, `frontend/src/utils/websiteSettings.js:46–55`. |
| Seluruh JSON yang diperiksa | Keempat file lolos parsing dan tidak ditemukan duplicate key objek. Pesan dan settings berada di daftar file Git. Appearance diabaikan Git. Simpan cadangan file runtime terpisah dari checkout karena Git tidak memberikan snapshot konsisten untuk DB, JSON dan file. `.gitignore:19–26`, `README.md:110–117,149–161`. |

**Contoh tanpa nilai sensitif.** Bila alamat dari settings lokal berbeda dari default bundle, build yang mengaktifkan legacy contact dapat memakai alamat settings. Build tanpa flag tetap memakai default. Karena snapshot appearance lokal tidak punya override teks, perbedaan ini tetap berpengaruh. Penetapan nilai profil kanonik perlu review bisnis. Untuk nilai `mapsUrl`, perbedaan di settings lama tidak menimbulkan efek yang sama karena loader aktif mengecualikannya.

## 6. Media storage audit

| Pemeriksaan | Hasil lokal | Batas kesimpulan |
| --- | --- | --- |
| Root upload | Backend memakai `backend/uploads/`, disajikan sebagai `/uploads/`. Direktori lokal bukan symlink dan berada pada perangkat filesystem yang sama dengan workspace. Tidak ada subdirektori atau symlink di inventory. `backend/controllers/uploadController.js:4–5`, `backend/server.js:20–21`. | Ketahanan volume terhadap redeploy, reboot atau penggantian host belum terbukti. |
| Jumlah/ukuran | 39 file reguler, 42.974.549 byte (sekitar 41,0 MiB). Terbesar 3.193.790 byte. Nol file kosong dan nol di atas batas backend 10 MiB. | Angka lokal. Batas efektif di proxy produksi dan total per batch belum diuji. `backend/routes/upload.js:17–27`, `README.md:178–194`. |
| Jenis file | Ekstensi terdiri dari 25 PNG, 13 JPG dan 1 JPEG. Header isi menunjukkan 25 PNG dan 14 JPEG, tanpa mismatch jenis terhadap ekstensi. | Pembacaan magic bytes tidak membuktikan seluruh gambar bisa didekode. Metode ini tidak membaca metadata foto untuk pelaporan. |
| Referensi appearance | 4 referensi path unggahan, 4 file ditemukan, 0 missing, dan 4 checksum unik dalam subset ini. | Hanya snapshot appearance lokal. Diperlukan snapshot produksi untuk menilai kondisi rilis. `backend/data/appearance.json:1–9`. |
| Referensi proyek dan aset | 32 referensi foto curated semuanya ditemukan di `frontend/public/cmp`. 43 entri peta aset tersedia. 11 path literal unik dari source aktif yang dicek juga tersedia. 20 gambar demo yang disebut seed ada di uploads. | Foto curated bukan bukti untuk kolom `projects.images` dari database. Daftar path managed belum diakses. `frontend/src/components/cmp/content.json:1–192`, `frontend/src/components/cmp/Sections.jsx:114–175`, `frontend/src/components/cmp/Solutions.jsx:7–56`, `backend/seed.js:26–128`. |
| Orphan dan missing | 35 file tidak dirujuk appearance lokal. Dari jumlah itu, 20 disebut fixture seed, sehingga 15 tidak terlihat pada kedua sumber tersebut. | **Jumlah orphan belum dapat dipastikan.** Managed projects, klien luar, link publik langsung, dan snapshot produksi belum diinventarisasi. Jangan hapus file berdasarkan hitungan ini. |
| Duplikasi checksum | Dua kelompok SHA-256 identik, masing-masing 2 file. Empat path terlibat, dengan 2 salinan tambahan relatif terhadap jumlah konten unik. | Checksum identik tidak berarti URL atau referensi dapat digabung. Tidak ada path mentah maupun hash yang ditampilkan. |
| Permission dan pengelolaan | Mode direktori upload `0700`. Dari 39 file, 26 bermode `0700`, 13 bermode `0644`. Proses audit lokal melaporkan akses baca/tulis/traverse pada direktori tanpa uji tulis. 39 path unggahan juga terdaftar di Git. | Mode lokal belum membuktikan izin user Node/Nginx atau ACL di server. Deploy perlu memisahkan data runtime dari checkout jika volume persisten tersedia. `README.md:149–163`. |

**Potensi storage persisten.** Jika deployment aktual satu backend pada VPS dengan volume persisten, rekomendasi V2 adalah root di luar checkout dan direktori rilis, dengan staging serta final pada filesystem yang sama. Verifikasi izin, durabilitas rename, mount identity, kapasitas, mekanisme backup dan siapa yang melayani `/uploads/` sebelum menentukan path. Bila backend berjalan pada filesystem ephemeral atau beberapa host, audit volume bersama dan konsistensi path lebih dulu. Source hanya membuktikan penggunaan disk yang relatif ke backend. `CMP_DATABASE_BLUEPRINT_V2.md:213–267`, `backend/controllers/uploadController.js:1–5`, `README.md:143–165`.

## 7. Current ERD

Diagram menggambarkan DDL repositori yang ditemukan. **ERD aktual dari katalog PostgreSQL masih pending.** Tidak ada garis FK karena DDL repositori belum mendeklarasikannya. Link gambar lama berupa nilai string di JSON dan path ke file, sebagaimana terlihat pada diagram alur legacy.

```mermaid
erDiagram
    PROJECTS {
        serial id PK
        varchar category "100 chars, NOT NULL"
        varchar title "255 chars, NOT NULL"
        text description "nullable"
        varchar tag "100 chars, nullable"
        jsonb images "empty array default, nullable"
        timestamptz created_at "now default, nullable"
        timestamptz updated_at "now default, nullable"
    }
```

Sumber DDL dan rute data. `backend/seed.js:135–146`, `README.md:81–92`, `backend/controllers/projectsController.js:8–107`.

## 8. Comparison with Blueprint V2

Kondisi saat ini di kolom pertama berasal dari source atau file lokal. Keberadaan tabel aktual selain baseline DDL belum dapat disimpulkan. Target dan kolom transisi bersumber dari `CMP_DATABASE_BLUEPRINT_V2.md:41–197,199–211`.

| Objek | Current state dan data source | Target V2 | Dependensi migrasi | Potensi konflik | Risiko | Required verification |
| --- | --- | --- | --- | --- | --- | --- |
| `cmp` schema | README memakai `public.projects`, query dan seed tanpa schema. `README.md:81–92`, `backend/controllers/projectsController.js:8–26`. | Schema bisnis khusus, query baru qualified. | Inventaris schema, grant role, dan relasi lintas schema. Deploy expand berlangsung aditif. | Tabel dengan nama sama pada schema berbeda atau search path salah dapat menunjuk data yang berbeda. | Tinggi | `search_path` app/role, objek nyata, role provisioning, dan writer yang mengakses tabel lama. |
| `cmp_ops` schema | Tidak terlihat history runner pada manifest atau schema source. `backend/package.json:5–19`, `backend/seed.js:135–146`. | History `node-pg-migrate` pada schema operasional yang tetap. | Pin versi kompatibel, role DDL khusus, lock dan review versi. | History di schema lain, database berbeda dari yang diharapkan, atau dua runner dengan konfigurasi lock berbeda. | Tinggi | History existing, dukungan versi PostgreSQL/Node, grant DDL, dan lock pada staging. |
| `users` | Admin berasal dari konfigurasi file/environment. `backend/controllers/authController.js:5–25,108–167`. | Akun PostgreSQL dengan hash password, status akun dan role. | Provision identitas melalui operator yang berwenang dan pencocokan akun. | Perbedaan username efektif, aturan case, dan pengaturan yang tidak seragam antar-host. | Tinggi | Sumber akun resmi, perilaku login/profil, kebijakan reset, dan akses terbatas ke alur transisi. |
| `admin_sessions` | Verifikasi token signed dan localStorage. Logout server memberi konfirmasi. `backend/middleware/auth.js:8–62`, `backend/controllers/authController.js:188–189`, `frontend/src/hooks/useAdminSession.js:207–229`. | Sesi DB berisi digest, expiry dan revocation, dengan format Bearer bagi frontend. | FK user, prosedur transisi token/sesi dan mapper JSON auth. | Sesi aktif bisa meminta login ulang. Heartbeat dapat menambah beban DB. | Tinggi | Masa berlaku, format token yang dikonsumsi, rencana re-login dan ukuran beban heartbeat. |
| `categories` | String kategori ada pada proyek managed dan curated. `backend/seed.js:136–145`, `frontend/src/components/cmp/content.json:47–192`. | Label unik dan FK dari proyek. | Profiling exact label, lookup ID dan pemetaan DTO ke string. | Label blank, perbedaan whitespace/case, dan nilai `tag` yang berbeda dari kategori. | Sedang | Count label exact/normalisasi, kebutuhan mempertahankan pemisahan kategori, dan paritas filter. |
| `projects` | Tabel DDL lama serta bundle curated terpisah. `backend/seed.js:135–146`, `frontend/src/components/cmp/Interactive.jsx:188–215`. | Satu katalog dengan status, `published_at`, `sort_order`, versi dan proyeksi sementara. | Kategori, inventaris ID/sequence, media, dan sign-off editorial. | ID bentrok, record salah digabung, draft terpajang, urutan atau visibility berubah. | Tinggi | DTO aktual, row count, ID/sequence, kolom ekstra, flags build dan keputusan per pasangan proyek. |
| `project_images` | `projects.images` JSONB dan array gambar curated. Override lama memakai slot ID+indeks. `backend/controllers/projectsController.js:38–50,59–82`, `frontend/src/utils/websiteSettings.js:46–55`. | Junction `(project_id, position)` dengan FK media dan slot kompatibilitas. | Registry media, resolusi URI, mapping urutan dan kedua bentuk null. | Gambar hilang, status media non-ready, duplikasi path berbeda isi, atau pertukaran posisi. | Tinggi | Profil bentuk JSON, path eksternal, checksum, urutan, dan referensi ke media lama yang belum ditemukan. |
| `messages` | JSON, snapshot lokal kosong. `backend/data/messages.json:1`, `backend/controllers/messagesController.js:43–103`. | Satu tabel pesan dengan status, ID lama, dan timestamp arsip. | Snapshot JSON konsisten, kebijakan PII dan normalisasi status setelah profiling. | ID tabrakan, status nonstandar, timestamp tidak bisa diparse, atau JSON berbeda antar-writer. | Tinggi | Hitungan aktif/arsip aktual, grup ID duplikat, format/status dan aturan retensi. |
| `company_profile` | Informasi dasar frontend, file settings, dan sparse override. `frontend/src/utils/websiteSettings.js:6–16,70–77`, `frontend/src/components/cmp/Sections.jsx:96–108`. | Identitas, kontak dan fakta kanonik. | Verifikasi build aktif, precedence per mode dan keputusan pemilik konten. | Konflik alamat, telepon, Maps dan tahun berdiri. Flatten terlalu dini dapat mengubah hasil reset. | Tinggi | Nilai efektif per deployment/mode yang disetujui serta baseline reset, tanpa menyebarkan data sensitif. |
| `page_sections` | Copy misi, About, Vision dan layanan tertanam di JSX dan util. `frontend/src/components/cmp/Sections.jsx:10–33,114–175`, `frontend/src/components/cmp/Solutions.jsx:7–56,121–190`. | JSONB berversi dengan validator per section. | Inventaris copy bisnis dan fixtures render, pemisahan data presentasional. | Field ganda dengan profil, kehilangan line break/urutan, atau schema version tidak dipahami renderer. | Sedang | Snapshot build yang dipublikasikan dan paritas render. |
| `website_settings` | JSON hero/contact, feature flag build dan revisi dari hash appearance. `backend/controllers/settingsController.js:28–58`, `backend/controllers/appearanceController.js:67–87`, `frontend/src/utils/websiteSettings.js:4`. | Konfigurasi kanonik, versi konten dan compatibility layers sementara. | Preserve kontrak legacy, transaksi singleton dan keputusan penghentian flag/layer. | Shallow merge berubah, editor basi menyimpan revisi lama, atau flag kontak ikut berubah saat unifikasi. | Tinggi | Pemanggil API legacy, build flag efektif, dan respons 409/revisi awal pada rehearsal. |
| `section_media` | Slot foto appearance dan asset path default dari frontend. `backend/controllers/appearanceController.js:6–7,22–64`, `frontend/src/utils/websiteSettings.js:21–44`. | Relasi section–slot–media serta overlay legacy sementara. | Import dasar dan override, policy reset, registry media dan DTO path. | Reset menghilangkan foto dasar, slot lama tidak dikenal, atau file sudah dihapus oleh editor proyek. | Tinggi | Daftar slot aktual, padanan key/indeks, fallback gambar dan storage path. |
| `media` | File upload lokal dan path publik, tanpa registry pada jalur aktif. `backend/server.js:20–21`, `backend/controllers/uploadController.js:4–39`. | Registry metadata PostgreSQL dengan bytes pada volume persisten. | Inventory referensi lengkap, checksum, permission, backup koordinasi, provisi volume yang disetujui. | Collision URL, file orphan/missing, race publish–delete, volume berbeda per host. | Tinggi | Host/volume aktif, katalog referensi, path lama, checksum, lifecycle staged/ready/deleting, dan restore. |
| `audit_logs` | Ada log operasional di beberapa controller. DDL audit tidak terlihat dalam repo. `backend/controllers/authController.js:179–184`, `backend/controllers/appearanceController.js:94–96,111–114`, `backend/seed.js:135–146`. | Audit append-only untuk aktivitas penting. | Identitas actor, request ID, event yang disetujui dan transaksi bersama mutasi. | Payload log menangkap PII/rahasia atau peristiwa audit terlewat saat rollback. | Sedang | Kebijakan retensi, siapa yang dapat membaca log, dan daftar field aman. |

### Constraints, index, kontrak dan transaksi

| Aspek | Gap dan pemeriksaan |
| --- | --- |
| Constraint dan index | Terapkan FK kategori/media setelah profiling path dan label. Tambah PK posisi foto, unique storage key/public path, CHECK status/versi, dan index untuk query inbox, feed serta referensi media. Tambah secara aditif dan ukur data staging. Unknown constraint/index aktual diperoleh lewat katalog sebelum DDL direncanakan. `CMP_DATABASE_BLUEPRINT_V2.md:166–197`. |
| Kontrak API | `SELECT *` berpotensi mengeluarkan kolom tambahan. Baseline perlu mencatat shape, tipe ID, sort NULL/tie, array kosong, auth alias, `no-store`, dan media GET/HEAD. Pastikan mapper tetap mengirim label kategori dan array path. `backend/controllers/projectsController.js:8–30,45–52`, `backend/server.js:20–29`, `backend/controllers/messagesController.js:27–40`. |
| Optimistic concurrency | Update proyek mengubah `updated_at` tanpa cek versi. Appearance sudah memeriksa revisi tetapi compare dan write file terpisah. Di target, gunakan atomik check-and-update dengan versi proyek untuk klien baru, serta lock singleton/cek revisi untuk appearance. Klien lama tanpa precondition masih dapat menimpa edit. `backend/controllers/projectsController.js:59–90`, `backend/controllers/appearanceController.js:99–110`, `CMP_DATABASE_BLUEPRINT_V2.md:269–285`. |
| Transaksi | Satu client pg per transaksi untuk project/link/audit, status atau arsip pesan, publish appearance dan revocation sesi. Stage/promote file di luar jaminan ACID database lintas sistem, dengan status registry dan compensating action. Gunakan protokol lock yang sama pada attach dan cleanup. `CMP_DATABASE_BLUEPRINT_V2.md:32–39,225–261`. |

## 9. Migration dependencies

```mermaid
flowchart LR
    Confirm["Konfirmasi target dan otorisasi"] --> Inspect["Verifikasi katalog dan hitungan aktual"]
    Inspect --> Capture["Snapshot konsisten DB, JSON, file, dan build"]
    Capture --> Restore["Restore rehearsal staging"]
    Restore --> Expand["Schema expand dan adapter lama"]
    Expand --> Inbox["Impor pesan dan cocokkan kontrak"]
    Expand --> Account["Provision akun DB dan uji sesi"]
    Expand --> Media["Impor registry dan media"]
    Media --> Catalog["Kategori, proyek, urutan foto"]
    Media --> Website["Profil, pengaturan, section dan slot"]
    Catalog --> Gate{"Paritas dan rollback lulus?"}
    Website --> Gate
    Inbox --> Gate
    Account --> Gate
    Gate -->|"Lulus dan disetujui"| Cutover["Cutover satu writer per domain"]
    Gate -->|"Belum"| Resolve["Rekonsiliasi, perbaiki data, dan ulangi rehearsal"]
```

- **Media adalah dependensi** bagi FK foto proyek dan slot section. Import registry harus merekam path missing dan konflik tanpa dianggap siap publish. Gambar bawaan dan managed yang mirip tetap mempunyai identitas sumber hingga review.
- **Schema precedes backfill.** Tabel dan adapter dibuat secara aditif pada fase yang disetujui. Backfill per domain menggunakan key sumber stabil dan checkpoint. Final identity sequence menunggu freeze writer lama.
- **Business parity precedes contract.** Pertahankan proyeksi managed/curated dan settings legacy sampai build, reset, URL, dan kontrak frontend lulus. Hentikan writer lama setelah alih jalur, lalu arsipkan sumber dengan kebijakan yang disetujui.
- **Pisahkan audit dan implementasi.** Pada fase ini seluruh simpul setelah konfirmasi target adalah rencana. Target staging, manifest, dan database belum disiapkan.

## 10. Risk assessment

Skala risiko adalah penilaian audit berdasarkan dampak potensial dan ketidakpastian, tanpa angka probabilitas yang belum terukur.

| Risiko | Dasar | Level | Mitigasi atau gate |
| --- | --- | --- | --- |
| Salah target koneksi atau sumber resmi | Environment database belum diklasifikasikan. Mode Node/Vite tidak mengikat target DB. | Kritis | Konfirmasi instance/environment dan scope izin secara eksplisit sebelum koneksi. Gunakan role audit khusus. |
| Snapshot DB/file tidak sinkron | Referensi disimpan terpisah dari file. Pesan dan settings memiliki writer file sendiri. `backend/controllers/uploadController.js:13–39`, `backend/controllers/messagesController.js:17–24`. | Tinggi | Snapshot pasangan pada batas write yang konsisten, rekonsiliasi checksum sampai restore lulus. |
| Kehilangan gambar akibat race, orphans atau cleanup prematur | Form proyek menghapus file sebelum simpan. Ada checksum identik dan link managed belum diketahui. `frontend/src/components/admin/ProjectFormModal.jsx:52–93`. | Tinggi | Cleanup dry-run dan pemeriksaan seluruh referensi. Retain URL dan source lama. Aktifkan lock registry setelah rehearsal. |
| Lost update atau pesan hilang | Read-modify-write JSON menggunakan file penuh. Beberapa proses dapat membaca versi sama. Proyek memakai update tanpa optimistic version. `backend/controllers/messagesController.js:17–24,71–102`, `backend/controllers/projectsController.js:59–90`. | Tinggi | Satu writer saat cutover, transaksi SQL per perubahan, compare revision/ETag pada kontrak yang mendukungnya. |
| Preferensi publik berubah | Tiga sumber kontak/override dan dua proyeksi portofolio. Konflik default vs file terbukti lokal. | Tinggi | Verifikasi build aktif, nilai efektif dan mapping editorial. Uji array kosong, fallback, serta reset. |
| Backup tidak dapat dipakai atau rollback membuang write baru | Restore pasangan dan kesetaraan staging belum diuji. | Kritis | Restore rehearsal dengan manifest dan simulasi cutover diikuti write baru. Rollback aplikasi tetap membaca target DB/volume terbaru. |
| Perubahan kontrak tak disengaja | `SELECT *`, envelope berbeda antarrute dan operasi hapus yang punya semantik khusus. `backend/controllers/projectsController.js:8–34`, `backend/routes/messages.js:10–11`, `backend/controllers/uploadController.js:24–39`. | Tinggi | Rekam contract fixtures pada staging dan validasi pemanggil luar sebelum perubahan visibilitas, error atau response. |
| Runner atau grant berbeda dari staging | Runtime server dan role deployment belum diketahui. | Tinggi | Pin runner/Node/pg yang lulus staging, uji migration lock dan least-privilege. Batasi role aplikasi dari DDL. |
| Reset demo menimpa data | Seed memanggil penghapusan isi tabel sebelum insert demo. Sumber copy gambar seed tidak lengkap di tempat yang diharapkan secara lokal. `backend/seed.js:12–23,149–171`. | Tinggi | Perlakukan seed sebagai fixture historis. Gunakan importer terpisah, idempotent dan berotorisasi setelah review. |

## 11. Backup and staging plan

**Rencana saja.** Command di bawah bersifat contoh untuk fase terpisah setelah persetujuan. Tidak ada backup, restore, provisioning, atau migration yang dijalankan pada audit ini.

1. Tentukan scope database, runtime JSON, direktori file, bundle/source build aktif, dan writer yang harus dihentikan sementara. Gunakan role backup yang telah disetujui. Untuk snapshot yang mencakup filesystem, drain write proyek/pesan/appearance/upload dan jadwal cleanup. Ambil dump serta salinan file pada batas konsisten. Jika backup diambil dari snapshot storage, dokumentasikan bagaimana titik data PostgreSQL dan filesystem diselaraskan.
2. Simpan artefak dalam direktori privat, dengan manifest yang merekam ID backup bersama, waktu/sumber yang disetujui, versi aplikasi/schema/tool, jumlah tabel dan file, total bytes, hash artefak, serta inventaris path+checksum dalam manifest terbatas. Catat backup untuk masing-masing JSON, snapshot bundle yang dibaca publik, dan file upload. Simpan grant/role yang diperlukan sebagai dokumentasi terbatas untuk staging. File environment dan rahasia melalui prosedur secret backup terpisah. Dump dan JSON bisa memuat PII sehingga akses, enkripsi, dan retensi mengikuti kebijakan yang disetujui.
3. Gunakan `pg_dump` yang mendukung major server sumber. Dump pada satu database memberi snapshot konsisten di dalam database, sehingga writer file tetap perlu dikoordinasikan. Profil koneksi bernama menghindari connection string sensitif pada command yang dibagikan. `pg_dump` database tunggal tidak mencakup semua objek global cluster. [Dokumentasi PostgreSQL pg_dump](https://www.postgresql.org/docs/current/app-pgdump.html).
4. Restore ke database staging kosong yang sudah disediakan dan dikonfirmasi **berbeda dari sumber**. Isolasi storage root, DNS, konfigurasi auth dan jalur outbound. Periksa daftar isi/SQL arsip tepercaya secara terbatas sebelum restore. Terapkan grant staging yang sesuai tanpa memberi akses produksi. Validasi checksum artefak sebelum restore DB/file. [Dokumentasi PostgreSQL pg_restore](https://www.postgresql.org/docs/current/app-pgrestore.html).

### Contoh command untuk operator berwenang

Gunakan path absolut yang ditetapkan operator. `CMP_BACKUP_DIR` adalah direktori backup privat yang telah disediakan. `CMP_LEGACY_DATA_ROOT` dan `CMP_UPLOADS_ROOT` telah diverifikasi untuk deployment sumber. Nama service di bawah adalah placeholder lokal. Command restore membuka write **hanya pada database staging yang telah diotorisasi**. Pemeriksaan terpisah terhadap host, port, nama database, hak akses, dan mount staging wajib dilakukan sebelum command restore.

```sh
# Contoh setelah izin backup diberikan dan writer yang relevan di-freeze.
umask 077
PGSERVICE=cmp-approved-source pg_dump --format=custom --no-password \
  --file="$CMP_BACKUP_DIR/postgres.dump"
tar -C "$CMP_LEGACY_DATA_ROOT" -cf "$CMP_BACKUP_DIR/legacy-data.tar" .
tar -C "$CMP_UPLOADS_ROOT" -cf "$CMP_BACKUP_DIR/uploads.tar" .
(
  cd "$CMP_BACKUP_DIR" &&
  shasum -a 256 postgres.dump legacy-data.tar uploads.tar > SHA256SUMS
)

# Verifikasi artefak setelah verifikasi lokasi dan izin akses staging.
(
  cd "$CMP_BACKUP_DIR" &&
  shasum -a 256 -c SHA256SUMS
)
pg_restore --list "$CMP_BACKUP_DIR/postgres.dump"

# Contoh restore setelah staging kosong dan terisolasi dikonfirmasi.
PGSERVICE=cmp-approved-staging pg_restore --exit-on-error --single-transaction \
  --no-owner --no-privileges --no-password \
  --dbname='service=cmp-approved-staging' "$CMP_BACKUP_DIR/postgres.dump"
tar -C "$CMP_STAGING_LEGACY_ROOT" -xf "$CMP_BACKUP_DIR/legacy-data.tar"
tar -C "$CMP_STAGING_UPLOADS_ROOT" -xf "$CMP_BACKUP_DIR/uploads.tar"
```

Pastikan setiap archive hanya berisi scope yang disetujui. Bila direktori data berisi artefak lain, pilih nama file secara eksplisit dan sesuaikan manifest. Pada host yang tidak memiliki `shasum`, gunakan verifier SHA-256 yang tersedia setelah format manifest disepakati. Jangan komit dump, tar, manifest file yang sensitif, atau detail koneksi ke Git.

### Verifikasi restore dan rollback

| Gate | Bukti yang dibutuhkan |
| --- | --- |
| Restore lengkap | Schema fingerprint, constraint dan sequence sesuai baseline. Hitungan record tiap tabel serta inbox/arsip cocok. Checksum file media, jumlah file, root dan permission juga cocok. Simpan waktu restore dan catat kegagalan. |
| Staging aman | Staging memiliki database, volume dan kredensial sendiri. Endpoint keluar dan layanan eksternal tidak menunjuk production. Fixture yang dibagikan disamarkan. |
| Paritas aplikasi | Rute lama, sesi admin, tampilan proyek untuk kedua mode flag, jumlah pesan, revision appearance, dan URL gambar lama lulus. Tar dan dump bukan bukti paritas sebelum app berjalan di staging yang diotorisasi. |
| Rollback sebelum ada write target | Kembali ke release/sumber lama setelah memastikan writer tunggal dan snapshot masih valid. Simpan pekerjaan target untuk analisis. |
| Rollback setelah write target | Freeze write terdampak, lindungi pasangan DB/volume terbaru, catat delta, lalu gunakan build kompatibilitas yang tetap membaca dan menulis ke target atau roll forward. Restore lama dilakukan di staging untuk rekonsiliasi. Jangan menimpa data aktif yang berisi perubahan setelah cutover. `CMP_DATABASE_BLUEPRINT_V2.md:354–371`. |

## 12. Required decisions

1. **Konfirmasi target database.** Tetapkan apakah koneksi aplikasi menunjuk development, staging, atau production. Untuk production, berikan persetujuan eksplisit atas host/cluster yang disetujui, role read-only, scope tabel/schema, dan jendela audit. Jangan kirim kredensial atau connection string ke dokumen.
2. **Tentukan sumber deployment resmi.** Konfirmasi build publik aktif, nilai efektif mode flag melalui jalur yang disetujui, writer per domain, proxy/subdomain aktif, dan area JSON/upload yang dipakai proses.
3. **Setujui penyimpanan target dan pemulihan.** Verifikasi volume persisten, lokasi root, akses Node/Nginx, metode snapshot, grace period cleanup, retensi, serta target waktu dan titik pemulihan.
4. **Tetapkan kebijakan editorial.** Putuskan kontak/fakta kanonik serta padanan proyek managed/curated, ID dan URL yang harus dipertahankan, kategori yang dianggap setara, urutan dan status publikasi.
5. **Tetapkan batas kompatibilitas.** Inventaris pengguna endpoint alias/legacy dan nilai yang tidak standar. Tentukan peluncuran optimistic concurrency, pencabutan sesi, re-login, dan waktu penghentian writer lama.
6. **Setujui ruang lingkup data dan audit log.** Tentukan perlakuan atas payload pesan, media yang tidak ditemukan, duplikat, dan akses backup. Setujui cara melaporkan agregat dan metadata tanpa mengeluarkan PII atau secret.

## 13. Recommended next implementation phase

**Langkah berikutnya adalah menyelesaikan audit koneksi terotorisasi.** Mulai dari target development/staging yang telah dikonfirmasi. Catat schema, grants, count, format data, link media dan perbedaan DDL aktual dalam addendum audit. Bila production diperlukan untuk menentukan sumber resmi, jadwalkan hanya pemeriksaan read-only yang disetujui.

Setelah inventaris aktual tersedia, siapkan rehearsal backup/restore terpisah dan fixtures kontrak pada staging. Hasilnya menjadi masukan untuk rencana expand versi pertama, bukan alasan membuka write produksi. Pilot domain paling terisolasi adalah pesan setelah hitungan dan status snapshot resmi tersedia. Tunda alih proyek/appearance sampai registry media, checksum, volume, dan keputusan kurasi lolos gate. `CMP_DATABASE_BLUEPRINT_V2.md:317–371,387–396`.

## 14. Go/no-go assessment

| Tahap | Keputusan | Kondisi sebelum bisa berlanjut |
| --- | --- | --- |
| Audit source dan inventaris file lokal | **Go · selesai** | Temuan lokal terdokumentasi serta dipisahkan dari asumsi production. |
| Koneksi audit PostgreSQL | **Pending · belum dijalankan** | Klasifikasi target dan izin sesuai scope telah dikonfirmasi. |
| Backup dan rehearsal staging | **No-go pada fase audit ini** | Persetujuan terpisah, target staging terisolasi, dan sumber resmi telah disetujui. |
| Implementasi schema/backfill dan migrasi produksi | **No-go** | Bukti schema/data aktual, backup pasangan dan restore lulus, parity/rollback direhearsal, volume diverifikasi, serta konflik bisnis telah diputuskan. |

Status akhir fase ini adalah audit source dan snapshot lokal selesai, dengan database aktual dan deployment produksi masih **pending verification**.
