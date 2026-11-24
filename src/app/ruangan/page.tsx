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
import KirPrintModal from "@/components/KirPrintModal";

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
  const [kirPrintRoomId, setKirPrintRoomId] = useState<number | string | null>(null);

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

  // Bulk A4 QR Modal State
  const [isBulkQrOpen, setIsBulkQrOpen] = useState(false);
  const [bulkQrMap, setBulkQrMap] = useState<Record<number, string>>({});
  const [bulkLoading, setBulkLoading] = useState(false);
  const [downloadingA4, setDownloadingA4] = useState(false);
  const [itemsPerA4, setItemsPerA4] = useState<6 | 9 | 12>(9);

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

  // Helper: Render Stiker QR Pintu Ruangan lengkap dengan Nama Ruangan ke Canvas
  const renderRoomStickerToDataUrl = async (room: Room): Promise<string> => {
    const baseUrl =
      settings?.qr_base_url ||
      (typeof window !== "undefined" ? window.location.origin : "http://localhost:3003");
    const scanUrl = `${baseUrl}/scan/room/${encodeURIComponent(room.room_code)}`;
    const schoolName = (settings?.school_name || "SMA NEGERI 4 SINGARAJA").toUpperCase();

    const rawQrUrl = await QRCode.toDataURL(scanUrl, {
      width: 380,
      margin: 1,
      color: { dark: "#0f172a", light: "#ffffff" },
    });

    const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
      const img = new Image();
      img.onload = () => resolve(img);
      img.onerror = reject;
      img.src = rawQrUrl;
    });

    const canvas = document.createElement("canvas");
    canvas.width = 640;
    canvas.height = 800;
    const ctx = canvas.getContext("2d");
    if (!ctx) return rawQrUrl;

    // Background Putih
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Bingkai Luar Putus-putus (Garis Potong)
    ctx.strokeStyle = "#33A4DC";
    ctx.lineWidth = 4;
    ctx.setLineDash([12, 8]);
    ctx.strokeRect(14, 14, canvas.width - 28, canvas.height - 28);
    ctx.setLineDash([]);

    // Header Banner Navy SV
    ctx.fillStyle = "#103057";
    ctx.beginPath();
    ctx.roundRect(28, 28, canvas.width - 56, 92, 16);
    ctx.fill();

    ctx.fillStyle = "#B9DFF6";
    ctx.font = "bold 16px Arial, sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("KARTU INVENTARIS RUANG (KIR) DIGITAL", canvas.width / 2, 62);

    ctx.fillStyle = "#ffffff";
    ctx.font = "bold 21px Arial, sans-serif";
    ctx.fillText(schoolName, canvas.width / 2, 95);

    // Nama Ruangan (Besar & Menonjol, Auto-Wrap jika panjang)
    ctx.fillStyle = "#0f172a";
    ctx.font = "900 32px Arial, sans-serif";
    const words = (room.room_name || "RUANGAN").toUpperCase().split(" ");
    const lines: string[] = [];
    let currentLine = "";
    for (const w of words) {
      const testLine = currentLine ? `${currentLine} ${w}` : w;
      if (ctx.measureText(testLine).width > canvas.width - 80 && currentLine) {
        lines.push(currentLine);
        currentLine = w;
      } else {
        currentLine = testLine;
      }
    }
    if (currentLine) lines.push(currentLine);

    let yPos = lines.length > 1 ? 162 : 176;
    for (const line of lines.slice(0, 2)) {
      ctx.fillText(line, canvas.width / 2, yPos);
      yPos += 36;
    }

    // Badge Kode Ruangan & Lokasi Gedung
    const locText = `${room.room_code}  •  ${room.building || "Gedung Utama"} (${room.floor || "Lantai 1"})`;
    ctx.fillStyle = "#F0F8FD";
    ctx.strokeStyle = "#B9DFF6";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(70, 218, canvas.width - 140, 40, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = "#103057";
    ctx.font = "bold 18px monospace";
    ctx.fillText(locText, canvas.width / 2, 244);

    // Kotak QR Code
    const qrBoxSize = 370;
    const qrBoxX = (canvas.width - qrBoxSize) / 2;
    const qrBoxY = 278;
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#cbd5e1";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.roundRect(qrBoxX, qrBoxY, qrBoxSize, qrBoxSize, 20);
    ctx.fill();
    ctx.stroke();

    ctx.drawImage(qrImg, qrBoxX + 15, qrBoxY + 15, qrBoxSize - 30, qrBoxSize - 30);

    // Info PIC & Instruksi Scan di Bawah
    ctx.fillStyle = "#334155";
    ctx.font = "bold 17px Arial, sans-serif";
    const picLabel = room.pic_name ? `Penanggung Jawab: ${room.pic_name}` : "Inventaris Resmi Sekolah";
    ctx.fillText(picLabel, canvas.width / 2, 686);

    ctx.fillStyle = "#64748b";
    ctx.font = "15px Arial, sans-serif";
    ctx.fillText("Scan QR Code dengan kamera HP untuk melihat seluruh aset di ruangan ini", canvas.width / 2, 718);

    ctx.fillStyle = "#103057";
    ctx.font = "bold 13px monospace";
    ctx.fillText(scanUrl, canvas.width / 2, 750);

    return canvas.toDataURL("image/png");
  };

  const handleShowQr = async (room: Room) => {
    setSelectedQrRoom(room);
    setQrDataUrl("");
    try {
      const stickerUrl = await renderRoomStickerToDataUrl(room);
      setQrDataUrl(stickerUrl);
    } catch (e) {
      console.error("Gagal generate QR code:", e);
    }
  };

  const downloadQr = () => {
    if (!qrDataUrl || !selectedQrRoom) return;
    const safeName = selectedQrRoom.room_name.replace(/[^a-zA-Z0-9_-]/g, "_");
    const link = document.createElement("a");
    link.href = qrDataUrl;
    link.download = `QR_RUANGAN_${selectedQrRoom.room_code}_${safeName}.png`;
    link.click();
  };

  // Buka Modal Semua QR Ruangan (Ukuran A4)
  const handleOpenBulkQr = async () => {
    if (rooms.length === 0) {
      Swal.fire({ icon: "info", title: "Belum Ada Ruangan", text: "Tambahkan data ruangan terlebih dahulu." });
      return;
    }
    setIsBulkQrOpen(true);
    setBulkLoading(true);
    try {
      const baseUrl =
        settings?.qr_base_url ||
        (typeof window !== "undefined" ? window.location.origin : "http://localhost:3003");
      const newMap: Record<number, string> = {};
      for (const r of rooms) {
        const scanUrl = `${baseUrl}/scan/room/${encodeURIComponent(r.room_code)}`;
        newMap[r.id] = await QRCode.toDataURL(scanUrl, {
          width: 280,
          margin: 1,
          color: { dark: "#0f172a", light: "#ffffff" },
        });
      }
      setBulkQrMap(newMap);
    } catch (e) {
      console.error("Gagal memuat semua QR ruangan:", e);
    } finally {
      setBulkLoading(false);
    }
  };

  // Bagi daftar ruangan menjadi halaman-halaman A4
  const chunkedRoomPages: Room[][] = [];
  for (let i = 0; i < rooms.length; i += itemsPerA4) {
    chunkedRoomPages.push(rooms.slice(i, i + itemsPerA4));
  }

  // Download Lembar A4 sebagai File Gambar PNG Resolusi Tinggi Siap Cetak
  const handleDownloadAllA4Images = async () => {
    if (chunkedRoomPages.length === 0) return;
    setDownloadingA4(true);
    try {
      const schoolName = (settings?.school_name || "SMA NEGERI 4 SINGARAJA").toUpperCase();
      const cols = itemsPerA4 === 6 ? 2 : 3;
      const rows = itemsPerA4 === 6 ? 3 : itemsPerA4 === 9 ? 3 : 4;

      // Ukuran Kanvas A4 proporsi 210:297 (1654 x 2339 px ~ 200 DPI)
      const pageW = 1654;
      const pageH = 2339;
      const marginX = 56;
      const marginY = 56;
      const gap = 22;
      const cellW = Math.floor((pageW - marginX * 2 - gap * (cols - 1)) / cols);
      const cellH = Math.floor((pageH - marginY * 2 - gap * (rows - 1)) / rows);

      for (let pageIdx = 0; pageIdx < chunkedRoomPages.length; pageIdx++) {
        const pageRooms = chunkedRoomPages[pageIdx];
        const canvas = document.createElement("canvas");
        canvas.width = pageW;
        canvas.height = pageH;
        const ctx = canvas.getContext("2d");
        if (!ctx) continue;

        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, pageW, pageH);

        for (let idx = 0; idx < pageRooms.length; idx++) {
          const r = pageRooms[idx];
          const col = idx % cols;
          const row = Math.floor(idx / cols);
          const x = marginX + col * (cellW + gap);
          const y = marginY + row * (cellH + gap);

          // Garis Potong Putus-putus tiap kartu
          ctx.strokeStyle = "#33A4DC";
          ctx.lineWidth = 3;
          ctx.setLineDash([10, 6]);
          ctx.strokeRect(x, y, cellW, cellH);
          ctx.setLineDash([]);

          // Header Kartu
          const headerH = itemsPerA4 === 12 ? 64 : 76;
          ctx.fillStyle = "#103057";
          ctx.fillRect(x + 8, y + 8, cellW - 16, headerH);

          ctx.fillStyle = "#B9DFF6";
          ctx.font = `bold ${itemsPerA4 === 12 ? 12 : 14}px Arial, sans-serif`;
          ctx.textAlign = "center";
          ctx.fillText("KARTU INVENTARIS RUANG DIGITAL", x + cellW / 2, y + (itemsPerA4 === 12 ? 30 : 34));

          ctx.fillStyle = "#ffffff";
          ctx.font = `bold ${itemsPerA4 === 12 ? 15 : 17}px Arial, sans-serif`;
          ctx.fillText(schoolName, x + cellW / 2, y + (itemsPerA4 === 12 ? 52 : 62));

          // Nama Ruangan
          ctx.fillStyle = "#0f172a";
          const titleFontSize = itemsPerA4 === 6 ? 28 : itemsPerA4 === 9 ? 23 : 19;
          ctx.font = `900 ${titleFontSize}px Arial, sans-serif`;
          const roomTitle = (r.room_name || "RUANGAN").toUpperCase();
          // Potong atau bungkus menjadi maks 2 baris
          const words = roomTitle.split(" ");
          const lines: string[] = [];
          let curLine = "";
          for (const w of words) {
            const test = curLine ? `${curLine} ${w}` : w;
            if (ctx.measureText(test).width > cellW - 36 && curLine) {
              lines.push(curLine);
              curLine = w;
            } else {
              curLine = test;
            }
          }
          if (curLine) lines.push(curLine);

          let textY = y + headerH + (lines.length > 1 ? 34 : 44);
          for (const ln of lines.slice(0, 2)) {
            ctx.fillText(ln, x + cellW / 2, textY);
            textY += titleFontSize + 5;
          }

          // Kode Ruangan & Lokasi
          const codeBadgeY = y + headerH + (itemsPerA4 === 12 ? 68 : 80);
          ctx.fillStyle = "#F0F8FD";
          ctx.fillRect(x + 20, codeBadgeY, cellW - 40, itemsPerA4 === 12 ? 28 : 34);
          ctx.fillStyle = "#103057";
          ctx.font = `bold ${itemsPerA4 === 12 ? 14 : 16}px monospace`;
          ctx.fillText(
            `${r.room_code} • ${r.building || "Gedung Utama"} (${r.floor || "Lt. 1"})`,
            x + cellW / 2,
            codeBadgeY + (itemsPerA4 === 12 ? 19 : 23)
          );

          // Gambar QR Code di Tengah
          const qrData = bulkQrMap[r.id];
          if (qrData) {
            const qrImg = await new Promise<HTMLImageElement>((resolve, reject) => {
              const img = new Image();
              img.onload = () => resolve(img);
              img.onerror = reject;
              img.src = qrData;
            });
            const qrTop = codeBadgeY + (itemsPerA4 === 12 ? 36 : 44);
            const footerSpace = itemsPerA4 === 12 ? 58 : 72;
            const availH = y + cellH - qrTop - footerSpace;
            const qrSize = Math.min(cellW - 70, availH);
            const qrX = x + (cellW - qrSize) / 2;
            ctx.drawImage(qrImg, qrX, qrTop, qrSize, qrSize);
          }

          // Footer PIC & Petunjuk Scan
          ctx.fillStyle = "#334155";
          ctx.font = `bold ${itemsPerA4 === 12 ? 13 : 15}px Arial, sans-serif`;
          const picStr = r.pic_name ? `PIC: ${r.pic_name}` : "Inventaris Resmi Ruangan";
          ctx.fillText(picStr, x + cellW / 2, y + cellH - (itemsPerA4 === 12 ? 32 : 38));

          ctx.fillStyle = "#64748b";
          ctx.font = `${itemsPerA4 === 12 ? 11 : 13}px Arial, sans-serif`;
          ctx.fillText("Scan QR untuk melihat daftar aset ruangan", x + cellW / 2, y + cellH - (itemsPerA4 === 12 ? 14 : 16));
        }

        const link = document.createElement("a");
        link.href = canvas.toDataURL("image/png");
        link.download = `QR_Semua_Ruangan_A4_Hal_${pageIdx + 1}.png`;
        link.click();
      }
    } catch (e) {
      console.error("Gagal mengunduh lembar A4:", e);
    } finally {
      setDownloadingA4(false);
    }
  };

  // Cetak / Simpan PDF Langsung Format A4
  const handlePrintAllA4 = () => {
    const schoolName = (settings?.school_name || "SMA NEGERI 4 SINGARAJA").toUpperCase();
    const cols = itemsPerA4 === 6 ? 2 : 3;
    const rows = itemsPerA4 === 6 ? 3 : itemsPerA4 === 9 ? 3 : 4;

    const pagesHtml = chunkedRoomPages
      .map(
        (pageRooms) => `
        <div class="a4-page">
          <div class="grid-container" style="grid-template-columns: repeat(${cols}, 1fr); grid-template-rows: repeat(${rows}, 1fr);">
            ${pageRooms
              .map(
                (r) => `
              <div class="qr-card">
                <div class="qr-header">
                  <div class="qr-sub">KARTU INVENTARIS RUANG DIGITAL</div>
                  <div class="qr-school">${schoolName}</div>
                </div>
                <div class="qr-room-name">${r.room_name}</div>
                <div class="qr-room-code">${r.room_code} &bull; ${r.building || "Gedung Utama"} (${r.floor || "Lantai 1"})</div>
                <div class="qr-img-wrap">
                  <img src="${bulkQrMap[r.id] || ""}" alt="${r.room_name}" />
                </div>
                <div class="qr-footer">
                  <div class="qr-pic">${r.pic_name ? `PIC: ${r.pic_name}` : "Inventaris Resmi Ruangan"}</div>
                  <div class="qr-hint">Scan QR dengan kamera HP untuk melihat seluruh aset ruangan</div>
                </div>
              </div>
            `
              )
              .join("")}
          </div>
        </div>
      `
      )
      .join("");

    const win = window.open("", "_blank");
    if (!win) return;
    win.document.write(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>Cetak QR Code Seluruh Ruangan (A4) - ${schoolName}</title>
        <style>
          @page { size: A4 portrait; margin: 7mm; }
          * { box-sizing: border-box; margin: 0; padding: 0; -webkit-print-color-adjust: exact; print-color-adjust: exact; }
          body { font-family: Arial, Helvetica, sans-serif; background: #fff; color: #0f172a; }
          .a4-page {
            width: 196mm;
            height: 283mm;
            page-break-after: always;
            display: flex;
            flex-direction: column;
          }
          .a4-page:last-child { page-break-after: auto; }
          .grid-container {
            flex: 1;
            display: grid;
            gap: 3.5mm;
            width: 100%;
            height: 100%;
          }
          .qr-card {
            border: 1.5px dashed #33A4DC;
            border-radius: 8px;
            padding: 2.5mm;
            display: flex;
            flex-direction: column;
            align-items: center;
            justify-content: space-between;
            text-align: center;
            overflow: hidden;
          }
          .qr-header {
            width: 100%;
            background: #103057;
            color: #fff;
            padding: 1.8mm 2mm;
            border-radius: 5px;
          }
          .qr-sub { font-size: 7pt; color: #B9DFF6; font-weight: bold; letter-spacing: 0.3px; }
          .qr-school { font-size: 8.5pt; font-weight: 900; margin-top: 1px; }
          .qr-room-name {
            font-size: ${itemsPerA4 === 6 ? "13pt" : itemsPerA4 === 9 ? "10.5pt" : "9.5pt"};
            font-weight: 900;
            color: #0f172a;
            text-transform: uppercase;
            line-height: 1.15;
            margin-top: 1.5mm;
            display: -webkit-box;
            -webkit-line-clamp: 2;
            -webkit-box-orient: vertical;
            overflow: hidden;
          }
          .qr-room-code {
            font-family: monospace;
            font-size: 7.5pt;
            font-weight: bold;
            color: #103057;
            background: #F0F8FD;
            border: 1px solid #B9DFF6;
            padding: 0.8mm 2mm;
            border-radius: 4px;
            margin-top: 1mm;
            width: 94%;
            white-space: nowrap;
            overflow: hidden;
            text-overflow: ellipsis;
          }
          .qr-img-wrap {
            flex: 1;
            display: flex;
            align-items: center;
            justify-content: center;
            min-height: 0;
            padding: 1mm 0;
          }
          .qr-img-wrap img {
            max-height: ${itemsPerA4 === 6 ? "46mm" : itemsPerA4 === 9 ? "42mm" : "31mm"};
            max-width: 100%;
            object-fit: contain;
          }
          .qr-footer { width: 100%; }
          .qr-pic { font-size: 7.5pt; font-weight: bold; color: #334155; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
          .qr-hint { font-size: 6.5pt; color: #64748b; margin-top: 0.5mm; }
        </style>
      </head>
      <body>
        ${pagesHtml}
        <script>
          window.onload = function() {
            setTimeout(function() { window.print(); }, 300);
          };
        </script>
      </body>
      </html>
    `);
    win.document.close();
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
              onClick={handleOpenBulkQr}
              className="inline-flex items-center gap-2 px-3.5 py-2.5 rounded-xl bg-slate-800 hover:bg-slate-900 text-white font-bold text-xs shadow-2xs transition cursor-pointer active:scale-95"
              title="Download atau Cetak Semua QR Code Ruangan dalam Kertas Ukuran A4"
            >
              <FontAwesomeIcon icon={faQrcode} className="text-xs text-teal-400" />
            </button>

            <button
              type="button"
              onClick={() => handleOpenModal()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
            >
              <FontAwesomeIcon icon={faPlus} className="text-xs" />
              <span>Tambah</span>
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
                            </Link>

                            <button
                              type="button"
                              onClick={() => setKirPrintRoomId(room.id)}
                              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition active:scale-95 cursor-pointer whitespace-nowrap"
                            >
                              <FontAwesomeIcon icon={faPrint} className="text-xs" />
                            </button>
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
                              className="w-8 h-8 rounded-lg bg-slate-800 hover:bg-slate-900 text-white flex items-center justify-center transition cursor-pointer shadow-2xs"
                            >
                              <FontAwesomeIcon icon={faQrcode} className="text-xs text-teal-400" />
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
                        className="p-2 rounded-lg bg-slate-800 hover:bg-slate-900 text-white text-xs font-semibold transition cursor-pointer"
                        title="Lihat & Download QR Pintu Ruangan"
                      >
                        <FontAwesomeIcon icon={faQrcode} className="text-teal-400" />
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

                      <button
                        type="button"
                        onClick={() => setKirPrintRoomId(room.id)}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer active:scale-95"
                      >
                        <FontAwesomeIcon icon={faPrint} className="text-xs" />
                        <span>Cetak KIR</span>
                      </button>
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

        {/* MODAL QR CODE PINTU RUANGAN (DENGAN NAMA RUANGAN DI STIKER) */}
        {selectedQrRoom && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in">
            <div className="bg-white rounded-3xl max-w-md w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95">
              {/* Header Modal Konsisten dengan Tombol Close di Pojok Kanan Atas */}
              <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/80">
                <div className="flex items-center gap-2.5 text-left min-w-0">
                  <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                    <FontAwesomeIcon icon={faQrcode} />
                  </div>
                  <div className="min-w-0">
                    <h4 className="text-xs sm:text-sm font-bold text-slate-900 truncate">Stiker QR Code Ruangan</h4>
                    <p className="text-[11px] text-slate-500 truncate">{selectedQrRoom.room_name} ({selectedQrRoom.room_code})</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedQrRoom(null)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0 ml-2"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <div className="p-5 sm:p-6 text-center space-y-4">
                {/* Stiker Pintu Preview (Sudah termasuk Nama Ruangan di dalam gambar) */}
                <div className="bg-slate-50 p-3 rounded-2xl border border-slate-200 flex items-center justify-center">
                  {qrDataUrl ? (
                    <img
                      src={qrDataUrl}
                      alt={`QR ${selectedQrRoom.room_name}`}
                      className="max-h-[58vh] w-auto rounded-xl shadow-sm border border-slate-200 bg-white"
                    />
                  ) : (
                    <div className="py-16 text-xs text-slate-400 flex flex-col items-center gap-2">
                      <FontAwesomeIcon icon={faSpinner} className="animate-spin text-xl text-teal-600" />
                      <span>Menyiapkan stiker QR ruangan...</span>
                    </div>
                  )}
                </div>

                <button
                  type="button"
                  onClick={downloadQr}
                  disabled={!qrDataUrl}
                  className="w-full py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition flex items-center justify-center gap-1.5 cursor-pointer active:scale-95"
                >
                  <FontAwesomeIcon icon={faDownload} />
                  <span>Download Stiker QR</span>
                </button>
              </div>
            </div>
          </div>
        )}

        {/* MODAL DOWNLOAD / CETAK SEMUA QR CODE RUANGAN (UKURAN KERTAS A4 EFISIEN) */}
        {isBulkQrOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-slate-900/75 backdrop-blur-xs animate-in fade-in">
            <div className="bg-slate-100 rounded-3xl max-w-5xl w-full max-h-[94vh] flex flex-col shadow-2xl border border-slate-300 overflow-hidden">
              {/* Top Toolbar dengan Tombol Close Selalu di Pojok Kanan Atas */}
              <div className="px-5 py-3.5 bg-white border-b border-slate-200 flex items-start lg:items-center justify-between gap-3 shrink-0">
                <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 flex-1 min-w-0">
                  <div className="flex items-center gap-3 min-w-0">
                    <div className="w-10 h-10 rounded-xl bg-indigo-50 text-indigo-600 border border-indigo-100 flex items-center justify-center text-base shrink-0">
                      <FontAwesomeIcon icon={faQrcode} />
                    </div>
                    <div className="min-w-0">
                      <h3 className="font-bold text-slate-900 text-sm sm:text-base truncate">
                        Download & Cetak Semua QR Code Ruangan (Kertas A4)
                      </h3>
                      <p className="text-[11px] text-slate-500">
                        Total <strong>{rooms.length} Ruangan</strong> &bull; Terbagi menjadi <strong>{chunkedRoomPages.length} Lembar A4</strong> siap cetak & gunting
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {/* Pilihan Kepadatan per Kertas A4 */}
                    <div className="flex items-center gap-1.5 bg-slate-100 px-2.5 py-1.5 rounded-xl border border-slate-200 text-xs">
                      <span className="text-slate-500 font-semibold text-[11px]">Isi per Kertas A4:</span>
                      <select
                        value={itemsPerA4}
                        onChange={(e) => setItemsPerA4(Number(e.target.value) as 6 | 9 | 12)}
                        className="bg-white px-2 py-1 rounded-lg border border-slate-200 font-bold text-slate-800 text-xs outline-none cursor-pointer"
                      >
                        <option value={9}>9 Ruangan / A4 (Grid 3×3 Efisien)</option>
                        <option value={12}>12 Ruangan / A4 (Grid 3×4 Hemat)</option>
                        <option value={6}>6 Ruangan / A4 (Grid 2×3 Besar)</option>
                      </select>
                    </div>

                    <button
                      type="button"
                      onClick={handleDownloadAllA4Images}
                      disabled={bulkLoading || downloadingA4}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                    >
                      <FontAwesomeIcon icon={downloadingA4 ? faSpinner : faDownload} className={downloadingA4 ? "animate-spin" : ""} />
                      <span>{downloadingA4 ? "Mengunduh..." : "Download Lembar A4 (PNG)"}</span>
                    </button>

                    <button
                      type="button"
                      onClick={handlePrintAllA4}
                      disabled={bulkLoading}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-900 disabled:bg-slate-300 text-white font-bold text-xs shadow-xs transition cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faPrint} />
                      <span>Cetak / Simpan PDF (A4)</span>
                    </button>
                  </div>
                </div>

                <button
                  type="button"
                  onClick={() => setIsBulkQrOpen(false)}
                  title="Tutup Modal"
                  className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
                >
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              {/* Area Preview Lembar Kertas A4 */}
              <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-6 flex flex-col items-center bg-slate-200/70">
                {bulkLoading ? (
                  <div className="py-24 text-center text-slate-500 space-y-2">
                    <FontAwesomeIcon icon={faSpinner} className="animate-spin text-3xl text-indigo-600" />
                    <p className="text-xs font-semibold">Menyiapkan QR Code untuk {rooms.length} ruangan...</p>
                  </div>
                ) : (
                  chunkedRoomPages.map((pageRooms, pageIndex) => (
                    <div key={pageIndex} className="w-full max-w-[210mm] space-y-1.5">
                      <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 px-1">
                        <span>Lembar Kertas A4 — Halaman {pageIndex + 1} dari {chunkedRoomPages.length}</span>
                        <span>{pageRooms.length} Stiker Ruangan</span>
                      </div>

                      {/* Simulasi Kertas A4 (210mm x 297mm) */}
                      <div
                        className="bg-white shadow-xl border border-slate-300 mx-auto p-4 sm:p-5 rounded-sm"
                        style={{ width: "100%", maxWidth: "210mm", minHeight: "297mm" }}
                      >
                        <div
                          className={`grid gap-3 h-full ${
                            itemsPerA4 === 6
                              ? "grid-cols-1 sm:grid-cols-2"
                              : "grid-cols-1 sm:grid-cols-3"
                          }`}
                        >
                          {pageRooms.map((r) => (
                            <div
                              key={r.id}
                              className="border-2 border-dashed border-teal-500 rounded-xl p-3 flex flex-col items-center justify-between text-center bg-white"
                            >
                              <div className="w-full bg-teal-700 text-white py-1.5 px-2 rounded-lg">
                                <p className="text-[8px] font-bold text-teal-100 uppercase tracking-wider">
                                  KARTU INVENTARIS RUANG DIGITAL
                                </p>
                                <p className="text-[10px] font-black uppercase truncate">
                                  {settings?.school_name || "SMA NEGERI 4 SINGARAJA"}
                                </p>
                              </div>

                              <div className="my-1.5 w-full">
                                <h4 className="font-black text-slate-900 text-xs sm:text-sm uppercase leading-tight line-clamp-2">
                                  {r.room_name}
                                </h4>
                                <p className="font-mono text-[10px] font-bold text-teal-700 bg-teal-50 border border-teal-200 rounded px-1.5 py-0.5 mt-1 truncate">
                                  {r.room_code} &bull; {r.building || "Gedung Utama"} ({r.floor || "Lt. 1"})
                                </p>
                              </div>

                              <div className="my-1 bg-white p-1.5 rounded-lg border border-slate-200">
                                {bulkQrMap[r.id] && (
                                  <img
                                    src={bulkQrMap[r.id]}
                                    alt={r.room_name}
                                    className={`${
                                      itemsPerA4 === 6
                                        ? "w-40 h-40"
                                        : itemsPerA4 === 9
                                        ? "w-32 h-32"
                                        : "w-24 h-24"
                                    } object-contain mx-auto`}
                                  />
                                )}
                              </div>

                              <div className="w-full pt-1 border-t border-slate-100">
                                <p className="text-[10px] font-bold text-slate-700 truncate">
                                  {r.pic_name ? `PIC: ${r.pic_name}` : "Inventaris Resmi Ruangan"}
                                </p>
                                <p className="text-[9px] text-slate-400">
                                  Scan QR untuk cek daftar aset ruangan
                                </p>
                              </div>
                            </div>
                          ))}
                        </div>
                      </div>
                    </div>
                  ))
                )}
              </div>
            </div>
          </div>
        )}
        {/* MODAL PRATINJAU CETAK KIR */}
        <KirPrintModal
          isOpen={!!kirPrintRoomId}
          onClose={() => setKirPrintRoomId(null)}
          roomId={kirPrintRoomId}
        />
      </div>
    </DashboardShell>
  );
}
