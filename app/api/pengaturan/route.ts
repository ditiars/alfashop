import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET() {
  try {
    await ensureSchema();
    const pengaturan: any = await query(
      "SELECT * FROM pengaturan WHERE id = 1 LIMIT 1",
    );

    const row = pengaturan?.[0];
    const isOpen = row ? Boolean(row.is_open) : true;
    const ongkir = row ? Number(row.ongkir ?? row.ongkir_standar ?? 0) : 0;
    const minBelanjaKurir =
      row?.min_belanja_kurir !== undefined && row?.min_belanja_kurir !== null
        ? Number(row.min_belanja_kurir)
        : 150000;
    const namaToko = row?.nama_toko || "AlfaShop";
    const alamatToko =
      row?.alamat_toko ||
      "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi";

    return NextResponse.json(
      {
        isOpen,
        is_open: isOpen,
        ongkir,
        min_belanja_kurir: minBelanjaKurir,
        nama_toko: namaToko,
        alamat_toko: alamatToko,
        no_rekening: row?.no_rekening || "",
        nama_bank: row?.nama_bank || "",
      },
      {
        headers: {
          "Cache-Control": "no-store, no-cache, must-revalidate, max-age=0",
        },
      },
    );
  } catch (error: any) {
    console.error("Error cek status toko:", error.message);
    return NextResponse.json(
      {
        isOpen: false,
        is_open: false,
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
}
