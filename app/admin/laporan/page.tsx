"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import {
  Download,
  TrendingUp,
  TrendingDown,
  ShoppingBag,
  Banknote,
  ReceiptText,
  Users,
  MoreVertical,
  Calendar,
} from "lucide-react";

export default function LaporanAdminPage() {
  const [semuaPesanan, setSemuaPesanan] = useState<any[]>([]);
  const [topProducts, setTopProducts] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [grafikPeriode, setGrafikPeriode] = useState<
    "Harian" | "Mingguan" | "Bulanan"
  >("Harian");
  const [isMounted, setIsMounted] = useState(false);

  const [startDate, setStartDate] = useState<string>("");
  const [endDate, setEndDate] = useState<string>("");
  const [appliedStartDate, setAppliedStartDate] = useState<string>("");
  const [appliedEndDate, setAppliedEndDate] = useState<string>("");
  const [activeQuickFilter, setActiveQuickFilter] =
    useState<string>("7 Hari Terakhir");

  useEffect(() => {
    setIsMounted(true);
    handleQuickFilter("7 Hari Terakhir");
  }, []);

  useEffect(() => {
    fetchData(appliedStartDate, appliedEndDate);
  }, [appliedStartDate, appliedEndDate]);

  const fetchData = async (start = "", end = "") => {
    setIsLoading(true);
    try {
      const qs =
        start && end
          ? `?startDate=${encodeURIComponent(start)}&endDate=${encodeURIComponent(end)}`
          : "";
      const res = await fetch(`/api/admin/laporan${qs}`);
      if (!res.ok) throw new Error("Gagal mengambil data laporan");
      const data = await res.json();
      if (Array.isArray(data)) {
        setSemuaPesanan(data);
      } else {
        setSemuaPesanan(data.pesanan || []);
        setTopProducts(data.topProducts || []);
      }
    } catch (error) {
      console.error("Error memuat laporan:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleQuickFilter = (filter: string) => {
    const today = new Date();
    let start = new Date();
    let end = new Date();

    if (filter === "Hari Ini") {
      // today
    } else if (filter === "Kemarin") {
      start.setDate(today.getDate() - 1);
      end.setDate(today.getDate() - 1);
    } else if (filter === "7 Hari Terakhir") {
      start.setDate(today.getDate() - 7);
    } else if (filter === "30 Hari Terakhir") {
      start.setDate(today.getDate() - 30);
    } else if (filter === "Bulan Ini") {
      start = new Date(today.getFullYear(), today.getMonth(), 1);
    }

    const formatYMD = (d: Date) => {
      const offset = d.getTimezoneOffset();
      const local = new Date(d.getTime() - offset * 60 * 1000);
      return local.toISOString().split("T")[0];
    };
    const s = formatYMD(start);
    const e = formatYMD(end);

    setStartDate(s);
    setEndDate(e);
    setAppliedStartDate(s);
    setAppliedEndDate(e);
    setActiveQuickFilter(filter);
  };

  const handleApplyCustomDate = () => {
    if (!startDate || !endDate) return alert("Silakan pilih rentang tanggal.");
    if (new Date(endDate) < new Date(startDate)) {
      return alert(
        "Tanggal Selesai tidak boleh lebih awal dari Tanggal Mulai.",
      );
    }
    setAppliedStartDate(startDate);
    setAppliedEndDate(endDate);
    setActiveQuickFilter("");
  };

  const handleReset = () => {
    setStartDate("");
    setEndDate("");
    setAppliedStartDate("");
    setAppliedEndDate("");
    setActiveQuickFilter("Semua");
  };

  const now = new Date();

  // Filter Data Berdasarkan Waktu
  const dataTampil = semuaPesanan.filter((p) => {
    if (!appliedStartDate && !appliedEndDate) return true;

    const orderDate = new Date(p.created_at);

    if (appliedStartDate) {
      const start = new Date(appliedStartDate);
      start.setHours(0, 0, 0, 0);
      if (orderDate < start) return false;
    }

    if (appliedEndDate) {
      const end = new Date(appliedEndDate);
      end.setHours(23, 59, 59, 999);
      if (orderDate > end) return false;
    }

    return true;
  });

  // KPI Calculations (dinamis sesuai rentang tanggal & perbandingan riil periode sebelumnya)
  const omzetPeriode = dataTampil.reduce((acc, curr) => acc + Number(curr.total_harga || 0), 0);
  const totalOrders = dataTampil.length;
  const avgOrderValue =
    totalOrders > 0 ? omzetPeriode / totalOrders : 0;
  const activeCustomers = new Set(dataTampil.map((p) => p.nama_pelanggan)).size;

  // Hitung data periode sebelumnya untuk perbandingan tren yang riil
  let prevOrders: any[] = [];
  if (appliedStartDate && appliedEndDate) {
    const startMs = new Date(appliedStartDate).setHours(0, 0, 0, 0);
    const endMs = new Date(appliedEndDate).setHours(23, 59, 59, 999);
    const spanMs = Math.max(24 * 60 * 60 * 1000, endMs - startMs + 1);
    const prevStartMs = startMs - spanMs;
    const prevEndMs = startMs - 1;
    prevOrders = semuaPesanan.filter((o) => {
      const t = new Date(o.created_at).getTime();
      return t >= prevStartMs && t <= prevEndMs;
    });
  } else {
    const todayStart = new Date(now).setHours(0, 0, 0, 0);
    const yesterdayStart = todayStart - 24 * 60 * 60 * 1000;
    prevOrders = semuaPesanan.filter((o) => {
      const t = new Date(o.created_at).getTime();
      return t >= yesterdayStart && t < todayStart;
    });
  }

  const prevOmzet = prevOrders.reduce((acc, curr) => acc + Number(curr.total_harga || 0), 0);
  const prevTotalOrders = prevOrders.length;
  const prevAvgOrderValue = prevTotalOrders > 0 ? prevOmzet / prevTotalOrders : 0;
  const prevActiveCustomers = new Set(prevOrders.map((p) => p.nama_pelanggan)).size;

  const calcGrowth = (curr: number, prev: number) => {
    if (prev <= 0) {
      return { pct: curr > 0 ? 100 : 0, isUp: curr >= 0, hasBase: false };
    }
    const raw = ((curr - prev) / prev) * 100;
    return {
      pct: Math.abs(Math.round(raw * 10) / 10),
      isUp: raw >= 0,
      hasBase: true,
    };
  };

  const growthOmzet = calcGrowth(omzetPeriode, prevOmzet);
  const growthOrders = calcGrowth(totalOrders, prevTotalOrders);
  const growthAvg = calcGrowth(avgOrderValue, prevAvgOrderValue);
  const growthCustomers = calcGrowth(activeCustomers, prevActiveCustomers);

  const generateChartData = () => {
    const dataTerurut = [...dataTampil].reverse();
    const groupedData: Record<string, number> = {};
    dataTerurut.forEach((order) => {
      const d = new Date(order.created_at);
      let key = "";
      if (grafikPeriode === "Harian")
        key = d.toLocaleDateString("id-ID", { day: "numeric", month: "short" });
      else if (grafikPeriode === "Mingguan") {
        const weekNum = Math.ceil(d.getDate() / 7);
        key = `Mgg ${weekNum} ${d.toLocaleDateString("id-ID", { month: "short" })}`;
      } else if (grafikPeriode === "Bulanan")
        key = d.toLocaleDateString("id-ID", {
          month: "short",
          year: "numeric",
        });

      if (!groupedData[key]) groupedData[key] = 0;
      groupedData[key] += order.total_harga;
    });

    return Object.keys(groupedData).map((key) => ({
      tanggal: key,
      total: groupedData[key],
    }));
  };

  const handleExportCSV = () => {
    if (dataTampil.length === 0) return alert("Tidak ada data.");
    const headers = ["ID", "Tanggal", "Pelanggan", "Total (Rp)"];
    const csvRows = [
      headers.join(","),
      ...dataTampil.map((o) =>
        [
          o.id,
          new Date(o.created_at).toLocaleString(),
          `"${o.nama_pelanggan}"`,
          o.total_harga,
        ].join(","),
      ),
    ];
    const blob = new Blob([csvRows.join("\n")], { type: "text/csv" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `Laporan_AlfaShop_${activeQuickFilter ? activeQuickFilter.replace(/ /g, "_") : `${appliedStartDate}_sd_${appliedEndDate}`}.csv`;
    link.click();
  };

  return (
    <div className="w-full max-w-7xl mx-auto flex flex-col gap-6 font-body-md text-admin-on-surface">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end mb-4 gap-4">
        <div>
          <h2 className="text-3xl font-bold text-admin-on-surface tracking-tight">
            Laporan & Analitik
          </h2>
          <p className="text-sm font-medium text-admin-on-surface-variant mt-1">
            Ringkasan komprehensif kinerja toko.
          </p>
        </div>
        <button
          onClick={handleExportCSV}
          className="bg-admin-surface-container-highest border border-admin-outline-variant/30 text-admin-on-surface py-2.5 px-5 rounded-lg text-sm font-bold hover:bg-admin-surface-bright transition-colors flex items-center gap-2 shadow-sm shrink-0"
        >
          <Download size={16} /> Ekspor
        </button>
      </div>

      {/* Date Range Filter Panel (Premium Redesign) */}
      <div className="bg-white/95 backdrop-blur-2xl border border-[#c3c6d7]/40 p-5 rounded-2xl flex flex-col xl:flex-row justify-between items-start xl:items-center gap-5 shadow-sm relative overflow-hidden group">
        <div className="absolute top-0 right-0 w-64 h-64 bg-admin-primary/5 rounded-full -mr-32 -mt-32 blur-3xl pointer-events-none"></div>

        {/* Quick Filters */}
        <div className="flex flex-col gap-2 z-10 w-full xl:w-auto">
          <span className="text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
            Filter Cepat
          </span>
          <div className="flex flex-wrap items-center gap-2">
            {[
              "Hari Ini",
              "Kemarin",
              "7 Hari Terakhir",
              "30 Hari Terakhir",
              "Bulan Ini",
            ].map((filter) => (
              <button
                key={filter}
                onClick={() => handleQuickFilter(filter)}
                className={`px-4 py-2 rounded-xl text-xs font-bold transition-all duration-300 border ${
                  activeQuickFilter === filter
                    ? "bg-[#004ac6] border-transparent text-white shadow-md transform scale-[1.02]"
                    : "bg-white border-[#c3c6d7]/40 text-admin-on-surface hover:border-admin-primary/50 hover:bg-[#eaedff]"
                }`}
              >
                {filter}
              </button>
            ))}
          </div>
        </div>

        {/* Custom Range */}
        <div className="flex flex-col gap-2 z-10 w-full xl:w-auto">
          <span className="text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
            Atau Pilih Rentang Kustom
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <div className="flex items-center bg-[#f2f3ff] rounded-xl border border-[#c3c6d7]/40 p-1 focus-within:border-admin-primary/50 focus-within:ring-1 focus-within:ring-admin-primary/50 transition-all">
              <div className="px-3 text-admin-on-surface-variant flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <input
                type="date"
                value={startDate}
                onChange={(e) => setStartDate(e.target.value)}
                className="bg-transparent py-1.5 pr-3 text-sm font-semibold text-admin-on-surface focus:outline-none w-[130px] sm:w-auto"
              />
            </div>

            <span className="text-admin-on-surface-variant font-medium">-</span>

            <div className="flex items-center bg-[#f2f3ff] rounded-xl border border-[#c3c6d7]/40 p-1 focus-within:border-admin-primary/50 focus-within:ring-1 focus-within:ring-admin-primary/50 transition-all">
              <div className="px-3 text-admin-on-surface-variant flex items-center justify-center">
                <Calendar size={16} />
              </div>
              <input
                type="date"
                value={endDate}
                onChange={(e) => setEndDate(e.target.value)}
                className="bg-transparent py-1.5 pr-3 text-sm font-semibold text-admin-on-surface focus:outline-none w-[130px] sm:w-auto"
              />
            </div>

            <div className="flex items-center gap-2 ml-1">
              <button
                onClick={handleApplyCustomDate}
                className="bg-[#004ac6] text-white px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-[#2563eb] shadow-md shadow-blue-600/20 transition-all active:scale-95"
              >
                Terapkan
              </button>
              <button
                onClick={handleReset}
                className="bg-white text-admin-on-surface border border-[#c3c6d7]/40 px-5 py-2.5 rounded-xl text-sm font-bold hover:bg-admin-error-container/10 hover:text-admin-error hover:border-admin-error/30 transition-all active:scale-95"
              >
                Reset
              </button>
            </div>
          </div>
        </div>
      </div>

      {dataTampil.length === 0 && !isLoading && (
        <div className="bg-white/95 border border-[#c3c6d7]/40 rounded-2xl p-12 flex flex-col items-center justify-center text-center mt-4 mb-4 shadow-sm">
          <Calendar size={48} className="text-[#004ac6]/40 mb-4" />
          <h3 className="text-xl font-bold text-admin-on-surface mb-2">
            Tidak ada data penjualan pada rentang tanggal yang dipilih
          </h3>
          <p className="text-sm font-medium text-admin-on-surface-variant max-w-md">
            Coba pilih rentang tanggal yang berbeda atau gunakan filter waktu
            yang lain untuk melihat riwayat pesanan.
          </p>
        </div>
      )}

      {/* KPI Cards Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
        {/* KPI 1 */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm relative overflow-hidden group hover:border-admin-primary/50 transition-colors">
          <div className="absolute top-0 right-0 w-32 h-32 bg-[#004ac6]/5 rounded-full -mr-16 -mt-16 blur-xl pointer-events-none"></div>
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-semibold text-admin-on-surface-variant">
              Pendapatan {activeQuickFilter && activeQuickFilter !== "Semua" ? activeQuickFilter : "Periode Ini"}
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#004ac6]/10 text-[#004ac6] flex items-center justify-center">
              <Banknote size={22} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-admin-on-surface">
              Rp {omzetPeriode.toLocaleString("id-ID")}
            </span>
            <div className="flex items-center gap-2 mt-2">
              <span className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                growthOmzet.isUp
                  ? "text-[#004ac6] bg-[#dbe1ff] border-[#004ac6]/20"
                  : "text-admin-error bg-admin-error-container/20 border-admin-error/20"
              }`}>
                {growthOmzet.isUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
                {growthOmzet.pct}%
              </span>
              <span className="text-xs font-medium text-admin-on-surface-variant">
                vs periode lalu
              </span>
            </div>
          </div>
        </div>

        {/* KPI 2 */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm relative overflow-hidden hover:border-admin-primary/50 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-semibold text-admin-on-surface-variant">
              Total Pesanan
            </span>
            <div className="w-10 h-10 rounded-xl bg-[#fd761a]/10 text-[#9d4300] flex items-center justify-center">
              <ShoppingBag size={22} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-admin-on-surface">
              {totalOrders}
            </span>
            <div className="flex items-center gap-2 mt-2">
              <span className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                growthOrders.isUp
                  ? "text-[#004ac6] bg-[#dbe1ff] border-[#004ac6]/20"
                  : "text-admin-error bg-admin-error-container/20 border-admin-error/20"
              }`}>
                {growthOrders.isUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
                {growthOrders.pct}%
              </span>
              <span className="text-xs font-medium text-admin-on-surface-variant">
                vs periode lalu
              </span>
            </div>
          </div>
        </div>

        {/* KPI 3 */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm relative overflow-hidden hover:border-admin-primary/50 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-semibold text-admin-on-surface-variant">
              Rata-rata Nilai Pesanan
            </span>
            <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-600 flex items-center justify-center">
              <ReceiptText size={22} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-admin-on-surface">
              Rp {Math.round(avgOrderValue).toLocaleString("id-ID")}
            </span>
            <div className="flex items-center gap-2 mt-2">
              <span className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                growthAvg.isUp
                  ? "text-[#004ac6] bg-[#dbe1ff] border-[#004ac6]/20"
                  : "text-admin-error bg-admin-error-container/20 border-admin-error/20"
              }`}>
                {growthAvg.isUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
                {growthAvg.pct}%
              </span>
              <span className="text-xs font-medium text-admin-on-surface-variant">
                vs periode lalu
              </span>
            </div>
          </div>
        </div>

        {/* KPI 4 */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm relative overflow-hidden hover:border-admin-primary/50 transition-colors">
          <div className="flex justify-between items-start mb-4">
            <span className="text-sm font-semibold text-admin-on-surface-variant">
              Pelanggan Aktif
            </span>
            <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-600 flex items-center justify-center">
              <Users size={22} />
            </div>
          </div>
          <div className="flex flex-col gap-1">
            <span className="text-3xl font-bold text-admin-on-surface">
              {activeCustomers}
            </span>
            <div className="flex items-center gap-2 mt-2">
              <span className={`flex items-center text-xs font-bold px-2 py-0.5 rounded-full border ${
                growthCustomers.isUp
                  ? "text-[#004ac6] bg-[#dbe1ff] border-[#004ac6]/20"
                  : "text-admin-error bg-admin-error-container/20 border-admin-error/20"
              }`}>
                {growthCustomers.isUp ? <TrendingUp size={14} className="mr-1" /> : <TrendingDown size={14} className="mr-1" />}
                {growthCustomers.pct}%
              </span>
              <span className="text-xs font-medium text-admin-on-surface-variant">
                vs periode lalu
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Charts Section (Bento Layout) */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-2">
        {/* Main Trend Line Chart */}
        <div className="lg:col-span-2 bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm flex flex-col min-h-[400px]">
          <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center mb-6 gap-4">
            <div>
              <h3 className="text-xl font-bold text-admin-on-surface">
                Tren Pendapatan
              </h3>
              <span className="text-xs font-medium text-admin-on-surface-variant mt-1 block">
                Volume kotor harian
              </span>
            </div>
            <div className="flex gap-2">
              {["Harian", "Mingguan", "Bulanan"].map((p) => (
                <button
                  key={p}
                  onClick={() => setGrafikPeriode(p as any)}
                  className={`px-3 py-1 rounded-lg text-xs font-bold transition-all active:scale-95 ${
                    grafikPeriode === p
                      ? "bg-[#004ac6] text-white shadow-sm"
                      : "bg-[#f2f3ff] text-admin-on-surface hover:bg-[#eaedff]"
                  }`}
                >
                  {p}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-grow w-full relative">
            {isMounted && !isLoading ? (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart
                  data={generateChartData()}
                  margin={{ top: 10, right: 10, left: 0, bottom: 0 }}
                >
                  <defs>
                    <linearGradient
                      id="chartGradient"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop offset="0%" stopColor="#A7DDC7" stopOpacity={0.3} />
                      <stop offset="100%" stopColor="#A7DDC7" stopOpacity={0} />
                    </linearGradient>
                  </defs>
                  <CartesianGrid
                    strokeDasharray="3 3"
                    vertical={false}
                    stroke="var(--color-admin-outline-variant)"
                    opacity={0.2}
                  />
                  <XAxis
                    dataKey="tanggal"
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 11,
                      fill: "var(--color-admin-on-surface-variant)",
                    }}
                    dy={10}
                  />
                  <YAxis
                    axisLine={false}
                    tickLine={false}
                    tick={{
                      fontSize: 11,
                      fill: "var(--color-admin-on-surface-variant)",
                    }}
                    tickFormatter={(v) => `Rp${v / 1000}k`}
                  />
                  <Tooltip
                    cursor={{
                      stroke: "var(--color-admin-outline-variant)",
                      strokeWidth: 1,
                      strokeDasharray: "4 4",
                    }}
                    contentStyle={{
                      backgroundColor: "#ffffff",
                      borderRadius: "12px",
                      border: "1px solid #c3c6d7",
                      boxShadow:
                        "0 10px 25px -5px rgba(0, 74, 198, 0.1), 0 8px 10px -6px rgba(0, 74, 198, 0.05)",
                    }}
                    itemStyle={{ color: "#004ac6", fontWeight: "bold" }}
                    formatter={(v: any) => [
                      `Rp ${v.toLocaleString("id-ID")}`,
                      "Pendapatan",
                    ]}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke="#004ac6"
                    strokeWidth={2.5}
                    fillOpacity={1}
                    fill="url(#chartGradient)"
                    activeDot={{
                      r: 5,
                      fill: "#004ac6",
                      stroke: "#ffffff",
                      strokeWidth: 2,
                    }}
                  />
                </AreaChart>
              </ResponsiveContainer>
            ) : (
              <div className="w-full h-full flex items-center justify-center text-admin-on-surface-variant text-sm font-medium animate-pulse">
                Memuat data grafik...
              </div>
            )}
          </div>
        </div>

        {/* Top Products / Bar Chart */}
        <div className="bg-white/95 backdrop-blur-2xl rounded-2xl p-6 border border-[#c3c6d7]/40 shadow-sm flex flex-col">
          <div className="flex justify-between items-center mb-6">
            <h3 className="text-xl font-bold text-admin-on-surface">
              Produk Teratas
            </h3>
            <Link
              href="/admin/produk"
              title="Kelola Produk Sembako"
              className="text-admin-on-surface-variant hover:text-admin-primary transition-colors cursor-pointer p-1"
            >
              <MoreVertical size={20} />
            </Link>
          </div>
          <div className="flex flex-col gap-5 flex-grow justify-center">
            {isLoading ? (
              <div className="text-sm font-medium text-admin-on-surface-variant text-center animate-pulse">
                Memuat produk...
              </div>
            ) : topProducts.length === 0 ? (
              <div className="text-sm font-medium text-admin-on-surface-variant text-center">
                Belum ada data produk terjual.
              </div>
            ) : (
              topProducts.map((item, i) => {
                const maxSales = topProducts[0]?.sales || 1;
                const width =
                  Math.max(10, Math.round((item.sales / maxSales) * 100)) + "%";
                const colors = [
                  "bg-admin-primary-container",
                  "bg-admin-secondary",
                  "bg-admin-tertiary",
                  "bg-admin-on-secondary-container",
                  "bg-admin-outline-variant",
                ];
                const color = colors[i % colors.length];

                return (
                  <div key={i}>
                    <div className="flex justify-between text-sm font-semibold mb-1.5">
                      <span className="text-admin-on-surface truncate pr-2">
                        {item.name}
                      </span>
                      <span className="text-admin-primary-container shrink-0">
                        {item.sales}
                      </span>
                    </div>
                    <div className="w-full bg-[#f2f3ff] h-2 rounded-full overflow-hidden">
                      <div
                        className={`${color} h-full rounded-full transition-all duration-1000`}
                        style={{ width }}
                      ></div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* Recent Transactions Table */}
      <div className="bg-white/95 backdrop-blur-2xl rounded-2xl border border-[#c3c6d7]/40 shadow-sm overflow-hidden mt-2">
        <div className="p-6 border-b border-[#c3c6d7]/30 flex justify-between items-center">
          <h3 className="text-xl font-bold text-admin-on-surface">
            Transaksi Terakhir
          </h3>
          <Link
            href="/admin/pesanan"
            className="text-sm font-semibold text-admin-primary hover:underline cursor-pointer"
          >
            Lihat Semua
          </Link>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[700px]">
            <thead>
              <tr className="border-b border-[#c3c6d7]/30 bg-[#f2f3ff]/60">
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  ID Pesanan
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Pelanggan
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Tanggal
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Jumlah
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
              </tr>
            </thead>
            <tbody className="text-sm font-medium">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-admin-on-surface-variant"
                  >
                    Memuat transaksi...
                  </td>
                </tr>
              ) : dataTampil.length === 0 ? (
                <tr>
                  <td
                    colSpan={5}
                    className="py-8 text-center text-admin-on-surface-variant"
                  >
                    Tidak ada transaksi terbaru ditemukan.
                  </td>
                </tr>
              ) : (
                dataTampil.slice(0, 5).map((trx) => {
                  const isCompleted =
                    (trx.status || "Selesai").toLowerCase() === "selesai";
                  const isPending =
                    (trx.status || "").toLowerCase() === "menunggu";
                  const isProcessing =
                    (trx.status || "").toLowerCase() === "diproses";

                  let badgeBg = "bg-green-100 text-green-800 border border-green-200";
                  let badgeText = "Selesai";

                  if (isPending) {
                    badgeBg = "bg-amber-100 text-amber-800 border border-amber-200";
                    badgeText = "Menunggu";
                  } else if (isProcessing) {
                    badgeBg = "bg-blue-100 text-blue-800 border border-blue-200";
                    badgeText = "Diproses";
                  }

                  return (
                    <tr
                      key={trx.id}
                      className="border-b border-[#c3c6d7]/20 hover:bg-[#eaedff]/40 transition-colors last:border-b-0"
                    >
                      <td className="py-4 px-6 text-admin-on-surface font-semibold">
                        #ORD-{trx.id.toString().padStart(4, "0")}
                      </td>
                      <td className="py-4 px-6 text-admin-on-surface-variant">
                        {trx.nama_pelanggan}
                      </td>
                      <td className="py-4 px-6 text-admin-on-surface-variant">
                        {new Date(trx.created_at).toLocaleString("id-ID", {
                          month: "short",
                          day: "numeric",
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </td>
                      <td className="py-4 px-6 text-admin-on-surface font-semibold">
                        Rp {trx.total_harga.toLocaleString("id-ID")}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-bold ${badgeBg}`}
                        >
                          {trx.status ? trx.status : badgeText}
                        </span>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
