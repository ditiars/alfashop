"use client";
import { useParams, useRouter } from "next/navigation";
import {
  ArrowLeft,
  Package,
  User,
  MapPin,
  CheckCircle,
  XCircle,
  Clock,
  CheckCheck,
  Loader2,
  Printer,
  Copy,
  Check,
  Send,
  AlertTriangle,
} from "lucide-react";
import { useState, useEffect } from "react";
import { generateReceiptText } from "@/lib/format";

export default function DetailPesananPage() {
  const params = useParams();
  const router = useRouter();
  const idPesanan = params.id as string;

  const [order, setOrder] = useState<any>(null);
  const [storeSettings, setStoreSettings] = useState({
    nama_toko: "AlfaShop",
    alamat_toko: "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
    ongkir: 0,
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isUpdating, setIsUpdating] = useState(false);
  const [error, setError] = useState("");
  const [copiedText, setCopiedText] = useState(false);

  useEffect(() => {
    fetch(`/api/pengaturan?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => (r.ok ? r.json() : null))
      .then((s) => {
        if (s) {
          setStoreSettings({
            nama_toko: s.nama_toko || "AlfaShop",
            alamat_toko:
              s.alamat_toko ||
              "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
            ongkir: Number(s.ongkir || 0),
          });
        }
      })
      .catch(() => {});
  }, []);

  useEffect(() => {
    const fetchDetail = async () => {
      try {
        const res = await fetch(`/api/admin/pesanan?id=${idPesanan}`);
        if (!res.ok) throw new Error("Gagal mengambil data pesanan");
        const data = await res.json();
        setOrder(data);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setIsLoading(false);
      }
    };

    if (idPesanan) {
      fetchDetail();
    }
  }, [idPesanan]);

  const handleUpdateStatus = async (newStatus: string) => {
    if (
      !confirm(
        `Apakah Anda yakin ingin mengubah status pesanan menjadi "${newStatus}"?`,
      )
    )
      return;

    setIsUpdating(true);
    try {
      const res = await fetch("/api/admin/pesanan", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: idPesanan, status: newStatus }),
      });

      if (!res.ok) throw new Error("Gagal memperbarui status");

      setOrder({ ...order, status: newStatus });
    } catch (err: any) {
      alert(err.message);
    } finally {
      setIsUpdating(false);
    }
  };

  // Salin Info Pengiriman & Kontak Kurir
  const handleCopyCourierInfo = () => {
    if (!order) return;
    const textToCopy = `📦 *SURAT JALAN & PENGIRIMAN ALFASHOP*
No. Pesanan: #ORD-${order.id.toString().padStart(4, "0")}
Penerima: ${order.nama_pelanggan}
No. WhatsApp: ${order.whatsapp || "-"}
Alamat Antar: ${order.alamat || "-"}
Total Tagihan: Rp ${Number(order.total_harga || 0).toLocaleString("id-ID")}
Toko: ${storeSettings.nama_toko} (${storeSettings.alamat_toko})`;

    try {
      navigator.clipboard.writeText(textToCopy).catch(() => {});
    } catch {}
    setCopiedText(true);
    setTimeout(() => setCopiedText(false), 2500);
  };

  // Kirim Struk Pembelian via WhatsApp
  const handleSendWAStruk = () => {
    if (!order || !order.whatsapp) {
      alert("Nomor WhatsApp pelanggan tidak tersedia.");
      return;
    }

    const items = (order.item_pesanan || []).map((it: any) => ({
      name: it.name,
      quantity: it.quantity,
      price: it.price,
    }));

    const strukText = generateReceiptText(
      order.id,
      order.created_at,
      items,
      order.total_harga + (order.potongan_harga || 0),
      order.potongan_harga || 0,
      order.total_harga,
    );

    const message = `Halo Kak *${order.nama_pelanggan}*, terima kasih telah berbelanja di *AlfaShop*! 🙏\n\nBerikut nota digital pesanan Kakak:\n\n${strukText}\n\n*Status Pesanan:* ${order.status}\nJika ada pertanyaan mengenai pesanan Anda, silakan balas pesan ini.`;

    const cleanWA = order.whatsapp.replace(/^0/, "62").replace(/\D/g, "");
    window.open(`https://wa.me/${cleanWA}?text=${encodeURIComponent(message)}`, "_blank");
  };

  if (isLoading) {
    return (
      <div className="flex-1 flex flex-col items-center justify-center min-h-[500px] gap-3">
        <Loader2 className="animate-spin text-[#004ac6]" size={40} />
        <p className="text-sm font-semibold text-admin-on-surface-variant">Memuat data pesanan...</p>
      </div>
    );
  }

  if (error || !order) {
    return (
      <div className="flex-1 p-6 flex flex-col items-center justify-center min-h-[500px]">
        <XCircle className="text-red-500 mb-4" size={48} />
        <h2 className="text-xl font-bold text-admin-on-surface">
          Pesanan Tidak Ditemukan
        </h2>
        <p className="text-admin-on-surface-variant mt-2 text-sm">{error}</p>
        <button
          onClick={() => router.push("/admin/pesanan")}
          className="mt-6 px-5 py-2.5 bg-[#004ac6] text-white rounded-xl font-bold hover:bg-[#2563eb] transition-colors text-sm shadow-md"
        >
          Kembali ke Daftar Pesanan
        </button>
      </div>
    );
  }

  let statusColor = "bg-slate-100 text-slate-700 border-slate-300";
  if (order.status === "Menunggu")
    statusColor = "bg-amber-50 text-amber-800 border-amber-300";
  if (order.status === "Diproses")
    statusColor = "bg-blue-50 text-blue-800 border-blue-300";
  if (order.status === "Siap Diambil")
    statusColor = "bg-teal-50 text-teal-800 border-teal-300";
  if (order.status === "Dikirim")
    statusColor = "bg-indigo-50 text-indigo-800 border-indigo-300";
  if (order.status === "Selesai")
    statusColor = "bg-emerald-50 text-emerald-800 border-emerald-300";
  if (order.status === "Dibatalkan")
    statusColor = "bg-red-50 text-red-800 border-red-300";

  const StatusIcon =
    order.status === "Menunggu"
      ? Clock
      : order.status === "Diproses"
        ? Package
        : order.status === "Siap Diambil"
          ? Package
          : order.status === "Dikirim"
            ? Package
            : order.status === "Dibatalkan"
              ? XCircle
              : CheckCheck;

  return (
    <div className="max-w-5xl mx-auto p-4 md:p-6 pb-12 w-full animate-fade-in font-body-md text-admin-on-surface">
      {/* Header Halaman */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-6">
        <div className="flex items-center gap-4">
          <button
            onClick={() => router.push("/admin/pesanan")}
            className="w-10 h-10 bg-white text-[#004ac6] rounded-xl flex items-center justify-center hover:bg-slate-100 shadow-sm border border-admin-outline-variant/40 transition-all hover:-translate-x-0.5"
            title="Kembali ke Pesanan"
          >
            <ArrowLeft size={20} />
          </button>
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold text-admin-on-surface tracking-tight">
                Pesanan <span className="text-[#004ac6]">#ORD-{order.id.toString().padStart(4, "0")}</span>
              </h1>
              <div
                className={`px-3 py-1 rounded-full border flex items-center gap-1.5 font-bold text-xs shadow-xs ${statusColor}`}
              >
                <StatusIcon size={14} />
                <span>{order.status || "Menunggu"}</span>
              </div>
            </div>
            <p className="text-xs text-admin-on-surface-variant mt-1 font-medium">
              {new Date(order.created_at).toLocaleDateString("id-ID", {
                weekday: "long",
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              })}{" "}
              WIB
            </p>
          </div>
        </div>

        {/* Quick Action Buttons (Cetak Struk & Kirim WA) */}
        <div className="flex items-center gap-2 flex-wrap">
          <a
            href={`/nota?id=${idPesanan}`}
            target="_blank"
            rel="noreferrer"
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-admin-outline-variant/50 text-admin-on-surface hover:bg-slate-50 transition-all text-xs font-bold shadow-sm"
          >
            <Printer size={16} className="text-[#004ac6]" />
            Cetak Nota Digital
          </a>

          {order.whatsapp && (
            <button
              onClick={handleSendWAStruk}
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#25D366]/10 text-[#128C7E] hover:bg-[#25D366]/20 border border-[#25D366]/30 transition-all text-xs font-bold shadow-sm"
            >
              <Send size={15} />
              Kirim Struk WhatsApp
            </button>
          )}

          <button
            onClick={handleCopyCourierInfo}
            className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white border border-admin-outline-variant/50 text-admin-on-surface hover:bg-slate-50 transition-all text-xs font-bold shadow-sm"
          >
            {copiedText ? (
              <>
                <Check size={16} className="text-emerald-600" />
                <span className="text-emerald-600">Disalin!</span>
              </>
            ) : (
              <>
                <Copy size={16} className="text-slate-600" />
                Salin Info Kurir
              </>
            )}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Kolom Kiri: Detail Pelanggan & Pengiriman */}
        <div className="lg:col-span-1 flex flex-col gap-6">
          {/* Card Pelanggan */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-admin-outline-variant/40">
            <div className="flex items-center gap-2.5 text-[#004ac6] mb-4 pb-3 border-b border-admin-outline-variant/20">
              <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
                <User size={18} />
              </div>
              <h2 className="text-sm font-bold text-admin-on-surface uppercase tracking-wider">
                Informasi Pelanggan
              </h2>
            </div>
            <div className="space-y-3">
              <div>
                <p className="text-[11px] font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  Nama Lengkap
                </p>
                <p className="font-bold text-admin-on-surface text-sm mt-0.5">
                  {order.nama_pelanggan}
                </p>
              </div>
              <div>
                <p className="text-[11px] font-bold text-admin-on-surface-variant uppercase tracking-wider">
                  No. WhatsApp
                </p>
                <div className="flex items-center justify-between mt-0.5">
                  <p className="font-bold text-admin-on-surface text-sm">
                    {order.whatsapp || "-"}
                  </p>
                  {order.whatsapp && (
                    <a
                      href={`https://wa.me/62${order.whatsapp.replace(/^0/, "").replace(/\D/g, "")}?text=Halo%20Kak%20${encodeURIComponent(order.nama_pelanggan)},%20terkait%20pesanan%20Anda%20di%20AlfaShop...`}
                      target="_blank"
                      rel="noreferrer"
                      className="text-xs font-bold text-[#128C7E] bg-[#25D366]/10 px-2.5 py-1 rounded-lg hover:bg-[#25D366]/20 transition-colors border border-[#25D366]/30 flex items-center gap-1"
                    >
                      Chat WA
                    </a>
                  )}
                </div>
              </div>
            </div>
          </div>

          {/* Card Pengiriman */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-admin-outline-variant/40">
            <div className="flex items-center gap-2.5 text-[#004ac6] mb-4 pb-3 border-b border-admin-outline-variant/20">
              <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
                <MapPin size={18} />
              </div>
              <h2 className="text-sm font-bold text-admin-on-surface uppercase tracking-wider">
                Tujuan Pengiriman
              </h2>
            </div>
            <div>
              <p className="text-[11px] font-bold text-admin-on-surface-variant uppercase tracking-wider mb-1">
                Alamat Antar
              </p>
              <p className="font-medium text-admin-on-surface leading-relaxed text-sm bg-slate-50 p-3 rounded-xl border border-slate-200">
                {order.alamat || "Ambil di Toko AlfaShop"}
              </p>
              <div className="mt-3 flex flex-wrap gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold">
                  Metode: {order.metode_pengiriman === "ambil" ? "Ambil di Toko" : order.metode_pengiriman === "kasir" ? "Kasir POS" : "Kurir Toko"}
                </span>
                {order.metode_pembayaran && (
                  <span className="px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 font-semibold uppercase">
                    Bayar: {order.metode_pembayaran}
                  </span>
                )}
              </div>
              {order.catatan && (
                <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900">
                  <span className="font-bold block mb-0.5">Catatan Pelanggan:</span>
                  {order.catatan}
                </div>
              )}
              {order.latitude && order.longitude && (
                <a
                  href={`https://maps.google.com/?q=${order.latitude},${order.longitude}`}
                  target="_blank"
                  rel="noreferrer"
                  className="mt-3 inline-flex items-center gap-1.5 text-xs font-bold text-blue-700 bg-blue-50 hover:bg-blue-100 px-3 py-2 rounded-xl transition-colors border border-blue-200 w-full justify-center"
                >
                  🗺️ Buka Titik GPS di Google Maps
                </a>
              )}
            </div>
          </div>
        </div>

        {/* Kolom Kanan: Daftar Barang, Total, & Tindakan */}
        <div className="lg:col-span-2 flex flex-col gap-6">
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-admin-outline-variant/40">
            <div className="flex items-center gap-2.5 text-[#004ac6] mb-4 pb-3 border-b border-admin-outline-variant/20">
              <div className="w-8 h-8 rounded-xl bg-blue-50 flex items-center justify-center">
                <Package size={18} />
              </div>
              <h2 className="text-sm font-bold text-admin-on-surface uppercase tracking-wider">
                Rincian Barang Belanja
              </h2>
            </div>

            <div className="space-y-3 max-h-[340px] overflow-y-auto pr-1">
              {order.item_pesanan?.map((item: any, idx: number) => (
                <div
                  key={idx}
                  className="flex items-center gap-3.5 p-3 rounded-xl bg-slate-50/70 hover:bg-slate-100/70 transition-colors border border-slate-200"
                >
                  <div className="w-14 h-14 bg-white rounded-lg overflow-hidden shrink-0 border border-slate-200 flex items-center justify-center">
                    {item.gambar_url || item.gambar ? (
                      <img
                        src={item.gambar_url || item.gambar}
                        alt={item.name}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes("sembako.png")) {
                            target.src = "/sembako.png";
                          }
                        }}
                      />
                    ) : (
                      <Package size={22} className="text-slate-400" />
                    )}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h3 className="font-bold text-admin-on-surface text-sm truncate">
                      {item.name}
                    </h3>
                    {item.nama_variasi && (
                      <p className="text-[11px] font-semibold text-blue-700 mt-0.5">
                        Varian: {item.nama_variasi}
                      </p>
                    )}
                    <p className="text-xs font-semibold text-admin-on-surface-variant mt-0.5">
                      Rp {Number(item.price).toLocaleString("id-ID")}{" "}
                      <span className="mx-1 text-slate-400">×</span>{" "}
                      <span className="font-bold text-[#004ac6]">
                        {item.quantity}
                      </span>
                    </p>
                  </div>
                  <div className="text-right shrink-0">
                    <p className="font-bold text-admin-on-surface text-sm">
                      Rp {(item.price * item.quantity).toLocaleString("id-ID")}
                    </p>
                  </div>
                </div>
              ))}
            </div>

            {/* Total Breakdown */}
            <div className="mt-5 pt-4 border-t border-dashed border-slate-300 space-y-2">
              <div className="flex justify-between items-center text-xs font-semibold text-admin-on-surface-variant">
                <span>
                  Subtotal (
                  {order.item_pesanan?.reduce(
                    (acc: number, item: any) => acc + item.quantity,
                    0,
                  )}{" "}
                  barang)
                </span>
                <span className="text-admin-on-surface font-bold">
                  Rp {(Number(order.subtotal_produk || 0) > 0 ? Number(order.subtotal_produk) : Number(order.total_harga || 0) + Number(order.potongan_harga || 0) - Number(order.ongkir || 0)).toLocaleString("id-ID")}
                </span>
              </div>
              {order.potongan_harga > 0 && (
                <div className="flex justify-between items-center text-xs font-semibold text-amber-600">
                  <span>Diskon / Voucher Loyalitas {order.kode_voucher ? `(${order.kode_voucher})` : ""}</span>
                  <span>- Rp {Number(order.potongan_harga).toLocaleString("id-ID")}</span>
                </div>
              )}
              {Number(order.potongan_poin || 0) > 0 && (
                <div className="flex justify-between items-center text-xs font-semibold text-purple-700">
                  <span>Potongan AlfaPoin ({order.poin_digunakan || 0} Poin)</span>
                  <span>- Rp {Number(order.potongan_poin).toLocaleString("id-ID")}</span>
                </div>
              )}
              <div className="flex justify-between items-center text-xs font-semibold text-admin-on-surface-variant">
                <span>Ongkos Kirim Toko</span>
                {order.metode_pengiriman === "ambil" || (order.alamat && order.alamat.toLowerCase().includes("ambil")) ? (
                  <span className="text-emerald-600 font-bold">Gratis (Ambil di Toko)</span>
                ) : Number(order.ongkir ?? storeSettings.ongkir) > 0 ? (
                  <span className="text-admin-on-surface font-bold">
                    Rp {Number(order.ongkir ?? storeSettings.ongkir).toLocaleString("id-ID")}
                  </span>
                ) : (
                  <span className="text-emerald-600 font-bold">Gratis</span>
                )}
              </div>
              <div className="flex justify-between items-center p-3.5 bg-blue-50/70 rounded-xl border border-blue-200 mt-2">
                <span className="font-bold text-admin-on-surface text-sm">
                  Total Pembayaran
                </span>
                <span className="text-xl font-black text-[#004ac6]">
                  Rp {Number(order.total_harga || 0).toLocaleString("id-ID")}
                </span>
              </div>
            </div>
          </div>

          {/* Workflow Action Buttons */}
          <div className="bg-white p-5 rounded-2xl shadow-sm border border-admin-outline-variant/40 space-y-3">
            <h3 className="text-xs font-bold text-admin-on-surface-variant uppercase tracking-wider">
              Tindakan Status Pesanan
            </h3>

            {/* Jika Menunggu */}
            {(!order.status || order.status === "Menunggu") && (
              <div className="flex flex-col sm:flex-row gap-3">
                <button
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus("Diproses")}
                  className="flex-1 bg-[#004ac6] text-white py-3 rounded-xl font-bold hover:bg-[#2563eb] transition-all shadow-md shadow-blue-600/20 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <CheckCircle size={18} />}
                  Terima &amp; Siapkan Barang
                </button>
                <button
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus("Dibatalkan")}
                  className="px-4 py-3 rounded-xl font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <AlertTriangle size={16} />
                  Batalkan
                </button>
              </div>
            )}

            {/* Jika Diproses */}
            {order.status === "Diproses" && (
              <div className="flex flex-col sm:flex-row gap-3">
                {order.alamat?.toLowerCase().includes("ambil di toko") ? (
                  <button
                    disabled={isUpdating}
                    onClick={() => handleUpdateStatus("Siap Diambil")}
                    className="flex-1 bg-teal-600 text-white py-3 rounded-xl font-bold hover:bg-teal-700 transition-all shadow-md shadow-teal-600/20 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <Package size={18} />}
                    Tandai Siap Diambil Pelanggan
                  </button>
                ) : (
                  <button
                    disabled={isUpdating}
                    onClick={() => handleUpdateStatus("Dikirim")}
                    className="flex-1 bg-indigo-600 text-white py-3 rounded-xl font-bold hover:bg-indigo-700 transition-all shadow-md shadow-indigo-600/20 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                  >
                    {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <Package size={18} />}
                    Serahkan ke Kurir (Kirim Diantar)
                  </button>
                )}
                <button
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus("Dibatalkan")}
                  className="px-4 py-3 rounded-xl font-bold text-red-600 bg-red-50 hover:bg-red-100 border border-red-200 transition-colors text-sm flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <AlertTriangle size={16} />
                  Batalkan
                </button>
              </div>
            )}

            {/* Jika Siap Diambil atau Dikirim */}
            {(order.status === "Siap Diambil" || order.status === "Dikirim") && (
              <div className="flex gap-3">
                <button
                  disabled={isUpdating}
                  onClick={() => handleUpdateStatus("Selesai")}
                  className="flex-1 bg-emerald-600 text-white py-3.5 rounded-xl font-bold hover:bg-emerald-700 transition-all shadow-md shadow-emerald-600/20 flex items-center justify-center gap-2 text-sm disabled:opacity-50"
                >
                  {isUpdating ? <Loader2 className="animate-spin" size={18} /> : <CheckCheck size={18} />}
                  Selesaikan Pesanan &amp; Berikan Poin Loyalitas
                </button>
              </div>
            )}

            {/* Jika Selesai atau Dibatalkan */}
            {(order.status === "Selesai" || order.status === "Dibatalkan") && (
              <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-center text-xs text-admin-on-surface-variant font-medium">
                Pesanan ini telah berstatus{" "}
                <strong className={order.status === "Selesai" ? "text-emerald-700" : "text-red-700"}>
                  {order.status}
                </strong>
                . Tidak ada aksi lanjutan yang diperlukan.
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
