"use client";

import React, { useState, useEffect, useMemo, useRef } from "react";
import { createPortal } from "react-dom";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPrint,
  faXmark,
  faCalendarDays,
  faSpinner,
} from "@fortawesome/free-solid-svg-icons";

export function formatIndonesianDate(dateStr: string): string {
  if (!dateStr) return "";
  const parts = dateStr.split("-");
  if (parts.length === 3) {
    const year = parseInt(parts[0], 10);
    const month = parseInt(parts[1], 10) - 1;
    const day = parseInt(parts[2], 10);
    const dateObj = new Date(year, month, day);
    if (!isNaN(dateObj.getTime())) {
      return dateObj.toLocaleDateString("id-ID", {
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }
  }
  return dateStr;
}

export function getTodayIso(): string {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

interface KirPrintModalProps {
  isOpen: boolean;
  onClose: () => void;
  roomId: number | string | null;
}

export default function KirPrintModal({ isOpen, onClose, roomId }: KirPrintModalProps) {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(false);
  const [date, setDate] = useState(getTodayIso());
  const [includeSignature, setIncludeSignature] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  // Fetch data KIR setiap modal dibuka dengan roomId valid
  useEffect(() => {
    if (!isOpen || !roomId) {
      setData(null);
      return;
    }

    const fetchKir = async () => {
      setLoading(true);
      try {
        let res: Response;
        try {
          res = await fetch(`/api/backend/api/sarpras/rooms/${roomId}/kir`);
          if (!res.ok) throw new Error();
        } catch {
          res = await fetch(`http://127.0.0.1:5000/api/sarpras/rooms/${roomId}/kir`);
        }
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            setData(json);
          }
        }
      } catch (e) {
        console.error("Gagal memuat data KIR:", e);
      } finally {
        setLoading(false);
      }
    };

    fetchKir();
    setDate(getTodayIso());
    setIncludeSignature(true);
  }, [isOpen, roomId]);

  // Handle tombol ESC untuk menutup modal
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape" && isOpen) {
        onClose();
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  const formattedDate = useMemo(() => formatIndonesianDate(date), [date]);

  if (!isOpen || !mounted) return null;

  const room = data?.room;
  const items = data?.items || [];
  const settings = data?.settings || {};
  const summary = data?.summary || {
    total_items: items.length,
    total_units: items.reduce((acc: number, it: any) => acc + (it.quantity || 1), 0),
    total_good: 0,
    total_rr: 0,
    total_rb: 0,
  };

  const letterheadUrl =
    settings.letterhead_image ||
    settings.letterhead ||
    "/static/uploads/school_letterhead_1791255670_0bd00d.png";
  const headmasterSigUrl =
    settings.headmaster_signature ||
    "/static/uploads/headmaster_sig_1791257072_4fd983.png";

  const handlePrint = () => {
    const printArea = document.getElementById("kir-printable-document");
    if (!printArea) {
      window.print();
      return;
    }

    try {
      let iframe = document.getElementById("print-preview-hidden-iframe") as HTMLIFrameElement;
      if (!iframe) {
        iframe = document.createElement("iframe");
        iframe.id = "print-preview-hidden-iframe";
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
  <title>KIR - ${room?.room_name || "Ruangan"}</title>
  ${headNodes}
  <style>
    @page {
      size: landscape;
      margin: 8mm 10mm 8mm 10mm;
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
      font-family: Arial, Helvetica, sans-serif !important;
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

  const modalContent = (
    <div
      className="fixed inset-0 z-[9999] flex items-center justify-center p-2 sm:p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-slate-100 rounded-2xl sm:rounded-3xl w-full max-w-6xl h-[95vh] flex flex-col shadow-2xl overflow-hidden border border-slate-300 animate-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        {/* TOPBAR KONTROL WYSIWYG DENGAN TOMBOL CLOSE KONSISTEN DI POJOK KANAN ATAS */}
        <div className="px-4 sm:px-6 py-3 bg-white border-b border-slate-200 flex items-start sm:items-center justify-between gap-3 shrink-0">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 flex-1 min-w-0">
            {/* Sisi Kiri: Judul Modal */}
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center text-sm shadow-2xs border border-teal-100 shrink-0">
                <FontAwesomeIcon icon={faPrint} />
              </div>
              <div className="min-w-0">
                <h3 className="text-xs sm:text-sm font-bold text-slate-800 leading-tight truncate">
                  Pratinjau Cetak Kartu Inventaris Ruang (KIR)
                </h3>
                <p className="text-[10px] sm:text-[11px] text-slate-500 truncate">
                  {room ? `${room.room_name} (${room.room_code})` : "Memuat data ruangan..."} • Format Landscape
                </p>
              </div>
            </div>

            {/* Sisi Kanan: Kontrol Tanggal, TTD & Tombol Cetak */}
            <div className="flex items-center gap-2 flex-wrap">
              {/* Form Tanggal Pengesahan */}
              <div
                className="flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 text-slate-700 text-[11px] transition shadow-2xs"
                title="Pilih Tanggal Pengesahan Dokumen KIR"
              >
                <FontAwesomeIcon icon={faCalendarDays} className="text-slate-400 text-xs" />
                <span className="text-slate-500 font-semibold">Tgl:</span>
                <input
                  type="date"
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="bg-transparent text-slate-800 text-[11px] font-semibold focus:outline-none cursor-pointer"
                />
              </div>

              {/* Checkbox Sertakan Scan TTD */}
              <label
                className="inline-flex items-center gap-1.5 h-8 px-2.5 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 text-slate-700 text-[11px] font-semibold cursor-pointer select-none transition shadow-2xs"
                title="Centang untuk mencantumkan scan tanda tangan dan stempel Kepala Sekolah"
              >
                <input
                  type="checkbox"
                  checked={includeSignature}
                  onChange={(e) => setIncludeSignature(e.target.checked)}
                  className="w-3.5 h-3.5 text-teal-600 rounded border-slate-300 focus:ring-teal-500 cursor-pointer"
                />
                <span>Sertakan TTD</span>
              </label>

              {/* Tombol Cetak Dokumen */}
              <button
                type="button"
                onClick={handlePrint}
                disabled={loading || !room}
                className="h-8 px-3.5 rounded-xl bg-teal-600 hover:bg-teal-700 disabled:opacity-50 text-white font-bold text-[11px] flex items-center gap-1.5 shadow-2xs transition active:scale-95 cursor-pointer"
                title="Cetak Dokumen Sekarang atau Simpan sebagai PDF"
              >
                <FontAwesomeIcon icon={faPrint} className="text-xs" />
                <span>Cetak KIR</span>
              </button>
            </div>
          </div>

          {/* Tombol Close Selalu di Pojok Kanan Atas */}
          <button
            type="button"
            onClick={onClose}
            className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer shrink-0"
            title="Tutup Pratinjau (ESC)"
          >
            <FontAwesomeIcon icon={faXmark} />
          </button>
        </div>

        {/* AREA PREVIEW DOKUMEN (SCROLLABLE DENGAN LATAR ABU-ABU) */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-slate-200/70 flex justify-center">
          {loading ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-500 gap-3">
              <FontAwesomeIcon icon={faSpinner} className="text-2xl animate-spin text-teal-600" />
              <p className="text-xs font-semibold">Memuat dokumen Kartu Inventaris Ruang (KIR)...</p>
            </div>
          ) : !room ? (
            <div className="flex flex-col items-center justify-center p-12 text-slate-500 gap-2">
              <p className="text-xs font-semibold text-rose-600">Data ruangan tidak ditemukan.</p>
              <p className="text-[11px] text-slate-400">Pastikan ID ruangan valid.</p>
            </div>
          ) : (
            /* LEMBAR KERTAS A4 LANDSCAPE (MIN-WIDTH AGAR TIDAK MENCILIK) */
            <div className="w-full max-w-5xl min-w-[780px] bg-white rounded-xl shadow-md border border-slate-300 p-8 sm:p-10 text-slate-900 my-auto">
              <div id="kir-printable-document" className="w-full">
                {/* 1. KOP SURAT RESMI */}
                {letterheadUrl ? (
                  <div className="w-full mb-3 flex justify-center">
                    <img
                      src={letterheadUrl}
                      alt="Kop Surat Resmi"
                      className="w-full h-auto max-h-36 object-contain"
                    />
                  </div>
                ) : (
                  <div className="text-center pb-3 border-b-4 border-double border-slate-900 mb-4">
                    <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700">
                      PEMERINTAH PROVINSI BALI
                    </p>
                    <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700">
                      DINAS PENDIDIKAN KEPEMUDAAN DAN OLAHRAGA
                    </p>
                    <h1 className="text-base sm:text-lg font-black uppercase tracking-tight text-slate-950 mt-0.5">
                      {settings.school_name || "SMA NEGERI 4 SINGARAJA"}
                    </h1>
                    <p className="text-[10px] text-slate-600 mt-0.5">
                      {settings.school_address || "Jalan Melati, Kelurahan Banjar Jawa, Singaraja"}
                    </p>
                  </div>
                )}

                {/* 2. JUDUL DOKUMEN */}
                <div className="text-center my-3">
                  <h2 className="text-sm sm:text-base font-black tracking-wider uppercase underline underline-offset-4">
                    KARTU INVENTARIS RUANG (KIR)
                  </h2>
                  <p className="text-xs font-mono font-bold text-slate-700 mt-1">
                    NOMOR KODE RUANGAN: {room.room_code}
                  </p>
                </div>

                {/* 3. INFO IDENTITAS RUANGAN */}
                <div className="grid grid-cols-2 gap-4 text-xs mb-3.5 p-2.5 bg-slate-50 rounded-lg border border-slate-200">
                  <div className="space-y-1">
                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Nama Ruangan</span>
                      <span className="font-bold text-slate-900">: {room.room_name}</span>
                    </div>
                    <div className="flex">
                      <span className="w-36 font-semibold text-slate-600">Gedung / Lantai</span>
                      <span className="text-slate-800">
                        : {room.building || "Gedung Utama"} ({room.floor || "Lantai 1"})
                      </span>
                    </div>
                  </div>

                  <div className="space-y-1">
                    <div className="flex">
                      <span className="w-40 font-semibold text-slate-600">Penanggung Jawab (PIC)</span>
                      <span className="font-bold text-slate-900">: {room.pic_name || "Belum Ditentukan"}</span>
                    </div>
                    <div className="flex">
                      <span className="w-40 font-semibold text-slate-600">NIP Penanggung Jawab</span>
                      <span className="text-slate-800">: {room.pic_nip || "-"}</span>
                    </div>
                  </div>
                </div>

                {/* 4. TABEL INVENTARIS BARANG RUANGAN */}
                <div className="overflow-x-auto mb-4">
                  <table className="w-full text-left border-collapse border border-slate-900 text-xs">
                    <thead>
                      <tr className="bg-slate-100 text-slate-900 text-center font-bold">
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-2 w-10">No</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-3 w-32">Kode Barang</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-3">Nama Barang / Jenis Aset</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-3">Merk / Tipe / No. Seri</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-2 w-16">Tahun</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-2 w-16">Jumlah</th>
                        <th colSpan={3} className="border border-slate-900 py-1 px-2">Keadaan Barang</th>
                        <th rowSpan={2} className="border border-slate-900 py-1.5 px-3">Keterangan</th>
                      </tr>
                      <tr className="bg-slate-100 text-slate-900 text-center font-bold text-[10px]">
                        <th className="border border-slate-900 py-1 px-1.5 w-12">Baik (B)</th>
                        <th className="border border-slate-900 py-1 px-1.5 w-12">RR</th>
                        <th className="border border-slate-900 py-1 px-1.5 w-12">RB</th>
                      </tr>
                    </thead>
                    <tbody>
                      {items.length === 0 ? (
                        <tr>
                          <td colSpan={10} className="border border-slate-900 py-8 text-center text-slate-400 italic">
                            Belum ada barang inventaris yang terdaftar di ruangan ini.
                          </td>
                        </tr>
                      ) : (
                        items.map((it: any, index: number) => {
                          const cond = (it.condition || "Baik").toLowerCase();
                          const isGood = !cond.includes("ringan") && !cond.includes("berat");
                          const isRR = cond.includes("ringan");
                          const isRB = cond.includes("berat");
                          const q = it.quantity || 1;

                          return (
                            <tr key={it.id} className="hover:bg-slate-50">
                              <td className="border border-slate-900 py-1 px-2 text-center">{index + 1}</td>
                              <td className="border border-slate-900 py-1 px-2 font-mono text-[11px] font-semibold">{it.item_code}</td>
                              <td className="border border-slate-900 py-1 px-2 font-semibold text-slate-900">{it.name}</td>
                              <td className="border border-slate-900 py-1 px-2 text-slate-700">
                                {it.brand_type || "-"} {it.serial_number ? `(${it.serial_number})` : ""}
                              </td>
                              <td className="border border-slate-900 py-1 px-2 text-center">{it.acquisition_year || "-"}</td>
                              <td className="border border-slate-900 py-1 px-2 text-center font-bold">
                                {q} {it.unit || "Unit"}
                              </td>
                              <td className="border border-slate-900 py-1 px-1 text-center font-bold">
                                {isGood ? q : "-"}
                              </td>
                              <td className="border border-slate-900 py-1 px-1 text-center font-bold text-amber-700">
                                {isRR ? q : "-"}
                              </td>
                              <td className="border border-slate-900 py-1 px-1 text-center font-bold text-rose-700">
                                {isRB ? q : "-"}
                              </td>
                              <td className="border border-slate-900 py-1 px-2 text-[11px] text-slate-600">
                                {it.notes || it.source_fund || "-"}
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                    {/* BARIS TOTAL REKAPITULASI */}
                    <tfoot>
                      <tr className="bg-slate-50 font-bold text-slate-900">
                        <td colSpan={5} className="border border-slate-900 py-1.5 px-3 text-right">
                          JUMLAH TOTAL :
                        </td>
                        <td className="border border-slate-900 py-1.5 px-2 text-center">
                          {summary.total_units}
                        </td>
                        <td className="border border-slate-900 py-1.5 px-1 text-center">
                          {summary.total_good}
                        </td>
                        <td className="border border-slate-900 py-1.5 px-1 text-center text-amber-700">
                          {summary.total_rr}
                        </td>
                        <td className="border border-slate-900 py-1.5 px-1 text-center text-rose-700">
                          {summary.total_rb}
                        </td>
                        <td className="border border-slate-900 py-1.5 px-2 text-[10px] text-slate-500 text-center">
                          {summary.total_items} Jenis Barang
                        </td>
                      </tr>
                    </tfoot>
                  </table>
                </div>

                {/* 5. KETERANGAN KONDISI */}
                <div className="text-[10px] text-slate-500 mb-6 italic">
                  {settings.footer_kir ||
                    "Keterangan: (B) = Baik; (RR) = Rusak Ringan; (RB) = Rusak Berat. Dokumen ini wajib diperbarui setiap semester atau saat terjadi mutasi barang."}
                </div>

                {/* 6. BLOK TANDA TANGAN (KIRI: PIC RUANGAN, KANAN: KEPSEK) */}
                <div className="grid grid-cols-2 gap-8 text-xs pt-2 font-serif">
                  {/* SISI KIRI: PENANGGUNG JAWAB RUANGAN */}
                  <div className="relative flex flex-col items-center justify-between min-h-[140px] text-center">
                    <div className="z-10 relative">
                      <p className="text-slate-700 leading-tight">Mengetahui,</p>
                      <p className="font-bold text-slate-900 leading-tight mt-0.5">
                        Penanggung Jawab {room.room_name}
                      </p>
                    </div>

                    <div className="h-[2cm] w-full" />

                    <div className="z-10 relative">
                      <p className="font-bold underline text-slate-950 text-xs sm:text-[13px] whitespace-nowrap">
                        {room.pic_name || "( ..................................................... )"}
                      </p>
                      <p className="text-[11px] text-slate-700 font-mono mt-0.5">
                        NIP. {room.pic_nip || "...................................................."}
                      </p>
                    </div>
                  </div>

                  {/* SISI KANAN: KEPALA SEKOLAH */}
                  <div className="relative flex flex-col items-center justify-between min-h-[140px] text-center">
                    <div className="z-10 relative">
                      <p className="text-slate-700 leading-tight">
                        {settings.city || "Singaraja"}, {formattedDate}
                      </p>
                      <p className="font-bold text-slate-900 leading-tight mt-0.5">
                        Kepala {settings.school_name || "SMA Negeri 4 Singaraja"}
                      </p>
                    </div>

                    <div className="h-[2cm] w-full" />

                    <div className="z-10 relative">
                      <p className="font-bold underline text-slate-950 text-xs sm:text-[13px] whitespace-nowrap">
                        {settings.headmaster_name || "Putu Gede Wartawan, S.Pd., M.Pd."}
                      </p>
                      <p className="text-[11px] text-slate-700 font-mono mt-0.5">
                        NIP. {settings.headmaster_nip || "197002241995031003"}
                      </p>
                    </div>

                    {/* SCAN CAP & TTD KEPSEK (TINGGI PERSIS 4 CM, MENIMPA JABATAN & NAMA SECARA NATURAL) */}
                    {includeSignature && headmasterSigUrl && (
                      <img
                        src={headmasterSigUrl}
                        alt="TTD & Cap Kepala Sekolah"
                        style={{
                          height: "4cm",
                          width: "auto",
                          top: "-4px",
                          left: "50%",
                          transform: "translateX(-65%)",
                          mixBlendMode: "multiply",
                        }}
                        className="absolute max-w-none object-contain pointer-events-none z-20 select-none"
                      />
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  return createPortal(modalContent, document.body);
}

