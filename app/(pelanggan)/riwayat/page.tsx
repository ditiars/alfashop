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
  const [cancelModal, setCancelModal] = useState<number | null>(null);
  const [visibleCount, setVisibleCount] = useState(15);

  const loadData = (nomorWA: string) => {
    setLoading(true);
    fetch(`/api/riwayat?wa=${encodeURIComponent(nomorWA)}`)
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) setPesanan(data);
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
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
    loadData(nomorWA);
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
    } catch (err) {
      alert("Terjadi kesalahan jaringan");
    }
  };

  const handlePesanUlang = (items: any[]) => {
    if (!items || items.length === 0)
      return alert("Data barang tidak ditemukan untuk dipesan ulang.");
    const keranjangLama = JSON.parse(localStorage.getItem("keranjang") || "[]");
    items.forEach((item) => {
      const existingIdx = keranjangLama.findIndex((k: any) => k.id === item.id);
      if (existingIdx !== -1) {
        keranjangLama[existingIdx].qty += item.qty;
      } else {
        keranjangLama.push({
          id: item.id,
          nama_produk: item.nama_produk,
          gambar_url: item.gambar_url,
          harga: item.harga,
          qty: item.qty,
          stok: item.stok,
          kategori: item.kategori,
        });
      }
    });
    localStorage.setItem("keranjang", JSON.stringify(keranjangLama));
    window.dispatchEvent(new Event("storage"));
    router.push("/checkout");
  };

  const filteredPesanan = pesanan.filter((order) => {
    if (statusFilter === "Semua") return true;
    if (statusFilter === "Belum Bayar")
      return order.status === "Menunggu" || order.status === "Belum Bayar";
    if (statusFilter === "Diproses")
      return order.status === "Proses" || order.status === "Diproses";
    if (statusFilter === "Dikirim") return order.status === "Dikirim";
    if (statusFilter === "Selesai") return order.status === "Selesai";
    return true;
  });

  const filterTabs = ["Semua", "Belum Bayar", "Diproses", "Dikirim", "Selesai"];

  return (
    <div className="flex flex-col pb-32 -mt-16 -mx-4 md:-mx-8 bg-slate-50 text-slate-800 min-h-screen font-sans pt-20">
      <style
        dangerouslySetInnerHTML={{
          __html: `
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `,
        }}
      />

      <main className="flex-grow px-4 md:px-8 space-y-6 max-w-3xl mx-auto w-full relative z-10">
        <h1 className="font-sans text-[26px] font-bold text-slate-800">
          Riwayat Pesanan
        </h1>

        {/* Status Filter */}
        <div className="overflow-x-auto pb-4 -mx-4 px-4 md:-mx-8 md:px-8 hide-scrollbar flex space-x-2 snap-x">
          {filterTabs.map((tab) => (
            <button
              key={tab}
              onClick={() => {
                setStatusFilter(tab);
                setVisibleCount(15);
              }}
              className={`snap-start flex-shrink-0 px-5 py-2 rounded-full font-sans font-semibold text-[14px] transition-all duration-300 active:scale-95 ${statusFilter === tab ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20" : "bg-white text-slate-600 border border-slate-200 hover:bg-emerald-50"}`}
            >
              {tab}
            </button>
          ))}
        </div>

        {/* Order List */}
        <div className="space-y-6">
          {loading ? (
            <div className="flex justify-center items-center py-12">
              <span className="material-symbols-outlined animate-spin text-4xl text-emerald-600">
                progress_activity
              </span>
            </div>
          ) : filteredPesanan.length === 0 ? (
            <div className="text-center py-12 border border-dashed border-slate-300 rounded-3xl bg-white/50 backdrop-blur-sm">
              <span className="material-symbols-outlined text-[48px] text-slate-400 mb-2">
                receipt_long
              </span>
              <p className="text-slate-500 font-sans font-medium text-[16px]">
                Belum ada pesanan.
              </p>
            </div>
          ) : (
            filteredPesanan.slice(0, visibleCount).map((order, idx) => {
              const isWaiting =
                order.status === "Menunggu" || order.status === "Belum Bayar";
              const isCompleted = order.status === "Selesai";
              const isCanceled =
                order.status === "Dibatalkan" || order.status === "Batal";
              const dateStr = order.created_at
                ? new Date(order.created_at).toLocaleDateString("id-ID", {
                    year: "numeric",
                    month: "short",
                    day: "numeric",
                  })
                : "";

              let statusBg = "bg-slate-100 border-slate-200";
              let statusText = "text-slate-700";

              if (isCompleted) {
                statusBg = "bg-emerald-50 border-emerald-200";
                statusText = "text-emerald-700";
              } else if (isWaiting || isCanceled) {
                statusBg = "bg-rose-50 border-rose-200";
                statusText = "text-rose-600";
              }

              // Ambil item pertama untuk preview gambar
              const firstItem =
                order.items && order.items.length > 0 ? order.items[0] : null;
              const moreItemsCount = order.items ? order.items.length - 1 : 0;

              return (
                <div
                  key={idx}
                  className="bg-white rounded-3xl border border-slate-100 shadow-sm hover:shadow-md transition-shadow overflow-hidden group/order"
                >
                  <div className="flex justify-between items-center p-4 border-b border-slate-100 bg-slate-50/50">
                    <span className="font-sans font-medium text-[13px] text-slate-500 flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px]">
                        calendar_today
                      </span>{" "}
                      {dateStr}
                    </span>
                    <span
                      className={`px-3 py-1 rounded-full border ${statusBg} ${statusText} font-sans font-bold text-[12px] tracking-wide`}
                    >
                      {order.status}
                    </span>
                  </div>

                  <div
                    className="p-4 flex gap-4 items-start cursor-pointer"
                    onClick={() => router.push(`/riwayat/${order.id}`)}
                  >
                    <div className="w-16 h-16 rounded-2xl border border-slate-200 bg-slate-50 flex items-center justify-center overflow-hidden flex-shrink-0 group-hover/order:shadow-md transition-shadow">
                      {firstItem && firstItem.gambar_url ? (
                        <img
                          className="w-full h-full object-cover group-hover/order:scale-105 transition-transform duration-500"
                          src={firstItem.gambar_url}
                          alt={firstItem.nama_produk}
                        />
                      ) : (
                        <span className="material-symbols-outlined text-slate-400">
                          shopping_bag
                        </span>
                      )}
                    </div>
                    <div className="flex-grow pt-1">
                      <h3 className="font-sans font-bold text-[15px] text-slate-800 line-clamp-1 mb-1 group-hover/order:text-emerald-600 transition-colors">
                        {firstItem ? firstItem.nama_produk : "Pesanan"}
                      </h3>
                      {moreItemsCount > 0 && (
                        <p className="font-sans font-medium text-[13px] text-slate-500 opacity-80">
                          +{moreItemsCount} produk lainnya
                        </p>
                      )}
                    </div>
                  </div>

                  <div className="px-5 py-3 border-t border-dashed border-slate-200 flex justify-between items-center bg-slate-50/30">
                    <span className="font-sans font-medium text-[13px] text-slate-500">
                      Total Belanja:
                    </span>
                    <span className="font-sans font-bold text-[16px] text-emerald-600">
                      Rp {order.total_harga?.toLocaleString("id-ID")}
                    </span>
                  </div>

                  <div className="p-4 border-t border-slate-100 flex justify-end gap-3 bg-white">
                    <button
                      onClick={() => router.push(`/riwayat/${order.id}`)}
                      className="px-5 py-2.5 rounded-full border border-slate-200 bg-white text-slate-600 hover:text-slate-800 hover:bg-slate-50 hover:border-slate-300 font-sans font-semibold text-[13px] active:scale-95 transition-all duration-200"
                    >
                      Detail
                    </button>
                    {isWaiting && (
                      <button
                        onClick={() => setCancelModal(order.id)}
                        className="px-5 py-2.5 rounded-full border border-rose-200 bg-rose-50 hover:bg-rose-100 text-rose-600 font-sans font-semibold text-[13px] active:scale-95 transition-all duration-200"
                      >
                        Batalkan
                      </button>
                    )}
                    {(isCompleted || isCanceled) && (
                      <button
                        onClick={() => handlePesanUlang(order.items)}
                        className="px-5 py-2.5 rounded-full border border-transparent bg-emerald-500 hover:bg-emerald-600 text-white font-sans font-semibold text-[13px] shadow-sm hover:shadow-emerald-500/20 active:scale-95 transition-all duration-200"
                      >
                        Beli Lagi
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}

          {!loading && filteredPesanan.length > visibleCount && (
            <div className="flex justify-center pt-2 pb-6">
              <button
                onClick={() => setVisibleCount((prev) => prev + 15)}
                className="px-6 py-3 bg-white border border-slate-200 text-slate-700 font-sans font-bold rounded-2xl hover:bg-slate-50 active:scale-95 transition-all text-sm shadow-sm flex items-center gap-2"
              >
                <span className="material-symbols-outlined text-[18px]">
                  expand_more
                </span>
                Muat Lebih Banyak ({filteredPesanan.length - visibleCount} pesanan lagi)
              </button>
            </div>
          )}
        </div>
      </main>

      {/* Cancel Modal */}
      {cancelModal !== null && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/40 backdrop-blur-sm transition-opacity animate-in fade-in">
          <div className="bg-white rounded-3xl shadow-xl w-[90%] max-w-[400px] p-6 border border-slate-100 animate-in fade-in zoom-in-95 duration-300 relative overflow-hidden">
            <div className="absolute top-0 left-0 w-full h-1.5 bg-rose-500"></div>
            <h2 className="text-[18px] font-sans font-bold text-slate-800 mb-2 flex items-center gap-2 mt-2">
              <span className="material-symbols-outlined text-rose-500">
                warning
              </span>
              Batalkan Pesanan?
            </h2>
            <p className="text-[14px] font-sans font-medium text-slate-600 mb-8 leading-relaxed">
              Apakah Anda yakin ingin membatalkan pesanan ini? Tindakan ini
              tidak dapat dikembalikan.
            </p>
            <div className="flex flex-col gap-3">
              <button
                onClick={executeCancel}
                className="w-full bg-rose-500 hover:bg-rose-600 text-white rounded-full py-3.5 text-[14px] font-sans font-bold shadow-sm active:scale-95 transition-all"
              >
                Ya, Batalkan
              </button>
              <button
                onClick={() => setCancelModal(null)}
                className="w-full bg-white text-slate-600 hover:text-slate-800 border border-slate-200 hover:bg-slate-50 rounded-full py-3.5 text-[14px] font-sans font-bold active:scale-95 transition-all"
              >
                Kembali
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
