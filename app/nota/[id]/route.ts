import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth, isSameWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();
    const resolvedParams = await params;
    const id = resolvedParams.id;

    const pesanan: any = await query("SELECT * FROM pesanan WHERE id = ?", [
      id,
    ]);

    if (pesanan.length === 0) {
      return NextResponse.json(
        { error: "Pesanan tidak ditemukan" },
        { status: 404 },
      );
    }

    const order = pesanan[0];

    const isOwner =
      auth.user.role === "admin" ||
      (order.user_id && Number(order.user_id) === auth.user.id) ||
      isSameWhatsApp(order.whatsapp, auth.user.whatsapp);

    if (!isOwner) {
      return NextResponse.json(
        { error: "Anda tidak memiliki akses ke nota pesanan ini" },
        { status: 403 },
      );
    }

    const items: any = await query(
      `
      SELECT dp.*, p.nama_produk, p.gambar_url, p.satuan 
      FROM detail_pesanan dp 
      JOIN produk p ON dp.produk_id = p.id 
      WHERE dp.pesanan_id = ?`,
      [id],
    );

    const pengaturanRows: any = await query(
      "SELECT nama_toko, alamat_toko FROM pengaturan WHERE id = 1 LIMIT 1",
    );
    const store = pengaturanRows?.[0] || {};

    const sumItems = (items || []).reduce(
      (acc: number, it: any) => acc + Number(it.subtotal || 0),
      0,
    );
    const potonganHarga = Number(order.potongan_harga || 0);
    const ongkir = Number(order.ongkir || 0);
    const subtotal =
      Number(order.subtotal_produk || 0) > 0
        ? Number(order.subtotal_produk)
        : sumItems > 0
          ? sumItems
          : Number(order.total_harga || 0) + potonganHarga;

    const metodePengiriman =
      order.metode_pengiriman ||
      (order.alamat && String(order.alamat).toLowerCase().includes("ambil")
        ? "ambil"
        : order.alamat && String(order.alamat).toLowerCase().includes("kasir")
          ? "kasir"
          : "antar");

    const defaultPoin =
      metodePengiriman === "kasir"
        ? 0
        : subtotal >= 25000
          ? 10
          : 0;

    return NextResponse.json({
      ...order,
      nama: order.nama_pelanggan,
      subtotal,
      ongkir,
      diskon_voucher: potonganHarga,
      potongan_harga: potonganHarga,
      poin_digunakan: Number(order.poin_digunakan || 0),
      potongan_poin: Number(order.potongan_poin || 0),
      metode_pengiriman: metodePengiriman,
      metode_pembayaran: order.metode_pembayaran || "qris",
      poin_didapat:
        order.poin_didapat !== undefined && order.poin_didapat !== null
          ? Number(order.poin_didapat)
          : defaultPoin,
      store: {
        nama_toko: store.nama_toko || "AlfaShop",
        alamat_toko:
          store.alamat_toko ||
          "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
      },
      items: items,
    });
  } catch (error) {
    return NextResponse.json(
      { error: "Gagal mengambil data nota" },
      { status: 500 },
    );
  }
}
