"use client";

import React, { useState } from "react";
import Navbar from "@/components/Navbar";
import Sidebar from "@/components/Sidebar";
import { useAuth } from "@/context/AuthContext";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faBan, faArrowLeft } from "@fortawesome/free-solid-svg-icons";

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const [isSidebarOpen, setIsSidebarOpen] = useState(false);
  const { user, isLoading, hasAccess } = useAuth();

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 text-white text-xs">
        <div className="flex items-center gap-2.5">
          <div className="w-5 h-5 border-2 border-teal-500 border-t-transparent rounded-full animate-spin" />
          <span>Memuat Sistem Sarpras & Inventaris...</span>
        </div>
      </div>
    );
  }

  if (user && !hasAccess) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-900 px-4">
        <div className="max-w-md w-full bg-slate-800 border border-slate-700/80 rounded-3xl p-6 sm:p-8 text-center text-white shadow-2xl">
          <div className="w-16 h-16 rounded-2xl bg-rose-500/10 border border-rose-500/20 text-rose-400 flex items-center justify-center mx-auto text-2xl mb-4 shadow-lg">
            <FontAwesomeIcon icon={faBan} />
          </div>
          <h2 className="text-lg font-bold mb-2">Akses Modul Ditolak</h2>
          <p className="text-xs text-slate-400 leading-relaxed mb-6">
            Akun Anda (<strong className="text-white">@{user.username || user.identifier}</strong>) belum diberikan izin untuk mengakses aplikasi <strong className="text-teal-400">Sarana & Prasarana (Sarpras)</strong>.
            Silakan hubungi Superadmin di menu <em>Kelola Admin Portal</em> untuk menambahkan izin modul ini.
          </p>
          <a
            href="http://localhost:3000/portal"
            className="inline-flex items-center justify-center gap-2 w-full py-3 px-4 rounded-xl bg-teal-600 hover:bg-teal-500 text-white font-bold text-xs transition-all cursor-pointer shadow-lg active:scale-98"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Kembali ke Portal Sekolah</span>
          </a>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-50 flex">
      <Sidebar isOpen={isSidebarOpen} onClose={() => setIsSidebarOpen(false)} />

      <div className="flex-1 flex flex-col min-w-0 lg:pl-64">
        <Navbar onToggleSidebar={() => setIsSidebarOpen(true)} />
        <main className="flex-1 p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto w-full">
          {children}
        </main>
      </div>
    </div>
  );
}

