"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RiwayatPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [pesanan, setPesanan] = useState<any[]>([]);
  const [userWA, setUserWA] = useState("");
  const [statusFilter, setStatusFilter] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");
  const [cancelModal, setCancelModal] = useState<number | null>(null);

  const loadData = (nomorWA: string, showSpinner = true) => {
    if (showSpinner) setLoading(true);
    fetch(`/api/riwayat?wa=${encodeURIComponent(nomorWA)}&t=${Date.now()}`, {
      cache: "no-store",
    })
      .then((res) => {
        if (res.status === 401) {
          localStorage.removeItem("user");
          router.replace("/login");
          return [];
        }
        return res.json();
      })
      .then((data) => {
        if (Array.isArray(data)) setPesanan(data);
      })
      .catch((err) => console.error(err))
      .finally(() => {
        if (showSpinner) setLoading(false);
      });
  };

  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    const savedWA = localStorage.getItem("savedWA");

    if (!userLoggedIn) {
      router.replace("/login");
      return;
    }

    const user = JSON.parse(userLoggedIn);
    const nomorWA = user.whatsapp || user.no_wa || savedWA;

    if (!nomorWA) {
      setLoading(false);
      return;
    }

    setUserWA(nomorWA);
    loadData(nomorWA, true);

    // Auto-polling interval for real-time status updates from admin
    const interval = setInterval(() => {
      loadData(nomorWA, false);
    }, 5000);

    const handleFocus = () => loadData(nomorWA, false);
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [router]);

  const executeCancel = async () => {
    if (cancelModal === null) return;
    try {
      const res = await fetch("/api/riwayat/batal", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ pesananId: cancelModal, wa: userWA }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setCancelModal(null);
        loadData(userWA);
      } else {
        alert(data.message || "Gagal membatalkan pesanan");
      }
    } catch {
      alert("Terjadi kesalahan jaringan");
    }
  };

  const handlePesanUlang = (items: any[]) => {
    if (!items || items.length === 0)
      return alert("Data barang tidak ditemukan untuk dipesan ulang.");
    const keranjangLama = JSON.parse(localStorage.getItem("keranjang") || "[]");
    items.forEach((item) => {
      const existingIdx = keranjangLama.findIndex((k: any) => k.id === (item.produk_id || item.id));
      if (existingIdx !== -1) {
        keranjangLama[existingIdx].qty += item.jumlah || item.qty || 1;
      } else {
        keranjangLama.push({
          id: item.produk_id || item.id,
          nama_produk: item.nama_produk,
          gambar: item.gambar || item.gambar_url || "",
          harga: item.harga || item.subtotal / (item.jumlah || 1),
          qty: item.jumlah || item.qty || 1,
        });
      }
    });
    localStorage.setItem("keranjang", JSON.stringify(keranjangLama));
    window.dispatchEvent(new Event("storage"));
    router.push("/checkout");
  };

  // Filter status mapping
  const filterList = [
    { key: "Semua", label: "Semua" },
    { key: "Diproses", label: "Diproses", match: ["diproses", "menunggu"] },
    { key: "Sedang Dikirim", label: "Sedang Dikirim", match: ["dikirim", "sedang dikirim"] },
    { key: "Selesai", label: "Selesai", match: ["selesai"] },
    { key: "Dibatalkan", label: "Dibatalkan", match: ["dibatalkan", "batal"] },
  ];

  const getFilteredOrders = () => {
    let result = pesanan;

    if (statusFilter !== "Semua") {
      const curFilter = filterList.find((f) => f.key === statusFilter);
      if (curFilter?.match) {
        result = result.filter((p) =>
          curFilter.match?.some((m) =>
            p.status?.toLowerCase().includes(m.toLowerCase()),
          ),
        );
      }
    }

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      result = result.filter(
        (p) =>
          p.id.toString().includes(q) ||
          p.items?.some((i: any) => i.nama_produk?.toLowerCase().includes(q)),
      );
    }

    return result;
  };

  const filteredOrders = getFilteredOrders();

  const getCount = (filterKey: string) => {
    if (filterKey === "Semua") return pesanan.length;
    const item = filterList.find((f) => f.key === filterKey);
    if (!item?.match) return 0;
    return pesanan.filter((p) =>
      item.match?.some((m) =>
        p.status?.toLowerCase().includes(m.toLowerCase()),
      ),
    ).length;
  };

  const getStatusBadge = (status: string) => {
    const s = status?.toLowerCase() || "";
    if (s.includes("selesai")) {
      return {
        label: "Selesai",
        icon: "check_circle",
        cls: "bg-secondary-container text-on-secondary-container",
      };
    }
    if (s.includes("kirim")) {
      return {
        label: "Sedang Dikirim",
        icon: "moped",
        cls: "bg-primary-container text-on-primary",
      };
    }
    if (s.includes("batal")) {
      return {
        label: "Dibatalkan",
        icon: "cancel",
        cls: "bg-error-container text-on-error-container",
      };
    }
    return {
      label: "Diproses",
      icon: "schedule",
      cls: "bg-surface-container-highest text-on-surface",
    };
  };

  return (
    <div className="flex flex-col w-full space-y-4 font-sans">
      {/* Search & Filter Bar */}
      <section className="flex flex-col gap-2.5">
        <div className="relative w-full">
          <span className="material-symbols-outlined absolute left-3.5 top-1/2 -translate-y-1/2 text-on-surface-variant text-[20px] pointer-events-none">
            search
          </span>
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Cari nomor nota atau barang..."
            className="w-full h-11 pl-11 pr-10 rounded-2xl bg-surface-container-lowest shadow-sm text-on-surface text-sm placeholder:text-on-surface-variant/70 border border-surface-container-high/60 outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 text-on-surface-variant hover:text-on-surface"
            >
              <span className="material-symbols-outlined text-[16px]">close</span>
            </button>
          )}
        </div>

        {/* Filter Pills */}
        <div className="flex items-center gap-2 overflow-x-auto scrollbar-none py-1">
          {filterList.map((f) => {
            const count = getCount(f.key);
            const isAktif = statusFilter === f.key;
            return (
              <button
                key={f.key}
                type="button"
                onClick={() => setStatusFilter(f.key)}
                className={`shrink-0 h-9 px-3.5 rounded-full text-xs sm:text-sm flex items-center gap-1.5 shadow-sm transition-all active:scale-95 ${
                  isAktif
                    ? "bg-primary-container text-on-primary font-bold shadow-md"
                    : "bg-surface-container-lowest text-on-surface-variant border border-surface-container-high/60 font-medium hover:bg-surface-container"
                }`}
              >
                <span>{f.label}</span>
                <span
                  className={`w-5 h-5 rounded-full text-[10px] font-bold flex items-center justify-center ${
                    isAktif
                      ? "bg-on-primary text-primary-container"
                      : "bg-surface-container-high text-on-surface"
                  }`}
                >
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </section>

      {/* Orders Feed */}
      {loading ? (
        <div className="flex justify-center py-16">
          <span className="material-symbols-outlined animate-spin text-[40px] text-primary-container">
            progress_activity
          </span>
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="p-8 text-center bg-surface-container-lowest rounded-3xl border border-surface-container-high/60 my-4 shadow-sm">
          <span className="material-symbols-outlined text-[44px] text-on-surface-variant/40">
            receipt_long
          </span>
          <h4 className="font-bold text-on-surface text-base mt-2">
            Belum Ada Transaksi
          </h4>
          <p className="text-xs sm:text-sm text-on-surface-variant mt-1">
            Pesanan Anda akan tercatat di sini setelah melakukan transaksi.
          </p>
          <Link
            href="/beranda"
            className="mt-4 inline-block px-5 py-2.5 rounded-2xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold shadow-sm active:scale-95 transition-transform"
          >
            Mulai Belanja Sekarang
          </Link>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {filteredOrders.map((order) => {
            const badge = getStatusBadge(order.status);
            const firstItem = order.items?.[0];
            const itemCount = order.items?.length || 0;
            const poinDidapat = order.poin_didapat || Math.floor(Number(order.total_harga || 0) / 10000);
            const canCancel =
              (order.status || "").trim().toLowerCase() === "menunggu" ||
              order.status === "";

            return (
              <article
                key={order.id}
                className="bg-surface-container-lowest rounded-3xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col justify-between gap-3 hover:shadow-md transition-shadow"
              >
                <div>
                  {/* Header */}
                  <div className="flex items-center justify-between pb-2.5 border-b border-surface-container-high/60">
                    <div className="flex items-center gap-2.5">
                      <img
                        src="/logo.png"
                        alt="AlfaShop"
                        className="w-6 h-6 object-contain shrink-0 drop-shadow-sm"
                      />
                      <div>
                        <span className="font-bold text-xs sm:text-sm text-on-surface">
                          AlfaShop
                        </span>
                        <span className="text-[11px] text-on-surface-variant block">
                          {new Date(order.created_at).toLocaleDateString("id-ID", { day: "numeric", month: "short", year: "numeric" })} • #ORD-{order.id.toString().padStart(4, "0")}
                        </span>
                      </div>
                    </div>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${badge.cls}`}
                    >
                      <span className="material-symbols-outlined text-[13px]">
                        {badge.icon}
                      </span>
                      <span>{badge.label}</span>
                    </span>
                  </div>

                  {/* Products Summary */}
                  <div className="flex items-start gap-3 mt-3">
                    <div className="w-14 h-14 rounded-2xl bg-surface-container-low border border-surface-container-high/50 overflow-hidden shrink-0 flex items-center justify-center">
                      <img
                        src={firstItem?.gambar_url || firstItem?.gambar || "/sembako.png"}
                        alt="Produk"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes("sembako.png")) {
                            target.src = "/sembako.png";
                          }
                        }}
                      />
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-bold text-xs sm:text-sm text-on-surface truncate">
                        {firstItem?.nama_produk || "Pesanan Sembako"}
                      </h4>
                      <p className="text-[11px] text-on-surface-variant mt-0.5">
                        {itemCount > 1
                          ? `+ ${itemCount - 1} produk lainnya (${order.items?.reduce((a: number, b: any) => a + (b.jumlah || 1), 0)} pcs)`
                          : `Jumlah: ${firstItem?.jumlah || 1} pcs`}
                      </p>
                      <div className="flex items-center gap-2 mt-1">
                        <span className="text-[10px] text-secondary font-bold flex items-center gap-0.5 bg-secondary/10 px-2 py-0.5 rounded-full">
                          <span
                            className="material-symbols-outlined text-[12px]"
                            style={{ fontVariationSettings: "'FILL' 1" }}
                          >
                            stars
                          </span>
                          +{poinDidapat} AlfaPoin
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Total & Footer Action */}
                <div className="flex items-center justify-between pt-3 border-t border-surface-container-high/60">
                  <div>
                    <span className="text-[10px] text-on-surface-variant">
                      Total Belanja
                    </span>
                    <div className="text-base sm:text-lg font-black text-primary-container leading-none">
                      Rp {Number(order.total_harga || 0).toLocaleString("id-ID")}
                    </div>
                  </div>

                  <div className="flex items-center gap-1.5">
                    {canCancel && (
                      <button
                        onClick={() => setCancelModal(order.id)}
                        className="h-8 px-2.5 rounded-xl text-error hover:bg-error-container text-xs font-bold transition-colors"
                      >
                        Batalkan
                      </button>
                    )}
                    <Link
                      href={`/nota?id=${order.id}`}
                      className="h-8 px-3 rounded-xl bg-surface-container text-on-surface text-xs font-bold flex items-center gap-1 border border-surface-container-high hover:bg-surface-container-high transition-colors"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        receipt
                      </span>
                      Nota
                    </Link>
                    <Link
                      href={`/riwayat/${order.id}`}
                      className="h-8 px-3.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold flex items-center gap-1 shadow-sm active:scale-95 hover:bg-primary-fixed transition-all"
                    >
                      <span className="material-symbols-outlined text-[14px]">
                        radar
                      </span>
                      Lacak
                    </Link>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Batal Pesanan */}
      {cancelModal !== null && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 w-full max-w-sm shadow-2xl border border-surface-container-high flex flex-col gap-3 animate-in fade-in zoom-in-95">
            <h3 className="text-base sm:text-lg font-bold text-on-surface">
              Batalkan Pesanan?
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant">
              Apakah Anda yakin ingin membatalkan pesanan #ORD-{cancelModal.toString().padStart(4, "0")}?
            </p>
            <div className="flex gap-2.5 mt-2">
              <button
                onClick={() => setCancelModal(null)}
                className="flex-1 py-2.5 rounded-xl border border-surface-container-high text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-colors"
              >
                Kembali
              </button>
              <button
                onClick={executeCancel}
                className="flex-1 py-2.5 rounded-xl bg-error text-on-error text-xs sm:text-sm font-bold active:scale-95 transition-transform"
              >
                Ya, Batalkan
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
