"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Truck,
  ShoppingBag,
  Trash2,
  Receipt,
  CheckCircle2,
  Loader2,
  User,
  Smartphone,
  MapPin,
  Navigation,
  Plus,
  Minus,
  Tag,
  XCircle,
  Store,
} from "lucide-react";

export default function CheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"antar" | "ambil">("antar");
  const [isMounted, setIsMounted] = useState(false);
  const [ongkirDB, setOngkirDB] = useState(0); // ongkir dari pengaturan toko

  // State voucher
  const [kodeVoucher, setKodeVoucher] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [potonganVoucher, setPotonganVoucher] = useState(0);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherPesan, setVoucherPesan] = useState<{
    teks: string;
    ok: boolean;
  } | null>(null);

  const [formData, setFormData] = useState({
    userId: 0,
    fullName: "",
    whatsapp: "",
    address: "",
    mapLink: "",
    latitude: "",
    longitude: "",
    storeLocation: "",
  });

  useEffect(() => {
    setIsMounted(true);

    // 1. Tarik data keranjang
    const dataKeranjang = JSON.parse(localStorage.getItem("keranjang") || "[]");
    setCartItems(dataKeranjang);

    // 2. Tarik ingatan browser
    const userLoggedIn = localStorage.getItem("user");
    const savedAddress = localStorage.getItem("savedAddress") || "";
    const savedWA = localStorage.getItem("savedWA") || "";
    const savedName = localStorage.getItem("savedName") || "";
    const savedMap = localStorage.getItem("savedMap") || "";

    let userId = 1;
    let initialName = savedName;
    let initialWA = savedWA;

    if (userLoggedIn) {
      try {
        const user = JSON.parse(userLoggedIn);
        if (user.id) userId = user.id;
        initialName = user.name || savedName;
        initialWA = user.whatsapp || user.no_wa || savedWA;
      } catch (e) {}
    }

    setFormData({
      userId: userId,
      fullName: initialName,
      whatsapp: initialWA,
      address: savedAddress,
      mapLink: savedMap,
      latitude: "",
      longitude: "",
      storeLocation: "",
    });

    // Fetch latest profile data
    fetch(`/api/profil?id=${userId}`)
      .then((r) => (r.ok ? r.json() : Promise.reject()))
      .then((data) => {
        setFormData((prev) => ({
          ...prev,
          fullName: data.nama || prev.fullName,
          whatsapp: data.whatsapp || prev.whatsapp,
          address: data.alamat || prev.address,
        }));
      })
      .catch(() => {});

    // 3. Ambil ongkir dari localStorage (disimpan saat homepage load dari /api/pengaturan)
    //    Gunakan cache dulu untuk kecepatan, tapi tetap fetch yang terbaru agar selalu update
    const cachedOngkir = localStorage.getItem("ongkir");
    if (cachedOngkir !== null) {
      setOngkirDB(parseInt(cachedOngkir) || 0);
    }

    // Selalu fetch terbaru dari server untuk menghindari cache usang (terutama jika tadi ongkir 0 karena API lama)
    fetch("/api/pengaturan")
      .then((r) => r.json())
      .then((d) => {
        if (d.ongkir !== undefined) {
          const nilai = parseInt(d.ongkir) || 0;
          setOngkirDB(nilai);
          localStorage.setItem("ongkir", String(nilai));
        }
      })
      .catch(() => {});
  }, []);

  const getItemPrice = (item: any) => {
    if (
      item.harga_grosir > 0 &&
      item.min_grosir > 0 &&
      item.qty >= item.min_grosir
    ) {
      return item.harga_grosir;
    }
    return item.harga;
  };

  const subtotal = cartItems.reduce(
    (acc, item) => acc + getItemPrice(item) * (item.qty || 1),
    0,
  );

  useEffect(() => {
    if (isMounted && subtotal < 150000 && deliveryMode === "antar") {
      setDeliveryMode("ambil");
    }
  }, [subtotal, deliveryMode, isMounted]);

  const ongkir =
    deliveryMode === "antar" && cartItems.length > 0 ? ongkirDB : 0;
  const total = subtotal + ongkir - potonganVoucher;

  const hapusItem = (index: number) => {
    const baru = [...cartItems];
    baru.splice(index, 1);
    setCartItems(baru);
    localStorage.setItem("keranjang", JSON.stringify(baru));
    window.dispatchEvent(new Event("storage"));
    // Reset voucher jika keranjang berubah
    setPotonganVoucher(0);
    setKodeVoucher("");
    setVoucherInput("");
    setVoucherPesan(null);
  };

  const updateQty = (index: number, delta: number) => {
    const baru = [...cartItems];
    const currentQty = baru[index].qty || 1;
    const newQty = currentQty + delta;

    if (newQty < 1) {
      hapusItem(index);
      return;
    }

    if (baru[index].stok !== undefined && newQty > baru[index].stok) {
      alert(`Maaf bosku, stok cuma sisa ${baru[index].stok} pcs saja!`);
      return;
    }

    baru[index].qty = newQty;
    setCartItems(baru);
    localStorage.setItem("keranjang", JSON.stringify(baru));
    window.dispatchEvent(new Event("storage"));
    // Reset voucher jika qty berubah (subtotal berubah)
    setPotonganVoucher(0);
    setKodeVoucher("");
    setVoucherInput("");
    setVoucherPesan(null);
  };

  // AMBIL GPS
  const ambilLokasiGPS = () => {
    if (!navigator.geolocation)
      return alert("Browser kamu tidak mendukung GPS bosku!");

    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const lat = position.coords.latitude;
        const lng = position.coords.longitude;
        const url = `https://www.google.com/maps?q=${lat},${lng}`;
        setFormData({
          ...formData,
          mapLink: url,
          latitude: lat.toString(),
          longitude: lng.toString(),
        });
        setLocLoading(false);
        alert("Lokasi GPS berhasil dikunci! 📍");
      },
      () => {
        setLocLoading(false);
        alert(
          "Gagal mengambil lokasi. Pastikan izin lokasi (GPS) sudah aktif di HP/Browser kamu.",
        );
      },
    );
  };

  // TERAPKAN VOUCHER
  const handleApplyVoucher = async () => {
    if (!voucherInput.trim()) return;
    setVoucherLoading(true);
    setVoucherPesan(null);
    try {
      const res = await fetch("/api/voucher/cek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ kode: voucherInput.trim(), subtotal }),
      });
      const data = await res.json();
      if (data.valid) {
        setPotonganVoucher(data.potongan);
        setKodeVoucher(data.kode);
        setVoucherPesan({ teks: data.pesan, ok: true });
      } else {
        setPotonganVoucher(0);
        setKodeVoucher("");
        setVoucherPesan({ teks: data.pesan, ok: false });
      }
    } catch {
      setVoucherPesan({ teks: "Gagal memeriksa voucher.", ok: false });
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleRemoveVoucher = () => {
    setPotonganVoucher(0);
    setKodeVoucher("");
    setVoucherInput("");
    setVoucherPesan(null);
  };

  // CHECKOUT
  const handleCheckout = async () => {
    if (cartItems.length === 0) return alert("Keranjang masih kosong bosku!");
    if (!formData.fullName || !formData.whatsapp)
      return alert("Nama dan WA wajib diisi!");
    if (deliveryMode === "antar" && !formData.address)
      return alert("Alamat pengiriman wajib diisi!");
    if (deliveryMode === "antar" && subtotal < 150000)
      return alert(
        "Belanja minimal Rp 150.000 untuk menggunakan fitur Antar Kurir!",
      );

    setLoading(true);
    try {
      const alamatFinal =
        deliveryMode === "antar"
          ? `${formData.address}${formData.mapLink ? ` (GPS: ${formData.mapLink})` : ""}`
          : `Ambil di Toko Pusat AlfaShop`;

      localStorage.setItem("savedName", formData.fullName);
      localStorage.setItem("savedWA", formData.whatsapp);
      if (deliveryMode === "antar") {
        localStorage.setItem("savedAddress", formData.address);
        localStorage.setItem("savedMap", formData.mapLink);
      }

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: formData.userId,
          fullName: formData.fullName,
          whatsapp: formData.whatsapp,
          address: alamatFinal,
          ongkir: ongkir,
          items: cartItems,
          kode_voucher: kodeVoucher || null,
          potongan_harga: potonganVoucher,
          latitude: deliveryMode === "antar" ? formData.latitude : null,
          longitude: deliveryMode === "antar" ? formData.longitude : null,
        }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        localStorage.removeItem("keranjang");
        window.dispatchEvent(new Event("storage"));
        alert(
          "Pesanan Berhasil Dibuat! Notifikasi telah dikirim ke WhatsApp Anda. 🎉",
        );
        router.push("/sukses");
        return;
      } else {
        alert(`Gagal memproses pesanan: ${data.message}`);
      }
    } catch (error) {
      console.error(error);
      alert("Terjadi kesalahan jaringan.");
    } finally {
      setLoading(false);
    }
  };

  if (!isMounted) return null;

  return (
    <div className="flex flex-col pb-32 -mt-16 -mx-4 md:-mx-8 bg-slate-50 text-slate-800 min-h-screen font-sans pt-20">
      <main className="flex-grow px-4 md:px-8 space-y-6 max-w-3xl mx-auto w-full">
        {/* Product List Card */}
        <section className="bg-white border border-slate-100 rounded-3xl p-4 md:p-6 shadow-sm">
          <h2 className="font-sans text-[20px] font-bold text-slate-800 mb-4">
            Keranjang Anda
          </h2>

          {cartItems.length === 0 ? (
            <div className="text-center py-8">
              <ShoppingBag className="mx-auto text-slate-300 mb-2" size={48} />
              <p className="text-slate-500 text-[16px] font-medium">
                Keranjang masih kosong...
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              {cartItems.map((item, idx) => (
                <div
                  key={idx}
                  className="flex gap-4 p-4 border border-slate-100 rounded-2xl bg-slate-50/50 relative group hover:shadow-md transition-shadow"
                >
                  <div className="w-20 h-20 rounded-xl border border-slate-200 overflow-hidden bg-white flex-shrink-0 flex items-center justify-center">
                    {item.gambar_url ? (
                      <img
                        className="w-full h-full object-cover"
                        src={item.gambar_url}
                        alt={item.nama_produk}
                      />
                    ) : (
                      <ShoppingBag className="text-slate-300" size={32} />
                    )}
                  </div>
                  <div className="flex-grow flex flex-col justify-between pr-8">
                    <div>
                      <h3 className="font-sans font-bold text-[15px] leading-tight text-slate-800 line-clamp-2">
                        {item.nama_produk}
                      </h3>
                      {item.is_bundle ? (
                        <span className="inline-block px-2.5 py-1 bg-emerald-100 rounded-full font-sans font-bold text-[10px] text-emerald-800 mt-1">
                          PAKET HEMAT
                        </span>
                      ) : item.variasi_id ? (
                        <span className="inline-block px-2.5 py-1 bg-emerald-50 border border-emerald-100 rounded-full font-sans font-medium text-[10px] text-emerald-700 mt-1">
                          Variasi Pilihan
                        </span>
                      ) : null}
                    </div>
                    <div className="flex justify-between items-end mt-2">
                      <div className="flex flex-col">
                        {item.harga_grosir > 0 &&
                          item.min_grosir > 0 &&
                          item.qty >= item.min_grosir && (
                            <span className="text-[10px] font-bold text-emerald-600 uppercase tracking-wide">
                              Harga Grosir
                            </span>
                          )}
                        <span className="font-sans text-[16px] text-emerald-600 font-bold leading-none">
                          Rp{" "}
                          {(
                            getItemPrice(item) * (item.qty || 1)
                          ).toLocaleString("id-ID")}
                        </span>
                      </div>
                      <div className="flex items-center gap-3 bg-white border border-slate-200 rounded-full px-2 py-1 absolute bottom-4 right-4 shadow-sm">
                        <button
                          onClick={() => updateQty(idx, -1)}
                          className="w-7 h-7 rounded-full bg-slate-50 text-slate-600 flex items-center justify-center hover:bg-slate-100 transition-colors active:scale-90"
                        >
                          <Minus size={14} strokeWidth={2.5} />
                        </button>
                        <span className="font-sans font-bold text-[14px] w-4 text-center">
                          {item.qty || 1}
                        </span>
                        <button
                          onClick={() => updateQty(idx, 1)}
                          className="w-7 h-7 rounded-full bg-emerald-50 text-emerald-700 flex items-center justify-center hover:bg-emerald-100 transition-colors active:scale-90"
                        >
                          <Plus size={14} strokeWidth={2.5} />
                        </button>
                      </div>
                    </div>
                  </div>
                  <button
                    onClick={() => hapusItem(idx)}
                    className="absolute top-3 right-3 w-8 h-8 flex items-center justify-center text-rose-500 hover:bg-rose-50 rounded-full transition-colors opacity-70 hover:opacity-100"
                  >
                    <Trash2 size={18} strokeWidth={2} />
                  </button>
                </div>
              ))}
            </div>
          )}
        </section>

        {/* Data Diri Form */}
        <section className="bg-white border border-slate-100 rounded-3xl p-4 md:p-6 shadow-sm">
          <h2 className="font-sans text-[18px] font-bold text-slate-800 mb-5 flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <User size={20} />
            </div>{" "}
            Data Diri
          </h2>
          <div className="space-y-4">
            <div>
              <label className="block font-sans font-semibold text-[13px] text-slate-600 mb-1.5">
                Nama Lengkap
              </label>
              <input
                type="text"
                value={formData.fullName}
                onChange={(e) =>
                  setFormData({ ...formData, fullName: e.target.value })
                }
                placeholder="Nama Anda"
                className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3.5 font-sans font-medium text-[15px] focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 outline-none placeholder:text-slate-400 transition-all"
              />
            </div>
            <div>
              <label className="block font-sans font-semibold text-[13px] text-slate-600 mb-1.5">
                Nomor WhatsApp (Terkunci)
              </label>
              <input
                disabled
                type="text"
                value={formData.whatsapp}
                placeholder="08xxxxxxxxxx"
                className="w-full rounded-2xl border border-slate-200 bg-slate-100/50 px-4 py-3.5 font-sans font-medium text-[15px] text-slate-500 outline-none cursor-not-allowed"
              />
            </div>
          </div>
        </section>

        {/* Delivery Section */}
        <section className="bg-white border border-slate-100 rounded-3xl p-4 md:p-6 shadow-sm">
          <h2 className="font-sans text-[18px] font-bold text-slate-800 mb-5 flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Truck size={20} />
            </div>{" "}
            Opsi Pengiriman
          </h2>
          <div className="grid grid-cols-2 gap-3 mb-6">
            <label className="relative cursor-pointer group">
              <input
                className="peer sr-only"
                name="delivery_method"
                type="radio"
                value="ambil"
                checked={deliveryMode === "ambil"}
                onChange={() => setDeliveryMode("ambil")}
              />
              <div className="p-4 rounded-2xl border border-slate-200 bg-slate-50 peer-checked:bg-emerald-50 peer-checked:border-emerald-500 peer-checked:ring-1 peer-checked:ring-emerald-500 transition-all text-center h-full flex flex-col justify-center items-center gap-2 group-active:scale-[0.98]">
                <Store className="text-emerald-600" size={28} />
                <span className="font-sans font-semibold text-[14px] text-slate-700 peer-checked:text-emerald-800">
                  Ambil di Toko
                </span>
              </div>
            </label>
            <label className="relative cursor-pointer group">
              <input
                className="peer sr-only"
                name="delivery_method"
                type="radio"
                value="antar"
                checked={deliveryMode === "antar"}
                onChange={() => {
                  if (subtotal >= 150000) setDeliveryMode("antar");
                  else
                    alert(
                      "Belanja minimal Rp 150.000 untuk menggunakan fitur Antar Kurir.",
                    );
                }}
              />
              <div
                className={`p-4 rounded-2xl border border-slate-200 bg-slate-50 peer-checked:bg-emerald-50 peer-checked:border-emerald-500 peer-checked:ring-1 peer-checked:ring-emerald-500 transition-all text-center h-full flex flex-col justify-center items-center gap-2 ${subtotal < 150000 ? "opacity-50 cursor-not-allowed" : "group-active:scale-[0.98]"}`}
              >
                <MapPin className="text-emerald-600" size={28} />
                <span className="font-sans font-semibold text-[14px] text-slate-700 peer-checked:text-emerald-800">
                  Kirim ke Alamat
                </span>
                {subtotal < 150000 && (
                  <span className="text-[10px] text-rose-500 font-bold leading-tight absolute bottom-2">
                    Min. Rp 150k
                  </span>
                )}
              </div>
            </label>
          </div>

          {/* Address Form (Visible if delivery is selected) */}
          {deliveryMode === "antar" && (
            <div className="space-y-4 animate-in slide-in-from-top-2 duration-300">
              <div>
                <label className="block font-sans font-semibold text-[13px] text-slate-600 mb-1.5">
                  Alamat Lengkap
                </label>
                <textarea
                  value={formData.address}
                  onChange={(e) =>
                    setFormData({ ...formData, address: e.target.value })
                  }
                  className="w-full rounded-2xl border border-slate-200 bg-slate-50/50 p-4 font-sans font-medium text-[14px] focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 outline-none placeholder:text-slate-400 transition-all resize-none"
                  placeholder="Masukkan alamat pengiriman lengkap..."
                  rows={3}
                ></textarea>
              </div>
              <div className="flex flex-col gap-2">
                <button
                  type="button"
                  onClick={ambilLokasiGPS}
                  className={`w-full py-3.5 rounded-2xl border flex items-center justify-center gap-2 text-[14px] font-semibold transition-all active:scale-[0.98] ${formData.mapLink ? "border-emerald-200 bg-emerald-50 text-emerald-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"}`}
                >
                  {locLoading ? (
                    <Loader2 className="animate-spin" size={18} />
                  ) : (
                    <Navigation size={18} />
                  )}
                  {formData.mapLink
                    ? "📍 Lokasi GPS Tersimpan"
                    : "Gunakan Lokasi GPS Saat Ini"}
                </button>
              </div>
            </div>
          )}

          {deliveryMode === "ambil" && (
            <div className="animate-in slide-in-from-top-2 duration-300 bg-emerald-50/50 border border-emerald-100 rounded-2xl p-4 flex items-start gap-3">
              <Store className="text-emerald-600 shrink-0 mt-0.5" size={20} />
              <div>
                <p className="text-[14px] font-bold text-emerald-900">
                  Ambil Sendiri di Toko
                </p>
                <p className="text-[13px] font-medium text-emerald-700 mt-1 leading-relaxed">
                  Pesanan Anda akan disiapkan. Silakan ambil langsung di kasir
                  Toko Pusat AlfaShop.
                </p>
              </div>
            </div>
          )}
        </section>

        {/* Kode Voucher */}
        <section className="bg-white border border-slate-100 rounded-3xl p-4 md:p-6 shadow-sm">
          <h2 className="font-sans text-[18px] font-bold text-slate-800 mb-5 flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Tag size={20} />
            </div>{" "}
            Kode Voucher Promo
          </h2>
          {kodeVoucher ? (
            <div className="flex items-center justify-between bg-emerald-50 border border-emerald-200 rounded-2xl px-5 py-4">
              <div className="flex items-center gap-3">
                <CheckCircle2 size={24} className="text-emerald-500" />
                <div>
                  <p className="text-[14px] font-semibold text-emerald-800">
                    Voucher{" "}
                    <span className="font-mono bg-white border border-emerald-200 px-2 py-0.5 rounded-md ml-1">
                      {kodeVoucher}
                    </span>{" "}
                    aktif
                  </p>
                  <p className="text-[13px] font-medium text-emerald-600 mt-0.5">
                    Hemat Rp {potonganVoucher.toLocaleString("id-ID")}
                  </p>
                </div>
              </div>
              <button
                onClick={handleRemoveVoucher}
                className="w-8 h-8 flex items-center justify-center bg-white border border-emerald-200 rounded-full text-rose-500 hover:bg-rose-50 transition-colors shadow-sm active:scale-95"
              >
                <XCircle size={18} strokeWidth={2} />
              </button>
            </div>
          ) : (
            <div className="flex flex-col gap-2">
              <div className="flex gap-2">
                <input
                  type="text"
                  value={voucherInput}
                  onChange={(e) =>
                    setVoucherInput(e.target.value.toUpperCase())
                  }
                  onKeyDown={(e) => e.key === "Enter" && handleApplyVoucher()}
                  placeholder="Masukkan kode promo..."
                  className="flex-1 rounded-2xl border border-slate-200 bg-slate-50/50 px-4 py-3.5 font-sans font-medium text-[14px] focus:border-emerald-500 focus:bg-white focus:ring-4 focus:ring-emerald-500/10 outline-none uppercase tracking-widest placeholder:normal-case placeholder:tracking-normal placeholder:text-slate-400 transition-all"
                />
                <button
                  onClick={handleApplyVoucher}
                  disabled={voucherLoading || !voucherInput.trim()}
                  className="px-6 py-3 bg-slate-800 hover:bg-slate-900 text-white rounded-2xl text-[14px] font-semibold disabled:opacity-50 disabled:hover:bg-slate-800 transition-all active:scale-[0.98] shadow-sm"
                >
                  {voucherLoading ? (
                    <Loader2 size={18} className="animate-spin" />
                  ) : (
                    "Pakai"
                  )}
                </button>
              </div>
              {voucherPesan && (
                <p
                  className={`text-[13px] font-medium mt-1.5 px-2 ${voucherPesan.ok ? "text-emerald-600" : "text-rose-500"}`}
                >
                  {voucherPesan.teks}
                </p>
              )}
            </div>
          )}
        </section>

        {/* Order Summary */}
        <section className="bg-white border border-slate-100 rounded-3xl p-4 md:p-6 shadow-sm mb-8">
          <h2 className="font-sans text-[18px] font-bold text-slate-800 mb-5 flex items-center gap-2">
            <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
              <Receipt size={20} />
            </div>{" "}
            Ringkasan Belanja
          </h2>
          <div className="space-y-3">
            <div className="flex justify-between font-sans text-[14px] text-slate-600 font-medium">
              <span>Subtotal Produk</span>
              <span className="font-semibold text-slate-800">
                Rp {subtotal.toLocaleString("id-ID")}
              </span>
            </div>
            <div className="flex justify-between font-sans text-[14px] text-slate-600 font-medium">
              <span>Ongkos Kirim</span>
              <span className="font-semibold text-slate-800">
                {ongkir > 0 ? (
                  `Rp ${ongkir.toLocaleString("id-ID")}`
                ) : (
                  <span className="text-emerald-600 bg-emerald-50 px-2 py-0.5 rounded text-[12px]">
                    Gratis
                  </span>
                )}
              </span>
            </div>
            {potonganVoucher > 0 && (
              <div className="flex justify-between font-sans text-[14px] text-emerald-600 font-medium">
                <span>Diskon Voucher</span>
                <span className="font-semibold">
                  - Rp {potonganVoucher.toLocaleString("id-ID")}
                </span>
              </div>
            )}
            <div className="border-t border-dashed border-slate-200 mt-4 pt-4 flex justify-between items-center">
              <span className="font-sans font-bold text-[15px] text-slate-800">
                Total Belanja
              </span>
              <span className="font-sans font-black text-[20px] text-emerald-600">
                Rp {total.toLocaleString("id-ID")}
              </span>
            </div>
          </div>
        </section>
      </main>

      {/* Sticky Footer (Glassmorphism Action Area) */}
      <footer className="fixed bottom-[70px] left-0 right-0 w-full max-w-5xl mx-auto bg-white/80 backdrop-blur-xl border-t border-white/50 p-4 md:px-8 flex justify-between items-center shadow-[0_-10px_40px_rgba(0,0,0,0.05)] z-40 rounded-t-[2rem]">
        <div className="flex flex-col">
          <span className="font-sans font-medium text-[12px] text-slate-500">
            Total Pembayaran
          </span>
          <span className="font-sans font-bold text-[22px] text-emerald-600 leading-tight">
            Rp {total.toLocaleString("id-ID")}
          </span>
        </div>
        <button
          onClick={handleCheckout}
          disabled={loading || cartItems.length === 0}
          className="bg-emerald-500 text-white rounded-full px-8 py-3.5 font-sans font-bold text-[15px] shadow-lg shadow-emerald-500/30 disabled:opacity-50 hover:bg-emerald-600 disabled:hover:bg-emerald-500 active:scale-[0.98] transition-all flex items-center gap-2"
        >
          {loading ? (
            <Loader2 className="animate-spin" size={20} />
          ) : (
            "Buat Pesanan"
          )}
        </button>
      </footer>
    </div>
  );
}
