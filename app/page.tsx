"use client";

import { useRouter } from "next/navigation";
import { useState, useEffect } from "react";

export default function LandingPage() {
  const router = useRouter();
  const [landingData, setLandingData] = useState({
    judul:
      'Belanja Kebutuhan Harian, <span class="text-emerald-500">Cepat & Mudah</span>',
    deskripsi:
      "Nikmati pengalaman belanja sembako di AlfaShop dengan mudah dan praktis. Berbagai kebutuhan pokok, makanan, minuman, hingga kebutuhan rumah tangga tersedia lengkap dengan harga hemat untuk grosir maupun eceran, dan siap diantar langsung ke pintu Anda",
    image_url: "/hero-banner.jpg",
  });

  return (
    <div className="bg-slate-50 text-slate-800 font-sans min-h-screen overflow-x-hidden selection:bg-emerald-200 selection:text-emerald-900 select-none cursor-default">
      {/* TopNavBar */}
      <nav className="w-full top-0 sticky bg-white/80 backdrop-blur-md shadow-sm border-b border-slate-200 z-50 transition-all">
        <div className="flex justify-between items-center px-4 md:px-10 py-3 max-w-[1200px] mx-auto">
          <div className="flex items-center gap-6">
            <a
              className="font-sans text-2xl md:text-3xl font-black text-emerald-600 hover:scale-105 transition-transform duration-300 tracking-tight"
              href="#"
            >
              AlfaShop
            </a>
          </div>
          <div className="flex items-center gap-3">
            <button
              onClick={() => router.push("/login")}
              className="hidden md:block font-sans text-[14px] font-bold text-slate-600 hover:text-emerald-600 hover:bg-emerald-50 transition-colors px-6 py-2.5 rounded-full"
            >
              Masuk
            </button>
            <button
              onClick={() => router.push("/login")}
              className="bg-emerald-500 text-white font-sans text-[14px] font-bold px-6 py-2.5 rounded-full hover:bg-emerald-600 shadow-md shadow-emerald-500/20 active:scale-95 transition-all"
            >
              Daftar
            </button>
          </div>
        </div>
      </nav>

      <main>
        {/* Hero Section */}
        <section className="relative pt-20 pb-20 md:pt-[120px] md:pb-[160px] px-4 md:px-10 max-w-[1200px] mx-auto overflow-hidden">
          <div className="absolute inset-0 -z-10 bg-[radial-gradient(ellipse_at_top_right,_var(--tw-gradient-stops))] from-emerald-100/50 via-slate-50 to-slate-50"></div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-16 md:gap-20 items-center relative z-10">
            <div className="flex flex-col gap-6">
              <div className="inline-flex items-center gap-1.5 bg-emerald-100 text-emerald-700 px-4 py-1.5 rounded-full font-sans text-[13px] font-bold w-max mb-2 shadow-sm">
                <span className="material-symbols-outlined text-[16px]">
                  bolt
                </span>
                Pengiriman Kilat
              </div>
              <h1
                className="font-sans text-4xl md:text-[52px] leading-tight font-black text-slate-800 max-w-lg tracking-tight"
                dangerouslySetInnerHTML={{ __html: landingData.judul }}
              ></h1>
              <p className="font-sans text-[16px] md:text-[18px] font-medium text-slate-500 max-w-md mt-1 leading-relaxed">
                {landingData.deskripsi}
              </p>
              <div className="flex flex-col sm:flex-row gap-4 mt-6">
                <button
                  onClick={() => router.push("/login")}
                  className="bg-emerald-500 text-white font-sans text-[16px] font-bold px-8 py-4 rounded-full hover:bg-emerald-600 shadow-lg shadow-emerald-500/30 active:scale-95 w-full sm:w-auto text-center flex items-center justify-center gap-2 transition-all"
                >
                  <span className="material-symbols-outlined text-[20px]">
                    shopping_cart
                  </span>
                  Mulai Belanja
                </button>
                <button
                  onClick={() => router.push("/login")}
                  className="bg-white text-slate-700 border border-slate-200 shadow-sm font-sans text-[16px] font-bold px-8 py-4 rounded-full hover:bg-slate-50 active:scale-95 transition-all w-full sm:w-auto text-center"
                >
                  Lihat Promo
                </button>
              </div>
            </div>
            <div className="relative w-full h-[300px] md:h-[500px] flex justify-center items-center">
              {/* Decorative background blob */}
              <div className="absolute inset-0 bg-emerald-400/20 rounded-full blur-[80px] mix-blend-multiply"></div>
              <img
                alt="3D floating groceries"
                className="w-full h-full object-contain relative z-20 hover:scale-105 transition-transform duration-700 ease-out drop-shadow-2xl"
                src={landingData.image_url}
              />
            </div>
          </div>
        </section>

        {/* Features Grid */}
        <section className="py-24 px-4 md:px-10 bg-white max-w-[1200px] mx-auto rounded-[3rem] my-10 shadow-sm border border-slate-100">
          <div className="text-center mb-16">
            <h2 className="font-sans text-3xl md:text-4xl font-black text-slate-800 mb-4 tracking-tight">
              Kenapa Memilih AlfaShop?
            </h2>
            <p className="font-sans text-[16px] font-medium text-slate-500 max-w-2xl mx-auto">
              Kami hadir untuk memenuhi berbagai kebutuhan sembako dan rumah
              tangga Anda dengan mudah, lengkap, dan harga bersahabat.
            </p>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {/* Feature 1 */}
            <div className="bg-slate-50/50 p-8 rounded-3xl hover:-translate-y-2 transition-transform duration-300 border border-slate-100 flex flex-col items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-emerald-100 text-emerald-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">
                  local_shipping
                </span>
              </div>
              <h3 className="font-sans text-[18px] font-bold text-slate-800 leading-tight">
                Pengiriman Cepat
              </h3>
              <p className="font-sans text-[14px] font-medium text-slate-500 leading-relaxed">
                Pesanan sembako Anda diproses dengan cepat dan diantar langsung
                ke alamat Anda dengan aman.
              </p>
            </div>
            {/* Feature 2 */}
            <div className="bg-slate-50/50 p-8 rounded-3xl hover:-translate-y-2 transition-transform duration-300 border border-slate-100 flex flex-col items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-teal-100 text-teal-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">
                  shopping_basket
                </span>
              </div>
              <h3 className="font-sans text-[18px] font-bold text-slate-800 leading-tight">
                Sembako Lengkap
              </h3>
              <p className="font-sans text-[14px] font-medium text-slate-500 leading-relaxed">
                Temukan berbagai kebutuhan pokok seperti beras, minyak goreng,
                gula, tepung, mie instan, telur, makanan, minuman, hingga
                kebutuhan rumah tangga.
              </p>
            </div>
            {/* Feature 3 */}
            <div className="bg-slate-50/50 p-8 rounded-3xl hover:-translate-y-2 transition-transform duration-300 border border-slate-100 flex flex-col items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-amber-100 text-amber-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">
                  payments
                </span>
              </div>
              <h3 className="font-sans text-[18px] font-bold text-slate-800 leading-tight">
                Harga Grosir & Eceran
              </h3>
              <p className="font-sans text-[14px] font-medium text-slate-500 leading-relaxed">
                Nikmati harga bersahabat untuk pembelian eceran maupun harga
                lebih hemat untuk kebutuhan grosir.
              </p>
            </div>
            {/* Feature 4 */}
            <div className="bg-slate-50/50 p-8 rounded-3xl hover:-translate-y-2 transition-transform duration-300 border border-slate-100 flex flex-col items-start gap-4">
              <div className="w-14 h-14 rounded-2xl bg-sky-100 text-sky-600 flex items-center justify-center">
                <span className="material-symbols-outlined text-[28px]">
                  verified_user
                </span>
              </div>
              <h3 className="font-sans text-[18px] font-bold text-slate-800 leading-tight">
                Belanja Aman & Terpercaya
              </h3>
              <p className="font-sans text-[14px] font-medium text-slate-500 leading-relaxed">
                Pesanan dan transaksi Anda diproses melalui sistem yang aman
                sehingga Anda dapat berbelanja dengan nyaman di AlfaShop.
              </p>
            </div>
          </div>
        </section>

        {/* CTA Section */}
        <section className="py-10 px-4 md:px-10 max-w-[1200px] mx-auto mb-20">
          <div className="bg-emerald-600 rounded-[3rem] p-12 md:p-16 flex flex-col md:flex-row items-center justify-between gap-12 relative overflow-hidden shadow-xl shadow-emerald-600/20">
            {/* Decorative background elements */}
            <div className="absolute top-0 right-0 w-80 h-80 bg-white/10 rounded-full blur-3xl translate-x-1/2 -translate-y-1/2"></div>
            <div className="absolute bottom-0 left-0 w-64 h-64 bg-black/10 rounded-full blur-3xl -translate-x-1/4 translate-y-1/4"></div>

            <div className="flex-1 relative z-10 text-center md:text-left">
              <h2 className="font-sans text-3xl md:text-5xl font-black text-white mb-6 tracking-tight leading-tight">
                Siap Melengkapi
                <br />
                Kebutuhan Sembako Anda?
              </h2>
              <p className="font-sans text-[16px] md:text-[18px] font-medium text-emerald-50 mb-10 max-w-lg mx-auto md:mx-0 leading-relaxed">
                Belanja berbagai kebutuhan pokok dan rumah tangga di AlfaShop
                dengan mudah. Tersedia untuk pembelian grosir maupun eceran
                dengan pilihan produk yang lengkap dan harga bersahabat.{" "}
                <strong className="bg-white/20 px-2 py-0.5 rounded">
                  SEGAR20
                </strong>
                .
              </p>
              <button
                onClick={() => router.push("/login")}
                className="bg-white text-emerald-600 font-sans text-[16px] font-bold px-10 py-4.5 rounded-full hover:bg-slate-50 transition-all flex items-center gap-2 mx-auto md:mx-0 w-fit active:scale-95 shadow-md"
              >
                Klaim Diskon Sekarang
                <span className="material-symbols-outlined text-[20px]">
                  arrow_forward
                </span>
              </button>
            </div>

            <div className="w-full md:w-1/3 relative z-10 flex justify-center hidden md:flex">
              <div className="w-48 h-48 bg-white/10 backdrop-blur-md rounded-full p-2 flex items-center justify-center hover:scale-105 transition-transform duration-500 border border-white/20 overflow-hidden">
                <img
                  src="/sembako.png"
                  alt="Kebutuhan Sembako"
                  className="w-full h-full object-cover drop-shadow-lg rounded-full"
                />
              </div>
            </div>
          </div>
        </section>
      </main>

      {/* Footer */}
      <footer className="bg-white border-t border-slate-200 w-full">
        <div className="flex flex-col justify-center items-center px-4 py-8 gap-1 max-w-[1200px] mx-auto text-center">
          <span className="font-sans text-2xl font-black text-emerald-600 tracking-tight">
            AlfaShop
          </span>
          <p className="font-sans text-[13px] font-medium text-slate-500">
            © 2026 AlfaShop Digital Grocery. All rights reserved.
          </p>
        </div>
      </footer>
    </div>
  );
}
