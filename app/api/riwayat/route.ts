import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wa = searchParams.get("wa");

  try {
    let sql = "SELECT * FROM pesanan";
    let values: any[] = [];

    // Jika ada input WA, kita filter datanya
    if (wa) {
      sql += " WHERE whatsapp LIKE ?";
      values = [`%${wa}%`];
    }

    // KUNCI SUKSES: Ganti tgl_order menjadi id.
    // Mengurutkan dari ID terbesar otomatis menampilkan pesanan paling baru!
    sql += " ORDER BY id DESC";

    const orders: any = await query(sql, values);

    // Ambil detail pesanan (produk apa saja yang dibeli) dalam 1 batch query (Anti N+1 Query)
    if (orders.length > 0) {
      const orderIds = orders.map((o: any) => o.id);
      const itemMap = new Map<number, any[]>();
      const CHUNK_SIZE = 500;

      for (let i = 0; i < orderIds.length; i += CHUNK_SIZE) {
        const chunk = orderIds.slice(i, i + CHUNK_SIZE);
        const placeholders = chunk.map(() => "?").join(",");
        const items: any = await query(
          `SELECT 
            dp.pesanan_id,
            dp.jumlah AS qty, 
            dp.subtotal, 
            p.id, 
            p.nama_produk, 
            p.gambar_url, 
            p.harga, 
            p.stok,
            p.kategori
           FROM detail_pesanan dp 
           LEFT JOIN produk p ON dp.produk_id = p.id 
           WHERE dp.pesanan_id IN (${placeholders})`,
          chunk,
        );

        for (const item of items) {
          const list = itemMap.get(item.pesanan_id);
          if (list) {
            list.push(item);
          } else {
            itemMap.set(item.pesanan_id, [item]);
          }
        }
      }

      for (const order of orders) {
        order.items = itemMap.get(order.id) || [];
      }
    }

    return NextResponse.json(orders);
  } catch (error: any) {
    // Biar kalau error lagi, satpam MySQL-nya laporan langsung ke terminal VS Code
    console.error("🔥 BONGKAR ERROR API RIWAYAT:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
