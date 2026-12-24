"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function SuksesContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const orderId = searchParams.get("id");
  const [orderData, setOrderData] = useState<any>(null);
  const [copied, setCopied] = useState(false);
  const [userName, setUserName] = useState("Pelanggan");

  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (userLoggedIn) {
      try {
        const u = JSON.parse(userLoggedIn);
        if (u.name) setUserName(u.name);
      } catch (e) {}
    }

    if (orderId) {
      fetch(`/nota/${orderId}`)
        .then((r) => (r.ok ? r.json() : null))
        .then((data) => {
          if (data && !data.error) {
            setOrderData(data);
          }
        })
        .catch(() => {});
    }
  }, [orderId]);

  const displayOrderNum = orderId
    ? `#ORD-${orderId.toString().padStart(4, "0")}`
    : "#ALFA-" + Date.now().toString().slice(-8);

  const poinDidapat =
    orderData?.poin_didapat !== undefined && orderData?.poin_didapat !== null
      ? Number(orderData.poin_didapat)
      : Number(orderData?.subtotal_produk || orderData?.total_harga || 0) >= 25000
        ? 10
        : 0;

  return (
    <div className="w-full max-w-xl md:max-w-2xl mx-auto space-y-4 font-sans pb-12">
      {/* 1. Celebration Card */}
      <div className="relative overflow-hidden bg-surface-container-lowest rounded-3xl p-6 sm:p-8 shadow-sm flex flex-col items-center text-center border border-surface-container-high/60 transition-all hover:shadow-md">
        {/* Soft Background Accent Glow */}
        <div className="absolute top-0 right-0 w-48 h-48 bg-primary/5 rounded-full blur-3xl pointer-events-none"></div>
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-secondary/5 rounded-full blur-3xl pointer-events-none"></div>

        <div className="relative my-3 flex items-center justify-center">
          <div className="w-24 h-24 rounded-full bg-secondary-container/40 flex items-center justify-center animate-ping opacity-60"></div>
          <div className="absolute w-20 h-20 rounded-full bg-secondary text-on-secondary flex items-center justify-center shadow-lg shadow-secondary/25">
            <span
              className="material-symbols-outlined text-[42px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              check_circle
            </span>
          </div>
          <div className="absolute -top-1 -right-1 w-8 h-8 rounded-full bg-primary-container text-on-primary flex items-center justify-center shadow-md border-2 border-surface-container-lowest">
            <span className="material-symbols-outlined text-[18px]">
              celebration
            </span>
          </div>
        </div>

        <div className="mt-2 space-y-1.5 max-w-md">
          <img
            src="/logo.png"
            alt="AlfaShop"
            className="w-12 h-12 object-contain mx-auto mb-2 drop-shadow-sm"
          />
          <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-secondary-container text-on-secondary-container text-xs font-bold uppercase tracking-wider">
            <span className="w-2 h-2 rounded-full bg-secondary animate-pulse"></span>
            Pesanan Diterima ({orderData?.status || "Menunggu"})
          </div>
          <h2 className="text-2xl sm:text-3xl font-extrabold text-on-surface tracking-tight">
            Pesanan Berhasil Dibuat!
          </h2>
          <p className="text-body-md text-on-surface-variant leading-relaxed">
            Terima kasih <strong className="text-on-surface font-bold">{userName}</strong>, pesanan Anda telah masuk ke sistem dan sedang disiapkan oleh tim toko.
          </p>
        </div>

        {/* Order Meta Pill */}
        <div className="mt-6 w-full max-w-lg bg-surface-container-low rounded-2xl p-4 flex flex-col gap-2.5 border border-surface-container-high/50">
          <div className="flex items-center justify-between gap-3">
            <div className="flex flex-col text-left">
              <span className="text-xs text-on-surface-variant font-medium">
                Nomor Pesanan Resmi
              </span>
              <span className="text-base sm:text-lg text-primary-container font-mono font-bold tracking-wide">
                {displayOrderNum}
              </span>
            </div>
            <button
              type="button"
              onClick={() => {
                try {
                  navigator.clipboard.writeText(displayOrderNum).catch(() => {});
                } catch {}
                setCopied(true);
                setTimeout(() => setCopied(false), 2000);
              }}
              className="h-9 px-3.5 rounded-xl bg-surface-container-lowest text-on-surface text-xs font-bold flex items-center gap-1.5 shadow-sm active:scale-95 transition-all border border-surface-container-high hover:border-primary-container"
            >
              <span className="material-symbols-outlined text-[16px] text-primary-container">
                {copied ? "check" : "content_copy"}
              </span>
              <span>{copied ? "Tersalin!" : "Salin"}</span>
            </button>
          </div>
          <div className="flex items-center gap-1.5 text-left text-xs text-on-surface-variant pt-2 border-t border-surface-container-high/50">
            <span className="material-symbols-outlined text-[15px]">
              schedule
            </span>
            <span>
              Waktu Transaksi:{" "}
              {orderData?.created_at
                ? new Date(orderData.created_at).toLocaleString("id-ID")
                : "Baru Saja"}
            </span>
          </div>
        </div>
      </div>

      {/* 2. Loyalty Point Banner */}
      <div className="bg-gradient-to-r from-tertiary via-[#784900] to-[#593400] text-on-tertiary rounded-3xl p-5 sm:p-6 shadow-sm flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 border border-tertiary-fixed/20">
        <div className="flex items-start gap-3.5">
          <div className="w-12 h-12 rounded-2xl bg-on-tertiary/20 flex items-center justify-center shrink-0 shadow-inner">
            <span
              className="material-symbols-outlined text-tertiary-fixed text-[28px]"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              stars
            </span>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs text-tertiary-fixed font-bold uppercase tracking-wider">
                AlfaClub Poin Reward
              </span>
              <span className="px-2 py-0.5 rounded-full bg-tertiary-fixed text-tertiary text-xs font-black">
                +{poinDidapat} POIN
              </span>
            </div>
            <h3 className="text-base sm:text-lg font-bold text-on-tertiary mt-1">
              Estimasi Bonus +{poinDidapat} AlfaPoin
            </h3>
            <p className="text-xs sm:text-sm text-on-tertiary/85 mt-0.5 leading-relaxed">
              Poin akan otomatis dikreditkan ke profil Anda setelah pesanan berstatus Selesai dan dapat ditukarkan dengan voucher diskon belanja.
            </p>
          </div>
        </div>
        <Link
          href="/poin"
          className="shrink-0 w-full sm:w-auto px-4 py-2.5 rounded-xl bg-tertiary-fixed text-tertiary font-bold text-xs flex items-center justify-center gap-1.5 hover:bg-tertiary-fixed-dim transition-all shadow-sm active:scale-95"
        >
          <span>Tukar Poin</span>
          <span className="material-symbols-outlined text-[16px]">
            arrow_forward
          </span>
        </Link>
      </div>

      {/* 3. Action Buttons */}
      <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
        <h3 className="text-sm font-bold text-on-surface uppercase tracking-wider text-on-surface-variant">
          Langkah Selanjutnya
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {orderId ? (
            <>
              <Link
                href={`/riwayat/${orderId}`}
                className="h-12 rounded-2xl bg-primary-container text-on-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-all active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[19px]">
                  radar
                </span>
                <span>Pantau Status Pesanan</span>
              </Link>
              <Link
                href={`/nota?id=${orderId}`}
                className="h-12 rounded-2xl bg-surface-container text-on-surface font-bold text-sm flex items-center justify-center gap-2 border border-surface-container-high hover:bg-surface-container-high transition-all active:scale-[0.98]"
              >
                <span className="material-symbols-outlined text-[19px]">
                  receipt_long
                </span>
                <span>Lihat Struk Digital</span>
              </Link>
            </>
          ) : (
            <Link
              href="/riwayat"
              className="h-12 rounded-2xl bg-primary-container text-on-primary font-bold text-sm flex items-center justify-center gap-2 shadow-sm hover:opacity-95 transition-all active:scale-[0.98] sm:col-span-2"
            >
              <span className="material-symbols-outlined text-[19px]">
                receipt_long
              </span>
              <span>Lihat Riwayat Pesanan</span>
            </Link>
          )}
        </div>
        <Link
          href="/beranda"
          className="w-full h-12 rounded-2xl bg-surface-container-low text-on-surface font-semibold text-sm flex items-center justify-center gap-2 hover:bg-surface-container transition-all active:scale-[0.98]"
        >
          <span className="material-symbols-outlined text-[19px]">home</span>
          <span>Kembali ke Beranda Belanja</span>
        </Link>
      </div>
    </div>
  );
}

export default function SuksesPage() {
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
      <SuksesContent />
    </Suspense>
  );
}
