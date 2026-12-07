"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGear,
  faSliders,
  faPalette,
  faCloudArrowUp,
  faRotateLeft,
  faFloppyDisk,
  faCheck,
  faCircleCheck,
  faBuilding,
  faEnvelope,
  faPhone,
  faClock,
  faShieldHalved,
  faEye,
  faServer,
  faTag,
  faDatabase,
  faCloudArrowDown,
  faFileZipper,
  faTriangleExclamation,
  faArrowRotateRight,
  faFileCode,
  faFolderOpen,
  faUpload,
  faDownload,
  faSpinner,
  faXmark,
  faLock,
  faLink,
  faQrcode,
  faSchool,
  faBolt,
  faMicrochip,
  faNetworkWired,
  faUserTie,
  faFileLines,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import DashboardShell from "@/components/DashboardShell";
import { resolveQrBaseUrl } from "@/lib/qrUrl";
import { useAuth } from "@/context/AuthContext";
import {
  useSarpras,
  applySarprasFavicon,
  applySarprasDocumentTitle,
} from "@/context/SarprasContext";

interface BackupStatusData {
  database_name: string;
  database_size: string;
  tables_count: number;
  uploads_size: string;
  uploads_count: number;
  system_name: string;
  postgres_version: string;
  server_time: string;
}

type TabType =
  | "qr_dokumen"
  | "institution"
  | "branding"
  | "operasional_server"
  | "backup";

export default function PengaturanSarprasPage() {
  const { user, isSuperadmin: contextIsSuperadmin } = useAuth();
  const { settings, refreshSettings, updateSarprasSettings } = useSarpras();

  // Pengecekan Role Superadmin (Master Administrator)
  const userRole = (user?.role || "").toLowerCase();
  const userName = (user?.username || "").toLowerCase();
  const isSuperadmin =
    Boolean(contextIsSuperadmin) ||
    userRole === "superadmin" ||
    userName === "administrator" ||
    userName === "admin";

  const [activeTab, setActiveTab] = useState<TabType>("qr_dokumen");

  const [formData, setFormData] = useState({
    app_name: "SIM Sarpras Sekolah",
    app_tagline: "Inventarisasi Aset & Kartu Inventaris Ruang Digital",
    app_description:
      "Platform manajemen sarana prasarana, inventaris ruangan (KIR), aset bergerak, dan peminjaman aset sekolah terpadu.",
    logo_url: "",
    favicon_url: "",
    timezone: "Asia/Makassar",
    maintenance_mode: 0,
    footer_kir:
      "Keterangan: (B) = Baik; (RR) = Rusak Ringan; (RB) = Rusak Berat. Dokumen ini wajib diperbarui setiap semester atau saat terjadi mutasi barang.",
    qr_base_url: "http://localhost:3003",
    letterhead_image: "",
  });

  const [logoPreview, setLogoPreview] = useState<string>("/logo.png");
  const [faviconPreview, setFaviconPreview] = useState<string>("/logo.png");
  const [isSaving, setIsSaving] = useState<boolean>(false);

  // Server Diagnostic State
  const [serverPing, setServerPing] = useState<number | null>(null);
  const [isPinging, setIsPinging] = useState<boolean>(false);

  // Backup & Restore States
  const [backupStatus, setBackupStatus] = useState<BackupStatusData | null>(null);
  const [loadingStatus, setLoadingStatus] = useState<boolean>(false);
  const [isDownloadingBackup, setIsDownloadingBackup] = useState<boolean>(false);
  const [selectedRestoreFile, setSelectedRestoreFile] = useState<File | null>(null);
  const [isRestoring, setIsRestoring] = useState<boolean>(false);
  const [isDragging, setIsDragging] = useState<boolean>(false);

  const fileLogoInputRef = useRef<HTMLInputElement>(null);
  const fileFaviconInputRef = useRef<HTMLInputElement>(null);
  const fileRestoreInputRef = useRef<HTMLInputElement>(null);

  // Proteksi tab khusus Superadmin
  useEffect(() => {
    if (!isSuperadmin && (activeTab === "branding" || activeTab === "operasional_server")) {
      setActiveTab("qr_dokumen");
    }
  }, [isSuperadmin, activeTab]);

  // Sinkronkan state dari context settings
  useEffect(() => {
    if (settings) {
      setFormData({
        app_name: settings.app_name || "SIM Sarpras Sekolah",
        app_tagline:
          settings.app_tagline || "Inventarisasi Aset & Kartu Inventaris Ruang Digital",
        app_description:
          settings.app_description ||
          "Platform manajemen sarana prasarana, inventaris ruangan (KIR), aset bergerak, dan peminjaman aset sekolah terpadu.",
        logo_url: settings.logo_url || "",
        favicon_url: settings.favicon_url || "",
        timezone: settings.timezone || "Asia/Makassar",
        maintenance_mode: settings.maintenance_mode ? 1 : 0,
        footer_kir:
          settings.footer_kir ||
          "Keterangan: (B) = Baik; (RR) = Rusak Ringan; (RB) = Rusak Berat. Dokumen ini wajib diperbarui setiap semester atau saat terjadi mutasi barang.",
        qr_base_url: settings.qr_base_url || "http://localhost:3003",
        letterhead_image: settings.letterhead_image || "",
      });
      setLogoPreview(settings.logo_url || settings.siak_logo || "/logo.png");
      setFaviconPreview(settings.favicon_url || settings.logo_url || settings.siak_logo || "/logo.png");
    }
  }, [settings]);

  // Ping Server Diagnostic (Khusus Superadmin)
  const handlePingServer = useCallback(async () => {
    if (!isSuperadmin) return;
    setIsPinging(true);
    const start = performance.now();
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings", { cache: "no-store" });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings", { cache: "no-store" });
      }
      const elapsed = Math.round(performance.now() - start);
      if (res.ok) {
        setServerPing(elapsed);
      } else {
        setServerPing(-1);
      }
    } catch {
      setServerPing(-1);
    } finally {
      setIsPinging(false);
    }
  }, [isSuperadmin]);

  useEffect(() => {
    if (isSuperadmin && activeTab === "operasional_server" && serverPing === null) {
      handlePingServer();
    }
  }, [isSuperadmin, activeTab, serverPing, handlePingServer]);

  // Fetch Backup Status
  const fetchBackupStatus = useCallback(async () => {
    setLoadingStatus(true);
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/system/backup/status?scope=sarpras");
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/system/backup/status?scope=sarpras");
      }
      if (res.ok) {
        const data = await res.json();
        setBackupStatus(data);
      }
    } catch (err) {
      console.error("Gagal mengambil status cadangan sarpras:", err);
    } finally {
      setLoadingStatus(false);
    }
  }, []);

  useEffect(() => {
    if (activeTab === "backup") {
      fetchBackupStatus();
    }
  }, [activeTab, fetchBackupStatus]);

  // Kompresi & Upload Logo dengan Canvas (Khusus Superadmin)
  const handleLogoFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isSuperadmin) return;
    const file = e.target.files?.[0];
    if (!file) return;

    if (!file.type.startsWith("image/")) {
      Swal.fire({
        icon: "warning",
        title: "Format Tidak Sesuai",
        text: "Silakan pilih file gambar (JPG, PNG, WEBP, atau SVG).",
      });
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const img = new window.Image();
      img.src = event.target?.result as string;
      img.onload = () => {
        const canvas = document.createElement("canvas");
        const MAX_WIDTH = 400;
        const MAX_HEIGHT = 400;
        let width = img.width;
        let height = img.height;

        if (width > height) {
          if (width > MAX_WIDTH) {
            height *= MAX_WIDTH / width;
            width = MAX_WIDTH;
          }
        } else {
          if (height > MAX_HEIGHT) {
            width *= MAX_HEIGHT / height;
            height = MAX_HEIGHT;
          }
        }

        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext("2d");
        if (ctx) {
          ctx.drawImage(img, 0, 0, width, height);
          const dataUrl = canvas.toDataURL("image/png", 0.9);
          setLogoPreview(dataUrl);
          if (!formData.favicon_url || faviconPreview === "/logo.png") {
            setFaviconPreview(dataUrl);
          }
          setFormData((prev) => ({
            ...prev,
            logo_url: dataUrl,
            favicon_url: prev.favicon_url || dataUrl,
          }));
        }
      };
    };
    reader.readAsDataURL(file);
  };

  // Upload Favicon (Khusus Superadmin)
  const handleFaviconFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (!isSuperadmin) return;
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const dataUrl = event.target?.result as string;
      setFaviconPreview(dataUrl);
      setFormData((prev) => ({ ...prev, favicon_url: dataUrl }));
    };
    reader.readAsDataURL(file);
  };

  // Upload Kop Surat Resmi
  const handleLetterheadUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const data = new FormData();
    data.append("file", file);
    data.append("type", "letterhead_image");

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
        setFormData((prev) => ({ ...prev, letterhead_image: json.url }));
        Swal.fire({
          icon: "success",
          title: "Kop Surat Diunggah",
          text: "Gambar kop surat berhasil diunggah. Klik Simpan Pengaturan untuk menyimpan.",
          timer: 1500,
          showConfirmButton: false,
        });
      } else {
        Swal.fire({ icon: "error", title: "Gagal Upload", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Gagal mengunggah kop surat ke server" });
    }
  };

  // Unduh Backup (.zip)
  const handleDownloadBackup = async () => {
    setIsDownloadingBackup(true);
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/system/backup?scope=sarpras");
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/system/backup?scope=sarpras");
      }

      if (!res.ok) {
        throw new Error("Gagal mengunduh berkas cadangan dari server.");
      }

      const blob = await res.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      const timestamp = new Date().toISOString().slice(0, 10).replace(/-/g, "");
      a.href = url;
      a.download = `backup_sarpras_${timestamp}.zip`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      window.URL.revokeObjectURL(url);

      Swal.fire({
        icon: "success",
        title: "Cadangan Berhasil Diunduh",
        text: "Berkas arsip ZIP modul Sarpras & Inventaris telah tersimpan di perangkat Anda.",
        timer: 2200,
        showConfirmButton: false,
      });
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Gagal Mengunduh Cadangan",
        text: err.message || "Terjadi kesalahan saat memproses cadangan.",
      });
    } finally {
      setIsDownloadingBackup(false);
    }
  };

  // Pilih Berkas Restore (Khusus Superadmin)
  const handleRestoreFileSelect = (file: File) => {
    if (!isSuperadmin) return;
    const ext = file.name.split(".").pop()?.toLowerCase();
    if (ext !== "zip" && ext !== "sql") {
      Swal.fire({
        icon: "warning",
        title: "Format Berkas Tidak Valid",
        text: "Silakan pilih berkas arsip lengkap berformat .zip atau script database .sql.",
      });
      return;
    }
    setSelectedRestoreFile(file);
  };

  // Eksekusi Restore (Khusus Superadmin)
  const handleRestoreBackup = async () => {
    if (!isSuperadmin || !selectedRestoreFile) return;

    const confirm = await Swal.fire({
      icon: "warning",
      title: "Konfirmasi Pemulihan Sistem Sarpras",
      html: `
        <div class="text-xs text-left space-y-2 text-slate-700">
          <p>Anda akan memulihkan data dari berkas: <strong>${selectedRestoreFile.name}</strong> (${(
        selectedRestoreFile.size /
        (1024 * 1024)
      ).toFixed(2)} MB).</p>
          <div class="p-3 bg-rose-50 border border-rose-200 rounded-xl text-rose-800 text-[11px] leading-relaxed">
            <strong>Peringatan Kritis:</strong> Proses ini akan <strong>menimpa seluruh data inventaris ruangan, barang, aset bergerak, dan foto unggahan sarpras saat ini</strong>.
          </div>
          <p class="font-medium text-slate-800">Ketik <strong>PULIHKAN</strong> di bawah untuk melanjutkan:</p>
        </div>
      `,
      input: "text",
      inputPlaceholder: "Ketik PULIHKAN",
      showCancelButton: true,
      confirmButtonColor: "#e11d48",
      cancelButtonColor: "#64748b",
      confirmButtonText: "Ya, Pulihkan Sekarang",
      cancelButtonText: "Batal",
      inputValidator: (value) => {
        if (value !== "PULIHKAN") {
          return "Anda harus mengetik 'PULIHKAN' dengan huruf kapital!";
        }
      },
    });

    if (!confirm.isConfirmed) return;

    setIsRestoring(true);
    Swal.fire({
      title: "Memulihkan Sistem Sarpras...",
      text: "Mohon tunggu, server sedang mengekstrak basis data dan berkas unggahan.",
      allowOutsideClick: false,
      allowEscapeKey: false,
      showConfirmButton: false,
      didOpen: () => {
        Swal.showLoading();
      },
    });

    try {
      const formDataUpload = new FormData();
      formDataUpload.append("file", selectedRestoreFile);

      let res: Response;
      try {
        res = await fetch("/api/backend/api/system/restore?scope=sarpras", {
          method: "POST",
          body: formDataUpload,
        });
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/system/restore?scope=sarpras", {
          method: "POST",
          body: formDataUpload,
        });
      }

      const result = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(result.error || "Gagal memproses pemulihan cadangan di server.");
      }

      await Swal.fire({
        icon: "success",
        title: "Data Sarpras Berhasil Dipulihkan!",
        text: result.message || "Seluruh data inventaris sarpras berhasil dipulihkan.",
        confirmButtonColor: "#103057",
      });

      window.location.reload();
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Pemulihan Gagal",
        text: err.message || "Terjadi kesalahan saat memulihkan file cadangan.",
      });
    } finally {
      setIsRestoring(false);
    }
  };

  // Izin edit berdasarkan tab aktif dan role
  const canEditCurrentTab =
    activeTab === "qr_dokumen" ||
    (isSuperadmin && (activeTab === "branding" || activeTab === "operasional_server"));

  // Simpan Pengaturan
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!canEditCurrentTab) return;

    if (isSuperadmin && activeTab === "branding" && !formData.app_name?.trim()) {
      Swal.fire({
        icon: "warning",
        title: "Nama Sistem Diperlukan",
        text: "Nama sistem aplikasi sarpras tidak boleh kosong.",
      });
      return;
    }

    setIsSaving(true);
    try {
      const payload = isSuperadmin
        ? {
            ...formData,
            logo_url: logoPreview === "/logo.png" ? "" : logoPreview,
            favicon_url: faviconPreview === "/logo.png" ? "" : faviconPreview,
          }
        : {
            // Pengurus Barang / Admin biasa hanya dapat mengubah pengaturan QR & Dokumen
            qr_base_url: formData.qr_base_url,
            footer_kir: formData.footer_kir,
            letterhead_image: formData.letterhead_image,
          };

      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings", {
          method: "PUT",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify(payload),
        });
      }

      const json = await res.json();
      if (json.success) {
        updateSarprasSettings(payload);
        if (isSuperadmin) {
          const savedLogo = logoPreview === "/logo.png" ? "" : logoPreview;
          const savedFavicon = faviconPreview === "/logo.png" ? "" : faviconPreview;
          const activeIcon =
            savedFavicon || savedLogo || settings?.siak_logo || "/logo.png";
          applySarprasFavicon(activeIcon);
          if (formData.app_name) {
            applySarprasDocumentTitle(formData.app_name, formData.app_tagline);
          }
        }
        try {
          localStorage.removeItem("ecosystem_apps_branding");
        } catch {}
        await refreshSettings();
        Swal.fire({
          icon: "success",
          title: "Pengaturan Tersimpan!",
          text: isSuperadmin
            ? "Seluruh pengaturan sistem sarpras berhasil diperbarui."
            : "Pengaturan QR Code dan dokumen KIR berhasil diperbarui.",
          timer: 1800,
          showConfirmButton: false,
        });
      } else {
        throw new Error(json.message || "Gagal menyimpan pengaturan.");
      }
    } catch (err: any) {
      Swal.fire({
        icon: "error",
        title: "Gagal Menyimpan",
        text: err.message || "Terjadi kesalahan saat menyimpan pengaturan.",
      });
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6 w-full min-w-0">
        {/* 1. HEADER SECTION */}
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 bg-white p-5 md:p-6 rounded-2xl border border-slate-200/90 shadow-2xs">
          <div className="flex items-center gap-3.5">
            <div className="w-11 h-11 rounded-2xl bg-teal-50 text-teal-600 border border-teal-200/80 flex items-center justify-center shrink-0 shadow-2xs text-lg">
              <FontAwesomeIcon icon={faGear} />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-lg md:text-xl font-black text-slate-900 tracking-tight">
                  Pengaturan Sistem Sarpras
                </h1>
                <span className="px-2 py-0.5 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1.5">
                  <span className="w-1.5 h-1.5 rounded-full bg-teal-500 animate-pulse" />
                  <span>{formData.maintenance_mode ? "Mode Perbaikan" : "Aktif"}</span>
                </span>
                {isSuperadmin && (
                  <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-purple-50 text-purple-700 border border-purple-200 uppercase tracking-wider">
                    Super Admin
                  </span>
                )}
              </div>
              <p className="text-xs text-slate-500 mt-0.5">
                {isSuperadmin
                  ? "Kelola konfigurasi QR & dokumen KIR, identitas lembaga SIAK, branding aplikasi, operasional server, serta cadangan & pemulihan database."
                  : "Kelola konfigurasi QR Code, catatan dokumen KIR, dan unduh cadangan data inventaris."}
              </p>
            </div>
          </div>

          {/* Action Controls */}
          {activeTab === "backup" ? (
            <div className="flex items-center gap-2.5 self-end md:self-auto">
              <button
                type="button"
                onClick={fetchBackupStatus}
                disabled={loadingStatus}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <FontAwesomeIcon
                  icon={faArrowRotateRight}
                  className={loadingStatus ? "animate-spin text-xs text-teal-600" : "text-xs"}
                />
                <span>Segarkan Status</span>
              </button>
            </div>
          ) : canEditCurrentTab ? (
            <div className="flex items-center gap-2.5 self-end md:self-auto">
              <button
                type="button"
                onClick={() => refreshSettings()}
                disabled={isSaving}
                className="px-3.5 py-2 rounded-xl border border-slate-200 hover:bg-slate-50 text-slate-600 text-xs font-semibold flex items-center gap-1.5 transition-all cursor-pointer"
              >
                <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                <span>Reset</span>
              </button>

              <button
                type="button"
                onClick={handleSubmit}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs flex items-center gap-1.5 transition-all cursor-pointer disabled:opacity-50"
              >
                <FontAwesomeIcon
                  icon={isSaving ? faSpinner : faFloppyDisk}
                  className={isSaving ? "animate-spin text-xs" : "text-xs"}
                />
                <span>
                  {isSaving
                    ? "Menyimpan..."
                    : activeTab === "qr_dokumen"
                    ? "Simpan QR & Dokumen"
                    : activeTab === "operasional_server"
                    ? "Simpan Operasional"
                    : "Simpan Pengaturan"}
                </span>
              </button>
            </div>
          ) : null}
        </div>

        {/* 2. TAB NAVIGATION (Tab khusus Superadmin otomatis disembunyikan untuk petugas biasa) */}
        <div className="flex items-center gap-2 border-b border-slate-200 overflow-x-auto text-xs pb-px">
          {/* Tab 1: Branding Sistem (HANYA UNTUK SUPERADMIN) */}
          {isSuperadmin && (
            <button
              type="button"
              onClick={() => setActiveTab("branding")}
              className={`pb-3 px-3.5 font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "branding"
                  ? "border-teal-600 text-teal-700 font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <FontAwesomeIcon
                icon={faPalette}
                className={activeTab === "branding" ? "text-teal-600" : ""}
              />
              <span>Branding Sistem</span>
            </button>
          )}

          {/* Tab 2: QR Code & Dokumen KIR (Tampil untuk Semua) */}
          <button
            type="button"
            onClick={() => setActiveTab("qr_dokumen")}
            className={`pb-3 px-3.5 font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "qr_dokumen"
                ? "border-teal-600 text-teal-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FontAwesomeIcon
              icon={faQrcode}
              className={activeTab === "qr_dokumen" ? "text-teal-600" : ""}
            />
            <span>QR Code &amp; Dokumen KIR</span>
          </button>

          {/* Tab 3: Identitas Sekolah (SIAK) (Tampil untuk Semua) */}
          <button
            type="button"
            onClick={() => setActiveTab("institution")}
            className={`pb-3 px-3.5 font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "institution"
                ? "border-teal-600 text-teal-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FontAwesomeIcon
              icon={faBuilding}
              className={activeTab === "institution" ? "text-teal-600" : ""}
            />
            <span>Identitas Sekolah (SIAK)</span>
            <span className="px-1.5 py-0.5 rounded-full text-[10px] font-semibold bg-teal-50 text-teal-700 border border-teal-200">
              Tersinkron
            </span>
          </button>

          {/* Tab 4: Operasional & Server (HANYA UNTUK SUPERADMIN) */}
          {isSuperadmin && (
            <button
              type="button"
              onClick={() => setActiveTab("operasional_server")}
              className={`pb-3 px-3.5 font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
                activeTab === "operasional_server"
                  ? "border-teal-600 text-teal-700 font-bold"
                  : "border-transparent text-slate-500 hover:text-slate-800"
              }`}
            >
              <FontAwesomeIcon
                icon={faSliders}
                className={activeTab === "operasional_server" ? "text-teal-600" : ""}
              />
              <span>Operasional &amp; Server</span>
            </button>
          )}

          {/* Tab 5: Cadangan & Pemulihan (Tampil untuk Semua, Restore khusus Superadmin) */}
          <button
            type="button"
            onClick={() => setActiveTab("backup")}
            className={`pb-3 px-3.5 font-semibold border-b-2 flex items-center gap-2 transition-all cursor-pointer whitespace-nowrap ${
              activeTab === "backup"
                ? "border-teal-600 text-teal-700 font-bold"
                : "border-transparent text-slate-500 hover:text-slate-800"
            }`}
          >
            <FontAwesomeIcon
              icon={faDatabase}
              className={activeTab === "backup" ? "text-teal-600" : ""}
            />
            <span>Cadangan &amp; Pemulihan</span>
          </button>
        </div>

        {/* 3. MAIN CONTENT GRID */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* KOLOM KIRI (2/3): FORM & PANEL KONFIGURASI */}
          <div className="lg:col-span-2 space-y-6">
            {/* TAB: QR CODE & DOKUMEN KIR (Bisa diakses Pengurus Barang & Super Admin) */}
            {activeTab === "qr_dokumen" && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-5">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FontAwesomeIcon icon={faQrcode} className="text-teal-600" />
                      <span>Konfigurasi QR Code &amp; Dokumen Inventaris (KIR / BAST)</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pengaturan domain pemindaian QR pintu ruangan/barang serta kop surat dan catatan kaki dokumen resmi.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                    Akses Pengurus Barang &amp; Admin
                  </span>
                </div>

                {/* Sub-section A: Base URL QR Code */}
                <div className="p-4 rounded-xl border border-teal-200/80 bg-teal-50/40 space-y-3">
                  <div className="flex items-center justify-between">
                    <h3 className="text-xs font-bold text-teal-950 flex items-center gap-2">
                      <FontAwesomeIcon icon={faLink} className="text-teal-600" />
                      <span>Base URL Pemindaian QR Code (Ruangan &amp; Barang)</span>
                    </h3>
                    <span className="text-[10px] font-semibold bg-teal-100 text-teal-800 px-2 py-0.5 rounded-full">
                      Stiker QR A4 &amp; Satuan
                    </span>
                  </div>
                  <p className="text-[11px] text-teal-800 leading-relaxed">
                    Alamat URL ini akan tertanam di setiap stiker QR pintu ruangan (<code>/scan/room/...</code>) dan stiker QR barang (<code>/scan/item/...</code>) saat dipindai menggunakan kamera HP.
                  </p>
                  <input
                    type="text"
                    value={formData.qr_base_url}
                    onChange={(e) => setFormData({ ...formData, qr_base_url: e.target.value })}
                    placeholder="http://localhost:3003 atau https://sarpras.sekolah.sch.id"
                    className="w-full px-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 font-mono font-bold focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                {/* Sub-section B: Catatan Kaki Dokumen KIR */}
                <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-2.5">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FontAwesomeIcon icon={faFileLines} className="text-teal-600" />
                      <span>Catatan Kaki Kartu Inventaris Ruang (KIR)</span>
                    </label>
                    <span className="text-[10px] text-slate-600 font-medium bg-slate-200/80 px-2 py-0.5 rounded-full">
                      Dokumen Cetak KIR
                    </span>
                  </div>
                  <p className="text-[11px] text-slate-500">
                    Teks keterangan kondisi dan instruksi pembaruan yang tercetak di bagian bawah tabel Kartu Inventaris Ruang (KIR).
                  </p>
                  <textarea
                    rows={2}
                    value={formData.footer_kir}
                    onChange={(e) => setFormData({ ...formData, footer_kir: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600"
                  />
                </div>

                {/* Sub-section C: Kop Surat Resmi Dokumen KIR & BAST */}
                <div className="p-4 rounded-xl border border-slate-200/80 bg-slate-50/50 space-y-3">
                  <label className="block text-xs font-bold text-slate-800">
                    Gambar Kop Surat Resmi (KIR &amp; Surat BAST)
                  </label>
                  {formData.letterhead_image && (
                    <div className="p-2 bg-white rounded-xl border border-slate-200">
                      <img
                        src={formData.letterhead_image}
                        alt="Kop Surat"
                        className="w-full max-h-28 object-contain"
                      />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handleLetterheadUpload}
                    className="block w-full text-xs text-slate-600 file:mr-3 file:py-1.5 file:px-3.5 file:rounded-xl file:border-0 file:text-xs file:font-bold file:bg-teal-600 file:text-white hover:file:bg-teal-700 file:cursor-pointer"
                  />
                </div>

                {/* Sub-section D: Pintasan ke Profil Pengurus Barang */}
                <div className="p-4 rounded-xl border border-slate-200 bg-white flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-teal-50 text-teal-600 border border-teal-100 flex items-center justify-center shrink-0">
                      <FontAwesomeIcon icon={faUserTie} />
                    </div>
                    <div>
                      <h4 className="text-xs font-bold text-slate-800">
                        Biodata &amp; Tanda Tangan Pengurus Barang
                      </h4>
                      <p className="text-[11px] text-slate-500">
                        Saat ini:{" "}
                        <strong className="text-slate-800">
                          {settings?.sarpras_coordinator_name || "Belum diatur"}
                        </strong>{" "}
                        ({settings?.sarpras_coordinator_nip || "Tanpa NIP"})
                      </p>
                    </div>
                  </div>
                  <Link
                    href="/pengurus-barang"
                    className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-slate-100 hover:bg-teal-50 text-teal-700 font-bold text-xs border border-slate-200 hover:border-teal-200 transition shrink-0"
                  >
                    <span>Kelola Profil Pengurus Barang &rarr;</span>
                  </Link>
                </div>
              </div>
            )}

            {/* TAB: IDENTITAS SEKOLAH (SIAK) - READ-ONLY SYNCHRONIZED */}
            {activeTab === "institution" && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-5">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FontAwesomeIcon icon={faBuilding} className="text-teal-600" />
                      <span>Identitas Lembaga Sekolah Terintegrasi</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Data sekolah dan kepala sekolah disinkronkan langsung dari SIAK secara otomatis untuk menjaga konsistensi dokumen KIR &amp; BAST.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 flex items-center gap-1.5 shrink-0">
                    <FontAwesomeIcon icon={faLink} />
                    <span>Terhubung ke SIAK</span>
                  </span>
                </div>

                {/* Sync Notice Alert */}
                <div className="p-4 bg-teal-50/70 border border-teal-200 rounded-xl flex items-start gap-3 text-xs text-teal-900 leading-relaxed">
                  <FontAwesomeIcon icon={faCircleCheck} className="text-teal-600 mt-0.5 text-base shrink-0" />
                  <div className="space-y-1">
                    <span className="font-bold block text-teal-950">
                      Sinkronisasi Terpusat dengan SIAK
                    </span>
                    <p className="text-[11px] text-teal-800">
                      Nama sekolah, NPSN, alamat, kabupaten pengesahan, serta nama, NIP, dan tanda tangan Kepala Sekolah diambil langsung dari database SIAK. Jika ada pembaruan kepala sekolah atau profil lembaga, silakan lakukan perubahan melalui menu <strong>Profil Sekolah di SIAK</strong>.
                    </p>
                  </div>
                </div>

                {/* Synchronized Data Grid */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>NAMA RESMI SEKOLAH</span>
                      <FontAwesomeIcon icon={faLock} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      <FontAwesomeIcon icon={faSchool} className="text-teal-600" />
                      <span>{settings?.school_name || "SMA Negeri 4 Singaraja"}</span>
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>NOMOR POKOK SEKOLAH NASIONAL (NPSN)</span>
                      <FontAwesomeIcon icon={faLock} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs font-mono font-bold text-slate-800">
                      {settings?.npsn || "50100382"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>KEPALA SEKOLAH</span>
                      <FontAwesomeIcon icon={faLock} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs font-bold text-slate-800">
                      {settings?.headmaster_name || "-"}
                    </p>
                    <p className="text-[10px] text-slate-500 font-mono">
                      NIP: {settings?.headmaster_nip || "-"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-teal-200 bg-teal-50/30 space-y-1">
                    <span className="text-[11px] font-semibold text-teal-700 flex items-center justify-between">
                      <span>KABUPATEN / KOTA PENGESAHAN</span>
                      <span className="text-[9px] bg-teal-100 text-teal-800 px-1.5 py-0.5 rounded font-bold">
                        Otomatis Dokumen
                      </span>
                    </span>
                    <p className="text-xs font-bold text-slate-800">
                      {settings?.regency || "Kabupaten Buleleng"}
                    </p>
                    <p className="text-[10px] text-slate-500">
                      Provinsi: {settings?.province || "Bali"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1 md:col-span-2">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>ALAMAT LENGKAP LEMBAGA</span>
                      <FontAwesomeIcon icon={faLock} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs text-slate-800 font-medium">
                      {settings?.school_address || "Jl. Melati, Kelurahan Banjar Jawa, Singaraja"}
                      {settings?.postal_code ? ` - Kode Pos: ${settings.postal_code}` : ""}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>TELEPON SEKOLAH</span>
                      <FontAwesomeIcon icon={faPhone} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs text-slate-800 font-mono font-medium">
                      {settings?.school_phone || "(0362) 22441"}
                    </p>
                  </div>

                  <div className="p-3.5 rounded-xl border border-slate-200 bg-slate-50/50 space-y-1">
                    <span className="text-[11px] font-semibold text-slate-400 flex items-center justify-between">
                      <span>EMAIL RESMI</span>
                      <FontAwesomeIcon icon={faEnvelope} className="text-slate-400 text-[10px]" />
                    </span>
                    <p className="text-xs text-slate-800 font-mono font-medium">
                      {settings?.school_email || "info@sman4singaraja.sch.id"}
                    </p>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: BRANDING SISTEM (HANYA DITAMPILKAN UNTUK SUPER ADMIN) */}
            {isSuperadmin && activeTab === "branding" && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-5">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FontAwesomeIcon icon={faPalette} className="text-teal-600" />
                      <span>Identitas &amp; Visual Branding Sistem Sarpras</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Pengaturan nama aplikasi, logo, tagline, dan favicon khusus modul SIM Sarpras.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faCheck} />
                    <span>Super Admin</span>
                  </span>
                </div>

                {/* Logo Upload Section */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-3">
                  <label className="block text-xs font-semibold text-slate-700">
                    Logo Sistem Sarpras
                  </label>
                  <div className="flex flex-col sm:flex-row items-center gap-4">
                    <div className="relative w-20 h-20 rounded-2xl border-2 border-dashed border-slate-300 bg-white p-2 flex items-center justify-center overflow-hidden shrink-0 shadow-2xs">
                      <img
                        src={logoPreview || "/logo.png"}
                        alt="Logo Sistem"
                        className="object-contain max-h-16 w-auto h-auto"
                      />
                    </div>

                    <div className="space-y-2 flex-1 text-center sm:text-left">
                      <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2">
                        <input
                          type="file"
                          ref={fileLogoInputRef}
                          onChange={handleLogoFileSelect}
                          accept="image/png,image/jpeg,image/webp,image/svg+xml"
                          className="hidden"
                        />
                        <button
                          type="button"
                          onClick={() => fileLogoInputRef.current?.click()}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold shadow-2xs flex items-center gap-1.5 transition-all bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faCloudArrowUp} className="text-xs" />
                          <span>Unggah Logo Baru</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setLogoPreview("/logo.png");
                            setFormData((prev) => ({ ...prev, logo_url: "" }));
                          }}
                          className="px-3 py-1.5 rounded-lg text-xs font-semibold transition-all bg-slate-100 hover:bg-slate-200 text-slate-600 cursor-pointer"
                        >
                          <FontAwesomeIcon icon={faRotateLeft} className="text-xs" />
                          <span>Logo Standar</span>
                        </button>
                      </div>
                      <p className="text-[11px] text-slate-400">
                        Format: PNG, JPG, WEBP, atau SVG. Otomatis dikompresi via Canvas.
                      </p>
                    </div>
                  </div>
                </div>

                {/* Nama Sistem */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Nama Sistem / Aplikasi Sarpras <span className="text-rose-500">*</span>
                  </label>
                  <div className="relative">
                    <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-xs">
                      <FontAwesomeIcon icon={faTag} />
                    </div>
                    <input
                      type="text"
                      value={formData.app_name}
                      onChange={(e) => setFormData({ ...formData, app_name: e.target.value })}
                      placeholder="Contoh: SIM Sarpras Sekolah"
                      className="w-full pl-9 pr-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 font-medium outline-none"
                      required
                    />
                  </div>
                </div>

                {/* Tagline / Slogan Sistem */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Tagline / Slogan Singkat
                  </label>
                  <input
                    type="text"
                    value={formData.app_tagline}
                    onChange={(e) => setFormData({ ...formData, app_tagline: e.target.value })}
                    placeholder="Contoh: Inventarisasi Aset & Kartu Inventaris Ruang Digital"
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 outline-none"
                  />
                </div>

                {/* Deskripsi Sistem */}
                <div className="space-y-1.5">
                  <label className="block text-xs font-semibold text-slate-700">
                    Deskripsi Lengkap Sistem
                  </label>
                  <textarea
                    rows={2}
                    value={formData.app_description}
                    onChange={(e) => setFormData({ ...formData, app_description: e.target.value })}
                    className="w-full px-3.5 py-2 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 focus:ring-2 focus:ring-teal-500/20 focus:border-teal-600 outline-none leading-relaxed"
                  />
                </div>

                {/* Favicon Browser Tab */}
                <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/70 space-y-3">
                  <div className="flex items-center justify-between">
                    <label className="block text-xs font-semibold text-slate-700">
                      Favicon Tab Browser
                    </label>
                    <span className="text-[11px] text-slate-400">Ikon tab browser</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-xl bg-white border border-slate-200 p-1.5 flex items-center justify-center shrink-0 shadow-2xs">
                      <img
                        src={faviconPreview || "/logo.png"}
                        alt="Favicon"
                        className="w-6 h-6 object-contain"
                      />
                    </div>
                    <input
                      type="file"
                      ref={fileFaviconInputRef}
                      onChange={handleFaviconFileSelect}
                      accept="image/png,image/x-icon,image/svg+xml,image/jpeg"
                      className="hidden"
                    />
                    <button
                      type="button"
                      onClick={() => fileFaviconInputRef.current?.click()}
                      className="px-3 py-1.5 rounded-lg border text-xs font-semibold transition-all border-slate-200 bg-white hover:bg-slate-100 text-slate-700 cursor-pointer"
                    >
                      Ganti Favicon
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setFaviconPreview(logoPreview);
                        setFormData((prev) => ({ ...prev, favicon_url: logoPreview }));
                      }}
                      className="text-xs font-medium text-teal-600 hover:underline cursor-pointer"
                    >
                      Samakan dengan Logo
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: OPERASIONAL & SERVER (HANYA DITAMPILKAN UNTUK SUPER ADMIN) */}
            {isSuperadmin && activeTab === "operasional_server" && (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-6">
                <div className="border-b border-slate-100 pb-3 flex items-center justify-between">
                  <div>
                    <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                      <FontAwesomeIcon icon={faSliders} className="text-teal-600" />
                      <span>Pengaturan Operasional &amp; Status Server</span>
                    </h2>
                    <p className="text-xs text-slate-400 mt-0.5">
                      Konfigurasi zona waktu pencatatan aset, mode pemeliharaan, serta diagnosa kesehatan server.
                    </p>
                  </div>
                  <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-purple-50 text-purple-700 border border-purple-200 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faCheck} />
                    <span>Super Admin</span>
                  </span>
                </div>

                {/* SEKSI 1: OPERASIONAL SISTEM */}
                <div className="space-y-4">
                  <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                      <FontAwesomeIcon icon={faClock} className="text-teal-600" />
                      <span>Konfigurasi Operasional Inventaris</span>
                    </h3>
                    <span className="text-[10px] text-slate-400 font-medium">Bagian 1</span>
                  </div>

                  {/* Zona Waktu */}
                  <div className="space-y-1.5">
                    <label className="block text-xs font-semibold text-slate-700">
                      Zona Waktu Sistem (Timezone)
                    </label>
                    <div className="relative">
                      <div className="absolute inset-y-0 left-0 pl-3.5 flex items-center pointer-events-none text-slate-400 text-xs">
                        <FontAwesomeIcon icon={faClock} />
                      </div>
                      <select
                        value={formData.timezone || "Asia/Makassar"}
                        onChange={(e) => setFormData({ ...formData, timezone: e.target.value })}
                        className="w-full pl-9 pr-3.5 py-2.5 text-xs rounded-xl border border-slate-200 bg-white text-slate-800 cursor-pointer font-medium outline-none focus:border-teal-600"
                      >
                        <option value="Asia/Makassar">
                          WITA - Waktu Indonesia Tengah (Bali, NTB, NTT, Sulawesi)
                        </option>
                        <option value="Asia/Jakarta">
                          WIB - Waktu Indonesia Barat (Jawa, Sumatera, Kalbar, Kalteng)
                        </option>
                        <option value="Asia/Jayapura">
                          WIT - Waktu Indonesia Timur (Maluku, Papua)
                        </option>
                      </select>
                    </div>
                  </div>

                  {/* Mode Pemeliharaan */}
                  <div className="p-4 rounded-xl border border-amber-200/80 bg-amber-50/60 space-y-3">
                    <div className="flex items-center justify-between">
                      <div>
                        <h4 className="text-xs font-bold text-amber-900 flex items-center gap-1.5">
                          <FontAwesomeIcon icon={faShieldHalved} className="text-amber-600" />
                          <span>Mode Pemeliharaan (Maintenance Mode)</span>
                        </h4>
                        <p className="text-[11px] text-amber-700 mt-0.5 max-w-md">
                          Jika diaktifkan, hanya Super Admin yang dapat mengubah data inventaris selama proses stock opname / pemeliharaan sistem berlangsung.
                        </p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={Boolean(formData.maintenance_mode)}
                          onChange={(e) =>
                            setFormData({
                              ...formData,
                              maintenance_mode: e.target.checked ? 1 : 0,
                            })
                          }
                          className="sr-only peer"
                        />
                        <div className="w-11 h-6 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-amber-600"></div>
                      </label>
                    </div>
                  </div>
                </div>

                {/* SEKSI 2: SERVER & DIAGNOSA */}
                <div className="space-y-4 pt-2">
                  <div className="border-b border-slate-100 pb-2 flex items-center justify-between">
                    <h3 className="text-xs font-bold text-slate-700 uppercase tracking-wider flex items-center gap-2">
                      <FontAwesomeIcon icon={faServer} className="text-teal-600" />
                      <span>Diagnosa Server &amp; Status Lingkungan</span>
                    </h3>
                    <span className="text-[10px] text-slate-400 font-medium">Bagian 2</span>
                  </div>

                  {/* Ping & Respon Server */}
                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col sm:flex-row items-center justify-between gap-4">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-xl bg-teal-100 text-teal-700 flex items-center justify-center text-lg shrink-0">
                        <FontAwesomeIcon icon={faBolt} />
                      </div>
                      <div>
                        <h4 className="text-xs font-bold text-slate-800">
                          Status Latensi API Backend
                        </h4>
                        <p className="text-[11px] text-slate-500">
                          Respon komunikasi antara antarmuka Next.js (Port 3003) dan FastAPI Python (Port 5000).
                        </p>
                      </div>
                    </div>
                    <div className="flex items-center gap-3 self-end sm:self-auto">
                      <div className="text-right">
                        <span className="text-[10px] text-slate-400 block font-mono">LATENCY</span>
                        <span className="text-xs font-bold font-mono text-teal-600">
                          {isPinging
                            ? "Menguji..."
                            : serverPing !== null && serverPing >= 0
                            ? `${serverPing} ms (Sangat Cepat)`
                            : "Normal"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={handlePingServer}
                        disabled={isPinging}
                        className="px-3 py-1.5 rounded-lg bg-white border border-slate-200 hover:bg-slate-100 text-slate-700 text-xs font-semibold shadow-2xs transition-all cursor-pointer flex items-center gap-1.5"
                      >
                        <FontAwesomeIcon
                          icon={faArrowRotateRight}
                          className={isPinging ? "animate-spin text-xs" : "text-xs"}
                        />
                        <span>{isPinging ? "Menguji..." : "Uji Respon"}</span>
                      </button>
                    </div>
                  </div>

                  {/* Environment Cards */}
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-[11px]">
                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span>FRONTEND</span>
                        <FontAwesomeIcon icon={faMicrochip} />
                      </div>
                      <span className="font-bold text-slate-800 block text-xs">Next.js 16</span>
                      <span className="text-[10px] text-slate-400 font-mono">Port 3003</span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span>BACKEND</span>
                        <FontAwesomeIcon icon={faServer} />
                      </div>
                      <span className="font-bold text-slate-800 block text-xs">FastAPI (Python)</span>
                      <span className="text-[10px] text-slate-400 font-mono">Port 5000</span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span>DATABASE</span>
                        <FontAwesomeIcon icon={faDatabase} />
                      </div>
                      <span className="font-bold text-slate-800 block text-xs">PostgreSQL 18</span>
                      <span className="text-[10px] text-slate-400 font-mono">Port 5432 (db_sekolah)</span>
                    </div>

                    <div className="p-3 rounded-xl bg-white border border-slate-200 space-y-1">
                      <div className="flex items-center justify-between text-slate-400 text-[10px]">
                        <span>SKEMA TABEL</span>
                        <FontAwesomeIcon icon={faNetworkWired} />
                      </div>
                      <span className="font-bold text-slate-800 block text-xs">inventory_*</span>
                      <span className="text-[10px] text-slate-400 font-mono">Terisolasi Aman</span>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {/* TAB: CADANGAN & PEMULIHAN (BACKUP & RESTORE) */}
            {activeTab === "backup" && (
              <div className="space-y-6 w-full min-w-0">
                {/* Snapshot Cards */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-semibold text-slate-500">Basis Data</span>
                      <FontAwesomeIcon icon={faDatabase} className="text-teal-600 text-xs" />
                    </div>
                    <div className="text-lg font-bold text-slate-800">
                      {loadingStatus ? "..." : backupStatus?.database_size || "0 KB"}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {backupStatus?.database_name || "db_sekolah (Modul Sarpras)"}
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-semibold text-slate-500">Total Tabel</span>
                      <FontAwesomeIcon icon={faFileCode} className="text-teal-500 text-xs" />
                    </div>
                    <div className="text-lg font-bold text-slate-800">
                      {loadingStatus ? "..." : `${backupStatus?.tables_count ?? 6} Tabel`}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5">Skema inventory_*</p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-semibold text-slate-500">Media Uploads</span>
                      <FontAwesomeIcon icon={faFolderOpen} className="text-amber-500 text-xs" />
                    </div>
                    <div className="text-lg font-bold text-slate-800">
                      {loadingStatus ? "..." : backupStatus?.uploads_size || "0 KB"}
                    </div>
                    <p className="text-[10px] text-slate-400 mt-0.5 truncate">
                      {backupStatus?.uploads_count ?? 0} foto &amp; TTD tersimpan
                    </p>
                  </div>

                  <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-2xs">
                    <div className="flex items-center justify-between text-slate-400 mb-2">
                      <span className="text-[11px] font-semibold text-slate-500">Mesin Server</span>
                      <FontAwesomeIcon icon={faServer} className="text-purple-500 text-xs" />
                    </div>
                    <div className="text-sm font-bold text-slate-800 truncate mt-1">
                      {loadingStatus ? "..." : backupStatus?.postgres_version || "PostgreSQL 18"}
                    </div>
                    <p className="text-[10px] text-teal-600 mt-1 font-semibold flex items-center gap-1">
                      <span className="w-1.5 h-1.5 rounded-full bg-teal-500 inline-block" />
                      <span>Aktif &amp; Normal</span>
                    </p>
                  </div>
                </div>

                {/* Card 1: Full Backup (.zip) - Tampil untuk Semua */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-4">
                  <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                    <div>
                      <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                        <FontAwesomeIcon icon={faCloudArrowDown} className="text-teal-600" />
                        <span>Pencadangan Khusus Modul Sarpras &amp; Inventaris</span>
                      </h2>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Ekspor seluruh data ruangan, KIR, barang inventaris, aset bergerak, riwayat peminjaman, dan foto fisik aset ke dalam satu paket arsip ZIP.
                      </p>
                    </div>
                    <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-teal-50 text-teal-700 border border-teal-200 shrink-0">
                      Otomatis &amp; Terisolasi
                    </span>
                  </div>

                  <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3">
                    <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-[11px] text-slate-600">
                      <li className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                        <FontAwesomeIcon icon={faCheck} className="text-teal-500 shrink-0" />
                        <span>
                          <strong>Database PostgreSQL:</strong> Seluruh tabel <code>inventory_*</code>
                        </span>
                      </li>
                      <li className="flex items-center gap-2 bg-white p-2.5 rounded-lg border border-slate-200">
                        <FontAwesomeIcon icon={faCheck} className="text-teal-500 shrink-0" />
                        <span>
                          <strong>Foto &amp; TTD:</strong> Seluruh foto fisik barang &amp; tanda tangan (<code>uploads/sarpras/</code>)
                        </span>
                      </li>
                    </ul>
                  </div>

                  <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-2">
                    <div className="text-[11px] text-slate-500">
                      <span>Waktu server: </span>
                      <span className="font-mono text-slate-700 font-medium">
                        {backupStatus?.server_time || "-"}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadBackup}
                      disabled={isDownloadingBackup}
                      className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                    >
                      {isDownloadingBackup ? (
                        <>
                          <FontAwesomeIcon icon={faSpinner} className="animate-spin text-sm" />
                          <span>Membuat Arsip Cadangan...</span>
                        </>
                      ) : (
                        <>
                          <FontAwesomeIcon icon={faDownload} />
                          <span>Unduh Cadangan Lengkap (.zip)</span>
                        </>
                      )}
                    </button>
                  </div>
                </div>

                {/* Card 2: Restore System - HANYA DITAMPILKAN UNTUK SUPERADMIN */}
                {isSuperadmin && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 md:p-6 shadow-2xs space-y-4">
                    <div className="flex items-start justify-between gap-4 border-b border-slate-100 pb-3">
                      <div>
                        <h2 className="text-sm font-bold text-slate-800 flex items-center gap-2">
                          <FontAwesomeIcon icon={faUpload} className="text-rose-600" />
                          <span>Pemulihan Data Sarpras (Restore Modul)</span>
                        </h2>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Pulihkan basis data inventaris dan foto aset dari arsip cadangan sebelumnya.
                        </p>
                      </div>
                      <span className="px-2.5 py-1 rounded-full text-[11px] font-semibold bg-rose-50 text-rose-700 border border-rose-200 shrink-0 flex items-center gap-1">
                        <FontAwesomeIcon icon={faTriangleExclamation} />
                        <span>Aksi Kritis Super Admin</span>
                      </span>
                    </div>

                    <div className="p-3.5 bg-rose-50/70 border border-rose-200 rounded-xl flex items-start gap-2.5 text-xs text-rose-800 leading-relaxed">
                      <FontAwesomeIcon
                        icon={faTriangleExclamation}
                        className="text-rose-600 mt-0.5 text-sm shrink-0"
                      />
                      <div>
                        <span className="font-bold text-rose-900 block">
                          Peringatan Penting Sebelum Pemulihan:
                        </span>
                        <span>
                          Pemulihan akan <strong>menimpa data inventaris sarpras saat ini</strong> dengan data dari berkas yang Anda pilih tanpa mempengaruhi modul SIAKAD, Keuangan, atau Perpustakaan.
                        </span>
                      </div>
                    </div>

                    <div
                      onDragOver={(e) => {
                        e.preventDefault();
                        setIsDragging(true);
                      }}
                      onDragLeave={() => setIsDragging(false)}
                      onDrop={(e) => {
                        e.preventDefault();
                        setIsDragging(false);
                        const file = e.dataTransfer.files?.[0];
                        if (file) handleRestoreFileSelect(file);
                      }}
                      onClick={() => fileRestoreInputRef.current?.click()}
                      className={`border-2 border-dashed rounded-2xl p-6 text-center transition-all cursor-pointer ${
                        isDragging
                          ? "border-teal-500 bg-teal-50/50"
                          : selectedRestoreFile
                          ? "border-teal-300 bg-teal-50/20"
                          : "border-slate-200 hover:border-slate-300 bg-slate-50/40"
                      }`}
                    >
                      <input
                        type="file"
                        ref={fileRestoreInputRef}
                        onChange={(e) => {
                          const file = e.target.files?.[0];
                          if (file) handleRestoreFileSelect(file);
                        }}
                        accept=".zip,.sql"
                        className="hidden"
                      />

                      {selectedRestoreFile ? (
                        <div className="flex flex-col items-center gap-2">
                          <div className="w-12 h-12 rounded-xl bg-teal-100 text-teal-600 flex items-center justify-center text-xl">
                            <FontAwesomeIcon
                              icon={
                                selectedRestoreFile.name.endsWith(".zip")
                                  ? faFileZipper
                                  : faFileCode
                              }
                            />
                          </div>
                          <p className="text-xs font-bold text-slate-800 break-all">
                            {selectedRestoreFile.name}
                          </p>
                          <p className="text-[11px] text-slate-500 font-mono">
                            {(selectedRestoreFile.size / (1024 * 1024)).toFixed(2)} MB
                          </p>
                        </div>
                      ) : (
                        <div className="space-y-2">
                          <div className="w-12 h-12 mx-auto rounded-xl bg-slate-100 text-slate-400 flex items-center justify-center text-xl">
                            <FontAwesomeIcon icon={faFileZipper} />
                          </div>
                          <div>
                            <p className="text-xs font-bold text-slate-700">
                              Klik untuk memilih berkas atau seret berkas cadangan ke sini
                            </p>
                            <p className="text-[11px] text-slate-400 mt-0.5">
                              Mendukung berkas arsip lengkap <strong>.zip</strong> atau berkas SQL{" "}
                              <strong>.sql</strong>
                            </p>
                          </div>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-end pt-1">
                      <button
                        type="button"
                        onClick={handleRestoreBackup}
                        disabled={!selectedRestoreFile || isRestoring}
                        className="w-full sm:w-auto px-5 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shadow-xs flex items-center justify-center gap-2 transition-all cursor-pointer disabled:opacity-50"
                      >
                        <FontAwesomeIcon icon={faUpload} />
                        <span>{isRestoring ? "Memulihkan..." : "Mulai Pemulihan Data"}</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* KOLOM KANAN (1/3): LIVE PREVIEWS & PANDUAN */}
          <div className="space-y-5">
            {isSuperadmin && activeTab === "branding" ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 sticky top-20">
                <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faEye} className="text-teal-600" />
                    <span>Simulasi Pratinjau (Live Preview)</span>
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">Real-time</span>
                </div>

                {/* Preview Sidebar Header */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Tampilan Header Sidebar:
                  </span>
                  <div className="p-3 bg-[#103057] border border-[#1c467a] rounded-xl shadow-2xs flex items-center gap-2.5">
                    <div className="w-9 h-9 rounded-xl bg-white p-1 flex items-center justify-center shrink-0">
                      <img
                        src={logoPreview || "/logo.png"}
                        alt="Preview"
                        className="object-contain max-h-7 w-auto h-auto"
                      />
                    </div>
                    <div className="overflow-hidden">
                      <h4 className="text-xs font-extrabold text-white truncate">
                        {formData.app_name || "SIM Sarpras Sekolah"}
                      </h4>
                      <p className="text-[10px] text-[#66C2F0] truncate">
                        {formData.app_tagline || "Inventaris & Aset Sekolah"}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Preview Tab Browser */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Tampilan Tab Browser:
                  </span>
                  <div className="flex items-center gap-2 px-3 py-2 bg-slate-100 rounded-lg border border-slate-200">
                    <img
                      src={faviconPreview || "/logo.png"}
                      alt="Favicon"
                      className="w-4 h-4 object-contain shrink-0"
                    />
                    <span className="text-[11px] text-slate-700 font-medium truncate">
                      {formData.app_name || "SIM Sarpras Sekolah"} - Panel
                    </span>
                  </div>
                </div>
              </div>
            ) : isSuperadmin && activeTab === "operasional_server" ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 sticky top-20">
                <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faServer} className="text-teal-600" />
                    <span>Pratinjau Operasional &amp; Server</span>
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">Live Info</span>
                </div>

                <div className="p-3 bg-teal-50/50 border border-teal-200/60 rounded-xl space-y-1">
                  <div className="flex items-center justify-between text-[11px]">
                    <span className="text-teal-900 font-semibold">Zona Waktu Aktif:</span>
                    <span className="font-bold text-teal-800">
                      {formData.timezone === "Asia/Jakarta"
                        ? "WIB"
                        : formData.timezone === "Asia/Jayapura"
                        ? "WIT"
                        : "WITA"}
                    </span>
                  </div>
                  <p className="text-[10px] text-teal-700 font-mono">
                    {formData.timezone || "Asia/Makassar"} (Stempel KIR &amp; BAST)
                  </p>
                </div>

                <div
                  className={`p-3 rounded-xl border ${
                    formData.maintenance_mode
                      ? "bg-amber-50 border-amber-200 text-amber-900"
                      : "bg-teal-50 border-teal-200 text-teal-900"
                  } space-y-1`}
                >
                  <div className="flex items-center justify-between text-xs font-bold">
                    <span>
                      {formData.maintenance_mode
                        ? "Mode Perbaikan Aktif"
                        : "Sistem Beroperasi Normal"}
                    </span>
                    <span
                      className={`w-2 h-2 rounded-full ${
                        formData.maintenance_mode
                          ? "bg-amber-500 animate-ping"
                          : "bg-teal-500"
                      }`}
                    />
                  </div>
                  <p className="text-[11px] opacity-80 leading-relaxed">
                    {formData.maintenance_mode
                      ? "Sedang dalam proses stock opname / pemeliharaan."
                      : "Seluruh modul inventaris dan scan QR publik aktif."}
                  </p>
                </div>
              </div>
            ) : activeTab === "backup" ? (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 sticky top-20">
                <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faShieldHalved} className="text-teal-600" />
                    <span>Panduan &amp; Standar Cadangan</span>
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">Pedoman</span>
                </div>
                <div className="space-y-2 text-[11px] text-slate-600 leading-relaxed">
                  <p>
                    <strong>1. Frekuensi Rutin:</strong> Unduh cadangan data setiap selesai melakukan inventarisasi ruangan atau setiap akhir semester.
                  </p>
                  <p>
                    <strong>2. Isolasi Modul:</strong> Berkas ZIP cadangan Sarpras mencakup seluruh tabel <code>inventory_*</code> serta foto fisik barang tanpa mengganggu data modul lain.
                  </p>
                </div>
              </div>
            ) : (
              <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4 sticky top-20">
                <div className="border-b border-slate-100 pb-2.5 flex items-center justify-between">
                  <h3 className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                    <FontAwesomeIcon icon={faEye} className="text-teal-600" />
                    <span>Pratinjau Konfigurasi QR &amp; KIR</span>
                  </h3>
                  <span className="text-[10px] text-slate-400 font-mono">Live Preview</span>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Contoh Tautan QR Pintu Ruangan:
                  </span>
                  <div className="p-3 bg-teal-50/60 border border-teal-200 rounded-xl font-mono text-[11px] text-teal-900 break-all">
                    {resolveQrBaseUrl(formData.qr_base_url)}/scan/room/R-LAB-KOM1
                  </div>
                </div>

                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-slate-500 block">
                    Pratinjau Catatan Kaki KIR:
                  </span>
                  <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-[11px] italic text-slate-600 leading-relaxed">
                    &quot;{formData.footer_kir}&quot;
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}
