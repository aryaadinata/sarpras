"use client";

import React, { useState, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faHandHoldingHand,
  faPlus,
  faCheckCircle,
  faClock,
  faRotateLeft,
  faMobileScreen,
  faXmark,
  faPhone,
  faCalendarDays,
  faUser,
  faBoxesStacked,
} from "@fortawesome/free-solid-svg-icons";
import Swal from "sweetalert2";
import DashboardShell from "@/components/DashboardShell";

interface Loan {
  id: number;
  item_id: number;
  item_name: string;
  item_code: string;
  brand_type: string;
  borrower_name: string;
  borrower_type: string;
  borrower_contact: string;
  loan_date: string;
  expected_return_date: string;
  actual_return_date: string;
  condition_on_loan: string;
  condition_on_return: string;
  notes: string;
  status: string;
  approved_by: string;
}

export default function PeminjamanPage() {
  const [loans, setLoans] = useState<Loan[]>([]);
  const [loading, setLoading] = useState(true);
  const [statusFilter, setStatusFilter] = useState("all");
  const [availableItems, setAvailableItems] = useState<any[]>([]);

  // Modal Pinjam Baru
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [formData, setFormData] = useState({
    item_id: "",
    borrower_name: "",
    borrower_type: "guru",
    borrower_contact: "",
    loan_date: new Date().toISOString().split("T")[0],
    expected_return_date: "",
    notes: "",
    approved_by: "Petugas Sarpras",
  });

  // Modal Pengembalian
  const [isReturnModalOpen, setIsReturnModalOpen] = useState(false);
  const [returningLoan, setReturningLoan] = useState<Loan | null>(null);
  const [returnData, setReturnData] = useState({
    condition_on_return: "Baik",
    notes: "",
  });

  const fetchLoans = async () => {
    try {
      setLoading(true);
      const url =
        statusFilter === "all"
          ? "/api/backend/api/sarpras/loans"
          : `/api/backend/api/sarpras/loans?status_filter=${statusFilter}`;
      let res: Response;
      try {
        res = await fetch(url);
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch(
          statusFilter === "all"
            ? "http://127.0.0.1:5000/api/sarpras/loans"
            : `http://127.0.0.1:5000/api/sarpras/loans?status_filter=${statusFilter}`
        );
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success) setLoans(json.loans);
      }
    } catch (e) {
      console.error("Gagal mengambil data peminjaman:", e);
    } finally {
      setLoading(false);
    }
  };

  const fetchAvailableItems = async () => {
    try {
      const res = await fetch("/api/backend/api/sarpras/items?placement_type=mobile").catch(() =>
        fetch("http://127.0.0.1:5000/api/sarpras/items?placement_type=mobile")
      );
      if (res.ok) {
        const json = await res.json();
        if (json.success) setAvailableItems(json.items);
      }
    } catch {}
  };

  useEffect(() => {
    fetchLoans();
  }, [statusFilter]);

  const handleOpenCreate = () => {
    fetchAvailableItems();
    setFormData({
      item_id: "",
      borrower_name: "",
      borrower_type: "guru",
      borrower_contact: "",
      loan_date: new Date().toISOString().split("T")[0],
      expected_return_date: "",
      notes: "",
      approved_by: "Petugas Sarpras",
    });
    setIsModalOpen(true);
  };

  const handleSaveLoan = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const payload = {
        ...formData,
        item_id: Number(formData.item_id),
      };

      const res = await fetch("/api/backend/api/sarpras/loans", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const json = await res.json();

      if (json.success) {
        Swal.fire({ icon: "success", title: "Berhasil", text: json.message, timer: 1500, showConfirmButton: false });
        setIsModalOpen(false);
        fetchLoans();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
    }
  };

  const handleOpenReturn = (loan: Loan) => {
    setReturningLoan(loan);
    setReturnData({
      condition_on_return: loan.condition_on_loan || "Baik",
      notes: "",
    });
    setIsReturnModalOpen(true);
  };

  const handleSaveReturn = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!returningLoan) return;
    try {
      const res = await fetch(`/api/backend/api/sarpras/loans/${returningLoan.id}/return`, {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(returnData),
      });
      const json = await res.json();

      if (json.success) {
        Swal.fire({ icon: "success", title: "Berhasil", text: json.message, timer: 1500, showConfirmButton: false });
        setIsReturnModalOpen(false);
        fetchLoans();
      } else {
        Swal.fire({ icon: "error", title: "Gagal", text: json.message });
      }
    } catch {
      Swal.fire({ icon: "error", title: "Error", text: "Koneksi server gagal" });
    }
  };

  return (
    <DashboardShell>
      <div className="space-y-6">
        {/* Header Seksi */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-2xl p-5 border border-slate-200/90 shadow-2xs">
          <div>
            <h2 className="text-lg font-black text-slate-900 flex items-center gap-2">
              <FontAwesomeIcon icon={faHandHoldingHand} className="text-teal-600" />
              <span>Sirkulasi Peminjaman Aset Bergerak</span>
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Pencatatan peminjaman kamera, laptop dinas, wireless mic, proyektor, dan sound lapangan
            </p>
          </div>

          <button
            type="button"
            onClick={handleOpenCreate}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold text-xs shadow-xs transition cursor-pointer"
          >
            <FontAwesomeIcon icon={faPlus} className="text-xs" />
            <span>Catat Peminjaman Baru</span>
          </button>
        </div>

        {/* Filter Status */}
        <div className="flex items-center gap-2 border-b border-slate-200 pb-2">
          {[
            { id: "all", label: "Semua Riwayat" },
            { id: "Dipinjam", label: "Sedang Dipinjam" },
            { id: "Dikembalikan", label: "Sudah Dikembalikan" },
          ].map((tab) => (
            <button
              key={tab.id}
              type="button"
              onClick={() => setStatusFilter(tab.id)}
              className={`px-3.5 py-1.5 rounded-xl text-xs font-bold transition cursor-pointer ${
                statusFilter === tab.id
                  ? "bg-teal-600 text-white shadow-2xs"
                  : "bg-white text-slate-600 hover:bg-slate-100 border border-slate-200"
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        {/* Tabel Peminjaman */}
        <div className="bg-white rounded-2xl border border-slate-200 shadow-2xs overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead className="bg-slate-50 text-slate-600 font-bold border-b border-slate-200">
                <tr>
                  <th className="py-3 px-4">Barang / Aset</th>
                  <th className="py-3 px-4">Peminjam</th>
                  <th className="py-3 px-4">Tgl Pinjam</th>
                  <th className="py-3 px-4">Estimasi Kembali</th>
                  <th className="py-3 px-4">Tgl Kembali</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-center">Aksi</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {loading ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      Memuat data peminjaman...
                    </td>
                  </tr>
                ) : loans.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="text-center py-10 text-slate-400">
                      Tidak ada data peminjaman aset.
                    </td>
                  </tr>
                ) : (
                  loans.map((loan) => (
                    <tr key={loan.id} className="hover:bg-slate-50/70 transition">
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-900">{loan.item_name}</p>
                        <p className="font-mono text-[11px] text-teal-700">{loan.item_code}</p>
                      </td>
                      <td className="py-3 px-4">
                        <p className="font-bold text-slate-800">{loan.borrower_name}</p>
                        <p className="text-[11px] text-slate-500 capitalize">
                          {loan.borrower_type} {loan.borrower_contact ? `&bull; ${loan.borrower_contact}` : ""}
                        </p>
                      </td>
                      <td className="py-3 px-4 text-slate-700">{loan.loan_date || "-"}</td>
                      <td className="py-3 px-4 text-slate-700">{loan.expected_return_date || "-"}</td>
                      <td className="py-3 px-4 text-slate-700">{loan.actual_return_date || "-"}</td>
                      <td className="py-3 px-4 text-center">
                        <span
                          className={`inline-block px-2.5 py-0.5 rounded-full text-[10px] font-bold ${
                            loan.status === "Dipinjam"
                              ? "bg-amber-100 text-amber-800 animate-pulse"
                              : "bg-emerald-100 text-emerald-800"
                          }`}
                        >
                          {loan.status}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-center">
                        {loan.status === "Dipinjam" ? (
                          <button
                            type="button"
                            onClick={() => handleOpenReturn(loan)}
                            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-teal-50 hover:bg-teal-100 text-teal-700 font-bold text-xs border border-teal-200 transition cursor-pointer"
                          >
                            <FontAwesomeIcon icon={faRotateLeft} className="text-[10px]" />
                            <span>Kembalikan</span>
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">Selesai</span>
                        )}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* MODAL CATAT PINJAM */}
        {isModalOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <h3 className="text-sm font-bold text-slate-900">Catat Peminjaman Aset Baru</h3>
                <button type="button" onClick={() => setIsModalOpen(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer">
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <form onSubmit={handleSaveLoan} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 text-xs">
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Pilih Barang / Aset Bergerak *</label>
                  <select
                    value={formData.item_id}
                    onChange={(e) => setFormData({ ...formData, item_id: e.target.value })}
                    required
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800 outline-none"
                  >
                    <option value="">Pilih Barang</option>
                    {availableItems.map((it) => (
                      <option key={it.id} value={it.id}>{it.name} ({it.item_code})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Nama Peminjam *</label>
                    <input
                      type="text"
                      required
                      value={formData.borrower_name}
                      onChange={(e) => setFormData({ ...formData, borrower_name: e.target.value })}
                      placeholder="Nama Lengkap"
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Kategori Peminjam</label>
                    <select
                      value={formData.borrower_type}
                      onChange={(e) => setFormData({ ...formData, borrower_type: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white outline-none"
                    >
                      <option value="guru">Guru / Tenaga Pendidik</option>
                      <option value="staf">Staf Tata Usaha</option>
                      <option value="siswa">Siswa / OSIS</option>
                      <option value="ekskul">Ekstrakurikuler</option>
                      <option value="eksternal">Pihak Luar / Tamu</option>
                    </select>
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">No. Kontak / WA Peminjam</label>
                  <input
                    type="text"
                    value={formData.borrower_contact}
                    onChange={(e) => setFormData({ ...formData, borrower_contact: e.target.value })}
                    placeholder="08123xxxx"
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Tanggal Pinjam</label>
                    <input
                      type="date"
                      required
                      value={formData.loan_date}
                      onChange={(e) => setFormData({ ...formData, loan_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </div>
                  <div>
                    <label className="block font-bold text-slate-700 mb-1">Estimasi Tanggal Kembali</label>
                    <input
                      type="date"
                      value={formData.expected_return_date}
                      onChange={(e) => setFormData({ ...formData, expected_return_date: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none"
                    />
                  </div>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Keperluan / Keterangan</label>
                  <textarea
                    rows={2}
                    value={formData.notes}
                    onChange={(e) => setFormData({ ...formData, notes: e.target.value })}
                    placeholder="Contoh: Acara upacara bendera, praktikum lapangan..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                  />
                </div>

                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
                  <button type="button" onClick={() => setIsModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-100 transition cursor-pointer">
                    Batal
                  </button>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer active:scale-95">
                    Simpan Peminjaman
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* MODAL KONFIRMASI PENGEMBALIAN */}
        {isReturnModalOpen && returningLoan && (
          <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-4 bg-slate-900/60 backdrop-blur-xs animate-in fade-in duration-200">
            <div className="bg-white rounded-2xl sm:rounded-3xl max-w-md w-full max-h-[92vh] flex flex-col shadow-2xl border border-slate-200 overflow-hidden my-auto">
              <div className="px-5 sm:px-6 py-4 border-b border-slate-100 flex items-center justify-between shrink-0 bg-slate-50/80">
                <h3 className="text-sm font-bold text-slate-900">Konfirmasi Pengembalian Aset</h3>
                <button type="button" onClick={() => setIsReturnModalOpen(false)} className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-500 hover:text-slate-800 flex items-center justify-center transition cursor-pointer">
                  <FontAwesomeIcon icon={faXmark} />
                </button>
              </div>

              <form onSubmit={handleSaveReturn} className="flex-1 flex flex-col min-h-0">
                <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-3.5 text-xs">
                  <div className="p-3 bg-slate-50 rounded-xl border border-slate-200 text-xs">
                    <p className="font-bold text-slate-900">{returningLoan.item_name}</p>
                    <p className="text-slate-500">Peminjam: <strong className="text-slate-800">{returningLoan.borrower_name}</strong></p>
                  </div>
                <div>
                  <label className="block font-bold text-slate-700 mb-1">Kondisi Barang Saat Dikembalikan *</label>
                  <select
                    value={returnData.condition_on_return}
                    onChange={(e) => setReturnData({ ...returnData, condition_on_return: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs bg-white font-bold text-slate-800 outline-none"
                  >
                    <option value="Baik">Baik (Lengkap & Normal)</option>
                    <option value="Rusak Ringan">Rusak Ringan (Perlu Servis Ringan)</option>
                    <option value="Rusak Berat">Rusak Berat / Cacat Fisik</option>
                  </select>
                </div>

                <div>
                  <label className="block font-bold text-slate-700 mb-1">Catatan Pengembalian</label>
                  <textarea
                    rows={2}
                    value={returnData.notes}
                    onChange={(e) => setReturnData({ ...returnData, notes: e.target.value })}
                    placeholder="Contoh: Dikembalikan lengkap bersama charger dan kabel HDMI..."
                    className="w-full px-3 py-2 rounded-xl border border-slate-200 text-xs outline-none resize-none"
                  />
                </div>

                </div>
                <div className="p-4 border-t border-slate-100 bg-slate-50/80 flex items-center justify-end gap-2.5 shrink-0">
                  <button type="button" onClick={() => setIsReturnModalOpen(false)} className="px-4 py-2.5 rounded-xl border border-slate-200 bg-white text-slate-600 font-semibold hover:bg-slate-100 transition cursor-pointer">
                    Batal
                  </button>
                  <button type="submit" className="px-5 py-2.5 rounded-xl bg-teal-600 hover:bg-teal-700 text-white font-bold transition shadow-xs cursor-pointer active:scale-95">
                    Konfirmasi Pengembalian
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}
      </div>
    </DashboardShell>
  );
}

