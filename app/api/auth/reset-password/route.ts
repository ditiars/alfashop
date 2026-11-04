import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";

export async function POST(request: Request) {
  try {
    const { email, whatsapp, newPassword } = await request.json();

    // 1. Verifikasi apakah Email dan WhatsApp cocok di database
    const users: any = await query(
      "SELECT id FROM users WHERE email = ? AND whatsapp = ?",
      [email, whatsapp],
    );

    // Jika tidak ada user yang cocok
    if (!users || users.length === 0) {
      return NextResponse.json(
        {
          error: "Email atau Nomor WhatsApp tidak terdaftar atau tidak cocok!",
        },
        { status: 400 },
      );
    }

    // 2. Jika cocok, hash password baru
    const salt = bcrypt.genSaltSync(10);
    const hashedPassword = bcrypt.hashSync(newPassword, salt);

    // 3. Update password di database
    await query("UPDATE users SET password = ? WHERE email = ?", [
      hashedPassword,
      email,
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
