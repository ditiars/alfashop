import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { normalizeWhatsApp } from "@/lib/auth";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const name = String(body.name || "").trim();
    const rawEmail = String(body.email || "").trim();
    const whatsapp = String(body.whatsapp || "").trim();
    const password = String(body.password || "").trim();

    if (!name || !whatsapp || !password) {
      return NextResponse.json(
        { error: "Nama, No. WhatsApp, dan Kata Sandi wajib diisi!" },
        { status: 400 },
      );
    }

    const normWA = normalizeWhatsApp(whatsapp);
    if (!normWA) {
      return NextResponse.json(
        { error: "Format nomor WhatsApp tidak valid." },
        { status: 400 },
      );
    }

    const email = rawEmail || `${normWA}@pelanggan.alfashop.local`;

    // Cek apakah email sudah terdaftar
    const existing: any = await query(
      "SELECT id FROM users WHERE LOWER(TRIM(email)) = LOWER(?)",
      [email],
    );
    if (existing.length > 0) {
      return NextResponse.json(
        { error: "Email sudah terdaftar!" },
        { status: 400 },
      );
    }

    // Cek apakah WhatsApp sudah terdaftar
    const existingWA: any = await query(
      "SELECT id FROM users WHERE REPLACE(REPLACE(REPLACE(TRIM(whatsapp), '-', ''), ' ', ''), '+', '') LIKE ? LIMIT 1",
      [`%${normWA.slice(-8)}%`],
    );
    if (existingWA.length > 0) {
      return NextResponse.json(
        { error: "Nomor WhatsApp sudah terdaftar!" },
        { status: 400 },
      );
    }

    const hashedPassword = bcrypt.hashSync(password, 10);

    await query(
      "INSERT INTO users (name, email, whatsapp, password, role) VALUES (?, ?, ?, ?, 'pelanggan')",
      [name, email, whatsapp, hashedPassword],
    );

    return NextResponse.json({ success: true });
  } catch (error: any) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
