import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth } from "@/lib/auth";

export const dynamic = "force-dynamic";

function hitungTier(totalPoinDiperoleh: number) {
  if (totalPoinDiperoleh >= 1000) {
    return {
      nama: "Platinum VIP",
      badge: "💎",
      warna: "from-purple-600 to-indigo-700",
      bgPill: "bg-purple-100 text-purple-700 border-purple-200",
      min: 1000,
      nextTier: null,
      poinMenujuNext: 0,
      progress: 100,
      keuntungan: "Akses voucher reward tertinggi & prioritas pelayanan",
    };
  } else if (totalPoinDiperoleh >= 500) {
    return {
      nama: "Gold Member",
      badge: "🥇",
      warna: "from-amber-500 to-yellow-600",
      bgPill: "bg-amber-100 text-amber-800 border-amber-200",
      min: 500,
      nextTier: "Platinum VIP",
      poinMenujuNext: 1000 - totalPoinDiperoleh,
      progress: Math.floor(((totalPoinDiperoleh - 500) / 500) * 100),
      keuntungan: "Voucher diskon 10% & reward belanja Rp 25.000",
    };
  } else if (totalPoinDiperoleh >= 100) {
    return {
      nama: "Silver Member",
      badge: "🥈",
      warna: "from-slate-400 to-slate-600",
      bgPill: "bg-slate-100 text-slate-700 border-slate-200",
      min: 100,
      nextTier: "Gold Member",
      poinMenujuNext: 500 - totalPoinDiperoleh,
      progress: Math.floor(((totalPoinDiperoleh - 100) / 400) * 100),
      keuntungan: "Tukar 1 Poin = Rp 20 & reward belanja Rp 10.000",
    };
  } else {
    return {
      nama: "Bronze Member",
      badge: "🥉",
      warna: "from-orange-400 to-amber-600",
      bgPill: "bg-orange-100 text-orange-800 border-orange-200",
      min: 0,
      nextTier: "Silver Member",
      poinMenujuNext: 100 - totalPoinDiperoleh,
      progress: Math.floor((totalPoinDiperoleh / 100) * 100),
      keuntungan: "Belanja di website min. Rp 25.000 dapat 10 Poin (1 Poin = Rp 20)",
    };
  }
}

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const reqUserId = searchParams.get("userId");
    const targetUserId =
      auth.user.role === "admin" && reqUserId
        ? Number(reqUserId)
        : auth.user.id;

    const users: any = await query(
      "SELECT id, name, email, whatsapp, poin, total_poin_diperoleh FROM users WHERE id = ? LIMIT 1",
      [targetUserId],
    );

    if (users.length === 0) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 },
      );
    }

    const user = users[0];
    const totalPoin = user.total_poin_diperoleh || 0;
    const tier = hitungTier(totalPoin);

    const katalogReward: any = await query(
      "SELECT * FROM reward_poin WHERE aktif = 1 ORDER BY poin_dibutuhkan ASC",
    );

    const voucherSaya: any = await query(
      `SELECT vp.*, rp.nama_reward 
       FROM voucher_pelanggan vp
       LEFT JOIN reward_poin rp ON vp.reward_id = rp.id
       WHERE vp.user_id = ?
       ORDER BY vp.sudah_dipakai ASC, vp.berlaku_sampai DESC`,
      [targetUserId],
    );

    const now = new Date();
    const formattedVouchers = voucherSaya.map((v: any) => {
      const isExpired = new Date(v.berlaku_sampai) < now;
      let statusLabel = "Aktif";
      if (v.sudah_dipakai) statusLabel = "Sudah Dipakai";
      else if (isExpired) statusLabel = "Kedaluwarsa";

      return {
        ...v,
        isExpired,
        statusLabel,
      };
    });

    const riwayatPoin: any = await query(
      `SELECT * FROM riwayat_poin 
       WHERE user_id = ? 
       ORDER BY created_at DESC 
       LIMIT 50`,
      [targetUserId],
    );

    return NextResponse.json({
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        whatsapp: user.whatsapp,
        poin: user.poin || 0,
        total_poin_diperoleh: totalPoin,
        tier,
      },
      katalog_reward: katalogReward,
      voucher_saya: formattedVouchers,
      riwayat_poin: riwayatPoin,
    });
  } catch (error: any) {
    console.error("🔥 Error GET API Poin:", error.message);
    return NextResponse.json(
      { error: "Gagal mengambil data poin" },
      { status: 500 },
    );
  }
}
