import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

function formatMysqlDatetime(val: unknown): string | null {
  if (!val) return null;
  const s = String(val).trim();
  if (!s) return null;
  if (/^\d{4}-\d{2}-\d{2}$/.test(s)) {
    return `${s} 23:59:59`;
  }
  const d = new Date(s);
  if (!isNaN(d.getTime())) {
    const pad = (n: number) => String(n).padStart(2, "0");
    return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())}`;
  }
  return s.replace("T", " ").slice(0, 19);
}

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const rows = await query(`
      SELECT 
        k.id,
        k.kode_kupon   AS kode,
        k.tipe_diskon  AS jenis,
        k.nilai_diskon AS nilai,
        k.min_belanja,
        k.max_diskon,
        k.kuota,
        k.digunakan,
        k.aktif,
        k.berlaku_sampai,
        k.created_at,
        k.produk_id,
        p.nama_produk,
        p.harga AS harga_asli_produk
      FROM kupon k
      LEFT JOIN produk p ON p.id = k.produk_id
      ORDER BY k.created_at DESC
    `);
    return NextResponse.json(rows);
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json();
    const {
      kode,
      jenis,
      nilai,
      min_belanja,
      max_diskon,
      kuota,
      berlaku_sampai,
      produk_id,
    } = body;

    if (jenis === "persen" && !kode) {
      return NextResponse.json(
        { error: "Kode kupon wajib diisi untuk diskon persentase" },
        { status: 400 },
      );
    }
    if (jenis === "persen" && (Number(nilai) <= 0 || Number(nilai) > 100)) {
      return NextResponse.json(
        { error: "Nilai diskon persentase harus antara 1% sampai 100%" },
        { status: 400 },
      );
    }
    if (jenis === "nominal" && !produk_id) {
      return NextResponse.json(
        { error: "Produk wajib dipilih untuk promo produk" },
        { status: 400 },
      );
    }
    if (!nilai || Number(nilai) <= 0) {
      return NextResponse.json(
        { error: "Nilai diskon harus lebih besar dari 0" },
        { status: 400 },
      );
    }

    const formatBerlaku = formatMysqlDatetime(berlaku_sampai);

    await query(
      `INSERT INTO kupon (kode_kupon, tipe_diskon, nilai_diskon, min_belanja, max_diskon, kuota, berlaku_sampai, produk_id)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
      [
        kode ? kode.toUpperCase().trim() : null,
        jenis || "persen",
        Number(nilai),
        Number(min_belanja) || 0,
        max_diskon ? Number(max_diskon) : null,
        kuota ? Number(kuota) : null,
        formatBerlaku,
        produk_id ? Number(produk_id) : null,
      ],
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Kode kupon sudah digunakan! Gunakan kode lain." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PUT(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json();
    const {
      id,
      kode,
      jenis,
      nilai,
      min_belanja,
      max_diskon,
      kuota,
      berlaku_sampai,
      aktif,
      produk_id,
    } = body;

    if (!id)
      return NextResponse.json({ error: "ID wajib ada" }, { status: 400 });

    if (aktif !== undefined && jenis === undefined && nilai === undefined) {
      await query("UPDATE kupon SET aktif = ? WHERE id = ?", [
        aktif ? 1 : 0,
        id,
      ]);
      return NextResponse.json({ success: true });
    }

    if (jenis === "persen" && (Number(nilai) <= 0 || Number(nilai) > 100)) {
      return NextResponse.json(
        { error: "Nilai diskon persentase harus antara 1% sampai 100%" },
        { status: 400 },
      );
    }

    const formatBerlaku = formatMysqlDatetime(berlaku_sampai);

    await query(
      `UPDATE kupon 
       SET kode_kupon=?, tipe_diskon=?, nilai_diskon=?, min_belanja=?, max_diskon=?, 
           kuota=?, berlaku_sampai=?, aktif=?, produk_id=? 
       WHERE id=?`,
      [
        kode ? kode.toUpperCase().trim() : null,
        jenis,
        Number(nilai),
        Number(min_belanja) || 0,
        max_diskon ? Number(max_diskon) : null,
        kuota ? Number(kuota) : null,
        formatBerlaku,
        aktif ? 1 : 0,
        produk_id ? Number(produk_id) : null,
        id,
      ],
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    if (error.code === "ER_DUP_ENTRY") {
      return NextResponse.json(
        { error: "Kode kupon sudah digunakan! Gunakan kode lain." },
        { status: 400 },
      );
    }
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id)
      return NextResponse.json({ error: "ID wajib ada" }, { status: 400 });

    await query("DELETE FROM kupon WHERE id = ?", [id]);
    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
