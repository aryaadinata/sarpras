"use client";

import React, { useState, useEffect, use } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBoxesStacked,
  faDoorOpen,
  faCircleCheck,
  faCalendarDays,
  faCoins,
  faUser,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";

export default function ScanItemPage({ params }: { params: Promise<{ code: string }> }) {
  const unwrappedParams = use(params);
  const itemCodeOrHash = unwrappedParams.code;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScan = async () => {
      try {
        let res: Response;
        try {
          res = await fetch(`/api/backend/api/sarpras/scan/item/${itemCodeOrHash}`);
          if (!res.ok) throw new Error();
        } catch {
          res = await fetch(`http://127.0.0.1:5000/api/sarpras/scan/item/${itemCodeOrHash}`);
        }
        if (res.ok) {
          const json = await res.json();
          if (json.success) setData(json);
        }
      } catch (e) {
        console.error("Gagal mengambil data scan barang:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchScan();
  }, [itemCodeOrHash]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <span>Memindai Informasi Aset Fisik...</span>
        </div>
      </div>
    );
  }

  if (!data || !data.item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center text-xs">
        <p className="text-rose-400 font-bold mb-2">Aset Tidak Ditemukan</p>
        <p className="text-slate-400">QR Code barang mungkin tidak valid atau belum terdaftar dalam inventaris sekolah.</p>
      </div>
    );
  }

  const { item, active_loan, settings } = data;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-6 max-w-lg mx-auto">
      <div>
        {/* Top School Brand */}
        <div className="text-center py-4 border-b border-slate-800">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-400 text-[10px] font-bold border border-teal-500/30 mb-2">
            <FontAwesomeIcon icon={faShieldHalved} />
            <span>IDENTITAS ASET RESMI SEKOLAH</span>
          </span>
          <h1 className="text-sm font-extrabold text-white tracking-tight">
            {settings?.school_name || "SMA NEGERI CONTOH"}
          </h1>
          <p className="text-[11px] text-slate-400">Inventarisasi Sarana & Prasarana</p>
        </div>

        {/* Card Barang Utama */}
        <div className="my-5 p-5 bg-slate-800/80 rounded-2xl border border-slate-700/80 shadow-lg">
          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-900/60 text-teal-300 border border-teal-700/50">
            {item.item_code}
          </span>
          <h2 className="text-xl font-black text-white mt-2">
            {item.name}
          </h2>
          <p className="text-xs text-slate-400 mt-1">
            {item.brand_type || "Spesifikasi Standar"} {item.serial_number ? `&bull; S/N: ${item.serial_number}` : ""}
          </p>

          {item.photo && (
            <div className="mt-3.5 rounded-xl overflow-hidden border border-slate-700/80 bg-slate-900/60 max-h-56 flex items-center justify-center">
              <img
                src={item.photo}
                alt={item.name}
                className="w-full max-h-56 object-cover"
              />
            </div>
          )}

          <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-700/80 text-xs">
            <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/50">
              <span className="text-[10px] text-slate-400 block">Kondisi Fisik:</span>
              <span className="font-bold text-emerald-400 text-sm mt-0.5 block">{item.condition}</span>
            </div>

            <div className="p-2.5 rounded-xl bg-slate-900/60 border border-slate-700/50">
              <span className="text-[10px] text-slate-400 block">Jumlah Unit:</span>
              <span className="font-bold text-white text-sm mt-0.5 block">{item.quantity} {item.unit || "Unit"}</span>
            </div>
          </div>

          {/* Lokasi Penempatan */}
          <div className="mt-3 p-3 bg-slate-900/80 rounded-xl border border-slate-700/70 text-xs space-y-1.5">
            <div className="flex items-center justify-between">
              <span className="text-slate-400">Penempatan:</span>
              <span className="font-bold text-teal-300">
                {item.placement_type === "room"
                  ? `${item.room_name} (${item.room_code})`
                  : item.placement_type === "mobile"
                  ? `Aset Bergerak (${item.holder_name || "Petugas"})`
                  : item.placement_type === "outdoor"
                  ? item.outdoor_location
                  : "Gudang Penyimpanan"}
              </span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Kategori:</span>
              <span className="text-slate-200">{item.category_name || "-"}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-400">Tahun Perolehan:</span>
              <span className="text-slate-200">{item.acquisition_year || "-"} ({item.source_fund || "BOS"})</span>
            </div>
          </div>

          {/* Status Peminjaman (Jika sedang dipinjam) */}
          {active_loan && (
            <div className="mt-3 p-3 rounded-xl bg-amber-950/40 border border-amber-800/80 text-amber-300 text-xs">
              <p className="font-bold">Saat Ini Sedang Dipinjam:</p>
              <p className="text-[11px] mt-0.5">Peminjam: <strong>{active_loan.borrower_name}</strong> ({active_loan.borrower_type})</p>
              <p className="text-[10px] text-amber-400/80">Tgl Pinjam: {active_loan.loan_date}</p>
            </div>
          )}
        </div>
      </div>

      <div className="text-center pt-6 text-[10px] text-slate-500">
        Terverifikasi oleh Sistem Sarpras Terpadu Sekolah &bull; {new Date().getFullYear()}
      </div>
    </div>
  );
}

