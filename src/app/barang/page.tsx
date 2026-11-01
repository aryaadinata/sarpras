"use client";

import React, { useState, useEffect, useRef } from "react";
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
  const [selectedRoom, setSelectedRoom] = useState<string>("all");

  // Modal Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<any | null>(null);
  const [placementMode, setPlacementMode] = useState<"room" | "other">("room");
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

  const fetchItems = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      if (activeTab !== "all") params.append("placement_type", activeTab);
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
  }, [activeTab, selectedCategory, selectedCondition, selectedRoom, search]);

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
    setPlacementMode(targetRoomId ? "room" : "room");
    setPhotoPreview("");
    setPhotoCompressionInfo(null);

    // Jika ada targetRoomId atau selectedRoom spesifik, gunakan ruangan tersebut
    const initialRoomId = targetRoomId || (selectedRoom !== "all" ? selectedRoom : "");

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
    setPlacementMode(it.placement_type === "room" ? "room" : "other");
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

    if (placementMode === "room" && !formData.room_id) {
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
        placement_type: placementMode === "room" ? "room" : formData.placement_type,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        room_id: placementMode === "room" && formData.room_id ? Number(formData.room_id) : null,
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
        if (!editingItem && placementMode === "room" && keepRoomAfterSave) {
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

  const handleShowItemQr = async (it: any) => {
    setSelectedQrItem(it);
    try {
      const baseUrl = settings?.qr_base_url || "http://localhost:3003";
      const scanUrl = `${baseUrl}/scan/item/${it.qr_code_hash || it.item_code}`;
      const dataUrl = await QRCode.toDataURL(scanUrl, {
        width: 280,
        margin: 2,
        color: { dark: "#0f766e", light: "#ffffff" },
      });
      setItemQrDataUrl(dataUrl);
    } catch (e) {
      console.error("Gagal generate QR barang:", e);
    }
  };

  const downloadItemQr = () => {
    if (!itemQrDataUrl || !selectedQrItem) return;
    const link = document.createElement("a");
    link.href = itemQrDataUrl;
    link.download = `STIKER_${selectedQrItem.item_code.replace(/\//g, "-")}.png`;
    link.click();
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
        {/* BAR PILIH RUANGAN & TAMBAH BARANG (TEPAT DI ATAS TABEL) */}
        {/* ======================================================== */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          {/* SISI KIRI: Dropdown Pilih Ruangan + Tombol Tambah Barang Disampingnya */}
          <div className="flex flex-wrap items-center gap-2.5">
            <div className="flex items-center gap-2">
              <label className="text-xs font-bold text-slate-700 flex items-center gap-1.5 whitespace-nowrap">
                <FontAwesomeIcon icon={faDoorOpen} className="text-teal-600 text-sm" />
                <span>Pilih Ruangan:</span>
              </label>
              <select
                value={selectedRoom}
                onChange={(e) => {
                  const val = e.target.value;
                  setSelectedRoom(val);
                  if (val !== "all") {
                    setActiveTab("room");
                  }
                }}
                className="px-3.5 py-2 rounded-xl border-2 border-teal-500/50 bg-teal-50/50 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none shadow-2xs cursor-pointer min-w-[200px]"
              >
                <option value="all">Semua Ruangan</option>
                {rooms.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.room_name} ({r.room_code})
                  </option>
                ))}
              </select>
            </div>

            {/* TOMBOL TAMBAH BARANG TEPAT DISAMPING DROPDOWN */}
            <button
              type="button"
              onClick={() => handleOpenCreate(selectedRoom !== "all" ? selectedRoom : undefined)}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95 whitespace-nowrap"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              <span>Tambah Barang{activeFilterRoom ? ` ke ${activeFilterRoom.room_name}` : ""}</span>
            </button>

            {/* TOMBOL CETAK KIR JIKA RUANGAN SPESIFIK DIPILIH */}
            {activeFilterRoom && (
              <Link
                href={`/ruangan/${activeFilterRoom.id}/kir`}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-xl bg-amber-500 hover:bg-amber-600 text-white font-bold text-xs shadow-2xs transition active:scale-95 whitespace-nowrap"
                title="Buka Kartu Inventaris Ruang"
              >
                <FontAwesomeIcon icon={faPrint} />
                <span>Cetak KIR</span>
              </Link>
            )}
          </div>

          {/* SISI KANAN: Pencarian Cepat & Filter Kategori */}
          <div className="flex flex-wrap items-center gap-2">
            <div className="relative flex-1 sm:w-48">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari aset..."
                className="w-full pl-8 pr-3 py-1.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none"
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
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      <FontAwesomeIcon icon={faBoxesStacked} className="text-3xl text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">Tidak ada barang inventaris sesuai filter</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">Klik tombol Tambah Aset Baru untuk mulai mencatat barang.</p>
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
                            className="w-7 h-7 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition flex items-center justify-center cursor-pointer shadow-2xs"
                            title="Lihat & Download Stiker QR Barang"
                          >
                            <FontAwesomeIcon icon={faQrcode} className="text-xs" />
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
                      {editingItem ? "Edit Data Barang / Aset" : "Pencatatan Inventaris Barang"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {editingItem ? `Perbarui data untuk kode ${editingItem.item_code}` : "Pilih ruangan terlebih dahulu, kemudian input barang"}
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

                  {/* Mode Penempatan: Inventaris Ruangan vs Non-Ruangan */}
                  {!editingItem && (
                    <div className="flex p-1 bg-slate-100 rounded-xl border border-slate-200">
                      <button
                        type="button"
                        onClick={() => {
                          setPlacementMode("room");
                          setFormData((prev) => ({ ...prev, placement_type: "room" }));
                        }}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          placementMode === "room"
                            ? "bg-white text-teal-700 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <FontAwesomeIcon icon={faDoorOpen} />
                        <span>Inventaris di Ruangan Fisik</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          setPlacementMode("other");
                          setFormData((prev) => ({ ...prev, placement_type: "mobile", room_id: "" }));
                        }}
                        className={`flex-1 py-2 rounded-lg font-bold text-xs transition flex items-center justify-center gap-1.5 cursor-pointer ${
                          placementMode === "other"
                            ? "bg-white text-teal-700 shadow-2xs"
                            : "text-slate-500 hover:text-slate-800"
                        }`}
                      >
                        <FontAwesomeIcon icon={faBoxesStacked} />
                        <span>Aset Bergerak / Lainnya</span>
                      </button>
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* LANGKAH 1: PILIH RUANGAN TERLEBIH DAHULU (UNTUK MODE RUANGAN) */}
                  {/* ======================================================== */}
                  {placementMode === "room" && (
                    <div className="p-4 rounded-2xl bg-teal-50/70 border border-teal-200/90 space-y-3">
                      <div>
                        <label className="block text-xs font-bold text-teal-950 mb-1.5 flex items-center justify-between">
                          <span className="flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faDoorOpen} className="text-teal-700" />
                            <span>1. Pilih Ruangan Terlebih Dahulu *</span>
                          </span>
                          {selectedRoomObj && (
                            <span className="text-[10px] text-teal-700 font-semibold">
                              {selectedRoomObj.item_types_count || 0} jenis barang saat ini
                            </span>
                          )}
                        </label>
                        <select
                          value={formData.room_id}
                          onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
                          required
                          className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 text-xs bg-white font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition shadow-2xs"
                        >
                          <option value="">-- Silakan Pilih Ruangan Sasaran --</option>
                          {rooms.map((r) => (
                            <option key={r.id} value={r.id}>
                              {r.room_name} ({r.room_code}) &bull; {r.building || "Gedung Utama"} - {r.floor || "Lantai 1"}
                            </option>
                          ))}
                        </select>
                      </div>

                      {/* Detail Ruangan yang Dipilih */}
                      {selectedRoomObj ? (
                        <div className="pt-2 border-t border-teal-200/80 flex flex-wrap items-center justify-between gap-2 text-[11px] text-teal-900">
                          <div className="flex items-center gap-2">
                            <span className="font-mono font-bold px-2 py-0.5 rounded-md bg-teal-200/70 text-teal-950 text-[10px]">
                              {selectedRoomObj.room_code}
                            </span>
                            <span>{selectedRoomObj.building || "Gedung Utama"} ({selectedRoomObj.floor || "Lantai 1"})</span>
                          </div>
                          <div>
                            <span className="text-teal-700">PIC: </span>
                            <strong>{selectedRoomObj.pic_name || "Belum Ditentukan"}</strong>
                          </div>
                        </div>
                      ) : (
                        <p className="text-[11px] text-teal-700 italic">
                          Pilih ruangan di mana barang-barang ini berada (misal: Ruang Lab Komputer 1, Ruang Kelas X-A, Ruang Guru).
                        </p>
                      )}
                    </div>
                  )}

                  {/* Mode Non-Ruangan (Mobile / Outdoor / Gudang) */}
                  {placementMode === "other" && (
                    <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-2xl space-y-3">
                      <div>
                        <label className="block font-bold text-slate-700 mb-1">Tipe Penempatan Aset Non-Ruangan</label>
                        <select
                          value={formData.placement_type}
                          onChange={(e) => setFormData({ ...formData, placement_type: e.target.value })}
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-slate-800 outline-none"
                        >
                          <option value="mobile">Aset Bergerak / Dibawa Petugas (Kamera, Mic, Laptop)</option>
                          <option value="outdoor">Fasilitas Luar Ruangan (Tiang Bendera, Lapangan, Pos Satpam)</option>
                          <option value="warehouse">Stok Gudang / Cadangan Belum Didistribusikan</option>
                        </select>
                      </div>

                      {formData.placement_type === "mobile" && (
                        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">Nama Pemegang / Custodian</label>
                            <input
                              type="text"
                              value={formData.holder_name}
                              onChange={(e) => setFormData({ ...formData, holder_name: e.target.value })}
                              placeholder="Misal: Tim Humas / Pak Budi"
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                            />
                          </div>
                          <div>
                            <label className="block font-semibold text-slate-700 mb-1">Kontak Pemegang</label>
                            <input
                              type="text"
                              value={formData.holder_contact}
                              onChange={(e) => setFormData({ ...formData, holder_contact: e.target.value })}
                              placeholder="08123xxxx"
                              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                            />
                          </div>
                        </div>
                      )}

                      {formData.placement_type === "outdoor" && (
                        <div className="pt-2">
                          <label className="block font-semibold text-slate-700 mb-1">Lokasi Luar Ruangan *</label>
                          <input
                            type="text"
                            value={formData.outdoor_location}
                            onChange={(e) => setFormData({ ...formData, outdoor_location: e.target.value })}
                            placeholder="Contoh: Lapangan Olahraga, Pos Satpam Depan, Taman Sekolah"
                            className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                          />
                        </div>
                      )}
                    </div>
                  )}

                  {/* ======================================================== */}
                  {/* PANDUAN JIKA RUANGAN BELUM DIPILIH */}
                  {/* ======================================================== */}
                  {placementMode === "room" && !formData.room_id ? (
                    <div className="p-8 text-center bg-slate-50/70 rounded-2xl border-2 border-dashed border-slate-200 text-slate-400">
                      <div className="w-12 h-12 rounded-2xl bg-teal-50 text-teal-600 flex items-center justify-center mx-auto text-xl mb-3 shadow-2xs">
                        <FontAwesomeIcon icon={faDoorOpen} />
                      </div>
                      <h4 className="font-bold text-slate-800 text-sm">Pilih Ruangan di Atas</h4>
                      <p className="text-xs text-slate-500 max-w-sm mx-auto mt-1 leading-relaxed">
                        Silakan pilih ruangan terlebih dahulu pada dropdown di atas. Setelah ruangan dipilih, formulir input detail barang & foto akan aktif secara otomatis.
                      </p>
                    </div>
                  ) : (
                    /* ======================================================== */
                    /* LANGKAH 2: FORM INPUT DETAIL BARANG DI RUANGAN */
                    /* ======================================================== */
                    <div className="space-y-4 pt-1">
                      <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                        <span className="w-5 h-5 rounded-full bg-teal-600 text-white font-bold text-[10px] flex items-center justify-center">
                          2
                        </span>
                        <h4 className="font-bold text-slate-800 text-xs uppercase tracking-wider">
                          Detail Barang & Foto Fisik
                        </h4>
                      </div>

                      {/* FITUR UPLOAD FOTO BARANG DENGAN AUTO-COMPRESS */}
                      <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3">
                        <div className="flex items-center justify-between">
                          <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                            <FontAwesomeIcon icon={faCamera} className="text-teal-600" />
                            <span>Foto Fisik Barang (Auto-Compress)</span>
                          </label>
                          <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                            Kompres Otomatis via Canvas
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
                            <input
                              type="file"
                              ref={fileInputRef}
                              onChange={handlePhotoUpload}
                              accept="image/*"
                              className="hidden"
                            />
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
                          <input
                            type="number"
                            value={formData.price_per_unit}
                            onChange={(e) => setFormData({ ...formData, price_per_unit: parseFloat(e.target.value) || 0 })}
                            placeholder="0"
                            className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none font-mono"
                          />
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
                  )}
                </div>

                {/* Footer Modal dengan Opsi Tetap di Ruangan */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex flex-col sm:flex-row items-center justify-between gap-3 shrink-0">
                  {/* Opsi Tetap di Ruangan (Khusus Tambah Barang Ruangan) */}
                  {!editingItem && placementMode === "room" && formData.room_id ? (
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
                      disabled={placementMode === "room" && !formData.room_id}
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
        {/* MODAL STIKER QR CODE BARANG */}
        {/* ========================================================================= */}
        {selectedQrItem && itemQrDataUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95">
              <div className="flex justify-end">
                <button type="button" onClick={() => setSelectedQrItem(null)} className="p-1 rounded-lg text-slate-400 hover:text-slate-700">
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              {/* Preview Stiker Fisik Barang */}
              <div className="p-4 rounded-2xl bg-white border-2 border-dashed border-teal-400 shadow-xs mt-1 text-slate-900">
                <div className="pb-1 border-b border-slate-200">
                  <p className="text-[10px] font-extrabold uppercase text-teal-800">
                    {settings?.school_name || "INVENTARIS SEKOLAH"}
                  </p>
                  <p className="text-[9px] text-slate-500">Aset Sarana & Prasarana</p>
                </div>

                <div className="my-2.5 flex justify-center">
                  <img src={itemQrDataUrl} alt="QR Code Barang" className="w-40 h-40 object-contain" />
                </div>

                <p className="font-mono text-xs font-black text-slate-900">{selectedQrItem.item_code}</p>
                <p className="text-xs font-bold text-slate-800 mt-0.5 line-clamp-1">{selectedQrItem.name}</p>
                <p className="text-[10px] text-slate-500">{selectedQrItem.brand_type || "Aset Resmi"}</p>
              </div>

              <div className="flex gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={downloadItemQr}
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5"
                >
                  <FontAwesomeIcon icon={faDownload} />
                  <span>Download Stiker</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQrItem(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition"
                >
                  Tutup
                </button>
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
