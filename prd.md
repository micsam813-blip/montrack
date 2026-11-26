# PRODUCT REQUIREMENTS DOCUMENT (PRD)

## Montrack

**STATUS: DRAFT SEMENTARA**

| | |
| --- | --- |
| **Nama Produk** | Montrack |
| **Versi Dokumen** | v0.1 (Detailed PRD) |
| **Disusun oleh** | Tim Pengembang AI |
| **Untuk** | Pemilik Produk / Klien |
| **Tanggal** | 25 November 2026 |
| **Tech Stack Terkunci** | Single HTML5 + Vue.js 3 CDN + Tailwind CSS CDN + Google Apps Script REST API + Google Sheets |

---

# 1. Problem Statements

Kondisi manajemen keuangan pribadi saat ini masih didominasi oleh metode pencatatan manual yang fragmentasi. Banyak individu mengandalkan ingatan jangka pendek, catatan fisik di buku, atau aplikasi catatan umum (seperti Notepad/WhatsApp) yang tidak terstruktur untuk melacak pengeluaran harian mereka. Di era digital yang serba cepat, ketergantungan pada metode konvensional ini menciptakan celah informasi yang signifikan, di mana transaksi kecil seringkali terlupakan, dan rekapitulasi data di akhir bulan menjadi tugas yang sangat melelahkan serta rentan terhadap kesalahan manusia (human error). Tanpa sistem yang terpusat, pengguna kehilangan gambaran besar mengenai kesehatan finansial mereka secara real-time.

Dampak negatif dari proses yang tidak efisien ini sangat nyata terhadap stabilitas ekonomi personal. Ketidakmampuan untuk melacak arus kas secara akurat menyebabkan fenomena "kebocoran halus", di mana pengeluaran kecil yang tidak terkendali berakumulasi menjadi defisit anggaran. Secara psikologis, ketidakpastian mengenai sisa saldo atau alokasi dana yang tersedia menimbulkan kecemasan finansial. Selain itu, ketiadaan data historis yang terorganisir menghambat kemampuan individu untuk melakukan perencanaan keuangan jangka panjang, seperti menabung untuk dana darurat atau investasi, karena mereka tidak memiliki basis data yang valid untuk mengevaluasi kebiasaan konsumsi mereka.

Montrack hadir sebagai solusi digital terintegrasi yang dirancang khusus untuk menyederhanakan kompleksitas manajemen keuangan melalui pendekatan mobile-first. Dengan memanfaatkan ekosistem Google Sheets sebagai backend yang familiar namun kuat, Montrack menawarkan platform pencatatan yang intuitif dan cepat. Solusi ini menghilangkan hambatan teknis dengan menyediakan antarmuka yang bersih, di mana setiap transaksi dapat dicatat dalam hitungan detik. Pendekatan ini memastikan bahwa efisiensi bukan sekadar janji, melainkan bagian dari pengalaman pengguna harian, memungkinkan transformasi dari pencatatan yang tersebar menjadi satu sumber kebenaran (single source of truth) yang akurat.

Nilai tambah utama Montrack terletak pada kesederhanaan arsitekturnya yang dipadukan dengan aksesibilitas tinggi. Berbeda dengan aplikasi keuangan kompleks yang seringkali membingungkan pengguna dengan fitur yang berlebihan, Montrack fokus pada utilitas inti: kecepatan input dan transparansi data. Dengan menggunakan Google Apps Script sebagai jembatan, pengguna mendapatkan keamanan data setingkat korporasi milik Google tanpa biaya langganan yang mahal. Montrack bukan sekadar alat pencatat, melainkan asisten finansial yang memberikan kendali penuh kembali ke tangan pengguna, memastikan setiap rupiah terlacak secara presisi dalam genggaman smartphone mereka.

# 2. Goals & Success Metrics

| Goal Statement | Measurable Metric (dengan angka spesifik) | Target Timeframe |
| --- | --- | --- |
| Meningkatkan kecepatan input transaksi harian | Rata-rata waktu input < 8 detik per transaksi | 1 Bulan setelah rilis |
| Memastikan ketersediaan sistem (Uptime) | Tingkat ketersediaan layanan 99.9% (High Availability) | Setiap Bulan |
| Meningkatkan akurasi data keuangan | 0% selisih antara saldo di aplikasi dan Google Sheets | Real-time |
| Mendorong retensi pengguna aktif | > 80% pengguna melakukan input minimal 1x setiap hari | 3 Bulan setelah rilis |
| Optimalisasi performa aplikasi mobile | Waktu muat awal (First Contentful Paint) < 2 detik | Selamanya |

# 3. Target Users

| Role Name | Description | Primary Needs | Pain Points | Most Used Features |
| --- | --- | --- | --- | --- |
| Pengguna Utama | Individu produktif yang memiliki mobilitas tinggi dan ingin melacak pengeluaran harian. | Pencatatan cepat, ringkasan saldo otomatis, akses mobile yang ringan. | Lupa mencatat transaksi kecil, aplikasi bank terlalu lambat dibuka hanya untuk cek histori. | Form Input Transaksi, Tabel Riwayat, Dashboard Ringkasan. |

# 4. User Stories

| ID | User Story | Acceptance Criteria | Priority |
| --- | --- | --- | --- |
| US-01 | Sebagai Pengguna, saya ingin mencatat pengeluaran baru dengan kategori tertentu sehingga saya tahu ke mana uang saya pergi. | 1. Form memiliki field jumlah, kategori, dan catatan. 2. Data tersimpan otomatis ke Google Sheets. | MVP |
| US-02 | Sebagai Pengguna, saya ingin melihat daftar transaksi terakhir saya sehingga saya bisa memverifikasi pengeluaran saya. | 1. Menampilkan minimal 10 transaksi terakhir. 2. Urutan berdasarkan tanggal terbaru. | MVP |
| US-03 | Sebagai Pengguna, saya ingin menerima notifikasi sukses saat data tersimpan sehingga saya merasa yakin data tidak hilang. | 1. Muncul toast/alert hijau saat sukses. 2. Alert merah jika koneksi gagal. | MVP |
| US-04 | Sebagai Pengguna, saya ingin melihat total saldo saya di halaman utama sehingga saya bisa mengatur budget. | 1. Kalkulasi otomatis dari total pemasukan - pengeluaran. 2. Update otomatis setiap ada transaksi baru. | MVP |
| US-05 | Sebagai Pengguna, saya ingin menghapus transaksi yang salah input sehingga data saya tetap akurat. | 1. Ada tombol hapus di setiap baris data. 2. Konfirmasi muncul sebelum data benar-benar dihapus. | MVP |
| US-06 | Sebagai Pengguna, saya ingin mengedit transaksi yang sudah ada sehingga saya bisa memperbaiki detail yang salah. | 1. Form edit terisi data lama secara otomatis. 2. Perubahan tersinkronisasi ke Google Sheets. | MVP |
| US-07 | Sebagai Pengguna, saya ingin memfilter transaksi berdasarkan kategori sehingga saya bisa menganalisis pengeluaran spesifik. | 1. Dropdown filter kategori berfungsi. 2. Tabel data terupdate secara instan. | MVP |
| US-08 | Sebagai Pengguna, saya ingin aplikasi terbuka dengan cepat di browser mobile saya sehingga saya tidak malas mencatat. | 1. Ukuran file HTML minimalis. 2. Penggunaan CDN untuk library Vue dan Tailwind. | MVP |
| US-09 | Sebagai Pengguna, saya ingin melihat indikator loading saat data sedang dikirim sehingga saya tahu proses sedang berjalan. | 1. Spinner muncul saat klik "Simpan". 2. Tombol menjadi disabled selama proses. | MVP |
| US-10 | Sebagai Pengguna, saya ingin data saya tetap aman di Google Sheets saya sendiri sehingga privasi terjaga. | 1. Integrasi menggunakan Web App URL yang privat. 2. Tidak ada pihak ketiga yang menyimpan data selain Google. | MVP |

# 5. User Flow

### 5.1 Alur Utama: Mencatat Transaksi Baru (Happy Path)
1. **Action Name:** Membuka Aplikasi.
   - **Description:** Pengguna membuka URL aplikasi di browser smartphone.
   - **Output:** Splash screen singkat dan masuk ke Dashboard Utama.
2. **Action Name:** Klik Tombol "Tambah Transaksi".
   - **Description:** Pengguna menekan tombol (+) atau navigasi tambah.
   - **Output:** Muncul Form Input Transaksi.
3. **Action Name:** Mengisi Data Transaksi.
   - **Description:** Pengguna memasukkan jumlah uang, memilih kategori (Makan, Transport, dll), dan mengisi catatan.
   - **Decision Point:** Jika data lengkap, lanjut ke Simpan. Jika tidak, tombol Simpan tetap non-aktif.
4. **Action Name:** Klik Simpan.
   - **Description:** Sistem mengirimkan data ke Google Apps Script via REST API.
   - **Output:** Notifikasi "Data Berhasil Disimpan" dan kembali ke Dashboard dengan data terupdate.

### 5.2 Alur Alternatif: Penanganan Kegagalan Jaringan
1. **Action Name:** Klik Simpan saat Offline.
   - **Description:** Pengguna mencoba menyimpan data namun koneksi internet terputus.
   - **Output:** Sistem mendeteksi kegagalan respons dari API.
2. **Action Name:** Menampilkan Pesan Error.
   - **Description:** Aplikasi menampilkan notifikasi "Gagal Terhubung ke Server".
   - **Decision Point:** Pengguna diberikan pilihan untuk "Coba Lagi" atau "Batal".
3. **Action Name:** Coba Lagi.
   - **Description:** Sistem mencoba mengirim ulang data yang tersimpan di state sementara.
   - **Output:** Jika berhasil, data masuk ke Google Sheets.

# 6. Functional Requirements

| Feature ID | Feature Name | Detailed Description | Inputs | Outputs | Validation Rules | Data Structure (Google Sheets) |
| --- | --- | --- | --- | --- | --- | --- |
| FR-01 | CRUD Transaksi | Modul utama untuk mengelola data keuangan. | Jumlah (Number), Kategori (Dropdown), Tanggal (Date), Catatan (Text). | Baris baru di Google Sheets. | Jumlah tidak boleh nol atau negatif. | ID, Date, Amount, Category, Note, Type (In/Out) |
| FR-02 | Dashboard Summary | Menampilkan ringkasan total uang masuk, keluar, dan saldo. | Data dari Google Sheets. | Angka total yang diformat (IDR). | Kalkulasi dilakukan di sisi client/GAS. | N/A (Derived Data) |
| FR-03 | List Riwayat | Tabel dinamis yang menampilkan histori transaksi. | Parameter filter (opsional). | Tabel responsif mobile. | Maksimal 50 baris per halaman (pagination). | N/A (View Only) |
| FR-04 | Notifikasi UI | Feedback visual untuk setiap aksi pengguna. | Status API (Success/Error). | Toast/Alert box. | Muncul selama 3 detik lalu hilang. | N/A |
| FR-05 | Integrasi GAS | Jembatan antara UI dan Google Sheets. | JSON Payload. | JSON Response. | Harus menggunakan HTTPS dan API Key sederhana. | N/A |

# 7. Non-Functional Requirements

**UX/Design:**
- **Mobile-First:** Antarmuka dioptimalkan untuk jempol (touch-friendly), tombol minimal 44x44px.
- **Responsive:** Layout menyesuaikan lebar layar smartphone (360px - 480px).
- **Visual Feedback:** Setiap elemen interaktif (tombol) harus memiliki state hover/active.
- **Typography:** Menggunakan font sans-serif sistem yang bersih untuk keterbacaan tinggi.
- **Color Palette:** Warna hijau untuk pemasukan, merah untuk pengeluaran, biru untuk aksi netral.
- **Form Simplicity:** Minimalisir jumlah ketikan; gunakan picker untuk tanggal dan dropdown untuk kategori.

**Performance:**
- **Load Time:** Aplikasi harus fungsional dalam < 2 detik pada jaringan 4G.
- **Payload Size:** Total ukuran file HTML/JS/CSS (minified) tidak boleh melebihi 500KB.
- **API Latency:** Respons dari Google Apps Script harus ditangani dalam < 3 detik.

**Security:**
- **Data Privacy:** Data langsung dikirim ke Google Sheets milik pengguna, tidak melalui server perantara lain.
- **Secure Connection:** Wajib menggunakan protokol HTTPS (disediakan oleh Google Web App).
- **Endpoint Obfuscation:** URL Google Apps Script tidak boleh terpampang secara publik tanpa proteksi sederhana.

**Compatibility:**
- **Browser:** Mendukung Chrome Mobile, Safari iOS, dan Samsung Internet versi terbaru.
- **OS:** Android 8.0+ dan iOS 12+.

**Technical Constraints:**
- **GAS Limit:** Terbatas pada kuota eksekusi harian Google Apps Script (5,000 - 20,000 per hari).
- **Storage:** Google Sheets memiliki batas 10 juta sel, yang sangat cukup untuk penggunaan pribadi bertahun-tahun.
- **No Database SQL:** Tidak ada relasi tabel kompleks; semua logika relasional ditangani di level aplikasi/script.

# 8. Scope

## 8.1 In Scope (MVP)
| Feature | Description | Reason for Priority |
| --- | --- | --- |
| Pencatatan Transaksi | Input dasar pengeluaran dan pemasukan. | Fungsi inti aplikasi. |
| Dashboard Saldo | Tampilan total saldo saat ini. | Kebutuhan informasi utama pengguna. |
| Riwayat Transaksi | Tabel daftar transaksi terakhir. | Untuk audit dan verifikasi data. |
| Integrasi Google Sheets | Penyimpanan data permanen di cloud. | Keamanan dan kemudahan akses data. |
| Notifikasi UI | Feedback sukses/gagal simpan. | Menjamin User Experience yang baik. |

## 8.2 Out of Scope (Phase 2)
| Feature | Description | Reason for Delay |
| --- | --- | --- |
| Integrasi Bank API | Otomatisasi penarikan data dari mutasi bank. | Kompleksitas teknis dan regulasi keamanan tinggi. |
| Panel CMS Khusus | Dashboard admin untuk konfigurasi lanjut. | Pengguna bisa langsung edit di Google Sheets. |
| Grafik Analitik | Visualisasi chart (Pie/Bar) yang kompleks. | Fokus MVP adalah kecepatan input, bukan analisis mendalam. |
| Multi-Currency | Dukungan untuk berbagai mata uang asing. | Mayoritas pengguna awal hanya menggunakan satu mata uang (IDR). |
| Ekspor PDF/Excel | Fitur untuk mengunduh laporan bulanan. | Google Sheets sudah menyediakan fitur ekspor bawaan. |