import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { normalizeWhatsApp } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const { email, whatsapp, newPassword } = await request.json();

    if (!email || !whatsapp || !newPassword) {
      return NextResponse.json(
        { error: "Email, Nomor WhatsApp, dan kata sandi baru wajib diisi!" },
        { status: 400 },
      );
    }

    const normWA = normalizeWhatsApp(whatsapp);
    if (!normWA) {
      return NextResponse.json(
        { error: "Format Nomor WhatsApp tidak valid!" },
        { status: 400 },
      );
    }

    const users: any = await query(
      `SELECT id FROM users 
       WHERE LOWER(TRIM(email)) = LOWER(TRIM(?)) 
         AND REPLACE(REPLACE(REPLACE(TRIM(whatsapp), '-', ''), ' ', ''), '+', '') LIKE ?
       LIMIT 1`,
      [email, `%${normWA.slice(-8)}%`],
    );

    if (!users || users.length === 0) {
      return NextResponse.json(
        {
          error: "Email atau Nomor WhatsApp tidak terdaftar atau tidak cocok!",
        },
        { status: 400 },
      );
    }

    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(newPassword, salt);

    await query("UPDATE users SET password = ? WHERE id = ?", [
      hashedPassword,
      users[0].id,
    ]);

    return NextResponse.json({
      success: true,
      message: "Password berhasil diubah!",
    });
  } catch (error: any) {
    return NextResponse.json(
      { error: "Gagal mereset password: " + String(error) },
      { status: 500 },
    );
  }
}
