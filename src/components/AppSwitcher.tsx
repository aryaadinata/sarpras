"use client";

import { useState, useRef, useEffect } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faTableCells,
  faGraduationCap,
  faCoins,
  faBookOpen,
  faBoxesStacked,
  faCheck,
  faArrowUpRightFromSquare,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/context/AuthContext";

export default function AppSwitcher() {
  const [isOpen, setIsOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);
  const { user } = useAuth();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setIsOpen(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleNavigate = (url: string) => {
    setIsOpen(false);
    const token =
      (typeof localStorage !== "undefined"
        ? localStorage.getItem("sarpras_token") || localStorage.getItem("siak_jwt_token") || localStorage.getItem("siak_token")
        : null) ||
      (typeof document !== "undefined"
        ? document.cookie.match(/(?:^|;\s*)(?:sarpras_token|siak_token)=([^;]+)/)?.[1]
        : null);

    if (token) {
      window.location.href = `${url}?token=${encodeURIComponent(token)}`;
    } else {
      window.location.href = url;
    }
  };

  const apps = [
    {
      id: "siak",
      name: "SIAKAD Sekolah",
      desc: "Portal Akademik & Siswa",
      url: "http://localhost:3000",
      icon: faGraduationCap,
      color: "bg-blue-500",
      textColor: "text-blue-600",
      bgLight: "bg-blue-50",
      active: false,
    },
    {
      id: "keuangan",
      name: "SIM Keuangan",
      desc: "Kasir SPP & Pembayaran",
      url: "http://localhost:3001",
      icon: faCoins,
      color: "bg-emerald-500",
      textColor: "text-emerald-600",
      bgLight: "bg-emerald-50",
      active: false,
    },
    {
      id: "perpustakaan",
      name: "Perpustakaan",
      desc: "Katalog & Sirkulasi Buku",
      url: "http://localhost:3002",
      icon: faBookOpen,
      color: "bg-amber-500",
      textColor: "text-amber-600",
      bgLight: "bg-amber-50",
      active: false,
    },
    {
      id: "sarpras",
      name: "Sarana & Prasarana",
      desc: "Inventaris Aset & KIR Ruang",
      url: "http://localhost:3003",
      icon: faBoxesStacked,
      color: "bg-teal-600",
      textColor: "text-teal-600",
      bgLight: "bg-teal-50",
      active: true,
    },
  ];

  return (
    <div className="relative" ref={dropdownRef}>
      <button
        type="button"
        onClick={() => setIsOpen(!isOpen)}
        className="flex items-center gap-2 px-3 py-2 rounded-xl text-xs font-semibold bg-white border border-slate-200 text-slate-700 hover:bg-slate-50 transition shadow-xs cursor-pointer"
        title="Beralih Aplikasi Sekolah"
      >
        <FontAwesomeIcon icon={faTableCells} className="text-teal-600 text-sm" />
        <span className="hidden sm:inline">Pindah Aplikasi</span>
      </button>

      {isOpen && (
        <div className="absolute left-0 sm:right-0 sm:left-auto mt-2 w-80 bg-white border border-slate-200 rounded-2xl shadow-xl p-3 z-50">
          <div className="px-3 py-2 border-b border-slate-100 mb-2">
            <p className="text-xs font-bold text-slate-800">Aplikasi Terpadu Sekolah</p>
            <p className="text-[11px] text-slate-500">Pilih modul yang ingin diakses langsung</p>
          </div>

          <div className="space-y-1">
            {apps.map((app) => (
              <button
                key={app.id}
                type="button"
                onClick={() => handleNavigate(app.url)}
                className={`w-full flex items-center justify-between p-2.5 rounded-xl transition text-left cursor-pointer ${
                  app.active
                    ? "bg-teal-50/70 border border-teal-200"
                    : "hover:bg-slate-50 border border-transparent"
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className={`w-9 h-9 rounded-xl flex items-center justify-center ${app.bgLight} ${app.textColor}`}>
                    <FontAwesomeIcon icon={app.icon} className="text-sm" />
                  </div>
                  <div>
                    <p className="text-xs font-bold text-slate-800 flex items-center gap-1.5">
                      {app.name}
                      {app.active && (
                        <span className="text-[10px] font-semibold px-1.5 py-0.2 rounded-md bg-teal-100 text-teal-700">
                          Aktif
                        </span>
                      )}
                    </p>
                    <p className="text-[11px] text-slate-500">{app.desc}</p>
                  </div>
                </div>

                {app.active ? (
                  <FontAwesomeIcon icon={faCheck} className="text-teal-600 text-xs mr-1" />
                ) : (
                  <FontAwesomeIcon icon={faArrowUpRightFromSquare} className="text-slate-400 text-xs mr-1" />
                )}
              </button>
            ))}
          </div>

          <div className="mt-2 pt-2 border-t border-slate-100 text-center">
            <a
              href="http://localhost:3000/portal"
              className="text-[11px] font-semibold text-teal-600 hover:text-teal-700 hover:underline"
            >
              Lihat Semua di Portal Utama &rarr;
            </a>
          </div>
        </div>
      )}
    </div>
  );
}

