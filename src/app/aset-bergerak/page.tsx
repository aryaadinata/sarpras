"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faMobileScreen,
  faPlus,
  faMagnifyingGlass,
  faPenToSquare,
  faTrashCan,
  faQrcode,
  faDownload,
  faXmark,
  faCamera,
  faCloudArrowUp,
  faUserTie,
  faCheckCircle,
  faPhone,
  faArrowsRotate,
  faLaptop,
  faEye,
  faPrint,
  faCoins,
  faCalendarDays,
  faFolderOpen,
  faSpinner,
  faSave,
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
          reject(new Error("Canvas context tidak tersedia"));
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

interface Item {
  id: number;
  item_code: string;
  name: string;
  category_id: number;
  category_name?: string;
  placement_type: string;
  holder_name?: string;
  holder_contact?: string;
  brand_type?: string;
  serial_number?: string;
  source_fund?: string;
  acquisition_year?: number;
  price_per_unit?: number;
  quantity: number;
  unit: string;
  condition: string;
  notes?: string;
  photo?: string;
}

interface Personnel {
  id: string;
  role: "Guru" | "Pegawai";
  name: string;
  raw_name: string;
  nip: string;
  phone: string;
}

export default function AsetBergerakPage() {
  const { settings, refreshSettings } = useSarpras();

  const [items, setItems] = useState<Item[]>([]);
  const [categories, setCategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  // Filter States
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("all");
  const [selectedCondition, setSelectedCondition] = useState<string>("all");

  // Modal Create / Edit
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingItem, setEditingItem] = useState<Item | null>(null);

  // Photo Upload & Auto-compress States
  const [photoPreview, setPhotoPreview] = useState<string>("");
  const [photoCompressionInfo, setPhotoCompressionInfo] = useState<{
    originalSize: number;
    compressedSize: number;
    savedPercent: number;
  } | null>(null);
  const [isCompressing, setIsCompressing] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Form State Khusus Aset Bergerak (Mobile)
  const [formData, setFormData] = useState({
    item_code: "",
    name: "",
    category_id: "",
    brand_type: "",
    serial_number: "",
    holder_name: "",
    holder_contact: "",
    source_fund: "Dana BOS",
    acquisition_year: new Date().getFullYear(),
    price_per_unit: 0,
    quantity: 1,
    unit: "Unit",
    condition: "Baik",
    notes: "",
    photo: "",
  });

  // Modal Mutasi Pemegang
  const [isMutasiModalOpen, setIsMutasiModalOpen] = useState(false);
  const [mutatingItem, setMutatingItem] = useState<Item | null>(null);
  const [mutasiData, setMutasiData] = useState({
    to_holder: "",
    to_contact: "",
    reason: "",
  });

  // Searchable Dropdown Guru & Pegawai (SIAK)
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [personnelSearch, setPersonnelSearch] = useState("");
  const [isPersonnelLoading, setIsPersonnelLoading] = useState(false);
  const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);
  const personnelRef = useRef<HTMLDivElement>(null);

  // Searchable Dropdown Guru & Pegawai untuk Modal Mutasi
  const [mutasiPersonnelSearch, setMutasiPersonnelSearch] = useState("");
  const [isMutasiPersonnelOpen, setIsMutasiPersonnelOpen] = useState(false);
  const mutasiPersonnelRef = useRef<HTMLDivElement>(null);

  // Modal Label Stiker QR
  const [selectedQrItem, setSelectedQrItem] = useState<Item | null>(null);
  const [itemQrDataUrl, setItemQrDataUrl] = useState<string>("");

  // Modal Cetak Berita Acara Serah Terima (BAST)
  const [bastItem, setBastItem] = useState<Item | null>(null);
  const [bastDate, setBastDate] = useState<string>(() => {
    const now = new Date();
    return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, "0")}-${String(now.getDate()).padStart(2, "0")}`;
  });
  const [bastNumber, setBastNumber] = useState<string>("");
  const [bastFirstPartyRole, setBastFirstPartyRole] = useState<"coordinator" | "headmaster">("coordinator");
  const [bastFirstPartyName, setBastFirstPartyName] = useState<string>("");
  const [bastFirstPartyNip, setBastFirstPartyNip] = useState<string>("");
  const [bastFirstPartyPosition, setBastFirstPartyPosition] = useState<string>("Pengurus Barang / Koordinator Sarpras");
  const [bastSecondPartyName, setBastSecondPartyName] = useState<string>("");
  const [bastSecondPartyNip, setBastSecondPartyNip] = useState<string>("");
  const [bastSecondPartyPosition, setBastSecondPartyPosition] = useState<string>("Guru / Pegawai");
  const [bastIncludeAllHolderItems, setBastIncludeAllHolderItems] = useState<boolean>(false);
  const [bastIncludeSignature, setBastIncludeSignature] = useState<boolean>(true);

  // Lightbox Preview Foto
  const [previewPhotoUrl, setPreviewPhotoUrl] = useState<string | null>(null);

  const fetchItems = async () => {
    try {
      setLoading(true);
      const params = new URLSearchParams();
      params.append("placement_type", "mobile"); // KHUSUS ASET BERGERAK
      if (selectedCategory !== "all") params.append("category_id", selectedCategory);
      if (selectedCondition !== "all") params.append("condition", selectedCondition);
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
      console.error("Gagal mengambil data aset bergerak:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchCategories = async () => {
    try {
      const res = await fetch("/api/backend/api/sarpras/categories").catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/categories")
      );
      if (res.ok) {
        const json = await res.json();
        if (json.success) setCategories(json.categories);
      }
    } catch {}
  };

  useEffect(() => {
    fetchCategories();
  }, []);

  // Fetch data guru & pegawai dari SIAK saat mengetik nama pemegang
  const searchPersonnel = async (query: string) => {
    try {
      setIsPersonnelLoading(true);
      const qParam = encodeURIComponent(query || "");
      const res = await fetch(`/api/backend/api/sarpras/personnel?q=${qParam}`).catch(() =>
        fetch(`http://127.0.0.1:5000/api/sarpras/personnel?q=${qParam}`)
      );
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setPersonnelList(json.personnel);
        }
      }
    } catch (e) {
      console.error("Gagal mengambil daftar guru/pegawai:", e);
    } finally {
      setIsPersonnelLoading(false);
    }
  };

  useEffect(() => {
    if (!isPersonnelOpen) return;
    const timer = setTimeout(() => {
      searchPersonnel(personnelSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [personnelSearch, isPersonnelOpen]);

  useEffect(() => {
    if (!isMutasiPersonnelOpen) return;
    const timer = setTimeout(() => {
      searchPersonnel(mutasiPersonnelSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [mutasiPersonnelSearch, isMutasiPersonnelOpen]);

  // Tutup dropdown saat klik di luar
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (personnelRef.current && !personnelRef.current.contains(event.target as Node)) {
        setIsPersonnelOpen(false);
      }
      if (mutasiPersonnelRef.current && !mutasiPersonnelRef.current.contains(event.target as Node)) {
        setIsMutasiPersonnelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPersonnel = (person: Personnel) => {
    setFormData((prev) => ({
      ...prev,
      holder_name: person.name,
      holder_contact: person.phone || prev.holder_contact,
    }));
    setPersonnelSearch(person.name);
    setIsPersonnelOpen(false);
  };

  const handleSelectMutasiPersonnel = (person: Personnel) => {
    setMutasiData((prev) => ({
      ...prev,
      to_holder: person.name,
      to_contact: person.phone || prev.to_contact,
    }));
    setMutasiPersonnelSearch(person.name);
    setIsMutasiPersonnelOpen(false);
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchItems();
    }, 300);
    return () => clearTimeout(timer);
  }, [selectedCategory, selectedCondition, search]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setPhotoPreview("");
    setPhotoCompressionInfo(null);
    setPersonnelSearch("");
    setIsPersonnelOpen(false);
    setFormData({
      item_code: "",
      name: "",
      category_id: categories[0]?.id ? String(categories[0].id) : "",
      brand_type: "",
      serial_number: "",
      holder_name: "",
      holder_contact: "",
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

  const handleOpenEdit = (it: Item) => {
    setEditingItem(it);
    setPhotoPreview(it.photo || "");
    setPhotoCompressionInfo(null);
    setPersonnelSearch(it.holder_name || "");
    setIsPersonnelOpen(false);
    setFormData({
      item_code: it.item_code,
      name: it.name,
      category_id: it.category_id ? String(it.category_id) : "",
      brand_type: it.brand_type || "",
      serial_number: it.serial_number || "",
      holder_name: it.holder_name || "",
      holder_contact: it.holder_contact || "",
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
      const comp = await compressImage(file, 1200, 1200, 0.78);
      const savedPercent = Math.max(0, Math.round(((comp.originalSize - comp.compressedSize) / comp.originalSize) * 100));

      setPhotoPreview(comp.dataUrl);
      setPhotoCompressionInfo({
        originalSize: comp.originalSize,
        compressedSize: comp.compressedSize,
        savedPercent,
      });

      const uploadData = new FormData();
      uploadData.append("file", comp.blob, `mobile_item_${Date.now()}.jpg`);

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

  // Handle Simpan Aset Bergerak
  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!formData.holder_name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Nama Pemegang Wajib Diisi",
        text: "Silakan cantumkan nama pegawai, guru, atau divisi yang memegang aset ini.",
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
        placement_type: "mobile",
        room_id: null,
        category_id: formData.category_id ? Number(formData.category_id) : null,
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
        Swal.fire({
          icon: "success",
          title: "Berhasil!",
          text: json.message || "Data aset bergerak berhasil disimpan.",
          timer: 1500,
          showConfirmButton: false,
        });
        setIsModalOpen(false);
        fetchItems();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi ke server gagal" });
    }
  };

  // Handle Mutasi Pemegang Aset Bergerak
  const handleOpenMutasi = (it: Item) => {
    setMutatingItem(it);
    setMutasiPersonnelSearch("");
    setIsMutasiPersonnelOpen(false);
    setMutasiData({
      to_holder: "",
      to_contact: "",
      reason: "",
    });
    setIsMutasiModalOpen(true);
  };

  const handleSaveMutasi = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mutatingItem || !mutasiData.to_holder.trim()) return;

    try {
      const payload = {
        to_placement_type: "mobile",
        to_room_id: null,
        to_outdoor_location: null,
        to_holder: mutasiData.to_holder,
        reason: `${mutasiData.reason || "Pengalihan pemegang aset"} (Kontak: ${mutasiData.to_contact || "-"})`,
      };

      const res = await fetch(`/api/backend/api/sarpras/items/${mutatingItem.id}/move`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (json.success) {
        Swal.fire({
          icon: "success",
          title: "Mutasi Berhasil",
          text: `Aset "${mutatingItem.name}" berhasil dialihkan kepada ${mutasiData.to_holder}.`,
          timer: 2000,
          showConfirmButton: false,
        });
        setIsMutasiModalOpen(false);
        fetchItems();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
    }
  };

  const handleDeleteItem = (it: Item) => {
    Swal.fire({
      title: "Hapus Aset Bergerak?",
      text: `Apakah Anda yakin ingin menghapus "${it.name}" (${it.item_code})?`,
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
          Swal.fire({ icon: "error", title: "Error", text: "Koneksi gagal" });
        }
      }
    });
  };

  // Generate QR Stiker Khusus
  const handleOpenQrModal = async (it: Item) => {
    setSelectedQrItem(it);
    try {
      const baseUrl = resolveQrBaseUrl(settings?.qr_base_url);
      const scanUrl = `${baseUrl}/scan/item/${encodeURIComponent(it.item_code)}`;
      const qrData = await QRCode.toDataURL(scanUrl, {
        margin: 1,
        width: 300,
        color: { dark: "#103057", light: "#ffffff" },
      });

      const canvas = document.createElement("canvas");
      canvas.width = 540;
      canvas.height = 360;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, 540, 360);

        ctx.strokeStyle = "#33A4DC";
        ctx.lineWidth = 6;
        ctx.strokeRect(8, 8, 524, 344);

        ctx.fillStyle = "#103057";
        ctx.fillRect(8, 8, 524, 62);

        ctx.fillStyle = "#ffffff";
        ctx.font = "bold 18px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText((settings?.school_name || "SMK NEGERI CONTOH").toUpperCase(), 270, 34);

        ctx.font = "12px sans-serif";
        ctx.fillText("LABEL INVENTARIS ASET BERGERAK (MOBILE)", 270, 53);

        const qrImg = new Image();
        qrImg.src = qrData;
        qrImg.onload = () => {
          ctx.drawImage(qrImg, 24, 90, 180, 180);

          ctx.textAlign = "left";
          ctx.fillStyle = "#103057";
          ctx.font = "bold 13px monospace";
          ctx.fillText(`KODE: ${it.item_code}`, 220, 115);

          ctx.fillStyle = "#1e293b";
          ctx.font = "bold 16px sans-serif";
          ctx.fillText(it.name.length > 25 ? it.name.substring(0, 23) + "..." : it.name, 220, 142);

          ctx.fillStyle = "#475569";
          ctx.font = "12px sans-serif";
          ctx.fillText(`Merk/Tipe: ${it.brand_type || "-"}`, 220, 170);
          ctx.fillText(`No. Seri : ${it.serial_number || "-"}`, 220, 192);

          ctx.fillStyle = "#103057";
          ctx.font = "bold 13px sans-serif";
          ctx.fillText(`Pemegang : ${it.holder_name || "Petugas"}`, 220, 222);

          ctx.fillStyle = "#64748b";
          ctx.font = "11px sans-serif";
          ctx.fillText(`Kontak   : ${it.holder_contact || "-"}`, 220, 242);
          ctx.fillText(`Th: ${it.acquisition_year || "-"} | ${it.source_fund || "-"}`, 220, 262);

          ctx.fillStyle = "#f8fafc";
          ctx.fillRect(14, 290, 512, 45);
          ctx.fillStyle = "#64748b";
          ctx.font = "italic 11px sans-serif";
          ctx.textAlign = "center";
          ctx.fillText("Pindai QR code ini dengan kamera smartphone untuk validasi aset sekolah", 270, 318);

          setItemQrDataUrl(canvas.toDataURL("image/png"));
        };
      }
    } catch (e) {
      console.error("Gagal generate QR aset bergerak:", e);
    }
  };

  const downloadItemQr = () => {
    if (!itemQrDataUrl || !selectedQrItem) return;
    const link = document.createElement("a");
    link.href = itemQrDataUrl;
    link.download = `STIKER_MOBILE_${selectedQrItem.item_code.replace(/\//g, "-")}.png`;
    link.click();
  };

  // Helper ganti Pihak Pertama (Pengurus Barang vs Kepala Sekolah)
  const handleChangeFirstPartyRole = (role: "coordinator" | "headmaster") => {
    setBastFirstPartyRole(role);
    if (role === "headmaster") {
      setBastFirstPartyName(settings?.headmaster_name || "");
      setBastFirstPartyNip(settings?.headmaster_nip || "-");
      setBastFirstPartyPosition(`Kepala ${settings?.school_name || "Sekolah"}`);
    } else {
      setBastFirstPartyName(settings?.sarpras_coordinator_name || "");
      setBastFirstPartyNip(settings?.sarpras_coordinator_nip || "-");
      setBastFirstPartyPosition(
        settings?.sarpras_coordinator_position || "Pengurus Barang / Koordinator Sarpras"
      );
    }
  };

  // Sinkronkan otomatis data Pihak Pertama saat settings selesai dimuat / diperbarui
  useEffect(() => {
    if (!settings) return;
    if (bastFirstPartyRole === "coordinator") {
      setBastFirstPartyName(settings.sarpras_coordinator_name || "");
      setBastFirstPartyNip(settings.sarpras_coordinator_nip || "-");
      setBastFirstPartyPosition(
        settings.sarpras_coordinator_position || "Pengurus Barang / Koordinator Sarpras"
      );
    } else {
      setBastFirstPartyName(settings.headmaster_name || "");
      setBastFirstPartyNip(settings.headmaster_nip || "-");
      setBastFirstPartyPosition(`Kepala ${settings.school_name || "Sekolah"}`);
    }
  }, [settings, bastFirstPartyRole]);

  // Buka Modal Cetak Berita Acara Serah Terima (BAST)
  const handleOpenBastModal = async (it: Item) => {
    setBastItem(it);
    setBastIncludeAllHolderItems(false);

    // Segarkan data dari Profil Pengurus Barang & Pengaturan
    refreshSettings();

    const now = new Date();
    const year = now.getFullYear();
    const monthRoman = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"][now.getMonth()];
    const paddedId = String(it.id).padStart(3, "0");
    setBastNumber(`421.5/${paddedId}/BAST-SARPRAS/${monthRoman}/${year}`);

    // Default Pihak Pertama: Pengurus Barang (ambil langsung dari Profil Pengurus Barang)
    handleChangeFirstPartyRole("coordinator");

    // Default Pihak Kedua (Guru / Pegawai Penerima)
    const holderName = it.holder_name || "";
    setBastSecondPartyName(holderName);
    setBastSecondPartyNip("-");
    setBastSecondPartyPosition("Guru / Pegawai");

    // Cari NIP & Jabatan otomatis dari database SIAK jika nama cocok
    if (holderName) {
      try {
        const qParam = encodeURIComponent(holderName);
        const res = await fetch(`/api/backend/api/sarpras/personnel?q=${qParam}`).catch(() =>
          fetch(`http://127.0.0.1:5000/api/sarpras/personnel?q=${qParam}`)
        );
        if (res.ok) {
          const json = await res.json();
          if (json.success && Array.isArray(json.personnel) && json.personnel.length > 0) {
            const exact =
              json.personnel.find(
                (p: Personnel) =>
                  p.name.toLowerCase() === holderName.toLowerCase() ||
                  p.raw_name?.toLowerCase() === holderName.toLowerCase()
              ) || json.personnel[0];
            if (exact) {
              if (exact.nip) setBastSecondPartyNip(exact.nip);
              if (exact.role) setBastSecondPartyPosition(`${exact.role} ${settings?.school_name || "Sekolah"}`);
            }
          }
        }
      } catch {}
    }
  };

  // Daftar barang yang masuk ke dokumen BAST (1 barang terpilih atau seluruh barang milik pemegang yang sama)
  const bastItemsList = React.useMemo(() => {
    if (!bastItem) return [];
    if (!bastIncludeAllHolderItems || !bastItem.holder_name) return [bastItem];
    return items.filter(
      (i) => (i.holder_name || "").toLowerCase() === (bastItem.holder_name || "").toLowerCase()
    );
  }, [bastItem, bastIncludeAllHolderItems, items]);

  // Format Tanggal Indonesia Lengkap beserta Nama Hari
  const getBastDateDetails = (dateStr: string) => {
    const parts = dateStr.split("-");
    const d =
      parts.length === 3
        ? new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]))
        : new Date();
    const dayName = d.toLocaleDateString("id-ID", { weekday: "long" });
    const fullDate = d.toLocaleDateString("id-ID", {
      day: "numeric",
      month: "long",
      year: "numeric",
    });
    return { dayName, fullDate };
  };

  // Eksekusi Cetak Dokumen BAST (A4 Portrait)
  const handlePrintBastDocument = () => {
    const printArea = document.getElementById("bast-printable-document");
    if (!printArea) {
      window.print();
      return;
    }

    try {
      let iframe = document.getElementById("bast-print-hidden-iframe") as HTMLIFrameElement;
      if (!iframe) {
        iframe = document.createElement("iframe");
        iframe.id = "bast-print-hidden-iframe";
        iframe.style.position = "fixed";
        iframe.style.top = "-9999px";
        iframe.style.left = "-9999px";
        iframe.style.width = "0px";
        iframe.style.height = "0px";
        iframe.style.border = "none";
        document.body.appendChild(iframe);
      }

      const doc = iframe.contentWindow?.document;
      if (doc) {
        const headNodes = Array.from(document.querySelectorAll("style, link[rel='stylesheet']"))
          .map((el) => el.outerHTML)
          .join("\n");

        doc.open();
        doc.write(`<!DOCTYPE html>
<html lang="id">
<head>
  <meta charset="utf-8" />
  <title>BAST - ${bastSecondPartyName || bastItem?.item_code || "Aset Bergerak"}</title>
  ${headNodes}
  <style>
    @page {
      size: A4 portrait;
      margin: 12mm 15mm 12mm 15mm;
    }
    * {
      box-sizing: border-box !important;
      -webkit-print-color-adjust: exact !important;
      print-color-adjust: exact !important;
    }
    html, body {
      margin: 0 !important;
      padding: 0 !important;
      width: 100% !important;
      background: #ffffff !important;
      color: #000000 !important;
      font-family: "Times New Roman", Times, serif !important;
    }
    table {
      border-collapse: collapse !important;
      width: 100% !important;
    }
  </style>
</head>
<body>
  ${printArea.outerHTML}
</body>
</html>`);
        doc.close();

        setTimeout(() => {
          iframe.contentWindow?.focus();
          iframe.contentWindow?.print();
        }, 350);
        return;
      }
    } catch (e) {
      console.warn("Iframe print fallback to window.print", e);
    }

    window.print();
  };

  // Ringkasan Statistik
  const totalItems = items.reduce((sum, it) => sum + (it.quantity || 1), 0);
  const baikCount = items.filter((it) => it.condition === "Baik").reduce((sum, it) => sum + (it.quantity || 1), 0);
  const rusakCount = items.filter((it) => it.condition !== "Baik").reduce((sum, it) => sum + (it.quantity || 1), 0);
  const totalValue = items.reduce((sum, it) => sum + (it.price_per_unit || 0) * (it.quantity || 1), 0);

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header Seksi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faMobileScreen} className="text-teal-600" />
              <span>Inventaris Aset Bergerak (Mobile)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pencatatan aset sekolah yang tidak terikat ruangan dan dipegang oleh pegawai, guru, atau divisi (laptop dinas, kamera, mic, drone, sound portable, dsb.)
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
          >
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            <span>Tambah</span>
          </button>
        </div>

        {/* STATISTIK KARTU KECIL */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Total Aset Bergerak</span>
            <div className="text-xl font-black text-slate-900 mt-1 flex items-baseline gap-1">
              <span>{totalItems}</span>
              <span className="text-xs font-semibold text-slate-400">Unit ({items.length} Jenis)</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-teal-600 block">Kondisi Baik</span>
            <div className="text-xl font-black text-teal-700 mt-1">
              <span>{baikCount}</span>
              <span className="text-xs font-semibold text-slate-400 ml-1">Unit</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-amber-600 block">Rusak / Perlu Servis</span>
            <div className="text-xl font-black text-amber-700 mt-1">
              <span>{rusakCount}</span>
              <span className="text-xs font-semibold text-slate-400 ml-1">Unit</span>
            </div>
          </div>

          <div className="bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
            <span className="text-[11px] font-semibold text-slate-500 block">Estimasi Nilai Total</span>
            <div className="text-lg font-black text-slate-900 mt-1 font-mono">
              Rp {totalValue.toLocaleString("id-ID")}
            </div>
          </div>
        </div>

        {/* BAR PENCARIAN & FILTER DI ATAS TABEL */}
        <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs p-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2.5 flex-1">
            <div className="relative flex-1 sm:w-64">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari kode, nama aset, pemegang, merk..."
                className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
              />
            </div>

            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none"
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
              className="px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white text-slate-700 outline-none"
            >
              <option value="all">Semua Kondisi</option>
              <option value="Baik">Kondisi Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </select>
          </div>
        </div>

        {/* TABEL DATA ASET BERGERAK */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                <tr>
                  <th className="py-3 px-3 w-14 text-center">Foto</th>
                  <th className="py-3 px-4">Kode Aset</th>
                  <th className="py-3 px-4">Nama Aset & Spesifikasi</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Pemegang / Custodian</th>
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
                      Memuat daftar aset bergerak...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={9} className="text-center py-12 text-slate-400">
                      <FontAwesomeIcon icon={faMobileScreen} className="text-3xl text-slate-300 mb-2" />
                      <p className="font-semibold text-slate-700">Belum ada aset bergerak terdaftar</p>
                      <p className="text-[11px] text-slate-400 mt-0.5">
                        Klik tombol <strong>+ Tambah Aset Bergerak</strong> untuk mencatat laptop dinas, kamera, atau perangkat mobile lainnya.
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
                            onClick={() => setPreviewPhotoUrl(it.photo || null)}
                            title="Klik untuk melihat foto resolusi penuh"
                            className="relative w-11 h-11 mx-auto rounded-xl overflow-hidden border border-slate-200 cursor-pointer shadow-2xs hover:scale-110 hover:border-teal-400 transition"
                          >
                            <img src={it.photo} alt={it.name} className="w-full h-full object-cover" />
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
                        <span className="inline-block px-2 py-0.5 rounded bg-slate-100 text-slate-700 text-[11px]">
                          {it.category_name || "-"}
                        </span>
                      </td>

                      {/* PEMEGANG / CUSTODIAN */}
                      <td className="py-3 px-4">
                        <div className="flex items-center gap-1.5 font-bold text-slate-800">
                          <FontAwesomeIcon icon={faUserTie} className="text-teal-600 text-xs" />
                          <span>{it.holder_name || "Belum Ditentukan"}</span>
                        </div>
                        {it.holder_contact && (
                          <div className="flex items-center gap-1 text-[11px] text-slate-500 font-mono mt-0.5">
                            <FontAwesomeIcon icon={faPhone} className="text-[10px] text-slate-400" />
                            <span>{it.holder_contact}</span>
                          </div>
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
                              ? "bg-teal-100 text-teal-800"
                              : it.condition === "Rusak Ringan"
                              ? "bg-amber-100 text-amber-800"
                              : "bg-red-100 text-red-800"
                          }`}
                        >
                          {it.condition}
                        </span>
                      </td>

                      {/* SUMBER DANA & TH */}
                      <td className="py-3 px-4 text-slate-600">
                        <p className="font-medium text-slate-800">{it.source_fund || "BOS"}</p>
                        <p className="text-[10px] text-slate-400">Th {it.acquisition_year || "-"}</p>
                      </td>

                      {/* AKSI */}
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleOpenBastModal(it)}
                            className="h-7 px-2 rounded-lg bg-amber-50 hover:bg-amber-100 text-amber-700 border border-amber-200/80 flex items-center justify-center gap-1 transition cursor-pointer font-bold text-[10px]"
                            title="Cetak Surat Berita Acara Serah Terima Barang (BAST)"
                          >
                            <FontAwesomeIcon icon={faPrint} className="text-[10px]" />
                            <span>BAST</span>
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenQrModal(it)}
                            className="w-7 h-7 rounded-lg bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center transition cursor-pointer"
                            title="Download Stiker QR"
                          >
                            <FontAwesomeIcon icon={faQrcode} className="text-[11px] text-teal-400" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenMutasi(it)}
                            className="w-7 h-7 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center transition cursor-pointer"
                            title="Alihkan Pemegang (Mutasi)"
                          >
                            <FontAwesomeIcon icon={faArrowsRotate} className="text-[11px]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleOpenEdit(it)}
                            className="w-7 h-7 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-600 hover:text-slate-900 flex items-center justify-center transition cursor-pointer"
                            title="Edit Aset"
                          >
                            <FontAwesomeIcon icon={faPenToSquare} className="text-[11px]" />
                          </button>

                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it)}
                            className="w-7 h-7 rounded-lg bg-red-50 hover:bg-red-100 text-red-600 flex items-center justify-center transition cursor-pointer"
                            title="Hapus Aset"
                          >
                            <FontAwesomeIcon icon={faTrashCan} className="text-[11px]" />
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

        {/* ======================================================== */}
        {/* MODAL TAMBAH / EDIT ASET BERGERAK (KHUSUS MOBILE) */}
        {/* ======================================================== */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-2xl w-full shadow-2xl border border-slate-200 max-h-[92vh] flex flex-col overflow-hidden">
              {/* Header Modal */}
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center text-base shadow-2xs">
                    <FontAwesomeIcon icon={faMobileScreen} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      {editingItem ? "Edit Data Aset Bergerak" : "Catat Aset Bergerak Baru (Mobile)"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {editingItem ? `Perbarui data untuk kode ${editingItem.item_code}` : "Aset dinas non-ruangan (laptop, kamera, mic, drone, dsb.)"}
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
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
                  {/* INFORMASI PEMEGANG / CUSTODIAN (DROPDOWN AUTOCOMPLETE GURU & PEGAWAI SIAK) */}
                  <div className="p-4 rounded-2xl bg-teal-50/80 border border-teal-200/90 space-y-3">
                    <div className="flex items-center justify-between pb-1 border-b border-teal-200/60">
                      <div className="flex items-center gap-2">
                        <FontAwesomeIcon icon={faUserTie} className="text-teal-700" />
                        <span className="font-bold text-teal-950 text-xs">Penanggung Jawab / Pemegang Aset (Custodian) *</span>
                      </div>
                      <span className="text-[10px] text-teal-700 font-semibold bg-teal-100/80 px-2 py-0.5 rounded-md">
                        Guru & Pegawai SIAK
                      </span>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <div className="relative" ref={personnelRef}>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nama Pegawai / Pemegang *
                        </label>
                        <div className="relative">
                          <input
                            type="text"
                            required
                            value={personnelSearch}
                            onFocus={() => {
                              setIsPersonnelOpen(true);
                              if (personnelList.length === 0) searchPersonnel(personnelSearch);
                            }}
                            onChange={(e) => {
                              setPersonnelSearch(e.target.value);
                              setFormData((prev) => ({ ...prev, holder_name: e.target.value }));
                              setIsPersonnelOpen(true);
                            }}
                            placeholder="Ketik / cari nama guru atau pegawai..."
                            className="w-full px-3 py-2 rounded-xl border border-teal-300 text-xs bg-white font-bold text-slate-800 outline-none focus:ring-2 focus:ring-teal-500/20 pr-8"
                          />
                          <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">
                            {isPersonnelLoading ? (
                              <FontAwesomeIcon icon={faSpinner} className="animate-spin text-teal-600" />
                            ) : (
                              <FontAwesomeIcon icon={faMagnifyingGlass} />
                            )}
                          </div>
                        </div>

                        {/* Dropdown Menu Hasil Pencarian Guru / Pegawai */}
                        {isPersonnelOpen && (
                          <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-2xl shadow-xl border border-teal-200 max-h-56 overflow-y-auto divide-y divide-slate-100 animate-in fade-in">
                            {personnelList.length === 0 ? (
                              <div className="p-3.5 text-center text-slate-400 text-xs">
                                {isPersonnelLoading
                                  ? "Mencari guru & pegawai di SIAK..."
                                  : "Tidak ditemukan guru/pegawai (bisa tetap diketik manual)"}
                              </div>
                            ) : (
                              personnelList.map((p) => (
                                <button
                                  key={p.id}
                                  type="button"
                                  onClick={() => handleSelectPersonnel(p)}
                                  className="w-full p-2.5 text-left hover:bg-teal-50/80 transition flex items-center justify-between gap-2 cursor-pointer group"
                                >
                                  <div>
                                    <div className="flex items-center gap-1.5">
                                      <span
                                        className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                          p.role === "Guru"
                                            ? "bg-teal-100 text-teal-800"
                                            : "bg-indigo-100 text-indigo-800"
                                        }`}
                                      >
                                        {p.role}
                                      </span>
                                      <span className="font-bold text-slate-900 group-hover:text-teal-700 transition text-xs">
                                        {p.name}
                                      </span>
                                    </div>
                                    <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                      {p.nip ? `NIP: ${p.nip}` : "Non-NIP"} {p.phone ? `• WA: ${p.phone}` : ""}
                                    </p>
                                  </div>
                                  <span className="text-[10px] font-bold text-teal-600 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                                    Pilih &rarr;
                                  </span>
                                </button>
                              ))
                            )}
                          </div>
                        )}
                      </div>

                      <div>
                        <label className="block font-semibold text-slate-700 mb-1">
                          Nomor HP / WhatsApp Pemegang
                        </label>
                        <input
                          type="text"
                          value={formData.holder_contact}
                          onChange={(e) => setFormData({ ...formData, holder_contact: e.target.value })}
                          placeholder="Otomatis terisi / 0812-xxxx-xxxx"
                          className="w-full px-3 py-2 rounded-xl border border-teal-300 text-xs bg-white text-slate-800 outline-none focus:ring-2 focus:ring-teal-500/20"
                        />
                      </div>
                    </div>
                  </div>

                  {/* DETAIL NAMA & KATEGORI */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kode Aset (Opsional)</label>
                      <input
                        type="text"
                        value={formData.item_code}
                        onChange={(e) => setFormData({ ...formData, item_code: e.target.value })}
                        placeholder="Otomatis jika dikosongkan (MOB-2024-...)"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>

                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Kategori Aset *</label>
                      <select
                        value={formData.category_id}
                        onChange={(e) => setFormData({ ...formData, category_id: e.target.value })}
                        required
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      >
                        <option value="">-- Pilih Kategori --</option>
                        {categories.map((c) => (
                          <option key={c.id} value={c.id}>
                            {c.category_name}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="sm:col-span-2">
                      <label className="block font-bold text-slate-700 mb-1">Nama Barang / Aset *</label>
                      <input
                        type="text"
                        required
                        value={formData.name}
                        onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                        placeholder="Contoh: Laptop ASUS ExpertBook B1400 / Kamera Sony A6400"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none focus:ring-2 focus:ring-teal-500/20"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Merk / Tipe Spesifikasi</label>
                      <input
                        type="text"
                        value={formData.brand_type}
                        onChange={(e) => setFormData({ ...formData, brand_type: e.target.value })}
                        placeholder="Contoh: ASUS Core i5 16GB SSD 512GB"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Nomor Seri Pabrik (S/N)</label>
                      <input
                        type="text"
                        value={formData.serial_number}
                        onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                        placeholder="S/N: N8N0CX012..."
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-mono bg-white outline-none"
                      />
                    </div>
                  </div>

                  {/* KONDISI & JUMLAH */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Jumlah</label>
                      <input
                        type="number"
                        min={1}
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Satuan</label>
                      <input
                        type="text"
                        value={formData.unit}
                        onChange={(e) => setFormData({ ...formData, unit: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="block font-semibold text-slate-700 mb-1">Kondisi Fisik</label>
                      <select
                        value={formData.condition}
                        onChange={(e) => setFormData({ ...formData, condition: e.target.value })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      >
                        <option value="Baik">Baik (Berfungsi Normal)</option>
                        <option value="Rusak Ringan">Rusak Ringan (Perlu Servis)</option>
                        <option value="Rusak Berat">Rusak Berat (Tidak Berfungsi)</option>
                      </select>
                    </div>
                  </div>

                  {/* SUMBER DANA, TAHUN & HARGA */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Sumber Dana</label>
                      <input
                        type="text"
                        value={formData.source_fund}
                        onChange={(e) => setFormData({ ...formData, source_fund: e.target.value })}
                        placeholder="Dana BOS Reguler"
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Tahun Pengadaan</label>
                      <input
                        type="number"
                        value={formData.acquisition_year}
                        onChange={(e) => setFormData({ ...formData, acquisition_year: Number(e.target.value) })}
                        className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                      />
                    </div>

                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Harga Beli / Unit (Rp)</label>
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
                          className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs font-mono font-bold text-slate-800 bg-white outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* CATATAN */}
                  <div>
                    <label className="block font-semibold text-slate-700 mb-1">Keterangan / Catatan Serah Terima</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Kelengkapan unit (charger, tas, kartu garansi, dsb.)..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                    />
                  </div>

                  {/* UPLOAD FOTO DENGAN AUTO-COMPRESS (DITARUH PALING AKHIR) */}
                  <div className="p-4 rounded-2xl bg-slate-50/90 border border-slate-200 space-y-3">
                    <div className="flex items-center justify-between">
                      <label className="block font-bold text-slate-800 text-xs flex items-center gap-1.5">
                        <FontAwesomeIcon icon={faCamera} className="text-teal-600" />
                        <span>Foto Fisik Aset (Auto-Compress)</span>
                      </label>
                      <span className="text-[10px] text-teal-700 font-semibold bg-teal-50 px-2 py-0.5 rounded-md border border-teal-200">
                        Auto Compress
                      </span>
                    </div>

                    {photoPreview ? (
                      <div className="flex flex-col sm:flex-row items-center gap-4 bg-white p-3 rounded-xl border border-slate-200">
                        <div className="relative w-28 h-28 rounded-xl overflow-hidden border border-slate-200 shadow-2xs shrink-0 group">
                          <img src={photoPreview} alt="Preview Foto" className="w-full h-full object-cover" />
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
                          {photoCompressionInfo ? (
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
                          ) : (
                            <p className="text-slate-500 text-[11px]">Foto aset terpasang</p>
                          )}

                          <div className="flex items-center gap-2 pt-1">
                            <button
                              type="button"
                              onClick={() => fileInputRef.current?.click()}
                              className="px-3 py-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 font-semibold text-xs transition cursor-pointer"
                            >
                              Ganti Foto
                            </button>
                            <button
                              type="button"
                              onClick={handleRemovePhoto}
                              className="px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-semibold text-xs transition cursor-pointer"
                            >
                              Hapus Foto
                            </button>
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        onClick={() => fileInputRef.current?.click()}
                        className="border-2 border-dashed border-slate-300 hover:border-teal-500 bg-white p-5 rounded-2xl text-center cursor-pointer transition group"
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
                            <p className="font-bold text-slate-700 group-hover:text-teal-700">Klik untuk Ambil / Upload Foto Aset</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Foto kamera ponsel ukuran besar (3–10 MB) otomatis dikompresi menjadi ~100 KB
                            </p>
                          </div>
                        )}
                      </div>
                    )}

                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePhotoUpload}
                      className="hidden"
                    />
                  </div>
                </div>

                {/* Footer Modal */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-3 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-700 font-semibold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer active:scale-95"
                  >
                    <FontAwesomeIcon icon={faSave} className="text-xs" />
                    <span>{editingItem ? "Simpan Perubahan" : "Simpan"}</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL MUTASI PEMEGANG ASET BERGERAK */}
        {/* ======================================================== */}
        {isMutasiModalOpen && mutatingItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <FontAwesomeIcon icon={faArrowsRotate} className="text-indigo-600" />
                  <span>Alihkan Pemegang (Mutasi)</span>
                </div>
                <button
                  type="button"
                  onClick={() => setIsMutasiModalOpen(false)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <form onSubmit={handleSaveMutasi} className="p-5 space-y-4 text-xs">
                <div className="p-3 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-400 uppercase font-bold tracking-wider block">Aset:</span>
                  <p className="font-bold text-slate-800 mt-0.5">{mutatingItem.name} ({mutatingItem.item_code})</p>
                  <p className="text-[11px] text-slate-500">
                    Pemegang saat ini: <strong className="text-teal-700">{mutatingItem.holder_name || "Belum ada"}</strong>
                  </p>
                </div>

                <div className="relative" ref={mutasiPersonnelRef}>
                  <div className="flex items-center justify-between mb-1">
                    <label className="block font-bold text-slate-700">Nama Pemegang Baru *</label>
                    <span className="text-[10px] text-indigo-700 font-semibold bg-indigo-50 px-2 py-0.5 rounded-md">
                      Guru & Pegawai SIAK
                    </span>
                  </div>
                  <div className="relative">
                    <input
                      type="text"
                      required
                      value={mutasiPersonnelSearch}
                      onFocus={() => {
                        setIsMutasiPersonnelOpen(true);
                        if (personnelList.length === 0) searchPersonnel(mutasiPersonnelSearch);
                      }}
                      onChange={(e) => {
                        setMutasiPersonnelSearch(e.target.value);
                        setMutasiData({ ...mutasiData, to_holder: e.target.value });
                        setIsMutasiPersonnelOpen(true);
                      }}
                      placeholder="Ketik / cari nama guru atau pegawai baru..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs font-bold text-slate-800 outline-none focus:ring-2 focus:ring-indigo-500/20 pr-8"
                    />
                    <div className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">
                      {isPersonnelLoading ? (
                        <FontAwesomeIcon icon={faSpinner} className="animate-spin text-indigo-600" />
                      ) : (
                        <FontAwesomeIcon icon={faMagnifyingGlass} />
                      )}
                    </div>
                  </div>

                  {isMutasiPersonnelOpen && (
                    <div className="absolute left-0 right-0 top-full mt-1.5 z-50 bg-white rounded-2xl shadow-xl border border-indigo-200 max-h-48 overflow-y-auto divide-y divide-slate-100 animate-in fade-in">
                      {personnelList.length === 0 ? (
                        <div className="p-3 text-center text-slate-400 text-xs">
                          {isPersonnelLoading
                            ? "Mencari guru & pegawai di SIAK..."
                            : "Tidak ditemukan guru/pegawai (bisa tetap diketik manual)"}
                        </div>
                      ) : (
                        personnelList.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectMutasiPersonnel(p)}
                            className="w-full p-2.5 text-left hover:bg-indigo-50/80 transition flex items-center justify-between gap-2 cursor-pointer group"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`px-1.5 py-0.5 rounded text-[9px] font-bold uppercase tracking-wider ${
                                    p.role === "Guru"
                                      ? "bg-teal-100 text-teal-800"
                                      : "bg-indigo-100 text-indigo-800"
                                  }`}
                                >
                                  {p.role}
                                </span>
                                <span className="font-bold text-slate-900 group-hover:text-indigo-700 transition text-xs">
                                  {p.name}
                                </span>
                              </div>
                              <p className="text-[10px] text-slate-500 font-mono mt-0.5">
                                {p.nip ? `NIP: ${p.nip}` : "Non-NIP"} {p.phone ? `• WA: ${p.phone}` : ""}
                              </p>
                            </div>
                            <span className="text-[10px] font-bold text-indigo-600 opacity-0 group-hover:opacity-100 transition whitespace-nowrap">
                              Pilih &rarr;
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Nomor Kontak / WhatsApp Baru</label>
                  <input
                    type="text"
                    value={mutasiData.to_contact}
                    onChange={(e) => setMutasiData({ ...mutasiData, to_contact: e.target.value })}
                    placeholder="0812-xxxx-xxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>

                <div>
                  <label className="block font-semibold text-slate-700 mb-1">Alasan Serah Terima / Catatan</label>
                  <textarea
                    rows={2}
                    value={mutasiData.reason}
                    onChange={(e) => setMutasiData({ ...mutasiData, reason: e.target.value })}
                    placeholder="Misal: Rotasi tugas kepanitiaan, serah terima jabatan..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                  />
                </div>

                <div className="pt-2 flex items-center justify-end gap-2 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsMutasiModalOpen(false)}
                    className="px-4 py-2 rounded-xl border border-slate-200 text-slate-600 hover:bg-slate-50 font-semibold"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-4 py-2 rounded-xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold shadow-xs active:scale-95"
                  >
                    Simpan Pengalihan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL LABEL STIKER QR CODE */}
        {/* ======================================================== */}
        {selectedQrItem && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-lg w-full shadow-2xl border border-slate-200 overflow-hidden">
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50">
                <div className="flex items-center gap-2 font-bold text-slate-800">
                  <FontAwesomeIcon icon={faQrcode} className="text-teal-600" />
                  <span>Stiker Label QR Aset Bergerak</span>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQrItem(null)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <div className="p-6 text-center space-y-4">
                {itemQrDataUrl ? (
                  <div className="border border-slate-200 p-2 rounded-2xl shadow-inner bg-slate-50 inline-block max-w-full">
                    <img src={itemQrDataUrl} alt="Stiker QR" className="max-w-full h-auto rounded-xl shadow-xs" />
                  </div>
                ) : (
                  <div className="py-12 text-slate-400">
                    <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                    Menghasilkan stiker QR...
                  </div>
                )}

                <div className="flex items-center justify-center">
                  <button
                    type="button"
                    onClick={downloadItemQr}
                    className="w-full inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer"
                  >
                    <FontAwesomeIcon icon={faDownload} />
                    <span>Unduh Gambar Stiker PNG</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ======================================================== */}
        {/* MODAL PRATINJAU & CETAK SURAT BERITA ACARA SERAH TERIMA (BAST) */}
        {/* ======================================================== */}
        {bastItem && (
          <div
            className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200"
            onClick={() => setBastItem(null)}
          >
            <div
              className="bg-slate-100 rounded-2xl sm:rounded-3xl w-full max-w-5xl h-[94vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300 animate-in zoom-in-95 duration-200"
              onClick={(e) => e.stopPropagation()}
            >
              {/* HEADER & PENGATURAN CEPAT SURAT BAST */}
              <div className="px-4 sm:px-6 py-3.5 bg-white border-b border-slate-200 shrink-0 space-y-3">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <div className="w-9 h-9 rounded-xl bg-amber-50 text-amber-700 border border-amber-200 flex items-center justify-center text-sm shrink-0">
                      <FontAwesomeIcon icon={faPrint} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="text-xs sm:text-sm font-black text-slate-900 truncate">
                        Pratinjau Cetak Berita Acara Serah Terima Barang (BAST)
                      </h3>
                      <p className="text-[11px] text-slate-500 truncate">
                        Ditandatangani oleh Pihak Penyerah (Pengurus Barang / Kepala Sekolah) &amp; Penerima ({bastSecondPartyName || "Guru/Pegawai"})
                      </p>
                    </div>
                  </div>

                  {/* Aksi Cetak & Tombol Close di Pojok Kanan Atas */}
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={handlePrintBastDocument}
                      className="h-8 px-4 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs flex items-center gap-1.5 shadow-xs transition active:scale-95 cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faPrint} />
                      <span>Cetak Surat BAST</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setBastItem(null)}
                      title="Tutup Modal"
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                    >
                      <FontAwesomeIcon icon={faXmark} />
                    </button>
                  </div>
                </div>

                {/* Baris Kontrol Pengaturan Surat BAST */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 pt-2 border-t border-slate-100 text-[11px]">
                  {/* Pilih Penyerah: Pengurus Barang vs Kepala Sekolah */}
                  <div>
                    <label className="block font-bold text-slate-600 mb-0.5">Pihak Yang Menyerahkan</label>
                    <select
                      value={bastFirstPartyRole}
                      onChange={(e) => handleChangeFirstPartyRole(e.target.value as "coordinator" | "headmaster")}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-slate-50 font-bold text-slate-800 outline-none focus:border-teal-500 cursor-pointer"
                    >
                      <option value="coordinator">Pengurus Barang / Koordinator Sarpras</option>
                      <option value="headmaster">Kepala Sekolah</option>
                    </select>
                  </div>

                  {/* Nomor Surat BAST */}
                  <div>
                    <label className="block font-bold text-slate-600 mb-0.5">Nomor Surat BAST</label>
                    <input
                      type="text"
                      value={bastNumber}
                      onChange={(e) => setBastNumber(e.target.value)}
                      placeholder="Nomor BAST"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white font-mono text-slate-800 outline-none focus:border-teal-500"
                    />
                  </div>

                  {/* Tanggal Surat */}
                  <div>
                    <label className="block font-bold text-slate-600 mb-0.5">Tanggal Serah Terima</label>
                    <input
                      type="date"
                      value={bastDate}
                      onChange={(e) => setBastDate(e.target.value)}
                      className="w-full px-2.5 py-1.5 rounded-lg border border-slate-200 bg-white text-slate-800 outline-none focus:border-teal-500 cursor-pointer"
                    />
                  </div>
                </div>

                {/* Opsi Tambahan: Gabungkan semua aset pemegang yang sama & Scan TTD */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-1 text-[11px] text-slate-600">
                  <div className="flex flex-wrap items-center gap-4">
                    <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-semibold">
                      <input
                        type="checkbox"
                        checked={bastIncludeSignature}
                        onChange={(e) => setBastIncludeSignature(e.target.checked)}
                        className="w-3.5 h-3.5 text-teal-600 rounded border-slate-300"
                      />
                      <span>Sertakan Scan TTD Penyerah (jika tersedia)</span>
                    </label>

                    {items.filter(
                      (i) => (i.holder_name || "").toLowerCase() === (bastItem.holder_name || "").toLowerCase()
                    ).length > 1 && (
                      <label className="inline-flex items-center gap-1.5 cursor-pointer select-none font-semibold text-teal-700 bg-teal-50 px-2.5 py-0.5 rounded-lg border border-teal-200">
                        <input
                          type="checkbox"
                          checked={bastIncludeAllHolderItems}
                          onChange={(e) => setBastIncludeAllHolderItems(e.target.checked)}
                          className="w-3.5 h-3.5 text-teal-600 rounded border-slate-300"
                        />
                        <span>
                          Gabungkan semua aset yang dipegang oleh {bastItem.holder_name} (
                          {
                            items.filter(
                              (i) =>
                                (i.holder_name || "").toLowerCase() ===
                                (bastItem.holder_name || "").toLowerCase()
                            ).length
                          }{" "}
                          barang)
                        </span>
                      </label>
                    )}
                  </div>
                </div>
              </div>

              {/* AREA PREVIEW KERTAS A4 PORTRAIT */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/70 flex justify-center">
                {(() => {
                  const { dayName, fullDate } = getBastDateDetails(bastDate);
                  const letterheadUrl =
                    settings?.letterhead_image ||
                    "/static/uploads/school_letterhead_1791255670_0bd00d.png";
                  const firstPartyNameDisplay =
                    bastFirstPartyRole === "coordinator"
                      ? settings?.sarpras_coordinator_name || ""
                      : settings?.headmaster_name || "";
                  const firstPartyNipDisplay =
                    bastFirstPartyRole === "coordinator"
                      ? settings?.sarpras_coordinator_nip || "-"
                      : settings?.headmaster_nip || "-";
                  const firstPartyPositionDisplay =
                    bastFirstPartyRole === "coordinator"
                      ? settings?.sarpras_coordinator_position || "Pengurus Barang / Koordinator Sarpras"
                      : `Kepala ${settings?.school_name || "Sekolah"}`;
                  const firstPartyPhoneDisplay =
                    bastFirstPartyRole === "coordinator"
                      ? settings?.sarpras_coordinator_phone || ""
                      : "";
                  const firstPartySkDisplay =
                    bastFirstPartyRole === "coordinator"
                      ? settings?.sarpras_coordinator_sk || ""
                      : "";
                  const firstPartySigUrl =
                    bastFirstPartyRole === "headmaster"
                      ? settings?.headmaster_signature || "/static/uploads/headmaster_sig_1791257072_4fd983.png"
                      : settings?.sarpras_coordinator_signature || "";

                  return (
                    <div className="w-full max-w-[794px] min-w-[680px] bg-white rounded-xl shadow-md border border-slate-300 p-8 sm:p-12 text-slate-950 my-auto">
                      <div
                        id="bast-printable-document"
                        style={{ fontFamily: '"Times New Roman", Times, serif' }}
                        className="w-full text-[12pt] leading-relaxed text-black"
                      >
                        {/* 1. KOP SURAT RESMI SEKOLAH */}
                        {letterheadUrl ? (
                          <div className="w-full mb-4 flex justify-center">
                            <img
                              src={letterheadUrl}
                              alt="Kop Surat Sekolah"
                              className="w-full h-auto max-h-36 object-contain"
                            />
                          </div>
                        ) : (
                          <div className="text-center pb-3 border-b-4 border-double border-black mb-5">
                            <p className="text-sm font-bold uppercase tracking-wider">
                              PEMERINTAH PROVINSI BALI
                            </p>
                            <p className="text-sm font-bold uppercase tracking-wider">
                              DINAS PENDIDIKAN KEPEMUDAAN DAN OLAHRAGA
                            </p>
                            <h1 className="text-lg font-black uppercase mt-0.5">
                              {settings?.school_name || "SMA NEGERI 4 SINGARAJA"}
                            </h1>
                            <p className="text-xs mt-0.5">
                              {settings?.school_address || "Jalan Melati, Kelurahan Banjar Jawa, Singaraja"}
                            </p>
                          </div>
                        )}

                        {/* 2. JUDUL SURAT BERITA ACARA */}
                        <div className="text-center my-4">
                          <h2 className="text-[13pt] font-bold uppercase underline underline-offset-4 tracking-wide">
                            BERITA ACARA SERAH TERIMA BARANG INVENTARIS SEKOLAH
                          </h2>
                          <p className="text-[11pt] font-semibold mt-1">
                            Nomor: {bastNumber || "................................................."}
                          </p>
                        </div>

                        {/* 3. PARAGRAF PEMBUKA */}
                        <p className="text-[11.5pt] text-justify mb-3">
                          Pada hari ini, <strong>{dayName}</strong>, tanggal <strong>{fullDate}</strong>, bertempat di{" "}
                          <strong>{settings?.school_name || "SMA Negeri 4 Singaraja"}</strong>, kami yang bertanda tangan di bawah ini:
                        </p>

                        {/* 4. IDENTITAS PIHAK PERTAMA & PIHAK KEDUA */}
                        <div className="space-y-3 mb-4 text-[11.5pt] pl-2">
                          {/* Pihak Pertama */}
                          <div>
                            <table className="w-full text-[11.5pt]">
                              <tbody>
                                <tr>
                                  <td className="w-6 align-top font-bold">I.</td>
                                  <td className="w-36 align-top">Nama</td>
                                  <td className="w-4 align-top">:</td>
                                  <td className="font-bold">{firstPartyNameDisplay || "................................................."}</td>
                                </tr>
                                <tr>
                                  <td />
                                  <td className="align-top">NIP</td>
                                  <td className="align-top">:</td>
                                  <td>{firstPartyNipDisplay || "-"}</td>
                                </tr>
                                <tr>
                                  <td />
                                  <td className="align-top">Jabatan</td>
                                  <td className="align-top">:</td>
                                  <td>{firstPartyPositionDisplay}</td>
                                </tr>
                                {firstPartySkDisplay && (
                                  <tr>
                                    <td />
                                    <td className="align-top">Nomor SK</td>
                                    <td className="align-top">:</td>
                                    <td>{firstPartySkDisplay}</td>
                                  </tr>
                                )}
                                {firstPartyPhoneDisplay && (
                                  <tr>
                                    <td />
                                    <td className="align-top">No. Telp / HP</td>
                                    <td className="align-top">:</td>
                                    <td>{firstPartyPhoneDisplay}</td>
                                  </tr>
                                )}
                                <tr>
                                  <td />
                                  <td colSpan={3} className="pt-1 text-justify">
                                    Selanjutnya dalam Berita Acara ini disebut sebagai{" "}
                                    <strong>PIHAK PERTAMA (Yang Menyerahkan)</strong>.
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>

                          {/* Pihak Kedua */}
                          <div>
                            <table className="w-full text-[11.5pt]">
                              <tbody>
                                <tr>
                                  <td className="w-6 align-top font-bold">II.</td>
                                  <td className="w-36 align-top">Nama</td>
                                  <td className="w-4 align-top">:</td>
                                  <td className="font-bold">{bastSecondPartyName || "................................................."}</td>
                                </tr>
                                <tr>
                                  <td />
                                  <td className="align-top">NIP</td>
                                  <td className="align-top">:</td>
                                  <td>{bastSecondPartyNip || "-"}</td>
                                </tr>
                                <tr>
                                  <td />
                                  <td className="align-top">Jabatan / Unit</td>
                                  <td className="align-top">:</td>
                                  <td>{bastSecondPartyPosition}</td>
                                </tr>
                                {bastItem.holder_contact && (
                                  <tr>
                                    <td />
                                    <td className="align-top">No. Telp / HP</td>
                                    <td className="align-top">:</td>
                                    <td>{bastItem.holder_contact}</td>
                                  </tr>
                                )}
                                <tr>
                                  <td />
                                  <td colSpan={3} className="pt-1 text-justify">
                                    Selanjutnya dalam Berita Acara ini disebut sebagai{" "}
                                    <strong>PIHAK KEDUA (Yang Menerima)</strong>.
                                  </td>
                                </tr>
                              </tbody>
                            </table>
                          </div>
                        </div>

                        {/* 5. PERNYATAAN SERAH TERIMA & TABEL RINCIAN BARANG */}
                        <p className="text-[11.5pt] text-justify mb-2.5">
                          <strong>PIHAK PERTAMA</strong> telah menyerahkan kepada <strong>PIHAK KEDUA</strong>, dan{" "}
                          <strong>PIHAK KEDUA</strong> telah menerima dari <strong>PIHAK PERTAMA</strong> berupa barang inventaris milik sekolah (Aset Bergerak) dengan rincian sebagai berikut:
                        </p>

                        <div className="my-3">
                          <table className="w-full border-collapse border border-black text-[10.5pt]">
                            <thead>
                              <tr className="bg-slate-100 text-center font-bold">
                                <th className="border border-black py-1.5 px-2 w-10">No</th>
                                <th className="border border-black py-1.5 px-2.5 w-32">Kode Barang</th>
                                <th className="border border-black py-1.5 px-2.5">Nama Barang / Aset</th>
                                <th className="border border-black py-1.5 px-2.5">Merk / Tipe / No. Seri</th>
                                <th className="border border-black py-1.5 px-2 w-16">Tahun</th>
                                <th className="border border-black py-1.5 px-2 w-20">Jumlah</th>
                                <th className="border border-black py-1.5 px-2 w-24">Kondisi</th>
                              </tr>
                            </thead>
                            <tbody>
                              {bastItemsList.map((rowIt, idx) => (
                                <tr key={rowIt.id}>
                                  <td className="border border-black py-1.5 px-2 text-center">{idx + 1}</td>
                                  <td className="border border-black py-1.5 px-2.5 font-mono text-[10pt] font-semibold">
                                    {rowIt.item_code}
                                  </td>
                                  <td className="border border-black py-1.5 px-2.5 font-bold">
                                    {rowIt.name}
                                  </td>
                                  <td className="border border-black py-1.5 px-2.5">
                                    {rowIt.brand_type || "-"}
                                    {rowIt.serial_number ? ` (S/N: ${rowIt.serial_number})` : ""}
                                  </td>
                                  <td className="border border-black py-1.5 px-2 text-center">
                                    {rowIt.acquisition_year || "-"}
                                  </td>
                                  <td className="border border-black py-1.5 px-2 text-center font-bold">
                                    {rowIt.quantity} {rowIt.unit || "Unit"}
                                  </td>
                                  <td className="border border-black py-1.5 px-2 text-center font-semibold">
                                    {rowIt.condition || "Baik"}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>

                        {/* 6. KETENTUAN & TANGGUNG JAWAB */}
                        <div className="text-[11pt] text-justify space-y-1.5 my-3">
                          <p>Dengan ditandatanganinya Berita Acara Serah Terima ini, maka berlaku ketentuan sebagai berikut:</p>
                          <ol className="list-decimal pl-5 space-y-1">
                            <li>
                              Barang inventaris tersebut di atas digunakan untuk menunjang pelaksanaan tugas kedinasan dan kegiatan pembelajaran di{" "}
                              <strong>{settings?.school_name || "sekolah"}</strong>.
                            </li>
                            <li>
                              <strong>PIHAK KEDUA</strong> bertanggung jawab penuh atas pemeliharaan, penggunaan, keamanan, dan keutuhan barang selama berada dalam penguasaannya.
                            </li>
                            <li>
                              Apabila terjadi kerusakan, kehilangan, atau ketika <strong>PIHAK KEDUA</strong> mengalami mutasi tugas / purna tugas, maka barang wajib dilaporkan dan dikembalikan kepada sekolah melalui <strong>PIHAK PERTAMA</strong>.
                            </li>
                          </ol>
                        </div>

                        <p className="text-[11.5pt] text-justify mb-6">
                          Demikian Berita Acara Serah Terima Barang ini dibuat dengan sebenarnya dalam rangkap 2 (dua) untuk dapat dipergunakan sebagaimana mestinya.
                        </p>

                        {/* 7. BLOK TANDA TANGAN DUA BELAH PIHAK */}
                        <div className="grid grid-cols-2 gap-8 text-[11.5pt] pt-2">
                          {/* KIRI: PIHAK KEDUA (YANG MENERIMA - GURU/PEGAWAI) */}
                          <div className="flex flex-col items-center justify-between min-h-[145px] text-center">
                            <div>
                              <p className="leading-snug">&nbsp;</p>
                              <p className="font-bold uppercase">PIHAK KEDUA</p>
                              <p className="text-[11pt]">Yang Menerima,</p>
                            </div>

                            <div className="h-[2.1cm] w-full" />

                            <div>
                              <p className="font-bold underline whitespace-nowrap">
                                {bastSecondPartyName || "( ..................................................... )"}
                              </p>
                              <p className="text-[10.5pt] mt-0.5">
                                NIP. {bastSecondPartyNip && bastSecondPartyNip !== "-" ? bastSecondPartyNip : "...................................................."}
                              </p>
                            </div>
                          </div>

                          {/* KANAN: PIHAK PERTAMA (YANG MENYERAHKAN - PENGURUS BARANG / KEPALA SEKOLAH) */}
                          <div className="relative flex flex-col items-center justify-between min-h-[145px] text-center">
                            <div className="z-10 relative">
                              <p className="leading-snug">Singaraja, {fullDate}</p>
                              <p className="font-bold uppercase">PIHAK PERTAMA</p>
                              <p className="text-[11pt]">
                                Yang Menyerahkan ({bastFirstPartyRole === "headmaster" ? "Kepala Sekolah" : firstPartyPositionDisplay}),
                              </p>
                            </div>

                            <div className="h-[2.1cm] w-full" />

                            <div className="z-10 relative">
                              <p className="font-bold underline whitespace-nowrap">
                                {firstPartyNameDisplay || "( ..................................................... )"}
                              </p>
                              <p className="text-[10.5pt] mt-0.5">
                                NIP. {firstPartyNipDisplay && firstPartyNipDisplay !== "-" ? firstPartyNipDisplay : "...................................................."}
                              </p>
                            </div>

                            {/* SCAN TTD & CAP JIKA DICENTANG */}
                            {bastIncludeSignature && firstPartySigUrl && (
                              <img
                                src={firstPartySigUrl}
                                alt="TTD Pihak Pertama"
                                style={{
                                  height: "3.8cm",
                                  width: "auto",
                                  top: "28px",
                                  left: "50%",
                                  transform: "translateX(-60%)",
                                  mixBlendMode: "multiply",
                                }}
                                className="absolute max-w-none object-contain pointer-events-none z-20 select-none"
                              />
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>
            </div>
          </div>
        )}

        {/* LIGHTBOX PREVIEW FOTO */}
        {previewPhotoUrl && (
          <div
            onClick={() => setPreviewPhotoUrl(null)}
            className="fixed inset-0 z-60 flex items-center justify-center p-4 bg-black/80 backdrop-blur-xs cursor-pointer animate-in fade-in"
          >
            <div className="relative max-w-3xl max-h-[85vh] rounded-2xl overflow-hidden bg-slate-900 shadow-2xl border border-slate-700">
              <button
                type="button"
                onClick={() => setPreviewPhotoUrl(null)}
                className="absolute top-3 right-3 w-8 h-8 rounded-full bg-black/60 text-white flex items-center justify-center hover:bg-black transition cursor-pointer z-10"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
              <img src={previewPhotoUrl} alt="Foto Aset" className="max-w-full max-h-[85vh] object-contain" />
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}
