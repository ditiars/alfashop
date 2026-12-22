import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const rows: any = await query("SELECT * FROM pengaturan WHERE id = 1 LIMIT 1");
    if (rows.length === 0) {
      return NextResponse.json({
        is_open: 1,
        isOpen: true,
        ongkir: 0,
        min_belanja_kurir: 150000,
        no_rekening: "",
        nama_bank: "",
        whatsapp_admin: "",
        nama_toko: "AlfaShop",
        alamat_toko: "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
      });
    }
    const row = rows[0];
    return NextResponse.json({
      ...row,
      isOpen: Boolean(row.is_open),
      is_open: row.is_open ? 1 : 0,
      ongkir: Number(row.ongkir ?? row.ongkir_standar ?? 0),
      whatsapp_admin: row.whatsapp_admin || row.nomor_wa_admin || "",
      min_belanja_kurir:
        row.min_belanja_kurir !== undefined && row.min_belanja_kurir !== null
          ? Number(row.min_belanja_kurir)
          : 150000,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const body = await request.json();
    const {
      is_open,
      isOpen,
      ongkir,
      min_belanja_kurir,
      no_rekening,
      nama_bank,
      whatsapp_admin,
      nama_toko,
      alamat_toko,
    } = body;

    const minKurirVal =
      min_belanja_kurir !== undefined && min_belanja_kurir !== null
        ? Math.max(0, Number(min_belanja_kurir))
        : 150000;
    const ongkirVal = Math.max(0, Number(ongkir ?? 0));
    const waVal = whatsapp_admin || null;

    const statusValue =
      is_open !== undefined
        ? is_open
          ? 1
          : 0
        : isOpen !== undefined
        ? isOpen
          ? 1
          : 0
        : null;

    if (statusValue !== null) {
      await query(
        `UPDATE pengaturan 
         SET is_open=?, ongkir=?, ongkir_standar=?, min_belanja_kurir=?, no_rekening=?, nama_bank=?, whatsapp_admin=?, nomor_wa_admin=?, nama_toko=?, alamat_toko=? 
         WHERE id = 1`,
        [
          statusValue,
          ongkirVal,
          ongkirVal,
          minKurirVal,
          no_rekening || null,
          nama_bank || null,
          waVal,
          waVal,
          nama_toko || "AlfaShop",
          alamat_toko || "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
        ],
      );
    } else {
      await query(
        `UPDATE pengaturan 
         SET ongkir=?, ongkir_standar=?, min_belanja_kurir=?, no_rekening=?, nama_bank=?, whatsapp_admin=?, nomor_wa_admin=?, nama_toko=?, alamat_toko=? 
         WHERE id = 1`,
        [
          ongkirVal,
          ongkirVal,
          minKurirVal,
          no_rekening || null,
          nama_bank || null,
          waVal,
          waVal,
          nama_toko || "AlfaShop",
          alamat_toko || "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
        ],
      );
    }

    return NextResponse.json({
      success: true,
      message: "Pengaturan toko berhasil disimpan",
      isOpen: statusValue !== null ? Boolean(statusValue) : undefined,
      min_belanja_kurir: minKurirVal,
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
