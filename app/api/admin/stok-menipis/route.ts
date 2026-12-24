import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const batasStok = 5;
    const produkMenipis: any = await query(
      `SELECT id, nama_produk, stok FROM produk 
       WHERE stok <= ? AND (is_bundle = 0 OR is_bundle IS NULL)
       UNION
       SELECT p.id, CONCAT(p.nama_produk, ' (', vp.nama_variasi, ')') AS nama_produk, vp.stok
       FROM variasi_produk vp
       JOIN produk p ON p.id = vp.produk_id
       WHERE vp.stok <= ?
       ORDER BY stok ASC`,
      [batasStok, batasStok],
    );

    return NextResponse.json(produkMenipis || [], {
      status: 200,
      headers: {
        "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
      },
    });
  } catch (error: any) {
    console.error("Error DB Stok Menipis:", error.message);
    return NextResponse.json({ error: "Gagal cek stok" }, { status: 500 });
  }
}
