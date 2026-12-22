import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { OAuth2Client } from "google-auth-library";
import bcrypt from "bcryptjs";
import { attachSessionCookie } from "@/lib/auth";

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
    const sub = payload.sub;

    let users: any = await query(
      "SELECT id, name, email, whatsapp, role, password FROM users WHERE email = ?",
      [email],
    );

    if (users.length === 0) {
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
      delete users[0].password;
    }

    const res = NextResponse.json({ success: true, user: users[0] });
    return attachSessionCookie(res, users[0]);
  } catch (error: any) {
    console.error("Google Login Error:", error);
    return NextResponse.json(
      { error: "Gagal verifikasi Google Login: " + String(error) },
      { status: 500 },
    );
  }
}
