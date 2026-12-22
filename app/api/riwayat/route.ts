import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth, normalizeWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const paramWa = searchParams.get("wa");
    const targetUserId = auth.user.id;

    // Ambil nomor WA terbaru dari user terautentikasi
    const uRows: any = await query(
      "SELECT whatsapp FROM users WHERE id = ? LIMIT 1",
      [targetUserId],
    );
    const userWa = uRows[0]?.whatsapp || auth.user.whatsapp || (auth.user.role === "admin" ? paramWa : "");
    const normWa = normalizeWhatsApp(userWa);

    let orders: any = [];
    if (normWa.length >= 8) {
      const shortWa = normWa.slice(-8);
      orders = await query(
        `SELECT * FROM pesanan 
         WHERE user_id = ? 
            OR (whatsapp IS NOT NULL AND whatsapp != '-' AND REPLACE(REPLACE(REPLACE(TRIM(whatsapp), '-', ''), ' ', ''), '+', '') LIKE ?)
         ORDER BY id DESC`,
        [targetUserId, `%${shortWa}%`],
      );
    } else {
      orders = await query(
        "SELECT * FROM pesanan WHERE user_id = ? ORDER BY id DESC",
        [targetUserId],
      );
    }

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
            dp.variasi_id,
            dp.nama_variasi,
            dp.jumlah AS qty,
            dp.jumlah,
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
    console.error("🔥 BONGKAR ERROR API RIWAYAT:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
