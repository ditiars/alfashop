"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  calculateEarnedPoints,
  calculatePointDiscount,
  POINTS_EARN_MIN_SUBTOTAL,
  POINTS_EARN_AMOUNT,
  POINTS_REDEEM_MIN_SUBTOTAL,
  POINTS_REDEEM_UNIT,
  POINTS_REDEEM_VALUE_PER_UNIT,
} from "@/lib/points";

export default function CheckoutPage() {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [locLoading, setLocLoading] = useState(false);
  const [cartItems, setCartItems] = useState<any[]>([]);
  const [deliveryMode, setDeliveryMode] = useState<"antar" | "ambil">("ambil");
  const [paymentMethod, setPaymentMethod] = useState<"qris" | "tunai" | "transfer">("qris");
  const [ongkirDB, setOngkirDB] = useState(0);

  // State voucher & loyalty
  const [kodeVoucher, setKodeVoucher] = useState("");
  const [voucherInput, setVoucherInput] = useState("");
  const [potonganVoucher, setPotonganVoucher] = useState(0);
  const [voucherLoading, setVoucherLoading] = useState(false);
  const [voucherPesan, setVoucherPesan] = useState<{
    teks: string;
    ok: boolean;
  } | null>(null);
  const [userVouchers, setUserVouchers] = useState<any[]>([]);
  const [publicVouchers, setPublicVouchers] = useState<any[]>([]);
  const [userPoinBalance, setUserPoinBalance] = useState(0);
  const [poinDipakai, setPoinDipakai] = useState(0);
  const [isVoucherModalOpen, setIsVoucherModalOpen] = useState(false);
  const [isTokoBuka, setIsTokoBuka] = useState(true);
  const [minBelanjaKurir, setMinBelanjaKurir] = useState(150000);
  const [storeInfo, setStoreInfo] = useState({
    nama_toko: "AlfaShop",
    alamat_toko: "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
    nama_bank: "",
    no_rekening: "",
  });

  const [formData, setFormData] = useState({
    userId: 0,
    fullName: "",
    whatsapp: "",
    address: "",
    mapLink: "",
    latitude: "",
    longitude: "",
    catatan: "",
  });

  useEffect(() => {
    // 1. Ambil data keranjang
    const data = JSON.parse(localStorage.getItem("keranjang") || "[]");
    setCartItems(Array.isArray(data) ? data : []);

    // 2. Wajib login untuk checkout
    const userLoggedIn = localStorage.getItem("user");
    if (!userLoggedIn) {
      router.replace("/login");
      return;
    }

    let userId = 0;
    let initialName = "";
    let initialWA = "";
    const savedAddress = localStorage.getItem("savedAddress") || "";
    const savedMap = localStorage.getItem("savedMap") || "";
    const savedWA = localStorage.getItem("savedWA") || "";

    try {
      const user = JSON.parse(userLoggedIn);
      if (user?.id) userId = Number(user.id);
      initialName = user?.name || "";
      initialWA = user?.whatsapp || user?.no_wa || savedWA;
    } catch {
      router.replace("/login");
      return;
    }

    if (!userId) {
      router.replace("/login");
      return;
    }

    setFormData((prev) => ({
      ...prev,
      userId,
      fullName: initialName,
      whatsapp: initialWA,
      address: savedAddress,
      mapLink: savedMap,
    }));

    // Fetch profil user
    fetch(`/api/profil?id=${userId}`)
      .then((r) => {
        if (r.status === 401) {
          localStorage.removeItem("user");
          router.replace("/login");
          return Promise.reject("unauthorized");
        }
        return r.ok ? r.json() : Promise.reject();
      })
      .then((data) => {
        setFormData((prev) => ({
          ...prev,
          fullName: data.nama || prev.fullName,
          whatsapp: data.whatsapp || prev.whatsapp,
          address: data.alamat || prev.address,
        }));
      })
      .catch(() => {});

    // Tarik daftar voucher loyalitas & saldo poin
    fetch(`/api/poin?userId=${userId}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data) => {
        if (data?.user?.poin !== undefined) {
          setUserPoinBalance(Number(data.user.poin || 0));
        }
        if (data?.voucher_saya) {
          const aktif = data.voucher_saya.filter(
            (v: any) => !v.sudah_dipakai && !v.isExpired,
          );
          setUserVouchers(aktif);
        }
      })
      .catch(() => {});

    fetch("/api/voucher/publik")
      .then((r) => (r.ok ? r.json() : []))
      .then((rows) => {
        if (Array.isArray(rows)) {
          setPublicVouchers(rows);
        }
      })
      .catch(() => {});

    // Ambil ongkir toko, min belanja kurir, identitas toko & status buka/tutup toko realtime
    const cachedStoreOpen = localStorage.getItem("alfashop_store_open");
    if (cachedStoreOpen !== null) {
      setIsTokoBuka(cachedStoreOpen !== "0");
    }
    const cachedOngkir = localStorage.getItem("ongkir");
    if (cachedOngkir !== null) {
      setOngkirDB(parseInt(cachedOngkir) || 0);
    }

    const syncPengaturan = () => {
      fetch(`/api/pengaturan?t=${Date.now()}`, { cache: "no-store" })
        .then((r) => r.json())
        .then((d) => {
          if (d.ongkir !== undefined) {
            const nilai = parseInt(d.ongkir) || 0;
            setOngkirDB(nilai);
            localStorage.setItem("ongkir", String(nilai));
          }
          if (d.min_belanja_kurir !== undefined && d.min_belanja_kurir !== null) {
            setMinBelanjaKurir(Number(d.min_belanja_kurir) || 150000);
          }
          setStoreInfo({
            nama_toko: d.nama_toko || "AlfaShop",
            alamat_toko:
              d.alamat_toko ||
              "Jalan pasewaran, Krajan, Watukebo, wongsorejo, Banyuwangi",
            nama_bank: d.nama_bank || "",
            no_rekening: d.no_rekening || "",
          });
          const openStatus =
            d?.isOpen !== undefined
              ? Boolean(d.isOpen)
              : d?.is_open !== undefined
              ? Boolean(d.is_open)
              : true;
          setIsTokoBuka(openStatus);
          localStorage.setItem("alfashop_store_open", openStatus ? "1" : "0");
        })
        .catch(() => {});
    };

    syncPengaturan();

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

    const intervalPengaturan = setInterval(syncPengaturan, 2500);
    window.addEventListener("focus", syncPengaturan);

    return () => {
      clearInterval(intervalPengaturan);
      window.removeEventListener("storage", handleStorage);
      window.removeEventListener("focus", syncPengaturan);
      if (bc) bc.close();
    };
  }, []);

  const getItemPrice = (item: any) => {
    const promoNominal = Number(item.promo_nominal || 0);
    if (
      item.harga_grosir > 0 &&
      item.min_grosir > 0 &&
      item.qty >= item.min_grosir
    ) {
      return Math.max(0, Number(item.harga_grosir) - promoNominal);
    }
    return Number(item.harga || item.harga_asli || 0);
  };

  const subtotal = cartItems.reduce(
    (acc, item) => acc + getItemPrice(item) * item.qty,
    0,
  );

  const MIN_BELANJA_KURIR = minBelanjaKurir;
  const canUseKurir = subtotal >= MIN_BELANJA_KURIR;
  const kekuranganKurir = Math.max(0, MIN_BELANJA_KURIR - subtotal);

  // Auto-isi kode voucher pilihan dari halaman Poin jika ada
  useEffect(() => {
    if (subtotal > 0) {
      const pendingCode = localStorage.getItem("selectedVoucherCode");
      if (pendingCode && pendingCode !== "undefined") {
        localStorage.removeItem("selectedVoucherCode");
        setVoucherInput(pendingCode);
        applyVoucher(pendingCode);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [subtotal]);

  // Otomatis kunci & ubah ke Ambil di Toko jika belanjaan belum mencapai batas minimal kurir
  useEffect(() => {
    if (!canUseKurir && deliveryMode === "antar") {
      setDeliveryMode("ambil");
    }
  }, [canUseKurir, deliveryMode]);

  const ongkosKirim = deliveryMode === "antar" && canUseKurir ? ongkirDB : 0;
  const pointCalc = calculatePointDiscount(
    poinDipakai,
    userPoinBalance,
    Math.max(0, subtotal - potonganVoucher),
    subtotal,
  );
  const poinDigunakanFinal = pointCalc.pointsUsed;
  const potonganPoin = pointCalc.discountRupiah;
  const totalBiaya = Math.max(
    0,
    subtotal + ongkosKirim - potonganVoucher - potonganPoin,
  );
  const estimasiPoin = calculateEarnedPoints(subtotal);

  useEffect(() => {
    if (subtotal < POINTS_REDEEM_MIN_SUBTOTAL && poinDipakai > 0) {
      setPoinDipakai(0);
    } else if (poinDigunakanFinal !== poinDipakai) {
      setPoinDipakai(poinDigunakanFinal);
    }
  }, [subtotal, poinDipakai, poinDigunakanFinal]);

  const updateQuantity = (index: number, newQty: number) => {
    if (newQty <= 0) {
      const baru = cartItems.filter((_, i) => i !== index);
      setCartItems(baru);
      localStorage.setItem("keranjang", JSON.stringify(baru));
      window.dispatchEvent(new Event("storage"));
      setPotonganVoucher(0);
      setKodeVoucher("");
      setVoucherInput("");
      setVoucherPesan(null);
      return;
    }

    const baru = [...cartItems];
    if (baru[index].stok !== undefined && newQty > baru[index].stok) {
      alert(`Maaf, stok hanya tersisa ${baru[index].stok} pcs!`);
      return;
    }

    baru[index].qty = newQty;
    setCartItems(baru);
    localStorage.setItem("keranjang", JSON.stringify(baru));
    window.dispatchEvent(new Event("storage"));

    // Reset voucher jika harga berubah
    setPotonganVoucher(0);
    setKodeVoucher("");
    setVoucherInput("");
    setVoucherPesan(null);
  };

  const ambilLokasiGPS = () => {
    if (!navigator.geolocation) return alert("Browser tidak mendukung GPS!");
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
        alert("Gagal membaca GPS. Pastikan izin lokasi browser aktif.");
      },
    );
  };

  const applyVoucher = async (code: string) => {
    if (!code.trim()) return;
    setVoucherLoading(true);
    setVoucherPesan(null);
    try {
      const res = await fetch("/api/voucher/cek", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          kode: code.trim(),
          subtotal,
          userId: formData.userId,
        }),
      });
      const data = await res.json();
      if (data.valid) {
        setPotonganVoucher(data.potongan);
        setKodeVoucher(data.kode);
        setVoucherInput(data.kode);
        setVoucherPesan({ teks: data.pesan, ok: true });
        setIsVoucherModalOpen(false);
      } else {
        setPotonganVoucher(0);
        setKodeVoucher("");
        setVoucherPesan({ teks: data.pesan || "Voucher tidak valid", ok: false });
      }
    } catch {
      setVoucherPesan({ teks: "Gagal memeriksa voucher", ok: false });
    } finally {
      setVoucherLoading(false);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!isTokoBuka) {
      return alert(
        "Mohon maaf, toko AlfaShop saat ini sedang TUTUP sementara.\nPemesanan tidak dapat diproses saat toko tutup.",
      );
    }
    if (cartItems.length === 0) return alert("Keranjang belanja masih kosong!");

    if (!formData.fullName || !formData.whatsapp) {
      return alert("Mohon lengkapi Nama dan No. WhatsApp penerima terlebih dahulu!");
    }

    if (deliveryMode === "antar") {
      if (!canUseKurir) {
        return alert(
          `Layanan Kurir Toko hanya tersedia untuk total belanja minimal Rp ${MIN_BELANJA_KURIR.toLocaleString("id-ID")}.\n\nBelanja Anda saat ini: Rp ${subtotal.toLocaleString("id-ID")}\nKurang: Rp ${kekuranganKurir.toLocaleString("id-ID")}\n\nSilakan pilih opsi "Ambil di Toko" atau tambahkan belanjaan Anda di Beranda.`
        );
      }
      if (!formData.address) {
        return alert("Mohon lengkapi Alamat Pengiriman!");
      }
    }

    setLoading(true);

    try {
      // Simpan preferensi alamat lokal
      if (formData.address) localStorage.setItem("savedAddress", formData.address);
      if (formData.whatsapp) localStorage.setItem("savedWA", formData.whatsapp);
      if (formData.mapLink) localStorage.setItem("savedMap", formData.mapLink);

      const payload = {
        userId: formData.userId,
        fullName: formData.fullName || "Pelanggan AlfaShop",
        nama: formData.fullName || "Pelanggan AlfaShop",
        whatsapp: formData.whatsapp,
        address:
          deliveryMode === "antar"
            ? formData.address
            : `Ambil di Toko ${storeInfo.nama_toko} (${storeInfo.alamat_toko})`,
        alamat:
          deliveryMode === "antar"
            ? formData.address
            : `Ambil di Toko ${storeInfo.nama_toko} (${storeInfo.alamat_toko})`,
        metode_pengiriman: deliveryMode,
        metode_pembayaran: paymentMethod,
        catatan: formData.catatan,
        map_link: formData.mapLink,
        latitude: formData.latitude,
        longitude: formData.longitude,
        items: cartItems.map((item) => ({
          id: item.id,
          produk_id: item.id,
          variasi_id: item.variasi_id || null,
          nama_produk: item.nama_produk,
          nama_variasi: item.nama_variasi || "",
          harga: getItemPrice(item),
          qty: item.qty,
          jumlah: item.qty,
          subtotal: getItemPrice(item) * item.qty,
        })),
        subtotal: subtotal,
        ongkir: ongkosKirim,
        kode_voucher: kodeVoucher || null,
        diskon_voucher: potonganVoucher,
        poin_digunakan: poinDigunakanFinal,
        total: totalBiaya,
        poin_didapat: estimasiPoin,
      };

      const res = await fetch("/api/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const resData = await res.json();

      if (res.ok) {
        localStorage.removeItem("keranjang");
        window.dispatchEvent(new Event("storage"));
        const orderId =
          resData.orderId || resData.pesanan_id || resData.id || "";
        router.push(`/sukses?id=${orderId}`);
      } else if (res.status === 401) {
        localStorage.removeItem("user");
        alert("Sesi login Anda telah berakhir. Silakan masuk kembali.");
        router.replace("/login");
      } else {
        alert(resData.message || "Gagal memproses pesanan.");
      }
    } catch {
      alert("Terjadi kesalahan sistem saat checkout.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex flex-col w-full pb-28 font-sans">
      <div className="lg:grid lg:grid-cols-12 lg:gap-6 items-start">
        {/* LEFT COLUMN: Store, Items, Delivery */}
        <div className="lg:col-span-7 space-y-4">
          {/* 1. Toko Asal & Keamanan */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-3">
                <img
                  src="/logo.png"
                  alt="AlfaShop"
                  className="w-11 h-11 object-contain shrink-0 drop-shadow-sm"
                />
                <div>
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="font-bold text-sm sm:text-base text-on-surface">
                      {storeInfo.nama_toko}
                    </span>
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                        isTokoBuka
                          ? "bg-secondary-container text-on-secondary-container"
                          : "bg-red-100 text-red-800 border border-red-200"
                      }`}
                    >
                      <span
                        className={`w-1.5 h-1.5 rounded-full ${
                          isTokoBuka ? "bg-secondary" : "bg-red-600"
                        }`}
                      ></span>
                      {isTokoBuka ? "Toko Buka" : "Toko Tutup Sementara"}
                    </span>
                  </div>
                  <p className="text-xs text-on-surface-variant mt-0.5">
                    {storeInfo.alamat_toko} • Siap Antar Kilat 30 Menit
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-1 bg-secondary-container/30 px-2.5 py-1 rounded-xl border border-secondary/20 shrink-0">
                <span className="material-symbols-outlined text-[16px] text-secondary">
                  verified
                </span>
                <span className="text-[10px] font-bold text-secondary">
                  QC Terjamin
                </span>
              </div>
            </div>

            {/* Banner Toko Tutup Sementara */}
            {!isTokoBuka && (
              <div className="mt-3 p-3.5 rounded-2xl bg-red-50 border-2 border-red-300 shadow-sm flex items-center gap-3 animate-in fade-in">
                <span className="material-symbols-outlined text-[28px] text-red-600 shrink-0">
                  storefront
                </span>
                <div className="flex-1 min-w-0">
                  <p className="text-xs sm:text-sm font-extrabold text-red-800 leading-tight">
                    Toko AlfaShop Sedang Tutup Sementara
                  </p>
                  <p className="text-[11px] text-red-700/90 mt-0.5 leading-snug">
                    Operasional toko saat ini sedang dinonaktifkan oleh admin. Anda dapat meninjau keranjang belanja, namun tombol pembayaran dinonaktifkan hingga toko buka kembali.
                  </p>
                </div>
              </div>
            )}
          </section>

          {/* 2. Daftar Item Belanja */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="text-base sm:text-lg font-bold text-on-surface">
                  Item Belanja
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-surface-container-high text-on-surface text-xs font-bold">
                  {cartItems.length} Produk
                </span>
              </div>
              <Link
                href="/beranda"
                className="text-xs font-bold text-primary-container hover:underline"
              >
                + Tambah Lagi
              </Link>
            </div>

            {cartItems.length === 0 ? (
              <div className="p-8 text-center bg-surface-container-low rounded-xl">
                <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">
                  shopping_cart
                </span>
                <p className="text-sm font-bold text-on-surface mt-2">
                  Keranjang Masih Kosong
                </p>
                <Link
                  href="/beranda"
                  className="mt-3 inline-block px-4 py-2 rounded-xl bg-primary-container text-on-primary text-xs font-bold shadow-sm"
                >
                  Mulai Belanja Sembako
                </Link>
              </div>
            ) : (
              <div className="flex flex-col gap-2.5">
                {cartItems.map((item, index) => {
                  const currentPrice = getItemPrice(item);
                  const isGrosir =
                    item.harga_grosir > 0 &&
                    item.min_grosir > 0 &&
                    item.qty >= item.min_grosir;

                  return (
                    <div
                      key={`${item.id}-${item.variasi_id || 0}`}
                      className="p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high/60 flex items-start gap-3"
                    >
                      <img
                        src={item.gambar_url || item.gambar || "/sembako.png"}
                        alt={item.nama_produk}
                        className="w-16 h-16 rounded-xl object-cover bg-surface-container shrink-0"
                        onError={(e) => {
                          const target = e.currentTarget;
                          if (!target.src.includes("sembako.png")) {
                            target.src = "/sembako.png";
                          }
                        }}
                      />
                      <div className="flex-1 min-w-0">
                        <h4 className="font-bold text-sm text-on-surface truncate">
                          {item.nama_produk}
                        </h4>
                        {item.nama_variasi && (
                          <span className="text-[11px] text-on-surface-variant">
                            Varian: {item.nama_variasi}
                          </span>
                        )}
                        <div className="flex items-center gap-2 mt-1">
                          <span className="text-sm sm:text-base font-extrabold text-primary-container">
                            Rp {currentPrice.toLocaleString("id-ID")}
                          </span>
                          {isGrosir && (
                            <span className="text-[10px] bg-secondary-container text-on-secondary-container font-extrabold px-1.5 py-0.5 rounded">
                              Grosir {item.min_grosir}+
                            </span>
                          )}
                        </div>

                        {/* Stepper */}
                        <div className="flex items-center justify-between mt-2 pt-2 border-t border-surface-container-high/50">
                          <span className="text-xs text-on-surface-variant font-medium">
                            Subtotal: Rp {(currentPrice * item.qty).toLocaleString("id-ID")}
                          </span>
                          <div className="flex items-center gap-2 bg-surface-container-lowest rounded-xl p-1 border border-surface-container-high shadow-sm">
                            <button
                              type="button"
                              onClick={() => updateQuantity(index, item.qty - 1)}
                              className="w-6 h-6 flex items-center justify-center text-on-surface hover:bg-surface-container rounded-lg"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                {item.qty === 1 ? "delete" : "remove"}
                              </span>
                            </button>
                            <span className="text-xs font-bold px-1 min-w-[20px] text-center">
                              {item.qty}
                            </span>
                            <button
                              type="button"
                              onClick={() => updateQuantity(index, item.qty + 1)}
                              className="w-6 h-6 flex items-center justify-center text-on-surface hover:bg-surface-container rounded-lg"
                            >
                              <span className="material-symbols-outlined text-[16px]">
                                add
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

          {/* 3. Metode Pemenuhan Pesanan */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-bold text-on-surface">
                Metode Pemenuhan Pesanan
              </h3>
              <span
                className={`text-[11px] font-bold px-2.5 py-0.5 rounded-full ${
                  canUseKurir
                    ? "bg-secondary-container text-on-secondary-container"
                    : "bg-amber-500/15 text-amber-700 border border-amber-500/30"
                }`}
              >
                {canUseKurir
                  ? `Kurir Aktif (Min. Rp ${(MIN_BELANJA_KURIR / 1000).toLocaleString("id-ID")}rb)`
                  : `Kurir Terkunci (< Rp ${(MIN_BELANJA_KURIR / 1000).toLocaleString("id-ID")}rb)`}
              </span>
            </div>

            {/* Banner Informasi Persyaratan Kurir Toko */}
            {!canUseKurir ? (
              <div className="p-3.5 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-start gap-3 text-xs animate-in fade-in">
                <div className="w-8 h-8 rounded-xl bg-amber-500/20 text-amber-700 flex items-center justify-center shrink-0 mt-0.5">
                  <span className="material-symbols-outlined text-[18px]">lock</span>
                </div>
                <div className="flex-1">
                  <div className="font-bold text-amber-900 text-xs sm:text-sm">
                    Layanan Kurir Toko Memerlukan Minimal Belanja Rp {MIN_BELANJA_KURIR.toLocaleString("id-ID")}
                  </div>
                  <p className="text-amber-800 leading-relaxed mt-0.5">
                    Total belanjaan Anda saat ini <strong>Rp {subtotal.toLocaleString("id-ID")}</strong>. Tambah belanjaan <strong>Rp {kekuranganKurir.toLocaleString("id-ID")}</strong> lagi untuk mengaktifkan pengantaran kurir ke rumah, atau gunakan opsi <strong>Ambil di Toko (Gratis Tanpa Min.)</strong>.
                  </p>
                  <Link
                    href="/beranda"
                    className="inline-flex items-center gap-1 font-bold text-primary-container mt-2 hover:underline"
                  >
                    <span>+ Tambah Produk di Beranda</span>
                    <span className="material-symbols-outlined text-[14px]">arrow_forward</span>
                  </Link>
                </div>
              </div>
            ) : (
              <div className="p-3 rounded-2xl bg-secondary-container/40 border border-secondary/30 flex items-center gap-2 text-xs text-on-secondary-container font-semibold animate-in fade-in">
                <span className="material-symbols-outlined text-[18px] text-secondary">
                  check_circle
                </span>
                <span>Selamat! Total belanja Anda telah mencapai Rp {MIN_BELANJA_KURIR.toLocaleString("id-ID")}, pengantaran Kurir Toko terbuka.</span>
              </div>
            )}

            <div className="grid grid-cols-2 gap-3">
              {/* Tombol Antar ke Alamat (Kurir Toko) */}
              <button
                type="button"
                onClick={() => {
                  if (canUseKurir) {
                    setDeliveryMode("antar");
                  } else {
                    alert(
                      `Fitur Kurir Toko hanya terbuka jika total belanja minimal Rp ${MIN_BELANJA_KURIR.toLocaleString("id-ID")}.\n\nTotal belanja Anda: Rp ${subtotal.toLocaleString("id-ID")}\nKurang belanja: Rp ${kekuranganKurir.toLocaleString("id-ID")}\n\nSilakan pilih opsi "Ambil di Toko" atau tambahkan produk belanjaan Anda.`
                    );
                  }
                }}
                className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all relative overflow-hidden ${
                  canUseKurir
                    ? deliveryMode === "antar"
                      ? "bg-primary-container/10 border-primary-container text-primary-container font-bold shadow-sm"
                      : "bg-surface-container-low border-surface-container-high text-on-surface hover:bg-surface-container"
                    : "bg-surface-container-high/40 border-surface-container-high/70 text-on-surface-variant/70 cursor-not-allowed"
                }`}
              >
                {!canUseKurir && (
                  <span className="absolute top-2 right-2 bg-amber-500 text-white rounded-full p-0.5 shadow-sm">
                    <span className="material-symbols-outlined text-[12px] block">lock</span>
                  </span>
                )}
                <span
                  className="material-symbols-outlined text-[24px]"
                  style={deliveryMode === "antar" && canUseKurir ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  {canUseKurir ? "moped" : "lock"}
                </span>
                <span className="text-xs sm:text-sm font-bold">Antar ke Alamat</span>
                <span
                  className={`text-[10px] ${
                    canUseKurir ? "text-on-surface-variant font-normal" : "text-amber-700 font-bold"
                  }`}
                >
                  {canUseKurir
                    ? "Kurir Toko (30-45 mnt)"
                    : `Min. Rp ${MIN_BELANJA_KURIR.toLocaleString("id-ID")}`}
                </span>
              </button>

              {/* Tombol Ambil di Toko */}
              <button
                type="button"
                onClick={() => setDeliveryMode("ambil")}
                className={`p-3.5 rounded-2xl border flex flex-col items-center gap-1.5 transition-all ${
                  deliveryMode === "ambil"
                    ? "bg-primary-container/10 border-primary-container text-primary-container font-bold shadow-sm"
                    : "bg-surface-container-low border-surface-container-high text-on-surface hover:bg-surface-container"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[24px]"
                  style={deliveryMode === "ambil" ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  storefront
                </span>
                <span className="text-xs sm:text-sm font-bold">Ambil di Toko</span>
                <span className="text-[10px] text-secondary font-bold">
                  Gratis Ongkir (Tanpa Min.)
                </span>
              </button>
            </div>

            {/* Form Pengiriman jika Antar */}
            {deliveryMode === "antar" && (
              <div className="flex flex-col gap-3 pt-2">
                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">
                    Nama Penerima
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Nama lengkap penerima"
                    value={formData.fullName}
                    onChange={(e) =>
                      setFormData({ ...formData, fullName: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-sm text-on-surface outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <label className="text-xs font-bold text-on-surface">
                    No. WhatsApp Penerima
                  </label>
                  <input
                    type="tel"
                    required
                    placeholder="0812xxxxxxxx"
                    value={formData.whatsapp}
                    onChange={(e) =>
                      setFormData({ ...formData, whatsapp: e.target.value })
                    }
                    className="w-full h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-sm text-on-surface outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all"
                  />
                </div>

                <div className="flex flex-col gap-1">
                  <div className="flex items-center justify-between">
                    <label className="text-xs font-bold text-on-surface">
                      Alamat Lengkap Pengiriman
                    </label>
                    <button
                      type="button"
                      onClick={ambilLokasiGPS}
                      disabled={locLoading}
                      className="text-xs text-primary-container font-bold flex items-center gap-1 hover:underline"
                    >
                      <span className="material-symbols-outlined text-[15px]">
                        my_location
                      </span>
                      {locLoading ? "Mengunci..." : "Kunci Titik GPS"}
                    </button>
                  </div>
                  <textarea
                    rows={2}
                    required
                    placeholder="Tuliskan nama jalan, nomor rumah, RT/RW, dan patokan..."
                    value={formData.address}
                    onChange={(e) =>
                      setFormData({ ...formData, address: e.target.value })
                    }
                    className="w-full p-3 rounded-xl bg-surface-container-low border border-surface-container-high text-sm text-on-surface outline-none focus:border-primary-container focus:ring-1 focus:ring-primary-container transition-all resize-none"
                  />
                </div>
              </div>
            )}
          </section>
        </div>

        {/* RIGHT COLUMN: Vouchers, Payment, Summary */}
        <div className="lg:col-span-5 space-y-4 mt-4 lg:mt-0">
          {/* 4. Voucher Loyalitas & Promo */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <span className="material-symbols-outlined text-tertiary text-[20px]">
                  local_activity
                </span>
                <h3 className="text-base sm:text-lg font-bold text-on-surface">
                  Voucher &amp; Kupon Belanja
                </h3>
              </div>
              {(userVouchers.length > 0 || publicVouchers.length > 0) && (
                <button
                  type="button"
                  onClick={() => setIsVoucherModalOpen(true)}
                  className="text-xs text-primary-container font-bold hover:underline"
                >
                  Pilih Voucher ({userVouchers.length + publicVouchers.length})
                </button>
              )}
            </div>

            <div className="flex gap-2">
              <input
                type="text"
                placeholder="Masukkan kode voucher..."
                value={voucherInput}
                onChange={(e) => setVoucherInput(e.target.value.toUpperCase())}
                className="flex-1 h-11 px-3.5 rounded-xl bg-surface-container-low border border-surface-container-high text-sm text-on-surface outline-none uppercase font-bold focus:border-primary-container transition-all"
              />
              <button
                type="button"
                disabled={voucherLoading || !voucherInput.trim()}
                onClick={() => applyVoucher(voucherInput)}
                className="px-4 h-11 rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold disabled:opacity-50 active:scale-95 transition-all shadow-sm shrink-0"
              >
                {voucherLoading ? "Cek..." : "Gunakan"}
              </button>
            </div>

            {voucherPesan && (
              <div
                className={`p-3 rounded-xl text-xs flex items-center gap-2 ${
                  voucherPesan.ok
                    ? "bg-secondary-container text-on-secondary-container font-bold"
                    : "bg-error-container text-on-error-container"
                }`}
              >
                <span className="material-symbols-outlined text-[18px]">
                  {voucherPesan.ok ? "check_circle" : "error"}
                </span>
                <span>{voucherPesan.teks}</span>
              </div>
            )}
          </section>

          {/* 4b. Tukar AlfaPoin Langsung di Checkout */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <div className="flex items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span
                  className="material-symbols-outlined text-tertiary text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  stars
                </span>
                <div>
                  <h3 className="text-base sm:text-lg font-bold text-on-surface leading-tight">
                    Gunakan AlfaPoin
                  </h3>
                  <p className="text-[11px] text-on-surface-variant">
                    {POINTS_REDEEM_UNIT} Poin = Rp {POINTS_REDEEM_VALUE_PER_UNIT.toLocaleString("id-ID")} (Min. subtotal Rp {POINTS_REDEEM_MIN_SUBTOTAL.toLocaleString("id-ID")})
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-tertiary-fixed/40 text-tertiary text-xs font-extrabold shrink-0">
                Saldo: {userPoinBalance.toLocaleString("id-ID")} Poin
              </span>
            </div>

            {subtotal < POINTS_REDEEM_MIN_SUBTOTAL ? (
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high text-xs text-on-surface-variant">
                Tambah belanja{" "}
                <strong className="text-on-surface">
                  Rp {(POINTS_REDEEM_MIN_SUBTOTAL - subtotal).toLocaleString("id-ID")}
                </strong>{" "}
                lagi untuk bisa memakai AlfaPoin sebagai potongan langsung.
              </div>
            ) : userPoinBalance < POINTS_REDEEM_UNIT ? (
              <div className="p-3 rounded-xl bg-surface-container-low border border-surface-container-high text-xs text-on-surface-variant">
                Saldo poin Anda saat ini masih 0 poin.
              </div>
            ) : (
              (() => {
                const maxPoinUsable =
                  Math.min(
                    Math.floor(userPoinBalance / POINTS_REDEEM_UNIT),
                    Math.floor(
                      Math.max(0, subtotal - potonganVoucher) /
                        POINTS_REDEEM_VALUE_PER_UNIT,
                    ),
                  ) * POINTS_REDEEM_UNIT;

                return (
                  <div className="flex flex-col gap-2">
                    <div className="flex items-center justify-between gap-2 p-3 rounded-xl bg-surface-container-low border border-surface-container-high">
                      <div>
                        <div className="text-xs font-bold text-on-surface">
                          Poin Dipakai: {poinDigunakanFinal} Poin
                        </div>
                        <div className="text-[11px] font-bold text-secondary">
                          Potongan: - Rp {potonganPoin.toLocaleString("id-ID")}
                        </div>
                      </div>
                      <div className="flex items-center gap-1.5 flex-wrap justify-end">
                        <button
                          type="button"
                          onClick={() =>
                            setPoinDipakai((prev) => Math.max(0, prev - 10))
                          }
                          disabled={poinDigunakanFinal <= 0}
                          className="px-2 h-8 rounded-lg bg-surface-container-lowest border border-surface-container-high text-[11px] font-bold text-on-surface disabled:opacity-40"
                        >
                          -10
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPoinDipakai((prev) => Math.max(0, prev - 1))
                          }
                          disabled={poinDigunakanFinal <= 0}
                          className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-surface-container-high font-bold text-on-surface disabled:opacity-40"
                        >
                          -
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPoinDipakai((prev) =>
                              Math.min(maxPoinUsable, prev + 1),
                            )
                          }
                          disabled={poinDigunakanFinal >= maxPoinUsable}
                          className="w-8 h-8 rounded-lg bg-surface-container-lowest border border-surface-container-high font-bold text-on-surface disabled:opacity-40"
                        >
                          +
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPoinDipakai((prev) =>
                              Math.min(maxPoinUsable, prev + 10),
                            )
                          }
                          disabled={poinDigunakanFinal >= maxPoinUsable}
                          className="px-2 h-8 rounded-lg bg-surface-container-lowest border border-surface-container-high text-[11px] font-bold text-on-surface disabled:opacity-40"
                        >
                          +10
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setPoinDipakai(
                              poinDigunakanFinal === maxPoinUsable ? 0 : maxPoinUsable,
                            )
                          }
                          className="px-2.5 h-8 rounded-lg bg-primary-container text-on-primary text-[11px] font-bold active:scale-95"
                        >
                          {poinDigunakanFinal === maxPoinUsable && maxPoinUsable > 0
                            ? "Reset"
                            : "Pakai Maks"}
                        </button>
                      </div>
                    </div>
                  </div>
                );
              })()
            )}
          </section>

          {/* 5. Metode Pembayaran */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-3">
            <h3 className="text-base sm:text-lg font-bold text-on-surface">
              Metode Pembayaran
            </h3>
            <div className="flex flex-col gap-2">
              <label
                onClick={() => setPaymentMethod("qris")}
                className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                  paymentMethod === "qris"
                    ? "bg-primary-container/10 border-primary-container shadow-sm"
                    : "bg-surface-container-low border-surface-container-high"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-primary-container text-[24px]">
                    qr_code_2
                  </span>
                  <div>
                    <div className="font-bold text-xs sm:text-sm text-on-surface">
                      QRIS Instant
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      Gopay, OVO, Dana, ShopeePay, BCA, dll.
                    </div>
                  </div>
                </div>
                <input
                  type="radio"
                  checked={paymentMethod === "qris"}
                  onChange={() => setPaymentMethod("qris")}
                  className="accent-primary-container w-4 h-4"
                />
              </label>

              <label
                onClick={() => setPaymentMethod("tunai")}
                className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                  paymentMethod === "tunai"
                    ? "bg-primary-container/10 border-primary-container shadow-sm"
                    : "bg-surface-container-low border-surface-container-high"
                }`}
              >
                <div className="flex items-center gap-3">
                  <span className="material-symbols-outlined text-secondary text-[24px]">
                    payments
                  </span>
                  <div>
                    <div className="font-bold text-xs sm:text-sm text-on-surface">
                      Bayar Tunai / COD di Tempat
                    </div>
                    <div className="text-[11px] text-on-surface-variant">
                      Bayar langsung ke kurir saat sembako tiba
                    </div>
                  </div>
                </div>
                <input
                  type="radio"
                  checked={paymentMethod === "tunai"}
                  onChange={() => setPaymentMethod("tunai")}
                  className="accent-primary-container w-4 h-4"
                />
              </label>

              {storeInfo.no_rekening && (
                <div className="flex flex-col gap-2">
                  <label
                    onClick={() => setPaymentMethod("transfer")}
                    className={`p-3.5 rounded-2xl border flex items-center justify-between cursor-pointer transition-all ${
                      paymentMethod === "transfer"
                        ? "bg-primary-container/10 border-primary-container shadow-sm"
                        : "bg-surface-container-low border-surface-container-high"
                    }`}
                  >
                    <div className="flex items-center gap-3">
                      <span className="material-symbols-outlined text-indigo-600 text-[24px]">
                        account_balance
                      </span>
                      <div>
                        <div className="font-bold text-xs sm:text-sm text-on-surface">
                          Transfer Bank ({storeInfo.nama_bank || "Bank Toko"})
                        </div>
                        <div className="text-[11px] text-on-surface-variant">
                          Rekening: <strong className="font-mono">{storeInfo.no_rekening}</strong>
                        </div>
                      </div>
                    </div>
                    <input
                      type="radio"
                      checked={paymentMethod === "transfer"}
                      onChange={() => setPaymentMethod("transfer")}
                      className="accent-primary-container w-4 h-4"
                    />
                  </label>
                  {paymentMethod === "transfer" && (
                    <div className="p-3 rounded-xl bg-indigo-50 border border-indigo-200 flex items-center justify-between gap-2 text-xs">
                      <div>
                        <div className="font-bold text-indigo-900">
                          {storeInfo.nama_bank || "Bank"} • a.n. {storeInfo.nama_toko}
                        </div>
                        <div className="font-mono font-extrabold text-indigo-700 text-sm mt-0.5">
                          {storeInfo.no_rekening}
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          try {
                            navigator.clipboard.writeText(storeInfo.no_rekening).catch(() => {});
                          } catch {}
                          alert("Nomor rekening berhasil disalin!");
                        }}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 text-white font-bold text-[11px] active:scale-95 transition-all"
                      >
                        Salin Rek
                      </button>
                    </div>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* 6. Rincian Pembayaran */}
          <section className="bg-surface-container-lowest rounded-2xl p-4 sm:p-5 shadow-sm border border-surface-container-high/60 flex flex-col gap-2.5">
            <h3 className="text-base sm:text-lg font-bold text-on-surface mb-1">
              Rincian Pembayaran
            </h3>
            <div className="flex justify-between text-xs sm:text-sm text-on-surface-variant">
              <span>Subtotal Produk</span>
              <span>Rp {subtotal.toLocaleString("id-ID")}</span>
            </div>
            <div className="flex justify-between text-xs sm:text-sm text-on-surface-variant">
              <span>Ongkos Kirim Kurir</span>
              <span>
                {ongkosKirim === 0
                  ? "GRATIS"
                  : `Rp ${ongkosKirim.toLocaleString("id-ID")}`}
              </span>
            </div>
            {potonganVoucher > 0 && (
              <div className="flex justify-between text-xs sm:text-sm text-secondary font-bold">
                <span>Diskon Voucher ({kodeVoucher})</span>
                <span>- Rp {potonganVoucher.toLocaleString("id-ID")}</span>
              </div>
            )}
            {potonganPoin > 0 && (
              <div className="flex justify-between text-xs sm:text-sm text-tertiary font-bold">
                <span>Potongan Poin ({poinDigunakanFinal} Poin)</span>
                <span>- Rp {potonganPoin.toLocaleString("id-ID")}</span>
              </div>
            )}
            <div className="pt-2 mt-1 border-t border-surface-container-high flex justify-between items-baseline">
              <span className="text-sm sm:text-base font-bold text-on-surface">
                Total Tagihan
              </span>
              <span className="text-xl sm:text-2xl font-black text-primary-container">
                Rp {totalBiaya.toLocaleString("id-ID")}
              </span>
            </div>

            {/* Estimasi Poin */}
            <div className="mt-2 p-3 rounded-xl bg-tertiary-fixed/30 text-tertiary text-xs font-bold flex items-center gap-2">
              <span
                className="material-symbols-outlined text-[18px]"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                stars
              </span>
              <span>
                {estimasiPoin > 0
                  ? `Kamu akan mendapatkan +${POINTS_EARN_AMOUNT} AlfaPoin setelah pesanan selesai!`
                  : `Tambah belanja Rp ${Math.max(0, POINTS_EARN_MIN_SUBTOTAL - subtotal).toLocaleString("id-ID")} lagi (min. Rp ${POINTS_EARN_MIN_SUBTOTAL.toLocaleString("id-ID")}) untuk dapat +${POINTS_EARN_AMOUNT} AlfaPoin!`}
              </span>
            </div>

            {/* Desktop Direct Checkout Button */}
            <div className="hidden lg:block mt-3 pt-2">
              <button
                type="button"
                onClick={handleSubmitOrder}
                disabled={loading || cartItems.length === 0 || !isTokoBuka}
                className={`w-full h-12 rounded-xl font-bold text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all ${
                  !isTokoBuka
                    ? "bg-red-500 text-white cursor-not-allowed opacity-80"
                    : "bg-primary-container text-on-primary disabled:opacity-50 hover:bg-primary-fixed"
                }`}
              >
                {loading ? (
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                ) : !isTokoBuka ? (
                  <>
                    <span className="material-symbols-outlined text-[20px]">
                      storefront
                    </span>
                    <span>Toko Sedang Tutup Sementara</span>
                  </>
                ) : (
                  <>
                    <span>Bayar Pesanan (Rp {totalBiaya.toLocaleString("id-ID")})</span>
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </>
                )}
              </button>
            </div>
          </section>
        </div>
      </div>

      {/* Mobile Sticky Bottom Bar */}
      <div className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-surface-container-lowest/95 backdrop-blur-md border-t border-surface-container-high p-3 pb-safe shadow-lg">
        <div className="w-full max-w-xl md:max-w-3xl mx-auto flex items-center justify-between gap-3 px-2">
          <div className="flex flex-col">
            <span className="text-[10px] text-on-surface-variant font-medium">
              Total Pembayaran:
            </span>
            <span className="text-lg font-black text-primary-container leading-none">
              Rp {totalBiaya.toLocaleString("id-ID")}
            </span>
          </div>
          <button
            type="button"
            onClick={handleSubmitOrder}
            disabled={loading || cartItems.length === 0 || !isTokoBuka}
            className={`h-11 px-5 rounded-xl font-bold text-xs sm:text-sm flex items-center justify-center gap-2 shadow-md active:scale-95 transition-all ${
              !isTokoBuka
                ? "bg-red-500 text-white cursor-not-allowed opacity-80"
                : "bg-primary-container text-on-primary disabled:opacity-50 hover:bg-primary-fixed"
            }`}
          >
            {loading ? (
              <span className="material-symbols-outlined text-[20px] animate-spin">
                progress_activity
              </span>
            ) : !isTokoBuka ? (
              <>
                <span className="material-symbols-outlined text-[18px]">
                  storefront
                </span>
                <span>Toko Tutup</span>
              </>
            ) : (
              <>
                <span>Bayar Sekarang</span>
                <span className="material-symbols-outlined text-[18px]">
                  arrow_forward
                </span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Modal Daftar Voucher Loyalitas User */}
      {isVoucherModalOpen && (
        <div className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4">
          <div className="bg-surface-container-lowest w-full max-w-md rounded-t-3xl sm:rounded-2xl p-5 shadow-2xl flex flex-col gap-3 max-h-[80vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-2 border-b border-surface-container-high">
              <h3 className="text-headline-sm font-bold text-on-surface">
                Pilih Voucher Belanja
              </h3>
              <button
                onClick={() => setIsVoucherModalOpen(false)}
                className="text-on-surface-variant hover:text-on-surface"
              >
                <span className="material-symbols-outlined text-[22px]">
                  close
                </span>
              </button>
            </div>
            {userVouchers.length === 0 && publicVouchers.length === 0 ? (
              <p className="text-body-sm text-on-surface-variant py-4 text-center">
                Belum ada voucher aktif. Tukar poin di menu Poin atau tunggu promo terbaru!
              </p>
            ) : (
              <div className="flex flex-col gap-3">
                {userVouchers.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Voucher Poin Loyalty Saya
                    </span>
                    {userVouchers.map((v) => {
                      const kodeVal = v.kode_voucher || v.kode || "";
                      const nilaiVal = Number(v.nilai_diskon ?? v.potongan ?? 0);
                      const isPersen = v.tipe_diskon === "persen";
                      return (
                        <div
                          key={`loyalty-${v.id}`}
                          className="p-3 rounded-xl border border-surface-container-high bg-surface-container-low flex items-center justify-between gap-2"
                        >
                          <div>
                            <div className="font-bold text-[13px] font-mono text-on-surface">
                              {kodeVal}
                            </div>
                            <div className="text-[11px] text-secondary font-bold">
                              {isPersen
                                ? `Diskon ${nilaiVal}%${v.max_diskon ? ` (Maks. Rp ${Number(v.max_diskon).toLocaleString("id-ID")})` : ""}`
                                : `Potongan Rp ${nilaiVal.toLocaleString("id-ID")}`}
                            </div>
                            {Number(v.min_belanja) > 0 && (
                              <div className="text-[10px] text-on-surface-variant">
                                Min. belanja Rp {Number(v.min_belanja).toLocaleString("id-ID")}
                              </div>
                            )}
                          </div>
                          <button
                            type="button"
                            onClick={() => applyVoucher(kodeVal)}
                            className="px-3 py-1.5 rounded-lg bg-primary-container text-on-primary text-[11px] font-bold shrink-0"
                          >
                            Gunakan
                          </button>
                        </div>
                      );
                    })}
                  </div>
                )}

                {publicVouchers.length > 0 && (
                  <div className="flex flex-col gap-2">
                    <span className="text-[11px] font-bold uppercase tracking-wider text-on-surface-variant">
                      Kupon Promo Toko AlfaShop
                    </span>
                    {publicVouchers.map((k) => (
                      <div
                        key={`promo-${k.id}`}
                        className="p-3 rounded-xl border border-amber-200 bg-amber-50/60 flex items-center justify-between gap-2"
                      >
                        <div>
                          <div className="font-bold text-[13px] font-mono text-amber-900">
                            {k.kode}
                          </div>
                          <div className="text-[11px] text-amber-700 font-bold">
                            Diskon {k.nilai}%
                            {k.max_diskon
                              ? ` (Maks. Rp ${Number(k.max_diskon).toLocaleString("id-ID")})`
                              : ""}
                          </div>
                          {Number(k.min_belanja) > 0 && (
                            <div className="text-[10px] text-amber-800/80">
                              Min. belanja Rp {Number(k.min_belanja).toLocaleString("id-ID")}
                            </div>
                          )}
                        </div>
                        <button
                          type="button"
                          onClick={() => applyVoucher(k.kode)}
                          className="px-3 py-1.5 rounded-lg bg-amber-600 text-white text-[11px] font-bold shrink-0"
                        >
                          Pakai Kupon
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
