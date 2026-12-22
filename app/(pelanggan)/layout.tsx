"use client";
import { usePathname, useRouter } from "next/navigation";
import Link from "next/link";
import { useEffect, useState } from "react";

export default function PelangganLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const router = useRouter();
  const [jumlahKeranjang, setJumlahKeranjang] = useState(0);
  const [isStoreOpen, setIsStoreOpen] = useState(true);

  const updateBadge = () => {
    try {
      const data = JSON.parse(localStorage.getItem("keranjang") || "[]");
      const totalQty = Array.isArray(data)
        ? data.reduce(
            (acc, item) => acc + (Number(item.qty || item.quantity) || 1),
            0,
          )
        : 0;
      setJumlahKeranjang(totalQty);
    } catch {
      // ignore
    }
  };

  const syncStoreStatus = async () => {
    try {
      const res = await fetch(`/api/status-toko?t=${Date.now()}`, {
        cache: "no-store",
      });
      if (res.ok) {
        const d = await res.json();
        const open = d.isOpen ?? d.is_open ?? true;
        setIsStoreOpen(Boolean(open));
        localStorage.setItem("alfashop_store_open", open ? "1" : "0");
      }
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    updateBadge();
    const cachedOpen = localStorage.getItem("alfashop_store_open");
    if (cachedOpen !== null) {
      setIsStoreOpen(cachedOpen !== "0");
    }
    syncStoreStatus();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "keranjang") updateBadge();
      if (e.key === "alfashop_store_open" && e.newValue !== null) {
        setIsStoreOpen(e.newValue !== "0");
      }
    };
    window.addEventListener("storage", handleStorage);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("alfashop_sync_channel");
      bc.onmessage = (msg) => {
        if (msg.data?.type === "STORE_STATUS") {
          setIsStoreOpen(Boolean(msg.data.isOpen));
        }
      };
    } catch {}

    const interval = setInterval(() => {
      updateBadge();
      syncStoreStatus();
    }, 2500);

    const handleFocus = () => syncStoreStatus();
    window.addEventListener("focus", handleFocus);

    document.documentElement.classList.remove("dark");
    localStorage.setItem("theme", "light");

    return () => {
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", handleFocus);
      clearInterval(interval);
      if (bc) bc.close();
    };
  }, [pathname]);

  const navItems = [
    { path: "/beranda", icon: "home", label: "Beranda" },
    { path: "/poin", icon: "stars", label: "Poin" },
    {
      path: "/checkout",
      icon: "shopping_cart",
      label: "Keranjang",
      badge: jumlahKeranjang,
    },
    { path: "/riwayat", icon: "receipt_long", label: "Transaksi" },
    { path: "/profil", icon: "person", label: "Akun" },
  ];

  const getPageTitle = () => {
    if (pathname === "/checkout") return "Keranjang & Checkout";
    if (pathname === "/riwayat") return "Riwayat Pesanan";
    if (pathname.startsWith("/riwayat/")) return "Detail & Pelacakan";
    if (pathname === "/poin") return "Poin & Reward Loyalitas";
    if (pathname === "/profil") return "Akun & Profil Pengguna";
    if (pathname === "/sukses") return "Pesanan Berhasil";
    if (pathname.startsWith("/produk/")) return "Detail Produk";
    return "AlfaShop";
  };

  const isBeranda = pathname === "/beranda";

  return (
    <div className="bg-surface min-h-screen text-on-surface font-sans flex flex-col justify-between selection:bg-primary-fixed selection:text-on-primary-fixed">
      {/* Global Store Closed Notification Banner across all customer screens */}
      {!isStoreOpen && (
        <div className="bg-red-600 text-white text-[11px] sm:text-xs font-bold px-3 py-2 text-center flex items-center justify-center gap-1.5 sticky top-0 z-50 shadow-md">
          <span className="material-symbols-outlined text-[16px] sm:text-[18px]">
            storefront
          </span>
          <span>
            Pemberitahuan: Toko AlfaShop saat ini sedang TUTUP sementara. Pembelian &amp; checkout dinonaktifkan.
          </span>
        </div>
      )}

      {/* Top Header (Subpages) */}
      {!isBeranda && (
        <header className={`fixed ${!isStoreOpen ? "top-[36px]" : "top-0"} left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-b border-surface-container-high transition-all shadow-sm`}>
          <div className="w-full max-w-xl md:max-w-3xl lg:max-w-4xl mx-auto h-14 px-4 flex items-center justify-between">
            <button
              onClick={() => {
                if (window.history.length > 1) {
                  router.back();
                } else {
                  router.push("/beranda");
                }
              }}
              className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface hover:bg-surface-container transition-colors active:scale-95"
              aria-label="Kembali"
            >
              <span className="material-symbols-outlined text-[22px]">
                arrow_back
              </span>
            </button>
            <h1 className="font-bold text-headline-sm text-on-surface tracking-tight truncate px-2 text-center flex-1">
              {getPageTitle()}
            </h1>
            <Link
              href="/beranda"
              className="w-9 h-9 flex items-center justify-center rounded-xl hover:bg-surface-container transition-colors active:scale-95 p-1"
              aria-label="Beranda"
              title="Beranda AlfaShop"
            >
              <img
                src="/logo.png"
                alt="AlfaShop"
                className="w-7 h-7 object-contain"
              />
            </Link>
          </div>
        </header>
      )}

      {/* Main Content Area */}
      <main
        className={`w-full max-w-xl md:max-w-3xl lg:max-w-4xl mx-auto flex-1 flex flex-col px-3 sm:px-4 md:px-6 transition-all ${
          !isBeranda ? (!isStoreOpen ? "pt-24 pb-24" : "pt-16 pb-24") : "pb-24"
        }`}
      >
        {children}
      </main>

      {/* Bottom Floating Navigation Bar */}
      <nav className="fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-lg border-t border-surface-container-high pb-safe shadow-[0_-4px_24px_rgba(19,27,46,0.06)]">
        <div className="w-full max-w-xl md:max-w-3xl lg:max-w-4xl mx-auto flex items-center justify-around py-2 px-3">
          {navItems.map((tab) => {
            const isActive =
              pathname === tab.path ||
              (tab.path === "/riwayat" && pathname.startsWith("/riwayat"));

            return (
              <Link
                key={tab.path}
                href={tab.path}
                className={`relative flex flex-col items-center justify-center py-1 px-3 sm:px-5 rounded-2xl transition-all active:scale-95 ${
                  isActive
                    ? "text-primary-container font-bold bg-primary-container/10"
                    : "text-on-surface-variant hover:text-on-surface font-medium"
                }`}
              >
                <div className="relative">
                  <span
                    className={`material-symbols-outlined text-[24px] transition-transform ${
                      isActive ? "scale-110" : ""
                    }`}
                    style={
                      isActive
                        ? { fontVariationSettings: "'FILL' 1" }
                        : undefined
                    }
                  >
                    {tab.icon}
                  </span>
                  {tab.badge && tab.badge > 0 ? (
                    <span className="absolute -top-1 -right-2.5 bg-primary-container text-on-primary text-[10px] font-extrabold min-w-[18px] h-[18px] px-1 rounded-full flex items-center justify-center shadow-sm">
                      {tab.badge > 99 ? "99+" : tab.badge}
                    </span>
                  ) : null}
                </div>
                <span className="text-[11px] leading-tight mt-0.5">
                  {tab.label}
                </span>
              </Link>
            );
          })}
        </div>
      </nav>
    </div>
  );
}
