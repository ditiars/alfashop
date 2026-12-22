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

    const variasi: any = await query(
      "SELECT * FROM variasi_produk WHERE produk_id = ?",
      [idDicari],
    );

    let bundleItems: any[] = [];
    let calculatedStock = Number(p.stok || 0);
    if (p.is_bundle) {
      bundleItems =
        ((await query(
          `SELECT db.produk_id, db.jumlah, p.id, p.nama_produk, p.gambar_url, p.satuan, p.harga, p.stok as stok_satuan
           FROM detail_bundling db
           JOIN produk p ON db.produk_id = p.id
           WHERE db.bundle_id = ?`,
          [idDicari],
        )) as any[]) || [];

      if (bundleItems.length > 0) {
        calculatedStock = Math.min(
          ...bundleItems.map((b: any) =>
            Math.floor(Number(b.stok_satuan || 0) / Math.max(1, Number(b.jumlah || 1))),
          ),
        );
      } else {
        calculatedStock = 0;
      }
    } else if (variasi.length > 0) {
      calculatedStock = variasi.reduce(
        (sum: number, v: any) => sum + Number(v.stok || 0),
        0,
      );
    }

    const firstGrosir = variasi.find((v: any) => Number(v.harga_grosir) > 0);
    const hargaGrosir = firstGrosir ? Number(firstGrosir.harga_grosir) : Number(p.harga_grosir || 0);
    const minGrosir = firstGrosir ? Number(firstGrosir.min_grosir) : Number(p.min_grosir || 0);

    const produk = {
      ...p,
      gambar: p.gambar_url || p.gambar || null,
      gambar_url: p.gambar_url || p.gambar || null,
      stok: calculatedStock,
      tersedia: p.tersedia === 1 || p.tersedia === true,
      is_bundle: p.is_bundle === 1 || p.is_bundle === true,
      is_promo: isPromo,
      harga_asli: hargaAsli,
      harga: hargaDiskon,
      promo_nominal: p.promo_nominal,
      harga_grosir: hargaGrosir,
      min_grosir: minGrosir,
      variasi: variasi,
      bundle_items: bundleItems,
    };

    return NextResponse.json(produk);
  } catch (error: any) {
    return NextResponse.json(
      { error: `Error Database: ${error.message}` },
      { status: 500 },
    );
  }
}
