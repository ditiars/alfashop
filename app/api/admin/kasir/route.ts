import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const { total_harga, items } = body;

    // 1. Simpan ke tabel pesanan utama
    // Kita isi nilai default karena ini kasir offline (tanpa kurir & WA)
    const resultOrder: any = await query(
      `INSERT INTO pesanan (nama_pelanggan, whatsapp, alamat, total_harga, status) 
       VALUES (?, ?, ?, ?, ?)`,
      ["Pembeli Offline (Kasir)", "-", "Toko AlfaShop", total_harga, "Selesai"],
    );

    const orderId = resultOrder.insertId;

    // 2. Looping memproses setiap barang di keranjang
    const lowStockItems: { nama: string; stok: number }[] = [];

    for (const item of items) {
      const subtotalItem = item.qty * item.harga;

      // a. Simpan ke tabel detail_pesanan untuk riwayat belanja
      await query(
        "INSERT INTO detail_pesanan (pesanan_id, produk_id, jumlah, subtotal) VALUES (?, ?, ?, ?)",
        [orderId, item.id, item.qty, subtotalItem],
      );

      // b. 🔥 PENGURANGAN STOK OTOMATIS
      await query("UPDATE produk SET stok = stok - ? WHERE id = ?", [
        item.qty,
        item.id,
      ]);

      // c. 🔥 FITUR AUTO-KOSONG (Matikan toggle jika stok habis)
      await query("UPDATE produk SET tersedia = 0 WHERE id = ? AND stok <= 0", [
        item.id,
      ]);

      // d. CEK STOK MENIPIS
      const cekStok: any = await query(
        "SELECT stok, nama_produk FROM produk WHERE id = ? LIMIT 1",
        [item.id],
      );
      if (cekStok.length > 0 && cekStok[0].stok <= 5) {
        lowStockItems.push({
          nama: cekStok[0].nama_produk,
          stok: cekStok[0].stok,
        });
      }
    }

    // 3. Kirim Notif Stok Menipis ke WA Admin (Jika Ada)
    if (lowStockItems.length > 0) {
      try {
        const pengaturanDB: any = await query(
          "SELECT whatsapp_admin FROM pengaturan LIMIT 1",
        );
        const waAdmin = pengaturanDB[0]?.whatsapp_admin;

        if (waAdmin) {
          const uniqueItems = Array.from(
            new Map(lowStockItems.map((item) => [item.nama, item])).values(),
          );
          let listBarang = "";
          uniqueItems.forEach((item, index) => {
            listBarang += `${index + 1}. ${item.nama} (Sisa: ${item.stok})\n`;
          });

          const pesanAdmin = `⚠️ *Peringatan Stok Menipis (Kasir)*\n\nHalo Admin, ada transaksi baru di kasir (Order #${orderId}) dan stok beberapa barang sudah mencapai batas minimum (<= 5). Harap segera re-stok:\n\n${listBarang}\nTerima kasih.`;

          const formData = new FormData();
          formData.append("target", String(waAdmin));
          formData.append("message", pesanAdmin);
          formData.append("countryCode", "62");
          formData.append("delay", "2");

          await fetch("https://api.fonnte.com/send", {
            method: "POST",
            headers: {
              Authorization: process.env.FONNTE_TOKEN || "kPHFcZPkCqYqkF93hW1n",
            },
            body: formData,
          });
        }
      } catch (err) {
        console.error("🔥 Error Notif WA Admin (Kasir):", err);
      }
    }

    // 🔥 BAGIAN YANG DIPERBAIKI: Tambahkan pesanan_id agar Frontend bisa buka nota!
    return NextResponse.json(
      {
        success: true,
        message: "Transaksi berhasil & Stok otomatis dikurangi",
        pesanan_id: orderId,
      },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("🔥 ERROR API KASIR:", error.message);
    return NextResponse.json(
      { error: "Gagal memproses transaksi kasir." },
      { status: 500 },
    );
  }
}
