"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import Link from "next/link";

export default function LandingPage() {
  const router = useRouter();
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const user = localStorage.getItem("user");
    if (user) {
      setIsLoggedIn(true);
    }
  }, []);

  const handleStart = () => {
    if (isLoggedIn) {
      router.push("/beranda");
    } else {
      router.push("/login");
    }
  };

  return (
    <div className="bg-surface text-on-surface font-sans flex flex-col min-h-screen selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* Top Header */}
      <header className="fixed top-0 w-full z-50 pt-safe bg-surface/90 backdrop-blur-xl shadow-[0_1px_8px_rgba(0,0,0,0.04)]">
        <div className="w-full bg-surface-container-lowest border-b border-surface-container-high/60">
          <div className="max-w-4xl mx-auto h-14 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <img
                src="/logo.png"
                alt="AlfaShop"
                className="w-9 h-9 object-contain"
              />
              <div className="flex items-center gap-1.5">
                <span className="text-headline-sm text-on-surface tracking-tight font-extrabold">
                  Alfa<span className="text-primary-container">Shop</span>
                </span>
              </div>
            </div>
            <div className="flex items-center gap-2">
              {isLoggedIn ? (
                <Link
                  href="/beranda"
                  className="h-9 px-4 rounded-full bg-primary-container text-on-primary text-label-sm flex items-center justify-center shadow-sm active:scale-95 transition-transform font-semibold"
                >
                  Masuk ke Toko
                </Link>
              ) : (
                <>
                  <Link
                    href="/login"
                    className="h-9 px-3 rounded-full text-on-surface-variant hover:text-on-surface text-label-sm flex items-center justify-center font-medium"
                  >
                    Masuk
                  </Link>
                  <Link
                    href="/login"
                    className="h-9 px-4 rounded-full bg-primary-container text-on-primary text-label-sm flex items-center justify-center shadow-sm active:scale-95 transition-transform font-semibold"
                  >
                    Daftar
                  </Link>
                </>
              )}
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex flex-col relative w-full pt-16 bg-surface flex-grow max-w-4xl mx-auto">
        <div className="flex flex-col w-full">
          {/* 1. Announcement Pill */}
          <div className="pt-4 px-4 flex justify-center">
            <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-surface-container-lowest shadow-sm text-label-sm text-on-surface border border-surface-container-high">
              <span className="w-2 h-2 rounded-full bg-secondary inline-block animate-pulse"></span>
              <span className="text-on-surface-variant">
                Kumpulkan AlfaPoin &amp; nikmati promo harian di
              </span>
              <span className="font-bold text-primary-container tracking-wider">
                AlfaShop
              </span>
            </div>
          </div>

          {/* 2. Hero Section */}
          <section className="px-4 pt-4 pb-6 flex flex-col gap-4 bg-surface">
            <div className="flex flex-col gap-2">
              <h1 className="text-[32px] md:text-[42px] leading-tight text-on-surface tracking-tight font-extrabold">
                Belanja Sembako Cepat &amp;{" "}
                <span className="text-primary-container">Grosir Lebih Hemat</span>
              </h1>
              <p className="text-body-md text-on-surface-variant leading-relaxed">
                Pasokan sembako segar harian &amp; kulakan warung langsung dari distributor resmi. Sampai dalam 30 menit dengan garansi harga bersaing dan kumpulkan poin reward di setiap transaksi.
              </p>
            </div>

            {/* CTAs */}
            <div className="flex flex-col sm:flex-row gap-2.5 w-full pt-1">
              <button
                onClick={handleStart}
                className="h-12 w-full rounded-xl bg-primary-container text-on-primary text-label-md flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform font-semibold"
              >
                <span className="material-symbols-outlined text-[18px]">
                  shopping_cart
                </span>
                <span>Mulai Belanja Sekarang</span>
              </button>
              <button
                onClick={handleStart}
                className="h-12 w-full rounded-xl bg-surface-container-lowest text-on-surface text-label-md flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-transform border border-surface-container-high font-medium"
              >
                <span className="material-symbols-outlined text-[18px] text-on-surface-variant">
                  storefront
                </span>
                <span>Katalog Grosir Warung</span>
              </button>
            </div>

            {/* Subtle Metrics Pill */}
            <div className="p-3 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-full bg-tertiary-fixed text-tertiary flex items-center justify-center shrink-0">
                  <span
                    className="material-symbols-outlined text-[16px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    star
                  </span>
                </div>
                <div className="flex flex-col">
                  <div className="flex items-center gap-1.5">
                    <span className="text-label-md text-on-surface font-bold">
                      4.9 / 5.0
                    </span>
                    <span className="text-body-sm text-on-surface-variant">
                      Rating Pelanggan
                    </span>
                  </div>
                  <span className="text-[11px] text-on-surface-variant">
                    Berdasarkan ribuan transaksi terverifikasi
                  </span>
                </div>
              </div>
              <div className="flex flex-col items-end pl-3 border-l border-surface-container-high">
                <span className="text-label-md text-secondary font-bold">
                  AlfaShop
                </span>
                <span className="text-[10px] text-on-surface-variant">
                  Siap Kirim
                </span>
              </div>
            </div>

            {/* Showcase Card */}
            <div className="relative w-full h-48 md:h-64 rounded-2xl overflow-hidden shadow-sm bg-surface-container-low border border-surface-container-high/50">
              <img
                className="w-full h-full object-cover"
                alt="AlfaShop Sembako & Kebutuhan Pokok"
                src="/hero-banner.jpg"
                onError={(e) => {
                  (e.target as HTMLElement).style.display = "none";
                }}
              />
              <div className="absolute inset-0 bg-gradient-to-t from-on-surface/80 via-on-surface/20 to-transparent flex items-end p-4">
                <div className="flex items-center gap-2 text-on-primary text-label-sm bg-on-surface/50 backdrop-blur-md px-3 py-1.5 rounded-full">
                  <span className="w-2 h-2 rounded-full bg-secondary-fixed inline-block"></span>
                  <span>AlfaShop Siap Kirim Kilat Hari Ini</span>
                </div>
              </div>
            </div>
          </section>

          {/* 3. Value Propositions */}
          <section className="px-4 py-4 flex flex-col gap-3">
            <div className="flex flex-col gap-0.5">
              <span className="text-label-sm text-primary-container font-semibold tracking-wider uppercase">
                Keunggulan Layanan
              </span>
              <h2 className="text-headline-md text-on-surface font-bold">
                Standar Belanja Modern
              </h2>
            </div>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-2.5">
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-primary-container">
                  <span className="material-symbols-outlined text-[18px]">
                    schedule
                  </span>
                </div>
                <div>
                  <h3 className="text-label-md text-on-surface font-bold">
                    Antar Cepat
                  </h3>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                    Pengiriman kilat langsung dari hub terdekat.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-secondary">
                  <span className="material-symbols-outlined text-[18px]">
                    layers
                  </span>
                </div>
                <div>
                  <h3 className="text-label-md text-on-surface font-bold">
                    Harga Grosir
                  </h3>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                    Makin banyak beli, makin hemat tanpa ribet.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-tertiary">
                  <span className="material-symbols-outlined text-[18px]">
                    stars
                  </span>
                </div>
                <div>
                  <h3 className="text-label-md text-on-surface font-bold">
                    AlfaPoin Bonus
                  </h3>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                    Kumpulkan poin untuk ditukar voucher belanja.
                  </p>
                </div>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex flex-col gap-2">
                <div className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface-variant">
                  <span className="material-symbols-outlined text-[18px]">
                    verified
                  </span>
                </div>
                <div>
                  <h3 className="text-label-md text-on-surface font-bold">
                    100% Asli
                  </h3>
                  <p className="text-[12px] text-on-surface-variant mt-0.5 leading-snug">
                    Garansi segel resmi dari distributor langsung.
                  </p>
                </div>
              </div>
            </div>
          </section>

          {/* 4. Wholesale Simulation */}
          <section className="px-4 py-6 flex flex-col gap-4 bg-surface-container-low/70 rounded-2xl mx-4 my-2">
            <div className="flex items-center justify-between">
              <div className="flex flex-col gap-0.5">
                <h2 className="text-headline-md text-on-surface font-bold">
                  Simulasi Hemat Grosir
                </h2>
                <p className="text-body-sm text-on-surface-variant">
                  Bandingkan belanja eceran vs grosir kuantiti
                </p>
              </div>
              <span className="text-label-sm text-secondary bg-surface-container-lowest px-2.5 py-1 rounded-full border border-surface-container-high font-semibold">
                Hemat s/d 20%
              </span>
            </div>

            <div className="flex flex-col gap-2">
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-on-surface text-[14px]">
                    Minyak Goreng Bimoli 2L
                  </span>
                  <div className="text-[12px] text-on-surface-variant mt-0.5">
                    Eceran Rp38.000 <span className="text-secondary font-semibold">→ Grosir Rp35.000</span> (Beli 6+)
                  </div>
                </div>
                <span className="text-secondary font-bold text-[13px] bg-secondary-container/40 px-2.5 py-1 rounded-lg">
                  Hemat Rp18.000
                </span>
              </div>
              <div className="p-3.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center justify-between">
                <div>
                  <span className="font-bold text-on-surface text-[14px]">
                    Beras Rojolele Super 5kg
                  </span>
                  <div className="text-[12px] text-on-surface-variant mt-0.5">
                    Eceran Rp72.000 <span className="text-secondary font-semibold">→ Grosir Rp68.000</span> (Beli 5+)
                  </div>
                </div>
                <span className="text-secondary font-bold text-[13px] bg-secondary-container/40 px-2.5 py-1 rounded-lg">
                  Hemat Rp20.000
                </span>
              </div>
            </div>
          </section>

          {/* 5. CTA Banner */}
          <section className="px-4 py-8 mb-6">
            <div className="bg-primary-container text-on-primary rounded-2xl p-6 md:p-8 flex flex-col md:flex-row items-center justify-between gap-6 shadow-md shadow-primary-container/20">
              <div className="flex flex-col gap-2 text-center md:text-left">
                <h2 className="text-2xl md:text-3xl font-extrabold leading-tight">
                  Mulai Belanja Kebutuhan Warung &amp; Rumah Tangga Sekarang
                </h2>
                <p className="text-on-primary-container/90 text-[14px] max-w-md">
                  Daftar sekarang dan nikmati penawaran eksklusif, cashback poin, serta pengiriman cepat ke alamat Anda.
                </p>
              </div>
              <button
                onClick={handleStart}
                className="bg-surface-container-lowest text-primary-container font-bold px-6 py-3.5 rounded-xl hover:bg-surface-container-low transition-all active:scale-95 shadow-sm whitespace-nowrap"
              >
                Mulai Belanja
              </button>
            </div>
          </section>
        </div>
      </main>

      {/* Footer */}
      <footer className="bg-surface-container-low px-4 pt-6 pb-8 border-t border-surface-container-high flex flex-col items-center justify-center text-center gap-2">
        <img
          src="/logo.png"
          alt="AlfaShop"
          className="w-12 h-12 object-contain"
        />
        <span className="text-lg font-extrabold text-on-surface">
          Alfa<span className="text-primary-container">Shop</span>
        </span>
        <p className="text-[12px] text-on-surface-variant">
          Platform Belanja Sembako &amp; Kulakan Grosir Digital Terpercaya.
        </p>
        <p className="text-[11px] text-on-surface-variant/80">
          © 2026 AlfaShop. Hak cipta dilindungi undang-undang.
        </p>
      </footer>
    </div>
  );
}
