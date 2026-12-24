import { pool } from "@/lib/mysql";

let schemaReadyPromise: Promise<void> | null = null;

async function runMigrations(): Promise<void> {
  const statements = [
    // Pengaturan toko
    "ALTER TABLE pengaturan ADD COLUMN min_belanja_kurir INT(11) DEFAULT 150000",
    // Pesanan: hubungkan dengan user_id, metode pengiriman/pembayaran, ongkir, subtotal, catatan, poin
    "ALTER TABLE pesanan ADD COLUMN user_id INT(11) NULL",
    "ALTER TABLE pesanan ADD COLUMN subtotal_produk INT(11) DEFAULT 0",
    "ALTER TABLE pesanan ADD COLUMN ongkir INT(11) DEFAULT 0",
    "ALTER TABLE pesanan ADD COLUMN metode_pengiriman VARCHAR(30) DEFAULT 'ambil'",
    "ALTER TABLE pesanan ADD COLUMN metode_pembayaran VARCHAR(30) DEFAULT 'qris'",
    "ALTER TABLE pesanan ADD COLUMN catatan TEXT NULL",
    "ALTER TABLE pesanan ADD COLUMN poin_didapat INT(11) DEFAULT 0",
    "ALTER TABLE pesanan ADD COLUMN poin_digunakan INT(11) DEFAULT 0",
    "ALTER TABLE pesanan ADD COLUMN potongan_poin INT(11) DEFAULT 0",
    // Detail pesanan: simpan variasi & promo kupon untuk keperluan nota & rollback stok/kuota saat batal
    "ALTER TABLE detail_pesanan ADD COLUMN variasi_id INT(11) NULL",
    "ALTER TABLE detail_pesanan ADD COLUMN nama_variasi VARCHAR(100) NULL",
    "ALTER TABLE detail_pesanan ADD COLUMN promo_kupon_id INT(11) NULL",
    // Pelanggan: hubungkan eksplisit ke users.id agar tidak bentrok dengan auto_increment pelanggan.id
    "ALTER TABLE pelanggan ADD COLUMN user_id INT(11) NULL",
  ];

  for (const sql of statements) {
    try {
      await pool.query(sql);
    } catch {
      // Abaikan jika kolom sudah ada (ER_DUP_FIELDNAME)
    }
  }
}

export async function ensureSchema(): Promise<void> {
  if (!schemaReadyPromise) {
    schemaReadyPromise = runMigrations().catch((err) => {
      schemaReadyPromise = null;
      throw err;
    });
  }
  return schemaReadyPromise;
}
