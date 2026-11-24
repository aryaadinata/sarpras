"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBoxesStacked,
  faPlus,
  faMagnifyingGlass,
  faDoorOpen,
  faMobileScreen,
  faTree,
  faWarehouse,
  faPenToSquare,
  faTrashCan,
  faQrcode,
  faArrowsUpDown,
  faDownload,
  faXmark,
  faCamera,
  faCloudArrowUp,
  faImage,
  faBuilding,
  faUserTie,
  faCheckCircle,
  faSpinner,
  faRotateRight,
  faEye,
  faPrint,
  faListCheck,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

// Fungsi Kompresi Foto Otomatis Menggunakan HTML5 Canvas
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

// Helper: Penentuan Gaya Warna & Badge Visual Berdasarkan Kondisi Barang
function getConditionStyle(conditionStr?: string) {
  const cond = (conditionStr || "Baik").toLowerCase();
  if (cond.includes("berat")) {
    return {
      label: "RUSAK BERAT",
      shortLabel: "RB",
      colorName: "rose",
      badgeBg: "#fff1f2",     // rose-50
      badgeBorder: "#f43f5e", // rose-500
      badgeText: "#9f1239",   // rose-800
      borderDashed: "#e11d48",// rose-600
      accentBar: "#e11d48",
      dotEmoji: "🔴",
    };
  }
  if (cond.includes("ringan") || cond.includes("sedang")) {
    return {
      label: "RUSAK RINGAN",
      shortLabel: "RR",
      colorName: "amber",
      badgeBg: "#fffbeb",     // amber-50
      badgeBorder: "#f59e0b", // amber-500
      badgeText: "#92400e",   // amber-800
      borderDashed: "#d97706",// amber-600
      accentBar: "#d97706",
      dotEmoji: "🟡",
    };
  }
  return {
    label: "BAIK",
    shortLabel: "B",
    colorName: "emerald",
    badgeBg: "#ecfdf5",     // emerald-50
    badgeBorder: "#10b981", // emerald-500
    badgeText: "#065f46",   // emerald-800
    borderDashed: "#059669",// emerald-600
    accentBar: "#059669",
    dotEmoji: "🟢",
  };
}

export default function BarangInventarisPage() {
  const searchParams = useSearchParams();
  const { settings } = useSarpras();

  const [items, setItems] = useState<any[]>([]);
  const [rooms, setRooms] = useState<any[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [activeTab, setActiveTab] = useState<string>("all"); // 'all', 'room', 'mobile', 'outdoor', 'warehouse'
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedCondition, setSelectedCondition] = useState<string>("all");
  const [selectedRoom, setSelectedRoom] = useState<string>("");

  // Modal Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
    const [keepRoomAfterSave, setKeepRoomAfterSave] = useState(true);

  // Photo Upload & Auto-compress States
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [photoCompressionInfo, setPhotoCompressionInfo] = useState<{
    originalSize: number;
    compressedSize: number;
    savedPercent: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lightbox Preview Foto
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const [formData, setFormData] = useState({
    item_code: "",
    name: "",
    category_id: "",
    placement_type: "room",
    room_id: "",
    outdoor_location: "",
    holder_name: "",
    holder_contact: "",
    brand_type: "",
    serial_number: "",
    source_fund: "Dana BOS",
    acquisition_year: new Date().getFullYear(),
    price_per_unit: 0,
    quantity: 1,
    unit: "Unit",
    condition: "Baik",
    notes: "",
    photo: "",
  });

  // Modal Mutasi Lokasi
  const [isMoveModalOpen, setIsMoveModalOpen] = useState(false);
  const [movingItem, setMovingItem] = useState<any | null>(null);
  const [moveData, setMoveData] = useState({
    to_placement_type: "room",
    to_room_id: "",
    to_outdoor_location: "",
    to_holder: "",
    reason: "",
  });

  // Modal Label Stiker QR
  const [selectedQrItem, setSelectedQrItem] = useState<any | null>(null);
  const [itemQrDataUrl, setItemQrDataUrl] = useState<string>("");

  // Modal Download / Cetak Semua QR Barang di Satu Ruangan (A4)
  const [isBulkItemQrOpen, setIsBulkItemQrOpen] = useState(false);
  const [bulkItemQrMap, setBulkItemQrMap] = useState<Record<number, string>>({});
  const [bulkItemLoading, setBulkItemLoading] = useState(false);
  const [downloadingItemA4, setDownloadingItemA4] = useState(false);
  const [itemsPerA4, setItemsPerA4] = useState<number>(9); // 9 (3x3) default, 12 (3x4), atau 6 (2x3)
  const [bulkPrintMode, setBulkPrintMode] = useState<"item" | "unit">("item"); // 'item' = 1 per jenis barang, 'unit' = per unit fisik (sesuai Qty)

  const fetchItems = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("placement_type", "room");
            if (selectedCategory !== "all") params.append("category_id", selectedCategory);
      if (selectedCondition !== "all") params.append("condition", selectedCondition);
      if (selectedRoom !== "all") params.append("room_id", selectedRoom);
      if (search) params.append("q", search);

      let res: Response;
      try {
        res = await fetch(`/api/backend/api/sarpras/items?${params.toString()}`);
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch(`http://127.0.0.1:5000/api/sarpras/items?${params.toString()}`);
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setItems(json.items);
        }
      }
    } catch (e) {
      console.error("Gagal mengambil data barang:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchMasterData = async () => {
    try {
      // Rooms
      const rRes = await fetch("/api/backend/api/sarpras/rooms").catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/rooms")
      );
      if (rRes.ok) {
        const rJson = await rRes.json();
        if (rJson.success) setRooms(rJson.rooms);
      }

      // Categories
      const cRes = await fetch("/api/backend/api/sarpras/categories").catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/categories")
      );
      if (cRes.ok) {
        const cJson = await cRes.json();
        if (cJson.success) setCategories(cJson.categories);
      }
    } catch {}
  };

  useEffect(() => {
    fetchMasterData();
  }, []);

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedCondition, selectedRoom, search]);

  // Handle URL Query Params (misal dialihkan dari halaman Ruangan: /barang?roomId=1&openAdd=true)
  useEffect(() => {
    const rId = searchParams.get("roomId");
    const openAdd = searchParams.get("openAdd");
    const action = searchParams.get("action");

    if (rId) {
      setSelectedRoom(rId);
    }

    if (openAdd === "true" || action === "create") {
      handleOpenCreate(rId || undefined);
    }
  }, [searchParams, rooms]);

  const handleOpenCreate = (targetRoomId?: string) => {
    setEditingItem(null);
        setPhotoPreview("");
    setPhotoCompressionInfo(null);

    // Jika ada targetRoomId atau selectedRoom spesifik, gunakan ruangan tersebut
    const initialRoomId = targetRoomId || (selectedRoom !== "all" ? selectedRoom : "");

    if (!initialRoomId) {
      Swal.fire({
        icon: "info",
        title: "Pilih Ruangan Terlebih Dahulu",
        text: "Silakan pilih salah satu ruangan pada dropdown di atas tabel sebelum menambahkan inventaris barang.",
        confirmButtonColor: "#103057",
        confirmButtonText: "Paham",
      });
      return;
    }

    setFormData({
      item_code: "",
      name: "",
      category_id: categories[0]?.id ? String(categories[0].id) : "",
      placement_type: "room",
      room_id: initialRoomId,
      outdoor_location: "",
      holder_name: "",
      holder_contact: "",
      brand_type: "",
      serial_number: "",
      source_fund: "Dana BOS",
      acquisition_year: new Date().getFullYear(),
      price_per_unit: 0,
      quantity: 1,
      unit: "Unit",
      condition: "Baik",
      notes: "",
      photo: "",
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (it: any) => {
    setEditingItem(it);
        setPhotoPreview(it.photo || "");
    setPhotoCompressionInfo(null);

    setFormData({
      item_code: it.item_code,
      name: it.name,
      category_id: it.category_id ? String(it.category_id) : "",
      placement_type: it.placement_type || "room",
      room_id: it.room_id ? String(it.room_id) : "",
      outdoor_location: it.outdoor_location || "",
      holder_name: it.holder_name || "",
      holder_contact: it.holder_contact || "",
      brand_type: it.brand_type || "",
      serial_number: it.serial_number || "",
      source_fund: it.source_fund || "Dana BOS",
      acquisition_year: it.acquisition_year || new Date().getFullYear(),
      price_per_unit: it.price_per_unit || 0,
      quantity: it.quantity || 1,
      unit: it.unit || "Unit",
      condition: it.condition || "Baik",
      notes: it.notes || "",
      photo: it.photo || "",
    });
    setIsModalOpen(true);
  };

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
      // Kompres otomatis resolusi dan ukuran berkas via Canvas
      const comp = await compressImage(file, 1200, 1200, 0.78);
      const savedPercent = Math.max(0, Math.round(((comp.originalSize - comp.compressedSize) / comp.originalSize) * 100));

      setPhotoPreview(comp.dataUrl);
      setPhotoCompressionInfo({
        originalSize: comp.originalSize,
        compressedSize: comp.compressedSize,
        savedPercent,
      });

      // Unggah ke backend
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

  // Handle Simpan Barang
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.room_id) {
      Swal.fire({
        icon: "warning",
        title: "Ruangan Belum Dipilih",
        text: "Silakan pilih ruangan target terlebih dahulu sebelum menyimpan barang.",
      });
      return;
    }

    try {
      const url = editingItem
        ? `/api/backend/api/sarpras/items/${editingItem.id}`
        : "/api/backend/api/sarpras/items";
      const method = editingItem ? "PUT" : "POST";

      const payload = {
        ...formData,
        placement_type: "room",
        category_id: formData.category_id ? Number(formData.category_id) : null,
        room_id: formData.room_id ? Number(formData.room_id) : null,
        price_per_unit: Number(formData.price_per_unit),
        quantity: Number(formData.quantity),
        acquisition_year: Number(formData.acquisition_year),
      };

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (json.success) {
        fetchItems();

        // Jika mode tambah dan user mencentang 'Tetap di ruangan ini untuk input barang berikutnya'
        if (!editingItem && keepRoomAfterSave) {
          Swal.fire({
            icon: "success",
            title: "Tersimpan!",
            text: `Barang berhasil dicatat ke ruangan. Silakan input barang berikutnya di ruangan yang sama.`,
            timer: 2000,
            showConfirmButton: false,
          });

          // Reset hanya isian barang, PERTAHANKAN room_id yang sama!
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
        } else {
          Swal.fire({
            icon: "success",
            title: "Berhasil",
            text: json.message,
            timer: 1500,
            showConfirmButton: false,
          });
          setIsModalOpen(false);
        }
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi ke server gagal" });
    }
  };

  const handleOpenMove = (it: any) => {
    setMovingItem(it);
    setMoveData({
      to_placement_type: it.placement_type || "room",
      to_room_id: it.room_id ? String(it.room_id) : (rooms[0]?.id ? String(rooms[0].id) : ""),
      to_outdoor_location: it.outdoor_location || "",
      to_holder: it.holder_name || "",
      reason: "",
    });
    setIsMoveModalOpen(true);
  };

  const handleSaveMove = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!movingItem) return;
    try {
      const payload = {
        to_placement_type: moveData.to_placement_type,
        to_room_id: moveData.to_placement_type === "room" && moveData.to_room_id ? Number(moveData.to_room_id) : null,
        to_outdoor_location: moveData.to_outdoor_location,
        to_holder: moveData.to_holder,
        reason: moveData.reason,
      };

      const res = await fetch(`/api/backend/api/sarpras/items/${movingItem.id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (json.success) {
        Swal.fire({ icon: "success", title: "Mutasi Berhasil", text: json.message, timer: 1500, showConfirmButton: false });
        setIsMoveModalOpen(false);
        fetchItems();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
    }
  };

  const handleDeleteItem = (it: any) => {
    Swal.fire({
      title: "Hapus Barang?",
      text: `Apakah Anda yakin ingin menghapus aset "${it.name}" (${it.item_code})?`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await fetch(`/api/backend/api/sarpras/items/${it.id}`, { method: "DELETE" });
          const json = await res.json();
          if (json.success) {
            Swal.fire({ icon: "success", title: "Terhapus", text: json.message, timer: 1500, showConfirmButton: false });
            fetchItems();
          } else {
            Swal.fire({ icon: "error", title: "Gagal", text: json.message });
          }
        } catch {
          Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
        }
      }
    });
  };

  // Helper: Render Stiker QR Barang Lengkap (termasuk Nama Barang, Ruangan & Warna Kondisi) ke Canvas PNG
  const renderItemStickerToDataUrl = async (it: any): Promise<string> => {
    const baseUrl = settings?.qr_base_url || window.location.origin || "http://localhost:3003";
    const scanUrl = `${baseUrl}/scan/item/${it.qr_code_hash || it.item_code}`;
    const rawQrDataUrl = await QRCode.toDataURL(scanUrl, {
      width: 420,
      margin: 1,
      color: { dark: "#103057", light: "#ffffff" },
    });

    const canvas = document.createElement("canvas");
    const width = 560;
    const height = 720;
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawQrDataUrl;

    const style = getConditionStyle(it.condition);

    // Background Putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);

    // Border Luar Putus-putus Sesuai Warna Kondisi (Hijau = Baik, Kuning = Rusak Ringan, Merah = Rusak Berat)
    ctx.strokeStyle = style.borderDashed;
    ctx.lineWidth = 5;
    ctx.setLineDash([14, 8]);
    ctx.strokeRect(14, 14, width - 28, height - 28);
    ctx.setLineDash([]);

    // Header Top Accent Ribbon Sesuai Warna Kondisi
    ctx.fillStyle = style.accentBar;
    ctx.fillRect(16, 16, width - 32, 8);

    // Header Sekolah
    ctx.fillStyle = "#103057";
    ctx.textAlign = "center";
    ctx.font = "bold 20px Arial, sans-serif";
    const schoolName = (settings?.school_name || "INVENTARIS SEKOLAH").toUpperCase();
    ctx.fillText(schoolName, width / 2, 54, width - 60);

    // Sub-header Ruangan
    const roomLabel = (it.room_name || activeFilterRoom?.room_name || "ASET SARPRAS").toUpperCase();
    ctx.fillStyle = "#64748b";
    ctx.font = "bold 14px Arial, sans-serif";
    ctx.fillText(`RUANG: ${roomLabel}`, width / 2, 78, width - 60);

    // Garis Pemisah Header
    ctx.strokeStyle = "#e2e8f0";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(40, 94);
    ctx.lineTo(width - 40, 94);
    ctx.stroke();

    // Nama Barang (Menonjol di Atas QR)
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 24px Arial, sans-serif";
    const itemName = (it.name || "BARANG INVENTARIS").toUpperCase();
    if (itemName.length > 26) {
      const words = itemName.split(" ");
      let line1 = "";
      let line2 = "";
      for (const w of words) {
        if ((line1 + " " + w).trim().length <= 24) {
          line1 = (line1 + " " + w).trim();
        } else {
          line2 = (line2 + " " + w).trim();
        }
      }
      ctx.fillText(line1, width / 2, 130, width - 50);
      ctx.fillText(line2.slice(0, 28), width / 2, 158, width - 50);
    } else {
      ctx.fillText(itemName, width / 2, 145, width - 50);
    }

    // Gambar QR Code di Tengah
    const qrImg = new Image();
    await new Promise<void>((resolve, reject) => {
      qrImg.onload = () => resolve();
      qrImg.onerror = (err) => reject(err);
      qrImg.src = rawQrDataUrl;
    });
    const qrSize = 310;
    const qrX = (width - qrSize) / 2;
    const qrY = 175;
    ctx.drawImage(qrImg, qrX, qrY, qrSize, qrSize);

    // Badge Kode Barang
    const pillW = Math.min(width - 70, Math.max(260, String(it.item_code || "").length * 16 + 44));
    const pillH = 40;
    const pillX = (width - pillW) / 2;
    const pillY = 502;
    ctx.fillStyle = "#F0F8FD";
    ctx.strokeStyle = "#B9DFF6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(pillX, pillY, pillW, pillH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#103057";
    ctx.font = "bold 20px 'Courier New', monospace";
    ctx.fillText(it.item_code || "-", width / 2, pillY + 27, pillW - 20);

    // Info Merk & Spesifikasi / Penomoran Fisik
    ctx.fillStyle = "#334155";
    ctx.font = "bold 15px Arial, sans-serif";
    const unitText = it.unitIndex
      ? `Unit Fisik #${it.unitIndex} dari ${it.totalQty}`
      : `${it.quantity || 1} ${it.unit || "Unit"}`;
    const specText = `${it.brand_type || it.category_name || "Aset Sekolah"} • ${unitText}`;
    ctx.fillText(specText, width / 2, 562, width - 60);

    // KOTAK BADGE KONDISI MENONJOL (Visual Color Coded)
    const condBadgeW = width - 80;
    const condBadgeH = 42;
    const condBadgeX = 40;
    const condBadgeY = 584;

    ctx.fillStyle = style.badgeBg;
    ctx.strokeStyle = style.badgeBorder;
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.roundRect(condBadgeX, condBadgeY, condBadgeW, condBadgeH, 8);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = style.badgeText;
    ctx.font = "900 16px Arial, sans-serif";
    const condFullText = `${style.dotEmoji} KONDISI: ${style.label}`;
    ctx.fillText(condFullText, width / 2, condBadgeY + 27, condBadgeW - 20);

    // Info Tahun & Sumber Dana
    ctx.fillStyle = "#64748b";
    ctx.font = "13px Arial, sans-serif";
    ctx.fillText(
      `Thn ${it.acquisition_year || "-"} • Sumber: ${it.source_fund || "Dana BOS"}`,
      width / 2,
      652,
      width - 60
    );

    // Footer Petunjuk Scan
    ctx.fillStyle = "#94a3b8";
    ctx.font = "italic 12px Arial, sans-serif";
    ctx.fillText("Scan QR untuk melihat riwayat & detail aset digital", width / 2, 684, width - 60);

    return canvas.toDataURL("image/png");
  };

  const handleShowItemQr = async (it: any) => {
    setSelectedQrItem(it);
    setItemQrDataUrl("");
    try {
      const stickerUrl = await renderItemStickerToDataUrl(it);
      setItemQrDataUrl(stickerUrl);
    } catch (e) {
      console.error("Gagal generate QR barang:", e);
    }
  };

  const downloadItemQr = () => {
    if (!itemQrDataUrl || !selectedQrItem) return;
    const safeName = (selectedQrItem.name || "BARANG")
      .replace(/[^a-zA-Z0-9_-]/g, "_")
      .replace(/_+/g, "_");
    const safeCode = (selectedQrItem.item_code || "KODE").replace(/\//g, "-");
    const link = document.createElement("a");
    link.href = itemQrDataUrl;
    link.download = `QR_BARANG_${safeCode}_${safeName}.png`;
    link.click();
  };

  // Buka Modal Semua QR Barang di Ruangan (Ukuran Kertas A4)
  const handleOpenBulkItemQr = async () => {
    if (!selectedRoom || !activeFilterRoom) {
      Swal.fire({
        icon: "info",
        title: "Pilih Ruangan",
        text: "Silakan pilih ruangan terlebih dahulu.",
      });
      return;
    }
    if (items.length === 0) {
      Swal.fire({
        icon: "info",
        title: "Belum Ada Barang",
        text: `Belum ada data barang di ruangan ${activeFilterRoom.room_name} untuk dibuatkan QR Code.`,
      });
      return;
    }
    setIsBulkItemQrOpen(true);
    setBulkItemLoading(true);
    try {
      const baseUrl = settings?.qr_base_url || window.location.origin || "http://localhost:3003";
      const map: Record<number, string> = {};
      for (const it of items) {
        const scanUrl = `${baseUrl}/scan/item/${it.qr_code_hash || it.item_code}`;
        map[it.id] = await QRCode.toDataURL(scanUrl, {
          width: 300,
          margin: 1,
          color: { dark: "#103057", light: "#ffffff" },
        });
      }
      setBulkItemQrMap(map);
    } catch (e) {
      console.error("Gagal membuat QR massal barang:", e);
    } finally {
      setBulkItemLoading(false);
    }
  };

  // List barang yang akan dicetak (sesuai mode: 1 per item atau digandakan per unit fisik)
  const printableItems = useMemo(() => {
    if (bulkPrintMode === "item") {
      return items.map((it) => ({
        ...it,
        uniqueKey: `item_${it.id}`,
        unitIndex: null,
        totalQty: it.quantity || 1,
      }));
    }

    const expanded: any[] = [];
    items.forEach((it) => {
      const qty = Math.max(1, Number(it.quantity) || 1);
      for (let u = 1; u <= qty; u++) {
        expanded.push({
          ...it,
          uniqueKey: `item_${it.id}_unit_${u}`,
          unitIndex: u,
          totalQty: qty,
        });
      }
    });
    return expanded;
  }, [items, bulkPrintMode]);

  // Kelompokkan daftar barang menjadi per halaman A4
  const chunkedItemPages: any[][] = [];
  for (let i = 0; i < printableItems.length; i += itemsPerA4) {
    chunkedItemPages.push(printableItems.slice(i, i + itemsPerA4));
  }

  // Download Lembar A4 sebagai File Gambar PNG Resolusi Tinggi (Siap Cetak Kertas A4)
  const handleDownloadAllItemA4Images = async () => {
    if (chunkedItemPages.length === 0 || !activeFilterRoom) return;
    setDownloadingItemA4(true);
    try {
      const a4Width = 2480;
      const a4Height = 3508;
      const cols = 3;
      const rows = itemsPerA4 === 12 ? 4 : itemsPerA4 === 6 ? 2 : 3;
      const actualCols = itemsPerA4 === 6 ? 2 : cols;
      const actualRows = itemsPerA4 === 6 ? 3 : rows;

      const marginX = 90;
      const marginY = 120;
      const headerH = 110;
      const gapX = 36;
      const gapY = 36;

      const usableW = a4Width - marginX * 2;
      const usableH = a4Height - marginY * 2 - headerH;
      const cellW = Math.floor((usableW - gapX * (actualCols - 1)) / actualCols);
      const cellH = Math.floor((usableH - gapY * (actualRows - 1)) / actualRows);

      const schoolName = (settings?.school_name || "INVENTARIS SEKOLAH").toUpperCase();
      const roomTitle = `${activeFilterRoom.room_name} (${activeFilterRoom.room_code})`.toUpperCase();

      for (let pageIdx = 0; pageIdx < chunkedItemPages.length; pageIdx++) {
        const pageItems = chunkedItemPages[pageIdx];
        const canvas = document.createElement("canvas");
        canvas.width = a4Width;
        canvas.height = a4Height;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        // Background Kertas A4 Putih Bersih
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, a4Width, a4Height);

        // Header Lembar A4
        ctx.fillStyle = "#0f172a";
        ctx.textAlign = "left";
        ctx.font = "bold 34px Arial, sans-serif";
        ctx.fillText(
          `LEMBAR STIKER QR BARANG RUANGAN: ${roomTitle} - ${schoolName}`,
          marginX,
          marginY + 36,
          usableW - 420
        );

        ctx.fillStyle = "#64748b";
        ctx.font = "24px Arial, sans-serif";
        const modeDesc = bulkPrintMode === "unit" ? `(Dicetak Per Unit Fisik: Total ${printableItems.length} Stiker)` : `(1 Stiker / Jenis Aset: Total ${printableItems.length} Stiker)`;
        ctx.fillText(
          `Halaman ${pageIdx + 1} dari ${chunkedItemPages.length} • Kertas A4 (210 × 297 mm) • ${modeDesc}`,
          marginX,
          marginY + 76
        );

        // Garis Header
        ctx.strokeStyle = "#cbd5e1";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.moveTo(marginX, marginY + 95);
        ctx.lineTo(a4Width - marginX, marginY + 95);
        ctx.stroke();

        // Gambar setiap kartu QR Barang dalam grid
        for (let idx = 0; idx < pageItems.length; idx++) {
          const it = pageItems[idx];
          const col = idx % actualCols;
          const row = Math.floor(idx / actualCols);
          const x = marginX + col * (cellW + gapX);
          const y = marginY + headerH + row * (cellH + gapY);

          const style = getConditionStyle(it.condition);

          // Kotak Potong Putus-putus Berwarna Sesuai Kondisi
          ctx.fillStyle = "#ffffff";
          ctx.fillRect(x, y, cellW, cellH);
          ctx.strokeStyle = style.borderDashed;
          ctx.lineWidth = 5;
          ctx.setLineDash([16, 10]);
          ctx.strokeRect(x, y, cellW, cellH);
          ctx.setLineDash([]);

          // Top Accent Color Ribbon
          ctx.fillStyle = style.accentBar;
          ctx.fillRect(x + 3, y + 3, cellW - 6, 8);

          ctx.textAlign = "center";
          const centerX = x + cellW / 2;

          // Nama Sekolah
          ctx.fillStyle = "#103057";
          ctx.font = "bold 22px Arial, sans-serif";
          ctx.fillText(schoolName, centerX, y + 46, cellW - 40);

          // Sub-label Ruangan
          ctx.fillStyle = "#64748b";
          ctx.font = "bold 16px Arial, sans-serif";
          ctx.fillText(
            `RUANG: ${activeFilterRoom.room_name.toUpperCase()}`,
            centerX,
            y + 72,
            cellW - 40
          );

          // Garis Pembatas Kecil
          ctx.strokeStyle = "#e2e8f0";
          ctx.lineWidth = 2;
          ctx.beginPath();
          ctx.moveTo(x + 30, y + 88);
          ctx.lineTo(x + cellW - 30, y + 88);
          ctx.stroke();

          // Nama Barang
          ctx.fillStyle = "#0f172a";
          ctx.font = "900 26px Arial, sans-serif";
          const iName = (it.name || "BARANG").toUpperCase();
          ctx.fillText(iName, centerX, y + 126, cellW - 40);

          // Gambar QR Code
          const qrSrc = bulkItemQrMap[it.id];
          const qrSize = Math.min(cellW - 120, cellH - 330);
          const qrX = centerX - qrSize / 2;
          const qrY = y + 144;

          if (qrSrc) {
            const img = new Image();
            await new Promise<void>((res) => {
              img.onload = () => res();
              img.onerror = () => res();
              img.src = qrSrc;
            });
            ctx.drawImage(img, qrX, qrY, qrSize, qrSize);
          }

          // Kode Barang
          const codeY = qrY + qrSize + (itemsPerA4 === 12 ? 28 : 34);
          ctx.fillStyle = "#103057";
          ctx.font = itemsPerA4 === 12 ? "bold 20px 'Courier New', monospace" : "bold 24px 'Courier New', monospace";
          ctx.fillText(it.item_code || "-", centerX, codeY, cellW - 40);

          // Merk & Jumlah Unit / Info Penomoran Unit Fisik
          ctx.fillStyle = "#334155";
          ctx.font = itemsPerA4 === 12 ? "bold 15px Arial, sans-serif" : "bold 18px Arial, sans-serif";
          const unitLabel = it.unitIndex
            ? `Unit Fisik #${it.unitIndex} dari ${it.totalQty}`
            : `${it.quantity || 1} ${it.unit || "Unit"}`;
          ctx.fillText(
            `${it.brand_type || it.category_name || "Aset"} • ${unitLabel}`,
            centerX,
            codeY + (itemsPerA4 === 12 ? 24 : 30),
            cellW - 40
          );

          // KOTAK BADGE KONDISI MENONJOL PADA CANVAS A4
          const bHeight = itemsPerA4 === 12 ? 32 : 38;
          const bWidth = cellW - 48;
          const bX = centerX - bWidth / 2;
          const bY = codeY + (itemsPerA4 === 12 ? 34 : 42);

          ctx.fillStyle = style.badgeBg;
          ctx.strokeStyle = style.badgeBorder;
          ctx.lineWidth = 2.5;
          ctx.beginPath();
          ctx.roundRect(bX, bY, bWidth, bHeight, 6);
          ctx.fill();
          ctx.stroke();

          ctx.fillStyle = style.badgeText;
          ctx.font = itemsPerA4 === 12 ? "900 14px Arial, sans-serif" : "900 16px Arial, sans-serif";
          const condBadgeText = it.unitIndex
            ? `${style.dotEmoji} ${style.label} (UNIT #${it.unitIndex}/${it.totalQty})`
            : `${style.dotEmoji} KONDISI: ${style.label}`;
          ctx.fillText(condBadgeText, centerX, bY + (itemsPerA4 === 12 ? 22 : 26), bWidth - 16);
        }

        const dataUrl = canvas.toDataURL("image/png");
        const safeRoom = activeFilterRoom.room_name
          .replace(/[^a-zA-Z0-9_-]/g, "_")
          .replace(/_+/g, "_");
        const link = document.createElement("a");
        link.href = dataUrl;
        link.download = `QR_BARANG_${safeRoom}_${bulkPrintMode === 'unit' ? 'PER_UNIT_' : ''}A4_Hal_${pageIdx + 1}.png`;
        link.click();

        await new Promise((r) => setTimeout(r, 250));
      }
    } catch (e) {
      console.error("Gagal mengunduh lembar A4 QR Barang:", e);
    } finally {
      setDownloadingItemA4(false);
    }
  };

  // Cetak Semua Lembar A4 QR Barang di Ruangan
  const handlePrintAllItemA4 = () => {
    if (!activeFilterRoom) return;
    const cols = itemsPerA4 === 6 ? 2 : 3;
    const rows = itemsPerA4 === 12 ? 4 : itemsPerA4 === 6 ? 3 : 3;
    const schoolName = (settings?.school_name || "INVENTARIS SEKOLAH").toUpperCase();
    const roomTitle = `${activeFilterRoom.room_name} (${activeFilterRoom.room_code})`;

    const pagesHtml = chunkedItemPages
      .map((pageItems, pageIdx) => {
        const cardsHtml = pageItems
          .map((it) => {
            const qrSrc = bulkItemQrMap[it.id] || "";
            const style = getConditionStyle(it.condition);
            const unitBadge = it.unitIndex
              ? `<span class="unit-pill">UNIT #${it.unitIndex}/${it.totalQty}</span>`
              : `<strong>${it.quantity || 1} ${it.unit || "Unit"}</strong>`;
            return `
              <div class="qr-card" style="border: 2px dashed ${style.borderDashed};">
                <div class="top-bar" style="background: ${style.accentBar};"></div>
                <div class="card-header">
                  <div class="school-name">${schoolName}</div>
                  <div class="school-sub">INVENTARIS • ${activeFilterRoom.room_name.toUpperCase()}</div>
                </div>
                <div class="item-name">${it.name || "-"}</div>
                <div class="qr-wrap">
                  <img src="${qrSrc}" alt="${it.name}" />
                </div>
                <div class="item-code">${it.item_code || "-"}</div>
                <div class="item-meta">${it.brand_type || it.category_name || "Aset Sekolah"} • ${unitBadge}</div>
                <div class="item-cond-badge" style="background: ${style.badgeBg}; border: 1.5px solid ${style.badgeBorder}; color: ${style.badgeText};">
                  ${style.dotEmoji} KONDISI: ${style.label} ${it.unitIndex ? `(#${it.unitIndex}/${it.totalQty})` : ''}
                </div>
              </div>
            `;
          })
          .join("");

        return `
          <div class="a4-page">
            <div class="page-header">
              <div>
                <strong>STIKER QR CODE BARANG RUANGAN: ${roomTitle.toUpperCase()}</strong> — ${schoolName}
              </div>
              <div>Halaman ${pageIdx + 1} / ${chunkedItemPages.length} (${printableItems.length} Stiker • ${bulkPrintMode === 'unit' ? 'Mode Unit Fisik' : 'Mode Jenis Aset'})</div>
            </div>
            <div class="qr-grid">
              ${cardsHtml}
            </div>
          </div>
        `;
      })
      .join("");

    const printWindow = window.open("", "_blank", "width=950,height=800");
    if (!printWindow) return;
    printWindow.document.write(`
      <html>
        <head>
          <title>Cetak Semua QR Code Barang - ${roomTitle}</title>
          <style>
            @page {
              size: A4 portrait;
              margin: 7mm;
            }
            * {
              box-sizing: border-box;
              -webkit-print-color-adjust: exact;
              print-color-adjust: exact;
            }
            body {
              margin: 0;
              padding: 0;
              font-family: Arial, Helvetica, sans-serif;
              background: #fff;
              color: #0f172a;
            }
            .a4-page {
              width: 196mm;
              height: 282mm;
              margin: 0 auto;
              display: flex;
              flex-direction: column;
              page-break-after: always;
              break-after: page;
            }
            .a4-page:last-child {
              page-break-after: auto;
              break-after: auto;
            }
            .page-header {
              display: flex;
              justify-content: space-between;
              align-items: center;
              font-size: 9pt;
              color: #475569;
              border-bottom: 1px solid #cbd5e1;
              padding-bottom: 2mm;
              margin-bottom: 3mm;
            }
            .qr-grid {
              flex: 1;
              display: grid;
              grid-template-columns: repeat(${cols}, 1fr);
              grid-template-rows: repeat(${rows}, 1fr);
              gap: 3.5mm;
            }
            .qr-card {
              border-radius: 8px;
              padding: 2.2mm 2.8mm;
              display: flex;
              flex-direction: column;
              align-items: center;
              justify-content: space-between;
              text-align: center;
              background: #ffffff;
              overflow: hidden;
              position: relative;
            }
            .top-bar {
              width: 100%;
              height: 2mm;
              margin-top: -2.2mm;
              margin-bottom: 1.2mm;
            }
            .card-header {
              width: 100%;
              border-bottom: 1px solid #e2e8f0;
              padding-bottom: 1.2mm;
            }
            .school-name {
              font-size: 7.5pt;
              font-weight: 800;
              color: #103057;
              text-transform: uppercase;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .school-sub {
              font-size: 6.5pt;
              font-weight: 700;
              color: #64748b;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .item-name {
              font-size: ${itemsPerA4 === 12 ? "8pt" : "9.5pt"};
              font-weight: 900;
              color: #0f172a;
              text-transform: uppercase;
              line-height: 1.15;
              max-height: 2.3em;
              overflow: hidden;
              margin-top: 1mm;
            }
            .qr-wrap {
              display: flex;
              align-items: center;
              justify-content: center;
              margin: 1mm 0;
            }
            .qr-wrap img {
              width: ${itemsPerA4 === 12 ? "28mm" : itemsPerA4 === 6 ? "44mm" : "35mm"};
              height: ${itemsPerA4 === 12 ? "28mm" : itemsPerA4 === 6 ? "44mm" : "35mm"};
              object-fit: contain;
            }
            .item-code {
              font-family: "Courier New", monospace;
              font-size: 7pt;
              font-weight: 800;
              color: #103057;
              background: #F0F8FD;
              border: 1px solid #B9DFF6;
              padding: 0.6mm 2mm;
              border-radius: 4px;
              max-width: 100%;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
            }
            .item-meta {
              font-size: 6.8pt;
              color: #334155;
              white-space: nowrap;
              overflow: hidden;
              text-overflow: ellipsis;
              max-width: 100%;
            }
            .unit-pill {
              background: #f1f5f9;
              color: #0f172a;
              padding: 0.3mm 1.5mm;
              border-radius: 3px;
              font-weight: 800;
              font-family: monospace;
              border: 0.5px solid #cbd5e1;
            }
            .item-cond-badge {
              font-size: 6.5pt;
              font-weight: 900;
              padding: 0.8mm 2mm;
              border-radius: 4px;
              margin-top: 0.8mm;
              text-transform: uppercase;
              letter-spacing: 0.2px;
              display: inline-block;
              width: 95%;
              box-sizing: border-box;
            }
          </style>
        </head>
        <body>
          ${pagesHtml}
          <script>
            window.onload = function() {
              setTimeout(function() {
                window.print();
                window.close();
              }, 350);
            };
          </script>
        </body>
      </html>
    `);
    printWindow.document.close();
  };

  // Objek Ruangan yang sedang dipilih di Modal
  const selectedRoomObj = rooms.find((r) => String(r.id) === String(formData.room_id));
  const activeFilterRoom = rooms.find((r) => String(r.id) === String(selectedRoom));

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header Seksi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-600" />
              <span>Inventarisasi Barang & Aset Sekolah</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pilih ruangan untuk melihat daftar barang di ruangan tersebut dan langsung menambah barang baru
            </p>
          </div>
        </div>

        {/* ======================================================== */}
        {/* BAR PENCARIAN & PILIH RUANGAN (1 BARIS SEJAJAR: CARI & FILTER DI KIRI, RUANGAN DI KANAN) */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs px-4 py-3 flex items-center justify-between gap-3 overflow-x-auto flex-nowrap scrollbar-thin">
          {/* SISI KIRI: Pencarian Cepat & Filter Kategori / Kondisi */}
          <div className="flex items-center gap-2 shrink-0 flex-nowrap">
            <div className="relative w-36 sm:w-48">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari aset..."
                className="w-full pl-7 pr-2.5 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none max-w-[150px] truncate"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.category_name}
                </option>
              ))}
            </select>

            <select
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none"
            >
              <option value="all">Semua Kondisi</option>
              <option value="Baik">Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </select>
          </div>

          {/* SISI KANAN: Dropdown Pilih Ruangan + Tombol Tambah Barang & Cetak KIR */}
          <div className="flex items-center gap-2 shrink-0 flex-nowrap">
            <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
              <FontAwesomeIcon icon={faDoorOpen} className="text-teal-600 text-sm" />
              <span>Pilih Ruangan:</span>
            </label>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              className="px-3 py-1.5 rounded-xl border-2 border-teal-500/50 bg-teal-50/50 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none shadow-2xs cursor-pointer max-w-[210px] truncate"
            >
              <option value="">-- Pilih Ruang --</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>
                  {r.room_name} ({r.room_code})
                </option>
              ))}
            </select>

            {/* MUNCULKAN TOMBOL TAMBAH BARANG & DOWNLOAD SEMUA QR (A4) JIKA RUANGAN SUDAH DIPILIH */}
            {selectedRoom && activeFilterRoom && (
              <>
                <button
                  type="button"
                  onClick={() => handleOpenCreate(selectedRoom)}
                  className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95 whitespace-nowrap shrink-0 animate-in fade-in"
                  title="Tambah Barang di Ruangan Ini"
                >
                  <FontAwesomeIcon icon={faPlus} className="text-xs" />
                </button>

                {items.length > 1 && (
                  <button
                    type="button"
                    onClick={handleOpenBulkItemQr}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-2xs transition active:scale-95 whitespace-nowrap shrink-0 animate-in fade-in cursor-pointer"
                    title="Download & Cetak Semua QR Barang di Ruangan Ini (Ukuran A4)"
                  >
                    <FontAwesomeIcon icon={faQrcode} className="text-teal-400" />
                  </button>
                )}
              </>
            )}
          </div>
        </div>

        {/* TABEL DATA BARANG INVENTARIS */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          {/* Banner Ruangan Aktif jika ruangan dipilih */}
          {activeFilterRoom && (
            <div className="bg-teal-50/80 border-b border-teal-200/80 px-4 py-2.5 flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-teal-500"></span>
                <span className="text-xs font-bold text-teal-950">
                  Daftar Barang Ruangan: <span className="underline">{activeFilterRoom.room_name} ({activeFilterRoom.room_code})</span>
                </span>
                <span className="text-[11px] text-teal-700">
                  &bull; {activeFilterRoom.building || "Gedung Utama"} ({activeFilterRoom.floor || "Lantai 1"})
                </span>
              </div>
              <div className="flex items-center gap-3 text-xs text-teal-900">
                <span>PIC: <strong>{activeFilterRoom.pic_name || "Belum ditentukan"}</strong></span>
                <span className="font-bold text-teal-700 bg-white px-2.5 py-0.5 rounded-lg border border-teal-200 shadow-2xs">
                  {items.length} Barang Terdaftar
                </span>
              </div>
            </div>
          )}
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 w-14 text-center">Foto</th>
                  <th className="py-3 px-4">Kode Aset</th>
                  <th className="py-3 px-4">Nama Barang & Spesifikasi</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Lokasi / Ruangan</th>
                  <th className="py-3 px-4 text-center">Jumlah</th>
                  <th className="py-3 px-4 text-center">Kondisi</th>
                  <th className="py-3 px-4">Sumber Dana / Th</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                      Memuat daftar inventaris barang...
                    </td>
                  </tr>
                ) : !selectedRoom ? (
                  <tr>
                    <td colSpan={9} className="text-center py-16 text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto text-xl mb-3 shadow-2xs">
                        <FontAwesomeIcon icon={faDoorOpen} />
                      </div>
                      <p className="font-bold text-slate-800 text-sm">Silakan Pilih Ruangan</p>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                        Pilih salah satu ruangan pada dropdown <strong>-- Pilih Ruang --</strong> di atas untuk memunculkan daftar barang dan tombol tambah barang.
                      </p>
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      <FontAwesomeIcon icon={faBoxesStacked} className="text-3xl text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">Belum ada barang di {activeFilterRoom?.room_name || "ruangan ini"}</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Klik tombol <strong>+ Tambah Barang</strong> di samping dropdown ruangan untuk mulai mencatat.
                      </p>
                    </td>
                  </tr>
                ) : (
                  items.map((it) => (
                    <tr key={it.id} className="hover:bg-teal-50/20 transition group">
                      {/* FOTO THUMBNAIL */}
                      <td className="py-3 px-3 text-center">
                        {it.photo ? (
                          <div
                            onClick={() => setPreviewPhotoUrl(it.photo)}
                            title="Klik untuk melihat foto resolusi penuh"
                            className="relative w-11 h-11 mx-auto rounded-xl overflow-hidden border border-slate-200 cursor-pointer shadow-2xs hover:scale-110 hover:border-teal-400 transition"
                          >
                            <img
                              src={it.photo}
                              alt={it.name}
                              className="w-full h-full object-cover"
                            />
                          </div>
                        ) : (
                          <div className="w-11 h-11 mx-auto rounded-xl bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-300">
                            <FontAwesomeIcon icon={faCamera} className="text-xs" />
                          </div>
                        )}
                      </td>

                      {/* KODE ASET */}
                      <td className="py-3 px-4 font-mono font-bold text-teal-800">
                        <span className="px-2 py-0.5 rounded-md bg-teal-50 border border-teal-200/80">
                          {it.item_code}
                        </span>
                      </td>

                      {/* NAMA BARANG */}
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900 group-hover:text-teal-700 transition">{it.name}</p>
                        {it.brand_type && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {it.brand_type} {it.serial_number ? `• S/N: ${it.serial_number}` : ""}
                          </p>
                        )}
                      </td>

                      {/* KATEGORI */}
                      <td className="py-3 px-4 text-slate-600">
                        {it.category_name || "-"}
                      </td>

                      {/* PENEMPATAN / LOKASI */}
                      <td className="py-3 px-4">
                        {it.placement_type === "room" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faDoorOpen} className="text-[10px] text-teal-600" />
                            <span>{it.room_name || it.room_code || "Ruangan"}</span>
                          </span>
                        ) : it.placement_type === "mobile" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faMobileScreen} className="text-[10px]" />
                            <span>Aset Bergerak: {it.holder_name || "Petugas"}</span>
                          </span>
                        ) : it.placement_type === "outdoor" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faTree} className="text-[10px]" />
                            <span>{it.outdoor_location || "Luar Ruangan"}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faWarehouse} className="text-[10px]" />
                            <span>Stok Gudang</span>
                          </span>
                        )}
                      </td>

                      {/* JUMLAH */}
                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {it.quantity} {it.unit || "Unit"}
                      </td>

                      {/* KONDISI */}
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            it.condition === "Baik"
                              ? "bg-emerald-100 text-emerald-800"
                              : it.condition === "Rusak Ringan"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-rose-100 text-rose-800"
                          }`}
                        >
                          {it.condition}
                        </span>
                      </td>

                      {/* SUMBER DANA */}
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        <p className="font-semibold text-slate-800">{it.source_fund || "BOS"}</p>
                        <p className="text-slate-400">Th. {it.acquisition_year}</p>
                      </td>

                      {/* AKSI */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleShowItemQr(it)}
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-900 text-white transition flex items-center justify-center cursor-pointer shadow-2xs"
                            title="Lihat & Download Stiker QR Barang"
                          >
                            <FontAwesomeIcon icon={faQrcode} className="text-xs text-teal-400" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenMove(it)}
                            className="w-7 h-7 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition flex items-center justify-center cursor-pointer shadow-2xs"
                            title="Mutasi / Pindahkan Lokasi"
                          >
                            <FontAwesomeIcon icon={faArrowsUpDown} className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(it)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition flex items-center justify-center cursor-pointer shadow-2xs"
                            title="Edit Data Barang"
                          >
                            <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it)}
                            className="w-7 h-7 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition flex items-center justify-center cursor-pointer shadow-2xs"
                            title="Hapus Barang"
                          >
                            <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* MODAL INPUT / EDIT BARANG INVENTARIS (MEKANISME PILIH RUANGAN DULU) */}
        {/* ========================================================================= */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              
              {/* Header Modal */}
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center text-base shadow-2xs">
                    <FontAwesomeIcon icon={faBoxesStacked} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      {editingItem ? "Edit Barang Ruangan" : "Tambah Inventaris Barang Ruangan"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {editingItem ? `Perbarui data untuk kode ${editingItem.item_code}` : "Catat barang yang ditempatkan di ruangan sekolah"}
                    </p>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              {/* Form Input Container */}
              <form onSubmit={handleSaveItem} className="flex-1 flex flex-col min-h-0">
                {/* Scrollable Body */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">

                  {/* Ruangan Penempatan (Otomatis Sesuai Pilihan di Atas Tabel - Tanpa Input Pilih Ruangan Lagi) */}
                  <div className="p-3.5 rounded-2xl bg-teal-50/90 border border-teal-200/90 flex items-center justify-between">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center font-bold shadow-2xs">
                        <FontAwesomeIcon icon={faDoorOpen} className="text-xs" />
                      </div>
                      <div>
                        <span className="text-[10px] text-teal-700 font-bold uppercase tracking-wider block">Ruangan Penempatan:</span>
                        <span className="text-xs font-black text-slate-800">
                          {selectedRoomObj?.room_name || "Ruangan Terpilih"} {selectedRoomObj?.room_code ? `(${selectedRoomObj.room_code})` : ""}
                        </span>
                      </div>
                    </div>
                    <div className="text-right text-[11px] text-teal-900">
                      <span className="font-semibold block">{selectedRoomObj?.building || "Gedung Utama"} {selectedRoomObj?.floor ? `(${selectedRoomObj.floor})` : ""}</span>
                      <span className="text-slate-500 text-[10px]">PIC: {selectedRoomObj?.pic_name || "Petugas Ruangan"}</span>
                    </div>
                  </div>

                  {/* ======================================================== */}
                  {/* FORM INPUT DETAIL BARANG DI RUANGAN */}
                  {/* ======================================================== */}
                  <div className="space-y-4 pt-1">
                    <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                      <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                        Detail Spesifikasi Barang
                      </h4>
                    </div>

                      {/* Baris 1: Kode Barang (Opsional/Otomatis) & Nama Barang */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Kode Barang (Opsional)</label>
                          <input
                            type="text"
                            value={formData.item_code}
                            onChange={(e) => setFormData({ ...formData, item_code: e.target.value.toUpperCase() })}
                            placeholder="Dikosongkan = Otomatis"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition"
                          />
                        </div>
                        <div className="sm:col-span-2">
                          <label className="block font-bold text-slate-700 mb-1">Nama Barang / Aset *</label>
                          <input
                            type="text"
                            required
                            value={formData.name}
                            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                            placeholder="Contoh: Meja Guru, Kursi Siswa, Proyektor Epson, PC Lab"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition font-semibold"
                          />
                        </div>
                      </div>

                      {/* Baris 2: Kategori & Merk */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Kategori Barang *</label>
                          <select
                            value={formData.category_id}
                            onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                            required
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white focus:border-teal-500 outline-none transition"
                          >
                            <option value="">Pilih Kategori</option>
                            {categories.map((c) => (
                              <option key={c.id} value={c.id}>{c.category_name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Merk / Model / Spesifikasi</label>
                          <input
                            type="text"
                            value={formData.brand_type}
                            onChange={(e) => setFormData({ ...formData, brand_type: e.target.value })}
                            placeholder="Contoh: Asus VivoBook, Daikin 1 PK, Kayu Jati"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                          />
                        </div>
                      </div>

                      {/* Baris 3: Nomor Seri & Kondisi */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Nomor Seri Fisik (Serial Number)</label>
                          <input
                            type="text"
                            value={formData.serial_number}
                            onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                            placeholder="S/N pada stiker pabrik (opsional)"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Kondisi Fisik Saat Ini</label>
                          <select
                            value={formData.condition}
                            onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold outline-none"
                          >
                            <option value="Baik">Baik (Layak Pakai)</option>
                            <option value="Rusak Ringan">Rusak Ringan</option>
                            <option value="Rusak Berat">Rusak Berat</option>
                          </select>
                        </div>
                      </div>

                      {/* Baris 4: Jumlah, Satuan & Harga */}
                      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Jumlah Fisik *</label>
                          <input
                            type="number"
                            min={1}
                            required
                            value={formData.quantity}
                            onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none font-bold"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Satuan</label>
                          <input
                            type="text"
                            value={formData.unit}
                            onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                            placeholder="Unit / Buah / Set / Pcs"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                          />
                        </div>
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Harga Satuan (Rp)</label>
                          <div className="relative">
                            <span className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 font-bold text-xs pointer-events-none">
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
                              className="w-full pl-8 pr-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none font-mono font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                            />
                          </div>
                        </div>
                      </div>

                      {/* Baris 5: Sumber Dana & Tahun Pengadaan */}
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        <div>
                          <label className="block font-bold text-slate-700 mb-1">Sumber Perolehan</label>
                          <select
                            value={formData.source_fund}
                            onChange={(e) => setFormData({ ...formData, source_fund: e.target.value })}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white outline-none"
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
                          <label className="block font-bold text-slate-700 mb-1">Tahun Pengadaan</label>
                          <input
                            type="number"
                            value={formData.acquisition_year}
                            onChange={(e) => setFormData({ ...formData, acquisition_year: parseInt(e.target.value) || 2026 })}
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                          />
                        </div>
                      </div>

                      {/* Catatan Tambahan */}
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Catatan Tambahan</label>
                        <textarea
                          rows={2}
                          value={formData.notes}
                          onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                          placeholder="Keterangan spesifikasi tambahan atau nomor invoice pembelian..."
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                        />
                      </div>
                    </div>

                      {/* FITUR UPLOAD FOTO BARANG DENGAN AUTO-COMPRESS */}
                      <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faCamera} className="text-teal-600" />
                            <span>Foto Fisik Barang (Auto-Compress)</span>
                          </label>
                          <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                            Auto Compress
                          </span>
                        </div>

                        {photoPreview ? (
                          <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
                            <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-slate-200 shadow-2xs shrink-0 group">
                              <img
                                src={photoPreview}
                                alt="Foto Barang"
                                className="w-full h-full object-cover"
                              />
                              <div
                                onClick={() => setPreviewPhotoUrl(photoPreview)}
                                className="absolute inset-0 bg-black/40 text-white flex items-center justify-center opacity-0 group-hover:opacity-100 transition cursor-pointer text-xs"
                                title="Perbesar Foto"
                              >
                                <FontAwesomeIcon icon={faEye} />
                              </div>
                            </div>

                            <div className="flex-1 space-y-1.5 text-xs text-slate-600 w-full">
                              <p className="font-bold text-slate-900 flex items-center gap-1.5 text-emerald-600">
                                <FontAwesomeIcon icon={faCheckCircle} />
                                <span>Foto Siap Digunakan</span>
                              </p>
                              {photoCompressionInfo && (
                                <div className="p-2 rounded-lg bg-teal-50 text-[11px] text-teal-800 border border-teal-200/80 space-y-0.5">
                                  <div className="flex justify-between">
                                    <span>Ukuran Asli:</span>
                                    <strong className="text-slate-600">{formatBytes(photoCompressionInfo.originalSize)}</strong>
                                  </div>
                                  <div className="flex justify-between">
                                    <span>Setelah Kompresi:</span>
                                    <strong className="text-emerald-700">{formatBytes(photoCompressionInfo.compressedSize)}</strong>
                                  </div>
                                  <p className="text-[10px] text-emerald-700 font-bold pt-0.5">
                                    Hemat {photoCompressionInfo.savedPercent}% ukuran penyimpanan!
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
                            className="p-5 border-2 border-dashed border-slate-300 hover:border-teal-500 rounded-xl bg-white text-center cursor-pointer transition group"
                          >
                            {isCompressing ? (
                              <div className="py-2 text-teal-600 flex flex-col items-center">
                                <FontAwesomeIcon icon={faSpinner} className="animate-spin text-2xl mb-1.5" />
                                <span className="font-semibold text-xs">Mengompresi & Memproses Gambar...</span>
                              </div>
                            ) : (
                              <div className="flex flex-col items-center text-slate-500 group-hover:text-teal-600 transition">
                                <div className="w-10 h-10 rounded-xl bg-slate-100 group-hover:bg-teal-50 flex items-center justify-center text-lg mb-2 transition">
                                  <FontAwesomeIcon icon={faCloudArrowUp} />
                                </div>
                                <p className="font-bold text-xs text-slate-700 group-hover:text-teal-700">
                                  Klik untuk Ambil / Upload Foto Barang
                                </p>
                                <p className="text-[10px] text-slate-400 mt-0.5">
                                  Mendukung kamera HP & file gambar. Otomatis dikompresi agar hemat memori & cepat dimuat.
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
                </div>

                {/* Footer Modal dengan Opsi Tetap di Ruangan */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                  {/* Opsi Tetap di Ruangan (Khusus Tambah Barang Ruangan) */}
                  {!editingItem && formData.room_id ? (
                    <label className="flex items-center gap-2 cursor-pointer select-none text-xs text-slate-700">
                      <input
                        type="checkbox"
                        checked={keepRoomAfterSave}
                        onChange={(e) => setKeepRoomAfterSave(e.target.checked)}
                        className="rounded text-teal-600 focus:ring-0 cursor-pointer"
                      />
                      <span className="text-[11px] font-medium text-slate-600">
                        Tetap di ruangan ini untuk lanjut input barang berikutnya
                      </span>
                    </label>
                  ) : (
                    <div />
                  )}

                  <div className="flex items-center gap-2.5 self-end sm:self-auto">
                    <button
                      type="button"
                      onClick={() => setIsModalOpen(false)}
                      className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100 transition cursor-pointer"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={!formData.room_id}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold transition shadow-xs cursor-pointer active:scale-95 disabled:cursor-not-allowed"
                    >
                      <FontAwesomeIcon icon={faPlus} className="text-xs" />
                      <span>{editingItem ? "Simpan Perubahan" : "Simpan Barang"}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL MUTASI LOKASI */}
        {/* ========================================================================= */}
        {isMoveModalOpen && movingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <h3 className="text-sm font-bold text-slate-900">
                  Mutasi Penempatan Aset
                </h3>
                <button type="button" onClick={() => setIsMoveModalOpen(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer">
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <form onSubmit={handleSaveMove} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="font-bold text-slate-900">{movingItem.name}</p>
                    <p className="font-mono text-teal-700 text-[11px]">{movingItem.item_code}</p>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Pindahkan Ke Tipe Penempatan</label>
                    <select
                      value={moveData.to_placement_type}
                      onChange={(e) => setMoveData({ ...moveData, to_placement_type: e.target.value })}
                      className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-bold text-teal-700 outline-none"
                    >
                      <option value="room">Ruangan Fisik Tertentu</option>
                      <option value="mobile">Aset Bergerak (Pegawai / Tim)</option>
                      <option value="outdoor">Luar Ruangan (Outdoor)</option>
                      <option value="warehouse">Gudang Penyimpanan</option>
                    </select>
                  </div>

                  {moveData.to_placement_type === "room" && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pilih Ruangan Tujuan *</label>
                      <select
                        value={moveData.to_room_id}
                        onChange={(e) => setMoveData({ ...moveData, to_room_id: e.target.value })}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      >
                        <option value="">Pilih Ruangan</option>
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>{r.room_name} ({r.room_code})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {moveData.to_placement_type === "mobile" && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Pemegang Aset Baru</label>
                      <input
                        type="text"
                        value={moveData.to_holder}
                        onChange={(e) => setMoveData({ ...moveData, to_holder: e.target.value })}
                        placeholder="Nama Pegawai / Tim"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  )}

                  {moveData.to_placement_type === "outdoor" && (
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Lokasi Luar Ruangan</label>
                      <input
                        type="text"
                        value={moveData.to_outdoor_location}
                        onChange={(e) => setMoveData({ ...moveData, to_outdoor_location: e.target.value })}
                        placeholder="Misal: Lapangan Olahraga, Pos Satpam"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  )}

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Alasan Pemindahan / Mutasi</label>
                    <textarea
                      rows={2}
                      value={moveData.reason}
                      onChange={(e) => setMoveData({ ...moveData, reason: e.target.value })}
                      placeholder="Contoh: Kebutuhan praktikum lab, perbaikan, relokasi ruang kelas..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                    />
                  </div>
                </div>

                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
                  <button type="button" onClick={() => setIsMoveModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-100 transition cursor-pointer">
                    Batal
                  </button>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer active:scale-95">
                    Konfirmasi Mutasi
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL STIKER QR CODE BARANG (SATUAN: HANYA DOWNLOAD) */}
        {/* ========================================================================= */}
        {selectedQrItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-sm w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
              {/* Header Modal Konsisten dengan Tombol Close di Pojok Kanan Atas */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2 text-left min-w-0">
                  <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                    <FontAwesomeIcon icon={faQrcode} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs font-bold text-slate-900 truncate">Stiker QR Barang</h4>
                    <p className="text-[10px] text-slate-500 truncate">
                      {selectedQrItem.name} ({selectedQrItem.item_code})
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQrItem(null)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0 ml-2"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <div className="p-5 sm:p-6 text-center space-y-4">
                <div className="flex justify-center">
                  {itemQrDataUrl ? (
                    <img
                      src={itemQrDataUrl}
                      alt={`Stiker QR ${selectedQrItem.name}`}
                      className="w-full max-w-[270px] rounded-2xl shadow-sm border border-slate-200 object-contain"
                    />
                  ) : (
                    <div className="w-[250px] h-[310px] rounded-2xl border border-slate-200 flex flex-col items-center justify-center gap-2 text-slate-400 text-xs">
                      <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
                      <span>Menyiapkan stiker QR...</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={downloadItemQr}
                  disabled={!itemQrDataUrl}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95 disabled:opacity-50"
                >
                  <FontAwesomeIcon icon={faDownload} />
                  <span>Download Stiker QR</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* MODAL DOWNLOAD & CETAK SEMUA QR CODE BARANG RUANGAN (UKURAN KERTAS A4) */}
        {/* ========================================================================= */}
        {isBulkItemQrOpen && activeFilterRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/70 backdrop-blur-xs animate-in fade-in">
            <div className="bg-slate-100 rounded-3xl max-w-5xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden">
              {/* Header & Toolbar Kontrol dengan Tombol Close Selalu di Pojok Kanan Atas */}
              <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-start lg:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 flex-1 min-w-0">
                  <div className="min-w-0">
                    <h3 className="text-sm sm:text-base font-black text-slate-900 flex items-center gap-2">
                      <FontAwesomeIcon icon={faQrcode} className="text-teal-600 shrink-0" />
                      <span className="truncate">
                        Download & Cetak QR Barang — {activeFilterRoom.room_name} (Kertas A4)
                      </span>
                    </h3>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Total <strong>{printableItems.length} stiker QR</strong>{" "}
                      {bulkPrintMode === "unit" ? `(dari ${items.length} jenis aset, diperbanyak sesuai unit fisik)` : `(1 stiker per baris aset)`} di{" "}
                      <strong>{activeFilterRoom.room_name} ({activeFilterRoom.room_code})</strong> &bull; Disusun menjadi{" "}
                      <strong>{chunkedItemPages.length} lembar A4</strong>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Toggle Mode Cetak: 1 per Jenis Aset vs Sesuai Unit Fisik (Qty) */}
                    <div className="flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200 text-xs font-bold">
                      <button
                        type="button"
                        onClick={() => setBulkPrintMode("item")}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                          bulkPrintMode === "item"
                            ? "bg-white text-teal-800 shadow-2xs font-extrabold"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                        title="Cetak 1 stiker per baris pencatatan aset di ruangan"
                      >
                        <FontAwesomeIcon icon={faBoxesStacked} className="text-xs" />
                        <span>1 per Aset ({items.length})</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => setBulkPrintMode("unit")}
                        className={`px-2.5 py-1 rounded-lg transition cursor-pointer flex items-center gap-1.5 ${
                          bulkPrintMode === "unit"
                            ? "bg-teal-600 text-white shadow-2xs font-extrabold"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                        title="Perbanyak stiker sesuai total unit fisik (Qty) tiap meja/barang"
                      >
                        <FontAwesomeIcon icon={faListCheck} className="text-xs" />
                        <span>
                          Sesuai Qty ({items.reduce((acc, curr) => acc + (Number(curr.quantity) || 1), 0)} Stiker)
                        </span>
                      </button>
                    </div>

                    {/* Pilihan Kepadatan per Kertas A4 */}
                    <div className="flex items-center gap-1.5 bg-slate-100 px-2 py-1 rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-500 font-semibold text-[11px]">Isi:</span>
                      <select
                        value={itemsPerA4}
                        onChange={(e) => setItemsPerA4(Number(e.target.value))}
                        className="bg-white font-bold text-slate-800 px-1.5 py-0.5 rounded-lg border border-slate-200 outline-none cursor-pointer text-xs"
                      >
                        <option value={9}>9 / A4 (Grid 3×3)</option>
                        <option value={12}>12 / A4 (Grid 3×4)</option>
                        <option value={6}>6 / A4 (Grid 2×3)</option>
                      </select>
                    </div>

                    {/* Tombol Download Gambar A4 PNG */}
                    <button
                      type="button"
                      onClick={handleDownloadAllItemA4Images}
                      disabled={bulkItemLoading || downloadingItemA4}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faDownload} />
                      <span>
                        {downloadingItemA4
                          ? "Mengunduh..."
                          : `Download Lembar (${chunkedItemPages.length} PNG)`}
                      </span>
                    </button>

                    {/* Tombol Cetak / Save PDF A4 */}
                    <button
                      type="button"
                      onClick={handlePrintAllItemA4}
                      disabled={bulkItemLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faPrint} />
                      <span>Cetak / PDF (A4)</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsBulkItemQrOpen(false)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              {/* Baris Legend Visual Pembeda Warna Kondisi */}
              <div className="bg-slate-50 border-b border-slate-200 px-5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs">
                <span className="font-bold text-slate-600 text-[11px]">
                  Pembeda Warna Stiker Kondisi:
                </span>
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-300 font-bold text-[11px]">
                    🟢 Baik ({printableItems.filter(it => !it.condition?.toLowerCase().includes("ringan") && !it.condition?.toLowerCase().includes("berat")).length} stiker)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-300 font-bold text-[11px]">
                    🟡 Rusak Ringan ({printableItems.filter(it => it.condition?.toLowerCase().includes("ringan") || it.condition?.toLowerCase().includes("sedang")).length} stiker)
                  </span>
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-rose-50 text-rose-800 border border-rose-300 font-bold text-[11px]">
                    🔴 Rusak Berat ({printableItems.filter(it => it.condition?.toLowerCase().includes("berat")).length} stiker)
                  </span>
                </div>
              </div>

              {/* Area Preview Lembar Kertas A4 */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6">
                {bulkItemLoading ? (
                  <div className="bg-white rounded-2xl p-12 text-center border border-slate-200">
                    <div className="w-8 h-8 border-3 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-3" />
                    <p className="text-xs font-bold text-slate-700">
                      Menyusun {printableItems.length} QR Code Barang ke Lembar A4...
                    </p>
                  </div>
                ) : (
                  chunkedItemPages.map((pageItems, pageIdx) => (
                    <div
                      key={pageIdx}
                      className="bg-white mx-auto rounded-xl shadow-md border border-slate-300 p-5 sm:p-7 max-w-[794px]"
                    >
                      {/* Header Lembar A4 */}
                      <div className="flex items-center justify-between border-b border-slate-200 pb-2.5 mb-4 text-[11px] text-slate-500">
                        <span className="font-bold text-slate-800 uppercase">
                          Lembar Stiker QR Barang Ruangan: {activeFilterRoom.room_name} ({activeFilterRoom.room_code}) —{" "}
                          {settings?.school_name || "Inventaris Sekolah"}
                        </span>
                        <span className="font-semibold bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded-full border border-teal-200">
                          Kertas A4 • Halaman {pageIdx + 1} / {chunkedItemPages.length}
                        </span>
                      </div>

                      {/* Grid Stiker Barang */}
                      <div
                        className={`grid gap-3.5 ${
                          itemsPerA4 === 6
                            ? "grid-cols-1 sm:grid-cols-2"
                            : "grid-cols-1 sm:grid-cols-2 md:grid-cols-3"
                        }`}
                      >
                        {pageItems.map((it) => {
                          const style = getConditionStyle(it.condition);
                          return (
                            <div
                              key={it.uniqueKey || it.id}
                              style={{ borderColor: style.borderDashed }}
                              className="border-2 border-dashed rounded-xl p-3 flex flex-col items-center text-center justify-between bg-white relative overflow-hidden shadow-2xs"
                            >
                              {/* Top Accent Ribbon Sesuai Warna Kondisi */}
                              <div
                                style={{ backgroundColor: style.accentBar }}
                                className="absolute top-0 left-0 right-0 h-1.5"
                              />

                              <div className="w-full border-b border-slate-100 pb-1.5 pt-1">
                                <p className="text-[10px] font-extrabold uppercase text-teal-800 truncate">
                                  {settings?.school_name || "INVENTARIS SEKOLAH"}
                                </p>
                                <p className="text-[9px] text-slate-400 font-bold uppercase tracking-wider truncate">
                                  INVENTARIS • {activeFilterRoom.room_name}
                                </p>
                              </div>

                              {/* Nama Barang Menonjol */}
                              <h5 className="text-xs font-black text-slate-900 uppercase mt-2 line-clamp-2 leading-tight">
                                {it.name}
                              </h5>

                              {/* Gambar QR */}
                              <div className="my-2 flex justify-center">
                                {bulkItemQrMap[it.id] && (
                                  <img
                                    src={bulkItemQrMap[it.id]}
                                    alt={it.name}
                                    className={`${
                                      itemsPerA4 === 12
                                        ? "w-24 h-24"
                                        : itemsPerA4 === 6
                                        ? "w-36 h-36"
                                        : "w-28 h-28"
                                    } object-contain`}
                                  />
                                )}
                              </div>

                              {/* Kode Barang & Detail */}
                              <div className="w-full space-y-1">
                                <span className="inline-block font-mono text-[10px] font-black text-teal-800 bg-teal-50 px-2 py-0.5 rounded border border-teal-200 max-w-full truncate">
                                  {it.item_code}
                                </span>
                                <p className="text-[10px] font-semibold text-slate-600 truncate">
                                  {it.brand_type || it.category_name || "Aset Sekolah"} •{" "}
                                  {it.unitIndex ? (
                                    <strong className="text-slate-800 font-bold">
                                      Unit #{it.unitIndex} dari {it.totalQty}
                                    </strong>
                                  ) : (
                                    <strong>
                                      {it.quantity || 1} {it.unit || "Unit"}
                                    </strong>
                                  )}
                                </p>
                                
                                {/* BADGE KONDISI BERWARNA MENONJOL */}
                                <div
                                  style={{
                                    backgroundColor: style.badgeBg,
                                    borderColor: style.badgeBorder,
                                    color: style.badgeText,
                                  }}
                                  className="w-full py-1 px-2 rounded-lg border text-[10px] font-black tracking-wide uppercase flex items-center justify-center gap-1 shadow-2xs mt-1"
                                >
                                  <span>{style.dotEmoji}</span>
                                  <span>KONDISI: {style.label}</span>
                                  {it.unitIndex && (
                                    <span className="font-mono ml-0.5 font-bold">
                                      (#{it.unitIndex}/{it.totalQty})
                                    </span>
                                  )}
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}

        {/* ========================================================================= */}
        {/* LIGHTBOX PREVIEW FOTO RESOLUSI PENUH */}
        {/* ========================================================================= */}
        {previewPhotoUrl && (
          <div
            onClick={() => setPreviewPhotoUrl(null)}
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs cursor-pointer animate-in fade-in"
          >
            <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden bg-slate-900 shadow-2xl border border-slate-700">
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="absolute top-3 right-3 w-9 h-9 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition cursor-pointer z-10"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
              <img
                src={previewPhotoUrl}
                alt="Preview Foto Aset"
                className="max-w-full max-h-[85vh] object-contain"
              />
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
