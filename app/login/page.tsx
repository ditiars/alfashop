"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [resetData, setResetData] = useState({
    email: "",
    whatsapp: "",
    newPassword: "",
  });

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    whatsapp: "",
    password: "",
  });

  // PROTEKSI TAMBAHAN: Kalau user sudah login, langsung tendang ke Beranda
  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (userLoggedIn) {
      const userData = JSON.parse(userLoggedIn);
      if (userData.role === "admin") {
        if (window.innerWidth < 768) {
          router.push("/admin/mobile-produk");
        } else {
          router.push("/admin");
        }
      } else {
        router.push("/beranda"); // Lempar pelanggan ke Beranda
      }
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();

      if (res.ok) {
        if (isLogin) {
          // KUNCI PENTING: Simpan data user ke localStorage (Browser)
          localStorage.setItem("user", JSON.stringify(data.user));

          // Beritahu seluruh aplikasi kalau ada yang baru login
          window.dispatchEvent(new Event("storage"));

          if (data.user.role === "admin") {
            if (window.innerWidth < 768) {
              router.push("/admin/mobile-produk");
            } else {
              router.push("/admin");
            }
          } else {
            router.push("/beranda"); // Masuk ke Katalog
          }
        } else {
          alert("Berhasil mendaftar! Silakan masuk dengan email kamu bosku.");
          setIsLogin(true); // Geser tab ke mode Login
          setFormData({ ...formData, password: "" }); // Kosongkan password
        }
      } else {
        alert(data.error || "Terjadi kesalahan!");
      }
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server database.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resetData),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Sukses: " + data.message);
        setShowResetModal(false);
        setResetData({ email: "", whatsapp: "", newPassword: "" });
      } else {
        alert("Gagal: " + data.error);
      }
    } catch (err) {
      alert("Gagal terhubung ke server database.");
    } finally {
      setLoading(false);
    }
  };

  const handleGoogleSuccess = async (credentialResponse: any) => {
    setLoading(true);
    try {
      const res = await fetch("/api/auth/google", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ token: credentialResponse.credential }),
      });
      const data = await res.json();

      if (res.ok) {
        localStorage.setItem("user", JSON.stringify(data.user));
        window.dispatchEvent(new Event("storage"));
        if (data.user.role === "admin") {
          if (window.innerWidth < 768) {
            router.push("/admin/mobile-produk");
          } else {
            router.push("/admin");
          }
        } else {
          router.push("/beranda");
        }
      } else {
        alert(data.error || "Terjadi kesalahan saat login dengan Google!");
      }
    } catch (err) {
      console.error(err);
      alert("Gagal terhubung ke server saat verifikasi Google.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <GoogleOAuthProvider
      clientId={
        process.env.NEXT_PUBLIC_GOOGLE_CLIENT_ID ||
        "GANTI_DENGAN_CLIENT_ID_GOOGLE_ANDA"
      }
    >
      <div className="bg-slate-50 min-h-screen w-full flex flex-col items-center justify-center p-6 font-sans text-slate-800 relative overflow-x-hidden select-none cursor-default">
        {/* Minimal Back Button */}
        <div className="absolute top-6 left-6 z-20">
          <button
            onClick={() => router.push("/")}
            className="w-10 h-10 flex items-center justify-center rounded-full bg-white border border-slate-200 text-slate-600 hover:bg-slate-50 shadow-sm transition-all focus:outline-none focus:ring-4 focus:ring-emerald-500/10 active:scale-95"
          >
            <span className="material-symbols-outlined">arrow_back</span>
          </button>
        </div>

        {/* Floating Card */}
        <main className="w-full max-w-md bg-white/90 backdrop-blur-xl rounded-[2rem] border border-white/50 shadow-xl shadow-slate-200/50 p-6 md:p-8 flex flex-col gap-6 relative z-10 animate-in fade-in zoom-in-95 duration-300">
          {/* Toggle Pill */}
          <div className="flex h-12 w-full p-1 bg-slate-100 rounded-full border border-slate-200/50 shadow-inner">
            <label className="flex-1 cursor-pointer relative">
              <input
                checked={isLogin}
                onChange={() => setIsLogin(true)}
                className="peer sr-only"
                name="auth_mode"
                type="radio"
                value="login"
              />
              <div className="h-full w-full flex items-center justify-center rounded-full font-sans font-semibold text-slate-500 transition-all peer-checked:bg-white peer-checked:text-emerald-600 peer-checked:shadow-sm hover:text-slate-700">
                Masuk
              </div>
            </label>
            <label className="flex-1 cursor-pointer relative">
              <input
                checked={!isLogin}
                onChange={() => setIsLogin(false)}
                className="peer sr-only"
                name="auth_mode"
                type="radio"
                value="register"
              />
              <div className="h-full w-full flex items-center justify-center rounded-full font-sans font-semibold text-slate-500 transition-all peer-checked:bg-white peer-checked:text-emerald-600 peer-checked:shadow-sm hover:text-slate-700">
                Daftar
              </div>
            </label>
          </div>

          {/* Headline */}
          <div className="text-center mt-2">
            <img
              src="/logo.png"
              alt="AlfaShop Logo"
              className="w-40 h-40 mx-auto mb-4 object-contain"
            />
            <h1 className="font-sans text-[26px] font-bold text-slate-800">
              {isLogin ? "Selamat Datang!" : "Buat Akun Baru"}
            </h1>
            <p className="font-sans font-medium text-slate-500 mt-1.5 text-[14px]">
              {isLogin
                ? "Silakan masuk untuk melanjutkan belanja."
                : "Bergabung dengan AlfaShop sekarang."}
            </p>
          </div>

          {/* Form Fields */}
          <form className="flex flex-col gap-4 mt-2" onSubmit={handleSubmit}>
            {!isLogin && (
              <>
                {/* Nama Lengkap */}
                <div className="relative flex flex-col group">
                  <label className="sr-only" htmlFor="nama">
                    Nama Lengkap
                  </label>
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                      person
                    </span>
                  </div>
                  <input
                    className="w-full h-14 bg-slate-50/50 border border-slate-200 rounded-2xl pl-12 pr-4 font-sans font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                    id="nama"
                    placeholder="Nama Lengkap"
                    type="text"
                    required={!isLogin}
                    onChange={(e) =>
                      setFormData({ ...formData, name: e.target.value })
                    }
                  />
                </div>

                {/* Nomor WhatsApp */}
                <div className="relative flex flex-col group">
                  <label className="sr-only" htmlFor="whatsapp">
                    Nomor WhatsApp
                  </label>
                  <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                    <span className="material-symbols-outlined text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                      call
                    </span>
                  </div>
                  <input
                    className="w-full h-14 bg-slate-50/50 border border-slate-200 rounded-2xl pl-12 pr-4 font-sans font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                    id="whatsapp"
                    placeholder="Nomor WhatsApp"
                    type="tel"
                    required={!isLogin}
                    onChange={(e) =>
                      setFormData({ ...formData, whatsapp: e.target.value })
                    }
                  />
                </div>
              </>
            )}

            {/* Email */}
            <div className="relative flex flex-col group">
              <label className="sr-only" htmlFor="email">
                Email
              </label>
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                  mail
                </span>
              </div>
              <input
                className="w-full h-14 bg-slate-50/50 border border-slate-200 rounded-2xl pl-12 pr-4 font-sans font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                id="email"
                placeholder="Email"
                type="email"
                required
                onChange={(e) =>
                  setFormData({ ...formData, email: e.target.value })
                }
              />
            </div>

            {/* Password */}
            <div className="relative flex flex-col group">
              <label className="sr-only" htmlFor="password">
                Password
              </label>
              <div className="absolute inset-y-0 left-0 pl-4 flex items-center pointer-events-none">
                <span className="material-symbols-outlined text-slate-400 group-focus-within:text-emerald-500 transition-colors">
                  lock
                </span>
              </div>
              <input
                className="w-full h-14 bg-slate-50/50 border border-slate-200 rounded-2xl pl-12 pr-12 font-sans font-medium text-slate-800 placeholder:text-slate-400 focus:outline-none focus:bg-white focus:border-emerald-500 focus:ring-4 focus:ring-emerald-500/10 transition-all"
                id="password"
                placeholder="Password"
                type={showPassword ? "text" : "password"}
                value={formData.password}
                required
                onChange={(e) =>
                  setFormData({ ...formData, password: e.target.value })
                }
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-4 top-1/2 -translate-y-1/2 text-slate-400 hover:text-emerald-500 transition-colors focus:outline-none"
              >
                <span className="material-symbols-outlined">
                  {showPassword ? "visibility_off" : "visibility"}
                </span>
              </button>
            </div>

            {/* Forgot Password Link */}
            {isLogin && (
              <div className="flex justify-end mt-1">
                <button
                  type="button"
                  onClick={() => setShowResetModal(true)}
                  className="text-[13px] font-sans font-semibold text-emerald-600 hover:text-emerald-700 transition-colors"
                >
                  Lupa Password?
                </button>
              </div>
            )}

            {/* Submit Button */}
            <button
              type="submit"
              disabled={loading}
              className="mt-4 w-full h-14 bg-emerald-500 text-white font-sans font-bold text-[16px] rounded-full shadow-md shadow-emerald-500/30 hover:bg-emerald-600 active:scale-95 transition-all flex items-center justify-center gap-2 group focus:outline-none focus:ring-4 focus:ring-emerald-500/20 disabled:opacity-70 disabled:hover:bg-emerald-500"
            >
              <span>
                {loading
                  ? "Memproses..."
                  : isLogin
                    ? "Masuk Sekarang"
                    : "Daftar Sekarang"}
              </span>
              {!loading && (
                <span className="material-symbols-outlined group-hover:translate-x-1 transition-transform text-[20px]">
                  arrow_forward
                </span>
              )}
            </button>

            {/* Divider */}
            <div className="flex items-center gap-4 my-2">
              <div className="flex-1 h-px bg-slate-200"></div>
              <span className="text-[12px] font-sans font-semibold text-slate-400">
                ATAU
              </span>
              <div className="flex-1 h-px bg-slate-200"></div>
            </div>

            {/* Google Login Button */}
            <div className="flex justify-center">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => {
                  alert("Gagal login dengan Google");
                }}
                shape="pill"
                theme="outline"
                size="large"
                text={isLogin ? "signin_with" : "signup_with"}
              />
            </div>
          </form>
        </main>

        {/* Decorative background elements */}
        <div className="fixed top-[-10%] right-[-10%] w-64 h-64 bg-emerald-400/20 rounded-full blur-[100px] pointer-events-none z-0"></div>
        <div className="fixed bottom-[-10%] left-[-10%] w-80 h-80 bg-teal-400/20 rounded-full blur-[120px] pointer-events-none z-0"></div>

        {/* Modal Lupa Password */}
        {showResetModal && (
          <>
            <div
              className="fixed inset-0 bg-slate-900/50 backdrop-blur-sm z-[100] transition-colors"
              onClick={() => setShowResetModal(false)}
            ></div>
            <div className="fixed inset-0 z-[110] flex items-center justify-center p-4">
              <div className="bg-white rounded-3xl w-full max-w-sm p-6 shadow-2xl animate-in zoom-in-95 duration-200">
                <h2 className="text-xl font-bold font-sans text-slate-800 mb-2">
                  Reset Password
                </h2>
                <p className="text-[13px] text-slate-500 font-medium mb-6">
                  Masukkan Email dan Nomor WhatsApp yang terdaftar untuk
                  mengatur ulang password Anda.
                </p>

                <form
                  onSubmit={handleResetPassword}
                  className="flex flex-col gap-4"
                >
                  <input
                    type="email"
                    placeholder="Email Terdaftar"
                    className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl px-4 text-[14px] font-sans text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    required
                    value={resetData.email}
                    onChange={(e) =>
                      setResetData({ ...resetData, email: e.target.value })
                    }
                  />
                  <input
                    type="text"
                    placeholder="Nomor WhatsApp Terdaftar"
                    className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl px-4 text-[14px] font-sans text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    required
                    value={resetData.whatsapp}
                    onChange={(e) =>
                      setResetData({ ...resetData, whatsapp: e.target.value })
                    }
                  />
                  <input
                    type="password"
                    placeholder="Password Baru"
                    className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl px-4 text-[14px] font-sans text-slate-800 focus:outline-none focus:border-emerald-500 focus:bg-white"
                    required
                    value={resetData.newPassword}
                    onChange={(e) =>
                      setResetData({
                        ...resetData,
                        newPassword: e.target.value,
                      })
                    }
                  />

                  <div className="flex gap-3 mt-4">
                    <button
                      type="button"
                      onClick={() => setShowResetModal(false)}
                      className="flex-1 py-3 bg-slate-100 text-slate-600 font-bold rounded-xl hover:bg-slate-200 transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={loading}
                      className="flex-1 py-3 bg-emerald-500 text-white font-bold rounded-xl hover:bg-emerald-600 transition-colors disabled:opacity-70"
                    >
                      {loading ? "Menunggu..." : "Simpan"}
                    </button>
                  </div>
                </form>
              </div>
            </div>
          </>
        )}
      </div>
    </GoogleOAuthProvider>
  );
}
