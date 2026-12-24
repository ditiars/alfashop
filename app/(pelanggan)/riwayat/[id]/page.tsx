"use client";
import { useState, useEffect, use } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function RiwayatDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(true);
  const [order, setOrder] = useState<any>(null);

  const resolvedParams = use(params);

  const fetchOrderDetail = () => {
    fetch(`/nota/${resolvedParams.id}?t=${Date.now()}`, { cache: "no-store" })
      .then((res) => res.json())
      .then((data) => {
        if (!data.error) {
          setOrder(data);
        }
      })
      .catch((err) => console.error("Error fetching order detail:", err))
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchOrderDetail();

    // Real-time synchronization interval
    const interval = setInterval(fetchOrderDetail, 4000);
    const handleFocus = () => fetchOrderDetail();
    window.addEventListener("focus", handleFocus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("focus", handleFocus);
    };
  }, [resolvedParams.id]);

  if (loading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  if (!order || order.error) {
    return (
      <div className="bg-surface min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-[48px] text-error mb-2">
          search_off
        </span>
        <h2 className="text-headline-md font-bold text-on-surface">
          Pesanan Tidak Ditemukan
        </h2>
        <p className="text-body-sm text-on-surface-variant mt-1 mb-4">
          Data pesanan #ORD-{resolvedParams.id} tidak ditemukan di sistem.
        </p>
        <Link
          href="/riwayat"
          className="px-6 py-2.5 rounded-xl bg-primary-container text-on-primary text-label-md font-bold"
        >
          Kembali ke Riwayat
        </Link>
      </div>
    );
  }

  const statusStr = order.status?.toLowerCase() || "diproses";
  const isSelesai = statusStr.includes("selesai");
  const isKirim = statusStr.includes("kirim");
  const isSiapDiambil = statusStr.includes("siap") || statusStr.includes("ambil");
  const isBatal = statusStr.includes("batal");
  const isPickup = (order.metode_pengiriman || "").toLowerCase().includes("ambil") || isSiapDiambil;

  const orderNum = `#ORD-${order.id.toString().padStart(4, "0")}`;
  const totalItemCount = order.items?.reduce((a: number, b: any) => a + (b.jumlah || 1), 0) || 0;
  const poinDidapat =
    order.poin_didapat !== undefined && order.poin_didapat !== null
      ? Number(order.poin_didapat)
      : order.metode_pengiriman === "kasir"
        ? 0
        : Number(order.subtotal || order.total_harga || 0) >= 25000
          ? 10
          : 0;

  return (
    <div className="flex flex-col w-full space-y-4 font-sans">
      <div className="md:grid md:grid-cols-12 md:gap-6 items-start space-y-4 md:space-y-0">
        {/* LEFT COLUMN: Live Tracker & Recipient Details */}
        <div className="md:col-span-7 space-y-4">
          {/* 1. Live Delivery Tracker Header Card */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <img
                  src="/logo.png"
                  alt="AlfaShop"
                  className="w-7 h-7 object-contain drop-shadow-sm shrink-0"
                />
                <span className="relative flex h-2.5 w-2.5">
                  <span className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                    isSelesai ? "bg-secondary" : isBatal ? "bg-error" : isSiapDiambil ? "bg-amber-500" : "bg-primary-container"
                  }`}></span>
                  <span className={`relative inline-flex rounded-full h-2.5 w-2.5 ${
                    isSelesai ? "bg-secondary" : isBatal ? "bg-error" : isSiapDiambil ? "bg-amber-500" : "bg-primary-container"
                  }`}></span>
                </span>
                <span className="text-sm sm:text-base font-bold text-on-surface">
                  {isSelesai
                    ? "Pesanan Telah Selesai & Diterima"
                    : isBatal
                    ? "Pesanan Telah Dibatalkan"
                    : isSiapDiambil
                    ? "Pesanan Siap Diambil di Toko AlfaShop"
                    : isKirim
                    ? "Sedang Dikirim oleh Kurir Toko"
                    : "Pesanan Sedang Dipersiapkan Toko"}
                </span>
              </div>
              <span className="text-xs bg-surface-container text-on-surface-variant px-3 py-1 rounded-full font-bold">
                {orderNum}
              </span>
            </div>

            {/* Estimation Banner */}
            <div className="flex flex-col bg-surface-container-low rounded-2xl p-4 gap-1.5 border border-surface-container-high/40">
              <div className="flex items-center justify-between text-on-surface">
                <div className="flex items-center gap-2">
                  <span
                    className="material-symbols-outlined text-primary-container text-[22px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    {isSiapDiambil ? "storefront" : "schedule"}
                  </span>
                  <span className="text-xs sm:text-sm font-bold text-on-surface">
                    {isSelesai
                      ? "Pesanan Berhasil Tuntas"
                      : isBatal
                      ? "Transaksi Dibatalkan"
                      : isSiapDiambil
                      ? "Silakan ambil di kasir AlfaShop"
                      : isPickup
                      ? "Sedang disiapkan untuk diambil di toko"
                      : "Estimasi Pengantaran Kilat 30 Menit"}
                  </span>
                </div>
                <span className="text-xs font-bold text-primary-container">
                  {new Date(order.created_at).toLocaleDateString("id-ID")}
                </span>
              </div>
              <p className="text-xs text-on-surface-variant truncate">
                {isPickup
                  ? `Pengambilan di ${order.store?.nama_toko || "Toko AlfaShop"} - ${order.store?.alamat_toko || "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi"}`
                  : `Tujuan Antar: ${order.alamat || "Alamat Pelanggan"}`}
              </p>
            </div>

            {/* Stepper Timeline */}
            <div className="relative flex flex-col pt-2 gap-3 text-body-sm">
              {/* Step 1: Pesanan Dibuat */}
              <div className="flex items-start gap-3 relative">
                <div className="w-6 flex flex-col items-center shrink-0">
                  <div className="w-6 h-6 rounded-full bg-secondary text-on-secondary flex items-center justify-center shadow-sm">
                    <span className="material-symbols-outlined text-[14px]">check</span>
                  </div>
                  <div className={`w-0.5 h-8 mt-1 ${isKirim || isSiapDiambil || isSelesai ? "bg-secondary" : "bg-surface-container-high"}`}></div>
                </div>
                <div className="flex-1 pb-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xs sm:text-sm text-on-surface">
                      Pesanan Dibuat &amp; Terverifikasi
                    </p>
                    <span className="text-[10px] text-on-surface-variant">
                      {new Date(order.created_at).toLocaleTimeString("id-ID", { hour: "2-digit", minute: "2-digit" })}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Metode: {order.metode_pembayaran?.toUpperCase() || "QRIS / TUNAI"} • {order.metode_pengiriman?.toUpperCase() || "PENGIRIMAN"}
                  </p>
                </div>
              </div>

              {/* Step 2: Dipersiapkan Toko */}
              <div className="flex items-start gap-3 relative">
                <div className="w-6 flex flex-col items-center shrink-0">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                    isKirim || isSiapDiambil || isSelesai ? "bg-secondary text-on-secondary" : isBatal ? "bg-surface-container-high text-on-surface-variant" : "bg-primary-container text-on-primary ring-2 ring-primary-fixed"
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">
                      {isKirim || isSiapDiambil || isSelesai ? "check" : "inventory_2"}
                    </span>
                  </div>
                  <div className={`w-0.5 h-8 mt-1 ${isSelesai ? "bg-secondary" : "bg-surface-container-high"}`}></div>
                </div>
                <div className="flex-1 pb-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xs sm:text-sm text-on-surface">
                      Dipersiapkan AlfaShop
                    </p>
                    <span className="text-[10px] text-on-surface-variant">
                      {isKirim || isSiapDiambil || isSelesai ? "Selesai Siap" : "Proses"}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Pengecekan kualitas sembako, penimbangan &amp; packing higienis
                  </p>
                </div>
              </div>

              {/* Step 3: Pengiriman / Siap Diambil */}
              <div className="flex items-start gap-3 relative">
                <div className="w-6 flex flex-col items-center shrink-0">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                    isSelesai
                      ? "bg-secondary text-on-secondary"
                      : isSiapDiambil || isKirim
                      ? "bg-primary-container text-on-primary ring-2 ring-primary-fixed"
                      : "bg-surface-container-high text-on-surface-variant"
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">
                      {isSelesai ? "check" : isSiapDiambil ? "storefront" : "moped"}
                    </span>
                  </div>
                  <div className={`w-0.5 h-8 mt-1 ${isSelesai ? "bg-secondary" : "bg-surface-container-high"}`}></div>
                </div>
                <div className="flex-1 pb-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xs sm:text-sm text-on-surface">
                      {isPickup || isSiapDiambil
                        ? "Siap Diambil di Toko"
                        : "Dalam Pengiriman Kurir Toko"}
                    </p>
                    <span className="text-[10px] text-on-surface-variant">
                      {isSiapDiambil ? "Siap Di Toko" : isKirim ? "Di Jalan" : isSelesai ? "Selesai" : "Menunggu"}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    {isPickup || isSiapDiambil
                      ? "Silakan sebutkan nama dan #ORD ini di meja kasir AlfaShop"
                      : "Kurir toko membawa pesanan menuju alamat pengantaran"}
                  </p>
                </div>
              </div>

              {/* Step 4: Selesai */}
              <div className="flex items-start gap-3 relative">
                <div className="w-6 flex flex-col items-center shrink-0">
                  <div className={`w-6 h-6 rounded-full flex items-center justify-center shadow-sm ${
                    isSelesai ? "bg-secondary text-on-secondary" : "bg-surface-container-high text-on-surface-variant"
                  }`}>
                    <span className="material-symbols-outlined text-[14px]">done_all</span>
                  </div>
                </div>
                <div className="flex-1">
                  <div className="flex items-center justify-between">
                    <p className="font-bold text-xs sm:text-sm text-on-surface">
                      Pesanan Tiba &amp; Diterima
                    </p>
                    <span className="text-[10px] text-on-surface-variant">
                      {isSelesai ? "Tuntas" : "Tujuan"}
                    </span>
                  </div>
                  <p className="text-[11px] text-on-surface-variant">
                    Pesanan telah diserahterimakan dan transaksi tuntas
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* 2. Informasi Penerima & Kurir */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <h3 className="text-xs sm:text-sm font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-primary-container">
                location_on
              </span>
              Alamat Pengantaran
            </h3>
            <div className="p-3.5 rounded-2xl bg-surface-container-low flex flex-col gap-1 text-xs">
              <div className="font-bold text-on-surface">
                {order.nama_pelanggan || order.nama || "Pelanggan AlfaShop"} (
                {order.whatsapp || "-"})
              </div>
              <div className="text-on-surface-variant leading-relaxed">
                {order.alamat || "Ambil di Toko"}
              </div>
              {order.catatan && (
                <div className="text-[11px] text-primary-container mt-1 font-medium">
                  Catatan: {order.catatan}
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Purchased Items & Payment Summary */}
        <div className="md:col-span-5 space-y-4">
          {/* 3. Daftar Barang Belanjaan */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-xs sm:text-sm font-bold text-on-surface">
                Daftar Barang ({order.items?.length || 0} Jenis / {totalItemCount} Pcs)
              </h3>
              <span className="text-[11px] text-secondary font-bold">
                +{poinDidapat} AlfaPoin
              </span>
            </div>
            <div className="flex flex-col gap-2.5">
              {order.items?.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="p-3 rounded-2xl bg-surface-container-low border border-surface-container-high/50 flex items-center justify-between gap-3"
                >
                  <div className="flex items-center gap-2.5 min-w-0 flex-1">
                    <img
                      src={item.gambar_url || item.gambar || "/sembako.png"}
                      alt={item.nama_produk}
                      className="w-11 h-11 rounded-xl object-cover bg-surface-container shrink-0"
                      onError={(e) => {
                        const t = e.currentTarget;
                        if (!t.src.includes("sembako.png")) t.src = "/sembako.png";
                      }}
                    />
                    <div className="min-w-0 flex-1">
                      <h4 className="font-bold text-xs sm:text-sm text-on-surface truncate">
                        {item.nama_produk}
                      </h4>
                      {item.nama_variasi && (
                        <span className="text-[11px] text-on-surface-variant block">
                          Varian: {item.nama_variasi}
                        </span>
                      )}
                      <span className="text-[11px] text-on-surface-variant">
                        {item.jumlah} x Rp {(item.subtotal / (item.jumlah || 1)).toLocaleString("id-ID")}
                      </span>
                    </div>
                  </div>
                  <span className="font-bold text-xs sm:text-sm text-primary-container shrink-0">
                    Rp {Number(item.subtotal).toLocaleString("id-ID")}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* 4. Rincian Pembayaran */}
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-2.5 text-xs sm:text-sm">
            <h3 className="text-xs sm:text-sm font-bold text-on-surface mb-1">
              Rincian Pembayaran
            </h3>
            <div className="flex justify-between text-on-surface-variant">
              <span>Subtotal Barang</span>
              <span>Rp {Number(order.subtotal || order.total_harga).toLocaleString("id-ID")}</span>
            </div>
            {order.ongkir !== undefined && Number(order.ongkir) > 0 && (
              <div className="flex justify-between text-on-surface-variant">
                <span>Ongkos Kirim Kurir</span>
                <span>Rp {Number(order.ongkir).toLocaleString("id-ID")}</span>
              </div>
            )}
            {(Number(order.diskon_voucher || order.potongan_harga || 0) > 0) && (
              <div className="flex justify-between text-secondary font-bold">
                <span>Diskon Voucher {order.kode_voucher ? `(${order.kode_voucher})` : ""}</span>
                <span>- Rp {Number(order.diskon_voucher || order.potongan_harga).toLocaleString("id-ID")}</span>
              </div>
            )}
            {Number(order.potongan_poin || 0) > 0 && (
              <div className="flex justify-between text-tertiary font-bold">
                <span>Potongan Poin ({order.poin_digunakan || 0} Poin)</span>
                <span>- Rp {Number(order.potongan_poin).toLocaleString("id-ID")}</span>
              </div>
            )}
            <div className="pt-2 mt-1 border-t border-surface-container-high flex justify-between items-baseline">
              <span className="font-bold text-on-surface">Total Akhir</span>
              <span className="text-xl sm:text-2xl font-black text-primary-container">
                Rp {Number(order.total_harga).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          {/* 5. Bottom Action Buttons */}
          <div className="flex flex-col sm:flex-row gap-2.5 pt-1">
            <Link
              href={`/nota?id=${order.id}`}
              className="flex-1 h-12 rounded-2xl bg-surface-container border border-surface-container-high text-on-surface font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-95 hover:bg-surface-container-high transition-colors"
            >
              <span className="material-symbols-outlined text-[18px]">
                receipt_long
              </span>
              <span>Struk &amp; Nota Digital</span>
            </Link>
            <Link
              href="/beranda"
              className="flex-1 h-12 rounded-2xl bg-primary-container text-on-primary font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 shadow-sm active:scale-95 hover:bg-primary-fixed transition-all"
            >
              <span className="material-symbols-outlined text-[18px]">home</span>
              <span>Belanja Lagi</span>
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
