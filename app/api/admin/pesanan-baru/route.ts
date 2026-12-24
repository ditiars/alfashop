import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const pesananTerbaru: any = await query(
      "SELECT id, nama_pelanggan, total_harga, status, metode_pengiriman FROM pesanan ORDER BY id DESC LIMIT 1",
    );

    return NextResponse.json(pesananTerbaru[0] || null, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error: any) {
    console.error("Error DB Pesanan Baru:", error.message);
    return NextResponse.json({ error: "Gagal cek pesanan" }, { status: 500 });
  }
}
