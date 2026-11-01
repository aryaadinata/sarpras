"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBoxesStacked,
  faPlus,
  faMagnifyingGlass,
  faFilter,
  faDoorOpen,
  faMobileScreen,
  faTree,
  faWarehouse,
  faQrcode,
  faPenToSquare,
  faTrashCan,
  faArrowsUpDown,
  faDownload,
  faXmark,
  faPrint,
  faCheck,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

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

  useEffect(() => {
    if (searchParams.get("action") === "create") {
      handleOpenCreate();
    }
  }, [searchParams]);

  const handleOpenCreate = () => {
    setEditingItem(null);
    setFormData({
      item_code: "",
      name: "",
      category_id: categories[0]?.id ? String(categories[0].id) : "",
      placement_type: "room",
      room_id: rooms[0]?.id ? String(rooms[0].id) : "",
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
    });
    setIsModalOpen(true);
  };

  const handleOpenEdit = (it: any) => {
    setEditingItem(it);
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
    });
    setIsModalOpen(true);
  };

  const handleSaveItem = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingItem
        ? `/api/backend/api/sarpras/items/${editingItem.id}`
        : "/api/backend/api/sarpras/items";
      const method = editingItem ? "PUT" : "POST";

      const payload = {
        ...formData,
        category_id: formData.category_id ? Number(formData.category_id) : null,
        room_id: formData.placement_type === "room" && formData.room_id ? Number(formData.room_id) : null,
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
        Swal.fire({ icon: "success", title: "Berhasil", text: json.message, timer: 1500, showConfirmButton: false });
        setIsModalOpen(false);
        fetchItems();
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
              Pencatatan barang di ruangan fisik, aset bergerak, fasilitas luar ruangan, dan gudang
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
          >
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            <span>Tambah Aset Baru</span>
          </button>
        </div>

        {/* TABS TIPE PENEMPATAN */}
        <div className="flex flex-wrap items-center gap-2 border-b border-slate-200 pb-2">
          {[
            { id: "all", label: "Semua Aset", icon: faBoxesStacked },
            { id: "room", label: "Ruangan Fisik", icon: faDoorOpen },
            { id: "mobile", label: "Aset Bergerak (Mobile)", icon: faMobileScreen },
            { id: "outdoor", label: "Luar Ruangan (Outdoor)", icon: faTree },
            { id: "warehouse", label: "Stok Gudang", icon: faWarehouse },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold transition cursor-pointer ${
                activeTab === tab.id
                  ? "bg-teal-600 text-white shadow-2xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              <FontAwesomeIcon icon={tab.icon} className="text-[11px]" />
              <span>{tab.label}</span>
            </button>
          ))}
        </div>

        {/* BAR FILTER & PENCARIAN */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 bg-white p-4 rounded-2xl border border-slate-200 shadow-2xs">
          {/* Input Search */}
          <div className="relative">
            <FontAwesomeIcon icon={faMagnifyingGlass} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode, nama aset, merk..."
              className="w-full pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
            />
          </div>

          {/* Filter Kategori */}
          <div>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 outline-none bg-white"
            >
              <option value="all">Semua Kategori</option>
              {categories.map((c) => (
                <option key={c.id} value={c.id}>{c.category_name}</option>
              ))}
            </select>
          </div>

          {/* Filter Kondisi */}
          <div>
            <select
              value={selectedCondition}
              onChange={(e) => setSelectedCondition(e.target.value)}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 outline-none bg-white"
            >
              <option value="all">Semua Kondisi</option>
              <option value="Baik">Kondisi Baik</option>
              <option value="Rusak Ringan">Rusak Ringan (RR)</option>
              <option value="Rusak Berat">Rusak Berat (RB)</option>
            </select>
          </div>

          {/* Filter Ruangan (Hanya relevan jika tab all atau room) */}
          <div>
            <select
              value={selectedRoom}
              onChange={(e) => setSelectedRoom(e.target.value)}
              disabled={activeTab === "mobile" || activeTab === "outdoor" || activeTab === "warehouse"}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs text-slate-700 outline-none bg-white disabled:bg-slate-100 disabled:text-slate-400"
            >
              <option value="all">Semua Ruangan</option>
              {rooms.map((r) => (
                <option key={r.id} value={r.id}>{r.room_name}</option>
              ))}
            </select>
          </div>
        </div>

        {/* TABEL INVENTARIS BARANG */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Kode Aset</th>
                  <th className="py-3 px-4">Nama Barang</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Penempatan / Lokasi</th>
                  <th className="py-3 px-4 text-center">Jumlah</th>
                  <th className="py-3 px-4 text-center">Kondisi</th>
                  <th className="py-3 px-4">Sumber Dana / Th</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      Memuat daftar inventaris barang...
                    </td>
                  </tr>
                ) : items.length === 0 ? (
                  <tr>
                    <td colSpan={8} className="text-center py-10 text-slate-400">
                      Tidak ada barang inventaris sesuai filter.
                    </td>
                  </tr>
                ) : (
                  items.map((it) => (
                    <tr key={it.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-mono font-bold text-teal-700">
                        {it.item_code}
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{it.name}</p>
                        {it.brand_type && (
                          <p className="text-[11px] text-slate-500 mt-0.5">
                            {it.brand_type} {it.serial_number ? `&bull; S/N: ${it.serial_number}` : ""}
                          </p>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600">
                        {it.category_name || "-"}
                      </td>
                      <td className="py-3 px-4">
                        {it.placement_type === "room" ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faDoorOpen} className="text-[10px]" />
                            <span>{it.room_name || it.room_code || "Ruangan"}</span>
                          </span>
                        ) : it.placement_type === "mobile" ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faMobileScreen} className="text-[10px]" />
                            <span>Aset Bergerak: {it.holder_name || "Petugas"}</span>
                          </span>
                        ) : it.placement_type === "outdoor" ? (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-amber-50 text-amber-800 border border-amber-200 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faTree} className="text-[10px]" />
                            <span>{it.outdoor_location || "Luar Ruangan"}</span>
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-semibold">
                            <FontAwesomeIcon icon={faWarehouse} className="text-[10px]" />
                            <span>Stok Gudang</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {it.quantity} {it.unit || "Unit"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            it.condition === "Baik"
                              ? "bg-emerald-100 text-emerald-700"
                              : it.condition === "Rusak Ringan"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {it.condition}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-slate-600 text-[11px]">
                        <p>{it.source_fund || "BOS"}</p>
                        <p className="text-slate-400">Th. {it.acquisition_year}</p>
                      </td>
                      <td className="py-3 px-4 text-center">
                        <div className="inline-flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() => handleShowItemQr(it)}
                            className="p-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 transition cursor-pointer"
                            title="Lihat & Download Stiker QR Barang"
                          >
                            <FontAwesomeIcon icon={faQrcode} className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenMove(it)}
                            className="p-1.5 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 transition cursor-pointer"
                            title="Mutasi / Pindahkan Lokasi"
                          >
                            <FontAwesomeIcon icon={faArrowsUpDown} className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleOpenEdit(it)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 transition cursor-pointer"
                            title="Edit Data Barang"
                          >
                            <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteItem(it)}
                            className="p-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 transition cursor-pointer"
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

        {/* MODAL TAMBAH / EDIT BARANG (RESPONSIF & TIDAK TERPOTONG) */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-2xl w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              {/* Modal Header (Fixed / Shrink-0) */}
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center text-base shadow-2xs">
                    <FontAwesomeIcon icon={faBoxesStacked} />
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 text-sm sm:text-base">
                      {editingItem ? "Edit Data Barang / Aset" : "Pencatatan Barang Inventaris Baru"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {editingItem ? `Perbarui data untuk kode ${editingItem.item_code}` : "Lengkapi formulir pencatatan sarpras sekolah"}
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

              {/* Modal Form with Scrollable Body & Fixed Footer */}
              <form onSubmit={handleSaveItem} className="flex-1 flex flex-col min-h-0">
                {/* Scrollable Body Container */}
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-4 text-xs">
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
                        placeholder="Contoh: Laptop Asus VivoBook, Proyektor Epson, Meja Guru"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition"
                      />
                    </div>
                  </div>

                  {/* Baris 2: Kategori & Tipe Penempatan */}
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
                      <label className="block font-bold text-slate-700 mb-1">Tipe Penempatan Aset *</label>
                      <select
                        value={formData.placement_type}
                        onChange={(e) => setFormData({ ...formData, placement_type: e.target.value })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs bg-white font-semibold text-teal-800 focus:border-teal-500 outline-none transition"
                      >
                        <option value="room">Ruangan Fisik (Masuk ke KIR Ruang)</option>
                        <option value="mobile">Aset Bergerak / Dibawa Petugas</option>
                        <option value="outdoor">Fasilitas Luar Ruangan (Outdoor)</option>
                        <option value="warehouse">Stok Gudang / Belum Terdistribusi</option>
                      </select>
                    </div>
                  </div>

                  {/* Sub-form Kondisional berdasarkan Tipe Penempatan */}
                  {formData.placement_type === "room" && (
                    <div className="p-3.5 bg-teal-50/70 border border-teal-200 rounded-xl">
                      <label className="block font-bold text-teal-900 mb-1">Pilih Ruangan Penempatan *</label>
                      <select
                        value={formData.room_id}
                        onChange={(e) => setFormData({ ...formData, room_id: e.target.value })}
                        required
                        className="w-full px-3 py-2.5 rounded-xl border border-teal-300 text-xs bg-white outline-none font-bold"
                      >
                        <option value="">Pilih Ruangan</option>
                        {rooms.map((r) => (
                          <option key={r.id} value={r.id}>{r.room_name} ({r.room_code})</option>
                        ))}
                      </select>
                    </div>
                  )}

                  {formData.placement_type === "mobile" && (
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 p-3.5 bg-indigo-50/70 border border-indigo-200 rounded-xl">
                      <div>
                        <label className="block font-bold text-indigo-900 mb-1">Nama Pemegang Aset (Custodian)</label>
                        <input
                          type="text"
                          value={formData.holder_name}
                          onChange={(e) => setFormData({ ...formData, holder_name: e.target.value })}
                          placeholder="Contoh: Pak Budi (Tim Humas / Guru TIK)"
                          className="w-full px-3 py-2.5 rounded-xl border border-indigo-300 text-xs bg-white outline-none"
                        />
                      </div>
                      <div>
                        <label className="block font-bold text-indigo-900 mb-1">Kontak Pemegang Aset</label>
                        <input
                          type="text"
                          value={formData.holder_contact}
                          onChange={(e) => setFormData({ ...formData, holder_contact: e.target.value })}
                          placeholder="08123xxxx"
                          className="w-full px-3 py-2.5 rounded-xl border border-indigo-300 text-xs bg-white outline-none"
                        />
                      </div>
                    </div>
                  )}

                  {formData.placement_type === "outdoor" && (
                    <div className="p-3.5 bg-amber-50/70 border border-amber-200 rounded-xl">
                      <label className="block font-bold text-amber-900 mb-1">Lokasi Luar Ruangan *</label>
                      <input
                        type="text"
                        value={formData.outdoor_location}
                        onChange={(e) => setFormData({ ...formData, outdoor_location: e.target.value })}
                        placeholder="Contoh: Lapangan Upacara Utama, Pos Satpam Gerbang Depan, Parkir Guru"
                        className="w-full px-3 py-2.5 rounded-xl border border-amber-300 text-xs bg-white outline-none font-bold"
                      />
                    </div>
                  )}

                  {/* Merk, Tipe & Nomor Seri */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Merk / Model / Spesifikasi</label>
                      <input
                        type="text"
                        value={formData.brand_type}
                        onChange={(e) => setFormData({ ...formData, brand_type: e.target.value })}
                        placeholder="Contoh: Epson EB-X400, Olympic, Honda Vario"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Nomor Seri Fisik (Serial No)</label>
                      <input
                        type="text"
                        value={formData.serial_number}
                        onChange={(e) => setFormData({ ...formData, serial_number: e.target.value })}
                        placeholder="S/N pada stiker barang pabrik"
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* Jumlah, Satuan & Kondisi */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Jumlah Fisik</label>
                      <input
                        type="number"
                        min={1}
                        value={formData.quantity}
                        onChange={(e) => setFormData({ ...formData, quantity: parseInt(e.target.value) || 1 })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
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
                      <label className="block font-bold text-slate-700 mb-1">Kondisi Fisik</label>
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

                  {/* Sumber Dana, Tahun & Harga */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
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
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Harga Per Unit (Rp)</label>
                      <input
                        type="number"
                        value={formData.price_per_unit}
                        onChange={(e) => setFormData({ ...formData, price_per_unit: parseFloat(e.target.value) || 0 })}
                        className="w-full px-3 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* Catatan */}
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Catatan Tambahan</label>
                    <textarea
                      rows={2}
                      value={formData.notes}
                      onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                      placeholder="Keterangan spesifikasi tambahan atau nomor invoice..."
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Modal Footer Buttons (Fixed at bottom / Shrink-0) */}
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
                    <span>Simpan Aset</span>
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL MUTASI LOKASI */}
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

        {/* MODAL STIKER QR CODE BARANG */}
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
      </div>
    </DashboardShell>
  );
}

