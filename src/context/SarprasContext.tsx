"use client";

import React, { createContext, useContext, useState, useEffect, useCallback } from "react";

export interface SarprasSettings {
  app_name?: string;
  app_tagline?: string;
  logo?: string;
  letterhead_image?: string;
  sarpras_coordinator_name?: string;
  sarpras_coordinator_nip?: string;
  sarpras_coordinator_signature?: string;
  headmaster_name?: string;
  headmaster_nip?: string;
  headmaster_signature?: string;
  school_stamp?: string;
  school_name?: string;
  school_address?: string;
  qr_base_url?: string;
}

interface SarprasContextType {
  settings: SarprasSettings | null;
  isLoading: boolean;
  refreshSettings: () => Promise<void>;
}

const SarprasContext = createContext<SarprasContextType | undefined>(undefined);

export const SarprasProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [settings, setSettings] = useState<SarprasSettings | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  const fetchSettings = useCallback(async () => {
    try {
      let res: Response;
      try {
        res = await fetch("/api/backend/api/sarpras/settings");
        if (!res.ok) throw new Error();
      } catch {
        res = await fetch("http://127.0.0.1:5000/api/sarpras/settings");
      }
      if (res.ok) {
        const json = await res.json();
        if (json.success && json.settings) {
          setSettings(json.settings);
        }
      }
    } catch (err) {
      console.warn("Gagal mengambil pengaturan sarpras:", err);
    } finally {
      setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSettings();
  }, [fetchSettings]);

  return (
    <SarprasContext.Provider
      value={{
        settings,
        isLoading,
        refreshSettings: fetchSettings,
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

