import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { attachSessionCookie, normalizeWhatsApp } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const identifier = (body.email || body.whatsapp || body.identifier || "").trim();
    const password = (body.password || "").trim();

    if (!identifier || !password) {
      return NextResponse.json(
        { error: "Email / No. WhatsApp dan Password wajib diisi!" },
        { status: 400 },
      );
    }

    const cleanPhone = identifier.replace(/[^0-9]/g, "");
    const normPhone = normalizeWhatsApp(identifier);
    const suffix = normPhone.length >= 8 ? normPhone.slice(-8) : cleanPhone.slice(-8);

    const user: any = await query(
      `SELECT id, name, email, whatsapp, role, password 
       FROM users 
       WHERE LOWER(TRIM(email)) = LOWER(?) 
          OR TRIM(whatsapp) = ? 
          OR (LENGTH(?) >= 6 AND REPLACE(REPLACE(REPLACE(TRIM(whatsapp), '-', ''), ' ', ''), '+', '') LIKE ?)
       LIMIT 1`,
      [
        identifier,
        identifier,
        cleanPhone,
        cleanPhone.length >= 6 ? `%${suffix}%` : identifier,
      ],
    );

    if (!user || user.length === 0) {
      return NextResponse.json(
        { error: "Akun dengan email atau nomor HP tersebut tidak ditemukan!" },
        { status: 401 },
      );
    }

    const isValid = bcrypt.compareSync(password, user[0].password);
    if (!isValid) {
      return NextResponse.json(
        { error: "Kata sandi yang Anda masukkan salah!" },
        { status: 401 },
      );
    }

    delete user[0].password;

    const res = NextResponse.json({ success: true, user: user[0] });
    return attachSessionCookie(res, user[0]);
  } catch (error: any) {
    return NextResponse.json(
      { error: "Gagal terhubung ke database: " + String(error) },
      { status: 500 },
    );
  }
}
