"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDoorOpen,
  faPlus,
  faMagnifyingGlass,
  faPrint,
  faQrcode,
  faPenToSquare,
  faTrashCan,
  faBuilding,
  faUserTie,
  faBoxesStacked,
  faDownload,
  faXmark,
  faEye,
  faTableList,
  faTableCellsLarge,
  faUsers,
  faPhone,
  faIdCard,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

interface Personnel {
  id: string;
  role: "Guru" | "Pegawai";
  name: string;
  raw_name: string;
  nip: string;
  phone: string;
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
  total_value: number;
}

export default function RuanganPage() {
  const { settings } = useSarpras();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [viewMode, setViewMode] = useState<"table" | "grid">("table");

  // Modal State
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingRoom, setEditingRoom] = useState<Room | null>(null);
  const [formData, setFormData] = useState({
    room_code: "",
    room_name: "",
    building: "Gedung Utama",
    floor: "Lantai 1",
    capacity: 36,
    pic_name: "",
    pic_nip: "",
    pic_phone: "",
    description: "",
  });

  // QR Modal State
  const [selectedQrRoom, setSelectedQrRoom] = useState<Room | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string>("");

  // Personnel (Guru & Pegawai dari SIAK) Searchable Dropdown
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [personnelSearch, setPersonnelSearch] = useState("");
  const [isPersonnelLoading, setIsPersonnelLoading] = useState(false);
  const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);
  const personnelRef = useRef<HTMLDivElement>(null);

  const searchPersonnel = async (query = "") => {
    try {
      setIsPersonnelLoading(true);
      const res = await fetch(`/api/backend/api/sarpras/personnel?q=${encodeURIComponent(query)}`).catch(() =>
        fetch(`http://127.0.0.1:5000/api/sarpras/personnel?q=${encodeURIComponent(query)}`)
      );
      if (res && res.ok) {
        const json = await res.json();
        if (json.success) {
          setPersonnelList(json.personnel || []);
        }
      }
    } catch (err) {
      console.error("Gagal mengambil data guru/pegawai:", err);
    } finally {
      setIsPersonnelLoading(false);
    }
  };

  useEffect(() => {
    if (!isModalOpen) return;
    const timer = setTimeout(() => {
      searchPersonnel(personnelSearch);
    }, 250);
    return () => clearTimeout(timer);
  }, [personnelSearch, isModalOpen]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (personnelRef.current && !personnelRef.current.contains(e.target as Node)) {
        setIsPersonnelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPersonnel = (p: Personnel) => {
    setFormData((prev) => ({
      ...prev,
      pic_name: p.name,
      pic_nip: p.nip,
      pic_phone: p.phone || prev.pic_phone,
    }));
    setPersonnelSearch(p.name);
    setIsPersonnelOpen(false);
  };

  const fetchRooms = async () => {
    try {
      setLoading(true);
      let res: Response;
      try {
        res = await fetch(`/api/backend/api/sarpras/rooms?q=${encodeURIComponent(search)}`);
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch(`http://127.0.0.1:5000/api/sarpras/rooms?q=${encodeURIComponent(search)}`);
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success) {
          setRooms(json.rooms);
        }
      }
    } catch (e) {
      console.error("Gagal mengambil data ruangan:", e);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const timer = setTimeout(() => {
      fetchRooms();
    }, 300);
    return () => clearTimeout(timer);
  }, [search]);

  const handleOpenModal = (room?: Room) => {
    if (room) {
      setEditingRoom(room);
      setFormData({
        room_code: room.room_code,
        room_name: room.room_name,
        building: room.building || "Gedung Utama",
        floor: room.floor || "Lantai 1",
        capacity: room.capacity || 36,
        pic_name: room.pic_name || "",
        pic_nip: room.pic_nip || "",
        pic_phone: room.pic_phone || "",
        description: room.description || "",
      });
      setPersonnelSearch(room.pic_name || "");
    } else {
      setEditingRoom(null);
      setFormData({
        room_code: "",
        room_name: "",
        building: "Gedung Utama",
        floor: "Lantai 1",
        capacity: 36,
        pic_name: "",
        pic_nip: "",
        pic_phone: "",
        description: "",
      });
      setPersonnelSearch("");
    }
    setIsPersonnelOpen(false);
    setIsModalOpen(true);
    searchPersonnel("");
  };

  const handleSaveRoom = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const url = editingRoom
        ? `/api/backend/api/sarpras/rooms/${editingRoom.id}`
        : "/api/backend/api/sarpras/rooms";
      const method = editingRoom ? "PUT" : "POST";

      const res = await fetch(url, {
        method,
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();

      if (json.success) {
        Swal.fire({
          icon: "success",
          title: "Berhasil!",
          text: json.message || "Data ruangan berhasil disimpan",
          timer: 1500,
          showConfirmButton: false,
        });
        setIsModalOpen(false);
        fetchRooms();
      } else {
        Swal.fire({
          icon: "error",
          title: "Gagal",
          text: json.message || "Terjadi kesalahan",
        });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi ke server gagal" });
    }
  };

  const handleDeleteRoom = (room: Room) => {
    Swal.fire({
      title: "Hapus Ruangan?",
      text: `Apakah Anda yakin ingin menghapus "${room.room_name}"? Pastikan tidak ada barang di dalamnya.`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonColor: "#ef4444",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Hapus",
      cancelButtonText: "Batal",
    }).then(async (result) => {
      if (result.isConfirmed) {
        try {
          const res = await fetch(`/api/backend/api/sarpras/rooms/${room.id}`, {
            method: "DELETE",
          });
          const json = await res.json();
          if (json.success) {
            Swal.fire({ icon: "success", title: "Terhapus", text: json.message, timer: 1500, showConfirmButton: false });
            fetchRooms();
          } else {
            Swal.fire({ icon: "error", title: "Gagal Menghapus", text: json.message });
          }
        } catch {
          Swal.fire({ icon: "error", title: "Error", text: "Koneksi ke server gagal" });
        }
      }
    });
  };

  const handleShowQr = async (room: Room) => {
    setSelectedQrRoom(room);
    try {
      const baseUrl = settings?.qr_base_url || "http://localhost:3003";
      const scanUrl = `${baseUrl}/scan/room/${room.room_code}`;
      const dataUrl = await QRCode.toDataURL(scanUrl, {
        width: 320,
        margin: 2,
        color: { dark: "#0f766e", light: "#ffffff" },
      });
      setQrDataUrl(dataUrl);
    } catch (e) {
      console.error("Gagal generate QR code:", e);
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl || !selectedQrRoom) return;
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `QR_PINTU_${selectedQrRoom.room_code}.png`;
    link.click();
  };

  const totalAllUnits = rooms.reduce((acc, r) => acc + (Number(r.total_units) || 0), 0);

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header Seksi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faDoorOpen} className="text-teal-600" />
              <span>Manajemen Ruangan & Kartu Inventaris Ruang (KIR)</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola master ruangan sekolah, cetak dokumen KIR resmi, dan buat stiker QR code pintu
            </p>
          </div>

          <div className="flex items-center gap-2.5">
            {/* View Switcher Toggle */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => setViewMode("table")}
                title="Tampilan Tabel"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "table"
                    ? "bg-white text-teal-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <FontAwesomeIcon icon={faTableList} className="text-xs" />
                <span className="hidden sm:inline">Tabel</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode("grid")}
                title="Tampilan Grid Kartu"
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${
                  viewMode === "grid"
                    ? "bg-white text-teal-700 shadow-2xs"
                    : "text-slate-500 hover:text-slate-800"
                }`}
              >
                <FontAwesomeIcon icon={faTableCellsLarge} className="text-xs" />
                <span className="hidden sm:inline">Kartu</span>
              </button>
            </div>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              <span>Tambah Ruangan</span>
            </button>
          </div>
        </div>

        {/* Pencarian & Ringkasan */}
        <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode ruangan, nama ruang, gedung, atau PIC..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition shadow-2xs"
            />
          </div>

          <div className="flex items-center gap-4 text-xs text-slate-600 self-end sm:self-auto">
            <span className="bg-white px-3 py-1.5 rounded-xl border border-slate-200 shadow-2xs">
              Total <strong className="text-slate-900">{rooms.length}</strong> Ruangan
            </span>
            <span className="bg-teal-50 text-teal-800 px-3 py-1.5 rounded-xl border border-teal-200 font-semibold shadow-2xs">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-600 mr-1.5" />
              {totalAllUnits} Total Unit Aset
            </span>
          </div>
        </div>

        {/* ========================================================================= */}
        {/* VIEW MODE 1: TABEL DATA RUANGAN & KIR (DEFAULT) */}
        {/* ========================================================================= */}
        {viewMode === "table" && (
          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xs overflow-hidden">
            {loading ? (
              <div className="py-16 text-center text-xs text-slate-400">
                <div className="w-6 h-6 border-2 border-teal-500 border-t-transparent rounded-full animate-spin mx-auto mb-2" />
                Memuat data ruangan dan inventaris...
              </div>
            ) : rooms.length === 0 ? (
              <div className="py-16 text-center text-xs text-slate-400">
                <FontAwesomeIcon icon={faDoorOpen} className="text-3xl text-slate-300 mb-2" />
                <p className="font-semibold text-slate-700">Tidak ada ruangan ditemukan</p>
                <p className="text-[11px] text-slate-400 mt-0.5">Coba gunakan kata kunci pencarian lain atau tambahkan ruangan baru.</p>
              </div>
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-slate-50/90 border-b border-slate-200 text-slate-600 font-bold uppercase text-[10px] tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4 w-12 text-center">No</th>
                      <th className="py-3.5 px-4">Kode Ruang</th>
                      <th className="py-3.5 px-4">Nama Ruangan</th>
                      <th className="py-3.5 px-4">Lokasi & Gedung</th>
                      <th className="py-3.5 px-4">Penanggung Jawab (PIC)</th>
                      <th className="py-3.5 px-4 text-center">Kapasitas</th>
                      <th className="py-3.5 px-4 text-center">Total Aset</th>
                      <th className="py-3.5 px-4 text-center">Aset & Dokumen Ruang</th>
                      <th className="py-3.5 px-4 text-right pr-6">Aksi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {rooms.map((room, idx) => (
                      <tr
                        key={room.id}
                        className="hover:bg-teal-50/30 transition-colors group"
                      >
                        {/* NO */}
                        <td className="py-3.5 px-4 text-center text-slate-400 font-mono">
                          {idx + 1}
                        </td>

                        {/* KODE RUANG */}
                        <td className="py-3.5 px-4">
                          <span className="font-mono text-xs font-bold px-2.5 py-1 rounded-lg bg-teal-50 text-teal-800 border border-teal-200/80 inline-block shadow-2xs">
                            {room.room_code}
                          </span>
                        </td>

                        {/* NAMA RUANGAN */}
                        <td className="py-3.5 px-4">
                          <div className="font-bold text-slate-900 group-hover:text-teal-700 transition">
                            {room.room_name}
                          </div>
                          {room.description && (
                            <p className="text-[11px] text-slate-400 truncate max-w-xs mt-0.5" title={room.description}>
                              {room.description}
                            </p>
                          )}
                        </td>

                        {/* LOKASI GEDUNG & LANTAI */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 text-slate-700 font-medium">
                            <FontAwesomeIcon icon={faBuilding} className="text-slate-400 text-xs" />
                            <span>{room.building || "Gedung Utama"}</span>
                          </div>
                          <span className="text-[11px] text-slate-500 block pl-4">
                            {room.floor || "Lantai 1"}
                          </span>
                        </td>

                        {/* PENANGGUNG JAWAB (PIC) */}
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-1.5 font-semibold text-slate-800">
                            <FontAwesomeIcon icon={faUserTie} className="text-slate-400 text-xs" />
                            <span>{room.pic_name || "Belum Ditentukan"}</span>
                          </div>
                          {room.pic_nip && (
                            <span className="text-[10px] text-slate-400 font-mono block pl-4">
                              NIP: {room.pic_nip}
                            </span>
                          )}
                        </td>

                        {/* KAPASITAS */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-slate-100 text-slate-700">
                            <FontAwesomeIcon icon={faUsers} className="text-[10px] text-slate-400" />
                            <span>{room.capacity || 36} Org</span>
                          </span>
                        </td>

                        {/* TOTAL ASET */}
                        <td className="py-3.5 px-4 text-center">
                          <span className="font-bold text-teal-700 text-xs block">
                            {room.item_types_count} Jenis
                          </span>
                          <span className="text-[11px] text-slate-500 font-medium block">
                            ({room.total_units} unit)
                          </span>
                        </td>

                        {/* INPUT BARANG & CETAK KIR */}
                        <td className="py-3.5 px-4 text-center">
                          <div className="inline-flex items-center gap-1.5">
                            <Link
                              href={`/barang?roomId=${room.id}&openAdd=true`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs border border-teal-200 transition active:scale-95 cursor-pointer whitespace-nowrap shadow-2xs"
                              title="Input barang baru ke ruangan ini"
                            >
                              <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                              <span>Barang</span>
                            </Link>

                            <Link
                              href={`/ruangan/${room.id}/kir`}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer whitespace-nowrap"
                            >
                              <FontAwesomeIcon icon={faPrint} className="text-xs" />
                              <span>Cetak KIR</span>
                            </Link>
                          </div>
                        </td>

                        {/* AKSI */}
                        <td className="py-3.5 px-4 text-right pr-6">
                          <div className="inline-flex items-center gap-1.5">
                            {/* Tombol QR Pintu */}
                            <button
                              type="button"
                              onClick={() => handleShowQr(room)}
                              title="Lihat & Download QR Pintu Ruangan"
                              className="w-8 h-8 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            >
                              <FontAwesomeIcon icon={faQrcode} className="text-xs" />
                            </button>

                            {/* Tombol Edit */}
                            <button
                              type="button"
                              onClick={() => handleOpenModal(room)}
                              title="Edit Data Ruangan"
                              className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            >
                              <FontAwesomeIcon icon={faPenToSquare} className="text-xs" />
                            </button>

                            {/* Tombol Hapus */}
                            <button
                              type="button"
                              onClick={() => handleDeleteRoom(room)}
                              title="Hapus Ruangan"
                              className="w-8 h-8 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 flex items-center justify-center transition cursor-pointer shadow-2xs"
                            >
                              <FontAwesomeIcon icon={faTrashCan} className="text-xs" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        )}

        {/* ========================================================================= */}
        {/* VIEW MODE 2: GRID KARTU RUANGAN */}
        {/* ========================================================================= */}
        {viewMode === "grid" && (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {loading ? (
              <div className="col-span-full py-16 text-center text-xs text-slate-400">
                Memuat daftar ruangan...
              </div>
            ) : rooms.length === 0 ? (
              <div className="col-span-full py-16 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
                Tidak ada ruangan ditemukan.
              </div>
            ) : (
              rooms.map((room) => (
                <div
                  key={room.id}
                  className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs hover:shadow-md transition flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-start justify-between gap-3 mb-2">
                      <span className="font-mono text-[11px] font-bold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                        {room.room_code}
                      </span>
                      <span className="text-[11px] font-semibold text-slate-500 flex items-center gap-1">
                        <FontAwesomeIcon icon={faBuilding} className="text-slate-400 text-[10px]" />
                        <span>{room.building || "Gedung Utama"} ({room.floor || "Lantai 1"})</span>
                      </span>
                    </div>

                    <h3 className="text-sm font-bold text-slate-900 leading-snug">
                      {room.room_name}
                    </h3>

                    <div className="mt-3.5 space-y-1.5 text-xs text-slate-600 pt-3 border-t border-slate-100">
                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faUserTie} className="text-slate-400 text-xs" />
                          <span>Penanggung Jawab:</span>
                        </span>
                        <span className="font-semibold text-slate-800">
                          {room.pic_name || "Belum Ditentukan"}
                        </span>
                      </div>

                      <div className="flex items-center justify-between text-[11px]">
                        <span className="text-slate-500 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faBoxesStacked} className="text-slate-400 text-xs" />
                          <span>Total Aset di Ruang:</span>
                        </span>
                        <span className="font-bold text-teal-700">
                          {room.item_types_count} jenis ({room.total_units} unit)
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Tombol Aksi Ruangan */}
                  <div className="mt-5 pt-3.5 border-t border-slate-100 flex items-center justify-between gap-2">
                    <div className="flex items-center gap-1.5">
                      <button
                        type="button"
                        onClick={() => handleShowQr(room)}
                        className="p-2 rounded-lg bg-indigo-50 hover:bg-indigo-100 text-indigo-700 text-xs font-semibold transition cursor-pointer"
                        title="Lihat & Download QR Pintu Ruangan"
                      >
                        <FontAwesomeIcon icon={faQrcode} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleOpenModal(room)}
                        className="p-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-semibold transition cursor-pointer"
                        title="Edit Data Ruangan"
                      >
                        <FontAwesomeIcon icon={faPenToSquare} />
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDeleteRoom(room)}
                        className="p-2 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 text-xs font-semibold transition cursor-pointer"
                        title="Hapus Ruangan"
                      >
                        <FontAwesomeIcon icon={faTrashCan} />
                      </button>
                    </div>

                    <div className="inline-flex items-center gap-1.5">
                      <Link
                        href={`/barang?roomId=${room.id}&openAdd=true`}
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs border border-teal-200 transition active:scale-95 cursor-pointer"
                        title="Input barang ke ruangan ini"
                      >
                        <FontAwesomeIcon icon={faPlus} className="text-[10px]" />
                        <span>+ Input</span>
                      </Link>

                      <Link
                        href={`/ruangan/${room.id}/kir`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition"
                      >
                        <FontAwesomeIcon icon={faPrint} className="text-xs" />
                        <span>Cetak KIR</span>
                      </Link>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        )}

        {/* MODAL TAMBAH / EDIT RUANGAN (RESPONSIF & TIDAK TERPOTONG) */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-lg w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              {/* Modal Header (Fixed / Shrink-0) */}
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-700 border border-teal-100 flex items-center justify-center text-base shadow-2xs">
                    <FontAwesomeIcon icon={faDoorOpen} />
                  </div>
                  <div>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {editingRoom ? "Edit Ruangan" : "Tambah Ruangan Baru"}
                    </h3>
                    <p className="text-[11px] text-slate-500">
                      {editingRoom ? `Perbarui data untuk kode ${editingRoom.room_code}` : "Lengkapi master data ruangan sekolah"}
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
              <form onSubmit={handleSaveRoom} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 text-xs">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kode Ruangan *</label>
                    <input
                      type="text"
                      required
                      value={formData.room_code}
                      onChange={(e) => setFormData({ ...formData, room_code: e.target.value.toUpperCase() })}
                      placeholder="Contoh: R-LAB-KOMP-1, R-KELAS-XA"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                    />
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nama Ruangan *</label>
                    <input
                      type="text"
                      required
                      value={formData.room_name}
                      onChange={(e) => setFormData({ ...formData, room_name: e.target.value })}
                      placeholder="Contoh: Laboratorium Komputer 1, Ruang Kelas X-A"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Gedung</label>
                      <input
                        type="text"
                        value={formData.building}
                        onChange={(e) => setFormData({ ...formData, building: e.target.value })}
                        placeholder="Gedung Utama / Lab"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                    <div>
                      <label className="block font-bold text-slate-700 mb-1">Lantai</label>
                      <input
                        type="text"
                        value={formData.floor}
                        onChange={(e) => setFormData({ ...formData, floor: e.target.value })}
                        placeholder="Lantai 1 / 2"
                        className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                      />
                    </div>
                  </div>

                  {/* PENANGGUNG JAWAB RUANG (PIC) - DROPDOWN AUTOCOMPLETE DARI GURU & PEGAWAI SIAK */}
                  <div className="p-3.5 rounded-2xl bg-teal-50/70 border border-teal-200/90 space-y-3">
                    <div className="relative" ref={personnelRef}>
                      <div className="flex items-center justify-between mb-1">
                        <label className="block text-xs font-bold text-teal-950 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faUserTie} className="text-teal-700" />
                          <span>Penanggung Jawab Ruangan (PIC)</span>
                        </label>
                        <span className="text-[10px] text-teal-700 font-semibold bg-teal-100/80 px-2 py-0.5 rounded-md">
                          Guru & Pegawai SIAK
                        </span>
                      </div>

                      {/* Input Pencarian Nama atau NIP */}
                      <div className="relative">
                        <input
                          type="text"
                          value={personnelSearch}
                          onFocus={() => {
                            setIsPersonnelOpen(true);
                            if (personnelList.length === 0) searchPersonnel(personnelSearch);
                          }}
                          onChange={(e) => {
                            setPersonnelSearch(e.target.value);
                            setFormData((prev) => ({ ...prev, pic_name: e.target.value }));
                            setIsPersonnelOpen(true);
                          }}
                          placeholder="Ketik nama atau NIP guru/pegawai..."
                          className="w-full px-3.5 py-2.5 rounded-xl border border-teal-300 text-xs bg-white font-bold text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none transition shadow-2xs pr-9"
                        />
                        <div className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none">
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
                            <div className="p-4 text-center text-slate-400 text-xs">
                              {isPersonnelLoading ? "Mencari guru & pegawai di SIAK..." : "Tidak ditemukan guru atau pegawai sesuai kata kunci"}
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
                                    {p.nip ? `NIP: ${p.nip}` : "Non-NIP"} {p.phone ? `• Telp: ${p.phone}` : ""}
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

                    {/* Pratinjau NIP & Nomor Kontak Otomatis Terisi */}
                    <div className="grid grid-cols-2 gap-3 pt-1 border-t border-teal-200/60">
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">NIP (Terisi Otomatis)</label>
                        <input
                          type="text"
                          value={formData.pic_nip}
                          onChange={(e) => setFormData({ ...formData, pic_nip: e.target.value })}
                          placeholder="NIP akan terisi otomatis"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white font-mono text-xs outline-none"
                        />
                      </div>
                      <div>
                        <label className="block text-[11px] font-bold text-slate-700 mb-1">No. Kontak / WA</label>
                        <input
                          type="text"
                          value={formData.pic_phone}
                          onChange={(e) => setFormData({ ...formData, pic_phone: e.target.value })}
                          placeholder="Nomor WA aktif"
                          className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-white text-xs outline-none"
                        />
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Keterangan / Fungsi Ruangan</label>
                    <textarea
                      rows={2}
                      value={formData.description}
                      onChange={(e) => setFormData({ ...formData, description: e.target.value })}
                      placeholder="Fungsi atau peruntukan ruangan..."
                      className="w-full px-3.5 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                    />
                  </div>
                </div>

                {/* Modal Footer Buttons (Fixed at bottom / Shrink-0) */}
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-100 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer active:scale-95"
                  >
                    Simpan Ruangan
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL QR CODE PINTU RUANGAN */}
        {selectedQrRoom && qrDataUrl && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-sm w-full p-6 shadow-2xl border border-slate-200 text-center animate-in fade-in zoom-in-95">
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setSelectedQrRoom(null)}
                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              {/* Stiker Pintu Preview */}
              <div className="p-4 rounded-2xl bg-teal-50 border-2 border-dashed border-teal-300 mt-1">
                <span className="text-[10px] font-bold tracking-wider text-teal-800 uppercase block">
                  KARTU INVENTARIS RUANG DIGITAL
                </span>
                <h4 className="text-sm font-extrabold text-slate-900 mt-1">
                  {selectedQrRoom.room_name}
                </h4>
                <p className="font-mono text-xs font-bold text-teal-700">
                  {selectedQrRoom.room_code}
                </p>

                <div className="my-3 flex justify-center bg-white p-2.5 rounded-xl border border-slate-200 shadow-2xs">
                  <img src={qrDataUrl} alt="QR Code Pintu" className="w-48 h-48 object-contain" />
                </div>

                <p className="text-[10px] text-slate-500">
                  Scan dengan kamera HP untuk melihat daftar aset resmi di ruangan ini
                </p>
              </div>

              <div className="flex gap-2.5 mt-4">
                <button
                  type="button"
                  onClick={downloadQr}
                  className="flex-1 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <FontAwesomeIcon icon={faDownload} />
                  <span>Download Stiker QR</span>
                </button>
                <button
                  type="button"
                  onClick={() => setSelectedQrRoom(null)}
                  className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold text-xs hover:bg-slate-50 transition cursor-pointer"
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
