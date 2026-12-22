# Product Requirements Document (PRD)
## AlfaShop - Modul Pengguna / Pelanggan (Customer Facing Application)

---

### Informasi Dokumen
| Atribut | Keterangan |
| :--- | :--- |
| **Nama Proyek** | AlfaShop Web Commerce Platform |
| **Modul** | Halaman Pengguna / Pelanggan (*Customer Facing Application*) |
| **Versi Dokumen** | 2.0 (Edisi Pembaruan Fitur Loyalitas & Aturan Dosen) |
| **Target Pembaca** | Pengembang (*Developer*), Dosen Pembimbing, Dosen Penguji, QA |
| **Status Dokumen** | **Disetujui & Terimplementasi Penuh** (*Production-Ready*) |
| **Teknologi Utama** | Next.js 16 (App Router & Turbopack), TypeScript, Tailwind CSS, MySQL (XAMPP), Fonnte WA API |

---

## 1. Ringkasan Eksekutif & Latar Belakang Bisnis

### 1.1 Latar Belakang
**AlfaShop** adalah platform e-commerce berbasis web yang dirancang khusus untuk mendigitalisasi operasional toko sembako dan kebutuhan pokok (grocery & wholesale). Platform ini melayani dua segmen pelanggan utama: pembeli eceran (*end-user/rumah tangga*) dan pembeli grosir (*warung retail kecil*).

Untuk meningkatkan retensi pelanggan dan daya saing toko, sistem dilengkapi dengan strategi pemasaran terpadu berupa **Promo Toko (Publik)** dan **Program Poin Loyalitas Pelanggan (Eksklusif)**.

### 1.2 Ketentuan & Prinsip Bisnis Utama (Arahan Dosen)
Sesuai arahan dosen pembimbing, terdapat pemisahan hak akses dan mekanisme promosi yang sangat tegas:
1. **Promo Toko (Admin-Controlled & Publik)**:
   * Dibuat secara sepihak oleh Admin.
   * Berlaku secara **terbuka untuk seluruh pelanggan** tanpa syarat akumulasi riwayat belanja (contoh: harga coret / diskon produk tertentu dan kupon diskon toko).
2. **Voucher Loyalitas Pelanggan (Pribadi & Berbasis Poin)**:
   * **Tidak semua pelanggan mendapatkan voucher**.
   * Voucher eksklusif ini **hanya dapat diperoleh** oleh pelanggan yang aktif dan sering berbelanja online serta memiliki total belanja yang banyak.
   * Transaksi belanja yang berhasil (*status Selesai*) menghasilkan **Poin Belanja**.
   * Poin yang terkumpul dapat ditukarkan secara mandiri oleh pelanggan menjadi **Voucher Diskon Eksklusif** dengan kode unik pribadi.

---

## 2. Arsitektur Informasi & Navigasi Pengguna

Aplikasi pelanggan menggunakan pendekatan **Mobile-First Responsive Web** dengan tata letak modern berbasis *Glassmorphism* dan *Floating Navigation Bar*.

```mermaid
flowchart TD
    Login["Halaman Autentikasi (/login & /register)"] --> Beranda["Beranda / Katalog Utama (/beranda)"]
    
    Beranda --> DetailProduk["Detail Produk & Variasi Grosir (/produk/:id)"]
    DetailProduk --> Checkout["Keranjang & Checkout (/checkout)"]
    Beranda --> Checkout
    
    Beranda --> Poin["Poin & Reward Loyalitas (/poin)"]
    Poin --> TukarPoin["Tukar Poin ke Voucher"]
    TukarPoin --> Checkout
    
    Checkout --> Sukses["Konfirmasi Pesanan (/sukses)"]
    Sukses --> Riwayat["Riwayat Transaksi (/riwayat)"]
    Riwayat --> DetailPesanan["Detail & Tracking (/riwayat/:id)"]
    DetailPesanan --> Nota["Struk / Nota Digital (/nota/:id)"]
    
    Beranda --> Profil["Profil Akun (/profil)"]
    Profil --> EditProfil["Edit Alamat & Data Diri"]
    Profil --> Poin
```

### Struktur URL Halaman Pelanggan
* `/login` & `/register`: Autentikasi dan pendaftaran akun pelanggan baru.
* `/beranda`: Halaman utama, sapaan pengguna, banner dinamis, pencarian, dan katalog produk.
* `/produk/[id]`: Detail spesifikasi produk, stok variasi, dan aturan grosir.
* `/checkout`: Keranjang belanja, pilihan metode kirim (Ambil di Toko / Antar Kurir), GPS pin, dan pemilih voucher.
* `/sukses`: Konfirmasi keberhasilan transaksi dengan instruksi pembayaran.
* `/riwayat`: Daftar riwayat transaksi aktif dan lampau dengan filter status.
* `/riwayat/[id]`: Rincian pesanan, pelacakan kurir, dan tombol pembatalan.
* `/nota/[id]`: Nota cetak dan struk digital resmi AlfaShop.
* `/poin`: Dashboard Poin Loyalitas, Tingkatan Member, Katalog Tukar Reward, Voucher Saya, dan Riwayat Poin.
* `/profil`: Manajemen akun, ringkasan loyalty card, dan kontak bantuan CS WhatsApp.

---

## 3. Spesifikasi Fungsional Per Halaman

### Modul 1: Autentikasi & Registrasi (`/login`, `/register`)
* **Registrasi Akun**:
  * Input: Nama Lengkap, Nomor WhatsApp, Email, dan Kata Sandi.
  * Validasi: Format WhatsApp Indonesia (`08...` atau `628...`), unik per akun.
* **Keamanan Sesi**:
  * Menggunakan *session state* berbasis token/localStorage dengan sinkronisasi ke tabel `users`.
  * *Role-based protection*: Akun dengan role `pelanggan` diarahkan ke `/beranda`, role `admin` diarahkan ke `/admin`.

---

### Modul 2: Beranda & Katalog Belanja (`/beranda`)
* **Widget Ringkasan Poin & Tier**:
  * Terletak di bagian atas tepat di bawah sapaan pelanggan.
  * Menampilkan: Saldo Poin saat ini, lencana tingkatan (*Tier Badge*), dan tautan cepat menuju `/poin`.
* **Banner Promosi Dinamis**:
  * Menampilkan slider promosi aktif yang dikelola dari panel admin (`/api/banner`).
* **Kategori & Pencarian Real-Time**:
  * Filter kategori: *Semua, Beras & Sembako, Minuman, Makanan Ringan, Mie & Instan, Sabun & Deterjen, Bumbu Dapur, Lainnya*.
  * Pencarian instan berdasarkan nama produk tanpa *page reload*.
* **Status Toko Buka/Tutup**:
  * Membaca pengaturan toko (`/api/pengaturan`). Jika toko tutup, tombol beli dinonaktifkan sementara dan muncul banner peringatan.
* **Kartu Produk Multi-Harga**:
  * Menampilkan foto asli produk resolusi tinggi.
  * Label harga: Harga Retail normal, Harga Grosir (dengan keterangan min. pembelian), dan Harga Coret Promo (jika produk memiliki diskon aktif dari admin).
  * Tombol aksi: Masuk Keranjang atau Beli Langsung.

---

### Modul 3: Detail Produk & Variasi (`/produk/[id]`)
* **Pemilihan Variasi**: Pelanggan dapat memilih varian ukuran/rasa produk (misal: 1 Liter, 2 Liter, 5 Kg).
* **Kalkulator Grosir Otomatis**:
  * Menampilkan simulasi diskon grosir jika kuantiti mencapai batas minimum grosir (`min_grosir`).
* **Indikator Stok Real-Time**:
  * Mencegah penambahan ke keranjang jika stok habis atau kuantiti melebihi stok yang tersedia di gudang.

---

### Modul 4: Keranjang & Checkout Transaksi (`/checkout`)
* **Manajemen Item Keranjang**:
  * Menambah/mengurangi kuantiti produk secara fleksibel.
  * Menghapus item dari keranjang dengan pembaruan subtotal instan.
* **Pilihan Metode Pengiriman**:
  1. **Ambil di Toko (*Self Pick-Up*)**: Bebas ongkos kirim, tanpa batasan minimum belanja.
  2. **Antar Kurir ke Alamat (*Local Delivery*)**:
     * **Aturan Minimum Belanja**: Wajib belanja minimal **Rp 150.000**.
     * **Kunci Lokasi GPS**: Fitur integrasi Geolocation browser untuk mengunci titik koordinat presisi guna mempermudah kurir toko menemukan alamat rumah.
     * **Kalkulasi Ongkos Kirim**: Terintegrasi otomatis dari data master ongkir toko.
* **Integrasi Voucher & Kupon**:
  * **Input Manual**: Mendukung kode promo toko umum dari admin.
  * **Tombol "Pilih Voucher Saya"**:
    * Membuka modal daftar voucher loyalitas milik pelanggan yang berhasil ditukarkan dari poin.
    * Memeriksa otomatis syarat minimum belanja voucher terhadap subtotal belanja.
    * Satu klik untuk langsung menerapkan voucher tanpa perlu menyalin atau menghafal kode.
* **Proses Checkout**:
  * Menyimpan transaksi ke tabel `pesanan` dan `detail_pesanan`.
  * Memotong stok produk atau komponen bundling secara atomik.
  * Menandai voucher loyalty yang digunakan sebagai `sudah_dipakai = 1`.
  * Mengirim notifikasi rincian pesanan resmi ke WhatsApp pelanggan secara otomatis via Fonnte API.

---

### Modul 5: Sistem Poin & Voucher Loyalitas (`/poin`)
*Modul inti yang mengimplementasikan ketentuan dosen pembimbing.*

#### A. Mekanisme Perolehan Poin
$$\text{Poin Diperoleh} = \left\lfloor \frac{\text{Total Belanja Pesanan}}{10.000} \right\rfloor$$
* Poin hanya resmi dikreditkan ke saldo pelanggan ketika pesanan berstatus **"Selesai"** (dikonfirmasi oleh admin di panel pesanan).
* Pelanggan menerima notifikasi perolehan poin otomatis via WhatsApp.

#### B. Tingkatan Anggota (Membership Tiers)
| Tier | Akumulasi Poin Sepanjang Masa | Lencana | Hak Istimewa |
| :--- | :--- | :---: | :--- |
| **Bronze Member** | 0 - 99 Poin | 🥉 | Akumulasi 1 poin tiap kelipatan Rp 10.000 |
| **Silver Member** | 100 - 499 Poin | 🥈 | Akses penukaran voucher potongan belanja Rp 10.000 |
| **Gold Member** | 500 - 999 Poin | 🥇 | Akses voucher diskon 10% dan potongan Rp 25.000 |
| **Platinum VIP** | 1.000+ Poin | 💎 | Prioritas pelayanan & akses voucher tertinggi Rp 50.000 |

#### C. Katalog Penukaran Hadiah (Reward Catalog)
Pelanggan dapat menukarkan poin yang terkumpul dengan voucher belanja berikut:
1. **Voucher Belanja Rp 5.000** $\rightarrow$ Butuh **50 Poin** *(Min. belanja Rp 35.000, aktif 30 hari)*
2. **Voucher Belanja Rp 10.000** $\rightarrow$ Butuh **100 Poin** *(Min. belanja Rp 60.000, aktif 30 hari)*
3. **Voucher Diskon 10%** $\rightarrow$ Butuh **150 Poin** *(Min. belanja Rp 50.000, Maks. potongan Rp 20.000, aktif 30 hari)*
4. **Voucher Belanja Rp 25.000** $\rightarrow$ Butuh **200 Poin** *(Min. belanja Rp 120.000, aktif 30 hari)*
5. **Voucher Super Hemat Rp 50.000** $\rightarrow$ Butuh **400 Poin** *(Min. belanja Rp 200.000, aktif 30 hari)*

#### D. Tab Fitur Halaman `/poin`
1. **Tab Tukar Poin**:
   * Kartu katalog reward interaktif.
   * Tombol dinamis: *"Tukarkan Sekarang"* jika saldo mencukupi, atau info *"Butuh X Poin Lagi"* jika belum cukup.
   * Pop-up dialog konfirmasi pengurangan saldo poin.
   * Pop-up dialog berhasil dengan rincian kode voucher unik dan tautan langsung ke checkout.
2. **Tab Voucher Saya**:
   * Menampilkan semua voucher yang telah berhasil ditukarkan oleh akun tersebut.
   * Status lencana: *Aktif (Siap Pakai)*, *Sudah Dipakai*, atau *Kedaluwarsa*.
   * Tombol salin kode voucher dan tombol *"Gunakan di Checkout"*.
3. **Tab Riwayat Poin**:
   * Log mutasi keuangan poin:
     * **Poin Masuk (+)**: Nomor order, nominal belanja, dan penambahan poin.
     * **Poin Keluar (-)**: Nama reward voucher yang ditukarkan beserta kode vouchernya.

---

### Modul 6: Riwayat Transaksi & Nota Digital (`/riwayat`, `/nota/[id]`)
* **Filter Status**: Memfilter pesanan berdasarkan *Semua, Menunggu, Diproses, Dikirim, Selesai, Dibatalkan*.
* **Pembatalan Mandiri**: Pelanggan dapat membatalkan pesanan sendiri selama statusnya masih berstatus **Menunggu** (belum diproses toko). Stok barang otomatis dikembalikan ke etalase.
* **Nota Cetak Resmi**: Halaman `/nota/[id]` menyediakan struk pembelian digital yang ramah cetak (*print-friendly*), mencantumkan detail produk, nomor WA toko, dan QR kode verifikasi.

---

### Modul 7: Profil Pelanggan (`/profil`)
* **Ringkasan Akun**: Foto profil default, nama pelanggan, nomor WhatsApp terverifikasi, dan alamat tersimpan.
* **Loyalty Card Widget**: Kartu visual elegan berisi saldo poin dan level member dengan tombol menuju `/poin`.
* **Formulir Edit Data Diri**: Pelanggan dapat memperbarui nama, nomor kontak, dan alamat default pengiriman.
* **Bantuan Layanan Pelanggan**: Tautan langsung ke WhatsApp Customer Care resmi AlfaShop.

---

## 4. Arsitektur Data & Skema Database

Sistem halaman pelanggan didukung oleh tabel-tabel utama MySQL berikut:

```mermaid
erDiagram
    users ||--o{ pesanan : "memiliki"
    users ||--o{ voucher_pelanggan : "menukarkan"
    users ||--o{ riwayat_poin : "memiliki riwayat"
    reward_poin ||--o{ voucher_pelanggan : "menghasilkan"
    pesanan ||--o{ detail_pesanan : "berisi"
    produk ||--o{ detail_pesanan : "dipesan dalam"
    produk ||--o{ variasi_produk : "memiliki variasi"

    users {
        int id PK
        string name
        string email
        string whatsapp
        string password
        int poin
        int total_poin_diperoleh
        enum role
    }

    reward_poin {
        int id PK
        string nama_reward
        int poin_dibutuhkan
        enum tipe_diskon
        int nilai_diskon
        int min_belanja
        int max_diskon
        int masa_berlaku_hari
        tinyint aktif
    }

    voucher_pelanggan {
        int id PK
        int user_id FK
        int reward_id FK
        string kode_voucher UK
        enum tipe_diskon
        int nilai_diskon
        int min_belanja
        int max_diskon
        tinyint sudah_dipakai
        int pesanan_id FK
        datetime berlaku_sampai
    }

    riwayat_poin {
        int id PK
        int user_id FK
        int pesanan_id FK
        enum tipe
        int jumlah_poin
        int saldo_akhir
        string keterangan
    }

    pesanan {
        int id PK
        string nama_pelanggan
        string whatsapp
        text alamat
        int total_harga
        string kode_voucher
        int potongan_harga
        string status
        string latitude
        string longitude
    }
```

---

## 5. Matriks Perbedaan: Promo Toko vs Voucher Loyalitas

| Parameter | Promo Toko (Umum) | Voucher Loyalitas (Eksklusif) |
| :--- | :--- | :--- |
| **Pihak Penentu** | Dibuat dan dikendalikan penuh oleh Admin | Ditukarkan secara mandiri oleh Pelanggan |
| **Aksesibilitas** | Terbuka untuk **seluruh pelanggan** tanpa syarat | **Hanya pelanggan** yang memiliki poin belanja cukup |
| **Sumber Dana/Syarat** | Subsidi operasional promosi toko | Ditukar dari riwayat akumulasi poin transaksi |
| **Bentuk Promo** | Potongan harga produk (coret) atau kode kupon toko | Kode voucher eksklusif unik (*single-use per customer*) |
| **Penyimpanan Kode** | Terpampang di banner/katalog belanja | Tersimpan di tab *"Voucher Saya"* pada profil pelanggan |
| **Tabel Database** | `kupon` | `reward_poin` & `voucher_pelanggan` |

---

## 6. Kebutuhan Non-Fungsional (NFR)

1. **Kinerja (*Performance*)**:
   * Waktu muat halaman beranda $\le 1.5$ detik dengan dukungan *Turbopack bundler* dan Server-Side Rendering (SSR).
   * Optimalisasi kueri database menggunakan relasi batch `$O(M)$` Map grouping untuk mencegah masalah N+1 query.
2. **Kesesuaian Perangkat (*Mobile Responsiveness*)**:
   * Desain adaptif dari layar smartphone terkecil (360px) hingga layar monitor desktop (1920px).
   * Elemen antarmuka sentuh ramah jempol (*Thumb-friendly Floating Bottom Nav*).
3. **Keandalan & Integritas Data (*Reliability & ACID*)**:
   * Pengurangan saldo poin, pencatatan mutasi di `riwayat_poin`, dan pencetakan kode di `voucher_pelanggan` berjalan konsisten.
   * Proteksi ganda untuk mencegah pemakaian berulang pada voucher yang sama (*idempotency check*).
4. **Komunikasi Eksternal (*External Integration*)**:
   * Pengiriman pesan WhatsApp notifikasi menggunakan REST API Fonnte dengan *fail-safe logging* (kegagalan jaringan tidak membatalkan penyimpanan transaksi di database).

---

## 7. Rencana Pengujian Penerimaan Pengguna (*User Acceptance Criteria*)

| ID | Skenario Uji | Hasil yang Diharapkan | Status |
| :---: | :--- | :--- | :---: |
| **UAT-01** | Pelanggan baru mendaftar akun dan login | Akun tersimpan dengan saldo 0 Poin dan Tier Bronze | **Lolos** |
| **UAT-02** | Pelanggan menambahkan produk ke keranjang | Kuantiti dan subtotal bertambah, harga grosir aktif jika batas tercapai | **Lolos** |
| **UAT-03** | Checkout dengan opsi "Antar Kurir" < Rp 150.000 | Sistem memblokir dan menampilkan batas minimum belanja Rp 150.000 | **Lolos** |
| **UAT-04** | Admin mengubah status pesanan menjadi "Selesai" | Saldo poin pelanggan otomatis bertambah $\lfloor \text{Total}/10.000 \rfloor$ dan tercatat di riwayat | **Lolos** |
| **UAT-05** | Pelanggan menukarkan 50 poin di halaman `/poin` | Poin terpotong 50, voucher baru muncul di tab "Voucher Saya" | **Lolos** |
| **UAT-06** | Pelanggan memilih voucher loyalty di checkout | Potongan voucher memotong total bayar dan tidak bisa dipakai ulang setelah checkout | **Lolos** |
| **UAT-07** | Admin memantau data di panel `/admin/diskon` | Log penukaran voucher loyalty pelanggan tercatat di tab Reward Poin | **Lolos** |

