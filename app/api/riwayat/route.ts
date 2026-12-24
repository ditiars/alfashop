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
    const userWa =
      uRows[0]?.whatsapp ||
      auth.user.whatsapp ||
      (auth.user.role === "admin" ? paramWa : "");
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

      // Ambil stok komponen bundle jika diperlukan
      const bundleRows: any = await query(
        `SELECT db.bundle_id, db.jumlah, p.stok AS stok_satuan
         FROM detail_bundling db
         JOIN produk p ON p.id = db.produk_id`,
      );
      const bundleStockMap = new Map<number, number>();
      const bundleGroup = new Map<number, any[]>();
      for (const b of bundleRows || []) {
        const list = bundleGroup.get(b.bundle_id);
        if (list) list.push(b);
        else bundleGroup.set(b.bundle_id, [b]);
      }
      for (const [bId, comps] of bundleGroup.entries()) {
        const minStock = Math.min(
          ...comps.map((c) =>
            Math.floor(Number(c.stok_satuan || 0) / Math.max(1, Number(c.jumlah || 1))),
          ),
        );
        bundleStockMap.set(bId, Math.max(0, minStock));
      }

      for (let i = 0; i < orderIds.length; i += CHUNK_SIZE) {
        const chunk = orderIds.slice(i, i + CHUNK_SIZE);
        const placeholders = chunk.map(() => "?").join(",");
        const items: any = await query(
          `SELECT 
            dp.pesanan_id,
            dp.produk_id,
            dp.variasi_id,
            dp.nama_variasi,
            dp.jumlah AS qty,
            dp.jumlah,
            dp.subtotal, 
            p.id, 
            p.nama_produk, 
            p.gambar_url, 
            p.harga AS harga_produk, 
            p.stok AS stok_produk,
            p.tersedia,
            p.is_bundle,
            p.kategori,
            vp.harga AS variasi_harga,
            vp.stok AS variasi_stok,
            vp.harga_grosir AS variasi_harga_grosir,
            vp.min_grosir AS variasi_min_grosir,
            k.nilai_diskon AS promo_nominal
           FROM detail_pesanan dp 
           LEFT JOIN produk p ON dp.produk_id = p.id 
           LEFT JOIN variasi_produk vp ON dp.variasi_id = vp.id AND vp.produk_id = p.id
           LEFT JOIN kupon k 
             ON k.produk_id = p.id 
             AND k.aktif = 1 
             AND k.tipe_diskon = 'nominal' 
             AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= NOW())
             AND (k.kuota IS NULL OR k.digunakan < k.kuota)
           WHERE dp.pesanan_id IN (${placeholders})`,
          chunk,
        );

        for (const item of items) {
          const qty = Math.max(1, Number(item.jumlah || item.qty || 1));
          const hargaBeliLama = Math.round(Number(item.subtotal || 0) / qty);
          const promoNominal = Number(item.promo_nominal || 0);
          const adaProduk = item.id !== null && item.id !== undefined;

          const baseHargaSekarang =
            item.variasi_id && item.variasi_harga !== null && item.variasi_harga !== undefined
              ? Number(item.variasi_harga)
              : Number(item.harga_produk || 0);
          const hargaGrosir = Number(item.variasi_harga_grosir || 0);
          const minGrosir = Number(item.variasi_min_grosir || 0);
          const isGrosir = hargaGrosir > 0 && minGrosir > 0 && qty >= minGrosir;
          const hargaTerpakai = isGrosir ? hargaGrosir : baseHargaSekarang;

          const hargaRegulerSekarang = Math.max(0, baseHargaSekarang - promoNominal);
          const hargaSekarang = adaProduk
            ? Math.max(0, hargaTerpakai - promoNominal)
            : hargaBeliLama;

          const stokSekarang = !adaProduk
            ? 0
            : Number(item.is_bundle) === 1
              ? (bundleStockMap.get(Number(item.id)) ?? 0)
              : item.variasi_id && item.variasi_stok !== null && item.variasi_stok !== undefined
                ? Number(item.variasi_stok)
                : Number(item.stok_produk || 0);

          const tersediaSekarang =
            adaProduk &&
            Number(item.tersedia) !== 0 &&
            stokSekarang > 0 &&
            (!item.variasi_id || item.variasi_harga !== null);

          const hargaNaik =
            adaProduk &&
            hargaBeliLama > 0 &&
            hargaSekarang > hargaBeliLama;

          const enriched = {
            ...item,
            harga: hargaRegulerSekarang,
            harga_asli: baseHargaSekarang,
            harga_grosir: hargaGrosir,
            min_grosir: minGrosir,
            promo_nominal: promoNominal,
            stok: stokSekarang,
            harga_beli_lama: hargaBeliLama,
            harga_sekarang: hargaSekarang,
            harga_naik: hargaNaik,
            selisih_harga: hargaNaik ? hargaSekarang - hargaBeliLama : 0,
            tersedia_sekarang: tersediaSekarang,
          };

          const list = itemMap.get(item.pesanan_id);
          if (list) {
            list.push(enriched);
          } else {
            itemMap.set(item.pesanan_id, [enriched]);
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
