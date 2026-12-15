# Audit aksesibilitas CMP berdasarkan WCAG 2.2 AA

**Tanggal:** 14 Desember 2026  
**Lingkungan:** Vite lokal, Chrome headless, konten portofolio bawaan. Dashboard admin diuji dengan respons API tiruan di browser. Perubahan dalam audit ini terbatas pada frontend development.  
**Rujukan:** [WCAG 2.2, W3C](https://www.w3.org/TR/WCAG22/).

## Baseline dan batas identifikasi

Baseline WAVE yang dilaporkan pengguna adalah 0 Errors, 13 Contrast Errors, 6 Redundant Alternative Text, 1 Redundant Link, dan AIM 6,8/10. Ringkasan tersebut tidak mencantumkan elemen, URL pengujian, viewport, atau keadaan komponen. Karena itu, jumlah tersebut digunakan sebagai petunjuk awal. Pemetaan satu per satu memerlukan laporan WAVE yang memuat lokasi elemen. Daftar di bawah mencatat penyebab yang ditemukan dari source dan render lokal.

## Temuan dan perubahan

1. **Teks tombol merah, 1.4.3.** Teks krem `#F5F0E8` di atas merah CTA `#E00000` menghasilkan **4,44:1**, di bawah 4,5:1 untuk teks berukuran normal. Latar CTA menjadi merah `#D70000`, menghasilkan **4,76:1** pada sampel Hero. Token dipakai juga oleh tombol kontak publik. Warna aksen merek tetap dipakai pada ornamen. File `cmp/refinements.css`.
2. **Placeholder dan batas input, 1.4.3 dan 1.4.11.** Placeholder formulir publik memakai warna bawaan yang terlalu dekat dengan permukaan terang. Sampel sebelum perubahan sekitar **3,70–3,90:1**. Placeholder publik kini `#595D70` dan sampel ponsel mencapai **5,94:1**. Batas input publik `#7D8294` terhadap isi `#F8F4EE` sekitar **3,49:1**. Placeholder dan batas login juga digelapkan. File `cmp/refinements.css`, `admin/LoginPortal.jsx`.
3. **Teks di atas foto dan gradasi, 1.4.3.** Latar diukur dari piksel hasil render, dengan isi teks dibuat transparan selama pengambilan sampel. Luminans warna teks dibandingkan dengan piksel latar pada kotak teks. Pada fixture 1280 dan 390 px, minimum yang diukur untuk potongan headline Hero **13,14:1**, eyebrow Hero **12,88:1**, dan paragraf About Us **8,62:1**. Latar dan overlay ini dipertahankan. Beberapa nilai sangat rendah pada tangkapan halaman penuh desktop di area navigasi dan kontrol belum dapat diatribusikan secara andal berdasarkan metode sampling kotak teks. Nilai itu tidak digunakan untuk menyatakan gagal atau lulus, dan perlu diuji lagi per elemen dengan laporan WAVE yang lengkap serta aset CMS aktual.
4. **Deskripsi gambar berulang, 1.1.1.** Enam foto tahap layanan memakai judul tahap sebagai alt, sementara judul yang sama sudah dibaca dari heading dan label panel. Foto ilustratif tersebut tetap tampil dengan alt kosong. Thumbnail kartu proyek juga mengulang judul proyek. Alt pada foto aktif di galeri tetap tersedia. Logo footer mengulang nama perusahaan di teks sebelahnya, sedangkan tautan logo header mendapat nama dari pengaturan logo dan label Beranda. File `cmp/Solutions.jsx`, `cmp/Interactive.jsx`, `cmp/CMPPublicSite.jsx`.
5. **Tautan dan landmark footer, 2.4.4 dan 2.4.6.** Dua tautan bersebelahan sama-sama menuju `#contact`. Kedua baris teks dan tujuannya dipertahankan dalam satu target dan satu perhentian Tab. Dua landmark navigasi footer diberi nama sesuai kelompoknya. File `cmp/CMPPublicSite.jsx`, `cmp/refinements.css`.
6. **Fokus keyboard, 2.1.1, 2.1.2, 2.4.1, 2.4.3, 2.4.7, 2.4.11.** Skip link kini mempunyai target main yang dapat menerima fokus. Indikator fokus dua warna untuk komponen publik bekerja pada permukaan terang dan gelap, dengan warna sistem di forced colors. Dialog admin sebelumnya memakai overlay visual tanpa siklus fokus bawaan. Dialog kini menerima fokus saat dibuka, membungkus Tab dan Shift+Tab, mendukung Escape, dan mengembalikan fokus ke pemicu yang masih tersedia. Galeri proyek tetap memakai fokus dialog native. File `cmp/Sections.jsx`, `cmp/refinements.css`, `hooks/useMotionDismiss.js`, `admin/ConfirmDialog.jsx`, `admin/ProfileConfigModal.jsx`, `admin/ProjectFormModal.jsx`, `admin/WebsiteSettingsModal.jsx`, `admin/ImageCropModal.jsx`.
7. **Ukuran target, 2.5.8.** Tautan kontak dan footer diberi ukuran minimum 24 px. Pengukuran kotak elemen publik di 1280 dan 390 px menemukan tombol teks View Project Details sekitar 146 × 21 px. Pseudo-elemen tombol sudah menutupi seluruh kartu sebagai area klik. Tombol tampilkan password memperoleh lebar minimum 36 px. File `cmp/refinements.css`, `admin/LoginPortal.jsx`.
8. **Gerakan seret, 2.5.7.** Pan gambar sebelumnya memerlukan drag. Slider horizontal dan vertikal bisa digunakan dengan keyboard atau dengan menekan posisi pada track, serta memakai batas pan yang sama dengan drag. Kontrol zoom, crop, preview, dan drag tetap tersedia. File `admin/ImageCropModal.jsx`.
9. **Judul, bahasa, dan nama kontrol, 2.4.2, 3.1.1, 4.1.2.** Rute admin dan login sekarang menyetel judul admin dan bahasa utama Indonesia. Label login terhubung ke input, autocomplete mendukung pengelola kata sandi, dan tombol ikon menampilkan nama aksi. Dialog konfirmasi, profil, dan proyek mendapat role dan nama dari heading. Tombol paginasi proyek menyebut nomor halaman. File `App.jsx`, `admin/LoginPortal.jsx`, `admin/ConfirmDialog.jsx`, `admin/ProfileConfigModal.jsx`, `admin/ProjectFormModal.jsx`, `cmp/Interactive.jsx`.

Path komponen di atas relatif ke `frontend/src/components/`, sedangkan `App.jsx` dan `hooks/` relatif ke `frontend/src/`.

## Hasil dan cakupan validasi

- Chrome development mengonfirmasi skip link pertama di urutan Tab dan pemindahan fokus ke main. Enter membuka galeri proyek, Escape menutup galeri dan memulihkan fokus. Pada menu mobile, Enter membuka menu dan Escape mengembalikan fokus ke tombol menu.
- Di dashboard dengan data uji, dialog Konten Website memindahkan fokus ke tombol tutup. Shift+Tab dan Tab membungkus urutan fokus. Escape menutup dialog dan mengembalikan fokus ke pemicu.
- Halaman publik pada lebar 320 CSS px tidak menambah scroll horizontal pada dokumen. Tab layanan tetap berada di area gulir komponennya. Sampel rasio warna memakai mode reduced motion supaya tangkapan tidak bertepatan dengan animasi masuk.
- Build produksi lokal, ESLint pada file JavaScript yang disentuh, dan `git diff --check` lulus.
- Belum ada pengulangan WAVE untuk skor AIM baru. Belum diuji dengan pembaca layar, data CMS produksi, dan seluruh skenario admin serta fokus yang berpotensi tertutup pada setiap breakpoint. Rasio di atas berlaku pada elemen dan keadaan yang disampel. Audit ini tidak menyatakan konformitas WCAG 2.2 AA untuk keseluruhan situs.

## Audit lanjutan pada localhost:5174

### Hasil WAVE yang dilaporkan

- Sebelum perbaikan awal: 0 Errors, 13 Contrast Errors, 7 Alerts, AIM 6,8/10.
- Pengujian ulang pengguna: 0 Errors, 17 Contrast Errors, 1 Redundant Link, AIM 6,7/10.
- Daftar elemen dari panel Details WAVE belum tersedia. Audit ini mereproduksi tiga kegagalan kontras stabil dan satu pembacaan saat animasi masih berjalan. Tidak ada dasar untuk mengatribusikan semua 17 penanda ke elemen tertentu atau menghitung skor WAVE baru.

### Metode pengukuran render

Chrome headless pada profil terpisah membuka `http://localhost:5174/`. Untuk perbandingan utama, gunakan viewport **1280 × 900 CSS px**, skala viewport 1, DPR 1, tujuh proyek, dan enam logo klien. Pengukuran dilakukan terpisah pada `no-preference` dan `reduce`. Di setiap posisi scroll, ambil screenshot viewport dengan teks, lalu screenshot latar pada posisi sama dengan isi teks transparan hanya selama pengukuran. Bandingkan piksel yang berubah untuk membatasi pengambilan sampel ke area glyph dan baca warna piksel dari tangkapan latar. Hitung kontras luminans relatif terhadap foreground computed, dengan memperhitungkan opacity elemen dan leluhur. Angka di bawah adalah minimum sampel yang ditemukan, bukan warna rata-rata latar atau warna CSS yang diasumsikan. Pengukuran tidak mengubah tampilan yang disajikan situs atau menjalankan WAVE dengan CSS diagnostik.

Untuk navbar, pengukuran awal dan akhir dilakukan di bagian paling atas setelah animasi masuk header selesai. Untuk scan lanjutan Services, diberi jeda sekitar 3,9 detik setiap kali posisi scroll berubah dalam mode normal. Ini mencakup delay terpanjang Services, sekitar 3,45 detik, berdasarkan 15 × 175 ms + 820 ms. Animasi dekoratif yang berulang tetap berjalan.

### Kontras yang terbukti dan perubahan

Ketiga tautan awal navbar memakai foreground krem **#F5F0E8** dari `.header .navlinks`. Di bagian atas halaman, background header sebelumnya transparan. Bagian dinding dan panel terang pada foto Hero berada tepat di bawah teks, meskipun bagian lain foto sudah bergradasi navy. Opacity teks saat diukur adalah 1. Teks 16 px bold di viewport ini memerlukan **4,5:1** menurut [WCAG 2.2 SC 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).

- `.header:not(.is-scrolled) .navlinks a[href="#about"]` (**About Us**). Normal: **1,83:1** di atas `#BCB1B8` → **7,45:1** di atas `#3F4D6B`. Reduced motion: **1,53:1** di atas `#C8C2CE` → **6,99:1** di atas `#425171`.
- `.header:not(.is-scrolled) .navlinks a[href="#solutions"]` (**Services**). Normal: **2,02:1** di atas `#BCA6A7` → **7,75:1** di atas `#404A66`. Reduced motion: **1,95:1** di atas `#C0A9A8` → **7,75:1** di atas `#404A66`.
- `.header:not(.is-scrolled) .navlinks a[href="#projects"]` (**Portfolio**). Normal: **2,58:1** di atas `#AA9192` → **8,72:1** di atas `#394260`. Reduced motion: **2,53:1** di atas `#AD9295` → **8,58:1** di atas `#3B4360`.

Perbaikan berada di `frontend/src/components/cmp/motion.css`. Lapisan gradasi navy di belakang navbar awal melindungi kontras dari foto dan memudar di bagian bawah. Lapisan ini memudar saat navbar berubah menjadi terang ketika discroll. Animasi masuk, foto, tipografi, ukuran, dan posisi tetap dipakai. Pada 1024 dan 1536 CSS px, sampel tiga tautan yang sama setelah perubahan berada pada **7,41–9,29:1**. Pada navbar terang saat scroll, sampel normal tautan navy `#010066` di atas `#F5F0E8` adalah **15,52:1**. Tombol Contact Us tetap **4,76:1**, dengan latar merah `#D70000`.

### Opacity dan temuan sementara

`#solutions .service-tab-title` untuk **Software Development** terbaca **1,17:1** dalam percobaan dengan jeda awal sekitar 2,05 detik. Foreground deklaratif tetap `#F5F0E8`, latar sampel `#002252`, dan opacity efektif dari animasi induk sekitar **0,064**. Saat pengukuran diulang setelah jeda yang mencakup seluruh animasi masuk, opacity menjadi **1**, dan label mencapai **11,58:1** di atas `#002F66` pada mode normal dan reduced motion. Tidak ada perubahan pada animasi Services. Tidak diketahui apakah kondisi sementara ini termasuk dalam 17 penanda WAVE. Sampel placeholder kontak pada mode normal dan reduced motion tetap **5,94:1** dengan foreground `#595D70` dan latar `#F8F4EE`.

### Tautan Home dan overflow

- **Redundant Link.** DOM yang dirender mempunyai dua tautan dengan URL Home yang sama, yaitu `.header a[data-home-link]:has(.logo)` dengan nama aksesibel “CMP Cipta Maju Persada — Home” serta `#main-nav a[data-home-link]` dengan teks “Home”. Logo dan item navigasi berada pada area berbeda dan keduanya mempunyai tujuan yang jelas. Temuan duplikasi ini dipertahankan karena tidak terbukti sebagai pelanggaran AA. [Teknik H2 W3C](https://www.w3.org/WAI/WCAG22/Techniques/html/H2) membahas penggabungan representasi gambar dan teks yang bersebelahan, dan merupakan teknik yang bersifat opsional.
- **WAVE nonaktif.** Lebar dokumen `scrollWidth` sama dengan `clientWidth` pada viewport 320, 390, 1024, dan 1280 CSS px dalam mode normal dan reduced motion. Diperiksa pada posisi teratas, di Services setelah animasi masuk, dan saat menu terbuka pada 320 serta 390. Di mobile, komponen tab Services mempunyai scroll horizontal lokal yang disengaja, terpisah dari scroll dokumen.
- **WAVE aktif.** Overlay WAVE tidak tersedia pada profil Chrome pengujian ini. Overflow saat overlay aktif, pemetaan sisa penanda, dan skor AIM setelah perubahan masih perlu diverifikasi. Pengujian nonaktif tidak dipakai sebagai bukti hasil saat overlay aktif.

Build frontend dan `git diff --check` lulus. Selain laporan ini, perubahan tahap lanjutan hanya pada CSS navbar publik. Tidak ada deploy atau perubahan backend, API, maupun database pada tahap ini.
