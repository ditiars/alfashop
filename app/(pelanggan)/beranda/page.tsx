"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";

export default function DashboardPelanggan() {
  const router = useRouter();
  const [produk, setProduk] = useState<any[]>([]);
  const [produkFilter, setProdukFilter] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isTokoBuka, setIsTokoBuka] = useState(true);
  const [storeName, setStoreName] = useState("AlfaShop");
  const [banners, setBanners] = useState<any[]>([]);
  const [bannerIdx, setBannerIdx] = useState(0);

  const [kategoriAktif, setKategoriAktif] = useState("Semua");
  const [searchQuery, setSearchQuery] = useState("");

  const [popupItem, setPopupItem] = useState<any>(null);
  const [selectedVariasi, setSelectedVariasi] = useState<any>(null);
  const [quantity, setQuantity] = useState(1);
  const [toastMessage, setToastMessage] = useState<{
    teks: string;
    tipe: "sukses" | "error" | "";
  }>({ teks: "", tipe: "" });

  const [namaPengguna, setNamaPengguna] = useState("Pelanggan");
  const [userPoin, setUserPoin] = useState<{
    poin: number;
    totalPoin: number;
    tier: any;
  } | null>(null);

  // State Notifikasi & Pelacakan
  const [pesananAktif, setPesananAktif] = useState<any[]>([]);
  const [pesananTerakhir, setPesananTerakhir] = useState<any | null>(null);
  const [showNotifModal, setShowNotifModal] = useState(false);
  const [notifTab, setNotifTab] = useState<"semua" | "pesanan" | "promo">("semua");

  const daftarKategori = [
    { name: "Semua", icon: "apps" },
    { name: "Beras & Sembako", icon: "rice_bowl" },
    { name: "Minyak & Dapur", icon: "cooking" },
    { name: "Minuman", icon: "local_cafe" },
    { name: "Makanan Ringan", icon: "bakery_dining" },
    { name: "Mie & Instan", icon: "ramen_dining" },
    { name: "Sabun & Kebersihan", icon: "soap" },
    { name: "Bumbu Dapur", icon: "psychiatry" },
    { name: "Lainnya", icon: "category" },
  ];

  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (!userLoggedIn) {
      router.replace("/login");
      return;
    }

    let currentUserId = 2;
    let userNomorWA = "";
    try {
      const userData = JSON.parse(userLoggedIn);
      if (userData?.name) {
        setNamaPengguna(userData.name);
      }
      if (userData?.id) {
        currentUserId = userData.id;
      }
      if (userData?.whatsapp || userData?.no_wa) {
        userNomorWA = userData.whatsapp || userData.no_wa;
      }
    } catch (e) {
      console.error(e);
    }

    if (!userNomorWA) {
      userNomorWA = localStorage.getItem("savedWA") || "";
    }

    const loadData = async () => {
      try {
        const [resProduk, resStatus, resBanner, resPoin, resRiwayat] = await Promise.all([
          fetch("/api/produk?t=" + Date.now(), { cache: "no-store" }),
          fetch("/api/status-toko?t=" + Date.now(), { cache: "no-store" }),
          fetch("/api/banner?t=" + Date.now(), { cache: "no-store" }),
          fetch(`/api/poin?userId=${currentUserId}&t=` + Date.now(), { cache: "no-store" }),
          fetch(`/api/riwayat?userId=${currentUserId}&wa=${encodeURIComponent(userNomorWA)}&t=` + Date.now(), { cache: "no-store" }),
        ]);

        if (resPoin.status === 401 || resRiwayat.status === 401) {
          localStorage.removeItem("user");
          router.replace("/login");
          return;
        }

        const dataProduk = await resProduk.json();
        const dataPengaturan = await resStatus.json();
        const dataBanner = await resBanner.json();

        if (resPoin.ok) {
          const dataPoin = await resPoin.json();
          if (dataPoin && dataPoin.user) {
            setUserPoin({
              poin: dataPoin.user.poin || 0,
              totalPoin: dataPoin.user.total_poin_diperoleh || 0,
              tier: dataPoin.user.tier || {
                nama: "Bronze Member",
                nextTier: "Silver Member",
                poinMenujuNext: 100,
                progress: 0,
              },
            });
          }
        }

        if (resRiwayat.ok) {
          const dataRiwayat = await resRiwayat.json();
          if (Array.isArray(dataRiwayat)) {
            const aktif = dataRiwayat.filter((o: any) => {
              const s = (o.status || "").toLowerCase();
              return !s.includes("selesai") && !s.includes("batal");
            });
            setPesananAktif(aktif);
            if (dataRiwayat.length > 0) {
              setPesananTerakhir(dataRiwayat[0]);
            }
          }
        }

        const validProduk = Array.isArray(dataProduk) ? dataProduk : [];
        setProduk(validProduk);
        setProdukFilter(validProduk);

        const openStatus =
          dataPengaturan?.isOpen !== undefined
            ? Boolean(dataPengaturan.isOpen)
            : dataPengaturan?.is_open !== undefined
            ? Boolean(dataPengaturan.is_open)
            : true;
        setIsTokoBuka(openStatus);
        if (dataPengaturan?.nama_toko) setStoreName(dataPengaturan.nama_toko);
        setBanners(Array.isArray(dataBanner) ? dataBanner : []);

        if (dataPengaturan.ongkir !== undefined) {
          localStorage.setItem("ongkir", String(dataPengaturan.ongkir || 0));
        }
      } catch (err) {
        console.error("Gagal load data beranda:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [router]);

  // Polling & Real-time cross-tab sinkronisasi status buka/tutup toko dari Admin
  useEffect(() => {
    const syncStatusToko = async () => {
      try {
        const res = await fetch(`/api/status-toko?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const d = await res.json();
          const openStatus =
            d?.isOpen !== undefined
              ? Boolean(d.isOpen)
              : d?.is_open !== undefined
              ? Boolean(d.is_open)
              : true;
          setIsTokoBuka(openStatus);
          localStorage.setItem("alfashop_store_open", openStatus ? "1" : "0");
        }
      } catch (e) {
        // ignore
      }
    };

    // Jalankan seketika saat halaman dimuat
    const cached = localStorage.getItem("alfashop_store_open");
    if (cached !== null) {
      setIsTokoBuka(cached !== "0");
    }
    syncStatusToko();

    // Cross-tab storage listener (sinkron seketika saat tab admin mengubah status)
    const handleStorage = (e: StorageEvent) => {
      if (e.key === "alfashop_store_open" && e.newValue !== null) {
        setIsTokoBuka(e.newValue !== "0");
      }
    };
    window.addEventListener("storage", handleStorage);

    // BroadcastChannel inter-tab real-time
    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("alfashop_sync_channel");
      bc.onmessage = (msg) => {
        if (msg.data?.type === "STORE_STATUS") {
          setIsTokoBuka(Boolean(msg.data.isOpen));
        }
      };
    } catch {}

    const interval = setInterval(syncStatusToko, 2500);
    window.addEventListener("focus", syncStatusToko);
    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", syncStatusToko);
      if (bc) bc.close();
    };
  }, []);

  useEffect(() => {
    let hasil = produk;
    if (kategoriAktif !== "Semua") {
      const katLow = kategoriAktif.toLowerCase();
      hasil = hasil.filter((p) => {
        const pKat = (p.kategori || "").toLowerCase();
        if (pKat === katLow) return true;
        if (katLow === "sabun & kebersihan" && pKat.includes("sabun")) return true;
        if (katLow === "minyak & dapur" && pKat.includes("minyak")) return true;
        return (p.nama_produk || "").toLowerCase().includes(katLow);
      });
    }
    if (searchQuery) {
      hasil = hasil.filter((p) =>
        p.nama_produk?.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }
    setProdukFilter(
      hasil.filter((p) => p.tersedia !== false && p.tersedia !== 0),
    );
  }, [kategoriAktif, searchQuery, produk]);

  // Rotasi banner
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 4500);
    return () => clearInterval(interval);
  }, [banners.length]);

  const tambahKeKeranjang = (langsungBeli = false, targetItem: any = null) => {
    if (!isTokoBuka) {
      alert("Mohon maaf, toko AlfaShop saat ini sedang TUTUP sementara. Pemesanan belum dapat diproses.");
      return;
    }
    const item = targetItem || popupItem;
    if (!item) return;

    const qtyToAdd = targetItem ? 1 : quantity;
    let itemToCart = { ...item };

    if (item.variasi && item.variasi.length > 0 && !targetItem) {
      if (!selectedVariasi) {
        alert("Silakan pilih varian produk terlebih dahulu!");
        return;
      }
      itemToCart.variasi_id = selectedVariasi.id;
      itemToCart.nama_variasi = selectedVariasi.nama_variasi;
      itemToCart.stok = selectedVariasi.stok;

      const promoDiskon =
        item.is_promo && Number(item.promo_nominal) > 0
          ? Number(item.promo_nominal)
          : 0;

      const isGrosir =
        selectedVariasi.harga_grosir > 0 &&
        selectedVariasi.min_grosir > 0 &&
        qtyToAdd >= selectedVariasi.min_grosir;

      const baseVarHarga = isGrosir
        ? Number(selectedVariasi.harga_grosir)
        : Number(selectedVariasi.harga);
      itemToCart.harga = Math.max(0, baseVarHarga - promoDiskon);
      itemToCart.harga_asli = selectedVariasi.harga;
      itemToCart.harga_grosir = selectedVariasi.harga_grosir;
      itemToCart.min_grosir = selectedVariasi.min_grosir;
      itemToCart.promo_nominal = promoDiskon;
    } else {
      const promoDiskon =
        item.is_promo && Number(item.promo_nominal) > 0
          ? Number(item.promo_nominal)
          : 0;
      itemToCart.promo_nominal = promoDiskon;
      const isGrosir =
        item.harga_grosir > 0 &&
        item.min_grosir > 0 &&
        qtyToAdd >= item.min_grosir;
      if (isGrosir) {
        itemToCart.harga = Math.max(0, Number(item.harga_grosir) - promoDiskon);
      }
    }

    const keranjangLama = JSON.parse(localStorage.getItem("keranjang") || "[]");
    const indexBarang = keranjangLama.findIndex(
      (i: any) =>
        i.id === itemToCart.id && i.variasi_id === itemToCart.variasi_id,
    );

    if (indexBarang !== -1) {
      if (keranjangLama[indexBarang].qty + qtyToAdd > itemToCart.stok) {
        setToastMessage({
          teks: `Maaf, stok hanya tersisa ${itemToCart.stok}!`,
          tipe: "error",
        });
        setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
        return;
      }
      keranjangLama[indexBarang].qty += qtyToAdd;
      const newQty = keranjangLama[indexBarang].qty;
      const promoDiskon = Number(itemToCart.promo_nominal || 0);
      if (
        itemToCart.harga_grosir > 0 &&
        itemToCart.min_grosir > 0 &&
        newQty >= itemToCart.min_grosir
      ) {
        keranjangLama[indexBarang].harga = Math.max(
          0,
          Number(itemToCart.harga_grosir) - promoDiskon,
        );
      }
    } else {
      keranjangLama.push({ ...itemToCart, qty: qtyToAdd });
    }

    localStorage.setItem("keranjang", JSON.stringify(keranjangLama));
    window.dispatchEvent(new Event("storage"));

    if (popupItem) setPopupItem(null);

    if (langsungBeli) {
      router.push("/checkout");
    } else {
      setToastMessage({
        teks: `${item.nama_produk} berhasil ditambahkan ke keranjang!`,
        tipe: "sukses",
      });
      setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  const userPointCount = userPoin ? userPoin.poin : 0;
  const totalPoinAkumulasi = userPoin ? userPoin.totalPoin : 0;
  const nextTierLabel = userPoin?.tier?.nextTier || "Platinum VIP";
  const targetPoint =
    nextTierLabel === "Silver Member"
      ? 100
      : nextTierLabel === "Gold Member"
        ? 500
        : 1000;
  const progressPercent =
    userPoin?.tier?.progress ??
    Math.min(Math.round((totalPoinAkumulasi / targetPoint) * 100), 100);

  // Khusus produk promo diskon dan paket bundling pilihan
  const promoCandidates = produk
    .filter((p) => {
      const isAvailable = p.tersedia !== false && p.tersedia !== 0 && p.stok > 0;
      const hasDiscount = p.is_promo || (p.promo_nominal && p.promo_nominal > 0);
      const isBundle = p.is_bundle === true || p.is_bundle === 1;
      return isAvailable && (hasDiscount || isBundle);
    })
    .sort((a, b) => {
      // Prioritaskan paket bundling dan diskon tertinggi
      if (a.is_bundle && !b.is_bundle) return -1;
      if (!a.is_bundle && b.is_bundle) return 1;
      return (b.promo_nominal || 0) - (a.promo_nominal || 0);
    });

  const promoDiskonCount = promoCandidates.filter(
    (p) => !p.is_bundle && (p.is_promo || p.promo_nominal > 0),
  ).length;
  const bundleAktifCount = promoCandidates.filter(
    (p) => p.is_bundle === true || p.is_bundle === 1,
  ).length;

  const produkPromoList =
    promoCandidates.length > 0
      ? promoCandidates
      : produk.filter((p) => p.tersedia !== false && p.stok > 0).slice(0, 9);

  // Total Notifikasi aktif (Pesanan yang berjalan + promo aktif)
  const totalNotifCount = pesananAktif.length + (produkPromoList.length > 0 ? 1 : 0);

  return (
    <div className="flex flex-col w-full space-y-4 font-sans">
      {/* Toast Alert */}
      {toastMessage.teks && (
        <div className="fixed top-4 left-4 right-4 z-50 max-w-sm mx-auto flex items-center gap-2 p-3.5 rounded-2xl shadow-xl bg-surface-container-lowest border border-surface-container-high animate-in fade-in slide-in-from-top-2">
          <span
            className={`material-symbols-outlined text-[20px] ${
              toastMessage.tipe === "sukses" ? "text-secondary" : "text-error"
            }`}
          >
            {toastMessage.tipe === "sukses" ? "check_circle" : "error"}
          </span>
          <span className="text-body-sm font-semibold text-on-surface">
            {toastMessage.teks}
          </span>
        </div>
      )}

      {/* 1. Header & Location */}
      <section className="pt-2 bg-surface">
        {/* Banner Toko Tutup Sementara */}
        {!isTokoBuka && (
          <div className="mb-3 p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 shadow-sm flex items-center gap-3 animate-in fade-in">
            <span className="material-symbols-outlined text-[28px] text-red-600 shrink-0">
              storefront
            </span>
            <div className="flex-1 min-w-0">
              <p className="text-xs sm:text-sm font-extrabold text-red-800 leading-tight">
                Toko AlfaShop Sedang Tutup Sementara
              </p>
              <p className="text-[11px] text-red-700/90 mt-0.5 leading-snug">
                Admin sedang menutup operasional toko. Anda tetap dapat menjelajahi katalog sembako &amp; promo, namun pemesanan &amp; checkout sedang dinonaktifkan sementara.
              </p>
            </div>
          </div>
        )}
        <div className="flex items-center justify-between py-2 px-3.5 rounded-2xl bg-surface-container-low mb-3 shadow-sm border border-surface-container-high/40">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="material-symbols-outlined text-primary-container text-[22px] shrink-0"
              style={{ fontVariationSettings: "'FILL' 1" }}
            >
              near_me
            </span>
            <div className="flex flex-col min-w-0">
              <div className="flex items-center gap-1">
                <span className="text-[11px] text-on-surface-variant">
                  Dikirim dari:
                </span>
                <span className="text-label-sm text-on-surface font-bold truncate">
                  {storeName}
                </span>
              </div>
              <div className="flex items-center gap-1.5">
                <span
                  className={`w-1.5 h-1.5 rounded-full inline-block ${
                    isTokoBuka ? "bg-secondary" : "bg-error"
                  }`}
                ></span>
                <span
                  className={`text-[11px] font-semibold ${
                    isTokoBuka ? "text-secondary" : "text-error"
                  }`}
                >
                  {isTokoBuka
                    ? "Toko Buka (Siap Antar Kilat)"
                    : "Toko Tutup Sementara"}
                </span>
              </div>
            </div>
          </div>
          {/* Tombol Notifikasi & Pelacakan (Pengganti Fitur Lokasi) */}
          <button
            type="button"
            onClick={() => setShowNotifModal(true)}
            className="relative flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-primary-container/10 hover:bg-primary-container/20 text-primary-container text-xs font-bold transition-all active:scale-95 group border border-primary-container/25 shadow-xs shrink-0 cursor-pointer"
            aria-label="Pusat Notifikasi dan Pelacakan Pesanan"
          >
            <div className="relative flex items-center justify-center">
              <span className="material-symbols-outlined text-[19px] transition-transform group-hover:rotate-12">
                notifications
              </span>
              {totalNotifCount > 0 && (
                <span className="absolute -top-1.5 -right-1.5 flex h-4 min-w-[16px] px-1 items-center justify-center rounded-full bg-red-600 text-[9px] font-black text-white shadow-sm ring-1 ring-white animate-bounce">
                  {totalNotifCount}
                </span>
              )}
            </div>
            <span className="text-[12px] font-bold">Notif</span>
            {pesananAktif.length > 0 && (
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
              </span>
            )}
          </button>
        </div>

        {/* User Greeting & Member Tier */}
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <img
              src="/logo.png"
              alt="AlfaShop"
              className="w-12 h-12 object-contain drop-shadow-sm shrink-0"
            />
            <div>
              <h2 className="text-base sm:text-lg font-bold text-on-surface flex items-center gap-1">
                Halo, {namaPengguna}
                <span className="text-[18px]">👋</span>
              </h2>
              <div className="flex items-center gap-1.5 mt-0.5">
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-highest text-on-surface text-[11px] font-bold flex items-center gap-1 border border-surface-container-high/60">
                  <span
                    className="material-symbols-outlined text-[13px] text-tertiary"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    shield_with_heart
                  </span>
                  {userPoin?.tier?.nama || userPoin?.tier?.nama_tier || "Bronze Member"}
                </span>
                <span className="text-[11px] text-secondary font-bold flex items-center gap-0.5">
                  <span className="material-symbols-outlined text-[13px]">
                    verified
                  </span>
                  Pelanggan Resmi
                </span>
              </div>
            </div>
          </div>
          <div className="flex items-center gap-1">
            <Link
              href="/poin"
              className="w-10 h-10 rounded-2xl bg-surface-container flex items-center justify-center text-on-surface shadow-sm active:scale-95 transition-transform hover:bg-surface-container-high"
              title="AlfaPoin & Reward"
            >
              <span
                className="material-symbols-outlined text-tertiary text-[22px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                stars
              </span>
            </Link>
          </div>
        </div>

        {/* Universal Search Bar */}
        <div className="mt-3 relative flex items-center gap-2">
          <div className="relative flex-1 flex items-center">
            <span className="material-symbols-outlined absolute left-3.5 text-on-surface-variant text-[20px]">
              search
            </span>
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Cari beras, minyak, gula, mie instan..."
              className="w-full h-11 pl-11 pr-4 bg-surface-container-low rounded-2xl text-on-surface text-body-md placeholder:text-on-surface-variant/60 focus:outline-none focus:bg-surface-container-lowest focus:ring-1 focus:ring-primary-container transition-all border border-surface-container-high/60"
            />
            {searchQuery && (
              <button
                onClick={() => setSearchQuery("")}
                className="absolute right-3 text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[18px]">
                  close
                </span>
              </button>
            )}
          </div>
        </div>
      </section>

      {/* 2. AlfaClub Points Card */}
      <section className="mt-2">
        <div className="w-full bg-gradient-to-br from-[#161d2d] via-[#242f44] to-[#1a2233] text-on-tertiary rounded-3xl p-5 shadow-lg border border-white/10 relative overflow-hidden">
          <div className="absolute -right-8 -top-8 w-36 h-36 rounded-full bg-primary-container/20 blur-2xl pointer-events-none"></div>
          <div className="relative z-10">
            <div className="flex items-start justify-between">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-white/10 backdrop-blur-sm flex items-center justify-center">
                  <span
                    className="material-symbols-outlined text-tertiary-fixed text-[24px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    stars
                  </span>
                </div>
                <div>
                  <p className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">
                    AlfaClub Privilege
                  </p>
                  <h3 className="text-xl sm:text-2xl font-extrabold leading-none text-white mt-0.5">
                    {userPointCount.toLocaleString("id-ID")}{" "}
                    <span className="text-[13px] font-normal text-white/80">AlfaPoin</span>
                  </h3>
                </div>
              </div>
              <Link
                href="/poin"
                className="px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/20 text-white text-xs font-bold shadow-sm active:scale-95 transition-all flex items-center gap-1"
              >
                <span className="material-symbols-outlined text-[16px]">
                  redeem
                </span>
                Tukar Voucher
              </Link>
            </div>

            {/* Tier Progress */}
            <div className="mt-4">
              <div className="flex justify-between items-center text-[11px] mb-1.5 text-white/90">
                <span>
                  {userPoin?.tier?.nextTier ? (
                    <>Target Menuju <strong>{nextTierLabel} 👑</strong></>
                  ) : (
                    <>Level Tertinggi: <strong>Platinum VIP 💎</strong></>
                  )}
                </span>
                <span className="font-bold">
                  {totalPoinAkumulasi} / {targetPoint} Poin
                </span>
              </div>
              <div className="w-full h-2 rounded-full bg-white/15 overflow-hidden">
                <div
                  className="h-full rounded-full bg-tertiary transition-all duration-500"
                  style={{ width: `${progressPercent}%` }}
                ></div>
              </div>
            </div>

            {/* Rule highlight */}
            <div className="mt-3 pt-2.5 flex items-center justify-between border-t border-white/10 text-[11px]">
              <span className="text-white/80 flex items-center gap-1">
                <span className="material-symbols-outlined text-[15px] text-tertiary-fixed">
                  savings
                </span>
                Belanja website min. Rp 25.000 → +10 Poin (1 Poin = Rp 20)
              </span>
              <Link href="/poin" className="text-primary-fixed font-bold hover:underline">
                Katalog Reward →
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 3. Produk Promo Spesial (Diskon & Bundling Hemat) dengan Banner sebagai Background */}
      <section id="promo-spesial" className="mt-3 relative rounded-3xl overflow-hidden p-4 sm:p-5 shadow-xl border border-white/20">
        {/* Banner Background Image with Gradient Overlay */}
        <div className="absolute inset-0 z-0">
          <img
            src={banners[bannerIdx]?.gambar_url || banners[bannerIdx]?.gambar || "/hero-banner.jpg"}
            alt="Promo Banner Background"
            className="w-full h-full object-cover transition-all duration-700 filter brightness-[0.55] contrast-[1.1]"
            onError={(e) => {
              const target = e.currentTarget;
              if (!target.src.includes("hero-banner.jpg")) {
                target.src = "/hero-banner.jpg";
              }
            }}
          />
          {/* Dark gradient overlay for contrast and depth */}
          <div className="absolute inset-0 bg-gradient-to-t from-black/85 via-black/45 to-black/30 backdrop-blur-[1px]"></div>
          <div className="absolute inset-0 bg-gradient-to-r from-red-950/40 via-transparent to-black/30"></div>
        </div>

        {/* Content on top of banner */}
        <div className="relative z-10 flex flex-col gap-3.5">
          {/* Header */}
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <div className="w-10 h-10 rounded-2xl bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-center text-amber-300 shadow-md">
                <span className="material-symbols-outlined text-[24px]">
                  local_fire_department
                </span>
              </div>
              <div>
                <h3 className="text-base sm:text-lg font-black text-white leading-tight drop-shadow-md flex items-center gap-2">
                  {banners[bannerIdx]?.judul || "Promo Pilihan Spesial"}
                </h3>
                <p className="text-[11px] sm:text-xs text-white/85 font-medium drop-shadow">
                  {promoDiskonCount} Produk Diskon Spesial &amp; {bundleAktifCount} Paket Bundling Hemat
                </p>
                {banners[bannerIdx]?.link_url && (
                  <Link
                    href={banners[bannerIdx].link_url}
                    target={banners[bannerIdx].link_url.startsWith("http") ? "_blank" : undefined}
                    className="inline-flex items-center gap-1 mt-1.5 text-[11px] font-bold text-amber-300 hover:text-amber-200 underline underline-offset-2"
                  >
                    <span>Buka Tautan Promo</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </Link>
                )}
              </div>
            </div>
            <div className="flex items-center gap-2">
              {banners.length > 1 && (
                <div className="hidden sm:flex items-center gap-1 bg-black/30 backdrop-blur-md px-2 py-1 rounded-full border border-white/20">
                  {banners.map((_, i) => (
                    <button
                      key={i}
                      type="button"
                      onClick={() => setBannerIdx(i)}
                      className={`h-1.5 rounded-full transition-all ${
                        bannerIdx === i ? "w-4 bg-white" : "w-1.5 bg-white/40"
                      }`}
                    />
                  ))}
                </div>
              )}
              <span className="text-[11px] text-white font-extrabold bg-white/20 backdrop-blur-md border border-white/30 px-3 py-1 rounded-full shadow-sm">
                {produkPromoList.length} Pilihan
              </span>
            </div>
          </div>

          {produkPromoList.length > 0 ? (
            <div className="flex gap-3 overflow-x-auto py-2 snap-x scrollbar-none">
              {produkPromoList.map((item) => {
                const adaDiskon = item.is_promo && item.promo_nominal > 0;
                const grosirPrice =
                  item.harga_grosir ||
                  item.variasi?.find((v: any) => v.harga_grosir > 0)?.harga_grosir;
                const minGrosir =
                  item.min_grosir ||
                  item.variasi?.find((v: any) => v.min_grosir > 0)?.min_grosir;

                return (
                  <div
                    key={item.id}
                    className="snap-start shrink-0 w-[175px] sm:w-[195px] rounded-2xl bg-white/80 hover:bg-white/90 backdrop-blur-md border border-white/60 shadow-lg hover:shadow-2xl hover:-translate-y-1 transition-all flex flex-col justify-between p-3 group relative"
                  >
                    {/* Badge Promo / Diskon */}
                    <div className="absolute top-2.5 left-2.5 z-10 flex flex-col gap-1 items-start pointer-events-none">
                      {item.is_bundle ? (
                        <span className="bg-purple-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[12px]">
                            package_2
                          </span>
                          Paket Bundling
                        </span>
                      ) : adaDiskon ? (
                        <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md flex items-center gap-0.5">
                          <span className="material-symbols-outlined text-[11px]">
                            local_fire_department
                          </span>
                          -Rp {Number(item.promo_nominal).toLocaleString("id-ID")}
                        </span>
                      ) : grosirPrice ? (
                        <span className="bg-emerald-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-md">
                          Grosir {minGrosir ? `${minGrosir}+` : "Hemat"}
                        </span>
                      ) : (
                        <span className="bg-red-600 text-white text-[10px] font-bold px-2 py-0.5 rounded-full shadow-md">
                          Promo
                        </span>
                      )}
                    </div>

                    {/* Thumbnail Gambar Produk */}
                    <div className="relative aspect-square w-full rounded-xl bg-white/70 backdrop-blur-sm overflow-hidden mb-2.5 p-1 border border-white/50 shadow-inner">
                      <Link
                        href={`/produk/${item.id}`}
                        className="block w-full h-full rounded-lg overflow-hidden"
                      >
                        <img
                          src={item.gambar_url || item.gambar || "/sembako.png"}
                          alt={item.nama_produk}
                          className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                          onError={(e) => {
                            const target = e.currentTarget;
                            if (!target.src.includes("sembako.png")) {
                              target.src = "/sembako.png";
                            }
                          }}
                        />
                      </Link>
                    </div>

                    {/* Info Produk */}
                    <div className="flex flex-col gap-1 flex-1 justify-between">
                      <div>
                        <Link href={`/produk/${item.id}`}>
                          <h4 className="text-xs font-bold text-gray-900 line-clamp-2 hover:text-red-700 transition-colors leading-snug">
                            {item.nama_produk}
                          </h4>
                        </Link>
                        {item.satuan && (
                          <span className="text-[10px] text-gray-600 font-medium">
                            Satuan: {item.satuan}
                          </span>
                        )}
                      </div>

                      {/* Harga Promo */}
                      <div className="mt-2 pt-1">
                        {adaDiskon && item.harga_asli && (
                          <div className="text-[10px] text-gray-500 line-through leading-none font-medium">
                            Rp {Number(item.harga_asli).toLocaleString("id-ID")}
                          </div>
                        )}
                        <div className="text-sm sm:text-base font-black text-red-600">
                          Rp {Number(item.harga).toLocaleString("id-ID")}
                        </div>
                        {grosirPrice && (
                          <div className="text-[10px] text-emerald-700 font-bold mt-0.5">
                            Grosir: Rp {Number(grosirPrice).toLocaleString("id-ID")}
                          </div>
                        )}
                      </div>

                      {/* Tombol Tambah ke Keranjang */}
                      <div className="mt-2 pt-2 border-t border-gray-200/80 flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => {
                            if (item.variasi && item.variasi.length > 0) {
                              setPopupItem(item);
                              setSelectedVariasi(item.variasi[0] || null);
                              setQuantity(1);
                            } else {
                              tambahKeKeranjang(false, item);
                            }
                          }}
                          className="w-full h-8 rounded-xl bg-red-600 hover:bg-red-700 text-white text-[11px] font-bold flex items-center justify-center gap-1 shadow-md active:scale-95 transition-all"
                        >
                          <span className="material-symbols-outlined text-[14px]">
                            add_shopping_cart
                          </span>
                          <span>+ Keranjang</span>
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <div className="rounded-2xl p-4 bg-white/20 backdrop-blur-md border border-white/30 flex items-center justify-between shadow-sm">
              <div>
                <span className="text-[10px] bg-amber-400 text-amber-950 px-2 py-0.5 rounded-full font-black">
                  Klaim Kupon
                </span>
                <h4 className="font-bold text-[14px] text-white mt-1">
                  Diskon Khusus Pelanggan Setia
                </h4>
                <p className="text-[11px] text-white/80">
                  Gunakan kode voucher saat checkout untuk hemat lebih banyak!
                </p>
              </div>
              <Link
                href="/poin"
                className="bg-white text-red-700 text-label-sm font-black px-3.5 py-2 rounded-xl active:scale-95 transition-transform shadow-md shrink-0"
              >
                Lihat Voucher
              </Link>
            </div>
          )}
        </div>
      </section>

      {/* 4. Kategori Belanja */}
      <section className="mt-2">
        <h3 className="text-base sm:text-lg font-bold text-on-surface mb-2.5">
          Kategori Belanja
        </h3>
        <div className="flex gap-2 overflow-x-auto pb-1 scrollbar-none">
          {daftarKategori.map((kat) => {
            const isAktif = kategoriAktif === kat.name;
            return (
              <button
                key={kat.name}
                onClick={() => setKategoriAktif(kat.name)}
                className={`flex items-center gap-1.5 px-3.5 py-2 rounded-2xl whitespace-nowrap text-xs sm:text-sm transition-all active:scale-95 ${
                  isAktif
                    ? "bg-primary-container text-on-primary font-bold shadow-sm"
                    : "bg-surface-container-low text-on-surface hover:bg-surface-container font-medium border border-surface-container-high/60"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {kat.icon}
                </span>
                <span>{kat.name}</span>
              </button>
            );
          })}
        </div>
      </section>

      {/* 5. Katalog Produk Grosir & Eceran */}
      <section className="mt-2">
        <div className="flex items-center justify-between mb-3">
          <div>
            <h3 className="text-base sm:text-lg font-bold text-on-surface">
              Katalog Grosir &amp; Eceran
            </h3>
            <p className="text-[12px] text-on-surface-variant">
              Tersedia harga eceran dan harga bertingkat kuantiti
            </p>
          </div>
          <span className="text-[11px] text-secondary font-bold bg-secondary-container/30 px-2.5 py-1 rounded-full border border-secondary/20">
            {produkFilter.length} Produk
          </span>
        </div>

        {produkFilter.length === 0 ? (
          <div className="p-8 text-center bg-surface-container-low rounded-2xl border border-surface-container-high/60">
            <span className="material-symbols-outlined text-[40px] text-on-surface-variant/50">
              inventory_2
            </span>
            <p className="text-body-md font-bold text-on-surface mt-2">
              Produk Tidak Ditemukan
            </p>
            <p className="text-body-sm text-on-surface-variant mt-1">
              Coba gunakan kata kunci pencarian atau kategori lain.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3 sm:gap-4">
            {produkFilter.map((item) => {
              const adaGrosir = item.harga_grosir > 0 && item.min_grosir > 0;
              const habis = item.stok <= 0;

              return (
                <div
                  key={item.id}
                  className="bg-surface-container-lowest rounded-2xl border border-surface-container-high/70 shadow-sm overflow-hidden flex flex-col justify-between hover:shadow-md hover:-translate-y-1 transition-all duration-200 relative group"
                >
                  {/* Image container */}
                  <div className="relative aspect-square w-full bg-surface-container-low overflow-hidden">
                    <Link href={`/produk/${item.id}`} className="block w-full h-full">
                      <img
                        src={item.gambar_url || item.gambar || "/sembako.png"}
                        alt={item.nama_produk}
                        className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes("sembako.png")) {
                            target.src = "/sembako.png";
                          }
                        }}
                      />
                    </Link>

                    {/* Grosir Badge */}
                    {adaGrosir && (
                      <span className="absolute top-2 left-2 bg-secondary text-on-secondary text-[10px] font-extrabold px-2 py-0.5 rounded-full shadow-sm">
                        Grosir {item.min_grosir}+
                      </span>
                    )}

                    {habis && (
                      <div className="absolute inset-0 bg-on-surface/60 backdrop-blur-[1px] flex items-center justify-center">
                        <span className="bg-error text-on-error text-[11px] font-bold px-2.5 py-1 rounded-full">
                          Stok Habis
                        </span>
                      </div>
                    )}
                  </div>

                  {/* Details */}
                  <div className="p-3 sm:p-3.5 flex flex-col flex-1 justify-between">
                    <div>
                      <span className="text-[10px] text-on-surface-variant font-medium">
                        {item.kategori || "Sembako"}
                      </span>
                      <Link href={`/produk/${item.id}`}>
                        <h4 className="text-xs sm:text-sm font-bold text-on-surface line-clamp-2 leading-tight hover:text-primary-container transition-colors mt-0.5">
                          {item.nama_produk}
                        </h4>
                      </Link>
                    </div>

                    <div className="mt-2.5 pt-2 border-t border-surface-container-high/60">
                      {/* Price Section */}
                      <div className="flex flex-col">
                        <span className="text-sm sm:text-base font-extrabold text-primary-container leading-none">
                          Rp {Number(item.harga).toLocaleString("id-ID")}
                        </span>
                        {adaGrosir && (
                          <span className="text-[10px] text-secondary font-bold mt-1">
                            Beli {item.min_grosir}+ @ Rp{" "}
                            {Number(item.harga_grosir).toLocaleString("id-ID")}
                          </span>
                        )}
                      </div>

                      {/* Action */}
                      <div className="mt-2.5 flex items-center gap-1.5">
                        <Link
                          href={`/produk/${item.id}`}
                          className="flex-1 h-8 rounded-xl bg-surface-container text-on-surface text-xs font-semibold flex items-center justify-center hover:bg-surface-container-high transition-colors"
                        >
                          Detail
                        </Link>
                        <button
                          disabled={habis || !isTokoBuka}
                          onClick={() => {
                            if (item.variasi && item.variasi.length > 0) {
                              setPopupItem(item);
                              setSelectedVariasi(item.variasi[0]);
                              setQuantity(1);
                            } else {
                              tambahKeKeranjang(false, item);
                            }
                          }}
                          className="w-8 h-8 rounded-xl bg-primary-container text-on-primary flex items-center justify-center shadow-sm active:scale-95 transition-transform disabled:opacity-40 hover:bg-primary-fixed"
                          title="Tambah ke Keranjang"
                        >
                          <span className="material-symbols-outlined text-[18px]">
                            add_shopping_cart
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Modal Variasi / Jumlah */}
      {popupItem && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl flex flex-col gap-4">
            <div className="flex items-start justify-between pb-2 border-b border-surface-container-high">
              <div className="flex items-center gap-3">
                <img
                  src={popupItem.gambar_url || popupItem.gambar || "/sembako.png"}
                  alt={popupItem.nama_produk}
                  className="w-14 h-14 rounded-xl object-cover bg-surface-container"
                  onError={(e) => {
                    const target = e.currentTarget;
                    if (!target.src.includes("sembako.png")) {
                      target.src = "/sembako.png";
                    }
                  }}
                />
                <div>
                  <h4 className="font-bold text-on-surface text-[14px]">
                    {popupItem.nama_produk}
                  </h4>
                  <span className="text-primary-container font-extrabold text-[15px]">
                    Rp{" "}
                    {Math.max(
                      0,
                      (selectedVariasi?.harga || popupItem.harga) -
                        (selectedVariasi && popupItem.is_promo && popupItem.promo_nominal > 0
                          ? Number(popupItem.promo_nominal)
                          : 0),
                    ).toLocaleString("id-ID")}
                  </span>
                </div>
              </div>
              <button
                onClick={() => setPopupItem(null)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[22px]">
                  close
                </span>
              </button>
            </div>

            {popupItem.variasi && popupItem.variasi.length > 0 && (
              <div className="flex flex-col gap-1.5">
                <label className="text-[12px] font-bold text-on-surface">
                  Pilih Varian
                </label>
                <div className="flex flex-wrap gap-2">
                  {popupItem.variasi.map((v: any) => {
                    const isSelected = selectedVariasi?.id === v.id;
                    return (
                      <button
                        key={v.id}
                        onClick={() => setSelectedVariasi(v)}
                        className={`px-3 py-1.5 rounded-xl text-label-sm border transition-all ${
                          isSelected
                            ? "bg-primary-container text-on-primary border-primary-container font-bold"
                            : "bg-surface-container-low text-on-surface border-surface-container-high"
                        }`}
                      >
                        {v.nama_variasi} - Rp {Number(v.harga).toLocaleString("id-ID")}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Quantity */}
            <div className="flex items-center justify-between py-2">
              <span className="text-[13px] font-bold text-on-surface">
                Jumlah Pembelian
              </span>
              <div className="flex items-center gap-3">
                <button
                  onClick={() => setQuantity(Math.max(1, quantity - 1))}
                  className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    remove
                  </span>
                </button>
                <span className="font-bold text-on-surface text-[15px] min-w-[24px] text-center">
                  {quantity}
                </span>
                <button
                  onClick={() => {
                    const maxStok = Number(selectedVariasi?.stok ?? popupItem.stok ?? 999);
                    setQuantity(Math.min(Math.max(1, maxStok), quantity + 1));
                  }}
                  className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface active:scale-95"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    add
                  </span>
                </button>
              </div>
            </div>

            <div className="flex gap-2.5 pt-2">
              <button
                onClick={() => tambahKeKeranjang(false)}
                className="flex-1 h-12 rounded-xl bg-surface-container border border-surface-container-high text-on-surface font-bold text-label-md flex items-center justify-center gap-1.5"
              >
                <span className="material-symbols-outlined text-[20px]">
                  add_shopping_cart
                </span>
                Masuk Keranjang
              </button>
              <button
                onClick={() => tambahKeKeranjang(true)}
                className="flex-1 h-12 rounded-xl bg-primary-container text-on-primary font-bold text-label-md flex items-center justify-center gap-1.5 shadow-sm"
              >
                Beli Sekarang
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL NOTIFIKASI & PELACAKAN PESANAN */}
      {showNotifModal && (
        <div
          className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in duration-200"
          onClick={() => setShowNotifModal(false)}
        >
          <div
            className="w-full max-w-lg bg-surface rounded-t-3xl sm:rounded-3xl shadow-2xl border border-surface-container-high/60 max-h-[90vh] flex flex-col overflow-hidden animate-in slide-in-from-bottom-4 duration-300"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header Modal */}
            <div className="p-4 sm:p-5 border-b border-surface-container-high/60 flex items-center justify-between bg-surface-container-low/70">
              <div className="flex items-center gap-2.5">
                <div className="w-10 h-10 rounded-2xl bg-primary-container/15 text-primary-container flex items-center justify-center shadow-xs">
                  <span className="material-symbols-outlined text-[22px]">
                    notifications_active
                  </span>
                </div>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-on-surface leading-tight">
                    Notifikasi &amp; Pelacakan
                  </h3>
                  <p className="text-[11px] text-on-surface-variant">
                    Diskon sembako aktif &amp; pelacakan status pesanan belanja
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowNotifModal(false)}
                className="w-9 h-9 rounded-full flex items-center justify-center text-on-surface-variant hover:bg-surface-container transition-colors active:scale-95 cursor-pointer"
                aria-label="Tutup"
              >
                <span className="material-symbols-outlined text-[20px]">
                  close
                </span>
              </button>
            </div>

            {/* Filter Tabs */}
            <div className="flex items-center px-4 pt-3 pb-2 gap-2 border-b border-surface-container-high/40 overflow-x-auto scrollbar-none bg-surface">
              <button
                type="button"
                onClick={() => setNotifTab("semua")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold transition-all shrink-0 cursor-pointer ${
                  notifTab === "semua"
                    ? "bg-primary-container text-on-primary shadow-xs"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                Semua ({totalNotifCount})
              </button>
              <button
                type="button"
                onClick={() => setNotifTab("pesanan")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  notifTab === "pesanan"
                    ? "bg-primary-container text-on-primary shadow-xs"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                <span>🚚 Lacak Pesanan</span>
                {pesananAktif.length > 0 && (
                  <span className="px-1.5 py-0.2 bg-emerald-500 text-white text-[10px] rounded-full">
                    {pesananAktif.length}
                  </span>
                )}
              </button>
              <button
                type="button"
                onClick={() => setNotifTab("promo")}
                className={`px-3.5 py-1.5 rounded-full text-xs font-bold flex items-center gap-1.5 transition-all shrink-0 cursor-pointer ${
                  notifTab === "promo"
                    ? "bg-primary-container text-on-primary shadow-xs"
                    : "bg-surface-container-low text-on-surface-variant hover:bg-surface-container"
                }`}
              >
                <span>🔥 Promo &amp; Diskon</span>
                <span className="px-1.5 py-0.2 bg-red-600 text-white text-[10px] rounded-full">
                  {produkPromoList.length}
                </span>
              </button>
            </div>

            {/* Modal Body */}
            <div className="flex-1 overflow-y-auto p-4 sm:p-5 space-y-4">
              {/* TAB 1: PELACAKAN PESANAN */}
              {(notifTab === "semua" || notifTab === "pesanan") && (
                <div className="space-y-3">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-primary-container">
                        local_shipping
                      </span>
                      Pelacakan Lokasi Pesanan
                    </h4>
                    {pesananAktif.length > 0 && (
                      <span className="text-[11px] font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-full border border-emerald-200">
                        {pesananAktif.length} Pesanan Aktif
                      </span>
                    )}
                  </div>

                  {pesananAktif.length > 0 ? (
                    pesananAktif.map((order) => {
                      const st = (order.status || "").toLowerCase();
                      const isDikirim = st.includes("kirim");
                      const isSiapDiambil = st.includes("siap") || st.includes("ambil");
                      const orderNum = `#ORD-${String(order.id).padStart(4, "0")}`;

                      return (
                        <div
                          key={order.id}
                          className="p-4 rounded-2xl bg-surface-container-lowest border-2 border-primary-container/30 shadow-md flex flex-col gap-3 relative overflow-hidden"
                        >
                          {/* Status Header */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="relative flex h-3 w-3">
                                <span
                                  className={`animate-ping absolute inline-flex h-full w-full rounded-full opacity-75 ${
                                    isDikirim ? "bg-emerald-400" : isSiapDiambil ? "bg-teal-400" : "bg-amber-400"
                                  }`}
                                ></span>
                                <span
                                  className={`relative inline-flex rounded-full h-3 w-3 ${
                                    isDikirim ? "bg-emerald-500" : isSiapDiambil ? "bg-teal-500" : "bg-amber-500"
                                  }`}
                                ></span>
                              </span>
                              <div>
                                <span className="text-xs sm:text-sm font-extrabold text-on-surface">
                                  {isDikirim
                                    ? "Kurir Sedang Mengantar Pesanan"
                                    : isSiapDiambil
                                    ? "Pesanan Siap Diambil di Toko"
                                    : "Pesanan Sedang Dipersiapkan Toko"}
                                </span>
                                <p className="text-[10px] text-on-surface-variant">
                                  Estimasi: Siap Antar Kilat 30 Menit
                                </p>
                              </div>
                            </div>
                            <span className="text-xs font-black bg-surface-container px-2 py-0.5 rounded-lg text-on-surface">
                              {orderNum}
                            </span>
                          </div>

                          {/* Lokasi & Rute */}
                          <div className="rounded-xl bg-surface-container-low/70 p-2.5 text-xs flex flex-col gap-1.5 border border-surface-container-high/50">
                            <div className="flex items-center gap-1.5 text-on-surface font-medium">
                              <span className="material-symbols-outlined text-[16px] text-primary-container shrink-0">
                                store
                              </span>
                              <span className="text-[11px] truncate">
                                Dari: <strong>AlfaShop</strong>
                              </span>
                            </div>
                            <div className="flex items-start gap-1.5 text-on-surface font-medium">
                              <span className="material-symbols-outlined text-[16px] text-red-600 shrink-0 mt-0.5">
                                location_on
                              </span>
                              <span className="text-[11px] line-clamp-2">
                                Tujuan: <strong>{order.alamat || "Alamat Pengiriman Terdaftar"}</strong>
                              </span>
                            </div>
                          </div>

                          {/* Detail Belanja Singkat */}
                          <div className="flex items-center justify-between text-xs pt-1 border-t border-surface-container-high/40">
                            <span className="text-on-surface-variant font-medium">
                              Total Belanja:
                            </span>
                            <span className="text-sm font-black text-primary-container">
                              Rp {Number(order.total_harga).toLocaleString("id-ID")}
                            </span>
                          </div>

                          {/* Action Button: Lacak Lokasi Produk */}
                          <div className="flex gap-2">
                            <Link
                              href={`/riwayat/${order.id}`}
                              onClick={() => setShowNotifModal(false)}
                              className="flex-1 py-2.5 px-3 rounded-xl bg-primary-container text-on-primary text-xs font-bold flex items-center justify-center gap-1.5 shadow-sm active:scale-95 transition-all hover:bg-primary-fixed"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                map
                              </span>
                              <span>Lacak Lokasi Kurir Real-Time</span>
                              <span className="material-symbols-outlined text-[14px]">
                                arrow_forward
                              </span>
                            </Link>
                          </div>
                        </div>
                      );
                    })
                  ) : (
                    <div className="p-4 rounded-2xl bg-surface-container-low/50 border border-surface-container-high/40 text-center flex flex-col items-center gap-2">
                      <div className="w-10 h-10 rounded-full bg-surface-container flex items-center justify-center text-on-surface-variant">
                        <span className="material-symbols-outlined text-[20px]">
                          moped
                        </span>
                      </div>
                      <p className="text-xs font-semibold text-on-surface">
                        Tidak ada pesanan yang sedang diantar saat ini
                      </p>
                      <p className="text-[11px] text-on-surface-variant max-w-xs">
                        {pesananTerakhir
                          ? `Pesanan terakhir Anda (#ORD-${String(pesananTerakhir.id).padStart(4, "0")}) berstatus ${pesananTerakhir.status}.`
                          : "Pesan sembako sekarang dan pantau pergerakan kurir secara real-time di sini."}
                      </p>
                      <Link
                        href="/riwayat"
                        onClick={() => setShowNotifModal(false)}
                        className="text-xs text-primary-container font-bold hover:underline mt-1"
                      >
                        Buka Riwayat Semua Transaksi →
                      </Link>
                    </div>
                  )}
                </div>
              )}

              {/* TAB 2: PROMO & DISKON */}
              {(notifTab === "semua" || notifTab === "promo") && (
                <div className="space-y-3 pt-2">
                  <div className="flex items-center justify-between">
                    <h4 className="text-xs font-bold text-on-surface uppercase tracking-wider flex items-center gap-1.5">
                      <span className="material-symbols-outlined text-[16px] text-red-600">
                        local_fire_department
                      </span>
                      Promo &amp; Diskon Spesial
                    </h4>
                    <span className="text-[11px] font-bold text-red-700 bg-red-50 px-2 py-0.5 rounded-full border border-red-200">
                      {produkPromoList.length} Promo Aktif
                    </span>
                  </div>

                  {/* Banner Notifikasi Promo */}
                  <div className="p-3.5 rounded-2xl bg-gradient-to-r from-red-600 to-rose-700 text-white shadow-md flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2.5">
                      <span className="material-symbols-outlined text-[28px] text-amber-300 shrink-0">
                        campaign
                      </span>
                      <div>
                        <p className="text-xs sm:text-sm font-black leading-tight">
                          Diskon Spesial {promoDiskonCount} Sembako &amp; {bundleAktifCount} Paket Bundling!
                        </p>
                        <p className="text-[10px] text-white/85">
                          Harga hemat spesial pelanggan setia AlfaShop
                        </p>
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifModal(false);
                        const el = document.getElementById("promo-spesial");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="px-3 py-1.5 rounded-xl bg-white text-red-700 text-[11px] font-black shrink-0 active:scale-95 transition-all shadow-sm cursor-pointer"
                    >
                      Lihat Promo
                    </button>
                  </div>

                  {/* Daftar Produk Diskon */}
                  <div className="space-y-2">
                    {produkPromoList.slice(0, 5).map((item) => {
                      const adaDiskon = item.is_promo && item.promo_nominal > 0;
                      return (
                        <div
                          key={item.id}
                          className="p-2.5 rounded-xl bg-surface-container-lowest border border-surface-container-high/60 flex items-center gap-3 hover:bg-surface-container-low transition-colors"
                        >
                          <img
                            src={item.gambar_url || item.gambar || "/sembako.png"}
                            alt={item.nama_produk}
                            className="w-12 h-12 rounded-lg object-cover bg-surface-container shrink-0"
                            onError={(e) => {
                              const t = e.currentTarget;
                              if (!t.src.includes("sembako.png")) t.src = "/sembako.png";
                            }}
                          />
                          <div className="flex-1 min-w-0">
                            <div className="flex items-center gap-1.5">
                              {item.is_bundle ? (
                                <span className="bg-purple-600 text-white text-[9px] font-black px-1.5 py-0.2 rounded">
                                  Bundling
                                </span>
                              ) : adaDiskon ? (
                                <span className="bg-red-600 text-white text-[9px] font-black px-1.5 py-0.2 rounded">
                                  -Rp {Number(item.promo_nominal).toLocaleString("id-ID")}
                                </span>
                              ) : null}
                              <h5 className="text-xs font-bold text-on-surface truncate">
                                {item.nama_produk}
                              </h5>
                            </div>
                            <div className="flex items-baseline gap-2 mt-0.5">
                              {adaDiskon && item.harga_asli && (
                                <span className="text-[10px] text-on-surface-variant line-through">
                                  Rp {Number(item.harga_asli).toLocaleString("id-ID")}
                                </span>
                              )}
                              <span className="text-xs font-extrabold text-red-600">
                                Rp {Number(item.harga).toLocaleString("id-ID")}
                              </span>
                            </div>
                          </div>
                          <button
                            type="button"
                            onClick={() => {
                              setShowNotifModal(false);
                              if (item.variasi && item.variasi.length > 0) {
                                setPopupItem(item);
                                setSelectedVariasi(item.variasi[0] || null);
                                setQuantity(1);
                              } else {
                                tambahKeKeranjang(false, item);
                              }
                            }}
                            className="w-8 h-8 rounded-lg bg-primary-container text-on-primary flex items-center justify-center shrink-0 active:scale-95 transition-all shadow-xs cursor-pointer"
                            title="+ Keranjang"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              add_shopping_cart
                            </span>
                          </button>
                        </div>
                      );
                    })}
                  </div>

                  {produkPromoList.length > 5 && (
                    <button
                      type="button"
                      onClick={() => {
                        setShowNotifModal(false);
                        const el = document.getElementById("promo-spesial");
                        if (el) el.scrollIntoView({ behavior: "smooth" });
                      }}
                      className="w-full py-2 text-center text-xs text-primary-container font-bold hover:underline cursor-pointer"
                    >
                      Lihat Semua {produkPromoList.length} Produk Promo &amp; Bundling →
                    </button>
                  )}
                </div>
              )}
            </div>

            {/* Modal Footer */}
            <div className="p-3 bg-surface-container-low border-t border-surface-container-high/60 flex items-center justify-between">
              <span className="text-[11px] text-on-surface-variant">
                AlfaShop Delivery Kilat Banyuwangi
              </span>
              <button
                type="button"
                onClick={() => setShowNotifModal(false)}
                className="px-4 py-1.5 rounded-xl bg-surface-container-high text-on-surface text-xs font-bold hover:bg-surface-container-highest transition-colors cursor-pointer"
              >
                Tutup
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
