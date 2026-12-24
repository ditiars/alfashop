import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const batalTerbaru: any = await query(
      'SELECT id, nama_pelanggan, total_harga, updated_at FROM pesanan WHERE status = "Dibatalkan" ORDER BY updated_at DESC LIMIT 1',
    );

    return NextResponse.json(batalTerbaru[0] || null, {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error: any) {
    console.error("Error DB Batal Baru:", error.message);
    return NextResponse.json({ error: "Gagal cek batal" }, { status: 500 });
  }
}
