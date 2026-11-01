"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faChartPie,
  faDoorOpen,
  faBoxesStacked,
  faHandHoldingHand,
  faGear,
  faSchool,
  faArrowLeft,
  faXmark,
  faQrcode,
  faFileLines,
  faPlus,
  faMobileScreen,
} from "@fortawesome/free-solid-svg-icons";

interface SidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

export default function Sidebar({ isOpen, onClose }: SidebarProps) {
  const pathname = usePathname();

  const navigation = [
    {
      name: "Dashboard Sarpras",
      href: "/",
      icon: faChartPie,
      desc: "Ringkasan total aset & kondisi",
    },
    {
      name: "Ruangan & Cetak KIR",
      href: "/ruangan",
      icon: faDoorOpen,
      desc: "Master ruang & QR pintu ruangan",
    },
    {
      name: "Inventaris Barang Ruangan",
      href: "/barang",
      icon: faBoxesStacked,
      desc: "Barang per ruangan fisik & KIR",
    },
    {
      name: "Aset Bergerak (Mobile)",
      href: "/aset-bergerak",
      icon: faMobileScreen,
      desc: "Laptop dinas, kamera, handycam, mic",
    },
    {
      name: "Peminjaman Aset",
      href: "/peminjaman",
      icon: faHandHoldingHand,
      desc: "Sirkulasi laptop, kamera & sound",
    },
    {
      name: "Pengaturan & Kop",
      href: "/pengaturan",
      icon: faGear,
      desc: "Kop surat, TTD kepsek & koordinator",
    },
  ];

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/50 backdrop-blur-xs lg:hidden transition-opacity"
          onClick={onClose}
        />
      )}

      {/* Sidebar Container */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-slate-900 text-white flex flex-col transition-transform duration-200 ease-in-out lg:translate-x-0 ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-slate-800">
          <Link href="/" className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-teal-500 text-white flex items-center justify-center font-bold shadow-sm">
              <FontAwesomeIcon icon={faBoxesStacked} className="text-base" />
            </div>
            <div>
              <span className="text-sm font-extrabold tracking-tight text-white block">
                SIM SARPRAS
              </span>
              <span className="text-[10px] text-teal-400 font-medium tracking-wide block">
                Inventaris & Aset Sekolah
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 lg:hidden cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-base" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold tracking-wider text-slate-400 uppercase">
            Menu Utama Sarpras
          </div>

          {navigation.map((item) => {
            const isActive =
              item.href === "/"
                ? pathname === "/"
                : pathname.startsWith(item.href);

            return (
              <Link
                key={item.name}
                href={item.href}
                onClick={onClose}
                className={`group flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-xs font-semibold transition-all ${
                  isActive
                    ? "bg-teal-600 text-white shadow-xs"
                    : "text-slate-300 hover:text-white hover:bg-slate-800/80"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors ${
                    isActive
                      ? "bg-teal-700/80 text-white"
                      : "bg-slate-800 text-teal-400 group-hover:bg-slate-700"
                  }`}
                >
                  <FontAwesomeIcon icon={item.icon} />
                </div>
                <div className="flex-1">
                  <p className="leading-tight">{item.name}</p>
                  <p
                    className={`text-[10px] font-normal leading-tight mt-0.5 ${
                      isActive ? "text-teal-100" : "text-slate-400"
                    }`}
                  >
                    {item.desc}
                  </p>
                </div>
              </Link>
            );
          })}
        </div>

        {/* Footer Back to Portal */}
        <div className="p-3 border-t border-slate-800 space-y-2">
          <a
            href="http://localhost:3000/portal"
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-300 hover:text-white bg-slate-800/80 hover:bg-slate-800 transition"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="text-[11px]" />
            <span>Kembali ke Portal Sekolah</span>
          </a>
          <div className="text-center text-[10px] text-slate-500 pt-1">
            SIM Sarpras v1.0 &bull; Terpadu SIAKAD
          </div>
        </div>
      </aside>
    </>
  );
}

