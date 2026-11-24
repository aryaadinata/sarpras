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
  faMagnifyingGlass,
  faUsers,
  faPhone,
  faIdCard,
  faTag,
  faTriangleExclamation,
  faCircleXmark,
  faEye,
  faXmark,
  faImage,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";

export default function ScanRoomPage({ params }: { params: Promise<{ code: string }> }) {
  const unwrappedParams = use(params);
  const roomCode = decodeURIComponent(unwrappedParams.code || "");

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [search, setSearch] = useState("");
  const [conditionFilter, setConditionFilter] = useState<string>("all");
  const [previewPhoto, setPreviewPhoto] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    const fetchScan = async () => {
      try {
        setLoading(true);
        let res: Response;
        try {
          res = await fetch(`/api/backend/api/sarpras/scan/room/${encodeURIComponent(roomCode)}`);
          if (!res.ok) throw new Error();
        } catch {
          res = await fetch(`http://127.0.0.1:5000/api/sarpras/scan/room/${encodeURIComponent(roomCode)}`);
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

  const resolvePhotoUrl = (photoPath?: string) => {
    if (!photoPath) return "";
    if (photoPath.startsWith("http") || photoPath.startsWith("data:")) return photoPath;
    return `/api/backend${photoPath.startsWith("/") ? "" : "/"}${photoPath}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#eaeaea] text-slate-700 text-xs gap-3 p-6">
        <div className="w-8 h-8 border-3 border-teal-600 border-t-transparent rounded-full animate-spin" />
        <p className="font-bold text-slate-700">Memindai Data Ruangan &amp; Inventaris...</p>
      </div>
    );
  }

  if (!data || !data.room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-[#eaeaea] text-slate-800 p-6 text-center text-xs">
        <div className="w-14 h-14 rounded-2xl bg-rose-50 text-rose-600 flex items-center justify-center text-2xl mb-3 border border-rose-200 shadow-2xs">
          <FontAwesomeIcon icon={faCircleXmark} />
        </div>
        <h2 className="text-base font-extrabold text-slate-900 mb-1">Data Ruangan Tidak Ditemukan</h2>
        <p className="text-slate-500 max-w-xs">
          Kode ruangan <span className="font-mono text-rose-600 font-bold">{roomCode}</span> tidak terdaftar atau sudah tidak aktif.
        </p>
      </div>
    );
  }

  const { room, items = [], summary = {}, settings = {} } = data;

  const totalItemsCount = summary.total_items ?? items.length;
  const totalUnitsCount =
    summary.total_units ?? items.reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);
  const totalGoodCount =
    summary.total_good ??
    items
      .filter((it: any) => (it.condition || "Baik") === "Baik")
      .reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);
  const totalRrCount =
    summary.total_rr ??
    items
      .filter((it: any) => (it.condition || "").includes("Ringan"))
      .reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);
  const totalRbCount =
    summary.total_rb ??
    items
      .filter((it: any) => (it.condition || "").includes("Berat"))
      .reduce((acc: number, it: any) => acc + (Number(it.quantity) || 1), 0);

  const filteredItems = items.filter((it: any) => {
    const matchCondition =
      conditionFilter === "all" || (it.condition || "Baik").toLowerCase() === conditionFilter.toLowerCase();
    const q = search.trim().toLowerCase();
    const matchSearch =
      !q ||
      (it.name || "").toLowerCase().includes(q) ||
      (it.item_code || "").toLowerCase().includes(q) ||
      (it.brand_type || "").toLowerCase().includes(q) ||
      (it.category_name || "").toLowerCase().includes(q) ||
      (it.serial_number || "").toLowerCase().includes(q);
    return matchCondition && matchSearch;
  });

  return (
    <div className="min-h-screen bg-[#eaeaea] text-slate-800 pb-10">
      {/* Top Banner Header (Terang & Bersih) */}
      <div className="bg-gradient-to-b from-teal-50 via-white to-white border-b border-slate-200/90 px-4 pt-6 pb-5 shadow-2xs">
        <div className="max-w-2xl mx-auto text-center space-y-1.5">
          {settings?.logo_url && (
            <div className="w-12 h-12 mx-auto mb-2 rounded-2xl bg-white border border-slate-200 p-1.5 shadow-2xs flex items-center justify-center">
              <img
                src={settings.logo_url}
                alt={settings?.app_name || "Logo"}
                className="w-full h-full object-contain"
              />
            </div>
          )}
          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-50 text-teal-700 text-[10px] font-bold border border-teal-200">
            <FontAwesomeIcon icon={faShieldHalved} className="text-teal-600" />
            <span>KARTU INVENTARIS RUANG (KIR) DIGITAL TERVERIFIKASI</span>
          </span>
          <h1 className="text-base sm:text-lg font-black text-slate-900 tracking-tight uppercase">
            {settings?.school_name || "SMA NEGERI 4 SINGARAJA"}
          </h1>
          <p className="text-[11px] text-slate-500">
            {settings?.school_address || "Sistem Informasi Sarana & Prasarana Sekolah"}
          </p>
        </div>
      </div>

      <div className="max-w-2xl mx-auto px-4 space-y-5 mt-5">
        {/* KARTU IDENTITAS LENGKAP RUANGAN */}
        <div className="p-5 bg-white rounded-2xl border border-slate-200/90 shadow-xs space-y-4">
          <div className="flex items-start justify-between gap-3">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-mono text-xs font-extrabold px-2.5 py-0.5 rounded-md bg-teal-50 text-teal-700 border border-teal-200">
                  {room.room_code}
                </span>
                <span className="text-[11px] text-slate-500 font-semibold">
                  <FontAwesomeIcon icon={faBuilding} className="mr-1 text-teal-600" />
                  {room.building || "Gedung Utama"} &bull; {room.floor || "Lantai 1"}
                </span>
              </div>
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 mt-2 leading-tight">
                {room.room_name}
              </h2>
              {room.description && (
                <p className="text-xs text-slate-500 mt-1">{room.description}</p>
              )}
            </div>

            <div className="w-12 h-12 rounded-2xl bg-teal-50 border border-teal-200 text-teal-600 flex items-center justify-center text-lg shrink-0">
              <FontAwesomeIcon icon={faDoorOpen} />
            </div>
          </div>

          {/* Grid Detail Ruangan & Penanggung Jawab */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100 text-xs">
            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Penanggung Jawab Ruangan (PIC)
              </span>
              <p className="font-bold text-teal-700 flex items-center gap-1.5 text-xs">
                <FontAwesomeIcon icon={faUserTie} className="text-teal-600" />
                <span>{room.pic_name || "Belum Ditentukan"}</span>
              </p>
              {room.pic_nip && (
                <p className="text-[11px] text-slate-600 font-mono flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faIdCard} className="text-slate-400 text-[10px]" />
                  <span>NIP: {room.pic_nip}</span>
                </p>
              )}
              {room.pic_phone && (
                <p className="text-[11px] text-slate-600 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faPhone} className="text-slate-400 text-[10px]" />
                  <span>Kontak: {room.pic_phone}</span>
                </p>
              )}
            </div>

            <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/70 space-y-1.5">
              <span className="text-[10px] uppercase font-bold text-slate-400 tracking-wider block">
                Informasi &amp; Kapasitas Ruang
              </span>
              <div className="flex items-center justify-between text-[11px]">
                <span className="text-slate-500 flex items-center gap-1.5">
                  <FontAwesomeIcon icon={faUsers} className="text-slate-400" />
                  <span>Kapasitas:</span>
                </span>
                <span className="font-bold text-slate-800">{room.capacity || 36} Orang</span>
              </div>
              {settings?.sarpras_coordinator_name && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Pengurus Barang:</span>
                  <span className="font-semibold text-slate-700 truncate max-w-[150px]">
                    {settings.sarpras_coordinator_name}
                  </span>
                </div>
              )}
              {settings?.headmaster_name && (
                <div className="flex items-center justify-between text-[11px]">
                  <span className="text-slate-500">Kepala Sekolah:</span>
                  <span className="font-semibold text-slate-700 truncate max-w-[150px]">
                    {settings.headmaster_name}
                  </span>
                </div>
              )}
            </div>
          </div>
        </div>

        {/* RINGKASAN STATISTIK ASET RUANGAN (TANPA NILAI ASET / HARGA) */}
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5 text-xs">
          <div className="p-3.5 rounded-2xl bg-white border border-slate-200/90 shadow-2xs">
            <span className="text-[10px] font-bold text-slate-500 uppercase block">Total Aset</span>
            <p className="text-lg font-black text-slate-900 mt-0.5">
              {totalUnitsCount} <span className="text-xs font-semibold text-slate-500">Unit</span>
            </p>
            <span className="text-[10px] text-teal-600 font-semibold">{totalItemsCount} Jenis Barang</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-emerald-50/70 border border-emerald-200 shadow-2xs">
            <span className="text-[10px] font-bold text-emerald-700 uppercase flex items-center gap-1">
              <FontAwesomeIcon icon={faCircleCheck} className="text-emerald-600" />
              <span>Kondisi Baik</span>
            </span>
            <p className="text-lg font-black text-emerald-700 mt-0.5">
              {totalGoodCount} <span className="text-xs font-semibold text-emerald-600/80">Unit</span>
            </p>
            <span className="text-[10px] text-emerald-700/80 font-medium">Layak Pakai</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-amber-50/70 border border-amber-200 shadow-2xs">
            <span className="text-[10px] font-bold text-amber-700 uppercase flex items-center gap-1">
              <FontAwesomeIcon icon={faTriangleExclamation} className="text-amber-600" />
              <span>Rusak Ringan</span>
            </span>
            <p className="text-lg font-black text-amber-700 mt-0.5">
              {totalRrCount} <span className="text-xs font-semibold text-amber-600/80">Unit</span>
            </p>
            <span className="text-[10px] text-amber-700/80 font-medium">Perlu Perbaikan</span>
          </div>

          <div className="p-3.5 rounded-2xl bg-rose-50/70 border border-rose-200 shadow-2xs">
            <span className="text-[10px] font-bold text-rose-700 uppercase flex items-center gap-1">
              <FontAwesomeIcon icon={faCircleXmark} className="text-rose-600" />
              <span>Rusak Berat</span>
            </span>
            <p className="text-lg font-black text-rose-700 mt-0.5">
              {totalRbCount} <span className="text-xs font-semibold text-rose-600/80">Unit</span>
            </p>
            <span className="text-[10px] text-rose-700/80 font-medium">Tidak Layak Pakai</span>
          </div>
        </div>

        {/* FILTER & PENCARIAN BARANG DI RUANGAN */}
        <div className="bg-white p-3.5 rounded-2xl border border-slate-200/90 shadow-2xs space-y-2.5">
          <div className="flex flex-col sm:flex-row gap-2">
            <div className="relative flex-1">
              <FontAwesomeIcon
                icon={faMagnifyingGlass}
                className="absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400 text-xs"
              />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Cari nama aset, kode barang, merk, atau S/N..."
                className="w-full pl-9 pr-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-800 placeholder-slate-400 outline-none focus:bg-white focus:border-teal-600 focus:ring-2 focus:ring-teal-500/20"
              />
            </div>

            <select
              value={conditionFilter}
              onChange={(e) => setConditionFilter(e.target.value)}
              className="px-3 py-2 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-700 font-semibold outline-none focus:bg-white focus:border-teal-600 cursor-pointer"
            >
              <option value="all">Semua Kondisi ({items.length})</option>
              <option value="Baik">Kondisi Baik</option>
              <option value="Rusak Ringan">Rusak Ringan</option>
              <option value="Rusak Berat">Rusak Berat</option>
            </select>
          </div>
        </div>

        {/* DAFTAR SELURUH ASET DI RUANGAN */}
        <div className="space-y-3">
          <div className="flex items-center justify-between px-1">
            <h3 className="text-xs font-extrabold text-slate-800 uppercase tracking-wider flex items-center gap-2">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-teal-600" />
              <span>Daftar Inventaris &amp; Aset Ruangan ({filteredItems.length})</span>
            </h3>
          </div>

          {filteredItems.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500 bg-white rounded-2xl border border-slate-200 shadow-2xs">
              Tidak ada aset yang sesuai dengan pencarian atau ruangan belum memiliki inventaris.
            </div>
          ) : (
            filteredItems.map((it: any, idx: number) => {
              const photoUrl = resolvePhotoUrl(it.photo);
              return (
                <div
                  key={it.id}
                  className="p-4 bg-white rounded-2xl border border-slate-200/90 hover:border-teal-300 transition space-y-3 text-xs shadow-2xs"
                >
                  <div className="flex items-start gap-3.5">
                    {/* Foto Barang atau Icon */}
                    {photoUrl ? (
                      <div
                        onClick={() => setPreviewPhoto({ url: photoUrl, name: it.name })}
                        className="relative w-16 h-16 sm:w-20 sm:h-20 rounded-xl overflow-hidden border border-slate-200 shrink-0 cursor-pointer group bg-slate-100"
                      >
                        <img src={photoUrl} alt={it.name} className="w-full h-full object-cover" />
                        <div className="absolute inset-0 bg-slate-900/45 opacity-0 group-hover:opacity-100 flex items-center justify-center text-white transition">
                          <FontAwesomeIcon icon={faEye} />
                        </div>
                      </div>
                    ) : (
                      <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-xl bg-slate-50 border border-slate-200 flex flex-col items-center justify-center text-slate-400 shrink-0">
                        <FontAwesomeIcon icon={faImage} className="text-base mb-1" />
                        <span className="text-[9px]">Tanpa Foto</span>
                      </div>
                    )}

                    {/* Info Utama Barang */}
                    <div className="flex-1 min-w-0">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="text-[10px] font-mono font-bold text-teal-700 bg-teal-50 border border-teal-200 px-2 py-0.5 rounded">
                              {it.item_code}
                            </span>
                            {it.category_name && (
                              <span className="text-[10px] font-semibold text-slate-600 bg-slate-100 px-2 py-0.5 rounded border border-slate-200">
                                <FontAwesomeIcon icon={faTag} className="mr-1 text-slate-400 text-[9px]" />
                                {it.category_name}
                              </span>
                            )}
                          </div>
                          <h4 className="text-sm font-bold text-slate-900 mt-1.5 leading-snug">
                            {idx + 1}. {it.name}
                          </h4>
                        </div>

                        {/* Jumlah & Kondisi */}
                        <div className="text-right shrink-0">
                          <span className="font-black text-slate-900 text-sm block">
                            {it.quantity} {it.unit || "Unit"}
                          </span>
                          <span
                            className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold mt-1 ${
                              it.condition === "Baik"
                                ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                                : it.condition === "Rusak Ringan"
                                ? "bg-amber-50 text-amber-700 border border-amber-200"
                                : "bg-rose-50 text-rose-700 border border-rose-200"
                            }`}
                          >
                            {it.condition || "Baik"}
                          </span>
                        </div>
                      </div>

                      {/* Rincian Spesifikasi, S/N, Tahun, Sumber Dana (TANPA HARGA SATUAN) */}
                      <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-3 gap-y-1.5 mt-3 pt-2.5 border-t border-slate-100 text-[11px] text-slate-600">
                        <div>
                          <span className="text-slate-400 block text-[10px]">Merk / Spesifikasi:</span>
                          <span className="font-semibold text-slate-800">{it.brand_type || "-"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Nomor Seri (S/N):</span>
                          <span className="font-mono text-slate-800">{it.serial_number || "-"}</span>
                        </div>
                        <div>
                          <span className="text-slate-400 block text-[10px]">Sumber Dana &amp; Tahun:</span>
                          <span className="font-semibold text-slate-800">
                            {it.source_fund || "BOS"} ({it.acquisition_year || "-"})
                          </span>
                        </div>
                        {it.notes && (
                          <div className="col-span-2 sm:col-span-3">
                            <span className="text-slate-400 block text-[10px]">Keterangan:</span>
                            <span className="text-slate-700">{it.notes}</span>
                          </div>
                        )}
                      </div>

                      <div className="mt-2.5 flex items-center justify-end">
                        <Link
                          href={`/scan/item/${encodeURIComponent(it.item_code)}`}
                          className="inline-flex items-center gap-1 text-[11px] font-bold text-teal-600 hover:text-teal-700 transition"
                        >
                          <span>Detail Aset</span>
                          <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-[9px]" />
                        </Link>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Footer Verifikasi */}
        <div className="text-center pt-4 border-t border-slate-200 text-[11px] text-slate-500 space-y-1">
          <p className="font-semibold text-slate-700">
            Data Inventaris Resmi &bull; {settings?.school_name || "SMA Negeri 4 Singaraja"}
          </p>
          <p className="text-[10px] text-slate-400">
            Terakhir diperbarui otomatis oleh {settings?.app_name || "Sistem Informasi Sarana & Prasarana Sekolah"} &bull; {new Date().getFullYear()}
          </p>
        </div>
      </div>

      {/* LIGHTBOX PREVIEW FOTO BARANG */}
      {previewPhoto && (
        <div
          onClick={() => setPreviewPhoto(null)}
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/75 backdrop-blur-xs cursor-pointer"
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="relative max-w-lg w-full bg-white rounded-2xl overflow-hidden border border-slate-200 shadow-2xl"
          >
            <div className="px-4 py-3 border-b border-slate-100 flex items-center justify-between">
              <h4 className="text-xs font-bold text-slate-800 truncate">{previewPhoto.name}</h4>
              <button
                type="button"
                onClick={() => setPreviewPhoto(null)}
                className="w-7 h-7 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200 hover:text-slate-900 flex items-center justify-center cursor-pointer"
              >
                <FontAwesomeIcon icon={faXmark} />
              </button>
            </div>
            <div className="p-3 flex items-center justify-center bg-slate-50">
              <img
                src={previewPhoto.url}
                alt={previewPhoto.name}
                className="max-h-[75vh] w-auto object-contain rounded-lg"
              />
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
