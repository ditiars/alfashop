"use client";
import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  Loader2,
  ArrowLeft,
  SearchX,
  CheckCircle2,
  XCircle,
  Clock,
  CalendarDays,
  ReceiptText,
} from "lucide-react";

export default function RiwayatDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);

  const resolvedParams = use(params);

  useEffect(() => {
    fetch(`/nota/${resolvedParams.id}`)
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setOrder(data);
        }
      })
      .catch((err) => console.error(err))
      .finally(() => setLoading(false));
  }, [resolvedParams.id]);

  if (loading) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center font-sans">
        <Loader2
          className="animate-spin text-emerald-500"
          size={48}
          strokeWidth={3}
        />
      </div>
    );
  }

  if (!order) {
    return (
      <div className="bg-slate-50 min-h-screen flex flex-col items-center justify-center p-6 text-center font-sans">
        <div className="bg-white p-6 rounded-full shadow-sm border border-slate-100 mb-6">
          <SearchX size={64} className="text-slate-300" />
        </div>
        <h1 className="text-[22px] font-sans font-bold text-slate-800 mb-2">
          Pesanan Tidak Ditemukan
        </h1>
        <p className="text-slate-500 font-medium mb-8 max-w-sm">
          Maaf, data pesanan yang Anda cari tidak ada atau sudah dihapus.
        </p>
        <button
          onClick={() => router.back()}
          className="bg-emerald-500 hover:bg-emerald-600 text-white px-8 py-3.5 rounded-full font-bold shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
        >
          Kembali ke Riwayat
        </button>
      </div>
    );
  }

  const isWaiting = order.status === "Menunggu" || order.status === "Proses";
  const isCompleted = order.status === "Selesai";
  const isCanceled = order.status === "Dibatalkan" || order.status === "Batal";
  const dateStr = order.created_at
    ? new Date(order.created_at).toLocaleString("id-ID", {
        year: "numeric",
        month: "long",
        day: "numeric",
        hour: "2-digit",
        minute: "2-digit",
      })
    : "";

  let statusBg = "bg-slate-100 border-slate-200";
  let statusText = "text-slate-700";
  let StatusIcon = Clock;

  if (isWaiting) {
    statusBg = "bg-amber-50 border-amber-200";
    statusText = "text-amber-700";
    StatusIcon = Clock;
  } else if (isCompleted) {
    statusBg = "bg-emerald-50 border-emerald-200";
    statusText = "text-emerald-700";
    StatusIcon = CheckCircle2;
  } else if (isCanceled) {
    statusBg = "bg-rose-50 border-rose-200";
    statusText = "text-rose-600";
    StatusIcon = XCircle;
  }

  return (
    <div className="bg-slate-50 text-slate-800 min-h-screen flex flex-col pb-24 font-sans pt-16">
      {/* Main Content */}
      <main className="flex-grow w-full max-w-3xl mx-auto px-4 py-6 space-y-6">
        {/* Header Card */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm overflow-hidden">
          <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
            <div>
              <h2 className="text-[13px] font-semibold text-slate-500 mb-1">
                ID Pesanan
              </h2>
              <div className="text-[20px] font-sans font-bold text-slate-800">
                #AS-{order.id.toString().padStart(4, "0")}
              </div>
            </div>
            <div
              className={`inline-flex items-center px-4 py-2.5 rounded-full border ${statusBg} ${statusText} text-[13px] font-bold shadow-sm`}
            >
              <StatusIcon size={18} className="mr-2" strokeWidth={2.5} />
              {order.status}
            </div>
          </div>
          <div className="px-5 py-4 flex items-center text-slate-600 font-medium text-[14px] gap-2 bg-white">
            <CalendarDays size={20} className="text-slate-400" />
            {dateStr}
          </div>
        </div>

        {/* Customer Info */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-sans font-bold text-slate-800 mb-5 text-[16px] flex items-center gap-2">
            Informasi Pelanggan
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            <div>
              <div className="text-slate-500 font-medium text-[13px] mb-1">
                Nama Pemesan
              </div>
              <div className="font-semibold text-slate-800 text-[15px]">
                {order.nama_pelanggan || "-"}
              </div>
            </div>
            <div>
              <div className="text-slate-500 font-medium text-[13px] mb-1">
                Nomor WhatsApp
              </div>
              <div className="font-semibold text-slate-800 text-[15px]">
                {order.whatsapp || "-"}
              </div>
            </div>
            <div className="md:col-span-2">
              <div className="text-slate-500 font-medium text-[13px] mb-1">
                Catatan Tambahan
              </div>
              <div className="font-medium text-slate-700 text-[14px] bg-slate-50 p-3 rounded-xl border border-slate-100 mt-1">
                {order.catatan || "Tidak ada catatan"}
              </div>
            </div>
          </div>
        </div>

        {/* Order Items */}
        <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
          <h3 className="font-sans font-bold text-slate-800 mb-5 text-[16px]">
            Daftar Belanjaan
          </h3>
          <div className="space-y-4">
            {order.items && order.items.length > 0 ? (
              order.items.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="flex justify-between items-start border-b border-dashed border-slate-200 pb-4 last:border-0 last:pb-0"
                >
                  <div className="flex gap-3">
                    <div className="w-9 h-9 rounded-xl bg-emerald-50 border border-emerald-100 text-emerald-700 flex items-center justify-center font-bold text-[13px] shrink-0">
                      {item.jumlah || item.qty}x
                    </div>
                    <div>
                      <div className="font-semibold text-slate-800 text-[15px] leading-tight">
                        {item.nama_produk}
                      </div>
                      <div className="text-[13px] font-medium text-slate-500 mt-1">
                        Rp{" "}
                        {(
                          item.subtotal / (item.jumlah || item.qty)
                        ).toLocaleString("id-ID")}{" "}
                        / item
                      </div>
                    </div>
                  </div>
                  <div className="font-bold font-sans text-slate-800 text-[15px]">
                    Rp {item.subtotal.toLocaleString("id-ID")}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-slate-400 font-medium text-[14px] text-center italic py-4">
                Tidak ada detail barang
              </div>
            )}
          </div>
        </div>

        {/* Summary */}
        <div className="bg-emerald-500 rounded-3xl border border-transparent shadow-lg shadow-emerald-500/20 p-6 relative overflow-hidden">
          <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
          <div className="flex justify-between items-center text-[16px] relative z-10">
            <div className="font-semibold text-emerald-50">Total Belanja</div>
            <div className="font-sans font-bold text-white text-[24px]">
              Rp {order.total_harga?.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {/* Print Receipt Button */}
        <div className="flex justify-center pt-2">
          <Link
            href={`/nota?id=${order.id}`}
            className="w-full md:w-auto flex items-center justify-center gap-2 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 px-8 py-3.5 rounded-full font-bold text-[15px] transition-all shadow-sm active:scale-95 group"
          >
            <ReceiptText
              size={20}
              className="text-slate-400 group-hover:text-emerald-500 transition-colors"
            />
            Cetak Struk Pesanan
          </Link>
        </div>
      </main>
    </div>
  );
}
