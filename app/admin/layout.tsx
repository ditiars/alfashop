"use client";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState, useRef } from "react";
import NotifAdmin from "@/components/NotifAdmin";

export default function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [adminUser, setAdminUser] = useState({ name: "Anis Nur Aini", role: "admin" });
  const [adminPhoto, setAdminPhoto] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [storeName, setStoreName] = useState("AlfaShop");
  const [storeAddress, setStoreAddress] = useState("Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi");
  const [minBelanjaKurir, setMinBelanjaKurir] = useState(150000);
  const [bundleCount, setBundleCount] = useState(0);
  const [activeOrdersCount, setActiveOrdersCount] = useState(0);
  const [isAudioMuted, setIsAudioMuted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const searchInputRef = useRef<HTMLInputElement>(null);

  // Tutup sidebar otomatis kalau pindah halaman (khusus di HP)
  useEffect(() => {
    setIsMobileMenuOpen(false);
  }, [pathname]);

  // Cek otentikasi admin & audio alert preference
  useEffect(() => {
    const userStr = localStorage.getItem("user");
    if (!userStr) {
      router.push("/login");
      return;
    }

    try {
      const user = JSON.parse(userStr);
      if (user.role !== "admin") {
        alert("Akses ditolak! Anda bukan admin.");
        router.push("/beranda");
        return;
      }
      setAdminUser(user);
    } catch {
      router.push("/login");
    }

    // Audio & photo preference
    const savedMute = localStorage.getItem("admin_audio_muted");
    if (savedMute !== null) {
      setIsAudioMuted(savedMute === "true");
    }
    const savedPhoto = localStorage.getItem("admin_profile_photo");
    if (savedPhoto) {
      setAdminPhoto(savedPhoto);
    }

    const handleProfileUpdated = () => {
      const updatedPhoto = localStorage.getItem("admin_profile_photo");
      setAdminPhoto(updatedPhoto || null);
      const updatedUserStr = localStorage.getItem("user");
      if (updatedUserStr) {
        try {
          setAdminUser(JSON.parse(updatedUserStr));
        } catch {}
      }
    };
    window.addEventListener("admin_profile_updated", handleProfileUpdated);
    window.addEventListener("storage", handleProfileUpdated);

    // Ambil status operasional toko & pesanan aktif
    const cachedOpen = localStorage.getItem("alfashop_store_open");
    if (cachedOpen !== null) {
      setIsStoreOpen(cachedOpen !== "0");
    }

    const fetchStatus = async () => {
      try {
        const res = await fetch(`/api/admin/dashboard?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.status === 401 || res.status === 403) {
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }
        if (res.ok) {
          const data = await res.json();
          setIsStoreOpen(data.isOpen ?? data.is_open ?? true);
          setActiveOrdersCount(data.pesananButuhAksi || 0);
          if (data.namaToko) setStoreName(data.namaToko);
          if (data.alamatToko) setStoreAddress(data.alamatToko);
          if (data.minBelanjaKurir !== undefined) setMinBelanjaKurir(Number(data.minBelanjaKurir));
          if (data.bundleCount !== undefined) setBundleCount(Number(data.bundleCount));
        }
      } catch (e) {
        console.error("Gagal load status header:", e);
      }
    };
    fetchStatus();

    // Polling interval sinkronisasi status & notif pesanan aktif
    const interval = setInterval(fetchStatus, 4000);

    const handleCustomStatus = (e: any) => {
      if (e?.detail !== undefined) {
        setIsStoreOpen(Boolean(e.detail));
      } else {
        fetchStatus();
      }
    };
    window.addEventListener("store_status_updated", handleCustomStatus);

    // Hotkey Ctrl + K / Cmd + K untuk fokus ke search
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        searchInputRef.current?.focus();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => {
      clearInterval(interval);
      window.removeEventListener("store_status_updated", handleCustomStatus);
      window.removeEventListener("admin_profile_updated", handleProfileUpdated);
      window.removeEventListener("storage", handleProfileUpdated);
      window.removeEventListener("keydown", handleKeyDown);
    };
  }, [router, pathname]);

  const handleToggleAudio = () => {
    const newMuted = !isAudioMuted;
    setIsAudioMuted(newMuted);
    localStorage.setItem("admin_audio_muted", String(newMuted));
    if (!newMuted) {
      window.dispatchEvent(new Event("admin_audio_test"));
    }
  };

  const handleQuickToggleStore = async () => {
    const nextStatus = !isStoreOpen;
    setIsStoreOpen(nextStatus);
    localStorage.setItem("alfashop_store_open", nextStatus ? "1" : "0");

    try {
      await fetch("/api/status-toko", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_open: nextStatus }),
      });
      window.dispatchEvent(
        new CustomEvent("store_status_updated", { detail: nextStatus })
      );
      try {
        const bc = new BroadcastChannel("alfashop_sync_channel");
        bc.postMessage({ type: "STORE_STATUS", isOpen: nextStatus });
        bc.close();
      } catch (e) {}
    } catch (err) {
      console.error("Gagal toggle status toko:", err);
      setIsStoreOpen(!nextStatus);
      localStorage.setItem("alfashop_store_open", !nextStatus ? "1" : "0");
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;

    // Jika format angka / order ID (#ORD / 12) -> cari ke pesanan
    if (/^\d+$/.test(q) || q.toLowerCase().startsWith("#ord") || q.startsWith("#")) {
      const cleanId = q.replace(/\D/g, "");
      router.push(`/admin/pesanan?q=${encodeURIComponent(cleanId || q)}`);
    } else {
      // Cari ke produk sembako
      router.push(`/admin/produk?search=${encodeURIComponent(q)}`);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("user");
    router.push("/login");
  };

  const isActive = (path: string) => {
    if (path === "/admin") return pathname === "/admin";
    return pathname.startsWith(path);
  };

  return (
    <>
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .material-symbols-outlined {
            font-variation-settings: 'FILL' 0, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
        .icon-fill {
            font-variation-settings: 'FILL' 1, 'wght' 400, 'GRAD' 0, 'opsz' 24;
        }
      `,
        }}
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@500;600;700;800&family=Inter:wght@400;500;600;700&display=swap"
        rel="stylesheet"
      />
      <link
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        rel="stylesheet"
      />

      {/* Main Light Container dengan Canvas Stitch Lavender-White */}
      <div className="bg-[#faf8ff] text-[#131b2e] font-sans antialiased flex min-h-screen relative overflow-hidden select-none">
        {/* Subtle decorative background gradient glows */}
        <div className="fixed inset-0 pointer-events-none -z-10 overflow-hidden">
          <div className="absolute -top-[12%] -left-[8%] w-[640px] h-[640px] rounded-full bg-gradient-to-br from-[#dbe1ff]/60 via-[#eaedff]/50 to-transparent blur-3xl"></div>
          <div className="absolute top-[40%] -right-[10%] w-[500px] h-[500px] rounded-full bg-gradient-to-br from-[#ffdbca]/40 via-[#f2f3ff]/50 to-transparent blur-3xl"></div>
        </div>

        {/* Mobile Backdrop Overlay */}
        {isMobileMenuOpen && pathname !== "/admin/mobile-produk" && (
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-sm z-40 md:hidden transition-opacity"
            onClick={() => setIsMobileMenuOpen(false)}
          ></div>
        )}

        {/* Navigation Drawer (Sidebar) - White Glassmorphism */}
        {pathname !== "/admin/mobile-produk" && (
          <aside
            className={`fixed left-0 top-0 bottom-0 z-50 flex flex-col bg-white/95 backdrop-blur-2xl h-screen w-72 border-r border-[#c3c6d7]/40 shadow-[0_1px_16px_rgba(0,74,198,0.06)] transform transition-transform duration-300 ease-in-out md:translate-x-0 overflow-y-auto ${
              isMobileMenuOpen ? "translate-x-0" : "-translate-x-full"
            }`}
          >
            {/* Top Brand Header dengan LOGO ASLI ALFA SHOP */}
            <div className="h-16 px-5 flex items-center justify-between flex-shrink-0 border-b border-[#c3c6d7]/30 bg-white/80">
              <Link href="/admin" className="flex items-center gap-3 group">
                <img
                  src="/logo.png"
                  alt="AlfaShop Logo"
                  className="w-9 h-9 object-contain drop-shadow-sm group-hover:scale-105 transition-transform"
                />
                <div className="flex flex-col">
                  <span className="text-[18px] font-bold text-[#004ac6] leading-tight tracking-tight">AlfaShop</span>
                  <span className="text-[11px] font-medium text-[#434655]">Admin Back-Office</span>
                </div>
              </Link>
              <div className="flex items-center gap-2">
                <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-[#e2e7ff] text-[11px] font-bold text-[#004ac6]">
                  PRO
                </span>
                <button
                  onClick={() => setIsMobileMenuOpen(false)}
                  className="md:hidden text-[#434655] hover:text-[#004ac6] p-1"
                >
                  <span className="material-symbols-outlined text-[20px]">close</span>
                </button>
              </div>
            </div>

            {/* Kotak Informasi Toko Tunggal (Alamat Pasewaran, Watukebo, Banyuwangi) */}
            <div className="px-4 py-3">
              <div className="p-3 rounded-xl bg-[#f2f3ff] border border-[#c3c6d7]/30 flex items-start gap-2.5 shadow-sm">
                <span className="material-symbols-outlined text-[#004ac6] text-[19px] shrink-0 mt-0.5">
                  storefront
                </span>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <p className="text-[13px] font-bold text-[#131b2e] leading-tight">{storeName}</p>
                    <span className={`w-2 h-2 rounded-full ${isStoreOpen ? "bg-green-500 animate-pulse" : "bg-red-500"}`}></span>
                    <span className={`text-[10px] font-bold ${isStoreOpen ? "text-green-700" : "text-red-700"}`}>
                      ({isStoreOpen ? "Toko Buka" : "Toko Tutup"})
                    </span>
                  </div>
                  <p className="text-[11px] text-[#434655] leading-snug mt-1">
                    {storeAddress}
                  </p>
                </div>
              </div>
            </div>

            {/* Navigation Links */}
            <nav className="flex-1 px-3 py-1 space-y-4 overflow-y-auto">
              {/* Grup: Utama & Operasional */}
              <div className="space-y-1">
                <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#434655]/90 font-bold">
                  Utama &amp; Operasional
                </p>
                <Link
                  href="/admin"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin") ? "icon-fill" : ""}`}>
                      dashboard
                    </span>
                    <span>Dashboard</span>
                  </div>
                </Link>

                <Link
                  href="/admin/pesanan"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/pesanan")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/pesanan") ? "icon-fill" : ""}`}>
                      local_shipping
                    </span>
                    <span>Pesanan &amp; Kurir</span>
                  </div>
                  {activeOrdersCount > 0 && (
                    <span className="px-2 py-0.5 rounded-full bg-[#9d4300] text-white text-[11px] font-bold">
                      {activeOrdersCount} Aktif
                    </span>
                  )}
                </Link>

                <Link
                  href="/admin/kasir"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/kasir")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/kasir") ? "icon-fill" : ""}`}>
                      point_of_sale
                    </span>
                    <span>Kasir POS Toko</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#dbe1ff] text-[#00174b] text-[11px] font-bold">
                    POS Kilat
                  </span>
                </Link>
              </div>

              {/* Grup: Katalog & Promo */}
              <div className="space-y-1">
                <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#434655]/90 font-bold">
                  Katalog &amp; Promo
                </p>
                <Link
                  href="/admin/produk"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/produk") && pathname !== "/admin/mobile-produk"
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/produk") ? "icon-fill" : ""}`}>
                      inventory_2
                    </span>
                    <span>Produk Sembako</span>
                  </div>
                </Link>

                <Link
                  href="/admin/bundling"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/bundling")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/bundling") ? "icon-fill" : ""}`}>
                      layers
                    </span>
                    <span>Paket Bundling</span>
                  </div>
                  <span className="px-2 py-0.5 rounded-full bg-[#ffdbca] text-[#783200] text-[11px] font-bold">
                    {bundleCount} Paket
                  </span>
                </Link>

                <Link
                  href="/admin/diskon"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/diskon")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/diskon") ? "icon-fill" : ""}`}>
                      loyalty
                    </span>
                    <span>Diskon &amp; Reward</span>
                  </div>
                </Link>

                <Link
                  href="/admin/banner"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/banner")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/banner") ? "icon-fill" : ""}`}>
                      image
                    </span>
                    <span>Banner Promosi</span>
                  </div>
                </Link>
              </div>

              {/* Grup: Pelanggan & Analitik */}
              <div className="space-y-1">
                <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#434655]/90 font-bold">
                  Pelanggan &amp; Analitik
                </p>
                <Link
                  href="/admin/pelanggan"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/pelanggan")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/pelanggan") ? "icon-fill" : ""}`}>
                      group
                    </span>
                    <span>Pelanggan CRM</span>
                  </div>
                </Link>

                <Link
                  href="/admin/laporan"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/laporan")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/laporan") ? "icon-fill" : ""}`}>
                      bar_chart
                    </span>
                    <span>Laporan Keuangan</span>
                  </div>
                </Link>
              </div>

              {/* Grup: Sistem & Toko */}
              <div className="space-y-1">
                <p className="px-3 py-1 text-[11px] uppercase tracking-wider text-[#434655]/90 font-bold">
                  Sistem &amp; Toko
                </p>
                <Link
                  href="/admin/pengaturan"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/pengaturan")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/pengaturan") ? "icon-fill" : ""}`}>
                      settings
                    </span>
                    <span>Pengaturan Toko</span>
                  </div>
                  <span className="text-[11px] text-[#434655] font-medium">
                    Rp {Math.round(minBelanjaKurir / 1000)}rb
                  </span>
                </Link>

                <Link
                  href="/admin/profil"
                  className={`flex items-center justify-between px-3 py-2 rounded-xl text-[14px] transition-all font-medium ${
                    isActive("/admin/profil")
                      ? "bg-[#2563eb] text-white shadow-[0_4px_14px_0_rgba(37,99,235,0.30)] font-semibold"
                      : "text-[#434655] hover:bg-[#eaedff] hover:text-[#131b2e]"
                  }`}
                >
                  <div className="flex items-center gap-3">
                    <span className={`material-symbols-outlined text-[20px] ${isActive("/admin/profil") ? "icon-fill" : ""}`}>
                      admin_panel_settings
                    </span>
                    <span>Profil Admin</span>
                  </div>
                </Link>
              </div>
            </nav>

            {/* Bottom Kurir Instant Widget */}
            <div className="p-3 border-t border-[#c3c6d7]/30 bg-white/80">
              <div className={`p-2.5 rounded-xl border flex items-center justify-between shadow-sm transition-colors ${
                isStoreOpen
                  ? "bg-[#e2e7ff]/80 border-[#c3c6d7]/30"
                  : "bg-red-50/80 border-red-200"
              }`}>
                <div className="flex items-center gap-2">
                  <span className={`material-symbols-outlined text-[20px] ${isStoreOpen ? "text-[#9d4300]" : "text-red-600"}`}>
                    moped
                  </span>
                  <div className="flex flex-col">
                    <span className="text-[10px] text-[#434655] font-medium uppercase tracking-wider">
                      {isStoreOpen ? "Kurir Instant" : "Layanan Kurir"}
                    </span>
                    <span className={`text-[12px] font-bold ${isStoreOpen ? "text-[#131b2e]" : "text-red-700"}`}>
                      {isStoreOpen ? `Min. Rp ${minBelanjaKurir.toLocaleString("id-ID")}` : "Nonaktif (Toko Tutup)"}
                    </span>
                  </div>
                </div>
                <span className={`inline-block w-2.5 h-2.5 rounded-full ${
                  isStoreOpen ? "bg-[#fd761a] animate-pulse" : "bg-red-500"
                }`}></span>
              </div>
            </div>
          </aside>
        )}

        {/* Main Content Area */}
        <div
          className={`flex-1 flex flex-col w-full min-h-screen max-w-full min-w-0 ${
            pathname === "/admin/mobile-produk" ? "" : "md:ml-72"
          }`}
        >
          {/* Top Sticky Header */}
          {pathname !== "/admin/mobile-produk" && (
            <header className="sticky top-0 z-30 h-16 bg-white/90 backdrop-blur-2xl border-b border-[#c3c6d7]/30 shadow-[0_1px_10px_rgba(0,74,198,0.05)] px-4 sm:px-6 flex items-center justify-between gap-3">
              {/* Left: Mobile hamburger & Store Status Badge */}
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setIsMobileMenuOpen(true)}
                  className="md:hidden text-[#004ac6] p-2 rounded-xl hover:bg-[#eaedff] transition-colors"
                >
                  <span className="material-symbols-outlined">menu</span>
                </button>

                <button
                  type="button"
                  onClick={handleQuickToggleStore}
                  title={isStoreOpen ? "Klik untuk Menutup Toko Sementara" : "Klik untuk Membuka Kembali Toko"}
                  className={`flex items-center gap-2.5 px-3 py-1.5 rounded-full border shadow-sm cursor-pointer transition-all active:scale-95 group ${
                    isStoreOpen
                      ? "bg-green-50 hover:bg-green-100 border-green-300"
                      : "bg-red-50 hover:bg-red-100 border-red-300"
                  }`}
                >
                  <span className="relative flex h-2.5 w-2.5">
                    <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isStoreOpen ? "bg-green-500 opacity-75" : "bg-red-500 opacity-75"}`}></span>
                    <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${isStoreOpen ? "bg-green-600" : "bg-red-600"}`}></span>
                  </span>
                  <span className={`text-[12px] font-bold ${isStoreOpen ? "text-green-700" : "text-red-700"}`}>
                    AlfaShop: {isStoreOpen ? "BUKA" : "TUTUP"}
                  </span>
                  <span className="text-[11px] text-[#434655] hidden xl:inline">
                    ({isStoreOpen ? "Operasional Aktif" : "Pesanan Dinonaktifkan"})
                  </span>
                  {/* Mini visual switch */}
                  <div className={`relative inline-flex h-4 w-7 shrink-0 items-center rounded-full transition-colors ${
                    isStoreOpen ? "bg-green-600" : "bg-slate-300"
                  }`}>
                    <span className={`inline-block h-3 w-3 transform rounded-full bg-white shadow-xs transition duration-200 ${
                      isStoreOpen ? "translate-x-3.5" : "translate-x-0.5"
                    }`} />
                  </div>
                </button>
              </div>

              {/* Center: Global Search Bar dengan tombol Enter aktif & Ctrl + K */}
              <form onSubmit={handleSearchSubmit} className="hidden sm:flex flex-1 max-w-md mx-2">
                <div className="relative flex items-center w-full">
                  <span className="material-symbols-outlined absolute left-3 text-[#434655] text-[18px] pointer-events-none">
                    search
                  </span>
                  <input
                    ref={searchInputRef}
                    type="text"
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Cari ID pesanan, SKU sembako... (Enter)"
                    className="w-full pl-9 pr-16 py-1.5 rounded-xl bg-[#f2f3ff]/80 focus:bg-white text-[#131b2e] placeholder:text-[#434655]/70 text-[13px] border border-[#c3c6d7]/30 focus:border-[#004ac6]/40 focus:ring-2 focus:ring-[#004ac6]/10 transition-all outline-none"
                  />
                  <span className="absolute right-2 px-1.5 py-0.5 rounded bg-[#e2e7ff] text-[10px] font-bold text-[#434655]">
                    Ctrl + K
                  </span>
                </div>
              </form>

              {/* Right Action Icons & Profile */}
              <div className="flex items-center gap-2 sm:gap-3">
                {/* Audio Alert Toggle Button (Bisa Diklik & Mute/Unmute) */}
                <button
                  type="button"
                  onClick={handleToggleAudio}
                  title={isAudioMuted ? "Klik untuk mengaktifkan suara pesanan baru" : "Klik untuk menonaktifkan suara"}
                  className={`hidden lg:flex items-center gap-1.5 px-2.5 py-1 rounded-full border transition-all ${
                    isAudioMuted
                      ? "bg-slate-100 border-slate-300 text-slate-500 hover:bg-slate-200"
                      : "bg-[#f2f3ff] border-[#c3c6d7]/30 text-[#004ac6] hover:bg-[#eaedff]"
                  }`}
                >
                  <span className="material-symbols-outlined text-[16px]">
                    {isAudioMuted ? "volume_off" : "volume_up"}
                  </span>
                  <span className="text-[11px] font-semibold">
                    {isAudioMuted ? "Audio Hening" : "Audio Aktif"}
                  </span>
                </button>

                {/* Notifikasi Lonceng */}
                <NotifAdmin />

                {/* Tombol POS Kilat (Bisa Diklik) */}
                <Link
                  href="/admin/kasir"
                  className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#004ac6] text-white hover:bg-[#2563eb] shadow-md shadow-blue-600/20 transition-all active:scale-95 text-[12px] font-semibold"
                >
                  <span className="material-symbols-outlined text-[17px]">add_circle</span>
                  <span>POS Kilat</span>
                </Link>

                <div className="h-5 w-px bg-[#c3c6d7]/40 hidden sm:block mx-0.5"></div>

                {/* Profile Pill */}
                <div className="flex items-center gap-2 pl-1">
                  <Link href="/admin/profil" className="flex items-center gap-2 hover:opacity-85 transition-opacity">
                    <div className="w-8 h-8 rounded-full bg-gradient-to-tr from-[#004ac6] to-[#632ecd] text-white flex items-center justify-center font-bold text-xs ring-2 ring-[#004ac6]/20 shadow-sm overflow-hidden">
                      {adminPhoto ? (
                        <img src={adminPhoto} alt={adminUser.name} className="w-full h-full object-cover" />
                      ) : (
                        adminUser.name?.charAt(0) || "A"
                      )}
                    </div>
                    <div className="hidden md:flex flex-col text-left">
                      <span className="text-[12px] font-bold text-[#131b2e] leading-tight">
                        {adminUser.name}
                      </span>
                      <span className="text-[10px] text-[#434655] font-medium">
                        {adminUser.role === "admin" ? "Administrator" : "Store Manager"}
                      </span>
                    </div>
                  </Link>
                  <button
                    onClick={handleLogout}
                    title="Keluar dari sistem admin"
                    className="ml-1 text-[#434655] hover:text-red-600 p-1 rounded-lg hover:bg-[#eaedff] transition-colors"
                  >
                    <span className="material-symbols-outlined text-[19px]">logout</span>
                  </button>
                </div>
              </div>
            </header>
          )}

          {/* Main Content Body */}
          <main
            className={`flex-1 overflow-x-hidden ${
              pathname === "/admin/mobile-produk" ? "p-0" : "p-4 sm:p-6 lg:p-8"
            }`}
          >
            {children}
          </main>
        </div>
      </div>
    </>
  );
}
