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
  faArrowLeft,
  faXmark,
  faMobileScreen,
  faUserTie,
} from "@fortawesome/free-solid-svg-icons";
import { useSarpras } from "@/context/SarprasContext";

interface SidebarProps {
  isOpen: boolean;
  isDesktopOpen?: boolean;
  onClose: () => void;
  onToggleDesktop?: () => void;
}

export default function Sidebar({
  isOpen,
  isDesktopOpen = true,
  onClose,
}: SidebarProps) {
  const pathname = usePathname();
  const { settings } = useSarpras();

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
      desc: "Barang per ruangan fisik",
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
      name: "Profil Pengurus Barang",
      href: "/pengurus-barang",
      icon: faUserTie,
      desc: "Data pengurus barang & tanda tangan",
    },
    {
      name: "Pengaturan Sistem",
      href: "/pengaturan",
      icon: faGear,
      desc: "Konfigurasi QR, lembaga, server & backup",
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

      {/* Sidebar Container (SV Deep Navy #103057 & Sky Blue #33A4DC) */}
      <aside
        className={`fixed top-0 bottom-0 left-0 z-50 w-64 bg-[#103057] text-white flex flex-col transition-transform duration-200 ease-in-out shadow-xl ${
          isOpen ? "translate-x-0" : "-translate-x-full"
        } ${isDesktopOpen ? "lg:translate-x-0" : "lg:-translate-x-full"}`}
      >
        {/* Sidebar Brand Header */}
        <div className="flex items-center justify-between h-16 px-5 border-b border-[#1c467a]/80">
          <Link href="/" className="flex items-center gap-3 min-w-0">
            <div
              className={`w-9 h-9 rounded-xl flex items-center justify-center font-bold shadow-sm shrink-0 overflow-hidden ${
                settings?.logo_url
                  ? "bg-white border border-white/20 p-1"
                  : "bg-[#33A4DC] text-white"
              }`}
            >
              {settings?.logo_url ? (
                <img
                  src={settings.logo_url}
                  alt={settings?.app_name || "Logo"}
                  className="w-full h-full object-contain"
                />
              ) : (
                <FontAwesomeIcon icon={faBoxesStacked} className="text-base" />
              )}
            </div>
            <div className="min-w-0">
              <span
                className="text-sm font-extrabold tracking-tight text-white block truncate"
                title={settings?.app_name || "SIM SARPRAS"}
              >
                {settings?.app_name || "SIM SARPRAS"}
              </span>
              <span
                className="text-[10px] text-[#66C2F0] font-medium tracking-wide block truncate"
                title={settings?.app_tagline || "Inventaris & Aset Sekolah"}
              >
                {settings?.app_tagline || "Inventaris & Aset Sekolah"}
              </span>
            </div>
          </Link>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-300 hover:text-white hover:bg-[#193f70] lg:hidden cursor-pointer"
          >
            <FontAwesomeIcon icon={faXmark} className="text-base" />
          </button>
        </div>

        {/* Navigation Items */}
        <div className="flex-1 px-3 py-5 space-y-1.5 overflow-y-auto">
          <div className="px-3 pb-2 text-[10px] font-bold tracking-wider text-[#7CC6EE]/80 uppercase">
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
                    ? "bg-[#33A4DC] text-white shadow-sm"
                    : "text-slate-200 hover:text-white hover:bg-[#183d6c]"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg flex items-center justify-center text-xs transition-colors ${
                    isActive
                      ? "bg-[#103057]/35 text-white"
                      : "bg-[#0b2240] text-[#33A4DC] group-hover:bg-[#103057]"
                  }`}
                >
                  <FontAwesomeIcon icon={item.icon} />
                </div>
                <div className="flex-1">
                  <p className="leading-tight">{item.name}</p>
                  <p
                    className={`text-[10px] font-normal leading-tight mt-0.5 ${
                      isActive ? "text-white/90" : "text-slate-300/75"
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
        <div className="p-3 border-t border-[#1c467a]/80 space-y-2">
          <a
            href="http://localhost:3000/portal"
            className="w-full flex items-center justify-center gap-2 px-3 py-2.5 rounded-xl text-xs font-semibold text-slate-200 hover:text-white bg-[#0b2240] hover:bg-[#183d6c] transition"
          >
            <FontAwesomeIcon icon={faArrowLeft} className="text-[11px]" />
            <span>Kembali ke Portal Sekolah</span>
          </a>
          <div className="text-center text-[10px] text-[#7CC6EE]/70 pt-1 truncate px-1">
            {settings?.app_name || "SIM Sarpras"} v1.0 &bull; Terpadu SIAKAD
          </div>
        </div>
      </aside>
    </>
  );
}
