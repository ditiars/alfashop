import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const startDate = searchParams.get("startDate");
    const endDate = searchParams.get("endDate");

    let pesananQuery = `
      SELECT id, nama_pelanggan, total_harga, created_at, status 
      FROM pesanan 
      WHERE status = 'Selesai'
    `;
    const pesananParams: any[] = [];
    if (startDate && endDate) {
      pesananQuery += ` AND DATE(created_at) BETWEEN ? AND ?`;
      pesananParams.push(startDate, endDate);
    }
    pesananQuery += ` ORDER BY created_at DESC`;

    const pesananSelesai = await query(pesananQuery, pesananParams);

    let topProductsQuery = `
      SELECT p.nama_produk as name, SUM(dp.jumlah) as sales
      FROM detail_pesanan dp
      JOIN pesanan ps ON dp.pesanan_id = ps.id
      JOIN produk p ON dp.produk_id = p.id
      WHERE ps.status = 'Selesai'
    `;
    const queryParams: any[] = [];
    if (startDate && endDate) {
      topProductsQuery += ` AND DATE(ps.created_at) BETWEEN ? AND ?`;
      queryParams.push(startDate, endDate);
    }
    topProductsQuery += `
      GROUP BY p.id, p.nama_produk
      ORDER BY sales DESC
      LIMIT 5
    `;

    const topProducts = await query(topProductsQuery, queryParams);

    return NextResponse.json({
      pesanan: pesananSelesai,
      topProducts: topProducts,
    });
  } catch (error: any) {
    console.error("🔥 Error API Laporan:", error.message);
    return NextResponse.json(
      { error: "Gagal mengambil data laporan dari database" },
      { status: 500 },
    );
  }
}
