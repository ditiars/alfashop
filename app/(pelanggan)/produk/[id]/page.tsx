"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";

export default function DetailProdukPage() {
  const params = useParams();
  const router = useRouter();

  const [produk, setProduk] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [qty, setQty] = useState(1);
  const [selectedVariasi, setSelectedVariasi] = useState<any>(null);

  useEffect(() => {
    fetch(`/api/produk/${params.id}`)
      .then((res) => res.json())
      .then((data) => {
        setProduk(data);
        if (data && data.variasi && data.variasi.length > 0) {
          // Pilih variasi pertama secara default
          setSelectedVariasi(data.variasi[0]);
        }
        setIsLoading(false);
      })
      .catch((err) => {
        console.error("Gagal load detail:", err);
        setIsLoading(false);
      });
  }, [params.id]);

  // Kalkulasi harga saat ini
  let currentHarga = produk?.harga || 0;
  let currentStok = produk?.stok || 0;

  if (selectedVariasi) {
    currentStok = selectedVariasi.stok;
    // Cek harga grosir
    if (
      selectedVariasi.harga_grosir &&
      selectedVariasi.min_grosir &&
      qty >= selectedVariasi.min_grosir
    ) {
      currentHarga = selectedVariasi.harga_grosir;
    } else {
      currentHarga = selectedVariasi.harga;
    }
  }

  if (isLoading)
    return (
      <div className="flex justify-center items-center h-screen bg-slate-50 max-w-md mx-auto">
        <p className="text-emerald-600 font-bold animate-pulse">
          Memuat Detail Produk...
        </p>
      </div>
    );

  if (!produk || produk.error)
    return (
      <div className="flex flex-col justify-center items-center h-screen bg-slate-50 p-10 text-center max-w-md mx-auto">
        <p className="text-slate-500 font-bold mb-4">
          Waduh, produk tidak ditemukan di database!
        </p>
        <button
          onClick={() => router.back()}
          className="text-emerald-600 font-bold border-b border-emerald-600 pb-1"
        >
          Kembali ke Katalog
        </button>
      </div>
    );

  return (
    // Tambahkan max-w-md mx-auto agar background utamanya ikut ke tengah
    <div className="bg-slate-50 text-slate-800 min-h-screen relative z-[60] font-sans max-w-md mx-auto shadow-2xl">
      <link
        href="https://fonts.googleapis.com/css2?family=Material+Symbols+Outlined:wght,FILL@100..700,0..1&display=swap"
        rel="stylesheet"
      />

      {/* Top App Bar (Glassmorphism) */}
      <header className="bg-white/60 backdrop-blur-md fixed top-0 left-1/2 -translate-x-1/2 z-50 flex items-center justify-between px-6 py-4 w-full max-w-md border-b border-white/40 shadow-sm">
        <button
          onClick={() => router.back()}
          className="text-emerald-700 bg-white p-2 rounded-full active:scale-90 transition-transform shadow-sm"
        >
          <span className="material-symbols-outlined">arrow_back</span>
        </button>
        <h1 className="text-lg font-bold tracking-tight text-slate-800">
          Detail Produk
        </h1>
        <button className="text-emerald-700 bg-white p-2 rounded-full active:scale-90 transition-transform shadow-sm">
          <span className="material-symbols-outlined">favorite_border</span>
        </button>
      </header>

      <main className="pb-32 pt-16">
        {/* Gambar Produk */}
        <div className="relative w-full h-[380px] bg-white overflow-hidden flex justify-center items-center border-b border-rose-50">
          {produk.gambar_url ? (
            <img
              alt={produk.nama_produk}
              className="w-full h-full object-cover"
              src={produk.gambar_url}
            />
          ) : (
            <div className="flex flex-col items-center text-rose-200">
              <span className="material-symbols-outlined text-8xl">
                inventory_2
              </span>
              <p className="text-xs font-bold mt-2">Belum ada foto</p>
            </div>
          )}
          <div className="absolute inset-0 bg-gradient-to-t from-[#fef7ff]/60 to-transparent"></div>
        </div>

        {/* Konten Detail */}
        <div className="px-6 -mt-8 relative z-10">
          <div className="bg-white/80 backdrop-blur-sm p-6 rounded-t-[32px] shadow-[0_-10px_40px_rgba(0,0,0,0.05)] border border-white/50 relative z-10">
            <div className="flex flex-col gap-1 mb-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-[10px] font-black text-white bg-emerald-500 px-3 py-1 rounded-full w-max uppercase tracking-widest shadow-sm">
                  {produk.kategori || "Sembako"}
                </span>
                {produk.is_promo && !selectedVariasi && (
                  <span className="text-[10px] font-black text-white bg-rose-600 px-2.5 py-0.5 rounded-full uppercase tracking-wider shadow-sm flex items-center gap-1">
                    <span className="material-symbols-outlined text-[13px]">sell</span>
                    Hemat Rp {produk.promo_nominal?.toLocaleString("id-ID")}
                  </span>
                )}
              </div>
              <h2 className="text-2xl font-bold text-slate-800 mt-2 leading-tight">
                {produk.nama_produk}
              </h2>
              <div className="flex items-baseline gap-2 mt-1">
                <span className="text-2xl font-black text-emerald-600">
                  Rp {currentHarga.toLocaleString("id-ID")}
                </span>
                {produk.is_promo && !selectedVariasi && (
                  <span className="text-sm font-bold text-slate-400 line-through">
                    Rp {produk.harga_asli?.toLocaleString("id-ID")}
                  </span>
                )}
                <span className="text-sm font-bold text-slate-400">
                  /
                  {selectedVariasi
                    ? selectedVariasi.nama_variasi
                    : produk.satuan}
                </span>
              </div>
              {selectedVariasi?.harga_grosir && selectedVariasi?.min_grosir && (
                <div className="text-xs font-semibold text-amber-500 mt-1">
                  Beli {selectedVariasi.min_grosir}+ dapat harga grosir Rp{" "}
                  {selectedVariasi.harga_grosir.toLocaleString("id-ID")}
                </div>
              )}
            </div>

            {/* Pilihan Variasi */}
            {produk.variasi && produk.variasi.length > 0 && (
              <div className="mb-6">
                <h3 className="text-sm font-bold text-slate-800 mb-3">
                  Pilih Satuan <span className="text-red-500">*</span>
                </h3>
                <div className="flex flex-wrap gap-2">
                  {produk.variasi.map((v: any) => (
                    <button
                      key={v.id}
                      onClick={() => {
                        setSelectedVariasi(v);
                        setQty(1); // Reset qty saat ganti variasi
                      }}
                      className={`px-4 py-2 rounded-xl text-sm font-bold border-2 transition-all active:scale-95 ${
                        selectedVariasi?.id === v.id
                          ? "border-emerald-500 bg-emerald-50 text-emerald-700"
                          : "border-slate-200 bg-white text-slate-600 hover:border-emerald-200"
                      }`}
                    >
                      {v.nama_variasi}
                    </button>
                  ))}
                </div>
              </div>
            )}

            {/* Deskripsi */}
            <div className="bg-emerald-50/50 p-5 rounded-2xl border border-emerald-100/50 mb-6">
              <h3 className="text-sm font-bold text-emerald-900 mb-2">
                Tentang Produk
              </h3>
              <p className="text-sm text-slate-600 leading-relaxed font-medium">
                {produk.deskripsi ||
                  "Barang berkualitas pilihan Alfashop. Cocok untuk memenuhi kebutuhan harian Anda dengan harga terjangkau."}
              </p>
            </div>

            {/* Info Tambahan */}
            <div className="space-y-4 mb-8">
              <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-200">
                <span className="text-sm font-semibold text-slate-500">
                  Stok Tersedia
                </span>
                <span className="text-sm font-bold text-emerald-600 bg-emerald-100 px-3 py-1 rounded-lg">
                  {currentStok}
                </span>
              </div>
              <div className="flex justify-between items-center pb-3 border-b border-dashed border-slate-200">
                <span className="text-sm font-semibold text-slate-500">
                  Metode Bayar
                </span>
                <span className="text-sm font-bold text-slate-600 bg-slate-100 px-3 py-1 rounded-lg">
                  Tunai / Kasir
                </span>
              </div>
            </div>

            {/* Jumlah Beli */}
            <div className="flex items-center justify-between bg-white p-4 rounded-2xl border border-slate-100 shadow-sm">
              <span className="text-sm font-bold text-slate-700">
                Jumlah Pesanan
              </span>
              <div className="flex items-center gap-4">
                <button
                  onClick={() => setQty(Math.max(1, qty - 1))}
                  disabled={qty <= 1}
                  className="w-10 h-10 rounded-full bg-slate-50 border border-slate-200 text-slate-600 flex items-center justify-center font-bold text-lg active:scale-95 transition-all shadow-sm disabled:opacity-50"
                >
                  -
                </button>
                <span className="text-lg font-bold w-6 text-center text-slate-800">
                  {qty}
                </span>
                <button
                  onClick={() => setQty(Math.min(currentStok, qty + 1))}
                  disabled={qty >= currentStok}
                  className="w-10 h-10 rounded-full bg-emerald-500 text-white flex items-center justify-center font-bold text-lg active:scale-95 transition-all shadow-md shadow-emerald-500/30 disabled:opacity-50 disabled:bg-slate-300 disabled:shadow-none"
                >
                  +
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Bar Bawah (Glassmorphism) */}
      <div className="fixed bottom-0 left-1/2 -translate-x-1/2 w-full max-w-md z-[70] bg-white/70 backdrop-blur-xl px-6 pb-6 pt-4 border-t border-white/50 shadow-[0_-20px_40px_rgba(0,0,0,0.05)] rounded-t-[2.5rem]">
        <div className="flex gap-3">
          <button
            onClick={() => window.open("https://wa.me/6281234567890", "_blank")}
            className="p-4 bg-white border border-slate-200 text-emerald-600 rounded-2xl active:scale-95 transition-transform flex items-center justify-center shadow-sm hover:bg-slate-50"
          >
            <span className="material-symbols-outlined">chat_bubble</span>
          </button>
          <button
            onClick={() => {
              if (currentStok <= 0) return;
              if (
                produk.variasi &&
                produk.variasi.length > 0 &&
                !selectedVariasi
              ) {
                alert("Pilih satuan terlebih dahulu!");
                return;
              }

              const keranjangLama = JSON.parse(
                localStorage.getItem("keranjang") || "[]",
              );

              // Kunci pencarian keranjang: id produk dan id variasi (jika ada)
              const cartItemId = selectedVariasi
                ? `${produk.id}-${selectedVariasi.id}`
                : produk.id;
              const indexBarang = keranjangLama.findIndex(
                (i: any) => i.cartItemId === cartItemId,
              );

              if (indexBarang !== -1) {
                if (keranjangLama[indexBarang].qty + qty > currentStok) {
                  alert(
                    `Maaf, stok ${selectedVariasi ? selectedVariasi.nama_variasi : ""} hanya tersisa ${currentStok}`,
                  );
                  return;
                }
                keranjangLama[indexBarang].qty += qty;
                keranjangLama[indexBarang].harga = currentHarga; // Update harga jika berubah jadi grosir
              } else {
                keranjangLama.push({
                  ...produk,
                  cartItemId,
                  qty,
                  harga: currentHarga, // Harga akhir setelah grosir
                  satuan: selectedVariasi
                    ? selectedVariasi.nama_variasi
                    : produk.satuan,
                  stok: currentStok, // Stok patokan checkout
                });
              }

              localStorage.setItem("keranjang", JSON.stringify(keranjangLama));
              window.dispatchEvent(new Event("storage"));
              router.push("/checkout"); // Atau bisa diganti router.push('/keranjang') jika ada
            }}
            disabled={currentStok <= 0}
            className={`flex-1 font-bold text-[15px] py-4 rounded-2xl active:scale-95 transition-all flex items-center justify-center gap-2 ${
              currentStok > 0
                ? "bg-emerald-500 text-white shadow-lg shadow-emerald-500/30 hover:bg-emerald-600"
                : "bg-slate-300 text-slate-500 cursor-not-allowed shadow-none"
            }`}
          >
            <span className="material-symbols-outlined">shopping_basket</span>
            {currentStok > 0 ? "Masuk Keranjang" : "Stok Habis"}
          </button>
        </div>
      </div>
    </div>
  );
}
