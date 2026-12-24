"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";

function NotaContent() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const orderId = searchParams.get("id");
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (orderId) {
      fetch(`/nota/${orderId}`)
        .then((res) => res.json())
        .then((json) => {
          if (!json.error) {
            setData(json);
          }
          setLoading(false);
        })
        .catch(() => setLoading(false));
    } else {
      setLoading(false);
    }
  }, [orderId]);

  if (loading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  if (!data) {
    return (
      <div className="min-h-screen bg-surface flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-[48px] text-error mb-2">
          receipt_long
        </span>
        <h2 className="text-headline-md font-bold text-on-surface">
          Nota Tidak Ditemukan
        </h2>
        <p className="text-body-sm text-on-surface-variant mt-1 mb-4">
          Nomor pesanan yang Anda tuju tidak tersedia.
        </p>
        <Link
          href="/beranda"
          className="px-6 py-2.5 rounded-xl bg-primary-container text-on-primary text-label-md font-bold"
        >
          Kembali ke Beranda
        </Link>
      </div>
    );
  }

  const orderNum = `#ORD-${data.id.toString().padStart(4, "0")}`;
  const poinDidapat =
    data.poin_didapat !== undefined && data.poin_didapat !== null
      ? Number(data.poin_didapat)
      : data.metode_pengiriman === "kasir"
        ? 0
        : Number(data.subtotal || data.total_harga || 0) >= 25000
          ? 10
          : 0;
  const statusStr = String(data.status || "Menunggu").toLowerCase();
  const statusBadge = statusStr.includes("selesai")
    ? { label: "LUNAS", cls: "bg-secondary-container text-on-secondary-container", icon: "verified" }
    : statusStr.includes("batal")
    ? { label: "DIBATALKAN", cls: "bg-error-container text-on-error-container", icon: "cancel" }
    : { label: String(data.status || "MENUNGGU").toUpperCase(), cls: "bg-amber-100 text-amber-800", icon: "schedule" };

  return (
    <div className="min-h-screen bg-surface text-on-surface font-sans py-6 px-4 print:p-0 print:bg-white flex flex-col items-center">
      {/* Top Floating Controls (Hidden on print) */}
      <div className="w-full max-w-md mx-auto flex items-center justify-between mb-4 print:hidden">
        <button
          onClick={() => router.back()}
          className="w-10 h-10 rounded-full bg-surface-container-lowest border border-surface-container-high flex items-center justify-center text-on-surface shadow-sm active:scale-95"
        >
          <span className="material-symbols-outlined text-[20px]">
            arrow_back
          </span>
        </button>
        <div className="flex items-center gap-2">
          <button
            onClick={() => window.print()}
            className="h-10 px-4 rounded-xl bg-primary-container text-on-primary text-label-md font-bold flex items-center gap-1.5 shadow-sm active:scale-95"
          >
            <span className="material-symbols-outlined text-[18px]">
              print
            </span>
            <span>Cetak Nota</span>
          </button>
        </div>
      </div>

      {/* Main Digital Receipt Card */}
      <div className="w-full max-w-md bg-surface-container-lowest rounded-2xl shadow-md border border-surface-container-high/70 overflow-hidden print:shadow-none print:border-none print:max-w-none">
        {/* Accent Strip */}
        <div className="h-2 w-full bg-gradient-to-r from-primary-container via-primary to-secondary"></div>

        <div className="p-5 flex flex-col gap-4">
          {/* Header Info */}
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <img
                src="/logo.png"
                alt="AlfaShop"
                className="w-12 h-12 object-contain shrink-0 drop-shadow-sm"
              />
              <div className="flex flex-col min-w-0">
                <span className="text-[10px] text-primary-container uppercase font-bold tracking-wider">
                  Nota Digital Resmi
                </span>
                <h2 className="text-headline-sm font-bold text-on-surface truncate">
                  {data.store?.nama_toko || "AlfaShop"}
                </h2>
                <p className="text-[11px] text-on-surface-variant">
                  {data.store?.alamat_toko || "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi"}
                </p>
              </div>
            </div>
            <div className={`shrink-0 px-3 py-1 rounded-full flex items-center gap-1 text-[11px] font-bold ${statusBadge.cls}`}>
              <span
                className="material-symbols-outlined text-[14px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                {statusBadge.icon}
              </span>
              {statusBadge.label}
            </div>
          </div>

          {/* Dashed Separator */}
          <div className="w-full border-t border-dashed border-surface-container-high my-1"></div>

          {/* Meta Info Box */}
          <div className="bg-surface-container-low rounded-xl p-3.5 flex flex-col gap-2 text-[12px] border border-surface-container-high/40">
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Nomor Nota</span>
              <button
                onClick={() => {
                  try {
                    navigator.clipboard.writeText(orderNum).catch(() => {});
                  } catch {}
                  setCopied(true);
                  setTimeout(() => setCopied(false), 2000);
                }}
                className="flex items-center gap-1 font-mono font-bold text-primary-container hover:underline"
              >
                <span>{orderNum}</span>
                <span className="material-symbols-outlined text-[14px]">
                  {copied ? "check" : "content_copy"}
                </span>
              </button>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-on-surface-variant">Waktu Transaksi</span>
              <span className="font-semibold text-on-surface">
                {new Date(data.created_at).toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex items-start justify-between">
              <span className="text-on-surface-variant">Pelanggan</span>
              <span className="font-semibold text-on-surface text-right">
                {data.nama_pelanggan || data.nama || "Pelanggan AlfaShop"} (
                {data.whatsapp || "-"})
              </span>
            </div>
            <div className="flex items-start justify-between">
              <span className="text-on-surface-variant">Metode Antar</span>
              <span className="font-semibold text-on-surface text-right">
                {data.metode_pengiriman === "kasir"
                  ? "Pembelian Langsung (Kasir POS)"
                  : data.metode_pengiriman === "ambil"
                    ? "Ambil di Toko"
                    : "Kurir Toko (Diantar ke Alamat)"}
              </span>
            </div>
            {data.catatan && (
              <div className="flex items-start justify-between gap-2">
                <span className="text-on-surface-variant">Catatan</span>
                <span className="font-medium text-on-surface text-right">
                  {data.catatan}
                </span>
              </div>
            )}
          </div>

          {/* Daftar Barang Belanjaan */}
          <div className="flex flex-col gap-2">
            <span className="text-label-md font-bold text-on-surface">
              Daftar Barang Belanjaan
            </span>
            <div className="flex flex-col gap-2">
              {data.items?.map((item: any, idx: number) => {
                const hargaSatuan = item.subtotal / (item.jumlah || 1);
                return (
                  <div
                    key={idx}
                    className="p-2.5 rounded-xl bg-surface-container-low border border-surface-container-high/40 flex items-center justify-between text-[12px]"
                  >
                    <div>
                      <div className="font-bold text-on-surface">
                        {item.nama_produk}
                      </div>
                      {item.nama_variasi && (
                        <div className="text-[10px] text-on-surface-variant">
                          Varian: {item.nama_variasi}
                        </div>
                      )}
                      <div className="text-[11px] text-on-surface-variant mt-0.5">
                        {item.jumlah} x Rp {hargaSatuan.toLocaleString("id-ID")}
                      </div>
                    </div>
                    <span className="font-bold text-on-surface">
                      Rp {Number(item.subtotal).toLocaleString("id-ID")}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Dashed Separator */}
          <div className="w-full border-t border-dashed border-surface-container-high my-1"></div>

          {/* Payment Summary */}
          <div className="flex flex-col gap-1.5 text-[12px]">
            <div className="flex justify-between text-on-surface-variant">
              <span>Subtotal Produk</span>
              <span>
                Rp {Number(data.subtotal || data.total_harga).toLocaleString("id-ID")}
              </span>
            </div>
            {data.ongkir !== undefined && Number(data.ongkir) > 0 && (
              <div className="flex justify-between text-on-surface-variant">
                <span>Ongkos Kirim Kurir</span>
                <span>Rp {Number(data.ongkir).toLocaleString("id-ID")}</span>
              </div>
            )}
            {Number(data.diskon_voucher || data.potongan_harga || 0) > 0 && (
              <div className="flex justify-between text-secondary font-bold">
                <span>Diskon Voucher {data.kode_voucher ? `(${data.kode_voucher})` : ""}</span>
                <span>- Rp {Number(data.diskon_voucher || data.potongan_harga).toLocaleString("id-ID")}</span>
              </div>
            )}
            {Number(data.potongan_poin || 0) > 0 && (
              <div className="flex justify-between text-tertiary font-bold">
                <span>Potongan Poin ({data.poin_digunakan || 0} Poin)</span>
                <span>- Rp {Number(data.potongan_poin).toLocaleString("id-ID")}</span>
              </div>
            )}
            <div className="pt-2 mt-1 border-t border-surface-container-high flex justify-between items-baseline">
              <span className="text-[14px] font-extrabold text-on-surface">
                TOTAL AKHIR
              </span>
              <span className="text-xl font-black text-primary-container">
                Rp {Number(data.total_harga).toLocaleString("id-ID")}
              </span>
            </div>
          </div>

          {/* Poin Bonus Strip */}
          <div className="p-3 rounded-xl bg-tertiary-fixed/30 text-tertiary text-[11px] font-bold flex items-center justify-between">
            <span className="flex items-center gap-1">
              <span
                className="material-symbols-outlined text-[16px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                stars
              </span>
              AlfaClub Loyalty Reward
            </span>
            <span>+{poinDidapat} AlfaPoin Didapat</span>
          </div>

          {/* Footer Note */}
          <div className="text-center pt-2 text-[10px] text-on-surface-variant leading-relaxed">
            Terima kasih telah berbelanja di AlfaShop!
            <br />
            Simpan bukti nota digital ini sebagai referensi resmi belanja Anda.
          </div>
        </div>
      </div>

      {/* Return Home Link (Hidden on Print) */}
      <div className="mt-4 print:hidden">
        <Link
          href="/beranda"
          className="text-label-md font-bold text-primary-container hover:underline flex items-center gap-1"
        >
          <span className="material-symbols-outlined text-[16px]">home</span>
          <span>Kembali ke Beranda Belanja</span>
        </Link>
      </div>
    </div>
  );
}

export default function NotaDinamis() {
  return (
    <Suspense
      fallback={
        <div className="bg-surface min-h-screen flex items-center justify-center">
          <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
            progress_activity
          </span>
        </div>
      }
    >
      <NotaContent />
    </Suspense>
  );
}
