import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const rows = await query(`
      SELECT 
        id,
        kode_kupon   AS kode,
        tipe_diskon  AS jenis,
        nilai_diskon AS nilai,
        min_belanja,
        max_diskon,
        kuota,
        digunakan,
        berlaku_sampai
      FROM kupon
      WHERE aktif = 1
        AND tipe_diskon = 'persen'
        AND kode_kupon IS NOT NULL
        AND (berlaku_sampai IS NULL OR berlaku_sampai >= NOW())
        AND (kuota IS NULL OR digunakan < kuota)
      ORDER BY created_at DESC
    `);
    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

