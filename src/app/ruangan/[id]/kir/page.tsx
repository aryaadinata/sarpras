"use client";

import React, { useState, useEffect, use } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faPrint,
  faArrowLeft,
  faQrcode,
  faBuilding,
  faUserTie,
  faCircleCheck,
} from "@fortawesome/free-solid-svg-icons";

export default function CetakKirPage({ params }: { params: Promise<{ id: string }> }) {
  const unwrappedParams = use(params);
  const roomId = unwrappedParams.id;

  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchKir = async () => {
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
        console.error("Gagal mengambil data KIR:", e);
      } finally {
        setLoading(false);
      }
    };
    fetchKir();
  }, [roomId]);

  const handlePrint = () => {
    window.print();
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-100 text-xs text-slate-500">
        Memuat dokumen Kartu Inventaris Ruang (KIR)...
      </div>
    );
  }

  if (!data || !data.room) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-slate-100 text-xs text-slate-600 gap-3">
        <p>Data ruangan tidak ditemukan.</p>
        <Link href="/ruangan" className="px-4 py-2 rounded-xl bg-teal-600 text-white font-bold">
          Kembali ke Daftar Ruangan
        </Link>
      </div>
    );
  }

  const { room, items, settings, summary } = data;

  const todayFormatted = new Intl.DateTimeFormat("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  }).format(new Date());

  return (
    <div className="min-h-screen bg-slate-100 py-6 px-4 sm:px-6 print:p-0 print:bg-white text-slate-800">
      {/* Control Bar (Disembunyikan saat cetak) */}
      <div className="max-w-5xl mx-auto mb-6 flex items-center justify-between no-print">
        <Link
          href="/ruangan"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 text-xs font-semibold shadow-2xs transition"
        >
          <FontAwesomeIcon icon={faArrowLeft} className="text-xs" />
          <span>Kembali ke Daftar Ruangan</span>
        </Link>

        <div className="flex items-center gap-3">
          <span className="text-xs text-slate-500 hidden sm:inline">
            Tips: Gunakan orientasi <strong>Landscape</strong> pada dialog printer
          </span>
          <button
            type="button"
            onClick={handlePrint}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white text-xs font-bold shadow-sm transition cursor-pointer"
          >
            <FontAwesomeIcon icon={faPrint} className="text-xs" />
            <span>Cetak Dokumen KIR</span>
          </button>
        </div>
      </div>

      {/* Dokumen KIR Resmi Kertas Landscape A4 / F4 */}
      <div className="max-w-5xl mx-auto bg-white border border-slate-300 shadow-md print:shadow-none print:border-none p-8 sm:p-10 rounded-xl print:p-0 text-slate-900">
        {/* KOP SURAT RESMI */}
        {settings.letterhead_image ? (
          <div className="mb-4 pb-2 border-b-2 border-black">
            <img
              src={settings.letterhead_image}
              alt="Kop Surat Resmi"
              className="w-full h-auto max-h-32 object-contain mx-auto"
            />
          </div>
        ) : (
          <div className="text-center pb-4 border-b-4 border-double border-slate-900 mb-4">
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700">
              PEMERINTAH PROVINSI / DAERAH
            </p>
            <p className="text-xs sm:text-sm font-bold uppercase tracking-wider text-slate-700">
              DINAS PENDIDIKAN DAN KEBUDAYAAN
            </p>
            <h1 className="text-lg sm:text-xl font-black uppercase tracking-tight text-slate-950 mt-0.5">
              {settings.school_name || "SMA NEGERI CONTOH"}
            </h1>
            <p className="text-[11px] text-slate-600 mt-1">
              {settings.school_address || "Jalan Pendidikan No. 1, Telp. (0361) 123456"}
            </p>
          </div>
        )}

        {/* JUDUL DOKUMEN */}
        <div className="text-center my-4">
          <h2 className="text-base sm:text-lg font-black tracking-wider uppercase underline underline-offset-4">
            KARTU INVENTARIS RUANG (KIR)
          </h2>
          <p className="text-xs font-mono font-bold text-slate-700 mt-1">
            NOMOR KODE RUANGAN: {room.room_code}
          </p>
        </div>

        {/* INFO IDENTITAS RUANGAN */}
        <div className="grid grid-cols-2 gap-4 text-xs mb-4 p-3 bg-slate-50 print:bg-transparent rounded-lg border border-slate-200 print:border-none">
          <div className="space-y-1">
            <div className="flex">
              <span className="w-36 font-semibold text-slate-600">Nama Ruangan</span>
              <span className="font-bold text-slate-900">: {room.room_name}</span>
            </div>
            <div className="flex">
              <span className="w-36 font-semibold text-slate-600">Gedung / Lantai</span>
              <span className="text-slate-800">: {room.building || "Gedung Utama"} ({room.floor || "Lantai 1"})</span>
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

        {/* TABEL INVENTARIS BARANG RUANGAN */}
        <div className="overflow-x-auto mb-6">
          <table className="w-full text-left border-collapse border border-slate-900 text-xs">
            <thead>
              <tr className="bg-slate-100 print:bg-slate-100 text-slate-900 text-center font-bold">
                <th rowSpan={2} className="border border-slate-900 py-2 px-2 w-10">No</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-3 w-32">Kode Barang</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-3">Nama Barang / Jenis Aset</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-3">Merk / Tipe / No. Seri</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-2 w-16">Tahun</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-2 w-16">Jumlah</th>
                <th colSpan={3} className="border border-slate-900 py-1 px-2">Keadaan Barang</th>
                <th rowSpan={2} className="border border-slate-900 py-2 px-3">Keterangan</th>
              </tr>
              <tr className="bg-slate-100 print:bg-slate-100 text-slate-900 text-center font-bold text-[10px]">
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
                      <td className="border border-slate-900 py-1.5 px-2 text-center">{index + 1}</td>
                      <td className="border border-slate-900 py-1.5 px-2 font-mono text-[11px] font-semibold">{it.item_code}</td>
                      <td className="border border-slate-900 py-1.5 px-2 font-semibold text-slate-900">{it.name}</td>
                      <td className="border border-slate-900 py-1.5 px-2 text-slate-700">
                        {it.brand_type || "-"} {it.serial_number ? `(${it.serial_number})` : ""}
                      </td>
                      <td className="border border-slate-900 py-1.5 px-2 text-center">{it.acquisition_year || "-"}</td>
                      <td className="border border-slate-900 py-1.5 px-2 text-center font-bold">
                        {q} {it.unit || "Unit"}
                      </td>
                      <td className="border border-slate-900 py-1.5 px-1 text-center font-bold">
                        {isGood ? q : "-"}
                      </td>
                      <td className="border border-slate-900 py-1.5 px-1 text-center font-bold text-amber-700">
                        {isRR ? q : "-"}
                      </td>
                      <td className="border border-slate-900 py-1.5 px-1 text-center font-bold text-rose-700">
                        {isRB ? q : "-"}
                      </td>
                      <td className="border border-slate-900 py-1.5 px-2 text-[11px] text-slate-600">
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
                <td colSpan={5} className="border border-slate-900 py-2 px-3 text-right">
                  JUMLAH TOTAL :
                </td>
                <td className="border border-slate-900 py-2 px-2 text-center">
                  {summary.total_units}
                </td>
                <td className="border border-slate-900 py-2 px-1 text-center">
                  {summary.total_good}
                </td>
                <td className="border border-slate-900 py-2 px-1 text-center text-amber-700">
                  {summary.total_rr}
                </td>
                <td className="border border-slate-900 py-2 px-1 text-center text-rose-700">
                  {summary.total_rb}
                </td>
                <td className="border border-slate-900 py-2 px-2 text-[10px] text-slate-500 text-center">
                  {summary.total_items} Jenis Barang
                </td>
              </tr>
            </tfoot>
          </table>
        </div>

        {/* KETERANGAN KONDISI */}
        <div className="text-[10px] text-slate-500 mb-8 italic">
          Keterangan: (B) = Baik; (RR) = Rusak Ringan; (RB) = Rusak Berat. Dokumen ini wajib diperbarui setiap semester atau saat terjadi mutasi barang.
        </div>

        {/* BLOK TANDA TANGAN (KIRI: PENANGGUNG JAWAB RUANG, KANAN: KEPSEK) */}
        <div className="grid grid-cols-2 gap-8 text-xs pt-2">
          {/* Tanda Tangan Kiri: PIC Ruangan */}
          <div className="text-center flex flex-col justify-between h-40">
            <div>
              <p className="text-slate-600">Mengetahui / Penanggung Jawab Ruangan,</p>
              <p className="font-bold text-slate-900 mt-0.5">{room.room_name}</p>
            </div>

            <div className="mt-auto">
              <p className="font-bold text-slate-950 underline underline-offset-2">
                {room.pic_name || "( ..................................................... )"}
              </p>
              <p className="text-slate-600 text-[11px] mt-0.5">
                NIP. {room.pic_nip || "...................................................."}
              </p>
            </div>
          </div>

          {/* Tanda Tangan Kanan: Kepala Sekolah */}
          <div className="text-center flex flex-col justify-between h-40 relative">
            <div>
              <p className="text-slate-600">Ditetapkan pada: {todayFormatted}</p>
              <p className="font-bold text-slate-900 mt-0.5">Kepala Sekolah,</p>
            </div>

            {/* Area Scan Cap & TTD Kepsek */}
            <div className="relative w-48 h-20 mx-auto my-1 flex items-center justify-center">
              {settings.school_stamp && (
                <img
                  src={settings.school_stamp}
                  alt="Cap Stempel Sekolah"
                  className="absolute left-2 w-20 h-20 object-contain opacity-85 pointer-events-none"
                />
              )}
              {settings.headmaster_signature && (
                <img
                  src={settings.headmaster_signature}
                  alt="Tanda Tangan Kepala Sekolah"
                  className="relative z-10 w-36 h-18 object-contain"
                />
              )}
            </div>

            <div className="mt-auto relative z-20">
              <p className="font-bold text-slate-950 underline underline-offset-2">
                {settings.headmaster_name || "Nama Kepala Sekolah, M.Pd."}
              </p>
              <p className="text-slate-600 text-[11px] mt-0.5">
                NIP. {settings.headmaster_nip || "19700101 199501 1 001"}
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

