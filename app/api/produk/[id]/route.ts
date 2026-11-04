import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";

export const dynamic = "force-dynamic";

export async function GET(request: Request, context: any) {
  try {
    const params = await context.params;
    const idDicari = params.id;
    const data: any = await query(
      `
      SELECT p.*, k.nilai_diskon AS promo_nominal 
      FROM produk p
      LEFT JOIN kupon k 
        ON k.produk_id = p.id 
        AND k.aktif = 1 
        AND k.tipe_diskon = 'nominal' 
        AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= NOW())
        AND (k.kuota IS NULL OR k.digunakan < k.kuota)
      WHERE p.id = ?
      LIMIT 1
    `,
      [idDicari],
    );

    if (!data || data.length === 0) {
      return NextResponse.json(
        { error: `Produk ID ${idDicari} tidak ada di tabel!` },
        { status: 404 },
      );
    }

    const p = data[0];
    const isPromo = !!p.promo_nominal;
    const hargaAsli = p.harga;
    const hargaDiskon = isPromo
      ? Math.max(0, hargaAsli - p.promo_nominal)
      : hargaAsli;

    // Ambil data variasi
    const variasi: any = await query(
      "SELECT * FROM variasi_produk WHERE produk_id = ?",
      [idDicari],
    );

    const produk = {
      ...p,
      is_promo: isPromo,
      harga_asli: hargaAsli,
      harga: hargaDiskon,
      promo_nominal: p.promo_nominal,
      variasi: variasi,
    };

    return NextResponse.json(produk);
  } catch (error: any) {
    return NextResponse.json(
      { error: `Error Database: ${error.message}` },
      { status: 500 },
    );
  }
}

