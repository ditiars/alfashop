"use client";

import { useState, useRef, useEffect } from "react";
import Image from "next/image";
import { Camera, Upload, X, Focus, Loader2 } from "lucide-react";

interface ImageUploadProps {
  onUploadSuccess?: (url: string) => void;
  defaultImage?: string;
}

export default function ImageUpload({
  onUploadSuccess,
  defaultImage,
}: ImageUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [uploading, setUploading] = useState(false);
  const [uploadedUrl, setUploadedUrl] = useState<string | null>(
    defaultImage || null,
  );
  const [previewUrl, setPreviewUrl] = useState<string | null>(
    defaultImage || null,
  );

  // State untuk Live Camera
  const [isCameraOpen, setIsCameraOpen] = useState(false);
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  // Sinkronkan defaultImage saat form di-reset atau berpindah item edit
  useEffect(() => {
    setUploadedUrl(defaultImage || null);
    setPreviewUrl(defaultImage || null);
    setFile(null);
  }, [defaultImage]);

  // Bersihkan stream kamera saat komponen di-unmount
  useEffect(() => {
    return () => {
      stopCamera();
    };
  }, []);

  // Upload helper yang otomatis dipanggil saat file dipilih / dijepret
  const uploadFile = async (targetFile: File) => {
    setUploading(true);
    const formData = new FormData();
    formData.append("image", targetFile);

    try {
      const res = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const data = await res.json();
      if (data.success && data.imageUrl) {
        setUploadedUrl(data.imageUrl);
        setPreviewUrl(data.imageUrl);
        if (onUploadSuccess) {
          onUploadSuccess(data.imageUrl);
        }
      } else {
        alert(data.error || "Gagal mengunggah gambar");
      }
    } catch (error) {
      console.error("Upload error:", error);
      alert("Terjadi kesalahan saat mengunggah gambar.");
    } finally {
      setUploading(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = e.target.files?.[0];
    if (selectedFile) {
      setFile(selectedFile);
      const objectUrl = URL.createObjectURL(selectedFile);
      setPreviewUrl(objectUrl);
      // Auto-upload langsung agar foto langsung tersimpan
      await uploadFile(selectedFile);
    }
  };

  // Mulai Live Camera
  const startCamera = async () => {
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      console.warn("navigator.mediaDevices tidak tersedia. Fallback ke input native.");
      if (cameraInputRef.current) {
        cameraInputRef.current.click();
      }
      return;
    }

    setIsCameraOpen(true);
    try {
      const mediaStream = await navigator.mediaDevices.getUserMedia({
        video: { facingMode: "environment" },
      });
      setStream(mediaStream);
      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
    } catch (err) {
      console.error("Gagal mengakses kamera:", err);
      alert("Tidak dapat mengakses kamera WebRTC. Menggunakan mode alternatif...");
      setIsCameraOpen(false);
      if (cameraInputRef.current) {
        cameraInputRef.current.click();
      }
    }
  };

  // Hentikan Kamera
  const stopCamera = () => {
    if (stream) {
      stream.getTracks().forEach((track) => track.stop());
      setStream(null);
    }
    setIsCameraOpen(false);
  };

  // Jepret Foto dari Video ke Canvas
  const capturePhoto = () => {
    if (videoRef.current && canvasRef.current) {
      const video = videoRef.current;
      const canvas = canvasRef.current;
      const context = canvas.getContext("2d");

      if (context) {
        canvas.width = video.videoWidth;
        canvas.height = video.videoHeight;
        context.drawImage(video, 0, 0, canvas.width, canvas.height);

        canvas.toBlob(
          async (blob) => {
            if (blob) {
              const capturedFile = new File([blob], `photo_${Date.now()}.jpg`, {
                type: "image/jpeg",
              });
              setFile(capturedFile);

              const imgDataUrl = canvas.toDataURL("image/jpeg");
              setPreviewUrl(imgDataUrl);
              stopCamera();

              // Auto-upload hasil jepretan
              await uploadFile(capturedFile);
            }
          },
          "image/jpeg",
          0.9,
        );
      }
    }
  };

  const clearSelection = () => {
    setFile(null);
    setUploadedUrl(null);
    setPreviewUrl(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    if (onUploadSuccess) onUploadSuccess("");
  };

  return (
    <div className="flex flex-col gap-2 w-full relative">
      <label className="text-sm font-semibold text-admin-on-surface">
        Foto Produk
      </label>

      {/* Container Kamera / Preview */}
      <div
        className={`border-2 border-dashed ${
          previewUrl || isCameraOpen ? "border-transparent p-0" : "border-admin-outline-variant/50 p-6"
        } rounded-xl bg-admin-surface-container-low flex flex-col items-center justify-center hover:border-admin-primary transition-colors relative overflow-hidden w-full max-w-[260px] mx-auto aspect-square shadow-inner`}
      >
        {/* State 1: Live Camera Aktif */}
        {isCameraOpen ? (
          <div className="absolute inset-0 bg-black flex flex-col">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              className="w-full h-full object-cover"
            />
            {/* Tombol Overlay Kamera */}
            <div className="absolute bottom-4 inset-x-0 flex justify-center gap-4 px-4">
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  stopCamera();
                }}
                className="bg-white/20 hover:bg-white/30 backdrop-blur-md text-white px-4 py-2 rounded-full font-medium transition-colors text-sm"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  capturePhoto();
                }}
                className="bg-admin-primary hover:bg-admin-primary-container text-admin-on-primary hover:text-admin-on-primary-container px-6 py-2 rounded-full font-bold flex items-center gap-2 shadow-lg transition-colors border-2 border-white/20"
              >
                <Focus size={20} /> Jepret
              </button>
            </div>
            <canvas ref={canvasRef} className="hidden" />
          </div>
        ) : previewUrl ? (
          /* State 2: Preview Gambar */
          <div className="relative w-full h-full">
            <Image
              src={previewUrl}
              alt="Preview"
              fill
              className="object-contain rounded-xl"
            />
            {uploading ? (
              <div className="absolute inset-0 bg-black/60 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-2 rounded-xl">
                <Loader2 className="animate-spin text-admin-primary" size={32} />
                <span className="text-xs font-bold">Mengunggah ke Cloud...</span>
              </div>
            ) : (
              <div className="absolute inset-0 bg-black/40 flex flex-col items-center justify-center opacity-0 hover:opacity-100 transition-opacity rounded-xl gap-2">
                <button
                  type="button"
                  onClick={(e) => {
                    e.preventDefault();
                    clearSelection();
                  }}
                  className="bg-admin-error hover:bg-red-700 text-white font-medium px-3.5 py-1.5 rounded-lg flex items-center gap-1.5 text-xs shadow-md transition-colors"
                >
                  <X size={16} /> Hapus &amp; Ganti
                </button>
              </div>
            )}
          </div>
        ) : (
          /* State 3: Kosong */
          <div className="text-admin-on-surface-variant flex flex-col items-center gap-2">
            <Upload size={32} className="text-admin-outline-variant mb-1" />
            <span className="text-xs font-semibold">Pilih atau ambil foto</span>
          </div>
        )}
      </div>

      {/* Input Hidden untuk Galeri & Kamera Native */}
      <input
        type="file"
        accept="image/*"
        ref={fileInputRef}
        onChange={handleFileChange}
        className="hidden"
      />
      <input
        type="file"
        accept="image/*"
        capture="environment"
        ref={cameraInputRef}
        onChange={handleFileChange}
        className="hidden"
      />

      {/* Tombol Aksi Upload */}
      {!isCameraOpen && (
        <div className="flex gap-2 w-full max-w-[260px] mx-auto mt-1">
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            disabled={uploading}
            className="flex-1 flex items-center justify-center gap-1.5 bg-admin-surface-container hover:bg-admin-surface-container-high text-admin-on-surface font-semibold py-2 px-3 rounded-xl border border-admin-outline-variant/40 transition-colors text-xs shadow-sm disabled:opacity-50"
          >
            <Upload size={14} /> Galeri
          </button>

          <button
            type="button"
            onClick={startCamera}
            disabled={uploading}
            className="flex-1 flex items-center justify-center gap-1.5 bg-admin-primary text-admin-on-primary hover:bg-admin-primary/90 font-semibold py-2 px-3 rounded-xl transition-colors text-xs shadow-sm disabled:opacity-50"
          >
            <Camera size={14} /> Kamera
          </button>
        </div>
      )}

      {/* Status Info Upload Berhasil */}
      {uploadedUrl && !uploading && (
        <p className="text-[11px] text-emerald-600 font-semibold text-center mt-1 flex items-center justify-center gap-1">
          <span className="material-symbols-outlined text-[14px]">check_circle</span>
          Foto siap disimpan
        </p>
      )}
    </div>
  );
}
