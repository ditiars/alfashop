import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin, normalizeWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";
import {
  syncProductStockFromVariations,
  sendWhatsAppMessage,
} from "@/lib/order-helpers";

function parseMemberId(raw: unknown): number | null {
  if (!raw) return null;
  const s = String(raw).trim().toUpperCase();
  const match = s.match(/^ALFA-0*(\d+)(?:-\d+)?$/);
  if (match) return Number(match[1]);
  if (/^\d{1,6}$/.test(s)) return Number(s);
  return null;
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const body = await request.json();
    const { total_harga, items, nama_pelanggan, whatsapp, member_id } = body;

    if (!items || !Array.isArray(items) || items.length === 0) {
      return NextResponse.json(
        { error: "Keranjang kasir masih kosong." },
        { status: 400 },
      );
    }

    // Cari akun pelanggan jika kasir memasukkan Member ID / QR atau No. WA
    let matchedUser: any = null;
    const parsedMemberUserId = parseMemberId(member_id);
    if (parsedMemberUserId) {
      const uRows: any = await query(
        "SELECT id, name, whatsapp, poin, total_poin_diperoleh FROM users WHERE id = ? LIMIT 1",
        [parsedMemberUserId],
      );
      if (uRows.length > 0) matchedUser = uRows[0];
    }

    const normWA = normalizeWhatsApp(whatsapp);
    if (!matchedUser && normWA.length >= 8) {
      const suffix9 = normWA.slice(-9);
      const uRows: any = await query(
        `SELECT id, name, whatsapp, poin, total_poin_diperoleh FROM users 
         WHERE REPLACE(REPLACE(REPLACE(whatsapp, ' ', ''), '-', ''), '+', '') LIKE ? 
         LIMIT 1`,
        [`%${suffix9}%`],
      );
      if (uRows.length > 0) matchedUser = uRows[0];
    }

    // Validasi & hitung ulang item dari DB agar harga/diskon/variasi akurat
    let subtotalAktual = 0;
    const validatedItems: any[] = [];

    for (const item of items) {
      const prodId = Number(item.id);
      const qty = Number(item.qty || 0);
      const variasiId = item.variasi_id ? Number(item.variasi_id) : null;
      if (!prodId || qty <= 0) {
        return NextResponse.json(
          { error: "Item transaksi tidak valid." },
          { status: 400 },
        );
      }

      const dbProd: any = await query(
        `SELECT p.id, p.nama_produk, p.harga, p.stok, p.is_bundle, k.id AS promo_kupon_id, k.nilai_diskon AS promo_nominal
         FROM produk p
         LEFT JOIN kupon k 
           ON k.produk_id = p.id 
           AND k.aktif = 1 
           AND k.tipe_diskon = 'nominal' 
           AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= NOW())
           AND (k.kuota IS NULL OR k.digunakan < k.kuota)
         WHERE p.id = ? LIMIT 1`,
        [prodId],
      );

      if (dbProd.length === 0) {
        return NextResponse.json(
          { error: `Produk ID ${prodId} tidak ditemukan.` },
          { status: 400 },
        );
      }

      const prod = dbProd[0];
      const promoNominal = Number(prod.promo_nominal || 0);
      let hargaSatuan = Math.max(0, Number(prod.harga) - promoNominal);
      let namaVariasi: string | null = null;

      if (variasiId) {
        const vRows: any = await query(
          "SELECT * FROM variasi_produk WHERE id = ? AND produk_id = ? LIMIT 1",
          [variasiId, prodId],
        );
        if (vRows.length > 0) {
          const v = vRows[0];
          namaVariasi = v.nama_variasi;
          const isGrosir =
            Number(v.harga_grosir) > 0 &&
            Number(v.min_grosir) > 0 &&
            qty >= Number(v.min_grosir);
          const baseVarHarga = isGrosir ? Number(v.harga_grosir) : Number(v.harga);
          hargaSatuan = Math.max(0, baseVarHarga - promoNominal);
        }
      } else if (item.harga !== undefined) {
        // Hormati harga item yang valid jika tidak pakai variasi
        hargaSatuan = Number(item.harga);
      }

      const subtotalItem = qty * hargaSatuan;
      subtotalAktual += subtotalItem;

      validatedItems.push({
        id: prod.id,
        qty,
        variasi_id: variasiId,
        nama_variasi: namaVariasi,
        promo_kupon_id: prod.promo_kupon_id || null,
        is_bundle: Number(prod.is_bundle) === 1,
        subtotal: subtotalItem,
      });
    }

    const totalFinal =
      subtotalAktual > 0 ? subtotalAktual : Number(total_harga || 0);
    const poinDidapat = Math.floor(totalFinal / 10000);
    const finalCustomerName =
      matchedUser?.name || nama_pelanggan?.trim() || "Pembeli Offline (Kasir)";
    const finalWA = whatsapp?.trim() || matchedUser?.whatsapp || "-";

    // 1. Simpan ke tabel pesanan utama
    const resultOrder: any = await query(
      `INSERT INTO pesanan (user_id, nama_pelanggan, whatsapp, alamat, subtotal_produk, ongkir, total_harga, status, metode_pengiriman, metode_pembayaran, poin_didapat) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        matchedUser?.id || null,
        finalCustomerName,
        finalWA,
        "Toko AlfaShop (POS Kasir)",
        totalFinal,
        0,
        totalFinal,
        "Selesai",
        "kasir",
        "tunai",
        poinDidapat,
      ],
    );

    const orderId = resultOrder.insertId;

    // 2. Looping memproses setiap barang di keranjang (termasuk bundle & variasi)
    const lowStockItems: { nama: string; stok: number }[] = [];

    for (const item of validatedItems) {
      await query(
        "INSERT INTO detail_pesanan (pesanan_id, produk_id, variasi_id, nama_variasi, promo_kupon_id, jumlah, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          orderId,
          item.id,
          item.variasi_id,
          item.nama_variasi,
          item.promo_kupon_id,
          item.qty,
          item.subtotal,
        ],
      );

      if (item.is_bundle) {
        const bundleComponents: any = await query(
          "SELECT produk_id, jumlah FROM detail_bundling WHERE bundle_id = ?",
          [item.id],
        );
        for (const sub of bundleComponents) {
          const qtyPotong = Number(sub.jumlah) * Number(item.qty);
          await query(
            "UPDATE produk SET stok = GREATEST(0, stok - ?) WHERE id = ?",
            [qtyPotong, sub.produk_id],
          );
          await query(
            "UPDATE produk SET tersedia = 0 WHERE id = ? AND stok <= 0",
            [sub.produk_id],
          );
          const cekSub: any = await query(
            "SELECT stok, nama_produk FROM produk WHERE id = ? LIMIT 1",
            [sub.produk_id],
          );
          if (cekSub.length > 0 && cekSub[0].stok <= 5) {
            lowStockItems.push({
              nama: cekSub[0].nama_produk,
              stok: cekSub[0].stok,
            });
          }
        }
      } else if (item.variasi_id) {
        await query(
          "UPDATE variasi_produk SET stok = GREATEST(0, stok - ?) WHERE id = ?",
          [item.qty, item.variasi_id],
        );
        await syncProductStockFromVariations(item.id);

        const cekVar: any = await query(
          "SELECT vp.stok, vp.nama_variasi, p.nama_produk FROM variasi_produk vp JOIN produk p ON p.id = vp.produk_id WHERE vp.id = ? LIMIT 1",
          [item.variasi_id],
        );
        if (cekVar.length > 0 && cekVar[0].stok <= 5) {
          lowStockItems.push({
            nama: `${cekVar[0].nama_produk} (${cekVar[0].nama_variasi})`,
            stok: cekVar[0].stok,
          });
        }
      } else {
        await query(
          "UPDATE produk SET stok = GREATEST(0, stok - ?) WHERE id = ?",
          [item.qty, item.id],
        );
        await query(
          "UPDATE produk SET tersedia = 0 WHERE id = ? AND stok <= 0",
          [item.id],
        );
        const cekStok: any = await query(
          "SELECT stok, nama_produk FROM produk WHERE id = ? LIMIT 1",
          [item.id],
        );
        if (cekStok.length > 0 && cekStok[0].stok <= 5) {
          lowStockItems.push({
            nama: cekStok[0].nama_produk,
            stok: cekStok[0].stok,
          });
        }
      }

      if (item.promo_kupon_id) {
        await query(
          "UPDATE kupon SET digunakan = digunakan + ? WHERE id = ?",
          [item.qty, item.promo_kupon_id],
        );
      }
    }

    // 3. Berikan Poin Loyalitas Otomatis jika pelanggan terdaftar ditemukan
    let poinAwarded = 0;
    if (matchedUser && poinDidapat > 0) {
      const newPoin = (matchedUser.poin || 0) + poinDidapat;
      const newTotal = (matchedUser.total_poin_diperoleh || 0) + poinDidapat;
      await query(
        "UPDATE users SET poin = ?, total_poin_diperoleh = ? WHERE id = ?",
        [newPoin, newTotal, matchedUser.id],
      );
      await query(
        "INSERT INTO riwayat_poin (user_id, pesanan_id, tipe, jumlah_poin, saldo_akhir, keterangan) VALUES (?, ?, 'masuk', ?, ?, ?)",
        [
          matchedUser.id,
          orderId,
          poinDidapat,
          newPoin,
          `Dapat poin dari belanja Kasir #ORD-${orderId.toString().padStart(4, "0")} (Rp ${totalFinal.toLocaleString("id-ID")})`,
        ],
      );
      poinAwarded = poinDidapat;
    }

    // 4. Kirim Notif Stok Menipis ke WA Admin (Jika Ada)
    if (lowStockItems.length > 0) {
      const pengaturanDB: any = await query(
        "SELECT whatsapp_admin, nomor_wa_admin FROM pengaturan LIMIT 1",
      );
      const waAdmin =
        pengaturanDB[0]?.whatsapp_admin || pengaturanDB[0]?.nomor_wa_admin;

      if (waAdmin) {
        const uniqueItems = Array.from(
          new Map(lowStockItems.map((item) => [item.nama, item])).values(),
        );
        let listBarang = "";
        uniqueItems.forEach((item, index) => {
          listBarang += `${index + 1}. ${item.nama} (Sisa: ${item.stok})\n`;
        });
        const pesanAdmin = `⚠️ *Peringatan Stok Menipis (Kasir)*\n\nHalo Admin, ada transaksi baru di kasir (Order #${orderId}) dan stok beberapa barang mencapai batas minimum (<= 5):\n\n${listBarang}\nHarap segera re-stok. Terima kasih.`;
        await sendWhatsAppMessage(waAdmin, pesanAdmin);
      }
    }

    return NextResponse.json(
      {
        success: true,
        message: "Transaksi berhasil & Stok otomatis dikurangi",
        pesanan_id: orderId,
        poin_awarded: poinAwarded,
        pelanggan_nama: matchedUser?.name || null,
      },
      { status: 201 },
    );
  } catch (error: any) {
    console.error("🔥 ERROR API KASIR:", error.message);
    return NextResponse.json(
      { error: "Gagal memproses transaksi kasir." },
      { status: 500 },
    );
  }
}
