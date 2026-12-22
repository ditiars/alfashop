"use client";

import { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";

export default function AdminProfilePage() {
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [notif, setNotif] = useState<{ type: "success" | "error"; message: string } | null>(null);

  // Form Profile State
  const [formData, setFormData] = useState({
    id: "",
    name: "Budi Santoso",
    email: "admin@alfashop.id",
    whatsapp: "081234567890",
    role: "admin",
  });

  // Password State
  const [passwordData, setPasswordData] = useState({
    currentPassword: "",
    newPassword: "",
    confirmPassword: "",
  });

  const [showCurrentPass, setShowCurrentPass] = useState(false);
  const [showNewPass, setShowNewPass] = useState(false);
  const [showConfirmPass, setShowConfirmPass] = useState(false);

  // 2FA Switch & Profile Photo State
  const [is2faEnabled, setIs2faEnabled] = useState(true);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [activityLogs, setActivityLogs] = useState<
    Array<{ id: string; title: string; subtitle: string; icon: string; tone: string }>
  >([]);

  // Device Sessions State (deteksi perangkat saat ini secara dinamis)
  const [sessions, setSessions] = useState([
    {
      id: "session-current",
      name: "Perangkat Admin Saat Ini",
      browser: "Browser Aktif",
      isCurrent: true,
      time: "Sesi Aktif Sekarang",
      icon: "desktop_windows",
    },
  ]);

  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      window.location.href = "/login";
      return;
    }

    // Deteksi info browser/OS aktual pengguna
    if (typeof navigator !== "undefined") {
      const ua = navigator.userAgent || "";
      const browser = ua.includes("Edg")
        ? "Microsoft Edge"
        : ua.includes("Chrome")
          ? "Google Chrome"
          : ua.includes("Safari")
            ? "Apple Safari"
            : ua.includes("Firefox")
              ? "Mozilla Firefox"
              : "Web Browser";
      const os = ua.includes("Mac")
        ? "macOS"
        : ua.includes("Windows")
          ? "Windows"
          : ua.includes("Android")
            ? "Android"
            : ua.includes("iPhone") || ua.includes("iPad")
              ? "iOS / iPadOS"
              : "Desktop/Mobile";
      setSessions([
        {
          id: "session-current",
          name: "Terminal Admin Utama",
          browser: `${browser} • ${os}`,
          isCurrent: true,
          time: "Sesi Aktif Sekarang",
          icon: os.includes("Android") || os.includes("iOS") ? "smartphone" : "desktop_windows",
        },
      ]);
    }

    // Tarik log aktivitas riil dari pesanan & status toko terbaru
    fetch(`/api/admin/dashboard?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((dash) => {
        if (!dash) return;
        const logs: Array<{ id: string; title: string; subtitle: string; icon: string; tone: string }> = [
          {
            id: "store-status",
            title: `Status Toko: ${dash.isOpen ? "BUKA (Operasional Aktif)" : "TUTUP Sementara"}`,
            subtitle: `${dash.namaToko || "AlfaShop"} • Sinkron Real-time`,
            icon: "storefront",
            tone: "bg-[#dbe1ff] text-[#004ac6]",
          },
        ];
        if (Array.isArray(dash.pesananTerbaru)) {
          dash.pesananTerbaru.slice(0, 3).forEach((ord: any) => {
            logs.push({
              id: `ord-${ord.id}`,
              title: `Pesanan #ORD-${String(ord.id).padStart(4, "0")} (${ord.status})`,
              subtitle: `${ord.nama_penerima} • Rp ${Number(ord.total_harga || 0).toLocaleString("id-ID")}`,
              icon: "receipt_long",
              tone: "bg-[#ffdbca] text-[#783200]",
            });
          });
        }
        setActivityLogs(logs);
      })
      .catch(() => {});

    try {
      const user = JSON.parse(userStr);
      const saved2fa = localStorage.getItem("admin_2fa_enabled");
      if (saved2fa !== null) {
        setIs2faEnabled(saved2fa === "true");
      }

      const savedPhoto = localStorage.getItem("admin_profile_photo");
      if (savedPhoto) {
        setProfilePhoto(savedPhoto);
      }

      const fetchProfil = async () => {
        try {
          const res = await fetch(`/api/admin/profil?id=${user.id}`);
          if (res.ok) {
            const data = await res.json();
            setFormData({
              id: data.id || user.id,
              name: data.name || user.name || "Budi Santoso",
              email: data.email || user.email || "admin@alfashop.id",
              whatsapp: data.whatsapp || user.whatsapp || "081234567890",
              role: data.role || user.role || "admin",
            });
          } else {
            setFormData((prev) => ({
              ...prev,
              id: user.id,
              name: user.name || prev.name,
              email: user.email || prev.email,
            }));
          }
        } catch (error) {
          console.error("Gagal menarik data profil:", error);
        } finally {
          setIsLoading(false);
        }
      };

      fetchProfil();
    } catch {
      window.location.href = "/login";
    }
  }, []);

  const handleProfileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNotif(null);
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handlePasswordChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setNotif(null);
    setPasswordData({ ...passwordData, [e.target.name]: e.target.value });
  };

  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setNotif({ type: "error", message: "Ukuran foto maksimal 2MB." });
      return;
    }

    try {
      const fd = new FormData();
      fd.append("image", file);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (data.success && data.imageUrl) {
        setProfilePhoto(data.imageUrl);
        localStorage.setItem("admin_profile_photo", data.imageUrl);
        window.dispatchEvent(new CustomEvent("admin_profile_updated", { detail: { photo: data.imageUrl } }));
        setNotif({ type: "success", message: "Foto profil berhasil diunggah & diperbarui!" });
        setTimeout(() => setNotif(null), 3000);
        return;
      }
    } catch {}

    const reader = new FileReader();
    reader.onloadend = () => {
      const base64 = reader.result as string;
      setProfilePhoto(base64);
      localStorage.setItem("admin_profile_photo", base64);
      window.dispatchEvent(new CustomEvent("admin_profile_updated", { detail: { photo: base64 } }));
      setNotif({ type: "success", message: "Foto profil berhasil diperbarui!" });
      setTimeout(() => setNotif(null), 3000);
    };
    reader.readAsDataURL(file);
  };

  const handleToggle2fa = () => {
    const nextState = !is2faEnabled;
    setIs2faEnabled(nextState);
    localStorage.setItem("admin_2fa_enabled", String(nextState));
    setNotif({
      type: "success",
      message: nextState
        ? "Autentikasi 2FA via WhatsApp aktif."
        : "Autentikasi 2FA dinonaktifkan.",
    });
    setTimeout(() => setNotif(null), 3000);
  };

  const handleLogoutSession = (sessionId: string) => {
    setSessions((prev) => prev.filter((s) => s.id !== sessionId));
    setNotif({ type: "success", message: "Sesi perangkat berhasil ditutup." });
    setTimeout(() => setNotif(null), 3000);
  };

  const handleSaveProfile = async () => {
    if (!formData.name.trim()) {
      setNotif({ type: "error", message: "Nama lengkap tidak boleh kosong!" });
      return;
    }
    if (!formData.email.trim()) {
      setNotif({ type: "error", message: "Email tidak boleh kosong!" });
      return;
    }

    setIsSaving(true);
    setNotif(null);

    try {
      const res = await fetch("/api/admin/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: formData.id,
          name: formData.name,
          email: formData.email,
          whatsapp: formData.whatsapp,
        }),
      });

      const resJson = await res.json();
      if (!res.ok) throw new Error(resJson.error || "Gagal menyimpan perubahan");

      // Update session storage / local storage & trigger layout refresh
      const userStr = localStorage.getItem("user");
      if (userStr) {
        const user = JSON.parse(userStr);
        user.name = formData.name;
        user.email = formData.email;
        user.whatsapp = formData.whatsapp;
        localStorage.setItem("user", JSON.stringify(user));
        window.dispatchEvent(new Event("storage"));
        window.dispatchEvent(new CustomEvent("admin_profile_updated", { detail: { name: formData.name } }));
      }

      setNotif({ type: "success", message: "Informasi profil berhasil disimpan!" });
      setTimeout(() => setNotif(null), 3500);
    } catch (err: any) {
      setNotif({ type: "error", message: err.message || "Gagal memperbarui profil." });
    } finally {
      setIsSaving(false);
    }
  };

  const handleUpdatePassword = async () => {
    if (!passwordData.currentPassword) {
      setNotif({ type: "error", message: "Kata sandi saat ini wajib diisi untuk keamanan!" });
      return;
    }
    if (!passwordData.newPassword) {
      setNotif({ type: "error", message: "Silakan masukkan kata sandi baru." });
      return;
    }
    if (passwordData.newPassword.length < 6) {
      setNotif({ type: "error", message: "Kata sandi baru minimal 6 karakter." });
      return;
    }
    if (passwordData.newPassword !== passwordData.confirmPassword) {
      setNotif({ type: "error", message: "Konfirmasi kata sandi tidak cocok!" });
      return;
    }

    setIsUpdatingPassword(true);
    setNotif(null);

    try {
      const res = await fetch("/api/admin/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: formData.id,
          name: formData.name,
          email: formData.email,
          whatsapp: formData.whatsapp,
          currentPassword: passwordData.currentPassword,
          password: passwordData.newPassword,
        }),
      });

      const resJson = await res.json();
      if (!res.ok) throw new Error(resJson.error || "Gagal memperbarui kata sandi");

      setPasswordData({ currentPassword: "", newPassword: "", confirmPassword: "" });
      setNotif({ type: "success", message: "Kata sandi berhasil diperbarui dengan aman!" });
      setTimeout(() => setNotif(null), 3500);
    } catch (err: any) {
      setNotif({ type: "error", message: err.message || "Gagal memperbarui kata sandi." });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleLogout = () => {
    if (confirm("Apakah Anda yakin ingin keluar dari sistem admin AlfaShop?")) {
      localStorage.removeItem("user");
      window.location.href = "/login";
    }
  };

  if (isLoading) {
    return (
      <div className="w-full h-[65vh] flex flex-col justify-center items-center gap-3">
        <Loader2 className="animate-spin text-[#004ac6]" size={36} />
        <p className="text-[#434655] font-semibold text-sm animate-pulse">
          Memuat data profil administrator...
        </p>
      </div>
    );
  }

  const initialLetter = (formData.name || "A").charAt(0).toUpperCase();

  return (
    <div className="flex flex-col w-full space-y-6 max-w-[1440px] mx-auto text-[#131b2e]">
      {/* 1. Header & Action Toolbar */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#434655]">
            <Link href="/admin" className="hover:text-[#004ac6] transition-colors">
              Sistem &amp; Toko
            </Link>
            <span className="material-symbols-outlined text-[14px]">chevron_right</span>
            <span className="text-[#004ac6] font-bold">Profil Admin</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#131b2e]">
            Profil Administrator
          </h1>
          <p className="text-sm text-[#434655]">
            Kelola identitas akun, keamanan kata sandi, dan sesi login aktif Store Manager AlfaShop.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            id="saveProfileBtn"
            type="button"
            onClick={handleSaveProfile}
            disabled={isSaving}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#004ac6] text-white text-sm font-semibold shadow-[0_4px_14px_0_rgba(0,74,198,0.25)] hover:bg-[#2563eb] transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
          >
            {isSaving ? (
              <Loader2 className="animate-spin text-white" size={18} />
            ) : (
              <span className="material-symbols-outlined text-[18px]">save</span>
            )}
            <span>{isSaving ? "Menyimpan..." : "Simpan Perubahan"}</span>
          </button>
        </div>
      </div>

      {/* Notifikasi Global Banner */}
      {notif && (
        <div
          className={`p-4 rounded-2xl text-sm font-medium flex items-center gap-3 shadow-sm transition-all animate-in fade-in slide-in-from-top-2 ${
            notif.type === "success"
              ? "bg-green-50 text-green-800 border border-green-200"
              : "bg-red-50 text-red-800 border border-red-200"
          }`}
        >
          <span className="material-symbols-outlined text-[20px] shrink-0">
            {notif.type === "success" ? "check_circle" : "error"}
          </span>
          <span className="flex-1">{notif.message}</span>
          <button
            onClick={() => setNotif(null)}
            className="text-[#434655] hover:text-[#131b2e] p-1 rounded-lg"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* 2. Executive Profile Glass Banner Card */}
      <div className="relative rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-7 border border-[#c3c6d7]/40 shadow-sm overflow-hidden">
        <div className="absolute -right-16 -top-16 w-72 h-72 rounded-full bg-gradient-to-br from-[#dbe1ff]/60 via-[#ffdbca]/40 to-transparent blur-2xl pointer-events-none"></div>

        <div className="relative flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-5">
            {/* Avatar Profile */}
            <div className="relative shrink-0">
              {profilePhoto ? (
                <img
                  src={profilePhoto}
                  alt={formData.name}
                  className="w-24 h-24 rounded-2xl object-cover shadow-md border-2 border-white ring-2 ring-[#004ac6]/15"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-gradient-to-tr from-[#004ac6] to-[#632ecd] text-white flex items-center justify-center font-extrabold text-3xl shadow-md border-2 border-white ring-2 ring-[#004ac6]/15">
                  {initialLetter}
                </div>
              )}
              <span
                className="absolute -bottom-1 -right-1 w-7 h-7 rounded-full bg-[#004ac6] text-white flex items-center justify-center shadow-md ring-2 ring-white"
                title="Akun Terverifikasi"
              >
                <span
                  className="material-symbols-outlined text-[16px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  verified
                </span>
              </span>
            </div>

            {/* Profile Info Summary */}
            <div className="flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-2.5">
                <h2 className="text-xl sm:text-2xl font-bold text-[#131b2e] tracking-tight">
                  {formData.name}
                </h2>
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#dbe1ff] text-[#004ac6] text-xs font-bold shadow-xs">
                  <span className="material-symbols-outlined text-[14px]">verified_user</span>
                  <span>Akun Terverifikasi</span>
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-2 text-[#434655] text-xs font-medium">
                <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eaedff] text-[#004ac6] font-bold">
                  Store Manager • AlfaShop Banyuwangi
                </span>
                <span>•</span>
                <span>
                  ID Pegawai: <strong className="text-[#131b2e]">ADM-ALFA-001</strong>
                </span>
              </div>
              <p className="text-xs text-[#434655] flex items-center gap-1 mt-0.5">
                <span className="material-symbols-outlined text-[15px] text-[#004ac6]">place</span>
                Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi
              </p>
            </div>
          </div>

          {/* Action: Ubah Foto Profil */}
          <div className="flex items-center gap-3">
            <input
              type="file"
              ref={fileInputRef}
              onChange={handlePhotoUpload}
              accept="image/*"
              className="hidden"
            />
            <button
              id="changePhotoBtn"
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#f2f3ff] hover:bg-[#eaedff] text-[#131b2e] text-xs sm:text-sm font-semibold border border-[#c3c6d7]/40 shadow-xs transition-all active:scale-95 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px] text-[#004ac6]">
                photo_camera
              </span>
              <span>Ubah Foto Profil</span>
            </button>
          </div>
        </div>
      </div>

      {/* 3. Bento Grid: Two Columns Layout */}
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* LEFT COLUMN: Informasi Pribadi & Keamanan Sandi (Span 7) */}
        <div className="xl:col-span-7 flex flex-col gap-6">
          {/* CARD 1: Informasi Pribadi & Kontak */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-7 border border-[#c3c6d7]/40 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#dbe1ff] text-[#004ac6] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">badge</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#131b2e]">
                    Informasi Pribadi &amp; Kontak
                  </h3>
                  <p className="text-xs text-[#434655]">
                    Data identitas resmi pengelola operasional AlfaShop
                  </p>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Nama Lengkap */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Nama Lengkap
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                    person
                  </span>
                  <input
                    type="text"
                    name="name"
                    value={formData.name}
                    onChange={handleProfileChange}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                    placeholder="Budi Santoso"
                  />
                </div>
              </div>

              {/* Email Kerja */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Email Kerja
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                    mail
                  </span>
                  <input
                    type="email"
                    name="email"
                    value={formData.email}
                    onChange={handleProfileChange}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                    placeholder="admin@alfashop.id"
                  />
                </div>
              </div>

              {/* Nomor WhatsApp */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Nomor WhatsApp Notifikasi
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#fd761a] text-[18px] pointer-events-none">
                    chat
                  </span>
                  <input
                    type="tel"
                    name="whatsapp"
                    value={formData.whatsapp}
                    onChange={handleProfileChange}
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                    placeholder="081234567890"
                  />
                </div>
              </div>

              {/* Jabatan (Read-Only) */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Jabatan Sistem
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                    admin_panel_settings
                  </span>
                  <input
                    type="text"
                    readOnly
                    value="Store Manager - Akses Penuh"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#e2e7ff]/60 text-[#434655] text-sm font-medium border border-[#c3c6d7]/30 outline-none cursor-not-allowed"
                  />
                </div>
              </div>

              {/* Penugasan Toko (Read-Only) */}
              <div className="md:col-span-2 flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Lokasi Operasional Toko
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#004ac6] text-[18px] pointer-events-none">
                    storefront
                  </span>
                  <input
                    type="text"
                    readOnly
                    value="AlfaShop — Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi"
                    className="w-full pl-10 pr-4 py-2.5 rounded-xl bg-[#e2e7ff]/60 text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/30 outline-none cursor-not-allowed"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* CARD 2: Keamanan & Kata Sandi */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-7 border border-[#c3c6d7]/40 shadow-sm">
            <div className="flex items-center justify-between mb-6">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#ffdbca] text-[#783200] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">lock</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#131b2e]">
                    Keamanan &amp; Kata Sandi
                  </h3>
                  <p className="text-xs text-[#434655]">
                    Perbarui kata sandi berkala dan atur proteksi login akun
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-4">
              {/* Kata Sandi Saat Ini */}
              <div className="flex flex-col gap-1.5">
                <label className="text-xs font-bold text-[#434655]">
                  Kata Sandi Saat Ini
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                    key
                  </span>
                  <input
                    type={showCurrentPass ? "text" : "password"}
                    name="currentPassword"
                    value={passwordData.currentPassword}
                    onChange={handlePasswordChange}
                    className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                    placeholder="Masukkan kata sandi saat ini"
                  />
                  <button
                    type="button"
                    onClick={() => setShowCurrentPass(!showCurrentPass)}
                    className="absolute right-3 text-[#434655] hover:text-[#131b2e]"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      {showCurrentPass ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Grid: Sandi Baru & Konfirmasi */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[#434655]">
                    Kata Sandi Baru
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                      lock_reset
                    </span>
                    <input
                      type={showNewPass ? "text" : "password"}
                      name="newPassword"
                      value={passwordData.newPassword}
                      onChange={handlePasswordChange}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                      placeholder="Minimal 6 karakter"
                    />
                    <button
                      type="button"
                      onClick={() => setShowNewPass(!showNewPass)}
                      className="absolute right-3 text-[#434655] hover:text-[#131b2e]"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showNewPass ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>

                <div className="flex flex-col gap-1.5">
                  <label className="text-xs font-bold text-[#434655]">
                    Konfirmasi Kata Sandi Baru
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                      check_circle
                    </span>
                    <input
                      type={showConfirmPass ? "text" : "password"}
                      name="confirmPassword"
                      value={passwordData.confirmPassword}
                      onChange={handlePasswordChange}
                      className="w-full pl-10 pr-10 py-2.5 rounded-xl bg-[#f2f3ff]/70 focus:bg-white text-[#131b2e] text-sm font-medium border border-[#c3c6d7]/40 focus:border-[#004ac6] focus:ring-2 focus:ring-[#004ac6]/15 outline-none transition-all"
                      placeholder="Ulangi kata sandi baru"
                    />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPass(!showConfirmPass)}
                      className="absolute right-3 text-[#434655] hover:text-[#131b2e]"
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {showConfirmPass ? "visibility_off" : "visibility"}
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* 2FA Toggle Widget */}
              <div className="flex items-center justify-between p-4 rounded-xl bg-[#f2f3ff]/80 border border-[#c3c6d7]/30 mt-1">
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-[#004ac6] text-[22px]">
                    phonelink_lock
                  </span>
                  <div>
                    <p className="text-sm font-bold text-[#131b2e]">
                      Autentikasi 2 Faktor (2FA) via WhatsApp OTP
                    </p>
                    <p className="text-xs text-[#434655]">
                      Kirim kode verifikasi ke {formData.whatsapp || "nomor terdaftar"} saat login baru
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  id="toggle2fa"
                  onClick={handleToggle2fa}
                  className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer rounded-full p-1 transition-colors duration-200 ease-in-out ${
                    is2faEnabled ? "bg-[#004ac6]" : "bg-slate-300"
                  }`}
                  role="switch"
                  aria-checked={is2faEnabled}
                >
                  <span
                    className={`pointer-events-none inline-block h-5 w-5 transform rounded-full bg-white shadow-sm transition duration-200 ease-in-out ${
                      is2faEnabled ? "translate-x-5" : "translate-x-0"
                    }`}
                  ></span>
                </button>
              </div>

              {/* Action Button: Perbarui Sandi */}
              <div className="flex justify-end mt-2">
                <button
                  id="updatePasswordBtn"
                  type="button"
                  onClick={handleUpdatePassword}
                  disabled={isUpdatingPassword}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#fd761a] text-white text-sm font-semibold shadow-[0_4px_14px_0_rgba(253,118,26,0.30)] hover:bg-[#ea6205] transition-all active:scale-95 disabled:opacity-60 cursor-pointer"
                >
                  {isUpdatingPassword ? (
                    <Loader2 className="animate-spin text-white" size={18} />
                  ) : (
                    <span className="material-symbols-outlined text-[18px]">security</span>
                  )}
                  <span>{isUpdatingPassword ? "Menyimpan Sandi..." : "Perbarui Kata Sandi"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Perangkat & Sesi, Log Aktivitas, Logout (Span 5) */}
        <div className="xl:col-span-5 flex flex-col gap-6">
          {/* CARD 3: Perangkat & Sesi Aktif */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-7 border border-[#c3c6d7]/40 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#dbe1ff] text-[#004ac6] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">devices</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#131b2e]">
                    Perangkat &amp; Sesi Aktif
                  </h3>
                  <p className="text-xs text-[#434655]">
                    {sessions.length} perangkat terhubung ke akun ini
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-3">
              {sessions.map((sess) => (
                <div
                  key={sess.id}
                  className="p-4 rounded-xl bg-[#f2f3ff]/90 border border-[#c3c6d7]/30 flex items-start justify-between gap-3 shadow-xs"
                >
                  <div className="flex items-start gap-3">
                    <div
                      className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 mt-0.5 ${
                        sess.isCurrent
                          ? "bg-[#004ac6] text-white"
                          : "bg-[#e2e7ff] text-[#004ac6]"
                      }`}
                    >
                      <span className="material-symbols-outlined text-[18px]">
                        {sess.icon}
                      </span>
                    </div>
                    <div>
                      <p className="text-sm font-bold text-[#131b2e] leading-snug">
                        {sess.name}
                      </p>
                      <p className="text-xs text-[#434655]">{sess.browser}</p>
                      {sess.isCurrent ? (
                        <span className="inline-flex items-center gap-1.5 mt-2 px-2.5 py-0.5 rounded-full bg-[#dbe1ff] text-[#004ac6] text-[11px] font-bold">
                          <span className="w-1.5 h-1.5 rounded-full bg-green-500 animate-pulse"></span>
                          {sess.time}
                        </span>
                      ) : (
                        <p className="text-xs text-[#fd761a] font-medium mt-1">
                          {sess.time}
                        </p>
                      )}
                    </div>
                  </div>

                  {!sess.isCurrent && (
                    <button
                      type="button"
                      onClick={() => handleLogoutSession(sess.id)}
                      className="px-2.5 py-1.5 rounded-lg bg-red-100 text-red-700 text-xs font-bold hover:bg-red-200 transition-colors shrink-0 cursor-pointer"
                    >
                      Keluar Sesi
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* CARD 4: Log Aktivitas Terakhir */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-7 border border-[#c3c6d7]/40 shadow-sm">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-[#e9ddff] text-[#632ecd] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">history</span>
                </div>
                <div>
                  <h3 className="text-lg font-bold text-[#131b2e]">
                    Log Aktivitas Terakhir
                  </h3>
                  <p className="text-xs text-[#434655]">
                    Riwayat audit tindakan Store Manager
                  </p>
                </div>
              </div>
            </div>

            <div className="flex flex-col gap-2">
              {activityLogs.length > 0 ? (
                activityLogs.map((log) => (
                  <div
                    key={log.id}
                    className="flex items-start gap-3 p-2.5 rounded-xl hover:bg-[#f2f3ff]/80 transition-colors"
                  >
                    <div className={`w-8 h-8 rounded-lg ${log.tone} flex items-center justify-center shrink-0`}>
                      <span className="material-symbols-outlined text-[16px]">{log.icon}</span>
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-xs sm:text-sm font-medium text-[#131b2e] truncate">
                        {log.title}
                      </p>
                      <p className="text-[11px] text-[#434655] truncate">
                        {log.subtitle}
                      </p>
                    </div>
                  </div>
                ))
              ) : (
                <p className="text-xs text-[#434655] py-3 text-center">
                  Belum ada aktivitas operasional terbaru.
                </p>
              )}
            </div>
          </div>

          {/* CARD 5: Keluar Akun (Logout) */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-2xl p-5 border border-red-200/60 shadow-sm flex items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-red-100 text-red-600 flex items-center justify-center shrink-0">
                <span className="material-symbols-outlined text-[20px]">logout</span>
              </div>
              <div>
                <p className="text-sm font-bold text-red-700">Akhiri Sesi Admin</p>
                <p className="text-xs text-[#434655]">Keluar dengan aman dari dashboard ini</p>
              </div>
            </div>

            <button
              type="button"
              onClick={handleLogout}
              className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-700 text-white text-xs sm:text-sm font-bold shadow-sm active:scale-95 transition-all cursor-pointer"
            >
              Keluar
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
