import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    await ensureSchema();
    const rows: any = await query(
      "SELECT * FROM pengaturan WHERE id = 1 LIMIT 1",
    );

    if (!rows || rows.length === 0) {
      return NextResponse.json(
        {
          is_open: true,
          isOpen: true,
          ongkir: 0,
          min_belanja_kurir: 150000,
          nama_toko: "AlfaShop",
          alamat_toko: "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
        },
        {
          headers: {
            "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
          },
        },
      );
    }

    const row = rows[0];
    const isOpenBool = Boolean(row.is_open);
    return NextResponse.json(
      {
        is_open: isOpenBool,
        isOpen: isOpenBool,
        ongkir: Number(row.ongkir ?? row.ongkir_standar ?? 0),
        min_belanja_kurir:
          row.min_belanja_kurir !== undefined && row.min_belanja_kurir !== null
            ? Number(row.min_belanja_kurir)
            : 150000,
        nama_toko: row.nama_toko || "AlfaShop",
        alamat_toko:
          row.alamat_toko ||
          "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (error: any) {
    console.error("Error membaca status toko:", error);
    return NextResponse.json(
      {
        is_open: false,
        isOpen: false,
        error: "Gagal membaca status toko",
      },
      {
        status: 500,
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json();
    const is_open = body.is_open ?? body.isOpen;
    const dbValue = is_open ? 1 : 0;

    await query("UPDATE pengaturan SET is_open = ? WHERE id = 1", [dbValue]);

    return NextResponse.json({
      success: true,
      message: "Status operasional toko berhasil diubah!",
      is_open: Boolean(dbValue),
      isOpen: Boolean(dbValue),
    });
  } catch (error: any) {
    console.error("Error update status toko:", error);
    return NextResponse.json(
      { error: "Gagal mengubah status toko" },
      { status: 500 },
    );
  }
}
