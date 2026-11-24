"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";
import { usePathname } from "next/navigation";

export interface SarprasSettings {
  app_name?: string;
  app_tagline?: string;
  app_description?: string;
  logo?: string;
  logo_url?: string;
  favicon_url?: string;
  timezone?: string;
  maintenance_mode?: number | boolean;
  footer_kir?: string;
  letterhead_image?: string;
  sarpras_coordinator_name?: string;
  sarpras_coordinator_nip?: string;
  sarpras_coordinator_position?: string;
  sarpras_coordinator_phone?: string;
  sarpras_coordinator_sk?: string;
  sarpras_coordinator_signature?: string;
  headmaster_name?: string;
  headmaster_nip?: string;
  headmaster_signature?: string;
  school_stamp?: string;
  school_name?: string;
  school_address?: string;
  npsn?: string;
  regency?: string;
  province?: string;
  postal_code?: string;
  school_phone?: string;
  school_email?: string;
  siak_logo?: string;
  qr_base_url?: string;
}

interface SarprasContextType {
  settings: SarprasSettings | null;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
  updateSarprasSettings: (newData: Partial<SarprasSettings>) => void;
  isDesktopSidebarOpen: boolean;
  toggleDesktopSidebar: () => void;
}

const SarprasContext = createContext<SarprasContextType | undefined>(undefined);

/**
 * Terapkan favicon secara dinamis ke seluruh tag favicon di dalam <head>
 */
export const applySarprasFavicon = (iconUrl: string) => {
  if (typeof window === "undefined" || !iconUrl) return;
  try {
    const existing = document.querySelectorAll<HTMLLinkElement>(
      "link[rel*='icon'], link[rel='shortcut icon'], link[rel='apple-touch-icon']"
    );

    if (existing.length > 0) {
      existing.forEach((el) => {
        el.href = iconUrl;
      });
    } else {
      const link = document.createElement("link");
      link.rel = "icon";
      link.href = iconUrl;
      document.head.appendChild(link);

      const shortcut = document.createElement("link");
      shortcut.rel = "shortcut icon";
      shortcut.href = iconUrl;
      document.head.appendChild(shortcut);
    }
  } catch (err) {
    console.warn("Gagal menerapkan favicon sarpras:", err);
  }
};

const ROUTE_TITLE_MAP: Record<string, string> = {
  "/": "Dashboard Utama",
  "/ruangan": "Ruangan & Cetak KIR",
  "/barang": "Inventaris Barang Ruangan",
  "/barang/input": "Input & Registrasi Barang",
  "/aset-bergerak": "Aset Bergerak (Mobile)",
  "/peminjaman": "Sirkulasi Peminjaman Aset",
  "/pengurus-barang": "Profil Pengurus Barang",
  "/pengaturan": "Pengaturan Sistem",
};

/**
 * Terapkan title dokumen browser dinamis sesuai Nama Sistem dan rute aktif
 */
export const applySarprasDocumentTitle = (
  appName: string,
  appTagline?: string,
  path?: string
) => {
  if (typeof window === "undefined" || !appName) return;
  try {
    const currentPath = path || window.location.pathname;
    let pageLabel = ROUTE_TITLE_MAP[currentPath];

    if (!pageLabel) {
      const matchedKey = Object.keys(ROUTE_TITLE_MAP)
        .filter((k) => k !== "/")
        .sort((a, b) => b.length - a.length)
        .find((key) => currentPath.startsWith(key));
      if (matchedKey) {
        pageLabel = ROUTE_TITLE_MAP[matchedKey];
      }
    }

    if (pageLabel && currentPath !== "/") {
      document.title = `${pageLabel} | ${appName}`;
    } else {
      document.title = appTagline
        ? `${appName} - ${appTagline}`
        : `${appName} - Sistem Inventaris & Aset Sekolah`;
    }
  } catch (err) {
    console.warn("Gagal menerapkan title sarpras:", err);
  }
};

export const SarprasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SarprasSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isDesktopSidebarOpen, setIsDesktopSidebarOpen] = useState(true);
  const pathname = usePathname();

  // Hidrasi cepat dari localStorage agar logo, nama sistem, favicon & status sidebar langsung tampil
  useEffect(() => {
    try {
      const savedSidebar = localStorage.getItem("sarpras_desktop_sidebar");
      if (savedSidebar !== null) {
        setIsDesktopSidebarOpen(savedSidebar === "true");
      }
      const cached = localStorage.getItem("sarpras_system_settings");
      if (cached) {
        const parsed: SarprasSettings = JSON.parse(cached);
        setSettings(parsed);
        const activeFavicon = parsed.favicon_url || parsed.logo_url || parsed.siak_logo;
        if (activeFavicon) applySarprasFavicon(activeFavicon);
        if (parsed.app_name) {
          applySarprasDocumentTitle(parsed.app_name, parsed.app_tagline, pathname);
        }
      }
    } catch {}
  }, []);

  const fetchSettings = useCallback(async () => {
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings", { cache: "no-store" });
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings", { cache: "no-store" });
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.settings) {
          const s: SarprasSettings = {
            ...json.settings,
            favicon_url:
              json.settings.favicon_url ||
              json.settings.logo_url ||
              json.settings.siak_logo ||
              "",
          };
          setSettings(s);
          try {
            localStorage.setItem("sarpras_system_settings", JSON.stringify(s));
          } catch {}

          const activeFavicon = s.favicon_url || s.logo_url || s.siak_logo;
          if (activeFavicon) applySarprasFavicon(activeFavicon);
          if (s.app_name) {
            applySarprasDocumentTitle(s.app_name, s.app_tagline, pathname);
          }
        }
      }
    } catch (err) {
      console.warn("Gagal mengambil pengaturan sarpras:", err);
    } finally {
      setIsLoading(false);
    }
  }, [pathname]);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  // Sinkronkan ulang title & favicon setiap pindah halaman atau saat settings berubah
  useEffect(() => {
    if (!settings) return;
    const activeFavicon = settings.favicon_url || settings.logo_url || settings.siak_logo;
    if (activeFavicon) {
      applySarprasFavicon(activeFavicon);
    }
    const currentName = settings.app_name || "SIM Sarpras Sekolah";
    applySarprasDocumentTitle(currentName, settings.app_tagline, pathname);
  }, [
    pathname,
    settings?.app_name,
    settings?.app_tagline,
    settings?.favicon_url,
    settings?.logo_url,
    settings?.siak_logo,
  ]);

  const updateSarprasSettings = useCallback(
    (newData: Partial<SarprasSettings>) => {
      setSettings((prev) => {
        const updated: SarprasSettings = {
          ...(prev || {}),
          ...newData,
          favicon_url:
            newData.favicon_url ||
            newData.logo_url ||
            prev?.favicon_url ||
            prev?.logo_url ||
            "",
        };
        try {
          localStorage.setItem("sarpras_system_settings", JSON.stringify(updated));
        } catch {}

        const activeFavicon = updated.favicon_url || updated.logo_url || updated.siak_logo;
        if (activeFavicon) applySarprasFavicon(activeFavicon);
        if (updated.app_name) {
          applySarprasDocumentTitle(updated.app_name, updated.app_tagline, pathname);
        }
        return updated;
      });
    },
    [pathname]
  );

  const toggleDesktopSidebar = useCallback(() => {
    setIsDesktopSidebarOpen((prev) => {
      const next = !prev;
      try {
        localStorage.setItem("sarpras_desktop_sidebar", String(next));
      } catch {}
      return next;
    });
  }, []);

  return (
    <SarprasContext.Provider
      value={{
        settings,
        isLoading,
        refreshSettings: fetchSettings,
        updateSarprasSettings,
        isDesktopSidebarOpen,
        toggleDesktopSidebar,
      }}
    >
      {children}
    </SarprasContext.Provider>
  );
};

export const useSarpras = () => {
  const context = useContext(SarprasContext);
  if (!context) {
    throw new Error("useSarpras must be used within a SarprasProvider");
  }
  return context;
};
