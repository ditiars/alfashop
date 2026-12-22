"use client";
import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { GoogleOAuthProvider, GoogleLogin } from "@react-oauth/google";
import Link from "next/link";

export default function LoginPage() {
  const router = useRouter();
  const [isLogin, setIsLogin] = useState(true);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [showResetModal, setShowResetModal] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [successMsg, setSuccessMsg] = useState("");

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

  // Proteksi: Jika user sudah login, arahkan langsung
  useEffect(() => {
    const userLoggedIn = localStorage.getItem("user");
    if (userLoggedIn) {
      try {
        const userData = JSON.parse(userLoggedIn);
        if (userData.role === "admin") {
          if (window.innerWidth < 768) {
            router.push("/admin/mobile-produk");
          } else {
            router.push("/admin");
          }
        } else {
          router.push("/beranda");
        }
      } catch (e) {
        console.error(e);
      }
    }
  }, [router]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    setSuccessMsg("");

    const endpoint = isLogin ? "/api/auth/login" : "/api/auth/register";

    const payload = isLogin
      ? {
          email: formData.email || formData.whatsapp,
          whatsapp: formData.whatsapp || formData.email,
          password: formData.password,
        }
      : formData;

    try {
      const res = await fetch(endpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();

      if (res.ok) {
        if (isLogin) {
          localStorage.setItem("user", JSON.stringify(data.user));
          if (data.user.whatsapp) {
            localStorage.setItem("savedWA", data.user.whatsapp);
          }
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
          setSuccessMsg("Pendaftaran berhasil! Silakan masuk dengan akun Anda.");
          setIsLogin(true);
          setFormData({ name: "", email: "", whatsapp: "", password: "" });
        }
      } else {
        setErrorMsg(data.error || data.message || "Terjadi kesalahan saat autentikasi");
      }
    } catch {
      setErrorMsg("Koneksi gagal. Periksa koneksi internet Anda.");
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg("");
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(resetData),
      });
      const data = await res.json();
      if (res.ok) {
        alert("Kata sandi berhasil diperbarui! Silakan masuk kembali.");
        setShowResetModal(false);
        setResetData({ email: "", whatsapp: "", newPassword: "" });
      } else {
        alert(data.message || "Gagal mereset kata sandi");
      }
    } catch {
      alert("Terjadi kesalahan jaringan.");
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
        if (data.user.whatsapp) {
          localStorage.setItem("savedWA", data.user.whatsapp);
        }
        if (data.user.role === "admin") {
          router.push("/admin");
        } else {
          router.push("/beranda");
        }
      } else {
        setErrorMsg(data.message || "Gagal masuk lewat Google");
      }
    } catch {
      setErrorMsg("Terjadi kesalahan sistem login Google.");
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
      <div className="bg-surface text-on-surface font-sans flex flex-col min-h-screen">
        {/* Header */}
        <header className="fixed top-0 w-full z-50 pt-safe bg-surface/80 backdrop-blur-xl border-b border-surface-container-high/60">
          <div className="max-w-md mx-auto h-14 px-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <button
                aria-label="Kembali"
                className="w-9 h-9 flex items-center justify-center rounded-full text-on-surface hover:bg-surface-container-high transition-colors"
                onClick={() => router.push("/")}
              >
                <span className="material-symbols-outlined text-[22px]">
                  arrow_back
                </span>
              </button>
              <h1 className="text-headline-sm font-bold text-on-surface">
                {isLogin ? "Masuk ke Akun" : "Daftar Akun Baru"}
              </h1>
            </div>
            <img
              src="/logo.png"
              alt="AlfaShop"
              className="w-8 h-8 object-contain"
            />
          </div>
        </header>

        {/* Content */}
        <main className="flex-1 flex flex-col relative w-full pt-16 pb-safe bg-surface max-w-md mx-auto px-4">
          <div className="flex flex-col w-full pb-8">
            {/* Brand Header Card */}
            <div className="flex flex-col items-center text-center mt-3 mb-6">
              <img
                src="/logo.png"
                alt="AlfaShop"
                className="w-16 h-16 object-contain mb-2 drop-shadow-sm"
              />
              <div className="flex items-center gap-1.5 mb-1">
                <span className="text-2xl font-extrabold tracking-tight text-on-surface">
                  Alfa<span className="text-primary-container">Shop</span>
                </span>
              </div>
              <h2 className="text-headline-sm text-on-surface font-bold mb-1 flex items-center justify-center gap-1.5">
                Selamat Datang di AlfaShop
                <span className="inline-block">👋</span>
              </h2>
              <p className="text-body-sm text-on-surface-variant max-w-[320px]">
                {isLogin
                  ? "Masuk untuk menikmati harga grosir hemat, kumpulkan AlfaPoin, dan belanja kilat."
                  : "Daftar akun sekarang dan dapatkan poin serta kemudahan belanja kebutuhan sembako."}
              </p>
            </div>

            {/* Segmented Tab Switcher */}
            <div className="w-full bg-surface-container-high p-1 rounded-xl flex items-center mb-6 shadow-sm">
              <button
                type="button"
                onClick={() => {
                  setIsLogin(true);
                  setErrorMsg("");
                }}
                className={`flex-1 py-2 rounded-lg text-label-md text-center transition-all flex items-center justify-center gap-1.5 font-semibold ${
                  isLogin
                    ? "bg-surface-container-lowest text-primary-container shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={isLogin ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  login
                </span>
                <span>Masuk</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setIsLogin(false);
                  setErrorMsg("");
                }}
                className={`flex-1 py-2 rounded-lg text-label-md text-center transition-all flex items-center justify-center gap-1.5 font-semibold ${
                  !isLogin
                    ? "bg-surface-container-lowest text-primary-container shadow-sm"
                    : "text-on-surface-variant hover:text-on-surface"
                }`}
              >
                <span
                  className="material-symbols-outlined text-[18px]"
                  style={!isLogin ? { fontVariationSettings: "'FILL' 1" } : {}}
                >
                  person_add
                </span>
                <span>Daftar Baru</span>
              </button>
            </div>

            {/* Feedback messages */}
            {errorMsg && (
              <div className="mb-4 p-3 rounded-xl bg-error-container text-on-error-container text-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">
                  error
                </span>
                <span>{errorMsg}</span>
              </div>
            )}
            {successMsg && (
              <div className="mb-4 p-3 rounded-xl bg-secondary-container text-on-secondary-container text-body-sm flex items-center gap-2">
                <span className="material-symbols-outlined text-[20px]">
                  check_circle
                </span>
                <span>{successMsg}</span>
              </div>
            )}

            {/* Main Form */}
            <form onSubmit={handleSubmit} className="flex flex-col gap-4 w-full">
              {!isLogin && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-label-md text-on-surface font-semibold">
                    Nama Lengkap
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-[20px] text-on-surface-variant">
                      person
                    </span>
                    <input
                      type="text"
                      required
                      placeholder="Masukkan nama lengkap Anda"
                      value={formData.name}
                      onChange={(e) =>
                        setFormData({ ...formData, name: e.target.value })
                      }
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-lowest border border-surface-container-high focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/50"
                    />
                  </div>
                </div>
              )}

              {/* Email / WhatsApp / No HP */}
              <div className="flex flex-col gap-1.5">
                <label className="text-label-md text-on-surface font-semibold flex items-center justify-between">
                  <span>{isLogin ? "Email atau No. WhatsApp" : "No. Handphone / WhatsApp"}</span>
                  <span className="text-[11px] text-secondary font-medium">
                    {isLogin ?"" : "Digunakan untuk pengiriman"}
                  </span>
                </label>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-[20px] text-on-surface-variant">
                    {isLogin ? "account_circle" : "call"}
                  </span>
                  <input
                    type={isLogin ? "text" : "tel"}
                    required
                    placeholder={
                      isLogin
                        ? "Masukkan email atau no. WA"
                        : "Contoh: 081234567890"
                    }
                    value={isLogin ? (formData.email || formData.whatsapp) : formData.whatsapp}
                    onChange={(e) => {
                      if (isLogin) {
                        setFormData({
                          ...formData,
                          email: e.target.value,
                          whatsapp: e.target.value,
                        });
                      } else {
                        setFormData({ ...formData, whatsapp: e.target.value });
                      }
                    }}
                    className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-lowest border border-surface-container-high focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/50"
                  />
                </div>
              </div>

              {!isLogin && (
                <div className="flex flex-col gap-1.5">
                  <label className="text-label-md text-on-surface font-semibold">
                    Alamat Email (Opsional)
                  </label>
                  <div className="relative flex items-center">
                    <span className="material-symbols-outlined absolute left-3.5 text-[20px] text-on-surface-variant">
                      mail
                    </span>
                    <input
                      type="email"
                      placeholder="Contoh: nama@domain.com"
                      value={formData.email}
                      onChange={(e) =>
                        setFormData({ ...formData, email: e.target.value })
                      }
                      className="w-full h-12 pl-11 pr-4 rounded-xl bg-surface-container-lowest border border-surface-container-high focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/50"
                    />
                  </div>
                </div>
              )}

              {/* Password */}
              <div className="flex flex-col gap-1.5">
                <div className="flex items-center justify-between">
                  <label className="text-label-md text-on-surface font-semibold">
                    Kata Sandi / PIN
                  </label>
                  {isLogin && (
                    <button
                      type="button"
                      onClick={() => setShowResetModal(true)}
                      className="text-[12px] text-primary-container hover:underline font-semibold"
                    >
                      Lupa Kata Sandi?
                    </button>
                  )}
                </div>
                <div className="relative flex items-center">
                  <span className="material-symbols-outlined absolute left-3.5 text-[20px] text-on-surface-variant">
                    lock
                  </span>
                  <input
                    type={showPassword ? "text" : "password"}
                    required
                    placeholder="Masukkan kata sandi Anda"
                    value={formData.password}
                    onChange={(e) =>
                      setFormData({ ...formData, password: e.target.value })
                    }
                    className="w-full h-12 pl-11 pr-11 rounded-xl bg-surface-container-lowest border border-surface-container-high focus:border-primary-container focus:ring-1 focus:ring-primary-container outline-none text-body-md text-on-surface transition-all placeholder:text-on-surface-variant/50"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute right-3.5 text-on-surface-variant hover:text-on-surface"
                  >
                    <span className="material-symbols-outlined text-[20px]">
                      {showPassword ? "visibility_off" : "visibility"}
                    </span>
                  </button>
                </div>
              </div>

              {/* Submit Button */}
              <button
                type="submit"
                disabled={loading}
                className="w-full h-12 rounded-xl bg-primary-container text-on-primary font-bold text-label-md flex items-center justify-center gap-2 shadow-sm active:scale-95 transition-all mt-2 disabled:opacity-50"
              >
                {loading ? (
                  <span className="material-symbols-outlined text-[20px] animate-spin">
                    progress_activity
                  </span>
                ) : (
                  <>
                    <span>
                      {isLogin ? "Masuk ke Akun AlfaShop" : "Buat Akun Sekarang"}
                    </span>
                    <span className="material-symbols-outlined text-[18px]">
                      arrow_forward
                    </span>
                  </>
                )}
              </button>
            </form>

            {/* Divider */}
            <div className="relative flex py-5 items-center">
              <div className="flex-grow border-t border-surface-container-high"></div>
              <span className="flex-shrink mx-4 text-on-surface-variant text-[12px] font-medium">
                atau masuk dengan
              </span>
              <div className="flex-grow border-t border-surface-container-high"></div>
            </div>

            {/* Google Login */}
            <div className="flex justify-center w-full">
              <GoogleLogin
                onSuccess={handleGoogleSuccess}
                onError={() => setErrorMsg("Login Google dibatalkan atau gagal")}
                theme="outline"
                size="large"
                shape="pill"
                text={isLogin ? "signin_with" : "signup_with"}
              />
            </div>
          </div>
        </main>

        {/* Modal Reset Password */}
        {showResetModal && (
          <div className="fixed inset-0 z-50 bg-on-surface/50 backdrop-blur-sm flex items-center justify-center p-4">
            <div className="bg-surface-container-lowest rounded-2xl p-6 w-full max-w-sm shadow-xl border border-surface-container-high flex flex-col gap-4">
              <div className="flex items-center justify-between">
                <h3 className="text-headline-sm font-bold text-on-surface">
                  Reset Kata Sandi
                </h3>
                <button
                  onClick={() => setShowResetModal(false)}
                  className="text-on-surface-variant hover:text-on-surface"
                >
                  <span className="material-symbols-outlined text-[22px]">
                    close
                  </span>
                </button>
              </div>
              <p className="text-body-sm text-on-surface-variant">
                Masukkan email &amp; no WhatsApp terdaftar untuk mereset kata sandi Anda.
              </p>
              <form onSubmit={handleResetPassword} className="flex flex-col gap-3">
                <input
                  type="email"
                  required
                  placeholder="Email terdaftar"
                  value={resetData.email}
                  onChange={(e) =>
                    setResetData({ ...resetData, email: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container border border-surface-container-high text-body-md outline-none"
                />
                <input
                  type="tel"
                  required
                  placeholder="No WhatsApp terdaftar"
                  value={resetData.whatsapp}
                  onChange={(e) =>
                    setResetData({ ...resetData, whatsapp: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container border border-surface-container-high text-body-md outline-none"
                />
                <input
                  type="password"
                  required
                  placeholder="Kata sandi baru"
                  value={resetData.newPassword}
                  onChange={(e) =>
                    setResetData({ ...resetData, newPassword: e.target.value })
                  }
                  className="w-full h-11 px-3.5 rounded-xl bg-surface-container border border-surface-container-high text-body-md outline-none"
                />
                <div className="flex gap-2 mt-2">
                  <button
                    type="button"
                    onClick={() => setShowResetModal(false)}
                    className="flex-1 py-2.5 rounded-xl border border-surface-container-high text-on-surface text-label-md font-medium"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    disabled={loading}
                    className="flex-1 py-2.5 rounded-xl bg-primary-container text-on-primary text-label-md font-bold"
                  >
                    Simpan Sandi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </GoogleOAuthProvider>
  );
}
