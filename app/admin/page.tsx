"use client";
import { useState, useEffect } from "react";
import Link from "next/link";

interface DashboardData {
  isOpen: boolean;
  namaToko: string;
  alamatToko: string;
  minBelanjaKurir?: number;
  ongkirToko?: number;
  promoCount?: number;
  bundleCount?: number;
  omzet: number;
  omzetKemarin: number;
  labelPeriode: string;
  labelPembanding: string;
  pesananBaru: number;
  pesananDiproses: number;
  pesananButuhAksi: number;
  stokKritisCount: number;
  stokKritisList: Array<{
    id: number;
    nama_produk: string;
    stok: number;
    satuan: string;
    harga: number;
  }>;
  totalPelanggan: number;
  pesananTerbaru: Array<{
    id: number;
    nama_penerima: string;
    total_harga: number;
    status: string;
    metode_pengiriman: string;
    created_at: string;
  }>;
  trenMingguan: Array<{
    hari: string;
    total: number;
  }>;
}

export default function AdminDashboardPage() {
  const [data, setData] = useState<DashboardData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [activeDateFilter, setActiveDateFilter] = useState<"today" | "week" | "month">("today");
  const [adminName, setAdminName] = useState("Anis Nur Aini");

  const [isStoreOpen, setIsStoreOpen] = useState(true);
  const [isTogglingStore, setIsTogglingStore] = useState(false);
  const [actionToast, setActionToast] = useState<string | null>(null);

  useEffect(() => {
    const cached = localStorage.getItem("alfashop_store_open");
    if (cached !== null) {
      setIsStoreOpen(cached !== "0");
    }

    const userStr = localStorage.getItem("user");
    if (userStr) {
      try {
        const u = JSON.parse(userStr);
        if (u.name) setAdminName(u.name);
      } catch (e) {
        console.error(e);
      }
    }
    fetchDashboardData(activeDateFilter);

    // Listener cross-component & cross-tab untuk status toko
    const handleStatusUpdate = (e: any) => {
      if (e?.detail !== undefined) {
        setIsStoreOpen(Boolean(e.detail));
      }
    };
    window.addEventListener("store_status_updated", handleStatusUpdate);

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "alfashop_store_open" && e.newValue !== null) {
        setIsStoreOpen(e.newValue !== "0");
      }
    };
    window.addEventListener("storage", handleStorage);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("alfashop_sync_channel");
      bc.onmessage = (msg) => {
        if (msg.data?.type === "STORE_STATUS") {
          setIsStoreOpen(Boolean(msg.data.isOpen));
        }
      };
    } catch {}

    return () => {
      window.removeEventListener("store_status_updated", handleStatusUpdate);
      window.removeEventListener("storage", handleStorage);
      if (bc) bc.close();
    };
  }, [activeDateFilter]);

  const fetchDashboardData = async (filterPeriod = activeDateFilter) => {
    setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/dashboard?filter=${filterPeriod}&t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const json = await res.json();
        setData(json);
        if (json.isOpen !== undefined) {
          setIsStoreOpen(Boolean(json.isOpen));
          localStorage.setItem("alfashop_store_open", json.isOpen ? "1" : "0");
        }
      }
    } catch (error) {
      console.error("Gagal load dashboard data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSyncRealtime = async () => {
    setIsSyncing(true);
    await fetchDashboardData(activeDateFilter);
    setActionToast("Data Dashboard Berhasil Disinkronkan!");
    setTimeout(() => setActionToast(null), 3000);
    setTimeout(() => setIsSyncing(false), 500);
  };

  const handleToggleToko = async () => {
    if (isTogglingStore) return;
    const nextStatus = !isStoreOpen;
    setIsStoreOpen(nextStatus);
    setIsTogglingStore(true);
    localStorage.setItem("alfashop_store_open", nextStatus ? "1" : "0");
    if (data) {
      setData({ ...data, isOpen: nextStatus });
    }

    try {
      const res = await fetch("/api/status-toko", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ is_open: nextStatus }),
      });

      if (res.ok) {
        if (typeof window !== "undefined") {
          window.dispatchEvent(
            new CustomEvent("store_status_updated", { detail: nextStatus })
          );
          try {
            const bc = new BroadcastChannel("alfashop_sync_channel");
            bc.postMessage({ type: "STORE_STATUS", isOpen: nextStatus });
            bc.close();
          } catch (e) {}
        }
        setActionToast(
          nextStatus
            ? "Toko AlfaShop Berhasil DIBUKA! Pelanggan dapat memesan kembali."
            : "Toko AlfaShop Berhasil DITUTUP Sementara! Pemesanan baru dinonaktifkan."
        );
        setTimeout(() => setActionToast(null), 4000);
      } else {
        throw new Error("Gagal mengubah status di server");
      }
    } catch (error) {
      console.error("Gagal update status toko:", error);
      setIsStoreOpen(!nextStatus);
      if (data) setData({ ...data, isOpen: !nextStatus });
      localStorage.setItem("alfashop_store_open", !nextStatus ? "1" : "0");
      setActionToast("Gagal mengubah status toko. Silakan coba lagi.");
      setTimeout(() => setActionToast(null), 4000);
    } finally {
      setIsTogglingStore(false);
    }
  };

  const formatRupiah = (val: number) => `Rp ${Number(val || 0).toLocaleString("id-ID")}`;

  const hitungPersentase = () => {
    if (!data || !data.omzetKemarin || data.omzetKemarin === 0) {
      return data && data.omzet > 0 ? "+100%" : "0%";
    }
    const diff = ((data.omzet - data.omzetKemarin) / data.omzetKemarin) * 100;
    return `${diff >= 0 ? "+" : ""}${diff.toFixed(1)}%`;
  };

  const maxOmzetTren = Math.max(...(data?.trenMingguan?.map((t) => Number(t.total)) || [1000000]), 100000);

  return (
    <div className="flex flex-col w-full space-y-6 relative">
      {/* Toast Notifikasi Aksi Cepat */}
      {actionToast && (
        <div className="fixed top-20 right-6 z-50 bg-[#131b2e] text-white px-5 py-3.5 rounded-2xl shadow-2xl border border-white/10 flex items-center gap-3 animate-in fade-in slide-in-from-top-3">
          <span className="material-symbols-outlined text-[22px] text-green-400 shrink-0">
            check_circle
          </span>
          <span className="text-xs sm:text-sm font-semibold">{actionToast}</span>
          <button
            type="button"
            onClick={() => setActionToast(null)}
            className="text-white/60 hover:text-white p-1 rounded-lg hover:bg-white/10 transition-colors ml-1"
          >
            <span className="material-symbols-outlined text-[18px]">close</span>
          </button>
        </div>
      )}

      {/* 1. Interactive Executive Header Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-2xl p-6 sm:p-8 border border-[#c3c6d7]/40 shadow-xl shadow-blue-600/5">
        <div className="absolute -right-16 -top-16 w-80 h-80 rounded-full bg-gradient-to-br from-[#dbe1ff]/60 via-[#ffdbca]/40 to-transparent blur-3xl pointer-events-none"></div>

        <div className="relative z-10 flex flex-col xl:flex-row xl:items-center justify-between gap-6">
          {/* Greeting & Store Status */}
          <div className="space-y-2">
            <div className="flex items-center gap-3 flex-wrap">
              <h1 className="text-2xl sm:text-3xl font-bold text-[#131b2e] tracking-tight">
                Selamat Datang, {adminName} 👋
              </h1>
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-[12px] font-bold shadow-sm ${
                isStoreOpen
                  ? "bg-green-100 text-green-800 border border-green-300"
                  : "bg-red-100 text-red-800 border border-red-300"
              }`}>
                <span className="relative flex h-2 w-2">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full ${isStoreOpen ? "bg-green-500" : "bg-red-500"} opacity-75`}></span>
                  <span className={`relative inline-flex rounded-full h-2 w-2 ${isStoreOpen ? "bg-green-600" : "bg-red-600"}`}></span>
                </span>
                {isStoreOpen ? "Toko Buka (Operasional Normal)" : "Toko Sedang Tutup Sementara"}
              </span>
            </div>
            <p className="text-[14px] text-[#434655] max-w-2xl leading-relaxed">
              Pusat komando operasional sembako <strong>AlfaShop</strong> — {data?.alamatToko || "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi"}. Terintegrasi langsung dengan kurir toko, POS kasir, dan WhatsApp Webhook.
            </p>
          </div>

          {/* Quick Date Filter & Realtime Actions */}
          <div className="flex items-center gap-3 flex-wrap">
            {/* Kendali Saklar Buka / Tutup Toko (Konsisten Switch ON/OFF) */}
            <button
              type="button"
              onClick={handleToggleToko}
              disabled={isTogglingStore}
              title={isStoreOpen ? "Klik untuk Menutup Toko Sementara" : "Klik untuk Membuka Kembali Toko"}
              className={`flex items-center gap-3 px-3.5 py-2 rounded-xl border shadow-sm transition-all cursor-pointer active:scale-95 disabled:opacity-75 ${
                isStoreOpen
                  ? "bg-green-50/80 border-green-300 text-green-900 hover:bg-green-100"
                  : "bg-red-50/80 border-red-300 text-red-900 hover:bg-red-100"
              }`}
            >
              <div className="flex flex-col text-left">
                <span className="text-[10px] text-[#434655] uppercase tracking-wider font-semibold">
                  Status Operasional
                </span>
                <span className={`text-[12px] font-bold flex items-center gap-1.5 ${
                  isStoreOpen ? "text-green-700" : "text-red-700"
                }`}>
                  <span className={`w-2 h-2 rounded-full ${isStoreOpen ? "bg-green-600 animate-pulse" : "bg-red-600"}`}></span>
                  {isTogglingStore ? "Menyimpan..." : isStoreOpen ? "Toko Buka" : "Toko Tutup"}
                </span>
              </div>
              {/* Saklar Visual ON/OFF */}
              <div className={`relative inline-flex h-6 w-11 shrink-0 items-center rounded-full transition-colors duration-200 ease-in-out ${
                isStoreOpen ? "bg-green-600" : "bg-slate-300"
              }`}>
                <span className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-md transition duration-200 ease-in-out ${
                  isStoreOpen ? "translate-x-5" : "translate-x-0.5"
                }`} />
              </div>
            </button>

            {/* Date Filters (Bisa Diklik & Filter Riil) */}
            <div className="inline-flex p-1 rounded-xl bg-[#f2f3ff] border border-[#c3c6d7]/40 shadow-sm">
              <button
                onClick={() => setActiveDateFilter("today")}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-all active:scale-95 ${
                  activeDateFilter === "today"
                    ? "bg-white text-[#004ac6] shadow-sm"
                    : "text-[#434655] hover:text-[#131b2e]"
                }`}
              >
                Hari Ini
              </button>
              <button
                onClick={() => setActiveDateFilter("week")}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-all active:scale-95 ${
                  activeDateFilter === "week"
                    ? "bg-white text-[#004ac6] shadow-sm"
                    : "text-[#434655] hover:text-[#131b2e]"
                }`}
              >
                Minggu Ini
              </button>
              <button
                onClick={() => setActiveDateFilter("month")}
                className={`px-3 py-1.5 rounded-lg text-[13px] font-bold transition-all active:scale-95 ${
                  activeDateFilter === "month"
                    ? "bg-white text-[#004ac6] shadow-sm"
                    : "text-[#434655] hover:text-[#131b2e]"
                }`}
              >
                Bulan Ini
              </button>
            </div>

            {/* Sinkronisasi Button (Bisa Diklik) */}
            <button
              onClick={handleSyncRealtime}
              disabled={isSyncing}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-[#004ac6] text-white text-[13px] font-semibold shadow-md shadow-blue-600/25 hover:bg-[#2563eb] transition-all active:scale-95 disabled:opacity-70"
            >
              <span className={`material-symbols-outlined text-[18px] ${isSyncing ? "animate-spin" : ""}`}>
                sync
              </span>
              <span>Sinkronisasi</span>
            </button>
          </div>
        </div>

        {/* Audio Alert Polling Banner */}
        <div className="mt-5 pt-4 border-t border-[#c3c6d7]/20">
          <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-3.5 rounded-xl border ${
            isStoreOpen
              ? "bg-[#eaedff]/60 border-[#c3c6d7]/30"
              : "bg-red-50 border-red-200"
          }`}>
            <div className="flex items-center gap-3">
              <div className={`w-8 h-8 rounded-lg flex items-center justify-center ${
                isStoreOpen ? "bg-[#004ac6]/10 text-[#004ac6]" : "bg-red-100 text-red-600"
              }`}>
                <span className="material-symbols-outlined text-[20px]">
                  {isStoreOpen ? "notifications_active" : "storefront"}
                </span>
              </div>
              <div className="flex flex-col sm:flex-row sm:items-center gap-1 sm:gap-3">
                <span className={`text-[13px] font-bold flex items-center gap-1.5 ${
                  isStoreOpen ? "text-[#131b2e]" : "text-red-800"
                }`}>
                  {isStoreOpen ? "Real-Time Order Polling Aktif" : "Operasional Toko Sedang Ditutup"}
                  <span className={`w-1.5 h-1.5 rounded-full ${isStoreOpen ? "bg-[#fd761a]" : "bg-red-600"}`}></span>
                </span>
                <span className={`text-[12px] ${isStoreOpen ? "text-[#434655]" : "text-red-700"}`}>
                  {isStoreOpen
                    ? "Chime alert otomatis memutar audio setiap ada pelanggan checkout sembako"
                    : "Pemesanan & checkout pelanggan di web dinonaktifkan hingga toko dibuka kembali"}
                </span>
              </div>
            </div>
            <Link
              href="/admin/pesanan"
              className={`text-[12px] font-bold hover:underline flex items-center gap-1 shrink-0 self-end sm:self-auto ${
                isStoreOpen ? "text-[#004ac6]" : "text-red-700"
              }`}
            >
              <span>Pantau Pesanan</span>
              <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      </div>

      {/* 2. Four KPI Metric Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4 sm:gap-6">
        {/* KPI 1: Omzet Penjualan */}
        <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 hover:-translate-y-0.5 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#434655] font-bold">
              Total Omzet {data?.labelPeriode || "Hari Ini"}
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#004ac6]/10 text-[#004ac6] flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">trending_up</span>
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-bold text-[#131b2e] tracking-tight">
              {isLoading ? "..." : formatRupiah(data?.omzet || 0)}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-0.5 px-2 py-0.5 rounded-full bg-[#dbe1ff] text-[#004ac6] text-[11px] font-bold">
                <span className="material-symbols-outlined text-[14px]">arrow_upward</span>
                {hitungPersentase()}
              </span>
              <span className="text-[11px] text-[#434655]">{data?.labelPembanding || "vs kemarin"}</span>
            </div>
          </div>
          <div className="mt-4 h-1.5 w-full rounded-full bg-[#eaedff] overflow-hidden">
            <div
              className="h-full bg-[#004ac6] rounded-full transition-all duration-700"
              style={{
                width: `${
                  data
                    ? Math.min(
                        100,
                        Math.max(
                          data.omzet > 0 ? 12 : 0,
                          Math.round(
                            (data.omzet /
                              Math.max(data.omzetKemarin || data.omzet || 1, 1)) *
                              50,
                          ),
                        ),
                      )
                    : 0
                }%`,
              }}
            ></div>
          </div>
        </div>

        {/* KPI 2: Pesanan Butuh Aksi */}
        <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 hover:-translate-y-0.5 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#434655] font-bold">
              Pesanan Butuh Aksi
            </span>
            <div className="w-10 h-10 rounded-xl bg-amber-500/10 text-amber-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">shopping_bag</span>
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-bold text-[#131b2e] tracking-tight">
              {isLoading ? "..." : `${data?.pesananButuhAksi || 0} Pesanan`}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-amber-100 text-amber-800 text-[11px] font-bold">
                {data?.pesananBaru || 0} Menunggu
              </span>
              <span className="text-[11px] text-[#434655]">
                {data?.pesananDiproses || 0} Diproses
              </span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-[#434655]">Alur Toko Kilat</span>
            <Link href="/admin/pesanan" className="font-bold text-[#004ac6] hover:underline">
              Buka Dispatcher →
            </Link>
          </div>
        </div>

        {/* KPI 3: Stok Kritis */}
        <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 hover:-translate-y-0.5 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#434655] font-bold">
              Stok Kritis (≤ 5 pcs)
            </span>
            <div className="w-10 h-10 rounded-xl bg-red-500/10 text-red-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">production_quantity_limits</span>
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-bold text-[#131b2e] tracking-tight">
              {isLoading ? "..." : `${data?.stokKritisCount || 0} Produk`}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-red-100 text-red-800 text-[11px] font-bold">
                Segera Restock
              </span>
              <span className="text-[11px] text-[#434655]">Prioritas sembako</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-[#434655]">Beras, Minyak, Mie</span>
            <Link href="/admin/produk" className="font-bold text-[#004ac6] hover:underline">
              Cek Katalog →
            </Link>
          </div>
        </div>

        {/* KPI 4: Total Pelanggan CRM */}
        <div className="relative overflow-hidden rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 hover:-translate-y-0.5 transition-all">
          <div className="flex items-start justify-between">
            <span className="text-[11px] uppercase tracking-wider text-[#434655] font-bold">
              Total Member CRM
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <span className="material-symbols-outlined text-[22px]">card_membership</span>
            </div>
          </div>
          <div className="mt-3">
            <p className="text-2xl sm:text-3xl font-bold text-[#131b2e] tracking-tight">
              {isLoading ? "..." : `${data?.totalPelanggan || 0} Member`}
            </p>
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center px-2 py-0.5 rounded-full bg-purple-100 text-purple-800 text-[11px] font-bold">
                Loyalitas Poin
              </span>
              <span className="text-[11px] text-[#434655]">1 Poin / Rp 10rb</span>
            </div>
          </div>
          <div className="mt-4 flex items-center justify-between text-[11px]">
            <span className="text-[#434655]">Database Pelanggan</span>
            <Link href="/admin/pelanggan" className="font-bold text-[#004ac6] hover:underline">
              Kelola Member →
            </Link>
          </div>
        </div>
      </div>

      {/* 3. Main Dashboard Grid (2 Kolom: Kiri Analitik & Pesanan, Kanan Radar Stok & Kurir) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Tren Omzet + Pesanan Terbaru (span-2) */}
        <div className="lg:col-span-2 space-y-6">
          {/* Visual Grafik Omzet Mingguan */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-xl p-6 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5">
            <div className="flex items-center justify-between mb-6">
              <div>
                <h2 className="text-[16px] font-bold text-[#131b2e]">Tren Performa Penjualan Mingguan</h2>
                <p className="text-[12px] text-[#434655]">Grafik akumulasi omzet pesanan berstatus Selesai</p>
              </div>
              <Link href="/admin/laporan" className="text-[12px] font-bold text-[#004ac6] hover:underline flex items-center gap-1">
                <span>Laporan Lengkap</span>
                <span className="material-symbols-outlined text-[16px]">arrow_forward</span>
              </Link>
            </div>

            {/* Visual Bar Chart */}
            <div className="h-56 flex items-end gap-3 pt-6 pb-2 px-2 border-b border-[#c3c6d7]/30">
              {data?.trenMingguan && data.trenMingguan.length > 0 ? (
                data.trenMingguan.map((item, idx) => {
                  const heightPercent = Math.max(Math.round((Number(item.total) / maxOmzetTren) * 100), 10);
                  return (
                    <div key={idx} className="flex-1 flex flex-col items-center gap-2 group h-full justify-end">
                      <span className="text-[10px] font-bold text-[#004ac6] opacity-0 group-hover:opacity-100 transition-opacity">
                        {formatRupiah(item.total)}
                      </span>
                      <div
                        style={{ height: `${heightPercent}%` }}
                        className="w-full max-w-[42px] rounded-t-xl bg-gradient-to-t from-[#004ac6] to-[#2563eb] group-hover:brightness-110 transition-all shadow-sm"
                      ></div>
                      <span className="text-[11px] font-semibold text-[#434655]">
                        {item.hari}
                      </span>
                    </div>
                  );
                })
              ) : (
                <div className="w-full h-full flex items-center justify-center text-[#434655] text-[13px]">
                  Memuat data grafik tren penjualan...
                </div>
              )}
            </div>
          </div>

          {/* Tabel 5 Pesanan Masuk Terbaru */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-xl border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 overflow-hidden">
            <div className="p-5 border-b border-[#c3c6d7]/30 flex items-center justify-between">
              <div>
                <h2 className="text-[16px] font-bold text-[#131b2e]">Pesanan Masuk Terbaru</h2>
                <p className="text-[12px] text-[#434655]">5 Transaksi terakhir yang membutuhkan perhatian</p>
              </div>
              <Link href="/admin/pesanan" className="px-3 py-1.5 rounded-xl bg-[#f2f3ff] text-[#004ac6] text-[12px] font-bold hover:bg-[#eaedff] transition-colors">
                Lihat Semua Pesanan
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f2f3ff] text-[11px] uppercase tracking-wider text-[#434655] font-bold border-b border-[#c3c6d7]/30">
                    <th className="py-3 px-4">No. Pesanan</th>
                    <th className="py-3 px-4">Pelanggan</th>
                    <th className="py-3 px-4">Metode</th>
                    <th className="py-3 px-4">Total</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#c3c6d7]/20 text-[13px]">
                  {data?.pesananTerbaru && data.pesananTerbaru.length > 0 ? (
                    data.pesananTerbaru.map((p) => (
                      <tr key={p.id} className="hover:bg-[#f2f3ff]/50 transition-colors">
                        <td className="py-3 px-4 font-bold text-[#004ac6]">
                          #{p.id}
                        </td>
                        <td className="py-3 px-4 font-semibold text-[#131b2e]">
                          {p.nama_penerima || "Pelanggan Toko"}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            p.metode_pengiriman === "antar"
                              ? "bg-blue-100 text-blue-800"
                              : "bg-amber-100 text-amber-800"
                          }`}>
                            <span className="material-symbols-outlined text-[13px]">
                              {p.metode_pengiriman === "antar" ? "moped" : "storefront"}
                            </span>
                            {p.metode_pengiriman === "antar" ? "Kurir Toko" : "Ambil Toko"}
                          </span>
                        </td>
                        <td className="py-3 px-4 font-bold text-[#131b2e]">
                          {formatRupiah(p.total_harga)}
                        </td>
                        <td className="py-3 px-4">
                          <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                            p.status === "Selesai"
                              ? "bg-green-100 text-green-800"
                              : p.status === "Diproses"
                                ? "bg-amber-100 text-amber-800"
                                : p.status === "Dikirim" || p.status === "Sedang Dikirim" || p.status === "Siap Diambil"
                                  ? "bg-purple-100 text-purple-800"
                                  : p.status === "Dibatalkan"
                                    ? "bg-red-100 text-red-700"
                                    : "bg-blue-100 text-blue-800"
                          }`}>
                            {p.status}
                          </span>
                        </td>
                        <td className="py-3 px-4 text-right">
                          <Link
                            href={`/admin/pesanan/${p.id}`}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#f2f3ff] text-[#004ac6] hover:bg-[#004ac6] hover:text-white transition-all text-[11px] font-semibold"
                          >
                            <span>Detail</span>
                            <span className="material-symbols-outlined text-[13px]">arrow_forward</span>
                          </Link>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan={6} className="py-8 text-center text-[#434655]">
                        Belum ada pesanan terbaru hari ini.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Radar Stok Kritis & Info Kurir (span-1) */}
        <div className="space-y-6">
          {/* Radar Stok Kritis Sembako (Dengan Tombol Restock Aktif) */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5">
            <div className="flex items-center justify-between mb-4">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-red-600 text-[20px]">warning</span>
                <h2 className="text-[15px] font-bold text-[#131b2e]">Radar Stok Kritis Sembako</h2>
              </div>
              <Link href="/admin/produk" className="text-[11px] font-bold text-[#004ac6] hover:underline">
                Kelola Stok
              </Link>
            </div>

            <div className="space-y-3">
              {data?.stokKritisList && data.stokKritisList.length > 0 ? (
                data.stokKritisList.map((item) => (
                  <div
                    key={item.id}
                    className="p-3 rounded-xl bg-[#f2f3ff]/80 border border-[#c3c6d7]/30 flex items-center justify-between hover:bg-[#eaedff] transition-colors"
                  >
                    <div>
                      <p className="text-[13px] font-bold text-[#131b2e] leading-tight">
                        {item.nama_produk}
                      </p>
                      <p className="text-[11px] text-[#434655] mt-0.5">
                        {formatRupiah(item.harga)} / {item.satuan || "pcs"}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      <span className={`inline-block px-2.5 py-0.5 rounded-full text-[11px] font-bold ${
                        item.stok === 0
                          ? "bg-red-100 text-red-800"
                          : "bg-amber-100 text-amber-800"
                      }`}>
                        Sisa {item.stok}
                      </span>
                      <Link
                        href={`/admin/produk?search=${encodeURIComponent(item.nama_produk)}`}
                        title="Restock produk ini"
                        className="p-1 rounded-lg bg-white border border-[#c3c6d7]/40 hover:bg-[#004ac6] hover:text-white text-[#004ac6] transition-colors flex items-center justify-center shadow-xs"
                      >
                        <span className="material-symbols-outlined text-[16px]">edit</span>
                      </Link>
                    </div>
                  </div>
                ))
              ) : (
                <div className="py-6 text-center text-[#434655] text-[12px]">
                  Semua stok sembako dalam kondisi aman (&gt; 5 pcs).
                </div>
              )}
            </div>
          </div>

          {/* Aturan Kurir Toko Card */}
          <div className="rounded-2xl bg-gradient-to-br from-[#dbe1ff]/30 via-[#f2f3ff] to-white p-5 border border-[#c3c6d7]/40 shadow-sm space-y-3">
            <div className="flex items-center gap-2">
              <span className="w-8 h-8 rounded-xl bg-[#004ac6] text-white flex items-center justify-center">
                <span className="material-symbols-outlined text-[18px]">moped</span>
              </span>
              <div>
                <h3 className="text-[14px] font-bold text-[#131b2e]">Kurir Kilat AlfaShop</h3>
                <p className="text-[11px] text-[#434655]">Aturan Pengiriman Toko</p>
              </div>
            </div>
            <p className="text-[12px] text-[#434655] leading-relaxed">
              Pilihan <strong>Kurir Toko</strong> otomatis aktif di web pelanggan jika total belanja <strong>≥ {formatRupiah(data?.minBelanjaKurir ?? 150000)}</strong>. Jika di bawah {formatRupiah(data?.minBelanjaKurir ?? 150000)}, diarahkan Ambil di Toko.
            </p>
            <div className="pt-2 flex items-center justify-between text-[12px]">
              <span className="font-bold text-[#004ac6]">
                Batas Min: {formatRupiah(data?.minBelanjaKurir ?? 150000)}
              </span>
              <Link href="/admin/pengaturan" className="font-bold text-[#434655] hover:text-[#004ac6] hover:underline">
                Ubah di Pengaturan
              </Link>
            </div>
          </div>

          {/* Pemasaran & Promo Card */}
          <div className="rounded-2xl bg-white/95 backdrop-blur-xl p-5 border border-[#c3c6d7]/40 shadow-md shadow-blue-600/5 space-y-3">
            <div className="flex items-center justify-between">
              <h3 className="text-[14px] font-bold text-[#131b2e]">Promo &amp; Bundling</h3>
              <span className="px-2 py-0.5 rounded-full bg-[#ffdbca] text-[#783200] text-[10px] font-bold">
                Promo Spesial
              </span>
            </div>
            <p className="text-[12px] text-[#434655]">
              Kelola {data?.promoCount ?? 0} produk promo berdiskon (harga coret), {data?.bundleCount ?? 0} paket bundling sembako hemat, dan background banner promo toko.
            </p>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/admin/diskon"
                className="p-2 rounded-xl bg-[#f2f3ff] text-center text-[12px] font-bold text-[#004ac6] hover:bg-[#004ac6] hover:text-white transition-all border border-[#c3c6d7]/30"
              >
                {data?.promoCount ?? 0} Promo Sembako
              </Link>
              <Link
                href="/admin/bundling"
                className="p-2 rounded-xl bg-[#f2f3ff] text-center text-[12px] font-bold text-[#004ac6] hover:bg-[#004ac6] hover:text-white transition-all border border-[#c3c6d7]/30"
              >
                {data?.bundleCount ?? 0} Paket Bundling
              </Link>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
