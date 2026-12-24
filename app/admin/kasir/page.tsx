"use client";
import { useState, useEffect, useRef } from "react";
import {
  Search,
  QrCode,
  Plus,
  Minus,
  Trash2,
  PackageOpen,
  Banknote,
  CheckCircle2,
  Printer,
  WifiOff,
  RefreshCw,
} from "lucide-react";
import { motion, AnimatePresence } from "framer-motion";
import { generateReceiptText } from "@/lib/format";

// Daftar Kategori
const DAFTAR_KATEGORI = [
  "Semua",
  "Beras & Sembako",
  "Minyak & Dapur",
  "Minuman",
  "Makanan Ringan",
  "Mie & Instan",
  "Sabun & Kebersihan",
  "Sabun & Deterjen",
  "Bumbu Dapur",
  "Lainnya",
];

interface CartItem {
  id: number;
  variasi_id?: number | null;
  nama_variasi?: string | null;
  nama_produk: string;
  harga: number;
  harga_dasar: number;
  harga_grosir: number;
  min_grosir: number;
  promo_nominal: number;
  gambar_url: string;
  quantity: number;
  stok: number;
}

export default function KasirPOSPage() {
  const [produkList, setProdukList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // State Kasir
  const [cart, setCart] = useState<CartItem[]>([]);
  const [mobileTab, setMobileTab] = useState<"katalog" | "keranjang">("katalog");
  const [searchQuery, setSearchQuery] = useState("");
  const [filterKategori, setFilterKategori] = useState("Semua");
  const [uangDibayar, setUangDibayar] = useState<number | "">("");
  const [noWA, setNoWA] = useState("");
  const [memberId, setMemberId] = useState("");
  const [variasiModalProduk, setVariasiModalProduk] = useState<any | null>(null);
  const [isCheckout, setIsCheckout] = useState(false);
  const [pesanSukses, setPesanSukses] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // State Offline
  const [isOffline, setIsOffline] = useState(false);
  const [pendingSyncCount, setPendingSyncCount] = useState(0);
  const [isSyncing, setIsSyncing] = useState(false);

  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    const checkOnlineStatus = () => {
      setIsOffline(!navigator.onLine);
      if (navigator.onLine) syncOfflineQueue();
    };

    window.addEventListener("online", checkOnlineStatus);
    window.addEventListener("offline", checkOnlineStatus);
    checkOnlineStatus();
    fetchProduk();

    const queueStr = localStorage.getItem("pos_offline_queue");
    if (queueStr) {
      setPendingSyncCount(JSON.parse(queueStr).length);
    }

    return () => {
      window.removeEventListener("online", checkOnlineStatus);
      window.removeEventListener("offline", checkOnlineStatus);
    };
  }, []);

  const fetchProduk = async () => {
    setIsLoading(true);
    try {
      if (!navigator.onLine) throw new Error("Offline");
      const res = await fetch(`/api/produk?t=${new Date().getTime()}`);
      if (!res.ok) throw new Error("Gagal mengambil data produk");
      const data = await res.json();
      setProdukList(data || []);
      localStorage.setItem("pos_produk_cache", JSON.stringify(data || []));
    } catch (error) {
      console.error("Error load produk:", error);
      const cached = localStorage.getItem("pos_produk_cache");
      if (cached) {
        setProdukList(JSON.parse(cached));
        showToast("Memuat data dari cache (Mode Offline)");
      } else {
        showToast("Gagal memuat katalog produk");
      }
    } finally {
      setIsLoading(false);
    }
  };

  const syncOfflineQueue = async () => {
    const queueStr = localStorage.getItem("pos_offline_queue");
    if (!queueStr) return;
    const queue = JSON.parse(queueStr);
    if (queue.length === 0) {
      setPendingSyncCount(0);
      return;
    }

    setIsSyncing(true);
    showToast(`Menyinkronkan ${queue.length} transaksi offline...`);
    const newQueue = [];

    for (const payload of queue) {
      try {
        const res = await fetch("/api/admin/kasir", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Gagal sync");
      } catch (e) {
        newQueue.push(payload);
      }
    }

    localStorage.setItem("pos_offline_queue", JSON.stringify(newQueue));
    setPendingSyncCount(newQueue.length);
    setIsSyncing(false);

    if (newQueue.length === 0) {
      showToast("✅ Semua transaksi offline berhasil di-sync!");
      fetchProduk();
    } else {
      showToast(`⚠️ Sisa ${newQueue.length} transaksi belum tersync.`);
    }
  };

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 2500);
  };

  const computeCartPrice = (
    hargaDasar: number,
    hargaGrosir: number,
    minGrosir: number,
    promoNominal: number,
    qty: number,
  ) => {
    const base =
      hargaGrosir > 0 && minGrosir > 0 && qty >= minGrosir
        ? hargaGrosir
        : hargaDasar;
    return Math.max(0, base - promoNominal);
  };

  const addItemWithVariation = (produk: any, variasi: any | null = null) => {
    const stokTersedia = variasi ? Number(variasi.stok || 0) : Number(produk.stok || 0);
    if (stokTersedia <= 0) {
      showToast(`❌ Stok ${produk.nama_produk}${variasi ? ` (${variasi.nama_variasi})` : ""} habis!`);
      return;
    }

    const promoNominal = produk.is_promo && Number(produk.promo_nominal) > 0 ? Number(produk.promo_nominal) : 0;
    const hargaDasar = variasi ? Number(variasi.harga || 0) : Number(produk.harga_asli ?? produk.harga ?? 0);
    const hargaGrosir = variasi ? Number(variasi.harga_grosir || 0) : Number(produk.harga_grosir || 0);
    const minGrosir = variasi ? Number(variasi.min_grosir || 0) : Number(produk.min_grosir || 0);
    const variasiId = variasi ? Number(variasi.id) : null;
    const namaVariasi = variasi ? variasi.nama_variasi : null;

    setCart((prev) => {
      const existing = prev.find(
        (item) => item.id === produk.id && (item.variasi_id || null) === variasiId,
      );
      if (existing) {
        if (existing.quantity >= stokTersedia) {
          showToast(`⚠️ Maksimal stok tercapai (${stokTersedia} pcs)!`);
          return prev;
        }
        const nextQty = existing.quantity + 1;
        return prev.map((item) =>
          item.id === produk.id && (item.variasi_id || null) === variasiId
            ? {
                ...item,
                quantity: nextQty,
                harga: computeCartPrice(
                  item.harga_dasar,
                  item.harga_grosir,
                  item.min_grosir,
                  item.promo_nominal,
                  nextQty,
                ),
              }
            : item,
        );
      }
      return [
        ...prev,
        {
          id: produk.id,
          variasi_id: variasiId,
          nama_variasi: namaVariasi,
          nama_produk: produk.nama_produk,
          harga: computeCartPrice(hargaDasar, hargaGrosir, minGrosir, promoNominal, 1),
          harga_dasar: hargaDasar,
          harga_grosir: hargaGrosir,
          min_grosir: minGrosir,
          promo_nominal: promoNominal,
          gambar_url: produk.gambar_url,
          quantity: 1,
          stok: stokTersedia,
        },
      ];
    });
    if (navigator.vibrate) navigator.vibrate(50);
  };

  const handleAddToCart = (produk: any) => {
    if (produk.stok <= 0) {
      showToast(`❌ Stok ${produk.nama_produk} habis!`);
      return;
    }
    if (produk.variasi && produk.variasi.length > 0) {
      if (produk.variasi.length === 1) {
        addItemWithVariation(produk, produk.variasi[0]);
      } else {
        setVariasiModalProduk(produk);
      }
      return;
    }
    addItemWithVariation(produk, null);
  };

  const updateQuantity = (id: number, variasiId: number | null, delta: number) => {
    setCart((prev) =>
      prev.flatMap((item) => {
        if (item.id === id && (item.variasi_id || null) === (variasiId || null)) {
          const newQty = item.quantity + delta;
          if (newQty <= 0) return [];
          if (delta > 0 && newQty > item.stok) {
            showToast(`⚠️ Stok hanya tersisa ${item.stok} pcs!`);
            return [item];
          }
          return [
            {
              ...item,
              quantity: newQty,
              harga: computeCartPrice(
                item.harga_dasar,
                item.harga_grosir,
                item.min_grosir,
                item.promo_nominal,
                newQty,
              ),
            },
          ];
        }
        return [item];
      }),
    );
  };

  const removeFromCart = (id: number, variasiId: number | null = null) => {
    setCart((prev) =>
      prev.filter(
        (item) => !(item.id === id && (item.variasi_id || null) === (variasiId || null)),
      ),
    );
    showToast("Barang dihapus dari pesanan");
  };

  const totalBelanja = cart.reduce(
    (total, item) => total + item.harga * item.quantity,
    0,
  );
  const kembalian =
    typeof uangDibayar === "number" ? uangDibayar - totalBelanja : 0;

  const handleScanClick = () => {
    if (searchInputRef.current) {
      searchInputRef.current.focus();
      showToast("Siap memindai! Arahkan scanner ke barcode...");
    }
  };

  const handleSearchKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter" && searchQuery.trim() !== "") {
      const matchedProduct = produkList.find(
        (p) => p.nama_produk.toLowerCase() === searchQuery.toLowerCase().trim(),
      );

      if (matchedProduct) {
        handleAddToCart(matchedProduct);
        setSearchQuery("");
      } else {
        showToast(`❌ Produk tidak ditemukan!`);
      }
    }
  };

  const handleCheckout = async () => {
    if (cart.length === 0) return alert("Keranjang masih kosong!");
    if (typeof uangDibayar !== "number" || uangDibayar < totalBelanja) {
      showToast("⚠️ Uang pembayaran kurang!");
      return;
    }
    setIsCheckout(true);

    const payload = {
      nama_pelanggan: "Pelanggan Kasir" + (isOffline ? " (Offline)" : ""),
      whatsapp: noWA.trim() || null,
      member_id: memberId.trim() || null,
      total_harga: totalBelanja,
      uang_dibayar: uangDibayar,
      kembalian: kembalian,
      items: cart.map((item) => ({
        id: item.id,
        variasi_id: item.variasi_id || null,
        qty: item.quantity,
        harga: item.harga,
      })),
    };

    let orderId = null;
    let isOfflineSuccess = false;

    try {
      if (isOffline) throw new Error("Offline Mode");

      const res = await fetch("/api/admin/kasir", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok)
        throw new Error(
          data.error || data.message || "Gagal memproses transaksi ke database",
        );

      orderId = data.pesanan_id || data.id;
      if (data.poin_awarded > 0) {
        showToast(
          `✅ +${data.poin_awarded} AlfaPoin diberikan ke ${data.pelanggan_nama || "Member"}!`,
        );
      }
    } catch (err: any) {
      // Simpan transaksi di queue offline
      console.warn("API Gagal, simpan secara offline:", err);
      const queueStr = localStorage.getItem("pos_offline_queue");
      const queue = queueStr ? JSON.parse(queueStr) : [];
      queue.push(payload);
      localStorage.setItem("pos_offline_queue", JSON.stringify(queue));
      setPendingSyncCount(queue.length);

      showToast("Disimpan offline. Transaksi akan disinkronkan nanti.");
      isOfflineSuccess = true;

      // Update stok secara lokal (sementara)
      setProdukList((prev) =>
        prev.map((p) => {
          const inCart = cart.find((c) => c.id === p.id);
          if (inCart) return { ...p, stok: p.stok - inCart.quantity };
          return p;
        }),
      );
    }

    setPesanSukses(true);

    // Pemicu window WA atau Nota
    if (orderId && !isOfflineSuccess) {
      window.open(`/nota?id=${orderId}`, "_blank");
    }

    if (noWA && noWA.trim() !== "") {
      const items = cart.map((i) => ({
        name: i.nama_produk,
        quantity: i.quantity,
        price: i.harga,
      }));
      const subtotal = cart.reduce(
        (acc, item) => acc + item.harga * item.quantity,
        0,
      );
      const discount = subtotal - totalBelanja;
      const usedOrderId =
        orderId || "OFFLINE-" + Math.floor(Math.random() * 10000);

      const text = generateReceiptText(
        usedOrderId,
        new Date(),
        items,
        subtotal,
        discount,
        totalBelanja,
        Number(uangDibayar || 0),
        Number(uangDibayar || 0) - totalBelanja,
      );

      setTimeout(() => {
        window.open(
          `https://wa.me/62${noWA.replace(/^0/, "")}?text=${encodeURIComponent(text)}`,
          "_blank",
        );
      }, 500);
    }

    setCart([]);
    setUangDibayar("");
    setNoWA("");
    setMemberId("");
    setIsCheckout(false);
    if (!isOfflineSuccess) fetchProduk();

    setTimeout(() => setPesanSukses(false), 3000);
  };

  const filteredProduk = produkList.filter((p) => {
    const matchSearch = p.nama_produk
      .toLowerCase()
      .includes(searchQuery.toLowerCase());
    const matchKategori =
      filterKategori === "Semua" ? true : p.kategori === filterKategori;
    const matchTersedia = p.tersedia !== false && p.tersedia !== 0;
    return matchSearch && matchKategori && matchTersedia;
  });

  return (
    <div className="flex flex-col h-[calc(100vh-6rem)] bg-admin-background font-body-md text-admin-on-surface overflow-hidden relative rounded-2xl border border-admin-outline-variant/20 shadow-sm">
      {/* TOAST NOTIFICATION */}
      <AnimatePresence>
        {toastMessage && (
          <motion.div
            initial={{ y: -50, opacity: 0 }}
            animate={{ y: 16, opacity: 1 }}
            exit={{ y: -50, opacity: 0 }}
            className="fixed top-0 left-1/2 -translate-x-1/2 z-[999999] bg-admin-inverse-surface text-admin-on-primary px-5 py-3 rounded-full text-xs font-bold flex items-center gap-2 shadow-xl shadow-black/10 whitespace-nowrap"
          >
            {toastMessage}
          </motion.div>
        )}
      </AnimatePresence>

      {/* Mobile / Tablet Segmented Tab Bar (Hidden on lg+) */}
      <div className="lg:hidden flex items-center justify-between border-b border-admin-outline-variant/20 bg-admin-surface-container px-3 py-2 shrink-0">
        <div className="flex rounded-xl bg-admin-surface-container-high p-1 w-full gap-1">
          <button
            type="button"
            onClick={() => setMobileTab("katalog")}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              mobileTab === "katalog"
                ? "bg-admin-primary text-admin-on-primary shadow-sm"
                : "text-admin-on-surface-variant hover:text-admin-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">storefront</span>
            <span>Katalog ({filteredProduk.length})</span>
          </button>
          <button
            type="button"
            onClick={() => setMobileTab("keranjang")}
            className={`flex-1 py-2 rounded-lg text-xs font-bold transition-all flex items-center justify-center gap-1.5 ${
              mobileTab === "keranjang"
                ? "bg-admin-primary text-admin-on-primary shadow-sm"
                : "text-admin-on-surface-variant hover:text-admin-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[16px]">shopping_cart</span>
            <span>Keranjang ({cart.reduce((a, b) => a + b.quantity, 0)})</span>
          </button>
        </div>
      </div>

      <div className="flex-1 flex overflow-hidden bg-admin-background w-full relative">
        {/* Offline Badge */}
        {(isOffline || pendingSyncCount > 0) && (
          <div className="absolute top-4 right-4 lg:right-[400px] z-50 flex items-center gap-3">
            {pendingSyncCount > 0 && (
              <button
                onClick={syncOfflineQueue}
                disabled={isOffline || isSyncing}
                className="bg-amber-100 text-amber-700 px-3 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-sm hover:bg-amber-200 transition-colors disabled:opacity-50"
              >
                <RefreshCw
                  size={14}
                  className={isSyncing ? "animate-spin" : ""}
                />
                {pendingSyncCount} Tertunda
              </button>
            )}
            {isOffline && (
              <div className="bg-rose-100 text-rose-700 px-3 py-1.5 rounded-full font-bold text-xs flex items-center gap-1.5 shadow-sm">
                <WifiOff size={14} /> Offline Mode
              </div>
            )}
          </div>
        )}

        {/* Left Column: Product Browsing */}
        <section
          className={`flex-1 flex flex-col min-w-0 p-3 sm:p-5 lg:p-6 overflow-hidden relative ${
            mobileTab === "katalog" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Action Bar & Filters */}
          <div className="mb-6 flex flex-col gap-3">
            {/* Scan Input */}
            <div className="relative w-full max-w-[800px]">
              <span className="material-symbols-outlined absolute left-4 top-1/2 -translate-y-1/2 text-admin-on-surface-variant text-[22px]">
                barcode_scanner
              </span>
              <input
                ref={searchInputRef}
                autoFocus
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                onKeyDown={handleSearchKeyDown}
                className="w-full bg-admin-surface-container-high/60 backdrop-blur-sm pl-12 pr-20 py-3 rounded-xl border border-admin-outline-variant/30 focus:bg-admin-surface-container-high focus:border-admin-primary/50 focus:outline-none focus:ring-2 focus:ring-admin-primary/20 text-admin-on-surface placeholder-admin-on-surface-variant/70 transition-all font-medium text-[15px] shadow-sm hover:border-admin-outline-variant/60"
                placeholder="Scan barcode or enter SKU..."
              />
              <button
                onClick={handleScanClick}
                className="absolute right-2 top-1/2 -translate-y-1/2 px-3 py-1 bg-admin-secondary-container text-admin-on-secondary-container rounded font-label-sm text-label-sm hover:bg-admin-secondary-fixed transition-colors"
              >
                Find
              </button>
            </div>

            {/* Category Pills */}
            <div className="flex gap-3 overflow-x-auto pb-1 custom-scrollbar-mini mt-3">
              {DAFTAR_KATEGORI.map((kat) => (
                <button
                  key={kat}
                  onClick={() => setFilterKategori(kat)}
                  className={`px-4 py-2 rounded-full font-bold text-sm whitespace-nowrap transition-colors shadow-sm ${
                    filterKategori === kat
                      ? "bg-admin-primary-container text-admin-on-primary-container border border-transparent shadow-[0_0_15px_rgba(167,221,199,0.1)]"
                      : "bg-admin-surface-container border border-admin-outline-variant/50 text-admin-on-surface-variant hover:bg-admin-surface-container-high"
                  }`}
                >
                  {kat}
                </button>
              ))}
            </div>
          </div>

          {/* Product Grid Container */}
          <div className="flex-1 overflow-y-auto pr-3 pb-16 custom-scrollbar-mini">
            {isLoading ? (
              <div className="flex justify-center items-center h-48 text-admin-on-surface-variant font-bold animate-pulse">
                Memuat Produk...
              </div>
            ) : filteredProduk.length === 0 ? (
              <div className="flex justify-center items-center h-48 text-admin-on-surface-variant font-semibold">
                Produk tidak ditemukan.
              </div>
            ) : (
              <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
                {filteredProduk.map((produk) => (
                  <div
                    key={produk.id}
                    onClick={() => handleAddToCart(produk)}
                    className={`bg-admin-surface-container rounded-xl p-3 flex flex-col gap-2 cursor-pointer transition-all group ${
                      produk.stok <= 0
                        ? "opacity-40 cursor-not-allowed"
                        : "hover:ring-1 hover:ring-admin-primary"
                    }`}
                  >
                    <div className="w-full aspect-square bg-admin-surface-container-high rounded-lg mb-1 overflow-hidden relative">
                      {produk.gambar_url ? (
                        <img
                          src={produk.gambar_url}
                          className={`w-full h-full object-cover transition-all duration-300 ${produk.stok > 0 ? "group-hover:scale-105" : ""}`}
                          alt={produk.nama_produk}
                        />
                      ) : (
                        <div className="absolute inset-0 flex items-center justify-center text-admin-outline-variant">
                          <PackageOpen
                            size={40}
                            className={`transition-all duration-300 ${produk.stok > 0 ? "group-hover:scale-110 group-hover:text-admin-secondary" : ""}`}
                          />
                        </div>
                      )}

                      <div
                        className={`absolute top-2 right-2 px-2 py-0.5 rounded font-bold text-[10px] shadow-sm ${
                          produk.stok > 0
                            ? "bg-admin-secondary-container text-admin-on-secondary-container"
                            : "bg-admin-error-container text-admin-on-error-container"
                        }`}
                      >
                        Stok: {produk.stok}
                      </div>
                    </div>

                    <h3 className="font-semibold text-sm text-admin-on-surface line-clamp-1">
                      {produk.nama_produk}
                    </h3>
                    <div className="text-admin-on-surface-variant font-semibold text-[10px] uppercase">
                      {produk.kategori || "Lainnya"}
                    </div>
                    <div className="text-lg text-admin-primary font-bold mt-auto pt-1 tracking-tight">
                      Rp {produk.harga.toLocaleString("id-ID")}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Floating Mobile Cart Bar when in Katalog and cart not empty */}
          {cart.length > 0 && mobileTab === "katalog" && (
            <div className="lg:hidden absolute bottom-3 left-3 right-3 z-30">
              <button
                type="button"
                onClick={() => setMobileTab("keranjang")}
                className="w-full h-12 rounded-xl bg-admin-primary text-admin-on-primary font-bold text-sm flex items-center justify-between px-4 shadow-xl active:scale-[0.99] transition-all"
              >
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[20px]">
                    shopping_cart
                  </span>
                  <span>
                    {cart.reduce((a, b) => a + b.quantity, 0)} Item di Keranjang
                  </span>
                </div>
                <div className="flex items-center gap-2">
                  <span className="font-black text-sm">
                    Rp {totalBelanja.toLocaleString("id-ID")}
                  </span>
                  <span className="material-symbols-outlined text-[18px]">
                    arrow_forward
                  </span>
                </div>
              </button>
            </div>
          )}
        </section>

        {/* Right Column: Current Order (Cart) */}
        <aside
          className={`w-full lg:w-[380px] bg-admin-surface-container-low border-t lg:border-t-0 lg:border-l border-admin-outline-variant/30 flex flex-col flex-shrink-0 z-10 shadow-[-4px_0_24px_rgba(0,0,0,0.1)] ${
            mobileTab === "keranjang" ? "flex" : "hidden lg:flex"
          }`}
        >
          {/* Order Header */}
          <div className="p-6 border-b border-admin-outline-variant/30 flex justify-between items-center bg-admin-surface-container">
            <div>
              <h2 className="text-xl font-bold text-admin-on-surface">
                Pesanan Saat Ini
              </h2>
              <p className="text-xs font-semibold text-admin-on-surface-variant mt-1">
                Kasir Aktif {isOffline && "- Offline"}
              </p>
            </div>
            <button
              onClick={() => {
                if (window.confirm("Kosongkan semua pesanan?")) setCart([]);
              }}
              disabled={cart.length === 0}
              className="w-10 h-10 rounded-full flex items-center justify-center text-admin-on-surface-variant hover:bg-admin-error-container hover:text-admin-error transition-colors disabled:opacity-30 disabled:hover:bg-transparent"
              title="Kosongkan Pesanan"
            >
              <Trash2 size={18} />
            </button>
          </div>

          {/* Order Items List */}
          <div className="flex-1 overflow-y-auto p-4 space-y-3 custom-scrollbar-mini">
            {cart.length === 0 ? (
              <div className="h-full flex flex-col items-center justify-center text-admin-outline-variant">
                <PackageOpen size={48} className="mb-2 opacity-50" />
                <span className="text-sm font-semibold">Keranjang kosong</span>
              </div>
            ) : (
              cart.map((item) => (
                <div
                  key={`${item.id}-${item.variasi_id || 0}`}
                  className="bg-admin-surface-container-high rounded-lg p-3 flex flex-col gap-3 border border-transparent hover:border-admin-outline-variant/30 transition-colors group"
                >
                  <div className="flex justify-between items-start">
                    <div className="flex-1 pr-3">
                      <h4 className="text-sm text-admin-on-surface font-semibold leading-tight line-clamp-2">
                        {item.nama_produk}
                      </h4>
                      {item.nama_variasi && (
                        <span className="inline-block text-[10px] font-bold bg-admin-primary/10 text-admin-primary px-1.5 py-0.5 rounded mt-0.5">
                          {item.nama_variasi}
                        </span>
                      )}
                      <div className="text-[11px] font-semibold text-admin-on-surface-variant mt-1">
                        Rp {item.harga.toLocaleString("id-ID")} / unit
                      </div>
                    </div>
                    <div className="text-sm text-admin-primary font-bold">
                      Rp {(item.harga * item.quantity).toLocaleString("id-ID")}
                    </div>
                  </div>

                  <div className="flex justify-between items-center">
                    <div className="flex items-center gap-1 bg-admin-surface-container rounded-md p-0.5 border border-admin-outline-variant/30">
                      <button
                        onClick={() => updateQuantity(item.id, item.variasi_id || null, -1)}
                        className="w-7 h-7 flex items-center justify-center rounded text-admin-on-surface-variant hover:bg-admin-surface-container-highest hover:text-admin-on-surface transition-colors"
                      >
                        <Minus size={14} />
                      </button>
                      <span className="w-8 text-center text-sm font-bold text-admin-on-surface">
                        {item.quantity}
                      </span>
                      <button
                        onClick={() => updateQuantity(item.id, item.variasi_id || null, 1)}
                        disabled={item.quantity >= item.stok}
                        className={`w-7 h-7 flex items-center justify-center rounded text-admin-on-surface-variant transition-colors ${item.quantity >= item.stok ? "opacity-30 cursor-not-allowed" : "hover:bg-admin-surface-container-highest hover:text-admin-on-surface"}`}
                      >
                        <Plus size={14} />
                      </button>
                    </div>
                    <button
                      onClick={() => removeFromCart(item.id, item.variasi_id || null)}
                      className="text-admin-error opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity p-2 hover:bg-admin-error-container rounded-md"
                    >
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          {/* Checkout Summary Block */}
          <div className="p-6 bg-admin-surface-container border-t border-admin-outline-variant/30 flex flex-col gap-4">
            <div className="space-y-2">
              <div className="flex justify-between text-admin-on-surface-variant text-sm font-semibold">
                <span>
                  Subtotal ({cart.reduce((a, b) => a + b.quantity, 0)} item)
                </span>
                <span>Rp {totalBelanja.toLocaleString("id-ID")}</span>
              </div>
            </div>

            <div className="h-px w-full bg-admin-outline-variant/30 my-1"></div>

            <div className="flex justify-between items-end mb-1">
              <span className="text-xl text-admin-on-surface font-bold">
                Total
              </span>
              <span className="text-3xl text-admin-primary font-black leading-none tracking-tight">
                Rp {totalBelanja.toLocaleString("id-ID")}
              </span>
            </div>

            {/* Input Member ID & WhatsApp Pelanggan (Identifikasi Member + Struk WA) */}
            <div className="flex flex-col gap-2 mt-2">
              <span className="text-xs font-bold text-admin-on-surface-variant">
                ID Member Pelanggan (Opsional)
              </span>
              <input
                type="text"
                value={memberId}
                onChange={(e) => setMemberId(e.target.value.toUpperCase())}
                placeholder="ALFA-0002-0192"
                className="w-full bg-admin-background border-2 border-admin-outline-variant/30 rounded-xl px-4 py-2.5 text-sm font-mono font-bold text-admin-on-surface focus:outline-none focus:border-admin-secondary-container transition-colors"
              />
            </div>

            <div className="flex flex-col gap-2 mt-1">
              <span className="text-sm font-bold text-admin-on-surface-variant">
                No. WA Pelanggan / Kirim Struk (Opsional)
              </span>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-admin-outline">
                  +62
                </span>
                <input
                  type="number"
                  value={noWA}
                  onChange={(e) => setNoWA(e.target.value)}
                  placeholder="81234567890"
                  className="w-full bg-admin-background border-2 border-admin-outline-variant/30 rounded-xl pl-12 pr-4 py-3 text-base font-bold text-admin-on-surface focus:outline-none focus:border-admin-secondary-container transition-colors"
                />
              </div>
            </div>

            {/* Input Pembayaran Custom */}
            <div className="flex flex-col gap-2 mt-2">
              <span className="text-sm font-bold text-admin-on-surface-variant">
                Nominal Uang Diterima
              </span>
              <div className="relative">
                <span className="absolute left-4 top-1/2 -translate-y-1/2 text-sm font-bold text-admin-outline">
                  Rp
                </span>
                <input
                  type="number"
                  value={uangDibayar}
                  onChange={(e) =>
                    setUangDibayar(e.target.value ? Number(e.target.value) : "")
                  }
                  placeholder="0"
                  className="w-full bg-admin-background border-2 border-admin-outline-variant/30 rounded-xl pl-10 pr-4 py-3 text-right text-base font-black text-admin-on-surface focus:outline-none focus:border-admin-secondary-container transition-colors"
                />
              </div>
            </div>

            {typeof uangDibayar === "number" && uangDibayar >= totalBelanja && (
              <div className="flex justify-between items-center bg-admin-primary-container/20 border border-admin-primary-container/30 px-4 py-3 rounded-lg mb-2">
                <span className="text-sm font-bold text-admin-on-surface-variant">
                  Kembalian
                </span>
                <span className="text-lg font-black text-admin-primary">
                  Rp {kembalian.toLocaleString("id-ID")}
                </span>
              </div>
            )}

            <div className="flex gap-2">
              <button
                onClick={() => setUangDibayar(totalBelanja)}
                className="w-1/3 bg-admin-surface-container-high hover:bg-admin-surface-container-highest border border-admin-outline-variant/30 text-admin-on-surface font-bold text-sm py-4 rounded-xl transition-all"
              >
                Uang Pas
              </button>

              {pesanSukses ? (
                <div className="w-2/3 bg-admin-primary text-admin-on-primary font-black text-lg py-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-admin-primary/20 animate-pulse">
                  <Printer size={20} /> Sukses!
                </div>
              ) : (
                <button
                  onClick={handleCheckout}
                  disabled={
                    cart.length === 0 ||
                    isCheckout ||
                    (typeof uangDibayar === "number" &&
                      uangDibayar < totalBelanja) ||
                    uangDibayar === ""
                  }
                  className="w-2/3 bg-admin-primary-container hover:bg-admin-primary-fixed text-admin-on-primary-container font-black text-lg py-4 rounded-xl flex items-center justify-center gap-2 transition-all shadow-md disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:bg-admin-primary-container"
                >
                  <Banknote size={24} /> Bayar
                </button>
              )}
            </div>
          </div>
        </aside>
      </div>

      {/* Modal Pilih Variasi Produk di Kasir */}
      {variasiModalProduk && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-admin-surface-container-lowest rounded-2xl p-5 w-full max-w-sm border border-admin-outline-variant/40 shadow-2xl">
            <h3 className="font-bold text-base text-admin-on-surface mb-1">
              Pilih Varian: {variasiModalProduk.nama_produk}
            </h3>
            <p className="text-xs text-admin-on-surface-variant mb-4">
              Pilih satuan yang dibeli pelanggan di kasir
            </p>
            <div className="flex flex-col gap-2">
              {variasiModalProduk.variasi.map((v: any) => (
                <button
                  key={v.id}
                  type="button"
                  disabled={Number(v.stok || 0) <= 0}
                  onClick={() => {
                    addItemWithVariation(variasiModalProduk, v);
                    setVariasiModalProduk(null);
                  }}
                  className="w-full p-3 rounded-xl border border-admin-outline-variant/40 bg-admin-surface-container hover:border-admin-primary flex items-center justify-between text-left disabled:opacity-40"
                >
                  <div>
                    <div className="font-bold text-sm text-admin-on-surface">
                      {v.nama_variasi}
                    </div>
                    <div className="text-[11px] text-admin-on-surface-variant">
                      Stok: {v.stok}
                      {v.harga_grosir > 0 && v.min_grosir > 0
                        ? ` • Grosir ${v.min_grosir}+ @ Rp ${Number(v.harga_grosir).toLocaleString("id-ID")}`
                        : ""}
                    </div>
                  </div>
                  <div className="font-extrabold text-sm text-admin-primary">
                    Rp {Number(v.harga).toLocaleString("id-ID")}
                  </div>
                </button>
              ))}
            </div>
            <button
              type="button"
              onClick={() => setVariasiModalProduk(null)}
              className="mt-4 w-full py-2.5 rounded-xl bg-admin-surface-container-high text-admin-on-surface text-xs font-bold"
            >
              Batal
            </button>
          </div>
        </div>
      )}

      <style
        dangerouslySetInnerHTML={{
          __html: `
        .custom-scrollbar-mini::-webkit-scrollbar { width: 6px; height: 6px; }
        .custom-scrollbar-mini::-webkit-scrollbar-track { background: transparent; }
        .custom-scrollbar-mini::-webkit-scrollbar-thumb { background: var(--color-admin-outline-variant, #374151); border-radius: 4px; }
        .custom-scrollbar-mini::-webkit-scrollbar-thumb:hover { background: var(--color-admin-outline, #4b5563); }
      `,
        }}
      />
    </div>
  );
}
