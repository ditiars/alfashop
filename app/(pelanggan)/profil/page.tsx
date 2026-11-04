"use client";
import { useState, useEffect } from "react";
import {
  User,
  Phone,
  MapPin,
  Edit2,
  Save,
  X,
  Loader2,
  CheckCircle2,
  AlertCircle,
  LogOut,
} from "lucide-react";
import { useRouter } from "next/navigation";

export default function ProfilPelangganPage() {
  const router = useRouter();
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isEditing, setIsEditing] = useState(false);
  const [pesanSukses, setPesanSukses] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");

  const [formData, setFormData] = useState({
    id: 1, // Pastikan ini nanti dinamis dari Session Login
    nama: "",
    whatsapp: "",
    alamat: "",
  });

  const [backupData, setBackupData] = useState(formData);

  useEffect(() => {
    // Ambil session login dari localStorage
    let userId = 1;
    const userLoggedIn = localStorage.getItem("user");
    if (userLoggedIn) {
      try {
        const user = JSON.parse(userLoggedIn);
        if (user.id) userId = user.id;
      } catch (e) {}
    }

    setFormData((prev) => ({ ...prev, id: userId }));

    const fetchProfil = async () => {
      try {
        const res = await fetch(`/api/profil?id=${userId}`);
        if (res.ok) {
          const data = await res.json();
          const finalData = { ...data, id: userId };
          setFormData(finalData);
          setBackupData(finalData);
        }
      } catch (error) {
        console.error("Gagal menarik data profil:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchProfil();
  }, []);

  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>,
  ) => {
    setErrorMsg(""); // Hilangkan error saat user mulai ngetik
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleCancel = () => {
    setFormData(backupData);
    setIsEditing(false);
    setErrorMsg("");
  };

  const handleSave = async () => {
    // Validasi Sederhana
    if (!formData.nama.trim() || !formData.whatsapp.trim()) {
      setErrorMsg("Nama dan WhatsApp tidak boleh kosong!");
      return;
    }

    setIsSaving(true);
    try {
      const res = await fetch("/api/profil", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      if (!res.ok) throw new Error("Gagal update data");

      setBackupData(formData);
      setIsEditing(false);
      setPesanSukses(true);
      setTimeout(() => setPesanSukses(false), 3000);
    } catch (error) {
      setErrorMsg("Terjadi kesalahan jaringan saat menyimpan profil.");
    } finally {
      setIsSaving(false);
    }
  };

  if (isLoading) {
    return (
      <div className="bg-slate-50 min-h-screen flex items-center justify-center font-sans">
        <Loader2
          className="animate-spin text-emerald-500"
          size={48}
          strokeWidth={3}
        />
      </div>
    );
  }

  return (
    <div className="flex flex-col pb-32 -mt-16 -mx-4 md:-mx-8 bg-slate-50 text-slate-800 min-h-screen font-sans pt-20">
      <header className="w-full sticky top-0 z-40 bg-slate-50/80 backdrop-blur-md border-b border-slate-200 shadow-sm hidden">
        {/* We keep this hidden because layout.tsx already provides the header */}
      </header>

      <main className="max-w-md mx-auto px-4 w-full pt-4 space-y-6">
        {pesanSukses && (
          <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-4 flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <CheckCircle2 className="text-emerald-500 shrink-0" size={24} />
            <p className="text-[15px] font-semibold text-emerald-800">
              Profil berhasil diperbarui!
            </p>
          </div>
        )}
        {errorMsg && (
          <div className="bg-rose-50 border border-rose-200 rounded-2xl p-4 flex items-center gap-3 shadow-sm animate-in fade-in slide-in-from-top-2">
            <AlertCircle className="text-rose-500 shrink-0" size={24} />
            <p className="text-[15px] font-semibold text-rose-800">
              {errorMsg}
            </p>
          </div>
        )}

        {!isEditing ? (
          <>
            {/* User Info Card */}
            <section className="bg-white/80 backdrop-blur-xl border border-white/50 rounded-[2rem] shadow-xl shadow-slate-200/50 p-8 flex flex-col items-center text-center relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/5 rounded-full blur-2xl -mr-10 -mt-10"></div>
              <div className="w-24 h-24 rounded-full border-4 border-white bg-emerald-50 shadow-md flex items-center justify-center mb-5 relative z-10">
                <span
                  className="material-symbols-outlined text-[48px] text-emerald-500"
                  style={{ fontVariationSettings: "'FILL' 1" }}
                >
                  person
                </span>
              </div>
              <h2 className="font-sans font-bold text-[24px] text-slate-800 mb-2 relative z-10">
                {formData.nama || "Pengguna"}
              </h2>
              <div className="space-y-2 font-sans font-medium text-[15px] text-slate-500 relative z-10">
                <p className="flex items-center justify-center gap-2">
                  <span className="material-symbols-outlined text-[18px] text-emerald-500">
                    call
                  </span>
                  {formData.whatsapp || "Belum diatur"}
                </p>
                {formData.alamat && (
                  <p className="flex items-center justify-center gap-2">
                    <span className="material-symbols-outlined text-[18px] text-emerald-500">
                      map
                    </span>
                    <span className="line-clamp-1">{formData.alamat}</span>
                  </p>
                )}
              </div>
            </section>

            {/* Settings List Card */}
            <section className="bg-white border border-slate-100 rounded-[1.5rem] shadow-sm overflow-hidden">
              <ul className="divide-y divide-slate-100">
                <li>
                  <button
                    onClick={() => setIsEditing(true)}
                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="material-symbols-outlined text-emerald-600 p-2.5 bg-emerald-50 rounded-xl border border-emerald-100/50 group-hover:bg-emerald-100 group-hover:scale-105 transition-all"
                        style={{ fontVariationSettings: "'FILL' 0" }}
                      >
                        edit
                      </span>
                      <span className="font-sans font-semibold text-[15px] text-slate-700">
                        Edit Profil & Alamat
                      </span>
                    </div>
                    <span className="material-symbols-outlined text-slate-400 group-hover:translate-x-1 transition-transform">
                      chevron_right
                    </span>
                  </button>
                </li>
                <li>
                  <button
                    onClick={() =>
                      window.open("https://wa.me/6287728450708", "_blank")
                    }
                    className="w-full flex items-center justify-between p-4 hover:bg-slate-50 transition-colors group"
                  >
                    <div className="flex items-center gap-4">
                      <span
                        className="material-symbols-outlined text-emerald-600 p-2.5 bg-emerald-50 rounded-xl border border-emerald-100/50 group-hover:bg-emerald-100 group-hover:scale-105 transition-all"
                        style={{ fontVariationSettings: "'FILL' 0" }}
                      >
                        support_agent
                      </span>
                      <span className="font-sans font-semibold text-[15px] text-slate-700">
                        Hubungi CS/Bantuan
                      </span>
                    </div>
                    <span className="material-symbols-outlined text-slate-400 group-hover:translate-x-1 transition-transform">
                      chevron_right
                    </span>
                  </button>
                </li>
              </ul>
            </section>

            {/* Logout Button */}
            <div className="pt-2">
              <button
                onClick={() => {
                  localStorage.removeItem("user");
                  router.push("/login");
                }}
                className="w-full bg-white border border-rose-200 hover:bg-rose-50 text-rose-600 font-sans font-bold text-[15px] rounded-2xl py-4 px-6 flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all"
              >
                <span className="material-symbols-outlined">logout</span>
                Keluar
              </button>
            </div>
          </>
        ) : (
          /* FORM EDIT PROFIL */
          <section className="bg-white/90 backdrop-blur-xl border border-white/50 rounded-[2rem] shadow-xl shadow-slate-200/50 p-6 sm:p-8 space-y-6 animate-in fade-in slide-in-from-bottom-4">
            <h2 className="font-sans font-bold text-[22px] text-slate-800 flex items-center gap-2 mb-2">
              <div className="p-2 bg-emerald-50 text-emerald-600 rounded-lg">
                <Edit2 size={22} />
              </div>{" "}
              Edit Profil
            </h2>

            <div className="group space-y-1.5">
              <label className="text-[13px] font-sans font-semibold text-slate-600 block">
                Nama Lengkap
              </label>
              <input
                type="text"
                name="nama"
                value={formData.nama || ""}
                onChange={handleChange}
                placeholder="Masukkan nama..."
                className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-800 text-[15px] font-sans font-medium focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
              />
            </div>

            <div className="group space-y-1.5">
              <label className="text-[13px] font-sans font-semibold text-slate-600 block">
                No. WhatsApp
              </label>
              <input
                type="tel"
                name="whatsapp"
                value={formData.whatsapp || ""}
                onChange={handleChange}
                placeholder="08..."
                className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-800 text-[15px] font-sans font-medium focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
              />
            </div>

            <div className="group space-y-1.5">
              <label className="text-[13px] font-sans font-semibold text-slate-600 block">
                Alamat Pengiriman
              </label>
              <textarea
                name="alamat"
                value={formData.alamat || ""}
                onChange={handleChange}
                rows={3}
                placeholder="Tulis alamat lengkap..."
                className="w-full bg-slate-50/50 border border-slate-200 rounded-2xl px-4 py-3.5 text-slate-800 text-[15px] font-sans font-medium focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all resize-none"
              ></textarea>
            </div>

            <div className="flex gap-3 pt-4">
              <button
                onClick={handleCancel}
                disabled={isSaving}
                className="flex-1 py-3.5 px-4 rounded-full border border-slate-200 bg-white hover:bg-slate-50 text-slate-600 font-sans font-bold flex justify-center items-center gap-2 active:scale-95 transition-all shadow-sm"
              >
                Batal
              </button>
              <button
                onClick={handleSave}
                disabled={isSaving}
                className="flex-[2] py-3.5 px-4 rounded-full border border-transparent bg-emerald-500 hover:bg-emerald-600 text-white font-sans font-bold flex justify-center items-center gap-2 shadow-md shadow-emerald-500/30 active:scale-95 transition-all disabled:opacity-50 disabled:hover:bg-emerald-500"
              >
                {isSaving ? (
                  <Loader2 size={18} className="animate-spin" />
                ) : (
                  <Save size={18} strokeWidth={2.5} />
                )}
                {isSaving ? "Menyimpan..." : "Simpan Profil"}
              </button>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
