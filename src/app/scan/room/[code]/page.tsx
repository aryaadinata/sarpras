"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faDoorOpen,
  faBoxesStacked,
  faBuilding,
  faUserTie,
  faCircleCheck,
  faShieldHalved,
} from "@fortawesome/free-solid-svg-icons";

export default function ScanRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const unwrappedParams = use(params);
  const roomCode = unwrappedParams.code;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchScan = async () => {
      try {
        let res: Response;
        try {
          res = await fetch(`/api/backend/api/sarpras/scan/room/${roomCode}`);
          if (!res.ok) throw new Error();
        } catch {
          res = await fetch(`http://127.0.0.1:5000/api/sarpras/scan/room/${roomCode}`);
        }
        if (res.ok) {
          const json = await res.json();
          if (json.success) setData(json);
        }
      } catch (e) {
        console.error("Gagal mengambil data scan ruangan:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchScan();
  }, [roomCode]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-xs">
        <div className="flex items-center gap-2">
          <div className="w-4 h-4 border-2 border-teal-400 border-t-transparent rounded-full animate-spin" />
          <span>Memindai Informasi Ruangan...</span>
        </div>
      </div>
    );
  }

  if (!data || !data.room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-900 text-white p-6 text-center text-xs">
        <p className="text-rose-400 font-bold mb-2">Kode Ruangan Tidak Ditemukan</p>
        <p className="text-slate-400">QR Code mungkin sudah tidak aktif atau kode ruangan telah diubah.</p>
      </div>
    );
  }

  const { room, items, settings } = data;

  return (
    <div className="min-h-screen bg-slate-900 text-slate-100 flex flex-col justify-between p-4 sm:p-6 max-w-lg mx-auto">
      <div>
        {/* Top School Brand */}
        <div className="text-center py-4 border-b border-slate-800">
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 text-teal-400 text-[10px] font-bold border border-teal-500/30 mb-2">
            <FontAwesomeIcon icon={faShieldHalved} />
            <span>KARTU INVENTARIS RUANG RESMI</span>
          </span>
          <h1 className="text-sm font-extrabold text-white tracking-tight">
            {settings?.school_name || "SMA NEGERI CONTOH"}
          </h1>
          <p className="text-[11px] text-slate-400">Sistem Informasi Sarana & Prasarana</p>
        </div>

        {/* Card Info Ruangan */}
        <div className="my-5 p-5 bg-slate-800/80 rounded-2xl border border-slate-700/80 shadow-lg">
          <div className="flex items-start justify-between gap-2">
            <div>
              <span className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-teal-900/60 text-teal-300 border border-teal-700/50">
                {room.room_code}
              </span>
              <h2 className="text-lg font-black text-white mt-2">
                {room.room_name}
              </h2>
            </div>
            <div className="w-10 h-10 rounded-xl bg-teal-500/20 text-teal-400 flex items-center justify-center text-base">
              <FontAwesomeIcon icon={faDoorOpen} />
            </div>
          </div>

          <div className="mt-4 pt-3 border-t border-slate-700/80 space-y-2 text-xs">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1.5">
                <FontAwesomeIcon icon={faBuilding} className="text-slate-500" />
                <span>Gedung & Lantai:</span>
              </span>
              <span className="font-semibold text-slate-200">
                {room.building || "Gedung Utama"} ({room.floor || "Lantai 1"})
              </span>
            </div>

            <div className="flex items-center justify-between text-[11px]">
              <span className="text-slate-400 flex items-center gap-1.5">
                <FontAwesomeIcon icon={faUserTie} className="text-slate-500" />
                <span>Penanggung Jawab:</span>
              </span>
              <span className="font-bold text-teal-300">
                {room.pic_name || "Belum Ditentukan"}
              </span>
            </div>
          </div>
        </div>

        {/* Daftar Barang di Ruangan */}
        <div className="space-y-2.5">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-bold text-slate-300 uppercase tracking-wider flex items-center gap-1.5">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-400" />
              <span>Daftar Aset Resmi di Ruangan ({items.length})</span>
            </h3>
          </div>

          {items.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500 bg-slate-800/40 rounded-2xl border border-slate-800">
              Belum ada aset terdaftar di ruangan ini.
            </div>
          ) : (
            items.map((it: any) => (
              <div
                key={it.id}
                className="p-3.5 bg-slate-800/90 rounded-xl border border-slate-700/70 flex items-center justify-between gap-3 text-xs"
              >
                <div>
                  <p className="font-bold text-white">{it.name}</p>
                  <p className="font-mono text-[10px] text-teal-400 mt-0.5">{it.item_code}</p>
                  {it.brand_type && (
                    <p className="text-[10px] text-slate-400 mt-0.5">{it.brand_type}</p>
                  )}
                </div>

                <div className="text-right">
                  <span className="font-bold text-slate-200 block text-xs">
                    {it.quantity} {it.unit || "Unit"}
                  </span>
                  <span
                    className={`inline-block px-2 py-0.2 rounded-full text-[9px] font-bold mt-1 ${
                      it.condition === "Baik"
                        ? "bg-emerald-950/80 text-emerald-400 border border-emerald-800"
                        : "bg-amber-950/80 text-amber-400 border border-amber-800"
                    }`}
                  >
                    {it.condition}
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      <div className="text-center pt-6 text-[10px] text-slate-500">
        Terverifikasi oleh Sistem Sarpras Terpadu Sekolah &bull; {new Date().getFullYear()}
      </div>
    </div>
  );
}

