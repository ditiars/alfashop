"use client";
import { useState, useEffect } from "react";
import { createPortal } from "react-dom";
import { Loader2 } from "lucide-react";

type Voucher = {
  id: number;
  kode: string | null;
  jenis: "persen" | "nominal";
  nilai: number;
  min_belanja: number;
  max_diskon: number | null;
  kuota: number | null;
  digunakan: number;
  aktif: number;
  berlaku_sampai: string | null;
  created_at: string;
  produk_id: number | null;
  nama_produk?: string | null;
  harga_asli_produk?: number | null;
};

type Produk = {
  id: number;
  nama_produk: string;
  harga: number;
};

type RewardPoin = {
  id: number;
  nama_reward: string;
  deskripsi: string;
  poin_dibutuhkan: number;
  tipe_diskon: "nominal" | "persen";
  nilai_diskon: number;
  min_belanja: number;
  max_diskon: number | null;
  masa_berlaku_hari: number;
  aktif: number;
  total_ditukarkan?: number;
  total_digunakan?: number;
};

type RedemptionLog = {
  id: number;
  kode_voucher: string;
  tipe_diskon: string;
  nilai_diskon: number;
  sudah_dipakai: number;
  berlaku_sampai: string;
  created_at: string;
  nama_pelanggan: string;
  no_wa: string;
  nama_reward: string;
};

const emptyForm = {
  kode: "",
  jenis: "persen" as "persen" | "nominal",
  nilai: "",
  min_belanja: "",
  max_diskon: "",
  kuota: "",
  berlaku_sampai: "",
  produk_id: "",
};

export default function ManajemenDiskonPage() {
  const [activeTab, setActiveTab] = useState<"promo" | "reward_poin">("promo");
  const [list, setList] = useState<Voucher[]>([]);
  const [rewards, setRewards] = useState<RewardPoin[]>([]);
  const [redemptions, setRedemptions] = useState<RedemptionLog[]>([]);
  const [products, setProducts] = useState<Produk[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  // Modal Promo / Voucher Toko
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [formData, setFormData] = useState(emptyForm);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [notif, setNotif] = useState<{
    jenis: "sukses" | "error";
    teks: string;
  } | null>(null);

  // Modal Reward Poin
  const [isRewardModalOpen, setIsRewardModalOpen] = useState(false);
  const [editingRewardId, setEditingRewardId] = useState<number | null>(null);
  const emptyRewardForm = {
    nama_reward: "",
    deskripsi: "",
    poin_dibutuhkan: "50",
    tipe_diskon: "nominal" as "nominal" | "persen",
    nilai_diskon: "10000",
    min_belanja: "50000",
    max_diskon: "",
    masa_berlaku_hari: "30",
  };
  const [rewardFormData, setRewardFormData] = useState(emptyRewardForm);
  const [isSubmittingReward, setIsSubmittingReward] = useState(false);
  const [rewardNotif, setRewardNotif] = useState<{
    jenis: "sukses" | "error";
    teks: string;
  } | null>(null);

  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
    fetchVoucher();
    fetchProduk();
    fetchRewardPoin();
  }, []);

  const fetchVoucher = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/admin/voucher");
      const data = await res.json();
      setList(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    } finally {
      setIsLoading(false);
    }
  };

  const fetchRewardPoin = async () => {
    try {
      const res = await fetch("/api/admin/reward-poin");
      const data = await res.json();
      if (data.rewards) setRewards(data.rewards);
      if (data.recentRedemptions) setRedemptions(data.recentRedemptions);
    } catch (e) {
      console.error(e);
    }
  };

  const fetchProduk = async () => {
    try {
      const res = await fetch("/api/produk");
      const data = await res.json();
      setProducts(Array.isArray(data) ? data : []);
    } catch (e) {
      console.error(e);
    }
  };

  const openModal = (v?: Voucher) => {
    if (v) {
      setEditingId(v.id);
      setFormData({
        kode: v.kode || "",
        jenis: v.jenis,
        nilai: v.nilai.toString(),
        min_belanja: v.min_belanja?.toString() || "",
        max_diskon: v.max_diskon?.toString() || "",
        kuota: v.kuota?.toString() || "",
        berlaku_sampai: v.berlaku_sampai
          ? String(v.berlaku_sampai).split(/[T ]/)[0]
          : "",
        produk_id: v.produk_id?.toString() || "",
      });
    } else {
      setEditingId(null);
      setFormData(emptyForm);
    }
    setNotif(null);
    setIsModalOpen(true);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmitting(true);
    setNotif(null);
    try {
      const payload: any = {
        kode: formData.jenis === "persen" ? formData.kode : null,
        jenis: formData.jenis,
        nilai: parseInt(formData.nilai) || 0,
        min_belanja: parseInt(formData.min_belanja) || 0,
        max_diskon: formData.max_diskon ? parseInt(formData.max_diskon) : null,
        kuota: formData.kuota ? parseInt(formData.kuota) : null,
        berlaku_sampai: formData.berlaku_sampai || null,
        produk_id:
          formData.jenis === "nominal" ? parseInt(formData.produk_id) : null,
      };
      if (editingId) {
        payload.id = editingId;
        payload.aktif = list.find((v) => v.id === editingId)?.aktif ?? 1;
      }

      const res = await fetch("/api/admin/voucher", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan");

      setNotif({
        jenis: "sukses",
        teks: editingId
          ? "Promo berhasil diperbarui!"
          : "Promo baru berhasil dibuat!",
      });
      setTimeout(() => {
        setIsModalOpen(false);
        fetchVoucher();
      }, 1200);
    } catch (err: any) {
      setNotif({ jenis: "error", teks: err.message });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleToggleAktif = async (v: Voucher) => {
    try {
      const res = await fetch("/api/admin/voucher", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: v.id, aktif: v.aktif ? 0 : 1 }),
      });
      if (!res.ok) {
        const errData = await res.json().catch(() => ({}));
        alert(errData.error || "Gagal mengubah status promo");
        return;
      }
      setList(
        list.map((item) =>
          item.id === v.id ? { ...item, aktif: item.aktif ? 0 : 1 } : item,
        ),
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Yakin hapus promo ini?")) return;
    await fetch(`/api/admin/voucher?id=${id}`, { method: "DELETE" });
    setList(list.filter((v) => v.id !== id));
  };

  // Handlers Reward Poin
  const handleOpenRewardModal = (r?: RewardPoin) => {
    if (r) {
      setEditingRewardId(r.id);
      setRewardFormData({
        nama_reward: r.nama_reward,
        deskripsi: r.deskripsi || "",
        poin_dibutuhkan: r.poin_dibutuhkan.toString(),
        tipe_diskon: r.tipe_diskon,
        nilai_diskon: r.nilai_diskon.toString(),
        min_belanja: (r.min_belanja || 0).toString(),
        max_diskon: r.max_diskon ? r.max_diskon.toString() : "",
        masa_berlaku_hari: (r.masa_berlaku_hari || 30).toString(),
      });
    } else {
      setEditingRewardId(null);
      setRewardFormData(emptyRewardForm);
    }
    setRewardNotif(null);
    setIsRewardModalOpen(true);
  };

  const handleSaveReward = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsSubmittingReward(true);
    setRewardNotif(null);
    try {
      const payload: any = {
        nama_reward: rewardFormData.nama_reward,
        deskripsi: rewardFormData.deskripsi,
        poin_dibutuhkan: parseInt(rewardFormData.poin_dibutuhkan) || 1,
        tipe_diskon: rewardFormData.tipe_diskon,
        nilai_diskon: parseInt(rewardFormData.nilai_diskon) || 0,
        min_belanja: parseInt(rewardFormData.min_belanja) || 0,
        max_diskon: rewardFormData.max_diskon
          ? parseInt(rewardFormData.max_diskon)
          : null,
        masa_berlaku_hari: parseInt(rewardFormData.masa_berlaku_hari) || 30,
      };

      if (editingRewardId) {
        payload.id = editingRewardId;
        payload.aktif =
          rewards.find((item) => item.id === editingRewardId)?.aktif ?? 1;
      }

      const res = await fetch("/api/admin/reward-poin", {
        method: editingRewardId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Gagal menyimpan reward");

      setRewardNotif({
        jenis: "sukses",
        teks: editingRewardId
          ? "Reward berhasil diperbarui!"
          : "Pilihan reward baru berhasil ditambahkan!",
      });

      setTimeout(() => {
        setIsRewardModalOpen(false);
        fetchRewardPoin();
      }, 1200);
    } catch (err: any) {
      setRewardNotif({ jenis: "error", teks: err.message });
    } finally {
      setIsSubmittingReward(false);
    }
  };

  const handleToggleRewardAktif = async (r: RewardPoin) => {
    try {
      await fetch("/api/admin/reward-poin", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id: r.id, aktif: r.aktif ? 0 : 1 }),
      });
      setRewards((prev) =>
        prev.map((item) =>
          item.id === r.id ? { ...item, aktif: item.aktif ? 0 : 1 } : item,
        ),
      );
    } catch (e) {
      console.error(e);
    }
  };

  const handleDeleteReward = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus pilihan reward poin ini?"))
      return;
    try {
      const res = await fetch(`/api/admin/reward-poin?id=${id}`, {
        method: "DELETE",
      });
      if (res.ok) {
        setRewards((prev) => prev.filter((r) => r.id !== id));
      } else {
        alert("Gagal menghapus reward.");
      }
    } catch (e) {
      console.error(e);
      alert("Terjadi kesalahan jaringan.");
    }
  };

  const formatRupiah = (n: number) =>
    `Rp ${Number(n || 0).toLocaleString("id-ID")}`;
  const isExpired = (tgl: string | null) =>
    tgl ? new Date(tgl) < new Date() : false;

  const aktifCount = list.filter((v) => v.aktif).length;
  const totalDigunakan = list.reduce((s, v) => s + v.digunakan, 0);

  const inputCls =
    "w-full bg-admin-surface-container-low border border-admin-outline-variant/50 rounded-xl px-4 py-2.5 text-sm text-admin-on-surface focus:border-admin-primary focus:ring-1 focus:ring-admin-primary outline-none transition-all";

  // Modal Promo Content
  const ModalContent = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(4px)",
        overflowY: "auto",
      }}
    >
      <div
        style={{ width: "min(92vw, 560px)", margin: "2rem auto" }}
        className="bg-admin-surface-container-lowest border border-admin-outline-variant/30 rounded-2xl shadow-2xl"
      >
        <div className="px-6 py-4 border-b border-admin-outline-variant/30 flex items-center justify-between">
          <h3 className="text-lg font-bold text-admin-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-admin-primary">
              {editingId ? "edit_square" : "add_circle"}
            </span>
            {editingId ? "Edit Promo" : "Buat Promo Baru"}
          </h3>
          <button
            onClick={() => setIsModalOpen(false)}
            className="text-admin-on-surface-variant hover:text-admin-error transition-colors p-2 rounded-full hover:bg-admin-error/10"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-6 flex flex-col gap-5">
          {notif && (
            <div
              className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${notif.jenis === "sukses" ? "bg-admin-primary/10 text-admin-primary border border-admin-primary/30" : "bg-admin-error-container/50 text-admin-error border border-admin-error/50"}`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {notif.jenis === "sukses" ? "check_circle" : "error"}
              </span>
              {notif.teks}
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-admin-on-surface mb-2">
              Tipe Promo
            </label>
            <div className="grid grid-cols-2 gap-3">
              {(["persen", "nominal"] as const).map((j) => (
                <label
                  key={j}
                  className={`flex items-center gap-3 p-3.5 rounded-xl border cursor-pointer transition-all ${formData.jenis === j ? "border-admin-primary bg-admin-primary/10" : "border-admin-outline-variant/50 hover:border-admin-primary/50"}`}
                >
                  <input
                    type="radio"
                    name="jenis"
                    value={j}
                    checked={formData.jenis === j}
                    onChange={() =>
                      setFormData((prev) => ({ ...prev, jenis: j }))
                    }
                    className="accent-admin-primary"
                  />
                  <div>
                    <p className="text-sm font-semibold text-admin-on-surface capitalize">
                      {j === "persen"
                        ? "Voucher Publik (%)"
                        : "Flash Sale Produk (Rp)"}
                    </p>
                    <p className="text-xs text-admin-on-surface-variant">
                      {j === "persen"
                        ? "Kode voucher diskon persen"
                        : "Potongan harga langsung produk"}
                    </p>
                  </div>
                </label>
              ))}
            </div>
          </div>

          {formData.jenis === "persen" ? (
            <div>
              <label className="block text-sm font-medium text-admin-on-surface mb-1">
                Kode Voucher <span className="text-admin-error">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="CONTOH: HEMAT10"
                value={formData.kode}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    kode: e.target.value.toUpperCase(),
                  }))
                }
                className={inputCls}
              />
            </div>
          ) : (
            <div>
              <label className="block text-sm font-medium text-admin-on-surface mb-1">
                Pilih Produk <span className="text-admin-error">*</span>
              </label>
              <select
                required
                value={formData.produk_id}
                onChange={(e) =>
                  setFormData((prev) => ({
                    ...prev,
                    produk_id: e.target.value,
                  }))
                }
                className={inputCls}
              >
                <option value="">-- Pilih Produk Sembako --</option>
                {products.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.nama_produk} ({formatRupiah(p.harga)})
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-admin-on-surface mb-1">
                {formData.jenis === "persen"
                  ? "Besar Diskon (%)"
                  : "Potongan Harga (Rp)"}{" "}
                <span className="text-admin-error">*</span>
              </label>
              <input
                type="number"
                required
                min="1"
                max={formData.jenis === "persen" ? 100 : undefined}
                placeholder={formData.jenis === "persen" ? "10" : "5000"}
                value={formData.nilai}
                onChange={(e) =>
                  setFormData((prev) => ({ ...prev, nilai: e.target.value }))
                }
                className={inputCls}
              />
            </div>

            {formData.jenis === "persen" ? (
              <div>
                <label className="block text-sm font-medium text-admin-on-surface mb-1">
                  Maks. Potongan (Rp)
                </label>
                <input
                  type="number"
                  placeholder="Opsional, cth: 20000"
                  value={formData.max_diskon}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      max_diskon: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
            ) : (
              <div>
                <label className="block text-sm font-medium text-admin-on-surface mb-1">
                  Kuota Promo (pcs)
                </label>
                <input
                  type="number"
                  placeholder="Kosongkan jika ∞"
                  value={formData.kuota}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, kuota: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>
            )}
          </div>

          {formData.jenis === "persen" && (
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-admin-on-surface mb-1">
                  Min. Belanja (Rp)
                </label>
                <input
                  type="number"
                  placeholder="0 jika tanpa minimum"
                  value={formData.min_belanja}
                  onChange={(e) =>
                    setFormData((prev) => ({
                      ...prev,
                      min_belanja: e.target.value,
                    }))
                  }
                  className={inputCls}
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-admin-on-surface mb-1">
                  Kuota Voucher
                </label>
                <input
                  type="number"
                  placeholder="Kosongkan jika ∞"
                  value={formData.kuota}
                  onChange={(e) =>
                    setFormData((prev) => ({ ...prev, kuota: e.target.value }))
                  }
                  className={inputCls}
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-sm font-medium text-admin-on-surface mb-1">
              Berlaku Sampai
            </label>
            <input
              type="date"
              value={formData.berlaku_sampai}
              onChange={(e) =>
                setFormData((prev) => ({
                  ...prev,
                  berlaku_sampai: e.target.value,
                }))
              }
              className={inputCls}
            />
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-admin-outline-variant/30">
            <button
              type="button"
              onClick={() => setIsModalOpen(false)}
              className="text-admin-on-surface-variant hover:text-admin-on-surface px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="bg-admin-primary text-admin-on-primary px-6 py-2.5 rounded-xl text-sm font-semibold disabled:opacity-50 transition-all flex items-center gap-2 hover:opacity-90"
            >
              {isSubmitting && <Loader2 size={16} className="animate-spin" />}
              {editingId ? "Simpan Perubahan" : "Buat Promo"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  // Modal Reward Poin Content
  const RewardModalContent = (
    <div
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 9999,
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        padding: "1rem",
        backgroundColor: "rgba(0,0,0,0.65)",
        backdropFilter: "blur(4px)",
        overflowY: "auto",
      }}
    >
      <div
        style={{ width: "min(92vw, 560px)", margin: "2rem auto" }}
        className="bg-admin-surface-container-lowest border border-admin-outline-variant/30 rounded-2xl shadow-2xl overflow-hidden"
      >
        <div className="px-6 py-4 border-b border-admin-outline-variant/30 flex items-center justify-between bg-amber-500/10">
          <h3 className="text-lg font-bold text-admin-on-surface flex items-center gap-2">
            <span className="material-symbols-outlined text-amber-500">
              {editingRewardId ? "edit_square" : "toll"}
            </span>
            {editingRewardId
              ? "Edit Pilihan Reward Poin"
              : "Tambah Pilihan Reward Poin"}
          </h3>
          <button
            onClick={() => setIsRewardModalOpen(false)}
            className="text-admin-on-surface-variant hover:text-admin-error transition-colors p-2 rounded-full hover:bg-admin-error/10"
          >
            <span className="material-symbols-outlined">close</span>
          </button>
        </div>

        <form onSubmit={handleSaveReward} className="p-6 flex flex-col gap-4">
          {rewardNotif && (
            <div
              className={`p-3 rounded-xl text-sm font-medium flex items-center gap-2 ${
                rewardNotif.jenis === "sukses"
                  ? "bg-admin-primary/10 text-admin-primary border border-admin-primary/30"
                  : "bg-admin-error-container/50 text-admin-error border border-admin-error/50"
              }`}
            >
              <span className="material-symbols-outlined text-[18px]">
                {rewardNotif.jenis === "sukses" ? "check_circle" : "error"}
              </span>
              {rewardNotif.teks}
            </div>
          )}

          <div>
            <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
              Nama Reward <span className="text-admin-error">*</span>
            </label>
            <input
              type="text"
              required
              placeholder="Contoh: Voucher Diskon Rp 10.000"
              value={rewardFormData.nama_reward}
              onChange={(e) =>
                setRewardFormData({
                  ...rewardFormData,
                  nama_reward: e.target.value,
                })
              }
              className={inputCls}
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
              Deskripsi Singkat
            </label>
            <input
              type="text"
              placeholder="Contoh: Potongan langsung Rp 10.000 untuk belanja sembako"
              value={rewardFormData.deskripsi}
              onChange={(e) =>
                setRewardFormData({
                  ...rewardFormData,
                  deskripsi: e.target.value,
                })
              }
              className={inputCls}
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                Poin Dibutuhkan <span className="text-admin-error">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder="50"
                value={rewardFormData.poin_dibutuhkan}
                onChange={(e) =>
                  setRewardFormData({
                    ...rewardFormData,
                    poin_dibutuhkan: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                Tipe Potongan
              </label>
              <select
                value={rewardFormData.tipe_diskon}
                onChange={(e) =>
                  setRewardFormData({
                    ...rewardFormData,
                    tipe_diskon: e.target.value as "nominal" | "persen",
                  })
                }
                className={inputCls}
              >
                <option value="nominal">Nominal Rupiah (Rp)</option>
                <option value="persen">Persentase (%)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                Nilai Potongan{" "}
                {rewardFormData.tipe_diskon === "persen" ? "(%)" : "(Rp)"}{" "}
                <span className="text-admin-error">*</span>
              </label>
              <input
                type="number"
                min="1"
                required
                placeholder={
                  rewardFormData.tipe_diskon === "persen" ? "10" : "10000"
                }
                value={rewardFormData.nilai_diskon}
                onChange={(e) =>
                  setRewardFormData({
                    ...rewardFormData,
                    nilai_diskon: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                Min. Belanja (Rp)
              </label>
              <input
                type="number"
                min="0"
                placeholder="50000"
                value={rewardFormData.min_belanja}
                onChange={(e) =>
                  setRewardFormData({
                    ...rewardFormData,
                    min_belanja: e.target.value,
                  })
                }
                className={inputCls}
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            {rewardFormData.tipe_diskon === "persen" ? (
              <div>
                <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                  Maks. Diskon (Rp)
                </label>
                <input
                  type="number"
                  placeholder="25000"
                  value={rewardFormData.max_diskon}
                  onChange={(e) =>
                    setRewardFormData({
                      ...rewardFormData,
                      max_diskon: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            ) : (
              <div>
                <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                  Masa Berlaku (Hari)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  value={rewardFormData.masa_berlaku_hari}
                  onChange={(e) =>
                    setRewardFormData({
                      ...rewardFormData,
                      masa_berlaku_hari: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            )}

            {rewardFormData.tipe_diskon === "persen" && (
              <div>
                <label className="block text-xs font-bold text-admin-on-surface uppercase tracking-wider mb-1.5">
                  Masa Berlaku (Hari)
                </label>
                <input
                  type="number"
                  min="1"
                  placeholder="30"
                  value={rewardFormData.masa_berlaku_hari}
                  onChange={(e) =>
                    setRewardFormData({
                      ...rewardFormData,
                      masa_berlaku_hari: e.target.value,
                    })
                  }
                  className={inputCls}
                />
              </div>
            )}
          </div>

          <div className="flex items-center justify-end gap-3 pt-4 border-t border-admin-outline-variant/30">
            <button
              type="button"
              onClick={() => setIsRewardModalOpen(false)}
              className="text-admin-on-surface-variant hover:text-admin-on-surface px-4 py-2.5 rounded-xl text-sm font-medium transition-colors"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={isSubmittingReward}
              className="bg-amber-500 hover:bg-amber-600 text-white px-6 py-2.5 rounded-xl text-sm font-bold disabled:opacity-50 transition-all flex items-center gap-2 shadow-sm"
            >
              {isSubmittingReward && (
                <Loader2 size={16} className="animate-spin" />
              )}
              {editingRewardId ? "Simpan Perubahan" : "Simpan Reward"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  return (
    <div className="w-full text-admin-on-surface font-body-md">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-6">
        <div>
          <h2 className="text-3xl font-bold text-admin-on-surface tracking-tight">
            Diskon, Promo &amp; Loyalitas
          </h2>
          <p className="text-admin-on-surface-variant mt-1 text-sm">
            Kelola promo publik toko untuk semua pelanggan &amp; katalog voucher reward yang ditukar dengan poin.
          </p>
        </div>
        {activeTab === "promo" ? (
          <button
            onClick={() => openModal()}
            className="bg-admin-primary-container text-admin-on-primary-container hover:bg-admin-primary transition-colors font-semibold px-6 py-3 rounded-xl flex items-center justify-center gap-2 text-sm shadow-sm hover:shadow-lg hover:shadow-admin-primary/20"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Buat Promo Baru
          </button>
        ) : (
          <button
            onClick={() => handleOpenRewardModal()}
            className="bg-amber-500 hover:bg-amber-600 text-white font-semibold px-6 py-3 rounded-xl flex items-center justify-center gap-2 text-sm shadow-sm hover:shadow-lg hover:shadow-amber-500/20 transition-all"
          >
            <span className="material-symbols-outlined text-[20px]">add</span>
            Tambah Pilihan Reward
          </button>
        )}
      </div>

      {/* Distinction Card (Perbedaan Promo vs Voucher Dosen) */}
      <div className="bg-gradient-to-r from-admin-primary/10 via-admin-surface-container-low to-amber-500/10 border border-admin-outline-variant/30 rounded-2xl p-5 mb-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-4 shadow-sm">
        <div className="flex items-start gap-4">
          <div className="p-3 bg-admin-primary/20 text-admin-primary rounded-xl flex-shrink-0">
            <span className="material-symbols-outlined text-2xl">verified</span>
          </div>
          <div>
            <h4 className="font-bold text-base text-admin-on-surface flex items-center gap-2">
              Prinsip Sistem Diskon &amp; Poin AlfaShop
              <span className="bg-admin-primary/20 text-admin-primary text-[11px] px-2 py-0.5 rounded-full font-semibold">
                Sesuai Arahan Dosen
              </span>
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3 mt-2 text-xs text-admin-on-surface-variant">
              <div className="bg-white/40 dark:bg-black/20 p-2.5 rounded-lg border border-admin-outline-variant/20">
                <span className="font-bold text-admin-primary block mb-0.5">
                  📢 1. Promo Toko (Admin):
                </span>
                Ditentukan langsung oleh admin toko. Bersifat terbuka dan dapat dinikmati oleh <strong>seluruh pelanggan</strong> tanpa perlu menukarkan poin.
              </div>
              <div className="bg-white/40 dark:bg-black/20 p-2.5 rounded-lg border border-admin-outline-variant/20">
                <span className="font-bold text-amber-500 block mb-0.5">
                  ⭐ 2. Voucher Loyalitas (Pribadi):
                </span>
                <strong>Tidak semua pelanggan dapat voucher.</strong> Pelanggan setia yang belanja di website minimal Rp 25.000 akan mendapat 10 Poin (1 Poin = Rp 20 saat belanja min. Rp 50.000, atau bisa ditukar menjadi voucher eksklusif).
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex items-center gap-3 border-b border-admin-outline-variant/30 mb-6">
        <button
          onClick={() => setActiveTab("promo")}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === "promo"
              ? "border-admin-primary text-admin-primary"
              : "border-transparent text-admin-on-surface-variant hover:text-admin-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">campaign</span>
          Promo Toko (Semua Pelanggan)
          <span className="bg-admin-surface-container px-2 py-0.5 rounded-full text-xs font-bold text-admin-on-surface-variant">
            {list.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab("reward_poin")}
          className={`flex items-center gap-2 px-5 py-3 border-b-2 font-semibold text-sm transition-all ${
            activeTab === "reward_poin"
              ? "border-amber-400 text-amber-400"
              : "border-transparent text-admin-on-surface-variant hover:text-admin-on-surface"
          }`}
        >
          <span className="material-symbols-outlined text-[18px]">toll</span>
          Reward Poin &amp; Voucher Loyalitas
          <span className="bg-amber-400/20 text-amber-400 px-2 py-0.5 rounded-full text-xs font-bold">
            {rewards.length} Reward
          </span>
        </button>
      </div>

      {activeTab === "promo" ? (
        <>
          {/* Stats Cards Promo */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 mb-8">
            {[
              {
                label: "Total Promo Toko",
                value: list.length,
                icon: "confirmation_number",
                color: "text-admin-primary",
                bg: "bg-admin-primary/10",
              },
              {
                label: "Promo Aktif",
                value: aktifCount,
                icon: "check_circle",
                color: "text-[#4ade80]",
                bg: "bg-[#4ade80]/10",
              },
              {
                label: "Total Digunakan",
                value: `${totalDigunakan}×`,
                icon: "local_activity",
                color: "text-admin-tertiary",
                bg: "bg-admin-tertiary/10",
              },
            ].map((s) => (
              <div
                key={s.label}
                className="bg-admin-surface-container-low rounded-2xl p-5 border border-admin-outline-variant/30 flex items-center gap-4"
              >
                <div
                  className={`w-12 h-12 rounded-xl flex items-center justify-center ${s.bg} ${s.color}`}
                >
                  <span className="material-symbols-outlined text-[24px]">
                    {s.icon}
                  </span>
                </div>
                <div>
                  <p className="text-xs text-admin-on-surface-variant font-medium">
                    {s.label}
                  </p>
                  <p className="text-2xl font-bold text-admin-on-surface mt-0.5">
                    {s.value}
                  </p>
                </div>
              </div>
            ))}
          </div>

          {/* Table Promo */}
          <div className="bg-admin-surface-container-low/30 rounded-2xl border border-admin-surface-container-high overflow-hidden shadow-lg">
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[750px]">
                <thead>
                  <tr className="bg-admin-surface-container-high/50 text-admin-on-surface-variant text-xs uppercase tracking-wider font-semibold border-b border-admin-surface-container-high">
                    <th className="p-4">Promo / Voucher</th>
                    <th className="p-4">Potongan</th>
                    <th className="p-4">Min. Belanja</th>
                    <th className="p-4 text-center">Kuota</th>
                    <th className="p-4 text-center">Digunakan</th>
                    <th className="p-4">Masa Berlaku</th>
                    <th className="p-4 text-center">Status</th>
                    <th className="p-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="text-sm divide-y divide-admin-surface-container-high">
                  {isLoading ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-10 text-center text-admin-on-surface-variant animate-pulse"
                      >
                        Memuat data promo...
                      </td>
                    </tr>
                  ) : list.length === 0 ? (
                    <tr>
                      <td
                        colSpan={8}
                        className="p-10 text-center text-admin-on-surface-variant"
                      >
                        <span className="material-symbols-outlined text-4xl mb-2 text-admin-outline-variant block">
                          confirmation_number
                        </span>
                        Belum ada promo aktif. Klik tombol di atas untuk membuat.
                      </td>
                    </tr>
                  ) : (
                    list.map((v) => {
                      const expired = isExpired(v.berlaku_sampai);
                      const prod = products.find((p) => p.id === v.produk_id);

                      return (
                        <tr
                          key={v.id}
                          className="hover:bg-admin-surface-container transition-colors group"
                        >
                          <td className="p-4">
                            {v.jenis === "persen" ? (
                              <div className="flex flex-col items-start gap-1">
                                <span className="text-xs bg-admin-primary/10 text-admin-primary px-2 py-0.5 rounded border border-admin-primary/20 flex items-center gap-1 font-medium">
                                  <span className="material-symbols-outlined text-[14px]">
                                    loyalty
                                  </span>{" "}
                                  Voucher Publik
                                </span>
                                <span className="font-mono font-bold tracking-widest">
                                  {v.kode}
                                </span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-start gap-1">
                                <span className="text-xs bg-orange-500/10 text-orange-400 px-2 py-0.5 rounded border border-orange-500/20 flex items-center gap-1 font-medium">
                                  <span className="material-symbols-outlined text-[14px]">
                                    sell
                                  </span>{" "}
                                  Flash Sale Produk
                                </span>
                                <span className="font-semibold text-admin-on-surface">
                                  {v.nama_produk ||
                                    (prod
                                      ? prod.nama_produk
                                      : "Produk Dihapus")}
                                </span>
                              </div>
                            )}
                          </td>
                          <td className="p-4 font-semibold text-admin-on-surface">
                            {v.jenis === "persen" ? (
                              <span>
                                {v.nilai}%
                                {v.max_diskon ? (
                                  <span className="text-xs text-admin-on-surface-variant font-normal ml-1">
                                    <br />
                                    (maks {formatRupiah(v.max_diskon)})
                                  </span>
                                ) : null}
                              </span>
                            ) : (
                              <span className="text-orange-400">
                                - {formatRupiah(v.nilai)}
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-admin-on-surface-variant">
                            {v.jenis === "persen" && v.min_belanja > 0 ? (
                              formatRupiah(v.min_belanja)
                            ) : (
                              <span className="italic text-xs">-</span>
                            )}
                          </td>
                          <td className="p-4 text-center text-admin-on-surface-variant">
                            {v.kuota != null ? (
                              v.kuota
                            ) : (
                              <span className="text-lg">∞</span>
                            )}
                          </td>
                          <td className="p-4 text-center font-medium text-admin-on-surface">
                            {v.digunakan}
                          </td>
                          <td className="p-4">
                            {v.berlaku_sampai ? (
                              <span
                                className={
                                  expired
                                    ? "text-admin-error text-xs font-medium"
                                    : "text-admin-on-surface-variant text-sm"
                                }
                              >
                                {expired && "⚠ "}
                                {new Date(v.berlaku_sampai).toLocaleDateString(
                                  "id-ID",
                                  {
                                    day: "numeric",
                                    month: "short",
                                    year: "numeric",
                                  },
                                )}
                              </span>
                            ) : (
                              <span className="italic text-xs text-admin-on-surface-variant">
                                Tidak terbatas
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-center">
                            <label className="relative inline-flex items-center cursor-pointer">
                              <input
                                type="checkbox"
                                className="sr-only peer"
                                checked={!!v.aktif}
                                onChange={() => handleToggleAktif(v)}
                              />
                              <div className="w-9 h-5 bg-admin-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-admin-on-surface-variant after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:bg-admin-surface-container-lowest peer-checked:bg-admin-primary-container"></div>
                            </label>
                          </td>
                          <td className="p-4">
                            <div className="flex items-center justify-center gap-2 opacity-100 lg:opacity-0 lg:group-hover:opacity-100 transition-opacity">
                              <button
                                onClick={() => openModal(v)}
                                className="text-admin-on-surface-variant hover:text-admin-primary transition-colors p-1.5 rounded-lg hover:bg-admin-surface-container"
                                title="Edit"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  edit
                                </span>
                              </button>
                              <button
                                onClick={() => handleDelete(v.id)}
                                className="text-admin-on-surface-variant hover:text-admin-error transition-colors p-1.5 rounded-lg hover:bg-admin-error/10"
                                title="Hapus"
                              >
                                <span className="material-symbols-outlined text-[18px]">
                                  delete
                                </span>
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </>
      ) : (
        /* TAB 2: REWARD POIN & VOUCHER LOYALITAS */
        <div className="space-y-8">
          <div>
            <div className="flex items-center justify-between mb-4">
              <div>
                <h3 className="text-lg font-bold text-admin-on-surface">
                  Daftar Pilihan Penukaran Poin (Katalog Reward)
                </h3>
                <p className="text-xs text-admin-on-surface-variant mt-0.5">
                  Voucher di bawah ini otomatis tersedia di halaman Poin pelanggan untuk ditukar dengan poin hasil belanja mereka.
                </p>
              </div>
              <button
                onClick={() => handleOpenRewardModal()}
                className="bg-amber-500 hover:bg-amber-600 text-white font-bold px-4 py-2 rounded-xl text-xs flex items-center gap-1.5 shadow-sm transition-all"
              >
                <span className="material-symbols-outlined text-[18px]">add</span>
                Tambah Pilihan Reward
              </button>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {rewards.map((r) => (
                <div
                  key={r.id}
                  className="bg-admin-surface-container-low border border-admin-outline-variant/30 rounded-2xl p-5 relative overflow-hidden flex flex-col justify-between"
                >
                  <div className="flex items-start justify-between gap-3 mb-3">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-amber-400/20 text-amber-400 flex items-center justify-center">
                        <span className="material-symbols-outlined">toll</span>
                      </div>
                      <div>
                        <h4 className="font-bold text-admin-on-surface text-sm">
                          {r.nama_reward}
                        </h4>
                        <p className="text-xs text-admin-on-surface-variant mt-0.5">
                          {r.deskripsi}
                        </p>
                      </div>
                    </div>
                  </div>

                  <div className="bg-admin-surface-container-high/40 rounded-xl p-3 my-3 text-xs space-y-1.5">
                    <div className="flex justify-between">
                      <span className="text-admin-on-surface-variant">Poin Dibutuhkan:</span>
                      <span className="font-bold text-amber-400">{r.poin_dibutuhkan} Poin</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-admin-on-surface-variant">Nilai Potongan:</span>
                      <span className="font-semibold text-admin-on-surface">
                        {r.tipe_diskon === "persen" ? `${r.nilai_diskon}%` : formatRupiah(r.nilai_diskon)}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-admin-on-surface-variant">Min. Belanja:</span>
                      <span className="font-semibold text-admin-on-surface">
                        {r.min_belanja > 0 ? formatRupiah(r.min_belanja) : "Tanpa minimum"}
                      </span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-admin-on-surface-variant">Masa Berlaku Voucher:</span>
                      <span className="font-semibold text-admin-on-surface">
                        {r.masa_berlaku_hari} Hari
                      </span>
                    </div>
                    <div className="flex justify-between border-t border-admin-outline-variant/20 pt-1.5 mt-1.5">
                      <span className="text-admin-on-surface-variant">Telah Ditukarkan:</span>
                      <span className="font-bold text-admin-primary">
                        {r.total_ditukarkan || 0}× ({r.total_digunakan || 0} dipakai)
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-admin-outline-variant/20 mt-1">
                    <div className="flex items-center gap-2">
                      <span className="text-xs text-admin-on-surface-variant">
                        Status:
                      </span>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          className="sr-only peer"
                          checked={!!r.aktif}
                          onChange={() => handleToggleRewardAktif(r)}
                        />
                        <div className="w-9 h-5 bg-admin-surface-container-high peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-admin-on-surface-variant after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:after:bg-admin-surface-container-lowest peer-checked:bg-amber-500"></div>
                      </label>
                    </div>

                    <div className="flex items-center gap-1">
                      <button
                        onClick={() => handleOpenRewardModal(r)}
                        className="text-admin-on-surface-variant hover:text-amber-500 p-1.5 rounded-lg hover:bg-admin-surface-container transition-colors"
                        title="Edit Reward"
                      >
                        <span className="material-symbols-outlined text-[18px]">edit</span>
                      </button>
                      <button
                        onClick={() => handleDeleteReward(r.id)}
                        className="text-admin-on-surface-variant hover:text-admin-error p-1.5 rounded-lg hover:bg-admin-error/10 transition-colors"
                        title="Hapus Reward"
                      >
                        <span className="material-symbols-outlined text-[18px]">delete</span>
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Log Penukaran Voucher Pelanggan */}
          <div>
            <div className="mb-4">
              <h3 className="text-lg font-bold text-admin-on-surface">
                Riwayat Penukaran Voucher oleh Pelanggan
              </h3>
              <p className="text-xs text-admin-on-surface-variant mt-0.5">
                Pelanggan yang berhasil menukarkan poin mereka menjadi voucher eksklusif.
              </p>
            </div>

            <div className="bg-admin-surface-container-low/30 rounded-2xl border border-admin-surface-container-high overflow-hidden shadow-lg">
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse min-w-[700px]">
                  <thead>
                    <tr className="bg-admin-surface-container-high/50 text-admin-on-surface-variant text-xs uppercase tracking-wider font-semibold border-b border-admin-surface-container-high">
                      <th className="p-4">Pelanggan</th>
                      <th className="p-4">Kode Voucher</th>
                      <th className="p-4">Reward Yang Ditukar</th>
                      <th className="p-4">Nilai Diskon</th>
                      <th className="p-4">Status Pemakaian</th>
                      <th className="p-4">Tgl Tukar</th>
                    </tr>
                  </thead>
                  <tbody className="text-sm divide-y divide-admin-surface-container-high">
                    {redemptions.length === 0 ? (
                      <tr>
                        <td
                          colSpan={6}
                          className="p-8 text-center text-admin-on-surface-variant"
                        >
                          Belum ada voucher yang ditukarkan oleh pelanggan.
                        </td>
                      </tr>
                    ) : (
                      redemptions.map((log) => (
                        <tr
                          key={log.id}
                          className="hover:bg-admin-surface-container transition-colors"
                        >
                          <td className="p-4">
                            <p className="font-semibold text-admin-on-surface">
                              {log.nama_pelanggan}
                            </p>
                            <p className="text-xs text-admin-on-surface-variant">
                              {log.no_wa}
                            </p>
                          </td>
                          <td className="p-4">
                            <span className="font-mono bg-admin-surface-container px-2.5 py-1 rounded-md text-xs font-bold text-amber-400 border border-amber-400/30">
                              {log.kode_voucher}
                            </span>
                          </td>
                          <td className="p-4 text-admin-on-surface font-medium">
                            {log.nama_reward || "Reward Poin"}
                          </td>
                          <td className="p-4 font-semibold text-admin-primary">
                            {log.tipe_diskon === "persen"
                              ? `${log.nilai_diskon}%`
                              : formatRupiah(log.nilai_diskon)}
                          </td>
                          <td className="p-4">
                            {log.sudah_dipakai ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-slate-500/20 text-slate-300">
                                Sudah Dipakai
                              </span>
                            ) : new Date(log.berlaku_sampai) < new Date() ? (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-rose-500/20 text-rose-300">
                                Kedaluwarsa
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-500/20 text-emerald-400 border border-emerald-500/30">
                                Aktif (Siap Pakai)
                              </span>
                            )}
                          </td>
                          <td className="p-4 text-xs text-admin-on-surface-variant">
                            {new Date(log.created_at).toLocaleDateString(
                              "id-ID",
                              {
                                day: "numeric",
                                month: "short",
                                year: "numeric",
                              },
                            )}
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        </div>
      )}

      {mounted && isModalOpen && createPortal(ModalContent, document.body)}
      {mounted &&
        isRewardModalOpen &&
        createPortal(RewardModalContent, document.body)}
    </div>
  );
}
