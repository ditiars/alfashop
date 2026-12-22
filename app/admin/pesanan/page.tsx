"use client";
import { useState, useEffect, useMemo } from "react";
import {
  Search,
  Bell,
  Clock,
  MessageCircle,
  Truck,
  CheckCheck,
  RefreshCw,
  ReceiptText,
  Printer,
  FileText,
  Download,
  ChevronLeft,
  ChevronRight,
  Eye,
} from "lucide-react";
import Link from "next/link";
import { generateReceiptText } from "@/lib/format";

export default function PesananAdminPage() {
  const [pesananList, setPesananList] = useState<any[]>([]);
  const [filter, setFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(true);
  const [currentPage, setCurrentPage] = useState(1);
  const [perPage, setPerPage] = useState(25);

  // 1. FRONTEND: Ambil Data Pesanan dari API
  const fetchPesanan = async (isSilent = false) => {
    if (!isSilent) setIsLoading(true);
    try {
      const res = await fetch(`/api/admin/pesanan?t=${new Date().getTime()}`, {
        cache: "no-store",
      });
      if (res.status === 401 || res.status === 403) {
        localStorage.removeItem("user");
        window.location.href = "/login";
        return;
      }
      const data = await res.json();
      if (res.ok && Array.isArray(data)) {
        setPesananList(data);
      } else {
        console.error("API Error:", data.error);
        setPesananList([]);
      }
    } catch (error) {
      console.error("Gagal mengambil data pesanan:", error);
      setPesananList([]);
    } finally {
      if (!isSilent) setIsLoading(false);
    }
  };

  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const qParam = params.get("q") || params.get("search");
    if (qParam) {
      setSearchQuery(qParam);
    }
    fetchPesanan();
  }, []);

  // 2. FRONTEND: Fungsi Ubah Status (Super Optimistic UI Anti-Kedip)
  const updateStatus = async (id: any, statusBaru: string) => {
    if (!window.confirm(`Tandai pesanan ini menjadi "${statusBaru}"?`)) return;

    const backupPesanan = [...pesananList];

    setPesananList((prevList) =>
      prevList.map((p) =>
        p.id.toString() === id.toString() ? { ...p, status: statusBaru } : p,
      ),
    );

    try {
      const res = await fetch("/api/admin/pesanan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, status: statusBaru }),
      });

      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || "Gagal mengupdate status pesanan di database.");
        setPesananList(backupPesanan);
      }
    } catch (error) {
      console.error("Error update status:", error);
      alert("Terjadi kesalahan jaringan.");
      setPesananList(backupPesanan);
    }
  };

  const handleExportCSV = () => {
    if (filteredPesanan.length === 0) {
      alert("Tidak ada data pesanan untuk diekspor.");
      return;
    }
    const headers = [
      "ID Pesanan",
      "Tanggal",
      "Nama Pelanggan",
      "WhatsApp",
      "Total Harga",
      "Potongan Voucher",
      "Status",
      "Alamat Pengiriman",
      "Ringkasan Item",
    ];
    const rows = filteredPesanan.map((order) => {
      const itemsSummary = (order.item_pesanan || [])
        .map((i: any) => `${i.name} (${i.quantity}x)`)
        .join("; ");
      return [
        `"#ORD-${order.id.toString().padStart(4, "0")}"`,
        `"${new Date(order.created_at).toLocaleString("id-ID")}"`,
        `"${(order.nama_pelanggan || "").replace(/"/g, '""')}"`,
        `"${order.whatsapp || ""}"`,
        order.total_harga || 0,
        order.potongan_harga || 0,
        `"${order.status || ""}"`,
        `"${(order.alamat || "").replace(/"/g, '""')}"`,
        `"${itemsSummary.replace(/"/g, '""')}"`,
      ];
    });

    const csvContent =
      "data:text/csv;charset=utf-8," +
      [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute(
      "download",
      `pesanan_alfashop_${new Date().toISOString().slice(0, 10)}.csv`,
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // 3. Hitung Counter Status Sekali Saja (O(N) single-pass)
  const counts = useMemo(() => {
    let menunggu = 0,
      diproses = 0,
      dikirim = 0,
      siapDiambil = 0,
      selesai = 0,
      dibatalkan = 0;
    for (const p of pesananList) {
      const s = (p.status || "").trim().toLowerCase();
      if (s === "menunggu" || s === "") menunggu++;
      else if (s === "diproses") diproses++;
      else if (s === "dikirim") dikirim++;
      else if (s === "siap diambil") siapDiambil++;
      else if (s === "selesai") selesai++;
      else if (s === "dibatalkan") dibatalkan++;
    }
    return {
      Semua: pesananList.length,
      Menunggu: menunggu,
      Diproses: diproses,
      Dikirim: dikirim,
      "Siap Diambil": siapDiambil,
      Selesai: selesai,
      Dibatalkan: dibatalkan,
    };
  }, [pesananList]);

  // 4. Filter Data dengan Memoization
  const filteredPesanan = useMemo(() => {
    const fStatus = filter.trim().toLowerCase();
    const q = searchQuery.toLowerCase().trim().replace(/^#ord-0*/i, "");

    return pesananList.filter((p) => {
      let pStatus = (p.status || "").trim().toLowerCase();
      if (pStatus === "") pStatus = "menunggu";

      const matchStatus = filter === "Semua" ? true : pStatus === fStatus;
      if (!matchStatus) return false;

      if (!q) return true;
      return (
        (p.nama_pelanggan || "").toLowerCase().includes(q) ||
        (p.whatsapp || "").toLowerCase().includes(q) ||
        (p.alamat || "").toLowerCase().includes(q) ||
        p.id.toString().toLowerCase().includes(q)
      );
    });
  }, [pesananList, filter, searchQuery]);

  // Reset page ke 1 jika filter atau search berubah
  useEffect(() => {
    setCurrentPage(1);
  }, [filter, searchQuery]);

  // 5. Pagination
  const totalPages = Math.max(1, Math.ceil(filteredPesanan.length / perPage));
  const validCurrentPage = Math.min(currentPage, totalPages);
  const startIndex = (validCurrentPage - 1) * perPage;
  const paginatedPesanan = filteredPesanan.slice(
    startIndex,
    startIndex + perPage,
  );

  const getStatusStyle = (status: string) => {
    let s = (status || "").trim().toLowerCase();
    if (s === "") s = "menunggu";

    if (s === "menunggu")
      return {
        badge:
          "bg-admin-tertiary-container/20 text-admin-tertiary border-admin-tertiary-container/30",
        dot: "bg-admin-tertiary",
        label: "Menunggu",
      };
    if (s === "diproses")
      return {
        badge:
          "bg-admin-secondary-container/20 text-admin-secondary border-admin-secondary-container/50",
        dot: "bg-admin-secondary animate-pulse",
        label: "Diproses",
      };
    if (s === "dikirim" || s === "siap diambil")
      return {
        badge: "bg-blue-500/10 text-blue-500 border-blue-500/20",
        dot: "bg-blue-500",
        label: s === "dikirim" ? "Dikirim" : "Siap Diambil",
      };
    if (s === "dibatalkan")
      return {
        badge: "bg-red-500/10 text-red-600 border-red-500/20",
        dot: "bg-red-500",
        label: "Dibatalkan",
      };
    return {
      badge: "bg-admin-primary/10 text-admin-primary border-admin-primary/20",
      dot: "",
      label: "Selesai",
    };
  };

  return (
    <main className="flex-1 p-6 md:p-12 w-full max-w-[1440px] mx-auto flex flex-col font-body-md text-admin-on-surface">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-end mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-bold text-admin-on-surface tracking-tight mb-2">
            Manajemen Pesanan
          </h1>
          <p className="text-sm font-medium text-admin-on-surface-variant">
            Lacak, kelola, dan proses pesanan pelanggan di semua saluran.
          </p>
        </div>
        <div className="flex gap-3 w-full sm:w-auto">
          <button
            onClick={handleExportCSV}
            className="w-full sm:w-auto px-4 py-2.5 rounded-lg border border-admin-outline-variant/30 text-admin-primary font-bold text-sm flex items-center justify-center gap-2 hover:bg-admin-surface-container-highest transition-colors shadow-sm"
          >
            <Download size={18} />
            Ekspor CSV
          </button>
        </div>
      </div>

      {/* Header Search & Refersh (Additional) */}
      <div className="flex flex-col sm:flex-row justify-between items-center gap-4 mb-6">
        <div className="relative w-full sm:w-96">
          <Search
            className="absolute left-3 top-1/2 -translate-y-1/2 text-admin-on-surface-variant"
            size={18}
          />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full bg-admin-surface-container-high border border-admin-outline-variant/50 rounded-lg py-2.5 pl-10 pr-4 text-sm font-semibold text-admin-on-surface placeholder:text-admin-on-surface-variant focus:outline-none focus:border-admin-primary-container focus:ring-1 focus:ring-admin-primary-container transition-all"
            placeholder="Cari pesanan atau pelanggan..."
          />
        </div>
        <div className="flex items-center gap-3 w-full sm:w-auto justify-end">
          <button
            onClick={() => fetchPesanan(false)}
            className="px-4 py-2.5 rounded-lg bg-admin-surface-container hover:bg-admin-surface-container-high text-admin-on-surface font-bold text-sm flex items-center justify-center transition-colors border border-admin-outline-variant/30"
            title="Segarkan Data"
          >
            <RefreshCw
              size={16}
              className={`mr-2 ${isLoading ? "animate-spin" : ""}`}
            />{" "}
            Refresh
          </button>
        </div>
      </div>

      {/* Filters */}
      <div className="flex flex-wrap items-center gap-2 mb-6">
        {[
          "Semua",
          "Menunggu",
          "Diproses",
          "Dikirim",
          "Siap Diambil",
          "Selesai",
          "Dibatalkan",
        ].map((tab) => {
          const isActive = filter === tab;
          const displayTab = tab === "Semua" ? "Semua Pesanan" : tab;
          return (
            <button
              key={tab}
              onClick={() => setFilter(tab)}
              className={`px-4 py-2 rounded-full font-bold text-sm transition-all border ${
                isActive
                  ? "bg-admin-primary-container text-admin-on-primary-container border-transparent shadow-[0_0_15px_rgba(167,221,199,0.1)]"
                  : "bg-admin-surface-container text-admin-on-surface-variant hover:bg-admin-surface-container-highest border-transparent hover:border-admin-outline-variant/50"
              }`}
            >
              {displayTab}{" "}
              <span className="ml-2 opacity-70 font-semibold">
                {counts[tab as keyof typeof counts]}
              </span>
            </button>
          );
        })}
      </div>

      {/* Data Table Card */}
      <div className="bg-admin-surface-container rounded-xl overflow-hidden border border-admin-surface-container-highest shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse min-w-[900px]">
            <thead className="bg-admin-surface-container-high border-b border-admin-surface-container-highest">
              <tr>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  ID Pesanan
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Pelanggan
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Tanggal & Waktu
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Ringkasan Item
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider text-right">
                  Total Harga
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Status
                </th>
                <th className="py-4 px-6 text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider text-right">
                  Aksi
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-admin-surface-container-highest">
              {isLoading ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-12 text-center text-admin-on-surface-variant font-semibold animate-pulse"
                  >
                    Memuat data pesanan...
                  </td>
                </tr>
              ) : filteredPesanan.length === 0 ? (
                <tr>
                  <td
                    colSpan={7}
                    className="py-16 text-center text-admin-on-surface-variant font-semibold"
                  >
                    Tidak ada pesanan yang sesuai.
                  </td>
                </tr>
              ) : (
                paginatedPesanan.map((order) => {
                  const shortId = `#ORD-${order.id.toString().padStart(4, "0")}`;
                  const dateObj = new Date(order.created_at);
                  const timeString = dateObj.toLocaleTimeString("id-ID", {
                    hour: "2-digit",
                    minute: "2-digit",
                  });
                  const dateString = dateObj.toLocaleDateString("id-ID", {
                    day: "numeric",
                    month: "short",
                  });
                  const style = getStatusStyle(order.status);
                  const inisial = order.nama_pelanggan
                    .substring(0, 2)
                    .toUpperCase();

                  // Ringkasan Item
                  let itemsSummary = "-";
                  if (order.item_pesanan && order.item_pesanan.length > 0) {
                    const firstItem = order.item_pesanan[0].name;
                    const moreCount = order.item_pesanan.length - 1;
                    itemsSummary =
                      moreCount > 0
                        ? `${firstItem} + ${moreCount} lainnya`
                        : firstItem;
                  }

                  // Cek apakah hari ini
                  const isToday =
                    new Date().toDateString() === dateObj.toDateString();
                  const displayDate = isToday
                    ? `Hari ini, ${timeString} WIB`
                    : `${dateString}, ${timeString} WIB`;

                  const rawStatus =
                    (order.status || "").trim().toLowerCase() || "menunggu";

                  return (
                    <tr
                      key={order.id}
                      className="hover:bg-admin-surface-container-high transition-colors group"
                    >
                      <td className="py-4 px-6 text-sm text-admin-on-surface font-bold">
                        {shortId}
                      </td>
                      <td className="py-4 px-6">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-admin-surface-container-highest text-admin-on-surface flex items-center justify-center text-xs font-bold border border-admin-outline-variant/30 shrink-0">
                            {inisial}
                          </div>
                          <span className="text-sm font-semibold text-admin-on-surface line-clamp-1">
                            {order.nama_pelanggan}
                          </span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-sm font-medium text-admin-on-surface-variant">
                        {displayDate}
                      </td>
                      <td
                        className="py-4 px-6 text-sm font-medium text-admin-on-surface-variant max-w-[200px] truncate"
                        title={itemsSummary}
                      >
                        {itemsSummary}
                      </td>
                      <td className="py-4 px-6 text-sm text-admin-on-surface text-right font-bold tracking-tight">
                        Rp {order.total_harga.toLocaleString("id-ID")}
                      </td>
                      <td className="py-4 px-6">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold border ${style.badge}`}
                        >
                          {rawStatus === "selesai" ? (
                            <CheckCheck size={12} className="shrink-0" />
                          ) : (
                            <span
                              className={`w-1.5 h-1.5 rounded-full ${style.dot}`}
                            ></span>
                          )}
                          {style.label}
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                          <a
                            href={`https://wa.me/62${(order.whatsapp || "").replace(/^0/, "")}?text=Halo%20${order.nama_pelanggan},%20pesanan%20${shortId}%20sedang%20kami%20proses.`}
                            target="_blank"
                            rel="noreferrer"
                            className="p-2 rounded-md hover:bg-admin-surface-container-highest text-admin-primary-container transition-colors"
                            title="Chat via WhatsApp"
                          >
                            <MessageCircle size={18} />
                          </a>
                          <button
                            onClick={() => {
                              const items = (order.item_pesanan || []).map(
                                (i: any) => ({
                                  name: i.name,
                                  quantity: i.quantity,
                                  price: i.price,
                                }),
                              );
                              const subtotal = items.reduce(
                                (acc: number, item: any) =>
                                  acc + item.price * item.quantity,
                                0,
                              );
                              const text = generateReceiptText(
                                order.id,
                                order.created_at,
                                items,
                                subtotal,
                                order.potongan_harga || 0,
                                order.total_harga,
                              );
                              window.open(
                                `https://wa.me/62${(order.whatsapp || "").replace(/^0/, "")}?text=${encodeURIComponent(text)}`,
                                "_blank",
                              );
                            }}
                            className="p-2 rounded-md hover:bg-admin-surface-container-highest text-green-600 transition-colors"
                            title="Kirim Struk Digital ke WhatsApp"
                          >
                            <ReceiptText size={18} />
                          </button>
                          <button
                            onClick={() =>
                              window.open(`/nota?id=${order.id}`, "_blank")
                            }
                            className="p-2 rounded-md hover:bg-admin-surface-container-highest text-admin-on-surface-variant transition-colors"
                            title="Cetak Struk Thermal"
                          >
                            <Printer size={18} />
                          </button>
                          <Link
                            href={`/admin/pesanan/${order.id}`}
                            className="p-2 rounded-md hover:bg-admin-surface-container-highest text-admin-on-surface-variant transition-colors"
                            title="Lihat Detail Pesanan"
                          >
                            <Eye size={18} />
                          </Link>
                          {rawStatus === "menunggu" && (
                            <button
                              onClick={() => updateStatus(order.id, "Diproses")}
                              className="px-3 py-1.5 ml-1 rounded-md border border-admin-primary/50 text-admin-on-primary-container bg-admin-primary hover:bg-admin-primary-fixed transition-colors text-xs font-bold shadow-sm"
                            >
                              Proses
                            </button>
                          )}
                          {rawStatus === "diproses" && (
                            <div className="flex items-center gap-1 ml-1">
                              <button
                                onClick={() =>
                                  updateStatus(order.id, "Dikirim")
                                }
                                className="px-3 py-1.5 rounded-md border border-blue-500/50 text-white bg-blue-500 hover:bg-blue-600 transition-colors text-xs font-bold shadow-sm"
                              >
                                Kurir
                              </button>
                              <button
                                onClick={() =>
                                  updateStatus(order.id, "Siap Diambil")
                                }
                                className="px-3 py-1.5 rounded-md border border-purple-500/50 text-white bg-purple-500 hover:bg-purple-600 transition-colors text-xs font-bold shadow-sm"
                              >
                                Toko
                              </button>
                            </div>
                          )}
                          {(rawStatus === "dikirim" ||
                            rawStatus === "siap diambil") && (
                            <button
                              onClick={() => updateStatus(order.id, "Selesai")}
                              className="px-3 py-1.5 ml-1 rounded-md border border-green-500/50 text-white bg-green-500 hover:bg-green-600 transition-colors text-xs font-bold shadow-sm"
                            >
                              Selesaikan
                            </button>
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

        {/* Pagination Footer Real & Responsive */}
        {!isLoading && filteredPesanan.length > 0 && (
          <div className="px-6 py-4 bg-admin-surface-container-low border-t border-admin-surface-container-highest flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex flex-wrap items-center gap-4">
              <span className="text-sm font-medium text-admin-on-surface-variant">
                Menampilkan{" "}
                <strong className="text-admin-on-surface">
                  {startIndex + 1}
                </strong>{" "}
                -{" "}
                <strong className="text-admin-on-surface">
                  {Math.min(startIndex + perPage, filteredPesanan.length)}
                </strong>{" "}
                dari{" "}
                <strong className="text-admin-on-surface">
                  {filteredPesanan.length.toLocaleString("id-ID")}
                </strong>{" "}
                pesanan
              </span>

              <div className="flex items-center gap-2">
                <span className="text-xs text-admin-on-surface-variant font-medium">
                  Per hal:
                </span>
                <select
                  value={perPage}
                  onChange={(e) => {
                    setPerPage(Number(e.target.value));
                    setCurrentPage(1);
                  }}
                  className="bg-admin-surface-container border border-admin-outline-variant/40 rounded-lg px-2.5 py-1 text-xs font-semibold text-admin-on-surface focus:outline-none cursor-pointer"
                >
                  <option value={20}>20</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </div>
            </div>

            <div className="flex items-center gap-1.5">
              <button
                onClick={() => setCurrentPage(1)}
                disabled={validCurrentPage === 1}
                className="px-2.5 py-1.5 rounded-lg border border-admin-outline-variant/30 text-xs font-bold text-admin-on-surface hover:bg-admin-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Halaman Pertama"
              >
                Awal
              </button>
              <button
                onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
                disabled={validCurrentPage === 1}
                className="p-1.5 rounded-lg border border-admin-outline-variant/30 text-admin-on-surface hover:bg-admin-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Halaman Sebelumnya"
              >
                <ChevronLeft size={18} />
              </button>

              <span className="px-3 py-1.5 text-xs font-bold text-admin-on-surface bg-admin-surface-container-highest rounded-lg border border-admin-outline-variant/30">
                {validCurrentPage} / {totalPages}
              </span>

              <button
                onClick={() =>
                  setCurrentPage((prev) => Math.min(totalPages, prev + 1))
                }
                disabled={validCurrentPage === totalPages}
                className="p-1.5 rounded-lg border border-admin-outline-variant/30 text-admin-on-surface hover:bg-admin-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Halaman Selanjutnya"
              >
                <ChevronRight size={18} />
              </button>
              <button
                onClick={() => setCurrentPage(totalPages)}
                disabled={validCurrentPage === totalPages}
                className="px-2.5 py-1.5 rounded-lg border border-admin-outline-variant/30 text-xs font-bold text-admin-on-surface hover:bg-admin-surface-container-highest disabled:opacity-30 disabled:cursor-not-allowed transition-all"
                title="Halaman Terakhir"
              >
                Akhir
              </button>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
