import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const body = await request.json();
    const { rewardId } = body;
    const userId = auth.user.id;

    if (!rewardId) {
      return NextResponse.json(
        { success: false, message: "Reward ID wajib disertakan" },
        { status: 400 },
      );
    }

    const users: any = await query(
      "SELECT id, name, poin FROM users WHERE id = ? LIMIT 1",
      [userId],
    );

    if (users.length === 0) {
      return NextResponse.json(
        { success: false, message: "Pengguna tidak ditemukan" },
        { status: 404 },
      );
    }

    const user = users[0];

    const rewards: any = await query(
      "SELECT * FROM reward_poin WHERE id = ? AND aktif = 1 LIMIT 1",
      [rewardId],
    );

    if (rewards.length === 0) {
      return NextResponse.json(
        { success: false, message: "Reward tidak ditemukan atau sudah tidak aktif" },
        { status: 404 },
      );
    }

    const reward = rewards[0];

    if (user.poin < reward.poin_dibutuhkan) {
      return NextResponse.json(
        {
          success: false,
          message: `Poin tidak mencukupi. Anda membutuhkan ${reward.poin_dibutuhkan} poin (Poin saat ini: ${user.poin}).`,
        },
        { status: 400 },
      );
    }

    const tag =
      reward.tipe_diskon === "persen"
        ? `${reward.nilai_diskon}PCT`
        : reward.nilai_diskon >= 1000
          ? `${Math.round(reward.nilai_diskon / 1000)}K`
          : `${reward.nilai_diskon}`;
    const randomSuffix = Math.random().toString(36).substring(2, 6).toUpperCase();
    const kodeVoucher = `POIN-${tag}-${randomSuffix}`;

    const masaHari = reward.masa_berlaku_hari || 30;
    const expiryDate = new Date();
    expiryDate.setDate(expiryDate.getDate() + masaHari);
    const berlakuSampai = expiryDate.toISOString().slice(0, 19).replace("T", " ");

    const sisaPoin = user.poin - reward.poin_dibutuhkan;

    await query("UPDATE users SET poin = ? WHERE id = ?", [sisaPoin, userId]);

    const voucherResult: any = await query(
      `INSERT INTO voucher_pelanggan 
        (user_id, reward_id, kode_voucher, tipe_diskon, nilai_diskon, min_belanja, max_diskon, sudah_dipakai, berlaku_sampai) 
       VALUES (?, ?, ?, ?, ?, ?, ?, 0, ?)`,
      [
        userId,
        reward.id,
        kodeVoucher,
        reward.tipe_diskon,
        reward.nilai_diskon,
        reward.min_belanja || 0,
        reward.max_diskon || null,
        berlakuSampai,
      ],
    );

    await query(
      `INSERT INTO riwayat_poin 
        (user_id, pesanan_id, tipe, jumlah_poin, saldo_akhir, keterangan) 
       VALUES (?, NULL, 'keluar', ?, ?, ?)`,
      [
        userId,
        reward.poin_dibutuhkan,
        sisaPoin,
        `Tukar reward: ${reward.nama_reward} (Kode: ${kodeVoucher})`,
      ],
    );

    return NextResponse.json({
      success: true,
      message: `Selamat! Berhasil menukarkan ${reward.poin_dibutuhkan} Poin dengan ${reward.nama_reward}. 🎉`,
      voucher: {
        id: voucherResult.insertId,
        kode_voucher: kodeVoucher,
        nama_reward: reward.nama_reward,
        tipe_diskon: reward.tipe_diskon,
        nilai_diskon: reward.nilai_diskon,
        min_belanja: reward.min_belanja,
        max_diskon: reward.max_diskon,
        berlaku_sampai: berlakuSampai,
      },
      sisaPoin,
    });
  } catch (error: any) {
    console.error("🔥 Error POST API Tukar Poin:", error.message);
    return NextResponse.json(
      { success: false, message: "Terjadi kesalahan sistem saat menukarkan poin" },
      { status: 500 },
    );
  }
}
