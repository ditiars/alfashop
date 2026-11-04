"use client";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, Home, ShoppingCart, History, User } from "lucide-react";
import { useEffect, useState } from "react";

export default function PelangganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [jumlahKeranjang, setJumlahKeranjang] = useState(0);

  const updateBadge = () => {
    try {
      const data = JSON.parse(localStorage.getItem("keranjang") || "[]");
      const len = Array.isArray(data) ? data.length : 0;
      setJumlahKeranjang((prev) => (prev !== len ? len : prev));
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    updateBadge();
    window.addEventListener("storage", updateBadge);
    const interval = setInterval(updateBadge, 3000);

    // Force Light Mode for Neo-Brutalism
    document.documentElement.classList.remove("dark");
    localStorage.setItem("theme", "light");

    return () => {
      window.removeEventListener("storage", updateBadge);
      clearInterval(interval);
    };
  }, [pathname]);

  const navItems = [
    { path: "/beranda", icon: "home", label: "Home" },
    {
      path: "/checkout",
      icon: "shopping_cart",
      label: "Cart",
      badge: jumlahKeranjang,
    },
    { path: "/riwayat", icon: "receipt_long", label: "Transactions" },
    { path: "/profil", icon: "person", label: "Profile" },
  ];

  const getPageTitle = () => {
    if (pathname === "/checkout") return "Keranjang Anda";
    if (pathname === "/riwayat") return "Riwayat Pesanan";
    if (pathname.startsWith("/riwayat/")) return "Detail Pesanan";
    if (pathname === "/profil") return "Profil Akun";
    if (pathname === "/sukses") return "Pesanan Berhasil";
    return "AlfaShop";
  };

  return (
    <div className="bg-slate-50 min-h-screen font-sans text-slate-800 relative overflow-hidden overflow-x-hidden select-none cursor-default">
      {/* --- Ambient Background --- */}
      <div className="fixed inset-0 pointer-events-none z-0">
        <div className="absolute top-[-10%] left-[-10%] w-96 h-96 bg-emerald-200/40 rounded-full blur-3xl" />
        <div className="absolute bottom-[-10%] right-[-10%] w-96 h-96 bg-teal-200/40 rounded-full blur-3xl" />
      </div>

      {/* --- 1. NAVBAR ATAS (Glassmorphism) --- */}
      {pathname !== "/beranda" && (
        <header className="fixed top-0 left-0 right-0 z-50 flex items-center justify-between px-4 h-16 w-full max-w-5xl mx-auto bg-white/60 backdrop-blur-md border-b border-white/40 shadow-sm transition-all duration-300">
          <button
            onClick={() => window.history.back()}
            className="text-slate-700 p-2 hover:bg-slate-100/80 rounded-full transition-all active:scale-95 hover:shadow-sm"
          >
            <ArrowLeft size={22} />
          </button>
          <h1 className="text-[18px] font-semibold text-slate-800 tracking-tight line-clamp-1 flex-1 text-center pr-10">
            {getPageTitle()}
          </h1>
        </header>
      )}

      {/* --- 2. AREA KONTEN --- */}
      <main
        className={`pb-28 w-full max-w-5xl mx-auto min-h-screen ${pathname !== "/beranda" ? "pt-16" : ""}`}
      >
        {children}
      </main>

      {/* --- 3. NAVIGASI BAWAH (Floating Glass Pill) --- */}
      <nav className="fixed bottom-6 left-4 right-4 md:left-1/2 md:-translate-x-1/2 md:w-[400px] z-50 bg-white/70 backdrop-blur-xl border border-white/50 shadow-[0_8px_32px_0_rgba(31,38,135,0.1)] rounded-3xl px-2 py-2 transition-all duration-500 ease-out">
        <div className="flex justify-between items-center w-full">
          {navItems.map((tab) => {
            const isActive =
              pathname === tab.path ||
              (tab.path === "/riwayat" && pathname.startsWith("/riwayat"));
            let IconComp;
            if (tab.path === "/beranda")
              IconComp = (
                <Home
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? "text-emerald-700" : "text-slate-500"}
                />
              );
            else if (tab.path === "/checkout")
              IconComp = (
                <ShoppingCart
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? "text-emerald-700" : "text-slate-500"}
                />
              );
            else if (tab.path === "/riwayat")
              IconComp = (
                <History
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? "text-emerald-700" : "text-slate-500"}
                />
              );
            else if (tab.path === "/profil")
              IconComp = (
                <User
                  size={22}
                  strokeWidth={isActive ? 2.5 : 2}
                  className={isActive ? "text-emerald-700" : "text-slate-500"}
                />
              );
            else IconComp = <Home size={22} />;

            return (
              <Link
                key={tab.path}
                href={tab.path}
                className={`relative flex items-center justify-center gap-2 px-4 py-3 transition-all duration-300 active:scale-95 ${
                  isActive
                    ? "bg-emerald-100/80 rounded-2xl flex-1 shadow-sm"
                    : "hover:bg-slate-100/50 rounded-2xl flex-none"
                }`}
              >
                <div
                  className={`transition-transform duration-300 ${isActive ? "scale-110" : "scale-100"}`}
                >
                  {IconComp}
                </div>
                {isActive && (
                  <span className="font-medium text-[13px] text-emerald-800 animate-in fade-in zoom-in duration-300">
                    {tab.label}
                  </span>
                )}

                {tab.badge ? (
                  <span
                    className={`absolute top-1 right-2 bg-rose-500 text-white text-[10px] font-bold px-1.5 py-0.5 rounded-full shadow-sm transition-transform duration-300 ${isActive ? "scale-110 right-1" : ""}`}
                  >
                    {tab.badge}
                  </span>
                ) : null}
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
