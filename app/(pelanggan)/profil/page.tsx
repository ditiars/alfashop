"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function ProfilPelangganPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [pesanSukses, setPesanSukses] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [copiedId, setCopiedId] = useState(false);

  const [formData, setFormData] = useState({
    id: 0,
    nama: "",
    email: "",
    whatsapp: "",
    alamat: "",
  });

  const [poinData, setPoinData] = useState<{
    poin: number;
    tier: any;
  } | null>(null);

  const [backupData, setBackupData] = useState(formData);

  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (!userLoggedIn) {
      router.replace("/login");
      return;
    }

    let userId = 0;
    let userEmail = "";
    try {
      const user = JSON.parse(userLoggedIn);
      if (user?.id) userId = Number(user.id);
      if (user?.email) userEmail = user.email;
    } catch {
      router.replace("/login");
      return;
    }

    if (!userId) {
      router.replace("/login");
      return;
    }

    setFormData((prev) => ({ ...prev, id: userId, email: userEmail }));

    const fetchProfil = async () => {
      try {
        const [resProfil, resPoin] = await Promise.all([
          fetch(`/api/profil?id=${userId}`),
          fetch(`/api/poin?userId=${userId}`),
        ]);

        if (resProfil.status === 401 || resPoin.status === 401) {
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        if (resProfil.ok) {
          const data = await resProfil.json();
          const finalData = {
            ...data,
            id: userId,
            email: data.email || userEmail,
          };
          setFormData(finalData);
          setBackupData(finalData);
        }

        if (resPoin.ok) {
          const dataPoin = await resPoin.json();
          if (dataPoin?.user) {
            setPoinData({
              poin: dataPoin.user.poin || 0,
              tier: dataPoin.user.tier,
            });
          }
        }
      } catch (error) {
        console.error("Gagal menarik data profil:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfil();
  }, []);

  const handleSimpan = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSaving(true);
    setErrorMsg("");
    setPesanSukses(false);

    try {
      const res = await fetch("/api/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const json = await res.json();

      if (res.ok) {
        setPesanSukses(true);
        setIsEditing(false);
        setBackupData(formData);

        const curUser = localStorage.getItem("user");
        if (curUser) {
          try {
            const parsed = JSON.parse(curUser);
            parsed.name = formData.nama;
            parsed.whatsapp = formData.whatsapp;
            localStorage.setItem("user", JSON.stringify(parsed));
          } catch (e) {}
        }
        if (formData.alamat) localStorage.setItem("savedAddress", formData.alamat);
        if (formData.whatsapp) localStorage.setItem("savedWA", formData.whatsapp);

        setTimeout(() => setPesanSukses(false), 3000);
      } else {
        setErrorMsg(json.error || json.message || "Gagal memperbarui profil.");
      }
    } catch {
      setErrorMsg("Terjadi masalah jaringan.");
    } finally {
      setIsSaving(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("user");
    localStorage.removeItem("savedWA");
    localStorage.removeItem("keranjang");
    router.push("/login");
  };

  if (isLoading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  const initials = formData.nama
    ? formData.nama
        .split(" ")
        .map((n) => n[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "AS";

  const memberId = `ALFA-${formData.id.toString().padStart(4, "0")}-0192`;
  const points = poinData ? poinData.poin : 0;

  return (
    <div className="flex flex-col w-full space-y-4 font-sans">
      {/* Toast Notifikasi */}
      {pesanSukses && (
        <div className="p-3.5 rounded-2xl bg-secondary-container text-on-secondary-container text-xs sm:text-sm font-bold flex items-center gap-2 animate-in fade-in shadow-md">
          <span className="material-symbols-outlined text-[20px]">
            check_circle
          </span>
          <span>Profil berhasil diperbarui!</span>
        </div>
      )}
      {errorMsg && (
        <div className="p-3.5 rounded-2xl bg-error-container text-on-error-container text-xs sm:text-sm font-semibold flex items-center gap-2 animate-in fade-in shadow-md">
          <span className="material-symbols-outlined text-[20px]">error</span>
          <span>{errorMsg}</span>
        </div>
      )}

      <div className="md:grid md:grid-cols-12 md:gap-6 items-start space-y-4 md:space-y-0">
        {/* LEFT COLUMN: User Header, Loyalty Card, Favorite Store, Logout */}
        <div className="md:col-span-5 space-y-4">
          {/* 1. Header Card: User Information */}
          <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="relative shrink-0">
                  <div className="w-16 h-16 rounded-2xl bg-surface-container-high flex items-center justify-center text-primary-container font-extrabold text-xl shadow-inner border border-surface-container-highest">
                    {initials}
                  </div>
                  <div
                    className="absolute -bottom-1 -right-1 bg-secondary text-on-secondary rounded-full p-0.5 flex items-center justify-center shadow-sm"
                    title="Terverifikasi"
                  >
                    <span
                      className="material-symbols-outlined text-[15px]"
                      style={{ fontVariationSettings: "'FILL' 1" }}
                    >
                      verified
                    </span>
                  </div>
                </div>
                <div className="flex flex-col min-w-0">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <h1 className="text-base sm:text-lg font-bold text-on-surface truncate leading-tight">
                      {formData.nama || "Pelanggan AlfaShop"}
                    </h1>
                    <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-secondary-container text-on-secondary-container text-[10px] font-bold">
                      Terverifikasi
                    </span>
                  </div>
                  <p className="text-xs sm:text-sm text-on-surface-variant truncate mt-0.5">
                    {formData.whatsapp || "No WhatsApp belum disetel"}
                  </p>
                  {formData.email && (
                    <p className="text-[11px] text-on-surface-variant/80 truncate">
                      {formData.email}
                    </p>
                  )}
                </div>
              </div>
              <button
                onClick={() => {
                  setIsEditing(!isEditing);
                  if (isEditing) setFormData(backupData);
                }}
                className="shrink-0 p-2.5 rounded-2xl bg-surface-container-low text-on-surface-variant hover:text-primary-container hover:bg-surface-container transition-colors flex items-center justify-center border border-surface-container-high/60 active:scale-95"
                title="Edit Profil"
              >
                <span className="material-symbols-outlined text-[20px]">
                  {isEditing ? "close" : "edit_note"}
                </span>
              </button>
            </div>
          </section>

          {/* 2. AlfaClub Loyalty Card Shortcut */}
          <section className="relative overflow-hidden rounded-3xl bg-gradient-to-br from-[#161d2d] via-[#242f44] to-[#1a2233] p-5 text-white shadow-lg border border-white/10">
            <div className="flex items-center justify-between relative z-10">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-tertiary-fixed text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    stars
                  </span>
                </div>
                <div>
                  <span className="text-[10px] uppercase tracking-wider text-white/70 block font-semibold">
                    AlfaClub Privilege
                  </span>
                  <span className="text-xl font-bold text-white flex items-center gap-1 leading-none mt-0.5">
                    {points.toLocaleString("id-ID")}{" "}
                    <span className="text-xs font-normal text-white/80">AlfaPoin</span>
                  </span>
                </div>
              </div>
              <button
                onClick={() => {
                  try {
                    navigator.clipboard.writeText(memberId).catch(() => {});
                  } catch {}
                  setCopiedId(true);
                  setTimeout(() => setCopiedId(false), 2000);
                }}
                className="flex items-center gap-1 bg-white/15 hover:bg-white/20 transition-all px-3 py-1.5 rounded-full text-white text-xs font-mono font-bold active:scale-95"
              >
                <span>{copiedId ? "Tersalin!" : memberId}</span>
                <span className="material-symbols-outlined text-[14px]">
                  content_copy
                </span>
              </button>
            </div>

            <div className="mt-3.5 pt-3 border-t border-white/10 flex items-center justify-between text-xs text-white/90 relative z-10">
              <span>Kumpulkan poin untuk voucher belanja</span>
              <Link
                href="/poin"
                className="font-bold text-primary-fixed hover:underline flex items-center gap-0.5"
              >
                Katalog Reward →
              </Link>
            </div>
          </section>

          {/* 3. Toko Favorit */}
          <section className="bg-surface-container-lowest rounded-3xl p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-2.5">
            <h3 className="text-xs sm:text-sm font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-secondary">
                storefront
              </span>
              Toko AlfaShop Favorit
            </h3>
            <div className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high/50 flex items-center justify-between">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="AlfaShop"
                  className="w-9 h-9 object-contain shrink-0 drop-shadow-sm"
                />
                <div>
                  <div className="font-bold text-xs sm:text-sm text-on-surface">
                    AlfaShop
                  </div>
                  <div className="text-[11px] text-secondary font-bold">
                    Hub Sembako Kilat 30 Menit
                  </div>
                </div>
              </div>
              <span className="text-[11px] bg-secondary-container text-on-secondary-container px-2.5 py-0.5 rounded-full font-bold">
                Utama
              </span>
            </div>
          </section>

          {/* 4. Keluar Akun */}
          <button
            onClick={() => setShowLogoutModal(true)}
            className="w-full h-12 rounded-2xl bg-error-container/70 hover:bg-error-container text-on-error-container text-xs sm:text-sm font-bold flex items-center justify-center gap-2 active:scale-95 transition-all shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px]">logout</span>
            <span>Keluar dari Akun</span>
          </button>
        </div>

        {/* RIGHT COLUMN: Orders Quick Links & Address / Profile Editor */}
        <div className="md:col-span-7 space-y-4">
          {/* Inline Edit Form */}
          {isEditing && (
            <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3 animate-in fade-in">
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Perbarui Informasi Profil
              </h3>
              <form onSubmit={handleSimpan} className="flex flex-col gap-3 pt-1">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">
                    Nama Lengkap
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama}
                    onChange={(e) =>
                      setFormData({ ...formData, nama: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-xs sm:text-sm outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">
                    Nomor WhatsApp
                  </label>
                  <input
                    type="tel"
                    required
                    value={formData.whatsapp}
                    onChange={(e) =>
                      setFormData({ ...formData, whatsapp: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-xs sm:text-sm outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
                  />
                </div>
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">
                    Alamat Utama
                  </label>
                  <textarea
                    rows={3}
                    value={formData.alamat}
                    onChange={(e) =>
                      setFormData({ ...formData, alamat: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-surface-container-low border border-surface-container-high text-xs sm:text-sm outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all resize-none"
                  />
                </div>
                <div className="flex gap-2.5 pt-1">
                  <button
                    type="button"
                    onClick={() => {
                      setFormData(backupData);
                      setIsEditing(false);
                    }}
                    className="flex-1 py-2.5 rounded-xl border border-surface-container-high text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-colors"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={isSaving}
                    className="flex-1 py-2.5 rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold shadow-sm active:scale-95 hover:bg-primary-fixed transition-all"
                  >
                    {isSaving ? "Menyimpan..." : "Simpan Profil"}
                  </button>
                </div>
              </form>
            </section>
          )}

          {/* 5. Pesanan Saya Quick Shortcuts */}
          <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Pesanan Saya
              </h3>
              <Link
                href="/riwayat"
                className="text-xs font-bold text-primary-container hover:underline"
              >
                Lihat Semua Riwayat →
              </Link>
            </div>
            <div className="grid grid-cols-4 gap-2 text-center">
              <Link
                href="/riwayat"
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-surface-container-low transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center text-primary-container shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    credit_card
                  </span>
                </div>
                <span className="text-[11px] text-on-surface font-semibold leading-tight">
                  Menunggu
                </span>
              </Link>
              <Link
                href="/riwayat"
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-surface-container-low transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center text-secondary shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    package_2
                  </span>
                </div>
                <span className="text-[11px] text-on-surface font-semibold leading-tight">
                  Diproses
                </span>
              </Link>
              <Link
                href="/riwayat"
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-surface-container-low transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center text-primary-container shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    local_shipping
                  </span>
                </div>
                <span className="text-[11px] text-on-surface font-semibold leading-tight">
                  Dikirim
                </span>
              </Link>
              <Link
                href="/riwayat"
                className="flex flex-col items-center gap-1.5 p-2 rounded-2xl hover:bg-surface-container-low transition-colors"
              >
                <div className="w-11 h-11 rounded-2xl bg-surface-container flex items-center justify-center text-secondary shadow-sm">
                  <span className="material-symbols-outlined text-[20px]">
                    task_alt
                  </span>
                </div>
                <span className="text-[11px] text-on-surface font-semibold leading-tight">
                  Selesai
                </span>
              </Link>
            </div>
          </section>

          {/* 6. Buku Alamat Tersimpan */}
          <section className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-2.5">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-on-surface flex items-center gap-1.5">
                <span className="material-symbols-outlined text-[18px] text-primary-container">
                  location_on
                </span>
                Buku Alamat Pengiriman
              </h3>
              <button
                onClick={() => setIsEditing(true)}
                className="text-xs font-bold text-primary-container hover:underline"
              >
                Ubah Alamat
              </button>
            </div>
            <div className="p-4 rounded-2xl bg-surface-container-low border border-surface-container-high/50 flex flex-col gap-1 text-xs sm:text-sm">
              <span className="font-bold text-on-surface">Alamat Utama</span>
              <p className="text-on-surface-variant leading-relaxed">
                {formData.alamat || "Belum ada alamat pengiriman yang disimpan. Silakan klik Ubah Alamat untuk mengisi."}
              </p>
            </div>
          </section>
        </div>
      </div>

      {/* Modal Logout */}
      {showLogoutModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-surface-container-high flex flex-col gap-3 animate-in fade-in zoom-in-95">
            <h3 className="text-base sm:text-lg font-bold text-on-surface">
              Konfirmasi Keluar
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Apakah Anda yakin ingin keluar dari akun AlfaShop di perangkat ini?
            </p>
            <div className="flex gap-2.5 mt-2">
              <button
                onClick={() => setShowLogoutModal(false)}
                className="flex-1 py-2.5 rounded-xl border border-surface-container-high text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleLogout}
                className="flex-1 py-2.5 rounded-xl bg-error text-on-error text-xs sm:text-sm font-bold active:scale-95 transition-transform"
              >
                Ya, Keluar
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
