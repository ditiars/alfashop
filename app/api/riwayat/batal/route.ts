import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth, isSameWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";
import { restoreOrderResourcesOnCancel } from "@/lib/order-helpers";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { pesananId, wa } = await request.json();

    if (!pesananId) {
      return NextResponse.json(
        { success: false, message: "ID pesanan tidak lengkap" },
        { status: 400 },
      );
    }

    const orders: any = await query(
      "SELECT id, user_id, whatsapp, status, kode_voucher, poin_digunakan FROM pesanan WHERE id = ? LIMIT 1",
      [pesananId],
    );

    if (orders.length === 0) {
      return NextResponse.json(
        {
          success: false,
          message: "Pesanan tidak ditemukan",
        },
        { status: 404 },
      );
    }

    const order = orders[0];
    const isOwner =
      auth.user.role === "admin" ||
      (order.user_id && Number(order.user_id) === auth.user.id) ||
      isSameWhatsApp(order.whatsapp, auth.user.whatsapp || wa);

    if (!isOwner) {
      return NextResponse.json(
        {
          success: false,
          message: "Anda tidak berhak membatalkan pesanan ini",
        },
        { status: 403 },
      );
    }

    if ((order.status || "").trim() !== "Menunggu") {
      return NextResponse.json(
        {
          success: false,
          message: "Hanya pesanan berstatus Menunggu yang dapat dibatalkan",
        },
        { status: 400 },
      );
    }

    await query("UPDATE pesanan SET status = ? WHERE id = ?", [
      "Dibatalkan",
      pesananId,
    ]);

    await restoreOrderResourcesOnCancel(
      Number(pesananId),
      order.kode_voucher,
      order.user_id ? Number(order.user_id) : auth.user.id,
      order.poin_digunakan,
    );

    return NextResponse.json({
      success: true,
      message: "Pesanan berhasil dibatalkan, stok & voucher telah dikembalikan",
    });
  } catch (error: any) {
    console.error("Gagal batalkan pesanan:", error);
    return NextResponse.json(
      {
        success: false,
        message: "Gagal membatalkan pesanan",
        error: error.message,
      },
      { status: 500 },
    );
  }
}
