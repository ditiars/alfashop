import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const search = searchParams.get("search") || "";

    const sql = `
      SELECT 
        u.id,
        u.name,
        u.email,
        u.whatsapp,
        u.role,
        COALESCE(u.poin, 0)                  AS poin,
        COALESCE(u.total_poin_diperoleh, 0) AS total_poin_diperoleh,
        u.created_at,
        COUNT(DISTINCT p.id)                AS total_pesanan,
        COALESCE(SUM(CASE WHEN p.status = 'Selesai' THEN p.total_harga ELSE 0 END), 0) AS total_belanja
      FROM users u
      LEFT JOIN pesanan p ON (
        p.user_id = u.id
        OR (
          u.whatsapp IS NOT NULL AND TRIM(u.whatsapp) != '' AND TRIM(u.whatsapp) != '-'
          AND p.whatsapp IS NOT NULL AND TRIM(p.whatsapp) != '' AND TRIM(p.whatsapp) != '-'
          AND LENGTH(REPLACE(REPLACE(REPLACE(TRIM(u.whatsapp), '-', ''), ' ', ''), '+', '')) >= 8
          AND RIGHT(REPLACE(REPLACE(REPLACE(TRIM(p.whatsapp), '-', ''), ' ', ''), '+', ''), 8)
            = RIGHT(REPLACE(REPLACE(REPLACE(TRIM(u.whatsapp), '-', ''), ' ', ''), '+', ''), 8)
        )
      )
      WHERE u.role = 'pelanggan'
        AND (u.name LIKE ? OR u.email LIKE ? OR u.whatsapp LIKE ?)
      GROUP BY u.id
      ORDER BY total_belanja DESC
    `;
    const like = `%${search}%`;
    const rows: any = await query(sql, [like, like, like]);

    return NextResponse.json(rows);
  } catch (error: any) {
    console.error("Error API Pelanggan:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json();
    const { userId, jumlahPoin, catatan } = body;

    if (!userId || jumlahPoin === undefined || jumlahPoin === null) {
      return NextResponse.json(
        { error: "User ID dan jumlah poin wajib diisi" },
        { status: 400 },
      );
    }

    const nPoin = parseInt(jumlahPoin, 10);
    if (isNaN(nPoin) || nPoin === 0) {
      return NextResponse.json(
        { error: "Jumlah poin harus berupa angka tidak nol" },
        { status: 400 },
      );
    }

    const userRows: any = await query(
      "SELECT id, poin, total_poin_diperoleh FROM users WHERE id = ?",
      [userId],
    );

    if (!userRows || userRows.length === 0) {
      return NextResponse.json(
        { error: "Pelanggan tidak ditemukan" },
        { status: 404 },
      );
    }

    const currentPoin = userRows[0].poin || 0;
    const currentTotalDiperoleh = userRows[0].total_poin_diperoleh || 0;
    const newPoin = Math.max(0, currentPoin + nPoin);
    const newTotalDiperoleh =
      nPoin > 0 ? currentTotalDiperoleh + nPoin : currentTotalDiperoleh;

    await query(
      "UPDATE users SET poin = ?, total_poin_diperoleh = ? WHERE id = ?",
      [newPoin, newTotalDiperoleh, userId],
    );

    // Gunakan ENUM yang valid pada kolom tipe: 'masuk' | 'keluar'
    await query(
      `INSERT INTO riwayat_poin 
       (user_id, tipe, jumlah_poin, saldo_akhir, keterangan) 
       VALUES (?, ?, ?, ?, ?)`,
      [
        userId,
        nPoin > 0 ? "masuk" : "keluar",
        Math.abs(nPoin),
        newPoin,
        catatan || (nPoin > 0 ? "Bonus Poin Admin" : "Penyesuaian Poin Admin"),
      ],
    );

    return NextResponse.json({
      success: true,
      message: `Poin berhasil diperbarui menjadi ${newPoin} poin!`,
      poinBaru: newPoin,
      newTotalDiperoleh,
    });
  } catch (error: any) {
    console.error("Error PATCH API Pelanggan:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
