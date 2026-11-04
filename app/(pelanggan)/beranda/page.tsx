"use client";
import { useState, useEffect, useCallback } from "react";
import {
  Search,
  ShoppingBag,
  PackageOpen,
  X,
  CheckCircle2,
  ShoppingCart,
  Store,
  AlertCircle,
  Bell,
  ArrowRight,
  Grid3x3,
  Coffee,
  Cookie,
  Package,
  Sparkles,
  Shirt,
  Smartphone,
  Plus,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function DashboardPelanggan() {
  const router = useRouter();
  const [produk, setProduk] = useState<any[]>([]);
  const [produkFilter, setProdukFilter] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  const [isTokoBuka, setIsTokoBuka] = useState(true);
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
  const [namaPengguna, setNamaPengguna] = useState("Retailer");

  const daftarKategori = [
    "Semua",
    "Beras & Sembako",
    "Minuman",
    "Makanan Ringan",
    "Mie & Instan",
    "Sabun & Deterjen",
    "Bumbu Dapur",
    "Lainnya",
  ];

  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (!userLoggedIn) {
      router.replace("/login");
      return;
    }

    try {
      const userData = JSON.parse(userLoggedIn);
      if (userData && userData.name) {
        // Ambil nama depan saja atau nama lengkap
        setNamaPengguna(userData.name);
      }
    } catch (e) {
      console.error(e);
    }

    const loadData = async () => {
      try {
        const [resProduk, resPengaturan, resBanner] = await Promise.all([
          fetch("/api/produk"),
          fetch("/api/pengaturan"),
          fetch("/api/banner"),
        ]);

        const dataProduk = await resProduk.json();
        const dataPengaturan = await resPengaturan.json();
        const dataBanner = await resBanner.json();

        const validProduk = Array.isArray(dataProduk) ? dataProduk : [];
        setProduk(validProduk);
        setProdukFilter(validProduk);
        setIsTokoBuka(dataPengaturan?.isOpen ?? true);
        setBanners(Array.isArray(dataBanner) ? dataBanner : []);

        // Simpan ongkir ke localStorage agar bisa dibaca halaman checkout
        if (dataPengaturan.ongkir !== undefined) {
          localStorage.setItem("ongkir", String(dataPengaturan.ongkir || 0));
        }
      } catch (err) {
        console.error("Gagal load data:", err);
      } finally {
        setIsLoading(false);
      }
    };

    loadData();
  }, [router]);

  useEffect(() => {
    let hasil = produk;
    if (kategoriAktif !== "Semua") {
      hasil = hasil.filter(
        (p) => p.kategori?.toLowerCase() === kategoriAktif.toLowerCase(),
      );
    }
    if (searchQuery) {
      hasil = hasil.filter((p) =>
        p.nama_produk.toLowerCase().includes(searchQuery.toLowerCase()),
      );
    }
    // Tampilkan produk yang 'tersedia' == true (toggle admin)
    setProdukFilter(
      hasil.filter((p) => p.tersedia !== false && p.tersedia !== 0),
    );
  }, [kategoriAktif, searchQuery, produk]);

  // Auto-rotate banner setiap 4 detik
  useEffect(() => {
    if (banners.length <= 1) return;
    const interval = setInterval(() => {
      setBannerIdx((prev) => (prev + 1) % banners.length);
    }, 4000);
    return () => clearInterval(interval);
  }, [banners.length]);

  // 🔥 UPDATE: Logika Tambah ke Keranjang dengan Validasi Stok & Variasi
  const tambahKeKeranjang = (langsungBeli = false, targetItem: any = null) => {
    const item = targetItem || popupItem;
    if (!item || !isTokoBuka) return;

    const qtyToAdd = targetItem ? 1 : quantity;

    let itemToCart = { ...item };

    // Jika lewat modal dan punya variasi
    if (!targetItem && item.variasi && item.variasi.length > 0) {
      if (!selectedVariasi) {
        setToastMessage({
          teks: `Silakan pilih variasi terlebih dahulu!`,
          tipe: "error",
        });
        setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
        return;
      }
      if (selectedVariasi.stok < qtyToAdd) {
        setToastMessage({
          teks: `Maaf, stok variasi ini habis/kurang!`,
          tipe: "error",
        });
        setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
        return;
      }
      // Cek apakah memenuhi batas grosir
      const isGrosir =
        selectedVariasi.harga_grosir > 0 &&
        selectedVariasi.min_grosir > 0 &&
        qtyToAdd >= selectedVariasi.min_grosir;
      const appliedPrice = isGrosir
        ? selectedVariasi.harga_grosir
        : selectedVariasi.harga;

      itemToCart = {
        ...item,
        variasi_id: selectedVariasi.id,
        nama_produk: `${item.nama_produk} - ${selectedVariasi.nama_variasi}`,
        harga: appliedPrice,
        stok: selectedVariasi.stok,
        harga_grosir: selectedVariasi.harga_grosir,
        min_grosir: selectedVariasi.min_grosir,
      };
    } else {
      if (item.stok < qtyToAdd) return;
      // Cek grosir untuk produk tanpa variasi
      const isGrosir =
        item.harga_grosir > 0 &&
        item.min_grosir > 0 &&
        qtyToAdd >= item.min_grosir;
      if (isGrosir) {
        itemToCart.harga = item.harga_grosir;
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
          teks: `Maaf, stok ${itemToCart.nama_produk} hanya tersisa ${itemToCart.stok}!`,
          tipe: "error",
        });
        setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
        return;
      }
      keranjangLama[indexBarang].qty += qtyToAdd;
      // Re-evaluasi harga grosir karena qty bertambah
      const newQty = keranjangLama[indexBarang].qty;
      if (
        itemToCart.harga_grosir > 0 &&
        itemToCart.min_grosir > 0 &&
        newQty >= itemToCart.min_grosir
      ) {
        keranjangLama[indexBarang].harga = itemToCart.harga_grosir;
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
        teks: `${item.nama_produk} berhasil masuk keranjang!`,
        tipe: "sukses",
      });
      setTimeout(() => setToastMessage({ teks: "", tipe: "" }), 3000);
    }
  };

  if (isLoading)
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[48px] text-emerald-600">
          progress_activity
        </span>
      </div>
    );

  return (
    <div className="flex flex-col pb-24 text-slate-800 min-h-screen font-sans">
      {/* --- TOAST NOTIFICATION --- */}
      {toastMessage.teks && (
        <div
          className={`fixed top-20 left-1/2 -translate-x-1/2 z-[200] text-white px-5 py-3 rounded-full shadow-2xl flex items-center gap-2 animate-in slide-in-from-top-5 w-[90%] max-w-[380px] ${toastMessage.tipe === "sukses" ? "bg-[#006e0a]" : "bg-[#ba1a1a]"}`}
        >
          {toastMessage.tipe === "sukses" ? (
            <CheckCircle2 size={20} className="shrink-0" />
          ) : (
            <AlertCircle size={20} className="shrink-0" />
          )}
          <span className="text-[13px] font-bold line-clamp-2">
            {toastMessage.teks}
          </span>
        </div>
      )}

      {/* --- Sticky Header / Search --- */}
      <header className="sticky top-0 z-40 bg-white/60 backdrop-blur-md px-4 py-3 flex items-center gap-3 transition-colors border-b border-white/40 shadow-sm">
        <img
          src="/logo.png"
          alt="AlfaShop Logo"
          className="h-10 object-contain shrink-0"
        />
        <div className="flex-1">
          <div className="relative w-full">
            <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none text-slate-400">
              <Search size={20} />
            </div>
            <input
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-white/70 text-slate-800 rounded-full py-3 pl-11 pr-12 text-[14px] font-sans font-medium border border-slate-200 focus:border-emerald-500 focus:ring-1 focus:ring-emerald-500 focus:outline-none placeholder:text-slate-400 transition-all shadow-sm"
              placeholder="Search Wholesale items..."
              type="text"
            />
            <div className="absolute inset-y-0 right-1 flex items-center pr-1">
              <button
                onClick={() => alert("Belum ada notifikasi baru untuk Anda.")}
                className="relative text-slate-600 hover:text-emerald-600 transition-colors p-2 rounded-full hover:bg-emerald-50"
              >
                <Bell size={24} />
                <span className="absolute top-2 right-2.5 w-2.5 h-2.5 bg-rose-500 rounded-full border-2 border-white"></span>
              </button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="max-w-3xl mx-auto w-full overflow-x-hidden pt-2 px-4 md:px-8">
        {/* --- PENGUMUMAN TOKO TUTUP --- */}
        {!isTokoBuka && (
          <div className="bg-[#ffdad6] border border-[#ba1a1a]/30 text-[#93000a] p-4 rounded-xl flex items-start gap-3 shadow-sm mb-4 animate-in slide-in-from-top-2">
            <Store size={24} className="shrink-0 mt-0.5" />
            <div>
              <h3 className="text-[14px] font-black font-montserrat">
                Mohon Maaf, Toko Sedang Tutup 🙏
              </h3>
              <p className="text-[12px] font-medium mt-1">
                Anda masih bisa melihat katalog, namun pemesanan dinonaktifkan
                sementara.
              </p>
            </div>
          </div>
        )}

        {/* Welcome & Hero */}
        <div className="py-2">
          <h1 className="font-montserrat text-[28px] font-black text-[#022104] mb-1">
            Hi, {namaPengguna}!
          </h1>
          <p className="font-quicksand font-bold text-[14px] text-[#022104] mb-6">
            Isi kembali stok barang Anda dengan penawaran terbaik.
          </p>

          <div className="relative w-full h-[180px] rounded-3xl overflow-hidden shadow-lg shadow-emerald-900/10 border border-slate-100 bg-emerald-900">
            {banners.length > 0 ? (
              banners.map((b, i) => (
                <div
                  key={b.id}
                  className="absolute inset-0 transition-opacity duration-700"
                  style={{ opacity: i === bannerIdx ? 1 : 0 }}
                >
                  <div
                    className="absolute inset-0 bg-cover bg-center opacity-60"
                    style={{ backgroundImage: `url('${b.gambar_url}')` }}
                  ></div>
                  <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/90 to-transparent flex flex-col justify-center p-6">
                    <span className="inline-block bg-emerald-500 text-white text-[10px] px-2.5 py-1 rounded-full font-bold tracking-wider mb-2 w-fit shadow-sm">
                      PROMO
                    </span>
                    <h2 className="font-sans text-[24px] font-bold text-white mb-1 leading-none w-[75%]">
                      {b.judul}
                    </h2>
                    <p className="text-emerald-50 font-sans text-[12px] mb-4 max-w-[160px] leading-tight opacity-90">
                      Cek promosi grosir minggu ini!
                    </p>
                    <button
                      onClick={() =>
                        window.scrollTo({ top: 380, behavior: "smooth" })
                      }
                      className="bg-white text-emerald-900 font-sans font-medium text-[12px] px-5 py-2 rounded-full w-fit shadow-md active:scale-95 transition-all flex items-center gap-1.5 hover:bg-emerald-50"
                    >
                      Belanja Sekarang <ArrowRight size={16} />
                    </button>
                  </div>
                </div>
              ))
            ) : (
              <div className="absolute inset-0">
                <div className="absolute inset-0 bg-[url('https://images.unsplash.com/photo-1542838132-92c53300491e?auto=format&fit=crop&q=80')] bg-cover bg-center opacity-60"></div>
                <div className="absolute inset-0 bg-gradient-to-r from-emerald-900/90 to-transparent flex flex-col justify-center p-6">
                  <span className="inline-block bg-emerald-500 text-white text-[10px] px-2.5 py-1 rounded-full font-bold tracking-wider mb-2 w-fit shadow-sm">
                    PROMO
                  </span>
                  <h2 className="font-sans text-[26px] font-bold text-white mb-1 leading-none w-[70%]">
                    Promo Grosir
                  </h2>
                  <p className="text-emerald-50 font-sans text-[12px] mb-4 max-w-[160px] leading-tight opacity-90">
                    Diskon spesial untuk pesanan grosir minggu ini!
                  </p>
                  <button
                    onClick={() =>
                      window.scrollTo({ top: 380, behavior: "smooth" })
                    }
                    className="bg-white text-emerald-900 font-sans font-medium text-[12px] px-5 py-2 rounded-full w-fit shadow-md active:scale-95 transition-all flex items-center gap-1.5 hover:bg-emerald-50"
                  >
                    Belanja Sekarang <ArrowRight size={16} />
                  </button>
                </div>
              </div>
            )}

            {/* Dot indicators */}
            {banners.length > 1 && (
              <div className="absolute bottom-2 left-1/2 -translate-x-1/2 flex gap-1.5 z-10">
                {banners.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setBannerIdx(i)}
                    className={`h-1.5 rounded-full transition-all duration-300 border border-[#022104] ${i === bannerIdx ? "w-5 bg-[#69fd5d]" : "w-2 bg-[#ffffff]"}`}
                  />
                ))}
              </div>
            )}
          </div>
        </div>

        {/* Categories */}
        <div className="mb-6 -mx-4 px-4 overflow-hidden">
          <div className="flex gap-2.5 overflow-x-auto hide-scrollbar pb-2 snap-x">
            {[
              { label: "Semua", icon: Grid3x3 },
              { label: "Sembako", icon: Package },
              { label: "Minuman", icon: Coffee },
              { label: "Makanan Ringan", icon: Cookie },
              { label: "Bumbu Dapur", icon: Sparkles },
            ].map((item) => {
              const Icon = item.icon;
              const kat = item.label;
              return (
                <button
                  key={kat}
                  onClick={() =>
                    setKategoriAktif(
                      kat === "Sembako" ? "Beras & Sembako" : kat,
                    )
                  }
                  className={`snap-start shrink-0 font-sans font-medium py-2 px-5 rounded-full text-[14px] transition-all active:scale-95 flex items-center gap-2 ${
                    kategoriAktif === kat ||
                    (kat === "Sembako" && kategoriAktif === "Beras & Sembako")
                      ? "bg-emerald-600 text-white shadow-md shadow-emerald-500/20"
                      : "bg-white text-slate-600 hover:bg-emerald-50 border border-slate-200"
                  }`}
                >
                  <Icon size={18} />
                  {kat}
                </button>
              );
            })}
          </div>
        </div>

        {/* Product Grid */}
        <div className="pb-8">
          <h3 className="font-montserrat text-[20px] font-black text-[#022104] mb-4">
            Penawaran Populer
          </h3>
          <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
            {produkFilter.length === 0 ? (
              <div className="col-span-2 text-center text-[#3d4a39] py-10 flex flex-col items-center border-2 border-dashed border-[#022104] rounded-[1.5rem] bg-white">
                <PackageOpen
                  size={48}
                  className="mb-2 opacity-50 text-[#022104]"
                />
                <p className="text-[14px] font-bold font-quicksand">
                  Produk tidak ditemukan
                </p>
              </div>
            ) : (
              produkFilter.map((item) => {
                const hasVariasi = item.variasi && item.variasi.length > 0;
                return (
                  <div
                    key={item.id}
                    onClick={() => {
                      setPopupItem(item);
                      if (hasVariasi) setSelectedVariasi(item.variasi[0]);
                      setQuantity(1);
                    }}
                    className="bg-white/60 backdrop-blur-sm rounded-3xl flex flex-col border border-white hover:-translate-y-1 transition-all duration-300 relative overflow-hidden group cursor-pointer shadow-sm hover:shadow-xl hover:shadow-emerald-900/5"
                  >
                    <div className="absolute top-2 left-2 z-10 flex flex-col gap-1">
                      {item.stok <= 0 ? (
                        <span className="bg-[#ba1a1a] text-white text-[10px] px-2 py-0.5 rounded-md font-black uppercase border border-[#ba1a1a]">
                          Habis
                        </span>
                      ) : item.is_promo ? (
                        <span className="bg-[#ba1a1a] text-white text-[10px] px-2 py-0.5 rounded-md font-black uppercase border border-[#ba1a1a]">
                          Promo
                        </span>
                      ) : null}
                    </div>
                    <div className="w-full aspect-[4/3] bg-[#f5f5f5] overflow-hidden relative border-b-2 border-[#022104]">
                      {item.gambar_url ? (
                        <img
                          className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                          src={item.gambar_url}
                          alt={item.nama_produk}
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center">
                          <ShoppingBag
                            className="text-[#022104] opacity-50"
                            size={40}
                          />
                        </div>
                      )}
                      {(!isTokoBuka || item.stok <= 0) && (
                        <div className="absolute inset-0 bg-[#ffffff]/50 backdrop-blur-[1px]"></div>
                      )}
                    </div>
                    <div className="flex flex-col p-3 flex-1 relative pb-10">
                      <p className="text-[#022104] font-quicksand font-bold leading-tight line-clamp-2 mb-1 text-[13px]">
                        {item.nama_produk}
                      </p>
                      <div className="flex items-end gap-2 mt-auto">
                        <p className="text-[#022104] text-[15px] font-black font-montserrat">
                          Rp{" "}
                          {hasVariasi
                            ? Math.min(
                                ...item.variasi.map((v: any) => v.harga),
                              ).toLocaleString("id-ID")
                            : item.harga.toLocaleString("id-ID")}
                        </p>
                        <p
                          className={`text-[#797867] text-[10px] font-bold pb-0.5 ${item.is_promo && !hasVariasi ? "line-through" : "hidden"}`}
                        >
                          {item.is_promo
                            ? `Rp ${item.harga_asli?.toLocaleString("id-ID")}`
                            : ""}
                        </p>
                      </div>

                      {/* Tombol Aksi pada Card */}
                      <div
                        className="flex gap-2 mt-3 relative z-10"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <button
                          onClick={() => {
                            if (hasVariasi) {
                              setPopupItem(item);
                              setSelectedVariasi(item.variasi[0]);
                              setQuantity(1);
                            } else {
                              tambahKeKeranjang(false, item);
                            }
                          }}
                          disabled={!isTokoBuka || item.stok <= 0}
                          className={`flex-1 py-1.5 rounded-lg border flex items-center justify-center gap-1 font-sans font-bold text-[12px] active:scale-95 transition-all ${
                            isTokoBuka && item.stok > 0
                              ? "bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50"
                              : "bg-slate-50 text-slate-400 border-slate-100 cursor-not-allowed"
                          }`}
                        >
                          <ShoppingCart size={14} />
                          +Keranjang
                        </button>
                        <button
                          onClick={() => {
                            if (hasVariasi) {
                              setPopupItem(item);
                              setSelectedVariasi(item.variasi[0]);
                              setQuantity(1);
                            } else {
                              tambahKeKeranjang(true, item);
                            }
                          }}
                          disabled={!isTokoBuka || item.stok <= 0}
                          className={`flex-1 py-1.5 rounded-lg font-sans font-bold text-[12px] active:scale-95 transition-all ${
                            isTokoBuka && item.stok > 0
                              ? "bg-emerald-500 text-white shadow-md shadow-emerald-500/20 hover:bg-emerald-600"
                              : "bg-slate-100 text-slate-400 cursor-not-allowed"
                          }`}
                        >
                          Beli
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </div>
      </div>

      {/* --- CENTERED MODAL POPUP (PRODUCT DETAIL) --- */}
      {popupItem && (
        <>
          <div
            className="fixed inset-0 z-[100] bg-slate-900/50 backdrop-blur-sm transition-colors animate-in fade-in duration-200"
            onClick={() => setPopupItem(null)}
          ></div>
          <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 md:p-6 pointer-events-none">
            <div className="bg-white rounded-3xl shadow-2xl w-full max-w-[420px] flex flex-col max-h-[90vh] pointer-events-auto overflow-hidden animate-in zoom-in-95 duration-200">
              {/* Product Image & Close Button */}
              <div className="relative w-full h-[200px] bg-slate-50 flex-shrink-0 border-b border-slate-100">
                <button
                  onClick={() => setPopupItem(null)}
                  className="absolute top-3 right-3 text-slate-700 bg-white/80 hover:bg-white backdrop-blur-md shadow-sm rounded-full p-2 transition-colors z-10"
                >
                  <X size={20} strokeWidth={2.5} />
                </button>
                {popupItem.gambar_url ? (
                  <img
                    src={popupItem.gambar_url}
                    className="w-full h-full object-cover"
                    alt={popupItem.nama_produk}
                  />
                ) : (
                  <PackageOpen
                    className="text-slate-300 absolute inset-0 m-auto"
                    size={64}
                    strokeWidth={1}
                  />
                )}
              </div>

              {/* Scrollable Content (Details, Variations, Qty) */}
              <div className="px-6 py-5 flex flex-col gap-5 overflow-y-auto flex-1 hide-scrollbar">
                {/* Title & Price */}
                <div>
                  <h3 className="text-[18px] font-bold text-slate-800 font-sans leading-tight mb-2">
                    {popupItem.nama_produk}
                  </h3>
                  {(() => {
                    const activeItem = selectedVariasi || popupItem;
                    const minGrosir = activeItem.min_grosir || 5;
                    const isGrosir =
                      activeItem.harga_grosir > 0 && quantity >= minGrosir;
                    const displayedPrice = isGrosir
                      ? activeItem.harga_grosir
                      : activeItem.harga;

                    return (
                      <div className="flex flex-col items-start gap-1">
                        <p className="text-[22px] font-black text-emerald-600 font-sans leading-none">
                          Rp {displayedPrice.toLocaleString("id-ID")}
                        </p>
                        <div className="flex items-center gap-2 mt-1">
                          {isGrosir && (
                            <span className="text-[10px] font-bold text-emerald-700 bg-emerald-100 px-2 py-0.5 rounded-md uppercase tracking-wide">
                              Harga Grosir (Beli &ge; {minGrosir})
                            </span>
                          )}
                          <span
                            className={`text-[12px] font-medium ${activeItem.stok > 0 ? "text-slate-500" : "text-rose-500 font-bold"}`}
                          >
                            Tersedia: {activeItem.stok} pcs
                          </span>
                        </div>
                      </div>
                    );
                  })()}
                </div>

                {/* Deskripsi (Jika ada) */}
                {popupItem.deskripsi && (
                  <p className="text-[13px] text-slate-600 font-medium leading-relaxed">
                    {popupItem.deskripsi}
                  </p>
                )}

                {/* Variations */}
                {popupItem.variasi && popupItem.variasi.length > 0 && (
                  <div className="flex flex-col gap-2.5">
                    <h4 className="text-[14px] font-bold text-slate-700 font-sans">
                      Pilih Variasi
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {popupItem.variasi.map((v: any) => (
                        <button
                          key={v.id}
                          onClick={() => {
                            setSelectedVariasi(v);
                            if (quantity > v.stok && v.stok > 0)
                              setQuantity(v.stok);
                            if (v.stok === 0) setQuantity(1);
                          }}
                          disabled={v.stok <= 0}
                          className={`px-4 py-2 rounded-xl text-[13px] font-semibold transition-all border flex items-center gap-2 active:scale-95 ${
                            selectedVariasi?.id === v.id
                              ? "bg-emerald-50 text-emerald-700 border-emerald-500 shadow-sm ring-1 ring-emerald-500/50"
                              : v.stok <= 0
                                ? "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed opacity-60"
                                : "bg-white text-slate-600 border-slate-200 hover:border-emerald-300 hover:bg-emerald-50/50"
                          }`}
                        >
                          {v.nama_variasi}
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {/* Quantity */}
                <div className="flex justify-between items-center bg-slate-50/50 border border-slate-100 p-4 rounded-2xl">
                  <h4 className="text-[14px] font-bold text-slate-700 font-sans">
                    Jumlah Beli
                  </h4>
                  <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full p-1 shadow-sm">
                    <button
                      onClick={() => setQuantity((q) => Math.max(1, q - 1))}
                      disabled={quantity <= 1}
                      className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
                    >
                      <span className="text-xl font-medium leading-none mb-0.5">
                        -
                      </span>
                    </button>
                    <span className="text-[16px] font-bold min-w-[28px] text-center text-slate-800 font-sans">
                      {quantity}
                    </span>
                    <button
                      onClick={() => {
                        const maxStok = (selectedVariasi || popupItem).stok;
                        if (quantity < maxStok) setQuantity((q) => q + 1);
                      }}
                      disabled={quantity >= (selectedVariasi || popupItem).stok}
                      className="w-8 h-8 rounded-full flex items-center justify-center bg-slate-50 text-slate-600 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed active:scale-95 transition-all"
                    >
                      <span className="text-xl font-medium leading-none mb-0.5">
                        +
                      </span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Footer Buttons */}
              <div className="px-6 py-5 shrink-0 bg-white border-t border-slate-100 pb-8 md:pb-5">
                <div className="flex gap-3">
                  <button
                    onClick={() => tambahKeKeranjang(false)}
                    disabled={
                      !isTokoBuka || (selectedVariasi || popupItem).stok <= 0
                    }
                    className={`flex-1 py-3.5 rounded-full font-bold text-[14px] font-sans active:scale-95 transition-all border flex items-center justify-center gap-2 ${
                      isTokoBuka && (selectedVariasi || popupItem).stok > 0
                        ? "bg-white text-emerald-600 border-emerald-200 hover:bg-emerald-50 hover:border-emerald-300"
                        : "bg-slate-50 text-slate-400 border-slate-200 cursor-not-allowed"
                    }`}
                  >
                    <ShoppingCart size={18} />
                    Keranjang
                  </button>

                  <button
                    onClick={() => tambahKeKeranjang(true)}
                    disabled={
                      !isTokoBuka || (selectedVariasi || popupItem).stok <= 0
                    }
                    className={`flex-[1.2] py-3.5 rounded-full font-bold text-[14px] font-sans active:scale-95 transition-all shadow-sm ${
                      isTokoBuka && (selectedVariasi || popupItem).stok > 0
                        ? "bg-emerald-500 text-white shadow-emerald-500/25 hover:bg-emerald-600"
                        : "bg-slate-100 text-slate-400 cursor-not-allowed"
                    }`}
                  >
                    {!isTokoBuka
                      ? "Toko Tutup"
                      : (selectedVariasi || popupItem).stok <= 0
                        ? "Stok Habis"
                        : "Beli Sekarang"}
                  </button>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
