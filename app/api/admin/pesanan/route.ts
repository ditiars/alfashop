import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin, normalizeWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";
import {
  restoreOrderResourcesOnCancel,
  sendWhatsAppMessage,
} from "@/lib/order-helpers";
import { calculateEarnedPoints } from "@/lib/points";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (id) {
      const pesananData: any = await query(
        "SELECT * FROM pesanan WHERE id = ?",
        [id],
      );
      if (pesananData.length === 0) {
        return NextResponse.json(
          { error: "Pesanan tidak ditemukan" },
          { status: 404 },
        );
      }

      const order = pesananData[0];
      const detailData: any = await query(
        `
        SELECT dp.pesanan_id, dp.variasi_id, dp.nama_variasi, dp.jumlah as quantity, dp.subtotal, p.nama_produk as name, COALESCE(ROUND(dp.subtotal / NULLIF(dp.jumlah, 0)), p.harga) as price, p.gambar_url as gambar
        FROM detail_pesanan dp
        JOIN produk p ON dp.produk_id = p.id
        WHERE dp.pesanan_id = ?
      `,
        [id],
      );

      order.item_pesanan = detailData;
      return NextResponse.json(order);
    }

    const pesananData: any = await query(
      "SELECT id, user_id, nama_pelanggan, whatsapp, alamat, subtotal_produk, ongkir, total_harga, potongan_harga, kode_voucher, metode_pengiriman, metode_pembayaran, catatan, status, created_at FROM pesanan ORDER BY created_at DESC",
    );

    const detailData: any = await query(`
      SELECT dp.pesanan_id, dp.variasi_id, dp.nama_variasi, dp.jumlah as quantity, p.nama_produk as name, COALESCE(ROUND(dp.subtotal / NULLIF(dp.jumlah, 0)), p.harga) as price 
      FROM detail_pesanan dp
      JOIN produk p ON dp.produk_id = p.id
    `);

    const detailMap = new Map<number, any[]>();
    for (const d of detailData) {
      const list = detailMap.get(d.pesanan_id);
      if (list) {
        list.push(d);
      } else {
        detailMap.set(d.pesanan_id, [d]);
      }
    }

    const result = pesananData.map((order: any) => ({
      ...order,
      item_pesanan: detailMap.get(order.id) || [],
    }));

    return NextResponse.json(result);
  } catch (error: any) {
    console.error("🔥 Error API Get Pesanan:", error.message);
    return NextResponse.json(
      { error: "Gagal mengambil data pesanan" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { id, status } = await request.json();

    if (!id || !status) {
      return NextResponse.json(
        { error: "ID dan Status wajib dikirim" },
        { status: 400 },
      );
    }

    const pesananRows: any = await query(
      "SELECT id, user_id, nama_pelanggan, whatsapp, subtotal_produk, ongkir, potongan_harga, total_harga, kode_voucher, poin_digunakan, metode_pengiriman, alamat, status FROM pesanan WHERE id = ?",
      [id],
    );

    if (pesananRows.length === 0) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan" },
        { status: 404 },
      );
    }

    const pesananSebelumnya = pesananRows[0];
    const prevStatusLower = (pesananSebelumnya.status || "").trim().toLowerCase();
    const nextStatusLower = status.trim().toLowerCase();
    const {
      user_id,
      nama_pelanggan,
      whatsapp,
      subtotal_produk,
      ongkir,
      potongan_harga,
      total_harga,
      kode_voucher,
      poin_digunakan,
      metode_pengiriman,
      alamat,
    } = pesananSebelumnya;

    if (prevStatusLower === "dibatalkan" && nextStatusLower !== "dibatalkan") {
      return NextResponse.json(
        { error: "Pesanan yang sudah dibatalkan tidak dapat diubah lagi" },
        { status: 400 },
      );
    }

    if (nextStatusLower === "dibatalkan" && prevStatusLower === "selesai") {
      return NextResponse.json(
        { error: "Pesanan yang sudah selesai tidak dapat dibatalkan" },
        { status: 400 },
      );
    }

    await query("UPDATE pesanan SET status = ? WHERE id = ?", [status, id]);

    // Kembalikan stok, voucher & poin yang dipakai jika dibatalkan oleh admin
    if (nextStatusLower === "dibatalkan" && prevStatusLower !== "dibatalkan") {
      await restoreOrderResourcesOnCancel(
        Number(id),
        kode_voucher,
        user_id ? Number(user_id) : null,
        poin_digunakan,
      );
    }

    // LOGIKA POIN LOYALITAS OTOMATIS (Hanya transaksi Website, min subtotal Rp 25.000 => flat 10 poin):
    let poinDidapat = 0;
    let saldoPoinTerbaru = 0;
    let userPenerimaPoin: any = null;
    const isKasirOrder =
      String(metode_pengiriman || "").toLowerCase() === "kasir" ||
      String(alamat || "").toLowerCase().includes("pos kasir");

    if (nextStatusLower === "selesai" && !isKasirOrder) {
      const subtotalBasis =
        Number(subtotal_produk || 0) > 0
          ? Number(subtotal_produk)
          : Math.max(
              0,
              Number(total_harga || 0) +
                Number(potongan_harga || 0) -
                Number(ongkir || 0),
            );
      poinDidapat = calculateEarnedPoints(subtotalBasis);

      const cekRiwayatPoin: any = await query(
        "SELECT id FROM riwayat_poin WHERE pesanan_id = ? AND tipe = 'masuk' LIMIT 1",
        [id],
      );

      if (cekRiwayatPoin.length === 0 && poinDidapat > 0) {
        if (user_id) {
          const uById: any = await query(
            "SELECT id, name, poin, total_poin_diperoleh FROM users WHERE id = ? LIMIT 1",
            [user_id],
          );
          if (uById.length > 0) {
            userPenerimaPoin = uById[0];
          }
        }

        if (!userPenerimaPoin) {
          const cleanWA = normalizeWhatsApp(whatsapp);
          if (cleanWA.length >= 8) {
            const suffix9 = cleanWA.slice(-9);
            const userRows: any = await query(
              `SELECT id, name, poin, total_poin_diperoleh FROM users 
               WHERE REPLACE(REPLACE(REPLACE(whatsapp, ' ', ''), '-', ''), '+', '') LIKE ? 
               LIMIT 1`,
              [`%${suffix9}%`],
            );
            if (userRows.length > 0) {
              userPenerimaPoin = userRows[0];
            }
          }
        }

        if (userPenerimaPoin) {
          saldoPoinTerbaru = (userPenerimaPoin.poin || 0) + poinDidapat;
          const totalAkumulasiBaru =
            (userPenerimaPoin.total_poin_diperoleh || 0) + poinDidapat;

          await query(
            "UPDATE users SET poin = ?, total_poin_diperoleh = ? WHERE id = ?",
            [saldoPoinTerbaru, totalAkumulasiBaru, userPenerimaPoin.id],
          );

          await query(
            "INSERT INTO riwayat_poin (user_id, pesanan_id, tipe, jumlah_poin, saldo_akhir, keterangan) VALUES (?, ?, 'masuk', ?, ?, ?)",
            [
              userPenerimaPoin.id,
              id,
              poinDidapat,
              saldoPoinTerbaru,
              `Dapat poin dari pesanan #ORD-${id.toString().padStart(4, "0")} (Subtotal Rp ${subtotalBasis.toLocaleString("id-ID")})`,
            ],
          );
        }
      }
    }

    // Kirim Notifikasi WA
    let pesanWA = "";
    if (nextStatusLower === "dikirim") {
      pesanWA = `Halo *${nama_pelanggan}*! 👋\n\nPesanan Anda dengan nomor *#ORD-${id.toString().padStart(4, "0")}* saat ini sedang **dalam perjalanan** dikirim oleh kurir ke alamat Anda.\n\nHarap tunggu kedatangan kurir kami ya. Terima kasih!`;
    } else if (nextStatusLower === "siap diambil") {
      pesanWA = `Halo *${nama_pelanggan}*! 👋\n\nPesanan Anda dengan nomor *#ORD-${id.toString().padStart(4, "0")}* sudah selesai disiapkan dan **siap untuk diambil** di toko.\n\nSilakan datang ke toko kami untuk mengambil pesanan Anda. Terima kasih!`;
    } else if (nextStatusLower === "selesai") {
      if (poinDidapat > 0 && userPenerimaPoin) {
        pesanWA = `Halo *${nama_pelanggan}*! 🎉\n\nPesanan Anda *#ORD-${id.toString().padStart(4, "0")}* telah **SELESAI**.\n\n⭐ *Selamat! Anda mendapatkan +${poinDidapat} Poin Loyalitas AlfaShop* dari transaksi ini.\n💰 Saldo Poin Anda sekarang: *${saldoPoinTerbaru} Poin*.\n\nKumpulkan terus poin belanja Anda dan tukarkan dengan Voucher Belanja eksklusif di aplikasi AlfaShop! Terima kasih telah berbelanja bersama kami. 🙏`;
      } else {
        pesanWA = `Halo *${nama_pelanggan}*! 🎉\n\nPesanan Anda *#ORD-${id.toString().padStart(4, "0")}* telah **SELESAI**.\n\nTerima kasih telah berbelanja di AlfaShop! Semoga produk bermanfaat dan kami nantikan pesanan Anda berikutnya. 🙏`;
      }
    } else if (nextStatusLower === "dibatalkan" && prevStatusLower !== "dibatalkan") {
      pesanWA = `Halo *${nama_pelanggan}*, mohon maaf pesanan *#ORD-${id.toString().padStart(4, "0")}* telah dibatalkan oleh admin toko. Jika menggunakan voucher, voucher Anda telah dikembalikan. Silakan hubungi admin jika ada pertanyaan.`;
    }

    if (pesanWA && normalizeWhatsApp(whatsapp)) {
      await sendWhatsAppMessage(whatsapp, pesanWA);
    }

    return NextResponse.json({
      success: true,
      message: `Status pesanan ${id} berhasil diupdate jadi ${status}`,
    });
  } catch (error: any) {
    console.error("🔥 Error API Update Status Pesanan:", error.message);
    return NextResponse.json(
      { error: "Gagal update status pesanan" },
      { status: 500 },
    );
  }
}
