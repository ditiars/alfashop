import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { getSessionUser } from "@/lib/auth";

export const dynamic = "force-dynamic";

export async function POST(request: Request) {
  try {
    const { kode, subtotal, userId: bodyUserId } = await request.json();
    const session = await getSessionUser();
    const userId = session ? session.id : bodyUserId;

    if (!kode || !kode.trim()) {
      return NextResponse.json(
        { valid: false, pesan: "Kode voucher tidak boleh kosong." },
        { status: 400 },
      );
    }

    const cleanKode = kode.toUpperCase().trim();

    // 1. Cek di tabel voucher_pelanggan
    const loyaltyRows: any = await query(
      `SELECT * FROM voucher_pelanggan WHERE UPPER(TRIM(kode_voucher)) = ? LIMIT 1`,
      [cleanKode],
    );

    if (loyaltyRows.length > 0) {
      const v = loyaltyRows[0];

      if (v.sudah_dipakai === 1) {
        return NextResponse.json({
          valid: false,
          pesan: `Voucher loyalty "${cleanKode}" sudah pernah digunakan.`,
        });
      }

      if (!userId || Number(v.user_id) !== Number(userId)) {
        return NextResponse.json({
          valid: false,
          pesan: "Voucher ini eksklusif dan hanya dapat digunakan oleh akun pemiliknya.",
        });
      }

      if (v.berlaku_sampai && new Date(v.berlaku_sampai) < new Date()) {
        return NextResponse.json({
          valid: false,
          pesan: `Voucher loyalty "${cleanKode}" sudah kedaluwarsa.`,
        });
      }

      if (v.min_belanja && subtotal < v.min_belanja) {
        return NextResponse.json({
          valid: false,
          pesan: `Minimum belanja untuk voucher ini adalah Rp ${Number(v.min_belanja).toLocaleString("id-ID")}.`,
        });
      }

      let potongan = 0;
      if (v.tipe_diskon === "persen") {
        potongan = Math.floor((subtotal * v.nilai_diskon) / 100);
        if (v.max_diskon && potongan > v.max_diskon) {
          potongan = v.max_diskon;
        }
      } else {
        potongan = v.nilai_diskon;
      }

      potongan = Math.min(potongan, subtotal);

      return NextResponse.json({
        valid: true,
        potongan,
        kode: v.kode_voucher,
        jenis: v.tipe_diskon,
        nilai: v.nilai_diskon,
        sumber: "loyalitas",
        pesan: `Voucher Poin Loyalty Berhasil! Hemat Rp ${potongan.toLocaleString("id-ID")} ⭐`,
      });
    }

    // 2. Cek di tabel kupon
    const kuponRows: any = await query(
      `SELECT 
         id,
         kode_kupon   AS kode,
         tipe_diskon  AS jenis,
         nilai_diskon AS nilai,
         min_belanja,
         max_diskon,
         kuota,
         digunakan,
         aktif,
         berlaku_sampai
       FROM kupon 
       WHERE UPPER(TRIM(kode_kupon)) = ? AND aktif = 1 
       LIMIT 1`,
      [cleanKode],
    );

    if (kuponRows.length === 0) {
      return NextResponse.json({
        valid: false,
        pesan: "Kode voucher/promo tidak ditemukan atau sudah tidak aktif.",
      });
    }

    const k = kuponRows[0];

    if (k.berlaku_sampai && new Date(k.berlaku_sampai) < new Date()) {
      return NextResponse.json({
        valid: false,
        pesan: `Kupon promo "${cleanKode}" sudah kedaluwarsa.`,
      });
    }

    if (k.kuota !== null && k.digunakan >= k.kuota) {
      return NextResponse.json({
        valid: false,
        pesan: `Kupon promo "${cleanKode}" sudah habis kuotanya.`,
      });
    }

    if (k.min_belanja && subtotal < k.min_belanja) {
      return NextResponse.json({
        valid: false,
        pesan: `Minimum belanja untuk promo ini adalah Rp ${Number(k.min_belanja).toLocaleString("id-ID")}.`,
      });
    }

    let potongan = 0;
    if (k.jenis === "persen") {
      potongan = Math.floor((subtotal * k.nilai) / 100);
      if (k.max_diskon && potongan > k.max_diskon) {
        potongan = k.max_diskon;
      }
    } else {
      potongan = k.nilai;
    }

    potongan = Math.min(potongan, subtotal);

    return NextResponse.json({
      valid: true,
      potongan,
      kode: k.kode,
      jenis: k.jenis,
      nilai: k.nilai,
      sumber: "promo",
      pesan: `Kupon Promo Berhasil! Hemat Rp ${potongan.toLocaleString("id-ID")} 🎉`,
    });
  } catch (error: any) {
    console.error("Error API Cek Voucher/Kupon:", error.message);
    return NextResponse.json(
      { valid: false, pesan: "Terjadi kesalahan sistem saat memeriksa voucher." },
      { status: 500 },
    );
  }
}
