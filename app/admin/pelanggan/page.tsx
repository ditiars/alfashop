"use client";
import { useState, useEffect } from "react";
import { Loader2 } from "lucide-react";

export default function ManajemenPelangganPage() {
  const [pelangganList, setPelangganList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [selectedTier, setSelectedTier] = useState<string>("semua");

  // State Modal Penyesuaian Poin
  const [isPoinModalOpen, setIsPoinModalOpen] = useState(false);
  const [targetPelanggan, setTargetPelanggan] = useState<any | null>(null);
  const [poinTipe, setPoinTipe] = useState<"tambah" | "kurang">("tambah");
  const [jumlahPoinInput, setJumlahPoinInput] = useState<string>("50");
  const [catatanPoin, setCatatanPoin] = useState<string>("");
  const [isSavingPoin, setIsSavingPoin] = useState(false);
  const [notif, setNotif] = useState<{ jenis: "sukses" | "error"; teks: string } | null>(null);

  // Debounce search
  useEffect(() => {
    const timer = setTimeout(() => setDebouncedSearch(searchQuery), 350);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  useEffect(() => {
    fetchPelanggan();
  }, [debouncedSearch]);

  const fetchPelanggan = async () => {
    setIsLoading(true);
    try {
      const res = await fetch(
        `/api/admin/pelanggan?search=${encodeURIComponent(debouncedSearch)}`,
      );
      const data = await res.json();
      setPelangganList(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const formatRupiah = (n: number) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

  const formatTanggal = (d: string) =>
    new Date(d).toLocaleDateString("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    });

  const openWA = (wa: string, nama: string) => {
    const clean = (wa || "").replace(/^0/, "62").replace(/\D/g, "");
    const msg = encodeURIComponent(
      `Halo Kak ${nama}, terima kasih telah setia berbelanja sembako di AlfaShop! Ada promo spesial untuk Kakak hari ini ✨`,
    );
    window.open(`https://wa.me/${clean}?text=${msg}`, "_blank");
  };

  const getTierInfo = (totalPoin: number) => {
    if (totalPoin >= 1000)
      return {
        key: "platinum",
        label: "Platinum VIP",
        color: "bg-purple-500/15 text-purple-700 border-purple-500/30",
        badge: "bg-purple-100 text-purple-800",
        icon: "💎",
      };
    if (totalPoin >= 500)
      return {
        key: "gold",
        label: "Gold",
        color: "bg-amber-500/15 text-amber-700 border-amber-500/30",
        badge: "bg-amber-100 text-amber-800",
        icon: "🥇",
      };
    if (totalPoin >= 100)
      return {
        key: "silver",
        label: "Silver",
        color: "bg-slate-500/15 text-slate-700 border-slate-500/30",
        badge: "bg-slate-100 text-slate-800",
        icon: "🥈",
      };
    return {
      key: "bronze",
      label: "Bronze",
      color: "bg-orange-500/15 text-orange-700 border-orange-500/30",
      badge: "bg-orange-100 text-orange-800",
      icon: "🥉",
    };
  };

  // Filter pelanggan berdasarkan tier
  const filteredPelanggan = pelangganList.filter((p) => {
    if (selectedTier === "semua") return true;
    const tier = getTierInfo(p.total_poin_diperoleh || 0);
    return tier.key === selectedTier;
  });

  // Top 3 spender
  const topSpenderIds = pelangganList.slice(0, 3).map((p) => p.id);

  const totalPelanggan = pelangganList.length;
  const totalOmzet = pelangganList.reduce(
    (s, p) => s + Number(p.total_belanja || 0),
    0,
  );
  const totalPoinBeredar = pelangganList.reduce(
    (s, p) => s + Number(p.poin || 0),
    0,
  );
  const avgBelanja = totalPelanggan > 0 ? totalOmzet / totalPelanggan : 0;

  // Ekspor CSV
  const handleExportCSV = () => {
    if (filteredPelanggan.length === 0) {
      alert("Tidak ada data pelanggan untuk diekspor.");
      return;
    }

    const headers = [
      "ID",
      "Nama Pelanggan",
      "Email",
      "WhatsApp",
      "Saldo Poin",
      "Total Poin Diperoleh",
      "Tier Loyalitas",
      "Total Pesanan Selesai",
      "Total Belanja (Rp)",
      "Tanggal Bergabung",
    ];

    const rows = filteredPelanggan.map((p) => {
      const tier = getTierInfo(p.total_poin_diperoleh || 0);
      return [
        p.id,
        `"${(p.name || "").replace(/"/g, '""')}"`,
        `"${(p.email || "").replace(/"/g, '""')}"`,
        `"${p.whatsapp || ""}"`,
        p.poin || 0,
        p.total_poin_diperoleh || 0,
        `"${tier.label}"`,
        p.total_pesanan || 0,
        p.total_belanja || 0,
        `"${p.created_at ? new Date(p.created_at).toISOString().split("T")[0] : ""}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((e) => e.join(","))].join("\n");

    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `alfashop_pelanggan_crm_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Buka Modal Penyesuaian Poin
  const handleOpenPoinModal = (pelanggan: any) => {
    setTargetPelanggan(pelanggan);
    setPoinTipe("tambah");
    setJumlahPoinInput("50");
    setCatatanPoin("Bonus Loyalitas Belanja AlfaShop");
    setNotif(null);
    setIsPoinModalOpen(true);
  };

  // Submit Penyesuaian Poin
  const handleSimpanPoin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!targetPelanggan) return;

    const val = parseInt(jumlahPoinInput, 10);
    if (isNaN(val) || val <= 0) {
      setNotif({ jenis: "error", teks: "Jumlah poin harus lebih besar dari 0" });
      return;
    }

    const nPoin = poinTipe === "tambah" ? val : -val;

    setIsSavingPoin(true);
    setNotif(null);
    try {
      const res = await fetch("/api/admin/pelanggan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: targetPelanggan.id,
          jumlahPoin: nPoin,
          catatan:
            catatanPoin ||
            (poinTipe === "tambah"
              ? "Bonus Poin Admin AlfaShop"
              : "Penyesuaian Poin Admin AlfaShop"),
        }),
      });

      const resData = await res.json();
      if (!res.ok) throw new Error(resData.error || "Gagal memperbarui poin");

      const updatedPoin = resData.poinBaru ?? resData.newPoin ?? Math.max(0, targetPelanggan.poin + nPoin);
      const updatedTotalDiperoleh =
        resData.newTotalDiperoleh ??
        (nPoin > 0
          ? (targetPelanggan.total_poin_diperoleh || 0) + nPoin
          : targetPelanggan.total_poin_diperoleh || 0);

      setNotif({
        jenis: "sukses",
        teks: `Poin ${targetPelanggan.name} berhasil diubah menjadi ${updatedPoin} poin!`,
      });

      // Update state pelangganList secara instan
      setPelangganList((prev) =>
        prev.map((p) =>
          p.id === targetPelanggan.id
            ? {
                ...p,
                poin: updatedPoin,
                total_poin_diperoleh: updatedTotalDiperoleh,
              }
            : p,
        ),
      );

      setTimeout(() => {
        setIsPoinModalOpen(false);
      }, 1500);
    } catch (err: any) {
      setNotif({ jenis: "error", teks: err.message });
    } finally {
      setIsSavingPoin(false);
    }
  };

  return (
    <div className="w-full text-admin-on-surface font-body-md">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-8">
        <div>
          <h2 className="text-3xl font-bold text-admin-on-surface tracking-tight">
            Data Pelanggan &amp; CRM Loyalitas
          </h2>
          <p className="text-admin-on-surface-variant mt-1 text-sm">
            Pantau profil pelanggan, saldo poin reward loyalitas, rekam jejak omzet belanja, dan sesuaikan bonus poin toko.
          </p>
        </div>
        <div className="flex items-center gap-3">
          <button
            onClick={handleExportCSV}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white border border-admin-outline-variant/50 text-admin-on-surface hover:bg-admin-surface-container-high transition-all text-sm font-semibold shadow-sm"
          >
            <span className="material-symbols-outlined text-[18px] text-[#004ac6]">
              download
            </span>
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Stats Cards Bento */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
        {[
          {
            label: "Total Pelanggan Terdaftar",
            value: totalPelanggan,
            sub: "Member Aktif AlfaShop",
            icon: "group",
            color: "text-blue-600",
            bg: "bg-blue-50 border-blue-200",
          },
          {
            label: "Total Belanja (Omzet)",
            value: formatRupiah(totalOmzet),
            sub: "Akumulasi Transaksi Sukses",
            icon: "payments",
            color: "text-emerald-600",
            bg: "bg-emerald-50 border-emerald-200",
          },
          {
            label: "Total Saldo Poin Member",
            value: `${totalPoinBeredar.toLocaleString("id-ID")} Poin`,
            sub: "Bisa Ditukar Voucher",
            icon: "toll",
            color: "text-amber-600",
            bg: "bg-amber-50 border-amber-200",
          },
          {
            label: "Rata-rata Belanja/Member",
            value: formatRupiah(avgBelanja),
            sub: "Basket Size Pelanggan",
            icon: "trending_up",
            color: "text-indigo-600",
            bg: "bg-indigo-50 border-indigo-200",
          },
        ].map((stat) => (
          <div
            key={stat.label}
            className={`rounded-2xl p-5 border ${stat.bg} bg-white flex items-center gap-4 shadow-sm`}
          >
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center ${stat.color} bg-white shadow-sm border border-black/5`}
            >
              <span className="material-symbols-outlined text-[26px] icon-fill">
                {stat.icon}
              </span>
            </div>
            <div>
              <p className="text-xs text-admin-on-surface-variant uppercase tracking-wider font-semibold">
                {stat.label}
              </p>
              <p className="text-xl font-bold text-admin-on-surface mt-0.5">
                {isLoading ? "..." : stat.value}
              </p>
              <p className="text-[11px] text-admin-on-surface-variant mt-0.5 font-medium">
                {stat.sub}
              </p>
            </div>
          </div>
        ))}
      </div>

      {/* Filter Tabs & Search Bar */}
      <div className="bg-white border border-admin-outline-variant/40 rounded-2xl p-4 mb-6 flex flex-col md:flex-row items-center justify-between gap-4 shadow-sm">
        {/* Tier Tabs */}
        <div className="flex items-center gap-1.5 p-1 bg-admin-surface-container-low rounded-xl w-full md:w-auto overflow-x-auto">
          {[
            { key: "semua", label: "Semua", count: pelangganList.length },
            {
              key: "platinum",
              label: "💎 Platinum VIP",
              count: pelangganList.filter(
                (p) => (p.total_poin_diperoleh || 0) >= 1000,
              ).length,
            },
            {
              key: "gold",
              label: "🥇 Gold",
              count: pelangganList.filter((p) => {
                const pt = p.total_poin_diperoleh || 0;
                return pt >= 500 && pt < 1000;
              }).length,
            },
            {
              key: "silver",
              label: "🥈 Silver",
              count: pelangganList.filter((p) => {
                const pt = p.total_poin_diperoleh || 0;
                return pt >= 100 && pt < 500;
              }).length,
            },
            {
              key: "bronze",
              label: "🥉 Bronze",
              count: pelangganList.filter(
                (p) => (p.total_poin_diperoleh || 0) < 100,
              ).length,
            },
          ].map((tab) => (
            <button
              key={tab.key}
              onClick={() => setSelectedTier(tab.key)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all whitespace-nowrap flex items-center gap-1.5 ${
                selectedTier === tab.key
                  ? "bg-[#004ac6] text-white shadow-sm"
                  : "text-admin-on-surface-variant hover:text-admin-on-surface hover:bg-white"
              }`}
            >
              <span>{tab.label}</span>
              <span
                className={`px-1.5 py-0.2 rounded-full text-[10px] ${
                  selectedTier === tab.key
                    ? "bg-white/20 text-white"
                    : "bg-admin-surface-container text-admin-on-surface-variant"
                }`}
              >
                {tab.count}
              </span>
            </button>
          ))}
        </div>

        {/* Search Bar */}
        <div className="relative w-full md:w-80 group">
          <span className="material-symbols-outlined absolute left-3 top-1/2 -translate-y-1/2 text-admin-on-surface-variant text-[20px] group-focus-within:text-[#004ac6] transition-colors">
            search
          </span>
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nama, email, atau no. WA..."
            className="w-full bg-admin-surface-container-low border border-admin-outline-variant/50 text-admin-on-surface rounded-xl pl-10 pr-4 py-2 text-sm focus:border-[#004ac6] focus:ring-1 focus:ring-[#004ac6] focus:outline-none transition-all placeholder:text-admin-on-surface-variant/50"
          />
        </div>
      </div>

      {/* Table CRM Pelanggan */}
      <div className="bg-white rounded-2xl border border-admin-outline-variant/40 overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[850px]">
            <thead>
              <tr className="bg-slate-50 text-admin-on-surface-variant text-xs uppercase tracking-wider font-bold border-b border-admin-outline-variant/30">
                <th className="p-4">#</th>
                <th className="p-4">Pelanggan</th>
                <th className="p-4">Kontak</th>
                <th className="p-4 text-center">Poin &amp; Tier</th>
                <th className="p-4 text-center">Pesanan Selesai</th>
                <th className="p-4 text-right">Total Belanja</th>
                <th className="p-4">Bergabung</th>
                <th className="p-4 text-center">Aksi CRM</th>
              </tr>
            </thead>
            <tbody className="text-sm divide-y divide-admin-outline-variant/20">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-12 text-center text-admin-on-surface-variant animate-pulse"
                  >
                    <div className="flex flex-col items-center justify-center gap-2">
                      <Loader2 className="animate-spin text-[#004ac6]" size={32} />
                      <p className="font-semibold text-sm">Memuat data pelanggan &amp; loyalitas...</p>
                    </div>
                  </td>
                </tr>
              ) : filteredPelanggan.length === 0 ? (
                <tr>
                  <td
                    colSpan={8}
                    className="p-12 text-center text-admin-on-surface-variant"
                  >
                    <span className="material-symbols-outlined text-4xl mb-2 text-admin-outline-variant block">
                      group_off
                    </span>
                    <p className="font-semibold text-base text-admin-on-surface">Tidak ada pelanggan ditemukan</p>
                    <p className="text-xs text-admin-on-surface-variant mt-1">Coba sesuaikan kata kunci pencarian atau tab filter tier.</p>
                  </td>
                </tr>
              ) : (
                filteredPelanggan.map((pelanggan, idx) => {
                  const isTop = topSpenderIds.includes(pelanggan.id);
                  const inisial = (pelanggan.name || "P")
                    .substring(0, 2)
                    .toUpperCase();
                  const tier = getTierInfo(pelanggan.total_poin_diperoleh || 0);

                  return (
                    <tr
                      key={pelanggan.id}
                      className="hover:bg-slate-50/80 transition-colors group"
                    >
                      <td className="p-4 text-admin-on-surface-variant font-medium">
                        {idx + 1}
                      </td>
                      <td className="p-4">
                        <div className="flex items-center gap-3">
                          <div className="w-10 h-10 rounded-full bg-gradient-to-tr from-[#004ac6] to-[#632ecd] text-white flex items-center justify-center text-sm font-bold flex-shrink-0 shadow-sm">
                            {inisial}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <p className="font-bold text-admin-on-surface">
                                {pelanggan.name}
                              </p>
                              {isTop && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-amber-50 text-amber-700 text-[10px] font-bold border border-amber-300">
                                  <span className="material-symbols-outlined text-[12px] text-amber-500 icon-fill">
                                    star
                                  </span>
                                  Top Spender
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-admin-on-surface-variant">
                              {pelanggan.email}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="p-4">
                        <span className="text-admin-on-surface font-medium text-sm">
                          {pelanggan.whatsapp || "-"}
                        </span>
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex flex-col items-center gap-1">
                          <span className="font-bold text-[#004ac6] flex items-center gap-1 text-sm">
                            <span className="material-symbols-outlined text-[16px] text-amber-500 icon-fill">
                              toll
                            </span>
                            {Number(pelanggan.poin || 0).toLocaleString("id-ID")}{" "}
                            <span className="text-xs font-normal text-slate-500">Poin</span>
                          </span>
                          <span
                            className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold border ${tier.color}`}
                          >
                            <span>{tier.icon}</span> {tier.label}
                          </span>
                        </div>
                      </td>
                      <td className="p-4 text-center">
                        <span className="font-bold text-admin-on-surface bg-slate-100 px-2.5 py-1 rounded-lg text-xs">
                          {pelanggan.total_pesanan || 0} Trx
                        </span>
                      </td>
                      <td className="p-4 text-right">
                        <span
                          className={`font-bold text-sm ${
                            isTop ? "text-amber-600 font-extrabold" : "text-admin-on-surface"
                          }`}
                        >
                          {formatRupiah(pelanggan.total_belanja)}
                        </span>
                      </td>
                      <td className="p-4 text-admin-on-surface-variant text-xs font-medium">
                        {formatTanggal(pelanggan.created_at)}
                      </td>
                      <td className="p-4 text-center">
                        <div className="flex items-center justify-center gap-1.5">
                          {/* Tombol Beri / Sesuaikan Poin */}
                          <button
                            onClick={() => handleOpenPoinModal(pelanggan)}
                            title="Beri bonus atau sesuaikan poin loyalitas"
                            className="flex items-center gap-1 bg-amber-50 hover:bg-amber-100 text-amber-800 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border border-amber-300"
                          >
                            <span className="material-symbols-outlined text-[16px] text-amber-600 icon-fill">
                              toll
                            </span>
                            Atur Poin
                          </button>

                          {/* Tombol Hubungi WhatsApp */}
                          {pelanggan.whatsapp ? (
                            <button
                              onClick={() => openWA(pelanggan.whatsapp, pelanggan.name)}
                              title="Hubungi via WhatsApp resmi AlfaShop"
                              className="flex items-center gap-1 bg-[#25D366]/10 hover:bg-[#25D366]/20 text-[#128C7E] px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all border border-[#25D366]/30"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                chat
                              </span>
                              WA
                            </button>
                          ) : (
                            <span className="text-xs text-admin-on-surface-variant italic">
                              No WA
                            </span>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        {/* Footer */}
        <div className="p-4 border-t border-admin-outline-variant/30 bg-slate-50 flex items-center justify-between text-xs text-admin-on-surface-variant">
          <p>
            Menampilkan{" "}
            <span className="font-bold text-admin-on-surface">
              {filteredPelanggan.length}
            </span>{" "}
            dari {pelangganList.length} pelanggan
          </p>
          <div className="flex items-center gap-3">
            <span className="flex items-center gap-1">
              <span className="material-symbols-outlined text-[14px] text-amber-500 icon-fill">
                star
              </span>
              Top 3 Spender ditandai bintang
            </span>
          </div>
        </div>
      </div>

      {/* Modal Penyesuaian / Pemberian Poin Loyalitas */}
      {isPoinModalOpen && targetPelanggan && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
          <div className="bg-white rounded-2xl border border-slate-200 shadow-2xl w-full max-w-md overflow-hidden animate-in zoom-in-95 duration-200">
            {/* Modal Header */}
            <div className="px-6 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center">
                  <span className="material-symbols-outlined text-[20px] icon-fill">
                    toll
                  </span>
                </div>
                <div>
                  <h3 className="font-bold text-slate-800 text-base leading-tight">
                    Kelola Poin Loyalitas
                  </h3>
                  <p className="text-xs text-slate-500">
                    {targetPelanggan.name} ({targetPelanggan.email})
                  </p>
                </div>
              </div>
              <button
                onClick={() => setIsPoinModalOpen(false)}
                className="text-slate-400 hover:text-slate-700 p-1 rounded-lg hover:bg-slate-200/50"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            {/* Modal Body Form */}
            <form onSubmit={handleSimpanPoin} className="p-6 space-y-4">
              {notif && (
                <div
                  className={`p-3 rounded-xl text-xs font-semibold flex items-center gap-2 ${
                    notif.jenis === "sukses"
                      ? "bg-emerald-50 text-emerald-800 border border-emerald-200"
                      : "bg-red-50 text-red-800 border border-red-200"
                  }`}
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {notif.jenis === "sukses" ? "check_circle" : "error"}
                  </span>
                  <span>{notif.teks}</span>
                </div>
              )}

              {/* Saldo Saat Ini */}
              <div className="p-3 bg-amber-50/70 rounded-xl border border-amber-200 flex items-center justify-between">
                <span className="text-xs text-amber-800 font-medium">Saldo Poin Saat Ini:</span>
                <span className="text-base font-extrabold text-amber-900 flex items-center gap-1">
                  <span className="material-symbols-outlined text-[18px] text-amber-600 icon-fill">
                    toll
                  </span>
                  {Number(targetPelanggan.poin || 0).toLocaleString("id-ID")} Poin
                </span>
              </div>

              {/* Tipe Penyesuaian (Tambah / Kurang) */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2">
                  Tindakan Poin
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setPoinTipe("tambah")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                      poinTipe === "tambah"
                        ? "bg-emerald-600 text-white border-emerald-600 shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">add_circle</span>
                    Tambah / Bonus (+)
                  </button>
                  <button
                    type="button"
                    onClick={() => setPoinTipe("kurang")}
                    className={`py-2 px-3 rounded-xl text-xs font-bold flex items-center justify-center gap-2 border transition-all ${
                      poinTipe === "kurang"
                        ? "bg-red-600 text-white border-red-600 shadow-sm"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <span className="material-symbols-outlined text-[16px]">remove_circle</span>
                    Kurangi (-)
                  </button>
                </div>
              </div>

              {/* Jumlah Poin */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Jumlah Poin
                </label>
                <div className="relative">
                  <input
                    type="number"
                    min="1"
                    step="1"
                    value={jumlahPoinInput}
                    onChange={(e) => setJumlahPoinInput(e.target.value)}
                    required
                    placeholder="Contoh: 50"
                    className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-sm font-bold text-slate-800 focus:bg-white focus:border-[#004ac6] focus:ring-1 focus:ring-[#004ac6] outline-none"
                  />
                  <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs font-bold text-slate-400">
                    POIN
                  </span>
                </div>
              </div>

              {/* Catatan / Alasan Penyesuaian */}
              <div>
                <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
                  Keterangan / Alasan
                </label>
                <input
                  type="text"
                  value={catatanPoin}
                  onChange={(e) => setCatatanPoin(e.target.value)}
                  placeholder="Misal: Bonus loyalitas, kompensasi kendala pesanan, dll"
                  className="w-full bg-slate-50 border border-slate-300 rounded-xl px-4 py-2.5 text-xs text-slate-800 focus:bg-white focus:border-[#004ac6] focus:ring-1 focus:ring-[#004ac6] outline-none"
                />
              </div>

              {/* Modal Actions */}
              <div className="pt-2 flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setIsPoinModalOpen(false)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100 transition-colors"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={isSavingPoin}
                  className="px-5 py-2.5 rounded-xl text-xs font-bold bg-[#004ac6] text-white hover:bg-[#2563eb] shadow-md shadow-blue-600/20 transition-all flex items-center gap-1.5 disabled:opacity-50"
                >
                  {isSavingPoin && <Loader2 className="animate-spin" size={14} />}
                  <span>Simpan Perubahan Poin</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
