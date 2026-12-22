"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Loader2,
  LogOut,
  PackagePlus,
  List,
  Edit2,
  Trash2,
} from "lucide-react";
import ImageUpload from "@/components/ImageUpload";

const DAFTAR_KATEGORI = [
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

export default function MobileProdukPage() {
  const router = useRouter();
  const [activeTab, setActiveTab] = useState<"tambah" | "daftar">("tambah");

  // State Form
  const initialFormData = {
    nama_produk: "",
    kategori: "Lainnya",
    deskripsi: "",
    gambar_url: "",
  };

  const initialUnitEcer = { active: false, harga: "", stok: "" };
  const initialUnitRenteng = {
    active: false,
    harga: "",
    stok: "",
    harga_grosir: "",
    min_grosir: "",
  };
  const initialUnitKardus = {
    active: false,
    harga: "",
    stok: "",
    harga_grosir: "",
    min_grosir: "",
  };

  const [formData, setFormData] = useState(initialFormData);
  const [unitEcer, setUnitEcer] = useState(initialUnitEcer);
  const [unitRenteng, setUnitRenteng] = useState(initialUnitRenteng);
  const [unitKardus, setUnitKardus] = useState(initialUnitKardus);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);

  // State Data
  const [produkList, setProdukList] = useState<any[]>([]);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    fetchProduk();
  }, []);

  const fetchProduk = async () => {
    setIsLoading(true);
    try {
      const res = await fetch("/api/produk?all=true");
      const data = await res.json();
      setProdukList(data || []);
    } catch (error) {
      console.error(error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleLogout = async () => {
    try {
      await fetch("/api/auth/logout", { method: "POST" });
    } catch {}
    localStorage.removeItem("user");
    router.push("/login");
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.nama_produk) {
      alert("Nama Produk wajib diisi!");
      return;
    }
    if (!unitEcer.active && !unitRenteng.active && !unitKardus.active) {
      alert("Pilih minimal satu Satuan (Ecer/Renteng/Kardus)!");
      return;
    }

    setIsSubmitting(true);
    try {
      const variasiPayload: any[] = [];
      if (unitEcer.active)
        variasiPayload.push({
          nama_variasi: "Ecer",
          harga: parseInt(unitEcer.harga) || 0,
          stok: parseInt(unitEcer.stok) || 0,
          harga_grosir: null,
          min_grosir: null,
        });
      if (unitRenteng.active)
        variasiPayload.push({
          nama_variasi: "Renteng",
          harga: parseInt(unitRenteng.harga) || 0,
          stok: parseInt(unitRenteng.stok) || 0,
          harga_grosir: parseInt(unitRenteng.harga_grosir) || null,
          min_grosir: parseInt(unitRenteng.min_grosir) || null,
        });
      if (unitKardus.active)
        variasiPayload.push({
          nama_variasi: "Kardus",
          harga: parseInt(unitKardus.harga) || 0,
          stok: parseInt(unitKardus.stok) || 0,
          harga_grosir: parseInt(unitKardus.harga_grosir) || null,
          min_grosir: parseInt(unitKardus.min_grosir) || null,
        });

      let baseSatuan = "Ecer";
      let baseHarga = 0;
      let baseStok = 0;

      if (unitEcer.active) {
        baseSatuan = "Ecer";
        baseHarga = parseInt(unitEcer.harga) || 0;
        baseStok = parseInt(unitEcer.stok) || 0;
      } else if (unitRenteng.active) {
        baseSatuan = "Renteng";
        baseHarga = parseInt(unitRenteng.harga) || 0;
        baseStok = parseInt(unitRenteng.stok) || 0;
      } else if (unitKardus.active) {
        baseSatuan = "Kardus";
        baseHarga = parseInt(unitKardus.harga) || 0;
        baseStok = parseInt(unitKardus.stok) || 0;
      }

      const payload: any = {
        nama_produk: formData.nama_produk,
        kategori: formData.kategori,
        harga: baseHarga,
        satuan: baseSatuan,
        stok: baseStok,
        gambar_url: formData.gambar_url || null,
        deskripsi: formData.deskripsi || null,
        variasi: variasiPayload,
      };

      if (editingId) {
        payload.id = editingId;
        const res = await fetch("/api/produk", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Gagal update produk");
        const data = await res.json();
        setProdukList(produkList.map((p) => (p.id === editingId ? data : p)));
        alert("Produk berhasil diupdate!");
      } else {
        payload.tersedia = true;
        const res = await fetch("/api/produk", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error("Gagal simpan produk");
        const data = await res.json();
        setProdukList([data, ...produkList]);
        alert("Produk baru berhasil ditambahkan!");
      }

      // Reset
      setFormData(initialFormData);
      setUnitEcer(initialUnitEcer);
      setUnitRenteng(initialUnitRenteng);
      setUnitKardus(initialUnitKardus);
      setEditingId(null);
      // Pindah ke tab daftar jika tambah baru
      if (!editingId) setActiveTab("daftar");
    } catch (err: any) {
      alert(`Error: ${err.message}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleEditClick = (produk: any) => {
    setEditingId(produk.id);
    setFormData({
      nama_produk: produk.nama_produk,
      kategori: produk.kategori || "Lainnya",
      gambar_url: produk.gambar_url || "",
      deskripsi: produk.deskripsi || "",
    });

    // Reset units first
    let ecer = { ...initialUnitEcer };
    let renteng = { ...initialUnitRenteng };
    let kardus = { ...initialUnitKardus };

    // Fill based on variasi
    if (produk.variasi && produk.variasi.length > 0) {
      produk.variasi.forEach((v: any) => {
        const lowerName = v.nama_variasi.toLowerCase();
        if (lowerName.includes("ecer")) {
          ecer = {
            active: true,
            harga: v.harga.toString(),
            stok: v.stok?.toString() || "0",
          };
        } else if (lowerName.includes("renteng")) {
          renteng = {
            active: true,
            harga: v.harga.toString(),
            stok: v.stok?.toString() || "0",
            harga_grosir: v.harga_grosir?.toString() || "",
            min_grosir: v.min_grosir?.toString() || "",
          };
        } else if (
          lowerName.includes("kardus") ||
          lowerName.includes("karton")
        ) {
          kardus = {
            active: true,
            harga: v.harga.toString(),
            stok: v.stok?.toString() || "0",
            harga_grosir: v.harga_grosir?.toString() || "",
            min_grosir: v.min_grosir?.toString() || "",
          };
        }
      });
    } else {
      const baseHargaStr = String(produk.harga_asli ?? produk.harga ?? "0");
      const lowerSatuan = (produk.satuan || "").toLowerCase();
      if (lowerSatuan.includes("renteng")) {
        renteng = {
          active: true,
          harga: baseHargaStr,
          stok: produk.stok?.toString() || "0",
          harga_grosir: "",
          min_grosir: "",
        };
      } else if (
        lowerSatuan.includes("kardus") ||
        lowerSatuan.includes("karton")
      ) {
        kardus = {
          active: true,
          harga: baseHargaStr,
          stok: produk.stok?.toString() || "0",
          harga_grosir: "",
          min_grosir: "",
        };
      } else {
        ecer = {
          active: true,
          harga: baseHargaStr,
          stok: produk.stok?.toString() || "0",
        };
      }
    }

    setUnitEcer(ecer);
    setUnitRenteng(renteng);
    setUnitKardus(kardus);

    setActiveTab("tambah");
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const handleDelete = async (id: number) => {
    if (!confirm("Yakin ingin menghapus produk ini?")) return;
    try {
      const res = await fetch(`/api/produk?id=${id}`, { method: "DELETE" });
      if (res.ok) {
        setProdukList(produkList.filter((p) => p.id !== id));
      }
    } catch (error) {
      alert("Gagal menghapus produk");
    }
  };

  const handleToggleStatus = async (id: number, currentStatus: boolean) => {
    try {
      const res = await fetch("/api/produk", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ id, toggleOnly: true, tersedia: !currentStatus }),
      });
      if (res.ok) {
        setProdukList((prev) =>
          prev.map((p) =>
            p.id === id ? { ...p, tersedia: !currentStatus } : p,
          ),
        );
      }
    } catch (error) {
      console.error(error);
    }
  };

  const handleCancelEdit = () => {
    setFormData(initialFormData);
    setUnitEcer(initialUnitEcer);
    setUnitRenteng(initialUnitRenteng);
    setUnitKardus(initialUnitKardus);
    setEditingId(null);
  };

  return (
    <div className="flex flex-col h-screen bg-admin-surface-container-lowest font-sans text-admin-on-surface overflow-hidden">
      {/* Top Header */}
      <header className="flex items-center justify-between px-4 py-4 bg-admin-primary text-admin-on-primary shadow-md z-10 shrink-0">
        <h1 className="text-lg font-bold">Admin Mobile</h1>
        <button
          onClick={handleLogout}
          className="p-2 rounded-full hover:bg-admin-primary-container/20 transition-colors"
        >
          <LogOut size={20} />
        </button>
      </header>

      {/* Main Scrollable Content */}
      <main className="flex-1 overflow-y-auto pb-24">
        {activeTab === "tambah" && (
          <div className="p-4 animate-in fade-in slide-in-from-left-4 duration-300">
            <h2 className="text-xl font-bold mb-4">
              {editingId ? "Edit Produk" : "Tambah Produk Baru"}
            </h2>

            <form onSubmit={handleSubmit} className="flex flex-col gap-5">
              {/* Camera Component */}
              <div className="bg-admin-surface-container rounded-2xl p-4 shadow-sm border border-admin-outline-variant/30">
                <ImageUpload
                  defaultImage={formData.gambar_url}
                  onUploadSuccess={(url) =>
                    setFormData({ ...formData, gambar_url: url })
                  }
                />
              </div>

              {/* Form Fields */}
              <div className="bg-admin-surface-container-low rounded-2xl p-4 shadow-sm border border-admin-outline-variant/30 flex flex-col gap-4">
                <div>
                  <label className="block text-sm font-medium mb-1">
                    Nama Produk <span className="text-admin-error">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.nama_produk}
                    onChange={(e) =>
                      setFormData({ ...formData, nama_produk: e.target.value })
                    }
                    placeholder="Contoh: Indomie Goreng"
                    className="w-full bg-admin-surface-container-lowest border border-admin-outline-variant/50 rounded-xl px-4 py-3 text-[15px] focus:border-admin-primary outline-none"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Kategori
                  </label>
                  <select
                    value={formData.kategori}
                    onChange={(e) =>
                      setFormData({ ...formData, kategori: e.target.value })
                    }
                    className="w-full bg-admin-surface-container-lowest border border-admin-outline-variant/50 rounded-xl px-3 py-3 text-[15px] focus:border-admin-primary outline-none"
                  >
                    {DAFTAR_KATEGORI.map((k) => (
                      <option key={k} value={k}>
                        {k}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-sm font-medium mb-1">
                    Deskripsi (Opsional)
                  </label>
                  <textarea
                    rows={2}
                    value={formData.deskripsi}
                    onChange={(e) =>
                      setFormData({ ...formData, deskripsi: e.target.value })
                    }
                    placeholder="Opsional..."
                    className="w-full bg-admin-surface-container-lowest border border-admin-outline-variant/50 rounded-xl px-4 py-3 text-[15px] focus:border-admin-primary outline-none resize-none"
                  ></textarea>
                </div>

                {/* Satuan & Harga Mobile */}
                <div className="border-t border-admin-outline-variant/30 pt-3 mt-1">
                  <label className="block text-sm font-medium mb-3">
                    Pilihan Satuan & Harga{" "}
                    <span className="text-admin-error">*</span>
                  </label>

                  <div className="flex flex-col gap-3">
                    {/* Ecer */}
                    <div className="bg-admin-surface-container rounded-xl p-3 border border-admin-outline-variant/30">
                      <label className="flex items-center gap-2 cursor-pointer mb-2">
                        <input
                          type="checkbox"
                          checked={unitEcer.active}
                          onChange={(e) =>
                            setUnitEcer({
                              ...unitEcer,
                              active: e.target.checked,
                            })
                          }
                          className="w-5 h-5 rounded text-admin-primary"
                        />
                        <span className="font-bold text-sm">Ecer (Pcs)</span>
                      </label>
                      {unitEcer.active && (
                        <div className="grid grid-cols-2 gap-2 pl-7 animate-in fade-in duration-200">
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Harga Jual *
                            </label>
                            <input
                              type="number"
                              required
                              value={unitEcer.harga}
                              onChange={(e) =>
                                setUnitEcer({
                                  ...unitEcer,
                                  harga: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Stok
                            </label>
                            <input
                              type="number"
                              value={unitEcer.stok}
                              onChange={(e) =>
                                setUnitEcer({
                                  ...unitEcer,
                                  stok: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Renteng */}
                    <div className="bg-admin-surface-container rounded-xl p-3 border border-admin-outline-variant/30">
                      <label className="flex items-center gap-2 cursor-pointer mb-2">
                        <input
                          type="checkbox"
                          checked={unitRenteng.active}
                          onChange={(e) =>
                            setUnitRenteng({
                              ...unitRenteng,
                              active: e.target.checked,
                            })
                          }
                          className="w-5 h-5 rounded text-admin-primary"
                        />
                        <span className="font-bold text-sm">Renteng</span>
                      </label>
                      {unitRenteng.active && (
                        <div className="grid grid-cols-2 gap-2 pl-7 animate-in fade-in duration-200">
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Harga Jual *
                            </label>
                            <input
                              type="number"
                              required
                              value={unitRenteng.harga}
                              onChange={(e) =>
                                setUnitRenteng({
                                  ...unitRenteng,
                                  harga: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Stok
                            </label>
                            <input
                              type="number"
                              value={unitRenteng.stok}
                              onChange={(e) =>
                                setUnitRenteng({
                                  ...unitRenteng,
                                  stok: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-admin-tertiary mb-1">
                              Harga Grosir
                            </label>
                            <input
                              type="number"
                              value={unitRenteng.harga_grosir}
                              onChange={(e) =>
                                setUnitRenteng({
                                  ...unitRenteng,
                                  harga_grosir: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium text-admin-tertiary mb-1">
                              Min. Grosir
                            </label>
                            <input
                              type="number"
                              value={unitRenteng.min_grosir}
                              onChange={(e) =>
                                setUnitRenteng({
                                  ...unitRenteng,
                                  min_grosir: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Kardus */}
                    <div className="bg-admin-surface-container rounded-xl p-3 border border-admin-outline-variant/30">
                      <label className="flex items-center gap-2 cursor-pointer mb-2">
                        <input
                          type="checkbox"
                          checked={unitKardus.active}
                          onChange={(e) =>
                            setUnitKardus({
                              ...unitKardus,
                              active: e.target.checked,
                            })
                          }
                          className="w-5 h-5 rounded text-admin-primary"
                        />
                        <span className="font-bold text-sm">
                          Kardus (Karton)
                        </span>
                      </label>
                      {unitKardus.active && (
                        <div className="grid grid-cols-2 gap-2 pl-7 animate-in fade-in duration-200">
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Harga Jual *
                            </label>
                            <input
                              type="number"
                              required
                              value={unitKardus.harga}
                              onChange={(e) =>
                                setUnitKardus({
                                  ...unitKardus,
                                  harga: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Stok
                            </label>
                            <input
                              type="number"
                              value={unitKardus.stok}
                              onChange={(e) =>
                                setUnitKardus({
                                  ...unitKardus,
                                  stok: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Harga Promo/Diskon
                            </label>
                            <input
                              type="number"
                              value={unitKardus.harga_grosir}
                              onChange={(e) =>
                                setUnitKardus({
                                  ...unitKardus,
                                  harga_grosir: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                          <div>
                            <label className="block text-[11px] font-medium mb-1">
                              Min. Pembelian Promo
                            </label>
                            <input
                              type="number"
                              value={unitKardus.min_grosir}
                              onChange={(e) =>
                                setUnitKardus({
                                  ...unitKardus,
                                  min_grosir: e.target.value,
                                })
                              }
                              className="w-full bg-admin-surface-container-lowest text-admin-on-surface border border-admin-outline-variant/50 rounded-lg px-2 py-2 text-xs focus:border-admin-primary outline-none"
                              placeholder="0"
                            />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex gap-3 mt-2">
                {editingId && (
                  <button
                    type="button"
                    onClick={handleCancelEdit}
                    className="flex-1 py-3.5 rounded-xl font-semibold bg-admin-surface-container text-admin-on-surface"
                  >
                    Batal Edit
                  </button>
                )}
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="flex-[2] py-3.5 rounded-xl font-bold bg-admin-primary text-admin-on-primary shadow-lg shadow-admin-primary/30 flex justify-center items-center gap-2"
                >
                  {isSubmitting && (
                    <Loader2 size={18} className="animate-spin" />
                  )}
                  {editingId ? "Simpan Perubahan" : "Simpan Produk"}
                </button>
              </div>
            </form>
          </div>
        )}

        {activeTab === "daftar" && (
          <div className="p-4 animate-in fade-in slide-in-from-right-4 duration-300">
            <h2 className="text-xl font-bold mb-4">
              Daftar Produk ({produkList.length})
            </h2>

            <div className="flex flex-col gap-3">
              {isLoading ? (
                <div className="text-center py-10 flex flex-col items-center gap-2 text-admin-on-surface-variant">
                  <Loader2 className="animate-spin" size={24} />
                  <span>Memuat...</span>
                </div>
              ) : produkList.length === 0 ? (
                <div className="text-center py-10 text-admin-on-surface-variant">
                  Belum ada produk.
                </div>
              ) : (
                produkList.map((p) => (
                  <div
                    key={p.id}
                    className="bg-admin-surface-container-low p-3 rounded-2xl shadow-sm border border-admin-outline-variant/30 flex gap-3 items-center"
                  >
                    <div className="w-16 h-16 rounded-xl bg-admin-surface-container flex-shrink-0 overflow-hidden border border-admin-outline-variant/20">
                      {p.gambar_url ? (
                        <img
                          src={p.gambar_url}
                          alt={p.nama_produk}
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-admin-on-surface-variant">
                          <PackagePlus size={24} />
                        </div>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h3 className="font-bold text-[15px] line-clamp-1">
                        {p.nama_produk}
                      </h3>
                      <p className="text-admin-primary font-semibold text-sm">
                        Rp {p.harga.toLocaleString("id-ID")}
                      </p>
                      <p className="text-admin-on-surface-variant text-xs mt-0.5">
                        Stok: {p.stok} {p.satuan}
                      </p>
                      <button
                        type="button"
                        onClick={() => handleToggleStatus(p.id, Boolean(p.tersedia))}
                        className={`mt-1.5 inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-bold transition-colors ${
                          p.tersedia
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                        }`}
                      >
                        {p.tersedia ? "Aktif (Klik Nonaktifkan)" : "Nonaktif (Klik Aktifkan)"}
                      </button>
                    </div>
                    <div className="flex flex-col gap-2">
                      <button
                        onClick={() => handleEditClick(p)}
                        className="p-2 rounded-lg bg-admin-secondary-container text-admin-on-secondary-container"
                      >
                        <Edit2 size={16} />
                      </button>
                      <button
                        onClick={() => handleDelete(p.id)}
                        className="p-2 rounded-lg bg-admin-error/10 text-admin-error"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </div>
        )}
      </main>

      {/* Bottom Navigation */}
      <nav className="fixed bottom-0 inset-x-0 bg-admin-surface-container-low border-t border-admin-outline-variant/30 px-6 py-2 pb-safe flex justify-around items-center z-20">
        <button
          onClick={() => setActiveTab("tambah")}
          className={`flex flex-col items-center gap-1 p-2 w-20 transition-colors ${activeTab === "tambah" ? "text-admin-primary" : "text-admin-on-surface-variant"}`}
        >
          <div
            className={`p-1.5 rounded-xl ${activeTab === "tambah" ? "bg-admin-primary-container text-admin-on-primary-container" : ""}`}
          >
            <PackagePlus
              size={24}
              strokeWidth={activeTab === "tambah" ? 2.5 : 2}
            />
          </div>
          <span className="text-[11px] font-medium">Input</span>
        </button>

        <button
          onClick={() => setActiveTab("daftar")}
          className={`flex flex-col items-center gap-1 p-2 w-20 transition-colors ${activeTab === "daftar" ? "text-admin-primary" : "text-admin-on-surface-variant"}`}
        >
          <div
            className={`p-1.5 rounded-xl ${activeTab === "daftar" ? "bg-admin-primary-container text-admin-on-primary-container" : ""}`}
          >
            <List size={24} strokeWidth={activeTab === "daftar" ? 2.5 : 2} />
          </div>
          <span className="text-[11px] font-medium">Daftar</span>
        </button>
      </nav>
    </div>
  );
}
