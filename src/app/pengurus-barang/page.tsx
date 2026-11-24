"use client";

import React, { useState, useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faUserTie,
  faFloppyDisk,
  faUpload,
  faSignature,
  faPenNib,
  faEraser,
  faTrashCan,
  faMagnifyingGlass,
  faSpinner,
  faCheckCircle,
  faIdCard,
  faPhone,
  faFileSignature,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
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

export default function ProfilPengurusBarangPage() {
  const { settings, refreshSettings } = useSarpras();

  const [formData, setFormData] = useState({
    sarpras_coordinator_name: "",
    sarpras_coordinator_nip: "",
    sarpras_coordinator_position: "Pengurus Barang / Koordinator Sarpras",
    sarpras_coordinator_phone: "",
    sarpras_coordinator_sk: "",
    sarpras_coordinator_signature: "",
  });

  const [saving, setSaving] = useState(false);
  const [uploadingSig, setUploadingSig] = useState(false);

  // Mode Input Tanda Tangan: 'upload' (Upload File PNG) atau 'draw' (Tanda Tangan Langsung di Kanvas)
  const [sigMode, setSigMode] = useState<"upload" | "draw">("upload");

  // Searchable Dropdown Guru & Pegawai (SIAK)
  const [personnelList, setPersonnelList] = useState<Personnel[]>([]);
  const [personnelSearch, setPersonnelSearch] = useState("");
  const [isPersonnelLoading, setIsPersonnelLoading] = useState(false);
  const [isPersonnelOpen, setIsPersonnelOpen] = useState(false);
  const personnelRef = useRef<HTMLDivElement>(null);

  // Signature Pad Canvas Refs & States
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [isDrawing, setIsDrawing] = useState(false);
  const [hasDrawn, setHasDrawn] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        sarpras_coordinator_name: settings.sarpras_coordinator_name || "",
        sarpras_coordinator_nip: settings.sarpras_coordinator_nip || "",
        sarpras_coordinator_position:
          settings.sarpras_coordinator_position || "Pengurus Barang / Koordinator Sarpras",
        sarpras_coordinator_phone: settings.sarpras_coordinator_phone || "",
        sarpras_coordinator_sk: settings.sarpras_coordinator_sk || "",
        sarpras_coordinator_signature: settings.sarpras_coordinator_signature || "",
      });
      setPersonnelSearch(settings.sarpras_coordinator_name || "");
    }
  }, [settings]);

  // Pencarian data Guru & Pegawai SIAK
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
    const handleClickOutside = (event: MouseEvent) => {
      if (personnelRef.current && !personnelRef.current.contains(event.target as Node)) {
        setIsPersonnelOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectPersonnel = (p: Personnel) => {
    setFormData((prev) => ({
      ...prev,
      sarpras_coordinator_name: p.name,
      sarpras_coordinator_nip: p.nip || prev.sarpras_coordinator_nip,
      sarpras_coordinator_phone: p.phone || prev.sarpras_coordinator_phone,
    }));
    setPersonnelSearch(p.name);
    setIsPersonnelOpen(false);
  };

  // Upload File Tanda Tangan
  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingSig(true);
    const data = new FormData();
    data.append("file", file);
    data.append("type", "sarpras_coordinator_signature");

    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings/upload", {
          method: "POST",
          body: data,
        });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings/upload", {
          method: "POST",
          body: data,
        });
      }
      const json = await res.json();
      if (json.success && json.url) {
        setFormData((prev) => ({ ...prev, sarpras_coordinator_signature: json.url }));
        Swal.fire({
          icon: "success",
          title: "Tanda Tangan Diunggah",
          text: "Gambar tanda tangan berhasil diunggah. Jangan lupa klik Simpan Profil.",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Gagal Upload", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Gagal mengunggah gambar tanda tangan" });
    } finally {
      setUploadingSig(false);
    }
  };

  // Setup Kanvas Tanda Tangan
  useEffect(() => {
    if (sigMode === "draw" && canvasRef.current) {
      const canvas = canvasRef.current;
      const ctx = canvas.getContext("2d");
      if (ctx) {
        ctx.strokeStyle = "#0f172a";
        ctx.lineWidth = 2.8;
        ctx.lineCap = "round";
        ctx.lineJoin = "round";
      }
    }
  }, [sigMode]);

  const getCanvasPoint = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    if (!canvas) return { x: 0, y: 0 };
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;

    if ("touches" in e) {
      const touch = e.touches[0] || e.changedTouches[0];
      return {
        x: (touch.clientX - rect.left) * scaleX,
        y: (touch.clientY - rect.top) * scaleY,
      };
    } else {
      return {
        x: (e.clientX - rect.left) * scaleX,
        y: (e.clientY - rect.top) * scaleY,
      };
    }
  };

  const startDrawing = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    setIsDrawing(true);
    setHasDrawn(true);
  };

  const draw = (
    e: React.MouseEvent<HTMLCanvasElement> | React.TouchEvent<HTMLCanvasElement>
  ) => {
    if (!isDrawing) return;
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!ctx) return;
    const { x, y } = getCanvasPoint(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const stopDrawing = () => {
    setIsDrawing(false);
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveCanvasSignature = async () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) {
      Swal.fire({
        icon: "info",
        title: "Kanvas Masih Kosong",
        text: "Silakan goreskan tanda tangan Anda terlebih dahulu pada kotak kanvas.",
      });
      return;
    }

    setUploadingSig(true);
    try {
      const blob: Blob | null = await new Promise((resolve) =>
        canvas.toBlob((b) => resolve(b), "image/png")
      );
      if (!blob) throw new Error("Gagal membuat gambar PNG dari kanvas");

      const data = new FormData();
      data.append("file", blob, "ttd_pengurus_barang.png");
      data.append("type", "sarpras_coordinator_signature");

      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings/upload", {
          method: "POST",
          body: data,
        });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings/upload", {
          method: "POST",
          body: data,
        });
      }

      const json = await res.json();
      if (json.success && json.url) {
        setFormData((prev) => ({ ...prev, sarpras_coordinator_signature: json.url }));
        Swal.fire({
          icon: "success",
          title: "Tanda Tangan Diterapkan",
          text: "Tanda tangan dari kanvas berhasil diterapkan. Klik Simpan Profil untuk menyimpan permanen.",
          timer: 1600,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Gagal menyimpan tanda tangan kanvas" });
    } finally {
      setUploadingSig(false);
    }
  };

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.sarpras_coordinator_name.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Nama Wajib Diisi",
        text: "Silakan isi nama lengkap Pengurus Barang terlebih dahulu.",
      });
      return;
    }

    setSaving(true);
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(formData),
        });
      }

      const json = await res.json();
      if (json.success) {
        Swal.fire({
          icon: "success",
          title: "Profil Tersimpan!",
          text: "Profil dan tanda tangan Pengurus Barang berhasil diperbarui.",
          timer: 1500,
          showConfirmButton: false,
        });
        refreshSettings();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi ke server gagal" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell>
      <div className="w-full space-y-6">
        {/* Header Halaman */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faUserTie} className="text-teal-600" />
              <span>Profil &amp; Tanda Tangan Pengurus Barang</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Kelola identitas resmi Pengurus Barang / Koordinator Sarpras beserta tanda tangan untuk dokumen Berita Acara Serah Terima (BAST)
            </p>
          </div>
        </div>

        <form onSubmit={handleSaveProfile} className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* KOLOM KIRI (2/3): FORM BIODATA & FORM TANDA TANGAN */}
          <div className="lg:col-span-2 space-y-6">
            {/* BAGIAN 1: BIODATA PENGURUS BARANG */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex items-center justify-between border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-2">
                  <FontAwesomeIcon icon={faIdCard} />
                  <span>1. Identitas Resmi Pengurus Barang</span>
                </h3>
                <span className="text-[10px] font-semibold bg-teal-50 text-teal-700 px-2.5 py-0.5 rounded-full border border-teal-200">
                  Terintegrasi Data Pegawai SIAK
                </span>
              </div>

              <div className="space-y-4 text-xs">
                {/* Nama Lengkap dengan Pencarian Cepat Guru/Pegawai */}
                <div ref={personnelRef} className="relative">
                  <label className="block font-bold text-slate-700 mb-1">
                    Nama Lengkap Pengurus Barang (beserta Gelar) *
                  </label>
                  <div className="relative">
                    <FontAwesomeIcon
                      icon={faMagnifyingGlass}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs pointer-events-none"
                    />
                    <input
                      type="text"
                      required
                      value={formData.sarpras_coordinator_name}
                      onFocus={() => {
                        setIsPersonnelOpen(true);
                        searchPersonnel(formData.sarpras_coordinator_name);
                      }}
                      onChange={(e) => {
                        const val = e.target.value;
                        setFormData({ ...formData, sarpras_coordinator_name: val });
                        setPersonnelSearch(val);
                        setIsPersonnelOpen(true);
                      }}
                      placeholder="Ketik untuk mencari nama guru / pegawai atau tulis manual..."
                      className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-900 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500 outline-none bg-white"
                    />
                  </div>
                  <p className="text-[11px] text-slate-400 mt-1">
                    Pilih dari daftar guru/pegawai untuk mengisi NIP dan nomor WhatsApp secara otomatis.
                  </p>

                  {/* Dropdown Hasil Pencarian Guru/Pegawai */}
                  {isPersonnelOpen && (
                    <div className="absolute z-30 left-0 right-0 mt-1 bg-white rounded-xl border border-slate-200 shadow-xl max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {isPersonnelLoading ? (
                        <div className="p-3 text-center text-slate-400 text-xs flex items-center justify-center gap-2">
                          <FontAwesomeIcon icon={faSpinner} className="animate-spin text-teal-600" />
                          <span>Mencari data guru &amp; pegawai...</span>
                        </div>
                      ) : personnelList.length === 0 ? (
                        <div className="p-3 text-center text-slate-400 text-[11px]">
                          Tidak ditemukan di daftar kepegawaian. Anda tetap dapat mengetik manual.
                        </div>
                      ) : (
                        personnelList.map((p) => (
                          <button
                            key={p.id}
                            type="button"
                            onClick={() => handleSelectPersonnel(p)}
                            className="w-full text-left px-3.5 py-2.5 hover:bg-teal-50/80 transition flex items-center justify-between gap-2 cursor-pointer group"
                          >
                            <div>
                              <div className="flex items-center gap-1.5">
                                <span
                                  className={`text-[9px] font-extrabold uppercase px-1.5 py-0.5 rounded ${
                                    p.role === "Guru"
                                      ? "bg-blue-50 text-blue-700 border border-blue-200"
                                      : "bg-amber-50 text-amber-700 border border-amber-200"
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
                            <span className="text-[10px] font-bold text-teal-600 opacity-0 group-hover:opacity-100 transition">
                              Pilih &rarr;
                            </span>
                          </button>
                        ))
                      )}
                    </div>
                  )}
                </div>

                {/* NIP & Jabatan */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">NIP / NUPTK</label>
                    <input
                      type="text"
                      value={formData.sarpras_coordinator_nip}
                      onChange={(e) =>
                        setFormData({ ...formData, sarpras_coordinator_nip: e.target.value })
                      }
                      placeholder="Contoh: 19820512 200902 1 004"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Jabatan pada Surat BAST</label>
                    <input
                      type="text"
                      value={formData.sarpras_coordinator_position}
                      onChange={(e) =>
                        setFormData({ ...formData, sarpras_coordinator_position: e.target.value })
                      }
                      placeholder="Pengurus Barang / Koordinator Sarpras"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                </div>

                {/* No HP & Nomor SK */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nomor Telepon / WhatsApp
                    </label>
                    <div className="relative">
                      <FontAwesomeIcon
                        icon={faPhone}
                        className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
                      />
                      <input
                        type="text"
                        value={formData.sarpras_coordinator_phone}
                        onChange={(e) =>
                          setFormData({ ...formData, sarpras_coordinator_phone: e.target.value })
                        }
                        placeholder="0812-xxxx-xxxx"
                        className="w-full pl-9 pr-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-teal-500"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">
                      Nomor SK Pengurus Barang (Opsional)
                    </label>
                    <input
                      type="text"
                      value={formData.sarpras_coordinator_sk}
                      onChange={(e) =>
                        setFormData({ ...formData, sarpras_coordinator_sk: e.target.value })
                      }
                      placeholder="Contoh: 800/124/SMAN4/2026"
                      className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none focus:border-teal-500"
                    />
                  </div>
                </div>
              </div>
            </div>

            {/* BAGIAN 2: FORM TANDA TANGAN PENGURUS BARANG */}
            <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-2">
                  <FontAwesomeIcon icon={faSignature} />
                  <span>2. Form Tanda Tangan Pengurus Barang</span>
                </h3>

                {/* Pilihan Metode TTD: Upload File vs Gambar Langsung */}
                <div className="inline-flex rounded-xl bg-slate-100 p-1 border border-slate-200 text-[11px] font-bold">
                  <button
                    type="button"
                    onClick={() => setSigMode("upload")}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                      sigMode === "upload"
                        ? "bg-white text-teal-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <FontAwesomeIcon icon={faUpload} />
                    <span>Upload Gambar TTD</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setSigMode("draw")}
                    className={`px-3 py-1.5 rounded-lg flex items-center gap-1.5 transition cursor-pointer ${
                      sigMode === "draw"
                        ? "bg-white text-teal-700 shadow-2xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <FontAwesomeIcon icon={faPenNib} />
                    <span>Tanda Tangan Langsung</span>
                  </button>
                </div>
              </div>

              {sigMode === "upload" ? (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-500">
                    Unggah file gambar scan tanda tangan Pengurus Barang (disarankan format{" "}
                    <strong>PNG transparan</strong> agar rapi saat ditempelkan pada surat BAST).
                  </p>

                  <div className="flex flex-col sm:flex-row items-center gap-4 p-4 rounded-2xl bg-slate-50 border border-slate-200">
                    <div className="w-48 h-28 rounded-xl bg-white border border-dashed border-slate-300 flex items-center justify-center p-2 shrink-0">
                      {formData.sarpras_coordinator_signature ? (
                        <img
                          src={formData.sarpras_coordinator_signature}
                          alt="TTD Pengurus Barang"
                          className="max-h-full max-w-full object-contain"
                        />
                      ) : (
                        <span className="text-[11px] text-slate-400 italic text-center">
                          Belum ada tanda tangan
                        </span>
                      )}
                    </div>

                    <div className="flex-1 space-y-2.5 w-full">
                      <input
                        type="file"
                        accept="image/*"
                        onChange={handleFileUpload}
                        disabled={uploadingSig}
                        className="block w-full text-xs text-slate-600 file:mr-3 file:py-2 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-600 file:text-white hover:file:bg-teal-700 file:cursor-pointer"
                      />

                      {formData.sarpras_coordinator_signature && (
                        <button
                          type="button"
                          onClick={() =>
                            setFormData((prev) => ({ ...prev, sarpras_coordinator_signature: "" }))
                          }
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-600 font-bold text-[11px] border border-rose-200 transition cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faTrashCan} />
                          <span>Hapus Tanda Tangan</span>
                        </button>
                      )}
                    </div>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 text-xs">
                  <p className="text-slate-500">
                    Goreskan tanda tangan Anda langsung pada kotak di bawah ini menggunakan mouse, touchpad, atau layar sentuh:
                  </p>

                  <div className="rounded-2xl border-2 border-dashed border-teal-500/60 bg-white overflow-hidden shadow-inner">
                    <canvas
                      ref={canvasRef}
                      width={520}
                      height={200}
                      onMouseDown={startDrawing}
                      onMouseMove={draw}
                      onMouseUp={stopDrawing}
                      onMouseLeave={stopDrawing}
                      onTouchStart={startDrawing}
                      onTouchMove={draw}
                      onTouchEnd={stopDrawing}
                      className="w-full h-44 cursor-crosshair touch-none bg-white"
                    />
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={clearCanvas}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-100 text-slate-700 font-bold text-xs transition cursor-pointer"
                    >
                      <FontAwesomeIcon icon={faEraser} />
                      <span>Bersihkan Kanvas</span>
                    </button>

                    <button
                      type="button"
                      onClick={saveCanvasSignature}
                      disabled={uploadingSig}
                      className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer disabled:opacity-50"
                    >
                      <FontAwesomeIcon icon={faCheckCircle} />
                      <span>
                        {uploadingSig ? "Menyimpan TTD..." : "Terapkan Tanda Tangan Kanvas"}
                      </span>
                    </button>
                  </div>
                </div>
              )}
            </div>

            {/* TOMBOL SIMPAN PROFIL */}
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={saving}
                className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition cursor-pointer active:scale-95 disabled:opacity-50"
              >
                <FontAwesomeIcon icon={faFloppyDisk} />
                <span>{saving ? "Menyimpan Profil..." : "Simpan Profil & Tanda Tangan"}</span>
              </button>
            </div>
          </div>

          {/* KOLOM KANAN (1/3): KARTU PRATINJAU SURAT BAST */}
          <div className="space-y-4">
            <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-2xs space-y-4 sticky top-20">
              <div className="flex items-center gap-2 border-b border-slate-100 pb-3">
                <FontAwesomeIcon icon={faFileSignature} className="text-teal-600" />
                <div>
                  <h4 className="text-xs font-bold text-slate-900">
                    Pratinjau pada Surat BAST
                  </h4>
                  <p className="text-[10px] text-slate-500">
                    Tampilan blok tanda tangan Pihak Pertama
                  </p>
                </div>
              </div>

              {/* Simulasi Kotak Tanda Tangan Surat BAST */}
              <div
                style={{ fontFamily: '"Times New Roman", Times, serif' }}
                className="p-5 rounded-xl bg-slate-50/80 border border-slate-200 text-center text-slate-950 relative min-h-[210px] flex flex-col items-center justify-between"
              >
                <div className="z-10">
                  <p className="text-xs">
                    Singaraja,{" "}
                    {new Date().toLocaleDateString("id-ID", {
                      day: "numeric",
                      month: "long",
                      year: "numeric",
                    })}
                  </p>
                  <p className="text-xs font-bold uppercase mt-0.5">PIHAK PERTAMA</p>
                  <p className="text-[11px]">
                    {formData.sarpras_coordinator_position || "Pengurus Barang"},
                  </p>
                </div>

                {/* Area Tanda Tangan */}
                <div className="my-2 h-24 w-full flex items-center justify-center relative">
                  {formData.sarpras_coordinator_signature ? (
                    <img
                      src={formData.sarpras_coordinator_signature}
                      alt="Preview TTD"
                      className="max-h-24 w-auto object-contain mix-blend-multiply select-none"
                    />
                  ) : (
                    <span className="text-[11px] font-sans text-slate-400 italic">
                      (Tanda tangan akan tampil di sini)
                    </span>
                  )}
                </div>

                <div className="z-10">
                  <p className="text-xs font-bold underline">
                    {formData.sarpras_coordinator_name || "( Nama Pengurus Barang )"}
                  </p>
                  <p className="text-[11px] mt-0.5">
                    NIP. {formData.sarpras_coordinator_nip || "........................................."}
                  </p>
                </div>
              </div>

              <div className="p-3.5 rounded-xl bg-teal-50/80 border border-teal-200/80 text-[11px] text-teal-900 space-y-1">
                <p className="font-bold flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faCheckCircle} className="text-teal-600" />
                  <span>Otomatis Terhubung ke BAST</span>
                </p>
                <p className="text-teal-800/90 leading-relaxed">
                  Data nama, NIP, jabatan, dan tanda tangan di halaman ini otomatis digunakan saat Anda mencetak{" "}
                  <strong>Berita Acara Serah Terima Barang (BAST)</strong> di menu Aset Bergerak.
                </p>
              </div>
            </div>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}

