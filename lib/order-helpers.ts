import { query } from "@/lib/mysql";

/**
 * Menyelaraskan stok agregat di tabel produk dari total stok variasi jika produk memiliki variasi.
 */
export async function syncProductStockFromVariations(produkId: number) {
  const variasiRows: any = await query(
    "SELECT COALESCE(SUM(stok), 0) AS total_stok, COUNT(id) AS jumlah_var FROM variasi_produk WHERE produk_id = ?",
    [produkId],
  );
  if (variasiRows.length > 0 && Number(variasiRows[0].jumlah_var) > 0) {
    const totalStok = Math.max(0, Number(variasiRows[0].total_stok || 0));
    await query(
      "UPDATE produk SET stok = ?, tersedia = CASE WHEN ? > 0 THEN 1 ELSE 0 END WHERE id = ?",
      [totalStok, totalStok, produkId],
    );
    return totalStok;
  }
  return null;
}

/**
 * Mengembalikan stok (reguler, variasi, maupun komponen bundling) serta kuota promo/voucher
 * ketika sebuah pesanan dibatalkan (baik oleh pelanggan maupun oleh admin).
 */
export async function restoreOrderResourcesOnCancel(
  pesananId: number,
  kodeVoucher?: string | null,
  userId?: number | null,
  poinDigunakan?: number | null,
) {
  const items: any = await query(
    "SELECT produk_id, jumlah, variasi_id, promo_kupon_id FROM detail_pesanan WHERE pesanan_id = ?",
    [pesananId],
  );

  for (const item of items) {
    const prodRows: any = await query(
      "SELECT is_bundle FROM produk WHERE id = ? LIMIT 1",
      [item.produk_id],
    );
    const isBundle = prodRows.length > 0 && Number(prodRows[0].is_bundle) === 1;

    if (isBundle) {
      const bundleComponents: any = await query(
        "SELECT produk_id, jumlah FROM detail_bundling WHERE bundle_id = ?",
        [item.produk_id],
      );
      for (const sub of bundleComponents) {
        const qtyRestore = Number(sub.jumlah) * Number(item.jumlah);
        await query(
          "UPDATE produk SET stok = stok + ?, tersedia = 1 WHERE id = ?",
          [qtyRestore, sub.produk_id],
        );
      }
    } else if (item.variasi_id) {
      await query(
        "UPDATE variasi_produk SET stok = stok + ? WHERE id = ?",
        [item.jumlah, item.variasi_id],
      );
      const synced = await syncProductStockFromVariations(Number(item.produk_id));
      if (synced === null) {
        await query(
          "UPDATE produk SET stok = stok + ?, tersedia = 1 WHERE id = ?",
          [item.jumlah, item.produk_id],
        );
      }
    } else {
      await query(
        "UPDATE produk SET stok = stok + ?, tersedia = 1 WHERE id = ?",
        [item.jumlah, item.produk_id],
      );
    }

    if (item.promo_kupon_id) {
      await query(
        "UPDATE kupon SET digunakan = GREATEST(0, digunakan - ?) WHERE id = ?",
        [item.jumlah, item.promo_kupon_id],
      );
    }
  }

  if (kodeVoucher && kodeVoucher.trim() !== "") {
    const lvRes: any = await query(
      "UPDATE voucher_pelanggan SET sudah_dipakai = 0, pesanan_id = NULL WHERE pesanan_id = ? AND UPPER(TRIM(kode_voucher)) = UPPER(TRIM(?))",
      [pesananId, kodeVoucher],
    );
    if (!lvRes?.affectedRows) {
      await query(
        "UPDATE kupon SET digunakan = GREATEST(0, digunakan - 1) WHERE UPPER(TRIM(kode_kupon)) = UPPER(TRIM(?))",
        [kodeVoucher],
      );
    }
  }

  // Kembalikan poin yang ditukarkan langsung saat checkout jika pesanan dibatalkan
  const refundPoin = Number(poinDigunakan || 0);
  if (refundPoin > 0 && userId) {
    const uRows: any = await query(
      "SELECT id, poin FROM users WHERE id = ? LIMIT 1",
      [userId],
    );
    if (uRows.length > 0) {
      const saldoBaru = Number(uRows[0].poin || 0) + refundPoin;
      await query("UPDATE users SET poin = ? WHERE id = ?", [
        saldoBaru,
        userId,
      ]);
      await query(
        "INSERT INTO riwayat_poin (user_id, pesanan_id, tipe, jumlah_poin, saldo_akhir, keterangan) VALUES (?, ?, 'masuk', ?, ?, ?)",
        [
          userId,
          pesananId,
          refundPoin,
          saldoBaru,
          `Pengembalian poin dari pembatalan pesanan #ORD-${pesananId.toString().padStart(4, "0")}`,
        ],
      );
    }
  }
}

/**
 * Mengirim notifikasi WhatsApp melalui Fonnte secara aman (non-blocking error).
 */
export async function sendWhatsAppMessage(target: string, message: string) {
  let cleanTarget = String(target || "").replace(/\D/g, "");
  if (cleanTarget.length < 8) return;

  if (cleanTarget.startsWith("0")) {
    cleanTarget = "62" + cleanTarget.slice(1);
  } else if (!cleanTarget.startsWith("62")) {
    cleanTarget = "62" + cleanTarget;
  }

  try {
    const formData = new FormData();
    formData.append("target", cleanTarget);
    formData.append("message", message);
    formData.append("countryCode", "62");
    formData.append("delay", "2");

    const res = await fetch("https://api.fonnte.com/send", {
      method: "POST",
      headers: {
        Authorization: process.env.FONNTE_TOKEN || "kPHFcZPkCqYqkF93hW1n",
      },
      body: formData,
    });

    const data: any = await res.json().catch(() => null);
    if (!res.ok || data?.status === false) {
      console.error(
        "🔥 Fonnte gagal kirim WA:",
        data?.reason || data?.detail || res.statusText,
      );
    }
  } catch (err) {
    console.error("🔥 Error Kirim WA Fonnte:", err);
  }
}

