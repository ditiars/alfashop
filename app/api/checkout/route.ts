import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth, isSameWhatsApp, normalizeWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";
import {
  syncProductStockFromVariations,
  sendWhatsAppMessage,
} from "@/lib/order-helpers";
import {
  calculateEarnedPoints,
  calculatePointDiscount,
} from "@/lib/points";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();

    // 0. VERIFIKASI STATUS OPERASIONAL TOKO & ATURAN PENGIRIMAN
    const tokoRows: any = await query(
      "SELECT * FROM pengaturan WHERE id = 1 LIMIT 1",
    );
    const pengaturanToko = tokoRows && tokoRows.length > 0 ? tokoRows[0] : null;
    if (pengaturanToko && Number(pengaturanToko.is_open) === 0) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Mohon maaf, toko AlfaShop saat ini sedang TUTUP sementara. Pesanan tidak dapat diproses saat ini.",
        },
        { status: 400 },
      );
    }

    const minBelanjaKurir =
      pengaturanToko?.min_belanja_kurir !== undefined &&
      pengaturanToko?.min_belanja_kurir !== null
        ? Number(pengaturanToko.min_belanja_kurir)
        : 150000;
    const ongkirToko =
      pengaturanToko?.ongkir !== undefined && pengaturanToko?.ongkir !== null
        ? Number(pengaturanToko.ongkir)
        : Number(pengaturanToko?.ongkir_standar || 0);

    const body = await request.json();
    const {
      userId: bodyUserId,
      ongkir,
      items,
      kode_voucher,
      poin_digunakan = 0,
      latitude,
      longitude,
      catatan = "",
      metode_pengiriman = "antar",
      metode_pembayaran = "qris",
    } = body;

    const userId = auth.user.id;
    if (bodyUserId && Number(bodyUserId) !== userId && auth.user.role !== "admin") {
      return NextResponse.json(
        { success: false, message: "Sesi pengguna tidak cocok. Silakan login ulang." },
        { status: 403 },
      );
    }

    const namaToko = pengaturanToko?.nama_toko || "AlfaShop";
    const alamatToko =
      pengaturanToko?.alamat_toko ||
      "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi";

    const fullName =
      body.fullName ||
      body.nama ||
      body.nama_pelanggan ||
      auth.user.name ||
      "Pelanggan AlfaShop";
    const whatsapp = String(body.whatsapp || body.no_wa || auth.user.whatsapp || "").trim();
    const address =
      body.address ||
      body.alamat ||
      (metode_pengiriman === "ambil"
        ? `Ambil di Toko ${namaToko} (${alamatToko})`
        : "Alamat Terdaftar");

    const userDb: any = await query(
      "SELECT whatsapp, poin FROM users WHERE id = ? LIMIT 1",
      [userId],
    );
    if (userDb.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Akun pelanggan tidak ditemukan di database",
        },
        { status: 401 },
      );
    }

    if (userDb[0].whatsapp && !isSameWhatsApp(userDb[0].whatsapp, whatsapp)) {
      return NextResponse.json(
        {
          success: false,
          message:
            "Keamanan: Nomor WhatsApp harus sama dengan yang terdaftar di profil Anda!",
        },
        { status: 403 },
      );
    }

    if (!whatsapp || normalizeWhatsApp(whatsapp) === "") {
      return NextResponse.json(
        {
          success: false,
          message: "Nomor WhatsApp wajib diisi untuk konfirmasi pesanan.",
        },
        { status: 400 },
      );
    }

    if (!items || items.length === 0) {
      return NextResponse.json(
        { success: false, message: "Keranjang kosong" },
        { status: 400 },
      );
    }

    // 1. Validasi Stok & Hitung Harga Aktual dari Database
    let subtotalAktual = 0;
    const validatedItems = [];

    for (const item of items) {
      const targetProdukId = Number(item.id ?? item.produk_id);
      const targetQty = Number(item.qty ?? item.jumlah ?? 0);
      const targetVariasiId = item.variasi_id ? Number(item.variasi_id) : null;

      if (!targetProdukId || targetQty <= 0) {
        return NextResponse.json(
          { success: false, message: "Data produk atau jumlah pesanan tidak valid." },
          { status: 400 },
        );
      }

      const dbProduct: any = await query(
        `
        SELECT p.id, p.nama_produk, p.harga, p.stok, p.tersedia, p.is_bundle, k.id AS promo_kupon_id, k.nilai_diskon AS promo_nominal 
        FROM produk p
        LEFT JOIN kupon k 
          ON k.produk_id = p.id 
          AND k.aktif = 1 
          AND k.tipe_diskon = 'nominal' 
          AND (k.berlaku_sampai IS NULL OR k.berlaku_sampai >= NOW())
          AND (k.kuota IS NULL OR k.digunakan < k.kuota)
        WHERE p.id = ? LIMIT 1
      `,
        [targetProdukId],
      );

      if (!dbProduct || dbProduct.length === 0) {
        return NextResponse.json(
          {
            success: false,
            message: `Produk dengan ID ${targetProdukId} tidak ditemukan.`,
          },
          { status: 400 },
        );
      }

      const produkAsli = dbProduct[0];
      if (Number(produkAsli.tersedia) === 0) {
        return NextResponse.json(
          {
            success: false,
            message: `Maaf, produk ${produkAsli.nama_produk} sedang tidak tersedia.`,
          },
          { status: 400 },
        );
      }

      const isPromo = !!produkAsli.promo_nominal;
      let hargaAktual = isPromo
        ? Math.max(0, Number(produkAsli.harga) - Number(produkAsli.promo_nominal))
        : Number(produkAsli.harga);

      let validVariasi: any = null;
      if (targetVariasiId) {
        const vRows: any = await query(
          "SELECT * FROM variasi_produk WHERE id = ? AND produk_id = ? LIMIT 1",
          [targetVariasiId, targetProdukId],
        );
        if (vRows.length === 0) {
          return NextResponse.json(
            {
              success: false,
              message: `Varian produk untuk ${produkAsli.nama_produk} tidak ditemukan.`,
            },
            { status: 400 },
          );
        }
        validVariasi = vRows[0];
        if (Number(validVariasi.stok) < targetQty) {
          return NextResponse.json(
            {
              success: false,
              message: `Maaf, stok ${produkAsli.nama_produk} (${validVariasi.nama_variasi}) tidak mencukupi. Sisa stok: ${validVariasi.stok}`,
            },
            { status: 400 },
          );
        }
        const isGrosir =
          Number(validVariasi.harga_grosir) > 0 &&
          Number(validVariasi.min_grosir) > 0 &&
          targetQty >= Number(validVariasi.min_grosir);
        const baseVarHarga = isGrosir
          ? Number(validVariasi.harga_grosir)
          : Number(validVariasi.harga);
        hargaAktual = isPromo
          ? Math.max(0, baseVarHarga - Number(produkAsli.promo_nominal))
          : baseVarHarga;
      }

      const is_bundle = produkAsli.is_bundle === 1;
      let bundleComponents = [];

      if (is_bundle) {
        const dbBundles: any = await query(
          `
          SELECT db.produk_id, db.jumlah, p.stok, p.nama_produk 
          FROM detail_bundling db 
          JOIN produk p ON p.id = db.produk_id 
          WHERE db.bundle_id = ?
        `,
          [produkAsli.id],
        );

        for (const sub of dbBundles) {
          const requiredStock = Number(sub.jumlah) * targetQty;
          if (Number(sub.stok) < requiredStock) {
            return NextResponse.json(
              {
                success: false,
                message: `Maaf, stok ${sub.nama_produk} (isi dari paket ${produkAsli.nama_produk}) tidak mencukupi. Sisa: ${sub.stok}`,
              },
              { status: 400 },
            );
          }
        }
        bundleComponents = dbBundles;
      } else if (!validVariasi) {
        if (Number(produkAsli.stok) < targetQty) {
          return NextResponse.json(
            {
              success: false,
              message: `Maaf, stok ${produkAsli.nama_produk} tidak mencukupi. Sisa stok: ${produkAsli.stok}`,
            },
            { status: 400 },
          );
        }
      }

      const subtotalItem = targetQty * hargaAktual;
      subtotalAktual += subtotalItem;

      validatedItems.push({
        id: produkAsli.id,
        qty: targetQty,
        variasi_id: validVariasi ? validVariasi.id : null,
        nama_variasi: validVariasi ? validVariasi.nama_variasi : null,
        promo_kupon_id: produkAsli.promo_kupon_id || null,
        harga: hargaAktual,
        subtotal: subtotalItem,
        is_bundle,
        bundleComponents,
      });
    }

    // 2. Validasi ketat voucher di backend (jika kode_voucher dikirim, wajib valid!)
    let potonganFinal = 0;
    let kodeVoucherFinal: string | null = null;
    let isLoyaltyVoucher = false;

    if (kode_voucher && String(kode_voucher).trim() !== "") {
      const cleanKode = String(kode_voucher).toUpperCase().trim();

      const loyaltyRows: any = await query(
        `SELECT * FROM voucher_pelanggan WHERE UPPER(TRIM(kode_voucher)) = ? LIMIT 1`,
        [cleanKode],
      );

      if (loyaltyRows.length > 0) {
        const lv = loyaltyRows[0];
        if (Number(lv.sudah_dipakai) === 1) {
          return NextResponse.json(
            { success: false, message: `Voucher loyalty "${cleanKode}" sudah pernah digunakan.` },
            { status: 400 },
          );
        }
        if (lv.user_id && Number(lv.user_id) !== Number(userId)) {
          return NextResponse.json(
            { success: false, message: "Voucher ini eksklusif milik akun lain." },
            { status: 403 },
          );
        }
        if (lv.berlaku_sampai && new Date(lv.berlaku_sampai) < new Date()) {
          return NextResponse.json(
            { success: false, message: `Voucher loyalty "${cleanKode}" sudah kedaluwarsa.` },
            { status: 400 },
          );
        }
        if (subtotalAktual < Number(lv.min_belanja || 0)) {
          return NextResponse.json(
            {
              success: false,
              message: `Minimum belanja untuk voucher "${cleanKode}" adalah Rp ${Number(lv.min_belanja).toLocaleString("id-ID")}.`,
            },
            { status: 400 },
          );
        }

        if (lv.tipe_diskon === "persen") {
          potonganFinal = Math.floor((subtotalAktual * Number(lv.nilai_diskon)) / 100);
          if (lv.max_diskon && potonganFinal > Number(lv.max_diskon)) {
            potonganFinal = Number(lv.max_diskon);
          }
        } else {
          potonganFinal = Number(lv.nilai_diskon);
        }
        potonganFinal = Math.min(potonganFinal, subtotalAktual);
        kodeVoucherFinal = lv.kode_voucher;
        isLoyaltyVoucher = true;
      } else {
        const vRows: any = await query(
          `SELECT 
             id, kode_kupon AS kode, tipe_diskon AS jenis, nilai_diskon AS nilai,
             min_belanja, max_diskon, kuota, digunakan, aktif, berlaku_sampai
           FROM kupon 
           WHERE UPPER(TRIM(kode_kupon)) = ? AND aktif = 1 
           LIMIT 1`,
          [cleanKode],
        );

        if (vRows.length === 0) {
          return NextResponse.json(
            { success: false, message: `Kode kupon "${cleanKode}" tidak ditemukan atau tidak aktif.` },
            { status: 400 },
          );
        }

        const v = vRows[0];
        if (v.berlaku_sampai && new Date(v.berlaku_sampai) < new Date()) {
          return NextResponse.json(
            { success: false, message: `Kupon "${cleanKode}" sudah kedaluwarsa.` },
            { status: 400 },
          );
        }
        if (v.kuota !== null && Number(v.digunakan) >= Number(v.kuota)) {
          return NextResponse.json(
            { success: false, message: `Kuota kupon "${cleanKode}" sudah habis.` },
            { status: 400 },
          );
        }
        if (subtotalAktual < Number(v.min_belanja || 0)) {
          return NextResponse.json(
            {
              success: false,
              message: `Minimum belanja untuk kupon "${cleanKode}" adalah Rp ${Number(v.min_belanja).toLocaleString("id-ID")}.`,
            },
            { status: 400 },
          );
        }

        if (v.jenis === "persen") {
          potonganFinal = Math.floor((subtotalAktual * Number(v.nilai)) / 100);
          if (v.max_diskon && potonganFinal > Number(v.max_diskon))
            potonganFinal = Number(v.max_diskon);
        } else {
          potonganFinal = Number(v.nilai);
        }
        potonganFinal = Math.min(potonganFinal, subtotalAktual);
        kodeVoucherFinal = v.kode;
      }
    }

    // 2c. Validasi penukaran poin langsung di checkout (Min. subtotal Rp 50.000, kelipatan 10 poin = Rp 1.000)
    const saldoPoinUser = Number(userDb[0].poin || 0);
    const {
      pointsUsed: poinDigunakanFinal,
      discountRupiah: potonganPoinFinal,
      error: pointError,
    } = calculatePointDiscount(
      Number(poin_digunakan || 0),
      saldoPoinUser,
      Math.max(0, subtotalAktual - potonganFinal),
      subtotalAktual,
    );
    if (pointError) {
      return NextResponse.json(
        { success: false, message: pointError },
        { status: 400 },
      );
    }

    // Validasi Minimum Belanja Kurir Toko
    if (metode_pengiriman === "antar" && subtotalAktual < minBelanjaKurir) {
      return NextResponse.json(
        {
          success: false,
          message: `Layanan Kurir Toko hanya tersedia untuk total belanja minimal Rp ${minBelanjaKurir.toLocaleString("id-ID")}. Silakan pilih opsi 'Ambil di Toko' atau tambahkan belanjaan Anda.`,
        },
        { status: 400 },
      );
    }

    // 3. Hitung total akhir & estimasi poin dari subtotal barang website
    const ongkirFinal =
      metode_pengiriman === "ambil"
        ? 0
        : ongkirToko >= 0
          ? ongkirToko
          : Number(ongkir || 0);
    const totalHargaAktual = Math.max(
      0,
      subtotalAktual + ongkirFinal - potonganFinal - potonganPoinFinal,
    );
    const estimasiPoin = calculateEarnedPoints(subtotalAktual);

    // 4. Simpan pesanan ke MySQL lengkap dengan metadata pengiriman & pembayaran
    const pesananResult: any = await query(
      `INSERT INTO pesanan 
        (user_id, nama_pelanggan, whatsapp, alamat, subtotal_produk, ongkir, total_harga, kode_voucher, potongan_harga, poin_digunakan, potongan_poin, status, metode_pengiriman, metode_pembayaran, catatan, poin_didapat, latitude, longitude) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        userId,
        fullName,
        whatsapp,
        address,
        subtotalAktual,
        ongkirFinal,
        totalHargaAktual,
        kodeVoucherFinal,
        potonganFinal,
        poinDigunakanFinal,
        potonganPoinFinal,
        "Menunggu",
        metode_pengiriman,
        metode_pembayaran,
        catatan ? String(catatan).trim() : null,
        estimasiPoin,
        latitude || null,
        longitude || null,
      ],
    );
    const pesanan_id = pesananResult.insertId;

    // 5. Masukkan detail barang & Update Stok
    const lowStockItems: { nama: string; stok: number }[] = [];

    for (const vItem of validatedItems) {
      await query(
        "INSERT INTO detail_pesanan (pesanan_id, produk_id, variasi_id, nama_variasi, promo_kupon_id, jumlah, subtotal) VALUES (?, ?, ?, ?, ?, ?, ?)",
        [
          pesanan_id,
          vItem.id,
          vItem.variasi_id,
          vItem.nama_variasi,
          vItem.promo_kupon_id,
          vItem.qty,
          vItem.subtotal,
        ],
      );

      if (vItem.is_bundle) {
        for (const sub of vItem.bundleComponents) {
          const qtyPotong = sub.jumlah * vItem.qty;
          await query(
            "UPDATE produk SET stok = GREATEST(0, stok - ?) WHERE id = ?",
            [qtyPotong, sub.produk_id],
          );
          await query(
            "UPDATE produk SET tersedia = 0 WHERE id = ? AND stok <= 0",
            [sub.produk_id],
          );

          const cekStokBundle: any = await query(
            "SELECT stok, nama_produk FROM produk WHERE id = ? LIMIT 1",
            [sub.produk_id],
          );
          if (cekStokBundle.length > 0 && cekStokBundle[0].stok <= 5) {
            lowStockItems.push({
              nama: cekStokBundle[0].nama_produk,
              stok: cekStokBundle[0].stok,
            });
          }
        }
      } else if (vItem.variasi_id) {
        await query(
          "UPDATE variasi_produk SET stok = GREATEST(0, stok - ?) WHERE id = ?",
          [vItem.qty, vItem.variasi_id],
        );
        await syncProductStockFromVariations(vItem.id);

        const cekVar: any = await query(
          "SELECT vp.stok, vp.nama_variasi, p.nama_produk FROM variasi_produk vp JOIN produk p ON p.id = vp.produk_id WHERE vp.id = ? LIMIT 1",
          [vItem.variasi_id],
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
          [vItem.qty, vItem.id],
        );
        await query(
          "UPDATE produk SET tersedia = 0 WHERE id = ? AND stok <= 0",
          [vItem.id],
        );

        const cekStok: any = await query(
          "SELECT stok, nama_produk FROM produk WHERE id = ? LIMIT 1",
          [vItem.id],
        );
        if (cekStok.length > 0 && cekStok[0].stok <= 5) {
          lowStockItems.push({
            nama: cekStok[0].nama_produk,
            stok: cekStok[0].stok,
          });
        }
      }

      if (vItem.promo_kupon_id) {
        await query(
          "UPDATE kupon SET digunakan = digunakan + ? WHERE id = ?",
          [vItem.qty, vItem.promo_kupon_id],
        );
      }
    }

    // 6. Update status pemakaian voucher & poin langsung
    if (kodeVoucherFinal) {
      if (isLoyaltyVoucher) {
        await query(
          "UPDATE voucher_pelanggan SET sudah_dipakai = 1, pesanan_id = ? WHERE UPPER(TRIM(kode_voucher)) = UPPER(TRIM(?))",
          [pesanan_id, kodeVoucherFinal],
        );
      } else {
        await query(
          "UPDATE kupon SET digunakan = digunakan + 1 WHERE UPPER(TRIM(kode_kupon)) = UPPER(TRIM(?))",
          [kodeVoucherFinal],
        );
      }
    }

    if (poinDigunakanFinal > 0) {
      const sisaPoinUser = Math.max(0, saldoPoinUser - poinDigunakanFinal);
      await query("UPDATE users SET poin = ? WHERE id = ?", [
        sisaPoinUser,
        userId,
      ]);
      await query(
        "INSERT INTO riwayat_poin (user_id, pesanan_id, tipe, jumlah_poin, saldo_akhir, keterangan) VALUES (?, ?, 'keluar', ?, ?, ?)",
        [
          userId,
          pesanan_id,
          poinDigunakanFinal,
          sisaPoinUser,
          `Tukar langsung ${poinDigunakanFinal} Poin pada pesanan #ORD-${pesanan_id.toString().padStart(4, "0")} (Hemat Rp ${potonganPoinFinal.toLocaleString("id-ID")})`,
        ],
      );
    }

    // 7. Kirim notifikasi WA ke pelanggan
    const diskonInfo =
      potonganFinal > 0
        ? `\n🏷️ Voucher: *${kodeVoucherFinal}* (Hemat Rp ${potonganFinal.toLocaleString("id-ID")})`
        : "";
    const poinInfo =
      potonganPoinFinal > 0
        ? `\n⭐ Potongan Poin (${poinDigunakanFinal} Poin): *-Rp ${potonganPoinFinal.toLocaleString("id-ID")}*`
        : "";
    const metodeLabel =
      metode_pembayaran === "transfer"
        ? "Transfer Bank"
        : metode_pembayaran === "tunai"
          ? "Bayar Tunai / COD"
          : "QRIS Instant";

    const pesanWA = `Halo *${fullName}*! 👋\n\nTerima kasih sudah memesan di *${namaToko}*.\n\n*Detail Pesanan Anda:*\n🆔 Nomor Order: *#ORD-${pesanan_id.toString().padStart(4, "0")}*\n🛒 Subtotal: Rp ${subtotalAktual.toLocaleString("id-ID")}\n🚚 Ongkir: Rp ${ongkirFinal.toLocaleString("id-ID")}${diskonInfo}${poinInfo}\n💳 Total Bayar: *Rp ${totalHargaAktual.toLocaleString("id-ID")}* (${metodeLabel})\n📍 Alamat: ${address}\n\nPesanan Anda berstatus *Menunggu*. Admin kami akan segera memprosesnya.`;

    await sendWhatsAppMessage(whatsapp, pesanWA);

    // 8. Kirim Notif Pesanan Baru & Peringatan Stok Menipis ke WA Admin
    const waAdmin = pengaturanToko?.whatsapp_admin || pengaturanToko?.nomor_wa_admin;
    if (waAdmin) {
      const pesanOrderBaru = `🛍️ *Pesanan Baru Masuk!*\n\n🆔 Order: *#ORD-${pesanan_id.toString().padStart(4, "0")}*\n👤 Pelanggan: ${fullName} (${whatsapp})\n📦 Metode: ${metode_pengiriman === "ambil" ? "Ambil di Toko" : "Kurir Toko"}\n💳 Pembayaran: ${metodeLabel}\n💰 Total: *Rp ${totalHargaAktual.toLocaleString("id-ID")}*\n\nSegera cek halaman Pesanan Admin untuk memproses.`;
      await sendWhatsAppMessage(waAdmin, pesanOrderBaru);

      if (lowStockItems.length > 0) {
        const uniqueItems = Array.from(
          new Map(lowStockItems.map((item) => [item.nama, item])).values(),
        );
        let listBarang = "";
        uniqueItems.forEach((item, index) => {
          listBarang += `${index + 1}. ${item.nama} (Sisa: ${item.stok})\n`;
        });
        const pesanStok = `⚠️ *Peringatan Stok Menipis*\n\nHalo Admin, pesanan #${pesanan_id.toString().padStart(4, "0")} baru saja diproses dan stok beberapa barang mencapai batas minimum (<= 5):\n\n${listBarang}\nHarap segera re-stok. Terima kasih.`;
        await sendWhatsAppMessage(waAdmin, pesanStok);
      }
    }

    return NextResponse.json({
      success: true,
      message: "Pesanan berhasil dibuat",
      pesanan_id,
      orderId: pesanan_id,
      id: pesanan_id,
      total: totalHargaAktual,
      potongan: potonganFinal,
    });
  } catch (error: any) {
    console.error("Error saat Checkout:", error);
    return NextResponse.json(
      { success: false, message: error.message },
      { status: 500 },
    );
  }
}
