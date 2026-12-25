-- AlfaShop Database Schema (MySQL / MariaDB / TiDB Cloud Compatible)
-- Disinkronkan dengan database lokal terbaru + kolom migrasi lib/schema.ts

CREATE DATABASE IF NOT EXISTS `alfashop` DEFAULT CHARACTER SET utf8mb4 COLLATE utf8mb4_general_ci;
USE `alfashop`;

SET FOREIGN_KEY_CHECKS = 0;

-- 1. Table structure for table `banner`
CREATE TABLE IF NOT EXISTS `banner` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `gambar_url` longtext NOT NULL,
  `aktif` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `judul` varchar(100) DEFAULT NULL,
  `link_url` varchar(255) DEFAULT NULL,
  `urutan` int(11) DEFAULT 0,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `banner` (`id`, `gambar_url`, `aktif`, `created_at`, `judul`, `link_url`, `urutan`) VALUES
(2, 'https://res.cloudinary.com/bvwttel5/image/upload/v1784785830/alfashop/banners/hxzuua3h1nundby2unzv.jpg', 1, '2026-06-03 17:03:18', 'mumpung lagi ada promo niih!!!', NULL, 1);

-- 2. Table structure for table `kupon`
CREATE TABLE IF NOT EXISTS `kupon` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `kode_kupon` varchar(50) DEFAULT NULL,
  `tipe_diskon` enum('persen','nominal') NOT NULL,
  `nilai_diskon` int(11) NOT NULL,
  `kuota` int(11) DEFAULT NULL,
  `berlaku_sampai` datetime DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `aktif` tinyint(1) NOT NULL DEFAULT 1,
  `min_belanja` int(11) NOT NULL DEFAULT 0,
  `max_diskon` int(11) DEFAULT NULL,
  `digunakan` int(11) NOT NULL DEFAULT 0,
  `produk_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `kode_kupon` (`kode_kupon`),
  KEY `idx_kupon_produk_aktif` (`produk_id`, `aktif`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `kupon` (`id`, `kode_kupon`, `tipe_diskon`, `nilai_diskon`, `kuota`, `berlaku_sampai`, `created_at`, `aktif`, `min_belanja`, `max_diskon`, `digunakan`, `produk_id`) VALUES
(1, 'ALFA432', 'persen', 5, 8, '2026-06-20 10:00:00', '2026-06-03 17:08:28', 0, 50000, 130000, 0, NULL),
(2, NULL, 'nominal', 501, NULL, '2026-06-19 10:00:00', '2026-06-03 17:26:39', 0, 0, NULL, 0, 4);

-- 3. Table structure for table `pelanggan`
CREATE TABLE IF NOT EXISTS `pelanggan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nama_pelanggan` varchar(255) NOT NULL,
  `no_wa` varchar(50) NOT NULL,
  `alamat` text DEFAULT NULL,
  `latitude` varchar(50) DEFAULT NULL,
  `longitude` varchar(50) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `pelanggan` (`id`, `nama_pelanggan`, `no_wa`, `alamat`, `latitude`, `longitude`, `user_id`) VALUES
(1, 'Aska Dafian Ramadhani', '08132913732', 'jalan pasewaran, desa watukebo, kec wongsorejo, kab banyuwangi. keselatan rumah kepala desa', NULL, NULL, 2),
(2, 'Aska Dafia Ramadhani', '62 813-2913-732', 'desa watukebo RT/RW 05.05 kec. wongsorejo kab. banyuwangi, keselatan rumah kades sekitar 500 meter', NULL, NULL, NULL);

-- 4. Table structure for table `pengaturan`
CREATE TABLE IF NOT EXISTS `pengaturan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `is_open` tinyint(1) DEFAULT 1,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `ongkir_standar` int(11) DEFAULT 0,
  `nomor_wa_admin` varchar(20) DEFAULT NULL,
  `teks_running_text` text DEFAULT NULL,
  `ongkir` int(11) DEFAULT 0 COMMENT 'Biaya ongkos kirim standar (Rp)',
  `no_rekening` varchar(100) DEFAULT NULL,
  `nama_bank` varchar(100) DEFAULT NULL,
  `whatsapp_admin` varchar(20) DEFAULT NULL COMMENT 'Nomor WA admin penerima notifikasi',
  `nama_toko` varchar(100) DEFAULT 'AlfaShop',
  `alamat_toko` text DEFAULT NULL,
  `min_belanja_kurir` int(11) DEFAULT 150000,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `pengaturan` (`id`, `is_open`, `updated_at`, `ongkir_standar`, `nomor_wa_admin`, `teks_running_text`, `ongkir`, `no_rekening`, `nama_bank`, `whatsapp_admin`, `nama_toko`, `alamat_toko`, `min_belanja_kurir`) VALUES
(1, 1, '2026-12-09 02:17:44', 0, '82326825402', NULL, 2000, '000701032077530', 'BRI', '82326825402', 'AlfaShop', 'Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi', 150000);

-- 5. Table structure for table `pesanan`
CREATE TABLE IF NOT EXISTS `pesanan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nama_pelanggan` varchar(255) DEFAULT 'Pelanggan Kasir',
  `whatsapp` varchar(20) DEFAULT '-',
  `alamat` text DEFAULT NULL,
  `total_harga` int(11) NOT NULL,
  `potongan_harga` int(11) DEFAULT 0,
  `status` varchar(50) DEFAULT 'Menunggu',
  `item_pesanan` longtext CHARACTER SET utf8mb4 COLLATE utf8mb4_bin DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `kode_voucher` varchar(50) DEFAULT NULL,
  `updated_at` timestamp NOT NULL DEFAULT current_timestamp() ON UPDATE current_timestamp(),
  `latitude` varchar(50) DEFAULT NULL,
  `longitude` varchar(50) DEFAULT NULL,
  `user_id` int(11) DEFAULT NULL,
  `subtotal_produk` int(11) DEFAULT 0,
  `ongkir` int(11) DEFAULT 0,
  `metode_pengiriman` varchar(30) DEFAULT 'ambil',
  `metode_pembayaran` varchar(30) DEFAULT 'qris',
  `catatan` text DEFAULT NULL,
  `poin_didapat` int(11) DEFAULT 0,
  `poin_digunakan` int(11) DEFAULT 0,
  `potongan_poin` int(11) DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_pesanan_status_created` (`status`, `created_at`),
  KEY `idx_pesanan_created_at` (`created_at`),
  KEY `idx_pesanan_status_updated` (`status`, `updated_at`),
  KEY `idx_pesanan_whatsapp` (`whatsapp`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 6. Table structure for table `produk`
CREATE TABLE IF NOT EXISTS `produk` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nama_produk` varchar(255) NOT NULL,
  `kategori` varchar(100) DEFAULT NULL,
  `harga` int(11) NOT NULL,
  `satuan` varchar(50) DEFAULT NULL,
  `gambar_url` text DEFAULT NULL,
  `deskripsi` text DEFAULT NULL,
  `tersedia` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `stok` int(11) DEFAULT 0,
  `is_bundle` tinyint(1) DEFAULT 0,
  PRIMARY KEY (`id`),
  KEY `idx_produk_stok` (`stok`, `is_bundle`),
  KEY `idx_produk_kategori` (`kategori`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `produk` (`id`, `nama_produk`, `kategori`, `harga`, `satuan`, `gambar_url`, `deskripsi`, `tersedia`, `created_at`, `stok`, `is_bundle`) VALUES
(1, 'Beras Gandrung berat 5kg Rp 103.000,00', 'Beras & Sembako', 103000, 'karung', 'https://res.cloudinary.com/bvwttel5/image/upload/v1784789769/alfashop/products/itweqieqnimyhn7vn4yv.jpg', 'Beras Gandrung Premium - 5 kg', 1, '2026-05-06 04:49:22', 19, 0);

-- 7. Table structure for table `detail_pesanan`
CREATE TABLE IF NOT EXISTS `detail_pesanan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `pesanan_id` int(11) NOT NULL,
  `produk_id` int(11) NOT NULL,
  `jumlah` int(11) NOT NULL,
  `subtotal` int(11) NOT NULL,
  `variasi_id` int(11) DEFAULT NULL,
  `nama_variasi` varchar(100) DEFAULT NULL,
  `promo_kupon_id` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `pesanan_id` (`pesanan_id`),
  KEY `produk_id` (`produk_id`),
  CONSTRAINT `detail_pesanan_ibfk_1` FOREIGN KEY (`pesanan_id`) REFERENCES `pesanan` (`id`) ON DELETE CASCADE,
  CONSTRAINT `detail_pesanan_ibfk_2` FOREIGN KEY (`produk_id`) REFERENCES `produk` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 8. Table structure for table `users`
CREATE TABLE IF NOT EXISTS `users` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `name` varchar(255) NOT NULL,
  `email` varchar(255) NOT NULL,
  `whatsapp` varchar(20) DEFAULT NULL,
  `password` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  `role` enum('admin','pelanggan') DEFAULT 'pelanggan',
  `poin` int(11) NOT NULL DEFAULT 0,
  `total_poin_diperoleh` int(11) NOT NULL DEFAULT 0,
  PRIMARY KEY (`id`),
  UNIQUE KEY `email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `users` (`id`, `name`, `email`, `whatsapp`, `password`, `created_at`, `role`, `poin`, `total_poin_diperoleh`) VALUES
(2, 'Aska Dafia Ramadhani', 'ramadhanidafian5@gmail.com', '62 813-2913-732', '$2b$10$D/ii/HPvInbROJKzKfZk5eKZDX27pA2cjkoYkfh/nKRpOsJTU6eB6', '2026-05-14 06:36:17', 'pelanggan', 1124, 1174),
(3, 'Anis Nur Aini', 'admin@alfashop.com', '087728450708', '$2b$10$gv0xvI9tp/vzFhdGomUFP.EFsoSggMqZLcW2H9Kb1PGsT6hdkrd/e', '2026-06-01 15:15:22', 'admin', 0, 0),
(4, 'Alditiar Safara', 'alditiarsafara@gmail.com', NULL, '$2b$10$aa0rfMwaSawe1Kx4Odtghe096ziZwi9NSN8PQ5paIo0CKBJ.oJ9Ja', '2026-11-22 13:16:08', 'pelanggan', 0, 0);

-- 9. Table structure for table `voucher`
CREATE TABLE IF NOT EXISTS `voucher` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `kode` varchar(50) NOT NULL,
  `jenis` enum('persen','nominal') NOT NULL DEFAULT 'persen',
  `nilai` int(11) NOT NULL COMMENT 'Persentase atau Nominal potongan',
  `min_belanja` int(11) DEFAULT 0 COMMENT 'Minimal total belanja agar voucher berlaku',
  `max_diskon` int(11) DEFAULT NULL COMMENT 'Batas maksimal diskon (khusus jenis persen)',
  `kuota` int(11) DEFAULT NULL COMMENT 'NULL = tidak terbatas',
  `digunakan` int(11) DEFAULT 0 COMMENT 'Berapa kali sudah dipakai',
  `aktif` tinyint(1) DEFAULT 1,
  `berlaku_sampai` date DEFAULT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `kode` (`kode`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 10. Table structure for table `variasi_produk`
CREATE TABLE IF NOT EXISTS `variasi_produk` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `produk_id` int(11) NOT NULL,
  `nama_variasi` varchar(100) NOT NULL,
  `harga` int(11) NOT NULL,
  `stok` int(11) NOT NULL DEFAULT 0,
  `harga_grosir` int(11) DEFAULT NULL,
  `min_grosir` int(11) DEFAULT NULL,
  PRIMARY KEY (`id`),
  KEY `produk_id` (`produk_id`),
  CONSTRAINT `variasi_produk_ibfk_1` FOREIGN KEY (`produk_id`) REFERENCES `produk` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 11. Table structure for table `detail_bundling`
CREATE TABLE IF NOT EXISTS `detail_bundling` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `bundle_id` int(11) NOT NULL,
  `produk_id` int(11) NOT NULL,
  `jumlah` int(11) NOT NULL,
  PRIMARY KEY (`id`),
  KEY `bundle_id` (`bundle_id`),
  KEY `produk_id` (`produk_id`),
  CONSTRAINT `detail_bundling_ibfk_1` FOREIGN KEY (`bundle_id`) REFERENCES `produk` (`id`) ON DELETE CASCADE,
  CONSTRAINT `detail_bundling_ibfk_2` FOREIGN KEY (`produk_id`) REFERENCES `produk` (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 12. Table structure for table `reward_poin`
CREATE TABLE IF NOT EXISTS `reward_poin` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `nama_reward` varchar(255) NOT NULL,
  `deskripsi` text DEFAULT NULL,
  `poin_dibutuhkan` int(11) NOT NULL,
  `tipe_diskon` enum('nominal','persen') NOT NULL DEFAULT 'nominal',
  `nilai_diskon` int(11) NOT NULL,
  `min_belanja` int(11) DEFAULT 0,
  `max_diskon` int(11) DEFAULT NULL,
  `masa_berlaku_hari` int(11) DEFAULT 30,
  `aktif` tinyint(1) DEFAULT 1,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

INSERT INTO `reward_poin` (`id`, `nama_reward`, `deskripsi`, `poin_dibutuhkan`, `tipe_diskon`, `nilai_diskon`, `min_belanja`, `max_diskon`, `masa_berlaku_hari`, `aktif`, `created_at`) VALUES
(1, 'Voucher Belanja Rp 5.000', 'Potongan Rp 5.000 untuk belanja min. Rp 35.000', 50, 'nominal', 5000, 35000, NULL, 30, 1, '2026-11-22 08:04:48'),
(2, 'Voucher Belanja Rp 10.000', 'Potongan Rp 10.000 untuk belanja min. Rp 60.000', 100, 'nominal', 10000, 60000, NULL, 30, 1, '2026-11-22 08:04:48'),
(3, 'Voucher Diskon 10%', 'Diskon 10% (Maks. Rp 20.000) untuk belanja min. Rp 50.000', 150, 'persen', 10, 50000, 20000, 30, 1, '2026-11-22 08:04:48'),
(4, 'Voucher Belanja Rp 25.000', 'Potongan Rp 25.000 untuk belanja min. Rp 120.000', 200, 'nominal', 25000, 120000, NULL, 30, 1, '2026-11-22 08:04:48'),
(5, 'Voucher Super Hemat Rp 50.000', 'Potongan Rp 50.000 untuk belanja min. Rp 200.000', 400, 'nominal', 50000, 200000, NULL, 30, 1, '2026-11-22 08:04:48');

-- 13. Table structure for table `voucher_pelanggan`
CREATE TABLE IF NOT EXISTS `voucher_pelanggan` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `reward_id` int(11) DEFAULT NULL,
  `kode_voucher` varchar(50) NOT NULL,
  `tipe_diskon` enum('nominal','persen') NOT NULL,
  `nilai_diskon` int(11) NOT NULL,
  `min_belanja` int(11) DEFAULT 0,
  `max_diskon` int(11) DEFAULT NULL,
  `sudah_dipakai` tinyint(1) DEFAULT 0,
  `pesanan_id` int(11) DEFAULT NULL,
  `berlaku_sampai` datetime NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  UNIQUE KEY `kode_voucher` (`kode_voucher`),
  KEY `user_id` (`user_id`),
  KEY `kode_voucher_2` (`kode_voucher`),
  KEY `sudah_dipakai` (`sudah_dipakai`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

-- 14. Table structure for table `riwayat_poin`
CREATE TABLE IF NOT EXISTS `riwayat_poin` (
  `id` int(11) NOT NULL AUTO_INCREMENT,
  `user_id` int(11) NOT NULL,
  `pesanan_id` int(11) DEFAULT NULL,
  `tipe` enum('masuk','keluar') NOT NULL,
  `jumlah_poin` int(11) NOT NULL,
  `saldo_akhir` int(11) NOT NULL,
  `keterangan` varchar(255) NOT NULL,
  `created_at` timestamp NOT NULL DEFAULT current_timestamp(),
  PRIMARY KEY (`id`),
  KEY `user_id` (`user_id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_general_ci;

SET FOREIGN_KEY_CHECKS = 1;
