import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcryptjs";

const clientId =
  process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID || process.env.GOOGLE_CLIENT_ID;
const client = new OAuth2Client(clientId);

export async function POST(request: Request) {
  try {
    const { token } = await request.json();

    if (!token) {
      return NextResponse.json(
        { error: "Token tidak tersedia" },
        { status: 400 },
      );
    }

    const ticket = await client.verifyIdToken({
      idToken: token,
      audience: clientId,
    });

    const payload = ticket.getPayload();

    if (!payload || !payload.email) {
      return NextResponse.json({ error: "Token tidak valid" }, { status: 400 });
    }

    const email = payload.email;
    const name = payload.name || "User Google";
    const sub = payload.sub; // Google ID

    // Cek apakah user sudah terdaftar di database
    let users: any = await query(
      "SELECT id, name, email, whatsapp, role, password FROM users WHERE email = ?",
      [email],
    );

    if (users.length === 0) {
      // User belum ada, buat akun baru
      // Generate password acak karena login dengan Google
      const randomPassword = bcrypt.hashSync(sub + Date.now().toString(), 10);
      await query(
        "INSERT INTO users (name, email, password, role) VALUES (?, ?, ?, ?)",
        [name, email, randomPassword, "pelanggan"],
      );

      users = await query(
        "SELECT id, name, email, whatsapp, role FROM users WHERE email = ?",
        [email],
      );
    } else {
      // Hilangkan password agar tidak dikirim ke client
      delete users[0].password;
    }

    return NextResponse.json({ success: true, user: users[0] });
  } catch (error: any) {
    console.error("Google Login Error:", error);
    return NextResponse.json(
      { error: "Gagal verifikasi Google Login: " + String(error) },
      { status: 500 },
    );
  }
}
