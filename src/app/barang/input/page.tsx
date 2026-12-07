"use client";

import React, { useState, useEffect, useRef } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDoorOpen,
  faBoxesStacked,
  faCamera,
  faCloudArrowUp,
  faCircleCheck,
  faPrint,
  faArrowRight,
  faArrowLeft,
  faPlus,
  faSpinner,
  faBuilding,
  faUserTie,
  faCheck,
  faXmark,
  faDownload,
  faQrcode,
  faEye,
  faRotateRight,
  faListCheck,
  faPhone,
  faCoins,
  faCalendarDays,
  faFolderOpen,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import { resolveQrBaseUrl } from "@/lib/qrUrl";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

// Fungsi Kompresi Foto Otomatis via HTML5 Canvas
async function compressImage(
  file: File,
  maxWidth = 1200,
  maxHeight = 1200,
  quality = 0.78
): Promise<{ blob: Blob; dataUrl: string; originalSize: number; compressedSize: number }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = (event) => {
      const img = new Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > maxWidth) {
            height = Math.round((height * maxWidth) / width);
            width = maxWidth;
          }
        } else {
          if (height > maxHeight) {
            width = Math.round((width * maxHeight) / height);
            height = maxHeight;
          }
        }

        const canvas = document.createElement("canvas");
        canvas.width = width;
        canvas.height = height;

        const ctx = canvas.getContext("2d");
        if (!ctx) {
          reject(new Error("Gagal menginisialisasi canvas untuk kompresi"));
          return;
        }

        ctx.drawImage(img, 0, 0, width, height);

        canvas.toBlob(
          (blob) => {
            if (!blob) {
              reject(new Error("Gagal mengompresi gambar"));
              return;
            }
            const dataUrl = canvas.toDataURL("image/jpeg", quality);
            resolve({
              blob,
              dataUrl,
              originalSize: file.size,
              compressedSize: blob.size,
            });
          },
          "image/jpeg",
          quality
        );
      };
      img.onerror = (err) => reject(err);
    };
    reader.onerror = (err) => reject(err);
  });
}

function formatBytes(bytes: number, decimals = 1) {
  if (bytes === 0) return "0 Bytes";
  const k = 1024;
  const dm = decimals < 0 ? 0 : decimals;
  const sizes = ["Bytes", "KB", "MB", "GB"];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(dm)) + " " + sizes[i];
}

interface Room {
  id: number;
  room_code: string;
  room_name: string;
  building: string;
  floor: string;
  capacity: number;
  pic_name: string;
  pic_nip: string;
  pic_phone: string;
  description: string;
  item_types_count: number;
  total_units: number;
}

interface Category {
  id: number;
  category_name: string;
  category_code: string;
}

function InputBarangWizardContent() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { settings } = useSarpras();

  // Wizard Step: 1 = Pilih Ruangan, 2 = Input Barang & Foto, 3 = Konfirmasi / Cetak KIR
  const [currentStep, setCurrentStep] = useState<1 | 2 | 3>(1);

  // Master Data
  const [rooms, setRooms] = useState<Room[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [loadingMaster, setLoadingMaster] = useState(true);

  // Ruangan yang Dipilih
  const [selectedRoomId, setSelectedRoomId] = useState<string>("");

  // Foto Barang & Auto-compress
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [photoCompressionInfo, setPhotoCompressionInfo] = useState<{
    originalSize: number;
    compressedSize: number;
    savedPercent: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // State Form Isian Barang
  const [formData, setFormData] = useState({
    item_code: "",
    name: "",
    category_id: "",
    brand_type: "",
    serial_number: "",
    quantity: 1,
    unit: "Unit",
    condition: "Baik",
    source_fund: "Dana BOS Reguler",
    acquisition_year: new Date().getFullYear(),
    price_per_unit: 0,
    notes: "",
    photo: "",
  });

  const [isSubmitting, setIsSubmitting] = useState(false);

  // State Hasil Setelah Berhasil Simpan (Untuk Step 3)
  const [savedResult, setSavedResult] = useState<{
    id: number;
    item_code: string;
    qr_code_hash: string;
    name: string;
    room_name: string;
    quantity: number;
    unit: string;
    condition: string;
    photo: string;
    qr_data_url?: string;
  } | null>(null);

  // Lightbox Preview Foto
  const [lightboxUrl, setLightboxUrl] = useState<string | null>(null);

  // Fetch Master Ruangan & Kategori
  useEffect(() => {
    const fetchMaster = async () => {
      try {
        setLoadingMaster(true);
        const [rRes, cRes] = await Promise.all([
          fetch("/api/backend/api/sarpras/rooms").catch(() =>
            fetch("http://127.0.0.1:5000/api/sarpras/rooms")
          ),
          fetch("/api/backend/api/sarpras/categories").catch(() =>
            fetch("http://127.0.0.1:5000/api/sarpras/categories")
          ),
        ]);

        if (rRes.ok) {
          const rJson = await rRes.json();
          if (rJson.success) setRooms(rJson.rooms);
        }

        if (cRes.ok) {
          const cJson = await cRes.json();
          if (cJson.success) {
            setCategories(cJson.categories);
            if (cJson.categories[0]?.id) {
              setFormData((prev) => ({ ...prev, category_id: String(cJson.categories[0].id) }));
            }
          }
        }
      } catch (err) {
        console.error("Gagal memuat master data:", err);
      } finally {
        setLoadingMaster(false);
      }
    };

    fetchMaster();
  }, []);

  // Handle URL Query Params (misal dialihkan dari tombol tabel ruangan: /barang/input?roomId=1)
  useEffect(() => {
    const rId = searchParams.get("roomId");
    if (rId && rooms.length > 0) {
      setSelectedRoomId(rId);
      // Jika roomId valid, bisa langsung lanjut ke Step 2
      const matched = rooms.find((r) => String(r.id) === String(rId));
      if (matched) {
        setCurrentStep(2);
      }
    }
  }, [searchParams, rooms]);

  const selectedRoom = rooms.find((r) => String(r.id) === String(selectedRoomId));

  // Handler Upload Foto Barang dengan Auto-Compress
  const handlePhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({
        icon: "warning",
        title: "Bukan Berkas Gambar",
        text: "Silakan pilih foto berformat JPG, PNG, atau WebP.",
      });
      return;
    }

    try {
      setIsCompressing(true);
      const comp = await compressImage(file, 1200, 1200, 0.78);
      const savedPercent = Math.max(0, Math.round(((comp.originalSize - comp.compressedSize) / comp.originalSize) * 100));

      setPhotoPreview(comp.dataUrl);
      setPhotoCompressionInfo({
        originalSize: comp.originalSize,
        compressedSize: comp.compressedSize,
        savedPercent,
      });

      // Upload ke backend
      const uploadData = new FormData();
      uploadData.append("file", comp.blob, `item_compressed_${Date.now()}.jpg`);

      const uploadRes = await fetch("/api/backend/api/sarpras/items/upload-photo", {
        method: "POST",
        body: uploadData,
      }).catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/items/upload-photo", {
          method: "POST",
          body: uploadData,
        })
      );

      if (uploadRes && uploadRes.ok) {
        const json = await uploadRes.json();
        if (json.success && json.url) {
          setFormData((prev) => ({ ...prev, photo: json.url }));
        }
      }
    } catch (err: any) {
      console.error("Gagal kompresi foto:", err);
      Swal.fire({
        icon: "error",
        title: "Gagal Mengunggah Foto",
        text: err.message || "Terjadi kesalahan saat memproses foto barang.",
      });
    } finally {
      setIsCompressing(false);
      e.target.value = "";
    }
  };

  const handleRemovePhoto = () => {
    setPhotoPreview("");
    setPhotoCompressionInfo(null);
    setFormData((prev) => ({ ...prev, photo: "" }));
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  // Navigasi ke Step 2
  const handleProceedToStep2 = () => {
    if (!selectedRoomId) {
      Swal.fire({
        icon: "warning",
        title: "Pilih Ruangan",
        text: "Silakan pilih ruangan tujuan terlebih dahulu.",
      });
      return;
    }
    setCurrentStep(2);
  };

  // Submit Simpan Barang (Step 2 -> Step 3)
  const handleSubmitItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!selectedRoomId) {
      Swal.fire({
        icon: "warning",
        title: "Ruangan Belum Dipilih",
        text: "Silakan pilih ruangan tujuan terlebih dahulu.",
      });
      setCurrentStep(1);
      return;
    }

    if (!formData.name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Nama Barang Wajib Diisi",
        text: "Masukkan nama barang / aset yang akan diinventarisasi.",
      });
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: formData.name.trim(),
        item_code: formData.item_code.trim(),
        category_id: formData.category_id ? Number(formData.category_id) : null,
        placement_type: "room",
        room_id: Number(selectedRoomId),
        brand_type: formData.brand_type.trim(),
        serial_number: formData.serial_number.trim(),
        quantity: Number(formData.quantity) || 1,
        unit: formData.unit.trim() || "Unit",
        condition: formData.condition,
        source_fund: formData.source_fund,
        acquisition_year: Number(formData.acquisition_year) || new Date().getFullYear(),
        price_per_unit: Number(formData.price_per_unit) || 0,
        notes: formData.notes.trim(),
        photo: formData.photo || null,
      };

      const res = await fetch("/api/backend/api/sarpras/items", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      }).catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/items", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        })
      );

      const json = await res.json();
      if (!res.ok || !json.success) {
        throw new Error(json.message || "Gagal menyimpan barang");
      }

      // Generate QR Code untuk Stiker Fisik Barang
      let qrDataUrl = "";
      try {
        const baseUrl = resolveQrBaseUrl(settings?.qr_base_url);
        const scanUrl = `${baseUrl}/scan/item/${json.qr_code_hash || json.item_code}`;
        qrDataUrl = await QRCode.toDataURL(scanUrl, {
          width: 320,
          margin: 2,
          color: { dark: "#103057", light: "#ffffff" },
        });
      } catch {}

      // Simpan data hasil untuk Step 3
      setSavedResult({
        id: json.id,
        item_code: json.item_code,
        qr_code_hash: json.qr_code_hash,
        name: formData.name,
        room_name: selectedRoom?.room_name || "Ruangan",
        quantity: Number(formData.quantity) || 1,
        unit: formData.unit || "Unit",
        condition: formData.condition,
        photo: formData.photo || photoPreview,
        qr_data_url: qrDataUrl,
      });

      // Update jumlah aset ruangan di local state
      setRooms((prev) =>
        prev.map((r) =>
          String(r.id) === String(selectedRoomId)
            ? { ...r, total_units: (r.total_units || 0) + (Number(formData.quantity) || 1), item_types_count: (r.item_types_count || 0) + 1 }
            : r
        )
      );

      // Pindah ke Step 3: Konfirmasi / Cetak KIR
      setCurrentStep(3);
    } catch (err: any) {
      console.error(err);
      Swal.fire({
        icon: "error",
        title: "Gagal Menyimpan",
        text: err.message || "Terjadi kesalahan saat menyimpan barang.",
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  // Aksi di Step 3: Input Barang Lain di Ruangan yang Sama
  const handleAddAnotherInSameRoom = () => {
    // Reset isian barang, PERTAHANKAN selectedRoomId!
    setFormData((prev) => ({
      ...prev,
      item_code: "",
      name: "",
      brand_type: "",
      serial_number: "",
      quantity: 1,
      notes: "",
      photo: "",
    }));
    setPhotoPreview("");
    setPhotoCompressionInfo(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
    setSavedResult(null);

    // Kembali ke Step 2
    setCurrentStep(2);
  };

  // Aksi di Step 3: Ganti Ruangan Lain
  const handleChangeRoom = () => {
    setSelectedRoomId("");
    setFormData((prev) => ({
      ...prev,
      item_code: "",
      name: "",
      brand_type: "",
      serial_number: "",
      quantity: 1,
      notes: "",
      photo: "",
    }));
    setPhotoPreview("");
    setPhotoCompressionInfo(null);
    setSavedResult(null);

    // Kembali ke Step 1
    setCurrentStep(1);
  };

  // Download Stiker QR Barang
  const downloadQrSticker = () => {
    if (!savedResult?.qr_data_url) return;
    const link = document.createElement("a");
    link.href = savedResult.qr_data_url;
    link.download = `STIKER_${savedResult.item_code.replace(/\//g, "-")}.png`;
    link.click();
  };

  return (
    <DashboardShell>
      <div className="w-full space-y-6">
        {/* Header Breadcrumb */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div>
            <div className="flex items-center gap-2 text-xs text-slate-500 mb-1">
              <Link href="/ruangan" className="hover:text-teal-600 transition flex items-center gap-1">
                <FontAwesomeIcon icon={faDoorOpen} />
                <span>Ruangan</span>
              </Link>
              <span>/</span>
              <span className="text-teal-700 font-bold">Input Inventaris Barang</span>
            </div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-600" />
              <span>Proses Input Inventaris Barang per Ruangan</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Alur multi-step terpandu: Pilih Ruangan &rarr; Input Detail & Foto &rarr; Konfirmasi & Stiker QR
            </p>
          </div>

          <Link
            href="/barang"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold text-xs transition cursor-pointer self-start sm:self-auto"
          >
            <FontAwesomeIcon icon={faFolderOpen} className="text-slate-500 text-xs" />
            <span>Lihat Daftar Aset</span>
          </Link>
        </div>

        {/* WIZARD STEP INDICATOR (3 LANGKAH) */}
        <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-200/90 shadow-2xs">
          <div className="grid grid-cols-3 gap-2 sm:gap-4 relative">
            {/* Step 1 */}
            <button
              type="button"
              onClick={() => setCurrentStep(1)}
              className={`flex flex-col sm:flex-row items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl transition cursor-pointer text-left ${
                currentStep === 1
                  ? "bg-teal-50 border border-teal-200 text-teal-900 shadow-2xs"
                  : currentStep > 1
                  ? "bg-slate-50 hover:bg-teal-50/40 text-slate-700"
                  : "text-slate-400"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition ${
                  currentStep === 1
                    ? "bg-teal-600 text-white shadow-xs"
                    : currentStep > 1
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {currentStep > 1 ? <FontAwesomeIcon icon={faCheck} /> : 1}
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <span className="block text-[10px] uppercase font-bold text-slate-400">Langkah 1</span>
                <span className="block text-xs font-bold truncate">Pilih Ruangan</span>
              </div>
            </button>

            {/* Step 2 */}
            <button
              type="button"
              disabled={!selectedRoomId}
              onClick={() => selectedRoomId && setCurrentStep(2)}
              className={`flex flex-col sm:flex-row items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl transition text-left ${
                !selectedRoomId
                  ? "opacity-50 cursor-not-allowed text-slate-300"
                  : currentStep === 2
                  ? "bg-teal-50 border border-teal-200 text-teal-900 shadow-2xs cursor-pointer"
                  : currentStep > 2
                  ? "bg-slate-50 hover:bg-teal-50/40 text-slate-700 cursor-pointer"
                  : "text-slate-400 cursor-pointer"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition ${
                  currentStep === 2
                    ? "bg-teal-600 text-white shadow-xs"
                    : currentStep > 2
                    ? "bg-emerald-500 text-white"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                {currentStep > 2 ? <FontAwesomeIcon icon={faCheck} /> : 2}
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <span className="block text-[10px] uppercase font-bold text-slate-400">Langkah 2</span>
                <span className="block text-xs font-bold truncate">Input Barang & Foto</span>
              </div>
            </button>

            {/* Step 3 */}
            <div
              className={`flex flex-col sm:flex-row items-center gap-2 sm:gap-3 p-2.5 sm:p-3 rounded-xl transition text-left ${
                currentStep === 3
                  ? "bg-teal-50 border border-teal-200 text-teal-900 shadow-2xs"
                  : "text-slate-400 opacity-70"
              }`}
            >
              <div
                className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold text-xs shrink-0 transition ${
                  currentStep === 3
                    ? "bg-teal-600 text-white shadow-xs"
                    : "bg-slate-200 text-slate-500"
                }`}
              >
                3
              </div>
              <div className="min-w-0 text-center sm:text-left">
                <span className="block text-[10px] uppercase font-bold text-slate-400">Langkah 3</span>
                <span className="block text-xs font-bold truncate">Konfirmasi & Stiker QR</span>
              </div>
            </div>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* LANGKAH 1: PILIH RUANGAN SASARAN */}
        {/* ========================================================================= */}
        {currentStep === 1 && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-6 animate-in fade-in duration-200">
            <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
              <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center text-lg shadow-2xs">
                <FontAwesomeIcon icon={faDoorOpen} />
              </div>
              <div>
                <h3 className="font-bold text-slate-900 text-base">
                  Langkah 1: Pilih Ruangan yang Akan Diinventarisasi
                </h3>
                <p className="text-xs text-slate-500">
                  Tentukan ruangan terlebih dahulu sebelum mulai mencatat barang-barang yang ada di dalamnya
                </p>
              </div>
            </div>

            {loadingMaster ? (
              <div className="py-12 text-center text-xs text-slate-400">
                <FontAwesomeIcon icon={faSpinner} className="animate-spin text-2xl text-teal-600 mb-2" />
                <p>Memuat daftar master ruangan sekolah...</p>
              </div>
            ) : rooms.length === 0 ? (
              <div className="py-12 text-center text-xs text-slate-400 bg-slate-50 rounded-2xl border border-slate-200">
                <FontAwesomeIcon icon={faDoorOpen} className="text-3xl text-slate-300 mb-2" />
                <p className="font-semibold text-slate-700">Belum ada master ruangan terdaftar</p>
                <p className="text-slate-400 mt-1">Silakan tambahkan ruangan terlebih dahulu di menu Ruangan.</p>
                <Link
                  href="/ruangan"
                  className="mt-3 inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 text-white font-bold text-xs"
                >
                  <FontAwesomeIcon icon={faPlus} />
                  <span>Tambah Ruangan Baru</span>
                </Link>
              </div>
            ) : (
              <div className="space-y-4">
                {/* Dropdown Ruangan Utama */}
                <div>
                  <label className="block text-xs font-bold text-slate-800 mb-2">
                    Pilih Ruangan Sekolah: <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={selectedRoomId}
                    onChange={(e) => setSelectedRoomId(e.target.value)}
                    className="w-full px-4 py-3 rounded-xl border border-slate-300 text-xs bg-white font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition shadow-2xs cursor-pointer"
                  >
                    <option value="">-- Klik di sini untuk memilih ruangan --</option>
                    {rooms.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.room_name} ({r.room_code}) &bull; {r.building || "Gedung Utama"} - {r.floor || "Lantai 1"}
                      </option>
                    ))}
                  </select>
                </div>

                {/* Kartu Pratinjau Detail Ruangan Terpilih */}
                {selectedRoom ? (
                  <div className="p-5 rounded-2xl bg-teal-50/70 border border-teal-200/90 shadow-2xs space-y-4 animate-in fade-in">
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-teal-200/80">
                      <div>
                        <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-teal-200/80 text-teal-950 border border-teal-300">
                          {selectedRoom.room_code}
                        </span>
                        <h4 className="text-base font-bold text-slate-900 mt-1.5">
                          {selectedRoom.room_name}
                        </h4>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-teal-900">
                        <span className="bg-white/80 px-3 py-1.5 rounded-xl border border-teal-200 shadow-2xs font-semibold">
                          <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-600 mr-1.5" />
                          {selectedRoom.total_units || 0} Unit Terdaftar ({selectedRoom.item_types_count || 0} jenis)
                        </span>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs text-slate-700">
                      <div className="bg-white p-3 rounded-xl border border-teal-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Lokasi Gedung</span>
                        <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faBuilding} className="text-teal-600 text-xs" />
                          <span>{selectedRoom.building || "Gedung Utama"}</span>
                        </div>
                        <span className="text-[11px] text-slate-500 block pl-4">{selectedRoom.floor || "Lantai 1"}</span>
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-teal-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Penanggung Jawab (PIC)</span>
                        <div className="font-bold text-slate-900 mt-0.5 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faUserTie} className="text-teal-600 text-xs" />
                          <span>{selectedRoom.pic_name || "Belum Ditentukan"}</span>
                        </div>
                        {selectedRoom.pic_nip && (
                          <span className="text-[10px] text-slate-500 font-mono block pl-4">NIP: {selectedRoom.pic_nip}</span>
                        )}
                      </div>

                      <div className="bg-white p-3 rounded-xl border border-teal-100 shadow-2xs">
                        <span className="text-[10px] text-slate-400 block font-semibold uppercase">Kapasitas Ruangan</span>
                        <div className="font-bold text-slate-900 mt-0.5">
                          {selectedRoom.capacity || 36} Orang / Siswa
                        </div>
                        <span className="text-[10px] text-slate-500 block mt-0.5">
                          {selectedRoom.description ? selectedRoom.description.slice(0, 30) + "..." : "Standar Kelas"}
                        </span>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="p-8 text-center bg-slate-50 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400">
                    <p className="text-xs">
                      Pilih ruangan dari dropdown di atas untuk melihat detail ruangan dan melanjutkan ke pengisian barang.
                    </p>
                  </div>
                )}

                {/* Tombol Lanjut ke Step 2 */}
                <div className="pt-4 flex items-center justify-end">
                  <button
                    type="button"
                    onClick={handleProceedToStep2}
                    disabled={!selectedRoomId}
                    className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-sm transition cursor-pointer active:scale-95 disabled:cursor-not-allowed"
                  >
                    <span>Lanjut ke Input Barang</span>
                    <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </button>
                </div>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* LANGKAH 2: FORM INPUT DETAIL BARANG & FOTO (AUTO-COMPRESS) */}
        {/* ========================================================================= */}
        {currentStep === 2 && selectedRoom && (
          <form
            onSubmit={handleSubmitItem}
            className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-6 animate-in fade-in duration-200"
          >
            {/* Ruangan Terpilih Sticky Banner */}
            <div className="p-4 rounded-xl bg-teal-50 border border-teal-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-xl bg-teal-600 text-white flex items-center justify-center text-base shrink-0 shadow-2xs">
                  <FontAwesomeIcon icon={faDoorOpen} />
                </div>
                <div>
                  <span className="text-[10px] uppercase font-bold text-teal-800 tracking-wider">
                    Ruangan Sasaran Input Barang:
                  </span>
                  <h4 className="font-bold text-slate-900 text-sm">
                    {selectedRoom.room_name} <span className="font-mono text-teal-700 font-bold">({selectedRoom.room_code})</span>
                  </h4>
                  <p className="text-[11px] text-slate-500">
                    {selectedRoom.building} &bull; {selectedRoom.floor} &bull; PIC: {selectedRoom.pic_name || "Belum ada PIC"}
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="self-start sm:self-auto px-3 py-1.5 rounded-lg bg-white hover:bg-slate-100 text-teal-800 border border-teal-200 font-bold text-xs transition cursor-pointer shadow-2xs"
              >
                Ganti Ruangan
              </button>
            </div>

            {/* SEKSI A: IDENTITAS & RINCIAN BARANG */}
            <div className="space-y-4">
              <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider pb-2 border-b border-slate-100">
                Informasi Barang / Aset
              </h4>

              {/* Baris 1: Kode Barang (Opsional/Otomatis) & Nama Barang */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Kode Barang (Opsional)
                  </label>
                  <input
                    type="text"
                    value={formData.item_code}
                    onChange={(e) => setFormData({ ...formData, item_code: e.target.value.toUpperCase() })}
                    placeholder="Kosong = INV/R-XXX/..."
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Nama Barang / Aset <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={formData.name}
                    onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                    placeholder="Contoh: Meja Guru, Kursi Siswa, Proyektor Epson, AC Daikin 1 PK"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-semibold"
                  />
                </div>
              </div>

              {/* Baris 2: Kategori & Merk */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Kategori Barang <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.category_id}
                    onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                    required
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-teal-500 outline-none transition"
                  >
                    <option value="">Pilih Kategori</option>
                    {categories.map((c) => (
                      <option key={c.id} value={c.id}>{c.category_name}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Merk / Model / Spesifikasi
                  </label>
                  <input
                    type="text"
                    value={formData.brand_type}
                    onChange={(e) => setFormData({ ...formData, brand_type: e.target.value })}
                    placeholder="Contoh: Daikin 1 PK, Kayu Jati, Asus VivoBook"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>
              </div>

              {/* Baris 3: Nomor Seri & Kondisi */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Nomor Seri Fisik (Serial Number Pabrik)
                  </label>
                  <input
                    type="text"
                    value={formData.serial_number}
                    onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                    placeholder="S/N pada stiker barang pabrik (opsional)"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Kondisi Fisik Barang <span className="text-rose-500">*</span>
                  </label>
                  <select
                    value={formData.condition}
                    onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold outline-none"
                  >
                    <option value="Baik">Baik (Layak Digunakan)</option>
                    <option value="Rusak Ringan">Rusak Ringan (Perlu Perbaikan Kecil)</option>
                    <option value="Rusak Berat">Rusak Berat (Tidak Dapat Digunakan)</option>
                  </select>
                </div>
              </div>

              {/* Baris 4: Jumlah, Satuan & Harga */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">
                    Jumlah Fisik di Ruang <span className="text-rose-500">*</span>
                  </label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={formData.quantity}
                    onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none font-bold"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">Satuan</label>
                  <input
                    type="text"
                    value={formData.unit}
                    onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                    placeholder="Unit / Buah / Set / Pcs"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">Harga Satuan (Rp)</label>
                  <div className="relative">
                    <span className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs pointer-events-none">
                      Rp
                    </span>
                    <input
                      type="text"
                      inputMode="numeric"
                      value={formData.price_per_unit > 0 ? formData.price_per_unit.toLocaleString("id-ID") : ""}
                      onChange={(e) => {
                        const raw = e.target.value.replace(/\D/g, "");
                        setFormData({ ...formData, price_per_unit: raw ? parseInt(raw, 10) : 0 });
                      }}
                      placeholder="0"
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none font-mono font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>

              {/* Baris 5: Sumber Dana & Tahun Pengadaan */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">Sumber Perolehan / Dana</label>
                  <select
                    value={formData.source_fund}
                    onChange={(e) => setFormData({ ...formData, source_fund: e.target.value })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                  >
                    <option value="Dana BOS Reguler">Dana BOS Reguler</option>
                    <option value="Dana BOS Kinerja">Dana BOS Kinerja</option>
                    <option value="Komite / Sumbangan">Komite / Sumbangan</option>
                    <option value="Bantuan Pemerintah / DAK">Bantuan Pemerintah / DAK</option>
                    <option value="Hibah / CSR">Hibah / CSR</option>
                    <option value="APBD / Yayasan">APBD / Yayasan</option>
                  </select>
                </div>
                <div>
                  <label className="block font-bold text-slate-700 text-xs mb-1">Tahun Pengadaan</label>
                  <input
                    type="number"
                    value={formData.acquisition_year}
                    onChange={(e) => setFormData({ ...formData, acquisition_year: parseInt(e.target.value) || 2026 })}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>
              </div>

              {/* Catatan Tambahan */}
              <div>
                <label className="block font-bold text-slate-700 text-xs mb-1">Catatan Tambahan</label>
                <textarea
                  rows={2}
                  value={formData.notes}
                  onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                  placeholder="Keterangan spesifikasi tambahan, nomor invoice, atau histori pengadaan..."
                  className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                />
              </div>
            </div>

            {/* SEKSI B: UPLOAD FOTO FISIK BARANG (AUTO-COMPRESS) - DITARUH PALING AKHIR */}
            <div className="p-4 sm:p-5 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3">
              <div className="flex items-center justify-between">
                <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faCamera} className="text-teal-600" />
                  <span>Foto Fisik Barang (Auto-Compress)</span>
                </label>
                <span className="text-[10px] text-teal-700 font-bold bg-teal-50 px-2.5 py-0.5 rounded-md border border-teal-200 shadow-2xs">
                  Auto Compress
                </span>
              </div>

              {photoPreview ? (
                <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3.5 rounded-xl border border-slate-200 shadow-2xs">
                  <div className="relative w-32 h-32 rounded-xl overflow-hidden border border-slate-200 shadow-2xs shrink-0 group">
                    <img
                      src={photoPreview}
                      alt="Foto Barang"
                      className="w-full h-full object-cover"
                    />
                    <div
                      onClick={() => setLightboxUrl(photoPreview)}
                      className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer text-xs"
                      title="Perbesar Foto"
                    >
                      <FontAwesomeIcon icon={faEye} />
                    </div>
                  </div>

                  <div className="flex-1 space-y-2 text-xs text-slate-600 w-full">
                    <p className="font-bold text-slate-900 flex items-center gap-1.5 text-emerald-600">
                      <FontAwesomeIcon icon={faCircleCheck} />
                      <span>Foto Berhasil Diunggah & Dikompresi</span>
                    </p>

                    {photoCompressionInfo && (
                      <div className="p-2.5 rounded-xl bg-teal-50 text-[11px] text-teal-900 border border-teal-200/80 space-y-1">
                        <div className="flex justify-between">
                          <span>Ukuran Asli Kamera:</span>
                          <strong className="text-slate-600">{formatBytes(photoCompressionInfo.originalSize)}</strong>
                        </div>
                        <div className="flex justify-between">
                          <span>Setelah Kompresi Otomatis:</span>
                          <strong className="text-emerald-700">{formatBytes(photoCompressionInfo.compressedSize)}</strong>
                        </div>
                        <p className="text-[10px] text-emerald-700 font-bold pt-0.5">
                          Hemat {photoCompressionInfo.savedPercent}% memori penyimpanan!
                        </p>
                      </div>
                    )}

                    <div className="flex items-center gap-2 pt-1">
                      <button
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                      >
                        Ganti Foto
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition cursor-pointer"
                      >
                        Hapus Foto
                      </button>
                    </div>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="p-6 border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl bg-white text-center cursor-pointer transition group"
                >
                  {isCompressing ? (
                    <div className="py-2 text-teal-600 flex flex-col items-center">
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin text-2xl mb-1.5" />
                      <span className="font-semibold text-xs">Sedang Mengompresi Foto Otomatis...</span>
                    </div>
                  ) : (
                    <div className="flex flex-col items-center text-slate-500 group-hover:text-teal-600 transition">
                      <div className="w-11 h-11 rounded-xl bg-slate-100 group-hover:bg-teal-50 flex items-center justify-center text-lg mb-2 transition">
                        <FontAwesomeIcon icon={faCloudArrowUp} />
                      </div>
                      <p className="font-bold text-xs text-slate-700 group-hover:text-teal-700">
                        Klik untuk Ambil dari Kamera HP atau Upload File Foto
                      </p>
                      <p className="text-[10px] text-slate-400 mt-0.5 max-w-sm">
                        Foto otomatis dikompresi (max 1200px) sehingga hemat memori dan cepat saat discan QR code di pintu.
                      </p>
                    </div>
                  )}
                </div>
              )}

              <input
                type="file"
                ref={fileInputRef}
                onChange={handlePhotoUpload}
                accept="image/*"
                className="hidden"
              />
            </div>

            {/* Tombol Aksi Step 2 */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
              <button
                type="button"
                onClick={() => setCurrentStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold text-xs hover:bg-slate-100 transition cursor-pointer"
              >
                <FontAwesomeIcon icon={faArrowLeft} />
                <span>Kembali ke Pilih Ruangan</span>
              </button>

              <button
                type="submit"
                disabled={isSubmitting}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition cursor-pointer active:scale-95 disabled:opacity-50"
              >
                {isSubmitting ? (
                  <>
                    <FontAwesomeIcon icon={faSpinner} className="animate-spin text-xs" />
                    <span>Menyimpan Barang...</span>
                  </>
                ) : (
                  <>
                    <span>Simpan Barang & Lanjut</span>
                    <FontAwesomeIcon icon={faArrowRight} className="text-xs" />
                  </>
                )}
              </button>
            </div>
          </form>
        )}

        {/* ========================================================================= */}
        {/* LANGKAH 3: KONFIRMASI & CETAK KIR */}
        {/* ========================================================================= */}
        {currentStep === 3 && savedResult && (
          <div className="bg-white rounded-2xl p-6 sm:p-8 border border-slate-200/90 shadow-2xs space-y-6 animate-in fade-in duration-200">
            {/* Celebration Header */}
            <div className="text-center py-4">
              <div className="w-16 h-16 rounded-3xl bg-emerald-50 border border-emerald-200 text-emerald-600 flex items-center justify-center text-3xl mx-auto mb-3 shadow-2xs">
                <FontAwesomeIcon icon={faCircleCheck} />
              </div>
              <h3 className="text-xl font-black text-slate-900 tracking-tight">
                Barang Berhasil Dicatat ke Ruangan!
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-md mx-auto">
                Barang resmi terdaftar dalam Kartu Inventaris Ruang (KIR) untuk <strong>{savedResult.room_name}</strong>.
              </p>
            </div>

            {/* Ringkasan Barang yang Baru Saja Disimpan */}
            <div className="p-5 rounded-2xl bg-slate-50 border border-slate-200 flex flex-col sm:flex-row items-center gap-5">
              {/* Foto Barang atau QR Code */}
              {savedResult.photo ? (
                <div
                  onClick={() => setLightboxUrl(savedResult.photo)}
                  className="relative w-28 h-28 rounded-xl overflow-hidden border border-slate-200 shadow-2xs shrink-0 cursor-pointer group"
                  title="Klik untuk perbesar foto"
                >
                  <img
                    src={savedResult.photo}
                    alt={savedResult.name}
                    className="w-full h-full object-cover group-hover:scale-105 transition"
                  />
                  <div className="absolute inset-0 bg-black/30 flex items-center justify-center text-white text-xs opacity-0 group-hover:opacity-100 transition">
                    <FontAwesomeIcon icon={faEye} />
                  </div>
                </div>
              ) : (
                <div className="w-28 h-28 rounded-xl bg-white border border-slate-200 flex items-center justify-center text-teal-600 text-3xl shadow-2xs shrink-0">
                  <FontAwesomeIcon icon={faBoxesStacked} />
                </div>
              )}

              <div className="flex-1 space-y-2 text-xs text-slate-700 text-center sm:text-left">
                <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200">
                  {savedResult.item_code}
                </span>
                <h4 className="text-base font-bold text-slate-900">
                  {savedResult.name}
                </h4>
                <div className="flex flex-wrap items-center justify-center sm:justify-start gap-3 text-[11px] text-slate-500">
                  <span>Lokasi: <strong className="text-slate-800">{savedResult.room_name}</strong></span>
                  <span>&bull;</span>
                  <span>Jumlah: <strong className="text-slate-800">{savedResult.quantity} {savedResult.unit}</strong></span>
                  <span>&bull;</span>
                  <span>
                    Kondisi:{" "}
                    <strong
                      className={
                        savedResult.condition.toLowerCase().includes("berat")
                          ? "text-rose-700 font-extrabold"
                          : savedResult.condition.toLowerCase().includes("ringan") || savedResult.condition.toLowerCase().includes("sedang")
                          ? "text-amber-700 font-extrabold"
                          : "text-emerald-700 font-extrabold"
                      }
                    >
                      {savedResult.condition.toLowerCase().includes("berat") ? "🔴 " : savedResult.condition.toLowerCase().includes("ringan") || savedResult.condition.toLowerCase().includes("sedang") ? "🟡 " : "🟢 "}
                      {savedResult.condition}
                    </strong>
                  </span>
                </div>
              </div>

              {/* QR Code Stiker Action */}
              {savedResult.qr_data_url && (
                <div className="flex flex-col items-center gap-2 p-3 bg-white rounded-xl border border-slate-200 shrink-0 shadow-2xs">
                  <img src={savedResult.qr_data_url} alt="QR Code" className="w-20 h-20 object-contain" />
                  <button
                    type="button"
                    onClick={downloadQrSticker}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-[10px] font-bold transition cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faDownload} className="text-teal-400" />
                    <span>Stiker QR</span>
                  </button>
                </div>
              )}
            </div>

            {/* Tombol Opsi Lanjutan */}
            <div className="pt-2 grid grid-cols-1 sm:grid-cols-3 gap-3">
              {/* Opsi 1: Input Barang Lain di Ruangan yang Sama */}
              <button
                type="button"
                onClick={handleAddAnotherInSameRoom}
                className="w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-2 cursor-pointer active:scale-98"
              >
                <FontAwesomeIcon icon={faPlus} />
                <span>+ Input Barang Lain di Ruangan Ini</span>
              </button>

              {/* Opsi 2: Ganti Ruangan Lain */}
              <button
                type="button"
                onClick={handleChangeRoom}
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <FontAwesomeIcon icon={faRotateRight} />
                <span>Pilih Ruangan Lain</span>
              </button>

              {/* Opsi 3: Kembali ke Daftar Barang */}
              <Link
                href="/barang"
                className="w-full py-2.5 px-4 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-slate-700 font-bold text-xs transition flex items-center justify-center gap-2 cursor-pointer"
              >
                <FontAwesomeIcon icon={faBoxesStacked} />
                <span>Kembali ke Daftar Inventaris</span>
              </Link>
            </div>
          </div>
        )}

        {/* LIGHTBOX PREVIEW FOTO RESOLUSI PENUH */}
        {lightboxUrl && (
          <div
            onClick={() => setLightboxUrl(null)}
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs cursor-pointer animate-in fade-in"
          >
            <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden bg-slate-900 shadow-2xl border border-slate-700">
              <button
                type="button"
                onClick={() => setLightboxUrl(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition cursor-pointer z-10"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
              <img
                src={lightboxUrl}
                alt="Foto Aset"
                className="max-w-full max-h-[85vh] object-contain"
              />
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

export default function InputBarangWizardPage() {
  return (
    <React.Suspense
      fallback={
        <DashboardShell>
          <div className="p-12 text-center text-slate-500 text-sm">
            Memuat Formulir Inventaris Ruangan...
          </div>
        </DashboardShell>
      }
    >
      <InputBarangWizardContent />
    </React.Suspense>
  );
}
