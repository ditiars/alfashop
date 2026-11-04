"use client";
import { useRouter } from "next/navigation";
import { CheckCircle2, Home, ReceiptText } from "lucide-react";
import Link from "next/link";

export default function SuksesPage() {
  const router = useRouter();

  return (
    <div className="bg-slate-50 text-slate-800 min-h-screen flex items-center justify-center font-sans pb-10">
      <main className="w-full max-w-md min-h-screen relative flex flex-col items-center justify-center px-4">
        {/* Success Card (Glassmorphism) */}
        <div className="bg-white/90 backdrop-blur-md border border-white/50 rounded-3xl p-8 shadow-xl shadow-slate-200/50 w-full flex flex-col items-center text-center relative overflow-hidden">
          {/* Decorative background circle */}
          <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl -mr-10 -mt-10"></div>
          <div className="absolute bottom-0 left-0 w-32 h-32 bg-teal-500/10 rounded-full blur-2xl -ml-10 -mb-10"></div>

          {/* Icon */}
          <div className="mb-6 relative z-10">
            <div className="w-24 h-24 bg-emerald-500 rounded-full flex items-center justify-center shadow-lg shadow-emerald-500/40 animate-bounce duration-1000">
              <CheckCircle2 size={48} className="text-white" strokeWidth={3} />
            </div>
            {/* Ping effect behind the icon */}
            <div className="absolute inset-0 bg-emerald-500 rounded-full animate-ping opacity-20 duration-1000"></div>
          </div>

          {/* Typography */}
          <h1 className="text-[26px] font-sans font-black text-slate-800 mb-2 leading-tight relative z-10">
            Hore!
            <br />
            Pesanan Berhasil
          </h1>
          <p className="text-[14px] font-medium text-slate-500 mb-8 relative z-10 leading-relaxed">
            Terima kasih! Pesanan Anda sedang kami siapkan dan akan segera
            diproses.
          </p>

          {/* Action Button */}
          <button
            onClick={() => router.push("/beranda")}
            className="w-full bg-emerald-500 text-white font-sans font-bold py-4 rounded-full hover:bg-emerald-600 active:scale-95 transition-all shadow-md shadow-emerald-500/20 flex items-center justify-center gap-2 mb-5 relative z-10"
          >
            <Home size={20} strokeWidth={2.5} />
            Kembali ke Beranda
          </button>

          {/* Secondary Action Link */}
          <Link
            href="/riwayat"
            className="flex items-center gap-1.5 text-[14px] font-semibold text-emerald-600 hover:text-emerald-700 transition-colors relative z-10 group"
          >
            <ReceiptText
              size={18}
              className="group-hover:-translate-y-0.5 transition-transform"
            />
            Lihat Detail Pesanan
          </Link>
        </div>
      </main>
    </div>
  );
}
