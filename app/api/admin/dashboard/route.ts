import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";
export const revalidate = 0;

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const filter = searchParams.get("filter") || "today";

    const pengaturan: any = await query(
      "SELECT * FROM pengaturan WHERE id = 1 LIMIT 1",
    );
    const pRow = pengaturan && pengaturan.length > 0 ? pengaturan[0] : null;
    const isOpen = pRow ? Boolean(pRow.is_open) : true;
    const namaToko = pRow?.nama_toko || "AlfaShop";
    const alamatToko =
      pRow?.alamat_toko ||
      "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi";
    const minBelanjaKurir =
      pRow?.min_belanja_kurir !== undefined && pRow?.min_belanja_kurir !== null
        ? Number(pRow.min_belanja_kurir)
        : 150000;
    const ongkirToko = Number(pRow?.ongkir ?? pRow?.ongkir_standar ?? 0);

    let omzetSql = "";
    let omzetPembandingSql = "";
    let labelPeriode = "Hari Ini";
    let labelPembanding = "vs kemarin";

    if (filter === "week") {
      omzetSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 7 DAY
      `;
      omzetPembandingSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 14 DAY AND created_at < CURDATE() - INTERVAL 7 DAY
      `;
      labelPeriode = "7 Hari Terakhir";
      labelPembanding = "vs 7 hari sebelumnya";
    } else if (filter === "month") {
      omzetSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 30 DAY
      `;
      omzetPembandingSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 60 DAY AND created_at < CURDATE() - INTERVAL 30 DAY
      `;
      labelPeriode = "30 Hari Terakhir";
      labelPembanding = "vs 30 hari sebelumnya";
    } else {
      omzetSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() AND created_at < CURDATE() + INTERVAL 1 DAY
      `;
      omzetPembandingSql = `
        SELECT COALESCE(SUM(total_harga), 0) as omzet 
        FROM pesanan 
        WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 1 DAY AND created_at < CURDATE()
      `;
      labelPeriode = "Hari Ini";
      labelPembanding = "vs kemarin";
    }

    const omzetData: any = await query(omzetSql);
    const omzet = Number(omzetData[0]?.omzet || 0);

    const omzetPembandingData: any = await query(omzetPembandingSql);
    const omzetKemarin = Number(omzetPembandingData[0]?.omzet || 0);

    const pesananMenungguData: any = await query(
      "SELECT COUNT(id) as total FROM pesanan WHERE status = 'Menunggu'",
    );
    const pesananMenunggu = Number(pesananMenungguData[0]?.total || 0);

    const pesananDiprosesData: any = await query(
      "SELECT COUNT(id) as total FROM pesanan WHERE status = 'Diproses'",
    );
    const pesananDiproses = Number(pesananDiprosesData[0]?.total || 0);
    const pesananButuhAksi = pesananMenunggu + pesananDiproses;

    const stokKritisData: any = await query(
      "SELECT COUNT(id) as total FROM produk WHERE stok <= 5 AND (is_bundle = 0 OR is_bundle IS NULL)",
    );
    const stokKritisCount = Number(stokKritisData[0]?.total || 0);

    const stokKritisList: any = await query(
      "SELECT id, nama_produk, stok, satuan, harga FROM produk WHERE stok <= 5 AND (is_bundle = 0 OR is_bundle IS NULL) ORDER BY stok ASC LIMIT 5",
    );

    const pelangganData: any = await query(
      "SELECT COUNT(id) as total FROM users WHERE role = 'pelanggan'",
    );
    const totalPelanggan = Number(pelangganData[0]?.total || 0);

    const pesananTerbaruRaw: any = await query(`
      SELECT id, nama_pelanggan, total_harga, status, alamat, metode_pengiriman, created_at 
      FROM pesanan 
      ORDER BY id DESC 
      LIMIT 5
    `);

    const pesananTerbaru = (pesananTerbaruRaw || []).map((p: any) => ({
      id: p.id,
      nama_penerima: p.nama_pelanggan || "Pelanggan Toko",
      total_harga: Number(p.total_harga || 0),
      status: p.status || "Menunggu",
      metode_pengiriman:
        p.metode_pengiriman ||
        (p.alamat && p.alamat.toLowerCase().includes("ambil")
          ? "ambil"
          : Number(p.total_harga || 0) >= minBelanjaKurir
            ? "antar"
            : "ambil"),
      created_at: p.created_at,
    }));

    const promoCountRaw: any = await query(
      `SELECT COUNT(id) as total FROM kupon 
       WHERE aktif = 1 AND tipe_diskon = 'nominal' AND produk_id IS NOT NULL
         AND (berlaku_sampai IS NULL OR berlaku_sampai >= NOW())
         AND (kuota IS NULL OR digunakan < kuota)`,
    );
    const promoCount = Number(promoCountRaw[0]?.total || 0);

    const bundleCountRaw: any = await query(
      "SELECT COUNT(id) as total FROM produk WHERE is_bundle = 1 AND tersedia = 1",
    );
    const bundleCount = Number(bundleCountRaw[0]?.total || 0);

    const salesRaw: any = await query(`
      SELECT 
        DATE(created_at) as tgl,
        COALESCE(SUM(total_harga), 0) as total
      FROM pesanan 
      WHERE status = 'Selesai' 
        AND created_at >= CURDATE() - INTERVAL 6 DAY
      GROUP BY DATE(created_at)
    `);

    const salesMap = new Map<string, number>();
    for (const s of salesRaw || []) {
      const dateStr = new Date(s.tgl).toISOString().split("T")[0];
      salesMap.set(dateStr, Number(s.total || 0));
    }

    const trenMingguan = [];
    for (let i = 6; i >= 0; i--) {
      const d = new Date();
      d.setDate(d.getDate() - i);
      const isoDate = d.toISOString().split("T")[0];
      const hariLabel = d.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "short",
      });
      trenMingguan.push({
        hari: hariLabel,
        total: salesMap.get(isoDate) || 0,
      });
    }

    return NextResponse.json({
      isOpen,
      namaToko,
      alamatToko,
      minBelanjaKurir,
      ongkirToko,
      promoCount,
      bundleCount,
      omzet,
      omzetKemarin,
      labelPeriode,
      labelPembanding,
      pesananBaru: pesananMenunggu,
      pesananDiproses,
      pesananButuhAksi,
      stokKritisCount,
      stokKritisList: stokKritisList || [],
      totalPelanggan,
      pesananTerbaru,
      trenMingguan,
    });
  } catch (error: any) {
    console.error("Error API Dashboard:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { is_open } = await request.json();
    const statusDb = is_open ? 1 : 0;
    await query("UPDATE pengaturan SET is_open = ? WHERE id = 1", [statusDb]);

    return NextResponse.json({
      success: true,
      message: "Status toko berhasil diupdate",
      isOpen: Boolean(statusDb),
      is_open: Boolean(statusDb),
    });
  } catch (error: any) {
    console.error("Error Update Toko:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
