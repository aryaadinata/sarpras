"use client";

import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faGear,
  faFloppyDisk,
  faUpload,
  faSignature,
  faStamp,
  faBuilding,
  faSchool,
  faLink,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

export default function PengaturanSarprasPage() {
  const { settings, refreshSettings } = useSarpras();

  const [formData, setFormData] = useState({
    app_name: "Sistem Informasi Sarana & Prasarana",
    app_tagline: "Inventarisasi Aset & Kartu Inventaris Ruang Digital",
    school_name: "",
    school_address: "",
    sarpras_coordinator_name: "",
    sarpras_coordinator_nip: "",
    sarpras_coordinator_signature: "",
    headmaster_name: "",
    headmaster_nip: "",
    headmaster_signature: "",
    school_stamp: "",
    letterhead_image: "",
    qr_base_url: "http://localhost:3003",
  });

  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (settings) {
      setFormData({
        app_name: settings.app_name || "Sistem Informasi Sarana & Prasarana",
        app_tagline: settings.app_tagline || "Inventarisasi Aset & Kartu Inventaris Ruang Digital",
        school_name: settings.school_name || "",
        school_address: settings.school_address || "",
        sarpras_coordinator_name: settings.sarpras_coordinator_name || "",
        sarpras_coordinator_nip: settings.sarpras_coordinator_nip || "",
        sarpras_coordinator_signature: settings.sarpras_coordinator_signature || "",
        headmaster_name: settings.headmaster_name || "",
        headmaster_nip: settings.headmaster_nip || "",
        headmaster_signature: settings.headmaster_signature || "",
        school_stamp: settings.school_stamp || "",
        letterhead_image: settings.letterhead_image || "",
        qr_base_url: settings.qr_base_url || "http://localhost:3003",
      });
    }
  }, [settings]);

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>, type: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const data = new FormData();
    data.append("file", file);
    data.append("type", type);

    try {
      const res = await fetch("/api/backend/api/sarpras/settings/upload", {
        method: "POST",
        body: data,
      });
      const json = await res.json();
      if (json.success && json.url) {
        setFormData((prev) => ({ ...prev, [type]: json.url }));
        Swal.fire({ icon: "success", title: "Terupload", text: "Gambar berhasil diunggah", timer: 1200, showConfirmButton: false });
      } else {
        Swal.fire({ icon: "error", title: "Gagal Upload", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Gagal mengunggah gambar ke server" });
    }
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/backend/api/sarpras/settings", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });
      const json = await res.json();
      if (json.success) {
        Swal.fire({ icon: "success", title: "Berhasil!", text: json.message, timer: 1500, showConfirmButton: false });
        refreshSettings();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
    } finally {
      setSaving(false);
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6 max-w-4xl">
        <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
            <FontAwesomeIcon icon={faGear} className="text-teal-600" />
            <span>Pengaturan Sistem Sarpras & Tanda Tangan KIR</span>
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Konfigurasi identitas sekolah, penanggung jawab sarpras, scan tanda tangan & stempel cetak KIR
          </p>
        </div>

        <form onSubmit={handleSave} className="space-y-6">
          {/* IDENTITAS APLIKASI & SEKOLAH */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-4">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-2">
              <FontAwesomeIcon icon={faSchool} />
              <span>Identitas Aplikasi & Profil Lembaga</span>
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Aplikasi</label>
                <input
                  type="text"
                  value={formData.app_name}
                  onChange={(e) => setFormData({ ...formData, app_name: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Tagline / Slogan</label>
                <input
                  type="text"
                  value={formData.app_tagline}
                  onChange={(e) => setFormData({ ...formData, app_tagline: e.target.value })}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div>
                <label className="block font-bold text-slate-700 mb-1">Nama Sekolah</label>
                <input
                  type="text"
                  value={formData.school_name}
                  onChange={(e) => setFormData({ ...formData, school_name: e.target.value })}
                  placeholder="SMA Negeri Contoh"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </div>
              <div>
                <label className="block font-bold text-slate-700 mb-1">Alamat Sekolah</label>
                <input
                  type="text"
                  value={formData.school_address}
                  onChange={(e) => setFormData({ ...formData, school_address: e.target.value })}
                  placeholder="Jl. Pendidikan No. 1"
                  className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 text-xs outline-none"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-bold text-slate-700 mb-1 flex items-center gap-1.5">
                <FontAwesomeIcon icon={faLink} className="text-teal-600" />
                <span>Base URL untuk QR Code Scan</span>
              </label>
              <input
                type="text"
                value={formData.qr_base_url}
                onChange={(e) => setFormData({ ...formData, qr_base_url: e.target.value })}
                placeholder="http://localhost:3003 atau https://sarpras.sekolah.sch.id"
                className="w-full px-3.5 py-2.5 rounded-xl border border-slate-200 font-mono text-xs outline-none"
              />
              <p className="text-[11px] text-slate-500 mt-1">
                Alamat domain ini yang akan tertanam di dalam QR code pintu ruangan dan barang.
              </p>
            </div>
          </div>

          {/* PEJABAT PENGESAH DOKUMEN KIR */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200 shadow-2xs space-y-5">
            <h3 className="text-xs font-bold uppercase tracking-wider text-teal-800 flex items-center gap-2">
              <FontAwesomeIcon icon={faSignature} />
              <span>Pejabat Penandatangan Dokumen KIR</span>
            </h3>

            {/* KOORDINATOR SARPRAS */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
              <p className="font-bold text-slate-900">1. Koordinator / Pengelola Sarana Prasarana</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Nama Koordinator Sarpras</label>
                  <input
                    type="text"
                    value={formData.sarpras_coordinator_name}
                    onChange={(e) => setFormData({ ...formData, sarpras_coordinator_name: e.target.value })}
                    placeholder="Nama lengkap beserta gelar"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">NIP Koordinator</label>
                  <input
                    type="text"
                    value={formData.sarpras_coordinator_nip}
                    onChange={(e) => setFormData({ ...formData, sarpras_coordinator_nip: e.target.value })}
                    placeholder="NIP / NUPTK"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                  />
                </div>
              </div>
            </div>

            {/* KEPALA SEKOLAH */}
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 space-y-3 text-xs">
              <p className="font-bold text-slate-900">2. Kepala Sekolah (Mengetahui)</p>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Nama Kepala Sekolah</label>
                  <input
                    type="text"
                    value={formData.headmaster_name}
                    onChange={(e) => setFormData({ ...formData, headmaster_name: e.target.value })}
                    placeholder="Nama Kepala Sekolah beserta gelar"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                  />
                </div>
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">NIP Kepala Sekolah</label>
                  <input
                    type="text"
                    value={formData.headmaster_nip}
                    onChange={(e) => setFormData({ ...formData, headmaster_nip: e.target.value })}
                    placeholder="19700101 xxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                  />
                </div>
              </div>

              {/* Upload TTD & Stempel */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Scan Tanda Tangan Kepsek (PNG Transparan)</label>
                  {formData.headmaster_signature && (
                    <div className="mb-2 p-2 bg-white rounded-lg border border-slate-200 w-36 h-20 flex items-center justify-center">
                      <img src={formData.headmaster_signature} alt="TTD Kepsek" className="max-h-full max-w-full object-contain" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, "headmaster_signature")}
                    className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                  />
                </div>

                <div>
                  <label className="block text-slate-600 mb-1 font-semibold">Scan Stempel / Cap Sekolah (PNG Transparan)</label>
                  {formData.school_stamp && (
                    <div className="mb-2 p-2 bg-white rounded-lg border border-slate-200 w-24 h-20 flex items-center justify-center">
                      <img src={formData.school_stamp} alt="Cap Stempel" className="max-h-full max-w-full object-contain" />
                    </div>
                  )}
                  <input
                    type="file"
                    accept="image/*"
                    onChange={(e) => handleFileUpload(e, "school_stamp")}
                    className="text-xs file:mr-3 file:py-1.5 file:px-3 file:rounded-lg file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* TOMBOL SIMPAN */}
          <div className="flex justify-end">
            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 px-6 py-3 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-sm transition cursor-pointer"
            >
              <FontAwesomeIcon icon={faFloppyDisk} />
              <span>{saving ? "Menyimpan..." : "Simpan Semua Pengaturan"}</span>
            </button>
          </div>
        </form>
      </div>
    </DashboardShell>
  );
}

