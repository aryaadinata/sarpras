"use client";

import React, { useState, useEffect } from "react";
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
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import QRCode from "qrcode";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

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
    }
    setIsModalOpen(true);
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
            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              <span>Tambah Ruangan</span>
            </button>
          </div>
        </div>

        {/* Pencarian & Filter */}
        <div className="flex items-center justify-between gap-4">
          <div className="relative flex-1 max-w-md">
            <FontAwesomeIcon
              icon={faMagnifyingGlass}
              className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
            />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Cari kode ruangan, nama ruang, atau gedung..."
              className="w-full pl-9 pr-4 py-2.5 rounded-xl bg-white border border-slate-200 text-xs text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 transition shadow-2xs"
            />
          </div>
          <span className="text-xs text-slate-500 font-medium hidden sm:inline">
            Total {rooms.length} Ruangan
          </span>
        </div>

        {/* Grid Kartu Ruangan */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {loading ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400">
              Memuat daftar ruangan...
            </div>
          ) : rooms.length === 0 ? (
            <div className="col-span-full py-12 text-center text-xs text-slate-400 bg-white rounded-2xl border border-slate-200">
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

                  <Link
                    href={`/ruangan/${room.id}/kir`}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-50 hover:bg-teal-100 text-teal-800 font-bold text-xs border border-teal-200 transition"
                  >
                    <FontAwesomeIcon icon={faPrint} className="text-xs" />
                    <span>Cetak KIR</span>
                  </Link>
                </div>
              </div>
            ))
          )}
        </div>

        {/* MODAL TAMBAH / EDIT RUANGAN */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs">
            <div className="bg-white rounded-3xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 animate-in fade-in zoom-in-95">
              <div className="flex items-center justify-between pb-4 border-b border-slate-100">
                <h3 className="text-sm font-bold text-slate-900">
                  {editingRoom ? "Edit Ruangan" : "Tambah Ruangan Baru"}
                </h3>
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <form onSubmit={handleSaveRoom} className="mt-4 space-y-3.5 text-xs">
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

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Penanggung Jawab Ruang (PIC)</label>
                  <input
                    type="text"
                    value={formData.pic_name}
                    onChange={(e) => setFormData({ ...formData, pic_name: e.target.value })}
                    placeholder="Nama Guru / Kepala Lab / Wali Kelas"
                    className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NIP Penanggung Jawab</label>
                    <input
                      type="text"
                      value={formData.pic_nip}
                      onChange={(e) => setFormData({ ...formData, pic_nip: e.target.value })}
                      placeholder="NIP jika ASN / Pegawai"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">No. Kontak / WA</label>
                    <input
                      type="text"
                      value={formData.pic_phone}
                      onChange={(e) => setFormData({ ...formData, pic_phone: e.target.value })}
                      placeholder="08123xxxx"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                    />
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

                <div className="flex items-center justify-end gap-2.5 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setIsModalOpen(false)}
                    className="px-4 py-2.5 rounded-xl border border-slate-200 text-slate-600 font-semibold hover:bg-slate-50 transition cursor-pointer"
                  >
                    Batal
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer"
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

