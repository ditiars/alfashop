"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Link from "next/link";

export default function DetailProdukPage() {
  const params = useParams();
  const router = useRouter();

  const [produk, setProduk] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isTokoBuka, setIsTokoBuka] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedVariasi, setSelectedVariasi] = useState<any>(null);
  const [isFavorited, setIsFavorited] = useState(false);
  const [toastMsg, setToastMsg] = useState("");

  const syncStatus = () => {
    fetch(`/api/status-toko?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((statusData) => {
        const openStatus =
          statusData?.isOpen !== undefined
            ? Boolean(statusData.isOpen)
            : statusData?.is_open !== undefined
            ? Boolean(statusData.is_open)
            : true;
        setIsTokoBuka(openStatus);
        localStorage.setItem("alfashop_store_open", openStatus ? "1" : "0");
      })
      .catch(() => {});
  };

  useEffect(() => {
    if (!params.id) return;

    const cached = localStorage.getItem("alfashop_store_open");
    if (cached !== null) {
      setIsTokoBuka(cached !== "0");
    }

    fetch(`/api/produk/${params.id}?t=${Date.now()}`, { cache: "no-store" })
      .then((r) => r.json())
      .then((prodData) => {
        setProduk(prodData);
        if (prodData && prodData.variasi && prodData.variasi.length > 0) {
          setSelectedVariasi(prodData.variasi[0]);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Gagal load detail produk:", err);
        setIsLoading(false);
      });

    syncStatus();

    const handleStorage = (e: StorageEvent) => {
      if (e.key === "alfashop_store_open" && e.newValue !== null) {
        setIsTokoBuka(e.newValue !== "0");
      }
    };
    window.addEventListener("storage", handleStorage);

    let bc: BroadcastChannel | null = null;
    try {
      bc = new BroadcastChannel("alfashop_sync_channel");
      bc.onmessage = (msg) => {
        if (msg.data?.type === "STORE_STATUS") {
          setIsTokoBuka(Boolean(msg.data.isOpen));
        }
      };
    } catch {}

    const interval = setInterval(syncStatus, 2500);
    window.addEventListener("focus", syncStatus);

    return () => {
      clearInterval(interval);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", syncStatus);
      if (bc) bc.close();
    };
  }, [params.id]);

  if (isLoading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  if (!produk || produk.error) {
    return (
      <div className="bg-surface min-h-screen flex flex-col items-center justify-center p-6 text-center">
        <span className="material-symbols-outlined text-[48px] text-error mb-2">
          sentiment_dissatisfied
        </span>
        <h2 className="text-headline-md font-bold text-on-surface">
          Produk Tidak Ditemukan
        </h2>
        <p className="text-body-sm text-on-surface-variant mt-1 mb-4">
          Produk yang Anda cari mungkin telah dihapus atau tidak tersedia.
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

  // Kalkulasi harga, flash sale & grosir
  const promoNominal =
    produk.is_promo && Number(produk.promo_nominal) > 0
      ? Number(produk.promo_nominal)
      : 0;
  let hargaAsliDisplay = Number(produk.harga_asli || produk.harga || 0);
  let baseHarga = Number(produk.harga || 0);
  let rawHargaGrosir = Number(produk.harga_grosir || 0);
  let minGrosir = Number(produk.min_grosir || 0);
  let stokSekarang = Number(produk.stok || 0);

  if (selectedVariasi) {
    hargaAsliDisplay = Number(selectedVariasi.harga || 0);
    baseHarga = Math.max(0, hargaAsliDisplay - promoNominal);
    stokSekarang = Number(selectedVariasi.stok || 0);
    if (selectedVariasi.harga_grosir && selectedVariasi.min_grosir) {
      rawHargaGrosir = Number(selectedVariasi.harga_grosir);
      minGrosir = Number(selectedVariasi.min_grosir);
    } else {
      rawHargaGrosir = 0;
      minGrosir = 0;
    }
  }

  const hargaGrosir = rawHargaGrosir > 0 ? Math.max(0, rawHargaGrosir - promoNominal) : 0;
  const adaGrosir = hargaGrosir > 0 && minGrosir > 0;
  const isGrosirActive = adaGrosir && qty >= minGrosir;
  const hargaSatuan = isGrosirActive ? hargaGrosir : baseHarga;
  const isDiscounted = isGrosirActive || (promoNominal > 0 && hargaAsliDisplay > hargaSatuan);
  const strikePrice = isGrosirActive ? baseHarga : hargaAsliDisplay;
  const totalBiaya = hargaSatuan * qty;
  const totalHemat = isGrosirActive ? (baseHarga - hargaGrosir) * qty : 0;
  const estimasiPoin = totalBiaya >= 25000 ? 10 : 0;

  const handleAddToCart = (langsungBeli = false) => {
    if (!isTokoBuka) {
      alert("Mohon maaf, toko AlfaShop saat ini sedang TUTUP sementara. Pembelian produk belum dapat diproses.");
      return;
    }

    if (stokSekarang <= 0) {
      alert("Maaf, stok produk ini habis!");
      return;
    }

    const itemToCart: any = {
      id: produk.id,
      nama_produk: produk.nama_produk,
      gambar: produk.gambar_url || produk.gambar || "",
      gambar_url: produk.gambar_url || produk.gambar || "",
      harga: hargaSatuan,
      harga_asli: baseHarga,
      harga_grosir: rawHargaGrosir,
      min_grosir: minGrosir,
      promo_nominal: promoNominal,
      stok: stokSekarang,
      qty: qty,
    };

    if (selectedVariasi) {
      itemToCart.variasi_id = selectedVariasi.id;
      itemToCart.nama_variasi = selectedVariasi.nama_variasi;
    }

    const keranjangLama = JSON.parse(localStorage.getItem("keranjang") || "[]");
    const idx = keranjangLama.findIndex(
      (i: any) =>
        i.id === itemToCart.id && i.variasi_id === itemToCart.variasi_id,
    );

    if (idx !== -1) {
      if (keranjangLama[idx].qty + qty > stokSekarang) {
        alert(`Stok hanya tersisa ${stokSekarang}!`);
        return;
      }
      keranjangLama[idx].qty += qty;
      const newQty = keranjangLama[idx].qty;
      if (adaGrosir && newQty >= minGrosir) {
        keranjangLama[idx].harga = hargaGrosir;
      }
    } else {
      keranjangLama.push(itemToCart);
    }

    localStorage.setItem("keranjang", JSON.stringify(keranjangLama));
    window.dispatchEvent(new Event("storage"));

    if (langsungBeli) {
      router.push("/checkout");
    } else {
      setToastMsg(`${produk.nama_produk} berhasil ditambahkan!`);
      setTimeout(() => setToastMsg(""), 3000);
    }
  };

  return (
    <div className="flex flex-col w-full pb-28 font-sans">
      {/* Toast Alert */}
      {toastMsg && (
        <div className="fixed top-4 left-4 right-4 z-50 max-w-sm mx-auto flex items-center gap-2 p-3.5 rounded-2xl shadow-xl bg-surface-container-lowest border border-surface-container-high animate-in fade-in">
          <span className="material-symbols-outlined text-[20px] text-secondary">
            check_circle
          </span>
          <span className="text-body-sm font-semibold text-on-surface">
            {toastMsg}
          </span>
        </div>
      )}

      <div className="md:grid md:grid-cols-12 md:gap-6 items-start space-y-4 md:space-y-0">
        {/* LEFT COLUMN: Visuals, Delivery, Specs */}
        <div className="md:col-span-6 space-y-4">
          {/* 1. Image Showcase */}
          <div className="relative w-full rounded-3xl bg-surface-container-lowest shadow-sm p-4 flex flex-col gap-3 border border-surface-container-high/60">
            <div className="absolute top-5 right-5 z-10 flex items-center gap-2">
              <button
                onClick={async () => {
                  if (navigator.share) {
                    try {
                      await navigator.share({
                        title: produk.nama_produk,
                        url: window.location.href,
                      });
                    } catch (err: any) {
                      // AbortError terjadi jika pengguna membatalkan dialog share (normal)
                      if (err?.name !== "AbortError") {
                        try {
                          await navigator.clipboard.writeText(window.location.href);
                          alert("Tautan produk berhasil disalin!");
                        } catch (clipErr) {
                          console.error("Gagal menyalin tautan:", clipErr);
                        }
                      }
                    }
                  } else {
                    try {
                      await navigator.clipboard.writeText(window.location.href);
                      alert("Tautan produk berhasil disalin!");
                    } catch (clipErr) {
                      console.error("Gagal menyalin tautan:", clipErr);
                    }
                  }
                }}
                aria-label="Bagikan Produk"
                className="w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md flex items-center justify-center text-on-surface shadow-sm active:scale-95 transition-transform hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[19px]">share</span>
              </button>
              <button
                onClick={() => setIsFavorited(!isFavorited)}
                aria-label="Simpan Favorit"
                className={`w-9 h-9 rounded-full bg-surface-container-lowest/90 backdrop-blur-md flex items-center justify-center shadow-sm active:scale-95 transition-transform hover:bg-surface-container ${
                  isFavorited ? "text-primary-container" : "text-on-surface-variant"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[20px]"
                  style={isFavorited ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  favorite
                </span>
              </button>
            </div>

            {/* Product Visual Canvas */}
            <div className="relative w-full aspect-square rounded-2xl bg-gradient-to-b from-surface-container-low to-surface-container flex items-center justify-center overflow-hidden">
              <img
                src={produk.gambar_url || produk.gambar || "/sembako.png"}
                alt={produk.nama_produk}
                className="w-full h-full object-contain p-6 drop-shadow-md transition-all duration-300 hover:scale-105"
                onError={(e) => {
                  const target = e.currentTarget;
                  if (!target.src.includes("sembako.png")) {
                    target.src = "/sembako.png";
                  }
                }}
              />
              {/* Tag Badges */}
              <div className="absolute bottom-3 left-3 flex flex-wrap gap-1.5 z-10">
                <span className="bg-primary-container text-on-primary text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm">
                  <span
                    className="material-symbols-outlined text-[12px]"
                    style={{ fontVariationSettings: "'FILL' 1" }}
                  >
                    verified
                  </span>
                  Distributor Resmi
                </span>
                <span
                  className={`text-[10px] font-bold px-2.5 py-1 rounded-full flex items-center gap-1 shadow-sm ${
                    stokSekarang > 0
                      ? "bg-secondary text-on-secondary"
                      : "bg-error text-on-error"
                  }`}
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-surface-container-lowest animate-pulse"></span>
                  {stokSekarang > 0
                    ? `Ready ${stokSekarang} Pcs`
                    : "Stok Habis"}
                </span>
              </div>
            </div>
          </div>

          {/* Estimasi Pengiriman */}
          <div className="p-4 sm:p-5 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm flex flex-col gap-2.5">
            <h3 className="text-xs sm:text-sm font-bold text-on-surface flex items-center gap-1.5">
              <span className="material-symbols-outlined text-[18px] text-primary-container">
                local_shipping
              </span>
              Metode &amp; Estimasi Pengiriman
            </h3>
            <div className="flex flex-col gap-2 text-xs">
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-container-low">
                <span className="material-symbols-outlined text-secondary text-[20px] mt-0.5">
                  moped
                </span>
                <div className="flex-1">
                  <div className="font-bold text-on-surface">
                    Kurir Kilat AlfaShop
                  </div>
                  <div className="text-[11px] text-on-surface-variant">
                    Estimasi sampai 30 - 45 menit ke alamat Anda.
                  </div>
                </div>
              </div>
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-surface-container-low">
                <span className="material-symbols-outlined text-tertiary text-[20px] mt-0.5">
                  storefront
                </span>
                <div className="flex-1">
                  <div className="font-bold text-on-surface">
                    Ambil di Toko AlfaShop
                  </div>
                  <div className="text-[11px] text-on-surface-variant">
                    Gratis biaya penanganan, ambil saat pesanan siap.
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Komponen Paket Bundling (Jika Produk adalah Bundling) */}
          {produk.is_bundle && produk.bundle_items && produk.bundle_items.length > 0 && (
            <div className="p-4 sm:p-5 bg-purple-50/70 border border-purple-200/80 rounded-2xl shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs sm:text-sm font-black text-purple-900 flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-[20px] text-purple-700">
                    package_2
                  </span>
                  Isi Produk Paket Bundling Ini ({produk.bundle_items.length} Barang):
                </h3>
                <span className="text-[10px] font-black uppercase tracking-wider bg-purple-600 text-white px-2 py-0.5 rounded-full shadow-xs">
                  Hemat Paket
                </span>
              </div>
              <div className="grid grid-cols-1 gap-2">
                {produk.bundle_items.map((subItem: any, idx: number) => (
                  <div
                    key={idx}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl bg-white border border-purple-100 shadow-xs"
                  >
                    <img
                      src={subItem.gambar_url || "/sembako.png"}
                      alt={subItem.nama_produk}
                      className="w-10 h-10 rounded-lg object-cover bg-gray-50 shrink-0"
                      onError={(e) => {
                        const t = e.currentTarget;
                        if (!t.src.includes("sembako.png")) t.src = "/sembako.png";
                      }}
                    />
                    <div className="flex-1 min-w-0">
                      <div className="text-xs font-bold text-gray-900 truncate">
                        {subItem.nama_produk}
                      </div>
                      <div className="text-[10px] text-gray-500">
                        {subItem.satuan ? `Satuan: ${subItem.satuan}` : "Kualitas Terbaik"}
                      </div>
                    </div>
                    <span className="text-xs font-black text-purple-700 bg-purple-100 px-2.5 py-1 rounded-lg shrink-0">
                      x{subItem.jumlah || 1}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Deskripsi & Spesifikasi Produk */}
          <div className="p-4 sm:p-5 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm flex flex-col gap-2">
            <h3 className="text-xs sm:text-sm font-bold text-on-surface">
              Deskripsi &amp; Spesifikasi Produk
            </h3>
            <p className="text-xs sm:text-sm text-on-surface-variant leading-relaxed">
              {produk.deskripsi ||
                "Produk sembako kualitas pilihan terjamin dari AlfaShop. Dikemas rapi dengan garansi keaslian 100% langsung dari pabrik."}
            </p>
            <div className="mt-2 pt-2 border-t border-surface-container-high/60 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-on-surface-variant">Kondisi:</span>{" "}
                <strong className="text-on-surface">Baru / Tersegel</strong>
              </div>
              <div>
                <span className="text-on-surface-variant">Stok Tersedia:</span>{" "}
                <strong className="text-on-surface">{stokSekarang} Pcs</strong>
              </div>
            </div>
          </div>
        </div>

        {/* RIGHT COLUMN: Info, Pricing, Wholesale, Buy CTAs */}
        <div className="md:col-span-6 space-y-4">
          {/* Title & Basic Price Card */}
          <div className="p-4 sm:p-5 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm flex flex-col gap-2">
            <span className="text-xs text-on-surface-variant font-medium">
              Kategori: {produk.kategori || "Sembako"}
            </span>
            <h1 className="text-lg sm:text-xl font-bold text-on-surface leading-snug">
              {produk.nama_produk}
            </h1>

            {/* Pricing Row */}
            <div className="flex items-baseline gap-2 flex-wrap mt-1">
              <span className="text-2xl sm:text-3xl font-extrabold text-primary-container">
                Rp {hargaSatuan.toLocaleString("id-ID")}
              </span>
              {isDiscounted && (
                <span className="text-sm text-on-surface-variant line-through">
                  Rp {strikePrice.toLocaleString("id-ID")}
                </span>
              )}
              {promoNominal > 0 && (
                <span className="bg-red-600 text-white text-[10px] font-black px-2 py-0.5 rounded-full shadow-xs">
                  Flash Sale -Rp {promoNominal.toLocaleString("id-ID")}
                </span>
              )}
              <span className="text-xs text-on-surface-variant font-medium">
                / pcs
              </span>
            </div>

            {/* Point badge */}
            <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-tertiary bg-tertiary-fixed/30 px-3 py-1.5 rounded-xl w-max mt-1">
              <span
                className="material-symbols-outlined text-[15px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                stars
              </span>
              {estimasiPoin > 0
                ? "Dapatkan +10 AlfaPoin untuk pembelian ini"
                : "Belanja min. Rp 25.000 di checkout untuk dapat +10 AlfaPoin"}
            </div>
          </div>

          {/* Variasi Produk (Jika Ada) */}
          {produk.variasi && produk.variasi.length > 0 && (
            <div className="p-4 sm:p-5 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm flex flex-col gap-2.5">
              <label className="text-xs sm:text-sm font-bold text-on-surface">
                Pilih Varian Produk
              </label>
              <div className="flex flex-wrap gap-2">
                {produk.variasi.map((v: any) => {
                  const isSelected = selectedVariasi?.id === v.id;
                  return (
                    <button
                      key={v.id}
                      onClick={() => setSelectedVariasi(v)}
                      className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm border transition-all ${
                        isSelected
                          ? "bg-primary-container text-on-primary border-primary-container font-bold shadow-sm"
                          : "bg-surface-container-low text-on-surface border-surface-container-high hover:bg-surface-container"
                      }`}
                    >
                      {v.nama_variasi} - Rp {Number(v.harga).toLocaleString("id-ID")}
                    </button>
                  );
                })}
              </div>
            </div>
          )}

          {/* Kalkulator Grosir Interaktif */}
          {adaGrosir && (
            <div className="p-4 sm:p-5 bg-gradient-to-br from-surface-container-low via-surface-container-low to-secondary-container/20 rounded-2xl border border-secondary/20 shadow-sm flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5">
                  <span className="material-symbols-outlined text-secondary text-[22px]">
                    calculate
                  </span>
                  <h3 className="text-sm sm:text-base font-bold text-on-surface">
                    Kalkulator Grosir
                  </h3>
                </div>
                <span className="text-[11px] font-bold text-secondary bg-secondary-container px-2.5 py-0.5 rounded-full">
                  Hemat Kuantiti
                </span>
              </div>

              {/* Tier Cards */}
              <div className="grid grid-cols-2 gap-2.5">
                {/* Eceran Tier */}
                <div
                  className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                    !isGrosirActive
                      ? "bg-surface-container-lowest border-primary-container shadow-sm"
                      : "bg-surface-container-lowest/60 border-surface-container-high"
                  }`}
                >
                  <div>
                    <span className="text-[11px] font-bold text-on-surface-variant">
                      Eceran (1 - {minGrosir - 1} Pcs)
                    </span>
                    <div className="text-sm sm:text-base font-extrabold text-on-surface mt-1">
                      Rp {baseHarga.toLocaleString("id-ID")}
                    </div>
                  </div>
                  <span className="text-[10px] text-on-surface-variant mt-2">
                    Harga Reguler
                  </span>
                </div>

                {/* Grosir Tier */}
                <div
                  className={`p-3 rounded-xl border flex flex-col justify-between transition-all ${
                    isGrosirActive
                      ? "bg-secondary-container/30 border-secondary shadow-sm"
                      : "bg-surface-container-lowest/60 border-surface-container-high"
                  }`}
                >
                  <div>
                    <span className="text-[11px] font-bold text-secondary">
                      Grosir ({minGrosir}+ Pcs)
                    </span>
                    <div className="text-sm sm:text-base font-extrabold text-secondary mt-1">
                      Rp {hargaGrosir.toLocaleString("id-ID")}
                    </div>
                  </div>
                  <span className="text-[10px] text-secondary font-bold mt-2">
                    Hemat Rp {(baseHarga - hargaGrosir).toLocaleString("id-ID")}/pcs!
                  </span>
                </div>
              </div>

              {/* Stepper Kuantiti */}
              <div className="flex items-center justify-between pt-2 border-t border-surface-container-high/60">
                <div className="flex flex-col">
                  <span className="text-xs sm:text-sm font-bold text-on-surface">
                    Atur Jumlah
                  </span>
                  {isGrosirActive ? (
                    <span className="text-[11px] font-bold text-secondary">
                      ✓ Grosir Aktif (Hemat Rp {totalHemat.toLocaleString("id-ID")})
                    </span>
                  ) : (
                    <span className="text-[11px] text-on-surface-variant">
                      Tambah {minGrosir - qty} pcs lagi untuk harga grosir
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-2 bg-surface-container-lowest rounded-xl p-1 border border-surface-container-high shadow-sm">
                  <button
                    onClick={() => setQty(Math.max(1, qty - 1))}
                    className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface active:scale-95 hover:bg-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">
                      remove
                    </span>
                  </button>
                  <input
                    type="number"
                    min={1}
                    max={stokSekarang}
                    value={qty}
                    onChange={(e) => {
                      const val = parseInt(e.target.value) || 1;
                      setQty(Math.max(1, Math.min(stokSekarang, val)));
                    }}
                    className="w-12 text-center font-bold text-on-surface text-sm outline-none bg-transparent"
                  />
                  <button
                    onClick={() => setQty(Math.min(stokSekarang, qty + 1))}
                    className="w-8 h-8 rounded-lg bg-surface-container flex items-center justify-center text-on-surface active:scale-95 hover:bg-surface-container-high transition-colors"
                  >
                    <span className="material-symbols-outlined text-[18px]">add</span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* Desktop Direct Purchase Box */}
          <div className="hidden md:flex flex-col gap-3 p-5 bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm">
            <div className="flex items-baseline justify-between">
              <span className="text-xs text-on-surface-variant font-medium">
                Total Biaya ({qty} barang):
              </span>
              <span className="text-2xl font-black text-primary-container">
                Rp {totalBiaya.toLocaleString("id-ID")}
              </span>
            </div>

            {!isTokoBuka && (
              <div className="p-3 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 font-semibold flex items-center gap-2">
                <span className="material-symbols-outlined text-[18px] text-red-600">storefront</span>
                <span>Toko AlfaShop sedang tutup sementara. Pemesanan dinonaktifkan.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3 mt-1">
              <button
                disabled={!isTokoBuka || stokSekarang <= 0}
                onClick={() => handleAddToCart(false)}
                className="h-12 rounded-xl bg-surface-container text-on-surface font-bold text-xs sm:text-sm flex items-center justify-center gap-1.5 active:scale-95 border border-surface-container-high hover:bg-surface-container-high transition-colors disabled:opacity-50"
              >
                <span className="material-symbols-outlined text-[18px]">
                  add_shopping_cart
                </span>
                {!isTokoBuka ? "Toko Tutup" : "+ Keranjang"}
              </button>
              <button
                disabled={!isTokoBuka || stokSekarang <= 0}
                onClick={() => handleAddToCart(true)}
                className="h-12 rounded-xl bg-primary-container text-on-primary font-bold text-xs sm:text-sm flex items-center justify-center gap-1 shadow-md active:scale-95 hover:bg-primary-fixed transition-colors disabled:opacity-50"
              >
                {!isTokoBuka ? "Toko Tutup" : "Beli Sekarang"}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container-high p-3 pb-safe shadow-lg">
        <div className="w-full max-w-xl mx-auto flex items-center justify-between gap-3 px-2">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant">
              Total ({qty} barang):
            </span>
            <span className="text-lg font-black text-primary-container leading-none">
              Rp {totalBiaya.toLocaleString("id-ID")}
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              disabled={!isTokoBuka || stokSekarang <= 0}
              onClick={() => handleAddToCart(false)}
              className="h-11 px-3.5 rounded-xl bg-surface-container text-on-surface font-bold text-xs flex items-center justify-center gap-1 active:scale-95 border border-surface-container-high disabled:opacity-50"
            >
              <span className="material-symbols-outlined text-[18px]">
                add_shopping_cart
              </span>
              {!isTokoBuka ? "Tutup" : "+ Keranjang"}
            </button>
            <button
              disabled={!isTokoBuka || stokSekarang <= 0}
              onClick={() => handleAddToCart(true)}
              className="h-11 px-4 rounded-xl bg-primary-container text-on-primary font-bold text-xs flex items-center justify-center gap-1 shadow-sm active:scale-95 disabled:opacity-50"
            >
              {!isTokoBuka ? "Tutup" : "Beli Sekarang"}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
