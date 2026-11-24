"use client";

import React, { useState, useEffect, use } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faCircleXmark,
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

  const resolvePhotoUrl = (photoPath?: string) => {
    if (!photoPath) return "";
    if (photoPath.startsWith("http") || photoPath.startsWith("data:")) return photoPath;
    return `/api/backend${photoPath.startsWith("/") ? "" : "/"}${photoPath}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-[#eaeaea] text-slate-700 text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 border-2 border-teal-600 border-t-transparent rounded-full animate-spin" />
          <span className="font-bold">Memindai Informasi Aset Fisik...</span>
        </div>
      </div>
    );
  }

  if (!data || !data.item) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#eaeaea] text-slate-800 p-6 text-center text-xs">
        <div className="w-12 h-12 rounded-2xl bg-rose-50 text-rose-600 border border-rose-200 flex items-center justify-center text-xl mb-3">
          <FontAwesomeIcon icon={faCircleXmark} />
        </div>
        <p className="text-rose-600 font-extrabold text-sm mb-1">Aset Tidak Ditemukan</p>
        <p className="text-slate-500 max-w-xs">
          QR Code barang mungkin tidak valid atau belum terdaftar dalam inventaris sekolah.
        </p>
      </div>
    );
  }

  const { item, active_loan, settings } = data;
  const photoUrl = resolvePhotoUrl(item.photo);

  return (
    <div className="min-h-screen bg-[#eaeaea] text-slate-800 flex flex-col justify-between p-4 sm:p-6 max-w-lg mx-auto">
      <div>
        {/* Top School Brand */}
        <div className="text-center py-4 border-b border-slate-200">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold border border-teal-200 mb-2">
            <FontAwesomeIcon icon={faShieldHalved} className="text-teal-600" />
            <span>IDENTITAS ASET RESMI SEKOLAH</span>
          </span>
          <h1 className="text-sm font-extrabold text-slate-900 tracking-tight uppercase">
            {settings?.school_name || "SMA NEGERI 4 SINGARAJA"}
          </h1>
          <p className="text-[11px] text-slate-500">
            {settings?.app_name || "Inventarisasi Sarana & Prasarana"}
          </p>
        </div>

        {/* Card Barang Utama */}
        <div className="my-5 p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs">
          <span className="font-mono text-xs font-bold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
            {item.item_code}
          </span>
          <h2 className="text-xl font-black text-slate-900 mt-2">
            {item.name}
          </h2>
          <p className="text-xs text-slate-500 mt-1">
            {item.brand_type || "Spesifikasi Standar"} {item.serial_number ? `• S/N: ${item.serial_number}` : ""}
          </p>

          {photoUrl && (
            <div className="mt-3.5 rounded-xl overflow-hidden border border-slate-200 bg-slate-50 max-h-56 flex items-center justify-center">
              <img
                src={photoUrl}
                alt={item.name}
                className="w-full max-h-56 object-cover"
              />
            </div>
          )}

          {/* Kondisi Fisik & Jumlah Unit Terdata */}
          {(() => {
            const cond = (item.condition || "Baik").toLowerCase();
            const isHeavy = cond.includes("berat");
            const isLight = cond.includes("ringan") || cond.includes("sedang");
            const condBg = isHeavy
              ? "bg-rose-50 border-rose-200 text-rose-800"
              : isLight
              ? "bg-amber-50 border-amber-200 text-amber-800"
              : "bg-emerald-50 border-emerald-200 text-emerald-800";
            const condBadge = isHeavy ? "🔴 Rusak Berat" : isLight ? "🟡 Rusak Ringan" : "🟢 Kondisi Baik";

            return (
              <div className="grid grid-cols-2 gap-3 mt-4 pt-3 border-t border-slate-100 text-xs">
                <div className={`p-2.5 rounded-xl border ${condBg}`}>
                  <span className="text-[10px] font-semibold block opacity-80">Kondisi Fisik:</span>
                  <span className="font-extrabold text-sm mt-0.5 block">{condBadge}</span>
                </div>

                <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-200">
                  <span className="text-[10px] text-slate-500 font-semibold block">Jumlah Terdata:</span>
                  <span className="font-bold text-slate-900 text-sm mt-0.5 block">{item.quantity} {item.unit || "Unit"}</span>
                </div>
              </div>
            );
          })()}

          {/* Lokasi Penempatan */}
          <div className="mt-3 p-3.5 bg-slate-50 rounded-xl border border-slate-200/80 text-xs space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Penempatan:</span>
              <span className="font-bold text-teal-700">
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
              <span className="text-slate-500">Kategori:</span>
              <span className="font-semibold text-slate-800">{item.category_name || "-"}</span>
            </div>

            <div className="flex items-center justify-between">
              <span className="text-slate-500">Tahun Perolehan:</span>
              <span className="font-semibold text-slate-800">{item.acquisition_year || "-"} ({item.source_fund || "BOS"})</span>
            </div>
          </div>

          {/* Status Peminjaman (Jika sedang dipinjam) */}
          {active_loan && (
            <div className="mt-3 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
              <p className="font-bold">Saat Ini Sedang Dipinjam:</p>
              <p className="text-[11px] mt-0.5">
                Peminjam: <strong>{active_loan.borrower_name}</strong> ({active_loan.borrower_type})
              </p>
              <p className="text-[10px] text-amber-700 mt-0.5">Tgl Pinjam: {active_loan.loan_date}</p>
            </div>
          )}
        </div>
      </div>

      <div className="text-center pt-6 text-[10px] text-slate-400">
        Terverifikasi oleh {settings?.app_name || "Sistem Sarpras Terpadu Sekolah"} &bull; {new Date().getFullYear()}
      </div>
    </div>
  );
}
