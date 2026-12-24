"use client";
import { useState, useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function HalamanPoinPelanggan() {
  const router = useRouter();
  const [dataPoin, setDataPoin] = useState<any>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<"tukar" | "vouchers" | "riwayat">("tukar");

  // State modal tukar poin
  const [selectedReward, setSelectedReward] = useState<any>(null);
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redeemSuccess, setRedeemSuccess] = useState<any>(null);
  const [errorMessage, setErrorMessage] = useState("");
  const [copiedCode, setCopiedCode] = useState<string | null>(null);
  const [showQRModal, setShowQRModal] = useState(false);

  useEffect(() => {
    fetchDataPoin();
  }, []);

  const fetchDataPoin = async () => {
    setIsLoading(true);
    try {
      const userLoggedIn = localStorage.getItem("user");
      if (!userLoggedIn) {
        router.replace("/login");
        return;
      }

      let userId = 0;
      try {
        const userObj = JSON.parse(userLoggedIn);
        if (userObj?.id) userId = Number(userObj.id);
      } catch {}

      if (!userId) {
        router.replace("/login");
        return;
      }

      const res = await fetch(`/api/poin?userId=${userId}`);
      if (res.status === 401) {
        localStorage.removeItem("user");
        router.replace("/login");
        return;
      }
      if (res.ok) {
        const data = await res.json();
        setDataPoin(data);
      }
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const handleTukarPoin = async () => {
    if (!selectedReward || !dataPoin?.user?.id) return;
    setIsRedeeming(true);
    setErrorMessage("");

    try {
      const res = await fetch("/api/poin/tukar", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId: dataPoin.user.id,
          rewardId: selectedReward.id,
        }),
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        setErrorMessage(resData.message || "Gagal menukarkan poin.");
        return;
      }

      setRedeemSuccess(resData.voucher);
      setSelectedReward(null);
      fetchDataPoin();
    } catch {
      setErrorMessage("Terjadi kesalahan jaringan.");
    } finally {
      setIsRedeeming(false);
    }
  };

  const copyToClipboard = (code: string) => {
    try {
      navigator.clipboard.writeText(code).catch(() => {});
    } catch {}
    setCopiedCode(code);
    setTimeout(() => setCopiedCode(null), 2500);
  };

  const formatRupiah = (n: number) => `Rp ${Number(n || 0).toLocaleString("id-ID")}`;

  if (isLoading) {
    return (
      <div className="bg-surface min-h-screen flex items-center justify-center font-sans">
        <span className="material-symbols-outlined animate-spin text-[44px] text-primary-container">
          progress_activity
        </span>
      </div>
    );
  }

  const user = dataPoin?.user || {
    id: 0,
    name: "Pelanggan",
    poin: 0,
    total_poin_diperoleh: 0,
    tier: {
      nama: "Bronze Member",
      badge: "🥉",
      progress: 0,
    },
  };

  const tierName = user.tier?.nama || "Bronze Member";
  const userPoinCount = Number(user.poin || 0);
  const totalPoinAkumulasi = Number(user.total_poin_diperoleh || userPoinCount || 0);
  const nextTierLabel = user.tier?.nextTier || "Platinum VIP";
  const targetPoin =
    nextTierLabel === "Silver Member"
      ? 100
      : nextTierLabel === "Gold Member"
        ? 500
        : 1000;
  const poinKurangNext = user.tier?.poinMenujuNext ?? Math.max(0, targetPoin - totalPoinAkumulasi);
  const progressPercent =
    user.tier?.progress ??
    Math.min(Math.round((totalPoinAkumulasi / targetPoin) * 100), 100);

  const katalogReward = dataPoin?.katalog_reward || [];
  const voucherSaya = dataPoin?.voucher_saya || [];
  const riwayatPoin = dataPoin?.riwayat_poin || [];

  const voucherAktifCount = voucherSaya.filter(
    (v: any) => !v.sudah_dipakai && !v.isExpired,
  ).length;

  return (
    <div className="flex flex-col w-full space-y-4 font-sans">
      {/* 1. TOP SUMMARY & VIRTUAL MEMBER CARD */}
      <section className="flex flex-col gap-3">
        {/* Virtual Loyalty Card */}
        <div className="relative w-full rounded-3xl overflow-hidden shadow-lg bg-gradient-to-tr from-[#161d2d] via-[#242f44] to-[#1a2233] p-5 sm:p-6 text-white border border-white/10">
          <div className="absolute -right-8 -top-8 w-44 h-44 rounded-full bg-primary-container/20 blur-3xl pointer-events-none"></div>
          <div className="absolute -left-10 -bottom-8 w-44 h-44 rounded-full bg-tertiary-fixed/15 blur-3xl pointer-events-none"></div>

          {/* Card Top: Brand & Badge */}
          <div className="relative z-10 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <img
                src="/logo.png"
                alt="AlfaShop"
                className="w-9 h-9 object-contain drop-shadow-sm"
              />
              <div>
                <div className="text-[15px] text-white font-extrabold tracking-tight">
                  Alfa<span className="text-primary-fixed">Member</span>
                </div>
                <div className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">
                  Kartu Loyalitas Digital
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/15">
              <span
                className="material-symbols-outlined text-[16px] text-tertiary-fixed"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                military_tech
              </span>
              <span className="text-[11px] font-bold text-white">
                {tierName}
              </span>
            </div>
          </div>

          {/* Card Mid: Holder Details & Points */}
          <div className="relative z-10 mt-5 flex items-baseline justify-between">
            <div>
              <div className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">
                Nama Pemegang
              </div>
              <div className="text-lg font-bold text-white mt-0.5">
                {user.name}
              </div>
            </div>
            <div className="text-right">
              <div className="text-[10px] text-white/70 uppercase tracking-wider font-semibold">
                Saldo Poin
              </div>
              <div className="flex items-center justify-end gap-1 mt-0.5">
                <span
                  className="material-symbols-outlined text-tertiary-fixed text-[22px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  stars
                </span>
                <span className="text-2xl sm:text-3xl font-black text-white">
                  {userPoinCount.toLocaleString("id-ID")}
                </span>
                <span className="text-[11px] text-tertiary-fixed font-bold self-end mb-1">
                  PTS
                </span>
              </div>
            </div>
          </div>

          {/* Card Bottom: Member ID & Barcode */}
          <div className="relative z-10 mt-5 pt-3.5 border-t border-white/10 flex items-center justify-between">
            <div className="flex flex-col">
              <span className="text-[9px] text-white/60">ID Member AlfaShop</span>
              <span className="text-xs sm:text-sm font-mono font-bold tracking-wider text-white">
                ALFA-{user.id?.toString().padStart(4, "0") || "8829"}-0192
              </span>
            </div>
            <button
              onClick={() => setShowQRModal(true)}
              className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-full bg-white/15 hover:bg-white/20 transition-all text-white text-xs font-bold active:scale-95 shadow-sm"
            >
              <span className="material-symbols-outlined text-[16px]">
                qr_code_scanner
              </span>
              <span>Pindai di Kasir</span>
            </button>
          </div>
        </div>

        {/* Tier Progress Box & Rules */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="rounded-2xl bg-surface-container-lowest p-4 shadow-sm border border-surface-container-high/60 flex flex-col justify-between gap-2.5">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-1.5">
                <span
                  className="material-symbols-outlined text-tertiary text-[20px]"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  workspace_premium
                </span>
                <span className="text-xs sm:text-sm font-bold text-on-surface">
                  {user.tier?.nextTier ? `Target ${nextTierLabel} 👑` : "Level Tertinggi: Platinum VIP 💎"}
                </span>
              </div>
              <span className="text-[11px] font-bold text-tertiary bg-tertiary-fixed/30 px-2 py-0.5 rounded-full">
                {user.tier?.nextTier ? `${poinKurangNext} Poin Lagi` : "Maksimal"}
              </span>
            </div>

            <div className="w-full h-2.5 rounded-full bg-surface-container overflow-hidden">
              <div
                className="h-full rounded-full bg-tertiary transition-all duration-500"
                style={{ width: `${progressPercent}%` }}
              ></div>
            </div>

            <div className="flex justify-between items-center text-[10px] text-on-surface-variant font-medium">
              <span>{totalPoinAkumulasi} Poin Akumulasi</span>
              <span>Target: {targetPoin} Poin</span>
            </div>
          </div>

          {/* Earning Rules Strip */}
          <div className="bg-secondary/10 rounded-2xl p-4 flex flex-col justify-between border border-secondary/20 shadow-sm text-xs">
            <div className="flex items-start gap-2.5">
              <span
                className="material-symbols-outlined text-secondary text-[22px] shrink-0"
                style={{ fontVariationSettings: "'FILL' 1" }}
              >
                savings
              </span>
              <div>
                <p className="font-bold text-on-surface">
                  Dapatkan 10 Poin Tiap Belanja Min. Rp 25.000
                </p>
                <p className="text-[11px] text-on-surface-variant mt-0.5">
                  Berlaku khusus belanja di website. Setiap 1 Poin bernilai Rp 20 (bisa dipakai langsung di checkout min. Rp 50.000) atau ditukar voucher.
                </p>
              </div>
            </div>
            <div className="mt-2 text-right">
              <span className="text-[11px] font-bold text-secondary">
                1 Poin = Rp 20
              </span>
            </div>
          </div>
        </div>
      </section>

      {/* 2. SEGMENTED TAB SWITCHER */}
      <section>
        <div className="w-full bg-surface-container-high/60 backdrop-blur-md p-1.5 rounded-2xl flex items-center shadow-sm border border-surface-container-high">
          <button
            onClick={() => setActiveTab("tukar")}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
              activeTab === "tukar"
                ? "bg-surface-container-lowest text-primary-container shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">redeem</span>
            <span>Tukar Reward</span>
          </button>
          <button
            onClick={() => setActiveTab("vouchers")}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
              activeTab === "vouchers"
                ? "bg-surface-container-lowest text-primary-container shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              local_activity
            </span>
            <span>Voucher Saya ({voucherAktifCount})</span>
          </button>
          <button
            onClick={() => setActiveTab("riwayat")}
            className={`flex-1 py-2.5 rounded-xl text-xs sm:text-sm font-bold text-center transition-all flex items-center justify-center gap-1.5 active:scale-95 ${
              activeTab === "riwayat"
                ? "bg-surface-container-lowest text-primary-container shadow-sm"
                : "text-on-surface-variant hover:text-on-surface"
            }`}
          >
            <span className="material-symbols-outlined text-[18px]">
              history
            </span>
            <span>Riwayat Poin</span>
          </button>
        </div>
      </section>

      {/* 3. TAB CONTENT */}
      {/* Tab A: Katalog Tukar Reward */}
      {activeTab === "tukar" && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">
              Katalog Voucher Belanja
            </h3>
            <span className="text-[11px] text-on-surface-variant">
              Tukar poin dengan potongan belanja langsung
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {katalogReward.map((reward: any) => {
              const cukupPoin = userPoinCount >= reward.poin_dibutuhkan;

              return (
                <div
                  key={reward.id}
                  className="bg-surface-container-lowest rounded-2xl p-4 shadow-sm border border-surface-container-high/60 flex items-center justify-between gap-3 hover:shadow-md transition-shadow"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-12 h-12 rounded-xl bg-tertiary-fixed/30 text-tertiary flex items-center justify-center shrink-0">
                      <span
                        className="material-symbols-outlined text-[24px]"
                        style={{ fontVariationSettings: "'FILL' 1" }}
                      >
                        confirmation_number
                      </span>
                    </div>
                    <div className="min-w-0">
                      <h4 className="font-bold text-sm text-on-surface truncate">
                        {reward.nama_reward}
                      </h4>
                      <p className="text-[11px] text-on-surface-variant line-clamp-1">
                        {reward.deskripsi ||
                          (reward.tipe_diskon === "persen"
                            ? `Voucher diskon ${reward.nilai_diskon}%`
                            : `Voucher potongan ${formatRupiah(reward.nilai_diskon)}`)}
                      </p>
                      <div className="flex items-center gap-1 mt-1">
                        <span
                          className="material-symbols-outlined text-tertiary text-[15px]"
                          style={{ fontVariationSettings: "'FILL' 1" }}
                        >
                          stars
                        </span>
                        <span className="text-xs font-extrabold text-tertiary">
                          {reward.poin_dibutuhkan} Poin
                        </span>
                      </div>
                    </div>
                  </div>

                  <button
                    onClick={() => setSelectedReward(reward)}
                    disabled={!cukupPoin}
                    className={`h-9 px-4 rounded-xl text-xs font-bold shadow-sm active:scale-95 transition-all whitespace-nowrap shrink-0 ${
                      cukupPoin
                        ? "bg-primary-container text-on-primary hover:bg-primary-fixed"
                        : "bg-surface-container text-on-surface-variant/50 cursor-not-allowed"
                    }`}
                  >
                    {cukupPoin ? "Tukar" : "Kurang"}
                  </button>
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* Tab B: Voucher Saya */}
      {activeTab === "vouchers" && (
        <section className="flex flex-col gap-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-on-surface">
              Voucher Loyalitas Aktif
            </h3>
            <span className="text-[11px] text-secondary font-bold">
              {voucherAktifCount} Siap Pakai
            </span>
          </div>

          {voucherSaya.length === 0 ? (
            <div className="p-8 text-center bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm">
              <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">
                sentiment_neutral
              </span>
              <p className="text-[14px] font-bold text-on-surface mt-2">
                Belum Ada Voucher
              </p>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                Tukarkan AlfaPoin Anda di tab Katalog Reward untuk klaim voucher potongan belanja!
              </p>
              <button
                onClick={() => setActiveTab("tukar")}
                className="mt-3 px-4 py-2 rounded-xl bg-primary-container text-on-primary text-[12px] font-bold"
              >
                Buka Katalog Reward
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              {voucherSaya.map((v: any) => {
                const isUsable = !v.sudah_dipakai && !v.isExpired;
                const kodeVoucher = v.kode_voucher || v.kode || "";
                const nilaiDiskon = Number(v.nilai_diskon ?? v.potongan ?? 0);
                const expDate = v.berlaku_sampai || v.tanggal_berakhir;

                return (
                  <div
                    key={v.id}
                    className={`p-4 rounded-2xl border shadow-sm flex flex-col justify-between gap-3 ${
                      isUsable
                        ? "bg-surface-container-lowest border-surface-container-high hover:border-primary-container/40 transition-colors"
                        : "bg-surface-container-low border-surface-container-high/40 opacity-60"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <div className="flex items-center gap-1.5">
                          <span className="text-base sm:text-lg font-mono font-extrabold text-primary-container tracking-wider">
                            {kodeVoucher}
                          </span>
                          <button
                            onClick={() => copyToClipboard(kodeVoucher)}
                            className="p-1 rounded-md text-on-surface-variant hover:text-on-surface hover:bg-surface-container transition-colors"
                            title="Salin Kode"
                          >
                            <span className="material-symbols-outlined text-[16px]">
                              {copiedCode === kodeVoucher ? "check" : "content_copy"}
                            </span>
                          </button>
                        </div>
                        <span className="text-xs text-secondary font-bold block mt-0.5">
                          {v.tipe_diskon === "persen"
                            ? `Diskon ${nilaiDiskon}%`
                            : `Potongan ${formatRupiah(nilaiDiskon)}`}
                        </span>
                      </div>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold shrink-0 ${
                          v.sudah_dipakai
                            ? "bg-surface-container-high text-on-surface-variant"
                            : v.isExpired
                            ? "bg-error-container text-on-error-container"
                            : "bg-secondary-container text-on-secondary-container"
                        }`}
                      >
                        {v.sudah_dipakai
                          ? "Sudah Dipakai"
                          : v.isExpired
                          ? "Kedaluwarsa"
                          : "Aktif"}
                      </span>
                    </div>

                    <div className="flex items-center justify-between pt-2 border-t border-surface-container-high/50 text-[11px] text-on-surface-variant">
                      <span>
                        Berlaku s/d:{" "}
                        {expDate
                          ? new Date(expDate).toLocaleDateString("id-ID")
                          : "30 Hari"}
                      </span>
                      {isUsable && (
                        <Link
                          href="/checkout"
                          onClick={() => {
                            localStorage.setItem("selectedVoucherCode", kodeVoucher);
                          }}
                          className="font-bold text-primary-container hover:underline"
                        >
                          Pakai →
                        </Link>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* Tab C: Riwayat Poin */}
      {activeTab === "riwayat" && (
        <section className="flex flex-col gap-3">
          <h3 className="text-sm font-bold text-on-surface">
            Aktivitas Perolehan &amp; Pengurangan Poin
          </h3>
          {riwayatPoin.length === 0 ? (
            <div className="p-8 text-center bg-surface-container-lowest rounded-2xl border border-surface-container-high/60 shadow-sm">
              <span className="material-symbols-outlined text-[40px] text-on-surface-variant/40">
                history
              </span>
              <p className="text-[14px] font-bold text-on-surface mt-2">
                Belum Ada Riwayat
              </p>
              <p className="text-[12px] text-on-surface-variant mt-0.5">
                Setiap kali Anda belanja atau menukar poin, riwayatnya akan tercatat di sini.
              </p>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              {riwayatPoin.map((r: any) => {
                const isMasuk = r.tipe === "masuk" || r.tipe === "tambah";
                return (
                  <div
                    key={r.id}
                    className="p-3.5 rounded-2xl bg-surface-container-lowest border border-surface-container-high/60 shadow-sm flex items-center justify-between gap-3"
                  >
                    <div className="min-w-0">
                      <div className="font-bold text-xs sm:text-sm text-on-surface truncate">
                        {r.keterangan || (isMasuk ? "Poin Belanja Sembako" : "Penukaran Voucher")}
                      </div>
                      <span className="text-[10px] text-on-surface-variant">
                        {new Date(r.created_at).toLocaleString("id-ID")}
                      </span>
                    </div>
                    <span
                      className={`text-xs sm:text-sm font-extrabold shrink-0 ${
                        isMasuk ? "text-secondary" : "text-error"
                      }`}
                    >
                      {isMasuk ? `+${r.jumlah_poin}` : `-${Math.abs(r.jumlah_poin)}`} PTS
                    </span>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}

      {/* MODAL KONFIRMASI TUKAR POIN */}
      {selectedReward && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-5 sm:p-6 w-full max-w-sm shadow-2xl border border-surface-container-high flex flex-col gap-3.5 animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h3 className="text-base sm:text-lg font-bold text-on-surface">
                Konfirmasi Penukaran
              </h3>
              <button
                onClick={() => setSelectedReward(null)}
                className="text-on-surface-variant hover:text-on-surface p-1 rounded-full hover:bg-surface-container"
              >
                <span className="material-symbols-outlined text-[20px]">close</span>
              </button>
            </div>

            <p className="text-xs sm:text-sm text-on-surface-variant">
              Tukarkan <strong>{selectedReward.poin_dibutuhkan} Poin</strong> dengan{" "}
              <strong>{selectedReward.nama_reward}</strong>?
            </p>

            <div className="p-3.5 rounded-2xl bg-surface-container-low text-xs flex flex-col gap-1.5">
              <div className="flex justify-between">
                <span className="text-on-surface-variant">Saldo Poin Saat Ini:</span>
                <span className="font-bold">{userPoinCount} PTS</span>
              </div>
              <div className="flex justify-between text-error font-bold">
                <span>Poin Digunakan:</span>
                <span>-{selectedReward.poin_dibutuhkan} PTS</span>
              </div>
              <div className="flex justify-between border-t border-surface-container-high pt-1.5 font-bold">
                <span>Sisa Poin:</span>
                <span className="text-primary-container">{userPoinCount - selectedReward.poin_dibutuhkan} PTS</span>
              </div>
            </div>

            {errorMessage && (
              <p className="text-xs text-error font-semibold">
                {errorMessage}
              </p>
            )}

            <div className="flex gap-2.5 mt-1">
              <button
                onClick={() => setSelectedReward(null)}
                className="flex-1 py-2.5 rounded-xl border border-surface-container-high text-on-surface text-xs sm:text-sm font-semibold hover:bg-surface-container transition-colors"
              >
                Batal
              </button>
              <button
                onClick={handleTukarPoin}
                disabled={isRedeeming}
                className="flex-1 py-2.5 rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold hover:bg-primary-fixed transition-colors active:scale-95 disabled:opacity-50"
              >
                {isRedeeming ? "Memproses..." : "Tukar Sekarang"}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* MODAL SUKSES TUKAR POIN */}
      {redeemSuccess && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-surface-container-high flex flex-col items-center text-center gap-3.5 animate-in fade-in zoom-in-95">
            <div className="w-14 h-14 rounded-full bg-secondary-container text-on-secondary-container flex items-center justify-center shadow-md">
              <span className="material-symbols-outlined text-[32px]">
                check_circle
              </span>
            </div>
            <h3 className="text-lg font-bold text-on-surface">
              Penukaran Berhasil!
            </h3>
            <p className="text-xs text-on-surface-variant">
              Voucher loyalitas belanja Anda telah siap digunakan:
            </p>
            <div className="w-full p-3.5 rounded-2xl bg-surface-container-low border border-surface-container-high flex items-center justify-between">
              <span className="text-lg font-mono font-black text-primary-container">
                {redeemSuccess.kode_voucher || redeemSuccess.kode}
              </span>
              <button
                onClick={() => copyToClipboard(redeemSuccess.kode_voucher || redeemSuccess.kode)}
                className="px-3 py-1.5 rounded-xl bg-primary-container text-on-primary text-xs font-bold active:scale-95 transition-transform"
              >
                {copiedCode === (redeemSuccess.kode_voucher || redeemSuccess.kode) ? "Tersalin!" : "Salin"}
              </button>
            </div>
            <button
              onClick={() => {
                setRedeemSuccess(null);
                setActiveTab("vouchers");
              }}
              className="w-full py-2.5 rounded-xl bg-primary-container text-on-primary text-xs sm:text-sm font-bold mt-1 shadow-sm active:scale-95 transition-transform"
            >
              Lihat di Voucher Saya
            </button>
          </div>
        </div>
      )}

      {/* MODAL QR CODE KASIR */}
      {showQRModal && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-surface-container-lowest rounded-3xl p-6 w-full max-w-sm shadow-2xl border border-surface-container-high flex flex-col items-center text-center gap-3.5 animate-in fade-in zoom-in-95">
            <h3 className="text-lg font-bold text-on-surface">
              Kartu AlfaMember Digital
            </h3>
            <p className="text-xs text-on-surface-variant">
              Tunjukkan ID Member ini ke kasir toko untuk identifikasi akun Anda di sistem. (Perolehan &amp; pemakaian poin berlaku khusus transaksi website).
            </p>
            <div className="p-4 bg-white rounded-2xl border-2 border-dashed border-on-surface-variant/30 my-2 shadow-inner">
              <span className="material-symbols-outlined text-[100px] text-on-surface">
                qr_code_2
              </span>
            </div>
            <span className="text-xs sm:text-sm font-mono font-bold text-on-surface tracking-widest bg-surface-container-low px-3 py-1 rounded-lg">
              ALFA-{user.id?.toString().padStart(4, "0") || "8829"}-0192
            </span>
            <button
              onClick={() => setShowQRModal(false)}
              className="w-full py-2.5 rounded-xl bg-surface-container text-on-surface text-xs sm:text-sm font-bold mt-2 hover:bg-surface-container-high transition-colors active:scale-95"
            >
              Tutup
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
