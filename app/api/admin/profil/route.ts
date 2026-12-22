import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import bcrypt from "bcryptjs";
import { requireAdmin } from "@/lib/auth";

export async function GET(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id") || String(auth.user.id);

    const users: any = await query(
      "SELECT id, name, email, whatsapp, role FROM users WHERE id = ?",
      [id],
    );

    if (users.length === 0)
      return NextResponse.json(
        { error: "Admin tidak ditemukan" },
        { status: 404 },
      );

    return NextResponse.json(users[0], { status: 200 });
  } catch (error: any) {
    console.error("Error Get Admin Profil:", error);
    return NextResponse.json(
      { error: "Gagal mengambil profil" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAdmin();
    if (auth.error) return auth.error;

    const { id, name, email, whatsapp, currentPassword, password } =
      await request.json();

    const targetId = Number(id || auth.user.id);
    if (targetId !== auth.user.id) {
      return NextResponse.json(
        { error: "Tidak berhak mengubah akun admin lain" },
        { status: 403 },
      );
    }

    if (email) {
      const emailCheck: any = await query(
        "SELECT id FROM users WHERE email = ? AND id != ?",
        [email, targetId],
      );
      if (emailCheck.length > 0) {
        return NextResponse.json(
          { error: "Email sudah terdaftar" },
          { status: 400 },
        );
      }
    }

    if (password && password.trim() !== "") {
      if (!currentPassword) {
        return NextResponse.json(
          { error: "Kata sandi saat ini wajib diisi!" },
          { status: 400 },
        );
      }
      const userRows: any = await query(
        "SELECT password FROM users WHERE id = ? LIMIT 1",
        [targetId],
      );
      if (userRows.length === 0) {
        return NextResponse.json(
          { error: "Akun admin tidak ditemukan" },
          { status: 404 },
        );
      }
      const isValidCurrent = bcrypt.compareSync(
        currentPassword,
        userRows[0].password,
      );
      if (!isValidCurrent) {
        return NextResponse.json(
          { error: "Kata sandi saat ini tidak sesuai!" },
          { status: 400 },
        );
      }

      const hashedPassword = bcrypt.hashSync(password, 10);
      await query(
        "UPDATE users SET name = ?, email = ?, whatsapp = ?, password = ? WHERE id = ?",
        [name, email, whatsapp, hashedPassword, targetId],
      );
    } else {
      await query(
        "UPDATE users SET name = ?, email = ?, whatsapp = ? WHERE id = ?",
        [name, email, whatsapp, targetId],
      );
    }

    return NextResponse.json(
      { success: true, message: "Profil berhasil diperbarui" },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Error Update Admin Profil:", error);
    return NextResponse.json(
      { error: "Gagal memperbarui profil" },
      { status: 500 },
    );
  }
}
