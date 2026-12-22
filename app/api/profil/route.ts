import { NextResponse } from "next/server";
import { query } from "@/lib/mysql";
import { requireAuth, isSameWhatsApp } from "@/lib/auth";
import { ensureSchema } from "@/lib/schema";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();
    const { searchParams } = new URL(request.url);
    const reqId = searchParams.get("id");
    const targetId =
      auth.user.role === "admin" && reqId ? Number(reqId) : auth.user.id;

    // Ambil data utama dari users
    const users: any = await query(
      "SELECT id, name, email, whatsapp FROM users WHERE id = ? LIMIT 1",
      [targetId],
    );
    if (users.length === 0) {
      return NextResponse.json(
        { error: "User tidak ditemukan" },
        { status: 404 },
      );
    }
    const u = users[0];

    // Cari alamat tersimpan di pelanggan berdasarkan user_id (bukan pelanggan.id)
    let pelangganRows: any = await query(
      "SELECT id, nama_pelanggan AS nama, no_wa AS whatsapp, alamat FROM pelanggan WHERE user_id = ? LIMIT 1",
      [targetId],
    );

    // Migrasi otomatis data lama bila user_id belum tertaut namun no_wa cocok
    if (pelangganRows.length === 0 && u.whatsapp) {
      const legacyRows: any = await query(
        "SELECT id, nama_pelanggan AS nama, no_wa AS whatsapp, alamat, user_id FROM pelanggan",
      );
      const matched = legacyRows.find(
        (r: any) => !r.user_id && isSameWhatsApp(r.whatsapp, u.whatsapp),
      );
      if (matched) {
        await query("UPDATE pelanggan SET user_id = ? WHERE id = ?", [
          targetId,
          matched.id,
        ]);
        pelangganRows = [matched];
      }
    }

    const p = pelangganRows[0];
    return NextResponse.json(
      {
        id: u.id,
        nama: p?.nama || u.name || "",
        email: u.email || "",
        whatsapp: u.whatsapp || p?.whatsapp || "",
        alamat: p?.alamat || "",
      },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Error Get Profil:", error.message);
    return NextResponse.json(
      { error: "Gagal mengambil profil" },
      { status: 500 },
    );
  }
}

export async function PATCH(request: Request) {
  try {
    const auth = await requireAuth();
    if (auth.error) return auth.error;

    await ensureSchema();
    const body = await request.json();
    const { id, nama, whatsapp, alamat } = body;

    const targetId =
      auth.user.role === "admin" && id ? Number(id) : auth.user.id;

    if (auth.user.role !== "admin" && id && Number(id) !== auth.user.id) {
      return NextResponse.json(
        { error: "Tidak berhak mengubah profil pengguna lain" },
        { status: 403 },
      );
    }

    // Update tabel users
    await query("UPDATE users SET name = ?, whatsapp = ? WHERE id = ?", [
      nama,
      whatsapp,
      targetId,
    ]);

    // Update tabel pelanggan berdasarkan user_id
    const updateResult: any = await query(
      "UPDATE pelanggan SET nama_pelanggan = ?, no_wa = ?, alamat = ? WHERE user_id = ?",
      [nama, whatsapp || "-", alamat || "", targetId],
    );

    if (updateResult.affectedRows === 0) {
      await query(
        "INSERT INTO pelanggan (user_id, nama_pelanggan, no_wa, alamat) VALUES (?, ?, ?, ?)",
        [targetId, nama, whatsapp || "-", alamat || ""],
      );
    }

    return NextResponse.json(
      { success: true, message: "Profil berhasil diperbarui" },
      { status: 200 },
    );
  } catch (error: any) {
    console.error("Error Update Profil:", error.message);
    return NextResponse.json(
      { error: "Gagal memperbarui profil" },
      { status: 500 },
    );
  }
}
