"use client";
import { useState, useEffect, useRef, useCallback } from "react";
import { Bell, ShoppingBag, X, AlertTriangle, Volume2 } from "lucide-react";
import { useRouter } from "next/navigation";

export default function NotifAdmin() {
  const router = useRouter();
  const [showPopup, setShowPopup] = useState(false);
  const [showBatalPopup, setShowBatalPopup] = useState(false);
  const [showStokPopup, setShowStokPopup] = useState(false);
  const [pesananBaru, setPesananBaru] = useState<any>(null);
  const [pesananBatal, setPesananBatal] = useState<any>(null);
  const [stokMenipisData, setStokMenipisData] = useState<any>(null);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [audioBlocked, setAudioBlocked] = useState(false);

  const lastOrderId = useRef<number | null>(null);
  const lastBatalTime = useRef<string | null>(null);
  const notifiedStockIds = useRef<number[]>([]);
  const isInitialStockCheck = useRef<boolean>(true);
  const dropdownRef = useRef<HTMLDivElement>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const audioUnlockedRef = useRef<boolean>(false);

  // Fallback nada dering sintetis via Web Audio API agar tetap berbunyi meski mp3 gagal
  const playChimeFallback = useCallback(() => {
    try {
      const AudioCtx =
        window.AudioContext || (window as any).webkitAudioContext;
      if (!AudioCtx) return false;

      if (!audioCtxRef.current) {
        audioCtxRef.current = new AudioCtx();
      }
      const ctx = audioCtxRef.current;
      if (ctx.state === "suspended") {
        ctx.resume().catch(() => {});
      }

      const now = ctx.currentTime;
      const notes = [880, 1174.66]; // Nada A5 -> D6 (ding-dong)
      notes.forEach((freq, idx) => {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.setValueAtTime(freq, now + idx * 0.16);
        gain.gain.setValueAtTime(0.001, now + idx * 0.16);
        gain.gain.exponentialRampToValueAtTime(0.35, now + idx * 0.16 + 0.02);
        gain.gain.exponentialRampToValueAtTime(0.001, now + idx * 0.16 + 0.45);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(now + idx * 0.16);
        osc.stop(now + idx * 0.16 + 0.46);
      });
      return true;
    } catch {
      return false;
    }
  }, []);

  const unlockAudio = useCallback(() => {
    if (typeof window === "undefined") return;

    if (!audioRef.current) {
      const a = new Audio("/notif.mp3");
      a.preload = "auto";
      audioRef.current = a;
    }

    if (!audioUnlockedRef.current) {
      try {
        const AudioCtx =
          window.AudioContext || (window as any).webkitAudioContext;
        if (AudioCtx) {
          if (!audioCtxRef.current) {
            audioCtxRef.current = new AudioCtx();
          }
          if (audioCtxRef.current.state === "suspended") {
            audioCtxRef.current.resume().catch(() => {});
          }
        }
      } catch {}

      const a = audioRef.current;
      if (a) {
        const prevVol = a.volume;
        a.volume = 0;
        a.play()
          .then(() => {
            a.pause();
            a.currentTime = 0;
            a.volume = prevVol || 1;
            audioUnlockedRef.current = true;
            setAudioBlocked(false);
          })
          .catch(() => {
            a.volume = prevVol || 1;
          });
      }
    }
  }, []);

  const playSound = useCallback(() => {
    if (
      typeof window !== "undefined" &&
      localStorage.getItem("admin_audio_muted") === "true"
    ) {
      return;
    }

    if (!audioRef.current) {
      const a = new Audio("/notif.mp3");
      a.preload = "auto";
      audioRef.current = a;
    }

    const audio = audioRef.current;
    audio.volume = 1;
    try {
      audio.currentTime = 0;
    } catch {}

    audio
      .play()
      .then(() => {
        audioUnlockedRef.current = true;
        setAudioBlocked(false);
      })
      .catch(() => {
        const ok = playChimeFallback();
        if (!ok || !audioUnlockedRef.current) {
          setAudioBlocked(true);
        }
      });
  }, [playChimeFallback]);

  // Preload & unlock audio pada interaksi pertama admin + event tes suara
  useEffect(() => {
    if (typeof window === "undefined") return;
    audioRef.current = new Audio("/notif.mp3");
    audioRef.current.preload = "auto";

    const handleFirstGesture = () => {
      unlockAudio();
    };
    const handleTestAudio = () => {
      unlockAudio();
      playSound();
    };

    window.addEventListener("pointerdown", handleFirstGesture, { passive: true });
    window.addEventListener("keydown", handleFirstGesture, { passive: true });
    window.addEventListener("admin_audio_test", handleTestAudio);

    return () => {
      window.removeEventListener("pointerdown", handleFirstGesture);
      window.removeEventListener("keydown", handleFirstGesture);
      window.removeEventListener("admin_audio_test", handleTestAudio);
    };
  }, [unlockAudio, playSound]);

  // Load notifications from localStorage on mount so they persist
  useEffect(() => {
    const savedNotifs = localStorage.getItem("adminNotifications");
    if (savedNotifs) {
      try {
        const parsed = JSON.parse(savedNotifs);
        const hydrated = parsed.map((n: any) => ({
          ...n,
          time: new Date(n.time),
        }));
        setNotifications(hydrated);
      } catch {}
    }
  }, []);

  // Save to localStorage whenever notifications change
  useEffect(() => {
    localStorage.setItem("adminNotifications", JSON.stringify(notifications));
  }, [notifications]);

  const hasUnread = notifications.some((n) => !n.isRead);

  // Close dropdown if clicked outside
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (
        dropdownRef.current &&
        !dropdownRef.current.contains(event.target as Node)
      ) {
        setIsDropdownOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    const cekPesanan = async () => {
      try {
        const res = await fetch(`/api/admin/pesanan-baru?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.id) {
            if (lastOrderId.current === null) {
              lastOrderId.current = Number(data.id);
            } else if (Number(data.id) > lastOrderId.current) {
              lastOrderId.current = Number(data.id);
              setPesananBaru(data);
              setShowPopup(true);

              setNotifications((prev) =>
                [
                  {
                    type: "baru",
                    id: data.id,
                    title: "Pesanan Baru Masuk!",
                    message: `Dari: ${data.nama_pelanggan} - Rp ${Number(data.total_harga || 0).toLocaleString("id-ID")}`,
                    time: new Date(),
                    data: data,
                    isRead: false,
                  },
                  ...prev,
                ].slice(0, 50),
              );

              playSound();

              setTimeout(() => {
                setShowPopup(false);
              }, 6000);
            }
          }
        }
      } catch (error) {
        console.error("Gagal cek pesanan:", error);
      }
    };

    const cekBatal = async () => {
      try {
        const res = await fetch(`/api/admin/batal-baru?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.updated_at) {
            if (lastBatalTime.current === null) {
              lastBatalTime.current = data.updated_at;
            } else if (
              new Date(data.updated_at).getTime() >
              new Date(lastBatalTime.current).getTime()
            ) {
              lastBatalTime.current = data.updated_at;
              setPesananBatal(data);
              setShowBatalPopup(true);

              setNotifications((prev) =>
                [
                  {
                    type: "batal",
                    id: data.id,
                    title: "Pesanan Dibatalkan!",
                    message: `Oleh: ${data.nama_pelanggan} (Order #${data.id})`,
                    time: new Date(),
                    data: data,
                    isRead: false,
                  },
                  ...prev,
                ].slice(0, 50),
              );

              playSound();

              setTimeout(() => {
                setShowBatalPopup(false);
              }, 5000);
            }
          }
        }
      } catch (error) {
        console.error("Gagal cek pesanan batal:", error);
      }
    };

    const cekStok = async () => {
      try {
        const res = await fetch(`/api/admin/stok-menipis?t=${Date.now()}`, {
          cache: "no-store",
        });
        if (res.ok) {
          const data = await res.json();
          if (data && data.length > 0) {
            let hasNewLowStock = false;
            let lastNewLowStock = null;

            data.forEach((produk: any) => {
              if (!notifiedStockIds.current.includes(produk.id)) {
                notifiedStockIds.current.push(produk.id);

                if (!isInitialStockCheck.current) {
                  hasNewLowStock = true;
                  lastNewLowStock = produk;
                  setNotifications((prev) =>
                    [
                      {
                        type: "stok",
                        id: produk.id,
                        title: "Stok Menipis!",
                        message: `${produk.nama_produk} sisa ${produk.stok} pcs`,
                        time: new Date(),
                        data: produk,
                        isRead: false,
                      },
                      ...prev,
                    ].slice(0, 50),
                  );
                }
              }
            });

            if (hasNewLowStock && lastNewLowStock) {
              setStokMenipisData(lastNewLowStock);
              setShowStokPopup(true);
              playSound();
              setTimeout(() => setShowStokPopup(false), 5000);
            }
          }
          isInitialStockCheck.current = false;
        }
      } catch (error) {
        console.error("Gagal cek stok menipis:", error);
      }
    };

    // Jalankan langsung saat mount agar baseline langsung tercatat
    cekPesanan();
    cekBatal();
    cekStok();

    const interval = setInterval(() => {
      cekPesanan();
      cekBatal();
      cekStok();
    }, 3000);
    return () => clearInterval(interval);
  }, [playSound]);

  const handleKlikDetail = (
    id: number,
    type: "baru" | "batal" | "stok",
    uniqueIndex?: number,
  ) => {
    if (uniqueIndex !== undefined) {
      setNotifications((prev) => {
        const newNotifs = [...prev];
        if (newNotifs[uniqueIndex]) {
          newNotifs[uniqueIndex].isRead = true;
        }
        return newNotifs;
      });
    }

    setTimeout(() => {
      if (type === "baru") setShowPopup(false);
      if (type === "batal") setShowBatalPopup(false);
      if (type === "stok") setShowStokPopup(false);
      setIsDropdownOpen(false);
      if (type === "stok") {
        router.push(`/admin/produk`);
      } else {
        router.push(`/admin/pesanan/${id}`);
      }
    }, 50);
  };

  const toggleDropdown = () => {
    unlockAudio();
    setIsDropdownOpen(!isDropdownOpen);
  };

  return (
    <div className="relative flex items-center gap-1.5" ref={dropdownRef}>
      {audioBlocked && (
        <button
          type="button"
          onClick={() => {
            unlockAudio();
            playSound();
          }}
          className="hidden sm:inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 border border-amber-300 text-[11px] font-bold animate-pulse cursor-pointer"
          title="Klik untuk mengizinkan suara notifikasi di browser"
        >
          <Volume2 size={13} />
          <span>Aktifkan Suara</span>
        </button>
      )}

      <button
        onClick={toggleDropdown}
        className="relative p-2 text-gray-600 hover:bg-gray-100 rounded-full transition-all cursor-pointer"
        aria-label="Notifikasi Admin"
      >
        <Bell size={24} />
        {hasUnread && (
          <span className="absolute top-1 right-1 flex h-3 w-3">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-white"></span>
          </span>
        )}
      </button>

      {/* Dropdown Notifikasi */}
      {isDropdownOpen && (
        <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-xl shadow-xl border border-gray-100 overflow-hidden z-50 animate-in fade-in slide-in-from-top-2">
          <div className="bg-gray-50 border-b border-gray-100 p-4 flex justify-between items-center gap-2">
            <h3 className="font-bold text-gray-800">Notifikasi</h3>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={() => {
                  unlockAudio();
                  playSound();
                }}
                className="text-[11px] font-semibold text-blue-600 hover:underline flex items-center gap-1 cursor-pointer"
                title="Tes bunyi notifikasi pesanan masuk"
              >
                <Volume2 size={13} />
                Tes Suara
              </button>
              {hasUnread && (
                <button
                  onClick={() =>
                    setNotifications((prev) =>
                      prev.map((n) => ({ ...n, isRead: true })),
                    )
                  }
                  className="text-xs text-[#630ed4] hover:underline cursor-pointer"
                >
                  Tandai dibaca
                </button>
              )}
            </div>
          </div>
          <div className="max-h-80 overflow-y-auto">
            {notifications.length === 0 ? (
              <div className="p-8 text-center text-gray-500 flex flex-col items-center gap-2">
                <Bell size={32} className="text-gray-300" />
                <p className="text-sm font-medium">Belum ada notif masuk</p>
              </div>
            ) : (
              <div className="flex flex-col">
                {notifications.map((notif, index) => (
                  <div
                    key={index}
                    onClick={() =>
                      handleKlikDetail(notif.id, notif.type, index)
                    }
                    className={`p-4 border-b border-gray-50 hover:bg-gray-50 cursor-pointer flex items-start gap-3 transition-colors ${notif.type === "baru" ? "border-l-4 border-l-[#630ed4]" : notif.type === "batal" ? "border-l-4 border-l-red-500" : "border-l-4 border-l-orange-500"} ${!notif.isRead ? "bg-[#f8f5fc]" : "opacity-80"}`}
                  >
                    <div className="relative">
                      <div
                        className={`p-2 rounded-full shrink-0 ${notif.type === "baru" ? "bg-[#f1dbff] text-[#630ed4]" : notif.type === "batal" ? "bg-red-100 text-red-500" : "bg-orange-100 text-orange-500"}`}
                      >
                        {notif.type === "baru" ? (
                          <ShoppingBag size={18} />
                        ) : notif.type === "batal" ? (
                          <X size={18} />
                        ) : (
                          <AlertTriangle size={18} />
                        )}
                      </div>
                      {!notif.isRead && (
                        <span className="absolute -top-1 -right-1 flex h-3 w-3">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-3 w-3 bg-red-500 border-2 border-white"></span>
                        </span>
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4
                        className={`font-bold text-sm truncate ${!notif.isRead ? "text-gray-900" : "text-gray-700"}`}
                      >
                        {notif.title}
                      </h4>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-2">
                        {notif.message}
                      </p>
                      <p className="text-[10px] text-gray-400 mt-1">
                        {new Date(notif.time).toLocaleTimeString("id-ID", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Popup Pesanan Baru */}
      {showPopup && (
        <div className="fixed top-20 right-6 z-50 animate-in slide-in-from-right-8 fade-in duration-300">
          <div
            onClick={() => handleKlikDetail(pesananBaru?.id, "baru")}
            className="bg-white border-l-4 border-[#630ed4] shadow-xl rounded-xl p-4 w-80 cursor-pointer hover:bg-gray-50 flex items-start gap-4 transition-all"
          >
            <div className="bg-[#f1dbff] p-2 rounded-full text-[#630ed4]">
              <ShoppingBag size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-800 text-sm">
                Pesanan Baru Masuk!
              </h4>
              <p className="text-xs text-gray-500 mt-1">
                Dari:{" "}
                <span className="font-semibold">
                  {pesananBaru?.nama_pelanggan}
                </span>
              </p>
              <p className="text-xs font-bold text-[#630ed4] mt-1">
                Rp {Number(pesananBaru?.total_harga || 0).toLocaleString("id-ID")}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setTimeout(() => setShowPopup(false), 50);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Popup Pesanan Dibatalkan */}
      {showBatalPopup && (
        <div className="fixed top-36 right-6 z-50 animate-in slide-in-from-right-8 fade-in duration-300">
          <div
            onClick={() => handleKlikDetail(pesananBatal?.id, "batal")}
            className="bg-white border-l-4 border-red-500 shadow-xl rounded-xl p-4 w-80 cursor-pointer hover:bg-gray-50 flex items-start gap-4 transition-all"
          >
            <div className="bg-red-100 p-2 rounded-full text-red-500">
              <X size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-800 text-sm">
                Pesanan Dibatalkan!
              </h4>
              <p className="text-xs text-gray-500 mt-1">
                Oleh:{" "}
                <span className="font-semibold">
                  {pesananBatal?.nama_pelanggan}
                </span>
              </p>
              <p className="text-xs font-bold text-red-500 mt-1">
                Order #{pesananBatal?.id}
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setTimeout(() => setShowBatalPopup(false), 50);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}

      {/* Popup Stok Menipis */}
      {showStokPopup && (
        <div className="fixed top-52 right-6 z-50 animate-in slide-in-from-right-8 fade-in duration-300">
          <div
            onClick={() => handleKlikDetail(stokMenipisData?.id, "stok")}
            className="bg-white border-l-4 border-orange-500 shadow-xl rounded-xl p-4 w-80 cursor-pointer hover:bg-gray-50 flex items-start gap-4 transition-all"
          >
            <div className="bg-orange-100 p-2 rounded-full text-orange-500">
              <AlertTriangle size={24} />
            </div>
            <div className="flex-1">
              <h4 className="font-bold text-gray-800 text-sm">Stok Menipis!</h4>
              <p className="text-xs text-gray-500 mt-1">
                Produk:{" "}
                <span className="font-semibold">
                  {stokMenipisData?.nama_produk}
                </span>
              </p>
              <p className="text-xs font-bold text-orange-500 mt-1">
                Sisa Stok: {stokMenipisData?.stok} pcs
              </p>
            </div>
            <button
              onClick={(e) => {
                e.stopPropagation();
                setTimeout(() => setShowStokPopup(false), 50);
              }}
              className="text-gray-400 hover:text-gray-600"
            >
              <X size={16} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
