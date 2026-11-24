"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBoxesStacked,
  faDoorOpen,
  faHandHoldingHand,
  faCircleCheck,
  faTriangleExclamation,
  faCircleXmark,
  faPlus,
  faArrowRight,
  faMobileScreen,
  faTree,
  faWarehouse,
  faQrcode,
  faPrint,
  faCoins,
} from "@fortawesome/free-solid-svg-icons";
import DashboardShell from "@/components/DashboardShell";
import { useSarpras } from "@/context/SarprasContext";

export default function SarprasDashboardPage() {
  const { settings } = useSarpras();
  const [stats, setStats] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchStats = async () => {
      try {
        let res: Response;
        try {
          res = await fetch("/api/backend/api/sarpras/stats");
          if (!res.ok) throw new Error();
        } catch {
          res = await fetch("http://127.0.0.1:5000/api/sarpras/stats");
        }
        if (res.ok) {
          const json = await res.json();
          if (json.success) {
            setStats(json.data);
          }
        }
      } catch (e) {
        console.error("Gagal mengambil statistik sarpras:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchStats();
  }, []);

  const formatRupiah = (val: number) => {
    return new Intl.NumberFormat("id-ID", {
      style: "currency",
      currency: "IDR",
      maximumFractionDigits: 0,
    }).format(val || 0);
  };

  const goodCount = stats?.by_condition?.["Baik"]?.units || 0;
  const rrCount = stats?.by_condition?.["Rusak Ringan"]?.units || 0;
  const rbCount = stats?.by_condition?.["Rusak Berat"]?.units || 0;

  const roomPlacementUnits = stats?.by_placement?.["room"]?.units || 0;
  const mobilePlacementUnits = stats?.by_placement?.["mobile"]?.units || 0;
  const outdoorPlacementUnits = stats?.by_placement?.["outdoor"]?.units || 0;
  const warehousePlacementUnits = stats?.by_placement?.["warehouse"]?.units || 0;

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Banner Selamat Datang */}
        <div className="bg-gradient-to-r from-teal-700 via-teal-800 to-slate-900 rounded-3xl p-6 sm:p-8 text-white shadow-sm relative overflow-hidden">
          <div className="relative z-10 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-teal-500/20 border border-teal-400/30 text-teal-300 text-xs font-semibold mb-3">
              {settings?.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings?.app_name || "Logo"}
                  className="w-3.5 h-3.5 object-contain brightness-0 invert"
                />
              ) : (
                <FontAwesomeIcon icon={faBoxesStacked} className="text-[11px]" />
              )}
              <span>{settings?.app_tagline || "Sistem Manajemen Sarana & Prasarana"}</span>
            </span>
            <h2 className="text-xl sm:text-2xl font-black tracking-tight">
              {settings?.app_name || "Inventarisasi Aset & Sarpras Sekolah"}
            </h2>
            <p className="mt-2 text-xs sm:text-sm text-teal-100/90 leading-relaxed">
              {settings?.app_description ||
                "Pantau seluruh aset fisik sekolah, cetak Kartu Inventaris Ruang (KIR) resmi, kelola aset bergerak, dan buat stiker QR code untuk audit cepat."}
            </p>

            <div className="flex flex-wrap gap-3 mt-5">
              <Link
                href="/barang?action=create"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-500 hover:bg-teal-400 text-white font-bold text-xs shadow-sm transition active:scale-95"
              >
                <FontAwesomeIcon icon={faPlus} className="text-xs" />
                <span>Tambah Barang Baru</span>
              </Link>
              <Link
                href="/ruangan"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white font-semibold text-xs border border-white/20 transition"
              >
                <FontAwesomeIcon icon={faDoorOpen} className="text-xs" />
                <span>Lihat Ruangan & Cetak KIR</span>
              </Link>
            </div>
          </div>

          <div className="absolute right-6 -bottom-6 opacity-10 hidden sm:block pointer-events-none">
            {settings?.logo_url ? (
              <img
                src={settings.logo_url}
                alt={settings?.app_name || "Logo Sistem"}
                className="w-[220px] h-[220px] object-contain brightness-0 invert"
              />
            ) : (
              <FontAwesomeIcon icon={faBoxesStacked} className="text-[200px]" />
            )}
          </div>
        </div>

        {/* 4 KARTU STATISTIK UTAMA */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
          {/* Card 1: Total Aset */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Aset Sekolah</span>
              <div className="w-9 h-9 rounded-xl bg-teal-50 text-teal-600 flex items-center justify-center">
                <FontAwesomeIcon icon={faBoxesStacked} className="text-sm" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {loading ? "..." : (stats?.total_units || 0).toLocaleString()}
              </span>
              <span className="text-xs text-slate-500 font-medium">unit barang</span>
            </div>
            <p className="text-[11px] text-teal-700 font-semibold mt-2 flex items-center gap-1">
              <FontAwesomeIcon icon={faCoins} className="text-[10px]" />
              <span>Estimasi Nilai: {loading ? "..." : formatRupiah(stats?.total_value || 0)}</span>
            </p>
          </div>

          {/* Card 2: Kondisi Layak vs Rusak */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Kondisi Barang</span>
              <div className="w-9 h-9 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center">
                <FontAwesomeIcon icon={faCircleCheck} className="text-sm" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-emerald-600">
                {loading ? "..." : goodCount.toLocaleString()}
              </span>
              <span className="text-xs text-slate-500 font-medium">unit Baik</span>
            </div>
            <div className="flex items-center gap-3 text-[11px] text-slate-600 mt-2">
              <span className="text-amber-600 font-medium">{rrCount} Rusak Ringan</span>
              <span>&bull;</span>
              <span className="text-rose-600 font-medium">{rbCount} Rusak Berat</span>
            </div>
          </div>

          {/* Card 3: Total Ruangan */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Ruangan & Fasilitas</span>
              <div className="w-9 h-9 rounded-xl bg-blue-50 text-blue-600 flex items-center justify-center">
                <FontAwesomeIcon icon={faDoorOpen} className="text-sm" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-slate-900">
                {loading ? "..." : (stats?.total_rooms || 0).toLocaleString()}
              </span>
              <span className="text-xs text-slate-500 font-medium">ruangan terdaftar</span>
            </div>
            <Link
              href="/ruangan"
              className="text-[11px] text-blue-600 hover:text-blue-700 font-semibold mt-2 inline-flex items-center gap-1"
            >
              <span>Lihat semua ruangan & KIR</span>
              <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
            </Link>
          </div>

          {/* Card 4: Peminjaman Aktif */}
          <div className="bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-3">
              <span className="text-xs font-bold text-slate-500 uppercase tracking-wider">Aset Bergerak Dipinjam</span>
              <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                <FontAwesomeIcon icon={faHandHoldingHand} className="text-sm" />
              </div>
            </div>
            <div className="flex items-baseline gap-2">
              <span className="text-2xl font-black text-indigo-600">
                {loading ? "..." : (stats?.active_loans || 0).toLocaleString()}
              </span>
              <span className="text-xs text-slate-500 font-medium">aset saat ini</span>
            </div>
            <Link
              href="/peminjaman"
              className="text-[11px] text-indigo-600 hover:text-indigo-700 font-semibold mt-2 inline-flex items-center gap-1"
            >
              <span>Kelola sirkulasi peminjaman</span>
              <FontAwesomeIcon icon={faArrowRight} className="text-[10px]" />
            </Link>
          </div>
        </div>

        {/* SEKSI 2: SEBARAN PENEMPATAN BARANG & AKSI CEPAT */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Sebaran Tipe Penempatan Aset */}
          <div className="lg:col-span-2 bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs">
            <div className="flex items-center justify-between mb-5">
              <div>
                <h3 className="text-sm font-bold text-slate-900">Sebaran Penempatan Aset</h3>
                <p className="text-xs text-slate-500">Klasifikasi aset berdasarkan posisi penempatan fisik</p>
              </div>
              <Link
                href="/barang"
                className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
              >
                Lihat Semua &rarr;
              </Link>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {/* Ruangan */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="w-7 h-7 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center text-xs mb-2">
                  <FontAwesomeIcon icon={faDoorOpen} />
                </div>
                <p className="text-[11px] font-bold text-slate-500">Ruangan Fisik</p>
                <p className="text-lg font-black text-slate-900 mt-1">{roomPlacementUnits} <span className="text-xs font-normal text-slate-500">unit</span></p>
                <p className="text-[10px] text-teal-600 mt-0.5">Tercatat di KIR Ruang</p>
              </div>

              {/* Mobile */}
              <Link
                href="/aset-bergerak"
                className="p-4 rounded-xl bg-slate-50 hover:bg-indigo-50/50 border border-slate-200/70 transition block group cursor-pointer"
              >
                <div className="w-7 h-7 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs mb-2">
                  <FontAwesomeIcon icon={faMobileScreen} />
                </div>
                <p className="text-[11px] font-bold text-slate-500 group-hover:text-indigo-700">Aset Bergerak &rarr;</p>
                <p className="text-lg font-black text-slate-900 mt-1">{mobilePlacementUnits} <span className="text-xs font-normal text-slate-500">unit</span></p>
                <p className="text-[10px] text-indigo-600 mt-0.5">Laptop/Kamera/Mic</p>
              </Link>

              {/* Outdoor */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="w-7 h-7 rounded-lg bg-amber-100 text-amber-700 flex items-center justify-center text-xs mb-2">
                  <FontAwesomeIcon icon={faTree} />
                </div>
                <p className="text-[11px] font-bold text-slate-500">Fasilitas Luar</p>
                <p className="text-lg font-black text-slate-900 mt-1">{outdoorPlacementUnits} <span className="text-xs font-normal text-slate-500">unit</span></p>
                <p className="text-[10px] text-amber-600 mt-0.5">Lapangan/Tenda/Tiang</p>
              </div>

              {/* Gudang */}
              <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/70">
                <div className="w-7 h-7 rounded-lg bg-slate-200 text-slate-700 flex items-center justify-center text-xs mb-2">
                  <FontAwesomeIcon icon={faWarehouse} />
                </div>
                <p className="text-[11px] font-bold text-slate-500">Stok Gudang</p>
                <p className="text-lg font-black text-slate-900 mt-1">{warehousePlacementUnits} <span className="text-xs font-normal text-slate-500">unit</span></p>
                <p className="text-[10px] text-slate-600 mt-0.5">Cadangan Logistik</p>
              </div>
            </div>

            {/* Progress Kondisi Bar */}
            <div className="mt-6 pt-5 border-t border-slate-100">
              <div className="flex items-center justify-between text-xs mb-2">
                <span className="font-bold text-slate-700">Persentase Kelayakan Aset Fisik</span>
                <span className="text-teal-700 font-extrabold">
                  {stats?.total_units ? Math.round((goodCount / stats.total_units) * 100) : 100}% Layak Pakai
                </span>
              </div>
              <div className="w-full h-3 bg-slate-100 rounded-full overflow-hidden flex">
                <div
                  style={{ width: `${stats?.total_units ? (goodCount / stats.total_units) * 100 : 100}%` }}
                  className="bg-emerald-500 h-full"
                  title={`Baik: ${goodCount} unit`}
                />
                <div
                  style={{ width: `${stats?.total_units ? (rrCount / stats.total_units) * 100 : 0}%` }}
                  className="bg-amber-500 h-full"
                  title={`Rusak Ringan: ${rrCount} unit`}
                />
                <div
                  style={{ width: `${stats?.total_units ? (rbCount / stats.total_units) * 100 : 0}%` }}
                  className="bg-rose-500 h-full"
                  title={`Rusak Berat: ${rbCount} unit`}
                />
              </div>
              <div className="flex items-center justify-between text-[11px] text-slate-500 mt-2">
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-emerald-500" /> Baik ({goodCount})</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-amber-500" /> Rusak Ringan ({rrCount})</span>
                <span className="flex items-center gap-1.5"><span className="w-2 h-2 rounded-full bg-rose-500" /> Rusak Berat ({rbCount})</span>
              </div>
            </div>
          </div>

          {/* Kolom Aksi Cepat & Navigasi */}
          <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs flex flex-col justify-between">
            <div>
              <h3 className="text-sm font-bold text-slate-900 mb-1">Aksi Cepat Sarpras</h3>
              <p className="text-xs text-slate-500 mb-4">Fitur dan cetak dokumen yang sering digunakan</p>

              <div className="space-y-2">
                <Link
                  href="/ruangan"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-teal-50/70 border border-slate-200 hover:border-teal-200 transition group text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-teal-100 text-teal-700 flex items-center justify-center text-xs">
                      <FontAwesomeIcon icon={faPrint} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 group-hover:text-teal-700">Cetak KIR Ruangan</p>
                      <p className="text-[10px] text-slate-500">Format resmi F4/A4 bertanda tangan</p>
                    </div>
                  </div>
                  <FontAwesomeIcon icon={faArrowRight} className="text-xs text-slate-400 group-hover:text-teal-600 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/ruangan"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-teal-50/70 border border-slate-200 hover:border-teal-200 transition group text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-indigo-100 text-indigo-700 flex items-center justify-center text-xs">
                      <FontAwesomeIcon icon={faQrcode} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 group-hover:text-indigo-700">Download QR Pintu Ruangan</p>
                      <p className="text-[10px] text-slate-500">Stiker QR info inventaris ruangan</p>
                    </div>
                  </div>
                  <FontAwesomeIcon icon={faArrowRight} className="text-xs text-slate-400 group-hover:text-indigo-600 transition-transform group-hover:translate-x-0.5" />
                </Link>

                <Link
                  href="/peminjaman"
                  className="flex items-center justify-between p-3 rounded-xl bg-slate-50 hover:bg-teal-50/70 border border-slate-200 hover:border-teal-200 transition group text-left"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-lg bg-blue-100 text-blue-700 flex items-center justify-center text-xs">
                      <FontAwesomeIcon icon={faHandHoldingHand} />
                    </div>
                    <div>
                      <p className="text-xs font-bold text-slate-800 group-hover:text-blue-700">Pinjam / Kembali Aset</p>
                      <p className="text-[10px] text-slate-500">Sirkulasi laptop, kamera & alat sekolah</p>
                    </div>
                  </div>
                  <FontAwesomeIcon icon={faArrowRight} className="text-xs text-slate-400 group-hover:text-blue-600 transition-transform group-hover:translate-x-0.5" />
                </Link>
              </div>
            </div>

            <div className="mt-5 p-3.5 rounded-xl bg-teal-50 border border-teal-200/80 text-teal-800 text-xs">
              <p className="font-bold flex items-center gap-1.5">
                <FontAwesomeIcon icon={faQrcode} />
                <span>Dukungan Mobile Scan</span>
              </p>
              <p className="text-[11px] text-teal-700 mt-1 leading-relaxed">
                Stiker QR code dapat di-scan langsung lewat kamera HP tanpa login untuk melihat daftar barang di ruangan.
              </p>
            </div>
          </div>
        </div>

        {/* TABEL ASET TERBARU */}
        <div className="bg-white rounded-2xl p-6 border border-slate-200/90 shadow-2xs">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Aset Baru Ditambahkan</h3>
              <p className="text-xs text-slate-500">Daftar inventaris yang baru saja dicatat ke dalam sistem</p>
            </div>
            <Link
              href="/barang"
              className="text-xs font-semibold text-teal-600 hover:text-teal-700 hover:underline"
            >
              Lihat Selengkapnya &rarr;
            </Link>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-y border-slate-200">
                <tr>
                  <th className="py-3 px-4">Kode Barang</th>
                  <th className="py-3 px-4">Nama Aset</th>
                  <th className="py-3 px-4">Kategori</th>
                  <th className="py-3 px-4">Penempatan / Lokasi</th>
                  <th className="py-3 px-4 text-center">Jumlah</th>
                  <th className="py-3 px-4 text-center">Kondisi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-400">
                      Memuat data aset...
                    </td>
                  </tr>
                ) : !stats?.recent_items || stats.recent_items.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="text-center py-6 text-slate-400">
                      Belum ada data barang. Silakan tambah barang inventaris baru.
                    </td>
                  </tr>
                ) : (
                  stats.recent_items.map((item: any) => (
                    <tr key={item.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4 font-mono font-bold text-teal-700">{item.item_code}</td>
                      <td className="py-3 px-4 font-semibold text-slate-800">{item.name}</td>
                      <td className="py-3 px-4 text-slate-600">{item.category_name || "-"}</td>
                      <td className="py-3 px-4 text-slate-600">
                        <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px]">
                          {item.location_display || "Gudang"}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center font-bold text-slate-800">
                        {item.quantity} {item.unit || "Unit"}
                      </td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2 py-0.5 rounded-full text-[10px] font-bold ${
                            item.condition === "Baik"
                              ? "bg-emerald-100 text-emerald-700"
                              : item.condition === "Rusak Ringan"
                              ? "bg-amber-100 text-amber-700"
                              : "bg-rose-100 text-rose-700"
                          }`}
                        >
                          {item.condition}
                        </span>
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </DashboardShell>
  );
}

