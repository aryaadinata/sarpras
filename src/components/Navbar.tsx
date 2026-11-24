"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faBars,
  faBoxesStacked,
  faRightFromBracket,
  faUserGear,
  faChevronDown,
  faCalendarDays,
} from "@fortawesome/free-solid-svg-icons";
import { useAuth } from "@/context/AuthContext";
import { useSarpras } from "@/context/SarprasContext";
import AppSwitcher from "@/components/AppSwitcher";

interface NavbarProps {
  onToggleSidebar?: () => void;
  isDesktopSidebarOpen?: boolean;
  onToggleDesktopSidebar?: () => void;
}

export default function Navbar({
  onToggleSidebar,
  isDesktopSidebarOpen = true,
  onToggleDesktopSidebar,
}: NavbarProps) {
  const { user, logout } = useAuth();
  const { settings } = useSarpras();
  const [currentDate, setCurrentDate] = useState<string>("");
  const [isProfileOpen, setIsProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const now = new Date();
    setCurrentDate(
      new Intl.DateTimeFormat("id-ID", {
        weekday: "long",
        day: "numeric",
        month: "short",
        year: "numeric",
      }).format(now)
    );
  }, []);

  useEffect(() => {
    function handleClickOutside(event: MouseEvent) {
      if (profileRef.current && !profileRef.current.contains(event.target as Node)) {
        setIsProfileOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const displayName = user?.name || user?.username || "Petugas Sarpras";
  const displayRole = (user?.role || "Admin Sarpras").toUpperCase();

  return (
    <header className="sticky top-0 z-30 flex items-center justify-between h-16 px-4 sm:px-6 bg-white/95 backdrop-blur-md border-b border-slate-200/80 shadow-2xs">
      <div className="flex items-center gap-3">
        {/* Tombol Show/Hide Sidebar untuk Desktop (lg+) */}
        {onToggleDesktopSidebar && (
          <button
            type="button"
            onClick={onToggleDesktopSidebar}
            className="hidden lg:flex w-9 h-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 text-slate-600 hover:text-teal-700 transition-all shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title={isDesktopSidebarOpen ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
            aria-label={isDesktopSidebarOpen ? "Sembunyikan Sidebar" : "Tampilkan Sidebar"}
          >
            <FontAwesomeIcon icon={faBars} className="text-sm" />
          </button>
        )}

        {/* Tombol Toggle Sidebar untuk Mobile (< lg) */}
        {onToggleSidebar && (
          <button
            type="button"
            onClick={onToggleSidebar}
            className="flex lg:hidden w-9 h-9 items-center justify-center rounded-xl border border-slate-200 bg-slate-50 hover:bg-teal-50 hover:border-teal-200 text-slate-600 hover:text-teal-700 transition-all shadow-2xs active:scale-95 cursor-pointer shrink-0"
            title="Buka / Tutup Menu Sidebar"
            aria-label="Buka / Tutup Menu Sidebar"
          >
            <FontAwesomeIcon icon={faBars} className="text-sm" />
          </button>
        )}

        <div className="flex items-center gap-2.5">
          {settings?.logo_url ? (
            <div className="w-9 h-9 rounded-xl bg-white border border-slate-200/90 p-1 flex items-center justify-center shadow-2xs shrink-0 overflow-hidden">
              <img
                src={settings.logo_url}
                alt={settings?.app_name || "Logo Sistem"}
                className="w-full h-full object-contain"
              />
            </div>
          ) : (
            <div className="w-8 h-8 rounded-xl bg-teal-600 text-white flex items-center justify-center text-sm shadow-xs shrink-0">
              <FontAwesomeIcon icon={faBoxesStacked} />
            </div>
          )}
          <div>
            <h1 className="text-xs sm:text-sm font-bold text-slate-800 leading-tight">
              {settings?.app_name || "Sistem Informasi Sarana & Prasarana"}
            </h1>
            <p className="hidden sm:block text-[10px] text-slate-500">
              {settings?.app_tagline || settings?.school_name || "Inventarisasi Aset & Kartu Inventaris Ruang (KIR)"}
            </p>
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <div className="hidden md:flex items-center gap-2 px-3 py-1.5 rounded-xl bg-slate-50 border border-slate-200 text-slate-600 text-xs">
          <FontAwesomeIcon icon={faCalendarDays} className="text-teal-600 text-xs" />
          <span>{currentDate}</span>
        </div>

        <AppSwitcher />

        {/* User Profile Dropdown */}
        <div className="relative" ref={profileRef}>
          <button
            type="button"
            onClick={() => setIsProfileOpen(!isProfileOpen)}
            className="flex items-center gap-2.5 p-1 sm:px-3 sm:py-1.5 rounded-xl hover:bg-slate-50 border border-transparent hover:border-slate-200 transition cursor-pointer text-left"
          >
            <div className="w-8 h-8 rounded-full bg-teal-100 text-teal-700 flex items-center justify-center font-bold text-xs border border-teal-200">
              {displayName.charAt(0).toUpperCase()}
            </div>
            <div className="hidden sm:block">
              <p className="text-xs font-bold text-slate-800 leading-none">{displayName}</p>
              <p className="text-[10px] text-teal-600 font-semibold leading-none mt-1">{displayRole}</p>
            </div>
            <FontAwesomeIcon icon={faChevronDown} className="text-[10px] text-slate-400 hidden sm:block" />
          </button>

          {isProfileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-2xl shadow-xl p-2 z-50">
              <div className="px-3 py-2 border-b border-slate-100">
                <p className="text-xs font-bold text-slate-800">{displayName}</p>
                <p className="text-[11px] text-slate-500">{user?.username || "sarpras_operator"}</p>
              </div>

              <div className="py-1">
                <Link
                  href="/pengaturan"
                  onClick={() => setIsProfileOpen(false)}
                  className="flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-medium text-slate-700 hover:bg-slate-50 transition"
                >
                  <FontAwesomeIcon icon={faUserGear} className="text-slate-500 text-xs w-4" />
                  <span>Pengaturan Sarpras & Kop</span>
                </Link>
              </div>

              <div className="pt-1 border-t border-slate-100">
                <button
                  type="button"
                  onClick={logout}
                  className="w-full flex items-center gap-2.5 px-3 py-2 rounded-xl text-xs font-semibold text-rose-600 hover:bg-rose-50 transition cursor-pointer text-left"
                >
                  <FontAwesomeIcon icon={faRightFromBracket} className="text-xs w-4" />
                  <span>Keluar / Logout</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}

