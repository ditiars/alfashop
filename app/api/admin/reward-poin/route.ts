import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAdmin } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const rewards: any = await query(`
      SELECT 
        rp.*,
        COUNT(vp.id) AS total_ditukarkan,
        SUM(CASE WHEN vp.sudah_dipakai = 1 THEN 1 ELSE 0 END) AS total_digunakan
      FROM reward_poin rp
      LEFT JOIN voucher_pelanggan vp ON vp.reward_id = rp.id
      GROUP BY rp.id
      ORDER BY rp.poin_dibutuhkan ASC
    `);

    const recentRedemptions: any = await query(`
      SELECT 
        vp.id,
        vp.kode_voucher,
        vp.tipe_diskon,
        vp.nilai_diskon,
        vp.sudah_dipakai,
        vp.berlaku_sampai,
        vp.created_at,
        u.name AS nama_pelanggan,
        u.whatsapp AS no_wa,
        rp.nama_reward
      FROM voucher_pelanggan vp
      JOIN users u ON vp.user_id = u.id
      LEFT JOIN reward_poin rp ON vp.reward_id = rp.id
      ORDER BY vp.created_at DESC
      LIMIT 20
    `);

    return NextResponse.json({
      rewards,
      recentRedemptions,
    });
  } catch (error: any) {
    console.error("Error API Admin Reward Poin:", error.message);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const body = await request.json();
    const {
      nama_reward,
      deskripsi,
      poin_dibutuhkan,
      tipe_diskon,
      nilai_diskon,
      min_belanja,
      max_diskon,
      masa_berlaku_hari,
    } = body;

    if (!nama_reward || !poin_dibutuhkan || !tipe_diskon || !nilai_diskon) {
      return NextResponse.json(
        { error: "Nama reward, poin dibutuhkan, dan nilai diskon wajib diisi" },
        { status: 400 },
      );
    }

    const res: any = await query(
      `INSERT INTO reward_poin 
       (nama_reward, deskripsi, poin_dibutuhkan, tipe_diskon, nilai_diskon, min_belanja, max_diskon, masa_berlaku_hari, aktif) 
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, 1)`,
      [
        nama_reward,
        deskripsi ||
          `Potongan ${tipe_diskon === "persen" ? `${nilai_diskon}%` : `Rp ${Number(nilai_diskon).toLocaleString("id-ID")}`}`,
        Number(poin_dibutuhkan),
        tipe_diskon,
        Number(nilai_diskon),
        Number(min_belanja || 0),
        max_diskon ? Number(max_diskon) : null,
        Number(masa_berlaku_hari || 30),
      ],
    );

    return NextResponse.json({
      success: true,
      id: res.insertId,
      message: "Reward loyalitas berhasil ditambahkan!",
    });
  } catch (error: any) {
    console.error("Error Tambah Reward Poin:", error);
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
      nama_reward,
      deskripsi,
      poin_dibutuhkan,
      tipe_diskon,
      nilai_diskon,
      min_belanja,
      max_diskon,
      masa_berlaku_hari,
      aktif,
    } = body;

    if (!id) {
      return NextResponse.json({ error: "ID Reward diperlukan" }, { status: 400 });
    }

    if (aktif !== undefined && nama_reward === undefined) {
      await query("UPDATE reward_poin SET aktif = ? WHERE id = ?", [
        aktif ? 1 : 0,
        id,
      ]);
      return NextResponse.json({
        success: true,
        message: "Status reward berhasil diubah",
      });
    }

    await query(
      `UPDATE reward_poin SET 
        nama_reward = ?, 
        deskripsi = ?,
        poin_dibutuhkan = ?, 
        tipe_diskon = ?, 
        nilai_diskon = ?, 
        min_belanja = ?, 
        max_diskon = ?, 
        masa_berlaku_hari = ?,
        aktif = ? 
       WHERE id = ?`,
      [
        nama_reward,
        deskripsi || "",
        Number(poin_dibutuhkan),
        tipe_diskon,
        Number(nilai_diskon),
        Number(min_belanja || 0),
        max_diskon ? Number(max_diskon) : null,
        Number(masa_berlaku_hari || 30),
        aktif ? 1 : 0,
        id,
      ],
    );

    return NextResponse.json({
      success: true,
      message: "Reward berhasil diperbarui",
    });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}

export async function DELETE(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");

    if (!id) {
      return NextResponse.json({ error: "ID Reward diperlukan" }, { status: 400 });
    }

    await query("DELETE FROM reward_poin WHERE id = ?", [id]);
    return NextResponse.json({ success: true, message: "Reward berhasil dihapus" });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
